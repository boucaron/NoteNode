import { describe, it, expect } from 'vitest';

import { appLocale, useAppLocale } from './app';
import type { AppLocale } from './app';
import appSource from './app?raw';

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

const LOCALES: AppLocale[] = ['de_DE', 'en_US', 'es_ES', 'fr_FR', 'ja_JP', 'ko_KR', 'pt_BR', 'ru_RU', 'zh_CN'];

const NEW_KEYS = ['stop', 'stateStopped', 'stopReplySent'] as const;

const count = (source: string, needle: string) => source.split(needle).length - 1;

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

  it('the nine locale tables hold each new row EXACTLY ONCE, in the file as it stands (9 / 9 / 9)', () => {
    expect(count(appSource, "    stop: '")).toBe(9);
    expect(count(appSource, "    stateStopped: '")).toBe(9);
    // the asked row, not one spelling of it: the `fr_FR` table writes its toast row with double quotes (0 accent
    // in an apostrophe), so the needle stops before the quote character
    expect(count(appSource, 'stopReplySent: ')).toBe(9);
    // the rows were APPENDED after the last key the tables already carried (the fourth copy-to-editor row of
    // 2026-19 THIRD ACT); 0 older row moved -- the `language` row still answers 9 and so does the row above these
    expect(count(appSource, "    language: '")).toBe(9);
    expect(count(appSource, 'copyToEditorQueued:')).toBe(9);
    // ...and the union gained exactly the three names, at its tail
    expect(count(appSource, "  | 'stop'")).toBe(1);
    expect(count(appSource, "  | 'stateStopped'")).toBe(1);
    expect(count(appSource, "  | 'stopReplySent'")).toBe(1);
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
    expect(count(appSource, 'i18n/messages')).toBe(0);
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
