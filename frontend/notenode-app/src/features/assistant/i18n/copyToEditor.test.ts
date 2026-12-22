import { describe, it, expect } from 'vitest';

import { appLocale, useAppLocale } from './app';
import type { AppLocale } from './app';
import appSource from './app?raw';
import appKeysSource from './appKeys?raw';

/*
 * 2026-12-19 SECOND HALF -- the four dictionary rows the assistant -> editor transfer speaks (button label, two
 * toast rows, refusal row): the owner's ordered "Copy to Editor" act, its fourth row added by the THIRD ACT of the
 * same day. `./app.ts` is this module's OWN dictionary: one key list and nine locale tables, asked through `t(key)`.
 *
 * WHY THE ROWS ARE HERE AND NOT IN `src/i18n/messages.ts`: the two toasts and the button label are fired from
 * assistant components, and the refusal is known only at the press, in this feature -- the editor's own half keys 0
 * row (its read-only refusal already carries `../editor/noteReadOnly.ts`'s copy). The shared dictionary's pinned
 * `MESSAGE_KEYS` count stands unmoved.
 *
 * WHAT IS ASKED DYNAMICALLY, not as text: `t()` is what a screen shows, so each (key, locale) pair of the running
 * table is asked, and a row left out of one locale answers its OWN KEY back -- the fallback `app.ts` carries --
 * which is the failure this file exists to catch. It needs 0 browser: `appLocale` is a module ref, `setLocale` and
 * its `localStorage` write are never called here, and `environment: 'node'` never sees a DOM.
 *
 * WHAT IS ASKED AS SOURCE TEXT: the nine-fold shape (a row of each new key in each of the nine tables) and the key
 * list, because a `t()` that answers is also a `t()` that could be answered by the English fallback if the key list
 * and the tables disagreed -- a TYPE error at build (`AppRows` in `./appKeys.ts`, the split below), and a red test
 * here.
 *
 * WHAT THIS FILE IS NOT: a proof of what the owner READS on a German or Japanese screen (no mount in this harness --
 * `src/api/client.test.ts` names why), and a proof that the other 76 keys of this dictionary are worded well.
 */

/* THE FOURTH ROW, 2026-12-19 THIRD ACT (the REMAINS fix of the transfer these rows serve, the owner's ordered word on
   the mobile button VERBATIM "Copy to Editor" is "really annoying"): `copyToEditorRefused` had come to speak two
   different facts -- "0 editor on this page" (still a refusal, still 0 write) and "the editor is here, its half is
   hidden" (a QUEUED payload, 1 write) -- so the act added a row instead of overloading one. THE NEW ROW IS A PREFIX
   ROW, the `copyToEditorSent` idiom kept: it ends in a colon and a space and carries 0 digit, because the toast
   appends the character count to it. The three rows above stand UNMOVED: 27 asks was the census of the three-row
   tree they were written on, 36 is the census of this one. */

/* RE-POINTED 2026-12-21 (THE ASSISTANT DICTIONARY SPLIT, the 945-line crossing of the 250-line aim): `./app.ts` is
   the FACADE -- the locale state, the nine-table assembly, `t` -- and the dictionary lives in `./appKeys.ts` (the
   ONE key list: the `AppKey` union became the `APP_KEYS` tuple, closed with `as const;`, spelling the row shape
   `AppRows = Record<AppKey, string>`) and nine `./rows/<locale>.ts` files, each closed with `} satisfies AppRows;`
   -- a locale missing a row, adding one the list does not name, or renaming one is a build error IN THAT FILE. THE
   NEEDLES BELOW READ THE FILE THAT CARRIES WHAT THEY COUNT: the row census the nine row files joined (1 row per
   file, 9 across them), the key-list census `appKeysSource`, the `i18n/messages` claim all of them. THE NUMBERS
   STAND, UNMOVED: 9, 9, 9, 9, 9 and 83. The full alignment (83 keys x 9 locales, each row in exactly one file, 747
   asks) is the `./appRows.test.ts` census of the same day. */

const LOCALES: AppLocale[] = ['de_DE', 'en_US', 'es_ES', 'fr_FR', 'ja_JP', 'ko_KR', 'pt_BR', 'ru_RU', 'zh_CN'];

const NEW_KEYS = ['copyToEditor', 'copyToEditorSent', 'copyToEditorRefused', 'copyToEditorQueued'] as const;

const count = (source: string, needle: string) => source.split(needle).length - 1;

// THE NINE ROW FILES as ONE text (2026-12-21 split): 0 needle below spans a file boundary, so a count over the
// join is the count over the nine tables.
const rowSources = import.meta.glob('./rows/*.ts', { eager: true, query: '?raw', import: 'default' }) as Record<
  string,
  string
>;
const rowPaths = Object.keys(rowSources).sort();
const allRows = rowPaths.map((path) => rowSources[path]!).join('\n');

describe('the COPY TO EDITOR rows of the assistant dictionary (2026-12-19 SECOND HALF, four rows as of the THIRD ACT)', () => {
  it('the nine locales this app supports are the nine the module ships (re-taken, not inherited)', () => {
    expect(LOCALES.length).toBe(9);
    // the union of `AppLocale` is the nine the picker offers; a tenth locale cannot join quietly
    // 2026-12-21 split: `as const;` closes the KEY list, in `./appKeys.ts`; the facade answers 0 of it and 9 row imports.
    expect(count(appKeysSource, 'as const;')).toBe(1);
    expect(count(appSource, "from './rows/")).toBe(9);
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

  it('all four rows land in all nine tables: 36 asks, 36 answers, and none of them answers its own key (27 asks on the tree the block above was written on)', () => {
    const { t } = useAppLocale();
    const was = appLocale.value;

    try {
      for (const locale of LOCALES) {
        appLocale.value = locale;
        for (const key of NEW_KEYS) {
          const value = t(key);
          expect(typeof value).toBe('string');
          expect(value.length, `${locale} / ${key} is not an empty row`).toBeGreaterThan(0);
          // the fallback spelling IS the key -- an answer equal to it means the table has no row for it
          expect(value, `${locale} / ${key} answers a word, not the key`).not.toBe(key);
        }
      }
    } finally {
      appLocale.value = was;
    }
  });

  it('the nine locale tables hold each new row EXACTLY ONCE, in the files as they stand (9 / 9 / 9, and 9 for the fourth row of 2026-12-19 THIRD ACT)', () => {
    expect(count(allRows, 'copyToEditor:')).toBe(9);
    expect(count(allRows, 'copyToEditorSent:')).toBe(9);
    expect(count(allRows, 'copyToEditorRefused:')).toBe(9);
    expect(count(allRows, 'copyToEditorQueued:')).toBe(9);
    for (const path of rowPaths) {
      expect(count(rowSources[path]!, 'copyToEditorQueued:'), `${path} holds the queue row once`).toBe(1);
    }
    // ...and the rows were APPENDED after the last key the table already carried, 0 older row moved (the two-space
    // indent is the row-table indent of `./rows/<locale>.ts`).
    expect(count(allRows, "  language: '")).toBe(9);
    expect(count(appKeysSource, "  'copyToEditor',")).toBe(1);
    expect(count(appKeysSource, "  'copyToEditorSent',")).toBe(1);
    expect(count(appKeysSource, "  'copyToEditorRefused',")).toBe(1);
    expect(count(appKeysSource, "  'copyToEditorQueued',")).toBe(1);
  });

  it('the success row and the queue row are PREFIX rows in every locale -- the count is appended to them, the `editor.transfer.sent.copy` idiom', () => {
    const { t } = useAppLocale();
    const was = appLocale.value;

    try {
      for (const locale of LOCALES) {
        appLocale.value = locale;
        // 2026-12-19 THIRD ACT: the queue row joins the prefix idiom and is asked the same two ways
        for (const key of ['copyToEditorSent', 'copyToEditorQueued'] as const) {
          const prefix = t(key);
          expect(prefix.endsWith(': '), `${locale} / ${key} ends in a colon and a space`).toBe(true);
          // the toast this row feeds is the prefix plus a number, so the row must not already carry a digit
          expect(/\d/.test(prefix), `${locale} / ${key} carries 0 digit`).toBe(false);
        }
      }
    } finally {
      appLocale.value = was;
    }
  });

  it("the rows are the module's own: 0 of them joins `src/i18n/messages.ts`, and 0 older key of this dictionary moved", () => {
    // the shared dictionary is not asked by this module at all, before or after this act -- the claim covers the
    // facade, the key list AND the nine row files (2026-12-21 split).
    expect(count(`${appSource}\n${appKeysSource}\n${allRows}`, 'i18n/messages')).toBe(0);
    // the key list grew by exactly the four names of this act: 76 before 19 Dec, 79 with the three rows first, 80
    // with the queue row, 83 since the STOP act of 2026-12-20 (`stop`, `stateStopped`, `stopReplySent`, joined at
    // its tail). 83 stands UNMOVED. The needle is the `APP_KEYS` tuple's two-space indent plus a key line's opening
    // quote; the facade spells 0 of it, and each of the four rows stands once in the census above.
    expect(count(appKeysSource, "  '")).toBe(83);
    // the keys of the 17 Dec act stay in place, asked the same dynamic way
    const { t } = useAppLocale();
    const was = appLocale.value;
    try {
      for (const locale of LOCALES) {
        appLocale.value = locale;
        for (const key of ['copy', 'copyThinking', 'copied', 'send', 'language'] as const) {
          expect(t(key)).not.toBe(key);
        }
      }
    } finally {
      appLocale.value = was;
    }
  });
});
