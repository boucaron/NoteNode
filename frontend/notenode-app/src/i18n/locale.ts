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
 */

import enUsLangPack from 'quasar/lang/en-US';
import frLangPack from 'quasar/lang/fr';

/** The locales this application can answer. Adding one means adding its row to `APP_LOCALE_PACKS` below and
 *  nothing else: the read, the fallback and the two framework mappings all key off this union. */
export type AppLocale = 'en' | 'fr';

export const APP_LOCALES: readonly AppLocale[] = ['en', 'fr'];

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
  vditor: 'en_US' | 'fr_FR';
};

/** One row per locale, so "what does each library answer for this locale" has one owner (D-26). The Quasar
 *  side is the pack object itself; the Vditor side is a name, because Vditor loads its language file from the
 *  `cdn` this app pins at `/vditor` -- the git-ignored local copy `scripts/sync-vditor-assets.sh` maintains. */
const APP_LOCALE_PACKS: Record<AppLocale, LocalePacks> = {
  en: { quasar: enUsLangPack, vditor: 'en_US' },
  fr: { quasar: frLangPack, vditor: 'fr_FR' },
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
  if (value === 'en' || value === 'fr') {
    return value;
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
 *  where a large share of this app's visible chrome already lives. */
export function quasarLangPack(env: Record<string, unknown> = import.meta.env): typeof enUsLangPack {
  return APP_LOCALE_PACKS[appLocale(env)].quasar;
}

/** Vditor's side of the switch, for the two call sites that build an editor or a preview. Vditor loads
 *  `dist/js/i18n/<name>.js` from its `cdn` option, which this app points at `/vditor`; that folder of the
 *  local mirror was measured this stop at 12 files, `fr_FR.js` among them, so both names in the table above
 *  resolve without a fetch. */
export function vditorLang(env: Record<string, unknown> = import.meta.env): 'en_US' | 'fr_FR' {
  return APP_LOCALE_PACKS[appLocale(env)].vditor;
}
