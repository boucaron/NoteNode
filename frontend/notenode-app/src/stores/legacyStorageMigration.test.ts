import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import {
  migrateLegacyStorage,
  LEGACY_KEY_MAP,
  LEGACY_LOCALE_KEY,
  APP_LOCALE_KEY,
  MIGRATION_MARKER_KEY,
  VITOR_TO_APP_LOCALE,
} from './legacyStorageMigration';

/*
 * 2026-12-19 (REMAINS row 3 item 2, the owner's ordered FIX): the pins of the ONE-TIME boot migration.
 *
 * WHAT THIS FILE PROVES, in the four shapes the fix pinned:
 *  (a) EVERY inventoried key maps: each legacy row of the inventory in `./legacyStorageMigration.ts` lands on its
 *      `notenode.*` twin with the value byte-identical -- the twelve plain copies plus the locale row, whose value
 *      converts form (`fr_FR` -> `fr`) because `notenode.locale` is `src/i18n/locale.ts`'s key with that file's
 *      spellings;
 *  (b) a stored NEW value wins: a `notenode.*` key that already holds a fact is never overwritten by its legacy row;
 *  (c) legacy untouched: 0 legacy row is deleted or blanked -- the copies stay in storage until the owner names
 *      their removal;
 *  (d) IDEMPOTENCE: the second run answers 0 writes and changes 0 value, and a key the user cleared after the
 *      migration (marker present, new key absent, legacy row still on disk) is NOT resurrected.
 *
 * THE HARNESS: the `installStorage` stub shape of `./assistantSessionStore.test.ts` (a Map, a `writes` trail),
 * since `vitest.config.ts` runs `environment: 'node'` and there is no browser to borrow. 0 new dependency.
 */

interface StorageStub {
  writes: string[];
  seed: (k: string, v: string) => void;
  get: (k: string) => string | null;
  removeItem: (k: string) => void;
}

function installStorage(): StorageStub {
  const data = new Map<string, string>();
  const writes: string[] = [];
  const storage = {
    writes,
    seed: (k: string, v: string) => {
      data.set(k, String(v)); // pre-boot content: what an old run left on disk
    },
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

let storage: StorageStub;

beforeEach(() => {
  storage = installStorage();
});

afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe('legacyStorageMigration (REMAINS row 3 item 2, the one namespace)', () => {
  it('(a) every inventoried legacy key maps to its notenode.* twin, value byte-identical', () => {
    const legacyValues: Record<string, string> = {
      apiKey: 'secret-key',
      model: 'Some-Model',
      fcp_endpoint: 'http://localhost:8080/v1',
      fcp_thinking_level: 'high',
      fcp_return_progress: 'false',
      fcp_sse_ping_interval: '2',
      fcp_use_tools: 'false',
      fcp_tool_time: 'true',
      fcp_tool_info: 'false',
      fcp_openai_mode: 'true',
      fcp_sessions: '{"s1":{"id":"s1","title":"kept blob"}}',
      fcp_active: 's1',
    };
    for (const [k, v] of Object.entries(legacyValues)) storage.seed(k, v);
    storage.seed(LEGACY_LOCALE_KEY, 'fr_FR');

    const copied = migrateLegacyStorage();

    expect(copied, '12 plain copies + 1 locale row').toBe(13);
    for (const [legacy, fresh] of Object.entries(LEGACY_KEY_MAP)) {
      expect(storage.get(fresh), `the copy of ${legacy}`).toBe(legacyValues[legacy]);
    }
    expect(storage.get(APP_LOCALE_KEY), 'the locale row converts form, not value-meaning').toBe('fr');
    expect(Object.keys(VITOR_TO_APP_LOCALE).length).toBe(9);
  });

  it('(c) 0 legacy row is deleted or blanked -- the copies stay until the owner names their removal', () => {
    storage.seed('model', 'old-model');
    storage.seed('fcp_sessions', '{"s1":{"id":"s1"}}');
    storage.seed(LEGACY_LOCALE_KEY, 'de_DE');

    migrateLegacyStorage();

    expect(storage.get('model')).toBe('old-model');
    expect(storage.get('fcp_sessions')).toBe('{"s1":{"id":"s1"}}');
    expect(storage.get(LEGACY_LOCALE_KEY)).toBe('de_DE');
    expect(storage.writes, 'the only deletes a migration may do are 0 deletes').not.toContain('model');
  });

  it('(b) a stored NEW value wins over its legacy row, and the legacy row still stands', () => {
    storage.seed('model', 'legacy-model');
    storage.seed('notenode.model', 'new-model');

    migrateLegacyStorage();

    expect(storage.get('notenode.model')).toBe('new-model');
    expect(storage.get('model')).toBe('legacy-model');
  });

  it('(d) idempotence: the second run copies 0 keys and writes 0 keys', () => {
    storage.seed('apiKey', 'k');
    storage.seed('model', 'm');
    storage.seed(LEGACY_LOCALE_KEY, 'en_US');

    expect(migrateLegacyStorage()).toBe(3);
    const writesAfterFirst = [...storage.writes];

    expect(migrateLegacyStorage(), 'second boot changes nothing').toBe(0);
    expect(migrateLegacyStorage(), 'third boot changes nothing').toBe(0);
    expect(storage.writes, '0 write after the marker landed').toEqual(writesAfterFirst);
  });

  it('(d) a key the user CLEARED after the migration is not resurrected by a later boot', () => {
    storage.seed('model', 'legacy-model');
    migrateLegacyStorage(); // copies 'model' -> 'notenode.model' and sets the marker

    storage.removeItem('notenode.model'); // the user's clear (clearModel), post-migration

    expect(migrateLegacyStorage()).toBe(0);
    expect(storage.get('notenode.model'), 'the marker stands: no re-copy, no resurrection').toBeNull();
  });

  it('an unrecognised scopechat value copies nothing rather than poisoning the new key', () => {
    storage.seed(LEGACY_LOCALE_KEY, 'xx_YY');

    expect(migrateLegacyStorage()).toBe(0);
    expect(storage.get(APP_LOCALE_KEY)).toBeNull();
  });

  it('a fresh device with 0 legacy rows still lands the marker once, then 0 change', () => {
    expect(migrateLegacyStorage()).toBe(0);
    expect(storage.get(MIGRATION_MARKER_KEY)).not.toBeNull();
    expect(storage.writes).toEqual([MIGRATION_MARKER_KEY]);

    expect(migrateLegacyStorage()).toBe(0);
    expect(storage.writes).toEqual([MIGRATION_MARKER_KEY]);
  });

  it('no storage object at all (the node harness): 0 copies, 0 throw', () => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
    expect(migrateLegacyStorage()).toBe(0);
  });
});
