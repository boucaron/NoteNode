import type { Msg } from './memory';
import type { RequestExtra } from './types';

// PROXY_ORIGIN = origin of the SAME build-time VITE_ENDPOINT that vite.config.ts mounts `/v1` onto
// (fallback http://localhost:8080, the useSession loopback default). Pinned: the *client-facing*
// origin (localhost), not the proxy's server-side target (127.0.0.1) — this comparison runs against
// the endpoint the app generates. Keeping them in sync is what keeps the SPA CORS-free in dev.
const PROXY_ORIGIN = (() => {
  const ep = (import.meta as unknown as { env?: { VITE_ENDPOINT?: string } }).env?.VITE_ENDPOINT;
  try {
    return new URL(ep || 'http://localhost:8080').origin;
  } catch {
    return '';
  }
})();

/**
 * Resolve the endpoint to the URL the fetch should hit. Dev only: in a built app the same-origin
 * `/v1` proxy does not exist, so the endpoint is used as-is. In dev, an endpoint whose origin
 * equals PROXY_ORIGIN routes through the same-origin dev proxy (vite `/v1`, see vite.config.ts),
 * so the local server needs no CORS headers; any other host is hit directly — the user's session
 * configuration wins, and that server must send CORS headers for the dev origin.
 */
function resolveEndpoint(endpoint: string): string {
  const dev = (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV;
  if (!dev) return endpoint;
  // No proxy target configured: nothing is CORS-free via the proxy.
  if (!PROXY_ORIGIN) return endpoint;
  try {
    const u = new URL(endpoint);
    // Same-origin via the dev proxy; the proxy re-mounts /v1, so drop the path's trailing slashes.
    if (u.origin === PROXY_ORIGIN) {
      return u.pathname.replace(/\/+$/, '');
    }
    // Non-matching host: hit it directly (must allow CORS for the dev origin).
    return endpoint;
  } catch {
    return endpoint;
  }
}

/**
 * Stream a chat completion: POST `/chat/completions`, parse the SSE stream,
 * and call `onDelta(content)` for each assistant chunk. `extra` carries the
 * optional server fields (model, reasoning flags, tools, ...).
 */
/**
 * List the models the endpoint serves: GET `/models` (llama.cpp exposes the
 * OpenAI-compatible route). Model ids sorted alphabetically; throws on non-2xx
 * with the server's error detail (same handling as streamChat).
 */
export async function listModels(endpoint: string, apiKey?: string): Promise<string[]> {
  const url = `${resolveEndpoint(endpoint).replace(/\/$/, '')}/models`;
  const res = await fetch(url, {
    // TYPECHECK FIX 2026-12-18 (exactOptionalPropertyTypes): `headers` may not be an explicit `undefined`; `{}` is the same no-header request.
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let detail: string;
    try {
      const parsed = JSON.parse(errText);
      detail = parsed?.error?.message || errText;
    } catch {
      detail = errText;
    }
    throw new Error(`HTTP ${res.status}${detail ? ': ' + detail : ''}`);
  }
  const data = (await res.json()) as { data?: unknown };
  // OpenAI shape: { object: 'list', data: [{ id: '...' }] }. Be lenient so a partially non-conforming server still lists what it can.
  if (!Array.isArray(data?.data)) return [];
  return (data.data as unknown[])
    .map((m) => (m as { id?: unknown })?.id)
    .filter((id): id is string => typeof id === 'string' && id.length > 0)
    .sort((a, b) => a.localeCompare(b));
}

export async function streamChat(
  endpoint: string,
  messages: Msg[],
  onDelta: (d: string) => void,
  apiKey?: string,
  extra: RequestExtra = {},
  signal?: AbortSignal,
  onReasoning?: (r: string) => void,
): Promise<void> {
  const url = `${resolveEndpoint(endpoint).replace(/\/$/, '')}/chat/completions`;
  const res = await fetch(url, {
    method: 'POST',
    // Built explicitly so `Authorization` stays `string` (not `string | undefined`) for the RequestInit type.
    headers: { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
    body: JSON.stringify(Object.assign({ messages, stream: true }, extra)),
    // `signal` lets a newer reply abort an in-flight one (see App.vue reply).
    // TYPECHECK FIX 2026-12-18 (exactOptionalPropertyTypes): `RequestInit.signal` is `AbortSignal | null`, so an absent signal is spelled `null`.
    signal: signal ?? null,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let detail: string;
    try {
      const parsed = JSON.parse(errText);
      detail = parsed?.error?.message || errText;
    } catch {
      detail = errText;
    }
    throw new Error(`HTTP ${res.status}${detail ? ': ' + detail : ''}`);
  }
  // `res.body` is nullable by the DOM types; fail closed rather than assert.
  if (!res.body) throw new Error('Response has no body');
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  /* ONE line handler, two passes (2026-12-20, bug 4 of the owner's ordered 1-4 Stop fixes). What the
   * old split-on-newline loop lost at the cut: the incomplete last `data: ` line (a payload whose
   * terminating newline never arrived) and the decoder's held-back tail of a multi-byte sequence,
   * whenever the stream ENDED on its own or THREW (abort, hang-up) — the moment a Stop press exists
   * for. What this shape feeds: every drained line; the held-back bytes, via the final
   * `dec.decode()` with 0 `stream: true`; and the unterminated `buf` line at the cut, whose payload
   * rides the same handler if its JSON parses. What it drops: an incomplete `data: ` fragment
   * (JSON.parse throws, swallowed as malformed lines already were) and a multi-byte character the
   * server never finished. 0 line is fed twice: `buf` advances past each handled line, `[DONE]`
   * still ends the stream, and the `sawDone` guard feeds 0 byte after the marker. */
  /** Feed ONE already-split line through the delta handlers; answers true for the stream's `[DONE]` marker. */
  const handleLine = (line: string): boolean => {
    if (!line.startsWith('data:')) return false;
    const payload = line.slice(5).trim();
    if (payload === '[DONE]') return true;
    // A streaming chunk: `JSON.parse` yields `any`; narrow it to the shape we read.
    try {
      const chunk = JSON.parse(payload) as {
        choices?: Array<{ delta?: { content?: string; reasoning?: string; reasoning_content?: string } }>;
      };
      const delta = chunk.choices?.[0]?.delta;
      const d = delta?.content;
      if (d) onDelta(d);
      // Reasoning tokens: llama.cpp emits `delta.reasoning`, other OpenAI-compatible servers
      // (DeepSeek, vLLM, LM Studio, ...) use `delta.reasoning_content` — accept both, surfaced
      // separately so the UI can show the thinking phase; the final answer still comes via onDelta.
      const r = delta?.reasoning ?? delta?.reasoning_content;
      if (r && onReasoning) onReasoning(r);
    } catch {}
    return false;
  };
  /** Drain every newline-terminated line `buf` holds through the handler above; answers true on `[DONE]`. */
  const drain = (): boolean => {
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (handleLine(line)) return true;
    }
    return false;
  };
  let sawDone = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      if (drain()) {
        sawDone = true;
        break;
      }
    }
  } finally {
    /* THE FLUSH AT THE CUT (2026-12-20, bug 4): runs whether the loop ENDED or THREW. 0 write here
     * may throw, so the reader's own error still reaches the caller and `useSend.ts` classifies it. */
    buf += dec.decode(); // 0 `stream: true`: this ENDS the decoder and hands back what it was holding
    if (!sawDone) {
      if (!drain()) {
        // `buf` now carries 0 newline: at most the ONE line the cut interrupted.
        const tail = buf.trim();
        if (tail) handleLine(tail);
      }
    }
  }
}
