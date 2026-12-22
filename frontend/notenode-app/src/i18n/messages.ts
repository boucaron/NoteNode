/**
 * P8 ROW `R8.3` (`MASTER_PLAN` 902, i18n) STAGE B: THE APP'S OWN STRINGS, IN A DICTIONARY. One row per
 * string, nine locales under each row, and a compressed log of the acts that keyed them below, oldest first.
 *
 * HOW TO READ THIS FILE. It is the COMPOSER, not the body: the imports and `const MESSAGES` assemble the 27
 * namespace modules under `./messages/` beside `./messages/row.ts` and the nine-field `MessageRow` shape they
 * all satisfy; `MessageKey`, `MESSAGE_KEYS`, `MESSAGE_LOCALE_FIELDS` and `msg` at the bottom are the API every
 * caller asks. A row lives in exactly ONE module, this file holds no row. The split (ASK 124 answered "A",
 * 2026-11-10) is pinned as data in `src/i18n/messages.test.ts`.
 *
 * SIZE. The 250-line aim (D20) and the 500-line redesign line (D18) read this file too; the dictionary's own
 * line count is a census, not a limit -- the owner's word "Dictionary can be big as needed" -- and the pinned
 * number lives in `test/census.ts`, not in this prose, which is what keeps this file re-pointed in one place.
 *
 * WHY A KEY AND NOT THE SENTENCE. Ruling "(b) -- key by identifier" (`docs/P8-PLAN.md` 20): a dictionary
 * keyed by the English source text makes a reword a SILENT key change, and a large share of this app's
 * user-visible strings are quoted VERBATIM inside test files. So every string here has an identifier, every
 * language sits under it, and `msg(key)` answers the one for the locale the app is running in right now.
 *
 * WHAT THIS FILE IS NOT. It owns no locale -- the locale, its storage and its setter are `./locale.ts`'s, and
 * this file only reads the answer through `currentAppLocale()`. It fetches nothing and adds no dependency:
 * `vue-i18n` is still 0 in `package.json`, the owner's ruling "(B)".
 *
 * THE READ SITS INSIDE `msg`, AT CALL TIME, AND THAT PLACEMENT IS A RULE. A caller that reads the string from
 * inside a Vue render, or from inside a `computed`, re-runs when the language changes -- that is what makes a
 * menu label follow the language switch without a reload. A read hoisted to module load freezes whichever
 * language was first, and a caller that caches a translated string into state freezes it the same way.
 * `src/flags.ts` and `./locale.ts` read at call time for the same reason: a value a test cannot move is a
 * value nobody verifies.
 *
 * WHAT IS NOT IN THIS DICTIONARY, named rather than left to be discovered.
 * - The network-error copy three hosts build from their own parts:
 *   `'URL was = ' + url + ' error = ' + error` -- one sentence interpolating two values, so it needs its own
 *   ruling before it can become one row.
 * - Every sentence the BACKEND writes: a refused restore prints `api/revisionAdoption.ts`'s reading of the
 *   answer's own `detail`, and no row can translate what the backend chose to say.
 * - `api/permissionRefusal.ts`'s `PERMISSION_REFUSAL_DETAIL` stands as the backend's English ON PURPOSE:
 *   `isPermissionRefusal` COMPARES the backend's `detail` against it, so giving it a locale would make the
 *   403 gate answer `false` in French and in German -- and the sentence the user reads on that dialog already
 *   comes from `common.refusal.notAuthorized.copy`.
 * - Vditor's own toolbar and preview chrome: its language fixes when an instance is BUILT, so these words
 *   only move on a rebuild; `features/history/useHistoryPreview.ts` still carries no `cdn` option and `R4`'s
 *   one line is still unwritten, owed to stage D's commit.
 * - `HelpPage.vue`'s code tokens stay markup on purpose (its log entry), and `views/Home.vue`'s picture
 *   carries no `alt` at all: the words a screen reader would read there are the owner's call, not this file's.
 *
 * ACCENTS are allowed: the app runs on UTF-8, as `index.html` declares. `fr` is plain punctuation -- straight
 * apostrophes, no curly quotes, no non-breaking spaces -- apart from its e-accents, e-circumflex, a-grave and
 * c-cedille, so a diff and a commit message stay readable.
 *
 * TWO MECHANICAL FACTS every language act meets. The `satisfies` that ends every module's table is the one
 * committed line such an act cannot leave alone: it is what makes `vue-tsc` refuse a half-written row, so a
 * language lands in every row at once or nowhere. And a new locale pushes many rows past prettier's 120-column
 * printWidth, so prettier re-wraps them: the words of the rows the act did not write stand byte for byte and
 * only the LINE BREAKS move.
 *
 * HOW TO ADD A STRING. Pick an identifier in the namespace that owns the surface (`menu.*`, `dialog.*`,
 * `help.*`, `history.*`, `common.*`, `tags.*`, `editor.*`, `trash.*`, `layout.*`, `page.*`, `notes.*`,
 * `chrome.*`, `attachment.*`, `export.*`, `tree.*`, `home.*`) with the suffix family `R2` ruled: `.label` a
 * word a control shows, `.tip` its hover sentence, `.copy` a sentence the app says; `R3` ruled the app's own
 * `Cancel` / `Confirm` rows over Quasar's pack. Look first for a row that already holds the word -- `common.`
 * exists for a fact several surfaces print, and `Close` is ONE row six dialogs ask
 * (`common.button.close.label`). Write it into the ONE module that owns its namespace and fill EVERY language
 * at once (the `satisfies` refuses a row that forgot one). Wording a shared row no longer fits is a NEW row
 * with a new key, never an edit of it: the old key may still be asked elsewhere.
 *
 * HOW TO ADD A LANGUAGE, end to end: add the locale to `AppLocale` in `./locale.ts`; say which field of a row
 * it reads in `MESSAGE_LOCALE_FIELDS` below -- its keys are `AppLocale`'s own, so skipping this step is a type
 * error here, not a runtime surprise on a screen (D-26); fill the new field in every row of every module --
 * the `satisfies` refusal is the enforcement; give the language its own entry (`menu.view.langX.label` /
 * `.tip`) spelled in its OWN language in every locale -- one entry per language, no cycle: the owner's ruling,
 * and `langEnglish` through `langKorean` carry it.
 *
 * A LANGUAGE NAME IS DECIDED BY WHAT IS ON DISK: Quasar's pack folder (`node_modules/quasar/lang/`) and the
 * git-ignored Vditor mirror (`public/vditor/dist/js/i18n/`). `AppLocale` spells a locale the way its pack is
 * named, the rows' fields stay the short code (`pt`, `zh`, `ko`), and `MESSAGE_LOCALE_FIELDS` maps the two.
 * The late spellings, once: Quasar's Portuguese pack is
 * `pt-BR.js` (`isoName: 'pt-BR'`) and the mirror's only Portuguese file is `pt_BR.js`; no `pt_PT.js` exists
 * either side, so the locale is `pt-BR` and the row field `pt`. Quasar ships `zh-CN.js` and `zh-TW.js` and NO
 * plain `zh.js`; a bare 'zh' would name a pack that is not on this disk, and `zh-TW` is a locale this
 * application does not open. `ru` follows
 * Quasar's `ru.js` while the mirror holds `ru_RU.js` -- the app-side spelling follows Quasar and Vditor loads
 * its own name -- so `ru` is the only locale whose two halves spell the language in OPPOSITE directions from
 * `pt-BR`, where both carry a region.
 * Quasar ships `ja.js` and no `ja-JP.js`; the mirror holds `ja_JP.js` alone.
 * Quasar ships `ko-KR.js` and no plain `ko.js`, the same measured reason 'pt' and 'zh' were refused. Where the
 * framework owns a word the rows take the PACK'S OWN rather than remembered: 'Cancelar', 'Fechar', 'Buscar'
 * off `pt-BR.js`, '取消', '关闭' off `zh-CN.js`, 'Отмена', 'Закрыть' off `ru.js`, 'キャンセル', '閉じる' off
 * `ja.js`, '취소', '닫기' off `ko-KR.js`. Every hand-written value is the owner's to change; no locale was
 * fetched, no translator called, nothing installed.
 *
 * SAME WORD, TWO LANGUAGES: some rows spell the same word in English and in French -- framework words and
 * product names ('Type', 'Notes', 'Login', 'Assistant', 'NoteNode') the packs themselves carry. They are
 * legal, but a reader must be able to SEE them: the test file pins the list, so one cannot join quietly.
 *
 * THE LOG, oldest first -- what each act keyed, what it reused, what it left outside. The old rule held:
 * committed text is not rewritten; the log kept every act's paragraph until the 2026-11-10 split, and the
 * chain stands here compressed, the rulings and the keyed facts remaining. ONE MEASUREMENT TOOL AND ITS BLIND
 * SPOTS: the tranche counts came from a scratch census of English literals across `src`, and several acts had
 * to NAME what it missed rather than trust its number:
 * its text-node rule stops at 220 characters and at any `{{ }}`, so a long interpolated paragraph reads as
 * nothing; its `return` rule misses a two-line ternary;
 * its reject rule throws away a lowercase word like `nobody` or `never` as "an identifier"; and its attribute
 * rule carried no `alt`, so the words a screen reader reads went uncounted until the group A act keyed one.
 *
 * STAGE B (the drawer and the toolbar): 35 labels and 29 tooltips -- the six group labels, every entry label
 * and tooltip -- plus this row's own `Language` entry: the surface the switch itself lives on. GROUP C (the
 * dialogs, 31 rows): the eight dialog headings, the labels their inputs carry, the sentences the dialogs show,
 * the `alert(...)` refusals their openers raise, and the unsaved-changes guard; lands the `R2` ruling (`.copy`
 * is a legal suffix) and `R3`. THE REST OF THE DIALOGS (35 rows): `Close` lands as ONE row SIX dialogs ask
 * instead of spelling; three moved sentences had been INVISIBLE to the census (named under the blind spots
 * above) and were named as moved rather than discovered later.
 *
 * THE HELP PAGE (46 rows): its sentences are BROKEN by the `<code>` tokens they carry, so a sentence is keyed
 * as the FRAGMENTS between the tokens and the punctuation that joins them stays in the markup, where it is the
 * same mark in either language. The page's tokens stay markup on purpose: `Alt`, `Cmd`, `Ctrl`, `Vditor`,
 * `E = mc^2`, `docs/MASTER_PLAN.md`, `github.com/boucaron/NoteNode`; the renderer keywords `flowchart,
 * sequence, erDiagram, mindmap, timeline` are words the EDITOR reads, so they sit in dictionary rows. An
 * earlier ruling left `HelpPage.vue` DOCUMENTATION in English; the owner's later word moved this ONE surface
 * in, and the older ruling stands in 21 uncorrected -- only he corrects it there. Sentences that claim parked
 * features are translated AS WRITTEN.
 *
 * THE HISTORY DIALOG (37 rows, reported half translated): none of its 37 strings sat in the 21 census, for the
 * census reasons above. Three rows reused instead of a fourth copy of a word (`common.name.label`,
 * `common.button.restore.label`, `common.button.diff.label`). The `common.` prefix is the point: `Live` and
 * `Deleted` are ONE fact for this dialog, the tree and the notes table -- `features/trash/trashLabels.ts`
 * still spells its own copy.
 *
 * GROUP D (attachments and the editor, 12 rows): the attachment-table headers, the sentence its failure paths
 * speak, the two hover words this application writes on its OWN Vditor toolbar buttons (`tip:`), the upload
 * notices, the editor's save answers and refusals. 'Created At' reuses `history.table.createdDate.label`; the
 * editor's `# Loading` reuses `history.preview.loading.copy`.
 *
 * GROUP B (the tree and notes panels, 14 rows): the panel headings, the show-deleted tick (ONE row asked by
 * BOTH panels) and its tooltips, the `Selection cleared: ...` sentences the two panels print, and
 * the four words the mobile mode chip prints. Reuses `common.history.label`, `menu.node.history.tip`,
 * `common.title.label` and `common.state.deleted.label`.
 *
 * GROUP A (Home, the 404 page, the chrome, the search box, the assistant placeholders, 11 rows): ONE row each
 * for the words BOTH layouts print in the assistant panel; reuses `help.button.login.label` and
 * `menu.group.help.label`; and a CENSUS MISS it found and named: the `alt` of the `views/NotFoundPage.vue`
 * picture, keyed as `page.notFound.image.label`.
 *
 * GERMAN (the first added language) and SPANISH (the fourth): every row gains a value, and German lands 6 new
 * rows for the language entries the owner ruled -- each language selectable on its own, no cycle, each label
 * spelled in its own language. The toggle entry those six replaced stands exactly as committed: nothing asks
 * it any more, and nothing was deleted.
 *
 * GROUP E (export refusals and trash re-reads, 7 rows): the two export refusals, the refusal of a picked
 * folder the delete marked, and the sentences the trash re-reads speak when the marking or the restore
 * SUCCEEDED and the re-read after it did not. One of its census units is NOT a row, and the reason is measured
 * rather than chosen: `PERMISSION_REFUSAL_DETAIL` (named above).
 *
 * THE FIVE LATE LOCALES (`pt-BR`, `zh-CN`, `ru`, `ja`, `ko-KR` -- the last four the owner ordered): each act
 * 2 new rows and the language's own entry; the disk facts above fixed every spelling. THE LANGUAGE ENTRIES,
 * said once: every locale's own entry (`menu.view.langX.label` / `.tip`) is spelled in its own language in
 * EVERY locale -- `Español` is `Español` in German as in Spanish.
 * `menu.view.language.label` names the language the screen is answering in for `fr` ('Langue : français'),
 * `zh` ('语言：中文') and `ru` ('Язык: русский'); its `de` / `es` / `pt` rows name English, as committed.
 * THE FOLDER-HISTORY BLOCK pads its eight monospaced labels to that block's own longest label PER LANGUAGE --
 * pt 12 columns, ru 11, ja 5, zh and ko 4.
 *
 * LATER ACTS: the tag screen, the tag manager and the editor transfer keyed further rows into `tagsWords`,
 * `editorWords` and their neighbours; this log ends where `R8.3` ends. The dictionary answers 310 rows today,
 * and `src/i18n/messages.test.ts` pins that number at runtime, off `MESSAGE_KEYS`, not off this prose.
 */

import { APP_LOCALE_DEFAULT, currentAppLocale } from './locale';
import type { AppLocale } from './locale';

/** One row per string: the identifier, then every locale. The `satisfies` that ends each module's table is the
 *  refusal the header names, and the reason `msg` can trust a row. Adding a locale to `AppLocale` is refused
 *  here too: a new language means new rows, on purpose. */
/**
 * THE SPLIT (ASK 124 answered "A", 2026-11-10): the one `const MESSAGES` statement this file used to hold
 * became the 27 namespace modules below, every row moved byte for byte, the cut following the seam the keys
 * already carry -- their namespaces; two modules took a second cut at their own seam, because the plan
 * re-groups any module standing over about 260 lines: `menuViewLanguage` / `menuViewLanguageAdded` and
 * `commonButtons` / `commonWords`. `./messages/row.ts` holds the nine-field `MessageRow` shape every module
 * satisfies, so the refusal of a row that forgot a language holds in every module. This file still exports
 * `MessageKey`, `MESSAGE_KEYS`, `MESSAGE_LOCALE_FIELDS` and `msg`; no caller of this dictionary moved.
 */
import type { MessageRow } from './messages/row';
import { menuGroup } from './messages/menuGroup';
import { menuViewLanguage } from './messages/menuViewLanguage';
import { menuViewLanguageAdded } from './messages/menuViewLanguageAdded';
import { menuViewScreen } from './messages/menuViewScreen';
import { menuNote } from './messages/menuNote';
import { menuNode } from './messages/menuNode';
import { menuOther } from './messages/menuOther';
import { dialogNetworkError } from './messages/dialogNetworkError';
import { dialogNote } from './messages/dialogNote';
import { dialogNode } from './messages/dialogNode';
import { dialogPropertiesAbout } from './messages/dialogPropertiesAbout';
import { dialogOther } from './messages/dialogOther';
import { helpShortcuts } from './messages/helpShortcuts';
import { helpMarkdown } from './messages/helpMarkdown';
import { helpSignInDocs } from './messages/helpSignInDocs';
import { helpNotBuiltTable } from './messages/helpNotBuiltTable';
import { historyFolder } from './messages/historyFolder';
import { historyDiff } from './messages/historyDiff';
import { historyOther } from './messages/historyOther';
import { commonButtons } from './messages/commonButtons';
import { commonWords } from './messages/commonWords';
import { tagsWords } from './messages/tagsWords';
import { editorWords } from './messages/editorWords';
import { trashAlert } from './messages/trashAlert';
import { layoutPageNotes } from './messages/layoutPageNotes';
import { exportChromeAttachment } from './messages/exportChromeAttachment';
import { treeHomeBrowseSearch } from './messages/treeHomeBrowseSearch';

const MESSAGES = {
  ...menuGroup,
  ...menuViewLanguage,
  ...menuViewLanguageAdded,
  ...menuViewScreen,
  ...menuNote,
  ...menuNode,
  ...menuOther,
  ...dialogNetworkError,
  ...dialogNote,
  ...dialogNode,
  ...dialogPropertiesAbout,
  ...dialogOther,
  ...helpShortcuts,
  ...helpMarkdown,
  ...helpSignInDocs,
  ...helpNotBuiltTable,
  ...historyFolder,
  ...historyDiff,
  ...historyOther,
  ...commonButtons,
  ...commonWords,
  ...tagsWords,
  ...editorWords,
  ...trashAlert,
  ...layoutPageNotes,
  ...exportChromeAttachment,
  ...treeHomeBrowseSearch,
} satisfies Record<string, MessageRow>;

/** Every string this dictionary answers, as a type: a caller cannot ask for a key that is not here (vue-tsc
 *  refuses it), and a row cannot be written in one language only (the `satisfies` above refuses it). */
export type MessageKey = keyof typeof MESSAGES;

/** The same list, at runtime, in the assembly order -- for a test that wants to ask EVERY key rather than the
 *  handful a reviewer would pick. */
export const MESSAGE_KEYS = Object.keys(MESSAGES) as MessageKey[];

/** Which field of a row THIS LOCALE reads. `AppLocale` spells some locales with a region (`pt-BR`, `zh-CN`,
 *  `ko-KR`) because that is the spelling the frameworks on this disk ship (the header above names them), while
 *  the rows of `MESSAGES` spell their fields with the short code the first locales already use (`pt`, `zh`,
 *  `ko`). Both spellings are true and they are not the same string, so the mapping gets ONE owner here instead
 *  of a `===` inside `msg` below and a second guess in every caller (D-26). Most entries answer themselves; the
 *  regioned names are the ones that have to be said. The keys of this table are `AppLocale`'s own, so adding a
 *  locale to `./locale.ts` without saying which field it reads is a type error here and not a runtime surprise
 *  on a screen; `msg` below is its only reader. */
const MESSAGE_LOCALE_FIELDS: Record<AppLocale, 'en' | 'fr' | 'de' | 'es' | 'pt' | 'zh' | 'ru' | 'ja' | 'ko'> = {
  en: 'en',
  fr: 'fr',
  de: 'de',
  es: 'es',
  'pt-BR': 'pt',
  'zh-CN': 'zh',
  ru: 'ru',
  ja: 'ja',
  'ko-KR': 'ko',
};

/** The string the application shows for this key, in the language the application is in. READ AT CALL TIME,
 *  for the same reason `src/flags.ts` and `./locale.ts` read at call time: a value a test cannot move is a
 *  value nobody verifies, and a read a Vue render can see is what re-draws a screen when the language changes.
 *  The `??` is a net, not a design: every row answers every locale of `AppLocale`, so it never fires today --
 *  if a locale is ever added, this line falls back to the named default instead of rendering `undefined` on a
 *  screen. The line indexes through `MESSAGE_LOCALE_FIELDS` rather than the raw locale because a locale spelled
 *  `pt-BR` matches no field of a row -- the row spells `pt` -- and the Portuguese act showed the plain
 *  `row[locale]` read would have rendered ENGLISH through a net that had never fired, past any test that
 *  asserted only a NON-EMPTY string. */
export function msg(key: MessageKey): string {
  const row = MESSAGES[key];
  const locale: AppLocale = currentAppLocale();
  return row[MESSAGE_LOCALE_FIELDS[locale]] ?? row[MESSAGE_LOCALE_FIELDS[APP_LOCALE_DEFAULT]];
}
