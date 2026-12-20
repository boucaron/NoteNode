import { describe, it, expect, afterEach } from 'vitest';

import { streamChat } from './llm';

/*
 * 2026-12-20 (the "thinking streams, the answer never appears" debug -- the ScopedChat2 fix `19eb3de` and its
 * proof file ported to this app's stream entry, `./llm.ts` `streamChat`, and the capture RE-TAKEN here at this
 * stop against the live server 127.0.0.1:8080 with qwen3.8-flash-next-iq3_xxs and THIS app's own request body, the
 * one `src/stores/assistantRequestStore.ts` `requestExtra()` builds: `tools` present, then `tools` absent).
 *
 * THE SHAPE, as measured: a bare `: keep-alive` SSE COMMENT line (what `sse_ping_interval` sends) up front, a
 * role-first chunk whose content is the empty string, reasoning deltas under llama.cpp's `reasoning_content` key,
 * content deltas, a final chunk carrying `finish_reason` + `usage`, `data: [DONE]`. Every fixture line below is
 * copied out of the two capture files byte-exact -- the `id` / `created` of each capture is kept, and the only
 * thing dropped from a fixture line is that capture's trailing `"timings"` object, an artifact of
 * `timings_per_token: true` that carries 0 delta; 0 delta-bearing field is dropped. The fixture is each capture's
 * HEAD: the keep-alives, the role-first chunk, the first deltas of its reasoning group, the first deltas of its
 * content group, its finish chunk, `[DONE]` -- the 201-delta middle of the tools-OFF reasoning group is elided and
 * the elision is named here rather than hidden in the fixture.
 *
 * WHY THIS FILE EXISTS: the live fault was NOT in this handler -- these lines stream through `streamChat` whole
 * (pinned here, so the handler can never silently lose them later). The fault was the REQUEST: with the built-in
 * tools offered by default, the same prompt answered as a tool_calls turn -- 0 content deltas -- which the last
 * test below pins in its captured form. The fix (`../stores/assistantRequestStore.ts`, tools default OFF, and its
 * `requestExtra()` pins in `../stores/assistantRequestStore.test.ts`) stands beside this proof.
 */

function installScriptedFetch(chunks: Uint8Array[]): void {
  (globalThis as { fetch?: unknown }).fetch = async () => ({
    ok: true,
    body: {
      getReader: () => {
        let n = 0;
        return {
          read: async (): Promise<{ done: boolean; value?: Uint8Array }> =>
            n < chunks.length ? { done: false, value: chunks[n++]! } : { done: true },
        };
      },
    },
  });
}

/** Run the REAL `streamChat` over the scripted stream and collect BOTH answers: the deltas it fed and the error it
 *  threw. 0 of them swallowed by the harness. */
async function streamOut(chunks: Uint8Array[]): Promise<{ got: string[]; reasoning: string[]; err: string | null }> {
  const got: string[] = [];
  const reasoning: string[] = [];
  installScriptedFetch(chunks);
  let err: string | null = null;
  try {
    await streamChat(
      'http://localhost:8080/v1',
      [],
      (d) => got.push(d),
      undefined,
      {},
      undefined,
      (r) => reasoning.push(r),
    );
  } catch (e) {
    err = e instanceof Error ? e.message : String(e);
  }
  return { got, reasoning, err };
}

// ---- fixture lines, copied from the captures --------------------------------
// The tools-OFF capture: 238 `data:` lines, `finish_reason: "stop"`, 34 content deltas.
const ID =
  '"id": "chatcmpl-a764ef8664a34b4e92b14577", "object": "chat.completion.chunk", "created": 1797787085, "model": "qwen3.8-flash-next-iq3_xxs"';
const KEEP_ALIVE = ': keep-alive';
const ROLE_FIRST = `data: {${ID}, "choices": [{"index": 0, "delta": {"role": "assistant", "content": ""}, "finish_reason": null}]}`;
const R1 = `data: {${ID}, "choices": [{"index": 0, "delta": {"reasoning_content": "We"}, "finish_reason": null}]}`;
const R2 = `data: {${ID}, "choices": [{"index": 0, "delta": {"reasoning_content": " need"}, "finish_reason": null}]}`;
const R3 = `data: {${ID}, "choices": [{"index": 0, "delta": {"reasoning_content": " to"}, "finish_reason": null}]}`;
const C1 = `data: {${ID}, "choices": [{"index": 0, "delta": {"content": "The"}, "finish_reason": null}]}`;
const C2 = `data: {${ID}, "choices": [{"index": 0, "delta": {"content": " current"}, "finish_reason": null}]}`;
const C3 = `data: {${ID}, "choices": [{"index": 0, "delta": {"content": " date"}, "finish_reason": null}]}`;
const FINAL_STOP = `data: {${ID}, "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}], "usage": {"prompt_tokens": 60, "completion_tokens": 238, "total_tokens": 298, "prompt_tokens_details": {"cached_tokens": 0}, "completion_tokens_details": {"reasoning_tokens": 202}}}`;

// The tools-ON capture, same server / same model / same prompt: 22 `data:` lines, 0 content delta.
const TID =
  '"id": "chatcmpl-5d320cfca96d4969899abc80", "object": "chat.completion.chunk", "created": 1797787066, "model": "qwen3.8-flash-next-iq3_xxs"';
const TR1 = `data: {${TID}, "choices": [{"index": 0, "delta": {"reasoning_content": "The"}, "finish_reason": null}]}`;
const TR2 = `data: {${TID}, "choices": [{"index": 0, "delta": {"reasoning_content": " user"}, "finish_reason": null}]}`;
const T1 = `data: {${TID}, "choices": [{"index": 0, "delta": {"tool_calls": [{"index": 0, "id": "call_48a59cb2ae0d4bb78ab12b6a", "type": "function", "function": {"name": "get_datetime", "arguments": ""}}]}, "finish_reason": null}]}`;
const T2 = `data: {${TID}, "choices": [{"index": 0, "delta": {"tool_calls": [{"index": 0, "function": {"arguments": "{"}}]}, "finish_reason": null}]}`;
const T3 = `data: {${TID}, "choices": [{"index": 0, "delta": {"tool_calls": [{"index": 0, "function": {"arguments": "}"}}]}, "finish_reason": null}]}`;
const FINAL_TOOL = `data: {${TID}, "choices": [{"index": 0, "delta": {}, "finish_reason": "tool_calls"}], "usage": {"prompt_tokens": 360, "completion_tokens": 32, "total_tokens": 392, "prompt_tokens_details": {"cached_tokens": 0}, "completion_tokens_details": {"reasoning_tokens": 17}}}`;

// The measured capture order: keep-alives up front (newline-paired, as the server sent them), the role-first
// chunk, the reasoning group, the content group, the finish + usage chunk, `data: [DONE]`.
const CLEAN_BODY = [
  KEEP_ALIVE,
  '',
  KEEP_ALIVE,
  '',
  ROLE_FIRST,
  '',
  R1,
  '',
  R2,
  '',
  R3,
  '',
  C1,
  '',
  C2,
  '',
  C3,
  '',
  FINAL_STOP,
  '',
  'data: [DONE]',
  '',
].join('\n');

// Slice sizes that land INSIDE a `data:` line -- the mid-JSON split a real browser reader hands out (the sizes the
// ScopedChat2 `19eb3de` fetch-tee measured on this same server), so the pieces ride `drain` exactly as live.
const SPLIT_SIZES = [14, 481, 955, 952, 963, 943, 940, 1668, 243, 244, 241, 237, 238, 474, 239, 715, 478, 240];

function chunkBySizes(body: string): Uint8Array[] {
  const bytes = new TextEncoder().encode(body);
  const out: Uint8Array[] = [];
  let at = 0;
  let s = 0;
  while (at < bytes.length) {
    const size = SPLIT_SIZES[s++ % SPLIT_SIZES.length]!;
    out.push(bytes.subarray(at, at + size));
    at += size;
  }
  return out;
}

afterEach(() => {
  delete (globalThis as { fetch?: unknown }).fetch;
});

describe('the real captured SSE shape through the real streamChat (2026-12-20)', () => {
  it('streams the captured shape whole: bare `: keep-alive` comments tolerated, the empty role-first chunk skipped, reasoning_content then content in the captured order', async () => {
    const { got, reasoning, err } = await streamOut([new TextEncoder().encode(CLEAN_BODY)]);
    expect(err, 'a stream that carries bare `: keep-alive` comment lines answers 0 error').toBe(null);
    expect(reasoning, "reasoning_content deltas -- llama.cpp's key -- stream through the same handler").toEqual([
      'We',
      ' need',
      ' to',
    ]);
    expect(
      got,
      'the content deltas ride through in the captured order, 0 lost to the comment lines, 0 for the empty role chunk',
    ).toEqual(['The', ' current', ' date']);
  });

  it('the same body cut at sizes that land mid-JSON answers the same deltas (the split `drain` exists for)', async () => {
    const { got, reasoning, err } = await streamOut(chunkBySizes(CLEAN_BODY));
    expect(err).toBe(null);
    expect(reasoning).toEqual(['We', ' need', ' to']);
    expect(got).toEqual(['The', ' current', ' date']);
  });

  it('a keep-alive comment wedged BETWEEN data lines changes 0 delta (the shape `sse_ping_interval` answers at any point of a live stream)', async () => {
    const body = `${C1}\n${KEEP_ALIVE}\n${C2}\n\n${KEEP_ALIVE}\n${C3}\ndata: [DONE]\n`;
    const { got, err } = await streamOut([new TextEncoder().encode(body)]);
    expect(err).toBe(null);
    expect(got).toEqual(['The', ' current', ' date']);
  });

  it('[DONE] ends the stream: 0 delta is fed from a chunk that rides after the marker', async () => {
    const body = `${C1}\n${C2}\ndata: [DONE]\n`;
    const { got, err } = await streamOut([
      new TextEncoder().encode(body),
      new TextEncoder().encode(`${C3}\ndata: [DONE]\n`),
    ]);
    expect(err).toBe(null);
    expect(got, 'the guard holds the reader at the marker -- 0 byte of the chunk after it is read').toEqual([
      'The',
      ' current',
    ]);
  });

  it('THE FAULT SHAPE, captured live: a tool_calls turn answers 0 content delta, keeps its reasoning, throws 0 -- the reason a tools-ON default streamed thinking with no answer', async () => {
    const body = [
      KEEP_ALIVE,
      '',
      ROLE_FIRST,
      '',
      TR1,
      '',
      TR2,
      '',
      T1,
      '',
      T2,
      '',
      T3,
      '',
      FINAL_TOOL,
      '',
      'data: [DONE]',
      '',
    ].join('\n');
    const { got, reasoning, err } = await streamOut([new TextEncoder().encode(body)]);
    expect(err, 'the tool_calls chunks parse fine and are simply not content -- 0 crash').toBe(null);
    expect(reasoning).toEqual(['The', ' user']);
    expect(
      got,
      'a tool_calls turn carries NO content -- with the built-in tools offered by default this is the "(empty response)" the owner saw',
    ).toEqual([]);
  });
});
