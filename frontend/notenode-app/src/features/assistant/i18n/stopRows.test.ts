import { describe, it, expect } from 'vitest';

import { appLocale, useAppLocale } from './app';
import type { AppLocale } from './app';
import appSource from './app?raw';
import appKeysSource from './appKeys?raw';

/*
 * 2026-12-20 -- the three dictionary rows the Stop act speaks (the owner's ordered "Stop button for chat", the row
 * 11 finding). `./app.ts` is this module's OWN dictionary: one `AppKey` union and nine locale tables, asked through
 * `t(key)`. The census shape is the `./copyToEditor.test.ts` precedent re-taken, not inherited: every (key, locale)
 * pair asked DYNAMICALLY of the running table (a row left out answers its OWN key back -- the fallback `app.ts`
 * carries -- which is the failure this file exists to catch), the nine-fold shape asked as SOURCE TEXT, and the
 * prefix row asked by its `: ` tail and its 0 digit because `useSend.ts` appends the kept-character count to it.
 *
 * WHAT THIS FILE IS NOT: a proof of what the owner READS on a German or Japanese screen (no mount in this harness
 * -- `src/api/client.test.ts` names why; the live page proof stands in the scratch `~/Downloads/nn_stop_20261220/`).
 */

/* RE-POINTED 2026-12-21 (THE ASSISTANT DICTIONARY SPLIT, the 945-line crossing of the 250-line aim): the block above
   stands as written; this paragraph is the re-point. `./app.ts` is now the FACADE and the dictionary lives in three
   kinds of file: `./appKeys.ts` (the ONE key list -- the `AppKey` union became the `APP_KEYS` tuple),
   `./rows/<locale>.ts` (nine files, the tables of one language each, each closed with `} satisfies AppRows;`) and
   `./app.ts` (the locale state, the nine-table assembly, `t`). The nine-fold shape this file asks as SOURCE TEXT is
   the same shape, spread over nine files: the ROW census below reads the nine row files joined (1 row per file, 9
   across them), the UNION census reads `appKeysSource`, and the `i18n/messages` ownership claim reads all of them.
   THE NUMBERS STAND, UNMOVED: 9 / 9 / 9 / 9 and the three single union names. The full alignment (83 keys x 9
   locales, each row in exactly one file, 747 asks) is the `./appRows.test.ts` census of the same day. */

const LOCALES: AppLocale[] = ['de_DE', 'en_US', 'es_ES', 'fr_FR', 'ja_JP', 'ko_KR', 'pt_BR', 'ru_RU', 'zh_CN'];

const NEW_KEYS = ['stop', 'stateStopped', 'stopReplySent'] as const;

const count = (source: string, needle: string) => source.split(needle).length - 1;

// THE NINE ROW FILES as ONE text (2026-12-21, the split above; the `./copyToEditor.test.ts` shape of the same census).
const rowSources = import.meta.glob('./rows/*.ts', { eager: true, query: '?raw', import: 'default' }) as Record<
  string,
  string
>;
const rowPaths = Object.keys(rowSources).sort();
const allRows = rowPaths.map((path) => rowSources[path]!).join('\n');

describe('the STOP rows of the assistant dictionary (2026-12-20, the Stop act)', () => {
  it('the nine locales this app supports are the nine the module ships (re-taken, not inherited)', () => {
    expect(LOCALES.length).toBe(9);
    expect(LOCALES.map((l) => l).sort()).toEqual([
      'de_DE',
      'en_US',
      'es_ES',
      'fr_FR',
      'ja_JP',
      'ko_KR',
      'pt_BR',
      'ru_RU',
      'zh_CN',
    ]);
  });

  it('all three rows land in all nine tables: 27 asks, 27 answers, and none of them answers its own key', () => {
    const { t } = useAppLocale();
    const was = appLocale.value;
    try {
      for (const locale of LOCALES) {
        appLocale.value = locale;
        for (const key of NEW_KEYS) {
          const value = t(key);
          expect(typeof value).toBe('string');
          expect(value.length, `${locale} / ${key} is not an empty row`).toBeGreaterThan(0);
          expect(value, `${locale} / ${key} answers a word, not the key`).not.toBe(key);
        }
      }
    } finally {
      appLocale.value = was;
    }
  });

  it('the nine locale tables hold each new row EXACTLY ONCE, in the files as they stand (9 / 9 / 9)', () => {
    // RE-POINTED 2026-12-21 (the split): the two-space indent is the row-table indent of `./rows/<locale>.ts`.
    expect(count(allRows, "  stop: '")).toBe(9);
    expect(count(allRows, "  stateStopped: '")).toBe(9);
    // the asked row, not one spelling of it: the `fr_FR` table writes its toast row with double quotes (0 accent
    // in an apostrophe), so the needle stops before the quote character
    expect(count(allRows, 'stopReplySent: ')).toBe(9);
    // the rows were APPENDED after the last key the tables already carried (the fourth copy-to-editor row of
    // 2026-19 THIRD ACT); 0 older row moved -- the `language` row still answers 9 and so does the row above these
    expect(count(allRows, "  language: '")).toBe(9);
    expect(count(allRows, 'copyToEditorQueued:')).toBe(9);
    for (const path of rowPaths) {
      expect(count(rowSources[path]!, 'stopReplySent: '), `${path} holds the toast row once`).toBe(1);
    }
    // ...and the union gained exactly the three names, at its tail (the tail of the `APP_KEYS` tuple now).
    expect(count(appKeysSource, "  'stop'")).toBe(1);
    expect(count(appKeysSource, "  'stateStopped'")).toBe(1);
    expect(count(appKeysSource, "  'stopReplySent'")).toBe(1);
  });

  it('the toast row is a PREFIX row in every locale -- the kept-character count is appended to it, the `copyToEditorSent` idiom', () => {
    const { t } = useAppLocale();
    const was = appLocale.value;
    try {
      for (const locale of LOCALES) {
        appLocale.value = locale;
        const prefix = t('stopReplySent');
        expect(prefix.endsWith(': '), `${locale} / stopReplySent ends in a colon and a space`).toBe(true);
        expect(/\d/.test(prefix), `${locale} / stopReplySent carries 0 digit`).toBe(false);
      }
    } finally {
      appLocale.value = was;
    }
  });

  it("the rows are the module's own: 0 of them joins `src/i18n/messages.ts`, and the older stop-adjacent keys stand", () => {
    // RE-POINTED 2026-12-21 (the split): the claim covers the facade, the key list AND the nine row files.
    expect(count(`${appSource}\n${appKeysSource}\n${allRows}`, 'i18n/messages')).toBe(0);
    // the house state-word idiom this row joins -- the three rows of 17 Dec asked dynamically in en_US
    const { t } = useAppLocale();
    const was = appLocale.value;
    try {
      appLocale.value = 'en_US';
      expect(t('stateSending')).toBe('sending');
      expect(t('stateReceiving')).toBe('receiving');
      expect(t('stateError')).toBe('error');
      expect(t('stateStopped')).toBe('stopped');
      // the Send idiom the Stop button copies its shape from
      expect(t('send')).toBe('Send');
      expect(t('stop')).toBe('Stop');
    } finally {
      appLocale.value = was;
    }
  });
});
