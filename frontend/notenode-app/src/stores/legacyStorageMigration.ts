/*
 * 2026-12-19 (REMAINS row 3 item 2, the owner's ordered FIX): ONE STORAGE NAMESPACE -- `notenode.*`.
 *
 * THE INVENTORY, re-taken at 2adadf6 by a grep over non-test `src` for every `localStorage` call site and every
 * key literal (0 inherited):
 *   bare:            `apiKey`, `model`                                    (`./assistantRequestStore.ts`)
 *   fcp_*:           `fcp_endpoint`, `fcp_thinking_level`, `fcp_return_progress`, `fcp_sse_ping_interval`,
 *                    `fcp_use_tools`, `fcp_tool_time`, `fcp_tool_info`, `fcp_openai_mode`, `fcp_sessions`,
 *                    `fcp_active`                                          (`./assistantRequestStore.ts`,
 *                                                                           `../features/assistant/store.ts`)
 *   scopechat:       `scopechat_locale`                                    (`../features/assistant/i18n/app.ts`)
 *   notenode.*:      `notenode.sidebarWidth`, `notenode.assistantWidth`, `notenode.locale` -- already the new
 *                    regime (`../features/navigation/useLayoutPanels.ts`, `../i18n/locale.ts`); 0 move owed.
 * Named-as-history, 0 migration row: `fcp_fork_store` / `fcp_fork_active` / `fcp_fork_pending` -- the fork-window
 * world retired by the one-page model; a grep at this stop answers 0 live call sites, only the dated record in
 * `../features/assistant/composables/useSession.ts` names them.
 *
 * THE RULE, the owner's ordered word: new writes go under `notenode.*` only. `migrateLegacyStorage()` is the
 * ONE-TIME boot copy -- called once from `../main.ts` before `initAppLocale()`, before any reader runs -- and its
 * shape is fixed by the fix's own rules:
 *   - NO data loss: a legacy row is COPIED, never moved. 0 legacy key is ever deleted here; deleting the copied
 *     rows is a FUTURE ACT THE OWNER NAMES, not this migration's.
 *   - a copy lands only where the new key is ABSENT: a value the new regime already holds is its own fact.
 *   - IDEMPOTENCE by marker: the first run ends by writing `notenode.migrated`. Any boot that sees the marker
 *     migrates 0 keys -- a second boot changes nothing, and a key the user CLEARED after the migration (which
 *     leaves the legacy row on disk) is never resurrected by a third boot.
 *   - a run with no storage object at all (the `environment: 'node'` harness) and a browser that refuses storage
 *     both answer 0 copies and 0 damage, the `browserLocaleStorage` shape of `../i18n/locale.ts` honored.
 *
 * THE LOCALE ROW IS A COPY WITH A FORM CHANGE, said rather than hidden. The two legacy keys held the SAME fact in
 * DIFFERENT FORMS: `scopechat_locale` carries a Vditor id (`fr_FR`, the nine `VitorLangId` values of
 * `../features/assistant/i18n/vditor.ts`), `notenode.locale` carries this app's short tag (`fr`, the nine
 * `AppLocale` values of `../i18n/locale.ts`). The documented precedence, standing ALSO as a comment in `app.ts`
 * where the locale is seeded:
 *   1. `notenode.locale` -- the one fact source. Both menus (the shell's `setAppLocale`, the assistant's
 *      `setLocale`) and this migration write only here, always in the short-tag form.
 *   2. `scopechat_locale` -- legacy form, read ONLY while `notenode.locale` is absent, which in a shipped run is
 *      the window between this file's copy (a `main.ts` body line) and the assistant i18n module seed (import
 *      time, earlier than the body). After the migration lands, the new key exists and the legacy row answers
 *      nothing any more.
 *   3. `navigator.language` -- unchanged fallback when neither key holds anything.
 * A scopechat value therefore converts on the way in (`VITOR_TO_APP_LOCALE` below); an unrecognised one copies
 * nothing rather than poisoning the new key. Pinned in `./legacyStorageMigration.test.ts`: every inventoried key
 * maps, a stored new key wins, legacy rows survive untouched, and a second run changes 0 bytes.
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
