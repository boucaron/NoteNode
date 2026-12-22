import { describe, it, expect } from 'vitest';

import { APP_KEYS } from './appKeys';
import type { AppRows } from './appKeys';
import { appLocale, useAppLocale } from './app';
import type { AppLocale } from './app';
import appSource from './app?raw';
import appKeysSource from './appKeys?raw';
import de_DE from './rows/de_DE';
import en_US from './rows/en_US';
import es_ES from './rows/es_ES';
import fr_FR from './rows/fr_FR';
import ja_JP from './rows/ja_JP';
import ko_KR from './rows/ko_KR';
import pt_BR from './rows/pt_BR';
import ru_RU from './rows/ru_RU';
import zh_CN from './rows/zh_CN';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../../test/census';

/*
 * 2026-12-21 -- THE KEY ALIGNMENT of the assistant dictionary, the file the SPLIT exists to protect.
 *
 * WHAT MOVED. `./app.ts` stood 945 lines: one `AppKey` union and nine locale tables of 83 rows each, past the
 * 250-line aim this project names (D20). It split into THREE kinds of file: `./appKeys.ts` (the ONE key list,
 * 83 names, spelled once), `./rows/<locale>.ts` (nine files, the rows of one language each) and `./app.ts`
 * itself, now the facade -- the locale ref, the storage precedence, `t`, the assembly of the nine tables, and
 * the only path any consumer asks. 0 row was reworded: the 747 values are the same strings (checked against
 * `git show HEAD:...` at this stop, and re-asked below through `t`).
 *
 * WHY THIS FILE EXISTS. The alignment is a TYPE claim first: every row file closes with `} satisfies AppRows;`,
 * `AppRows = Record<AppKey, string>`, so a locale that drops a row, adds one the list does not name, or renames
 * one is a build error IN THAT FILE. It is re-asked here as a RUNTIME claim for two reasons. (1) `t(key)` has an
 * `en_US` fallback and would still answer a WORD for a missing row -- a screen would read English inside German
 * and no test would notice; the fallback must never be the thing quietly covering a gap. (2) The key list and
 * the nine tables are now in four kinds of file, and a split is exactly the act after which "every key in every
 * locale, exactly once" needs re-measuring rather than remembering.
 *
 * WHAT THIS FILE IS NOT: a proof of what the owner READS on a German or Japanese screen (no mount in this
 * harness -- `src/api/client.test.ts` names why), and 0 wording judgement about the 747 rows. The per-act
 * needles of `./copyToEditor.test.ts` and `./stopRows.test.ts` stand where they were written.
 */

const LOCALES: AppLocale[] = ['de_DE', 'en_US', 'es_ES', 'fr_FR', 'ja_JP', 'ko_KR', 'pt_BR', 'ru_RU', 'zh_CN'];

const ROWS: Record<AppLocale, AppRows> = { de_DE, en_US, es_ES, fr_FR, ja_JP, ko_KR, pt_BR, ru_RU, zh_CN };

// THE ROW SOURCES, read as text (the `src/api/client.test.ts` `?raw` glob door): the row census below is a claim
// about files on disk, not only about the values a module hands back.
const rowSources = import.meta.glob('./rows/*.ts', { eager: true, query: '?raw', import: 'default' }) as Record<
  string,
  string
>;
const rowPaths = Object.keys(rowSources).sort();

const count = (source: string, needle: string) => source.split(needle).length - 1;
const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

/** Ask `t` in every locale, restoring the ref afterwards (the `./copyToEditor.test.ts` shape). */
const inEveryLocale = (ask: (locale: AppLocale) => void) => {
  const was = appLocale.value;
  try {
    for (const locale of LOCALES) {
      appLocale.value = locale;
      ask(locale);
    }
  } finally {
    appLocale.value = was;
  }
};

describe('the assistant dictionary split (2026-12-21): 83 keys, nine locales, each row in exactly one file', () => {
  it('THE ONE KEY LIST: APP_KEYS is 83 UNIQUE names, spelled once in its own file, and the facade holds 0 row', () => {
    expect(APP_KEYS.length).toBe(83);
    expect(new Set(APP_KEYS).size, 'and 83 UNIQUE keys').toBe(83);
    // The list lives in `./appKeys.ts` and nowhere else: 83 tuple lines, one `as const`, one `AppKey`, one `AppRows`.
    expect(count(appKeysSource, "  '")).toBe(83);
    expect(count(appKeysSource, 'as const;')).toBe(1);
    expect(count(appKeysSource, 'export type AppKey =')).toBe(1);
    expect(count(appKeysSource, 'export type AppRows =')).toBe(1);
    // ...and the facade answers 0 row of it: a row that stayed in `./app.ts` would be a second home for a key.
    for (const key of APP_KEYS) {
      expect(count(appSource, `${key}:`), `${key} spells 0 row in the facade`).toBe(0);
    }
    expect(count(appSource, "from './rows/"), 'the facade imports the nine row files').toBe(9);
  });

  it('THE NINE ROW FILES: exactly one per locale of `AppLocale`, each closed with the `satisfies` refusal', () => {
    expect(rowPaths).toEqual(LOCALES.map((l) => `./rows/${l}.ts`));
    expect(rowPaths.length, 'nine locales, nine files, 0 extra file').toBe(9);
    for (const path of rowPaths) {
      expect(count(rowSources[path]!, '} satisfies AppRows;'), `${path} closes with the row-shape refusal`).toBe(1);
    }
  });

  it('EVERY LOCALE HAS EVERY KEY AND NO OTHER: the 83 names, in each of the nine tables, key by key', () => {
    const expected = [...APP_KEYS].sort();
    for (const locale of LOCALES) {
      const own = Object.keys(ROWS[locale]);
      expect(own.length, `${locale} holds ${own.length} rows`).toBe(83);
      expect(own.sort(), `${locale} holds exactly the key list`).toEqual(expected);
    }
    // The other direction: 0 key of the list is left out of some locale, named one at a time.
    for (const key of APP_KEYS) {
      const holders = LOCALES.filter((locale) => Object.keys(ROWS[locale]).includes(key));
      expect(holders.length, `${key} lives in ${holders.join(', ')}`).toBe(9);
    }
  });

  it('0 row is spelled twice: each key answers 1 per row file and 9 across the nine, as the files stand', () => {
    for (const key of APP_KEYS) {
      // The `newline + two-space indent` anchor (the G50 shape) keeps the count on the row lines of the tables,
      // never on a value or a comment that happens to quote a key name.
      const perFile = rowPaths.map((path) => count(rowSources[path]!, `\n  ${key}:`));
      expect(
        perFile.every((n) => n === 1),
        `${key} spelled once per file: ${perFile.join(', ')}`,
      ).toBe(true);
      expect(
        perFile.reduce((sum, n) => sum + n, 0),
        `${key} across the nine files`,
      ).toBe(9);
    }
  });

  it('747 asks: every (key, locale) pair answers its OWN table through `t()`, 0 of them the en_US fallback', () => {
    const { t } = useAppLocale();
    // `selfAnswering` names the pairs where the shipped word IS the key name. It is not 0 and it is not a gap:
    // `tools` is a code-mode name the key list spells, and the en_US table answers it with the same token the way
    // `get_datetime` / `get_info` answer theirs. Exactly ONE pair of the 747 is such a row, and it is named here
    // rather than let the assertion ignore the whole class.
    const selfAnswering: string[] = [];
    let asks = 0;
    inEveryLocale((locale) => {
      for (const key of APP_KEYS) {
        const value = t(key);
        expect(typeof value, `${locale} / ${key}`).toBe('string');
        expect(value.length, `${locale} / ${key} is not an empty row`).toBeGreaterThan(0);
        // the ask answers the table of the locale it names: a row missing from that table would answer the en_US
        // word here, which is the failure the fallback must never hide. For the technical tokens (`brand`,
        // `get_datetime`, ...) the local word IS the en_US word, so this ask cannot separate them -- the key-by-key
        // census above is what proves those rows exist in their own table.
        expect(value, `${locale} / ${key} answers its own table, not the fallback`).toBe(ROWS[locale][key]);
        if (value === key) selfAnswering.push(`${locale} / ${key}`);
        asks++;
      }
    });
    expect(asks, '83 keys x 9 locales').toBe(747);
    expect(selfAnswering, 'the key-named rows, named').toEqual(['en_US / tools']);
  });

  it('the technical tokens are the same string in all nine locales (the brand and the four code-mode names)', () => {
    // The rows a locale must NOT translate, pinned as VALUES so a row that drifted during the split shows up here
    // even though it has the same shape as every other row.
    const technical = ['brand', 'returnProgress', 'ssePingInterval', 'getDatetime', 'getInfo'] as const;
    for (const key of technical) {
      const words = LOCALES.map((locale) => ROWS[locale][key]);
      expect([...new Set(words)], `${key} reads one string in every locale`).toEqual([ROWS.en_US[key]]);
    }
    // ONE READ-BACK of values, so this row cannot pass on a shape it never looked at.
    expect(ROWS.en_US.brand).toBe('ScopedChat2');
    expect(ROWS.ja_JP.getDatetime).toBe('get_datetime');
    expect(ROWS.ru_RU.tools).toBe('инструменты');
    expect(ROWS.fr_FR.copyToEditorSent).toBe("Texte envoyé à l'éditeur : ");
  });

  it('THE LINE AIM: 0 file of the assistant dictionary stands over 250 lines, and every count reads the census', () => {
    const pinned: Array<[string, string]> = [
      ['features/assistant/i18n/app.ts', appSource],
      ['features/assistant/i18n/appKeys.ts', appKeysSource],
      ...LOCALES.map(
        (locale) =>
          [`features/assistant/i18n/rows/${locale}.ts`, rowSources[`./rows/${locale}.ts`]!] as [string, string],
      ),
    ];
    expect(pinned.length, 'the facade, the key list and the nine row files').toBe(11);
    for (const [name, source] of pinned) {
      expect(lines(source), name).toBe(EXPECTED_LINES[name]);
      expect(EXPECTED_LINES[name], name).toBeLessThanOrEqual(250);
    }
    // The claim the split was for: `./app.ts`, 945 lines until this act, stands under the aim and left the
    // over-the-aim list `scripts/gate.sh` names.
    expect(lines(appSource), 'the facade stands under the aim').toBeLessThanOrEqual(250);
  });
});
