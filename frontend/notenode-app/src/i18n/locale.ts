/**
 * P8 ROW `R8.3` (`MASTER_PLAN` line 902, i18n): THE LOCALE IS ONE READ, IN ONE PLACE (2026-11-07).
 *
 * WHY THIS FILE EXISTS AND WHY IT IS HAND-ROLLED. The ask put at the previous stop offered two shapes for
 * `902`'s mechanism: **(A)** fetch `vue-i18n` -- which is a network run in its own right, a
 * `package.json` + `package-lock.json` write, and a new pin to defend in a tree that has been burned twice by
 * a fetch (`sass-embedded` at `ASK 103`, `openapi-typescript`) -- or **(B)** hand-roll it, the way the flag
 * mechanism of `ASK 112` was hand-rolled. The owner's ruling is **"(B)"**. Measured at that stop rather than
 * assumed: `vue-i18n` is 0 hits in `package.json`, 0 in `package-lock.json`, and absent from
 * `node_modules` -- so nothing was fetched to land this file, and nothing here needs a fetch to work.
 *
 * WHAT THE CENSUS MEASURED, and why the switch is the mechanism and not a translation service. A script over
 * `src` counted user-visible strings outside the tests: **70** source files carry them, **276** distinct
 * strings, **173** of them three words or more, and **111 of the 276 are pinned VERBATIM inside test files**
 * (265 occurrences, across 40 of the 55 test files). The translations are the cheap half of this row; the
 * pins are the expensive half, and they move tranche by tranche with the strings they quote. Meanwhile two of
 * the three chrome surfaces this app shows are ALREADY translated in the libraries that draw them:
 * `node_modules/quasar/lang` ships **75** packs (`fr.js` among them) and `src/main.ts` read none of them,
 * while Vditor was pinned `lang: 'en_US'` at two call sites even though the git-ignored local mirror
 * `public/vditor/dist/js/i18n` ships **12** language files including `fr_FR.js`. Those two halves are a
 * switch, not a translation job -- and a switch needs one owner, which is this file.
 *
 * WHAT THIS FILE DOES NOT DO. It translates nothing of this application's own. No app string moved here,
 * because French literals carry accents and section 5 of `docs/P8-PLAN.md` asks ASCII-only from a hand: the
 * French this mechanism delivers comes from Quasar's own pack and Vditor's own file, both already installed,
 * so no accented literal is typed by a hand. Whether a hand may write one is the owner's ruling, and the
 * string tranches wait on that ruling rather than guessing at it. It fetches nothing, adds no dependency, and
 * changes no default: the locale that ships when the key is absent is **'en'**, which is exactly what every
 * screen of this application shows today.
 *
 * STAGE A OF THE LIVE SWITCH, ADDED 2026-11-07 ON THE OWNER'S WORD "Ok start crafting"
 * (`docs/P8-PLAN.md` section 20): THE LOCALE IS NOW STATE, NOT ONLY AN ENV READ. Below the mechanism this file
 * already had, the locale becomes a reactive value with one setter. `initAppLocale()` decides this run's locale
 * once -- a stored choice first, then the build-time key, then the named default; `currentAppLocale()` answers
 * it; and `setAppLocale()` changes it while the app is open: it writes the state, writes the storage, and hands
 * Quasar the new pack through the framework's own live switch. `quasarLangPack()` and `vditorLang()` answer the
 * LIVE locale when the caller names none, which is what every consumer here does, so `src/main.ts` and the two
 * Vditor call sites keep asking once and get whatever the user picked. Nothing new was fetched for this half:
 * the two additions this file needs are Vue's `ref` and Quasar itself, both already in `package.json`.
 *
 * THE FOUR RULINGS THIS STAGE WAS CRAFTED ON, from that same section, the owner's answers of 2026-11-07:
 * dictionary keys by IDENTIFIER (stage B, not built here); `HelpPage.vue` stays DOCUMENTATION in English; the
 * control is a TOGGLE entry in the drawer's `View` group (stage C, not built here); and PERSISTENCE IS YES -- a
 * stored choice beats the build-time key, which becomes the first-run default. Only the NAME of the storage key
 * was left unruled by that answer, so the name below is this hand's: it carries this app's own prefix, and
 * moving it is one line here plus the one test that quotes it.
 *
 * WHAT THE ASCII RULE NO LONGER BLOCKS. The paragraph above says no app string moved here "because French
 * literals carry accents", and it stands as the record of the stop that wrote it. The owner ruled otherwise the
 * same day -- `docs/P8-PLAN.md` section 19, his word "Update the ruling we use UTF-8" -- so stage B's
 * dictionary may hold accented French. It is not here yet: this stage is the switch, not the strings.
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

/** The locales this application can answer. Adding one means adding its row to `APP_LOCALE_PACKS` below and
 *  nothing else: the read, the fallback and the two framework mappings all key off this union.
 *  ADDED 2026-11-07 (`R8.3`, the owner's word "Ok now I want you to add the German language"): the union answers
 *  THREE now. Nothing was fetched to make it so -- `quasar/lang/de` and the local mirror's `de_DE.js` were already
 *  installed. The named default below stays 'en': 'de' is SELECTABLE, it is not what a first run answers.
 *  ADDED 2026-11-07 (`R8.3`, SPANISH -- the owner's word "yes, one at a time in the given order", which named
 *  portuguese, spanish and italian in that order): the union answers FOUR now, and the same sentence holds for 'es'.
 *  Nothing was fetched for it -- `quasar/lang/es` and the local mirror's `es_ES.js` were already installed -- and the
 *  named default stays 'en'.
 *  ADDED 2026-11-08 (`R8.3`, PORTUGUESE -- the owner's word "ok now let's do the Portuguese", on the same ruling that
 *  named the order): the union answers FIVE now, and the fifth one is spelled `pt-BR` rather than `pt`. That spelling is
 *  a disk reading and not a taste: Quasar's Portuguese pack is `quasar/lang/pt-BR.js` and answers `isoName: 'pt-BR'`, and
 *  the ONLY Portuguese file in the local mirror `public/vditor/dist/js/i18n/` is `pt_BR.js` -- `pt.js` exists in Quasar and
 *  no `pt_PT` answer exists in the mirror, so a plain 'pt' row would name a Vditor language that is not there. Nothing was
 *  fetched for this row either, and the named default still stays 'en'.
 *  ADDED 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does not make sense. Ok start the job",
 *  on his ruling "yes, one at a time in the given order" and on the order this hand was told to take: zh-CN, then ru, then ja,
 *  then ko): the union answers SIX now, spelled `zh-CN` for the same measured reason `pt-BR` is spelled that way --
 *  `node_modules/quasar/lang/zh-CN.js` answers `isoName: 'zh-CN'` (and `nativeName: 中文（简体）`), and the mirror's Simplified
 *  Chinese file is `zh_CN.js`. A bare 'zh' answers nothing: Quasar ships `zh-CN.js` and `zh-TW.js` and NO `zh.js`, and the
 *  mirror's two Chinese files are `zh_CN.js` and `zh_TW.js`. Nothing was fetched for this row either, the named default still
 *  stays 'en', and the owner's word on THIS act is about the line-count ceiling, not about the split question -- which stays his.
 *  ADDED 2026-11-08 (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item", on the same ruling that named
 *  the order and on the order he named in it: zh-CN, then ru, then ja, then ko): the union answers SEVEN now, spelled plain `ru`
 *  because BOTH halves answer that spelling and NEITHER answers a region for this language -- `node_modules/quasar/lang/ru.js`
 *  answers `isoName: 'ru'` (and `nativeName: 'русский'`) and Quasar ships NO `ru-RU.js` among the 74 `.js` packs in that folder,
 *  while the mirror's only Russian file is `ru_RU.js` of its 12. Nothing was fetched for this row either, the named default still
 *  stays 'en', and the 400-line ceiling the Chinese act moved on the owner's word is NOT moved again here.
 *  ADDED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja", on the same ruling that named the order
 *  and on the order he named in it: zh-CN, then ru, then ja, then ko): the union answers EIGHT now, spelled plain `ja`
 *  for the same measured reason `ru` is spelled plain -- `node_modules/quasar/lang/ja.js` answers `isoName: 'ja'` (and
 *  `nativeName: 日本語 (にほんご)`) and Quasar ships NO `ja-JP.js` among the 74 `.js` packs in that folder, while the mirror's
 *  only Japanese file is `ja_JP.js` of its 12. So `ja` is the SECOND locale whose two halves spell the language
 *  differently -- `ru` was the first, and `pt-BR` / `zh-CN` are the two where BOTH halves carry a region. Nothing was
 *  fetched for this row either, the named default still stays 'en', and the 400-line ceiling is NOT moved again here
 *  either: this file reads 353 lines at this stop against that ceiling, which leaves room for `ko` and asks for none.
 *  ADDED 2026-11-08 (`R8.3`, KOREAN -- the owner's word "close ja, start next item", on the same ruling that named the order
 *  and on the order he named in it: zh-CN, then ru, then ja, then ko -- ko is the FOURTH and LAST of those four): the union
 *  answers NINE now, spelled `ko-KR` for the same measured reason `pt-BR` and `zh-CN` are spelled with a region --
 *  `node_modules/quasar/lang/ko-KR.js` answers `isoName: 'ko-KR'` (and `nativeName: '한국어'`), Quasar ships NO plain `ko.js`
 *  among the 74 `.js` packs in that folder, and the mirror's only Korean file is `ko_KR.js` of its 12. So `ko-KR` is the THIRD
 *  locale whose BOTH halves carry a region, while `ru` and `ja` remain the two whose halves spell the language their own way.
 *  Nothing was fetched for this row either, the named default still stays 'en', and the 400-line ceiling is NOT moved a third
 *  time: this file re-reads itself at this stop under that ceiling with room to spare and asks for none of it. */
export type AppLocale = 'en' | 'fr' | 'de' | 'es' | 'pt-BR' | 'zh-CN' | 'ru' | 'ja' | 'ko-KR';

export const APP_LOCALES: readonly AppLocale[] = ['en', 'fr', 'de', 'es', 'pt-BR', 'zh-CN', 'ru', 'ja', 'ko-KR'];

/* ADDED 2026-11-08 (`R8.3`, PORTUGUESE): the spellings this mechanism accepts, and the ONE canonical locale each answers.
   Every name is read lower-cased, so the four single-word locales answer themselves and `pt-BR` is the one name that comes
   back spelled as `AppLocale` names it -- 'pt-BR' in an env file, 'PT-br' in an env file and ' pt-br ' in an env file all
   answer the same row of `APP_LOCALE_PACKS` below. A region-suffixed name is accepted ONLY if it IS a locale this
   application ships: 'pt-br' is, and 'de-DE' / 'es-ES' are not, which is the sentence `src/i18n/locale.test.ts` pins for
   both halves. The three functions below read this table instead of spelling the names a second and third time (D-26: one
   owner per fact).
   RE-POINTED 2026-11-08 (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): `ko-kr` joins the two-region names -- the
   sentence above now reads `pt-BR`, `zh-CN` and `ko-KR` as the three names that come back spelled as `AppLocale` names them, and a
   bare 'ko' is refused exactly the way 'pt' and 'zh' are: Quasar ships `ko-KR.js` and no plain `ko.js`, so the app-side name IS the
   region-spelled one. 'KO-KR' and ' ko-kr ' answer the same row as 'ko-KR'. */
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

/** ABSENT means this, and it is written here as a fact rather than left to an env file. 'en' is what this
 *  application showed before this file existed, so landing the mechanism changes nothing on screen until the
 *  owner writes the key in his own git-ignored `.env.local`. */
export const APP_LOCALE_DEFAULT: AppLocale = 'en';

type LocalePacks = {
  /** Quasar's own pack object, imported from `quasar/lang/<iso>` -- the 75 packs the framework ships. */
  quasar: typeof enUsLangPack;
  /** Vditor's own language name, which is also the file name under `dist/js/i18n/` of the local mirror. */
  vditor: 'en_US' | 'fr_FR' | 'de_DE' | 'es_ES' | 'pt_BR' | 'zh_CN' | 'ru_RU' | 'ja_JP' | 'ko_KR';
};

/** One row per locale, so "what does each library answer for this locale" has one owner (D-26). The Quasar
 *  side is the pack object itself; the Vditor side is a name, because Vditor loads its language file from the
 *  `cdn` this app pins at `/vditor` -- the git-ignored local copy `scripts/sync-vditor-assets.sh` maintains. */
const APP_LOCALE_PACKS: Record<AppLocale, LocalePacks> = {
  en: { quasar: enUsLangPack, vditor: 'en_US' },
  fr: { quasar: frLangPack, vditor: 'fr_FR' },
  de: { quasar: deLangPack, vditor: 'de_DE' },
  // The Spanish row, added 2026-11-07 (`R8.3`). Measured at this stop rather than assumed: `node_modules/quasar/lang/es.js`
  // is one of the 75 packs Quasar ships, and the mirror `public/vditor/dist/js/i18n/` holds `es_ES.js` -- so BOTH halves
  // of this row resolve locally, the same way the three above do.
  es: { quasar: esLangPack, vditor: 'es_ES' },
  // The Portuguese row, added 2026-11-08 (`R8.3`). Measured at this stop rather than assumed: Quasar ships
  // `node_modules/quasar/lang/pt-BR.js` (74 `.js` packs in that folder, `pt.js` and `pt-BR.js` both among them) and the
  // mirror `public/vditor/dist/js/i18n/` holds 12 language files, `pt_BR.js` among them and NO `pt_PT.js` -- so BOTH halves
  // of this row resolve locally, and they resolve to the BRAZILIAN spelling of Portuguese on both sides.
  'pt-BR': { quasar: ptBrLangPack, vditor: 'pt_BR' },
  // The Simplified Chinese row, added 2026-11-08 (`R8.3`). Measured at this stop rather than assumed: Quasar ships
  // `node_modules/quasar/lang/zh-CN.js` (74 `.js` packs in that folder, `zh-CN.js` and `zh-TW.js` both among them and NO plain
  // `zh.js`) and the mirror `public/vditor/dist/js/i18n/` holds 12 language files, `zh_CN.js` and `zh_TW.js` among them -- so
  // BOTH halves of this row resolve locally, and they resolve to the SIMPLIFIED spelling of Chinese on both sides. `zh-TW` is
  // NOT opened here: it is a locale this application does not answer today, and naming it is the owner's act, not this one.
  'zh-CN': { quasar: zhCnLangPack, vditor: 'zh_CN' },
  // The Russian row, added 2026-11-08 (`R8.3`). Measured at this stop rather than assumed: Quasar ships
  // `node_modules/quasar/lang/ru.js` -- one of the 74 `.js` packs in that folder, `isoName: 'ru'`, and no `ru-RU.js` is among
  // them -- and the mirror `public/vditor/dist/js/i18n/` holds 12 language files, `ru_RU.js` among them and no Russian file of
  // any other name. BOTH halves resolve locally, and the two sides spell the language their own way: `AppLocale` takes Quasar's
  // plain `ru`, and the name Vditor loads from `/vditor` is `ru_RU`.
  ru: { quasar: ruLangPack, vditor: 'ru_RU' },
  // The Japanese row, added 2026-11-08 (`R8.3`, the owner's word "ru done, start ja"). Measured at this stop rather than
  // assumed: Quasar ships `node_modules/quasar/lang/ja.js` -- one of the 74 `.js` packs in that folder, `isoName: 'ja'`, and
  // no `ja-JP.js` is among them -- and the mirror `public/vditor/dist/js/i18n/` holds 12 language files, `ja_JP.js` among
  // them and no Japanese file of any other name. BOTH halves resolve locally, and the two sides spell the language their own
  // way exactly as `ru` does: `AppLocale` takes Quasar's plain `ja`, and the name Vditor loads from `/vditor` is `ja_JP`.
  ja: { quasar: jaLangPack, vditor: 'ja_JP' },
  // The Korean row, added 2026-11-08 (`R8.3`, the owner's word "close ja, start next item"). Measured at this stop rather than
  // assumed: Quasar ships `node_modules/quasar/lang/ko-KR.js` -- one of the 74 `.js` packs in that folder, `isoName: 'ko-KR'`, and
  // NO plain `ko.js` is among them -- and the mirror `public/vditor/dist/js/i18n/` holds 12 language files, `ko_KR.js` among them
  // and no Korean file of any other name. BOTH halves resolve locally, and BOTH carry a region, the way `pt-BR` and `zh-CN` do --
  // which is the reason this row is keyed `ko-KR` and a bare 'ko' answers the named default: a plain-`ko` row would name a Quasar
  // pack that is not on this disk.
  'ko-KR': { quasar: koKrLangPack, vditor: 'ko_KR' },
};

/** The locale this run answers. Read at call time and not at module load for the same reason `src/flags.ts`
 *  reads at call time: a value a test cannot flip is a value nobody verifies. `env` is an argument so a test
 *  can hand this function a value directly, and the default is the real `import.meta.env` the app reads. */
export function appLocale(env: Record<string, unknown> = import.meta.env): AppLocale {
  const raw = env[APP_LOCALE_ENV_KEY];
  if (raw === undefined || raw === '') {
    return APP_LOCALE_DEFAULT;
  }
  const value = String(raw).trim().toLowerCase();
  // RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): the four `===` comparisons below became one read of `APP_LOCALE_NAMES`, so
  // that the fifth name -- 'pt-br' -- has one owner instead of three spellings across three functions. What the row claims
  // is unchanged, including the refusal: a name this application does not ship still falls back to the named default.
  const accepted = APP_LOCALE_NAMES[value];
  if (accepted !== undefined) {
    return accepted;
  }
  // Not a locale this application ships: the named default answers, and the value that produced it stays
  // visible in the console instead of being guessed at -- the same shape `featureEnabled` takes for a value
  // it does not understand.
  console.warn(
    `appLocale: '${APP_LOCALE_ENV_KEY}' holds '${String(raw)}', which is not one of ${APP_LOCALES.join(', ')}; using the default '${APP_LOCALE_DEFAULT}'`,
  );
  return APP_LOCALE_DEFAULT;
}

/** Quasar's side of the switch, for `src/main.ts` to hand to `app.use(Quasar, { lang })`. Quasar uses this
 *  pack for its own labels -- dialog buttons, table labels, pagination, date and time pickers -- which is
 *  where a large share of this app's visible chrome already lives.
 *
 *  RE-POINTED AT STAGE A (2026-11-07): the default is the LIVE locale, not a fresh env read. Naming a locale
 *  explicitly is still open -- `src/i18n/locale.test.ts` does exactly that to ask one pack for one locale. */
export function quasarLangPack(forLocale: AppLocale = currentAppLocale()): typeof enUsLangPack {
  return APP_LOCALE_PACKS[forLocale].quasar;
}

/** Vditor's side of the switch, for the two call sites that build an editor or a preview. Vditor loads
 *  `dist/js/i18n/<name>.js` from its `cdn` option, which this app points at `/vditor`; that folder of the
 *  local mirror was measured this stop at 12 files, `fr_FR.js` among them, so both names in the table above
 *  resolve without a fetch.
 *
 *  RE-TAKEN 2026-11-07 (`R8.3`, GERMAN): 12 files still, `de_DE.js` among them, and the type names all three.
 *  RE-TAKEN THE SAME DAY (`R8.3`, SPANISH): 12 files still -- `es_ES.js` was already among them -- and the type names
 *  all four. Named here because the mirror holds NO file for every language this app can answer: an italian row would
 *  have Quasar's `it.js` and no Vditor language file at all, and that is the owner's ruling to make, not a gap this
 *  hand should close by guessing.
 *  RE-TAKEN 2026-11-08 (`R8.3`, PORTUGUESE): 12 files still, `pt_BR.js` among them, and the type names all five. The
 *  finding above it stands and gets sharper rather than softer: the mirror holds FIVE languages this app can answer out of
 *  the twelve it holds, and Italian is still not one of them.
 *  RE-TAKEN THE SAME DAY (`R8.3`, CHINESE): 12 files still, and the type now names all SIX -- the mirror holds SIX of the
 *  twelve as languages this application answers, and Italian is still not one of them.
 *  RE-TAKEN THE SAME DAY A SECOND TIME (`R8.3`, RUSSIAN): 12 files still and `ru_RU.js` was already among them, and the type
 *  now names SEVEN -- the mirror holds SEVEN of the twelve as languages this application answers, and Italian is STILL not one
 *  of them.
 *  RE-TAKEN THE SAME DAY A THIRD TIME (`R8.3`, JAPANESE): 12 files still and `ja_JP.js` was already among them, and the type
 *  now names EIGHT -- the mirror holds EIGHT of the twelve as languages this application answers, and the four it holds
 *  with no row are `ko_KR.js` (until `ko` lands), `sv_SE.js`, `vi_VN.js` and `zh_TW.js`; Italian still has no file here at all.
 *  RE-TAKEN THE SAME DAY A FOURTH TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 12 files still and
 *  `ko_KR.js` was already among them -- the file this hand predicted would stand "until `ko` is named" is the file this row
 *  names -- and the type now names NINE: the mirror holds NINE of the twelve as languages this application answers, the three
 *  it holds with no row are `sv_SE.js`, `vi_VN.js` and `zh_TW.js`, and Italian still has no file there at all. */
export function vditorLang(
  forLocale: AppLocale = currentAppLocale(),
): 'en_US' | 'fr_FR' | 'de_DE' | 'es_ES' | 'pt_BR' | 'zh_CN' | 'ru_RU' | 'ja_JP' | 'ko_KR' {
  return APP_LOCALE_PACKS[forLocale].vditor;
}

/* STAGE A BELOW: the state, its storage handle, and the one setter. Written after the mechanism above rather
   than inside it, so the landed half of 2026-11-07 stays byte-for-byte where this file's own tests read it. */

/** The storage key of the user's own choice. Ruling 4 is "(b) -- stored, stored choice wins", and this is the
 *  key it is stored under. The name is this hand's, for the reason named at the top of this file. */
export const APP_LOCALE_STORAGE_KEY = 'notenode.locale';

/** The handle the state reads and writes through. It is a parameter everywhere in this file rather than a
 *  `localStorage` call in place for one measured reason: `frontend/notenode-app/vitest.config.ts` sets
 *  `environment: 'node'`, so a test has no browser to borrow -- it hands `initAppLocale` and `setAppLocale` a
 *  fake instead. Adding jsdom or a storage library would be a fetch, and a fetch is its own ask (`ASK 112`'s
 *  shape); neither is in this stage and neither is needed by it. */
export type AppLocaleStorage = {
  read(): string | null;
  write(value: AppLocale): void;
};

/** The handle the shipped application uses. The `typeof` read is the whole browser guard: where there is no
 *  storage object this answers "no stored choice" and "written nowhere" instead of throwing, which is the same
 *  fallback a missing key already answers. The `try` halves cover a browser that owns a storage object and
 *  still refuses it (private mode): losing the choice must not break a run that is already open. */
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
 *  answers null. The one reader of that fact, used by the stored value and by the setter alike, so the two
 *  halves of this file fall back the same way `appLocale` already does for a value it does not understand. */
function parseLocale(raw: unknown): AppLocale | null {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase();
  // RE-POINTED 2026-11-07 (`R8.3`, SPANISH): 'es' joins the names this function accepts, and the sentence above it
  // stands as written -- an empty string, a mistyped name and nothing at all still answer null.
  // RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): the names themselves moved to `APP_LOCALE_NAMES` above, so the stored
  // value and the setter accept exactly what `appLocale` accepts -- 'pt-br' among them -- and the null answer is unchanged.
  return APP_LOCALE_NAMES[value] ?? null;
}

/** The live locale. `null` means nobody has decided it for this run yet, which is what lets `initAppLocale` --
 *  and a test -- say "decide again" with a different storage handle instead of needing a reset hook. */
const liveLocale = ref<AppLocale | null>(null);

/** What a decision may be handed: a storage handle and an env object. Both default to what the shipped app
 *  reads; a test hands both and never touches a browser. */
export type AppLocaleInit = {
  env?: Record<string, unknown>;
  storage?: AppLocaleStorage;
};

/** The order the owner ruled: a stored choice first, then the build-time key, then the named default. A stored
 *  value nobody understands is not a choice, so it falls through to the key rather than answering an error. */
function decideLocale(init: AppLocaleInit): AppLocale {
  const stored = parseLocale((init.storage ?? browserLocaleStorage).read());
  if (stored !== null) return stored;
  return appLocale(init.env ?? import.meta.env);
}

/** Decide this run's locale, once, at startup -- `src/main.ts` calls it before it installs Quasar, so the pack
 *  Quasar is installed with is the pack this order chose. Returns the locale it decided. */
export function initAppLocale(init: AppLocaleInit = {}): AppLocale {
  const decided = decideLocale(init);
  liveLocale.value = decided;
  return decided;
}

/** The language the application is answering right now. If nobody has decided it yet -- a test that skipped
 *  `initAppLocale`, a module imported before `main.ts` runs -- this decides it once in the same order and keeps
 *  that answer, so there is still one locale per run. */
export function currentAppLocale(): AppLocale {
  if (liveLocale.value === null) liveLocale.value = decideLocale({});
  return liveLocale.value;
}

/** THE LIVE SWITCH. One call moves the language of the whole run: the state moves, the choice is written to the
 *  storage, and Quasar's own chrome -- its dialog buttons, table labels, pagination, pickers -- is re-applied
 *  through `Quasar.lang.set`, which is the framework's documented way to "Set another Quasar Language Pack"
 *  (`node_modules/quasar/dist/types/index.d.ts`, and the function is present in `dist/quasar.client.js`).
 *  Vditor's side is NOT moved here: it fixes its language when an instance is built, and that is stage D, with
 *  its `cdn` blocker named in `docs/P8-PLAN.md` section 20 and still unrulied. */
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
  // Quasar Language Pack") and present in `dist/quasar.client.js`, the build the shipped app runs. The build the
  // TEST harness resolves is the SSR one, whose `set` demands a second argument -- the reason
  // `src/i18n/locale.test.ts` stubs this call and reads the pack back instead of reading Quasar's labels.
  Quasar.lang.set(APP_LOCALE_PACKS[value].quasar);
  return value;
}
