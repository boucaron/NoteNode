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
 * P4.1 menu composable: the caller's contract (`MenuHandlers`) and the commands the caller does NOT supply. The
 * model array left for `./menuGroups.ts` (2026-10-25, D20: this file was over the 250-line non-test budget); that
 * file's header carries the entry order, the tooltip rule (`MenuList.vue` renders the model twice - bar and
 * drawer, P3.3 D15) and what each entry is.
 *
 * THREE COMMANDS ARE BUILT HERE, not handed in: `Log out` (reaches `useSessionStore()`), `Export Note` and
 * `Export Folder` (R8.2, 2026-11-06; reach `editorStore` and `treeStore`). Two measured reasons, not a preference:
 *  - the caller that supplies the other 26 thunks, `src/features/browse/useBrowseComposition.ts`, is over the
 *    250-line aim (308 lines, pinned in `test/census.ts`, measured by `useBrowseComposition.test.ts` and
 *    `useBrowseDialogViews.test.ts`). A file over budget gets a smaller file, never an exception (D20), and none
 *    of these commands is worth splitting it for.
 *  - a command belongs where the store it needs is reached, already the shape of this tree:
 *    `src/features/browse/useBrowseModel.ts` reaches `useUserStore()`,
 *    `src/features/editor/useMarkdownEditor.ts` reaches `useEditorStore()`,
 *    `src/features/navigation/useLayoutPanels.ts` reaches `useUiStore()`, and `src/App.vue` and
 *    `src/router/index.ts` already reach `src/stores/session.ts`'s logout.
 * `src/features/ui/useMenu.test.ts` pins the (group, label, icon, tooltip) tuples, the order and which handler
 * each command calls, so a later step cannot drop or re-wire a menu entry.
 *
 * Deliberately unchanged since P4.1: the shortcut handlers stay global (`useShortcuts.ts` owns them since P4.8),
 * and every command is a thunk because the menu is built near the top of a setup body while the handlers it
 * calls are declared further down - passing the functions directly would hit them before they are initialised.
 */
export interface MenuHandlers {
  // Node
  newNode: () => void;
  renameNode: () => void;
  deleteNode: () => void;
  refreshTree: () => void;
  /** Piece B, 2026-10-25. The guard is in the owner: `src/features/history/useHistory.ts`'s `showFolderHistory`
   *  opens nothing when the tree has no folder picked. */
  nodeHistory: () => void;
  /** 2026-10-26, docs/P5-PLAN.md item 22: was `nodeTrash`, opener of the folder half of the trash dialog, which is
   *  gone; now the `Node` group's entry that brings the PICKED folder back. Guard in the owner, like
   *  `nodeHistory` above: `src/features/trash/useTrashPanel.ts`'s `handleNodeRestore` answers nothing when nothing
   *  is picked or the picked folder is not a delete-marked one. */
  nodeRestore: () => void;
  /** 2026-10-30, item 28: the `Node` group's `Properties` entry, the folder row's who-and-when in one dialog. Its
   *  subject is the tree's own selection; the guard is in the store it writes - `src/stores/propertiesStore.ts`'s
   *  `openFolderProperties` writes nothing for a row with no identifier. */
  nodeProperties: () => void;
  /** 2026-10-30, item 26 ("Start the folder move"): the `Node` group's `Move`, the folder twin of the `Note`
   *  group's. Owner: `src/features/move/useMoveFolderDialog.ts` - deliberately a NEW file, not more lines in the
   *  over-budget browse composers. Grey-out: `folderActionBlocked` below (a delete-marked folder does not move);
   *  second guard in the owner: `handleMoveFolder` opens nothing when the tree has nothing picked. Whether the
   *  move is a loop, the target deleted, the counter stale - those are the backend's refusals, not this menu's. */
  moveFolder: () => void;
  // Note
  newNote: () => void;
  renameNote: () => void;
  moveNote: () => void;
  saveNote: () => void;
  deleteNote: () => void;
  /** 2026-10-26: the `Note` group's `History`, `useHistory.ts`'s `handleHistory` - the same opener the `History`
   *  button under the notes table calls. No new owner, no new guard. */
  noteHistory: () => void;
  /** 2026-10-26, same change as `nodeRestore`: `noteTrash` -> `noteRestore`, `useTrashPanel.ts`'s
   *  `handleNoteRestore`, handed through `useBrowseComposition.ts` and its row half `useBrowseRowWiring.ts`.
   *  Guarded the same way: no picked row, or a picked row the delete did not mark, answers nothing. */
  noteRestore: () => void;
  /** 2026-10-30, item 28: the note twin of the folder entry - the same dialog and the same store, over the picked
   *  note row or, when the table has no picked row, the note the editor is showing. */
  noteProperties: () => void;
  // Edit (the three clipboard stubs: silent no-ops since 2026-12-19, when 7b985ac stripped their console logs;
  // the three names and the thunks are unchanged by P4 and by that strip.)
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
  // 26 members = the 26 caller thunks. The entries whose commands `useMenu()` builds for itself (`Log out`,
  // `Export Note`, `Export Folder`) are NOT listed here on purpose: they reach their stores from inside this
  // composable, for the two measured reasons above. `MenuHandlers` stays exactly what its name says.
}

/** THE GREY-OUT ANSWERS of ask 29 (2026-10-28), spelled ONCE here and read by `./menuGroups.ts` as `disable`
 *  thunks. Two pairs for two jobs: the entries that ACT on a row, and the `Restore` entries that are their mirror
 *  and answer the opposite. None of them owns a rule - every one calls `src/features/trash/deletedSelection.ts`,
 *  the one account of what a deleted row is. */
export interface MenuAvailability {
  /** `Rename` / `Move` / `Save` / `Delete` in the `Note` group (29a choice C, 29d choice B). */
  noteActionBlocked: () => boolean;
  /** the `Note` group's `Restore` (29e choice A): dark unless the picked row is one the delete marked. */
  noteRestoreBlocked: () => boolean;
  /** `Rename` / `Delete` in the `Node` group. */
  folderActionBlocked: () => boolean;
  /** the `Node` group's `Restore`, the same mirror. */
  folderRestoreBlocked: () => boolean;
  /** **D2 (2026-11-02, docs/P5.1-PLAN.md section 29):** the `Note` group's `New`. The only grey-out of this
   *  family that does NOT ask `../trash/deletedSelection.ts` - a `New` entry has no row to act on - and the only
   *  one asked at the OPENER as well as at the entry, because `Alt+N` reaches `handleNewNote` past any menu.
   *  The rule lives in `../tree/newRowRules.ts`; this file only names the question. */
  newNoteBlocked: () => boolean;
  /** **D2, the twin - NOT the same answer.** `New node` is dark over a folder the delete marked and LIVE over an
   *  empty selection: nothing picked IS a root, and an account whose tree is empty must still be able to make one
   *  (docs/P5.1-PLAN.md section 21 item 2, pinned on an empty tree in `../node/useNewNodeDialog.test.ts`). */
  newNodeBlocked: () => boolean;
}

export function useMenu(handlers: MenuHandlers) {
  /* Not a caller handler: `src/stores/session.ts` is the one owner of "end this session", and this menu reaches it
     the way `useBrowseModel` reaches the user store. Its logout navigates the browser to the backend logout
     address; this file only offers the command, and `./menuGroups.ts` only ever calls the thunk handed to it. */
  const sessionStore = useSessionStore();

  /* ASK 29 (2026-10-28), same reasoning as `Log out` above: the grey-outs are answers about a SELECTION, and the
     selection lives in the three stores that own it - `src/stores/treeStore.ts` (the picked folder),
     `src/stores/notesStore.ts` (the picked note row) and `src/stores/editorStore.ts` (the note on screen). They
     are read here, in thunks, not handed in by `src/features/browse/useBrowseComposition.ts`: that caller sits at
     308 lines with NO headroom (census-pinned) and D20's rule for a file that cannot hold something is a smaller
     file, never an exception. */
  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  const editorStore = useEditorStore();

  const availability: MenuAvailability = {
    // 29a (C) + 29d (B): the picked row OR the note on screen, for every note entry that acts ON a note.
    noteActionBlocked: () => noteActionIsBlocked(notesStore.selected[0], editorStore.currentNote),
    // 29e (A): the mirror, on the picked row only - the handle this entry actually acts on.
    noteRestoreBlocked: () => !noteRowIsDeleted(notesStore.selected[0]),
    // The tree has one handle for its selection, and `selectedNode` is a getter over the index.
    folderActionBlocked: () => folderRowIsDeleted(treeStore.selectedNode),
    folderRestoreBlocked: () => !folderRowIsDeleted(treeStore.selectedNode),
    // D2 (2026-11-02): the two `New` entries, asked of the SAME handle and answered by two different rules - the
    // reason `../tree/newRowRules.ts` exists as its own file with its own test.
    newNoteBlocked: () => noteCreateBlocked(treeStore.selectedNode),
    newNodeBlocked: () => folderCreateBlocked(treeStore.selectedNode),
  };

  /* THE SECOND COMMAND THIS FILE OWNS (R8.2 half 1, 2026-11-06), for the two measured reasons `Log out` above
     already carries. It is handed down through `menuGroups.ts` to the entry that calls it.
     `editorStore.currentNote` is read WHEN THE ENTRY IS PRESSED, not when the model is built - the same moment
     and the same handle the `noteActionBlocked` thunk above reads, and it is the ruling this feature was given:
     the exported body is the note the store holds (`currentNote.content`, the text as the backend wrote it), not
     the editor's `contentBaseline` (Vditor's own round-trip of it) and not the unsaved keystrokes, which live
     behind `getValue()` in `../editor/useMarkdownEditor.ts` and are kept away from the note features on purpose
     (that file's own comment). What a note carries when it is handed here is `./markdownExport.ts`'s account,
     including its refusal when the store holds no note at all. */

  /* THE THIRD COMMAND THIS FILE OWNS (2026-11-06, P8 row `R8.2`'s frontend half), for the same two reasons - and
     `treeStore` is already reached here, twice, for `folderActionBlocked` and `newNodeBlocked`. So the `Node`
     group's `Export Folder` entry gets a FIFTH argument built here and `MenuHandlers` stays at its 26 members
     rather than gaining a 27th the caller would have to supply.
     THE HANDLE IS THE TREE'S OWN SELECTION, read at the press and not when the model built - the same moment and
     the same getter (`treeStore.selectedNode`) the two folder grey-outs above read. WHY THE READ CANNOT BE A
     GREY-OUT HERE, since a marked folder is the state this entry refuses and `folderRowIsDeleted` is one line
     away: your answer (a) of 2026-10-30 rules that a READ is not an action on a row, and the same ruling keeps
     the two `History` and the two `Properties` entries of these groups live over a deleted selection. Darkening
     this entry over a marked folder would also be the silence ask 29 exists to remove. So the refusal is spoken
     at the press, by `../export/treeZipExport.ts`, which names both cases and downloads nothing. What travels to
     that file is the NODE itself, because the folder row lives INSIDE it: `src/mappers/nodeMapper.ts`'s
     `toTreeNode` copies `NoteNode.id` into `AppTreeNode.key` and carries the row as `data`, which is how
     `folderRowIsDeleted` above reaches `active` and how the export reaches the id. */

  /* THE MODEL IS BUILT ONCE, per language (R8.3 stage B, 2026-11-07), and that is not a contradiction of a
     grey-out that follows the selection: a `disable` field is a thunk, and the moment it is asked is the moment
     `MenuList.vue` renders the entry - which Vue re-runs whenever any store these thunks read changes, because
     the read happens inside its render. A `computed` re-runs only when something it READ changes, and the only
     thing this build reads is `src/i18n/messages.ts`'s `msg`, which reads the locale's reactive value at call
     time. So a selection change re-builds nothing (no `disable` thunk is called while building, only passed),
     while a language change re-builds the labels and nothing else - the whole mechanism of the live switch in
     this menu: no second model, no reload, no store, no timer. `useMenuGreyouts.test.ts`'s "one model, two
     answers" row pins the selection half. */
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
