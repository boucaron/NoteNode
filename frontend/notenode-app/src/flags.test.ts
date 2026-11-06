import { describe, it, expect, vi, afterEach } from 'vitest';

import { FEATURE_FLAG_DEFAULTS, featureEnabled } from './flags';
import { historyPanelColumns } from './features/history/historyPanelColumns';

// The `?raw` reads this file's facts from, the same shape `useVersionRestore.test.ts` uses for `HistoryDialog.vue`:
// a `?raw` import is a module-level read, so the source text arrives at import time.
import flagsFileSource from './flags?raw';
import panelColumnsFileSource from './features/history/historyPanelColumns?raw';
import historyDialogFileSource from './features/history/HistoryDialog.vue?raw';
import envExampleFileSource from '../.env.example?raw';

/**
 * P8 FEATURE FLAGS, pinned as data (2026-11-06, `ASK 112` ruled "(A)" on the owner's word).
 *
 * WHAT THIS FILE IS FOR. `ASK 112` asked which flag mechanism `P8` would use, and the owner chose shape (A): one
 * small file (`src/flags.ts`) reading `import.meta.env`, one env key per feature. A flag nobody can flip is a flag
 * nobody verifies, so these tests hold BOTH states of `R8.1`'s key and read what the history table becomes in each:
 * the four columns its pins already name, and the three it held before `R8.1` landed. `vi.stubEnv` is what makes the
 * OFF state reachable, because it writes `import.meta.env` - the object `./flags.ts` reads when no env is handed to
 * it, which is the same path the shipped application walks.
 *
 * NOTHING HERE touches the backend, a browser, a login, a fetch or SQL. No HTTP client, no `/api/` literal.
 */

const KEY = 'VITE_FEATURE_HISTORY_DIFF';
const SWITCH_READ = "featureEnabled('VITE_FEATURE_HISTORY_DIFF')";

describe('src/flags.ts (P8, ASK 112 "(A)", 2026-11-06)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;
  const count = (source: string, needle: string) => source.split(needle).length - 1;

  it('the defaults table names every flag this app owns, and names it ON because `R8.1` is landed', () => {
    expect(FEATURE_FLAG_DEFAULTS).toEqual({ VITE_FEATURE_HISTORY_DIFF: true });
    expect(Object.keys(FEATURE_FLAG_DEFAULTS)).toEqual([KEY]);
  });

  it('an absent key answers the NAMED default, not `undefined` (the fallback is a written fact, not a gap)', () => {
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', {})).toBe(true);
    // The real `import.meta.env` at test time carries no such key - `.env.local` is git-ignored and this run
    // creates none - so this is the path the shipped application walks when a developer sets nothing.
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF')).toBe(true);
  });

  it('`false` and `true` are read, as booleans and as the strings vite hands over', () => {
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: false })).toBe(false);
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: 'false' })).toBe(false);
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: true })).toBe(true);
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: 'true' })).toBe(true);
  });

  it('an empty string means the same as absent (`KEY=` in an env file sets nothing)', () => {
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: '' })).toBe(true);
  });

  it('a value it does not understand falls back to the named default AND says which value did it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: 'off' })).toBe(true);
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF', { [KEY]: '1' })).toBe(true);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0]?.[0]).toContain(KEY);
    warn.mockRestore();
  });

  it('the flag is flip-able through `import.meta.env` too, which is the only way a test reads the OFF state', () => {
    vi.stubEnv(KEY, 'false');
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF')).toBe(false);
    vi.unstubAllEnvs();
    expect(featureEnabled('VITE_FEATURE_HISTORY_DIFF')).toBe(true);
  });

  it('ON: the history table is the FOUR columns its pins read, `diff` last at index 3', () => {
    expect(historyPanelColumns().map((column) => column.name)).toEqual(['createDate', 'active', 'restore', 'diff']);
  });

  it('OFF: it is the THREE columns this table held before `R8.1`, and indexes 0-2 do not move', () => {
    vi.stubEnv(KEY, 'false');
    const columns = historyPanelColumns();
    expect(columns).toHaveLength(3);
    expect(columns.map((column) => column.name)).toEqual(['createDate', 'active', 'restore']);
  });

  it('the switch is read in ONE file: the column list holds it, the dialog holds none of it (D-26)', () => {
    // With no `diff` column the dialog's `body-cell-diff` slot draws nothing, so the row cannot be reached and the
    // flag needs no second read anywhere else.
    expect(count(panelColumnsFileSource, SWITCH_READ)).toBe(1);
    expect(count(historyDialogFileSource, 'featureEnabled')).toBe(0);
  });

  it('the key is documented where a developer looks: `.env.example` names it and points at `src/flags.ts`', () => {
    expect(envExampleFileSource).toContain(KEY);
    expect(envExampleFileSource).toContain('src/flags.ts');
  });

  it('`flags.ts` stays a small file, pinned as data (D20 aim: 250 lines)', () => {
    expect(lines(flagsFileSource)).toBe(68);
    expect(lines(flagsFileSource)).toBeLessThan(250);
  });
});
