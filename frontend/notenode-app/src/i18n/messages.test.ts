import { describe, it, expect } from 'vitest';

import { MESSAGE_KEYS, msg } from './messages';
import { initAppLocale, setAppLocale } from './locale';

import messagesFileSource from './messages?raw';
import menuGroupsFileSource from '../features/ui/menuGroups?raw';
import screenAndSessionFileSource from '../features/ui/menuGroupsScreenAndSession?raw';
// THE CENSUS: every pinned line count this tree asserts, including the `grew` / `grewHere` tables below,
// reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../test/census';

// GROUP C of `R8.3` (2026-11-07): the fourteen files this tranche moved strings out of. A `?raw` read proves a
// move as a COUNT over source text (the `src/api/client.test.ts` pattern) -- the rule every import group below follows.
import newNodeDialogSource from '../features/node/NewNodeDialog.vue?raw';
import renameNodeDialogSource from '../features/node/RenameNodeDialog.vue?raw';
import deleteNodeDialogSource from '../features/node/DeleteNodeDialog.vue?raw';
import moveFolderDialogSource from '../features/move/MoveFolderDialog.vue?raw';
import newNoteDialogSource from '../features/note/NewNoteDialog.vue?raw';
import renameNoteDialogSource from '../features/note/RenameNoteDialog.vue?raw';
import deleteNoteDialogSource from '../features/note/DeleteNoteDialog.vue?raw';
import moveNoteDialogSource from '../features/note/MoveNoteDialog.vue?raw';
import noteConfirmHandlersSource from '../features/note/useNoteConfirmHandlers?raw';
import newNodeOpenerSource from '../features/node/useNewNodeDialog?raw';
import nodeRenameAndDeleteSource from '../features/node/useNodeRenameAndDeleteDialogs?raw';
import noteRenameAndMoveSource from '../features/note/useNoteRenameAndMoveDialogs?raw';
import moveFolderOpenerSource from '../features/move/useMoveFolderDialog?raw';
import unsavedGuardSource from '../features/note/useUnsavedChangesGuard?raw';

// `R8.3` THE REST OF THE DIALOGS (2026-11-07, the owner's word "The dialogs are not done, do it"): the eight
// dialog components group C did NOT reach; the move is proved as a COUNT over source text, same as above.
import aboutDialogSource from '../components/AboutDialog.vue?raw';
import propertiesDialogSource from '../components/PropertiesDialog.vue?raw';
import networkErrorDialogSource from '../components/NetworkErrorDialog.vue?raw';
import notAuthorizedDialogSource from '../components/NotAuthorizedDialog.vue?raw';
import restoreRefusalDialogSource from '../components/RestoreRefusalDialog.vue?raw';
import attachmentDialogSource from '../features/attachments/AttachmentDialog.vue?raw';
import historyDialogSource from '../features/history/HistoryDialog.vue?raw';
import historyDiffPaneSource from '../features/history/HistoryDiffPane.vue?raw';

// `R8.3` THE HISTORY TRANCHE (2026-11-07, the owner's report "History dialog is not fully translated" and his
// word "Yeah do the remaining stuff"): the eight files both halves of that dialog are made of; read the same way.
import historyPanelColumnsSource from '../features/history/historyPanelColumns?raw';
import folderPanelSource from '../features/history/useFolderHistoryPanel?raw';
import historyPanelSource from '../features/history/useHistoryPanel?raw';
import activeWordsSource from '../features/history/historyActiveWords?raw';
import historyDiffUseSource from '../features/history/useHistoryDiff?raw';
import historyPreviewSource from '../features/history/useHistoryPreview?raw';
import changeLabelsSource from '../features/changeAttribution/changeLabels?raw';

// `R8.3` THE HELP PAGE (2026-11-07, the owner's word "Add the translation for the Help/Documentation"): the page
// the census named F "RULED OUT (documentation)"; read the same way.
import helpPageSource from '../views/HelpPage.vue?raw';

// `R8.3` GROUP D (2026-11-07, the owner's report "recheck the attachment dialogs too" and his word "Run the group
// D"): the four files that build the attachment surface and the editor's own words; read the same way.
import attachmentsUseSource from '../features/attachments/useAttachments?raw';
import markdownEditorMoveSource from '../features/editor/useMarkdownEditor?raw';
/* RE-POINTED 2026-12-21 (THE EDITOR SPLIT, the owner's ordered redesign at the 500-line census line): the editor
   feature is three files now -- `noteSave.ts` carries the save half's five asks and `editorTransfer.ts` the
   transfer's two, while the composable keeps the mount's one. Every per-file ask count below follows them; the
   TOTALS this file owns are unmoved. */
import editorTransferMoveSource from '../features/editor/editorTransfer?raw';
import noteSaveMoveSource from '../features/editor/noteSave?raw';
import noteReadOnlyMoveSource from '../features/editor/noteReadOnly?raw';
import vditorConfigMoveSource from '../features/editor/vditorConfig?raw';
/* RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): the build and the three
   rebuild routes left `useMarkdownEditor.ts` for `editorBuild.ts`, and the two insert hooks and the refusal both
   call for `editorInsertHooks.ts`; NEITHER asks this dictionary -- the mount's one ask stays with the composable
   and the table below counts the two new files at 0, the editor feature's 8 asks unmoved. */
import editorBuildMoveSource from '../features/editor/editorBuild?raw';
import editorInsertHooksMoveSource from '../features/editor/editorInsertHooks?raw';
/* RE-POINTED 2026-12-22 (the third split of the feature, the 250-line aim pass): `vditorConfig.ts` split into the
   bars (`editorToolbar.ts`), the pieces every bar is built from (`editorToolbarEntries.ts`) and the upload hooks
   (`editorUpload.ts`); the three tips moved to the entries file and the two Notify copies to the upload file, and
   the table below counts them there and the file that keeps the container / theme mappings at 0 -- the editor
   feature's asks unmoved, read across the files that hold them now. */
import editorToolbarMoveSource from '../features/editor/editorToolbar?raw';
import editorToolbarEntriesMoveSource from '../features/editor/editorToolbarEntries?raw';
import editorUploadMoveSource from '../features/editor/editorUpload?raw';

// `R8.3` GROUP B (2026-11-07, the owner's report "The buttons/checkboxes in the Tree node and list of notes are
// not done" and his word "Do the whole thing"): the six files this tranche moved screen copy out of; same way.
import treePanelMoveSource from '../components/TreePanel.vue?raw';
import notesPanelMoveSource from '../components/NotesPanel.vue?raw';
import browseModelMoveSource from '../features/browse/useBrowseModel?raw';
import clearedSelectionMoveSource from '../features/trash/clearedSelection?raw';
import trashLabelsMoveSource from '../features/trash/trashLabels?raw';
import layoutPanelsMoveSource from '../features/navigation/useLayoutPanels?raw';

// `R8.3` GROUP A (2026-11-07, the owner's report "There is still a 'Search notes...' place holder that is not
// translated for french" and his letter "B", naming the whole of group A): the six files this tranche moved
// screen copy out of; read the same way.
import homeViewSource from '../views/Home.vue?raw';
import notFoundPageSource from '../views/NotFoundPage.vue?raw';
import browseChromeSource from '../components/BrowseChrome.vue?raw';
import searchBarSource from '../components/SearchBar.vue?raw';
import desktopLayoutSource from '../components/DesktopLayout.vue?raw';
import mobileLayoutSource from '../components/MobileLayout.vue?raw';

// `R8.3` GROUP E (2026-11-07, the owner naming the last whole group of this row's string job, on the one
// recommendation put in chat at that stop): the four files this tranche asked the dictionary in, plus the FIFTH
// file the census counted and this act left unkeyed on purpose -- `src/api/permissionRefusal.ts`, asked ZERO
// times and pinned as ZERO below; read the same way.
import markdownExportMoveSource from '../features/export/markdownExport?raw';
import treeZipExportMoveSource from '../features/export/treeZipExport?raw';
import trashPanelMoveSource from '../features/trash/useTrashPanel?raw';
import markingReReadMoveSource from '../features/trash/useReReadAfterMarking?raw';
import permissionRefusalMoveSource from '../api/permissionRefusal?raw';

// `R8.3` THE TWELVE SENTENCES CENSUS #4 READ AND CENSUS #3 COULD NOT (2026-11-07, the owner's word "Finish all
// the sentences remaining"): the eight files that hand a failure to `NetworkErrorDialog`, plus the `Notify`
// toast beside one of them; read the same way.
import browseTreeWiringMoveSource from '../features/browse/useBrowseTreeWiring?raw';
import restoreRecordMoveSource from '../features/history/useRestoreRecord?raw';
import versionRestoreMoveSource from '../features/history/useVersionRestore?raw';

/**
 * P8 ROW `R8.3` STAGE B (2026-11-07, `docs/P8-PLAN.md` section 20, the owner's word "Implement the messages and
 * add a language menu entry in the frontend so I can change it easily"): THE DICTIONARY, pinned as data.
 *
 * WHY THIS FILE EXISTS. One ruling made it necessary: the owner's answer to section 20's first question was
 * "(b) -- key by identifier", because 111 of this app's 276 user-visible strings are quoted VERBATIM inside
 * test files. The pins are three kinds. THE TABLE: every key answers every language the dictionary holds, the
 * key count is a number and not a feeling, and the French side is real text with its accents (allowed since
 * section 19). THE KEYS: identifiers of a fixed shape -- a key that is a sentence is ruling (a) wearing a hat.
 * THE MOVE ITSELF: each tranche's files no longer hold a `label:` or a `tooltip:` literal -- counted over
 * source text, never asserted from a diff, which is the claim a reader otherwise has to take on trust.
 *
 * WHAT THIS FILE DOES NOT PIN: any wording a user has not been shown; what sits outside the dictionary is
 * named in `./messages.ts`'s own header. Nothing here fetches, navigates, signs in, runs SQL or touches a
 * browser; the harness has no `localStorage`, so the setter writes go to a fake handle, exactly as
 * `./locale.test.ts` does it. Two rulings of leaving-out are pinned rather than silent: `views/HelpPage.vue`
 * was ruled documentation, then translated on the owner's word "Add the translation for the
 * Help/Documentation" (2026-11-07) -- pinned in ENGLISH AND FRENCH, all 46 rows, the move as counts (48 asks,
 * the old spellings at ZERO, 12 tokens deliberately still markup); and `api/permissionRefusal.ts` closed as
 * STAGE E rather than keyed -- pinned with its reason at the end of this file.
 *
 * LANGUAGE ACTS, one per owner word, each adding VALUES only -- no row renamed, reworded, deleted or
 * reordered; at each stop every old row was read for every earlier language's value and 0 of them moved, words
 * byte for byte (only LINE BREAKS moved; the file-size row of `./messages.ts` carries each such count). GERMAN
 * 2026-11-07, 252 became 258. SPANISH 2026-11-07, 281 became 283. PORTUGUESE 2026-11-08, 283 became 285.
 * CHINESE 2026-11-08, 285 became 287. RUSSIAN 2026-11-08, 287 became 289. JAPANESE 2026-11-08, 289 became
 * 291. KOREAN 2026-11-08, 291 became 293 -- the FOURTH and LAST of the four languages he named in order
 * (zh-CN, then ru, then ja, then ko). The three-language order was ruled "yes, one at a time in the given
 * order" (portuguese, spanish, italian); spanish landed first. Every word of the newer languages in
 * `./messages.ts` is this hand's choice, the owner's to change -- no fetch, no translator, no dependency. The
 * locale spellings are the disk's, not a preference (pt-BR, zh-CN, plain ru, plain ja, ko-KR): each measured
 * reason is written in its own language row, each refused spelling pinned in `src/i18n/locale.test.ts`. The
 * mirror holds 12 language files and NONE of them is italian; italian stays UNRULED, the owner's to start.
 */

const fakeStorage = (initial: string | null = null) => {
  const writes: string[] = [];
  return { writes, read: () => initial, write: (value: string) => writes.push(value) };
};

/** Ask a question of the dictionary in one language, and leave the application where it found it. Every row of
 *  this file that moves the locale puts it back, so no row depends on the order its file happens to run in.
 *  RE-POINTED 2026-11-08 in four acts (`R8.3`, CHINESE "Yes for languages the limit does not make sense. Ok
 *  start the job" -- the list gains `zh-CN`; RUSSIAN "Ok zh-CN done, now start the next item" -- plain `ru`;
 *  JAPANESE "ru done, start ja" -- plain `ja`; KOREAN "close ja, start next item" -- `ko-KR`, spelled as
 *  `./locale.ts` spells it and NOT as a row's own `ko` field is spelled (the two differ, the way `pt-BR` and
 *  `pt` do)). WHY THE LIST MUST GROW WITH `AppLocale`: a language that is in `AppLocale` and not in THIS list
 *  cannot be asked of the dictionary at all -- `vue-tsc` refuses the call before any test runs. That wall
 *  stopped the Chinese act's first gate run (`frontend:typecheck=2` on two lines of this file, in
 *  `20261108-100215` and `20261108-103647`), so the `ja` act moved it BEFORE its own gate run instead. */
const inLocale = (
  locale: 'en' | 'fr' | 'de' | 'es' | 'pt-BR' | 'zh-CN' | 'ru' | 'ja' | 'ko-KR',
  ask: () => string,
): string => {
  const storage = fakeStorage();
  setAppLocale(locale, storage);
  try {
    return ask();
  } finally {
    setAppLocale('en', storage);
  }
};

describe('src/i18n/messages.ts (P8 row R8.3 stage B, dictionary keyed by identifier per ruling "(b)")', () => {
  const count = (source: string, needle: string) => source.split(needle).length - 1;
  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

  it('the dictionary holds 252 keys (MEASURED 2026-11-07) (RE-POINTED THE SAME DAY BY `R8.3` GERMAN: 252 became 258) (RE-POINTED A SECOND TIME THE SAME DAY BY `R8.3` GROUP E: 258 became 265) (RE-POINTED A THIRD TIME IN THE SAME DAY BY `R8.3` GROUP D LEFTOVER SENTENCE: 266 became 268) (AND A FOURTH TIME THE SAME DAY BY `R8.3` SPANISH: 281 became 283 -- TWO new rows, the new language entry itself), and every one of them answers BOTH languages (and, from this act on, ALL THREE; and, from the SPANISH act on, ALL FOUR; and, from the PORTUGUESE act on, FIVE; AND, FROM THE CHINESE ACT ON, SIX)', () => {
    // RE-POINTED 2026-11-07 (`R8.3`, the rest of the dialogs -- the owner's word "The dialogs are not done, do
    // it"): 97 became 132 -- 35 rows in four families: the rows SIX dialogs share (the `Close` / `Restore` /
    // `Diff` / `Insert` / `Log out` / `History` / `Name` / `Yes` / `No` buttons and the `Not authorized`
    // heading), the Properties heading and six line labels, the two `NetworkError` headlines with their label,
    // and the `About`, `Attachments`, `Restore refused` and diff-pane strings. 97 stands as the previous measure.
    // RE-POINTED A THIRD TIME in the same day (`R8.3`, the help page -- "Add the translation for the
    // Help/Documentation"): 132 became 178 -- 46 rows for `views/HelpPage.vue`; 17 `.label` and 29 `.copy`
    // fragments, because that page's sentences are BROKEN by the `<code>` tokens they carry.
    // RE-POINTED A FOURTH TIME in the same day (`R8.3`, the history tranche -- "History dialog is not fully
    // translated" / "Yeah do the remaining stuff"): 178 became 215 -- 37 NEW rows for BOTH halves of
    // `HistoryDialog.vue`, 8 `.label` and 29 `.copy` (the monospaced folder-pane labels carry their padding
    // inside the row: the block's column is the label's own width in either language). Three column headers
    // REUSE rows (`common.name.label`, `common.button.restore.label`, `common.button.diff.label`).
    // RE-POINTED A FIFTH TIME in the same day (`R8.3` GROUP D -- "recheck the attachment dialogs too" / "Run the
    // group D"): 215 became 227 -- 12 NEW rows; TWO asks REUSE rows (`history.table.createdDate.label`,
    // `history.preview.loading.copy`), so 12 counts NEW keys and not asks; the group D row pins both numbers side by side.
    // RE-POINTED A SIXTH TIME in the same day (`R8.3` GROUP B -- "The buttons/checkboxes in the Tree node and
    // list of notes are not done" / "Do the whole thing"): 227 became 241 -- 14 NEW rows; FOUR asks REUSE rows
    // (`common.history.label`, `menu.node.history.tip`, `common.title.label`, `common.state.deleted.label`), so
    // 14 counts NEW keys and 18 is the rows the group B row pins.
    // RE-POINTED A SEVENTH TIME in the same day (`R8.3` GROUP A -- the "'Search notes...'" placeholder report,
    // and his letter "B" naming the WHOLE of group A): 241 became 252 -- 11 NEW rows; TWO of 15 asks REUSE rows
    // (`help.button.login.label`, `menu.group.help.label`); 13 is the rows the group A row pins.
    /* RE-POINTED A SEVENTH TIME in the same day (`R8.3` GROUP E -- the owner naming the LAST WHOLE GROUP of
       this row's string job): 258 became 265 -- 7 NEW rows, NO reused row: the three export refusals and the
       four trash re-read sentences. SEVEN of the eight group E census units moved; the eighth, 'Not authorized'
       in `api/permissionRefusal.ts`, closes as STAGE E rather than keyed -- that constant is the value a
       backend answer is COMPARED against, so keying it would make the 403 gate answer false in French and
       German. The row at the end of this file pins that decision with its reason. */
    /* RE-POINTED A NINTH TIME in the same day (`R8.3`, THE LANGUAGE SUBMENU -- the owner's word "Ok do it"):
       265 became 266 -- ONE new `.tip` row, `menu.view.languageSubmenu.tip`. THE PARENT'S LABEL IS NOT A NEW
       ROW: it is the committed `menu.view.language.label` re-ASKED, and the two rows the STAGE C toggle left
       behind stay exactly as written -- one asked again now, the other by nothing, neither renamed nor deleted. */
    /* RE-POINTED 2026-11-07 (`R8.3`, GROUP D's LEFTOVER SENTENCE -- the owner's word "Yes all of it"): 266
       became 268 -- the pair `dialog.networkError.urlStart.copy` and `dialog.networkError.errorWord.copy`: the
       first act of this row to add rows without adding a surface, and the six places that used to spell them now ask. */
    /* RE-POINTED A SECOND TIME in the same day (`R8.3`, THE TWELVE SENTENCES CENSUS #3 COULD NOT READ -- the
       owner's word "Finish all the sentences remaining"): 268 became 281 -- THIRTEEN rows for TWELVE sentences,
       the extra one because the browse file's `URL = ..., error = ...` interpolates TWO values and is cut in
       two. Twelve are `.copy` rows of the `dialog.networkError.*` family -- every one a failure this application
       shows in that one dialog; the thirteenth is `browse.tree.loadFailed.copy`, the one `Notify` toast. */
    /* RE-POINTED THE SAME DAY A FOURTH TIME (`R8.3`, SPANISH -- the ruling "yes, one at a time in the given
       order"): 281 became 283 -- the TWO new keys are the fourth language's own menu entry
       (`menu.view.langSpanish.label` / `.tip`). NO row of the 281 gained or lost a key: every one gained a
       FOURTH VALUE and nothing else, proved row by row by the rows pinned below. The label is spelled 'Español'
       in ALL FOUR locales -- the decision `langEnglish` / `.langFrench` / `.langGerman` carry: a language names itself. */
    /* RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE -- the owner's word "ok now let's do the Portuguese"): 283
       became 285 -- `menu.view.langPortuguese.label` / `.tip`, again a language's own entry, no other row's
       value moved. THE PORTUGUESE IS pt-BR for a disk reason, not a preference: the mirror
       `public/vditor/dist/js/i18n/` holds `pt_BR.js` and no `pt_PT.js`, and Quasar's own pack is `pt-BR.js` --
       Brazilian is the only Portuguese both frameworks own. */
    /* RE-POINTED 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does not make
       sense. Ok start the job", on the order named at this stop: zh-CN, then ru, then ja, then ko): 285 became
       287 -- `menu.view.langChinese.label` / `.tip`. Measured: all 285 old rows read for their five values, 0
       moved, only line breaks (the file-size row below carries that count). THE CHINESE IS zh-CN for the same
       disk reason as pt-BR: `node_modules/quasar/lang/zh-CN.js` answers `isoName: 'zh-CN'`, the mirror holds
       `zh_CN.js`, Quasar ships no plain `zh.js`, and `zh-TW` is not opened in this act. */
    /* RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item"): 287
       became 289 -- `menu.view.langRussian.label` / `.tip`; measured again, 0 of the 287 old rows moved. THE
       RUSSIAN IS plain `ru`: Quasar ships `ru.js` (`isoName: 'ru'`) and no `ru-RU.js`, while the mirror's only
       Russian file is `ru_RU.js` -- the one locale of the seven whose two halves spell the language differently. */
    /* RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 289 became 291 --
       `menu.view.langJapanese.label` / `.tip`; measured again, 0 of the 289 old rows moved, only line breaks
       (of the 289 rows, 12 used to sit on ONE line, 4 still do -- the file-size row carries that). THE JAPANESE
       IS plain `ja`: Quasar ships `ja.js` and no `ja-JP.js`; the mirror's only Japanese file is `ja_JP.js` --
       the second locale, after plain `ru`, whose halves spell the language differently. */
    /* RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item", ko
       being the FOURTH and LAST of the four named): 291 became 293 -- `menu.view.langKorean.label` / `.tip`;
       measured again, 0 of the 291 old rows moved; only line breaks (4 rows sat on ONE line before, 1 --
       `common.yes.label` -- still does; the file-size row carries that). THE KOREAN IS `ko-KR`: Quasar ships
       `ko-KR.js` (`isoName: 'ko-KR'`) and NO plain `ko.js` among the 74 `.js` packs there, and the mirror's only
       Korean file is `ko_KR.js` -- the THIRD locale whose BOTH halves carry a region (beside `pt-BR` and
       `zh-CN`), and the third whose app-side spelling and row-field spelling differ (`ko-KR` outside, `ko` inside). */
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 293 -> 298, FIVE keys and
       none leaving: the two `tags.picker.*`, the two `tags.attach.*` (`.noSelection` asked TWICE -- the control's
       own hint and the pick-less notice) and `tags.refusal.copy` (the FALLBACK only: a cap or a clash refusal
       prints the backend's own `detail`, untranslated in every locale). All five are `.copy`, so the `.label` /
       `.tip` counts under this one are untouched. Re-taken from the run, not from the plan. */
    /* RE-POINTED THE SAME DAY BY THE TAG MANAGER ACT (`P8` working session 35, the owner's report "There is
       nothing to edit a tag, or set the colors of tag", then his word on this hand's proposal, verbatim "ok
       implement it"): 298 -> 306, EIGHT `tags.manage.*` keys, none leaving, all `.copy`: `.label` stays 130 and
       `.tip` stays 45, and the `.copy` count under GROUP C carries the move. WHAT DID NOT JOIN is a ruling, not
       an omission: NO row for any of the eight colour PAIRS -- docs/P8-PLAN.md section 40's "A swatch carries no
       word, so a day/night pair costs 0 rows", honoured by `src/components/TagManageDialog.vue`, which names a
       swatch with the pair's two stored spellings (data the backend wrote); and NO Close row -- the dialog asks
       `common.button.close.label`, the row six other dialogs ask. The dictionary file grew by 115 lines and the
       file-size row below carries that number from the run. */
    /* RE-POINTED 2026-12-19 (the transfer toolbar-button act -- the owner ordered a small editor-toolbar button
       so the editor -> assistant transfer can be checked visibly): 307 became 310 -- THREE new rows of
       `./messages/editorWords.ts`: `editor.toolbar.transfer.tip` and the two `Notify` answers fired on a click
       (`editor.transfer.sent.copy`, `editor.transfer.empty.copy`). 0 non-test source FILE joined the tree at
       this stop, which is why the sweep count in the split test below stood at its pinned 206 UNMOVED.
       Re-taken from the run. */
    expect(MESSAGE_KEYS.length).toBe(310);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags, docs/P8-PLAN.md section 63; the owner's
       words, verbatim: "1 Yes 2 one new word row 3 Restore yes, using the revision scheme too, uniform
       technique" -- "2 one new word row" IS this act's whole dictionary budget, and it was honoured exactly:
       ONE new key, `tags.manage.showDeleted.tip`. 306 -> 307, and the eight rows `TagManageDialog.vue` already
       asked keep their keys -- including `tags.manage.markInactive.copy`, whose KEY stands and whose NINE VALUES
       moved to "Delete" on his word "Let's use the same terminology 'inactive' is 'deleted' so we don't change
       it". A re-worded value moves no key count, which is the accounting this row exists to make. Re-taken from the run. */
    const bothSides = MESSAGE_KEYS.map((key) => ({
      key,
      en: inLocale('en', () => msg(key)),
      fr: inLocale('fr', () => msg(key)),
      de: inLocale('de', () => msg(key)),
      es: inLocale('es', () => msg(key)),
      pt: inLocale('pt-BR', () => msg(key)),
      // RE-POINTED 2026-11-08 (`R8.3`, CHINESE): a SIXTH read and a SIXTH assertion, same claim -- `zh-CN`, spelled as
      // `AppLocale` spells it (the key `APP_LOCALE_PACKS` and `APP_LOCALE_NAMES` in `./locale.ts` answer).
      zh: inLocale('zh-CN', () => msg(key)),
      // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item"): a SEVENTH
      // read, same claim -- plain `ru`, which is what `./locale.ts` answers, and NOT the `ru` a row's own field is
      // spelled as (they are the same string here).
      ru: inLocale('ru', () => msg(key)),
      // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): an EIGHTH read, same
      // claim -- plain `ja`, and NOT the `ja` a row's own field is spelled as (the same string here).
      ja: inLocale('ja', () => msg(key)),
      // RE-POINTED 2026-11-08 (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): a NINTH read, same
      // claim -- `ko-KR`, which is what `./locale.ts` answers, and NOT the `ko` a row's own field is spelled as
      // (the third pair of names that differ, after `pt-BR` / `pt` and `zh-CN` / `zh`).
      ko: inLocale('ko-KR', () => msg(key)),
    }));
    for (const row of bothSides) {
      expect(row.en.length, row.key).toBeGreaterThan(0);
      expect(row.fr.length, row.key).toBeGreaterThan(0);
      expect(row.de.length, row.key).toBeGreaterThan(0);
      expect(row.es.length, row.key).toBeGreaterThan(0);
      expect(row.pt.length, row.key).toBeGreaterThan(0);
      expect(row.zh.length, row.key).toBeGreaterThan(0);
      expect(row.ru.length, row.key).toBeGreaterThan(0);
      // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE): the eighth read -- a row that answers seven locales and not eight
      // is the same kind of bug.
      expect(row.ja.length, row.key).toBeGreaterThan(0);
      // RE-POINTED 2026-11-08 (`R8.3`, KOREAN): the ninth read, same claim. THE NET SAYS WHAT IT ANSWERS HERE: this
      // read is the one that would have caught the `pt-BR` lookup fault the row under this one records (a `ko-KR`
      // press reads the row field spelled `ko` through `MESSAGE_LOCALE_FIELDS`); every one of the 293 rows answers
      // all nine, so the net still fires on nothing.
      expect(row.ko.length, row.key).toBeGreaterThan(0);
    }
    /* A HARDER READ THAN THE `length > 0` ASSERTIONS ABOVE, ADDED 2026-11-08 (`R8.3`, PORTUGUESE), and its reason
       is written in `./messages.ts` rather than glossed over here: with `locale === 'pt-BR'`, `row[locale]` answered
       `undefined` and the `??` net handed ENGLISH back -- a non-empty English word passes every assertion above, so
       "every key answers the fifth language" was a claim those assertions could not fail; this file ran green for
       three languages on a lookup that had no Portuguese field to read. THE NUMBER IS THE POINT: 285 rows, 276 of
       them answered in Portuguese, and 9 answered with the SAME WORD English uses -- the five language labels (a
       language names itself, in `pt-BR` too), and `Diff`, `Editor`, `URL = ` and this application's own name, which
       Portuguese borrows. If the lookup ever falls back again, 285 answers this list and this row says so. */
    const sameAsEnglish = bothSides.filter((row) => row.pt === row.en).map((row) => row.key);
    // RE-POINTED 2026-11-08 (`R8.3`, CHINESE): 9 became 10 -- `menu.view.langChinese.label` joins, the SIXTH
    // language label, spelled 中文 in every locale including English: a language names ITSELF. Nothing Portuguese moved.
    // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN): 10 became 11 -- `menu.view.langRussian.label`, 'Русский' in every locale.
    // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 11 became 12 --
    // `menu.view.langJapanese.label` (日本語); the twelfth name is a NEW row's value, not an old row's change.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 12
    // became 13 -- `menu.view.langKorean.label` (한국어); nothing Portuguese moved, the 291 rows keep their values.
    expect(sameAsEnglish.length).toBe(13);
    expect(sameAsEnglish).toEqual([
      'menu.view.langEnglish.label',
      'menu.view.langFrench.label',
      'menu.view.langGerman.label',
      'menu.view.langSpanish.label',
      // RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): the FIFTH language label, in the order the dictionary holds it.
      'menu.view.langPortuguese.label',
      // RE-POINTED THE SAME DAY (`R8.3`, CHINESE): the SIXTH language label -- 中文, spelled in its own language in every locale.
      'menu.view.langChinese.label',
      // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN): the SEVENTH -- 'Русский', spelled in its own language like the six above it.
      'menu.view.langRussian.label',
      // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE): the EIGHTH -- 日本語, spelled in its own language like the seven above it.
      'menu.view.langJapanese.label',
      // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN): the NINTH -- 한국어, spelled in its own language like the eight above it.
      'menu.view.langKorean.label',
      // RE-POINTED 2026-11-10 (`ASK 124` ANSWERED "A", THE `src/i18n/messages.ts` SPLIT): THE ORDER of this list
      // moved, and the reason is said rather than smoothed. The list is "the order the dictionary holds it", and
      // the composer assembles the table module by module, so every `common.*` row now answers after every
      // `dialog.*` row -- `common.button.diff.label` therefore sits where the composed table holds it. THE 13
      // NAMES DID NOT MOVE and no key joined or left (307 rows stand on both sides of the cut; the `toBe(13)`
      // above stands). `docs/P8-PLAN.md` section 95 read "no test pins the ORDER of `MESSAGE_KEYS`" -- that read
      // was WRONG: this `toEqual` over a list mapped off `MESSAGE_KEYS` is the ONE place in this file where the
      // order is pinned. Named here, in new text, rather than left in a diff.
      'dialog.networkError.urlEqual.copy',
      'common.button.diff.label',
      'layout.mode.editor.label',
      'chrome.brand.label',
    ]);
    /* ADDED 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does not make sense. Ok
       start the job"). THE SAME KIND OF READ, for the sixth language: 287 rows, 278 answered in Chinese, and 9
       with the SAME WORD English uses -- the SIX language labels, `URL = `, `AI` (the layout chip this
       application borrows where English writes it) and this application's own NAME, 'NoteNode'. THE NUMBER IS THE
       POINT for the standing reason: a `??` fallback hands back English and passes every `length > 0` assertion,
       so the only claim that can fail is this one. A Chinese census has one more thing to say: 282 of the 287
       rows answer Chinese with a character OUTSIDE plain ASCII, and the FIVE that do not are named below. */
    const chineseSameAsEnglish = bothSides.filter((row) => row.zh === row.en).map((row) => row.key);
    // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN): 9 became 10 -- `menu.view.langRussian.label` joins for the same
    // reason it joins the Portuguese list: the label of the seventh language is 'Русский' in EVERY locale, the
    // Chinese ones included, because a language names itself.
    // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 10 became 11 --
    // `menu.view.langJapanese.label` joins (日本語 in EVERY locale, Chinese included).
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 11
    // became 12 -- `menu.view.langKorean.label` joins (한국어 in EVERY locale, Chinese included).
    expect(chineseSameAsEnglish.length).toBe(12);
    expect(chineseSameAsEnglish).toEqual([
      'menu.view.langEnglish.label',
      'menu.view.langFrench.label',
      'menu.view.langGerman.label',
      'menu.view.langSpanish.label',
      'menu.view.langPortuguese.label',
      // RE-POINTED 2026-11-08 (`R8.3`, CHINESE): the SIXTH label of the six, 中文 in every locale -- the same decision the five above it carry.
      'menu.view.langChinese.label',
      // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN): the SEVENTH label of the seven, 'Русский' in Chinese as it is in English.
      'menu.view.langRussian.label',
      // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE): the EIGHTH label of the eight, 日本語 in Chinese as it is in English.
      'menu.view.langJapanese.label',
      // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN): the NINTH label of the nine, 한국어 in Chinese as it is
      // in English -- the same ruling the eight above it carry.
      'menu.view.langKorean.label',
      'dialog.networkError.urlEqual.copy',
      // RE-POINTED THE SAME DAY (`R8.3`, CHINESE): `layout.mode.assistant.label` joins this list for Chinese and NOT
      // for Portuguese -- Portuguese writes 'IA', Chinese borrows the letters as English writes them, the same
      // borrowing `chrome.brand.label` shows. `layout.mode.editor.label` sits in the Portuguese list and NOT in
      // this one: Chinese writes it 编辑器.
      'layout.mode.assistant.label',
      'chrome.brand.label',
    ]);
    /* ADDED 2026-11-08 (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item"). THE SAME
       KIND OF READ AGAIN, for the seventh language: 289 rows, 279 answered in Russian, and 10 with the SAME WORD
       English uses -- the SEVEN language labels, `URL = `, `AI` and this application's own NAME; the ten names are
       the ten of the Chinese list above it, unchanged. A `??` fallback would hand back English and pass every
       `length > 0` assertion, so this number is the one that can fail. */
    const russianSameAsEnglish = bothSides.filter((row) => row.ru === row.en).map((row) => row.key);
    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 10 became 11 --
    // `menu.view.langJapanese.label` joins (`ja` answers it 日本語 exactly as `ru` does), so the Russian and Chinese
    // lists are still the SAME eleven names. Nothing Russian moved: the 289 rows keep the Russian value each was given.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 11
    // became 12 -- `menu.view.langKorean.label` joins (한국어 in Russian as in Chinese and English), so the Chinese,
    // Russian and Japanese lists below are still the SAME twelve names. Nothing Russian moved.
    expect(russianSameAsEnglish.length).toBe(12);
    expect(russianSameAsEnglish).toEqual(chineseSameAsEnglish);

    // THE SAME READ FOR THE EIGHTH LANGUAGE, ADDED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start
    // ja"): 291 rows, 11 of them answered in Japanese with the SAME WORD English uses -- the eight language labels
    // plus the three borrowings `URL = `, `AI` and the application's own name; the eleven names are the eleven of
    // the Chinese and Russian lists above, unchanged. THE NUMBER IS THE POINT for the standing reason: a `??`
    // fallback hands back English and passes every `length > 0` assertion.
    const japaneseSameAsEnglish = bothSides.filter((row) => row.ja === row.en).map((row) => row.key);

    expect(japaneseSameAsEnglish.length).toBe(12);
    expect(japaneseSameAsEnglish).toEqual(chineseSameAsEnglish);
    /* THE SAME READ FOR THE NINTH LANGUAGE, ADDED 2026-11-08 (`R8.3`, KOREAN -- the owner's word "close ja, start
       next item", on the order he named: zh-CN, then ru, then ja, then ko). 293 rows, 12 answered in Korean with
       the SAME WORD English uses -- the NINE language labels plus `URL = `, `AI` and the application's own name.
       The twelve names are the twelve of the Chinese, Russian and Japanese lists above, unchanged -- which is the
       finding worth writing down: `layout.mode.editor.label` ('Editor') sits in the PORTUGUESE list and not in
       these four, because Korean writes it 편집기 like Chinese writes it 编辑器 and Japanese writes it エディター.
       THE NUMBER IS THE POINT for the standing reason: a `??` fallback hands back English and passes every
       `length > 0` assertion. */
    const koreanSameAsEnglish = bothSides.filter((row) => row.ko === row.en).map((row) => row.key);
    expect(koreanSameAsEnglish.length).toBe(12);
    expect(koreanSameAsEnglish).toEqual(chineseSameAsEnglish);
    // Three keys are the SAME word in both languages, and they are named rather than let pass silently: a French
    // reader writes "Note", "Session" and "Documentation" exactly as this application writes them. A same-word key
    // is a decision this file states out loud, not a translation that failed to arrive.
    // RE-POINTED 2026-11-07 (`R8.3`, the help page): FOUR now -- `help.table.action.label`, French spells 'Action'
    // the same way. Added beside the three, not folded into them.
    // RE-POINTED AGAIN 2026-11-07 (`R8.3` GROUP D): FIVE now -- `attachment.table.type.label`, French writes 'Type'
    // exactly as this application writes it.
    // RE-POINTED AGAIN 2026-11-07 (`R8.3` GROUP B): SIX now -- `notes.panel.title.label`, French writes 'Notes' as
    // English writes it; 'Tree Nodes' became 'Nœuds de l'arborescence' in the very same commit, so a reader can see
    // the choice was made row by row and not inherited.
    // RE-POINTED AGAIN 2026-11-07 (`R8.3` GROUP A): EIGHT now, both new ones named instead of folded in --
    // `chrome.brand.label` is this application's own NAME ('NoteNode') and `layout.assistant.title.label` is the
    // assistant panel's heading, words French spells as English writes them.
    // RE-POINTED AGAIN 2026-11-07 (`R8.3` GERMAN): ELEVEN now, all three new ones the SAME WORD IN ALL THREE
    // LANGUAGES -- a different kind of decision from the eight above. They are the labels of the three language
    // entries the owner ruled: `menu.view.langEnglish.label` ('English'), `menu.view.langFrench.label`
    // ('Français'), `menu.view.langGerman.label` ('Deutsch'). A language is named in ITSELF here -- a reader who
    // cannot read the language on screen can still read the entry they want -- so these rows deliberately answer
    // every locale with the same word. That is spelled out because the list otherwise looks like three
    // translations that did not arrive.
    // RE-POINTED AGAIN 2026-11-07 (`R8.3`, the twelve sentences of census #4): TWELVE now --
    // `dialog.networkError.urlEqual.copy` ('URL = '), spelled identically in English, French AND German: the label
    // of an address, and an address is spelled the same everywhere.
    // RE-POINTED AGAIN 2026-11-07 (`R8.3`, SPANISH): THIRTEEN now -- `menu.view.langSpanish.label` ('Español'),
    // spelled identically in all four locales; it joins the language labels on the same terms -- the OLDEST ruling
    // in this list (English, Français, Deutsch are here for the same reason).
    // RE-POINTED AGAIN 2026-11-08 (`R8.3`, PORTUGUESE): FOURTEEN now -- `menu.view.langPortuguese.label`
    // ('Português'), identical in all five locales, on the same terms: a language names ITSELF.
    const shared = bothSides.filter((row) => row.en === row.fr).map((row) => row.key);
    expect(shared).toEqual([
      'menu.group.note.label',
      'menu.group.session.label',
      'menu.view.langEnglish.label',
      'menu.view.langFrench.label',
      'menu.view.langGerman.label',
      // RE-POINTED 2026-11-07 (`R8.3`, SPANISH): the THIRTEENTH name, in the order the dictionary holds it.
      'menu.view.langSpanish.label',
      // RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): the FOURTEENTH name, in the order the dictionary holds it.
      'menu.view.langPortuguese.label',
      // RE-POINTED THE SAME DAY (`R8.3`, CHINESE): the FIFTEENTH name. `menu.view.langChinese.label` is 中文 in
      // English AND in French -- a language names itself, the oldest ruling this list carries -- so it joins for
      // the same reason the four labels above it joined, not because a translation failed to arrive.
      'menu.view.langChinese.label',
      // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN): the SIXTEENTH name, `menu.view.langRussian.label` -- 'Русский' in
      // English AND in French, the same ruling the six labels above it carry.
      'menu.view.langRussian.label',
      // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): the SEVENTEENTH name,
      // `menu.view.langJapanese.label` -- 日本語 in English AND in French, the same ruling the seven above it carry.
      'menu.view.langJapanese.label',
      // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): the
      // EIGHTEENTH name, `menu.view.langKorean.label` -- 한국어 in English AND in French, like 中文 and 日本語. This
      // name moves a number `docs/P8-PLAN.md` section 32 said was NOT touched: that section wrote that this
      // en===fr list stays at its SEVENTEEN names, and the read at this stop answers EIGHTEEN. The plan's sentence
      // stands as written and the correction lives here, in NEW text beside the number it corrects; the pin
      // follows the file, not the plan.
      'menu.view.langKorean.label',
      'menu.help.documentation.label',
      'dialog.networkError.urlEqual.copy',
      'help.table.action.label',
      // RE-POINTED 2026-11-10 (`ASK 124` ANSWERED "A", THE `src/i18n/messages.ts` SPLIT): the LAST FOUR names of
      // this list moved ORDER and nothing else. The list is "in the order the dictionary holds it" and the
      // dictionary's order moved with the split: `src/i18n/messages.ts` is now the COMPOSER and assembles the
      // table module by module, so `notes.panel.title.label` and `layout.assistant.title.label` answer before
      // `attachment.table.type.label` and `chrome.brand.label`. THE 18 NAMES STAND and 0 key joined or left; the
      // `shared.length` at 18 is unmoved. `docs/P8-PLAN.md` section 95 read that no test pins the ORDER of
      // `MESSAGE_KEYS` -- that read was WRONG, and this array plus the Portuguese list above are the TWO places
      // the order is pinned. Both named in new text; committed text is not rewritten anywhere else.
      'notes.panel.title.label',
      'layout.assistant.title.label',
      'attachment.table.type.label',
      'chrome.brand.label',
    ]);
  });

  it('a key is an IDENTIFIER of a fixed shape, not the sentence it answers -- the ruling "(b)", pinned by shape', () => {
    // `menu.<area>.<item>.label` / `.tip`, camelCase allowed inside a segment, no spaces, no leading or trailing dot.
    const keyShape = /^[a-z]+(\.[a-zA-Z0-9]+){2,3}$/;
    for (const key of MESSAGE_KEYS) {
      expect(keyShape.test(key), key).toBe(true);
      // RE-POINTED 2026-11-07, THE OWNER'S `R2` RULING OF THIS STOP: `.copy` joins `.label` and `.tip`, because an
      // alert, a refusal, a confirm question and a placeholder are neither a label nor a tooltip. The SHAPE rule
      // above is UNCHANGED -- it already accepts a fourth segment, so `dialog.node.newParent.copy` passes it --
      // and this line was the only re-point the ruling owed.
      expect(key.endsWith('.label') || key.endsWith('.tip') || key.endsWith('.copy'), key).toBe(true);
    }
    // And a reword cannot rename one silently: the key of the day/night pair says Day / Night while the text says
    // what the owner chose for French, which is exactly the property ruling "(b)" was asked for.
    expect(msg('menu.view.dayMode.label')).toBe('Day Mode');
    expect(inLocale('fr', () => msg('menu.view.dayMode.label'))).toBe('Mode jour');
  });

  it('the English side still says what the menu said before this file existed, quoted string by string', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    expect(en('menu.group.node.label')).toBe('Node');
    expect(en('menu.group.edit.label')).toBe('Edit');
    expect(en('menu.group.view.label')).toBe('View');
    expect(en('menu.node.refresh.tip')).toBe('Refresh the Tree Node');
    expect(en('menu.node.exportFolder.tip')).toBe('Save this folder and everything under it as one ZIP file');
    expect(en('menu.note.rename.tip')).toBe('Rename a note (Alt+R/Cmd+R, F2)');
    expect(en('menu.edit.pasteNote.tip')).toBe('Paste a note (Alt+V) - not implemented yet');
    expect(en('menu.view.fontIncrease.label')).toBe('Font Increase');
    expect(en('menu.help.about.tip')).toBe('About the application');
    expect(en('menu.session.logout.tip')).toBe('Sign out of this session');
  });

  it('the French side is French, accents included, and the count of accented rows is pinned (section 19: UTF-8)', () => {
    const accented = MESSAGE_KEYS.filter((key) => {
      const fr = inLocale('fr', () => msg(key));
      return /[^\x00-\x7F]/.test(fr);
    });
    // RE-POINTED 2026-11-07 (`R8.3`, the rest of the dialogs): 47 became 69 -- the 22 new accented rows are the
    // French spellings of the dialog words pinned as text below. The sample rows are UNCHANGED, which is the
    // point: an older row's French did not move because a newer one arrived.
    // RE-POINTED A SECOND TIME in the same day (`R8.3`, the help page): 69 became 98 -- the 29 new accented rows
    // are the French of that page, each pinned as text in the help-page row below.
    // RE-POINTED A THIRD TIME in the same day (`R8.3`, the history tranche): 98 became 118 -- the 20 new accented
    // rows are the French of that dialog, each pinned in the history row below.
    // RE-POINTED A FOURTH TIME in the same day (`R8.3` GROUP D): 118 became 126 -- FOUR of this tranche's 12 rows
    // carry NO accented letter in French (`attachment.table.filename.label`, `attachment.table.type.label`,
    // `editor.toolbar.save.tip`, `editor.save.failed.copy` -- apostrophes only); 126 is read off the key list, not derived from 12.
    // RE-POINTED A FIFTH TIME in the same day (`R8.3` GROUP B): 126 became 135 -- FIVE of the 14 rows carry no
    // accented letter (`notes.panel.title.label`, `trash.cleared.noteGone.copy`, `layout.mode.desktop.label`,
    // `layout.mode.tree.label`, `layout.mode.assistant.label`), and again the number is read off the key list.
    // RE-POINTED A SIXTH TIME in the same day (`R8.3` GROUP A): 135 became 140 -- SIX of the 11 rows carry no
    // accented letter (`home.welcome.title.label`, `page.notFound.image.label`, `chrome.brand.label`,
    // `chrome.toggleAssistant.label`, `search.bar.placeholder.copy`, `layout.assistant.title.label`) -- the
    // toggle word has an apostrophe and no accent, the same case `editor.toolbar.save.tip` shows above.
    // RE-POINTED A SEVENTH TIME in the same day (`R8.3` GERMAN): 140 became 142, both new rows the work of the
    // control ruling -- `menu.view.langFrench.label` ('Français') and `.tip`. GERMAN umlauts are NOT counted
    // here and this pin does not read the German side: this row's claim is that the FRENCH side is French, and
    // the German count has its own row below, where it belongs.
    /* RE-POINTED AN EIGHTH TIME in the same day (`R8.3` GROUP E): 142 became 149 -- ALL SEVEN of this tranche's
       new rows carry an accent, and none of the 142 rows above moved. */
    /* RE-POINTED A NINTH TIME in the same day (`R8.3`, THE SUBMENU), and THIS NUMBER DOES NOT MOVE -- which is a
       fact and not an oversight: the one new French row ('Choisir la langue de l'interface') carries an apostrophe
       and NO accented letter, the same case `search.bar.placeholder.copy` shows above. */
    /* RE-POINTED A TENTH TIME in the same day (`R8.3`, GROUP D's LEFTOVER SENTENCE): 149 became 150 -- the half
       'L'URL était = ' carries `é`, ' erreur = ' carries none, so TWO new rows move this number by ONE. */
    /* RE-POINTED AN ELEVENTH TIME in the same day (`R8.3`, the twelve sentences of census #4): 150 became 159 --
       NINE of the thirteen new rows carry an accented FRENCH value; FOUR carry none (`browse.tree.loadFailed.copy`,
       `dialog.networkError.urlEqual.copy`, `.errorComma.copy`, `.deleteNoteFailedPrefix.copy` -- the
       apostrophe-and-no-accent case again). */
    /* RE-POINTED A TWELFTH TIME in the same day (`R8.3`, SPANISH -- the ruling "yes, one at a time in the given
       order"): 159 became 160 -- of the TWO new rows only 'Español' carries an accented FRENCH value; the tooltip
       "Afficher l'interface en espagnol" carries an apostrophe and NO accent. THE NUMBER IS READ OFF THE KEY
       LIST, as it always has been: 160. A fact this count cannot see, named instead of counted: the Spanish side
       has its OWN accented letters (á, é, í, ó, ú, ñ), pinned as TEXT in the Spanish row below -- this row's
       claim is that the FRENCH side is French. */
    /* RE-POINTED A THIRTEENTH TIME in the same day 2026-11-08 (`R8.3`, PORTUGUESE -- the owner's word "ok now
       let's do the Portuguese"): 160 became 161 -- 'Português' carries `ê`, its tooltip carries none, so TWO new
       rows move this number by ONE -- the same arithmetic as the GROUP D leftover pair above. */
    /* RE-POINTED A FOURTEENTH TIME 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit
       does not make sense. Ok start the job"): 161 became 162 -- the tooltip "Afficher l'interface en chinois"
       carries no accented letter at all, while the LABEL 中文 is itself outside ASCII and this row's pattern
       counts every character outside ASCII. TWO new rows move this number by ONE; measured: all 285 old rows
       read for their French value, 0 moved. */
    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 163 became 164 -- the
    // tooltip "Afficher l'interface en japonais" carries an apostrophe and no accented letter while the LABEL
    // 日本語 is outside plain ASCII: TWO new rows move this number by ONE. Measured: all 289 old rows read for
    // their French value, 0 moved.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 164
    // became 166, and TWO new French values move it by TWO rather than by ONE -- the LABEL 한국어 is outside plain
    // ASCII AND the tooltip "Afficher l'interface en coréen" carries é this time ("japonais" carried none), the
    // case the Chinese row shows and NOT the case the Japanese row shows. Measured against `git show HEAD:` of
    // this file: all 291 old rows, 0 moved, words byte for byte.
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 166 -> 171 -- the FIVE new
       `fr` values are the whole move, all five carrying a character outside plain ASCII (the acute of "etiquette"
       in each). The 166 already counted did not move: a chip adds no dictionary ask to any row already here. Re-taken from the run. */
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 175 became 178 -- all THREE new French rows carry
    // an accented letter (`sélection` / `envoyée` in two of them, `Aucune sélection` in the third). Re-taken from the run.
    expect(accented.length).toBe(178);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 174 -> 175 -- the ONE new accented French value is the new row's own:
       `tags.manage.showDeleted.tip`, whose French is this dictionary's own tag word (`etiquettes`) carrying an
       acute and a circumflex in the verb at the end. THE RE-WORD MOVES NOTHING HERE and that is a measurement
       and not luck: `Marquer comme inactive` was already plain ASCII and `Supprimer` is plain ASCII too, so nine
       re-worded values moved no French count. Re-taken from the run. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT, the owner's word "ok implement it"): 171 -> 174, and
       THREE of the eight new French values move it, not five -- `Gérer les étiquettes`, `Vos étiquettes` and
       `Aucune étiquette pour le moment` carry characters outside plain ASCII, while `Nouveau nom`, `Renommer`,
       `Couleur`, `Aucune couleur` and `Marquer comme inactive` are plain ASCII (`couleur` carries no accent in
       French, and a hand that assumed one would have pinned 176 and failed for its own assumption -- gotcha
       G36's family: a count is only as honest as the pattern that produced it). The 171 already counted did not move. */
    expect(inLocale('fr', () => msg('menu.note.delete.label'))).toBe('Supprimer');
    expect(inLocale('fr', () => msg('menu.note.delete.tip'))).toBe('Supprimer une note (Alt+D/Cmd+D)');
    expect(inLocale('fr', () => msg('menu.node.move.tip'))).toBe('Déplacer un dossier dans un autre dossier');
    expect(inLocale('fr', () => msg('menu.help.about.label'))).toBe('À propos');
    // The switch's own words: the label names the language you are IN, the tooltip names the one a press takes you to.
    expect(inLocale('en', () => msg('menu.view.language.label'))).toBe('Language: English');
    expect(inLocale('en', () => msg('menu.view.language.tip'))).toBe('Switch the interface to French');
    expect(inLocale('fr', () => msg('menu.view.language.label'))).toBe('Langue : français');
    expect(inLocale('fr', () => msg('menu.view.language.tip'))).toBe("Basculer l'interface en anglais");
  });

  it('THE GERMAN SIDE of `R8.3` (2026-11-07, the owner\'s word "Ok now I want you to add the German language"): German pinned AS TEXT, its count pinned AS A NUMBER, and the two rows of the control this act replaced pinned as UNASKED', () => {
    // WHY THIS ROW SITS BESIDE THE FRENCH ONE ABOVE IT AND NOT INSIDE IT: the row above counts the FRENCH side
    // and its claim is about French. German is a new side of the table, so it is counted as itself. And the
    // sentence that belongs said out loud here: EVERY GERMAN WORD IN `src/i18n/messages.ts` IS THIS HAND'S
    // CHOICE, written the way this hand wrote the French, and every one of them is the owner's to change. No
    // German was fetched, no translator was called, and no dependency was installed for it.
    const de = (key: Parameters<typeof msg>[0]) => inLocale('de', () => msg(key));
    // A sample across the surfaces German landed on. Taken from the table, not from this file's own words.
    expect(de('menu.group.node.label')).toBe('Knoten');
    expect(de('menu.view.langGerman.label')).toBe('Deutsch');
    expect(de('menu.view.langGerman.tip')).toBe('Oberfläche auf Deutsch anzeigen');
    expect(de('menu.view.langFrench.label')).toBe('Français');
    expect(de('menu.view.langFrench.tip')).toBe('Oberfläche auf Französisch anzeigen');
    expect(de('dialog.note.deleteAsk.copy')).toBe('Möchten Sie diese Notiz wirklich löschen?');
    expect(de('common.button.cancel.label')).toBe('Abbrechen');
    expect(de('attachment.table.type.label')).toBe('Typ');
    expect(de('tree.panel.title.label')).toBe('Baumknoten');
    expect(de('common.state.deleted.label')).toBe('Gelöscht');
    expect(de('search.bar.placeholder.copy')).toBe('Notizen durchsuchen...');
    expect(de('history.preview.loading.copy')).toBe('# Laden');
    expect(de('layout.mode.assistant.label')).toBe('KI');
    expect(de('page.notFound.image.label')).toBe('Nicht gefunden');
    // The count, read off the key list rather than derived: 92 of the 258 rows answer German with at least one
    // character outside plain ASCII. The pattern is the same one the French row uses, so what it counts is named
    // honestly -- the umlauts and the `ß`, AND the em dashes and the ellipsis the Help page's rows carry in both
    // languages. A row like `attachment.table.type.label` ('Typ') or `layout.mode.assistant.label` ('KI') carries
    // none and is counted in the 258 rather than in this 92.
    const germanAccented = MESSAGE_KEYS.filter((key) => /[^\x00-\x7F]/.test(de(key)));
    /* RE-POINTED A SECOND TIME in the same day (`R8.3` GROUP E): 92 became 96, and the THREE new German rows that
       carry NO umlaut are named rather than hidden -- `export.note.none.copy`, `trash.reread.folderRestore.copy`
       and `trash.reread.noteRestore.copy`. They count in the 265 and not in this 96, exactly as 'Typ' does: the
       number is read off the key list, not derived from 7. */
    /* RE-POINTED A THIRD TIME in the same day (`R8.3`, THE SUBMENU): 96 became 97 -- the one new accented German
       row is the submenu parent's tooltip, 'Sprache der Oberfläche auswählen', carrying `ö` and `ä`. */
    /* RE-POINTED A FOURTH TIME in the same day (`R8.3`, GROUP D's LEFTOVER SENTENCE), and THIS NUMBER DOES NOT
       MOVE: 'URL war = ' and ' Fehler = ' carry no umlaut, the same case `export.note.none.copy` shows above. */
    /* RE-POINTED A FIFTH TIME in the same day (`R8.3`, the twelve sentences of census #4): 97 became 101 -- FOUR of
       the thirteen new German values carry a non-ASCII letter (`für`, `Löschen` twice, `zurückgebracht`); NINE
       answer with plain letters, and the reason is named rather than assumed: 'Ordner' carries no umlaut, so
       `moveFolderFailedPrefix.copy` and `restoreFolderFailedPrefix.copy` count in the 281 and not here. */
    /* RE-POINTED A SIXTH TIME in the same day (`R8.3`, SPANISH): 101 became 103 -- BOTH new accented German
       values belong to the same new entry (`menu.view.langSpanish.label` carrying `ñ`, `.tip` carrying `ö`): the
       Spanish act added no German word to any row already in this dictionary. */
    /* RE-POINTED A SEVENTH TIME in the same day (`R8.3`, PORTUGUESE 2026-11-08): 103 became 105 -- BOTH new
       accented German values belong to the `langPortuguese` entry (`ü`, `ö`); measured, all 283 old rows read for
       their `en`, `fr`, `de`, `es` values, 0 moved. */
    /* RE-POINTED AN EIGHTH TIME 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does
       not make sense. Ok start the job"): 105 became 107 -- both new values belong to the `langChinese` entry
       (中文, which this pattern counts because it is outside plain ASCII, exactly as it counts the em dashes the
       Help page's rows carry; and 'Oberfläche auf Chinesisch anzeigen', carrying `ä`); measured, 0 of the 285 old
       rows' values moved. */
    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 109 became 111 -- both new
    // non-ASCII German values belong to the `langJapanese` entry (日本語; `ä`); measured, 0 of the 289 old rows moved.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 111
    // became 113 -- both belong to the `langKorean` entry (한국어; `ä`); measured against `git show HEAD:` of this
    // file, 0 of the 291 old rows moved.
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 113 -> 116 -- THREE of the
       five new `de` values carry an `a` with an umlaut; the other two are plain ASCII. Re-taken from the run. */
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 118 became 119, by ONE -- of the three new German
    // values only `Nichts ausgewählt` sits outside plain ASCII (ä); `Auswahl an Assistent senden` and
    // `Auswahl an Assistent gesendet: ` are plain ASCII, named because this count counts VALUES, not rows.
    expect(germanAccented.length).toBe(119);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 116 -> 118, and this is the ONE per-language count the RE-WORD moved,
       which is why it is named rather than folded into the new row's arithmetic. TWO moves, both German, both
       read off the run: (1) the mark control's value went from `Als inaktiv markieren` (plain ASCII) to the word
       the notes table and the tree already use, the four letters with an `o` umlaut that
       `dialog.networkError.deleteNodeWord.copy` already carries; and (2) the new row `tags.manage.showDeleted.tip`
       joins the count on the `oe` of its first word. German is the language this act moved TWICE and it is the
       only one: French, Spanish and Portuguese each moved ONCE, by the new row alone. */
    expect(inLocale('en', () => msg('menu.view.language.label'))).toBe('Language: English');
    expect(inLocale('fr', () => msg('menu.view.language.tip'))).toBe("Basculer l'interface en anglais");
    expect(de('menu.view.language.label')).toBe('Sprache: Englisch');
    /* THE SUBMENU PARENT'S OWN WORDS (2026-11-07, `R8.3`, the owner's word "Ok do it"): the LABEL is the row
       pinned three lines above -- the same three values, unchanged -- and the TOOLTIP is the one new row of this
       act. German is pinned because it is the language a parent row named 'Sprache: Englisch' is most likely to
       be read in, and French because it is the one of the three whose apostrophe is NOT an accent. */
    expect(inLocale('en', () => msg('menu.view.languageSubmenu.tip'))).toBe('Choose the language of the interface');
    expect(inLocale('fr', () => msg('menu.view.languageSubmenu.tip'))).toBe("Choisir la langue de l'interface");
    expect(de('menu.view.languageSubmenu.tip')).toBe('Sprache der Oberfläche auswählen');
    /* RE-POINTED THE SAME DAY (`R8.3`, THE SUBMENU): the count underneath moves 0 -> 2, and the sentence it
       carried is no longer true, so it is RE-WRITTEN here rather than left standing. The needle is the ASK and
       not the name: the family prefix `msg('menu.view.language` answers the REUSED label and the NEW tooltip, and
       it CANNOT answer the toggle's own `.tip` -- that key shares the prefix -- so the zero that is still true is
       pinned on its own needle underneath. The other menu file never asked any of these keys and still asks none. */
    expect(
      count(screenAndSessionFileSource, "msg('menu.view.language"),
      'the file that owns the submenu ASKS the family twice: the reused label, and the new tooltip',
    ).toBe(2);
    expect(
      count(screenAndSessionFileSource, 'menu.view.language.tip'),
      'and it ASKS NEITHER toggle row -- the `.tip` that promises a switch is asked NOWHERE',
    ).toBe(0);
    expect(count(menuGroupsFileSource, "msg('menu.view.language"), 'and the other menu file never asked them').toBe(0);
  });

  it('THE SPANISH SIDE of `R8.3` (2026-11-07, `R8.3`, the ruling "yes, one at a time in the given order", which named portuguese, spanish and italian in that order): Spanish pinned AS TEXT across the same surfaces the German row above pins, its accented count pinned AS A NUMBER, and every value the earlier acts pinned standing exactly as it was committed', () => {
    // WHY THIS ROW SITS BESIDE THE GERMAN ONE ABOVE IT AND NOT INSIDE IT: the row above counts the GERMAN side,
    // so Spanish is counted as itself -- the same reasoning that put the German row beside the French one. And
    // the sentence the German row carries, carried again out loud: EVERY SPANISH WORD IN THAT FILE IS THIS
    // HAND'S CHOICE, the owner's to change. No Spanish was fetched, no translator was called, no dependency was
    // installed -- `node_modules/quasar/lang/es.js` and the git-ignored mirror's
    // `public/vditor/dist/js/i18n/es_ES.js` were already on disk, which is the fact the owner's ruling of
    // 2026-11-07 took ("yes, one at a time in the given order") on.
    const es = (key: Parameters<typeof msg>[0]) => inLocale('es', () => msg(key));
    // A SAMPLE ACROSS THE SAME SURFACES the German row above pins. Taken from the table, not from this file's own words.
    expect(es('menu.group.node.label')).toBe('Nodo');
    expect(es('menu.group.help.label')).toBe('Ayuda');
    expect(es('menu.view.langSpanish.label')).toBe('Español');
    expect(es('menu.view.langSpanish.tip')).toBe('Mostrar la interfaz en español');
    // THE THREE PICKS THAT WERE ALREADY HERE, read off the SPANISH side: each label still names ITSELF ('English',
    // 'Français', 'Deutsch' -- the ruling every one of these rows carries) while each TOOLTIP is written in
    // Spanish, because a tooltip says what pressing the entry does to the screen this reader is looking at.
    expect(es('menu.view.langEnglish.label')).toBe('English');
    expect(es('menu.view.langEnglish.tip')).toBe('Mostrar la interfaz en inglés');
    expect(es('menu.view.langFrench.label')).toBe('Français');
    expect(es('menu.view.langFrench.tip')).toBe('Mostrar la interfaz en francés');
    expect(es('menu.view.langGerman.label')).toBe('Deutsch');
    expect(es('menu.view.langGerman.tip')).toBe('Mostrar la interfaz en alemán');
    // THE SUBMENU PARENT and the two rows the STAGE C toggle left behind, all four locales now. The parent's label
    // is the committed `menu.view.language.label` re-ASKED (no new row), its tooltip the submenu act's row, and
    // the toggle's two rows are asked by nothing -- pinned in Spanish for the same reason the German row pins
    // them in German: they stand as committed and they gained a fourth value, and nothing else.
    expect(es('menu.view.language.label')).toBe('Idioma: inglés');
    expect(es('menu.view.language.tip')).toBe('Cambiar la interfaz al francés');
    expect(es('menu.view.languageSubmenu.tip')).toBe('Elegir el idioma de la interfaz');
    // THE REST OF THE SAMPLE, on the surfaces a user meets first and the ones the string job moved last.
    expect(es('dialog.note.deleteAsk.copy')).toBe('¿Seguro que quiere eliminar esta nota?');
    expect(es('common.button.cancel.label')).toBe('Cancelar');
    expect(es('common.button.confirm.label')).toBe('Confirmar');
    expect(es('attachment.table.type.label')).toBe('Tipo');
    expect(es('tree.panel.title.label')).toBe('Nodos del árbol');
    expect(es('common.state.deleted.label')).toBe('Eliminado');
    expect(es('search.bar.placeholder.copy')).toBe('Buscar notas...');
    expect(es('history.preview.loading.copy')).toBe('# Cargando');
    expect(es('layout.mode.assistant.label')).toBe('IA');
    expect(es('page.notFound.image.label')).toBe('No encontrada');
    // THE COUNT, read off the key list rather than derived: 122 of the 283 rows answer Spanish with at least one
    // character outside plain ASCII -- the accented vowels (á, é, í, ó, ú), the `ñ`, and the inverted question
    // mark `¿`. The pattern is the SAME one the French and German rows use, so what it counts is named honestly:
    // it also counts the em dashes and the ellipsis some rows carry in every language. A row like 'Tipo', 'IA' or
    // 'English' carries none and is counted in the 283 and not in this 122.
    const spanishAccented = MESSAGE_KEYS.filter((key) => /[^\x00-\x7F]/.test(es(key)));
    /* RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): 122 became 124 -- BOTH new accented Spanish values come from the
       fifth language's own entry ('Português', carrying `ê` in Spanish too, because a language label is spelled in
       its own language in EVERY locale, and 'Mostrar la interfaz en portugués', carrying `é`). The 122 already
       here did not move. */
    /* RE-POINTED 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does not make sense.
       Ok start the job"): 124 became 125 -- ONE of the two new rows moves this count: 中文 is 中文 in Spanish too
       (outside plain ASCII), while 'Mostrar la interfaz en chino' carries no accented letter. The 124 did not move. */
    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 126 became 128 -- BOTH new
    // values come from the `langJapanese` entry (日本語; 'Mostrar la interfaz en japonés', carrying `é`). The 126 did not move.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 128
    // became 129 -- ONE of the two new rows moves it: 한국어 is outside plain ASCII, while 'Mostrar la interfaz en
    // coreano' carries no accented letter, the case the Chinese row shows. The 128 did not move.
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 129 -> 131 -- TWO of the
       five new `es` values fall outside plain ASCII (the a-with-acute of "todavia", the o-with-acute of
       "cambio"); the other three are plain ASCII, the case this count has always separated. Re-taken from the run. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT): 131 -> 132 -- ONE of the eight new Spanish values is
       outside plain ASCII (`Aún no hay etiquetas`, the a-with-acute of `Aún`); the other seven are plain ASCII, and
       `Color` here and `Colour` in English differ by one letter, which is what keeps this row out of the "same as
       English" counts below. The 131 already counted did not move. */
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 133 became 135 -- TWO of the three new Spanish
    // values carry `ó` (`selección` twice); `Nada seleccionado` is plain ASCII, counted where it lands.
    expect(spanishAccented.length).toBe(135);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 132 -> 133 -- the ONE new accented Spanish value is the new row's own
       `tags.manage.showDeleted.tip` ('Mostrar las etiquetas que elimino', its final verb carrying an acute). THE
       RE-WORD MOVES NOTHING HERE either, and it is worth saying because it is the case this file keeps meeting:
       `Marcar como inactiva` was plain ASCII and `Eliminar` is plain ASCII. Re-taken from the run. */
    // THE OTHER HALF OF THE CLAIM, pinned as the ABSENCE it is: this act added NO Spanish value to a row that
    // already existed by writing a new row -- 281 rows gained a fourth value in place and NO key joined or left
    // them. The suffix families are pinned by the shape row above, which moved for no language at all.
    // RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE): 125 / 40 / 118 became 126 / 41 / 118 -- one new `.label` and one
    // new `.tip` (the fifth language's own entry) and NO new `.copy`, the same shape the Spanish act had.
    // RE-POINTED 2026-11-08 (`R8.3`, CHINESE): 126 / 41 / 118 became 127 / 42 / 118 -- the same shape.
    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 128 / 43 / 118 became
    // 129 / 44 / 118 (`menu.view.langJapanese.label` / `.tip`) -- the same shape the Spanish, Portuguese, Chinese and Russian acts had.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 129 /
    // 44 / 118 became 130 / 45 / 118 (`menu.view.langKorean.label` / `.tip`) -- the same shape as the five before it.
    expect(MESSAGE_KEYS.filter((key) => key.endsWith('.label')).length).toBe(130);
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 46 became 47 -- ONE new `.tip` row
    // (`editor.toolbar.transfer.tip`); `.label` stands UNCHANGED at 130, the act wrote no heading and no button word.
    expect(MESSAGE_KEYS.filter((key) => key.endsWith('.tip')).length).toBe(47);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags -- the FIRST of the TWO `.tip` counts this file
       holds, the second standing in the group C census below and moved beside it): 45 -> 46, by the ONE new row of
       this act (`tags.manage.showDeleted.tip`), which is `.tip` for the same reason the two hover words of the
       other two ticks are -- it is the word a control says on hover, under a label the dictionary already holds
       (`common.tick.showDeleted.label`, asked now by THREE panels and not two). `.label` stands UNCHANGED at 130:
       this act wrote no heading, no menu entry and no button word. */
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): the `.copy` count 118 ->
       123, and it moves by exactly FIVE because every one of the five new tag rows is a `.copy` row. `.label` at
       130 and `.tip` at 45 above are UNCHANGED, which is the point of R2's suffix rule for an act that adds words and no label. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT -- docs/P8-PLAN.md section 57, the owner's report
       "There is nothing to edit a tag, or set the colors of tag" and his word "ok implement it"): 123 -> 131, by
       exactly EIGHT because every row `components/TagManageDialog.vue` asks is a `.copy` row. `.label` at 130 and
       `.tip` at 45 are UNCHANGED for the same reason -- R2's suffix ruling again. THE EIGHT DAY/NIGHT COLOUR
       PAIRS COST THIS COUNT NOTHING, because a swatch carries no word (section 40's own sentence, honoured by
       `src/features/tags/tagColourPairs.ts`); the one colour word this group carries is `colourNone`, because "no
       colour" is a state a reader has to be told. Re-taken from the run, which answered 131. The group C census
       row carried the same move and was re-pointed with this act; the difference is that this row was left
       standing, which is what a RED suite answers. */
    expect(MESSAGE_KEYS.filter((key) => key.endsWith('.copy')).length).toBe(133);
  });

  it('THE PORTUGUESE SIDE of `R8.3` (2026-11-08, the owner\'s word "ok now let\'s do the Portuguese", on his ruling "yes, one at a time in the given order"): Portuguese pinned AS TEXT across the same surfaces the Spanish row above pins, its accented count pinned AS A NUMBER, and every value the earlier acts pinned standing exactly as it was committed', () => {
    // WHY THIS ROW SITS BESIDE THE SPANISH ONE AND NOT INSIDE IT: the row above counts the SPANISH side, so
    // Portuguese is counted as itself -- the same reasoning as the French/German/Spanish rows. AND THE TWO
    // SENTENCES THAT BELONG SAID OUT LOUD: FIRST, every PORTUGUESE WORD in that file is this hand's choice, the
    // owner's to change -- no fetch, no translator, no dependency. SECOND, the locale behind these words is
    // `pt-BR` and the reason is on disk, not in a preference -- Quasar ships `quasar/lang/pt-BR.js` and the
    // git-ignored mirror `public/vditor/dist/js/i18n/` holds `pt_BR.js` and no `pt_PT.js`, so Brazilian is the
    // only Portuguese both halves of this application's table can answer. A bare `pt` is refused, and
    // `src/i18n/locale.test.ts` pins that refusal in a row of its own.
    const pt = (key: Parameters<typeof msg>[0]) => inLocale('pt-BR', () => msg(key));
    // A SAMPLE ACROSS THE SAME SURFACES the Spanish row above pins. Taken from the table, not from this file's own words.
    expect(pt('menu.group.node.label')).toBe('Nodo');
    expect(pt('menu.group.help.label')).toBe('Ajuda');
    // THE FIFTH LANGUAGE'S OWN ENTRY -- the two rows this act added. Its label is 'Português' in EVERY locale this
    // dictionary answers, pinned below as five identical reads, because a language names itself: the oldest ruling
    // in the shared-word list above, and this row is its fourteenth name. Its tooltip follows the SCREEN it is read on.
    expect(pt('menu.view.langPortuguese.label')).toBe('Português');
    expect(inLocale('en', () => msg('menu.view.langPortuguese.label'))).toBe('Português');
    expect(inLocale('fr', () => msg('menu.view.langPortuguese.label'))).toBe('Português');
    expect(inLocale('de', () => msg('menu.view.langPortuguese.label'))).toBe('Português');
    expect(inLocale('es', () => msg('menu.view.langPortuguese.label'))).toBe('Português');
    expect(pt('menu.view.langPortuguese.tip')).toBe('Mostrar a interface em português');
    expect(inLocale('fr', () => msg('menu.view.langPortuguese.tip'))).toBe("Afficher l'interface en portugais");
    expect(inLocale('de', () => msg('menu.view.langPortuguese.tip'))).toBe('Oberfläche auf Portugiesisch anzeigen');
    expect(inLocale('es', () => msg('menu.view.langPortuguese.tip'))).toBe('Mostrar la interfaz en portugués');
    // THE FOUR PICKS THAT WERE ALREADY HERE, read off the PORTUGUESE side: each label still names ITSELF while
    // each TOOLTIP is written in Portuguese, because a tooltip says what pressing the entry does to the screen this reader is looking at.
    expect(pt('menu.view.langEnglish.label')).toBe('English');
    expect(pt('menu.view.langEnglish.tip')).toBe('Mostrar a interface em inglês');
    expect(pt('menu.view.langFrench.label')).toBe('Français');
    expect(pt('menu.view.langFrench.tip')).toBe('Mostrar a interface em francês');
    expect(pt('menu.view.langGerman.label')).toBe('Deutsch');
    expect(pt('menu.view.langGerman.tip')).toBe('Mostrar a interface em alemão');
    expect(pt('menu.view.langSpanish.label')).toBe('Español');
    expect(pt('menu.view.langSpanish.tip')).toBe('Mostrar a interface em espanhol');
    // THE SUBMENU PARENT and the two rows the STAGE C toggle left behind, all five locales now. The parent's label
    // is the committed `menu.view.language.label` re-ASKED (no new row), its tooltip is the submenu act's row, and
    // the toggle's two rows are asked by NOTHING -- they stand as committed, they gained a fifth value, and nothing else.
    expect(pt('menu.view.language.label')).toBe('Idioma: inglês');
    expect(pt('menu.view.language.tip')).toBe('Mudar a interface para o francês');
    expect(pt('menu.view.languageSubmenu.tip')).toBe('Escolher o idioma da interface');
    // THE REST OF THE SAMPLE, on the surfaces a user meets first and the ones the string job moved last.
    expect(pt('dialog.note.deleteAsk.copy')).toBe('Tem certeza de que quer excluir esta nota?');
    expect(pt('common.button.cancel.label')).toBe('Cancelar');
    expect(pt('common.button.confirm.label')).toBe('Confirmar');
    expect(pt('attachment.table.type.label')).toBe('Tipo');
    expect(pt('tree.panel.title.label')).toBe('Nós da árvore');
    expect(pt('common.state.deleted.label')).toBe('Excluído');
    expect(pt('search.bar.placeholder.copy')).toBe('Buscar notas...');
    expect(pt('history.preview.loading.copy')).toBe('# Carregando');
    expect(pt('layout.mode.assistant.label')).toBe('IA');
    expect(pt('page.notFound.image.label')).toBe('Não encontrada');
    // THE COUNT, read off the key list rather than derived: 134 of the 285 rows answer Portuguese with at least
    // one character outside plain ASCII -- the accented vowels (á, é, í, ó, ú), their circumflex partners (â, ê,
    // ô), the nasals (ã, õ) and the cedilla `ç`. The pattern is the SAME one the French, German and Spanish rows
    // use, so what it counts is named honestly: also the em dashes and the ellipsis some rows carry in every
    // language. 'Tipo', 'IA' and 'English' count in the 285 and not in this 134.
    const portugueseAccented = MESSAGE_KEYS.filter((key) => /[^\x00-\x7F]/.test(pt(key)));
    /* RE-POINTED 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does not make sense.
       Ok start the job"): 134 became 136 -- BOTH new values come from the `langChinese` entry (中文 outside plain
       ASCII; 'Mostrar a interface em chinês', carrying `ê`). The 134 did not move; measured, 0 of their Portuguese
       values moved. */
    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 137 became 139 -- BOTH new
    // values come from the `langJapanese` entry (日本語; `ê`). The 137 did not move.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 139
    // became 140 -- ONE of the two moves it: 한국어 is outside plain ASCII; 'Mostrar a interface em coreano'
    // carries no accent, the case the Chinese row shows. The 139 did not move.
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 140 -> 142 -- TWO of the
       five new `pt` values fall outside plain ASCII (the a-with-tilde of "nao", the a-with-grave of "a" in
       'Anexar uma etiqueta a nota escolhida'); the other three are plain ASCII. Re-taken from the run. */
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 143 became 145 -- TWO of the three new Portuguese
    // values carry `ç` / `ã` (`seleção` twice); `Nada selecionado` is plain ASCII, counted where it lands.
    expect(portugueseAccented.length).toBe(145);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 142 -> 143 -- the ONE new accented Portuguese value is the new row's
       own `tags.manage.showDeleted.tip` ('Mostrar as etiquetas que voce excluiu', its second person pronoun
       carrying a circumflex, spelled with it in the dictionary file). THE RE-WORD MOVES NOTHING HERE: `Marcar
       como inativa` was plain ASCII and `Excluir` is plain ASCII. Re-taken from the run. */
    // THE OTHER HALF OF THE CLAIM, pinned as the ABSENCE it is: this act added NO Portuguese value to a row that
    // already existed by writing a new row -- 283 rows gained a fifth value in place, and NO key joined or left
    // them except this language's own two. This act moved one `.label` and one `.tip` and NO `.copy`, which is the
    // difference between adding a LANGUAGE and adding a sentence.
    expect(pt('menu.note.delete.label')).toBe('Excluir');
    expect(pt('menu.note.delete.tip')).toBe('Excluir uma nota (Alt+D/Cmd+D)');
  });

  it('THE CHINESE SIDE of `R8.3` (2026-11-08, the owner\'s word "Yes for languages the limit does not make sense. Ok start the job", on his ruling "yes, one at a time in the given order" and on the order he named at this stop): Chinese pinned AS TEXT across the same surfaces the Portuguese row above pins, its count pinned AS A NUMBER, and every value the earlier acts pinned standing exactly as it was committed', () => {
    // WHY THIS ROW SITS BESIDE THE PORTUGUESE ONE AND NOT INSIDE IT, AND WHY THE LOCALE IS SPELLED `zh-CN`: the
    // row above counts the PORTUGUESE side, so Chinese is counted as itself. FIRST: every CHINESE WORD in that
    // file is this hand's choice, the owner's to change -- no fetch, no translator, no library, nothing
    // installed. SECOND, the locale is `zh-CN` and the reason is on disk -- Quasar ships `quasar/lang/zh-CN.js`
    // (`isoName: 'zh-CN'`) and the git-ignored mirror holds `zh_CN.js`; Quasar ships no plain `zh.js`, and
    // `zh-TW` (which BOTH halves could answer) is NOT opened by this act. A bare `zh` and `zh-TW` are refused,
    // and `src/i18n/locale.test.ts` pins those refusals in a row of its own.
    const zh = (key: Parameters<typeof msg>[0]) => inLocale('zh-CN', () => msg(key));
    // A SAMPLE ACROSS THE SAME SURFACES the Portuguese row above pins. Taken from the table, not from this file's own words.
    expect(zh('menu.group.node.label')).toBe('节点');
    expect(zh('menu.group.help.label')).toBe('帮助');
    // THE SIXTH LANGUAGE'S OWN ENTRY -- the two rows this act added. Its label is 中文 in EVERY locale this
    // dictionary answers, pinned below as six identical reads, because a language names itself: this row is the
    // shared-word list's fifteenth name. Its tooltip follows the SCREEN it is read on.
    expect(zh('menu.view.langChinese.label')).toBe('中文');
    expect(inLocale('en', () => msg('menu.view.langChinese.label'))).toBe('中文');
    expect(inLocale('fr', () => msg('menu.view.langChinese.label'))).toBe('中文');
    expect(inLocale('de', () => msg('menu.view.langChinese.label'))).toBe('中文');
    expect(inLocale('es', () => msg('menu.view.langChinese.label'))).toBe('中文');
    expect(inLocale('pt-BR', () => msg('menu.view.langChinese.label'))).toBe('中文');
    expect(zh('menu.view.langChinese.tip')).toBe('以中文显示界面');
    expect(inLocale('en', () => msg('menu.view.langChinese.tip'))).toBe('Show the interface in Chinese');
    expect(inLocale('fr', () => msg('menu.view.langChinese.tip'))).toBe("Afficher l'interface en chinois");
    expect(inLocale('de', () => msg('menu.view.langChinese.tip'))).toBe('Oberfläche auf Chinesisch anzeigen');
    expect(inLocale('es', () => msg('menu.view.langChinese.tip'))).toBe('Mostrar la interfaz en chino');
    expect(inLocale('pt-BR', () => msg('menu.view.langChinese.tip'))).toBe('Mostrar a interface em chinês');
    // THE FIVE PICKS THAT WERE ALREADY HERE, read off the CHINESE side: each label still names ITSELF while each
    // TOOLTIP is written in Chinese, because a tooltip says what pressing the entry does to the screen this reader is looking at.
    expect(zh('menu.view.langEnglish.label')).toBe('English');
    expect(zh('menu.view.langEnglish.tip')).toBe('以英语显示界面');
    expect(zh('menu.view.langFrench.label')).toBe('Français');
    expect(zh('menu.view.langFrench.tip')).toBe('以法语显示界面');
    expect(zh('menu.view.langGerman.label')).toBe('Deutsch');
    expect(zh('menu.view.langGerman.tip')).toBe('以德语显示界面');
    expect(zh('menu.view.langSpanish.label')).toBe('Español');
    expect(zh('menu.view.langSpanish.tip')).toBe('以西班牙语显示界面');
    expect(zh('menu.view.langPortuguese.label')).toBe('Português');
    expect(zh('menu.view.langPortuguese.tip')).toBe('以葡萄牙语显示界面');
    // THE SUBMENU PARENT and the two rows the STAGE C toggle left behind, all six locales now. The parent's label
    // now names the language the screen is answering in in its OWN script -- 语言：中文 -- which is the half the
    // five locales before it already carried ('Language: English' / 'Langue : français' / 'Sprache: Englisch' /
    // 'Idioma: inglés' / 'Idioma: inglês') and the half a Chinese screen reads in Chinese. The toggle's two rows
    // are asked by NOTHING -- they stand as committed, they gained a sixth value, and nothing else.
    expect(zh('menu.view.language.label')).toBe('语言：中文');
    expect(zh('menu.view.language.tip')).toBe('将界面切换为法语');
    expect(zh('menu.view.languageSubmenu.tip')).toBe('选择界面语言');
    // THE REST OF THE SAMPLE, on the surfaces a user meets first and the ones the string job moved last.
    expect(zh('dialog.note.deleteAsk.copy')).toBe('确定要删除此笔记吗？');
    expect(zh('common.button.cancel.label')).toBe('取消');
    expect(zh('common.button.confirm.label')).toBe('确认');
    expect(zh('attachment.table.type.label')).toBe('类型');
    expect(zh('tree.panel.title.label')).toBe('树节点');
    expect(zh('common.state.deleted.label')).toBe('已删除');
    expect(zh('search.bar.placeholder.copy')).toBe('搜索笔记...');
    expect(zh('history.preview.loading.copy')).toBe('# 载入中');
    expect(zh('layout.mode.assistant.label')).toBe('AI');
    expect(zh('page.notFound.image.label')).toBe('未找到');
    // THE COUNT, read off the key list rather than derived: 282 of the 287 rows answer Chinese with at least one
    // character OUTSIDE plain ASCII. The pattern is the SAME one the earlier rows use, so what it counts is named
    // honestly: the Han characters, and ALSO the six language labels outside ASCII for the two carrying an
    // accented letter, and the em dashes and ellipsis. THE FIVE ROWS THAT ANSWER CHINESE IN PLAIN ASCII ARE
    // NAMED, not let pass: `menu.view.langEnglish.label` ('English'), `menu.view.langGerman.label` ('Deutsch'),
    // `dialog.networkError.urlEqual.copy` ('URL = '), `layout.mode.assistant.label` ('AI') and `chrome.brand.label`
    // ('NoteNode'). They are decisions -- not translations that failed to arrive.
    const chineseNonAscii = MESSAGE_KEYS.filter((key) => /[^\x00-\x7F]/.test(zh(key)));
    // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item"): 282
    // became 284 -- BOTH new rows move it ('Русский' is Cyrillic, so outside ASCII; '以俄语显示界面'). The 282 did not move.
    // RE-POINTED THE SAME DAY (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 284 became 286, both
    // halves of the new entry again (日本語; '以日语显示界面'). The 284 did not move.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 286
    // became 288, both halves again (한국어; '以韩语显示界面'). The FIVE plain-ASCII rows are STILL the same five
    // (`English`, `Deutsch`, 'URL = ', 'AI', 'NoteNode'): a ninth language label joins the family and does NOT
    // join that list, because 한국어 is itself outside plain ASCII.
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 288 -> 293, all FIVE new
       `zh` values outside plain ASCII, and the FIVE plain-ASCII rows are STILL the same five. Re-taken from the run. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT): 293 -> 301, all EIGHT new `zh` values outside plain
       ASCII, and the FIVE plain-ASCII rows are STILL the same five. Re-taken from the run. */
    expect(chineseNonAscii.length).toBe(305);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 301 -> 302, and it is the clean case of the four: the ONE new row's
       `zh` value (显示你删除的标签) is outside plain ASCII, and the re-word of the mark control moved nothing because
       标记为停用 and 删除 are BOTH outside plain ASCII -- a row that was counted stays counted, whatever the characters
       are. THE FIVE PLAIN-ASCII ROWS are STILL the same five: 307 keys minus those five answers 302, the arithmetic
       this count has answered at every act. */
    // THE OTHER HALF OF THE CLAIM, pinned as the ABSENCE it is: this act added NO Chinese value to a row that
    // already existed by writing a new row -- 285 rows gained a sixth value in place, and NO key joined or left
    // them except this language's own two. This act moved one `.label` and one `.tip` and NO `.copy`, which is the
    // difference between adding a LANGUAGE and adding a sentence.
    expect(zh('menu.note.delete.label')).toBe('删除');
    expect(zh('menu.note.delete.tip')).toBe('删除一个笔记 (Alt+D/Cmd+D)');
  });

  it('THE RUSSIAN SIDE of `R8.3` (2026-11-08, the owner\'s word "Ok zh-CN done, now start the next item", on his ruling "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko): Russian pinned AS TEXT across the same surfaces the Chinese row above pins, its count pinned AS A NUMBER, and every value the earlier acts pinned standing exactly as it was committed', () => {
    const ru = (key: Parameters<typeof msg>[0]) => inLocale('ru', () => msg(key));
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN, AND WHY THE LOCALE IS SPELLED plain `ru`: the owner named a seventh
    // language and ruled the sequence one at a time. It is a SEVENTH ROW of the same table in `./locale.ts` and
    // nothing else. NOTHING WAS FETCHED: `node_modules/quasar/lang/` holds 74 `.js` packs, `ru.js` among them
    // (`isoName: 'ru'`, `nativeName: 'русский'`) and NO `ru-RU.js`, while the git-ignored mirror
    // `public/vditor/dist/js/i18n/` holds 12 language files, `ru_RU.js` among them and no other Russian file. So
    // `AppLocale` takes Quasar's plain spelling and the name Vditor loads is its own -- the one locale of the
    // seven whose two halves differ in the OPPOSITE way `pt-BR` does.
    expect(ru('menu.group.node.label')).toBe('Узел');
    expect(ru('menu.group.help.label')).toBe('Справка');
    // THE SEVENTH LANGUAGE'S OWN ENTRY -- the two rows this act added. Its label is 'Русский' in EVERY locale this
    // dictionary answers, pinned below as seven identical reads, because a language names itself: the oldest
    // ruling the shared-word list carries, and this row is its sixteenth name. Its tooltip follows the SCREEN it is read on.
    expect(ru('menu.view.langRussian.label')).toBe('Русский');
    expect(inLocale('en', () => msg('menu.view.langRussian.label'))).toBe('Русский');
    expect(inLocale('fr', () => msg('menu.view.langRussian.label'))).toBe('Русский');
    expect(inLocale('de', () => msg('menu.view.langRussian.label'))).toBe('Русский');
    expect(inLocale('es', () => msg('menu.view.langRussian.label'))).toBe('Русский');
    expect(inLocale('pt-BR', () => msg('menu.view.langRussian.label'))).toBe('Русский');
    expect(inLocale('zh-CN', () => msg('menu.view.langRussian.label'))).toBe('Русский');
    expect(ru('menu.view.langRussian.tip')).toBe('Показать интерфейс на русском');
    expect(inLocale('en', () => msg('menu.view.langRussian.tip'))).toBe('Show the interface in Russian');
    expect(inLocale('fr', () => msg('menu.view.langRussian.tip'))).toBe("Afficher l'interface en russe");
    expect(inLocale('de', () => msg('menu.view.langRussian.tip'))).toBe('Oberfläche auf Russisch anzeigen');
    expect(inLocale('es', () => msg('menu.view.langRussian.tip'))).toBe('Mostrar la interfaz en ruso');
    expect(inLocale('pt-BR', () => msg('menu.view.langRussian.tip'))).toBe('Mostrar a interface em russo');
    expect(inLocale('zh-CN', () => msg('menu.view.langRussian.tip'))).toBe('以俄语显示界面');
    // THE SIX PICKS THAT WERE ALREADY HERE, read off the RUSSIAN side: each label still names ITSELF while each
    // TOOLTIP is written in Russian, because a tooltip says what pressing the entry does to the screen this reader is looking at.
    expect(ru('menu.view.langEnglish.label')).toBe('English');
    expect(ru('menu.view.langEnglish.tip')).toBe('Показать интерфейс на английском');
    expect(ru('menu.view.langFrench.label')).toBe('Français');
    expect(ru('menu.view.langFrench.tip')).toBe('Показать интерфейс на французском');
    expect(ru('menu.view.langGerman.label')).toBe('Deutsch');
    expect(ru('menu.view.langGerman.tip')).toBe('Показать интерфейс на немецком');
    expect(ru('menu.view.langSpanish.label')).toBe('Español');
    expect(ru('menu.view.langSpanish.tip')).toBe('Показать интерфейс на испанском');
    expect(ru('menu.view.langPortuguese.label')).toBe('Português');
    expect(ru('menu.view.langPortuguese.tip')).toBe('Показать интерфейс на португальском');
    expect(ru('menu.view.langChinese.label')).toBe('中文');
    expect(ru('menu.view.langChinese.tip')).toBe('Показать интерфейс на китайском');
    /* THE SUBMENU PARENT and the two rows the STAGE C toggle left behind, all seven locales now. ONE CHOICE IS
       NAMED HERE RATHER THAN SLIPPED THROUGH: the parent's Russian label reads 'Язык: русский', naming the
       language the screen IS answering in its own script the way `fr` ('Langue : français') and `zh` ('语言：中文')
       do. The `de` / `es` / `pt` rows of the same key name English instead, and they STAND EXACTLY AS COMMITTED:
       this act added a value to them and rewrote none of them, because committed text is corrected below and not
       over. The tooltip keeps pointing at French, which is where the five rows before it point. */
    expect(ru('menu.view.language.label')).toBe('Язык: русский');
    expect(ru('menu.view.language.tip')).toBe('Переключить интерфейс на французский');
    expect(ru('menu.view.languageSubmenu.tip')).toBe('Выбрать язык интерфейса');
    // THE REST OF THE SAMPLE. Where the framework owns a word this hand took the FRAMEWORK'S: 'Отмена' and
    // 'Закрыть' are `label.cancel` and `label.close` read out of `node_modules/quasar/lang/ru.js`, the same
    // borrowing the Chinese row records for 取消 and 关闭.
    expect(ru('dialog.note.deleteAsk.copy')).toBe('Вы действительно хотите удалить эту заметку?');
    expect(ru('common.button.cancel.label')).toBe('Отмена');
    expect(ru('common.button.confirm.label')).toBe('Подтвердить');
    expect(ru('attachment.table.type.label')).toBe('Тип');
    expect(ru('tree.panel.title.label')).toBe('Узлы дерева');
    expect(ru('common.state.deleted.label')).toBe('Удалено');
    expect(ru('search.bar.placeholder.copy')).toBe('Поиск заметок...');
    expect(ru('history.preview.loading.copy')).toBe('# Загрузка');
    expect(ru('layout.mode.assistant.label')).toBe('AI');
    expect(ru('page.notFound.image.label')).toBe('Не найдено');
    expect(ru('history.preview.noValue.copy')).toBe('Нет значения');
    // THE COUNT, read off the key list rather than derived: 284 of the 289 rows answer Russian with at least one
    // character OUTSIDE plain ASCII -- the SAME pattern as the earlier rows, so what it counts is named honestly:
    // the Cyrillic letters, the six language labels carrying an accented letter ('Français', 'Español',
    // 'Português'), and the em dashes and ellipsis. THE FIVE ROWS THAT ANSWER RUSSIAN IN PLAIN ASCII ARE NAMED,
    // and they are the SAME FIVE the Chinese row names: 'English', 'Deutsch', 'URL = ', 'AI' and 'NoteNode'.
    const russianNonAscii = MESSAGE_KEYS.filter((key) => /[^\x00-\x7F]/.test(ru(key)));
    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): 284 became 286, both halves
    // of the new entry again (日本語; 'Показать интерфейс на японском'). The FIVE plain-ASCII rows are still the
    // SAME FIVE named above. The 284 rows already here did not move.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): 286
    // became 288, both halves again (한국어; 'Показать интерфейс на корейском'). The 286 did not move.
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 288 -> 293, all FIVE new
       `ru` values outside plain ASCII (Cyrillic throughout). The four non-ASCII counts of the last four locales
       stay the SAME number. Re-taken from the run. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT): 293 -> 301, all EIGHT new `ru` values outside plain
       ASCII (Cyrillic throughout). The four non-ASCII counts stay the SAME number. Re-taken from the run. */
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 302 became 305, THREE new `ru` values, Cyrillic
    // throughout -- the same arithmetic as the Chinese row: 310 keys minus the SAME five plain-ASCII rows.
    expect(russianNonAscii.length).toBe(305);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 301 -> 302, same arithmetic and same reason as the Chinese row -- the
       new row's `ru` value (`Показать удалённые метки`) is Cyrillic and joins the count, and the re-word
       (`Отметить как неактивную` to `Удалить`) moved a row from counted to counted. THE FIVE PLAIN-ASCII ROWS are
       still the same five, so 307 - 5 = 302, and the four non-ASCII counts of the last four locales are the SAME
       number again, which is what they have been at every act. */
    // THE OTHER HALF OF THE CLAIM, pinned as the ABSENCE it is: 287 rows gained a seventh value in place, and NO
    // key joined or left them except this language's own two. This act moved one `.label` and one `.tip` and NO
    // `.copy`, which is the difference between adding a LANGUAGE and adding a sentence.
    expect(ru('menu.note.delete.label')).toBe('Удалить');
    expect(ru('menu.note.delete.tip')).toBe('Удалить заметку (Alt+D/Cmd+D)');
  });

  it('THE JAPANESE SIDE of `R8.3` (2026-11-08, the owner\'s word "ru done, start ja", on his ruling "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko): Japanese pinned AS TEXT across the same surfaces the Russian row above pins, its count pinned AS A NUMBER, and every value the earlier acts pinned standing exactly as it was committed', () => {
    const ja = (key: Parameters<typeof msg>[0]) => inLocale('ja', () => msg(key));
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN, AND WHY THE LOCALE IS SPELLED plain `ja`: the owner named an eighth
    // language and ruled the sequence one at a time; it is an EIGHTH ROW of the table in `./locale.ts` and nothing
    // else. NOTHING WAS FETCHED: `node_modules/quasar/lang/` holds 74 `.js` packs, `ja.js` among them (`isoName:
    // 'ja'`, `nativeName: 日本語 (にほんご)`) and NO `ja-JP.js`, while the git-ignored mirror holds 12 language
    // files, `ja_JP.js` among them and no other Japanese file. So `AppLocale` takes Quasar's plain spelling and
    // the name Vditor loads is its own -- the SECOND locale, after plain `ru`, whose two halves spell the language
    // their own way, and the opposite of `pt-BR` and `zh-CN`, where both halves carry a region. `ja-JP` is refused
    // and pinned as a refusal in `src/i18n/locale.test.ts`, the way `ru-RU` and `zh-TW` are.
    expect(ja('menu.group.node.label')).toBe('ノード');
    expect(ja('menu.group.help.label')).toBe('ヘルプ');
    // THE EIGHTH LANGUAGE'S OWN ENTRY -- the two rows this act added. Its label is 日本語 in EVERY locale this
    // dictionary answers, pinned below as eight identical reads, because a language names itself: this row is the
    // shared-word list's seventeenth name. Its tooltip follows the SCREEN it is read on.
    expect(ja('menu.view.langJapanese.label')).toBe('日本語');
    expect(inLocale('en', () => msg('menu.view.langJapanese.label'))).toBe('日本語');
    expect(inLocale('fr', () => msg('menu.view.langJapanese.label'))).toBe('日本語');
    expect(inLocale('de', () => msg('menu.view.langJapanese.label'))).toBe('日本語');
    expect(inLocale('es', () => msg('menu.view.langJapanese.label'))).toBe('日本語');
    expect(inLocale('pt-BR', () => msg('menu.view.langJapanese.label'))).toBe('日本語');
    expect(inLocale('zh-CN', () => msg('menu.view.langJapanese.label'))).toBe('日本語');
    expect(inLocale('ru', () => msg('menu.view.langJapanese.label'))).toBe('日本語');
    expect(ja('menu.view.langJapanese.tip')).toBe('インターフェースを日本語で表示');
    expect(inLocale('en', () => msg('menu.view.langJapanese.tip'))).toBe('Show the interface in Japanese');
    expect(inLocale('fr', () => msg('menu.view.langJapanese.tip'))).toBe("Afficher l'interface en japonais");
    expect(inLocale('de', () => msg('menu.view.langJapanese.tip'))).toBe('Oberfläche auf Japanisch anzeigen');
    expect(inLocale('es', () => msg('menu.view.langJapanese.tip'))).toBe('Mostrar la interfaz en japonés');
    expect(inLocale('pt-BR', () => msg('menu.view.langJapanese.tip'))).toBe('Mostrar a interface em japonês');
    expect(inLocale('zh-CN', () => msg('menu.view.langJapanese.tip'))).toBe('以日语显示界面');
    expect(inLocale('ru', () => msg('menu.view.langJapanese.tip'))).toBe('Показать интерфейс на японском');
    // THE SEVEN PICKS THAT WERE ALREADY HERE, read off the JAPANESE side: each label still names ITSELF while each
    // TOOLTIP is written in Japanese, because a tooltip says what pressing the entry does to the screen this reader is looking at.
    expect(ja('menu.view.langEnglish.label')).toBe('English');
    expect(ja('menu.view.langEnglish.tip')).toBe('インターフェースを英語で表示');
    expect(ja('menu.view.langFrench.label')).toBe('Français');
    expect(ja('menu.view.langFrench.tip')).toBe('インターフェースをフランス語で表示');
    expect(ja('menu.view.langGerman.label')).toBe('Deutsch');
    expect(ja('menu.view.langGerman.tip')).toBe('インターフェースをドイツ語で表示');
    expect(ja('menu.view.langSpanish.label')).toBe('Español');
    expect(ja('menu.view.langSpanish.tip')).toBe('インターフェースをスペイン語で表示');
    expect(ja('menu.view.langPortuguese.label')).toBe('Português');
    expect(ja('menu.view.langPortuguese.tip')).toBe('インターフェースをポルトガル語で表示');
    expect(ja('menu.view.langChinese.label')).toBe('中文');
    expect(ja('menu.view.langChinese.tip')).toBe('インターフェースを中国語で表示');
    expect(ja('menu.view.langRussian.label')).toBe('Русский');
    expect(ja('menu.view.langRussian.tip')).toBe('インターフェースをロシア語で表示');
    /* THE SUBMENU PARENT and the two rows the STAGE C toggle left behind, all eight locales now. THE CHOICE NAMED
       HERE RATHER THAN SLIPPED THROUGH: the parent's Japanese label reads '言語: 日本語', naming the language the
       screen IS answering in its own script the way `fr`, `zh` and `ru` do. The `de` / `es` / `pt` rows of the
       same key name English instead, and they STAND EXACTLY AS COMMITTED: this act added a value to them and
       rewrote none of them, because committed text is corrected below and not over. */
    expect(ja('menu.view.language.label')).toBe('言語: 日本語');
    expect(ja('menu.view.language.tip')).toBe('インターフェースをフランス語に切り替え');
    expect(ja('menu.view.languageSubmenu.tip')).toBe('インターフェースの言語を選ぶ');
    // THE REST OF THE SAMPLE. Where the framework owns a word this hand took the FRAMEWORK'S: 'キャンセル', '閉じる'
    // and '値なし' are `label.cancel`, `label.close` and `label.noValue` read out of `node_modules/quasar/lang/ja.js`,
    // the same borrowing the Russian row records for 'Отмена', 'Закрыть' and 'Нет значения'.
    expect(ja('dialog.note.deleteAsk.copy')).toBe('このノートを削除してもよろしいですか?');
    expect(ja('common.button.cancel.label')).toBe('キャンセル');
    expect(ja('common.button.confirm.label')).toBe('確定');
    expect(ja('attachment.table.type.label')).toBe('種類');
    expect(ja('tree.panel.title.label')).toBe('ツリーのノード');
    expect(ja('common.state.deleted.label')).toBe('削除済み');
    expect(ja('search.bar.placeholder.copy')).toBe('ノートを検索...');
    expect(ja('history.preview.loading.copy')).toBe('# 読み込み中');
    expect(ja('layout.mode.assistant.label')).toBe('AI');
    expect(ja('page.notFound.image.label')).toBe('見つかりません');
    expect(ja('history.preview.noValue.copy')).toBe('値なし');
    // THE COUNT, read off the key list rather than derived: 286 of the 291 rows answer Japanese with at least one
    // character OUTSIDE plain ASCII -- the SAME pattern as the earlier rows: the kana and kanji, the language
    // labels carrying an accented letter, the Cyrillic answer of 'Русский', 日本語 itself, and the em dashes and
    // ellipsis. THE FIVE ROWS THAT ANSWER JAPANESE IN PLAIN ASCII ARE NAMED, and they are the SAME FIVE the
    // Chinese and Russian rows name: 'English', 'Deutsch', 'URL = ', 'AI' and 'NoteNode'.
    const japaneseNonAscii = MESSAGE_KEYS.filter((key) => /[^\x00-\x7F]/.test(ja(key)));

    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 288 -> 293, all FIVE new
       `ja` values outside plain ASCII. The plain-ASCII rows named above are still the same rows. Re-taken from the run. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT): 293 -> 301, all EIGHT new `ja` values outside plain
       ASCII (the shortest of them two characters -- `色` and its `色なし` pair). The plain-ASCII rows are still the
       same rows. Re-taken from the run. */
    expect(japaneseNonAscii.length).toBe(305);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 301 -> 302 -- the new row's `ja` value (削除したタグを表示) joins the
       count and the re-word (無効にする to 削除) moved a row from counted to counted. The plain-ASCII rows named
       above are still the same rows. Re-taken from the run. */
    // THE OTHER HALF OF THE CLAIM, pinned as the ABSENCE it is: 289 rows gained an eighth value in place, and NO
    // key joined or left them except this language's own two. And the padding this hand gave the eight monospaced
    // `history.folder.row*` labels is pinned by the answers below: 'ja' pads to its OWN longest label (5
    // characters, `フォルダ：`), the same decision `zh` (4) and `ru` (11 columns) record -- a width PER LANGUAGE, not one width for the whole family.
    expect(ja('history.folder.rowFolder.copy')).toBe('フォルダ：');
    expect(ja('history.folder.rowParent.copy')).toBe('親：   ');
    expect(ja('menu.note.delete.label')).toBe('削除');
    expect(ja('menu.note.delete.tip')).toBe('ノートを削除 (Alt+D/Cmd+D)');
  });

  it('THE KOREAN SIDE of `R8.3` (2026-11-08, the owner\'s word "close ja, start next item", on his ruling "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja, then ko -- ko being the FOURTH and LAST of the four): Korean pinned AS TEXT across the same surfaces the Japanese row above pins, its count pinned AS A NUMBER, and every value the earlier acts pinned standing exactly as it was committed', () => {
    const ko = (key: Parameters<typeof msg>[0]) => inLocale('ko-KR', () => msg(key));
    // WHY THIS ROW EXISTS AS A ROW OF ITS OWN, AND WHY THE LOCALE IS SPELLED `ko-KR`: the owner named a fourth
    // language on 2026-11-08 and ko is the last of the four he named in order. It is a NINTH ROW of the same table
    // in `./locale.ts` and nothing else. NOTHING WAS FETCHED: `node_modules/quasar/lang/` holds 74 `.js` packs,
    // `ko-KR.js` among them (`isoName: 'ko-KR'`, `nativeName: '한국어'`) and NO plain `ko.js` -- a bare `ko` would
    // name a pack that is not on this disk -- while the git-ignored mirror holds `ko_KR.js` and no Korean file of
    // any other name. So `ko-KR` is the THIRD locale whose BOTH halves carry a region, beside `pt-BR` and `zh-CN`,
    // and the third whose app-side name and row-field name differ (`ko-KR` outside, `ko` inside, mapped by
    // `MESSAGE_LOCALE_FIELDS`). A bare `ko` is refused and pinned AS A REFUSAL in `src/i18n/locale.test.ts`.
    expect(ko('menu.group.node.label')).toBe('노드');
    expect(ko('menu.group.help.label')).toBe('도움말');
    // THE NINTH LANGUAGE'S OWN ENTRY -- the two rows this act added. Its label is 한국어 in EVERY locale this
    // dictionary answers, pinned below as nine identical reads, because a language names itself: this row is the
    // shared-word list's EIGHTEENTH name (that list compares English with FRENCH only; the every-locale read
    // above is what makes it nine identical reads here). Its tooltip follows the SCREEN it is read on.
    expect(ko('menu.view.langKorean.label')).toBe('한국어');
    expect(inLocale('en', () => msg('menu.view.langKorean.label'))).toBe('한국어');
    expect(inLocale('fr', () => msg('menu.view.langKorean.label'))).toBe('한국어');
    expect(inLocale('de', () => msg('menu.view.langKorean.label'))).toBe('한국어');
    expect(inLocale('es', () => msg('menu.view.langKorean.label'))).toBe('한국어');
    expect(inLocale('pt-BR', () => msg('menu.view.langKorean.label'))).toBe('한국어');
    expect(inLocale('zh-CN', () => msg('menu.view.langKorean.label'))).toBe('한국어');
    expect(inLocale('ru', () => msg('menu.view.langKorean.label'))).toBe('한국어');
    expect(inLocale('ja', () => msg('menu.view.langKorean.label'))).toBe('한국어');
    expect(ko('menu.view.langKorean.tip')).toBe('인터페이스를 한국어로 표시');
    expect(inLocale('en', () => msg('menu.view.langKorean.tip'))).toBe('Show the interface in Korean');
    expect(inLocale('fr', () => msg('menu.view.langKorean.tip'))).toBe("Afficher l'interface en coréen");
    expect(inLocale('de', () => msg('menu.view.langKorean.tip'))).toBe('Oberfläche auf Koreanisch anzeigen');
    expect(inLocale('es', () => msg('menu.view.langKorean.tip'))).toBe('Mostrar la interfaz en coreano');
    expect(inLocale('pt-BR', () => msg('menu.view.langKorean.tip'))).toBe('Mostrar a interface em coreano');
    expect(inLocale('zh-CN', () => msg('menu.view.langKorean.tip'))).toBe('以韩语显示界面');
    expect(inLocale('ru', () => msg('menu.view.langKorean.tip'))).toBe('Показать интерфейс на корейском');
    expect(inLocale('ja', () => msg('menu.view.langKorean.tip'))).toBe('インターフェースを韓国語で表示');
    // THE EIGHT PICKS THAT WERE ALREADY HERE, read off the KOREAN side: each label still names ITSELF ('English', 'Français',
    // 'Deutsch', 'Español', 'Português', 中文, 'Русский', 日本語) while each TOOLTIP is written in Korean, because a tooltip says
    // what pressing the entry does to the screen this reader is looking at.
    expect(ko('menu.view.langEnglish.label')).toBe('English');
    expect(ko('menu.view.langEnglish.tip')).toBe('인터페이스를 영어로 표시');
    expect(ko('menu.view.langFrench.label')).toBe('Français');
    expect(ko('menu.view.langFrench.tip')).toBe('인터페이스를 프랑스어로 표시');
    expect(ko('menu.view.langGerman.label')).toBe('Deutsch');
    expect(ko('menu.view.langGerman.tip')).toBe('인터페이스를 독일어로 표시');
    expect(ko('menu.view.langSpanish.label')).toBe('Español');
    expect(ko('menu.view.langSpanish.tip')).toBe('인터페이스를 스페인어로 표시');
    expect(ko('menu.view.langPortuguese.label')).toBe('Português');
    expect(ko('menu.view.langPortuguese.tip')).toBe('인터페이스를 포르투갈어로 표시');
    expect(ko('menu.view.langChinese.label')).toBe('中文');
    expect(ko('menu.view.langChinese.tip')).toBe('인터페이스를 중국어로 표시');
    expect(ko('menu.view.langRussian.label')).toBe('Русский');
    expect(ko('menu.view.langRussian.tip')).toBe('인터페이스를 러시아어로 표시');
    expect(ko('menu.view.langJapanese.label')).toBe('日本語');
    expect(ko('menu.view.langJapanese.tip')).toBe('인터페이스를 일본어로 표시');
    // THE SUBMENU PARENT and the row the STAGE C toggle left behind. THE CHOICE NAMED HERE RATHER THAN SLIPPED
    // THROUGH: the parent's Korean label reads '언어: 한국어', naming the language the screen IS answering in its
    // own script the way `ja`, `zh` and `ru` do -- and the `de` / `es` / `pt` rows of the same key name English
    // instead, EXACTLY AS COMMITTED: this act added a value to them and rewrote none of them, because committed
    // text is corrected below and not over.
    expect(ko('menu.view.language.label')).toBe('언어: 한국어');
    expect(ko('menu.view.language.tip')).toBe('인터페이스를 프랑스어로 전환');
    expect(ko('menu.view.languageSubmenu.tip')).toBe('인터페이스 언어 선택');
    // THE REST OF THE SAMPLE. Where the framework owns a word this hand took the FRAMEWORK'S: '취소', '닫기' and
    // '값 없음' are `label.cancel`, `label.close` and `label.noValue` read out of `node_modules/quasar/lang/ko-KR.js`
    // at this stop. This act has ONE such match more than `ja` had: '확인', the word this dictionary writes for
    // `common.button.confirm.label`, is the same string the pack writes for `label.ok` -- named here because a
    // borrow is a decision, and a match is not a borrow unless it is said.
    expect(ko('dialog.note.deleteAsk.copy')).toBe('이 노트를 삭제하시겠습니까?');
    expect(ko('common.button.cancel.label')).toBe('취소');
    expect(ko('common.button.confirm.label')).toBe('확인');
    expect(ko('attachment.table.type.label')).toBe('종류');
    expect(ko('tree.panel.title.label')).toBe('트리 노드');
    expect(ko('common.state.deleted.label')).toBe('삭제됨');
    expect(ko('search.bar.placeholder.copy')).toBe('노트 검색...');
    expect(ko('history.preview.loading.copy')).toBe('# 불러오는 중');
    expect(ko('layout.mode.assistant.label')).toBe('AI');
    expect(ko('page.notFound.image.label')).toBe('찾을 수 없음');
    expect(ko('history.preview.noValue.copy')).toBe('값 없음');
    // THE COUNT, read off the key list rather than derived: 288 of the 293 rows answer Korean with at least one
    // character OUTSIDE plain ASCII -- the SAME pattern as the earlier rows: the Hangul itself, the language
    // labels carrying an accented letter, the Cyrillic answer of 'Русский', 中文, 日本語 and 한국어 itself, and the
    // em dashes and ellipsis. THE FIVE ROWS THAT ANSWER KOREAN IN PLAIN ASCII ARE NAMED, and they are the SAME
    // FIVE the Chinese, Russian and Japanese rows name: 'English', 'Deutsch', 'URL = ', 'AI' and 'NoteNode'.
    const koreanNonAscii = MESSAGE_KEYS.filter((key) => /[^\x00-\x7F]/.test(ko(key)));
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 288 -> 293, all FIVE new
       `ko` values outside plain ASCII, and `menu.view.langEnglish.label` ('English') is still counted as ASCII
       here. The four non-ASCII counts of the last four locales are the SAME number, 293, as they have been at
       every act. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT): 293 -> 301, all EIGHT new `ko` values outside plain
       ASCII, 'English' still counted as ASCII here, and the four non-ASCII counts are the SAME number, 301. */
    expect(koreanNonAscii.length).toBe(305);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C): 301 -> 302 -- the new row's `ko` value (삭제한 태그 표시) joins the count
       and the re-word (비활성으로 표시 to 삭제) moved a row from counted to counted. 'English' is still counted as
       ASCII here, and 307 - 5 named rows = 302, the same number all four of these counts answer. */
    expect(koreanNonAscii).toContain('menu.view.langKorean.label');
    expect(koreanNonAscii).not.toContain('menu.view.langEnglish.label');
    // THE OTHER HALF OF THE CLAIM, pinned as the ABSENCE it is: 291 rows gained a ninth value in place, and NO key
    // joined or left them except this language's own two. And the padding the hand gave the eight monospaced
    // `history.folder.row*` labels is pinned by the answers below: Korean pads to its OWN longest label (3
    // characters, `이름:`) plus one spare column, so every one of those labels stands on FOUR columns -- the same
    // decision `zh` (4), `ru` (11 columns) and `ja` (5) record: a width PER LANGUAGE, not one width for the whole family.
    expect(ko('history.folder.rowFolder.copy')).toBe('폴더: ');
    expect(ko('history.folder.rowParent.copy')).toBe('부모: ');
    expect(ko('menu.note.delete.label')).toBe('삭제');
    expect(ko('menu.note.delete.tip')).toBe('노트 삭제 (Alt+D/Cmd+D)');
    // ONE READ-BACK FROM AN OLDER ACT, so this row cannot pass on a value it did not check: the Japanese side of the two rows
    // this act added stands as the JAPANESE row above pins them, and the Russian side of a row this act touched stands too.
    expect(inLocale('ja', () => msg('menu.view.langKorean.tip'))).toBe('インターフェースを韓国語で表示');
    expect(inLocale('ru', () => msg('menu.note.delete.tip'))).toBe('Удалить заметку (Alt+D/Cmd+D)');
  });

  it('msg reads the locale at CALL time, so the same call answers a different language after a press', () => {
    initAppLocale({ env: {}, storage: fakeStorage() });
    expect(msg('menu.group.help.label')).toBe('Help');
    const storage = fakeStorage();
    setAppLocale('fr', storage);
    expect(msg('menu.group.help.label')).toBe('Aide');
    expect(storage.writes).toEqual(['fr']);
    setAppLocale('en', storage);
    expect(msg('menu.group.help.label')).toBe('Help');
    expect(storage.writes).toEqual(['fr', 'en']);
  });

  it('the two menu files hold NO `label:` or `tooltip:` literal left, and every one of them asks the dictionary', () => {
    // The claim is a COUNT over the source text, the way this tree checks an ownership claim anywhere else.
    expect(count(menuGroupsFileSource, "label: '")).toBe(0);
    expect(count(menuGroupsFileSource, "tooltip: '")).toBe(0);
    expect(count(screenAndSessionFileSource, "label: '")).toBe(0);
    expect(count(screenAndSessionFileSource, "tooltip: '")).toBe(0);
    // MEASURED as written, not derived from a plan: 20 labels (18 entry labels in the `Node` and `Note` groups
    // plus their 2 group labels) and 18 tooltips in the first file; 15 labels and 11 tooltips in the second.
    // RE-POINTED 2026-11-07 (`R8.3` STAGE C, the language entry that comment named): it landed, and both counts
    // of the SECOND file moved by one -- 15 became 16 and 11 became 12, because the switch carries a label AND a
    // tooltip. Re-taken from the file: `grep -c` answers 16 and 12.
    // RE-POINTED THE SAME DAY by `R8.3` GERMAN: 16 became 18 and 12 became 14 in the SECOND file -- one toggle
    // entry out (2 asks), three language entries in (6 asks).
    // RE-POINTED A THIRD TIME in the same day by `R8.3`'S SUBMENU: 18 / 14 became 19 / 15 -- one ask joins each
    // half, both of them the OPENING (its reused `language.label`, its new `languageSubmenu.tip`).
    // RE-POINTED A FOURTH TIME in the same day by `R8.3` SPANISH: 19 / 15 became 20 / 16 -- both asks are the
    // FOURTH PICK (`menu.view.langSpanish.label` / `.langSpanish.tip`), written the way the three above it are:
    // a `label:` ask, a `tooltip:` ask and a `setAppLocale('es')` command in the same entry.
    // RE-POINTED A FIFTH TIME in the same day (`R8.3` SPANISH): 19 / 15 became 20 / 16 again -- this re-point
    // restates the FOURTH, and it is kept beside it as written.
    // RE-POINTED 2026-11-08 by `R8.3` PORTUGUESE ("ok now let's do the Portuguese"): 20 / 16 became 21 / 17 -- the
    // FIFTH PICK, the Spanish shape again. RE-POINTED 2026-11-08 by `R8.3` CHINESE ("Yes for languages the limit
    // does not make sense. Ok start the job"): 21 / 17 became 22 / 18 -- the SIXTH PICK, same shape.
    // RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- "ru done, start ja"): 23 / 19 became 24 / 20 -- the SEVENTH PICK, same shape.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- "close ja, start next item"): 24 / 20 became 25 / 21
    // -- the EIGHTH PICK, same shape.
    // THROUGH EVERY RE-POINT the FIRST file's 20 / 18 are UNCHANGED: no language entry joined it, counted at each
    // stop in `useMenu.test.ts` by the same `grep -c` this test mirrors.
    expect(count(menuGroupsFileSource, "label: msg('menu.")).toBe(20);
    expect(count(menuGroupsFileSource, "tooltip: msg('menu.")).toBe(18);
    expect(count(screenAndSessionFileSource, "label: msg('menu.")).toBe(25);
    expect(count(screenAndSessionFileSource, "tooltip: msg('menu.")).toBe(21);
  });

  it('the dictionary stays a file this project can read, pinned as data (the 250-line AIM, now named and not held) (MEASURED 2026-11-07 as written)', () => {
    // RE-POINTED 2026-11-07 (`R8.3` GROUP C): the file is 276 lines, and it crosses the D20 aim of 250 HERE, in
    // the commit the plan projected it would. That is the owner's ruling of 2026-11-07, his word "Dictionary can
    // be big as needed" (`docs/P8-PLAN.md` section 21, ledger block `p6_r796`): `src/i18n/messages.ts` stays the
    // ONE dictionary and `msg()` the ONE lookup, with NO per-surface split. `scripts/gate.sh`'s census NAMES
    // `src/i18n/messages.ts` among the non-test files over 250 lines from this commit on -- it names, it does not
    // fail. The exact count is pinned here, so the next tranche moves a NUMBER and not a feeling. 276 became 291
    // in the commit that wrote this file's own header paragraph naming what group C moved and what is still
    // outside -- fifteen lines of it.
    // RE-POINTED 2026-11-07 (`R8.3`, the rest of the dialogs): 291 became 383, and the 92 divide as measured: 73
    // lines are the 35 dictionary rows this act wrote plus the comment block above them (three of those rows are
    // sentences long enough to need a line each -- `dialog.permission.body.copy`, `dialog.about.body.copy`,
    // `dialog.diff.header.copy`), and 19 lines are this file's own NEW header paragraph -- NEW text beside the
    // committed text, per the house rule that a record is corrected below it and not rewritten.
    // RE-POINTED A SECOND TIME in the same day (`R8.3`, the help page): 383 became 533 -- 46 rows plus their
    // comment block plus the NEW header paragraph. 283 lines over the aim; naming is not failing.
    // RE-POINTED A THIRD TIME in the same day (`R8.3`, the history tranche): 533 became 678 -- 37 rows plus their
    // comment blocks plus the NEW header paragraph. 428 lines over the aim.
    // RE-POINTED A FOURTH TIME in the same day (`R8.3` GROUP D): 678 became 741, `git diff --numstat` 63 / 0 -- a
    // pure append, not one committed line removed: the 12 rows (four of them long enough to need a line each in
    // each language -- 12 rows are not 12 lines), their comment blocks and the NEW header paragraph. 491 over.
    // RE-POINTED A FIFTH TIME in the same day (`R8.3` GROUP B): 741 became 803, `git diff --numstat` 62 / 0 -- a
    // pure append, the closing `satisfies` line not rewritten. The 62: 32 lines of rows, 16 comment lines, 14 of
    // the NEW header paragraph, 1 blank. A first reading of this act wrote 71 / 1; the measurement says 62 / 0 and
    // this is this hand's own new text, so the number is corrected rather than left standing. 553 over.
    // RE-POINTED A SIXTH TIME in the same day (`R8.3` GROUP A): 803 became 852, `git diff --numstat` 49 / 0 -- a
    // pure append again. The 49: 17 lines of rows, 16 comment lines, 15 of the NEW header paragraph, 1 blank. 602 over.
    // RE-POINTED A SEVENTH TIME in the same day (`R8.3` GERMAN): 852 became 1126, and this is the FIRST re-point
    // of this family that is NOT a pure append -- `git diff --numstat` answers 454 / 180, and the 180 removals are
    // 174 dictionary rows prettier re-wrapped from one line into three (a third value pushed 37 of the 174 past
    // prettier's 120-column printWidth), the `satisfies` line the type demanded, and 5 comment lines re-opened.
    // THE WORDS OF THOSE ROWS ARE BYTE-FOR-BYTE WHAT THEY WERE -- `en` and `fr` untouched, a `de` value added --
    // and only the line breaks moved, which is said here rather than left for the next hand to find in a diff. 874 over.
    /* RE-POINTED AN EIGHTH TIME in the same day (`R8.3` GROUP E): 1126 became 1191, `git diff --numstat` 65 / 0
       -- a pure append: 35 lines of rows (7 rows x 5 lines), 12 comment lines naming the rows and the unit this
       act did NOT key, 17 lines of the NEW header paragraph, 1 blank. 941 over. */
    /* RE-POINTED A NINTH TIME in the same day (`R8.3`, THE SUBMENU): 1191 became 1205, `git diff --numstat` 14 / 0
       -- a pure append: 4 comment lines plus the 10 lines the new row brings. 955 over. */
    /* RE-POINTED A TENTH TIME in the same day (`R8.3`, GROUP D's LEFTOVER SENTENCE): 1205 became 1223,
       `git diff --numstat` 18 / 0 -- a pure append: a 12-line comment block naming the cut and what was NOT keyed,
       the 5 lines the first row brings, the 1 line the second, 1 blank. 973 over. */
    /* RE-POINTED AN ELEVENTH TIME in the same day (`R8.3`, the twelve sentences of census #4): 1223 became 1294,
       `git diff --numstat` 71 / 0 -- a PURE APPEND for the third stop running: a 13-line comment block naming the
       census blind spot and the cut, the 11 five-line rows, the 2 one-line rows, and their separators. 1,044 over. */
    /* RE-POINTED A TWELFTH TIME in the same day (`R8.3`, SPANISH -- "yes, one at a time in the given order"):
       1,294 became 1,639 and `git diff --numstat` answers 489 / 144 -- THE SECOND NON-PURE-APPEND of this row, and
       the 144 removals are named rather than left for a later hand to find in a diff: 143 dictionary rows that had
       been written on ONE line (103 stay one line, gaining their `es` value inline; 40 are re-wrapped by prettier
       into a five-line block because a fourth value pushed them past its 120-column printWidth) PLUS the closing
       `satisfies` line the type demanded, which now names four locales. THE WORDS OF THE ROWS THIS ACT DID NOT ADD
       ARE BYTE FOR BYTE WHAT THEY WERE -- `en`, `fr` and `de` untouched, a fourth value added -- which is what
       every value pin in this file proves row by row. 1,389 over the aim; naming is not failing, per his word
       "Dictionary can be big as needed", the ruling that keeps this ONE dictionary the dictionary. */
    /* RE-POINTED A THIRTEENTH TIME (2026-11-08, `R8.3` PORTUGUESE -- "ok now let's do the Portuguese"): 1,639
       became 2,125, `git diff --numstat` 593 / 107 -- THE THIRD NON-PURE-APPEND: 104 removals are 104 dictionary
       rows that had been written on ONE line (63 stay one line with their `pt:` value inline; 41 prettier
       re-wrapped into five-line blocks), the closing `satisfies` line (five locales now), the last line of `msg`'s
       own committed comment block (this act continued it rather than shortening it), and the one `return` line
       `msg` used to spell -- `row[locale]`, which answered `undefined` for a locale spelled `pt-BR` and is named
       in full in `src/i18n/messages.ts` above the line that replaced it. THE WORDS OF THE ROWS THIS ACT DID NOT
       ADD ARE BYTE FOR BYTE WHAT THEY WERE -- a fifth value added in place, every value pin unmoved. 1,875 over. */
    /* RE-POINTED 2026-11-08 (`R8.3`, CHINESE -- "Yes for languages the limit does not make sense. Ok start the
       job"): 2,125 became 2,611, `git diff --numstat` 552 / 66 -- NOT a pure append; the 66 removals are the 63
       dictionary rows that used to sit on ONE line (33 still do with a sixth value inline, 30 prettier re-wrapped
       into eight lines), the `satisfies` line (SIX locales now) and the `MESSAGE_LOCALE_FIELDS` type line (a sixth
       field). Measured at this stop: every one of the 285 old rows read for its `en`, `fr`, `de`, `es`, `pt` value,
       0 moved -- only LINE BREAKS moved. 2,361 over. */
    /* RE-POINTED 2026-11-08 (`R8.3`, JAPANESE -- "ru done, start ja"): 3,102 became 3,514 and `git diff
       --numstat` reads this file at 426 / 14 -- NOT a pure append. 32 of those 426 lines are this file's OWN NEW
       header paragraph, which names what this act moved; the dictionary job itself is the other 394,
       `docs/P8-PLAN.md` section 29 having measured that half at 394 / 14 with the header paragraph still owed --
       so the number pinned below is the WHOLE file at this stop, header included, re-taken here rather than
       inherited from that stop. THE 14 removed lines are the dictionary rows that used to sit on ONE line: 12 of
       the 289 rows stood on one line before this act, 8 no longer do and 4 still do, because an eighth value
       crosses prettier's 120-column printWidth; the 277 rows already across several lines gained exactly one line
       each -- measured row by row, before and after. The `satisfies` line (EIGHT locales, a ten-line block) and
       the `MESSAGE_LOCALE_FIELDS` line (an eighth field) are part of the removed half. Measured: every one of the
       289 old rows read for its `en`, `fr`, `de`, `es`, `pt`, `zh` and `ru` value against `git show HEAD:` for the
       same file, 0 moved -- only LINE BREAKS moved. 3,264 lines over the aim; naming is not failing, per his word
       "Dictionary can be big as needed". ONE MEASUREMENT IS SAID HERE RATHER THAN SMOOTHED: the row-by-row value
       census this act re-takes answers 2,023 filled language fields before and 2,328 after, counting one pair per
       row per language, and it does NOT reproduce the line-scan census the plan's own sections 27 and 28 record
       for the Chinese and Russian acts (1,726 -> 2,028), because that scan also matched five field-like strings
       sitting outside the dictionary rows. The correction lives in `docs/P8-PLAN.md` section 29; the earlier numbers stand there exactly as written. */
    /* RE-POINTED 2026-11-08 (`R8.3`, KOREAN -- "close ja, start next item", ko being the FOURTH and LAST of the
       four named): 3,514 became 3,903, `git diff --numstat` 395 / 6 -- NOT a pure append. The 6 removals: the FOUR
       rows that used to sit on ONE line (1 -- `common.yes.label` -- is still one line with its ninth value inline;
       3 -- `common.no.label`, `common.word.and.copy`, `layout.mode.assistant.label` -- prettier re-wrapped into
       eleven lines each), the `MESSAGE_LOCALE_FIELDS` type line (NINE fields) and one line of that map's comment
       block, which this act continued. THE 395 insertions: 293 `ko:` field lines; 20 lines for the 2 new rows
       beyond their `ko:` value; 30 for the 3 re-wrapped rows; 1 line keeping `common.yes.label` on one line; ONE
       line joined INSIDE the `satisfies` block (`ko: string;`, which makes it FOURTEEN lines and removed NONE of
       it -- the paragraph above this one calls the same block a rewrite of eleven lines, and the diff answers an
       append into fourteen, so the difference is written here instead of quietly taken); the new `'ko-KR': 'ko',`
       mapping line; the re-pointed type line; and 48 lines of comment. Measured: every one of the 291 old rows
       read for its eight values against `git show HEAD:`, 0 moved. 3,653 over. TWO MEASUREMENTS ARE SAID HERE
       RATHER THAN SMOOTHED. (1) The row-by-row value census re-taken at this stop answers 2,328 filled language
       fields before and 2,637 after (291 rows x 8 languages, then 293 x 9), and it does NOT reproduce the
       line-scan census the plan's sections 27 and 28 record (1,726 -> 2,028) -- the same blind spot named above,
       unchanged. (2) THREE LINES OF THIS FILE'S LINE COUNT ARE THIS HAND'S FIX OF THIS HAND'S OWN UNCOMMITTED
       TEXT: `docs/P8-PLAN.md` section 32 measured `messages.ts` at 3,900 with `git diff --numstat` 392 / 6, and
       before anything was committed this hand replaced two sentences of the file's own Korean header paragraph --
       one calling the `satisfies` block a REWRITE of ELEVEN lines when the block stands FOURTEEN, one mangled by a
       scratch script into "a bare 'ko   row" -- which lands 3 comment lines and moves the file to 3,903 and the
       numstat to 395 / 6. The plan's number stands in the plan as written; the pin below follows the file. */
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1): 3,903 -> 3,981, 78 lines
       added / 0 removed -- the five new rows landed as a NEW group with its own header paragraph, so every row
       this file already held stands byte for byte. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT): 3,981 -> 4,096, 115 LINES ADDED AND 0 REMOVED --
       eight new rows of eleven lines each (88) and one new header paragraph of 27 lines, beside the five rows
       `9674fac` landed. */
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags): 4,096 -> 4,127, 40 lines added and 9 removed
       -- a NET of 31, and the 9 removals are named rather than left in a diff: the NINE old VALUES of one
       existing key (`tags.manage.markInactive.copy`), re-worded on the owner's word, its key line and its braces
       untouched. The 40: ONE new row of 11 lines, 20 lines of comment written as a NEW block beside the group's
       committed paragraph (15) and above the new row (5), and the 9 new VALUES. NO other row moved a character.
       The file's own line count is a census and not a limit (his word, on record in the row above: "Dictionary
       can be big as needed"). Read off `git diff --numstat` at this stop and re-taken from the run. */
    expect(lines(messagesFileSource)).toBe(EXPECTED_LINES['i18n/messages.ts']);
    /* RE-POINTED 2026-11-10 (`ASK 124` ANSWERED "A" -- `src/i18n/messages.ts` SPLIT AT ITS NAMESPACE SEAM, so this
       `?raw` read now reads a COMPOSER): 4,127 -> 466. THE DICTIONARY DID NOT SHRINK; ITS FILE DID. Measured off
       `git show HEAD:` and off the written file, never inherited: the header `1-336` stands BYTE FOR BYTE; a NEW
       comment block `337-354` names the split and the owner's word; `355-382` are 28 imports (the `MessageRow`
       type and the 27 namespace modules); `384-412` assemble `const MESSAGES = { ...menuGroup, ... } satisfies
       Record<string, MessageRow>;`; and `414-466` are the helpers -- `MessageKey`, `MESSAGE_KEYS`,
       `MESSAGE_LOCALE_FIELDS`, `msg()` -- byte for byte from `:4075`-`:4127`. WHAT LEFT THE FILE: the ONE
       statement this file held at `:337`-`:4073` (3,737 lines, its body `:338`-`:4059` at 3,722) is now 27
       modules under `./messages/` (4,219 lines with their own headers) plus `./messages/row.ts` (17), and the move
       is CHECKED rather than trusted -- of the 307 keys, 0 answer a row text that differs from `git show HEAD:`
       for the same key; the body's 310 comment lines and 43 blank lines arrive as the same multiset (43 blanks
       became 27, which is what `npx prettier --write` did to the 16 files it NAMED -- it took one blank line out
       of each between the header comment and the import, and touched no row); and the 18,112 non-ASCII characters
       of the file answer 18,112 on the far side (171 in the composer + 17,941 in the modules). TWO SECOND-LEVEL
       CUTS WERE OWED, per the plan's "re-group any module over about 260 lines": `menuViewLanguage` stood 307
       lines and divided at the seam its OWN comments draw -- the submenu's words and the three entries it was
       built with (2026-11-07, 9 rows) against the six locales that arrived after them (2026-11-08, 12 rows) -- and
       `common.button.*` came out of `common`, which stood 262. So the board answers 27 modules and NOT the 25 the
       generator printed at the namespace seam alone, and the largest module now stands 243 (`tagsWords`), inside
       the gate's 250 aim. THE DICTIONARY'S OWN NUMBERS ARE UNMOVED AND THIS PIN NEVER READS THEM: 307 / 130 / 46
       / 131 are counted off `MESSAGE_KEYS` at RUNTIME, and the test beside this one pins the split itself. */
    expect(EXPECTED_LINES['i18n/messages.ts']).toBeGreaterThan(150);
  });

  it('GROUP C of `R8.3` (2026-11-07): 31 rows for the eight dialogs and their openers, pinned in BOTH languages', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    // The suffix families this tranche wrote, counted off the key list rather than off a plan.
    const suffix = (needle: string) => MESSAGE_KEYS.filter((key) => key.endsWith(needle)).length;
    // RE-POINTED 2026-11-07 (`R8.3`, the rest of the dialogs): 51 / 30 / 16 became 80 / 30 / 22 -- 29 `.label` and
    // 6 `.copy` and no `.tip`: a tooltip is a hover word, and every string the dialogs left was a heading, a label,
    // a button or a sentence.
    // RE-POINTED 2026-11-07 in the same day (`R8.3`, the history tranche): 97 / 30 / 51 became 105 / 30 / 80 --
    // 8 `.label` and 29 `.copy` and no `.tip`: a table header, a cell word, a pane's answer and the sentences
    // around the two numbers a diff line names.
    // RE-POINTED A THIRD TIME in the same day (`R8.3` GROUP D): 105 / 30 / 80 became 107 / 32 / 88 -- 2 `.label`,
    // 2 `.tip` and 8 `.copy`, the FIRST `.tip` since stage C. The two hover words are this application's own words
    // on two toolbar buttons IT built, which is the only reason they can be keyed at all: Vditor's own chrome is
    // not a literal of this app and belongs to no row of this dictionary (the measured wall `R4` names, ruled and unwritten).
    // RE-POINTED A FOURTH TIME in the same day (`R8.3` GROUP B): 107 / 32 / 88 became 114 / 35 / 92 -- 7 `.label`
    // (a chip names which mode the screen is in, which is a label and not a tooltip), 3 `.tip`, 4 `.copy` (the
    // `Selection cleared` family). The four REUSED asks add nothing: they land on rows these counts already held.
    // RE-POINTED A FIFTH TIME in the same day (`R8.3` GROUP A): 114 / 35 / 92 became 121 / 35 / 96 -- 7 `.label`,
    // 0 `.tip` -- the two toggle words are an `aria-label` and a `title` ATTRIBUTE of buttons that carry NO hover
    // text today, and adding hover text to a button would change what the screen shows rather than translate it --
    // and 4 `.copy`. The two REUSED asks add nothing.
    // RE-POINTED A SIXTH TIME in the same day (`R8.3` GERMAN): 121 / 35 / 96 became 124 / 38 / 96 -- SIX new rows,
    // 3 `.label` and 3 `.tip`, all six the three language entries the owner ruled. `.copy` is UNCHANGED at 96
    // because German added VALUES to rows and not new rows.
    /* RE-POINTED A SEVENTH TIME in the same day (`R8.3` GROUP E): 124 / 38 / 96 became 124 / 38 / 103. Every one
       of the 7 rows is `.copy` -- `R2`'s ruling is what makes a refusal and a failed re-read keyable at all, and
       this tranche uses it harder than any before it. `.label` and `.tip` are UNCHANGED: no heading and no hover word. */
    /* RE-POINTED AN EIGHTH TIME in the same day (`R8.3`, THE SUBMENU): 124 / 38 / 103 became 124 / 39 / 103 --
       the one new row is a hover word, so it joins `.tip` and nothing else; the parent's label is a row already held. */
    /* RE-POINTED A NINTH TIME in the same day (`R8.3`, GROUP D's LEFTOVER SENTENCE): 124 / 39 / 103 became
       124 / 39 / 105 -- both new rows are sentences a user is shown, exactly what `R2` says `.copy` is for. */
    /* RE-POINTED A TENTH TIME in the same day (`R8.3`, the twelve sentences of census #4): 124 / 39 / 105 became
       124 / 39 / 118 -- all thirteen new rows are `.copy`: sentences a user is shown when something failed. */
    /* RE-POINTED 2026-11-07 (`R8.3`, SPANISH): 124 / 39 / 118 became 125 / 40 / 118 -- ONE new `.label` and ONE
       new `.tip`, NO new `.copy`: this act added a LANGUAGE, not a sentence. The 31 rows of group C this test is
       named for stand exactly as pinned, and none of them gained or lost a suffix. */
    /* RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE -- "ok now let's do the Portuguese"): 125 / 40 / 118 became 126 /
       41 / 118 -- the Spanish shape exactly: adding a LANGUAGE moves two rows of the hover and label families;
       adding a SENTENCE moves the `.copy` family. */
    /* RE-POINTED 2026-11-08 (`R8.3`, CHINESE -- "Yes for languages the limit does not make sense. Ok start the
       job"): 126 / 41 / 118 became 127 / 42 / 118 -- the same shape again. */
    // RE-POINTED 2026-11-08 (`R8.3`, RUSSIAN and then JAPANESE -- "ru done, start ja"): 127 / 42 / 118 became 128 /
    // 43 / 118 in the RUSSIAN act and 129 / 44 / 118 in the JAPANESE act -- the same shape each time.
    // RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, KOREAN -- "close ja, start next item"): 129 / 44 / 118 became
    // 130 / 45 / 118 (`menu.view.langKorean.label` / `.tip`) -- the same shape as the five acts before it.
    expect(suffix('.label')).toBe(130);
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act), the SECOND of the two `.tip` counts: 46 became 47,
    // by the same ONE row the count above names.
    expect(suffix('.tip')).toBe(47);
    /* RE-POINTED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags -- the SECOND of the two `.tip` counts this file
       holds, moved beside its twin under the suffix-group header above and by the same ONE row): 45 -> 46. `.label`
       stands at 130 unchanged; `.copy` stands at 131 unchanged below -- this act's dictionary budget in one
       sentence: it wrote a HOVER WORD and re-used five rows this dictionary already held
       (`common.tick.showDeleted.label`, `common.state.deleted.label`, `common.button.restore.label`, and the two
       `common.button.close.label` / `common.button.*` habits of the card), and it wrote NO sentence. */
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1, the SECOND of the two
       `.copy` counts this file holds): 118 -> 123 for the same reason the one under the suffix-group header moved. */
    /* RE-POINTED 2026-11-09 (`P8` TAGS, THE TAG MANAGER ACT): 123 -> 131, the eight new `.copy` rows. `.label` and
       `.tip` stand UNCHANGED at 130 and 45: a dialog title, an empty-list answer, a placeholder, a control word
       and a state word are neither a menu label nor a tooltip under `R2`'s mix. */
    expect(suffix('.copy')).toBe(133);
    // A heading, in both languages -- and the FR side is the SAME phrase the menu already uses for the same verb.
    expect(en('dialog.node.new.label')).toBe('New Node');
    expect(fr('dialog.node.new.label')).toBe('Nouveau nœud');
    expect(en('dialog.note.delete.label')).toBe('Delete Note');
    expect(fr('dialog.note.delete.label')).toBe('Supprimer une note');
    // `.copy` is what a sentence is keyed as, and the sentence a user is asked before pressing a button.
    expect(en('dialog.note.deleteAsk.copy')).toBe('Are you sure you want to delete this note?');
    expect(fr('dialog.note.deleteAsk.copy')).toBe('Voulez-vous vraiment supprimer cette note ?');
    expect(en('dialog.delete.undoLater.copy')).toBe('You can undo this later.');
    expect(fr('dialog.delete.undoLater.copy')).toBe('Vous pourrez annuler cela plus tard.');
    // The `R3` ruling, pinned: these two buttons are THIS APP'S WORDS, and Quasar's live pack is not asked for them.
    // Quasar answers `cancel: 'Annuler'` and `close: 'Fermer'` and `ok: 'OK'` -- it has no word for 'Confirm' at all,
    // so borrowing it would have renamed 'Confirm' to 'OK' in both languages.
    expect(en('common.button.cancel.label')).toBe('Cancel');
    expect(fr('common.button.cancel.label')).toBe('Annuler');
    expect(en('common.button.confirm.label')).toBe('Confirm');
    expect(fr('common.button.confirm.label')).toBe('Confirmer');
    // A refusal that THREE opener files raise, as one row (the census counts a shared sentence once, not per file).
    expect(en('alert.titleEmpty.copy')).toBe('The title cannot be empty!');
    expect(fr('alert.titleEmpty.copy')).toBe('Le titre ne peut pas être vide !');
    expect(en('alert.rootNodeUndeletable.copy')).toBe('The root node cannot be deleted: the tree needs a root.');
    expect(fr('alert.rootNodeUndeletable.copy')).toBe(
      "Le nœud racine ne peut pas être supprimé : l'arborescence a besoin d'une racine.",
    );
    // The unsaved-changes guard: one dialog, three strings, asked by every route that can throw away work in progress.
    expect(en('dialog.unsaved.title.label')).toBe('Unsaved Changes');
    expect(en('dialog.unsaved.ask.copy')).toBe('You have unsaved changes. Do you want to discard them?');
    expect(en('dialog.unsaved.discard.label')).toBe('Discard');
    expect(fr('dialog.unsaved.discard.label')).toBe('Abandonner');
  });

  it('GROUP C moved (2026-11-07): the eight dialogs and their six openers hold NONE of the moved literals, and they ask the dictionary', () => {
    // A count over source text (G48: `split`, never a constructed RegExp), the way every other ownership claim in
    // this tree is taken. `msg('` is the ask; the four needles on the right are the shapes the strings used to have.
    const dialogs: [string, string, number][] = [
      ['features/node/NewNodeDialog.vue', newNodeDialogSource, 5],
      ['features/node/RenameNodeDialog.vue', renameNodeDialogSource, 4],
      ['features/node/DeleteNodeDialog.vue', deleteNodeDialogSource, 5],
      ['features/move/MoveFolderDialog.vue', moveFolderDialogSource, 4],
      ['features/note/NewNoteDialog.vue', newNoteDialogSource, 5],
      ['features/note/RenameNoteDialog.vue', renameNoteDialogSource, 4],
      ['features/note/DeleteNoteDialog.vue', deleteNoteDialogSource, 5],
      ['features/note/MoveNoteDialog.vue', moveNoteDialogSource, 4],
    ];
    for (const [name, source, asks] of dialogs) {
      expect(count(source, "msg('"), name).toBe(asks);
      expect(count(source, 'label="Cancel"'), name).toBe(0);
      expect(count(source, 'label="Confirm"'), name).toBe(0);
      expect(count(source, 'label="Title"'), name).toBe(0);
      expect(count(source, 'label="New Name"'), name).toBe(0);
      expect(count(source, 'label="New Title"'), name).toBe(0);
    }
    // The openers spoke their refusals as `alert('...')` literals. Now every one of them is `alert(msg('...'))`,
    // so the shape `alert('` answers ZERO in all six -- while `alert(` itself still answers one per refusal, which
    // is what the opener tests read back through their recorded `h.alerts`.
    /* RE-POINTED 2026-11-07 (`R8.3`, GROUP D's LEFTOVER SENTENCE): two of the six openers grew their asks --
       `useNoteConfirmHandlers.ts` 3 became 5 and `useNoteRenameAndMoveDialogs.ts` 2 became 6, because each failure
       fallback now asks the new pair once per site. The four other openers are unchanged. */
    /* RE-POINTED A SECOND TIME in the same day (`R8.3`, the twelve sentences of census #4): FOUR of the six openers
       grew -- `useNoteConfirmHandlers.ts` 5 -> 6, `useNewNodeDialog.ts` 2 -> 3, `useNodeRenameAndDeleteDialogs.ts`
       3 -> 5 (its rename AND its delete half) and `useMoveFolderDialog.ts` 1 -> 2.
       `useNoteRenameAndMoveDialogs.ts` (6) and `useUnsavedChangesGuard.ts` (4) did NOT move. */
    const openers: [string, string, number][] = [
      ['features/note/useNoteConfirmHandlers.ts', noteConfirmHandlersSource, 6],
      ['features/node/useNewNodeDialog.ts', newNodeOpenerSource, 3],
      ['features/node/useNodeRenameAndDeleteDialogs.ts', nodeRenameAndDeleteSource, 5],
      ['features/note/useNoteRenameAndMoveDialogs.ts', noteRenameAndMoveSource, 6],
      ['features/move/useMoveFolderDialog.ts', moveFolderOpenerSource, 2],
      ['features/note/useUnsavedChangesGuard.ts', unsavedGuardSource, 4],
    ];
    for (const [name, source, asks] of openers) {
      expect(count(source, "msg('"), name).toBe(asks);
      expect(count(source, "alert('"), name).toBe(0);
    }
    // The guard's own four asks, counted. The needle is the ASK and not the absence of the old spelling for one
    // measured reason: this file's committed header still QUOTES the pre-move shape (`ok: { label: 'Discard' }`,
    // `cancel: { label: 'Cancel' }`) as the description of what it moved, and committed text is not rewritten here.
    expect(count(unsavedGuardSource, "title: msg('")).toBe(1);
    expect(count(unsavedGuardSource, "message: msg('")).toBe(1);
    expect(count(unsavedGuardSource, "ok: { label: msg('")).toBe(1);
    expect(count(unsavedGuardSource, "cancel: { label: msg('")).toBe(1);
  });

  it('THE REST OF THE DIALOGS of `R8.3` (2026-11-07): the 35 rows the eight dialog files now ask, pinned in ENGLISH AND FRENCH', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    // Every row this commit wrote, BOTH sides, taken from the dictionary rather than from this file's own words -- the
    // same rule the group C row above follows. Three of these sentences were invisible to the scratch census `docs/
    // P8-PLAN.md` section 21 names (its text-node rule stops at 220 characters and at any `{{ }}`), so pinning them
    // as text here is what makes the claim "they were already moved, not newly found" checkable.
    const rows: [Parameters<typeof msg>[0], string, string][] = [
      // The rows more than one dialog asks. `Close` is the one SIX dialogs share -- `About`, `Properties`,
      // `NetworkError`, `RestoreRefusal`, `Attachment` and `History`.
      ['common.button.close.label', 'Close', 'Fermer'],
      ['common.button.restore.label', 'Restore', 'Restaurer'],
      ['common.button.diff.label', 'Diff', 'Différence'],
      ['common.button.insert.label', 'Insert', 'Insérer'],
      ['common.button.logout.label', 'Log out', 'Se déconnecter'],
      ['common.history.label', 'History', 'Historique'],
      ['common.name.label', 'Name', 'Nom'],
      ['common.yes.label', 'Yes', 'Oui'],
      ['common.no.label', 'No', 'Non'],
      ['common.refusal.notAuthorized.copy', 'Not authorized', 'Non autorisé'],
      // The Properties dialog: which kind of row it was asked about, and the six lines under it.
      ['dialog.properties.noteTitle.label', 'Note properties', 'Propriétés de la note'],
      ['dialog.properties.folderTitle.label', 'Folder properties', 'Propriétés du dossier'],
      ['dialog.properties.identifier.label', 'Identifier', 'Identifiant'],
      ['dialog.properties.state.label', 'State', 'État'],
      ['dialog.properties.created.label', 'Created', 'Créé'],
      ['dialog.properties.revision.label', 'Write counter', "Compteur d'écriture"],
      ['dialog.properties.lastChanged.label', 'Last changed', 'Dernière modification'],
      // The two headlines `NetworkErrorDialog` chooses between, and the two lines drawn under the no-answer one.
      ['dialog.networkError.title.label', 'Network Error', 'Erreur réseau'],
      ['dialog.networkError.refused.label', 'Refused', 'Refusé'],
      ['dialog.networkError.body.copy', 'A network error occurred', 'Une erreur réseau est survenue'],
      ['dialog.networkError.messageLabel.label', 'Error Message:', "Message d'erreur :"],
      // The permission refusal: the paragraph the census could not see, and the second of its two buttons.
      [
        'dialog.permission.body.copy',
        'You are signed in, but this application turns away every address for a signed-in caller whose login does not carry the role it gates on. Nothing you asked for was done. The two buttons below are the ways out of this screen: end the session, or sign in again.',
        'Vous êtes connecté, mais cette application écarte chaque adresse pour un appelant connecté dont la connexion ne porte pas le rôle exigé. Rien de ce que vous avez demandé a été fait. Les deux boutons ci-dessous sont les deux sorties de cet écran : terminer la session, ou se connecter de nouveau.',
      ],
      ['dialog.permission.loginAgain.label', 'Log in again', 'Se reconnecter'],
      ['dialog.restore.refusal.copy', 'Restore refused', 'Restauration refusée'],
      // The attachments dialog: its heading, and the button that changes WHAT the table lists.
      ['dialog.attachments.title.label', 'Attachments and Uploads', 'Pièces jointes et envois'],
      ['dialog.attachments.scopeAll.label', 'All attachments', 'Toutes les pièces jointes'],
      ['dialog.attachments.scopeNote.label', 'This note', 'Cette note'],
      // The `About` dialog -- four of these are data the application states about itself, and they are rows too.
      ['dialog.about.title.label', 'About NoteNode', 'À propos de NoteNode'],
      ['dialog.about.user.label', 'User:', 'Utilisateur :'],
      [
        'dialog.about.body.copy',
        'NoteNode is an advanced note-taking application.',
        'NoteNode est une application avancée de prise de notes.',
      ],
      ['dialog.about.version.label', 'Version: 0.0.0', 'Version : 0.0.0'],
      ['dialog.about.author.label', 'Created by: Julien BOUCARON', 'Créée par : Julien BOUCARON'],
      // The diff pane inside History: its button, and the fixed words around the two moments it names.
      ['dialog.diff.close.label', 'Close diff', 'Fermer la comparaison'],
      [
        'dialog.diff.header.copy',
        'History diff, older saved version first: saved',
        "Comparaison des versions, la plus ancienne d'abord : enregistrée",
      ],
      ['dialog.diff.savedWord.label', 'saved', 'enregistrée'],
    ];
    expect(rows.length, 'rows pinned in BOTH languages').toBe(35);
    for (const [key, english, french] of rows) {
      expect(en(key), key).toBe(english);
      expect(fr(key), key).toBe(french);
    }
    // One row of this set was NOT written by this commit and is named so the count above is not read as 36: the
    // Properties dialog's first line asks the older `common.title.label` ('Title' / 'Titre') beside the `Name` row
    // above it -- `R8.3` group B's word, reused rather than duplicated.
    expect(en('common.title.label')).toBe('Title');
  });

  it('THE MOVE itself, `R8.3` (2026-11-07): the eight dialog files ASK the dictionary and hold NONE of the words they used to spell', () => {
    // A count over source text (G48: `split`, never a constructed RegExp), the same way the group C row above proves
    // its own move. `msg('` is the ask; the needles on the right of the second loop are the shapes the words had.
    const dialogs: [string, string, number][] = [
      ['components/AboutDialog.vue', aboutDialogSource, 6],
      ['components/PropertiesDialog.vue', propertiesDialogSource, 10],
      ['components/NetworkErrorDialog.vue', networkErrorDialogSource, 5],
      ['components/NotAuthorizedDialog.vue', notAuthorizedDialogSource, 4],
      ['components/RestoreRefusalDialog.vue', restoreRefusalDialogSource, 2],
      ['features/attachments/AttachmentDialog.vue', attachmentDialogSource, 7],
      ['features/history/HistoryDialog.vue', historyDialogSource, 7],
      ['features/history/HistoryDiffPane.vue', historyDiffPaneSource, 3],
    ];
    for (const [name, source, asks] of dialogs) {
      expect(count(source, "msg('"), name).toBe(asks);
    }
    // 41 asks in all, counted off the eight files rather than derived from a plan.
    // RE-POINTED 2026-11-07 in the same day (`R8.3`, the history tranche): `HistoryDialog.vue` 4 became 7 and the
    // family total 41 became 44 -- the three lines this dialog prints beside its heading are asked now, and the
    // file is the same file. The eight files and their count stand exactly as written.
    expect(dialogs.reduce((total, [, , asks]) => total + asks, 0)).toBe(44);
    // The SHARED `Close` row, pinned as the six dialogs it was made for. The diff pane is the seventh button in this
    // family and it says 'Close diff', which is a different string and a different row.
    const closeAsk = `:label="msg('common.button.close.label')"`;
    expect(dialogs.filter(([, source]) => count(source, closeAsk) === 1).length).toBe(6);
    // The old spellings, counted ZERO across all eight files. `History` is pinned as the heading it was, not as the
    // word: this file's own component names (`HistoryDiffPane`, `historyDialogVisible`) carry it and are not copy.
    for (const [name, source] of dialogs) {
      for (const old of [
        'label="Close"',
        'label="Log out"',
        'label="Log in again"',
        'label="Restore"',
        'label="Diff"',
        'label="Insert"',
        "'Note properties'",
        "'Folder properties'",
        ' Restore refused ',
        ' Attachments and Uploads ',
        '<q-card-section class="text-h6">History</q-card-section>',
      ]) {
        expect(count(source, old), `${name}: ${old}`).toBe(0);
      }
    }
  });

  it('THE HELP PAGE of `R8.3` (2026-11-07): the 46 rows `views/HelpPage.vue` now asks, pinned in ENGLISH AND FRENCH', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    // The English side is quoted FROM THE PAGE as it was before this act, so "the page still says what it said" is
    // a measurement and not a claim. The French side is the same sentence in the pieces the page's `<code>` tokens
    // leave it in -- a fragment that begins mid-sentence begins mid-sentence in both languages, and the
    // punctuation that joins the pieces stays in the markup, where it is the same mark in either language.
    const rows: [Parameters<typeof msg>[0], string, string][] = [
      ['common.word.and.copy', 'and', 'et'],
      // The page heading, the first card and its three buttons.
      ['help.page.title.label', 'NoteNode — help', 'NoteNode — aide'],
      ['help.signin.title.label', 'Signing in', 'Connexion'],
      [
        'help.signin.body.copy',
        'NoteNode has no login page and no login form. The SPA asks the backend whether the browser session is valid, and the backend hands the browser to Keycloak when it is not. Clicking',
        "NoteNode n'a pas de page de connexion ni de formulaire. Le SPA demande au backend si la session du navigateur est valide, et le backend confie le navigateur à Keycloak quand elle ne l'est pas. Cliquez sur",
      ],
      ['help.button.login.label', 'Login', 'Se connecter'],
      ['help.signin.goesTo.copy', 'goes to', 'mène à'],
      ['help.signin.answersWord.copy', 'that answers', 'qui répond'],
      [
        'help.signin.land.copy',
        'Keycloak authenticates you, and you land back in',
        'Keycloak vous authentifie, et vous revenez dans',
      ],
      [
        'help.signin.cookie.copy',
        'with a session cookie. The session cookie is the only credential the app reads; nothing is stored in localStorage.',
        "avec un cookie de session. Le cookie de session est le seul identifiant que cette application lit ; rien n'est stocké dans localStorage.",
      ],
      ['help.button.browse.label', 'Browse', 'Parcourir'],
      ['help.button.back.label', 'Back', 'Retour'],
      // The shortcuts card: its title, its columns, its four actions, and the two captions broken around key names.
      ['help.shortcuts.title.label', 'Keyboard shortcuts (inside Browse)', 'Raccourcis clavier (dans Parcourir)'],
      ['help.table.keys.label', 'Keys', 'Touches'],
      ['help.table.action.label', 'Action', 'Action'],
      ['help.shortcuts.newNote.label', 'New note', 'Nouvelle note'],
      ['help.shortcuts.renameNote.label', 'Rename the selected note', 'Renommer la note sélectionnée'],
      ['help.shortcuts.saveNote.label', 'Save the note being edited', 'Enregistrer la note en cours de modification'],
      ['help.shortcuts.deleteNote.label', 'Delete the selected note', 'Supprimer la note sélectionnée'],
      ['help.shortcuts.altStart.copy', 'The actions above respond to', 'Les actions ci-dessus répondent à'],
      ['help.shortcuts.altMac.copy', 'and on macOS to', 'et sur macOS à'],
      ['help.shortcuts.altAlso.copy', 'as well — which also means', 'également, ce qui signifie aussi que'],
      [
        'help.shortcuts.altShadow.copy',
        "shadow the browser's own close-tab / new-window keys (a known rough edge, untouched in P3).",
        'masquent les touches du navigateur pour fermer un onglet ou ouvrir une fenêtre (un défaut connu, non traité en P3).',
      ],
      [
        'help.shortcuts.cutBoundStart.copy',
        'The Edit menu\'s "Cut Note / Copy Note / Paste Note" entries are bound to',
        'Les entrées du menu Édition "Couper la note / Copier la note / Coller la note" sont liées à',
      ],
      [
        'help.shortcuts.cutConsole.copy',
        'and they only write to the browser console: app-level note cut / copy / paste is not implemented.',
        "et elles écrivent seulement dans la console du navigateur : couper / copier / coller une note au niveau de l'application n'est pas implémenté.",
      ],
      [
        'help.shortcuts.cutCtrlTail.copy',
        'the same letters are deliberately not intercepted by the app, so they cut, copy and paste text inside the editor as you would expect.',
        "les mêmes lettres ne sont délibérément pas interceptées par l'application, donc elles coupent, copient et collent le texte dans l'éditeur comme on s'y attend.",
      ],
      // The Markdown card: its title, its columns, the sentence naming the editor, and the four cells.
      ['help.markdown.title.label', 'Markdown blocks the editor renders', "Blocs Markdown rendus par l'éditeur"],
      ['help.markdown.introStart.copy', 'The editor is', "L'éditeur est"],
      [
        'help.markdown.introEnd.copy',
        'Everything below is a fenced code block whose opening fence names the renderer, i.e. three backticks, the language word, the body, then three backticks.',
        "Tout ce qui suit est un bloc de code délimité dont la ligne d'ouverture nomme le moteur de rendu : trois accents graves, le mot du langage, le corps, puis trois accents graves.",
      ],
      ['help.table.block.label', 'Block', 'Bloc'],
      ['help.table.renders.label', 'Renders', 'Rendu'],
      ['help.markdown.katexStart.copy', 'KaTeX math, e.g.', 'Mathématiques KaTeX, par ex.'],
      ['help.markdown.katexEnd.copy', 'arrays, \\def macros', 'tableaux, macros \\def'],
      [
        'help.markdown.mermaid.copy',
        'Mermaid diagrams: flowchart, sequence, erDiagram, mindmap, timeline, …',
        'Diagrammes Mermaid : flowchart, sequence, erDiagram, mindmap, timeline, …',
      ],
      [
        'help.markdown.graphvizStart.copy',
        'Graphviz DOT graphs (Vditor 3.11.3 ships',
        'Graphes DOT Graphviz (Vditor 3.11.3 fournit',
      ],
      ['help.markdown.emoticonCell.copy', 'then a word', 'puis un mot'],
      ['help.markdown.emoticonStart.copy', 'Emoticon completion — type', "Complétion d'émoji — tapez"],
      ['help.markdown.emoticonEnd.copy', 'keep typing, press Enter', 'continuez à taper, appuyez sur Entrée'],
      [
        'help.markdown.cdn.copy',
        'Those renderers are loaded by Vditor from its default CDN, so they need internet access today. Vendoring them (offline / intranet use) is phase P7.1 of',
        "Ces moteurs de rendu sont chargés par Vditor depuis son CDN par défaut, ils ont donc besoin d'un accès internet aujourd'hui. Les intégrer localement (usage hors ligne / intranet) est la phase P7.1 de",
      ],
      // The "not built yet" card -- translated AS WRITTEN, including the two claims this application has since outgrown.
      ['help.notBuilt.title.label', 'Not built yet', 'Pas encore construit'],
      [
        'help.notBuilt.assistant.copy',
        'The assistant panel (the lightbulb button) shows a placeholder — there is no AI behind it.',
        "Le panneau assistant (le bouton ampoule) affiche un espace réservé — il n'y a pas d'IA derrière.",
      ],
      [
        'help.notBuilt.cutStart.copy',
        'Cut / copy / paste of a note as an app feature (the menu entries and the',
        "Couper / copier / coller une note comme fonction de l'application (les entrées de menu et les",
      ],
      [
        'help.notBuilt.cutEnd.copy',
        'shortcuts exist but only log; a real implementation needs clipboard + move semantics and belongs to P5 / P8).',
        'raccourcis existent mais se contentent de journaliser ; une vraie implémentation demande le presse-papiers et la sémantique de déplacement, et relève de P5 / P8).',
      ],
      [
        'help.notBuilt.parked.copy',
        'Export / import, tags, autosave, history diff view — parked in P8.',
        'Export / import, étiquettes, enregistrement automatique, comparaison des versions — en attente dans P8.',
      ],
      // The last card.
      ['help.docs.title.label', 'More documentation', 'Documentation supplémentaire'],
      [
        'help.docs.readme.copy',
        'The repository README carries the long Markdown tour (KaTeX, Mermaid, Graphviz examples) and',
        'Le README du dépôt porte la longue visite Markdown (exemples KaTeX, Mermaid, Graphviz) et',
      ],
      [
        'help.docs.holds.copy',
        'holds the setup notes, the baseline smoke checklists and the phased plan:',
        "contient les notes d'installation, les listes de contrôle de fumée de référence et le plan par phases :",
      ],
    ];
    expect(rows.length, 'rows pinned in BOTH languages').toBe(46);
    for (const [key, english, french] of rows) {
      expect(en(key), key).toBe(english);
      expect(fr(key), key).toBe(french);
    }
  });

  it('THE HELP PAGE moved (`R8.3`, 2026-11-07): the page ASKS 48 times and holds NONE of the words it used to spell', () => {
    // A count over source text (G48: `split`, never a constructed RegExp). 48 asks carry 46 distinct rows: the login
    // word is asked twice (the button AND the bold word inside the paragraph, which is the one emphasis this page
    // keeps) and `common.word.and.copy` is asked by both caption sentences under the shortcuts table.
    expect(count(helpPageSource, "msg('")).toBe(48);
    expect(count(helpPageSource, `:label="msg('help.button.login.label')"`)).toBe(1);
    expect(count(helpPageSource, `<strong>{{ msg('help.button.login.label') }}</strong>`)).toBe(1);
    expect(count(helpPageSource, `msg('common.word.and.copy')`)).toBe(2);
    // What the page still spells, on purpose: the TOKENS. Key names, paths, the fenced fences a reader types, the
    // sample expression, the route it shows and the URL. A token is not a translatable word, and the renderer
    // keywords (`flowchart`, `sequence`, `erDiagram`, `mindmap`, `timeline`) are words the EDITOR reads -- they
    // live in the dictionary row above and are not markup here, which is why they are not in this list.
    for (const token of [
      '<code>Alt</code>',
      '<code>Cmd</code>',
      '<code>Ctrl</code>',
      '<code>F2</code>',
      '<code>```math … ```</code>',
      '<code>E = mc^2</code>',
      '<code>docs/MASTER_PLAN.md</code>',
      '<code>dist/js/graphviz/viz.js</code>',
      '<code>/browse</code>',
      '{{ backendUrl }}/check-auth?redirect=…',
      '302 → /oauth2/authorization/keycloak',
      'github.com/boucaron/NoteNode',
    ]) {
      expect(count(helpPageSource, token), token).toBeGreaterThan(0);
    }
    expect(count(helpPageSource, '<code>:</code>')).toBe(2);
    // The words the page used to spell plainly. Counted ZERO, file by file, the way the dialog moves were counted.
    for (const old of [
      'NoteNode — help',
      'Signing in',
      'Keyboard shortcuts (inside Browse)',
      'Markdown blocks the editor renders',
      'Not built yet',
      'More documentation',
      'label="Login"',
      'label="Browse"',
      'label="Back"',
      '>Keys<',
      '>Action<',
      '>Block<',
      '>Renders<',
      '>New note<',
      '>Rename the selected note<',
      '>Save the note being edited<',
      '>Delete the selected note<',
      'then a word',
      'Mermaid diagrams: flowchart',
      'KaTeX math, e.g.',
      'Graphviz DOT graphs',
      'Emoticon completion',
      'The actions above respond to',
      'The Edit menu',
      'Those renderers are loaded',
      'The assistant panel',
      'Export / import, tags, autosave',
      'The repository README',
      'holds the setup notes',
      'with a session cookie',
      'NoteNode has no login page',
    ]) {
      expect(count(helpPageSource, old), old).toBe(0);
    }
  });

  it('THE HISTORY DIALOG of `R8.3` (2026-11-07): the rows BOTH halves of `HistoryDialog.vue` now ask, pinned in ENGLISH AND FRENCH', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    // The English side is quoted FROM the words those eight files spelled before this act, so "the dialog still
    // says what it said" is a measurement and not a claim. The French side is the same sentence in the pieces
    // those files leave it in: the folder pane's detail block is monospaced, so its labels carry their own padding
    // in either language, and the diff line's numbers stay in the code, which is why its rows are fragments.
    const rows: [Parameters<typeof msg>[0], string, string][] = [
      // The two history tables' headers. The last three are rows this file ALREADY held and this tranche reuses instead
      // of writing a fourth copy of `Name`, `Restore` or `Diff` -- `R3`'s ruling, pinned here so the reuse is visible.
      ['history.table.createdDate.label', 'Created At', 'Date de création'],
      ['history.table.active.label', 'Active', 'Actif'],
      ['history.table.operation.label', 'Operation', 'Opération'],
      ['history.table.parent.label', 'Parent', 'Dossier parent'],
      ['common.name.label', 'Name', 'Nom'],
      ['common.button.restore.label', 'Restore', 'Restaurer'],
      ['common.button.diff.label', 'Diff', 'Différence'],
      // What a saved row's `active` flag says, and which moment the line beside it speaks about.
      ['common.state.live.label', 'Live', 'En ligne'],
      ['common.state.deleted.label', 'Deleted', 'Supprimé'],
      [
        'history.folder.liveLine.copy',
        'yes - the folder was live when this row was saved',
        'oui - le dossier était en ligne quand cette ligne a été enregistrée',
      ],
      [
        'history.folder.deletedLine.copy',
        'no - the folder was deleted when this row was saved',
        'non - le dossier a été supprimé quand cette ligne a été enregistrée',
      ],
      [
        'history.note.liveLine.copy',
        'yes - the note was live when this row was saved',
        'oui - la note était en ligne quand cette ligne a été enregistrée',
      ],
      [
        'history.note.deletedLine.copy',
        'no - the note was deleted when this row was saved',
        'non - la note a été supprimée quand cette ligne a été enregistrée',
      ],
      // The folder pane's `<pre>` block: eight labels, each carrying the padding that makes its column line up. English
      // pads to 11 characters exactly as the literals did; French pads to 15, the width its own longest label needs.
      ['history.folder.rowName.copy', 'Name:      ', 'Nom :          '],
      ['history.folder.rowFolder.copy', 'Folder:    ', 'Dossier :      '],
      ['history.folder.rowParent.copy', 'Parent:    ', 'Parent :       '],
      ['history.folder.rowActive.copy', 'Active:    ', 'Actif :        '],
      ['history.folder.rowOperation.copy', 'Operation: ', 'Opération :    '],
      ['history.folder.rowCreated.copy', 'Created:   ', 'Créé :         '],
      ['history.folder.rowId.copy', 'Row:       ', 'Ligne :        '],
      ['history.folder.rowReplaced.copy', 'Replaced:  ', 'Remplacée :    '],
      // What the two panels answer when there is nothing to read, and the two sentences a root folder's rows carry -- the
      // last pair being ONE sentence cut where the table's own cell and the detail line meet, so both ask the same row.
      [
        'history.folder.none.copy',
        'This folder has no saved state to read.',
        "Ce dossier n'a aucun état enregistré à lire.",
      ],
      [
        'history.note.none.copy',
        'nothing on show - this note has no saved version to read',
        "rien à afficher - cette note n'a aucune version enregistrée à lire",
      ],
      ['history.folder.parentTop.copy', 'top of the tree', "sommet de l'arborescence"],
      ['history.folder.noneIsRootStart.copy', 'none: this folder is the ', 'aucun : ce dossier est le '],
      [
        'history.folder.newestState.copy',
        'nothing yet (this is the newest saved state)',
        "rien encore (c'est la version enregistrée la plus récente)",
      ],
      // The diff pane: one whole sentence, then the fragments around the two numbers each of its count lines names.
      [
        'history.diff.same.copy',
        'Nothing differs: these two saved versions hold the same text.',
        'Aucune différence : ces deux versions enregistrées contiennent le même texte.',
      ],
      [
        'history.diff.tooManyStart.copy',
        'Too many changed lines to compare one by one: ',
        'Trop de lignes modifiées pour les comparer une à une : ',
      ],
      [
        'history.diff.tooManyOlder.copy',
        ' line(s) only in the older version and ',
        ' ligne(s) seulement dans la version plus ancienne et ',
      ],
      [
        'history.diff.tooManyNewer.copy',
        ' line(s) only in the newer, listed whole.',
        ' ligne(s) seulement dans la plus récente, listées entières.',
      ],
      [
        'history.diff.countNewer.copy',
        ' line(s) only in the newer version, ',
        ' ligne(s) seulement dans la version plus récente, ',
      ],
      ['history.diff.countOlder.copy', ' line(s) only in the older.', ' ligne(s) seulement dans la plus ancienne.'],
      // The dialog's own markup: the two lines beside its heading and the word beside its event count.
      [
        'history.restore.recordedStart.copy',
        'Brought back from an old saved version: ',
        "Ramenée d'une version enregistrée : ",
      ],
      ['history.restore.count.copy', 'recorded', 'enregistrée(s)'],
      [
        'history.rowOnShow.copy',
        'The row on show, as it was when it was saved: ',
        "La ligne affichée, telle qu'elle était au moment de son enregistrement : ",
      ],
      // The read-only preview's placeholder text -- MARKDOWN headings, translated as headings.
      ['history.preview.loading.copy', '# Loading', '# Chargement'],
      ['history.preview.empty.copy', '# Empty', '# Vide'],
      ['history.preview.noValue.copy', 'No value', 'Aucune valeur'],
      // The pair `changeLabels.ts` spells for a row nobody has ever written, which the History dialog's restore line
      // prints and three other surfaces print too -- the one reason this file exists.
      ['common.change.noAuthor.label', 'nobody', 'personne'],
      ['common.change.noMoment.label', 'never', 'jamais'],
    ];
    // 40 rows pinned: 37 of them NEW in this act, and 3 (`Name`, `Restore`, `Diff`) written earlier and REUSED here --
    // named so the count is not read as 40 new keys.
    expect(rows.length, 'rows pinned in BOTH languages').toBe(40);
    for (const [key, english, french] of rows) {
      expect(en(key), key).toBe(english);
      expect(fr(key), key).toBe(french);
    }
  });

  it('THE HISTORY MOVE itself, `R8.3` (2026-11-07): the eight files ASK the dictionary and hold NONE of the words they spelled', () => {
    // A count over source text (G48: `split`, never a constructed RegExp), the same proof the group C row and the
    // help-page row give. `msg('` is the ask; the needles of the second loop are the shapes the words used to have.
    const files: [string, string, number][] = [
      ['features/history/historyPanelColumns.ts', historyPanelColumnsSource, 4],
      // RE-POINTED 2026-11-07 (`R8.3`, GROUP D's LEFTOVER SENTENCE): both panels grew their asks, 18 -> 20 and 1 -> 3,
      // because each catch now asks the pair `dialog.networkError.urlStart.copy` + `dialog.networkError.errorWord.copy`
      // where it used to spell one English sentence. The two `const url = ...` lines these asks interpolate did NOT move.
      ['features/history/useFolderHistoryPanel.ts', folderPanelSource, 20],
      ['features/history/useHistoryPanel.ts', historyPanelSource, 3],
      ['features/history/historyActiveWords.ts', activeWordsSource, 8],
      ['features/history/HistoryDialog.vue', historyDialogSource, 7],
      ['features/history/useHistoryDiff.ts', historyDiffUseSource, 6],
      ['features/history/useHistoryPreview.ts', historyPreviewSource, 3],
      ['features/changeAttribution/changeLabels.ts', changeLabelsSource, 2],
    ];
    for (const [name, source, asks] of files) {
      expect(count(source, "msg('"), name).toBe(asks);
    }
    // 49 asks in all, counted off the eight files. `useFolderHistoryPanel.ts` asks 18 because
    // `history.folder.parentTop.copy` is asked TWICE in that file -- once for the table's cell and once inside the
    // detail line that finishes with the same phrase -- and 8 of its asks are the monospaced labels of that block.
    expect(files.reduce((total, [, , asks]) => total + asks, 0)).toBe(53);
    // The old spellings, counted ZERO across all eight files. ONE needle is deliberately absent from this list:
    // `'This folder has no saved state to read.'` still stands as a QUOTED SENTENCE inside a committed comment in
    // `useHistoryPanel.ts` (the line that names the honesty the folder pane keeps), and committed text is not rewritten.
    // The sentence is gone from that file's CODE, which the `1` ask above pins: that file asks the dictionary once.
    for (const [name, source] of files) {
      for (const old of [
        "label: 'Created At'",
        "label: 'Active'",
        "label: 'Operation'",
        "label: 'Parent'",
        "label: 'Name'",
        "label: 'Restore'",
        "label: 'Diff'",
        "'Live'",
        "'Deleted'",
        "'top of the tree'",
        "'none: this folder is the top of the tree'",
        "'nothing yet (this is the newest saved state)'",
        "'nothing on show - this note has no saved version to read'",
        "'yes - the folder was live",
        "'no - the folder was deleted",
        "'yes - the note was live",
        "'no - the note was deleted",
        "'Nothing differs",
        "'Too many changed lines to compare one by one: '",
        'line(s) only in the older version and',
        'line(s) only in the newer, listed whole.',
        'line(s) only in the newer version,',
        'line(s) only in the older.',
        "'Name:      '",
        "'Folder:    '",
        "'Parent:    '",
        "'Active:    '",
        "'Operation: '",
        "'Created:   '",
        "'Row:       '",
        "'Replaced:  '",
        'Brought back from an old saved version',
        'recorded)',
        'The row on show, as it was when it was saved',
        "'# Loading'",
        "'# Empty'",
        "'No value'",
        "'nobody'",
        "'never'",
      ]) {
        expect(count(source, old), `${name}: ${old}`).toBe(0);
      }
    }
  });

  it('GROUP D of `R8.3` (2026-11-07): the 14 rows the attachment surface, the upload notices and the editor ask, pinned in ENGLISH AND FRENCH', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    /* The owner's report was "Great, now recheck the attachment dialogs too" and his word naming the act was "Run
       the group D", accepting the recommendation put beside the measurement: `AttachmentDialog.vue` answers 0 units
       and asks 7 times, so the DIALOG was already translated (in the group C commit) and what was still English
       was the surface BEHIND it -- the table that dialog shows, the sentence its failure paths speak, the two
       hover words this application writes on the two toolbar buttons it builds itself, the two notices an upload
       answers with, and the four sentences the editor answers when a write is refused. The English side below is
       quoted FROM the words those four files spelled before this act, so "the surface still says what it said" is
       a measurement. TWO of these 14 rows are REUSED, not new: `history.table.createdDate.label` ('Created At')
       and `history.preview.loading.copy` ('# Loading') -- that is why 14 pinned rows sit beside the 12 NEW keys
       the row above counts -- `R3`'s house rule, one word one row wherever a table or an instance prints it. */
    const rows: [Parameters<typeof msg>[0], string, string][] = [
      // The attachments table: two headers this dictionary newly spells, and the sentence its three failure paths speak.
      ['attachment.table.filename.label', 'Filename', 'Nom du fichier'],
      ['attachment.table.type.label', 'Type', 'Type'], // the FIFTH shared-word key, named in the row above
      ['attachment.load.failed.copy', 'Failed to load attachments', 'Échec de lecture des pièces jointes'],
      // This application's OWN two Vditor toolbar hover words. The first `.tip` rows since stage C's language entry.
      ['editor.toolbar.save.tip', 'Save', 'Enregistrer'],
      ['editor.toolbar.attachments.tip', 'List Attachments', 'Lister les pièces jointes'],
      // What an upload answers with, in a Quasar `Notify`.
      [
        'editor.upload.duplicate.copy',
        'File already exists, using existing entry',
        "Le fichier existe déjà, l'entrée existante est utilisée",
      ],
      ['editor.upload.saved.copy', 'Upload saved successfully!', 'Envoi enregistré avec succès !'],
      // The editor's own four sentences: the two a save answers with, and the two refusals.
      ['editor.note.saved.copy', 'Note saved successfully!', 'Note enregistrée avec succès !'],
      [
        'editor.save.failed.copy',
        'An error occurred while saving.',
        "Une erreur est survenue pendant l'enregistrement.",
      ],
      [
        'editor.noIdentifier.copy',
        'This note has no identifier - there is no note to edit, and nothing was saved.',
        "Cette note n'a pas d'identifiant - il n'y a aucune note à éditer, et rien n'a été enregistré.",
      ],
      [
        'editor.markedNote.save.copy',
        'This note is deleted - it opens read-only, and nothing typed here can be saved.',
        "Cette note est supprimée - elle s'ouvre en lecture seule, et rien de ce qui y est tapé ne peut être enregistré.",
      ],
      [
        'editor.markedNote.insert.copy',
        'This note is deleted - it opens read-only, and nothing can be inserted into it.',
        "Cette note est supprimée - elle s'ouvre en lecture seule, et rien ne peut y être inséré.",
      ],
      // The two REUSED rows, pinned here so a reader can see what the attachment surface and the editor took rather
      // than wrote.
      ['history.table.createdDate.label', 'Created At', 'Date de création'],
      ['history.preview.loading.copy', '# Loading', '# Chargement'],
    ];
    // 14 rows pinned: 12 of them NEW in this act and 2 written earlier and REUSED here -- named so the count is not read
    // as 14 new keys, which is the same accounting the history row two above carries (40 pinned, 37 new).
    expect(rows.length, 'rows pinned in BOTH languages').toBe(14);
    for (const [key, english, french] of rows) {
      expect(en(key), key).toBe(english);
      expect(fr(key), key).toBe(french);
    }
  });

  it('THE TRANSFER BUTTON rows (2026-12-19, the toolbar-button act -- the owner ordered a small editor-toolbar button so the editor -> assistant transfer can be checked visibly): THREE rows land in `editorWords.ts`, pinned in BOTH languages, and the success row is a PREFIX row', () => {
    /* WHY THREE ROWS AND WHY THIS SHAPE: the button carries a hover word (`editor.toolbar.transfer.tip`, a `.tip`
       row on the same wall the `save` / `attachments` tips at the top of `editorWords.ts` carry -- Vditor fixes a
       `tip` when the instance is BUILT) and the two words its `Notify` answers with in `useMarkdownEditor.ts`.
       The success row ENDS in `: ` on purpose, the `browse.tree.notesLoadFailedPrefix.copy` prefix idiom: the toast
       appends the character count AFTER the row, so the word stays in the dictionary and the number stays a
       number. All nine locales carry the three rows -- `MessageRow` refuses one that forgets a language. */
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    const rows: [Parameters<typeof msg>[0], string, string][] = [
      ['editor.toolbar.transfer.tip', 'Send selection to assistant', "Envoyer la sélection à l'assistant"],
      ['editor.transfer.sent.copy', 'Selection sent to assistant: ', "Sélection envoyée à l'assistant : "],
      ['editor.transfer.empty.copy', 'Nothing selected', 'Aucune sélection'],
    ];
    expect(rows.length, 'rows pinned in BOTH languages').toBe(3);
    for (const [key, english, french] of rows) {
      expect(en(key), key).toBe(english);
      expect(fr(key), key).toBe(french);
    }
    // The prefix half of the claim, pinned as text: the toast appends the count AFTER the row.
    // RE-POINTED 2026-12-21 (the editor split): the wrapper and its two dictionary answers stand in `editorTransfer.ts`.
    expect(
      count(
        editorTransferMoveSource,
        "msg('editor.transfer.sent.copy') + String(transferStore.pendingDraft?.length ?? 0),",
      ),
      'sent copy + count',
    ).toBe(1);
  });

  it('THE GROUP D MOVE itself, `R8.3` (2026-11-07): four files ASK the dictionary 16 times and hold NONE of the words they spelled', () => {
    // A count over source text (G48: `split`, never a constructed RegExp), the same proof the group C row, the dialog row
    // and the history row give. `msg('` is the ask; the needles of the second loop are the shapes the words used to have.
    const files: [string, string, number][] = [
      ['features/attachments/useAttachments.ts', attachmentsUseSource, 6],
      // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 4 became 5 -- the new button's `tip` asks
      // `editor.toolbar.transfer.tip`; the four asks above it stand.
      // RE-POINTED 2026-12-22 (the third split of the feature, the 250-line aim pass): 5 became 0 + 3 + 2 -- the
      // three tips left `vditorConfig.ts` for `editorToolbarEntries.ts` and the two Notify copies for
      // `editorUpload.ts`, and the file that keeps the container / theme mappings asks 0. THE TOTAL IS UNMOVED:
      // the same five asks, read across the three files that hold them now.
      ['features/editor/vditorConfig.ts', vditorConfigMoveSource, 0],
      ['features/editor/editorToolbar.ts', editorToolbarMoveSource, 0],
      ['features/editor/editorToolbarEntries.ts', editorToolbarEntriesMoveSource, 3],
      ['features/editor/editorUpload.ts', editorUploadMoveSource, 2],
      // RE-POINTED 2026-11-07 (`R8.3`, GROUP D's LEFTOVER SENTENCE): 4 became 6 -- the save's failure half asks
      // the new pair once; the four asks this file already carried are unchanged.
      // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 6 became 8 -- the transfer button's `Notify`
      // wrapper asks the new pair (`editor.transfer.sent.copy` / `editor.transfer.empty.copy`); the six above stand.
      // RE-POINTED 2026-12-21 (the editor split): 8 became 1 + 5 + 2 -- the mount's `history.preview.loading.copy`
      // is all the composable asks now; the five save asks stand in `noteSave.ts` and the two transfer answers in
      // `editorTransfer.ts`. THE ROW'S TOTAL IS UNMOVED: 8 asks of the dictionary, 0 new row keyed.
      // RE-POINTED 2026-12-22 (the second split): the two files the build and the insert hooks moved into join the
      // table at 0 -- 0 ask moved out of the feature, and the editor's 8 are the same 8, read across five files.
      ['features/editor/useMarkdownEditor.ts', markdownEditorMoveSource, 1],
      ['features/editor/noteSave.ts', noteSaveMoveSource, 5],
      ['features/editor/editorTransfer.ts', editorTransferMoveSource, 2],
      ['features/editor/editorBuild.ts', editorBuildMoveSource, 0],
      ['features/editor/editorInsertHooks.ts', editorInsertHooksMoveSource, 0],
      ['features/editor/noteReadOnly.ts', noteReadOnlyMoveSource, 2],
    ];
    for (const [name, source, asks] of files) {
      expect(count(source, "msg('"), name).toBe(asks);
    }
    // 16 asks in all at this act's stop, counted off the four files. `noteReadOnly.ts` asks TWICE for a measured
    // reason: the two refusals it used to EXPORT as const are functions now, and the file still owns the RULE --
    // the rule and the flag it reads are unchanged, only the spelling left, which is what its own new comment paragraph says.
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 18 became 21, by the three asks named beside the
    // two moved rows above; `attachmentsUseSource` (6) and `noteReadOnlyMoveSource` (2) did not move.
    // RE-POINTED 2026-12-21 (the editor split): 21 stands -- the editor's 8 asks are read across three files now,
    // and the split keyed 0 row and moved 0 ask out of this feature.
    expect(files.reduce((total, [, , asks]) => total + asks, 0)).toBe(21);
    // The two new hover words, counted as asks and not as words; and the two REUSED rows, counted where they are asked.
    // RE-POINTED 2026-12-22 (the third split of the feature): the two tips read off `editorToolbarEntries.ts` now --
    // the entry builders left `vditorConfig.ts` for the sibling that holds them; the counts are UNMOVED at 1 each.
    expect(count(editorToolbarEntriesMoveSource, "tip: msg('editor.toolbar.save.tip')")).toBe(1);
    expect(count(editorToolbarEntriesMoveSource, "tip: msg('editor.toolbar.attachments.tip')")).toBe(1);
    expect(count(attachmentsUseSource, "msg('history.table.createdDate.label')")).toBe(1);
    expect(count(markdownEditorMoveSource, "msg('history.preview.loading.copy')")).toBe(1);
    // The three consts this act ended, counted GONE in both files that carried them.
    for (const name of ['MARKED_NOTE_SAVE_COPY', 'MARKED_NOTE_INSERT_COPY', 'NO_IDENTIFIER_SAVE_COPY']) {
      expect(count(noteReadOnlyMoveSource, name), name).toBe(0);
      expect(count(markdownEditorMoveSource, name), name).toBe(0);
    }
    // The old spellings, counted ZERO across all four files.
    for (const [name, source] of files) {
      for (const old of [
        "label: 'Filename'",
        "label: 'Type'",
        "label: 'Created At'",
        "showNetworkError('Failed to load attachments')",
        "tip: 'Save'",
        "tip: 'List Attachments'",
        "message: 'File already exists, using existing entry'",
        "message: 'Upload saved successfully!'",
        "message: 'Note saved successfully!'",
        "message: 'An error occurred while saving.'",
        "initialValue: '# Loading'",
        "'This note is deleted",
      ]) {
        expect(count(source, old), `${name}: ${old}`).toBe(0);
      }
    }
    /* TWO needles are deliberately CODE-SHAPED and not the bare sentence, the way this file's history row handles
       'This folder has no saved state to read.': the sentence `Failed to load attachments` still stands TWICE
       inside committed comments of `useAttachments.ts` (once quoted in single quotes above `loadAttachments`, once
       inside backticks in the comment that records how the shipped two statements collapsed into the `P4.5`
       one-call idiom), and `# Loading` still stands once in a committed comment of `useMarkdownEditor.ts` (the
       `value:` line naming what the mount carries). Committed text is not rewritten here, so the CALL shape is
       counted instead -- and the bare spellings are claimed as COMMENTS, at the count the tree gives. */
    /* 2026-12-18 (review row 6, the prose-pin sweep): the two bare-sentence counts of this block are OUT --
       'Failed to load attachments' at 2 in `useAttachments.ts` and '# Loading' at 1 in `useMarkdownEditor.ts`.
       Every match of each sits in committed comments (`useAttachments.ts:114` and `:132`;
       `useMarkdownEditor.ts:151`), so the two numbers measured comment wording. The code-side claims are pinned by
       the loop above them, which counts the CALL shapes `showNetworkError('Failed to load attachments')` and
       `initialValue: '# Loading'` at 0, and the copy itself is pinned as dictionary rows in this file. The
       comments stand untouched; 0 behavior changed. */
    expect(count(attachmentDialogSource, "msg('"), 'features/attachments/AttachmentDialog.vue').toBe(7);
  });

  it('GROUP B of `R8.3` (2026-11-07): the 18 rows the two panels and the copy they draw ask, pinned in ENGLISH AND FRENCH', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    /* The owner's report was "The buttons/checkboxes in the Tree node and list of notes are not done" and his word
       naming the act was "Do the whole thing", read as option C: the whole of `docs/P8-PLAN.md` section 21's group
       B, 6 files and 18 census units, with groups A and E left untouched and still his to name. The English side
       below is quoted FROM the words those six files spelled before the move. FOUR of these 18 rows are REUSED
       and not new -- `common.history.label` (the two panels' History buttons say what the six dialogs already
       say), `menu.node.history.tip` (the tree panel's hover word is the `Node` group's own menu tooltip, word for
       word, so reusing it avoids REWORDING what the owner sees), `common.title.label` (the notes table's column
       and the Properties dialog's first line are one word) and `common.state.deleted.label` (the history tranche
       wrote the word a marked row prints the day before) -- the same accounting the group D row (14 pinned, 12
       new) and the history row (40 pinned, 37 new) carry. 'Tree Nodes' -> 'Nœuds de l'arborescence', 'Show
       deleted' -> 'Afficher les supprimés', 'Desktop' -> 'Bureau', 'Tree' -> 'Arborescence', 'Editor' ->
       'Éditeur', 'AI' -> 'IA' and 'History of the note' -> 'Historique de la note' are this hand's choices, each
       one row's French value and each one his to change. */
    const rows: [Parameters<typeof msg>[0], string, string][] = [
      // The two panel headings and the tick BOTH panels draw.
      ['tree.panel.title.label', 'Tree Nodes', "Nœuds de l'arborescence"],
      ['notes.panel.title.label', 'Notes', 'Notes'], // the SIXTH same-word key, named in the key-count row above
      ['common.tick.showDeleted.label', 'Show deleted', 'Afficher les supprimés'], // ONE row, asked by BOTH panels
      // The three hover words: one under each tick, and the Notes panel's own History tooltip.
      ['tree.panel.showDeleted.tip', 'Show the folders you deleted', 'Afficher les dossiers que vous avez supprimés'],
      ['notes.panel.showDeleted.tip', 'Show the notes you deleted', 'Afficher les notes que vous avez supprimées'],
      ['notes.panel.history.tip', 'History of the note', 'Historique de la note'],
      // The four sentences these two panels print in their caption line when a pick stopped existing (`R2`'s suffix).
      [
        'trash.cleared.noteGone.copy',
        'Selection cleared: the note you picked was deleted and left this table.',
        'Sélection effacée : la note choisie a été supprimée et a quitté ce tableau.',
      ],
      [
        'trash.cleared.noteOffShow.copy',
        'Selection cleared: the note you picked is deleted and is not on show in this table.',
        "Sélection effacée : la note choisie est supprimée et n'est pas affichée dans ce tableau.",
      ],
      [
        'trash.cleared.folderGone.copy',
        'Selection cleared: the folder you picked was deleted and left this tree.',
        'Sélection effacée : le dossier choisi a été supprimé et a quitté cette arborescence.',
      ],
      [
        'trash.cleared.folderOffShow.copy',
        'Selection cleared: the folder you picked is deleted and is not on show in this tree.',
        "Sélection effacée : le dossier choisi est supprimé et n'est pas affiché dans cette arborescence.",
      ],
      // The four words the mobile mode chip prints. A chip names which mode the screen is in, so they are `.label` rows.
      ['layout.mode.desktop.label', 'Desktop', 'Bureau'],
      ['layout.mode.tree.label', 'Tree', 'Arborescence'],
      ['layout.mode.editor.label', 'Editor', 'Éditeur'],
      ['layout.mode.assistant.label', 'AI', 'IA'],
      // The FOUR rows this tranche REUSED rather than wrote, pinned here so the reuse is visible and not read as 18 new
      // keys -- the accounting the group D row gives its two.
      ['common.history.label', 'History', 'Historique'],
      ['menu.node.history.tip', 'Read the saved versions of a folder', "Lire les versions enregistrées d'un dossier"],
      ['common.title.label', 'Title', 'Titre'],
      ['common.state.deleted.label', 'Deleted', 'Supprimé'],
    ];
    // 18 rows pinned: 14 NEW in this act and 4 written earlier and REUSED here.
    expect(rows.length, 'rows pinned in BOTH languages').toBe(18);
    for (const [key, english, french] of rows) {
      expect(en(key), key).toBe(english);
      expect(fr(key), key).toBe(french);
    }
    // The one row of this set that French spells as English writes it, named rather than let look like an untranslated row.
    expect(en('notes.panel.title.label')).toBe(fr('notes.panel.title.label'));
  });

  it('THE GROUP B MOVE itself, `R8.3` (2026-11-07): six files ASK the dictionary 21 times and hold NONE of the words they spelled', () => {
    // A count over source text (G48: `split`, never a constructed RegExp), the same proof the group C row, the dialog row,
    // the history row and the group D row give. `msg('` is the ask; the needles of the second loop are the shapes the words
    // had in those files before this act.
    const files: [string, string, number][] = [
      ['components/TreePanel.vue', treePanelMoveSource, 5],
      ['components/NotesPanel.vue', notesPanelMoveSource, 5],
      ['features/browse/useBrowseModel.ts', browseModelMoveSource, 1],
      ['features/trash/clearedSelection.ts', clearedSelectionMoveSource, 4],
      ['features/trash/trashLabels.ts', trashLabelsMoveSource, 2],
      ['features/navigation/useLayoutPanels.ts', layoutPanelsMoveSource, 4],
    ];
    for (const [name, source, asks] of files) {
      expect(count(source, "msg('"), name).toBe(asks);
      // Every one of the six imports the dictionary; an ask with no import is not an ask.
      expect(count(source, 'import { msg }'), `${name}: the import`).toBe(1);
    }
    // 21 asks in all, counted off the six files: 5 + 5 in the two panels, 1 for the notes table's header, 4 for the
    // `Selection cleared` family, 2 for the marked-row word, 4 for the mode chip.
    expect(files.reduce((total, [, , asks]) => total + asks, 0)).toBe(21);
    // The four REUSED rows, counted where they are asked rather than where they were written.
    expect(count(treePanelMoveSource, `:label="msg('common.history.label')"`)).toBe(1);
    expect(count(notesPanelMoveSource, `:label="msg('common.history.label')"`)).toBe(1);
    expect(count(treePanelMoveSource, `{{ msg('menu.node.history.tip') }}`)).toBe(1);
    expect(count(browseModelMoveSource, `msg('common.title.label')`)).toBe(1);
    expect(count(trashLabelsMoveSource, `msg('common.state.deleted.label')`)).toBe(2);
    // The two rows BOTH panels ask, counted once in each file that asks them.
    for (const [name, source] of [
      ['components/TreePanel.vue', treePanelMoveSource],
      ['components/NotesPanel.vue', notesPanelMoveSource],
    ] as const) {
      expect(count(source, `:label="msg('common.tick.showDeleted.label')"`), `${name}: the tick label, asked`).toBe(1);
      expect(count(source, ':label="msg('), `${name}: attributed labels`).toBe(3);
    }
    expect(count(treePanelMoveSource, `:label="msg('tree.panel.title.label')"`)).toBe(1);
    expect(count(notesPanelMoveSource, `:label="msg('notes.panel.title.label')"`)).toBe(1);
    expect(count(treePanelMoveSource, `<q-tooltip>{{ msg('tree.panel.showDeleted.tip') }}</q-tooltip>`)).toBe(1);
    expect(count(notesPanelMoveSource, `<q-tooltip>{{ msg('notes.panel.showDeleted.tip') }}</q-tooltip>`)).toBe(1);
    expect(count(notesPanelMoveSource, `<q-tooltip>{{ msg('notes.panel.history.tip') }}</q-tooltip>`)).toBe(1);
    // The old spellings, counted ZERO across all six files -- the attribute shapes, not the bare words.
    for (const [name, source] of files) {
      for (const old of [
        'label="Tree Nodes"',
        'label="Notes"',
        'label="Show deleted"',
        'label="History"',
        '<q-tooltip>Show the folders you deleted',
        '<q-tooltip>Show the notes you deleted',
        '<q-tooltip>History of the note',
        '<q-tooltip>Read the saved versions of a folder',
        "label: 'Title'",
        "return 'Selection cleared",
        "return 'Deleted'",
        "return 'Desktop'",
        "return 'Tree'",
        "return 'Editor'",
        "return 'AI'",
      ]) {
        expect(count(source, old), `${name}: ${old}`).toBe(0);
      }
    }
    /* THREE measurements are written down because a bare needle would have lied here, the way the group D row
       learned: (1) `return 'Deleted'` answers ZERO in `trashLabels.ts` while the quoted word answers ONE -- the
       one answer is a comment THIS act wrote naming the reuse, and committed text is not rewritten, so the RETURN
       shape is what gets counted; (2) `Selection cleared` answers ZERO in all six files INCLUDING comments,
       because `clearedSelection.ts`'s committed header DESCRIBES its four sentences and never quotes them --
       measured, not assumed; (3) the commented-out `createDate` column of `useBrowseModel.ts` still spells
       `label: 'Created At'` and is NOT in the needle list above: commented markup is not screen copy (the census
       counts it as a unit and this act leaves it), and it answers TWICE now. */
    expect(count(trashLabelsMoveSource, "return 'Deleted'")).toBe(0);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of the quoted word 'Deleted' (1) in
       `trashLabels.ts` is OUT. Its only match is the comment at `trashLabels.ts:23`, so it tested wording. The
       measurement that matters is the line above it -- `count(trashLabelsMoveSource, "return 'Deleted'")` answering
       0 -- beside the driven row reads in `src/features/trash/useTrashPanel.test.ts`
       (`noteStateLabel(markedNote())` answering 'Deleted'). The comment stands untouched; 0 behavior changed. */
    for (const [name, source] of files) {
      expect(count(source, 'Selection cleared'), `${name}: Selection cleared`).toBe(0);
    }
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of `label: 'Created At'` (2) in
       `useBrowseModel.ts` is OUT. Both matches are comment text -- the commented-out `createDate` column at
       `useBrowseModel.ts:175` and the sentence beside it at `:156` -- so the number counted text that renders
       nothing. The rendered shape is pinned in `src/features/browse/useBrowseModel.test.ts`: `noteColumns`
       answering length 1, its one column named 'title' and its label asked from `common.title.label`. The comments
       stand untouched; 0 behavior changed. */
    expect(count(layoutPanelsMoveSource, `msg('layout.mode.tree.label')`)).toBe(1);
    expect(count(layoutPanelsMoveSource, `msg('layout.mode.assistant.label')`)).toBe(1);
    // `modeLabelFor` still answers the empty string for a mode it does not name -- the arm is untouched by this act.
    expect(count(layoutPanelsMoveSource, "return '';")).toBe(1);
  });

  it('GROUP A of `R8.3` (2026-11-07): the 13 rows the chrome a user sees first asks, pinned in ENGLISH AND FRENCH', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    /* The owner's report was "There is still a 'Search notes...' place holder that is not translated for french"
       and his letter naming the act was "B" -- the whole of `docs/P8-PLAN.md` section 21's group A (6 files, 14
       census units) and not the one placeholder he named. The English side below is quoted FROM the words those
       six files spelled before the move. TWO of the 15 asks are REUSED and not new: `help.button.login.label`
       ('Login' / 'Se connecter', the word the Help page's own button already asks) and `menu.group.help.label`
       ('Help' / 'Aide', the `Help` menu group's own heading) -- `R3`'s rule, one word one row. TWO rows are asked
       TWICE each, by both layouts. TWO rows answer with the same word in both languages and are named rather than
       let pass: this application's own name, and 'Assistant'. That 'Search notes...' -- the words he actually
       typed -- is pinned below as `search.bar.placeholder.copy`, `R2`'s suffix doing the work it was ruled for. */
    const rows: [Parameters<typeof msg>[0], string, string][] = [
      // The page a signed-out browser lands on.
      ['home.welcome.title.label', 'Welcome to NoteNode', 'Bienvenue dans NoteNode'],
      [
        'home.body.copy',
        'This is a simple app where you can edit, preview, and export markdown content.',
        'Ceci est une application simple où vous pouvez éditer, prévisualiser et exporter du contenu markdown.',
      ],
      // The catch-all page: its card's line, the sentence under the picture, and the alternative text that picture carries
      // -- the unit the scratch census never counted, because its attribute rule has no `alt`.
      ['page.notFound.title.label', 'Nothing to see here', 'Rien à voir ici'],
      ['page.notFound.body.copy', 'NoteNode: Sorry, unknown page.', 'NoteNode : Désolé, page inconnue.'],
      ['page.notFound.image.label', 'Not found', 'Introuvable'],
      // The top bar: this application's own name and the two words its toggle buttons answer to a pointer and to a reader.
      ['chrome.brand.label', 'NoteNode', 'NoteNode'], // the SEVENTH same-word key, pinned in the row above
      ['chrome.toggleSidebar.label', 'Toggle sidebar', 'Basculer le panneau latéral'],
      ['chrome.toggleAssistant.label', 'Toggle AI', "Basculer l'IA"],
      // The search box's own hint -- the report that opened this tranche.
      ['search.bar.placeholder.copy', 'Search notes...', 'Rechercher des notes...'],
      // The assistant panel, asked by BOTH layouts: the EIGHTH same-word key, and the honest sentence behind it.
      ['layout.assistant.title.label', 'Assistant', 'Assistant'],
      [
        'layout.assistant.placeholder.copy',
        'Not implemented yet. This panel is an empty placeholder - nothing here talks to a model, and no note content is sent anywhere.',
        "Pas encore implémenté. Ce panneau est un espace vide - rien ici ne parle à un modèle, et aucun contenu de note n'est envoyé.",
      ],
      // The TWO rows this tranche REUSED rather than wrote, pinned so the reuse is visible and not read as 13 new keys.
      ['help.button.login.label', 'Login', 'Se connecter'],
      ['menu.group.help.label', 'Help', 'Aide'],
    ];
    // 13 rows pinned: 11 of them NEW in this act and 2 written earlier and REUSED here -- the accounting the group D row
    // (14 pinned, 12 new) and the group B row (18 pinned, 14 new) carry.
    expect(rows.length, 'rows pinned in BOTH languages').toBe(13);
    for (const [key, english, french] of rows) {
      expect(en(key), key).toBe(english);
      expect(fr(key), key).toBe(french);
    }
    // The two same-word rows of this tranche, named the way the row above names its six.
    expect(en('chrome.brand.label')).toBe(fr('chrome.brand.label'));
    expect(en('layout.assistant.title.label')).toBe(fr('layout.assistant.title.label'));
  });

  it('THE GROUP A MOVE itself, `R8.3` (2026-11-07): six files ASK the dictionary 15 times and hold NONE of the words they spelled', () => {
    // A count over source text (G48: `split`, never a constructed RegExp), the proof the group C, dialog, history, group D
    // and group B rows give. `msg('` is the ask; the needles of the second loop are the shapes the words had before this act.
    const files: [string, string, number][] = [
      ['views/Home.vue', homeViewSource, 4],
      ['views/NotFoundPage.vue', notFoundPageSource, 3],
      ['components/BrowseChrome.vue', browseChromeSource, 3],
      ['components/SearchBar.vue', searchBarSource, 1],
      // RE-POINTED 2026-12-18 (the owner's ordered word, verbatim: "Then do Implementation B" -- the ScopedChat2
      // mount): each layout asks ONCE now, not twice, because the placeholder paragraph in both files became
      // `<AssistantChat />`. RE-TAKEN out-of-band at this stop by `grep -c "msg('" src/components/DesktopLayout.vue
      // src/components/MobileLayout.vue`, which answers 1 and 1. THE DICTIONARY IS UNTOUCHED: no file under
      // `src/i18n/messages/` was edited.
      // RE-POINTED 2026-12-18 (the owner's ordered word, verbatim: "Remove 'Assistant' label on the top of the
      // assistant panel, we don't need it"): the heading `<p>` left both layouts, so each layout asks 0 now -- the
      // tuple values move 1 -> 0 and the `msg` import left with the heading in both files. THE DICTIONARY IS
      // UNTOUCHED: both rows stand in `src/i18n/messages/` pinned above, asked by 0 markup.
      ['components/DesktopLayout.vue', desktopLayoutSource, 0],
      ['components/MobileLayout.vue', mobileLayoutSource, 0],
    ];
    for (const [name, source, asks] of files) {
      expect(count(source, "msg('"), name).toBe(asks);
      // RE-POINTED 2026-12-18 (the same act): the two layout rows carry 0 asks now, and their `import { msg }` left
      // with the heading -- a file that asks 0 imports 0. The four asking files still answer 1 import each.
      expect(count(source, 'import { msg }'), `${name}: the import`).toBe(asks > 0 ? 1 : 0);
    }
    // 15 asks in all at 2026-11-07, counted off the six files: 14 of section 21's census units + 1 -- the `alt`
    // word the census's attribute rule has no entry for, found by reading the file this tranche had to open
    // anyway and named as a FINDING.
    // RE-POINTED 2026-12-18 (the same act): the six files answer 4 + 3 + 3 + 1 + 1 + 1 = 13, not 15 -- each layout
    // row above lost the ask the placeholder paragraph used. The 15 stands as the record of what `R8.3` moved on
    // 2026-11-07; 13 is what the tree answered at the 2026-12-18 stop.
    expect(files.reduce((total, [, , asks]) => total + asks, 0)).toBe(11); // RE-POINTED 2026-12-18, 13 -> 11: both layouts dropped their one remaining ask (the heading). 13 stands in the comment above as the record of the 2026-12-18 mount act.
    // The two REUSED rows, counted where they are asked rather than where they were written.
    expect(count(homeViewSource, `msg('help.button.login.label')`)).toBe(1);
    expect(count(homeViewSource, `msg('menu.group.help.label')`)).toBe(1);
    // The two rows BOTH layouts ask, counted once in each file that asks them.
    for (const [name, source] of [
      ['components/DesktopLayout.vue', desktopLayoutSource],
      ['components/MobileLayout.vue', mobileLayoutSource],
    ] as const) {
      // RE-POINTED 2026-12-18 (the owner's ordered word "Remove 'Assistant' label on the top of the assistant
      // panel, we don't need it"): the heading `<p>` is gone from both layouts -- asked answers 0 in each file.
      // The dictionary row stands pinned in the pair table above, untouched.
      expect(
        count(source, `{{ msg('layout.assistant.title.label') }}`),
        `${name}: the panel heading, asked -- RE-POINTED 2026-12-18, 1 -> 0`,
      ).toBe(0);
      // RE-POINTED 2026-12-18, 1 -> 0 IN BOTH FILES: the `<p>` that asked this row is `<AssistantChat />` now. The
      // ROW STILL EXISTS and stands pinned above: `grep -n "layout.assistant.placeholder.copy"
      // src/i18n/messages/layoutPageNotes.ts` answers line 147. A row no markup asks is the dictionary's own
      // business, not this hand's to clear.
      expect(
        count(source, `{{ msg('layout.assistant.placeholder.copy') }}`),
        `${name}: the honest sentence, asked -- RE-POINTED 2026-12-18, 1 -> 0`,
      ).toBe(0);
      expect(count(source, 'Not implemented yet'), `${name}: the old sentence`).toBe(0);
      expect(count(source, '>Assistant<'), `${name}: the old heading`).toBe(0);
    }
    // The shapes that carry the words now, pinned one by one: an attribute binding and a text interpolation.
    expect(count(homeViewSource, `:label="msg('help.button.login.label')"`)).toBe(1);
    expect(count(homeViewSource, `:label="msg('menu.group.help.label')"`)).toBe(1);
    expect(count(homeViewSource, `{{ msg('home.welcome.title.label') }}`)).toBe(1);
    expect(count(notFoundPageSource, `:alt="msg('page.notFound.image.label')"`)).toBe(1);
    expect(count(notFoundPageSource, `{{ msg('page.notFound.title.label') }}`)).toBe(1);
    expect(count(browseChromeSource, `:aria-label="msg('chrome.toggleSidebar.label')"`)).toBe(1);
    expect(count(browseChromeSource, `:title="msg('chrome.toggleAssistant.label')"`)).toBe(1);
    expect(count(browseChromeSource, `>{{ msg('chrome.brand.label') }}`)).toBe(1);
    expect(count(searchBarSource, `:placeholder="msg('search.bar.placeholder.copy')"`)).toBe(1);
    // The old spellings, counted ZERO across all six files -- the attribute and text-node shapes, not the bare words.
    for (const [name, source] of files) {
      for (const old of [
        'label="Login"',
        'label="Help"',
        'placeholder="Search notes..."',
        'aria-label="Toggle sidebar"',
        'title="Toggle AI"',
        'alt="Not found"',
        'Welcome to NoteNode',
        'This is a simple app where',
        'Nothing to see here',
        'NoteNode: Sorry, unknown page.',
        '>Assistant<',
        'Not implemented yet',
        '>NoteNode',
      ]) {
        expect(count(source, old), `${name}: ${old}`).toBe(0);
      }
    }
    /* TWO measurements are written down because a reader of this row would otherwise take them on trust: (1) the
       404 page still answers its picture's alternative text, and it is the ONLY `alt` this tranche could move --
       `views/Home.vue` carries NO `alt` attribute on its picture at all, which is named here as a finding and left
       alone, because inventing the words a screen reader would read is the owner's call and not this act's; (2)
       the bare word 'NoteNode' still appears in these files -- in `views/NotFoundPage.vue`'s dictionary-backed
       sentence it cannot be a key of its own, and in the comments and import paths of every file -- so the brand
       is pinned by its SHAPE (`>NoteNode`, the text node the toolbar used to spell) and not by the word. */
    expect(count(homeViewSource, 'alt=')).toBe(0);
    expect(count(notFoundPageSource, 'alt=')).toBe(1);
    expect(count(browseChromeSource, '>NoteNode')).toBe(0);
    expect(count(notFoundPageSource, 'NoteNode')).toBe(0);
    // The chrome's own claim, re-pointed where it is owned: `BrowseChrome.test.ts` pins what its new `setup` body returns,
    // and this row pins only that the three asks landed. Nothing else in that component moved.
    expect(count(browseChromeSource, 'return { msg };')).toBe(1);
  });

  it("GROUP E OF `R8.3` (2026-11-07, the owner naming the last whole group of this row's string job): 7 NEW rows pinned in ALL THREE languages, and the eighth census unit CLOSED as STAGE E rather than keyed", () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    const de = (key: Parameters<typeof msg>[0]) => inLocale('de', () => msg(key));
    /* 7 rows, asked by 4 files, NONE of them reusing a row this dictionary already holds: each names a DIFFERENT
       state of the tree or of a write, which is why they are seven rows and not fewer. Every value below is read
       out of `src/i18n/messages.ts` through `msg`, and every FRENCH and GERMAN word here is this hand's choice,
       the owner's to change, exactly as the 252 before them were. */
    expect(en('export.note.none.copy')).toBe('There is no note on screen - nothing was exported.');
    expect(fr('export.note.none.copy')).toBe("Aucune note n'est affichée - rien n'a été exporté.");
    expect(de('export.note.none.copy')).toBe('Keine Note wird angezeigt - nichts wurde exportiert.');
    // The folder export's TWO refusals (`R8.2` half 2's browser half): nothing picked, and a folder the delete marked --
    // the second one existing because the backend walk cannot see a marked folder and a link would save its 404 as a .zip.
    expect(en('export.folder.none.copy')).toBe('No folder is picked in the tree - nothing was exported.');
    expect(fr('export.folder.none.copy')).toBe(
      "Aucun dossier n'est sélectionné dans l'arborescence - rien n'a été exporté.",
    );
    expect(de('export.folder.none.copy')).toBe('Kein Ordner ist im Baum ausgewählt - nichts wurde exportiert.');
    expect(en('export.folder.marked.copy')).toBe(
      'The picked folder is one the delete marked - the export cannot reach it, and nothing was downloaded.',
    );
    expect(fr('export.folder.marked.copy')).toBe(
      "Le dossier choisi est marqué comme supprimé - l'export ne peut pas l'atteindre, et rien n'a été téléchargé.",
    );
    expect(de('export.folder.marked.copy')).toBe(
      'Der gewählte Ordner ist als gelöscht markiert - der Export kann ihn nicht erreichen, und nichts wurde heruntergeladen.',
    );
    // The four sentences the trash answers when the WRITE worked and the re-read after it did not: which table, and
    // whether the row was marked or brought back. They are ONE family, and they are `.copy` because `R2` says a sentence
    // a user is shown is neither a label nor a tooltip.
    expect(en('trash.reread.folderDelete.copy')).toBe('Failed to re-read after deleting a folder');
    expect(fr('trash.reread.folderDelete.copy')).toBe("Échec de la relecture après la suppression d'un dossier");
    expect(de('trash.reread.folderDelete.copy')).toBe('Erneutes Lesen nach dem Löschen eines Ordners fehlgeschlagen');
    expect(en('trash.reread.noteDelete.copy')).toBe('Failed to re-read after deleting a note');
    expect(fr('trash.reread.noteDelete.copy')).toBe("Échec de la relecture après la suppression d'une note");
    expect(de('trash.reread.noteDelete.copy')).toBe('Erneutes Lesen nach dem Löschen einer Notiz fehlgeschlagen');
    expect(en('trash.reread.folderRestore.copy')).toBe('Failed to re-read after restoring a folder');
    expect(fr('trash.reread.folderRestore.copy')).toBe("Échec de la relecture après la restauration d'un dossier");
    expect(de('trash.reread.folderRestore.copy')).toBe(
      'Erneutes Lesen nach der Wiederherstellung eines Ordners fehlgeschlagen',
    );
    expect(en('trash.reread.noteRestore.copy')).toBe('Failed to re-read after restoring a note');
    expect(fr('trash.reread.noteRestore.copy')).toBe("Échec de la relecture après la restauration d'une note");
    expect(de('trash.reread.noteRestore.copy')).toBe(
      'Erneutes Lesen nach der Wiederherstellung einer Notiz fehlgeschlagen',
    );
    /* THE EIGHTH UNIT OF GROUP E, CLOSED AND NOT KEYED, and the reason pinned rather than left in a commit
       message. `src/api/permissionRefusal.ts`'s `PERMISSION_REFUSAL_DETAIL` is the sentence the backend's
       permission gate writes (`docs/P5-PLAN.md` item 19, your ruling of 2026-10-25), and this application uses it
       as the value an ANSWER is COMPARED against in `isPermissionRefusal`. Key it and the 403 gate answers
       `false` the moment the interface is French or German -- a refused caller would get the generic network
       sentence instead of the refusal dialog, which is the exact wrong story that file exists to prevent. What the
       user READS is already translated: the dialog heading is the row `common.refusal.notAuthorized.copy`. So this
       unit closes as STAGE E -- the sentences the BACKEND writes -- with its number written down. */
    expect(
      count(permissionRefusalMoveSource, "export const PERMISSION_REFUSAL_DETAIL = 'Not authorized';"),
      'the comparison constant stands as committed',
    ).toBe(1);
    expect(count(permissionRefusalMoveSource, "msg('"), 'this file asks the dictionary ZERO times').toBe(0);
    expect(count(permissionRefusalMoveSource, 'import { msg }'), 'and does not import it either').toBe(0);
    expect(
      count(notAuthorizedDialogSource, "msg('common.refusal.notAuthorized.copy')"),
      'the shown heading is still one ask',
    ).toBe(1);
    expect(en('common.refusal.notAuthorized.copy')).toBe('Not authorized');
  });

  it('the GROUP E move, as source text: 4 files ASK the dictionary 7 times between them, and spell NONE of the sentences they used to', () => {
    /* A count over source text (G48: `split`, never a constructed RegExp), the proof every move of this row uses.
       The counts are the asks, not the words: a sentence may still stand inside a COMMITTED comment of the file
       that used to spell it (committed text is not rewritten by this act), so every needle below is CALL-SHAPED.
       `api/permissionRefusal.ts` is named here with its asks at ZERO because a group that closes is a group whose
       remaining unit has to be visible as remaining, not quietly dropped from the count. */
    // RE-POINTED 2026-11-07 (`R8.3`, the twelve sentences of census #4): `useTrashPanel.ts` 2 -> 4 -- its two
    // restore failures used to be spelled in backticks and now ask
    // `dialog.networkError.restoreFolderFailedPrefix.copy` / `.restoreNoteFailedPrefix.copy`. The other four counts of this row stand exactly as written.
    expect(count(markdownExportMoveSource, "msg('"), 'exportNoteToMarkdown').toBe(1);
    expect(count(treeZipExportMoveSource, "msg('"), 'exportFolderToZip').toBe(2);
    expect(count(trashPanelMoveSource, "msg('"), 'useTrashPanel').toBe(4);
    expect(count(markingReReadMoveSource, "msg('"), 'useReReadAfterMarking').toBe(2);
    expect(count(permissionRefusalMoveSource, "msg('"), 'permissionRefusal -- closed as STAGE E, not keyed').toBe(0);
    // The four exported consts this act ended (D-26 had them as named constants; a const read at import time is a word no
    // press can move), counted GONE from the file that carried each. ONE committed line does still NAME a dead const: the
    // header of `treeZipExport.ts` compares its own refusal with "half 1's `NO_NOTE_EXPORT_COPY`" -- committed text, left
    // exactly as committed, which is why that name is counted only where it was DECLARED.
    expect(count(markdownExportMoveSource, 'NO_NOTE_EXPORT_COPY'), 'half 1 declares it nowhere now').toBe(0);
    for (const dead of ['NO_FOLDER_EXPORT_COPY', 'MARKED_FOLDER_EXPORT_COPY']) {
      expect(count(treeZipExportMoveSource, dead), dead).toBe(0);
    }
    // The seven spellings, counted GONE as code. They are spelled with their call shape, because the words themselves
    // still stand inside committed comments of `useReReadAfterMarking.ts` (one, quoting the failure sentence) and of
    // `treeZipExport.ts` (its own header naming half 1's refusal) -- and those comments stand exactly as committed.
    for (const old of [
      "'There is no note on screen - nothing was exported.'",
      "'No folder is picked in the tree - nothing was exported.'",
      "'The picked folder is one the delete marked - the export cannot reach it, and nothing was downloaded.'",
      "showNetworkError('Failed to re-read after deleting a folder')",
      "showNetworkError('Failed to re-read after deleting a note')",
      "showNetworkError('Failed to re-read after restoring a folder')",
      "showNetworkError('Failed to re-read after restoring a note')",
    ]) {
      const inFive =
        count(markdownExportMoveSource, old) +
        count(treeZipExportMoveSource, old) +
        count(trashPanelMoveSource, old) +
        count(markingReReadMoveSource, old) +
        count(permissionRefusalMoveSource, old);
      expect(inFive, old).toBe(0);
    }
    // The ONE ask of `views/Home.vue`'s neighbour that this act did NOT touch, pinned so a reader of this row does
    // not mistake it for group D's leftover: `'URL was = ' + url + ' error = '` still stands in
    // `features/editor/useMarkdownEditor.ts` and in the four other hosts that build it. It is group D's leftover
    // sentence, it interpolates TWO values, and it is HIS ruling to decide whether it becomes one shared row split
    // into fragments (the help page's shape) or stays written as it is. Nothing in this commit moves it, and the count says so.
    // RE-POINTED IN THE NEXT ACT OF THE SAME DAY (`R8.3`, GROUP D's LEFTOVER SENTENCE -- the owner's word "Yes all
    // of it"). The comment above stands exactly as committed, and so does the message this row carries: both were
    // true of the commit they belong to. The tree moved under them, so the COUNT moved -- 1 became 0:
    // `features/editor/useMarkdownEditor.ts` spells no part of that sentence any more (its only remaining
    // `URL was = ...` text is a committed comment that uses an ellipsis, which this needle does not read).
    expect(
      count(markdownEditorMoveSource, "'URL was = '"),
      'group D leftover, untouched and still English -- RE-POINTED AT THE NEXT STOP: KEYED, 1 became 0',
    ).toBe(0);
  });

  it('GROUP D\'s LEFTOVER SENTENCE, KEYED (`R8.3`, 2026-11-07, the owner\'s word "Yes all of it"): 2 rows, 3 languages, 6 sites in 5 files -- and the last app string the scratch census still counted', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    const de = (key: Parameters<typeof msg>[0]) => inLocale('de', () => msg(key));
    /* THE TWO ROWS, ALL THREE LANGUAGES, read out of the dictionary and not out of this file. They are FRAGMENTS
       on purpose: the sentence interpolates TWO values between them, a request address and whatever the request
       library threw, and neither is a word to translate. The cut follows the shape `./messages.ts` already uses
       for `history.folder.noneIsRootStart.copy` and `history.diff.countNewer.copy`. Every French and German word
       here is this hand's choice, the owner's to change, exactly as the 266 before them were. */
    expect(en('dialog.networkError.urlStart.copy')).toBe('URL was = ');
    expect(fr('dialog.networkError.urlStart.copy')).toBe("L'URL était = ");
    expect(de('dialog.networkError.urlStart.copy')).toBe('URL war = ');
    expect(en('dialog.networkError.errorWord.copy')).toBe(' error = ');
    expect(fr('dialog.networkError.errorWord.copy')).toBe(' erreur = ');
    expect(de('dialog.networkError.errorWord.copy')).toBe(' Fehler = ');
    // WHAT THE USER IS SHOWN, composed the way the six call sites compose it. The ENGLISH answer is the sentence this
    // app has always written -- a new row must not change the language it is named after -- and it is pinned as the
    // whole string, not as two halves.
    const compose = (ask: (key: Parameters<typeof msg>[0]) => string) =>
      ask('dialog.networkError.urlStart.copy') +
      '/api/notes/n-1/rename' +
      ask('dialog.networkError.errorWord.copy') +
      'Error: boom';
    expect(compose(en)).toBe('URL was = /api/notes/n-1/rename error = Error: boom');
    expect(compose(fr)).toBe("L'URL était = /api/notes/n-1/rename erreur = Error: boom");
    expect(compose(de)).toBe('URL war = /api/notes/n-1/rename Fehler = Error: boom');
    /* THE MOVE, AS SOURCE TEXT (G48: `split`, never a constructed RegExp). The needle is the CALL composition, one
       line in every file after prettier, so it is the ask and not a comment. 6 sites / 12 asks across 5 files,
       counted off the five files themselves. RE-POINTED 2026-12-21 (the editor split): the editor's site stands
       in `noteSave.ts`, the file the failure half of the save moved into -- 6 sites and 5 files unchanged, one of them renamed. */
    const hosts: [string, string, number][] = [
      ['features/editor/noteSave.ts', noteSaveMoveSource, 1],
      ['features/history/useFolderHistoryPanel.ts', folderPanelSource, 1],
      ['features/history/useHistoryPanel.ts', historyPanelSource, 1],
      ['features/note/useNoteConfirmHandlers.ts', noteConfirmHandlersSource, 1],
      ['features/note/useNoteRenameAndMoveDialogs.ts', noteRenameAndMoveSource, 2],
    ];
    for (const [name, source, sites] of hosts) {
      expect(
        count(
          source,
          "msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error",
        ),
        name,
      ).toBe(sites);
      expect(
        count(source, "= 'URL was = ' + url + ' error = ' + error"),
        `${name}: the old spelling, gone from code`,
      ).toBe(0);
      expect(
        count(source, "|| 'URL was = ' + url + ' error = ' + error"),
        `${name}: the old fallback, gone from code`,
      ).toBe(0);
    }
    expect(hosts.reduce((total, [, , sites]) => total + sites, 0)).toBe(6);
    /* THE FIVE FILES THIS ACT GREW, pinned as data (D18: a file that crosses the aim is NAMED with its number, not
       shaved inside a copy commit). Measured here, and each delta read off `git diff --numstat` at this stop:
       `useMarkdownEditor.ts` 349 -> 354 (6/1), `useFolderHistoryPanel.ts` 308 -> 313 (5/1), `useHistoryPanel.ts`
       255 -> 259 (5/1), `useNoteConfirmHandlers.ts` 250 -> 257 (7/1) and `useNoteRenameAndMoveDialogs.ts` 292 ->
       306 (12/2). ONE NEW CROSSING among them and it is named rather than let pass: `useNoteConfirmHandlers.ts`
       stood at EXACTLY the 250 aim at the previous stop -- the only one of the five inside it -- and it is 7 OVER
       now, because the sentence it spelled in its create half became a wrapped call plus its own naming comment.
       MEASURED AGAIN 2026-11-08 at P8 row `R8.3` STAGE D's rebuild half (the owner's word "Build it", answering
       the ask this hand put): this table's `useMarkdownEditor.ts` row is re-pointed 354 -> 383 (133 OVER the aim,
       117 short of the 500 redesign line) because a language press now rebuilds the editor instance --
       `git diff --numstat` reads 30 / 1 for that ONE file. The other four rows did NOT move (313, 259, 260, 306 as
       written above) and NO new file crossed the aim at this stop: 23 files stand over it. This act keyed NO row,
       so every other count this file owns stands as written -- 281 keys, the 124 / 39 / 118 suffixes, 1,294 lines
       of `messages.ts`, and the per-file asks of the group D and group E files. `useHistoryPanel.ts` is pinned at its
       number in `useVersionRestore.test.ts` and `useMarkdownEditor.ts` in `useMarkdownEditor.test.ts`; the other
       three carry no size pin of their own anywhere in the suite, which is why they are pinned HERE, beside the
       act that moved them. THE SIBLING PIN OF EACH NUMBER STANDS IN `features/editor/useMarkdownEditor.test.ts`
       and is re-pointed IN THE SAME ACT to the same number -- the two pins of one file are re-pointed TOGETHER,
       the lesson `docs/P8-PLAN.md` section 57 wrote down after the run that answered RED at one of them. The
       re-points below stand in the order they were written, each against the tree of its own day. */
    /* RE-POINTED 2026-11-07 (`R8.3`, SPANISH): THE FILE TABLE UNDER IT STANDS EXACTLY AS PINNED -- no file of this
       five moved, because a language is a dictionary row and not a source line. THE SENTENCE ABOVE IT IS NOW STALE
       IN ITS OWN NUMBERS and is left where it was written rather than retyped: the Spanish act keyed no sentence
       either, but it did move the dictionary it sits in -- 281 keys became 283, the 124 / 39 / 118 suffixes became
       125 / 40 / 118, and `messages.ts` 1,294 lines became 1,639. The live numbers are pinned in their own rows above. */
    /* RE-POINTED 2026-11-10 (`P8` working session 45, NIGHT AT BOOT -- the owner's "4 ok do it" and his shape
       ruling "Do the recommendation", option (B) of `docs/P8-PLAN.md` section 74). ONLY THIS TABLE'S FIRST ROW
       MOVED, and it moved for a COMMENT and not for behaviour: `useMarkdownEditor.ts` 383 became 394 (144 OVER the
       250 aim, 106 short of the 500 redesign line) because this act wrote ELEVEN lines of NEW text beside the line
       that picks the editor's Vditor theme -- that line's own trailing sentence and `vditorConfig.ts:34`'s "never
       at mount" both became conditional once `features/navigation/useLayoutPanels.ts` started running the night
       handler at boot on a dark-reporting machine, and a correction belongs beside the sentence it qualifies.
       `git diff --numstat` reads 11 / 0. THE OTHER ROWS DID NOT MOVE (260, 53, 112 and every other file this table
       owns), `messages.ts` did not move (4,127 lines, no row keyed, `.label` still 130 and `.tip` still 45), and
       NO new file joined the over-aim list: 23 files stand over it. */
    /* RE-POINTED 2026-12-18 (option A MVP -- cross-panel selection transfer, editor -> assistant draft, the owner's
       ordered word "Implement MVP of option A"): ONLY THIS TABLE'S FIRST ROW MOVED. `useMarkdownEditor.ts` 394
       became 461 (211 OVER the 250 aim, 39 short of the 500 redesign line) because a `Ctrl+Shift+K` chord now hands
       the editor's own selection to `src/stores/transferStore.ts` -- `git diff --numstat` 68 / 1: one import line
       re-written, one new import (the store), three lines at the store call, and SIXTY-THREE at the one place
       under `setEditorTheme` (32 lines of dated comment, 20 of handler, 10 of registration and removal, 1 blank).
       THE ACT KEYS NO DICTIONARY ROW and adds no locale: the chord refuses silently and the composer says nothing
       (`git diff --name-only` lists 0 file under `src/i18n/messages/`; the group-E `msg('` asks stand at 6). */
    /* RE-POINTED 2026-12-19 (preview-half fallback of the `Ctrl+Shift+K` chord -- the owner's ordered fix, his
       report VERBATIM "not working"): ONLY THIS TABLE'S FIRST ROW MOVED. `useMarkdownEditor.ts` 461 became 485
       (235 OVER the 250 aim, 15 short of the 500 redesign line) -- `git diff --numstat` 25 / 1: seventeen lines of
       dated comment inside the handler plus eight lines of code, while the old refusal line stands UNMOVED
       VERBATIM in the diff as the final gate. THE ACT KEYS NO DICTIONARY ROW and adds no locale: the fallback still refuses silently. */
    /* RE-POINTED 2026-12-19 (the transfer toolbar-button act): the FIRST row moved, 485 became 538 (the file
       stands 288 OVER the 250 aim -- named, not shaved; the sibling pin re-pointed to the same number). 0 other row moved. */
    /* RE-POINTED A SECOND TIME 2026-12-19, same day (the FENCE act -- the owner's ordered fix, his report VERBATIM
       "the selection should be taken INSIDE the vditor instance, there is a problem with ```md for instance"):
       ONLY THIS TABLE'S FIRST ROW MOVED AGAIN. `useMarkdownEditor.ts` 538 became 676 (426 OVER the 250 aim, 126
       short of the 500 redesign line) -- `git diff --numstat` 148 / 10: FIVE module-level fence helpers (the
       vendor's own ancestor walk re-spelled here because the bundle exports the `Vditor` class only), the fence
       rebuild beside the shared body's refusal, the range read moved out of the PREVIEW-HALF FALLBACK, and the
       chord's gate re-keyed on the SELECTION instead of `event.target`. THE ACT KEYS NO DICTIONARY ROW and adds no
       locale: the `msg('` count of that file is re-taken at this stop and answers 8, UNMOVED. */
    /* RE-POINTED A THIRD TIME 2026-12-19, same day (the owner's ordered SUPERSESSION of the fence act, his word
       VERBATIM "It does not make sense, you should get the data by retrieving it directly on the vditor
       instance!"): ONLY THIS TABLE'S FIRST ROW MOVED AGAIN. `useMarkdownEditor.ts` 676 became 665 (415 OVER the
       250 aim -- 11 short of the 426 named above) -- `git diff --numstat` 59 / 70: the DOM FENCE WALKER is DELETED
       on the owner's ordered supersession, a 31-line value-based line-scan (`fenceBlockHolding`, fed by
       `instance.getValue()` -- the instance's own raw markdown) stands in its place, and the act's comment blocks
       are kept or re-keyed, never rewritten. THE ACT KEYS NO DICTIONARY ROW and adds no locale: `msg('` answers 8, UNMOVED. */
    /* RE-POINTED A FOURTH TIME 2026-12-19, same day (SECOND ACT -- the copy trick, the owner's ordered rebuild, his
       word VERBATIM "The approach is dumb, the trick is to ask veditor to do a copy of the selection, grab the
       clipboard data, and push it. Problem solved."): ONLY THIS TABLE'S FIRST ROW MOVED AGAIN.
       `useMarkdownEditor.ts` 665 became 638 (388 OVER the 250 aim, 138 short of the 500 redesign line) --
       `git diff --numstat` 73 / 100: the value line-scan (`fenceBlockHolding`, 39 lines with its doc comment) and
       the selection-payload path of `97a6273` (7 lines) are DELETED with the four dated in-body notes that
       narrated them (48 lines), and 18 lines of the copy trick plus 55 lines of dated comment stand in their
       place. THE ACT KEYS NO DICTIONARY ROW and adds no locale: `msg('` answers 8, UNMOVED, and `Notify.create(`
       answers 7, UNMOVED. */
    /* RE-POINTED 2026-12-19 SECOND HALF (assistant -> editor -- the owner's ordered "Copy to Editor" act): ONLY
       THIS TABLE'S FIRST ROW MOVED. `useMarkdownEditor.ts` 638 became 684 (434 OVER the 250 aim, 66 short of the
       500 redesign line) -- `git diff --numstat` 46 / 0: 16 code lines of the consume half of the reverse transfer,
       a 26-line dated block comment and 4 blank lines. THE ACT KEYS NO ROW OF THIS DICTIONARY and adds no locale:
       the three new sentences it speaks are the assistant module's own (`features/assistant/i18n/app.ts`, nine
       locales); `msg('` in that file answers 8, UNMOVED, and `Notify.create(` answers 7, UNMOVED. */
    /* RE-POINTED 2026-12-19 THIRD ACT (the REMAINS fix of the same reverse transfer, at the owner's ordered word on
       the mobile "Copy to Editor" button VERBATIM "Copy to Editor" is "really annoying"): ONLY THIS TABLE'S FIRST
       ROW MOVED AGAIN. `useMarkdownEditor.ts` 684 became 715 (465 OVER the 250 aim, 35 short of the 500 redesign
       line) -- `git diff --numstat` 37 / 6 (net +31): the second decline (a hidden editor half now declines before
       it consumes), the 4-line visibility helper, the (`pendingEditorText`, `editorWakeTick`) watcher pair, and 28
       lines of dated comment. THE ACT KEYS NO ROW OF THIS DICTIONARY and adds no locale. */
    /* RE-POINTED 2026-12-19 GAP ACT (gap 2, the owner's ordered Copy-to-Editor finish -- the landing report joined
       `takeTextFromAssistant`): ONLY THIS TABLE'S FIRST ROW MOVED AGAIN. `useMarkdownEditor.ts` 715 became 721,
       465 OVER the 250 aim became 471 -- `git diff --numstat` 6 / 0 (4 comment lines + 2 code lines). THE ACT KEYS
       NO ROW OF THIS DICTIONARY and adds no locale: the announcement it moves is the assistant module's own row,
       re-asked UNMOVED in `features/assistant/i18n/copyToEditor.test.ts`. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): FIVE rows of this table moved
       and every one of them moved for 0 dictionary reason -- 28 debug console.log lines left these five files,
       each file keeping the dated line that names the act (prettier joined the blank lines left at the removal
       sites): `useMarkdownEditor.ts` 721 -> 714 (464 OVER), `useFolderHistoryPanel.ts` 313 -> 307 (57 OVER),
       `useHistoryPanel.ts` 259 -> 256 (6 OVER), `useNoteConfirmHandlers.ts` 260 -> 254 (4 OVER),
       `useNoteRenameAndMoveDialogs.ts` 306 -> 291 (41 OVER). 0 `msg('` count moved in any of them (re-taken at
       this stop). The numbers written above stand as the measurements of the trees they were written on. */
    /* RE-POINTED 2026-12-20 (the owner's ordered iPad narrow-column toolbar, option 2): ONLY THIS TABLE'S FIRST ROW
       MOVED AGAIN, and for 0 dictionary reason -- `useMarkdownEditor.ts` 714 became 796 (464 OVER the 250 aim
       became 546), the one `ResizeObserver` route its own test re-points to the same number. 0 `msg('` count moved
       (re-taken: 8), 0 row of this dictionary is keyed or re-asked by the act. */
    /* RE-POINTED 2026-12-21 (THE EDITOR SPLIT, the owner's ordered redesign at the 500-line census line): the FIRST
       ROW moved for 0 dictionary reason -- `useMarkdownEditor.ts` 796 -> 608 -> 338, the code of two concepts
       moving out (`noteSave.ts` 163 lines with FIVE of the asks this table's rows above count, `editorTransfer.ts`
       217 with TWO), 0 `msg('` count leaving this feature (1 + 5 + 2, re-taken at this stop) and 0 row of this
       dictionary keyed or re-asked by the act. THE ROW STAYS IN THIS TABLE: 338 is still 88 OVER the 250 aim. THE
       SPECIAL CASE BELOW IS GONE WITH THE FACT IT EXCUSED: 0 row of this table -- and 0 file of the editor feature
       -- now stands PAST the 500-line redesign line, so every row is measured against the ceiling. THE TWO NEW
       FILES join NO row of this table: both stand INSIDE the 250 aim. */
    /* RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): the FIRST ROW LEFT THIS
       TABLE -- `useMarkdownEditor.ts` 332 became 162 (the build and the three rebuild routes to `editorBuild.ts`,
       217 lines, and the two insert hooks and the refusal both call to `editorInsertHooks.ts`, 55), so the file
       this table named as OVER the 250 aim stands INSIDE it now, and a row that is no longer over the aim is not a
       `grew` row: the census still carries the count (162), and `./useMarkdownEditor.test.ts`'s budget row re-asks
       it with the `< 250` reading the fact flipped. 0 `msg('` count moved (1 + 0 + 0, re-taken at this stop) and 0
       row of this dictionary keyed or re-asked by the act. THE OTHER FOUR ROWS STAND. */
    const grew: [string, string][] = [
      ['features/history/useFolderHistoryPanel.ts', folderPanelSource],
      ['features/history/useHistoryPanel.ts', historyPanelSource],
      ['features/note/useNoteConfirmHandlers.ts', noteConfirmHandlersSource],
      ['features/note/useNoteRenameAndMoveDialogs.ts', noteRenameAndMoveSource],
    ];
    for (const [name, source] of grew) {
      // Every row of this table stands OVER the 250 aim; the count lives in the census, so the two rule
      // checks read the census value and not the file.
      expect(lines(source), name).toBe(EXPECTED_LINES[name]);
      expect(EXPECTED_LINES[name], name).toBeGreaterThan(250);
      expect(EXPECTED_LINES[name], name).toBeLessThan(500);
    }
    // THE OLD SPELLING SURVIVES AS COMMENTS ONLY, and the count is written rather than smoothed: `'URL was = '`
    // still reads once in `useFolderHistoryPanel.ts` (the comment naming what its catch shows) and once in
    // `useHistoryPanel.ts` (its header), because committed text is not rewritten by this act. It answers ZERO in the other three.
    /* 2026-12-18 (review row 6, the prose-pin sweep): the two counts of `'URL was = '` in the two history panels
       (1 each) are OUT. Both matches are committed comment text (`useFolderHistoryPanel.ts:189`,
       `useHistoryPanel.ts:42`), so they measured wording. The code-side claim is pinned above in the `hosts` loop:
       the composed `msg('dialog.networkError.urlStart.copy') + url + ...` spelling answering the site count, and
       the old `'URL was = ' + url + ' error = ' + error` spelling answering 0 in every host. The comments stand
       untouched; 0 behavior changed. */
    expect(
      count(markdownEditorMoveSource, "'URL was = '") +
        count(noteConfirmHandlersSource, "'URL was = '") +
        count(noteRenameAndMoveSource, "'URL was = '"),
      'the three files that hold neither the spelling nor a comment quoting it',
    ).toBe(0);
    /* WHAT THIS ACT DID NOT KEY, NAMED AS FINDINGS AND NOT MOVED -- measured at this stop over `src`, and none of
       it reachable by the scratch census `docs/P8-PLAN.md` section 21 names, because that script reads
       single-quoted strings and every unit below is written with a backtick. ELEVEN sentences in EIGHT files, all
       of them shown in the same network-error dialog: `features/browse/useBrowseTreeWiring.ts` 2 (`URL = ...,
       error = ...` and `Failed to load notes for node ...`), `features/history/useRestoreRecord.ts` 1,
       `features/history/useVersionRestore.ts` 1, `features/move/useMoveFolderDialog.ts` 1,
       `features/node/useNewNodeDialog.ts` 1, `features/node/useNodeRenameAndDeleteDialogs.ts` 2,
       `features/note/useNoteConfirmHandlers.ts` 1 (`Error deleting note (id=...)`, the delete half of a file this
       act touched only on its create half) and `features/trash/useTrashPanel.ts` 2. HIS naming decides whether they
       become a tranche; this row does not spend it. */
  });

  it('THE TWELVE SENTENCES CENSUS #4 READ, KEYED (`R8.3`, 2026-11-07, the owner\'s word "Finish all the sentences remaining"): 13 rows in 3 languages, 12 sites in 8 files, and the English the user reads UNCHANGED', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    const fr = (key: Parameters<typeof msg>[0]) => inLocale('fr', () => msg(key));
    const de = (key: Parameters<typeof msg>[0]) => inLocale('de', () => msg(key));
    /* CORRECTION IN NEW TEXT to the row above, which named ELEVEN sentences in EIGHT files: measured with
       `C:/msys64/tmp/p8_r810_census4.py` it is TWELVE units in those same eight files, because census #3 also
       missed a `Notify` toast (`Error loading tree`, in `features/browse/useBrowseTreeWiring.ts`) -- its
       developer-copy rule read the FIRST line carrying a literal, and the words 'Error loading tree' appear on a
       `console.error` line above the message, so the toast was counted as developer copy. Census #4 reads a
       literal as developer copy only when EVERY line carrying it is developer. THE WHOLE JOB, re-taken: 21 units in
       11 files, of which 7 are `views/HelpPage.vue` (ruled out by him), 1 is the closed backend comparison constant
       in `api/permissionRefusal.ts` (STAGE E), 1 is the false `[attr:text]` hit in `features/editor/vditorConfig.ts`
       (RE-POINTED 2026-12-22 BY THE THIRD SPLIT: the hit sits in `features/editor/editorToolbarEntries.ts` now --
       the transfer glyph moved with the pieces every bar is built from)
       -- TWELVE real units, needing THIRTEEN rows, because one sentence interpolates TWO values and is cut in two. */
    expect(en('browse.tree.loadFailed.copy')).toBe('Error loading tree');
    expect(fr('browse.tree.loadFailed.copy')).toBe("Erreur lors du chargement de l'arborescence");
    expect(de('browse.tree.loadFailed.copy')).toBe('Fehler beim Laden des Baums');
    expect(en('browse.tree.notesLoadFailedPrefix.copy')).toBe('Failed to load notes for node ');
    expect(fr('browse.tree.notesLoadFailedPrefix.copy')).toBe('Échec du chargement des notes pour le nœud ');
    expect(de('browse.tree.notesLoadFailedPrefix.copy')).toBe('Laden der Notizen für den Knoten fehlgeschlagen ');
    expect(en('dialog.networkError.urlEqual.copy')).toBe('URL = ');
    expect(fr('dialog.networkError.urlEqual.copy')).toBe('URL = ');
    expect(de('dialog.networkError.urlEqual.copy')).toBe('URL = ');
    expect(en('dialog.networkError.errorComma.copy')).toBe(', error = ');
    expect(fr('dialog.networkError.errorComma.copy')).toBe(', erreur = ');
    expect(de('dialog.networkError.errorComma.copy')).toBe(', Fehler = ');
    expect(en('dialog.networkError.createNodeFailed.copy')).toBe('Failed to create node');
    expect(fr('dialog.networkError.createNodeFailed.copy')).toBe('Échec de la création du nœud');
    expect(de('dialog.networkError.createNodeFailed.copy')).toBe('Erstellen des Knotens fehlgeschlagen');
    expect(en('dialog.networkError.renameNodeFailedPrefix.copy')).toBe('Failed to rename node (id=');
    expect(fr('dialog.networkError.renameNodeFailedPrefix.copy')).toBe('Échec du renommage du nœud (id=');
    expect(de('dialog.networkError.renameNodeFailedPrefix.copy')).toBe('Umbenennen des Knotens fehlgeschlagen (id=');
    expect(en('dialog.networkError.deleteNodeWord.copy')).toBe('Error deleting node: ');
    expect(fr('dialog.networkError.deleteNodeWord.copy')).toBe('Erreur lors de la suppression du nœud : ');
    expect(de('dialog.networkError.deleteNodeWord.copy')).toBe('Fehler beim Löschen des Knotens: ');
    expect(en('dialog.networkError.deleteNoteFailedPrefix.copy')).toBe('Error deleting note (id=');
    expect(fr('dialog.networkError.deleteNoteFailedPrefix.copy')).toBe('Erreur lors de la suppression de la note (id=');
    expect(de('dialog.networkError.deleteNoteFailedPrefix.copy')).toBe('Fehler beim Löschen der Notiz (id=');
    expect(en('dialog.networkError.moveFolderFailedPrefix.copy')).toBe('Failed to move folder (id=');
    expect(fr('dialog.networkError.moveFolderFailedPrefix.copy')).toBe('Échec du déplacement du dossier (id=');
    expect(de('dialog.networkError.moveFolderFailedPrefix.copy')).toBe('Verschieben des Ordners fehlgeschlagen (id=');
    expect(en('dialog.networkError.versionRestoreFailedPrefix.copy')).toBe('Failed to restore a saved version (id=');
    expect(fr('dialog.networkError.versionRestoreFailedPrefix.copy')).toBe(
      "Échec de la restauration d'une version enregistrée (id=",
    );
    expect(de('dialog.networkError.versionRestoreFailedPrefix.copy')).toBe(
      'Wiederherstellung einer gespeicherten Version fehlgeschlagen (id=',
    );
    expect(en('dialog.networkError.restoreRecordReadFailedPrefix.copy')).toBe(
      'Could not read who brought a saved version back (note id=',
    );
    expect(fr('dialog.networkError.restoreRecordReadFailedPrefix.copy')).toBe(
      'Impossible de lire qui a ramené une version enregistrée (id de note=',
    );
    expect(de('dialog.networkError.restoreRecordReadFailedPrefix.copy')).toBe(
      'Konnte nicht lesen, wer eine gespeicherte Version zurückgebracht hat (Notiz id=',
    );
    expect(en('dialog.networkError.restoreFolderFailedPrefix.copy')).toBe('Failed to restore folder (id=');
    expect(fr('dialog.networkError.restoreFolderFailedPrefix.copy')).toBe('Échec de la restauration du dossier (id=');
    expect(de('dialog.networkError.restoreFolderFailedPrefix.copy')).toBe(
      'Wiederherstellung des Ordners fehlgeschlagen (id=',
    );
    expect(en('dialog.networkError.restoreNoteFailedPrefix.copy')).toBe('Failed to restore note (id=');
    expect(fr('dialog.networkError.restoreNoteFailedPrefix.copy')).toBe('Échec de la restauration de la note (id=');
    expect(de('dialog.networkError.restoreNoteFailedPrefix.copy')).toBe(
      'Wiederherstellung der Notiz fehlgeschlagen (id=',
    );
    /* THE CLAIM THAT MATTERS MOST, PINNED AS DATA: the ENGLISH a user reads did not move by one character. Each row 
       below composes the new rows exactly as the call site composes them and compares the answer with the string the 
       tree wrote before this act -- which is why NOT ONE value pin in the feature tests moved in this commit. */
    expect(en('browse.tree.notesLoadFailedPrefix.copy') + 'root-1').toBe('Failed to load notes for node root-1');
    expect(
      en('dialog.networkError.urlEqual.copy') +
        '/api/notenodes/active' +
        en('dialog.networkError.errorComma.copy') +
        'Error: boom',
    ).toBe('URL = /api/notenodes/active, error = Error: boom');
    expect(en('dialog.networkError.renameNodeFailedPrefix.copy') + 'child-1' + ')').toBe(
      'Failed to rename node (id=child-1)',
    );
    expect(en('dialog.networkError.deleteNodeWord.copy') + 'Error: boom').toBe('Error deleting node: Error: boom');
    expect(en('dialog.networkError.deleteNoteFailedPrefix.copy') + 'n-1' + ')').toBe('Error deleting note (id=n-1)');
    expect(en('dialog.networkError.moveFolderFailedPrefix.copy') + 'child-1' + ')').toBe(
      'Failed to move folder (id=child-1)',
    );
    expect(en('dialog.networkError.versionRestoreFailedPrefix.copy') + 'v-1' + ')').toBe(
      'Failed to restore a saved version (id=v-1)',
    );
    expect(en('dialog.networkError.restoreRecordReadFailedPrefix.copy') + 'n-1' + ')').toBe(
      'Could not read who brought a saved version back (note id=n-1)',
    );
    expect(en('dialog.networkError.restoreFolderFailedPrefix.copy') + 'node-2' + ')').toBe(
      'Failed to restore folder (id=node-2)',
    );
    expect(en('dialog.networkError.restoreNoteFailedPrefix.copy') + 'note-2' + ')').toBe(
      'Failed to restore note (id=note-2)',
    );
    // And the SAME composition in the two new languages, pinned once each, so the locale claim is more than a row count.
    expect(fr('dialog.networkError.deleteNoteFailedPrefix.copy') + 'n-1' + ')').toBe(
      'Erreur lors de la suppression de la note (id=n-1)',
    );
    expect(de('dialog.networkError.deleteNoteFailedPrefix.copy') + 'n-1' + ')').toBe(
      'Fehler beim Löschen der Notiz (id=n-1)',
    );
    /* THE SITES, counted as asks (G48: `split`, never a constructed RegExp). The counts are this file's own proof: 4 + 1 
       + 1 + 2 + 3 + 5 + 6 + 4 = 26 asks across the eight files, of which TWELVE arrived in this act and fourteen were 
       already here from the earlier acts of this row. */
    const sites: [string, string, number][] = [
      ['features/browse/useBrowseTreeWiring.ts', browseTreeWiringMoveSource, 4],
      ['features/history/useRestoreRecord.ts', restoreRecordMoveSource, 1],
      ['features/history/useVersionRestore.ts', versionRestoreMoveSource, 1],
      ['features/move/useMoveFolderDialog.ts', moveFolderOpenerSource, 2],
      ['features/node/useNewNodeDialog.ts', newNodeOpenerSource, 3],
      ['features/node/useNodeRenameAndDeleteDialogs.ts', nodeRenameAndDeleteSource, 5],
      ['features/note/useNoteConfirmHandlers.ts', noteConfirmHandlersSource, 6],
      ['features/trash/useTrashPanel.ts', trashPanelMoveSource, 4],
    ];
    for (const [name, source, asks] of sites) {
      expect(count(source, "msg('"), name).toBe(asks);
    }
    expect(sites.reduce((total, [, , asks]) => total + asks, 0)).toBe(26);
    // THE TWELVE SPELLINGS, counted GONE from code. The needle keeps its BACKTICKS, which is what makes it a spelling
    // and not a mention: a comment may name a sentence, only code can spell it in backticks.
    for (const gone of [
      '`URL = ${url}, error = ${String(error)}`',
      '`Failed to load notes for node ${key}`',
      '`Could not read who brought a saved version back (note id=${noteId})`',
      '`Failed to restore a saved version (id=${saved.id})`',
      '`Failed to move folder (id=${folderId})`',
      '`Failed to create node`',
      '`Failed to rename node (id=${nodeId})`',
      '`Error deleting node: ${String(error)}`',
      '`Error deleting note (id=${noteId})`',
      '`Failed to restore folder (id=${key})`',
      '`Failed to restore note (id=${row.id})`',
    ]) {
      expect(
        sites.reduce((total, [, source]) => total + count(source, gone), 0),
        gone,
      ).toBe(0);
    }
    expect(sites.length).toBe(8);
    // The toast, counted as the ASK it is now and as the spelled property it is not any more.
    expect(count(browseTreeWiringMoveSource, "message: msg('browse.tree.loadFailed.copy')")).toBe(1);
    expect(count(browseTreeWiringMoveSource, "message: 'Error loading tree'")).toBe(0);
    /* THE THREE RESIDUES, counted where they live rather than smoothed out of the claim. `useBrowseTreeWiring.ts`
       still writes 'Error loading tree' ONCE -- on its `console.error` line, developer copy, it stays -- and
       'Failed to load notes for node' ONCE, in the committed comment that names what the dialog used to show.
       `useNodeRenameAndDeleteDialogs.ts` carries 'Error deleting node' ONCE, inside the comment THIS act wrote to
       explain the cut. None of the three is code and none is deleted. */
    expect(count(browseTreeWiringMoveSource, 'Error loading tree')).toBe(1);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the two residue counts are OUT -- 'Failed to load notes for
       node' at 1 in `useBrowseTreeWiring.ts` and 'Error deleting node' at 1 in
       `useNodeRenameAndDeleteDialogs.ts`. Both matches are comment text (`useBrowseTreeWiring.ts:72`,
       `useNodeRenameAndDeleteDialogs.ts:254`), so they measured wording. The code side is pinned by the lines
       beside them: `message: msg('browse.tree.loadFailed.copy')` at 1 and `message: 'Error loading tree'` at 0,
       and by the `gone` loop above that answers 0 for the four spelled-out sentences across the eight files. The
       comments stand untouched; 0 behavior changed. */
    /* THE EIGHT FILES THIS ACT GREW, pinned as data (D18: a file over the aim is NAMED with its number, never
       shaved inside a copy commit). Each delta read off `git diff --numstat` at this stop: browse 302 -> 311
       (12/3), `useRestoreRecord.ts` 118 -> 123 (6/1), `useVersionRestore.ts` 219 -> 223 (5/1),
       `useMoveFolderDialog.ts` 201 -> 207 (7/1), `useNewNodeDialog.ts` 229 -> 232 (4/1),
       `useNodeRenameAndDeleteDialogs.ts` 268 -> 274 (8/2), `useNoteConfirmHandlers.ts` 257 -> 260 (4/1),
       `useTrashPanel.ts` 278 -> 282 (6/2). FOUR were already over the 250 aim before this act and remain over it;
       FOUR were inside it and REMAIN inside it. NO FILE CROSSED THE AIM IN THIS COMMIT -- worth pinning precisely
       because the previous act did cross one. */
    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 1, beside the group list
       itself): `features/browse/useBrowseTreeWiring.ts` moved 311 -> 378 IN THIS ACT. It stood at 375 when section
       48 wrote this list; it then grew the null-id filter the typecheck refused (`Note.id` is `string | null` at
       `src/models/Note.ts` line 2, so a page names `(string | null)[]` while `loadChipsFor` asks `string[]`) and
       prettier re-broke the file's own lines, which is where 378 comes from. The rest of the growth is the tag
       branch of `loadNotesFor`, the chip tail after `applyLoadedNotes`, the `filterTag` watch and their comments. A
       row `R8.3` wrote for the copy act therefore moves for a tag act, and the reason is written here rather than
       left to a diff. The OTHER SEVEN entries of this list are UNCHANGED. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): SEVEN of these eight rows
       moved, 0 of them for a dictionary reason -- the strip took debug console.log lines out (and left one dated
       line per file; in `useVersionRestore.ts` and `useMoveFolderDialog.ts` the two 'refusal' lines were
       RE-CLASSIFIED log -> warn with a two-line justification each, which is why that row stands where it does),
       and prettier joined the blank lines left at the removal sites: browseTreeWiring 378 -> 366,
       useVersionRestore 223 -> 227, useMoveFolderDialog 207 -> 201, useNewNodeDialog 232 -> 231,
       useNodeRenameAndDeleteDialogs 274 -> 264, useNoteConfirmHandlers 260 -> 254, useTrashPanel 282 -> 280.
       `useRestoreRecord.ts` 123 is UNMOVED -- it carried 0 console.log to begin with. NO file crossed the 250 aim
       in this act; the numbers above stand as the measurements of their trees. */
    const grewHere: [string, string][] = [
      ['features/browse/useBrowseTreeWiring.ts', browseTreeWiringMoveSource],
      ['features/history/useRestoreRecord.ts', restoreRecordMoveSource],
      ['features/history/useVersionRestore.ts', versionRestoreMoveSource],
      ['features/move/useMoveFolderDialog.ts', moveFolderOpenerSource],
      ['features/node/useNewNodeDialog.ts', newNodeOpenerSource],
      ['features/node/useNodeRenameAndDeleteDialogs.ts', nodeRenameAndDeleteSource],
      ['features/note/useNoteConfirmHandlers.ts', noteConfirmHandlersSource],
      ['features/trash/useTrashPanel.ts', trashPanelMoveSource],
    ];
    for (const [name, source] of grewHere) {
      // The census owns the count; what this table still owns is the 500-line redesign ceiling it grew under.
      expect(lines(source), name).toBe(EXPECTED_LINES[name]);
      expect(EXPECTED_LINES[name], name).toBeLessThan(500);
    }
  });

  it('THE 2026-11-10 SPLIT OF `src/i18n/messages.ts` (`ASK 124` ANSWERED "A"): 27 modules under `./messages/`, every key of `MESSAGE_KEYS` in EXACTLY ONE of them, and the entry point still answering `msg` / `MessageKey` / `MESSAGE_KEYS` with 0 caller moved', () => {
    /* WHY THIS TEST EXISTS (2026-11-10, the owner's letter "A" to `docs/P8-PLAN.md` ASK 124, on his ruling of the
       day before -- "split question: we split when we can and when it makes sense,"). The line-count pin above is
       a CENSUS of the entry file and it says nothing about the SPLIT: a file could shrink by losing rows and this
       test would still pass. So the purpose of the act is pinned directly -- the rows moved OUT into namespace
       modules, EVERY key lives in EXACTLY ONE of them (not two, not none), each module keeps the `satisfies`
       refusal on the ONE row shape `row.ts` owns, the entry point still exports the three names every caller asks,
       and NO caller of this dictionary moved. EVERY NUMBER BELOW IS RE-READ FROM THE TREE AT RUN TIME (the `?raw`
       glob is the house pattern, `src/api/client.test.ts` line 100 and `src/i18n/locale.test.ts` line 32), and the
       shape of the board -- 27 modules -- is the number the split ANSWERED after the plan's own re-grouping rule,
       not the 25 it printed at the namespace seam. TWO PINS ELSEWHERE HAD TO BE RE-POINTED BECAUSE OF THIS ACT,
       and both say so beside their number: `src/api/client.test.ts`'s sweep length (120 became 148, the 28 files
       this split added under `src/i18n/messages/`) and the Portuguese "same word as English" list above this file
       (its 13 NAMES stand, but their ORDER follows the dictionary, and the dictionary is now assembled module by
       module). ONE FAULT OF THIS HAND IS KEPT HERE TOO: the sweep regex below first read `'(\.\.\/)+'` written
       with a raw slash inside a group -- an unterminated group in a JavaScript regular-expression LITERAL -- it
       typechecked into three TS syntax errors and is written now with the slash escaped. */
    const moduleSources = import.meta.glob('./messages/*.ts', {
      eager: true,
      query: '?raw',
      import: 'default',
    }) as Record<string, string>;
    const paths = Object.keys(moduleSources).sort();
    const modules = paths.filter((path) => !path.endsWith('/row.ts'));

    // 1. THE BOARD: 27 namespace modules beside the ONE row shape they all share.
    expect(paths, 'the row shape sits with the modules that use it').toEqual([...modules, './messages/row.ts'].sort());
    expect(modules.length, `the split wrote ${modules.length} modules: ${modules.join(', ')}`).toBe(27);

    // 2. EVERY KEY LIVES IN EXACTLY ONE MODULE -- the claim the split exists for, taken key by key off the key list.
    const holdersOf = (key: string) => modules.filter((path) => (moduleSources[path] ?? '').includes(`  '${key}': {`));
    for (const key of MESSAGE_KEYS) {
      const holders = holdersOf(key);
      expect(holders.length, `${key} lives in ${holders.join(', ')}`).toBe(1);
    }

    // 3. AND THE OTHER DIRECTION: the modules hold no row the entry point does not answer, and no module invented one.
    const rowsOf = (path: string) => (moduleSources[path] ?? '').match(/^  '[A-Za-z0-9.\-]+': \{/gm)?.length ?? 0;
    const rowsTotal = modules.reduce((sum, path) => sum + rowsOf(path), 0);
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): 307 became 310, the three rows named in the FIRST
    // re-point of this file (the `MESSAGE_KEYS.length` row above); 0 module joined the board -- the three rows
    // landed in `./messages/editorWords.ts`. These three counts and the one under the entry-point test move TOGETHER.
    expect(MESSAGE_KEYS.length, 'MESSAGE_KEYS is the dictionary').toBe(310);
    expect(new Set(MESSAGE_KEYS).size, 'and it is 310 UNIQUE keys').toBe(310);
    expect(rowsTotal, `the 27 modules hold ${modules.map((p) => rowsOf(p)).join(' + ')} rows`).toBe(310);

    // 4. EVERY MODULE KEEPS THE REFUSAL: the nine-field shape is owned ONCE, and each module `satisfies` it.
    for (const path of modules) {
      const source = moduleSources[path] ?? '';
      expect(source.includes("import type { MessageRow } from './row';"), `${path} imports the row shape`).toBe(true);
      expect(source.trimEnd().endsWith('} satisfies Record<string, MessageRow>;'), `${path} satisfies it`).toBe(true);
    }
    const rowSource = moduleSources['./messages/row.ts'] ?? '';
    expect(rowSource.includes('export type MessageRow = {'), 'row.ts exports the shape once').toBe(true);

    // 5. THE ENTRY POINT STILL ANSWERS THE THREE NAMES, and `msg` still takes a `MessageKey`.
    for (const line of [
      'export type MessageKey = keyof typeof MESSAGES;',
      'export const MESSAGE_KEYS = Object.keys(MESSAGES) as MessageKey[];',
      'export function msg(key: MessageKey): string {',
    ]) {
      expect(messagesFileSource.includes(line), `${line} still stands at src/i18n/messages.ts`).toBe(true);
    }
    const keys: Parameters<typeof msg>[0][] = MESSAGE_KEYS;
    expect(keys.length, 'MessageKey still accepts every key of the dictionary').toBe(310);
    expect(typeof msg('home.welcome.title.label')).toBe('string');

    // 6. NO CALLER MOVED: the entry file is the ONLY path in `src` that names a module under `./messages/`, and every
    //    caller still asks `../i18n/messages` -- the sweep is the house one (`!../**/*.test.ts` keeps the siblings out).
    const sweep = import.meta.glob(['../**/*.ts', '../**/*.vue', '!../**/*.test.ts'], {
      eager: true,
      query: '?raw',
      import: 'default',
    }) as Record<string, string>;
    const sweepPaths = Object.keys(sweep).sort();
    // THE SWEEP COUNT, re-taken out-of-band at each stop with the glob's own shape, run from `src/i18n`:
    // `find .. -type f \( -name '*.ts' -o -name '*.vue' \) ! -name '*.test.ts' | wc -l`. Each entry names the date,
    // the files that joined, and what did NOT move.
    // RE-POINTED 2026-12-18, 159 -> 195 (the ScopedChat2 mount, the owner's ordered word "Then do Implementation
    // B"): 36 non-test source files stand under `src/features/assistant/` that this sweep had never seen -- 11
    // `.vue`, 11 `i18n/`, 6 root `.ts`, 5 `composables/` and 3 `ui/`. The sentence below spelling 159 stands as the
    // record of the 2026-11-10 stop.
    // RE-POINTED 2026-12-18 (review row 8, the 250-line aim): 195 -> 205, the SAME ten files the `client.test.ts`
    // sweep of this stop re-pointed join this sweep -- nine `.ts` under `src/features/assistant/composables/` and
    // `SettingsModelField.vue` under its `components/`. 0 file left this tree, so the two sweeps move by the same
    // ten. The caller count below did NOT move: none of the ten asks the entry point (`grep -rn "i18n/messages"
    // src/features/assistant` answers 0), so 56 stands.
    /* RE-POINTED 2026-12-18 (option A MVP -- cross-panel selection transfer, the owner's ordered word "Implement
       MVP of option A"): 205 -> 206, ONE file -- `src/stores/transferStore.ts`, the store the editor's new
       `Ctrl+Shift+K` chord writes and the assistant composer reads (it lives under `src/stores/`, which this sweep
       has always read). WHAT DID NOT MOVE: 0 row of the dictionary joined and 0 word was added, so the
       `MESSAGE_KEYS` count this row sits beside stands at its pinned 307, and the caller count below is UNMOVED --
       neither `src/stores/transferStore.ts` nor its test sibling asks the entry point. */
    /* RE-POINTED 2026-12-19 (ROUTE A -- ONE assistant brain per app, the owner's ordered word VERBATIM "Delegate A
       to a worker and fix that already, I guess this is the source"): 206 -> 208, TWO files, both under
       `src/stores/` -- `assistantSessionStore.ts` (the session / tab / selection / reply state the two mounted
       `AssistantChat` halves each used to hold privately) and `assistantRequestStore.ts` (endpoint, key, model,
       optional request settings, /models list). 0 dictionary row joined and 0 word was added; the caller count
       below is UNMOVED -- neither new store asks the entry point (answers 0 and 0 at this stop), and the four
       assistant composables this act thinned to accessors asked it 0 times before and ask it 0 times now. */
    /* RE-POINTED 2026-12-19 SECOND HALF (assistant -> editor, the owner's ordered "Copy to Editor" act): 208 ->
       209, ONE file -- `src/features/assistant/composables/useSendToEditor.ts`, the press half of the reverse
       transfer, which `ChatList.vue` and `Composer.vue` call; the assistant folder answers 48 where the paragraph
       above counted 46 and its `composables/` 15 where they counted 14. 0 row of THIS dictionary joined -- the
       three rows this act keys are `features/assistant/i18n/app.ts`'s own -- and the caller count below is
       UNMOVED: the new composable spells 0 import of this entry point (the very regex the assertion below runs
       answers 0 on it; what its header carries is a PROSE name of the path, not an import), and
       `useMarkdownEditor.ts`, which this act grew by 46 lines, still asks 8 times, UNMOVED. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 2, the owner's ordered storage-namespace act): 209 -> 210, ONE
       file -- `src/stores/legacyStorageMigration.ts`, the one-time boot copy of the inventoried localStorage rows.
       0 row of THIS dictionary joined and 0 word was added, and the caller count below is UNMOVED -- the new file
       spells 0 import of this entry point. */
    /* RE-POINTED 2026-12-21 (THE EDITOR SPLIT): 210 -> 212, TWO files -- `src/features/editor/noteSave.ts` and
       `src/features/editor/editorTransfer.ts`, the save path and the panel transfer that left `useMarkdownEditor.ts`
       when it crossed the 500-line redesign line. 0 row of THIS dictionary joined, 0 word added, and 0 ask moved
       out of the feature (1 + 5 + 2, pinned in the group D table above). The caller count below DID move, and for
       the honest reason: the two new files each import `msg` from this entry point the way the file they came from
       does, so 56 became 58 (re-taken with the same regex this row runs). */
    /* RE-POINTED 2026-12-21 (THE ASSISTANT DICTIONARY SPLIT, the 250-line aim): 212 -> 222, TEN files, every one
       under `src/features/assistant/i18n/` -- `appKeys.ts` (the ONE key list of that dictionary) and the nine
       `rows/<locale>.ts` tables that left `app.ts` when it stood 945 lines; `app.ts` stays ONE file, the facade.
       0 row of THIS dictionary joined and 0 word added -- the split re-worded 0 row of the assistant module's OWN
       dictionary. The caller count below is UNMOVED at 58 and 0 name joined either regex this row runs: the ten
       new files ask `msg` 0 times and name 0 module under `./messages/` (what the nine row tables import is
       `../appKeys`), while `app.ts`, which does import them, spells them `./rows/<locale>` -- a path this sweep's
       pattern does not read. */
    /* RE-POINTED 2026-12-22 (the second split of the composable, the 250-line aim pass): 222 -> 224, TWO files,
       both under `src/features/editor/` -- `editorBuild.ts` and `editorInsertHooks.ts`, the build and the three
       rebuild routes on one side and the two insert hooks and the refusal both call on the other. 0 row of THIS
       dictionary joined and 0 word added; the caller count below is UNMOVED at 58: neither new file asks the entry
       point (the build asks `./locale`, not `./messages`; the hooks ask `./noteReadOnly`, which carries the two
       refusal rows the entry point composes). */
    /* RE-POINTED 2026-12-22 (the third split of the feature, the 250-line aim pass): 224 -> 227, THREE files,
       all under `src/features/editor/` -- `editorToolbar.ts` (the four bars), `editorToolbarEntries.ts` (the pieces
       every bar is built from) and `editorUpload.ts` (the upload hooks), the split `vditorConfig.ts` wrote. 0 row
       of THIS dictionary joined and 0 word added; the caller count below moved 58 -> 59 for the honest reason:
       the two new files that ask the entry point the way the file they came from did, and `vditorConfig.ts` stopped
       asking it. */
    expect(sweepPaths.length, 'the sweep reads every non-test source file this tree holds').toBe(227);
    expect(sweepPaths.includes('./messages.ts'), 'the composer itself sits in the sweep, spelled `./messages.ts`').toBe(
      true,
    );
    // MEASURED AT THIS STOP, NOT INFERRED: a file that sits IN the folder of the file doing the reading is handed
    // back under a `./` spelling, not a `../` one -- asking this sweep for `../messages.ts` or for
    // `../i18n/messages.ts` both answer false, while `./messages.ts` answers true. The 27 modules this split wrote
    // sit under it as `./messages/<name>.ts`. Out-of-band the same sweep answers 159 (`find src` for `.ts` and
    // `.vue`, minus the test siblings), which is every non-test source file in `src` at that stop.
    const namingAModule = sweepPaths.filter(
      (path) => path !== './messages.ts' && /from '[^']*messages\/[^']*'/.test(sweep[path] ?? ''),
    );
    expect(namingAModule, `files that name a module path: ${namingAModule.join(', ')}`).toEqual([]);
    const askingTheEntry = sweepPaths.filter((path) => /from '(\.\.\/)+i18n\/messages'/.test(sweep[path] ?? ''));
    // RE-POINTED 2026-12-18, 58 -> 56 (the owner's ordered word, verbatim: "Remove 'Assistant' label on the top of
    // the assistant panel, we don't need it"): the two layout files dropped their `import { msg }` with the
    // heading, so 2 callers of the entry point left. 58 stands above untouched as the record of the 2026-12-18 mount stop.
    // RE-POINTED 2026-12-21 (the editor split): 56 -> 58 -- `noteSave.ts` and `editorTransfer.ts` ask the entry
    // point the same way `useMarkdownEditor.ts` does (2 new callers, 0 caller lost), and the split added 0 new
    // WORD: the eight asks of this feature are the same eight, counted across three files in the group D table above.
    // RE-POINTED 2026-12-22 (the third split of the feature): 58 -> 59 -- `vditorConfig.ts` stopped asking the entry
    // point (the file keeps the container / theme mappings), and `editorToolbarEntries.ts` + `editorUpload.ts` ask
    // it the same way the file they came from did (2 callers joined, 1 left): the five asks are the same five.
    expect(askingTheEntry.length, `callers still asking the entry point: ${askingTheEntry.join(', ')}`).toBe(59);
  });
});
