import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { computed, nextTick, ref } from 'vue';

import { useAssistantSessionStore } from './assistantSessionStore';
import { useAssistantRequestStore } from './assistantRequestStore';
import { useSession } from '../features/assistant/composables/useSession';
import type { UseSessionReturn } from '../features/assistant/composables/useSession';
import { useModelList } from '../features/assistant/composables/useModelList';
import { useRequestSettings } from '../features/assistant/composables/useRequestSettings';
// 2026-12-20 (THE STOP ACT): the live send/reply flow is RUN below against a stubbed `fetch`, so `useSend.ts` is
// imported as a module (not `?raw`) -- its one `Notify.create` answer then needs the quasar fake the house record
// carries (`useBrowseTreeWiring.test.ts` names gotcha G49: `Notify.create` is `undefined` in the node build).
import { useSend } from '../features/assistant/composables/useSend';
import { buildMessages } from '../features/assistant/memory';
// 2026-12-19/20 (fix 4 of the owner's ordered 1-4 Stop list): the SSE reader is RUN below too, over a scripted
// stream, so `llm.ts` joins as a module; its shape is pinned as source text the way every other file here is.
import { streamChat } from '../features/assistant/llm';

/* 2026-12-20 (fix 3 of the owner's ordered 1-4 Stop list): the fake above now RECORDS every `Notify.create` call.
   "0 positive toast" is a count, and a count is asked off the call site -- the recorder is the ask. */
const notifyCalls: { type?: string; message?: string }[] = [];

vi.mock('quasar', () => ({
  Notify: {
    create: (o: { type?: string; message?: string }) => {
      notifyCalls.push(o);
      return 0;
    },
  },
}));
// Vite `?raw` (the `editorStore.test.ts` / `transferStore.test.ts` idiom: no `node:fs`, 0 jsdom, 0 mount --
// `vitest.config.ts` runs `environment: 'node'`). The single-run claims about the accessor and about the drop guard
// are claims about source text, and this harness mounts nothing.
import assistantSessionStoreSource from './assistantSessionStore?raw';
import useSessionSource from '../features/assistant/composables/useSession?raw';
import useStoredEndpointSource from '../features/assistant/composables/useStoredEndpoint?raw';
import useSendSource from '../features/assistant/composables/useSend?raw';
import llmSource from '../features/assistant/llm?raw';
import windowDropGuardSource from '../features/assistant/composables/useWindowDropGuard?raw';

/*
 * 2026-12-19 (ROUTE A -- the owner's ordered word VERBATIM "Delegate A to a worker and fix that already, I guess this
 * is the source", after his report VERBATIM "this is not the same assistant ai instance in the mobile mode").
 *
 * WHAT WAS BROKEN, in one line: `useSession()` made ALL assistant state per CALL, `AssistantChat.vue` calls it per
 * MOUNT, and `BrowseView.vue` mounts BOTH layouts -- `<AssistantChat />` at `DesktopLayout.vue` :229 and at
 * `MobileLayout.vue` :164 -- so the mobile half and the desktop half each ran their own assistant brain and shared
 * only `localStorage` and the backend.
 *
 * WHAT THIS FILE PROVES, at the level this harness can reach (it mounts nothing):
 *  (a) two `useSession()` calls read the SAME state -- the same `Session` object, the same selection `Set`, 0 copy;
 *  (b) a write made through one call is seen by the other, and by the store both sit on;
 *  (c) the side effects run ONCE: the `localStorage` write chain behind an endpoint change is measured with ONE
 *      accessor and with TWO and the counts are equal (0 doubling); one session change answers ONE `fcp_sessions`
 *      write whatever number of halves watch it; a `/models` fetch counted with both `ControlsRow` halves mounted
 *      answers ONE; the reply-slot counter is read off the store; and the accessor is pinned to register 0 `watch`
 *      and 0 mount hook while the watches stand in the store setup instead.
 *
 * ISOLATION: `setActivePinia(createPinia())` per test (the house way -- 22 test files of this suite already do it,
 * re-taken at this stop) plus a fresh `localStorage` stub per test, since the harness has none
 * (`vitest.config.ts`, `environment: 'node'`). 0 module-state reset is needed for the stores; the one module counter
 * this act introduces (the window drop guard) exports `resetWindowDropGuard()` by name for exactly that reason, and
 * the export is pinned below.
 */

// RE-POINTED 2026-12-19 (REMAINS row 3 item 2, the owner's ordered FIX): the two keys below moved with the
// storage namespace -- the old truth stands as the record: they read 'fcp_sessions' / 'fcp_endpoint' from the
// ROUTE A act until this one, and the prose above naming those keys in the past tense is that record, not a pin.
const SESSIONS_KEY = 'notenode.sessions';
const ENDPOINT_KEY = 'notenode.endpoint';

/* The block-comment form and the line-comment form, each replaced by a space -- the comment-stripped idiom this tree
 * already pins with (`transferStore.test.ts`). It exists here because the headers of the files under test PROSE about
 * `localStorage`, `watch` and `onMounted` while their code no longer contains them, and a negative test must read the
 * code, not the prose. */
const codeOnly = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
const countIn = (source: string, needle: string) => source.split(needle).length - 1;

interface StorageStub {
  writes: string[];
  get(k: string): string | null;
}

function installStorage(): StorageStub {
  const data = new Map<string, string>();
  const writes: string[] = [];
  const storage = {
    writes,
    get: (k: string) => data.get(k) ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, String(v));
      writes.push(k);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  return storage;
}

const countWrites = (writes: string[], key: string) => writes.filter((k) => k === key).length;

/** One fresh app: a fresh Pinia (so the store setup, and every watch inside it, registers afresh) and N mounted
 *  halves -- N calls of `useSession()`, which is what the two layouts do. */
function freshApp(mounts: number): { store: ReturnType<typeof useAssistantSessionStore>; halves: UseSessionReturn[] } {
  setActivePinia(createPinia());
  const halves = Array.from({ length: mounts }, () => useSession());
  return { store: useAssistantSessionStore(), halves };
}

const flush = async () => {
  await nextTick();
  await nextTick();
};

let storage: StorageStub;

beforeEach(() => {
  storage = installStorage();
  setActivePinia(createPinia());
});

afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
  delete (globalThis as { fetch?: unknown }).fetch;
});

describe('assistantSessionStore (the assistant brain, one per app)', () => {
  it('is ONE store: 0 second instance for the second mount, and each id is its own', () => {
    const store = useAssistantSessionStore();
    expect(store.$id).toBe('assistantSession');
    expect(useAssistantSessionStore()).toBe(store);
    // The id is NOT `session`: `src/stores/session.ts` already owns `defineStore('session', ...)` (the login redirect
    // and logout store), and two stores under one id in one Pinia would BE one store.
    expect(useAssistantRequestStore().$id).toBe('assistantRequest');
  });

  it('boots ONE session, not one per mount: two halves share the first tab', () => {
    const { store } = freshApp(2);
    expect(store.sessionList().length, 'two mounts, one boot session').toBe(1);
    expect(countWrites(storage.writes, SESSIONS_KEY), 'the boot save happened once').toBe(1);
    expect(store.activeId).not.toBeNull();
  });

  it('(a) two useSession() calls read the SAME session object and the SAME selection set', () => {
    const { halves } = freshApp(2);
    const [a, b] = [halves[0]!, halves[1]!];
    expect(a.session.value).toBe(b.session.value);
    expect(a.selected.value).toBe(b.selected.value);
    expect(a.activeId.value).toBe(b.activeId.value);
  });

  it("(b) a draft typed through one accessor is the other accessor's draft", () => {
    const { halves, store } = freshApp(2);
    const [a, b] = [halves[0]!, halves[1]!];
    a.msgInput.value = 'typed on the mobile half';
    expect(b.msgInput.value).toBe('typed on the mobile half');
    expect(store.msgInput).toBe('typed on the mobile half');
  });

  it('(b) a checkbox ticked through one accessor is ticked for the other', () => {
    const { halves } = freshApp(2);
    const [a, b] = [halves[0]!, halves[1]!];
    a.toggle(3);
    expect(b.sel(3)).toBe(true);
    expect(b.selected.value.has(3)).toBe(true);
  });

  it("(b) a message appended by one half is in the other half's session, saved once", async () => {
    const { halves } = freshApp(2);
    const [a, b] = [halves[0]!, halves[1]!];
    a.session.value.items = [{ seq: 1, role: 'user', content: 'shared', hidden: false }];
    await flush();
    expect(b.session.value.items.map((it) => it.content)).toEqual(['shared']);
    const saved = JSON.parse(storage.get(SESSIONS_KEY) ?? '{}') as Record<string, { items: { content: string }[] }>;
    const ids = Object.keys(saved);
    expect(ids.length, 'ONE session row in the store').toBe(1);
    expect(saved[ids[0]!]!.items.map((it) => it.content)).toEqual(['shared']);
  });

  it('(c) the endpoint write chain does NOT double when both halves are mounted', async () => {
    const one = freshApp(1);
    one.halves[0]!.endpoint.value = 'http://one-half.test/v1';
    await flush();
    const writesWithOneHalf = countWrites(storage.writes, ENDPOINT_KEY);

    storage = installStorage();
    const two = freshApp(2);
    two.halves[0]!.endpoint.value = 'http://two-halves.test/v1';
    await flush();
    const writesWithTwoHalves = countWrites(storage.writes, ENDPOINT_KEY);

    // The number is the watcher's own normalization re-run (the trim-and-refill write re-triggers the SAME watcher
    // once) -- the claim is that the second mount adds 0 write: one endpoint watcher per app, where the two mounts
    // used to hold one each.
    expect(writesWithTwoHalves, '0 write added by the second half').toBe(writesWithOneHalf);
    expect(two.halves[1]!.endpoint.value, 'the half that never wrote reads the new endpoint').toBe(
      'http://two-halves.test/v1',
    );
  });

  it('(c) one session change saves once, whatever number of halves watch it', async () => {
    const two = freshApp(2);
    const before = countWrites(storage.writes, SESSIONS_KEY);
    two.halves[0]!.session.value.items = [{ seq: 1, role: 'user', content: 'one write', hidden: false }];
    await flush();
    expect(countWrites(storage.writes, SESSIONS_KEY) - before, 'one deep save-watch, not one per mount').toBe(1);
    expect(two.store.sessionsSig, 'the TabBar signal moved once per change').toBeGreaterThan(0);
  });

  it('(c) a mode flip with BOTH ControlsRow halves mounted fetches /models ONCE', async () => {
    const urls: string[] = [];
    (globalThis as { fetch?: unknown }).fetch = async (url: unknown) => {
      urls.push(String(url));
      return { ok: true, json: async () => ({ data: [{ id: 'model-a' }, { id: 'model-b' }] }) };
    };

    freshApp(2);
    const requestStore = useAssistantRequestStore();
    const request = useRequestSettings();
    // Two mounted `ControlsRow`s: the desktop half's and the mobile half's.
    const openDesktop = ref(false);
    const openMobile = ref(false);
    useModelList({
      endpoint: () => requestStore.endpoint,
      keyInput: () => requestStore.keyInput,
      settingsOpen: () => openDesktop.value,
      openaiMode: () => request.openaiMode.value,
    });
    useModelList({
      endpoint: () => requestStore.endpoint,
      keyInput: () => requestStore.keyInput,
      settingsOpen: () => openMobile.value,
      openaiMode: () => request.openaiMode.value,
    });

    request.openaiMode.value = true;
    await flush();
    expect(urls.length, 'ONE fetch for one mode flip, not one per ControlsRow').toBe(1);
    expect(requestStore.models).toEqual(['model-a', 'model-b']);
  });

  it('(c) opening the settings dialog wakes ONE fetch, and only the half that opened it', async () => {
    const urls: string[] = [];
    (globalThis as { fetch?: unknown }).fetch = async (url: unknown) => {
      urls.push(String(url));
      return { ok: true, json: async () => ({ data: [] }) };
    };

    freshApp(2);
    const requestStore = useAssistantRequestStore();
    const request = useRequestSettings();
    // Each half's `settingsOpen` is its OWN ref (it stands in `AssistantChat.vue`, per mount, by ruling) -- so only
    // the half that opened can wake the shared list.
    const openDesktop = ref(false);
    const openMobile = ref(false);
    useModelList({
      endpoint: () => requestStore.endpoint,
      keyInput: () => requestStore.keyInput,
      settingsOpen: () => openDesktop.value,
      openaiMode: () => request.openaiMode.value,
    });
    useModelList({
      endpoint: () => requestStore.endpoint,
      keyInput: () => requestStore.keyInput,
      settingsOpen: () => openMobile.value,
      openaiMode: () => request.openaiMode.value,
    });

    openDesktop.value = true;
    await flush();
    expect(urls.length, 'the half that never opened its dialog fetched 0 times').toBe(1);
  });

  it('(c) the reply-slot counter is app-wide: 0 chance of the same __rid in two halves', () => {
    const store = useAssistantSessionStore();
    expect(store.nextRid()).toBe('rid1');
    expect(store.nextRid()).toBe('rid2');
    // The two locals `useSend.ts` used to keep per call are the store's now.
    expect(countIn(useSendSource, 'brain.nextRid()')).toBe(1);
    expect(countIn(useSendSource, 'brain.beginReply()')).toBe(1);
    expect(countIn(useSendSource, 'brain.endReply(controller)')).toBe(1);
    expect(codeOnly(useSendSource)).not.toContain('let ridN');
    expect(codeOnly(useSendSource)).not.toContain('let activeController');
  });
});

describe('the accessor and the app-wide listener, pinned as source text', () => {
  it('useSession() is an accessor: 0 ref made there, 0 watch registered there, 0 mount hook', () => {
    expect(codeOnly(useSessionSource)).not.toContain('watch(');
    expect(codeOnly(useSessionSource)).not.toContain('onMounted');
    expect(codeOnly(useSessionSource)).not.toContain('= ref(');
    expect(countIn(useSessionSource, 'storeToRefs(')).toBe(1);
    // `useStoredEndpoint()` hands back the store's ref and holds no watcher and no storage read of its own.
    expect(codeOnly(useStoredEndpointSource)).not.toContain('watch(');
    expect(codeOnly(useStoredEndpointSource)).not.toContain('localStorage');
  });

  it('the four session watches stand ONCE, in the store setup; the store has 0 mount hook', () => {
    expect(countIn(codeOnly(assistantSessionStoreSource), 'watch(')).toBe(4);
    expect(countIn(codeOnly(assistantSessionStoreSource), 'onMounted')).toBe(0);
    // Two `ensure();` call sites, both single-run: the boot at the end of the store setup, and the last-tab-closed
    // branch inside `closeSession`.
    expect(countIn(codeOnly(assistantSessionStoreSource), 'ensure();')).toBe(2);
  });

  it('the window drop guard attaches ONCE and detaches once, by reference count, with a named reset', () => {
    expect(countIn(windowDropGuardSource, 'if (guards++ === 0)')).toBe(1);
    expect(countIn(windowDropGuardSource, 'if (--guards === 0)')).toBe(1);
    expect(countIn(windowDropGuardSource, 'export function resetWindowDropGuard')).toBe(1);
  });
});

/*
 * 2026-12-20 (THE STOP ACT, the owner's ordered "Stop button for chat", closing the row 11 finding: beginReply
 * aborted only the PREVIOUS stream fetch; an abandoned reply kept the model server generating).
 *
 * WHAT THIS BLOCK ASKS, live where the harness can reach it (0 mount, stubbed `fetch`, real `useSend`/`streamChat`
 * code): the store's `stopReply()` over an idle app and over a live stream; the partial-reply KEEP (the slot
 * stays with state 'stopped' and every streamed byte), against the superseded DROP which stands UNMOVED; the
 * stop-after-end 0-op; the busy clear with the end-of-reply semantics; and two mounted halves pressing the ONE
 * singleton with 0 double abort. THE FETCH STUB IS 0 network: `afterEach` already drops the `fetch` global.
 *
 * 2026-12-20 (fixes 1-4 of the owner's ordered Stop review, the four findings he handed back on the act above) --
 * the block grew the pin each one closes: (1) the kept partial saved under its OWN session id across a mid-stream
 * tab switch; (2) `busy` ref-counted, so a superseded reply releases only its own controller and 0 newer busy is
 * cleared; (3) an error that lands on a slot being stopped STANDS -- 0 'stopped' mark over it, 0 positive toast for
 * it; (4) the SSE flush at the cut in `llm.ts`, asked live through the real `streamChat` over a scripted stream,
 * kept half and dropped half both named. Every number below is re-taken by the run, 0 inherited.
 */
describe('THE STOP ACT (2026-12-20, the user-facing abort of the live reply)', () => {
  /** Counts the `abort` events a controller's signal actually fires -- the "how many aborts" number is measured
   *  off the signal, not off a call count. */
  function abortCount(controller: AbortController): { n: number } {
    const c = { n: 0 };
    controller.signal.addEventListener('abort', () => {
      c.n++;
    });
    return c;
  }

  /** A `fetch` stub whose SSE stream NEVER ends on its own: `streamChat` only leaves the read loop when the
   *  reader hangs up -- the shape a live generation has. `doneStream` variant answers `[DONE]` after one chunk. */
  function installEndlessFetch(): void {
    (globalThis as { fetch?: unknown }).fetch = async (_url: unknown, init?: { signal?: AbortSignal }) => {
      const signal = init?.signal;
      let n = 0;
      const chunk = (text: string): Uint8Array =>
        new TextEncoder().encode(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`);
      return {
        ok: true,
        body: {
          getReader: () => ({
            read: async (): Promise<{ done: boolean; value?: Uint8Array }> => {
              if (signal?.aborted) throw new Error('aborted by signal');
              await new Promise((r) => setTimeout(r, 15));
              if (signal?.aborted) throw new Error('aborted by signal');
              if (n === 0) {
                n++;
                return { done: false, value: chunk('Alpha ') };
              }
              return { done: false, value: chunk(' tail') };
            },
          }),
        },
      };
    };
  }
  function installDoneFetch(): void {
    (globalThis as { fetch?: unknown }).fetch = async (_url: unknown, _init?: { signal?: AbortSignal }) => ({
      ok: true,
      body: {
        getReader: () => {
          let n = 0;
          return {
            read: async (): Promise<{ done: boolean; value?: Uint8Array }> => {
              if (n === 0) {
                n++;
                return {
                  done: false,
                  value: new TextEncoder().encode(
                    `data: ${JSON.stringify({ choices: [{ delta: { content: 'Whole answer' } }] })}\n\n`,
                  ),
                };
              }
              if (n === 1) {
                n++;
                return { done: false, value: new TextEncoder().encode('data: [DONE]\n\n') };
              }
              return { done: true };
            },
          };
        },
      },
    });
  }

  /** One live `useSend` wired exactly as `AssistantChat.vue` wires it. */
  function wireSend(halves: UseSessionReturn[]) {
    const st = halves[0]!;
    const rt = useRequestSettings();
    const payload = computed(() => ({ messages: buildMessages(st.session.value), stream: true }));
    return useSend({ ...st, payload, requestExtra: rt.requestExtra });
  }

  const waitStream = async (pred: () => boolean, ms = 3000): Promise<boolean> => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      if (pred()) return true;
      await new Promise((r) => setTimeout(r, 20));
    }
    return false;
  };

  /** ONE SSE `data:` line of the shape `llm.ts` reads. */
  const sseLine = (content: string): string => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}`;

  /** A `fetch` stub that hands out a SCRIPTED list of SSE chunks and then CLOSES the stream -- or throws the named
   *  error, the shape an abort / a hung-up connection has. A `Uint8Array` entry goes out byte-exact, which is how
   *  the multi-byte cut below is spelled. */
  function installScriptedFetch(chunks: (string | Uint8Array)[], failWith?: string): void {
    (globalThis as { fetch?: unknown }).fetch = async () => ({
      ok: true,
      body: {
        getReader: () => {
          let n = 0;
          return {
            read: async (): Promise<{ done: boolean; value?: Uint8Array }> => {
              if (n < chunks.length) {
                const c = chunks[n++]!;
                return { done: false, value: typeof c === 'string' ? new TextEncoder().encode(c) : c };
              }
              if (failWith) throw new Error(failWith);
              return { done: true };
            },
          };
        },
      },
    });
  }

  /** Run the REAL `streamChat` over the scripted stream and collect BOTH answers: the deltas it fed and the error it
   *  threw. 0 of them swallowed by the harness. */
  async function streamOut(
    chunks: (string | Uint8Array)[],
    failWith?: string,
  ): Promise<{ got: string[]; err: string | null }> {
    const got: string[] = [];
    let err: string | null = null;
    installScriptedFetch(chunks, failWith);
    try {
      await streamChat('http://localhost:8080/v1', [], (d) => got.push(d));
    } catch (e) {
      err = e instanceof Error ? e.message : String(e);
    }
    return { got, err };
  }

  /** The live tail of the active session -- the slot a running reply owns. */
  const lastItem = (s: ReturnType<typeof useAssistantSessionStore>) => s.session.items[s.session.items.length - 1];

  it('an idle press is a 0-op: 0 abort, 0 busy write, the ended reply stands un-aborted', () => {
    const { store } = freshApp(1);
    const c = store.beginReply();
    const ev = abortCount(c);
    store.endReply(c); // the normal end-of-reply path
    expect(store.stopReply()).toBe(false); // 0 reply in flight
    expect(ev.n).toBe(0);
    expect(c.signal.aborted).toBe(false);
    expect(store.wasStopped(c)).toBe(false);
  });

  it('stopReply aborts the live controller, clears busy like the end-of-reply path, and keeps the pointer discipline', () => {
    const { store } = freshApp(1);
    const c = store.beginReply();
    const ev = abortCount(c);
    store.busy = true;
    expect(store.stopReply()).toBe(true);
    expect(c.signal.aborted).toBe(true);
    expect(ev.n, 'ONE abort event on the live controller').toBe(1);
    expect(store.busy, 'busy clears with the stop, the way the `finally` clears it').toBe(false);
    expect(store.wasStopped(c)).toBe(true);
    // the pointer was released under the `endReply` identity rule: a second press 0-ops and a newer controller
    // was never in the stopped set
    expect(store.stopReply()).toBe(false);
    expect(ev.n).toBe(1);
    const c2 = store.beginReply();
    expect(store.wasStopped(c2)).toBe(false);
    store.endReply(c2);
  });

  it('two mounted halves, ONE singleton, ONE abort: pressing through both accessors aborts the live stream once', () => {
    const { store, halves } = freshApp(2);
    expect(halves.length).toBe(2);
    const c = store.beginReply();
    const ev = abortCount(c);
    const s1 = useAssistantSessionStore();
    const s2 = useAssistantSessionStore();
    expect(s1).toBe(s2);
    s1.stopReply();
    s2.stopReply(); // the other half's press arrives after the pointer release -- 0-op
    expect(ev.n).toBe(1);
  });

  it('a stopped stream KEEPS its partial slot -- state stopped, every byte that arrived, 0 drop; busy clears', async () => {
    installEndlessFetch();
    const { store, halves } = freshApp(1);
    const sd = wireSend(halves);
    halves[0]!.msgInput.value = 'hello';
    const inFlight = sd.send();
    const streamed = await waitStream(() => {
      const last = store.session.items[store.session.items.length - 1];
      return !!last && last.role === 'assistant' && last.content.length > 0;
    });
    expect(streamed, 'the stub streamed a partial answer').toBe(true);
    const slot = store.session.items[store.session.items.length - 1]!;
    const rid = slot.__rid;
    expect(rid, 'the live slot carries its __rid').toBeTruthy();
    expect(store.stopReply()).toBe(true);
    await inFlight;
    const kept = store.session.items.find((x) => x.__rid === rid);
    expect(kept, 'the partial slot STAYS in the session').toBeTruthy();
    expect(kept!.state, 'the visible mark the house state-word idiom brackets').toBe('stopped');
    expect(kept!.content.startsWith('Alpha'), 'the first streamed chunk stands').toBe(true);
    expect(kept!.content.length, 'at least every byte that had arrived stands kept').toBeGreaterThanOrEqual(
      'Alpha '.length,
    );
    expect(store.busy).toBe(false);
  });

  it('the superseded DROP stands UNMOVED: a newer reply aborts the old one, its orphan slot leaves, the new reply is then stopped and kept', async () => {
    installEndlessFetch();
    const { store, halves } = freshApp(1);
    const sd = wireSend(halves);
    halves[0]!.msgInput.value = 'first';
    const first = sd.send();
    const rids: string[] = [];
    const streamedFirst = await waitStream(() => {
      const last = store.session.items[store.session.items.length - 1];
      const ok = !!last && last.role === 'assistant' && !!last.__rid;
      if (ok) rids[0] = last!.__rid!;
      return ok;
    });
    expect(streamedFirst).toBe(true);
    halves[0]!.msgInput.value = 'second';
    const second = sd.send(); // beginReply aborts the first -- NOT a user stop: the superseded path
    const streamedSecond = await waitStream(() => {
      const last = store.session.items[store.session.items.length - 1];
      return !!last && last.role === 'assistant' && !!last.__rid && last.__rid !== rids[0];
    });
    expect(streamedSecond).toBe(true);
    const secondRid = store.session.items[store.session.items.length - 1]!.__rid!;
    await first;
    expect(
      store.session.items.find((x) => x.__rid === rids[0]),
      'the superseded orphan dropped, as it always did',
    ).toBeUndefined();
    expect(store.stopReply()).toBe(true);
    await second;
    const kept = store.session.items.find((x) => x.__rid === secondRid);
    expect(kept!.state).toBe('stopped');
  });

  it('stop AFTER a reply ended: 0-op, the completed slot keeps state complete', async () => {
    installDoneFetch();
    const { halves } = freshApp(1);
    const sd = wireSend(halves);
    halves[0]!.msgInput.value = 'one short';
    await sd.send();
    const last = halves[0]!.session.value.items[halves[0]!.session.value.items.length - 1]!;
    expect(last.state).toBe('complete');
    const store = useAssistantSessionStore();
    expect(store.stopReply()).toBe(false);
    expect(last.state).toBe('complete');
  });

  /* BUG 2 OF THE OWNER'S 1-4 LIST (busy ref-count). The race, pinned step by step with the busy number asked
     after EVERY step: a superseded controller stays live until its OWN `endReply` arrives, so the Stop press of the
     newer reply releases only its own controller and 0 busy of a live send is cleared. */
  it('busy is ref-counted: begin c1, begin c2 (c1 superseded), stop the LIVE one -- busy stands until 0 controller is left', () => {
    const { store } = freshApp(1);
    const c1 = store.beginReply();
    const ev1 = abortCount(c1);
    expect(store.busy, 'beginReply raises busy').toBe(true);
    const c2 = store.beginReply(); // c1 is superseded: aborted here, LIVE until its own `endReply`
    const ev2 = abortCount(c2);
    expect(c1.signal.aborted, 'the supersede abort stands, 0 rule moved').toBe(true);
    expect(ev1.n, 'ONE abort event for the supersede').toBe(1);
    expect(store.busy, 'the newer send is the busy one').toBe(true);
    expect(store.stopReply(), 'the press takes the LIVE controller -- the newer one, 0 the older').toBe(true);
    expect(c2.signal.aborted).toBe(true);
    expect(ev2.n, 'ONE abort event on the stopped controller').toBe(1);
    expect(store.wasStopped(c2)).toBe(true);
    expect(store.wasStopped(c1), 'a controller abandoned by a newer reply stands outside the stopped set').toBe(false);
    expect(store.busy, 'c1 is still in flight -- its rejection is on the way, busy STANDS').toBe(true);
    store.endReply(c1); // c1's own `finally` lands
    expect(store.busy, '0 controller left: busy clears here, not at the press').toBe(false);
  });

  it('release is once-per-controller: a double `endReply` writes 0 second busy, and 0 stop reaches a newer reply', () => {
    const { store } = freshApp(1);
    const c1 = store.beginReply();
    const c2 = store.beginReply();
    store.endReply(c1);
    store.endReply(c1); // the double release
    expect(store.busy, 'c2 is live: 0 second release cleared it').toBe(true);
    store.endReply(c2);
    expect(store.busy).toBe(false);
    store.endReply(c2); // and again, over an empty set
    expect(store.busy, 'a release of a released controller writes 0 busy').toBe(false);
    const c3 = store.beginReply();
    const ev3 = abortCount(c3);
    expect(store.busy).toBe(true);
    expect(store.stopReply()).toBe(true); // ITS controller only
    expect(c3.signal.aborted).toBe(true);
    expect(ev3.n).toBe(1);
    expect(store.busy, 'the last controller released: busy clears').toBe(false);
  });

  /* BUG 2 OF THE OWNER'S 1-4 LIST, the LIVE shape of the same race: the superseded reply's `finally` lands while the
     newer reply is still streaming -- the exact moment the old `busy.value = false` write used to clear a busy flag
     that was not its own. busy is asked after EVERY step. */
  it('busy after every step of a live supersede: the older reply lands its late release, the newer send is STILL busy', async () => {
    installEndlessFetch();
    const { store, halves } = freshApp(1);
    const sd = wireSend(halves);
    halves[0]!.msgInput.value = 'first';
    const first = sd.send();
    const streamedFirst = await waitStream(() => {
      const last = lastItem(store);
      return !!last && last.role === 'assistant' && last.content.length > 0;
    });
    expect(streamedFirst, 'the first reply streamed').toBe(true);
    expect(store.busy, 'one reply in flight').toBe(true);
    const firstRid = lastItem(store)!.__rid!;
    halves[0]!.msgInput.value = 'second';
    const second = sd.send(); // beginReply aborts the first -- its rejection is still on the way
    const streamedSecond = await waitStream(() => {
      const last = lastItem(store);
      return !!last && last.role === 'assistant' && !!last.__rid && last.__rid !== firstRid && last.content.length > 0;
    });
    expect(streamedSecond, 'the second reply streamed').toBe(true);
    expect(store.busy, 'two controllers live: busy stands').toBe(true);
    await first; // the OLDER reply lands its `finally` here, mid the newer stream
    expect(store.busy, 'its release cleared 0 busy of the newer send').toBe(true);
    expect(store.stopReply(), 'the press still finds its target').toBe(true);
    expect(store.busy, '0 controller left after the cut').toBe(false);
    await second;
    expect(store.busy).toBe(false);
    const last = lastItem(store)!;
    expect(last.state, 'the newer reply keeps its stopped partial').toBe('stopped');
  });

  /* BUG 1 OF THE OWNER'S 1-4 LIST (persist the stopped partial). The store's deep save-watch follows the ACTIVE tab,
     so a session switched away mid-stream is saved only by the write the stopped branch makes -- the same guard and
     call the superseded branch beside it already makes. Asked off `localStorage`, not off the in-memory session. */
  it('a tab switch mid-stream still SAVES the kept partial under its own session id', async () => {
    installEndlessFetch();
    const { store, halves } = freshApp(1);
    const sd = wireSend(halves);
    const targetId = store.activeId!;
    halves[0]!.msgInput.value = 'hello';
    const inFlight = sd.send();
    const streamed = await waitStream(() => {
      const last = lastItem(store);
      return !!last && last.role === 'assistant' && last.content.length > 0;
    });
    expect(streamed, 'the stub streamed a partial answer').toBe(true);
    const rid = lastItem(store)!.__rid!;
    store.createSession(targetId, 'a new tab opened while the reply ran');
    expect(store.activeId, 'the owner is on another tab now').not.toBe(targetId);
    expect(store.stopReply()).toBe(true);
    await inFlight;
    const saved = JSON.parse(storage.get(SESSIONS_KEY) ?? '{}') as Record<
      string,
      { items: { __rid?: string; state?: string; content?: string }[] }
    >;
    const row = saved[targetId];
    expect(row, 'the switched-away session still has its row').toBeTruthy();
    const kept = row!.items.find((x) => x.__rid === rid);
    expect(kept, 'the kept partial reached DISK under its own session id').toBeTruthy();
    expect(kept!.state, 'with its stopped mark, not a spinner left mid-flight').toBe('stopped');
    expect(kept!.content!.startsWith('Alpha'), 'the streamed bytes stand in the saved row').toBe(true);
  });

  /* BUG 3 OF THE OWNER'S 1-4 LIST (error precedence). THE ORDER, built live: an error lands on the slot a reply
     owns WHILE that reply is running -- the same write the catch of `useSend.ts` makes (an 'error: ' text and the
     error mark), here made by the test hand so the order is measured and not assumed -- and the Stop press arrives
     after it. The stopped branch must find the error already there and step aside. */
  it('an error that lands on the live slot STANDS against a Stop press: 0 stopped mark over it, 0 positive toast for it', async () => {
    installEndlessFetch();
    notifyCalls.length = 0;
    const { store, halves } = freshApp(1);
    const sd = wireSend(halves);
    halves[0]!.msgInput.value = 'hello';
    const inFlight = sd.send();
    const streamed = await waitStream(() => {
      const last = lastItem(store);
      return !!last && last.role === 'assistant' && last.content.length > 0;
    });
    expect(streamed, 'the stub streamed a partial answer').toBe(true);
    const slot = lastItem(store)!;
    const rid = slot.__rid!;
    slot.content += 'error: upstream hung up';
    slot.state = 'error';
    expect(store.stopReply(), 'the halt still lands, and it still aborts the live stream').toBe(true);
    await inFlight;
    const kept = store.session.items.find((x) => x.__rid === rid)!;
    expect(kept.state, 'the error stands -- a halt must not report a failure as a kept partial').toBe('error');
    expect(kept.content.startsWith('Alpha'), 'the streamed partial stands').toBe(true);
    expect(kept.content.includes('error: upstream hung up'), 'and so stands the text that failed').toBe(true);
    expect(
      notifyCalls.filter((n) => n.type === 'positive').length,
      '0 positive toast answers a stop that actually failed',
    ).toBe(0);
    expect(store.busy, 'the press still released its controller').toBe(false);
  });

  /* BUG 4 OF THE OWNER'S 1-4 LIST (the SSE flush at the cut), asked of the REAL `streamChat` over a scripted
     stream: the KEPT half (every complete `data:` line up to the cut, newline or no newline) and the DROPPED half
     (the incomplete line -- a fragment whose JSON never closed). 0 line is fed twice: each ask names the array. */
  it('the flush keeps a COMPLETE data line the cut left unterminated, and feeds it ONCE', async () => {
    const { got, err } = await streamOut([`${sseLine('First')}\n\n`, sseLine('Cut')]);
    expect(err, 'the stream closed on its own').toBeNull();
    expect(got, 'the drained line + the flushed tail, 0 line twice').toEqual(['First', 'Cut']);
  });

  it('the THROWN end of the same stream feeds the same tail and still throws: the cut keeps its text, the caller keeps its error', async () => {
    const { got, err } = await streamOut([`${sseLine('First')}\n\n`, sseLine('Cut')], 'aborted by signal');
    expect(got, 'the tail is fed BEFORE the error leaves').toEqual(['First', 'Cut']);
    expect(err, '0 write in the flush swallows the reader error').toBe('aborted by signal');
  });

  it('the dropped half of the flush: an incomplete JSON fragment answers 0 delta, exactly as a malformed line always did', async () => {
    const fragment = sseLine('Whole').slice(0, -6); // `data: {"choices":[{"delta":{"content":"Who` -- 0 closing brace
    const { got, err } = await streamOut([`${sseLine('Kept')}\n\n`, fragment]);
    expect(err).toBeNull();
    expect(got, 'the fragment is dropped, the complete line before it stands').toEqual(['Kept']);
  });

  it('the decoder tail is flushed too: a chunk that ends INSIDE a two-byte character, cut before its newline', async () => {
    const all = new TextEncoder().encode(`${sseLine('ok')}\n\n${sseLine('\u00e9')}`);
    const at = all.indexOf(0xc3); // first byte of the two-byte U+00E9 in UTF-8 -- the cut sits INSIDE the character
    expect(at, 'the scripted stream carries the accent').toBeGreaterThan(-1);
    const { got, err } = await streamOut([all.subarray(0, at + 1), all.subarray(at + 1)]);
    expect(err).toBeNull();
    expect(got, 'the byte the decoder held back, and the line whose newline never came').toEqual(['ok', '\u00e9']);
  });

  it('the source shape the act lives in: ONE WeakSet, ONE abort call each side, ONE wasStopped read', () => {
    expect(countIn(codeOnly(assistantSessionStoreSource), 'new WeakSet')).toBe(1);
    expect(countIn(codeOnly(assistantSessionStoreSource), 'abort();')).toBe(2); // beginReply's + stopReply's
    expect(countIn(useSendSource, 'brain.wasStopped(controller)')).toBe(1);
    expect(countIn(useSendSource, "live.state = 'stopped'")).toBe(1);
    expect(countIn(useSendSource, 'brain.beginReply()')).toBe(1);
    expect(countIn(useSendSource, 'brain.endReply(controller)')).toBe(1);
    // 2026-12-20, the four fixes of the owner's ordered 1-4 list, pinned as source text beside the live asks above:
    // (1) the stopped branch reaches `saveSession` with the same guard the superseded branch makes -- TWO such guards;
    // (2) `busy` clears in the store only at 0 live controller, and the Stop press writes 0 busy of its own;
    // (3) the stopped branch is guarded on the error state -- the settled-state line and the stop line read the same
    //     guard, so an error the catch set cannot be re-marked and 0 toast sits under it;
    // (4) `llm.ts` flushes once, through ONE handler and ONE drain, under ONE `finally`.
    expect(countIn(useSendSource, 'if (target !== session.value) saveSession(target);')).toBe(2);
    expect(countIn(useSendSource, "if (stopped && live.state !== 'error')")).toBe(1);
    expect(countIn(codeOnly(useSendSource), 'busy.value = false')).toBe(0);
    expect(countIn(codeOnly(assistantSessionStoreSource), 'if (liveControllers.size === 0) busy.value = false;')).toBe(
      1,
    );
    expect(countIn(codeOnly(assistantSessionStoreSource), 'liveControllers.delete(controller);')).toBe(1);
    expect(countIn(llmSource, 'buf += dec.decode();')).toBe(1);
    // the asked shape, not one spelling of it: the sheet carries `stream: true` twice -- the request body's SSE flag
    // and the reader's streaming decode -- and only the SECOND of them is this fix's business
    expect(countIn(codeOnly(llmSource), 'dec.decode(value, { stream: true })')).toBe(1);
    expect(countIn(codeOnly(llmSource), '} finally {')).toBe(1);
    expect(countIn(codeOnly(llmSource), 'const handleLine')).toBe(1);
    expect(countIn(codeOnly(llmSource), 'const drain')).toBe(1);
    expect(countIn(codeOnly(llmSource), 'handleLine(tail)')).toBe(1);
  });
});
