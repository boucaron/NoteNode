import { describe, it, expect, vi, afterEach } from 'vitest';

import { Quasar } from 'quasar';

import {
  APP_LOCALE_DEFAULT,
  APP_LOCALE_ENV_KEY,
  APP_LOCALES,
  APP_LOCALE_STORAGE_KEY,
  appLocale,
  currentAppLocale,
  initAppLocale,
  quasarLangPack,
  setAppLocale,
  vditorLang,
} from './locale';

// `?raw` imports, the shape `src/flags.test.ts` and `useVersionRestore.test.ts` use: a `?raw` import is a
// module-level read, so the source text arrives at import time and a count over it is a measurement of the
// file, not of a string this test wrote.
import localeFileSource from './locale?raw';
import mainFileSource from '../main?raw';
import markdownEditorFileSource from '../features/editor/useMarkdownEditor?raw';
// RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): the `new Vditor(...)` build --
// and with it the ONE `lang: vditorLang(),` call -- travelled to `./editorBuild.ts`; the composable keeps its 0.
import editorBuildFileSource from '../features/editor/editorBuild?raw';
import historyPreviewFileSource from '../features/history/useHistoryPreview?raw';
import envExampleFileSource from '../../.env.example?raw';
import packageJsonFileSource from '../../package.json?raw';
import vitestConfigFileSource from '../../vitest.config?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../test/census';

// The sweep: every NON-TEST file under src outside src/api, read as text. The leading bangs on the negative
// patterns are what make the glob mean that, and such a pattern holds an asterisk-slash, so it lives in `//`
// lines and code, never inside a `/* */` block (G47, the same reason `src/api/client.test.ts` writes them so).
const nonApiSources = import.meta.glob(['../**/*.ts', '../**/*.vue', '!../api/**', '!../**/*.test.ts'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

/**
 * P8 ROW `R8.3` (i18n, `MASTER_PLAN` line 902): THE LOCALE MECHANISM, pinned as data (2026-11-07, the owner's
 * ruling "(B)" -- hand-rolled, no dependency fetched).
 *
 * One env key decides the language and `./locale.ts` is the only place that reads it, so the pins are of three
 * kinds: the ANSWER (absent means the named default 'en'; 'fr' means Quasar's own French pack and Vditor's
 * 'fr_FR'; a value nobody understands falls back and says which value did it), the OWNERSHIP (the read happens
 * in the mechanism file and nowhere else -- each consumer asks once, and no consumer spells a language), and
 * the COST THIS RULING TOOK OUT (no `vue-i18n`: this row fetched nothing, checked against `package.json`).
 *
 * NOT PINNED: any translation of this application's own strings -- none exists yet, the tranches wait on the
 * owner's ruling about accented literals (named in `./locale.ts` and in `docs/P8-PLAN.md` section 17's
 * successor). Nothing here touches the backend, a browser, a login, a fetch, SQL or the network: no HTTP
 * client, no `/api/` literal.
 *
 * STAGE A PINS, ADDED 2026-11-07 (`docs/P8-PLAN.md` section 20, the owner's word "Ok start crafting"): the
 * locale is STATE, so this file also pins the ORDER a run is decided in (stored choice, then the build-time key,
 * then the named default), the one setter (`setAppLocale`: state, storage and Quasar's own pack moved), and that
 * storage sits behind an injected handle because this harness has no browser to hand it. THREE tests below are
 * RE-POINTED, not deleted: `quasarLangPack` / `vditorLang` stopped taking an env object and started taking a
 * locale, so the env read is asked of `appLocale` -- the one function that reads that key.
 */

const QUASAR_CALL = 'lang: quasarLangPack(),';
const VDITOR_CALL = 'lang: vditorLang(),';

describe('src/i18n/locale.ts (P8 row R8.3, ruled "(B)" 2026-11-07)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const count = (source: string, needle: string) => source.split(needle).length - 1;
  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

  /** A stand-in for the browser's storage, handed to `initAppLocale` / `setAppLocale` as an argument because
   *  `vitest.config.ts` runs this file with `environment: 'node'`: there is no `localStorage` here to stub, and
   *  emulating a browser (jsdom) is a fetch, therefore its own ask. `writes` is what a test reads back. */
  const fakeStorage = (initial: string | null = null) => {
    const writes: string[] = [];
    return { writes, read: () => initial, write: (value: string) => writes.push(value) };
  };

  it('the key is named ONCE, in the mechanism file -- and no other non-test file under src reads it', () => {
    expect(APP_LOCALE_ENV_KEY).toBe('VITE_LOCALE');
    const readers = Object.keys(nonApiSources)
      .filter((path) => nonApiSources[path]!.includes(APP_LOCALE_ENV_KEY))
      .sort();
    // The one path reads `./locale.ts` because a glob's keys are relative to the file doing the globbing -- the
    // same fact `src/api/client.test.ts` records about its own sweep. It is the mechanism file either way: this
    // test sits in the folder beside it, and any other reader would have shown up beside it here.
    expect(readers).toEqual(['./locale.ts']);
    expect(count(localeFileSource, APP_LOCALE_ENV_KEY)).toBe(1);
  });

  it('the locales this mechanism can answer are exactly en and fr (RE-POINTED 2026-11-07 by `R8.3` GERMAN: THREE now -- en, fr and de; RE-POINTED THE SAME DAY A FOURTH TIME BY `R8.3` SPANISH: FOUR now -- en, fr, de and es; RE-POINTED 2026-11-08 BY `R8.3` PORTUGUESE: FIVE; AND BY `R8.3` CHINESE THE SAME DAY: SIX now -- en, fr, de, es, pt-BR and zh-CN), and the named default is en', () => {
    // RE-POINTED 2026-11-07 (`R8.3` GERMAN -- the owner's word "Ok now I want you to add the German language")
    // and THE SAME DAY A FOURTH TIME (`R8.3` SPANISH -- "yes, one at a time in the given order", naming
    // portuguese, spanish and italian), then 2026-11-08 by `R8.3` PORTUGUESE ("ok now let's do the Portuguese"),
    // `R8.3` CHINESE, `R8.3` RUSSIAN ("Ok zh-CN done, now start the next item"), `R8.3` JAPANESE ("ru done,
    // start ja") and `R8.3` KOREAN ("close ja, start next item"), on the order he named that day -- zh-CN, then
    // ru, then ja, then ko, ko the FOURTH and LAST of the four: NINE names now.
    //
    // THE DEFAULT IS UNTOUCHED AND THAT IS THE RULING, NOT AN ACCIDENT: every new locale is SELECTABLE, not what
    // a run answers when nothing is stored and nothing is set. Nothing was fetched for any of them:
    // `node_modules/quasar/lang/` holds 74 `.js` packs and the git-ignored mirror
    // `public/vditor/dist/js/i18n/` 12 language files, and every pack and file named below was already on disk.
    // Each spelling is a disk reading and not a taste -- Quasar's own `isoName` on one side, the mirror's only
    // file name for that language on the other -- and every refused spelling (`pt`, `pt-PT`, `de-DE`, `es-ES`,
    // `zh`, `zh-TW`, `ru-RU`, `ja-JP`, a bare `ko`) is pinned in a row of its own below. So `ru` and `ja` are the
    // two locales whose app-side and Vditor-side halves spell the language their own way, and `pt-BR` / `zh-CN` /
    // `ko-KR` the three where BOTH halves carry a region.
    expect(APP_LOCALES).toEqual(['en', 'fr', 'de', 'es', 'pt-BR', 'zh-CN', 'ru', 'ja', 'ko-KR']);
    expect(APP_LOCALE_DEFAULT).toBe('en');
  });

  it('absent the key, the answer is the named default -- and it is Quasar en-US, which is what shipped before this file', () => {
    expect(appLocale({})).toBe('en');
    expect(appLocale({ VITE_LOCALE: '' })).toBe('en'); // `VITE_LOCALE=` in an env file sets nothing
    // STAGE A RE-POINT (2026-11-07): the two lines this one replaces asked `quasarLangPack` / `vditorLang` for an
    // env object; both take a LOCALE now, so the same two answers are asked of the state a run starts with --
    // nothing stored, nothing in the env, so the named default answers, in the same pack.
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe('en');
    expect(currentAppLocale()).toBe('en');
    expect(quasarLangPack().isoName).toBe('en-US');
    expect(vditorLang()).toBe('en_US');
  });

  it("'fr' is answered by Quasar's OWN pack and Vditor's own language name, read from the env argument", () => {
    // STAGE A RE-POINT (2026-11-07): the lookups take a LOCALE now, so this line's env object became the locale
    // itself -- the `appLocale({ VITE_LOCALE: 'fr' })` read below is where the env half of the claim lives.
    const fr = quasarLangPack('fr');
    expect(fr.isoName).toBe('fr');
    // A real pack, not a stub invented here: the text `node_modules/quasar/lang/fr.js` ships, and it is Quasar's
    // own cancel/close pair, which is what the dialog buttons render.
    expect(fr.label.cancel).toBe('Annuler');
    expect(fr.label.close).toBe('Fermer');
    // STAGE A RE-POINT, same rule as above: a locale is named to the pack lookups, and the env half of the claim
    // stays read through `appLocale`, the one function that reads the key.
    expect(appLocale({ VITE_LOCALE: 'fr' })).toBe('fr');
    expect(quasarLangPack('fr').isoName).toBe('fr');
    expect(vditorLang('fr')).toBe('fr_FR');
  });

  it('the same answers come through `import.meta.env`, which is the path the shipped application walks', () => {
    vi.stubEnv('VITE_LOCALE', 'fr');
    expect(appLocale()).toBe('fr');
    // STAGE A RE-POINT: the state is what carries that answer to the packs now, so the run is decided first -- the
    // same call `src/main.ts` makes -- and the packs are then asked with no argument, as every consumer asks them.
    expect(initAppLocale({ storage: fakeStorage() })).toBe('fr');
    expect(currentAppLocale()).toBe('fr');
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
    // RE-POINTED 2026-11-07 (`R8.3` GERMAN): the value this row used to hold -- 'de' -- IS a locale this
    // application ships now, so the value standing for "one nobody understands" moved to the closest one that
    // still is not: a REGION-SUFFIXED German, refused on purpose ('de' is the value, 'de-DE' is not). The claim is
    // unchanged: the fallback names the value that produced it.
    expect(appLocale({ VITE_LOCALE: 'de-DE' })).toBe('en');
    expect(warned).toHaveBeenCalledTimes(2);
    expect(warned.mock.calls[0]?.[0]).toContain('french');
    expect(warned.mock.calls[1]?.[0]).toContain('de-DE');
    warned.mockClear();
    // STAGE A RE-POINT: `vditorLang` takes a locale now, so the claim walks through the one function that still
    // reads an env object -- an env value this app does not ship answers English.
    expect(vditorLang(appLocale({ VITE_LOCALE: 'fr-FR' }))).toBe('en_US');
    expect(warned).toHaveBeenCalledTimes(1);
  });

  it("'de' answers Quasar's OWN German pack and Vditor's own German language name (2026-11-07, `R8.3` GERMAN -- the owner's word \"Ok now I want you to add the German language\"; a NEW row, the rows above it standing as written)", () => {
    // NOTHING WAS FETCHED for this row: Quasar ships its German pack beside the French one
    // (`node_modules/quasar/lang/de.js`, `isoName: 'de'`) and the mirror `public/vditor/dist/js/i18n/` holds 12
    // files, `de_DE.js` among them. So the third locale is a THIRD ROW OF THE TABLE in `./locale.ts` and nothing
    // else -- the claim that table's own comment makes.
    const de = quasarLangPack('de');
    expect(de.isoName).toBe('de');
    // Quasar's OWN words, out of the shipped pack -- the pair the dialog buttons render.
    expect(de.label.cancel).toBe('Abbrechen');
    expect(de.label.close).toBe('Schließen');
    // The env read, the pack lookup and the Vditor name, all three off the one table.
    expect(appLocale({ VITE_LOCALE: 'de' })).toBe('de');
    expect(appLocale({ VITE_LOCALE: 'DE ' })).toBe('de');
    expect(quasarLangPack('de').isoName).toBe('de');
    expect(vditorLang('de')).toBe('de_DE');
    // A run may be DECIDED into German the way it is decided into French: a stored choice first, then the key.
    expect(initAppLocale({ env: {}, storage: fakeStorage('de') })).toBe('de');
    expect(currentAppLocale()).toBe('de');
    expect(vditorLang()).toBe('de_DE');
    // And the named default is still 'en' -- a number, not a feeling: nothing stored, nothing set, English answers.
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe('en');
    expect(currentAppLocale()).toBe('en');
  });

  it("'es' answers Quasar's OWN Spanish pack and Vditor's own Spanish language name (2026-11-07, `R8.3` SPANISH -- the owner's word \"yes, one at a time in the given order\"; a NEW row, the rows above it standing as written)", () => {
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN: the owner named three more languages and ruled them one at a time,
    // and Spanish is the FIRST of the three -- a FOURTH ROW OF THE SAME TABLE in `./locale.ts` and nothing else,
    // which is why no consumer file was touched. NOTHING WAS FETCHED: `node_modules/quasar/lang/es.js` is one of
    // the 75 packs Quasar ships (that folder counts 74 `.js` files at a later stop), and the mirror holds 12
    // files, counted at this stop: de_DE, en_US, es_ES, fr_FR, ja_JP, ko_KR, pt_BR, ru_RU, sv_SE, vi_VN, zh_CN,
    // zh_TW. Those 12 hold NO italian file, so the third language the owner named has Quasar's `it.js` and no
    // Vditor language at all -- that half is HIS ruling to make, not this hand's to guess at.
    const es = quasarLangPack('es');
    expect(es.isoName).toBe('es');
    // Quasar's OWN words, out of the shipped pack -- the pair the dialog buttons render.
    expect(es.label.cancel).toBe('Cancelar');
    expect(es.label.close).toBe('Cerrar');
    // The env read, the pack lookup and the Vditor name, all three off the one table.
    expect(appLocale({ VITE_LOCALE: 'es' })).toBe('es');
    expect(appLocale({ VITE_LOCALE: 'ES ' })).toBe('es');
    expect(quasarLangPack('es').isoName).toBe('es');
    expect(vditorLang('es')).toBe('es_ES');
    // A run may be DECIDED into Spanish the way it is decided into French and German: a stored choice first, then
    // the key.
    expect(initAppLocale({ env: {}, storage: fakeStorage('es') })).toBe('es');
    expect(currentAppLocale()).toBe('es');
    expect(vditorLang()).toBe('es_ES');
    expect(quasarLangPack().isoName).toBe('es');
    // A stored value nobody understands is still not a choice -- the ORDER is unchanged by a fourth locale.
    expect(initAppLocale({ env: { VITE_LOCALE: 'es' }, storage: fakeStorage('french') })).toBe('es');
    // THE REGION-SUFFIXED FORM IS REFUSED, exactly as 'de-DE' is (the row above it pins that refusal and the
    // reason): 'es' is the value this mechanism ships, 'es-ES' is not, so the named default answers AND says
    // which value did it.
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warned.mockClear();
    expect(appLocale({ VITE_LOCALE: 'es-ES' })).toBe('en');
    expect(warned).toHaveBeenCalledTimes(1);
    expect(warned.mock.calls[0]?.[0]).toContain('es-ES');
    warned.mockRestore();
    // And the named default is still 'en' -- left where the mechanism found it, so no test below inherits Spanish.
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe('en');
    expect(currentAppLocale()).toBe('en');
  });

  it("'pt-BR' answers Quasar's OWN Portuguese pack and Vditor's own Portuguese language name (2026-11-08, `R8.3` PORTUGUESE -- the owner's word \"ok now let's do the Portuguese\", on his ruling \"yes, one at a time in the given order\"; a NEW row, the rows above it standing as written)", () => {
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN, AND WHY IT IS SPELLED `pt-BR`: Portuguese is the SECOND of the
    // three languages the owner named -- a FIFTH ROW OF THE SAME TABLE in `./locale.ts` and nothing else. NOTHING
    // WAS FETCHED: `node_modules/quasar/lang/` holds 74 `.js` packs, `pt-BR.js` among them (`pt.js` too, and this
    // app answers the former), and the mirror's 12 files hold `pt_BR.js` and NO `pt_PT.js` -- so the row resolving
    // on BOTH halves is the Brazilian one, and a row named `pt` would name a Vditor language that is not on this
    // disk. FIVE of those 12 are now languages this application answers; Italian is still not among them.
    const pt = quasarLangPack('pt-BR');
    expect(pt.isoName).toBe('pt-BR');
    // The pack's OWN name for itself, read out of the shipped file rather than spelled here: `nativeName` is what
    // Quasar calls this language, and the reason `pt-BR` is not a guess this hand made.
    expect(pt.nativeName).toBe('Português (BR)');
    // Quasar's OWN words, out of the shipped pack -- the pair the dialog buttons render.
    expect(pt.label.cancel).toBe('Cancelar');
    expect(pt.label.close).toBe('Fechar');
    // The env read, the pack lookup and the Vditor name, all three off the one table.
    expect(appLocale({ VITE_LOCALE: 'pt-BR' })).toBe('pt-BR');
    expect(quasarLangPack('pt-BR').isoName).toBe('pt-BR');
    expect(vditorLang('pt-BR')).toBe('pt_BR');
    // CASE AND SURROUNDING SPACES ARE TOLERATED on the region-suffixed name exactly as on the four single-word
    // names: the read is lower-cased once, so 'PT-br', ' pt-BR ' and 'pt-BR' all answer the same row. This is the
    // half the `APP_LOCALE_NAMES` table owns -- one spelling of each accepted name, instead of the same name
    // spelled in three functions -- and the reason `de-DE` and `es-ES` still fall back while 'pt-BR' does not: a
    // region-suffixed name is accepted only when it IS a locale this application ships.
    expect(appLocale({ VITE_LOCALE: 'PT-br' })).toBe('pt-BR');
    expect(appLocale({ VITE_LOCALE: ' pt-BR ' })).toBe('pt-BR');
    // A run may be DECIDED into Portuguese the way every locale above is: a stored choice first, then the key. The
    // stored value reads through the same table, so a stored 'PT-BR' is 'pt-BR'.
    expect(initAppLocale({ env: {}, storage: fakeStorage('pt-BR') })).toBe('pt-BR');
    expect(currentAppLocale()).toBe('pt-BR');
    expect(vditorLang()).toBe('pt_BR');
    expect(initAppLocale({ env: { VITE_LOCALE: 'en' }, storage: fakeStorage('PT-BR') })).toBe('pt-BR');
    expect(currentAppLocale()).toBe('pt-BR');
    // THE BARE 'pt' IS REFUSED, and the refusal is written down rather than left to a reader who wonders why a
    // Portuguese screen needs a hyphen: Quasar ships `pt.js`, the mirror ships no `pt` language file, and this
    // mechanism answers only what BOTH halves can answer. So 'pt' and 'pt-PT' fall back to the named default AND
    // say which value produced it -- the answer the rows above pin for 'de-DE' and 'es-ES'.
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warned.mockClear();
    expect(appLocale({ VITE_LOCALE: 'pt' })).toBe('en');
    expect(appLocale({ VITE_LOCALE: 'pt-PT' })).toBe('en');
    expect(warned).toHaveBeenCalledTimes(2);
    expect(warned.mock.calls[0]?.[0]).toContain("holds 'pt'");
    expect(warned.mock.calls[1]?.[0]).toContain("holds 'pt-PT'");
    // ...and the setter refuses the same values, so no menu entry or call reaches a language the mechanism cannot
    // answer on both halves.
    expect(setAppLocale('pt', fakeStorage())).toBeNull();
    expect(setAppLocale('pt-PT', fakeStorage())).toBeNull();
    expect(currentAppLocale()).toBe('pt-BR');
    expect(warned).toHaveBeenCalledTimes(4);
    warned.mockRestore();
    // And the named default is still 'en' -- left where the mechanism found it, so no test below inherits Portuguese.
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe('en');
    expect(currentAppLocale()).toBe('en');
  });

  it("'zh-CN' answers Quasar's OWN Simplified Chinese pack and Vditor's own Chinese language name (2026-11-08, `R8.3` CHINESE -- the owner's word \"Yes for languages the limit does not make sense. Ok start the job\", on his ruling \"yes, one at a time in the given order\" and on the order he named at this stop: zh-CN, then ru, then ja, then ko; a NEW row, the rows above it standing as written)", () => {
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN, AND WHY IT IS SPELLED `zh-CN`: the owner named a SIXTH language and
    // ruled the sequence one at a time -- a SIXTH ROW OF THE SAME TABLE in `./locale.ts` and nothing else. NOTHING
    // WAS FETCHED: `node_modules/quasar/lang/` holds 74 `.js` packs, `zh-CN.js` among them (`zh-TW.js` too, and NO
    // plain `zh.js`), and the mirror's 12 files hold `zh_CN.js` and `zh_TW.js` -- so the row that resolves on BOTH
    // halves is the SIMPLIFIED one, and a row named `zh` would name a Quasar pack that is not on this disk. SIX of
    // those 12 are now languages this application answers; Italian is still not among them.
    const zh = quasarLangPack('zh-CN');
    expect(zh.isoName).toBe('zh-CN');
    // The pack's OWN name for itself, read out of the shipped file rather than spelled here: `nativeName` is the
    // reason `zh-CN` is not a guess this hand made.
    expect(zh.nativeName).toBe('中文（简体）');
    // Quasar's OWN words, read out of the shipped pack and not invented here -- the pair the dialog buttons
    // render, and the pair `src/i18n/messages.ts` took from the pack rather than from this hand's memory.
    expect(zh.label.cancel).toBe('取消');
    expect(zh.label.close).toBe('关闭');
    // The env read, the pack lookup and the Vditor name, all three off the one table.
    expect(appLocale({ VITE_LOCALE: 'zh-CN' })).toBe('zh-CN');
    expect(quasarLangPack('zh-CN').isoName).toBe('zh-CN');
    expect(vditorLang('zh-CN')).toBe('zh_CN');
    // CASE AND SURROUNDING SPACES ARE TOLERATED on this region-suffixed name as they are on `pt-BR`: the read is
    // lower-cased once, so 'ZH-cn', ' zh-CN ' and 'zh-CN' all answer the same row of `APP_LOCALE_NAMES` -- the
    // table that owns the one spelling of every accepted name.
    expect(appLocale({ VITE_LOCALE: 'ZH-cn' })).toBe('zh-CN');
    expect(appLocale({ VITE_LOCALE: ' zh-CN ' })).toBe('zh-CN');
    // A run may be DECIDED into Chinese the way every locale above is: a stored choice first, then the key. A
    // stored 'ZH-CN' is the same choice as 'zh-CN'.
    expect(initAppLocale({ env: {}, storage: fakeStorage('zh-CN') })).toBe('zh-CN');
    expect(currentAppLocale()).toBe('zh-CN');
    expect(vditorLang()).toBe('zh_CN');
    expect(initAppLocale({ env: { VITE_LOCALE: 'en' }, storage: fakeStorage('ZH-CN') })).toBe('zh-CN');
    expect(currentAppLocale()).toBe('zh-CN');
    /* THE BARE 'zh' IS REFUSED, and so is 'zh-TW', both written down rather than left to a reader who wonders why
       a Chinese screen needs a region. `zh` is refused because it is a name NEITHER half answers: Quasar ships
       `zh-CN.js` and `zh-TW.js` and no `zh.js`, and the mirror ships `zh_CN.js` and `zh_TW.js` and no `zh.js`.
       `zh-TW` is refused because BOTH halves COULD answer it (`quasar/lang/zh-TW.js`, the mirror's `zh_TW.js`) and
       this application still does not open Traditional Chinese -- opening a locale is the owner's act, and this
       act opens the one he named. Both fall back to the named default AND say which value produced it. */
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warned.mockClear();
    expect(appLocale({ VITE_LOCALE: 'zh' })).toBe('en');
    expect(appLocale({ VITE_LOCALE: 'zh-TW' })).toBe('en');
    expect(warned).toHaveBeenCalledTimes(2);
    expect(warned.mock.calls[0]?.[0]).toContain("holds 'zh'");
    expect(warned.mock.calls[1]?.[0]).toContain("holds 'zh-TW'");
    // ...and the setter refuses the same values, so no menu entry or call reaches a language the mechanism cannot
    // answer on both halves.
    expect(setAppLocale('zh', fakeStorage())).toBeNull();
    expect(setAppLocale('zh-TW', fakeStorage())).toBeNull();
    expect(currentAppLocale()).toBe('zh-CN');
    expect(warned).toHaveBeenCalledTimes(4);
    warned.mockRestore();
    // And the named default is still 'en' -- left where the mechanism found it, so no test below inherits Chinese.
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe('en');
    expect(currentAppLocale()).toBe('en');
  });

  it("'ru' answers Quasar's OWN Russian pack and Vditor's own Russian language name (2026-11-08, `R8.3` RUSSIAN -- the owner's word \"Ok zh-CN done, now start the next item\", on his ruling \"yes, one at a time in the given order\" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko; a NEW row, the rows above it standing as written)", () => {
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN, AND WHY IT IS SPELLED plain `ru`: a SEVENTH language, one at a
    // time, and a SEVENTH ROW OF THE SAME TABLE in `./locale.ts` and nothing else. NOTHING WAS FETCHED:
    // `node_modules/quasar/lang/` holds 74 `.js` packs, `ru.js` among them and NO `ru-RU.js`, while the mirror's
    // 12 files hold `ru_RU.js` and no other Russian file. So the row resolving on BOTH halves is the plain-spelled
    // one, and it is the locale where `AppLocale`'s spelling and the name Vditor loads differ in the OPPOSITE
    // direction from `pt-BR`: there the app-side name carries a region Quasar also ships, here the region name
    // exists only on the mirror side. SEVEN of those 12 are now languages this application answers; Italian is
    // still not among them.
    const ru = quasarLangPack('ru');
    expect(ru.isoName).toBe('ru');
    // The pack's OWN name for itself, read out of the shipped file rather than spelled here.
    expect(ru.nativeName).toBe('русский');
    // Quasar's OWN words, read out of the shipped pack and not invented here -- the pair the dialog buttons render, and the pair
    // `src/i18n/messages.ts` took from the pack rather than from this hand's memory (`common.button.cancel.label` / `.close`).
    expect(ru.label.cancel).toBe('Отмена');
    expect(ru.label.close).toBe('Закрыть');
    // The env read, the pack lookup and the Vditor name, all three off the one table.
    expect(appLocale({ VITE_LOCALE: 'ru' })).toBe('ru');
    expect(quasarLangPack('ru').isoName).toBe('ru');
    expect(vditorLang('ru')).toBe('ru_RU');
    // CASE AND SURROUNDING SPACES ARE TOLERATED on this name as on the four single-word names: the read is
    // lower-cased once, so 'RU', ' ru ' and 'ru' all answer the same row of `APP_LOCALE_NAMES`.
    expect(appLocale({ VITE_LOCALE: 'RU' })).toBe('ru');
    expect(appLocale({ VITE_LOCALE: ' ru ' })).toBe('ru');
    // A run may be DECIDED into Russian the way every locale above is: a stored choice first, then the key. A
    // stored 'RU' is the same choice as 'ru'.
    expect(initAppLocale({ env: {}, storage: fakeStorage('ru') })).toBe('ru');
    expect(currentAppLocale()).toBe('ru');
    expect(vditorLang()).toBe('ru_RU');
    expect(initAppLocale({ env: { VITE_LOCALE: 'en' }, storage: fakeStorage('RU') })).toBe('ru');
    expect(currentAppLocale()).toBe('ru');
    /* THE REGION-SUFFIXED 'ru-RU' IS REFUSED -- written down rather than left to a reader who wonders why the
       mirror's file name is not also the app's locale name. The name is NOT one this application ships on BOTH
       halves: `quasar/lang/ru-RU.js` does not exist on this disk, and `src/i18n/locale.ts` refuses a locale it
       cannot answer twice -- the same ruling that refuses 'de-DE', 'es-ES', 'pt', 'pt-PT', 'zh' and 'zh-TW' in the
       rows above. So 'ru-RU' falls back to the named default AND says which value produced it. */
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warned.mockClear();
    expect(appLocale({ VITE_LOCALE: 'ru-RU' })).toBe('en');
    expect(appLocale({ VITE_LOCALE: 'RU-RU' })).toBe('en');
    expect(warned).toHaveBeenCalledTimes(2);
    expect(warned.mock.calls[0]?.[0]).toContain("holds 'ru-RU'");
    expect(warned.mock.calls[1]?.[0]).toContain("holds 'RU-RU'");
    // ...and the setter refuses the same value, so no menu entry or call reaches a language the mechanism cannot
    // answer on both halves.
    expect(setAppLocale('ru-RU', fakeStorage())).toBeNull();
    expect(currentAppLocale()).toBe('ru');
    expect(warned).toHaveBeenCalledTimes(3);
    warned.mockRestore();
    // And the named default is still 'en' -- left where the mechanism found it, so no test below inherits Russian.
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe('en');
    expect(currentAppLocale()).toBe('en');
  });

  it("'ja' answers Quasar's OWN Japanese pack and Vditor's own Japanese language name (2026-11-08, `R8.3` JAPANESE -- the owner's word \"ru done, start ja\", on his ruling \"yes, one at a time in the given order\" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko; a NEW row, the rows above it standing as written)", () => {
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN, AND WHY IT IS SPELLED plain `ja`: an EIGHTH language, one at a
    // time, and an EIGHTH ROW of the same table in `./locale.ts` and nothing else. NOTHING WAS FETCHED:
    // `node_modules/quasar/lang/` holds 74 `.js` packs, `ja.js` among them and NO `ja-JP.js`, while the mirror's
    // 12 files hold `ja_JP.js` and no other Japanese file. `ja` is the SECOND locale whose app-side name and
    // Vditor-side name differ, after `ru`; `pt-BR` / `zh-CN` remain the two where both halves carry a region.
    // EIGHT of those 12 are now languages this application answers; `ko_KR.js` stands there until `ko` is named,
    // `sv_SE.js` and `vi_VN.js` answer nothing here, and Italian still has no file in that folder at all.
    const ja = quasarLangPack('ja');
    expect(ja.isoName).toBe('ja');
    // The pack's OWN name for itself, read out of the shipped file rather than spelled here.
    expect(ja.nativeName).toBe('日本語 (にほんご)');
    // Quasar's OWN words, read out of the shipped pack and not invented here -- the pair the dialog buttons
    // render and the word a history preview answers with empty, which `src/i18n/messages.ts` took from the pack
    // rather than from this hand's memory (`common.button.cancel.label` / `.close` and
    // `history.preview.noValue.copy`).
    expect(ja.label.cancel).toBe('キャンセル');
    expect(ja.label.close).toBe('閉じる');
    expect(ja.label.noValue).toBe('値なし');
    // The env read, the pack lookup and the Vditor name, all three off the one table.
    expect(appLocale({ VITE_LOCALE: 'ja' })).toBe('ja');
    expect(quasarLangPack('ja').isoName).toBe('ja');
    expect(vditorLang('ja')).toBe('ja_JP');
    // CASE AND SURROUNDING SPACES ARE TOLERATED on this name as on plain `ru`: the read is lower-cased once, so
    // 'JA', ' ja ' and 'ja' all answer the same row of `APP_LOCALE_NAMES`.
    expect(appLocale({ VITE_LOCALE: 'JA' })).toBe('ja');
    expect(appLocale({ VITE_LOCALE: ' ja ' })).toBe('ja');
    // A run may be DECIDED into Japanese the way every locale above is: a stored choice first, then the key. A
    // stored 'JA' is the same choice as 'ja'.
    expect(initAppLocale({ env: {}, storage: fakeStorage('ja') })).toBe('ja');
    expect(currentAppLocale()).toBe('ja');
    expect(vditorLang()).toBe('ja_JP');
    expect(initAppLocale({ env: { VITE_LOCALE: 'en' }, storage: fakeStorage('JA') })).toBe('ja');
    expect(currentAppLocale()).toBe('ja');
    /* THE REGION-SUFFIXED 'ja-JP' IS REFUSED -- written down rather than left to a reader who wonders why the
       mirror's file name is not also the app's locale name. The name is NOT one this application ships on BOTH
       halves: `quasar/lang/ja-JP.js` does not exist on this disk, and `src/i18n/locale.ts` refuses a locale it
       cannot answer twice -- the same ruling that refuses plain `ru`'s neighbour 'ru-RU' in the row above it, and
       'de-DE', 'es-ES', 'pt', 'pt-PT', 'zh' and 'zh-TW' further above. So 'ja-JP' falls back to the named default
       AND says which value produced it. */
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warned.mockClear();
    expect(appLocale({ VITE_LOCALE: 'ja-JP' })).toBe('en');
    expect(appLocale({ VITE_LOCALE: 'JA-JP' })).toBe('en');
    expect(warned).toHaveBeenCalledTimes(2);
    expect(warned.mock.calls[0]?.[0]).toContain("holds 'ja-JP'");
    expect(warned.mock.calls[1]?.[0]).toContain("holds 'JA-JP'");
    // ...and the setter refuses the same value, so a menu entry or a call cannot move a run into a language the
    // mechanism cannot answer on both halves.
    expect(setAppLocale('ja-JP', fakeStorage())).toBeNull();
    expect(currentAppLocale()).toBe('ja');
    expect(warned).toHaveBeenCalledTimes(3);
    warned.mockRestore();
    // And the named default is still 'en' -- left where the mechanism found it, so no test below inherits Japanese.
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe('en');
    expect(currentAppLocale()).toBe('en');
  });

  it("'ko-KR' answers Quasar's OWN Korean pack and Vditor's own Korean language name (2026-11-08, `R8.3` KOREAN -- the owner's word \"close ja, start next item\", on his ruling \"yes, one at a time in the given order\" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko, ko being the FOURTH and LAST of the four; a NEW row, the rows above it standing as written)", () => {
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN, AND WHY IT IS SPELLED `ko-KR` AND NOT plain `ko`: the owner named a
    // fourth language in the order he named, and ko is the last of the four. NOTHING WAS FETCHED:
    // `node_modules/quasar/lang/` holds 74 `.js` packs, `ko-KR.js` among them and NO plain `ko.js`, so a bare `ko`
    // would name a pack that is not on this disk -- the SAME measured reason `pt` and `zh` are refused two rows
    // above. The mirror's 12 files hold `ko_KR.js` and no other Korean file, and the row that resolved on both
    // halves is the region-spelled one: `ko-KR` is the THIRD locale whose BOTH halves carry a region, beside
    // `pt-BR` and `zh-CN`. NINE of those 12 are now languages this application answers; the three it holds with no
    // row are `sv_SE.js`, `vi_VN.js` and `zh_TW.js` -- and the file the JAPANESE row above left standing "until
    // `ko` is named" is the file this row names. Italian still has no file there at all.
    const ko = quasarLangPack('ko-KR');
    expect(ko.isoName).toBe('ko-KR');
    // The pack's OWN name for itself, read out of the shipped file rather than spelled here.
    expect(ko.nativeName).toBe('한국어');
    // Quasar's OWN words, read out of the shipped pack and not invented here -- the pair the dialog buttons
    // render and the word a history preview answers with empty, which `src/i18n/messages.ts` took from the pack
    // rather than from this hand's memory (`common.button.cancel.label` / `.close` and
    // `history.preview.noValue.copy`).
    expect(ko.label.cancel).toBe('취소');
    expect(ko.label.close).toBe('닫기');
    expect(ko.label.noValue).toBe('값 없음');
    // The env read, the pack lookup and the Vditor name, all three off the one table.
    expect(appLocale({ VITE_LOCALE: 'ko-KR' })).toBe('ko-KR');
    expect(quasarLangPack('ko-KR').isoName).toBe('ko-KR');
    expect(vditorLang('ko-KR')).toBe('ko_KR');
    // CASE AND SURROUNDING SPACES ARE TOLERATED on this name as on `pt-BR` and `zh-CN`: the read is lower-cased
    // once, so 'KO-KR', ' ko-kr ' and 'ko-KR' all answer the same row of `APP_LOCALE_NAMES`.
    expect(appLocale({ VITE_LOCALE: 'KO-KR' })).toBe('ko-KR');
    expect(appLocale({ VITE_LOCALE: ' ko-kr ' })).toBe('ko-KR');
    // A run may be DECIDED into Korean the way every locale above is: a stored choice first, then the key. A
    // stored 'ko-kr' is the same choice as 'ko-KR'.
    expect(initAppLocale({ env: {}, storage: fakeStorage('ko-kr') })).toBe('ko-KR');
    expect(currentAppLocale()).toBe('ko-KR');
    expect(vditorLang()).toBe('ko_KR');
    expect(initAppLocale({ env: { VITE_LOCALE: 'en' }, storage: fakeStorage('KO-KR') })).toBe('ko-KR');
    expect(currentAppLocale()).toBe('ko-KR');
    /* A BARE 'ko' IS REFUSED -- written down rather than left to a reader who wonders why the row is not spelled
       the way the two-letter language code suggests. The name is NOT one this application ships on BOTH halves:
       `quasar/lang/ko.js` does not exist on this disk (74 `.js` packs in that folder, `ko-KR.js` among them and no
       `ko.js`) while the mirror DOES hold `ko_KR.js` -- the same shape as the `pt` and `zh` refusals two rows
       above, and the mirror image of the `ru` and `ja` rows, where the app-side name is the plain one because
       QUASAR ships it plain. So 'ko' falls back to the named default AND says which value produced it. */
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warned.mockClear();
    expect(appLocale({ VITE_LOCALE: 'ko' })).toBe('en');
    expect(appLocale({ VITE_LOCALE: 'KO' })).toBe('en');
    expect(warned).toHaveBeenCalledTimes(2);
    expect(warned.mock.calls[0]?.[0]).toContain("holds 'ko'");
    expect(warned.mock.calls[1]?.[0]).toContain("holds 'KO'");
    // ...and the setter refuses the same value, so no menu entry or call reaches a language the mechanism cannot
    // answer on both halves.
    expect(setAppLocale('ko', fakeStorage())).toBeNull();
    expect(currentAppLocale()).toBe('ko-KR');
    expect(warned).toHaveBeenCalledTimes(3);
    warned.mockRestore();
    // And the named default is still 'en' -- left where the mechanism found it, so no test below inherits Korean.
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe('en');
    expect(currentAppLocale()).toBe('en');
  });

  it('each consumer asks ONCE, in the file that owns the thing it switches, and no consumer spells a language any more (D-26)', () => {
    // main.ts: one call, one place, and no env read of its own.
    expect(count(mainFileSource, QUASAR_CALL)).toBe(1);
    expect(count(mainFileSource, 'import.meta.env')).toBe(0);
    // The two Vditor call sites: one call each, and the literal each used to hold is gone from that file.
    /* RE-POINTED 2026-12-22 (the second split): the editor's call site stands in `./editorBuild.ts` now (the build
       carries the option); the composable answers 0 for the call and 0 for the literal, and the history preview's
       call is UNMOVED. */
    expect(count(editorBuildFileSource, VDITOR_CALL)).toBe(1);
    expect(count(markdownEditorFileSource, VDITOR_CALL)).toBe(0);
    expect(count(markdownEditorFileSource, "'en_US'")).toBe(0);
    expect(count(editorBuildFileSource, "'en_US'")).toBe(0);
    expect(count(historyPreviewFileSource, VDITOR_CALL)).toBe(1);
    expect(count(historyPreviewFileSource, "'en_US'")).toBe(0);
    // The mechanism is the only place in this area of the tree that spells a language at all. What is pinned is
    // the Vditor SIDE of the table rather than a raw count of every quoted name: `grep -o` measured 4 occurrences
    // of 'en_US' in `locale.ts` and 3 of 'fr_FR' at that stop, because the union type and the function's return
    // type spell them too, and a count over prose is not a fact worth defending. What this row owns is that ONE
    // table maps a locale to each library's name, so the count IS the shape of the claim: one table, one row per
    // locale, one name per library -- the type's union plus one spelling per row.
    // RE-POINTED, each stop measured: 2026-11-07 `R8.3` GERMAN 3 became 4 (the union plus THREE rows); THE SAME
    // DAY A FOURTH TIME `R8.3` SPANISH 4 became 5; 2026-11-08 `R8.3` PORTUGUESE 5 became 6, and what moved in the
    // consumer files is ZERO -- the fifth locale reached `src/i18n/locale.ts`'s table and nobody else's; `R8.3`
    // JAPANESE (the owner's word "ru done, start ja") 8 became 9; THE SAME DAY A THIRD TIME `R8.3` KOREAN ("close
    // ja, start next item") 9 became 10 -- the union plus the NINE rows of the table. A new locale touches NO
    // consumer file at any of those stops.
    expect(count(localeFileSource, "vditor: '")).toBe(10);
    expect(localeFileSource).toContain("vditor: 'en_US'");
    expect(localeFileSource).toContain("vditor: 'fr_FR'");
    expect(localeFileSource).toContain("vditor: 'de_DE'");
    // RE-POINTED THE SAME DAY A FOURTH TIME: the FOURTH name, and the mirror holds the file it names.
    expect(localeFileSource).toContain("vditor: 'es_ES'");
    // RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): the FIFTH name -- the file name Vditor loads from `/vditor`, not
    // this hand's preference.
    expect(localeFileSource).toContain("vditor: 'pt_BR'");
    // RE-POINTED THE SAME DAY (`R8.3`, CHINESE): the SIXTH name -- the file name Vditor loads from `/vditor` for
    // its Simplified Chinese half.
    expect(localeFileSource).toContain("vditor: 'zh_CN'");
    // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN): the SEVENTH name -- the file name Vditor loads from `/vditor`, while
    // `AppLocale` above spells the locale plain `ru`, the name Quasar's own pack carries.
    expect(localeFileSource).toContain("vditor: 'ru_RU'");
    // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE): the EIGHTH name -- the file name Vditor loads from `/vditor`,
    // while `AppLocale` above spells the locale plain `ja`. `ja` is the second locale, after `ru`, whose two halves
    // spell the language their own way.
    expect(localeFileSource).toContain("vditor: 'ja_JP'");
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN): the NINTH name -- the file name Vditor loads from
    // `/vditor`, while `AppLocale` above spells it `ko-KR`. Unlike `ru` and `ja`, BOTH halves carry the region.
    expect(localeFileSource).toContain("vditor: 'ko_KR'");
  });

  it('the ruling "(B)" is visible as an absence: no i18n library and no zip library was added, and this row fetched nothing', () => {
    // `package.json` is the record a fetch would have to leave, and it carries none: `vue-i18n` (this row's option A)
    // and the two zip libraries `902`'s neighbour row `898` would have needed (ruled NOT DOING this same day).
    expect(packageJsonFileSource).not.toContain('vue-i18n');
    expect(packageJsonFileSource).not.toContain('jszip');
    expect(packageJsonFileSource).not.toContain('fflate');
    // The mechanism's own imports, counted MEASURED at each stop -- the count is the record of what a language act
    // costs (`import ` lines, then `from 'quasar/lang/'` lines): 2026-11-07 STAGE A 2 -> 4 (Vue's `ref` for the
    // state and Quasar itself for the live `lang.set`, both already dependencies of this app, so the ruling "(B)
    // -- hand-rolled, nothing fetched" still reads as an absence in `package.json`); `R8.3` GERMAN the same day 4
    // became 5 (`quasar/lang/de`); THE SAME DAY A FOURTH TIME `R8.3` SPANISH 5 became 6 (`quasar/lang/es`);
    // 2026-11-08 `R8.3` PORTUGUESE 6 became 7 and 4 became 5 (`import ptBrLangPack from 'quasar/lang/pt-BR'`);
    // `R8.3` JAPANESE ("ru done, start ja") 9 became 10 and 7 became 8 (`import jaLangPack from
    // 'quasar/lang/ja'`); THE SAME DAY A THIRD TIME `R8.3` KOREAN ("close ja, start next item") 10 became 11 and
    // 8 became 9 (`import koKrLangPack from 'quasar/lang/ko-KR'`). Every one of those new lines is a pack Quasar
    // already ships -- `node_modules/quasar/lang/` holds 74 `.js` files (`pt.js` and `pt-BR.js` both among them,
    // `ja.js` there and no `ja-JP.js`, `ko-KR.js` there and no plain `ko.js`) -- so a language costs an import
    // line and no dependency, and `package.json` below answers the same absences at every one of those stops.
    expect(count(localeFileSource, 'import ')).toBe(11);
    expect(count(localeFileSource, "from 'quasar/lang/")).toBe(9);
    expect(count(localeFileSource, "} from 'quasar';")).toBe(1);
    expect(count(localeFileSource, "} from 'vue';")).toBe(1);
    // ...and nothing new joined the manifest: no i18n library, no zip library, no browser to emulate, no storage
    // library -- every one of those is a fetch, and a fetch is its own ask.
    expect(packageJsonFileSource).not.toContain('jsdom');
    expect(packageJsonFileSource).not.toContain('localforage');
  });

  it('the key is documented where a developer looks: `.env.example` names it and points at the file that reads it', () => {
    expect(envExampleFileSource).toContain('VITE_LOCALE');
    expect(envExampleFileSource).toContain('src/i18n/locale.ts');
    // STAGE A (2026-11-07): the storage key is documented in the same block, because ruling 4 "(b)" makes the
    // stored choice the one that answers first -- a developer who wonders "why is my env key being ignored" has
    // to find the answer here rather than in the source.
    expect(envExampleFileSource).toContain(APP_LOCALE_STORAGE_KEY);
    // RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): the block names the FIFTH value a developer may put in the key,
    // and it names the spelling -- 'pt-BR' -- beside the four it already named.
    expect(envExampleFileSource).toContain('pt-BR');
    // RE-POINTED THE SAME DAY (`R8.3`, CHINESE): and the SIXTH value -- 'zh-CN', spelled as `AppLocale` and both
    // frameworks spell it.
    expect(envExampleFileSource).toContain('zh-CN');
    // RE-POINTED THE SAME DAY (`R8.3`, RUSSIAN): and the SEVENTH value -- plain 'ru'. Pinned as the PHRASE the
    // block writes rather than as the two letters, which appear in English prose everywhere on that page and
    // would prove nothing.
    expect(envExampleFileSource).toContain('RUSSIAN LANDS AS plain ru');
    // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): and the EIGHTH value --
    // plain 'ja', pinned as that same kind of PHRASE for the same reason.
    expect(envExampleFileSource).toContain('JAPANESE LANDS AS plain ja');
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): and
    // the NINTH value -- 'ko-KR', spelled as `AppLocale` and Quasar spell it, pinned as a PHRASE because 'ko' and
    // 'KR' in loose prose would prove nothing.
    expect(envExampleFileSource).toContain('KOREAN LANDS AS ko-KR');
  });

  it('STAGE A: a run is decided in the ruled order -- stored choice, then the build-time key, then the default (ruling 4 "(b)")', () => {
    // A stored choice beats the key, even when the key says the other language.
    expect(initAppLocale({ env: { VITE_LOCALE: 'en' }, storage: fakeStorage('fr') })).toBe('fr');
    expect(currentAppLocale()).toBe('fr');
    expect(quasarLangPack().isoName).toBe('fr');
    expect(vditorLang()).toBe('fr_FR');
    // Nothing stored: the key answers. Nothing stored AND no key: the named default answers.
    expect(initAppLocale({ env: { VITE_LOCALE: 'en' }, storage: fakeStorage() })).toBe('en');
    expect(initAppLocale({ env: {}, storage: fakeStorage() })).toBe(APP_LOCALE_DEFAULT);
    // A stored value nobody understands is not a choice: it falls through to the key instead of answering an error.
    expect(initAppLocale({ env: { VITE_LOCALE: 'fr' }, storage: fakeStorage('french') })).toBe('fr');
    expect(initAppLocale({ env: {}, storage: fakeStorage('french') })).toBe(APP_LOCALE_DEFAULT);
  });

  it("STAGE A: setAppLocale moves the state, writes the storage, and hands Quasar's own pack to the live switch -- the flip end to end", () => {
    const storage = fakeStorage();
    initAppLocale({ env: {}, storage });
    /* WHY THE CALL IS STUBBED AND READ BACK INSTEAD OF OBSERVED ON QUASAR ITSELF -- measured at this stop, not
       inherited: `vitest.config.ts` runs this file with `environment: 'node'`, and the Quasar build that resolves
       here is the SSR one, whose `lang.set` refuses a single argument -- the first run of this file printed "SSR
       ERROR: second param required: Lang.set(lang, ssrContext)". The shipped application is the CLIENT build,
       where `set(pack)` is the live switch this call is written for (`quasar.client.js` carries it;
       `dist/types/index.d.ts` documents it as "Set another Quasar Language Pack"). Watching Quasar's own labels
       move would need a browser, and a browser (jsdom) is a fetch, therefore its own ask. So the flip is pinned by
       what the mechanism DOES: state moved, storage written, Quasar's OWN pack handed to `lang.set`. */
    expect(typeof Quasar.lang.set).toBe('function');
    const writtenToQuasar: string[] = [];
    const applyLang = vi
      .spyOn(Quasar.lang, 'set')
      .mockImplementation((pack) => void writtenToQuasar.push(pack.isoName));
    expect(setAppLocale('fr', storage)).toBe('fr');
    expect(currentAppLocale()).toBe('fr');
    expect(storage.writes).toEqual(['fr']);
    expect(writtenToQuasar).toEqual(['fr']);
    expect(applyLang).toHaveBeenCalledTimes(1);
    expect(applyLang.mock.calls[0]?.[0].isoName).toBe('fr');
    expect(applyLang.mock.calls[0]?.[0].label.cancel).toBe('Annuler'); // Quasar's own text, not a stub made here
    // The app's own two lookups follow the same state -- what stage B's strings and stage C's control will ride on.
    expect(quasarLangPack().isoName).toBe('fr');
    expect(vditorLang()).toBe('fr_FR');
    // And back again: case and surrounding spaces are tolerated on this path too, and both writes are recorded.
    expect(setAppLocale(' EN ', storage)).toBe('en');
    expect(currentAppLocale()).toBe('en');
    expect(storage.writes).toEqual(['fr', 'en']);
    expect(writtenToQuasar).toEqual(['fr', 'en-US']);
    applyLang.mockRestore();
  });

  it('STAGE A: a value the switch does not ship is refused, and refusing moves nothing', () => {
    const storage = fakeStorage();
    initAppLocale({ env: {}, storage });
    /* WHY THE STUB again here: the same measured SSR-build fact as the test above. What this test wants is that a
       refused value reaches NOBODY -- not the state, not the storage, not Quasar. */
    const applyLang = vi.spyOn(Quasar.lang, 'set').mockImplementation(() => {});
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warned.mockClear();
    expect(setAppLocale('french', storage)).toBeNull();
    expect(warned).toHaveBeenCalledTimes(1);
    expect(warned.mock.calls[0]?.[0]).toContain('french');
    expect(currentAppLocale()).toBe('en');
    expect(storage.writes).toEqual([]);
    expect(applyLang).toHaveBeenCalledTimes(0);
    expect(quasarLangPack().isoName).toBe('en-US');
    expect(vditorLang()).toBe('en_US');
    applyLang.mockRestore();
  });

  it('STAGE A: the storage key is named ONCE, the browser guard is a `typeof` read on both halves, and no browser is emulated', () => {
    expect(APP_LOCALE_STORAGE_KEY).toBe('notenode.locale');
    expect(count(localeFileSource, "APP_LOCALE_STORAGE_KEY = '")).toBe(1);
    expect(count(localeFileSource, 'localStorage.getItem(')).toBe(1);
    expect(count(localeFileSource, 'localStorage.setItem(')).toBe(1);
    expect(count(localeFileSource, 'typeof localStorage')).toBe(2);
    // The harness stays what it was: `environment: 'node'`, which is WHY the handle is an argument.
    expect(vitestConfigFileSource).toContain("environment: 'node'");
    // `main.ts` says "decide at startup" exactly once and still reads no env key of its own.
    expect(count(mainFileSource, 'initAppLocale()')).toBe(1);
    expect(count(mainFileSource, 'import.meta.env')).toBe(0);
  });

  it('the mechanism stays a small file, pinned as data (D20 aim: 250 lines) (RE-POINTED 2026-11-07: MEASURED as written) (AND A FOURTH TIME THE SAME DAY BY `R8.3` SPANISH: 247 became 262, TWELVE LINES OVER THE AIM -- the pin below moves from 250 to 300, on the recommendation the owner took with "yes, one at a time in the given order") (AND A FIFTH TIME 2026-11-08 BY `R8.3` PORTUGUESE: 262 became 298, which is TWO LINES UNDER the 300 ceiling the Spanish act raised it to -- so the ceiling stands, and the next named language crosses it on HIS word, not this hand\'s) (AND A SIXTH TIME THE SAME DAY 2026-11-08 BY `R8.3` CHINESE: 298 became 317, and THE CEILING MOVES 300 -> 400 ON HIS WORD, verbatim: "Yes for languages the limit does not make sense. Ok start the job")', () => {
    // THE AIM AND THE CEILING, measured at every stop: D20's 250-line aim for a mechanism, and the ceiling read
    // off the census value below. Each number is this file's line count at that stop, `git diff --numstat` in
    // brackets, and every move of the pin is said out loud rather than slid under.
    // STAGE A 2026-11-07: 100 -> 240 (state, the storage handle, the setter) -- 10 short of the 250 aim, and
    // stage B's dictionary is a NEW file (`src/i18n/messages.ts`), not more lines in this one.
    // RE-POINTED 2026-11-07 by `R8.3` GERMAN: 240 became 247 -- 2 lines of code (the third pack import, the third
    // row of the table) and 5 of comment naming the ruling; the union, the two `=== 'de'` branches and the widened
    // return type each moved a line the file already held. 3 lines from the aim, so the NEXT line here is a
    // ruling, not a tidy-up.
    // RE-POINTED THE SAME DAY A FOURTH TIME (`R8.3`, SPANISH): 247 became 262 and THE AIM IS CROSSED (23 / 8: 3
    // lines of code -- the fourth import, the fourth row of `APP_LOCALE_PACKS`, the widened `vditor` union -- and
    // 12 of comment, one naming the FINDING the mirror answers: 12 files, none of them italian. The 8 removed
    // lines are committed comment sentences this act continued, each moved with the code it carries, none
    // shortened). THE PIN MOVES IN THIS COMMIT, 250 -> 300, AND IT IS THE RULING THE ACT WAS PRICED ON: the
    // recommendation the owner took was to raise this file's own ceiling to `toBeLessThan(300)` IN THE FIRST
    // LANGUAGE COMMIT rather than split the file mid-act or stop the language at line 248. 262 leaves 38 lines of
    // headroom; `messages.ts` is the dictionary he has already ruled "can be big as needed" and this file is not.
    // RE-POINTED A FIFTH TIME 2026-11-08 (`R8.3`, PORTUGUESE -- "ok now let's do the Portuguese"): 262 became 298
    // (45 / 9) and THE CEILING BELOW DOES NOT MOVE -- 298 stands TWO LINES under the 300 the SPANISH act raised it
    // to, and that margin is the whole point: italian crosses 300, and crossing a ceiling is HIS ruling to make,
    // not this hand's to pre-empt by moving a number out of the way.
    // RE-POINTED A SIXTH TIME THE SAME DAY (`R8.3`, CHINESE -- the owner's word, given before this hand wrote a
    // line of Chinese: "Yes for languages the limit does not make sense. Ok start the job"): 298 became 317 (25 /
    // 6) and THE CEILING MOVES 300 -> 400. WHAT HIS WORD RULES is the number this row exists to hold for a
    // LANGUAGE act: the 250-line aim was written for a mechanism, and adding a locale the mechanism already knows
    // how to answer -- one import, one union member, one row each in `APP_LOCALES`, `APP_LOCALE_NAMES` and
    // `APP_LOCALE_PACKS`, one wider `vditor` union -- is not the case that aim was written for. THE NUMBER DOES
    // NOT GO AWAY: 317 is pinned below as a measurement and 400 is its ceiling, headroom for the THREE languages
    // he named in the same sentence at about 20 lines a language. What a language costs in lines is prettier's
    // doing: the widened `vditorLang` signature broke across THREE lines at the Chinese act after standing on one
    // at 118 columns, while the Portuguese and Korean widenings stayed inside printWidth. The mirror's missing
    // italian file is ruled NOT DOING by section 25.
    // RE-POINTED A SEVENTH TIME 2026-11-08 (`R8.3`, JAPANESE -- "ru done, start ja"): 334 became 353 (25 / 6) and
    // THE 400 CEILING IS NOT MOVED A SECOND TIME -- 353 stands 47 lines under it. RE-POINTED AN EIGHTH TIME THE
    // SAME DAY (`R8.3`, KOREAN -- "close ja, start next item", ko being the FOURTH and LAST of the four): 353
    // became 378 (32 / 7) and IT IS NOT MOVED A THIRD TIME -- 378 stands 22 lines under it.
    // WHAT STAYS HIS, AND IS NOT DECIDED HERE: the SPLIT QUESTION for the files over 250 lines -- the same family
    // `scripts/gate.sh` NAMES and does not fail (at the last of these stops `src/i18n/messages.ts` 3,903,
    // `menuGroups.ts` 439, `menuGroupsScreenAndSession.ts` 342, `useMarkdownEditor.ts` 383) -- which a word about
    // LANGUAGE acts does not settle. And ko, which this act LANDS but does not CLOSE: `MASTER_PLAN` 902 stands
    // closed exactly as section 23 closed it, and `P8` stands open, unsigned and untagged.
    expect(lines(localeFileSource)).toBe(EXPECTED_LINES['i18n/locale.ts']);
    // THE CEILING MOVED 300 -> 400 IN THE CHINESE COMMIT, AND IT IS THE RULING THAT ACT WAS PRICED ON -- the
    // owner's word "Yes for languages the limit does not make sense". RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN):
    // 317 became 334, 17 lines, and the 400 CEILING STANDS UN-MOVED -- this act asked for no new headroom, which
    // is what the owner's word bought: 66 lines of headroom left for the two languages he put in the same
    // sentence (ja, then ko). THE 400 CEILING below is read off the census value rather than off the file.
    expect(EXPECTED_LINES['i18n/locale.ts']).toBeLessThan(400);
  });
});
