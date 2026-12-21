/**
 * P8 ROW `R8.3` (`MASTER_PLAN` 902, i18n) STAGE B: THE APP'S OWN STRINGS, IN A DICTIONARY. One row per
 * string, nine locales under each row, and a short log of every act that keyed one. `docs/P8-PLAN.md` 19-21.
 *
 * HOW TO READ THIS FILE. It is the COMPOSER, not the body: this header carries the history of these strings,
 * the imports and `const MESSAGES` assemble the 27 namespace modules under `./messages/` (that board, in the
 * order the imports write it) beside `./messages/row.ts` and the nine-field `MessageRow` shape they all
 * satisfy, and `MessageKey`, `MESSAGE_KEYS`, `MESSAGE_LOCALE_FIELDS` and `msg` at the bottom are the API every
 * caller asks. A row lives in exactly ONE module, this file holds no row.
 *
 * THE FILE-SIZE RULES IT READS: the 250-line aim for non-test source (D20) and the 500-line redesign line
 * (D18). The composer stands OVER the aim on purpose -- the history of these strings belongs where the
 * strings are composed -- and the split block below says why the body left, which is what keeps this file
 * inside 500 instead of the 4,127 lines it held before the split.
 *
 * WHY A KEY AND NOT THE SENTENCE. The owner's ruling on `docs/P8-PLAN.md` 20's first question is
 * "(b) -- key by identifier". A dictionary keyed by the English source text makes a reword a SILENT key
 * change, and a large share of this app's user-visible strings are quoted VERBATIM inside test files. Trace:
 * rewording `menu.node.rename.tip`'s English text changes no key and moves no caller; keyed by sentence, the
 * same reword renames the key under every file that asks it. So every string here has an identifier, every
 * language sits under it, and `msg(key)` answers the one for the locale the app is running in right now.
 *
 * WHAT THIS FILE IS NOT. It is not a translation service and it owns no locale: the locale, its storage and
 * its setter are `./locale.ts`'s, and this file only reads the answer through `currentAppLocale()`. It fetches
 * nothing and adds no dependency: `vue-i18n` is still 0 in `package.json`, the owner's ruling "(B)".
 *
 * THE READ SITS INSIDE `msg`, AT CALL TIME, AND THAT PLACEMENT IS A RULE, NOT A DETAIL. A caller that reads
 * the string from inside a Vue render, or from inside a `computed`, re-runs when the language changes -- which
 * is what makes a menu label follow the switch without a reload. Trace: the language menu entry is drawn with
 * `msg('menu.view.language.label')`, a press changes `currentAppLocale()`, the render re-runs, the label shows
 * the new language. A read hoisted to module load freezes whichever language was first, and a caller that
 * caches a translated string into state freezes it the same way. `src/flags.ts` and `./locale.ts` read at call
 * time for the same reason: a value a test cannot move is a value nobody verifies. Ask `msg` when drawing.
 *
 * WHAT IS NOT IN THIS DICTIONARY, named rather than left to be discovered.
 * - The network-error copy the two history panels and the editor build from their own parts:
 *   `'URL was = ' + url + ' error = ' + error`. ONE sentence three hosts share, interpolating two values, so
 *   it needs its own ruling before it can become one row.
 * - Every sentence the BACKEND writes. A refused restore prints `api/revisionAdoption.ts`'s reading of the
 *   answer's own `detail`, and no row of this file can translate what the backend chose to say.
 * - `api/permissionRefusal.ts`'s `PERMISSION_REFUSAL_DETAIL` stands as the backend's English ON PURPOSE:
 *   `isPermissionRefusal` COMPARES the backend's `detail` against it, so giving it a locale would make the 403
 *   gate answer `false` in French and in German -- and the sentence the user reads on that dialog already comes
 *   from `common.refusal.notAuthorized.copy`.
 * - Vditor's own toolbar and preview chrome: its language fixes when an instance is BUILT, so these words
 *   only move on a rebuild. `features/history/useHistoryPreview.ts` carries no `cdn` option yet -- its language
 *   file still comes from the CDN build -- and `R4`'s one line is still unwritten, owed to stage D's commit.
 * - `HelpPage.vue`'s code tokens stay markup on purpose (its entry below).
 * - `views/Home.vue`'s picture carries no `alt` at all; the words a screen reader would read there are the
 *   owner's call, not this file's.
 *
 * ACCENTS are allowed: 19 rules the app on UTF-8, `index.html` declares it, and much of the tree already
 * carried non-ASCII before the first accented row landed. `fr` carries e-accents, e-circumflex, a-grave and
 * c-cedille and is plain punctuation apart from them -- straight apostrophes, no curly quotes, no non-breaking
 * spaces -- so a diff and a commit message stay readable.
 *
 * TWO MECHANICAL FACTS every language act meets, said once here rather than in every entry below. The
 * `satisfies` that ends every module's table is the one committed line such an act cannot leave alone: it is
 * what makes `vue-tsc` refuse a half-written row, so a language lands in every row at once or nowhere. And a
 * new locale pushes many rows past prettier's 120-column printWidth, so prettier re-wraps them: the words of
 * the rows the act did not write stand byte for byte and only the LINE BREAKS move.
 *
 * HOW TO ADD A STRING. Pick an identifier in the namespace that owns the surface (`menu.*`, `dialog.*`,
 * `help.*`, `history.*`, `common.*`, `tags.*`, `editor.*`, `trash.*`, `layout.*`, `page.*`, `notes.*`,
 * `chrome.*`, `attachment.*`, `export.*`, `tree.*`, `home.*`), carrying the suffix family `R2` ruled: `.label`
 * for a word a control shows, `.tip` for the hover sentence under it, `.copy` for a sentence the app says.
 * `R3` ruled the app's own `Cancel` / `Confirm` rows over Quasar's pack. Before writing a row, look for one
 * that already holds the word: the `common.` prefix exists for a fact several surfaces print, and `Close` is
 * ONE row six dialogs ask (`common.button.close.label`). Write it into the ONE module that owns its namespace
 * and fill EVERY language at once (the `satisfies` refuses a row that forgot one). Wording a shared row no
 * longer fits is a NEW row with a new key, never an edit of it: the old key may still be asked elsewhere.
 *
 * HOW TO ADD A LANGUAGE, end to end. Add the locale to `AppLocale` in `./locale.ts` (its storage and setter
 * live there). Say which field of a row it reads in `MESSAGE_LOCALE_FIELDS` below -- its keys are
 * `AppLocale`'s own, so skipping this step is a type error here, not a runtime surprise on a screen (D-26).
 * Fill the new field in every row of every module: the `satisfies` refusal is the enforcement. Give the
 * language its own entry (`menu.view.langX.label` / `.tip`), spelled in its OWN language in every locale -- one
 * entry per language, no cycle: the owner's ruling, and `langEnglish` through `langKorean` carry it.
 *
 * A LANGUAGE NAME IS DECIDED BY WHAT IS ON DISK, not by preference, and two readings decide every spelling
 * below: Quasar's pack folder (`node_modules/quasar/lang/`) and the git-ignored Vditor mirror
 * (`public/vditor/dist/js/i18n/`). `AppLocale` spells a locale the way its pack is named, the rows' field
 * names stay the short code (`pt`, `zh`, `ko`), and `MESSAGE_LOCALE_FIELDS` maps the two spellings. Where the
 * framework owns a word the rows take the PACK'S OWN rather than remembered: 'Cancelar', 'Fechar', 'Buscar' off
 * `pt-BR.js`, '取消', '关闭' off `zh-CN.js`, 'Отмена', 'Закрыть' off `ru.js`, 'キャンセル', '閉じる' off
 * `ja.js`, '취소', '닫기' off `ko-KR.js`. Every hand-written value is the owner's to change; no locale was
 * fetched, no translator called, nothing installed.
 *
 * SAME WORD, TWO LANGUAGES: some rows spell the same word in English and in French -- framework words and
 * product names ('Type', 'Notes', 'Login', 'Assistant', 'NoteNode') the packs themselves carry. They are legal,
 * but a reader must be able to SEE them: the test file pins the list, so one cannot join quietly.
 *
 * HOW THIS HEADER GREW, so its shape reads: each act ADDED A NEW PARAGRAPH and left the committed text
 * standing, because committed text is not rewritten; the log keeps that order in compressed form (session
 * dates, verbatim quotes and re-measurement chains are out; the rulings and the keyed facts stand). THE
 * TRANCHE MAP of 20's table: tranche 2 (the confirm and refusal sentences) arrived with groups C and the
 * dialogs, tranche 4 (attachments, tree wiring, toolbar names, the search bar) with group D and the chrome
 * words, tranche 1 (`About`, `Home`) with group A.
 *
 * ONE MEASUREMENT TOOL AND ITS BLIND SPOTS. Those tranche counts came from a scratch census of English
 * literals across `src`, and several acts had to NAME what it missed rather than trust its number: its
 * text-node rule stops at 220 characters and at any `{{ }}`, so a long interpolated paragraph reads as nothing;
 * its `return` rule misses a two-line ternary; its reject rule throws away a lowercase word like `nobody` or
 * `never` as "an identifier"; and its attribute rule carried no `alt`, so the words a screen reader reads went
 * uncounted until the group A act keyed one.
 *
 * THE LOG, oldest first, one entry per act -- what it keyed, what it reused, what it left outside, with row
 * counts standing as the act took them.
 *
 * STAGE B (the drawer and the toolbar): 35 labels and 29 tooltips -- the six group labels, every entry label
 * and every entry tooltip -- plus this row's own `Language` entry. Chosen first: it is the surface the switch
 * itself lives on and the one a press is supposed to change.
 *
 * GROUP C (the dialogs, 31 rows): the eight dialog headings, the labels their inputs carry, the sentences the
 * dialogs show, the `alert(...)` refusals their openers raise, and the unsaved-changes guard. It lands the
 * `R2` ruling (`.copy` is a legal suffix) and `R3` (this app's own `Cancel` / `Confirm`, not Quasar's pack).
 *
 * THE REST OF THE DIALOGS (35 rows): `Close` lands as ONE row SIX dialogs ask instead of spelling. Three moved
 * sentences had been INVISIBLE to the census (named under the blind spots above) and were named as moved rather
 * than discovered later.
 *
 * THE HELP PAGE (46 rows): its sentences are BROKEN by the `<code>` tokens they carry, so a sentence is keyed
 * as the FRAGMENTS between the tokens and the punctuation that joins them stays in the markup, where it is the
 * same mark in either language. The page's tokens stay markup on purpose: `Alt`, `Cmd`, `Ctrl`, `Vditor`,
 * `E = mc^2`, `docs/MASTER_PLAN.md`, `github.com/boucaron/NoteNode`. The renderer keywords `flowchart,
 * sequence, erDiagram, mindmap, timeline` are words the EDITOR reads, so they sit in dictionary rows. An
 * earlier ruling left `HelpPage.vue` DOCUMENTATION in English; the owner's later word moved this ONE surface
 * in, and the older ruling stands in 21 uncorrected -- only he corrects it there. Sentences that claim features
 * the plan parked are translated AS WRITTEN: restating what the product does is the owner's ruling.
 *
 * THE HISTORY DIALOG (37 rows): the owner reported it half translated and a measurement agreed -- 37 strings
 * in eight files, NONE of them in the 21 census, for the census reasons named above. Three rows reused instead
 * of a fourth copy of a word (`common.name.label`, `common.button.restore.label`,
 * `common.button.diff.label`). The `common.` prefix is the point: `Live` and `Deleted` are ONE fact for this
 * dialog, the tree and the notes table -- `features/trash/trashLabels.ts` still spells its own copy.
 *
 * GROUP D (attachments and the editor, 12 rows): the attachment-table headers, the sentence its failure paths
 * speak, the two hover words this application writes on its OWN Vditor toolbar buttons (`tip:`), the upload
 * notices, the editor's save answers and refusals. 'Created At' reuses `history.table.createdDate.label` and
 * the editor's `# Loading` reuses `history.preview.loading.copy` rather than writing a second copy.
 *
 * GROUP B (the tree and notes panels, 14 rows): the panel headings, the show-deleted tick (ONE row asked by
 * BOTH panels), the tooltips under those ticks, the `Selection cleared: ...` sentences the two panels print,
 * and the four words the mobile mode chip prints. It reuses `common.history.label`, `menu.node.history.tip`,
 * `common.title.label` and `common.state.deleted.label`.
 *
 * GROUP A (Home, the 404 page, the chrome, the search box, the assistant placeholders, 11 rows): ONE row each
 * for the words BOTH layouts print in the assistant panel, reusing `help.button.login.label` and
 * `menu.group.help.label`, plus a CENSUS MISS it found and named: the `alt` of the `views/NotFoundPage.vue`
 * picture, keyed as `page.notFound.image.label`.
 *
 * GERMAN (the first added language): every row gains a third value, the `satisfies` gains `de`, and 6 new rows
 * land for the language control the owner ruled -- each language selectable on its own, no cycle, one entry per
 * language, each label spelled in its own language. The toggle entry those six replaced stands exactly as
 * committed and gained only its German value: nothing asks it any more, and nothing was deleted. SPANISH then
 * repeats the pattern as the fourth locale: every row a Spanish value, the language its own entry in Spanish.
 *
 * GROUP E (export refusals and trash re-reads, 7 rows): the two export refusals, the refusal of a picked
 * folder the delete marked, and the sentences the trash re-reads speak when the marking or the restore
 * SUCCEEDED and the re-read after it did not. One of its census units is NOT a row, and the reason is measured
 * rather than chosen: `PERMISSION_REFUSAL_DETAIL` (named above).
 *
 * PORTUGUESE (`pt-BR`, the fifth): `AppLocale` spells it `pt-BR` because that is what is on disk -- Quasar's
 * pack is `pt-BR.js` (`isoName: 'pt-BR'`) and the mirror's only Portuguese file is `pt_BR.js`, with no
 * `pt_PT.js` in either; the rows spell the field `pt`, and `MESSAGE_LOCALE_FIELDS` says so once. CHINESE
 * (`zh-CN`, the sixth): Quasar ships `zh-CN.js` and `zh-TW.js` and NO plain `zh.js`, so a bare 'zh' would name
 * a pack that is not on this disk, and `zh-TW` is a locale this application does not open. RUSSIAN (`ru`, the
 * seventh): Quasar ships `ru.js` and no `ru-RU.js` while the mirror holds `ru_RU.js` -- the app-side spelling
 * follows Quasar and Vditor loads its own name -- so `ru` is the only locale whose two halves spell the
 * language in OPPOSITE directions from `pt-BR`, where both carry a region. JAPANESE (`ja`, the eighth): Quasar
 * ships `ja.js` and no `ja-JP.js`; the mirror holds `ja_JP.js` alone. KOREAN (`ko-KR`, the ninth, and the last
 * of the four the owner ordered): Quasar ships `ko-KR.js` and no plain `ko.js` -- the same measured reason 'pt'
 * and 'zh' were refused. Each of these five acts: 2 new rows, the language's own entry.
 *
 * THE LANGUAGE ENTRIES, said once: every locale's own entry (`menu.view.langX.label` / `.tip`) is spelled in its
 * own language in EVERY locale -- `Español` is `Español` in German as in Spanish. `menu.view.language.label`
 * names the language the screen is answering in for `fr` ('Langue : français'), `zh` ('语言：中文') and `ru`
 * ('Язык: русский'); its `de` / `es` / `pt` rows name English, as committed.
 *
 * THE FOLDER-HISTORY BLOCK: its eight monospaced labels pad to that block's own longest label PER LANGUAGE --
 * pt 12 columns, ru 11, ja 5, zh and ko 4 -- which is what the English block already was.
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
 * THE SPLIT (ASK 124 answered "A"): the one `const MESSAGES` statement this file used to hold became 27
 * namespace modules under `./messages/`, every row moved byte for byte with the comment that preceded it, and
 * `./messages/row.ts` holds the nine-field `MessageRow` shape every module satisfies -- so the refusal of a row
 * that forgot a language holds in every module. The cut followed the seam the keys already carry: their
 * namespaces. Two modules took a SECOND cut, because the plan orders any module standing over about 260 lines
 * to re-group at its own seam: `menuViewLanguage` / `menuViewLanguageAdded` (the submenu's own words and the
 * entries it was built with, against the locales that arrived after them) and `commonButtons` /
 * `commonWords`. This file still exports `MessageKey`, `MESSAGE_KEYS`, `MESSAGE_LOCALE_FIELDS` and `msg`; no
 * caller of this dictionary moved. The split is pinned as data in `src/i18n/messages.test.ts`: every key of
 * `MESSAGE_KEYS` lives in exactly one module, and each module imports and satisfies the one row shape.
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
 *  The `??` is a net, not a design: `MESSAGES` cannot answer `undefined` today -- every row carries every
 *  locale of `AppLocale` -- and if a locale is ever added, this line falls back to the named default instead of
 *  rendering `undefined` on a screen. The net was tested rather than left a prediction, and the Portuguese act
 *  showed what a wrong read can hide: with `locale === 'pt-BR'`, a plain `row[locale]` answers `undefined`
 *  because no field of a row is spelled `pt-BR` -- the row spells `pt`. Left that way, every press would have
 *  rendered ENGLISH through a net that had never fired, and a test asserting a NON-EMPTY string would have
 *  passed anyway, because an English word is not empty. This line reads `MESSAGE_LOCALE_FIELDS` for that
 *  reason. The net is still a net, and it is still un-fired: every row answers all nine locales. */
export function msg(key: MessageKey): string {
  const row = MESSAGES[key];
  const locale: AppLocale = currentAppLocale();
  return row[MESSAGE_LOCALE_FIELDS[locale]] ?? row[MESSAGE_LOCALE_FIELDS[APP_LOCALE_DEFAULT]];
}
