import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';

import { useAssistantRequestStore } from './assistantRequestStore';

/*
 * 2026-12-19 (REMAINS row 3 item 1, the owner's ordered FIX): the pins of the MODEL DEFAULT resolution.
 *
 * THE CLAIM PINNED, in the three shapes the fix named:
 *  (1) a stored model wins over the list -- even when a fetch lands with a different first entry;
 *  (2) empty storage + a fetched list -> the list's FIRST USABLE entry (first non-blank id after trim);
 *  (3) the list unavailable (never fetched, or a fetch that failed or listed nothing) -> the named last-resort
 *      literal, standing ONLY under the condition the header block of `./assistantRequestStore.ts` spells out.
 *
 * THE HARNESS, house-shape, 0 new dependency: `vitest.config.ts` runs `environment: 'node'`, so the file brings
 * its own `localStorage` stub (the `installStorage` shape of `./assistantSessionStore.test.ts`) and its own
 * `fetch` stub (the `/models` stub of the same file), and 0 jsdom appears. `flush()` is the same double
 * `nextTick` that file uses, because the re-resolve is a `watch(models)` and a watch lands on the tick.
 */

// 2026-12-19 (REMAINS row 3 item 2): the storage key this file seeds moved with the namespace unification --
// it read the bare 'model' until that act; the store's reader is `notenode.model` now.
const MODEL_KEY = 'notenode.model';
const LAST_RESORT = 'Tiel-Coder-35B-A3B-UD-IQ3_XXS';

interface StorageStub {
  set(k: string, v: string): void;
  get: (k: string) => string | null;
}

function installStorage(): StorageStub {
  const data = new Map<string, string>();
  const storage = {
    set: (k: string, v: string) => {
      data.set(k, String(v));
    },
    get: (k: string) => data.get(k) ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, String(v));
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  return storage;
}

/** A `/models` server that lists the ids given, in the OpenAI shape `listModels` reads (it sorts them itself). */
function installModelsFetch(ids: string[]): string[] {
  const urls: string[] = [];
  (globalThis as { fetch?: unknown }).fetch = async (url: unknown) => {
    urls.push(String(url));
    return { ok: true, json: async () => ({ data: ids.map((id) => ({ id })) }) };
  };
  return urls;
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

describe('assistantRequestStore model default (REMAINS row 3 item 1)', () => {
  it('(3) nothing stored + the list never fetched -> the named last resort', () => {
    const store = useAssistantRequestStore();
    expect(store.modelInput).toBe(LAST_RESORT);
    expect(store.models).toEqual([]);
  });

  it('(1) a stored model wins over the list, before and after a fetch lands', async () => {
    storage.set(MODEL_KEY, 'my-stored-model');
    installModelsFetch(['listed-a', 'listed-b']);

    const store = useAssistantRequestStore();
    expect(store.modelInput).toBe('my-stored-model');

    await store.fetchModels();
    await flush();

    expect(store.models).toEqual(['listed-a', 'listed-b']);
    expect(store.modelInput, 'the list landed and the stored value stood').toBe('my-stored-model');
    expect(store.requestExtra().model).toBe('my-stored-model');
  });

  it('(2) empty storage + a fetched list -> the first entry, request body included', async () => {
    installModelsFetch(['first-one', 'second-one']);

    const store = useAssistantRequestStore();
    expect(store.modelInput, 'boot: the list is not asked yet, so the last resort shows').toBe(LAST_RESORT);

    await store.fetchModels();
    await flush();

    expect(store.modelInput).toBe('first-one');
    expect(store.requestExtra().model).toBe('first-one');
  });

  it('(2) "usable" means non-blank after trim: a whitespace-only id is skipped', async () => {
    installModelsFetch(['   ', 'beta']);

    const store = useAssistantRequestStore();
    await store.fetchModels();
    await flush();

    expect(store.modelInput).toBe('beta');
  });

  it('(3) a FAILED fetch re-seeds nothing: the last resort stands, and 0 request beyond the one press', async () => {
    (globalThis as { fetch?: unknown }).fetch = async () => ({
      ok: false,
      status: 500,
      text: async () => 'server down',
    });

    const store = useAssistantRequestStore();
    await store.fetchModels();
    await flush();

    expect(store.modelInput).toBe(LAST_RESORT);
    expect(store.models).toEqual([]);
    expect(store.modelsError).toContain('500');
  });

  it('0 new request: one press of the three known triggers answers exactly one GET /models', async () => {
    const urls = installModelsFetch(['only-one']);
    const store = useAssistantRequestStore();

    await store.fetchModels();
    await flush();

    expect(urls.length).toBe(1);
    expect(urls[0]).toContain('/models');
  });
});

/*
 * 2026-12-20 (the "thinking streams, no answer" debug -- the ScopedChat2 fix `19eb3de` ported): the pins of the
 * BUILT-IN-TOOLS DEFAULT.
 *
 * THE CLAIM PINNED: the request body this store builds carries 0 `tools` key on a fresh profile, and a persisted
 * 'true' restores both tools. THE FAULT BEHIND IT, re-taken at this stop on 127.0.0.1:8080 with
 * qwen3.8-flash-next-iq3_xxs and this body (the capture lines themselves stand in
 * `../features/assistant/realCapturedStreamShape.test.ts`): with the tools offered by default the same prompt
 * answered as a `finish_reason: "tool_calls"` turn carrying 0 content delta -- 0 tool loop in this client, so
 * `useSend.ts` settled '(empty response)'; the same body with 0 `tools` answered `finish_reason: "stop"` and 34
 * content deltas.
 *
 * WHY 0 PIN HERE MOVED: `grep -rn "useTools|tools" src --include=*.test.ts` answered 0 pin of the tools-in-body
 * behavior on this tree before this block (the only row mentioning the key was `./legacyStorageMigration.test.ts`'
 * legacy-key map, untouched) -- every row below is an ADDITION, standing beside the model-default block above
 * rather than rewriting it.
 */
describe('assistantRequestStore built-in tools default OFF (2026-12-20)', () => {
  it('a fresh profile: the toggle reads OFF and the request body carries 0 `tools` key', () => {
    const store = useAssistantRequestStore();
    expect(store.useTools).toBe(false);
    const extra = store.requestExtra();
    expect(extra.tools, '0 `tools` key in the body at all -- not an empty array').toBeUndefined();
    expect('tools' in extra).toBe(false);
    // 0 other default moved: the two tool toggles and the llama.cpp fields stand as they were.
    expect(store.toolsTime).toBe(true);
    expect(store.toolsInfo).toBe(true);
    expect(extra.reasoning_format).toBe('auto');
  });

  it('a persisted true restores both built-in tools -- a fresh press or a `fcp_use_tools` row copied by the migration, the same key read', () => {
    storage.set('notenode.useTools', 'true');
    const store = useAssistantRequestStore();
    expect(store.useTools).toBe(true);
    const tools = store.requestExtra().tools!;
    expect(tools.map((t) => t.function.name).sort()).toEqual(['get_datetime', 'get_info']);
  });

  it('a persisted true still honors a single tool toggle: one tool off answers one tool in the body', () => {
    storage.set('notenode.useTools', 'true');
    storage.set('notenode.toolTime', 'false');
    const store = useAssistantRequestStore();
    const tools = store.requestExtra().tools!;
    expect(tools.map((t) => t.function.name)).toEqual(['get_info']);
  });

  it('a persisted false answers 0 tool too, and `resetRequestSettings` restores the OFF default and clears the key', () => {
    storage.set('notenode.useTools', 'false');
    const store = useAssistantRequestStore();
    expect(store.useTools).toBe(false);
    expect(store.requestExtra().tools).toBeUndefined();

    storage.set('notenode.useTools', 'true');
    store.useTools = true;
    store.resetRequestSettings();
    expect(store.useTools, 'the reset lands on the 2026-12-20 default').toBe(false);
    expect(store.requestExtra().tools).toBeUndefined();
    expect(
      storage.get('notenode.useTools'),
      'the reset removes the row, so the OFF default survives a reload',
    ).toBeNull();
  });
});
