import { describe, it, expect, vi, afterEach } from 'vitest';

import { APP_LOCALE_DEFAULT, APP_LOCALE_ENV_KEY, APP_LOCALES, appLocale, quasarLangPack, vditorLang } from './locale';

// The `?raw` reads this file's structural facts from -- the same shape `src/flags.test.ts` and
// `useVersionRestore.test.ts` use: a `?raw` import is a module-level read, so the source text arrives at import
// time and a count over it is a measurement of the file, not of a string this test wrote.
import localeFileSource from './locale?raw';
import mainFileSource from '../main?raw';
import markdownEditorFileSource from '../features/editor/useMarkdownEditor?raw';
import historyPreviewFileSource from '../features/history/useHistoryPreview?raw';
import envExampleFileSource from '../../.env.example?raw';
import packageJsonFileSource from '../../package.json?raw';

// The sweep: every NON-TEST file under src outside src/api, read as text. The negative patterns are what make the
// glob mean that, and they are written with a leading bang for the same reason `src/api/client.test.ts` writes them
// (G47: such a pattern contains an asterisk-slash, so it lives in `//` lines and code, never inside a `/* */` block).
const nonApiSources = import.meta.glob(['../**/*.ts', '../**/*.vue', '!../api/**', '!../**/*.test.ts'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

/**
 * P8 ROW `R8.3` (i18n, `MASTER_PLAN` line 902): THE LOCALE MECHANISM, pinned as data (2026-11-07, the owner's
 * ruling "(B)" -- hand-rolled, no dependency fetched).
 *
 * WHAT THIS FILE IS FOR. One env key decides the language, and `./locale.ts` is the only place that reads it. So
 * the pins are of three kinds: the ANSWER (absent means the named default 'en'; 'fr' means Quasar's own French pack
 * and Vditor's 'fr_FR'; a value nobody understands falls back and says so), the OWNERSHIP (the read happens in the
 * mechanism file and nowhere else -- each consumer asks once, and no consumer spells a language any more), and the
 * COST THIS RULING TOOK OUT (no `vue-i18n`: this row fetched nothing, and that is checked against `package.json`
 * rather than asserted from memory).
 *
 * WHAT THIS FILE DOES NOT PIN: any translation of this application's own strings. None exists yet -- the string
 * tranches wait on the owner's ruling about accented literals (named in `./locale.ts` and in
 * `docs/P8-PLAN.md` section 17's successor). Nothing here touches the backend, a browser, a login, a fetch, SQL or
 * the network. No HTTP client, no `/api/` literal.
 */

const QUASAR_CALL = 'lang: quasarLangPack(),';
const VDITOR_CALL = 'lang: vditorLang(),';

describe('src/i18n/locale.ts (P8 row R8.3, ruled "(B)" 2026-11-07)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const count = (source: string, needle: string) => source.split(needle).length - 1;
  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

  it('the key is named ONCE, in the mechanism file -- and no other non-test file under src reads it', () => {
    expect(APP_LOCALE_ENV_KEY).toBe('VITE_LOCALE');
    const readers = Object.keys(nonApiSources)
      .filter((path) => nonApiSources[path]!.includes(APP_LOCALE_ENV_KEY))
      .sort();
    // The one path reads `./locale.ts` because a glob's keys are relative to the file doing the globbing -- the same
    // fact `src/api/client.test.ts` records about its own sweep. It is the mechanism file either way: this test sits
    // in the folder beside it, and every other reader in the sweep would have shown up beside it here.
    expect(readers).toEqual(['./locale.ts']);
    expect(count(localeFileSource, APP_LOCALE_ENV_KEY)).toBe(1);
  });

  it('the locales this mechanism can answer are exactly en and fr, and the named default is en', () => {
    expect(APP_LOCALES).toEqual(['en', 'fr']);
    expect(APP_LOCALE_DEFAULT).toBe('en');
  });

  it('absent the key, the answer is the named default -- and it is Quasar en-US, which is what shipped before this file', () => {
    expect(appLocale({})).toBe('en');
    expect(appLocale({ VITE_LOCALE: '' })).toBe('en'); // `VITE_LOCALE=` in an env file sets nothing
    expect(quasarLangPack({}).isoName).toBe('en-US');
    expect(vditorLang({})).toBe('en_US');
  });

  it("'fr' is answered by Quasar's OWN pack and Vditor's own language name, read from the env argument", () => {
    const fr = quasarLangPack({ VITE_LOCALE: 'fr' });
    expect(fr.isoName).toBe('fr');
    // A real pack, not a stub invented here: this is the text `node_modules/quasar/lang/fr.js` ships, and it is
    // Quasar's own cancel/close pair that the dialog buttons render.
    expect(fr.label.cancel).toBe('Annuler');
    expect(fr.label.close).toBe('Fermer');
    expect(vditorLang({ VITE_LOCALE: 'fr' })).toBe('fr_FR');
  });

  it('the same answers come through `import.meta.env`, which is the path the shipped application walks', () => {
    vi.stubEnv('VITE_LOCALE', 'fr');
    expect(appLocale()).toBe('fr');
    expect(quasarLangPack().isoName).toBe('fr');
    expect(vditorLang()).toBe('fr_FR');
  });

  it('case and surrounding spaces are tolerated; a locale this app does not ship is not', () => {
    expect(appLocale({ VITE_LOCALE: 'FR' })).toBe('fr');
    expect(appLocale({ VITE_LOCALE: ' en ' })).toBe('en');
  });

  it('a value it does not understand falls back to the named default AND says which value did it', () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(appLocale({ VITE_LOCALE: 'french' })).toBe('en');
    expect(appLocale({ VITE_LOCALE: 'de' })).toBe('en');
    expect(warned).toHaveBeenCalledTimes(2);
    expect(warned.mock.calls[0]?.[0]).toContain('french');
    warned.mockClear();
    expect(vditorLang({ VITE_LOCALE: 'fr-FR' })).toBe('en_US');
    expect(warned).toHaveBeenCalledTimes(1);
  });

  it('each consumer asks ONCE, in the file that owns the thing it switches, and no consumer spells a language any more (D-26)', () => {
    // main.ts: one call, one place, and no env read of its own.
    expect(count(mainFileSource, QUASAR_CALL)).toBe(1);
    expect(count(mainFileSource, 'import.meta.env')).toBe(0);
    // The two Vditor call sites: one call each, and the literal each used to hold is gone from that file.
    expect(count(markdownEditorFileSource, VDITOR_CALL)).toBe(1);
    expect(count(markdownEditorFileSource, "'en_US'")).toBe(0);
    expect(count(historyPreviewFileSource, VDITOR_CALL)).toBe(1);
    expect(count(historyPreviewFileSource, "'en_US'")).toBe(0);
    // The mechanism is the only place in this area of the tree that spells a language at all. What is pinned is the
    // Vditor SIDE of the table rather than a raw count of every quoted name: `grep -o` measured 4 occurrences of
    // 'en_US' in this file and 3 of 'fr_FR', because the union type and the function's return type spell them too,
    // and a count over prose is not a fact worth defending. What this row owns is that ONE table maps a locale to
    // each library's name -- three `vditor:` spellings here: the type's own union, and the two rows of the table.
    expect(count(localeFileSource, "vditor: '")).toBe(3);
    expect(localeFileSource).toContain("vditor: 'en_US'");
    expect(localeFileSource).toContain("vditor: 'fr_FR'");
  });

  it('the ruling "(B)" is visible as an absence: no i18n library and no zip library was added, and this row fetched nothing', () => {
    // `package.json` is the record a fetch would have to leave, and it carries none: `vue-i18n` (this row's option A)
    // and the two zip libraries `902`'s neighbour row `898` would have needed (ruled NOT DOING this same day).
    expect(packageJsonFileSource).not.toContain('vue-i18n');
    expect(packageJsonFileSource).not.toContain('jszip');
    expect(packageJsonFileSource).not.toContain('fflate');
    // The mechanism's own imports are Quasar's language packs and nothing else.
    expect(count(localeFileSource, 'import ')).toBe(2);
    expect(count(localeFileSource, "from 'quasar/lang/")).toBe(2);
  });

  it('the key is documented where a developer looks: `.env.example` names it and points at the file that reads it', () => {
    expect(envExampleFileSource).toContain('VITE_LOCALE');
    expect(envExampleFileSource).toContain('src/i18n/locale.ts');
  });

  it('the mechanism stays a small file, pinned as data (D20 aim: 250 lines) (RE-POINTED 2026-11-07: MEASURED as written)', () => {
    expect(lines(localeFileSource)).toBe(100);
    expect(lines(localeFileSource)).toBeLessThan(250);
  });
});
