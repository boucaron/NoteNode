/*
 * THE SHARED HARNESS OF THE `useMenu` TEST FAMILY - moved out of `useMenu.test.ts` on your word "Split it" of
 * 2026-10-31. Read that file's own header for the shape of the whole split and for the measurement that proves no row
 * moved.
 *
 * WHAT THIS FILE IS: the pinned set of menu entries, the reader that asks `useMenu()` once the way the application
 * does, the window stub the Session entry needs, the seeded rows and stores the grey-out census reads, and the nine
 * names that census counts. It is a HARNESS, not a suite: `vitest.config.ts` collects only files named `X.test.ts`,
 * so nothing here can run as a test, and no needle can be hidden by the move - a needle whose number changed still
 * shows up as a red row in one of the three test files.
 *
 * WHAT IT IS NOT: it judges nothing. Every `expect` of this family sits in a `*.test.ts` file; this file only builds
 * the thing being judged, the way `src/features/browse/useBrowseComposition.ts` builds it.
 */

import { useEditorStore } from '../../stores/editorStore';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';

import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';
import type { MenuItem } from '../../models/MenuModel';

import { useMenu, type MenuHandlers } from './useMenu';

export interface ExpectedEntry {
  group: string;
  label: string;
  icon: string;
  tooltip: string;
  handler: keyof MenuHandlers;
}

export const EXPECTED: ExpectedEntry[] = [
  { group: 'Node', label: 'New', icon: 'add', tooltip: 'Create a new node', handler: 'newNode' },
  { group: 'Node', label: 'Rename', icon: 'edit', tooltip: 'Rename a node', handler: 'renameNode' },
  { group: 'Node', label: 'Delete', icon: 'delete', tooltip: 'Delete a node', handler: 'deleteNode' },
  { group: 'Node', label: 'Refresh', icon: 'refresh', tooltip: 'Refresh the Tree Node', handler: 'refreshTree' },
  // Added 2026-10-25 (Piece B, the folder-history read side): the Node group's last entry, at its end rather than
  // spliced into a place an older pin already fixes. Its icon is the one `menuGroups.ts` writes and its handler is
  // the 20th caller thunk.
  {
    group: 'Node',
    label: 'History',
    icon: 'history',
    tooltip: 'Read the saved versions of a folder',
    handler: 'nodeHistory',
  },
  // CHANGED 2026-10-27 (docs/P5-PLAN.md item 22): this entry was the Node group's `Trash`, and it is its `Restore`.
  // Same position - last in the group - and the shape change is the ruling, not a re-labelling: it no longer opens a
  // dialog that lists the folders, it acts on the folder the tree has picked, like every other entry of this group. Its
  // guard is not in the menu and not in the caller: `src/features/trash/useTrashPanel.ts`'s `handleNodeRestore` answers
  // nothing when nothing is picked or the picked folder is not a soft deleted one, which the show-deleted tick is what
  // makes reachable (a marked folder is in the tree only while the tick is on). The icon is `restore`, measured against
  // `@quasar/extras/exports/material-icons/icons.json` (`matRestore`) - the glyph list the ligature font is built from.
  {
    group: 'Node',
    label: 'Restore',
    icon: 'restore',
    tooltip: 'Bring back the folder you deleted',
    handler: 'nodeRestore',
  },
  // NEW 2026-10-30, docs/P5-PLAN.md section 2 item 28 (your word "1 both"): the `Node` group's last entry. Its icon is
  // `info`, measured against `@quasar/extras/exports/material-icons/icons.json` (`matInfo`), the glyph list the ligature
  // font `material-icons.css` is built from - the same measurement `restore` was checked against on 2026-10-26. Its
  // guard is not here and not in the caller: `src/stores/propertiesStore.ts` writes NOTHING for a row with no
  // identifier, which is the same nothing `useHistory.ts`'s `showFolderHistory` answers for a tree with nothing picked.
  {
    group: 'Node',
    label: 'Properties',
    icon: 'info',
    tooltip: 'Read who last wrote a folder and when',
    handler: 'nodeProperties',
  },
  // NEW 2026-10-30, docs/P5-PLAN.md section 2 item 26 (opened on your word "Start the folder move"; your answer 1 spells
  // the address, your answer 4 puts the browser half in `src/features/move/`): the `Node` group's last entry, the folder
  // twin of the `Note` group's `Move` entry below it. Same glyph (`move`, `matMove` in
  // `@quasar/extras/exports/material-icons/icons.json`, the list the ligature font is built from), no shortcut (the
  // standing reason: the global key handler owns the Alt+... combinations, and the note entry has none either). Its
  // guard is ask 29's family, not a new one: `availability.folderActionBlocked` - your answer 6, a folder the delete
  // marked may not MOVE - and the loop rule, the deleted-target rule, the ROOT rule (your word of 2026-10-30, "you
  // cannot move the root", the whole of it: the entry stays LIVE over a picked root and the service's sentence is what
  // the user reads) and the stale-counter rule are NOT here at all:
  // `backend/.../service/NoteNodeMoveService.java` answers those four and its sentence is what the user reads.
  {
    group: 'Node',
    label: 'Move',
    icon: 'move',
    tooltip: 'Move a folder into another folder',
    handler: 'moveFolder',
  },
  {
    group: 'Note',
    label: 'New',
    icon: 'add',
    tooltip: 'Create a new note (Alt+N/Cmd+N)',
    handler: 'newNote',
  },
  {
    group: 'Note',
    label: 'Rename',
    icon: 'edit',
    tooltip: 'Rename a note (Alt+R/Cmd+R, F2)',
    handler: 'renameNote',
  },
  { group: 'Note', label: 'Move', icon: 'move', tooltip: 'Move a note', handler: 'moveNote' },
  {
    group: 'Note',
    label: 'Save',
    icon: 'save',
    tooltip: 'Save a note (Alt+W/Cmd+W)',
    handler: 'saveNote',
  },
  {
    group: 'Note',
    label: 'Delete',
    icon: 'delete',
    tooltip: 'Delete a note (Alt+D/Cmd+D)',
    handler: 'deleteNote',
  },
  {
    // 2026-10-26: the `Note` group's twin of the `Node` group's `History` entry, last in its group like that one is
    // last in its own. Its handler is `handleHistory` under a name the menu can address - the same opener the
    // `History` button under the notes table calls, not a new opener and not a new guard.
    group: 'Note',
    label: 'History',
    icon: 'history',
    tooltip: 'Read the saved versions of a note',
    handler: 'noteHistory',
  },
  // 2026-10-27, the same change in the `Note` group: `Trash` -> `Restore`, same position, one entry per group as ruling
  // (f) asked for and as item 22 left it. Its handler is `src/features/trash/useTrashPanel.ts`'s `handleNoteRestore`,
  // reached through the row half (`src/features/browse/useBrowseRowWiring.ts`), which hands it up without owning it. The
  // guard is the panel's: no picked row, or a picked row whose own flag is not `active = false`, answers nothing at all.
  {
    group: 'Note',
    label: 'Restore',
    icon: 'restore',
    tooltip: 'Bring back the note you deleted',
    handler: 'noteRestore',
  },
  // 2026-10-30, item 28 again: the twin, same position in its own group, same dialog behind it, the same store as guard.
  // Its subject is the picked note row, or the note on screen when the table has no picked row - the pair
  // `src/features/trash/deletedSelection.ts` reads for the note ACTION entries, used here to choose a row rather than to
  // darken one.
  {
    group: 'Note',
    label: 'Properties',
    icon: 'info',
    tooltip: 'Read who last wrote a note and when',
    handler: 'noteProperties',
  },
  {
    group: 'Edit',
    label: 'Cut Note',
    icon: 'content_cut',
    tooltip: 'Cut a note (Alt+X) - not implemented yet',
    handler: 'cutNote',
  },
  {
    group: 'Edit',
    label: 'Copy Note',
    icon: 'content_copy',
    tooltip: 'Copy a note (Alt+C) - not implemented yet',
    handler: 'copyNote',
  },
  {
    group: 'Edit',
    label: 'Paste Note',
    icon: 'content_paste',
    tooltip: 'Paste a note (Alt+V) - not implemented yet',
    handler: 'pasteNote',
  },
  {
    group: 'View',
    label: 'Font Increase',
    icon: 'add',
    tooltip: 'Increase the font size',
    handler: 'fontIncrease',
  },
  {
    group: 'View',
    label: 'Font Decrease',
    icon: 'remove',
    tooltip: 'Decrease the font size',
    handler: 'fontDecrease',
  },
  {
    group: 'View',
    label: 'Font Defaults',
    icon: 'tune',
    tooltip: 'Reset the font size',
    handler: 'fontDefaults',
  },
  { group: 'View', label: 'Day Mode', icon: 'light_mode', tooltip: 'Day Mode Display', handler: 'dayMode' },
  { group: 'View', label: 'Night Mode', icon: 'dark_mode', tooltip: 'Night Mode Display', handler: 'nightMode' },
  {
    group: 'Help',
    label: 'Documentation',
    icon: 'menu_book',
    tooltip: 'Open Documentation',
    handler: 'openHelp',
  },
  { group: 'Help', label: 'About', icon: 'info', tooltip: 'About the application', handler: 'showAbout' },
];

/* The 27th entry, pinned outside the caller-thunk list because it has no `MenuHandlers` member to name: its command
   is `() => sessionStore.logout()`, built inside `useMenu()` over `src/stores/session.ts`. 2026-10-25, added to the
   pinned set rather than exempted from it. */
export const SESSION_ENTRY = {
  group: 'Session',
  label: 'Log out',
  icon: 'exit_to_app',
  tooltip: 'Sign out of this session',
};

/* THE SECOND ENTRY THAT IS NOT A CALLER THUNK (2026-11-06, P8 row `R8.2` half 1 - the single-note Markdown export).
   Pinned the same way `Log out` is: group, label, icon, tooltip, and NO `handler` member, because `MenuHandlers` carries
   no export member and is not supposed to gain one (the reasons are `useMenu.ts`'s and `menuGroups.ts`'s own words - a
   279-line caller with no headroom, and a command that belongs where the store is reached). Unlike `Log out` it is not
   the last entry of the whole model: it is last in the `Edit` group, which is why `useMenu.test.ts` inserts it into the
   order at that point rather than appending it.
   MOVED 2026-11-06 the same day, on the owner's word, verbatim: "Put the export in the Note menu". The group below is
   `Note` now, and the entry is last in it the way `History`, `Restore` and `Properties` are last in their own turns.
   The reading above stands as the record of the stop that built the entry and is superseded by this one; `useMenu.test.ts`
   inserts it at index 16 of the flattened 28 and `useMenuGreyouts.test.ts` names it `Note/Export Note`. */
export const EXPORT_ENTRY = {
  group: 'Note',
  label: 'Export Note',
  icon: 'save_alt',
  tooltip: 'Save this note as a Markdown file',
};

/* THE THIRD ENTRY THAT IS NOT A CALLER THUNK (2026-11-06, P8 row `R8.2`, the FRONTEND half of the folder export): the
   `Node` group's `Export Folder`, pinned the same way its two siblings are - group, label, icon, tooltip, and NO `handler`
   member, because `MenuHandlers` carries no folder-export member and does not gain one: the command is the THIRD
   `useMenu()` builds for itself, `() => exportFolderToZip(treeStore.selectedNode)`, on the `sessionLogout` shape (the two
   measured reasons are `useMenu.ts`'s own - a 279-line caller with no headroom, and a command that belongs where the store
   is reached). Unlike `Export Note` it is last in the GROUP THAT ACTS ON A FOLDER, which is where the owner put it
   ("one new menu entry \"Export Folder\" LAST IN THE Node group"), so its seam in the flattened model is the `Node` group's
   end: caller index 7 (`Node` / `Move`) is followed by it, and caller index 8 (`Note` / `New`) is what comes after. */
export const EXPORT_FOLDER_ENTRY = {
  group: 'Node',
  label: 'Export Folder',
  icon: 'save_alt',
  tooltip: 'Save this folder and everything under it as one ZIP file',
};

/* THE FOURTH ENTRY THAT IS NOT A CALLER THUNK (2026-11-07, P8 row `R8.3` STAGE C - the language switch the owner asked
   for: "add a language menu entry in the frontend so I can change it easily"). Pinned the way its three siblings are:
   group, label, icon, tooltip, and NO `handler` member. Its command is not one of the three `useMenu()` builds for
   itself either - it is written in `./menuGroupsScreenAndSession.ts`, the file that owns the entry, and it calls
   `src/i18n/locale.ts`'s `setAppLocale`, so `MenuHandlers` stays at its 26 members and the caller that supplies the 26
   thunks gains nothing. The label and tooltip pinned below are the ENGLISH answers of `menu.view.language.label` /
   `.tip`, because every pinned label in this harness is the answer of the language a test runs in; the French answers
   of the same two keys are pinned in `src/i18n/messages.test.ts` and the flip itself is pressed in `useMenu.test.ts`. */
export const LANGUAGE_ENTRY = {
  group: 'View',
  label: 'Language: English',
  icon: 'translate',
  tooltip: 'Switch the interface to French',
};

/* THE ROW THAT OPENS THE THREE PICKS (2026-11-07, P8 row `R8.3`, the owner's word "Ok I want a submenu for the
   languages and you move all inside"). It is pinned like every other menu-owned entry - group, label, icon, tooltip,
   NO `handler` member - and it is the ONLY entry of this harness pinned with `childCount` below: a parent is not a
   press, so it carries no command and `useMenu.test.ts` pins that absence rather than describing it. ITS LABEL IS NOT
   NEW: it is the English answer of the COMMITTED row `menu.view.language.label`, the one the `LANGUAGE_ENTRY` above
   used until the German act took the toggle out of the model - this act re-ASKS that row rather than writing a new
   one, and `src/i18n/messages.test.ts` pins the ask. ITS TOOLTIP IS the one new dictionary row of this act
   (`menu.view.languageSubmenu.tip`), because the committed `.tip` above it promises a switch this row does not make. */
export const LANGUAGE_PARENT_ENTRY = {
  group: 'View',
  label: 'Language: English',
  icon: 'translate',
  tooltip: 'Choose the language of the interface',
};

/* THE FOURTH, FIFTH AND SIXTH ENTRIES THAT ARE NOT CALLER THUNKS (2026-11-07, P8 row `R8.3`, GERMAN -- the owner's
   answer to this act's control question, verbatim: "I don't want a cycle, I want to have each language selectable").
   The toggle above them STANDS EXACTLY AS PINNED and records the STAGE C entry it was; it is no longer in the model,
   and it is left exported rather than deleted, because this harness records rather than purges. Three entries take its
   place, pinned the same way its siblings are: group, label, icon, tooltip, NO `handler` member, and a command written
   in `./menuGroupsScreenAndSession.ts` calling `src/i18n/locale.ts`'s `setAppLocale` -- `MenuHandlers` still answers 26
   members and the caller that supplies the 26 thunks still gains nothing. THE LABEL IS THE LANGUAGE'S OWN NAME and is
   spelled the same way in every language, which is the ONE difference from every other pinned label in this harness: a
   reader who does not speak the language on screen can still read the entry they want. The tooltip does follow the
   screen, and its English answer is pinned here for the same reason as every other row of this file -- a test runs in
   English; the German and French answers of these six keys are pinned in `src/i18n/messages.test.ts`. */
export const LANGUAGE_EN_ENTRY = {
  group: 'View',
  label: 'English',
  icon: 'translate',
  tooltip: 'Show the interface in English',
};

export const LANGUAGE_FR_ENTRY = {
  group: 'View',
  label: 'Français',
  icon: 'translate',
  tooltip: 'Show the interface in French',
};

export const LANGUAGE_DE_ENTRY = {
  group: 'View',
  label: 'Deutsch',
  icon: 'translate',
  tooltip: 'Show the interface in German',
};

/* THE SEVENTH ENTRY THAT IS NOT A CALLER THUNK (2026-11-07, P8 row `R8.3`, SPANISH -- the owner's word "yes, one at a
   time in the given order", naming portuguese, spanish and italian in that order). Pinned exactly as its three siblings
   are: group, label, icon, tooltip, NO `handler` member, and a command written in
   `./menuGroupsScreenAndSession.ts` calling `src/i18n/locale.ts`'s `setAppLocale('es')`. The label is the language's own
   name -- 'Español' in every language the screen answers, the same decision the three rows above record -- and the
   tooltip is the English answer of the new row `menu.view.langSpanish.tip`; its French, German and Spanish answers are
   pinned in `src/i18n/messages.test.ts`. */
export const LANGUAGE_ES_ENTRY = {
  group: 'View',
  label: 'Español',
  icon: 'translate',
  tooltip: 'Show the interface in Spanish',
};

/* THE NINTH ENTRY THAT IS NOT A CALLER THUNK (2026-11-08, P8 row `R8.3`, PORTUGUESE -- the owner's word "ok now let's do
   the Portuguese", on his ruling "yes, one at a time in the given order"). Pinned exactly as its four siblings are: group,
   label, icon, tooltip, NO `handler` member, and a command written in `./menuGroupsScreenAndSession.ts` calling
   `src/i18n/locale.ts`'s `setAppLocale('pt-BR')`. The label is the language's own name -- 'Português' in every language the
   screen answers, the same decision the four rows above record -- and the tooltip is the English answer of the new row
   `menu.view.langPortuguese.tip`; its French, German, Spanish and Portuguese answers are pinned in
   `src/i18n/messages.test.ts`. THE LABEL IS 'Português' WHILE THE LOCALE CODE IS 'pt-BR', and that is not a slip: the name
   a reader reads on the row is the language's own word, and the code the mechanism carries is the spelling both frameworks
   ship -- `quasar/lang/pt-BR.js` and the mirror's `pt_BR.js`. */
export const LANGUAGE_PT_ENTRY = {
  group: 'View',
  label: 'Português',
  icon: 'translate',
  tooltip: 'Show the interface in Portuguese',
};

/* THE ELEVENTH ENTRY THAT IS NOT A CALLER THUNK (2026-11-08, P8 row `R8.3`, SIMPLIFIED CHINESE -- the owner's word "Yes
   for languages the limit does not make sense. Ok start the job", on his ruling "yes, one at a time in the given order"
   and on the order named at this stop: zh-CN, then ru, then ja, then ko). Pinned exactly as its five siblings are: group,
   label, icon, tooltip, NO `handler` member, and a command written in `./menuGroupsScreenAndSession.ts` calling
   `src/i18n/locale.ts`'s `setAppLocale('zh-CN')`. The label is the language's own name -- 中文 in every language the screen
   answers, the same decision the five rows above record -- and the tooltip is the English answer of the new row
   `menu.view.langChinese.tip`; its French, German, Spanish, Portuguese and Chinese answers are pinned in
   `src/i18n/messages.test.ts`. THE LABEL IS 中文 WHILE THE LOCALE CODE IS 'zh-CN', and that is not a slip either: the name a
   reader reads on the row is the language's own word, and the code the mechanism carries is the spelling both frameworks
   ship -- `quasar/lang/zh-CN.js` (`isoName: 'zh-CN'`) and the mirror's `zh_CN.js`. */
export const LANGUAGE_ZH_ENTRY = {
  group: 'View',
  label: '中文',
  icon: 'translate',
  tooltip: 'Show the interface in Chinese',
};

/* THE TWELFTH ENTRY THAT IS NOT A CALLER THUNK (2026-11-08, P8 row `R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now
   start the next item", on his ruling "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN,
   then ru, then ja, then ko): the same shape as the six above it -- `View`, its own label, the `translate` glyph, its own
   tooltip, NO `handler` member, and a command written in `./menuGroupsScreenAndSession.ts` calling `src/i18n/locale.ts`'s
   `setAppLocale('ru')`. The label is the language's own name -- 'Русский' in every language the screen answers, the same
   decision the six rows above record -- and the tooltip is the English answer of the new row `menu.view.langRussian.tip`; its
   French, German, Spanish, Portuguese and Chinese answers are pinned in `src/i18n/messages.test.ts`. THE LABEL IS 'Русский'
   WHILE THE LOCALE CODE IS ALSO 'ru', which is the mirror image of the `pt-BR` row above it: there the label carries a region
   the code carries too, here the label is the language's own word and the code Quasar answers is the bare `ru` while Vditor
   loads `ru_RU.js`. */
export const LANGUAGE_RU_ENTRY = {
  group: 'View',
  label: 'Русский',
  icon: 'translate',
  tooltip: 'Show the interface in Russian',
};

/* THE THIRTEENTH ENTRY THAT IS NOT A CALLER THUNK (2026-11-08, P8 row `R8.3`, JAPANESE -- the owner's word "ru done, start
   ja", on his ruling "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja,
   then ko): the same shape as the seven above it -- `View`, its own label, the `translate` glyph, its own tooltip, NO `handler`
   member, and a command written in `./menuGroupsScreenAndSession.ts` calling `src/i18n/locale.ts`'s `setAppLocale('ja')`. The
   label is the language's own name, spelled in Japanese script in EVERY language the screen answers -- the same decision the
   seven rows above record -- and the tooltip is the English answer of the new row `menu.view.langJapanese.tip`; its French,
   German, Spanish, Portuguese, Chinese and Russian answers are pinned in `src/i18n/messages.test.ts`. THE LOCALE CODE IS the
   bare `ja` while Vditor loads `ja_JP.js`, which is the same split `ru` / `ru_RU` carries and the opposite of the `pt-BR` row
   above it, where both halves carry a region. */
export const LANGUAGE_JA_ENTRY = {
  group: 'View',
  label: '日本語',
  icon: 'translate',
  tooltip: 'Show the interface in Japanese',
};

/* THE FOURTEENTH ENTRY THAT IS NOT A CALLER THUNK (2026-11-08, P8 row `R8.3`, KOREAN -- the owner's word "close ja, start next
   item", on his ruling "yes, one at a time in the given order" and on the order he named on 2026-11-08: zh-CN, then ru, then ja,
   then ko -- ko is the FOURTH and LAST of those four): the same shape as the eight above it -- `View`, its own label, the
   `translate` glyph, its own tooltip, NO `handler` member, and a command written in `./menuGroupsScreenAndSession.ts` calling
   `src/i18n/locale.ts`'s `setAppLocale('ko-KR')`. The label is the language's own name, spelled in Korean script in EVERY language
   the screen answers -- the same decision the eight rows above record -- and the tooltip is the English answer of the new row
   `menu.view.langKorean.tip`; its French, German, Spanish, Portuguese, Chinese, Russian and Japanese answers are pinned in
   `src/i18n/messages.test.ts`. THE LOCALE CODE CARRIES ITS REGION -- `ko-KR` on the app side and `ko_KR` on Vditor's side, the
   third locale where BOTH halves carry one, beside the `pt-BR` and `zh-CN` rows above it, and unlike the plain `ru` and `ja` rows,
   because Quasar ships `quasar/lang/ko-KR.js` (`isoName: 'ko-KR'`) and no plain `ko.js` among its 74 packs. */
export const LANGUAGE_KO_ENTRY = {
  group: 'View',
  label: '한국어',
  icon: 'translate',
  tooltip: 'Show the interface in Korean',
};

/** The entries whose command is NOT a caller thunk, for the record: a later entry that is neither a caller thunk nor
 *  one of these has to be named here before it can be positioned in the order test below. */
/* RE-POINTED 2026-11-06 (P8 row `R8.2`, frontend half): it is THREE today, and the list is what keeps every positional
 *  test in this family honest - `callerEntries` filters by `group` / `label`, so a menu-owned entry sitting in the MIDDLE
 *  of the model cannot shift a `Note`, `Edit`, `View` or `Help` row one index off. */
/* RE-POINTED 2026-11-07 (P8 row `R8.3` STAGE C): it is FOUR today, and the reason it MUST be named here is the reason
 *  the row above names - `View` / `Language` sits in the MIDDLE of the model (last in `View`, with `Help` and `Session`
 *  after it), so without this row every `Help` entry of the order test would sit one index off and every caller index
 *  from 19 onward would be asked of the wrong row. */
/* RE-POINTED 2026-11-07 (P8 row `R8.3`, GERMAN): it is SIX today, and the toggle row it used to hold is GONE from this
 *  list -- not because it was menu-owned, but because no such entry exists in the model any more, and a filter that
 *  names a row the model cannot answer is a filter nobody can trust. `LANGUAGE_ENTRY` stays exported above as the record
 *  of the entry that was; the three rows that replace it sit in the same MIDDLE-of-the-model place, last in `View`, so
 *  every `Help` and `Session` index this family names keeps its meaning. */
/* RE-POINTED THE SAME DAY A THIRD TIME (`R8.3`, THE SUBMENU, the owner's word "Ok I want a submenu for the languages and
 *  you move all inside"): it is SEVEN today. The PARENT joins because it too is not a caller thunk - it is not even a
 *  press -- and the three picks stay, one level further down but named by the same group and the same labels, which is
 *  what keeps `callerEntries` filtering the rows it has always filtered. `LANGUAGE_ENTRY` is still NOT in this list:
 *  the model cannot answer it, and a filter that names a row no model can answer is a filter nobody can trust.
 *  RE-POINTED THE SAME DAY A FOURTH TIME (`R8.3`, SPANISH): it is EIGHT today -- `LANGUAGE_ES_ENTRY` joins at the same
 *  place, one level under the same parent, so every `Help` and `Session` index this family names keeps its meaning.
 *  RE-POINTED 2026-11-08 (`R8.3`, PORTUGUESE -- the owner's word "ok now let's do the Portuguese"): it is NINE today, and
 *  the same sentence holds for `LANGUAGE_PT_ENTRY` -- one level under the same parent, in the same place, so every index
 *  this family names keeps its meaning. */
/* RE-POINTED 2026-11-08 (`R8.3`, CHINESE -- the owner's word "Yes for languages the limit does not make sense. Ok start
 *  the job"): it is TEN today, and the same sentence holds for `LANGUAGE_ZH_ENTRY` -- one level under the same parent, in
 *  the same place, so every index this family names keeps its meaning.
 *  RE-POINTED THE SAME DAY (`R8.3`, RUSSIAN -- the owner's word "Ok zh-CN done, now start the next item"): it is ELEVEN
 *  today, and the same sentence holds for `LANGUAGE_RU_ENTRY`.
 *  RE-POINTED THE SAME DAY A SECOND TIME (`R8.3`, JAPANESE -- the owner's word "ru done, start ja"): it is TWELVE today,
 *  and the same sentence holds for `LANGUAGE_JA_ENTRY`.
 *  RE-POINTED THE SAME DAY A SECOND TIME (`R8.3`, KOREAN -- the owner's word "close ja, start next item"): it is THIRTEEN today,
 *  and the same sentence holds for `LANGUAGE_KO_ENTRY`. */
export const MENU_OWNED_ENTRIES = [
  EXPORT_FOLDER_ENTRY,
  EXPORT_ENTRY,
  SESSION_ENTRY,
  LANGUAGE_PARENT_ENTRY,
  LANGUAGE_EN_ENTRY,
  LANGUAGE_FR_ENTRY,
  LANGUAGE_DE_ENTRY,
  LANGUAGE_ES_ENTRY,
  LANGUAGE_PT_ENTRY,
  LANGUAGE_ZH_ENTRY,
  LANGUAGE_RU_ENTRY,
  LANGUAGE_JA_ENTRY,
  LANGUAGE_KO_ENTRY,
];

const MENU_OWNED_LABELS = new Set(MENU_OWNED_ENTRIES.map((entry) => `${entry.group}/${entry.label}`));

export const HANDLER_NAMES: (keyof MenuHandlers)[] = EXPECTED.map((entry) => entry.handler);

export const buildRecordingHandlers = (calls: string[]): MenuHandlers => {
  const handlers = {} as MenuHandlers;

  HANDLER_NAMES.forEach((name) => {
    handlers[name] = () => {
      calls.push(name);
    };
  });

  return handlers;
};

/* ONE ROW OF THE MODEL, in both walks below: the four fields every entry of this family has always pinned, plus TWO
 *  reads of the submenu field `MenuModel.ts` added on 2026-11-07. `childCount` is how many entries the row OPENS (0 for
 *  a leaf, 3 for the language parent) and `parent` is null for a row a group holds directly or the opening row's label
 *  for a row a submenu holds. They exist so the DEEP walk below can name a child without re-reading the model by hand. */
const rowFor = (groupLabel: string, item: MenuItem, parent: string | null) => ({
  group: groupLabel,
  label: item.label,
  icon: item.icon,
  tooltip: item.tooltip ?? '',
  command: item.command,
  disable: item.disable,
  childCount: item.items?.length ?? 0,
  parent,
});

/* THE GROUP-LEVEL WALK, the one this harness has always had: every group's OWN entries, one level, and NOT one level
 *  deeper. It stayed the default on purpose - every positional test of this family (the order row, the seams, the group
 *  counts, the grey-out census) reads the model the way a group's list holds it, and a submenu parent is one row of that
 *  list. THE DEEP WALK BELOW is what names the rows a parent opens. */
export const flatten = () => {
  const calls: string[] = [];
  const { modelItems } = useMenu(buildRecordingHandlers(calls));

  const flat = modelItems.value.flatMap((group) => group.items.map((item) => rowFor(group.label, item, null)));

  return { calls, flat, groups: modelItems.value.map((group) => group.label) };
};

/* THE DEEP WALK (2026-11-07, `R8.3`): the same model, read through ONE FURTHER level, parents AND the rows they open,
 *  each child named by its GROUP and by its OWN parent's label. WHY IT IS A SECOND WALK AND NOT A CHANGE OF THE FIRST:
 *  the two questions this family asks are different. "How many entries does a group hold, in what order" is answered by
 *  the walk above, and "does the language parent open three picks, and what are they" is answered here - a harness that
 *  flattened children into the first list would silently move every `Help` and `Session` index this family names. */
export const flattenDeep = () => {
  const calls: string[] = [];
  const { modelItems } = useMenu(buildRecordingHandlers(calls));

  const flat = modelItems.value.flatMap((group) =>
    group.items.flatMap((item) => [
      rowFor(group.label, item, null),
      ...(item.items ?? []).map((child) => rowFor(group.label, child, item.label)),
    ]),
  );

  return { calls, flat, groups: modelItems.value.map((group) => group.label) };
};

/** THE CALLER THUNKS ALONE, in the order the model holds them: the entries whose command `useMenu()` builds for itself
 *  (`MENU_OWNED_ENTRIES`) are taken out, so a positional test cannot land a handler on the wrong row when one of them
 *  sits in the MIDDLE of the model. `useMenu.test.ts` read the caller entries by index straight off `flat` while the
 *  only such entry was the last one, where an index could not be wrong; `Export Note` sits inside the `Edit` group, so
 *  the filter is what keeps that test reading what it always read - 26 thunks, in order. */
export const callerEntries = (flat: ReturnType<typeof flatten>['flat']) =>
  flat.filter((entry) => !MENU_OWNED_LABELS.has(`${entry.group}/${entry.label}`));

/* The STUB, named as one. `src/stores/session.ts` ends the session with one statement - a write to
   `window.location.href` - and `vitest.config.ts` runs `environment: 'node'`, so there is no window to write to. This
   object is the only thing the test harness puts in its place: it records the address, and it navigates nothing.
   `href` is the only member the store reads or writes, so the stub carries only `href`. */
export interface StubLocation {
  href: string;
}

export interface StubWindow {
  location: StubLocation;
}

export const installWindowStub = (): StubLocation => {
  const holder = globalThis as unknown as { window: StubWindow };
  holder.window = { location: { href: '' } };
  return holder.window.location;
};

export const liveNote = (): Note => ({
  id: 'note-live',
  title: 'Live note',
  content: 'body',
  createDate: null,
  active: true,
  revision: 0,
});
export const markedNote = (): Note => ({
  id: 'note-marked',
  title: 'Marked note',
  content: 'body',
  createDate: null,
  active: false,
  revision: 0,
});

/** Two folders, one live root and one child the delete marked - the shape the show-deleted tick puts in the tree. */
export const twoFolders = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'folder-marked', name: 'Deleted folder', parentId: 'root-1', createDate: null, active: false, revision: 0 },
];

/** The eight entries ask 29 touches, in the order the two groups hold them - plus the NINTH, added 2026-10-30 by
 *  docs/P5-PLAN.md section 2 item 26 (your answer 6: a folder the delete marked may not MOVE). It joins AFTER
 *  `Node/Restore` because this list is pinned in the order the model holds its entries, and the `Node` group puts the
 *  new entry last - after `Restore`, after `Properties`. Same family as the two node entries above it in this list:
 *  one grey-out, `folderActionBlocked`, asked of the picked folder.
 *
 *  RE-POINTED 2026-11-02 by D2 (docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense"): 9 became 11. The
 *  two new names are the two `New` entries, and they join at the FRONT of their group because that is where
 *  `menuGroups.ts` holds them. They are NOT the same grey-out as the other nine: the nine ask
 *  `../trash/deletedSelection.ts` about a row that already exists, and these two ask `../tree/newRowRules.ts` about the
 *  folder a row that does not exist yet would be filed under - which is why `Node/New` and `Note/New` do not answer the
 *  same question over the same selection, and `useMenuGreyouts.test.ts` pins the difference. */
export const GREYED_ENTRIES = [
  'Node/New',
  'Node/Rename',
  'Node/Delete',
  'Node/Restore',
  'Node/Move',
  'Note/New',
  'Note/Rename',
  'Note/Move',
  'Note/Save',
  'Note/Delete',
  'Note/Restore',
];

/** Seed the three stores the grey-out census reads, exactly as the app writes them: `loadTree` + `selectNodeKey` for
 *  the folder, the notes table's own `selectRow` for the picked row, and `editorStore.currentNote` for the note on
 *  screen. `null` / `null` / `null` is the empty-selection case.
 *
 *  THIS ONE MOVED, and it is the only body that did. The old 757-line file declared this seeding TWICE - `seed` inside
 *  the ask 29 describe and `seedSelection` inside the item 28 describe, the second one saying out loud that it was
 *  "re-declared here rather than shared between two describes". A split that shared them was the point of the split:
 *  the two bodies are byte-identical, they are one helper now, and the name it answers to is the one both describes
 *  call. */
export const seedSelection = (pickedFolder: string | null, pickedRow: Note | null, onScreen: Note | null) => {
  useTreeStore().loadTree(twoFolders());
  useTreeStore().selectNodeKey(pickedFolder);

  if (pickedRow === null) {
    useNotesStore().clearSelected();
  } else {
    useNotesStore().selectRow(pickedRow);
  }

  useEditorStore().currentNote = onScreen;
};
