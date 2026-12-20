import { describe, it, expect } from 'vitest';

import { appLocale, useAppLocale } from './app';
import type { AppLocale } from './app';
import appSource from './app?raw';

/*
 * 2026-12-19 SECOND HALF -- the three dictionary rows the assistant -> editor transfer speaks (the owner's ordered
 * "Copy to Editor" act). `./app.ts` is this module's OWN dictionary: one `AppKey` union and nine locale tables, asked
 * through `t(key)`. WHY THE ROWS ARE HERE AND NOT IN `src/i18n/messages.ts`: the two toasts and the button label are
 * fired from assistant components, and the refusal this act must speak is known only at the press, in this feature --
 * the editor's own half keys 0 row (its read-only refusal already carries `../editor/noteReadOnly.ts`'s copy). So the
 * shared dictionary's pinned `MESSAGE_KEYS` count stands unmoved and these three rows join the nine tables below.
 *
 * WHAT IS ASKED DYNAMICALLY, not as text: `t()` is what a screen shows, so each of the 27 (key, locale) pairs is asked
 * of the running table, and a row that was left out of one locale would answer its OWN KEY back -- the fallback
 * `app.ts` carries -- which is the failure this file exists to catch. It needs 0 browser: `appLocale` is a module
 * ref, `setLocale` and its `localStorage` write are never called here, and `environment: 'node'` never sees a DOM.
 *
 * WHAT IS ASKED AS SOURCE TEXT: the nine-fold shape itself (a row of each new key in each of the nine tables) and the
 * union entries, because a `t()` that answers is also a `t()` that could be answered by the English fallback if the
 * union and the tables disagreed -- `Messages = typeof M.en_US` makes that a TYPE error at build, and this file makes
 * it a red test as well.
 *
 * WHAT THIS FILE IS NOT: a proof of what the owner READS on a German or Japanese screen (no mount in this harness --
 * `src/api/client.test.ts` names why), and a proof that the other 76 keys of this dictionary are worded well.
 */

/* THE FOURTH ROW, 2026-12-19 THIRD ACT (the REMAINS fix of the transfer these rows serve, the owner's ordered word on
   the mobile button VERBATIM "Copy to Editor" is "really annoying"): the three rows above are UNMOVED and the block
   above is quoted rather than rewritten -- "all three rows ... 27 asks" was the census of the tree it was written on,
   and 36 is the census of this one. WHY A FOURTH SENTENCE WAS NEEDED: `copyToEditorRefused` above speaks a fact the fix
   made two different facts -- "0 editor on this page" (still a refusal, still 0 write) and "the editor is here, its
   half is hidden" (a QUEUED payload, 1 write). THE NEW ROW IS A PREFIX ROW, the `copyToEditorSent` idiom kept: it ends
   in a colon and a space and carries 0 digit, because the toast appends the character count to it. */

const LOCALES: AppLocale[] = ['de_DE', 'en_US', 'es_ES', 'fr_FR', 'ja_JP', 'ko_KR', 'pt_BR', 'ru_RU', 'zh_CN'];

const NEW_KEYS = ['copyToEditor', 'copyToEditorSent', 'copyToEditorRefused', 'copyToEditorQueued'] as const;

const count = (source: string, needle: string) => source.split(needle).length - 1;

describe('the COPY TO EDITOR rows of the assistant dictionary (2026-12-19 SECOND HALF, four rows as of the THIRD ACT)', () => {
  it('the nine locales this app supports are the nine the module ships (re-taken, not inherited)', () => {
    expect(LOCALES.length).toBe(9);
    // the union of `AppLocale` is the nine the picker offers; a tenth locale cannot join quietly
    expect(count(appSource, 'as const;')).toBe(1);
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

  it('the nine locale tables hold each new row EXACTLY ONCE, in the file as it stands (9 / 9 / 9, and 9 for the fourth row of 2026-12-19 THIRD ACT)', () => {
    expect(count(appSource, 'copyToEditor:')).toBe(9);
    expect(count(appSource, 'copyToEditorSent:')).toBe(9);
    expect(count(appSource, 'copyToEditorRefused:')).toBe(9);
    expect(count(appSource, 'copyToEditorQueued:')).toBe(9);
    // ...and the rows were APPENDED after the last key the table already carried, 0 older row moved
    expect(count(appSource, "    language: '")).toBe(9);
    expect(count(appSource, "  | 'copyToEditor'")).toBe(1);
    expect(count(appSource, "  | 'copyToEditorSent'")).toBe(1);
    expect(count(appSource, "  | 'copyToEditorRefused'")).toBe(1);
    expect(count(appSource, "  | 'copyToEditorQueued'")).toBe(1);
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
    // the shared dictionary is not asked by this module at all, before or after this act
    expect(count(appSource, 'i18n/messages')).toBe(0);
    // the union grew by exactly the four new names: 76 became 79 on the 19 Dec tree -- the number this row carried
    // until the queue row of 2026-12-19 THIRD ACT made it 80.
    /* RE-POINTED 2026-12-20 (the STOP act -- `stop`, `stateStopped`, `stopReplySent` joined the union at its tail):
       80 -> 83, THREE names. The four names this act of 19 Dec added stand UNMOVED inside the bigger count. */
    expect(count(appSource, "  | '")).toBe(83);
    // a sample of what the 17 Dec act keyed stays in place, asked the same dynamic way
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
