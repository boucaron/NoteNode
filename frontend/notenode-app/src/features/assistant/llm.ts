import type { Msg } from './memory';
import type { RequestExtra } from './types';

// The dev proxy target origin (PROXY_ORIGIN), read from the SAME build-time
// value (VITE_ENDPOINT) that vite.config.ts mounts `/v1` onto. Keeping the two
// in sync is what lets the SPA stay CORS-free: only endpoints whose origin
// equals this one are forwarded through the same-origin dev proxy; everything
// else is the user's explicit session choice and goes direct.
const PROXY_ORIGIN = (() => {
  const ep = (import.meta as unknown as { env?: { VITE_ENDPOINT?: string } }).env?.VITE_ENDPOINT;
  // VITE_ENDPOINT is the single build-time value that also drives the vite
  // proxy target (vite.config.ts) and the app's loopback default endpoint
  // (useSession: http://localhost:8080/v1). Fall back to that default so the
  // loopback connection stays CORS-free even with no .env present.
  // NOTE: match the *client-facing* origin (localhost), not the proxy's
  // server-side target (127.0.0.1) — they point at the same machine, but the
  // comparison here is against the endpoint the app generates, which is localhost.
  try {
    return new URL(ep || 'http://localhost:8080').origin;
  } catch {
    return '';
  }
})();

/**
 * Resolve the endpoint to the URL the fetch should hit.
 *
 * The user's session configuration takes precedence, honoured in two ways:
 *
 *  - Matches the dev proxy target (origin == PROXY_ORIGIN, from VITE_ENDPOINT):
 *    route through the same-origin dev proxy (vite `/v1`, see vite.config.ts)
 *    so NO CORS headers are needed on the local server. The browser only ever
 *    talks to the dev server (localhost:5173), which forwards to the proxy
 *    target. This is the default loopback connection (VITE_ENDPOINT default
 *    127.0.0.1:8080, matching the app's loopback default) — CORS-free.
 *  - Any other host: hit the user's configured endpoint directly. The user's
 *    session configuration wins over the proxy target here, and that server
 *    must send CORS headers for the dev origin (or be served same-origin).
 *
 * Production (build/preview) always keeps the full endpoint, host and port.
 *
 * Note: this only applies in dev (`import.meta.env.DEV`). In a built app the
 * same-origin `/v1` proxy does not exist, so the endpoint is used as-is.
 */
function resolveEndpoint(endpoint: string): string {
  const dev = (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV;
  if (!dev) return endpoint;
  // No proxy target configured (e.g. VITE_ENDPOINT unset) — nothing is CORS-free
  // via the proxy, so use the endpoint as-is.
  if (!PROXY_ORIGIN) return endpoint;
  try {
    const u = new URL(endpoint);
    // CORS-free path: same-origin via the dev proxy to the proxy target.
    if (u.origin === PROXY_ORIGIN) {
      // Drop any trailing slash on the path; the proxy re-mounts /v1.
      return u.pathname.replace(/\/+$/, '');
    }
    // Remote / non-matching host: the user's session configuration wins —
    // hit it directly (that server must allow CORS for the dev origin).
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
 * OpenAI-compatible route). Returns the model ids sorted alphabetically; the
 * settings dialog uses this to offer a picker in llama.cpp mode. Throws on
 * non-2xx with the server's error detail (same handling as streamChat).
 */
export async function listModels(endpoint: string, apiKey?: string): Promise<string[]> {
  const url = `${resolveEndpoint(endpoint).replace(/\/$/, '')}/models`;
  const res = await fetch(url, {
    // TYPECHECK FIX 2026-12-18 (`exactOptionalPropertyTypes`): `headers` may not be written as an explicit `undefined`;
    // an empty object is the same no-header request. 0 behavior change.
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
  // OpenAI shape: { object: 'list', data: [{ id: '...' }] }. Be lenient about
  // missing/odd entries so a partially non-conforming server still lists what it can.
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
    // Build headers explicitly so `Authorization` stays `string` (not
    // `string | undefined`) for the RequestInit type.
    headers: { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
    // extra carries server-specific fields (model, reasoning flags, ...)
    body: JSON.stringify(Object.assign({ messages, stream: true }, extra)),
    // signal lets a newer reply abort an in-flight one (see App.vue reply)
    // TYPECHECK FIX 2026-12-18 (`exactOptionalPropertyTypes`): `RequestInit.signal` is `AbortSignal | null`, so an
    // absent signal is spelled `null`, which fetch already treats as "no signal". 0 behavior change.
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
  /* ONE LINE HANDLER, TWO PASSES (2026-12-20, bug 4 of the owner's ordered 1-4 Stop fixes). WHAT WAS BROKEN: the
   * loop this shape replaces split `buf` on a newline only, so a `data: ` line that had no newline yet was never
   * fed, and `dec.decode(value, { stream: true })` holds back the tail of a multi-byte sequence it has not
   * completed -- both were simply thrown away when the loop ENDED (a stream that closed on its own) or THREW (an
   * abort, a hung-up connection), which is the moment a Stop press exists for.
   * WHAT THIS SHAPE KEEPS, named exactly: every line the loop drains (as before); the bytes the decoder was
   * holding back, handed back by the final `dec.decode()` call that carries 0 `stream: true`; and any `data: `
   * line left in `buf` at the cut whose payload PARSES -- a complete payload whose terminating newline never
   * arrived, content delta and reasoning delta riding the same handler the loop used. WHAT IT DROPS: the
   * incomplete line -- a `data: ` fragment whose JSON never closed answers a throw from `JSON.parse` and is
   * swallowed exactly as this loop already swallowed a malformed line; and a multi-byte character the server never
   * finished, which the flush decodes to nothing more. 0 line is fed twice: `buf` advances past a line the moment
   * it is handled, and `[DONE]` still ends the stream -- the `sawDone` guard feeds 0 byte after the marker. */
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
      // Reasoning/thinking tokens. llama.cpp emits them under
      // `delta.reasoning`; other OpenAI-compatible servers (DeepSeek, vLLM,
      // LM Studio, ...) use `delta.reasoning_content` — accept both.
      // Surface them separately so the UI can show the thinking phase; the
      // final answer still comes via onDelta.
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
    /* THE FLUSH AT THE CUT (2026-12-20, bug 4, the block above): it runs whether the loop ENDED or THREW. 0 write
     * here may throw -- `drain` and `handleLine` swallow 0 more than the malformed line they already swallowed --
     * so the reader's own error still reaches the caller, and `useSend.ts` classifies it. */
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
