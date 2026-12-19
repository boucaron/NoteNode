import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick, ref } from 'vue';

import { useAssistantSessionStore } from './assistantSessionStore';
import { useAssistantRequestStore } from './assistantRequestStore';
import { useSession } from '../features/assistant/composables/useSession';
import type { UseSessionReturn } from '../features/assistant/composables/useSession';
import { useModelList } from '../features/assistant/composables/useModelList';
import { useRequestSettings } from '../features/assistant/composables/useRequestSettings';
// Vite `?raw` (the `editorStore.test.ts` / `transferStore.test.ts` idiom: no `node:fs`, 0 jsdom, 0 mount --
// `vitest.config.ts` runs `environment: 'node'`). The single-run claims about the accessor and about the drop guard
// are claims about source text, and this harness mounts nothing.
import assistantSessionStoreSource from './assistantSessionStore?raw';
import useSessionSource from '../features/assistant/composables/useSession?raw';
import useStoredEndpointSource from '../features/assistant/composables/useStoredEndpoint?raw';
import useSendSource from '../features/assistant/composables/useSend?raw';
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
