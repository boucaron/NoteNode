import { computed } from 'vue';

import { useSessionStore } from '../../stores/session';
import { useEditorStore } from '../../stores/editorStore';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';

import { folderRowIsDeleted, noteActionIsBlocked, noteRowIsDeleted } from '../trash/deletedSelection';
import { folderCreateBlocked, noteCreateBlocked } from '../tree/newRowRules';
import { exportNoteToMarkdown } from '../export/markdownExport';
import { exportFolderToZip } from '../export/treeZipExport';

import type { MenuGroup } from '../../models/MenuModel';
import { menuGroups } from './menuGroups';

/**
 * P4.1 — the menu composable. `Browse.vue` built the 19-entry model array (5 groups) inline and passed it to
 * `MenuList.vue`, which renders it twice: `variant="bar"` on the desktop toolbar and `variant="drawer"` in the mobile
 * drawer (P3.3, decision D15). P4.1 moved that array here unchanged; 2026-10-25 moved the ARRAY one file further, to
 * `./menuGroups.ts`, when this file went over the project's 250-line budget for a non-test source file (decision
 * D20) - that file's header carries the array's own story, the entry order, the tooltip rule and what each entry is.
 *
 * WHAT STAYS HERE: the caller's contract (`MenuHandlers`) and the one command the caller does not supply.
 *
 * **THE ONE ENTRY THAT IS NOT A CALLER THUNK, AND WHY.** `Session` / `Log out` is the exception, named instead of
 * left for a reader to notice in the array: its command calls `useSessionStore()` reached inside THIS composable, and
 * `MenuHandlers` carries no session member. Two measured reasons, not a preference:
 *  - the caller that supplies the other thunks, `src/features/browse/useBrowseComposition.ts`, has no room in it. It
 *    measures **279 lines today, 29 over the 250-line aim** (re-measured 2026-11-01 at the close of candidate 2 of
 *    `docs/P5-PLAN.md` section 5, which is this comment being corrected rather than left lying: it read "249 against the
 *    250-line budget / ONE line of headroom", a reading taken on 2026-10-26 that thirty lines of later work went past),
 *    and the number is pinned in two places
 *    (`useBrowseComposition.test.ts` and `useBrowseDialogViews.test.ts`, which measure each other). A thunk handed in from
 *    here would take it further past the cap; the rule for a file over budget is a smaller file, never an
 *    exception, and this entry is not worth splitting that file for.
 *  - a feature composable reaching the store its action belongs to is already the shape of this tree:
 *    `src/features/browse/useBrowseModel.ts` calls `useUserStore()`, `src/features/editor/useMarkdownEditor.ts` calls
 *    `useEditorStore()`, `src/features/navigation/useLayoutPanels.ts` calls `useUiStore()`. Ending the session is
 *    `src/stores/session.ts`'s action - the same one `src/App.vue` and `src/router/index.ts` already reach - and a
 *    menu is not the place to route it through a caller that does not own it.
 * So the caller keeps its thunks and its budget, and this file owns 1 of the 24 commands. `src/features/ui/useMenu.test.ts`
 * pins the (group, label, icon, tooltip) tuples, the order, and which handler each command calls - so a later step
 * cannot silently drop or re-wire a menu entry.
 *
 * Two things this extraction deliberately does NOT change (P4.1's note, still true): the shortcut handlers stay
 * global (`useShortcuts.ts` owns them since P4.8), and the commands are thunks because the menu is built near the top
 * of a setup body while the handlers it calls are declared further down - passing the functions directly would hit
 * them before they are initialised.
 */
export interface MenuHandlers {
  // Node
  newNode: () => void;
  renameNode: () => void;
  deleteNode: () => void;
  refreshTree: () => void;
  /** Piece B, 2026-10-25: the folder menu entry. Its guard is not here - `src/features/history/useHistory.ts`'s
   *  `showFolderHistory` opens nothing when the tree has no folder picked. */
  nodeHistory: () => void;
  /** 2026-10-26, changed by docs/P5-PLAN.md item 22 (your word "you can click on it and restore (also in the menu)").
   *  This member was `nodeTrash`, the opener of the folder half of the trash dialog, and the dialog is gone. It is
   *  `nodeRestore`: the `Node` group's entry that brings the PICKED folder back, guarded by
   *  `src/features/trash/useTrashPanel.ts` (`handleNodeRestore` answers nothing when the tree has nothing picked or the
   *  picked folder is not a marked one) exactly as `nodeHistory` above is guarded by `useHistory.ts`. */
  nodeRestore: () => void;
  /** 2026-10-30, item 28 (your word "1 both"): the `Node` group's `Properties` entry, the folder row's who-and-when in one
   *  dialog. Its subject is the tree's own selection and the guard is in the store it writes
   *  (`src/stores/propertiesStore.ts`'s `openFolderProperties` answers a row with no identifier by writing nothing, which
   *  is the same nothing `useHistory.ts`'s `showFolderHistory` answers for a tree with nothing picked). */
  nodeProperties: () => void;
  /** 2026-10-30, item 26 (docs/P5-PLAN.md section 2, opened on your word "Start the folder move"): the `Node` group's
   *  `Move` entry, the folder twin of the `Note` group's `Move` entry. Its owner is `src/features/move/useMoveFolderDialog.ts`,
   *  which is why this half is a thunk to a NEW file and not another line in `../browse/useBrowseComposition.ts` or
   *  `../browse/useBrowseTreeWiring.ts` - your answer 4 to item 26. Its guard is `folderActionBlocked` below (a folder the
   *  delete marked does not move, your answer 6) and its second guard is its own: `handleMoveFolder` opens nothing when the
   *  tree has nothing picked. Whether the move is a loop, whether the target is deleted, whether the counter it names is
   *  stale - those are the backend's refusals, not this menu's. */
  moveFolder: () => void;
  // Note
  newNote: () => void;
  renameNote: () => void;
  moveNote: () => void;
  saveNote: () => void;
  deleteNote: () => void;
  /** 2026-10-26: the `Note` group's `History` entry. It is `src/features/history/useHistory.ts`'s `handleHistory` -
   *  the same opener the `History` button under the notes table calls - so no new owner and no new guard here. */
  noteHistory: () => void;
  /** 2026-10-26, the same change in the `Note` group: `noteTrash` -> `noteRestore`, the same owner behind it
   *  (`useTrashPanel.ts`'s `handleNoteRestore`, through `src/features/browse/useBrowseComposition.ts` and the row half
   *  `src/features/browse/useBrowseRowWiring.ts` hands it from). Guarded the same way: no picked row, or a picked row
   *  that is not a row the delete marked, answers nothing at all. */
  noteRestore: () => void;
  /** 2026-10-30, item 28 (your word "1 both"): the `Note` group's twin of the folder entry, the same dialog and the same
   *  store, over the picked note row or - when the table has no picked row - the note the editor is showing. */
  noteProperties: () => void;
  // Edit (the three clipboard stubs. RE-TAKEN 2026-12-20, review row 7: they logged to the console until 7b985ac took
  // the three log lines out on 2026-12-19, so they are silent no-ops today -- 0 behaviour moved by this note. The three
  // names, the thunks and what they reach are unchanged by P4 and by that strip.)
  cutNote: () => void;
  copyNote: () => void;
  pasteNote: () => void;
  // View
  fontIncrease: () => void;
  fontDecrease: () => void;
  fontDefaults: () => void;
  dayMode: () => void;
  nightMode: () => void;
  // Help
  openHelp: () => void;
  showAbout: () => void;
  // 26 members, and 26 caller thunks - the 27th menu entry (`Session` / `Log out`) is NOT listed here on purpose: its
  // command reaches `src/stores/session.ts` from inside this composable, for the two measured reasons above.
  // `MenuHandlers` stays exactly what its name says: the handlers the caller owns.
}

/** THE FOUR GREY-OUT ANSWERS ask 29 (2026-10-28) asks for, spelled ONCE here and read by `./menuGroups.ts` as
 *  `disable` thunks. Two pairs because two jobs: the entries that ACT on a row, and the `Restore` entries that are
 *  their mirror and answer the opposite. None of them owns a rule - every one calls
 *  `src/features/trash/deletedSelection.ts`, which is the one account of what a deleted row is. */
export interface MenuAvailability {
  /** `Rename` / `Move` / `Save` / `Delete` in the `Note` group (29a choice C, 29d choice B). */
  noteActionBlocked: () => boolean;
  /** the `Note` group's `Restore` (29e choice A): dark unless the picked row is one the delete marked. */
  noteRestoreBlocked: () => boolean;
  /** `Rename` / `Delete` in the `Node` group (your sentence names the node side too). */
  folderActionBlocked: () => boolean;
  /** the `Node` group's `Restore`, the same mirror. */
  folderRestoreBlocked: () => boolean;
  /** **D2 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense"):** the `Note` group's `New`.
   *  It is the first grey-out of this family that does NOT ask `../trash/deletedSelection.ts` — a `New` entry has no row
   *  to act on — and the first that is asked at the OPENER as well as at the entry, because `Alt+N` reaches
   *  `handleNewNote` past any menu. The rule lives in `../tree/newRowRules.ts`; this file only names the question. */
  newNoteBlocked: () => boolean;
  /** **D2, the twin — and NOT the same answer.** `New node` is dark over a folder the delete marked and LIVE over an
   *  empty selection, because nothing picked IS a root and an account whose tree is empty must still be able to make one
   *  (docs/P5.1-PLAN.md section 21 item 2, pinned on an empty tree in `../node/useNewNodeDialog.test.ts`). */
  newNodeBlocked: () => boolean;
}

export function useMenu(handlers: MenuHandlers) {
  /* Not a caller handler: the session store is the one owner of "end this session", and this menu reaches it the way
     useBrowseModel reaches the user store. `src/stores/session.ts` navigates the browser to the backend logout
     address; this file only offers the command, and `./menuGroups.ts` only ever calls the thunk handed to it. */
  const sessionStore = useSessionStore();

  /* ASK 29 (your word of 2026-10-28), the same reasoning as `Log out` above and one step further: the four grey-outs
     this ask adds are answers about a SELECTION, and the selection lives in the three stores that own it -
     `src/stores/treeStore.ts` (the picked folder), `src/stores/notesStore.ts` (the picked note row) and
     `src/stores/editorStore.ts` (the note on screen). They are read here, in thunks, instead of being handed in by
     `src/features/browse/useBrowseComposition.ts`, for two measured reasons: that caller measures **279 lines with NO
     headroom** (re-measured 2026-11-01, pinned in `useBrowseComposition.test.ts` and re-measured by
     `useBrowseDialogViews.test.ts`; the "249 with ONE line of headroom" this comment used to carry is the 2026-10-26
     reading, named here as superseded rather than deleted), and D20's rule for a file that cannot hold something is a
     smaller file, never an
     exception; and a composable reaching the store a rule belongs to is already the shape of this tree -
     `useBrowseModel.ts` reaches `useUserStore()`, `useMarkdownEditor.ts` reaches `useEditorStore()`,
     `useLayoutPanels.ts` reaches `useUiStore()`, and `Log out` above reaches `useSessionStore()`. */
  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  const editorStore = useEditorStore();

  const availability: MenuAvailability = {
    // 29a (C) + 29d (B): the picked row OR the note on screen, for every note entry that acts ON a note.
    noteActionBlocked: () => noteActionIsBlocked(notesStore.selected[0], editorStore.currentNote),
    // 29e (A): the mirror, on the handle this entry actually acts on - the picked row, nothing else.
    noteRestoreBlocked: () => !noteRowIsDeleted(notesStore.selected[0]),
    // The tree has one handle for its selection, and `selectedNode` is a getter over the index.
    folderActionBlocked: () => folderRowIsDeleted(treeStore.selectedNode),
    folderRestoreBlocked: () => !folderRowIsDeleted(treeStore.selectedNode),
    // D2 (2026-11-02): the two `New` entries, asked of the SAME handle and answered by two different rules - which is
    // the point of `../tree/newRowRules.ts` existing as its own file with its own test.
    newNoteBlocked: () => noteCreateBlocked(treeStore.selectedNode),
    newNodeBlocked: () => folderCreateBlocked(treeStore.selectedNode),
  };

  /* THE SECOND COMMAND THIS FILE OWNS, for the two measured reasons `Log out` above already carries (the caller that
     supplies the 26 thunks is `useBrowseComposition.ts`, 279 lines with NO headroom; and a command belongs where the
     store it needs is reached). It is handed down through `menuGroups.ts` to the entry that calls it, in the same shape
     `sessionLogout` takes.
     `editorStore.currentNote` is read WHEN THE ENTRY IS PRESSED, not when the model is built - which is the same moment
     and the same handle the `noteActionBlocked` thunk above already reads, and it is the ruling this feature was given:
     the exported body is the note the store holds (`currentNote.content`, the text as the backend wrote it), not the
     editor's `contentBaseline` (Vditor's own round-trip of it) and not the unsaved keystrokes, which live behind
     `getValue()` in `../editor/useMarkdownEditor.ts` and are kept away from the note features on purpose (that file's
     comment at :214). What a note carries when it is handed here is `./markdownExport.ts`'s account, including its
     refusal when the store holds no note at all. */

  /* THE THIRD COMMAND THIS FILE OWNS (2026-11-06, P8 row `R8.2`'s frontend half), for the two measured reasons the two
     above already carry: `useBrowseComposition.ts` sits at 279 lines with NO headroom, and a command belongs where the
     store it needs is reached - and `treeStore` is already reached here, twice, for `folderActionBlocked` and
     `newNodeBlocked`. So the `Node` group's `Export Folder` entry gets a FIFTH argument built here, over the store this
     file already reaches, and `MenuHandlers` stays at its 26 members rather than gaining a 27th the caller would have to
     supply.
     THE HANDLE IS THE TREE'S OWN SELECTION, read at the press and not when the model is built - the same moment and the
     same getter (`treeStore.selectedNode`, a getter over the index) the two folder grey-outs above read. WHY THE READ
     CANNOT BE A GREY-OUT HERE, since a marked folder is the state this entry refuses and `folderRowIsDeleted` is one line
     away: your answer (a) of 2026-10-30 rules that a READ is not an action on a row, and the same ruling keeps the two
     `History` entries and the two `Properties` entries of these groups live over a deleted selection. Darkening this entry
     over a marked folder would also be the silence ask 29 exists to remove - it is dark, it says nothing, and the state it
     refuses is one the show-deleted tick can only become more visible. So the refusal is spoken at the press, by
     `../export/treeZipExport.ts`, which names both cases and downloads nothing. What travels to that file is the NODE
     itself, because the folder row lives INSIDE it: `src/mappers/nodeMapper.ts`'s `toTreeNode` copies `NoteNode.id` into
     `AppTreeNode.key` and carries the row as `data`, which is how `folderRowIsDeleted` above reaches `active` and how the
     export reaches the id half 2 puts in its path. */

  /* The model is still built ONCE, and that is not a contradiction of a grey-out that follows the selection: a
     `disable` field is a thunk, and the moment it is asked is the moment `MenuList.vue` renders the entry - which Vue
     re-runs whenever any store these thunks read changes, because the read happens inside its render. */
  /* RE-POINTED 2026-11-07 AT `R8.3` STAGE B (the owner's word "Implement the messages and add a language menu entry
     in the frontend so I can change it easily"): the `ref` built once above became a `computed`, and the paragraph
     above stands as written - it is true of a selection, and it is still true today. What changed is the OTHER half
     of "once": a `computed` re-runs when something it READ changes, and the only thing this build reads is
     `src/i18n/messages.ts`'s `msg`, which reads the locale's reactive value at call time. So the model is built
     once per language: a selection change re-builds nothing (no `disable` thunk is called while building, only
     passed), while a language change re-builds the labels and nothing else. That is the whole mechanism of the
     live switch in this menu - no second model, no reload, no store, no timer. `useMenuGreyouts.test.ts`'s "one
     model, two answers" row is what proves the selection half still reads as the paragraph above says. */
  const modelItems = computed<MenuGroup[]>(() =>
    menuGroups(
      handlers,
      () => sessionStore.logout(),
      availability,
      () => exportNoteToMarkdown(editorStore.currentNote),
      () => exportFolderToZip(treeStore.selectedNode),
    ),
  );

  return { modelItems };
}
