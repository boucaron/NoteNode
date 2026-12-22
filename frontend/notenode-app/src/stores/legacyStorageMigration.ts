/*
 * 2026-12-19 (REMAINS row 3 item 2): the ONE-TIME boot copy into the `notenode.*` namespace. Called once from
 * `../main.ts` before `initAppLocale()`, before any reader runs. Rules: new writes go under `notenode.*` only;
 * a legacy row is COPIED, never moved (deleting the legacy rows is a later act, not this migration's); a copy
 * lands only where the new key is ABSENT (a value the new regime already holds is its own fact); idempotence by
 * marker -- the first run writes `notenode.migrated`, so a later boot migrates 0 keys and a key the user
 * cleared after the migration (legacy row still on disk) is never resurrected. No storage object (the
 * `environment: 'node'` harness) or a browser that refuses storage: 0 copies, 0 damage -- the
 * `browserLocaleStorage` shape of `../i18n/locale.ts`.
 *
 * Inventory (grep over non-test `src`, 2026-12-19): bare `apiKey`, `model` and the ten `fcp_*` rows
 * (`./assistantRequestStore.ts`, `../features/assistant/store.ts`) all map in `LEGACY_KEY_MAP` below;
 * `scopechat_locale` (`../features/assistant/i18n/app.ts`) is the locale row, a copy WITH A FORM CHANGE: the
 * Vditor id (`fr_FR`, the `VitorLangId` set of `../features/assistant/i18n/vditor.ts`) converts via
 * `VITOR_TO_APP_LOCALE` to the short tag (`fr`, the `AppLocale` set of `../i18n/locale.ts`); an unrecognised
 * value copies nothing rather than poisoning the new key. The `notenode.*` rows
 * (`../features/navigation/useLayoutPanels.ts`, `../i18n/locale.ts`) were already the new regime, 0 move owed.
 * `fcp_fork_store` / `fcp_fork_active` / `fcp_fork_pending`: named as history only, 0 live call sites (the
 * fork-window world retired by the one-page model), 0 migration row.
 *
 * Locale precedence (standing also as a comment in `app.ts` where the locale is seeded): 1. `notenode.locale` --
 * the one fact source, short-tag form, written by both menus and this migration; 2. `scopechat_locale` -- read
 * ONLY while `notenode.locale` is absent, which in a shipped run is the window between this copy and the
 * assistant i18n module seed (import time, earlier than the `main.ts` body); 3. `navigator.language` --
 * unchanged fallback. Pinned in `./legacyStorageMigration.test.ts`: every inventoried key maps, a stored new key
 * wins, legacy rows survive untouched, and a second run changes 0 bytes.
 */

/** Marker key: its presence means the copy already ran once. Written by the migration, read by nothing else. */
export const MIGRATION_MARKER_KEY = 'notenode.migrated';

/** Legacy row -> new row, for every inventoried key except `scopechat_locale`, whose value needs a form
 *  conversion and stands in the locale section below. */
export const LEGACY_KEY_MAP: Record<string, string> = {
  apiKey: 'notenode.apiKey',
  model: 'notenode.model',
  fcp_endpoint: 'notenode.endpoint',
  fcp_thinking_level: 'notenode.thinkingLevel',
  fcp_return_progress: 'notenode.returnProgress',
  fcp_sse_ping_interval: 'notenode.ssePingInterval',
  fcp_use_tools: 'notenode.useTools',
  fcp_tool_time: 'notenode.toolTime',
  fcp_tool_info: 'notenode.toolInfo',
  fcp_openai_mode: 'notenode.openaiMode',
  fcp_sessions: 'notenode.sessions',
  fcp_active: 'notenode.activeSession',
};

export const LEGACY_LOCALE_KEY = 'scopechat_locale';
export const APP_LOCALE_KEY = 'notenode.locale';

/** `scopechat_locale`'s Vditor form -> `notenode.locale`'s short-tag form (the `VitorLangId` set of
 *  `../features/assistant/i18n/vditor.ts` -> the `AppLocale` set of `../i18n/locale.ts`). */
export const VITOR_TO_APP_LOCALE: Record<string, string> = {
  en_US: 'en',
  fr_FR: 'fr',
  de_DE: 'de',
  es_ES: 'es',
  pt_BR: 'pt-BR',
  zh_CN: 'zh-CN',
  ru_RU: 'ru',
  ja_JP: 'ja',
  ko_KR: 'ko-KR',
};

/** The one-time boot copy. Answers the number of keys it copied (0 on every boot after the first). */
export function migrateLegacyStorage(): number {
  if (typeof localStorage === 'undefined') return 0;
  try {
    if (localStorage.getItem(MIGRATION_MARKER_KEY) !== null) return 0;

    let copied = 0;
    for (const [legacy, fresh] of Object.entries(LEGACY_KEY_MAP)) {
      const value = localStorage.getItem(legacy);
      if (value === null) continue;
      if (localStorage.getItem(fresh) !== null) continue; // the new key already owns the fact
      localStorage.setItem(fresh, value);
      copied += 1;
    }

    // The locale row, with the form change the block above spells: only a recognised Vditor id converts; a new
    // key already present wins over the legacy row and is NOT overwritten.
    const legacyLocale = localStorage.getItem(LEGACY_LOCALE_KEY);
    if (legacyLocale !== null && localStorage.getItem(APP_LOCALE_KEY) === null) {
      const converted = VITOR_TO_APP_LOCALE[legacyLocale];
      if (converted) {
        localStorage.setItem(APP_LOCALE_KEY, converted);
        copied += 1;
      }
    }

    localStorage.setItem(MIGRATION_MARKER_KEY, '1');
    return copied;
  } catch {
    // A storage the browser owns but refuses (private mode): 0 copy, 0 damage, 0 marker -- the next boot tries
    // again, exactly like `browserLocaleStorage`'s catch in `../i18n/locale.ts`.
    return 0;
  }
}
