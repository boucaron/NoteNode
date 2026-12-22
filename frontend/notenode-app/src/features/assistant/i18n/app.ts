// App-level i18n of the assistant module. ONE module-level locale ref drives the visible UI strings through
// `t(key)` in every view and drives Vditor's language too (see VEditor.vue). The nine locales are the subset
// of Vditor's twelve that `./vditor.ts` curates; the locale persists to localStorage, seeds from the browser
// language, and a switch updates the whole app on the fly.
//
// THIS FILE IS THE FACADE of the assistant dictionary, and it is the only path any consumer asks. 2026-12-21 (the
// 945-line crossing of the 250-line aim, the owner's ordered split): the ONE key list moved to `./appKeys.ts` and
// the 83 rows of each locale moved to `./rows/<locale>.ts`, one file per language, each closed with
// `} satisfies AppRows;` so a locale missing a row is a build error there. What stays HERE is the locale state:
// the ref, the storage precedence, `setLocale`, `t`, and the assembly of the nine tables. 0 consumer moved, 0 row
// of the dictionary was reworded, and `./appRows.test.ts` re-asks the alignment (83 keys x 9 locales, each row in
// exactly one file) at run time.

import { ref } from 'vue';
import type { Ref } from 'vue';
import { resolveVitorLang } from './vditor';
import type { VitorLangId } from './vditor';
import type { AppKey, AppRows } from './appKeys';
// REMAINS row 3 item 2 (2026-12-19): the ONE form-change map for the stored locale lives in that migration file.
import { VITOR_TO_APP_LOCALE } from '../../../stores/legacyStorageMigration';
import de_DE from './rows/de_DE';
import en_US from './rows/en_US';
import es_ES from './rows/es_ES';
import fr_FR from './rows/fr_FR';
import ja_JP from './rows/ja_JP';
import ko_KR from './rows/ko_KR';
import pt_BR from './rows/pt_BR';
import ru_RU from './rows/ru_RU';
import zh_CN from './rows/zh_CN';

export type AppLocale = VitorLangId;
export type { AppKey };

// The row shape of ONE locale -- every key of `APP_KEYS`, one string each. Named here because this file is the
// path a consumer asks; the shape itself is owned by `./appKeys.ts`, where `AppRows` is written once.
export type Messages = AppRows;

// 2026-12-19 (REMAINS row 3 item 2, the owner's ordered FIX): ONE fact source for the stored locale --
// `notenode.locale`, the key `src/i18n/locale.ts` owns and the shell menu writes. THE PRECEDENCE, worded in
// full beside the migration's header in `src/stores/legacyStorageMigration.ts`: (1) `notenode.locale`, the
// short-tag form this file's `setLocale` writes; (2) `scopechat_locale`, the legacy full-tag form, read ONLY
// while (1) is ABSENT -- the boot window where this seed runs at import time, before `main.ts` calls
// `migrateLegacyStorage()`; (3) `navigator.language`. `resolveVitorLang` answers both forms. 0 legacy row
// deleted here: deleting it is the owner's future act, named in the migration file.
const STORAGE_KEY = 'notenode.locale';
const LEGACY_LOCALE_KEY = 'scopechat_locale';

// Display names shown in the switcher, in each language's own script.
export const LOCALE_NAMES: Record<AppLocale, string> = {
  de_DE: 'Deutsch',
  en_US: 'English',
  es_ES: 'Español',
  fr_FR: 'Français',
  ja_JP: '日本語',
  ko_KR: '한국어',
  pt_BR: 'Português',
  ru_RU: 'Русский',
  zh_CN: '中文',
};

// `M[locale]`: the nine row tables, one file each. `en_US` is the fallback so an unset key still renders;
// technical tokens repeat by design. `Record<AppLocale, AppRows>` is what refuses a tenth locale, or a locale
// the nine files do not answer -- the same alignment the row files carry, read from this side.
const M: Record<AppLocale, AppRows> = {
  de_DE,
  en_US,
  es_ES,
  fr_FR,
  ja_JP,
  ko_KR,
  pt_BR,
  ru_RU,
  zh_CN,
};

// Shared singleton locale: every `useAppLocale()` call reads this ref, so all views stay in sync.
function seed(): AppLocale {
  const fromNav = resolveVitorLang(typeof navigator !== 'undefined' ? navigator.language : '');
  try {
    // Precedence 1 then 2, per the block above; 0 value ever written here on a read.
    const stored = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_LOCALE_KEY);
    if (stored) return resolveVitorLang(stored);
  } catch {}
  return fromNav;
}

export const appLocale = ref<AppLocale>(seed());

export function useAppLocale(): {
  locale: Ref<AppLocale>;
  setLocale: (l: AppLocale) => void;
  t: (key: AppKey) => string;
} {
  function setLocale(l: AppLocale) {
    appLocale.value = l;
    try {
      // The key holds the SHORT-TAG form `src/i18n/locale.ts` writes, not this file's internal Vditor id: ONE fact
      // source means one form. `VITOR_TO_APP_LOCALE` (the migration file's map) keeps writer and copier from
      // drifting, and `resolveVitorLang` maps the tag back on the next seed. REMAINS row 3 item 2: this write used
      // to land on `scopechat_locale`, in the Vditor form.
      localStorage.setItem(STORAGE_KEY, VITOR_TO_APP_LOCALE[l] ?? l);
    } catch {}
  }
  function t(key: AppKey): string {
    // UNMOVED by the split, and it stays the shipped answer. `satisfies AppRows` in each row file makes a missing row
    // a build error there, so the `en_US` fallback and the key-as-last-word are what a broken table would land on --
    // `./appRows.test.ts` (747 asks) is what makes that red instead of silent.
    const table = M[appLocale.value];
    return table ? (table[key] ?? M.en_US[key] ?? key) : (M.en_US[key] ?? key);
  }
  return { locale: appLocale, setLocale, t };
}
