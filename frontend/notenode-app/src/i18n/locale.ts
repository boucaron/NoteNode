/**
 * P8 ROW `R8.3` (`MASTER_PLAN` line 902, i18n): THE LOCALE IS ONE READ, IN ONE PLACE.
 *
 * WHY HAND-ROLLED. The ask offered two shapes: fetch `vue-i18n` -- a network run of its own, a `package.json` +
 * `package-lock.json` write and a new pin in a tree already burned twice by a fetch (`sass-embedded` at `ASK 103`,
 * `openapi-typescript`) -- or hand-roll it, as the flag mechanism of `ASK 112` was. The owner ruled for the latter,
 * and the absence is measured: `vue-i18n` is 0 hits in `package.json`, 0 in the lockfile and absent from
 * `node_modules`. Nothing was fetched to land this file.
 *
 * THE CENSUS, and why the switch is the mechanism and not a translation service. A script over `src` counted
 * user-visible strings outside the tests: 70 source files carry them, 276 distinct strings, 173 of them three words
 * or more, and 111 of the 276 are pinned VERBATIM inside test files (265 occurrences across 40 of the 55 test
 * files) -- the pins, not the translations, are the expensive half of this row. Meanwhile two of this app's three
 * chrome surfaces are ALREADY translated by the libraries that draw them: `node_modules/quasar/lang` ships 75 packs
 * (`fr.js` among them), which `src/main.ts` read none of, while Vditor was pinned `lang: 'en_US'` at two call sites
 * even though the git-ignored local mirror `public/vditor/dist/js/i18n` ships 12 language files including
 * `fr_FR.js`. Those two halves are a switch, not a translation job -- and a switch needs one owner, this file.
 *
 * WHAT THIS FILE DOES NOT DO. It translates nothing of this application's own: the French it delivers comes from
 * Quasar's own pack and Vditor's own file, both installed, so no accented literal is typed by a hand -- whether a
 * hand may write one is the owner's ruling, and the string tranches wait on it. It fetches nothing, adds no
 * dependency and changes no default: the locale that ships when the key is absent is 'en', which is what every
 * screen of this application shows today.
 *
 * STAGE A OF THE LIVE SWITCH (`docs/P8-PLAN.md` section 20): THE LOCALE IS NOW STATE, NOT ONLY AN ENV READ -- a
 * reactive value with one setter, decided once in the ruled order (a stored choice first, then the build-time key,
 * then the named default) and movable while the app is open. Because `quasarLangPack()` and `vditorLang()` answer
 * the LIVE locale when the caller names none, `src/main.ts` and the two Vditor call sites keep asking once and get
 * whatever the user picked. Vue's `ref` and Quasar itself were the only additions, both already in `package.json`.
 *
 * THE FOUR RULINGS THIS STAGE WAS CRAFTED ON: dictionary keys by IDENTIFIER (stage B, not built here);
 * `HelpPage.vue` stays DOCUMENTATION in English; the control is a TOGGLE entry in the drawer's `View` group (stage
 * C, not built here); and PERSISTENCE IS YES -- a stored choice beats the build-time key, which becomes the
 * first-run default. Only the NAME of the storage key was left unruled: the name below is this file's own, carries
 * this app's prefix, and moving it is one line here plus the one test that quotes it.
 *
 * WHAT THE ASCII RULE NO LONGER BLOCKS. The "no accented literal" paragraph above records the stop that wrote it;
 * the owner ruled otherwise (`docs/P8-PLAN.md` section 19, the UTF-8 ruling), so stage B's dictionary may hold
 * accented French. It is not here yet: this stage is the switch, not the strings.
 */

import { Quasar } from 'quasar';
import { ref } from 'vue';

import enUsLangPack from 'quasar/lang/en-US';
import frLangPack from 'quasar/lang/fr';
import deLangPack from 'quasar/lang/de';
import esLangPack from 'quasar/lang/es';
import ptBrLangPack from 'quasar/lang/pt-BR';
import zhCnLangPack from 'quasar/lang/zh-CN';
import ruLangPack from 'quasar/lang/ru';
import jaLangPack from 'quasar/lang/ja';
import koKrLangPack from 'quasar/lang/ko-KR';

/** The locales this application can answer. Adding one means adding its row to `APP_LOCALE_PACKS` below and nothing
 *  else: the read, the fallback and the two framework mappings all key off this union. `R8.3` opened it from 'en'
 *  and 'fr' to the nine it answers now, one language at a time on the owner's ruling "yes, one at a time in the
 *  given order", in the order he named: zh-CN, then ru, then ja, then ko. Nothing was fetched for any of them --
 *  every Quasar pack and every mirror file named on its row below was already installed -- and the named default
 *  stayed 'en' throughout: a new locale is SELECTABLE, it is not what a first run answers.
 *  Every spelling here is a disk reading rather than a taste -- the Quasar pack's own `isoName` and `nativeName`
 *  and the mirror's own file names, each re-taken at the language act that opened the row -- and
 *  `src/i18n/locale.test.ts` pins each spelling together with the refusal it implies. `pt-BR`, `zh-CN` and `ko-KR`
 *  carry a region because BOTH halves of their row carry one; `ru` and `ja` are plain because the Quasar half of
 *  each of those rows is plain while the mirror spells them `ru_RU.js` and `ja_JP.js`; 'de' and 'es' are plain on
 *  the app side (Quasar ships `de.js` and `es.js`) while the mirror names them `de_DE.js` and `es_ES.js`. The disk
 *  reading behind each of these spellings is written on the row it belongs to.
 *  A name this application cannot answer on BOTH halves is refused, and a region-suffixed name is accepted only
 *  when it IS a locale this application ships: 'pt', 'pt-PT', 'zh', 'zh-TW', 'ko', 'de-DE', 'es-ES', 'ru-RU' and
 *  'ja-JP' all fall back to the named default. `zh-TW` COULD resolve on both halves and is NOT opened here: naming
 *  a locale is the owner's act, not this file's. 75 is the pack count the census recorded and 74 the number of
 *  `.js` files in `node_modules/quasar/lang` as `R8.3` re-counted it: both stand, for different stops. This union
 *  is the only language name the consumers can spell -- `src/main.ts` and the two Vditor call sites name no
 *  language at all, so a locale missing here cannot be asked for. The file works under a 400-line ceiling pinned
 *  by `src/i18n/locale.test.ts`.
 */
export type AppLocale = 'en' | 'fr' | 'de' | 'es' | 'pt-BR' | 'zh-CN' | 'ru' | 'ja' | 'ko-KR';

export const APP_LOCALES: readonly AppLocale[] = ['en', 'fr', 'de', 'es', 'pt-BR', 'zh-CN', 'ru', 'ja', 'ko-KR'];

/* The spellings this mechanism accepts, and the ONE canonical locale each answers (D-26: one owner per fact). Every
   name is read lower-cased, so the single-word locales answer themselves and `pt-BR`, `zh-CN` and `ko-KR` come back
   spelled as `AppLocale` names them -- 'pt-br', 'PT-br' and ' pt-br ' all answer the same row of `APP_LOCALE_PACKS`
   below. A region-suffixed name is accepted ONLY if it IS a locale this application ships: 'pt-br', 'zh-cn' and
   'ko-kr' are, and 'de-DE' / 'es-ES' are not, which is the sentence `src/i18n/locale.test.ts` pins for both halves.
   A bare 'ko' is refused exactly the way 'pt' and 'zh' are: Quasar ships `ko-KR.js` and no plain `ko.js`, so the
   app-side name IS the region-spelled one. The three functions below read this table instead of spelling the names
   a second and third time. */
const APP_LOCALE_NAMES: Record<string, AppLocale> = {
  en: 'en',
  fr: 'fr',
  de: 'de',
  es: 'es',
  'pt-br': 'pt-BR',
  'zh-cn': 'zh-CN',
  ru: 'ru',
  ja: 'ja',
  'ko-kr': 'ko-KR',
};

/** The env key, named once so "which key switches the language" has one answer. It is NOT a feature flag:
 *  `src/flags.ts` answers on/off questions and this answers which-language, and `docs/P8-PLAN.md` section 7
 *  counts a flag per feature rather than per question. */
export const APP_LOCALE_ENV_KEY = 'VITE_LOCALE';

/** ABSENT means this, and it is written here as a fact rather than left to an env file: 'en' is what this
 *  application showed before this file existed, so landing the mechanism changes nothing on screen until the owner
 *  writes the key in his own git-ignored `.env.local`. */
export const APP_LOCALE_DEFAULT: AppLocale = 'en';

type LocalePacks = {
  /** Quasar's own pack object, the one `quasar/lang/<iso>` resolves to -- one of the 75 packs the framework ships. */
  quasar: typeof enUsLangPack;
  /** Vditor's own language name, which is also the file name under `dist/js/i18n/` of the local mirror. */
  vditor: 'en_US' | 'fr_FR' | 'de_DE' | 'es_ES' | 'pt_BR' | 'zh_CN' | 'ru_RU' | 'ja_JP' | 'ko_KR';
};

/** One row per locale, so "what does each library answer for this locale" has one owner (D-26). The Quasar side is
 *  the pack object itself; the Vditor side is a name, because Vditor loads its language file from the `cdn` this app
 *  pins at `/vditor` -- the git-ignored local copy `scripts/sync-vditor-assets.sh` maintains. */
const APP_LOCALE_PACKS: Record<AppLocale, LocalePacks> = {
  en: { quasar: enUsLangPack, vditor: 'en_US' },
  fr: { quasar: frLangPack, vditor: 'fr_FR' },
  de: { quasar: deLangPack, vditor: 'de_DE' },
  // `R8.3`, SPANISH: measured, not assumed -- `node_modules/quasar/lang/es.js` is one of the 75 packs Quasar ships
  // and the mirror `public/vditor/dist/js/i18n/` holds `es_ES.js`, so BOTH halves of this row resolve locally.
  es: { quasar: esLangPack, vditor: 'es_ES' },
  // `R8.3`, PORTUGUESE: Quasar ships `quasar/lang/pt-BR.js` (the folder also holds `pt.js`, which this app does not
  // answer, and the mirror holds no `pt`-named file and no `pt_PT.js`) and its 12 language files hold `pt_BR.js`:
  // both halves resolve locally, on the BRAZILIAN spelling, and a plain-'pt' row would name a Vditor language that
  // is not on this disk.
  'pt-BR': { quasar: ptBrLangPack, vditor: 'pt_BR' },
  // `R8.3`, CHINESE: Quasar ships `quasar/lang/zh-CN.js` (the folder holds `zh-TW.js` and NO plain `zh.js`) and the
  // mirror holds `zh_CN.js` beside `zh_TW.js`: both halves resolve locally, on the SIMPLIFIED spelling. A plain 'zh'
  // row would name a pack NEITHER half ships, and `zh-TW` is not opened here: naming a locale is the owner's act.
  'zh-CN': { quasar: zhCnLangPack, vditor: 'zh_CN' },
  // `R8.3`, RUSSIAN: Quasar ships `quasar/lang/ru.js` (`isoName: 'ru'`, no `ru-RU.js` among the 74 `.js` packs) and
  // the mirror's only Russian file is `ru_RU.js`: both halves resolve, each spelling the language its own way, and
  // a 'ru-RU' row would name a Quasar pack that is not on this disk.
  ru: { quasar: ruLangPack, vditor: 'ru_RU' },
  // `R8.3`, JAPANESE: Quasar ships `quasar/lang/ja.js` (`isoName: 'ja'`, no `ja-JP.js` among the 74 `.js` packs) and
  // the mirror's only Japanese file is `ja_JP.js`: both halves resolve, spelling the language their own way exactly
  // as `ru` does -- `AppLocale` takes Quasar's plain `ja`, Vditor loads `ja_JP`.
  ja: { quasar: jaLangPack, vditor: 'ja_JP' },
  // `R8.3`, KOREAN: Quasar ships `quasar/lang/ko-KR.js` (`isoName: 'ko-KR'`, and NO plain `ko.js` among the 74 `.js`
  // packs) and the mirror's only Korean file is `ko_KR.js`: both halves resolve, and both carry a region the way
  // `pt-BR` and `zh-CN` do, so this row is keyed `ko-KR` and a bare 'ko' answers the named default.
  'ko-KR': { quasar: koKrLangPack, vditor: 'ko_KR' },
};

/** The locale this run answers. Read at call time and not at module load for the same reason `src/flags.ts` reads at
 *  call time: a value a test cannot flip is a value nobody verifies, so `env` is an argument a test can supply. */
export function appLocale(env: Record<string, unknown> = import.meta.env): AppLocale {
  const raw = env[APP_LOCALE_ENV_KEY];
  if (raw === undefined || raw === '') {
    return APP_LOCALE_DEFAULT;
  }
  const value = String(raw).trim().toLowerCase();
  // One read of `APP_LOCALE_NAMES` (`R8.3`): every accepted name has one owner instead of three spellings across
  // three functions, and a name this application does not ship still falls back to the named default.
  const accepted = APP_LOCALE_NAMES[value];
  if (accepted !== undefined) {
    return accepted;
  }
  // Not a locale this application ships: the named default answers, and the value that produced it stays visible in
  // the console instead of being guessed at -- the same shape `featureEnabled` takes for a value it does not know.
  console.warn(
    `appLocale: '${APP_LOCALE_ENV_KEY}' holds '${String(raw)}', which is not one of ${APP_LOCALES.join(', ')}; using the default '${APP_LOCALE_DEFAULT}'`,
  );
  return APP_LOCALE_DEFAULT;
}

/** Quasar's side of the switch, for `src/main.ts` to hand to `app.use(Quasar, { lang })`. Quasar uses this pack for
 *  its own labels -- dialog buttons, table labels, pagination, date and time pickers -- where a large share of this
 *  app's visible chrome already lives. The default argument is the LIVE locale, not a fresh env read. */
export function quasarLangPack(forLocale: AppLocale = currentAppLocale()): typeof enUsLangPack {
  return APP_LOCALE_PACKS[forLocale].quasar;
}

/** Vditor's side of the switch, for the two call sites that build an editor or a preview. Vditor loads
 *  `dist/js/i18n/<name>.js` from its `cdn` option, which this app points at `/vditor`. The git-ignored local mirror
 *  there was measured at 12 language files -- the same 12 at every `R8.3` re-count -- and NINE of them are the names
 *  this type lists and the table above answers (`sv_SE.js`, `vi_VN.js` and `zh_TW.js` have no row here). A finding
 *  rather than a comfort: Italian, one of the languages the owner named, has NO file in that folder at all, so an
 *  italian row would have Quasar's `it.js` and no Vditor language; `zh_TW.js` stands unused for the same reason --
 *  opening a locale is the owner's act. The mirror's file names use underscores where `AppLocale` uses a hyphen or
 *  nothing ('pt-BR' answers `pt_BR`, plain 'ru' answers `ru_RU`): the two spellings belong to the two libraries.
 *  This function only supplies the name -- Vditor fixes its language when an instance is built, so a language change
 *  reaches an editor through the re-built instance, which is stage D. The type below names all nine so a row cannot
 *  drift from what the mirror answers, and this file's own test row counts the table's spellings to pin that claim. */
export function vditorLang(
  forLocale: AppLocale = currentAppLocale(),
): 'en_US' | 'fr_FR' | 'de_DE' | 'es_ES' | 'pt_BR' | 'zh_CN' | 'ru_RU' | 'ja_JP' | 'ko_KR' {
  return APP_LOCALE_PACKS[forLocale].vditor;
}

/* STAGE A BELOW: the state, its storage handle, and the one setter -- written after the mechanism above rather than
   inside it, so the landed half stays byte-for-byte where this file's own tests read it. */

/** The storage key of the user's own choice. Ruling 4 is "(b) -- stored, stored choice wins", and this is the key it
 *  is stored under; the name is this file's own. */
export const APP_LOCALE_STORAGE_KEY = 'notenode.locale';

/** The handle the state reads and writes through. It is a parameter everywhere in this file rather than a
 *  `localStorage` call in place for one measured reason: `frontend/notenode-app/vitest.config.ts` sets
 *  `environment: 'node'`, so a test has no browser to borrow -- it hands `initAppLocale` and `setAppLocale` a fake
 *  instead. Adding jsdom or a storage library would be a fetch, and a fetch is its own ask (`ASK 112`'s shape). */
export type AppLocaleStorage = {
  read(): string | null;
  write(value: AppLocale): void;
};

/** The handle the shipped application uses. The `typeof` read is the whole browser guard: where there is no storage
 *  object this answers "no stored choice" and "written nowhere" instead of throwing. The `try` halves cover a browser
 *  that owns a storage object and still refuses it (private mode): losing the choice must not break an open run. */
export const browserLocaleStorage: AppLocaleStorage = {
  read() {
    if (typeof localStorage === 'undefined') return null;
    try {
      return localStorage.getItem(APP_LOCALE_STORAGE_KEY);
    } catch {
      return null;
    }
  },
  write(value) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(APP_LOCALE_STORAGE_KEY, value);
    } catch {
      // Nothing to do: the choice is not remembered, and this run keeps the language it was given.
    }
  },
};

/** 'en', 'FR' and ' fr ' answer a locale; everything else -- an empty string, a mistyped name, nothing at all --
 *  answers null. The one reader of that fact, used by the stored value and by the setter alike, so both halves of
 *  this file fall back the way `appLocale` already does for a value it does not understand. */
function parseLocale(raw: unknown): AppLocale | null {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase();
  // The accepted names live in `APP_LOCALE_NAMES` (`R8.3`): the stored value and the setter accept exactly what
  // `appLocale` accepts -- 'pt-br' among them -- and the null answer is unchanged.
  return APP_LOCALE_NAMES[value] ?? null;
}

/** The live locale. `null` means nobody has decided it for this run yet, which is what lets `initAppLocale` -- and a
 *  test -- say "decide again" with a different storage handle instead of needing a reset hook. */
const liveLocale = ref<AppLocale | null>(null);

/** What a decision may be handed: a storage handle and an env object. Both default to what the shipped app reads; a
 *  test hands both and never touches a browser. */
export type AppLocaleInit = {
  env?: Record<string, unknown>;
  storage?: AppLocaleStorage;
};

/** The order the owner ruled: a stored choice first, then the build-time key, then the named default. A stored value
 *  nobody understands is not a choice, so it falls through to the key rather than answering an error. */
function decideLocale(init: AppLocaleInit): AppLocale {
  const stored = parseLocale((init.storage ?? browserLocaleStorage).read());
  if (stored !== null) return stored;
  return appLocale(init.env ?? import.meta.env);
}

/** Decide this run's locale, once, at startup -- `src/main.ts` calls it before it installs Quasar, so the pack Quasar
 *  is installed with is the pack this order chose. Returns the locale it decided. */
export function initAppLocale(init: AppLocaleInit = {}): AppLocale {
  const decided = decideLocale(init);
  liveLocale.value = decided;
  return decided;
}

/** The language the application is answering right now. If nobody has decided it yet -- a test that skipped
 *  `initAppLocale`, a module imported before `main.ts` runs -- this decides it once in the same order and keeps that
 *  answer, so there is still one locale per run. */
export function currentAppLocale(): AppLocale {
  if (liveLocale.value === null) liveLocale.value = decideLocale({});
  return liveLocale.value;
}

/** THE LIVE SWITCH. One call moves the language of the whole run: the state moves, the choice is written to the
 *  storage, and Quasar's own chrome is re-applied through `Quasar.lang.set`, the framework's documented way to "Set
 *  another Quasar Language Pack" (`node_modules/quasar/dist/types/index.d.ts`, and the function is present in
 *  `dist/quasar.client.js`). Vditor's side is NOT moved here: it fixes its language when an instance is built, and
 *  that is stage D, with its `cdn` blocker named in `docs/P8-PLAN.md` section 20 and still unrulied. */
export function setAppLocale(
  next: AppLocale | string,
  storage: AppLocaleStorage = browserLocaleStorage,
): AppLocale | null {
  const value = parseLocale(next);
  if (value === null) {
    console.warn(
      `setAppLocale: '${String(next)}' is not one of ${APP_LOCALES.join(', ')}; the app stays '${currentAppLocale()}'`,
    );
    return null;
  }
  liveLocale.value = value;
  storage.write(value);
  // Measured, not assumed: `lang.set` is documented in `node_modules/quasar/dist/types/index.d.ts` ("Set another
  // Quasar Language Pack") and present in `dist/quasar.client.js`, the build the shipped app runs. The TEST harness
  // resolves the SSR build instead, whose `set` demands a second argument -- hence the stub in `locale.test.ts`.
  Quasar.lang.set(APP_LOCALE_PACKS[value].quasar);
  return value;
}
