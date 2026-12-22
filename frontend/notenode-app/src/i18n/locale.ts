/**
 * P8 ROW `R8.3` (`MASTER_PLAN` line 902, i18n): THE LOCALE IS ONE READ, IN ONE PLACE -- the only file that reads
 * the language env key, the only place a locale name is spelled, and the owner of the locale state. Since STAGE A
 * (2026-11-07, `docs/P8-PLAN.md` section 20) that state is a reactive value with one setter, decided once in the
 * ruled order (stored choice, then the build-time key, then the named default); `quasarLangPack()` and
 * `vditorLang()` answer the LIVE locale when the caller names none, which is why `src/main.ts` and the two Vditor
 * call sites ask once and never name a language.
 *
 * HAND-ROLLED, NOTHING FETCHED (the owner's ruling "(B)", 2026-11-07). The absence is measured: `vue-i18n` is 0
 * hits in `package.json`, 0 in the lockfile and absent from `node_modules`; `ref` and Quasar were the only new
 * lines and both were already dependencies. This file adds no dependency and changes no default: absent the key
 * the answer is 'en', what every screen of this application shows today.
 *
 * A SWITCH, NOT A TRANSLATION JOB. Both chrome surfaces are already translated by the libraries that draw them:
 * every locale in `APP_LOCALE_PACKS` below resolves on BOTH halves -- a pack in `node_modules/quasar/lang` (74
 * `.js` files as `R8.3` counted them 2026-11-07, 75 as the census that opened this row read them: both numbers
 * stand, for different stops) and a file of the git-ignored mirror `public/vditor/dist/js/i18n` (12 language
 * files). So the French this app delivers is Quasar's own pack and Vditor's own file, and no accented literal of
 * this app's own is typed here. The application's strings live in `src/i18n/messages.ts`, where accented French is
 * allowed (the UTF-8 ruling, `docs/P8-PLAN.md` section 19).
 *
 * THE RULINGS THIS FILE IS CRAFTED ON (2026-11-07): dictionary keys by IDENTIFIER, in that other file;
 * `HelpPage.vue` stays DOCUMENTATION in English; the control is a TOGGLE entry in the drawer's `View` group;
 * PERSISTENCE IS YES -- a stored choice beats the build-time key, which becomes the first-run default. Only the
 * NAME of the storage key was left unruled: it is this file's own, carries this app's prefix, and moving it is
 * one line here plus the one test that quotes it.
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
 *  and 'fr' to the nine it answers now -- one language at a time on the owner's ruling "yes, one at a time in the
 *  given order", in the order he named 2026-11-08 (zh-CN, then ru, then ja, then ko) -- with nothing fetched and
 *  the named default still 'en': a new locale is SELECTABLE, never what a first run answers.
 *  Every spelling is a disk reading rather than a taste -- the Quasar pack's own `isoName` on one half, the
 *  mirror's own file name on the other, each re-taken at the language act that opened its row and written on that
 *  row below. `pt-BR`, `zh-CN` and `ko-KR` carry a region because BOTH halves of their row carry one; `ru` and
 *  `ja` are plain because the Quasar half of each is plain while the mirror spells them `ru_RU.js` and `ja_JP.js`;
 *  'de' and 'es' are plain app-side names for the mirror's `de_DE.js` and `es_ES.js`.
 *  A name this application cannot answer on BOTH halves is refused, and a region-suffixed name is accepted only
 *  when it IS a locale this application ships: 'pt', 'pt-PT', 'zh', 'zh-TW', 'ko', 'de-DE', 'es-ES', 'ru-RU' and
 *  'ja-JP' all fall back to the named default, each pinned as a refusal in `src/i18n/locale.test.ts`. `zh-TW`
 *  COULD resolve on both halves and is NOT opened here: naming a locale is the owner's act, not this file's. This
 *  union is the only language name the consumers can spell, so a locale missing here cannot be asked for. The file
 *  works under a 400-line ceiling pinned by `src/i18n/locale.test.ts`.
 */
export type AppLocale = 'en' | 'fr' | 'de' | 'es' | 'pt-BR' | 'zh-CN' | 'ru' | 'ja' | 'ko-KR';

export const APP_LOCALES: readonly AppLocale[] = ['en', 'fr', 'de', 'es', 'pt-BR', 'zh-CN', 'ru', 'ja', 'ko-KR'];

/* The spellings this mechanism accepts and the ONE canonical locale each answers (D-26: one owner per fact) -- the
   three functions below read this table instead of spelling a name a second or third time. Every name is read
   lower-cased, so 'pt-br', 'PT-br' and ' pt-br ' all answer the same row of `APP_LOCALE_PACKS`. A region-suffixed
   name is accepted ONLY if it IS a locale this application ships: 'pt-br', 'zh-cn' and 'ko-kr' are, 'de-DE' and
   'es-ES' are not -- the sentence `src/i18n/locale.test.ts` pins for both halves. A bare 'ko' is refused exactly
   as 'pt' and 'zh' are: Quasar ships `ko-KR.js` and no plain `ko.js`, so the app-side name IS the region-spelled
   one. */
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

/** ABSENT means this, written here as a fact rather than left to an env file: 'en', what this application showed
 *  before this file existed. Landing the mechanism changes nothing on screen until the owner writes the key in his
 *  own git-ignored `.env.local`. */
export const APP_LOCALE_DEFAULT: AppLocale = 'en';

type LocalePacks = {
  /** Quasar's own pack object, the one `quasar/lang/<iso>` resolves to. */
  quasar: typeof enUsLangPack;
  /** Vditor's own language name, also the file name under `dist/js/i18n/` of the local mirror. */
  vditor: 'en_US' | 'fr_FR' | 'de_DE' | 'es_ES' | 'pt_BR' | 'zh_CN' | 'ru_RU' | 'ja_JP' | 'ko_KR';
};

/** One row per locale, so "what does each library answer for this locale" has one owner (D-26). The Quasar side is
 *  the pack object; the Vditor side is a name, because Vditor loads its language file from the `cdn` this app pins
 *  at `/vditor` -- the git-ignored local copy `scripts/sync-vditor-assets.sh` maintains. Each row says which file
 *  on each half answers it, read off the disk at the act that opened the row. */
const APP_LOCALE_PACKS: Record<AppLocale, LocalePacks> = {
  en: { quasar: enUsLangPack, vditor: 'en_US' },
  fr: { quasar: frLangPack, vditor: 'fr_FR' },
  de: { quasar: deLangPack, vditor: 'de_DE' },
  // `R8.3` SPANISH 2026-11-07: both halves resolve locally -- `quasar/lang/es.js` is a pack Quasar ships and
  // `es_ES.js` one of the mirror's 12 files.
  es: { quasar: esLangPack, vditor: 'es_ES' },
  // `R8.3` PORTUGUESE 2026-11-08: Quasar ships `quasar/lang/pt-BR.js` (the folder also holds `pt.js`, which this
  // app does not answer, and the mirror holds no `pt_PT.js`) and its 12 files hold `pt_BR.js` -- both halves
  // resolve on the BRAZILIAN spelling, and a plain-'pt' row would name a Vditor language that is not on this disk.
  'pt-BR': { quasar: ptBrLangPack, vditor: 'pt_BR' },
  // `R8.3` CHINESE 2026-11-08: Quasar ships `quasar/lang/zh-CN.js` (the folder holds `zh-TW.js` and NO plain
  // `zh.js`) and the mirror holds `zh_CN.js` beside `zh_TW.js` -- both halves resolve on the SIMPLIFIED spelling.
  // A plain 'zh' row names a pack NEITHER half ships; `zh-TW` stays closed -- naming a locale is the owner's act.
  'zh-CN': { quasar: zhCnLangPack, vditor: 'zh_CN' },
  // `R8.3` RUSSIAN 2026-11-08: Quasar ships `quasar/lang/ru.js` (`isoName: 'ru'`, no `ru-RU.js` among the 74 `.js`
  // packs) and the mirror's only Russian file is `ru_RU.js` -- each half spells it its own way, so a 'ru-RU' row
  // would name a Quasar pack that is not on this disk.
  ru: { quasar: ruLangPack, vditor: 'ru_RU' },
  // `R8.3` JAPANESE 2026-11-08: Quasar ships `quasar/lang/ja.js` (`isoName: 'ja'`, no `ja-JP.js` among the 74 `.js`
  // packs) and the mirror's only Japanese file is `ja_JP.js` -- the two halves spell it their own way as `ru` does.
  ja: { quasar: jaLangPack, vditor: 'ja_JP' },
  // `R8.3` KOREAN 2026-11-08: Quasar ships `quasar/lang/ko-KR.js` (`isoName: 'ko-KR'`, NO plain `ko.js` among the
  // 74 `.js` packs) and the mirror's only Korean file is `ko_KR.js` -- both halves carry a region the way `pt-BR`
  // and `zh-CN` do, so this row is keyed `ko-KR` and a bare 'ko' answers the named default.
  'ko-KR': { quasar: koKrLangPack, vditor: 'ko_KR' },
};

/** The locale this run answers. Read at call time and not at module load, as `src/flags.ts` reads: a value a test
 *  cannot flip is a value nobody verifies, so `env` is an argument a test can supply. */
export function appLocale(env: Record<string, unknown> = import.meta.env): AppLocale {
  const raw = env[APP_LOCALE_ENV_KEY];
  if (raw === undefined || raw === '') {
    return APP_LOCALE_DEFAULT;
  }
  const value = String(raw).trim().toLowerCase();
  // One read of `APP_LOCALE_NAMES`: one owner per accepted name, and a name this app does not ship still falls back.
  const accepted = APP_LOCALE_NAMES[value];
  if (accepted !== undefined) {
    return accepted;
  }
  // Not a locale this application ships: the named default answers and the value that produced it stays visible in
  // the console -- the same shape `featureEnabled` takes for a value it does not know.
  console.warn(
    `appLocale: '${APP_LOCALE_ENV_KEY}' holds '${String(raw)}', which is not one of ${APP_LOCALES.join(', ')}; using the default '${APP_LOCALE_DEFAULT}'`,
  );
  return APP_LOCALE_DEFAULT;
}

/** Quasar's side of the switch, for `src/main.ts` to hand to `app.use(Quasar, { lang })`: Quasar uses the pack for
 *  its own labels -- dialog buttons, table labels, pagination, date and time pickers -- where a large share of this
 *  app's visible chrome lives. The default argument is the LIVE locale, not a fresh env read. */
export function quasarLangPack(forLocale: AppLocale = currentAppLocale()): typeof enUsLangPack {
  return APP_LOCALE_PACKS[forLocale].quasar;
}

/** Vditor's side of the switch, for the two call sites that build an editor or a preview. Vditor loads
 *  `dist/js/i18n/<name>.js` from its `cdn` option, which this app points at `/vditor`, and the git-ignored mirror
 *  there holds 12 language files (the same 12 at every `R8.3` re-count). NINE are the names this type lists and the
 *  table above answers; `sv_SE.js`, `vi_VN.js` and `zh_TW.js` have no row here, and italian has NO file in that
 *  folder at all -- such a row would have Quasar's `it.js` and no Vditor language, which is the half of the owner's
 *  ruling that italian is NOT DONE (2026-11-08). The mirror names its files with underscores where `AppLocale` uses
 *  a hyphen or nothing ('pt-BR' answers `pt_BR`, plain 'ru' answers `ru_RU`): the two spellings belong to the two
 *  libraries. This function only supplies the name -- Vditor fixes its language when an instance is built, so a
 *  language change reaches an editor through the re-built instance (stage D). The type names all nine so a row
 *  cannot drift from what the mirror answers, and this file's own test row counts the table's spellings. */
export function vditorLang(
  forLocale: AppLocale = currentAppLocale(),
): 'en_US' | 'fr_FR' | 'de_DE' | 'es_ES' | 'pt_BR' | 'zh_CN' | 'ru_RU' | 'ja_JP' | 'ko_KR' {
  return APP_LOCALE_PACKS[forLocale].vditor;
}

/* STAGE A: the locale as state -- the storage handle, the decision order and the one setter, below the mechanism
   they ride on (`docs/P8-PLAN.md` section 20, 2026-11-07). */

/** The storage key of the user's own choice, under ruling 4 "(b) -- stored, stored choice wins" (2026-11-07). The
 *  name is this file's own. */
export const APP_LOCALE_STORAGE_KEY = 'notenode.locale';

/** The handle the state reads and writes through -- a parameter everywhere in this file rather than a
 *  `localStorage` call in place, for one measured reason: `frontend/notenode-app/vitest.config.ts` sets
 *  `environment: 'node'`, so a test has no browser to borrow and hands `initAppLocale` / `setAppLocale` a fake
 *  instead. jsdom or a storage library would be a fetch, and a fetch is its own ask. */
export type AppLocaleStorage = {
  read(): string | null;
  write(value: AppLocale): void;
};

/** The handle the shipped application uses. The `typeof` read is the whole browser guard: no storage object means
 *  "no stored choice" and "written nowhere" instead of a throw. The `try` halves cover a browser that owns a
 *  storage object and still refuses it (private mode): losing the choice must not break an open run. */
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

/** 'en', 'FR' and ' fr ' answer a locale; an empty string, a mistyped name or nothing at all answer null. The
 *  stored value and the setter share this one reader, so both halves fall back as `appLocale` does. */
function parseLocale(raw: unknown): AppLocale | null {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase();
  // `APP_LOCALE_NAMES` holds the accepted names: stored value and setter accept what `appLocale` accepts.
  return APP_LOCALE_NAMES[value] ?? null;
}

/** The live locale. `null` means nobody has decided it for this run yet -- what lets `initAppLocale`, or a test,
 *  "decide again" with a different storage handle instead of needing a reset hook. */
const liveLocale = ref<AppLocale | null>(null);

/** What a decision may be handed: a storage handle and an env object, both defaulting to what the shipped app
 *  reads; a test hands both and never touches a browser. */
export type AppLocaleInit = {
  env?: Record<string, unknown>;
  storage?: AppLocaleStorage;
};

/** The order the owner ruled (ruling 4 "(b)", 2026-11-07): stored choice, then the build-time key, then the named
 *  default. A stored value nobody understands is not a choice, so it falls through to the key. */
function decideLocale(init: AppLocaleInit): AppLocale {
  const stored = parseLocale((init.storage ?? browserLocaleStorage).read());
  if (stored !== null) return stored;
  return appLocale(init.env ?? import.meta.env);
}

/** Decide this run's locale once, at startup -- `src/main.ts` calls it before installing Quasar, so the pack Quasar
 *  is installed with is the pack this order chose. Returns what it decided. */
export function initAppLocale(init: AppLocaleInit = {}): AppLocale {
  const decided = decideLocale(init);
  liveLocale.value = decided;
  return decided;
}

/** The language the application is answering right now. If nobody has decided it yet -- a test that skipped
 *  `initAppLocale`, a module imported before `main.ts` runs -- this decides it once in the same order and keeps
 *  that answer: still one locale per run. */
export function currentAppLocale(): AppLocale {
  if (liveLocale.value === null) liveLocale.value = decideLocale({});
  return liveLocale.value;
}

/** THE LIVE SWITCH. One call moves the language of the whole run: the state moves, the choice is written to the
 *  storage, and Quasar's own chrome is re-applied through `Quasar.lang.set`, the framework's documented way to "Set
 *  another Quasar Language Pack". Vditor's side is NOT moved here: it fixes its language when an instance is built,
 *  which is stage D, its `cdn` blocker named in `docs/P8-PLAN.md` section 20 and still unrulied. */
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
  // resolves the SSR build instead, whose `set` needs a second argument -- hence its stub in `locale.test.ts`.
  Quasar.lang.set(APP_LOCALE_PACKS[value].quasar);
  return value;
}
