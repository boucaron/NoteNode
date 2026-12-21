import { ref } from 'vue';

import { useNotesStore } from '../../stores/notesStore';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import { noteActionIsBlocked } from '../trash/deletedSelection';
import { useReReadAfterMarking } from '../trash/useReReadAfterMarking';
import { noteCreateBlocked } from '../tree/newRowRules';
import type { NoteEditorPort } from './noteEditorPort';
import { useNoteConfirmHandlers } from './useNoteConfirmHandlers';

/**
 * P4.5b (decision **D23**, docs/P4-PLAN.md §B) — the half of `useNoteDialogs` that ADDS or REMOVES a row: the
 * New note dialog and the Delete note dialog, the other side of the cut D23 asked for (the Rename / Move half is
 * `./useNoteRenameAndMoveDialogs.ts`, and `./useNoteDialogs.ts` stays the one entry point `Browse.vue` calls).
 * These two change which rows the table has (`notesStore.prependRow` + `selectRow`, `notesStore.removeRow`) and,
 * with them, what the editor is holding: `editor.writeContent(…)` + `editor.currentNote.value` are written on both
 * the create path and the delete path, while the Rename / Move half leaves the open note where it is.
 *
 * The bodies are `P4.5`'s, moved as they were — same `alert()` copy, same `console` lines, same empty-title
 * checks, same order of `notesStore` writes — with `P4.5`'s two deviations (the note writes on `NoteService` on
 * the shared client, and each handler reading the note it acts on once through the editor port) written out in
 * full in `./useNoteDialogs.ts`. Reading it once matters most here: a delete acts on the note the editor holds, a
 * create answers with a note the editor must adopt.
 *
 * The deps say what this half never does: **no `guard`, no `findAndSelectNode`**. A note being created or
 * deleted is never "discarded" by an unsaved-changes dialog, and neither dialog jumps to another node — the guard
 * belongs to the Move opener and the row-jump to the move's tail.
 *
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving, docs/P4-PLAN.md §C): a created note lands at the
 * **front** of the rows and the editor is re-loaded with the **answer's** content, not the empty body the dialog
 * posted; `confirmDeleteNote` sends nothing when nothing is on screen, and its `finally` closes the dialog on the
 * failure path too.
 *
 * REVERSED RULING (P5.1 row 5's frontend half): `confirmNewNote` with nothing picked posts NOTHING - one alert
 * naming what to do, then close. It refuses rather than naming a folder because
 * `backend/…/service/NoteService#fileParentlessOnRoot` is the one account of which folder a parentless note lands
 * on (the caller's oldest active root); a browser that guessed one would be a second account of that rule (D26
 * rule 2) and would guess wrong for an account owning two roots. The backend half is unchanged and still answers
 * any caller; this dialog never asks. The empty-title path and every pick of a live folder are untouched.
 *
 * THE SAME ITEM'S OTHER HALF: a folder the delete marked is not a folder this create may file a note under.
 * Selecting one stays ruled and the Tree Nodes tick keeps showing one - what stops is the PARENT role. The backend
 * refuses the pick since row 5 commit 11 (`NoteService#requireUsableParentFolder`, 409); the SPA adds the refusal
 * BEFORE the request - `features/tree/rootRules.ts` states the same rule for the protected root: never let a user
 * walk into a 409 the application offered them. It asks the one account this app has
 * (`../trash/deletedSelection.ts`'s `folderRowIsDeleted`, pinned as text by this file's G48 row) and writes no
 * flag comparison of its own.
 *
 * D2 moved both refusals UP: the `Note` group's `New` entry is dark over both states and `handleNewNote` answers
 * nothing over them before the dialog opens, because `Alt+N` reaches this handler past any menu. The opener and the
 * confirm ask the ONE account `../tree/newRowRules.ts`'s `noteCreateBlocked`; the two sentences in the confirm stay
 * exactly where they are as the backstop.
 *
 * **D3: THE NEW-NOTE DIALOG PICKS ITS OWN FOLDER** - until it did, filing a note somewhere else meant closing the
 * dialog, clicking another folder and opening it again. `NewNoteDialog.vue` renders the ONE tree array
 * (`treeStore.roots`, D-1), the pick lives in `newNoteParentKey` here, `handleNewNote` pre-fills it from the
 * sidebar's selection, and `confirmNewNote` files the note under WHAT THE DIALOG PICKED. Two decided shapes: the
 * pick is this dialog's own ref, not a shared one (D-1's lesson, the rule `../move/useMoveFolderDialog.ts` writes
 * for the folder move - a stale pick must not survive from one dialog into another), and the picker is a LABELLED
 * chooser rather than a refusing one: a marked folder is drawn struck through with its `Deleted` badge and the
 * refusal is asked ONCE, in the confirm. Refusing the pick would silence a refusal the ruling keeps and, on the
 * node twin, turn a refused parent into a silent ROOT.
 *
 * A FOREIGN PARENT is not refused here, or anywhere in this app: since row 5 commit 9 both folder reads carry the
 * caller, so no other account's folder is ever in the tree a pick can reach.
 *
 * THE NOTES TICK: while the Show-deleted tick `src/components/NotesPanel.vue` draws is on, that node's soft deleted
 * rows ARE the table (`noteRows()` in `../trash/useTrashPanel.ts` joins the node's live rows with its soft deleted
 * ones), so `notesStore.removeRow(noteId)` hid the row the delete had just marked. The handler reads the tick from
 * its one owner - the way `../trash/useTrashPanel.ts` reads a store from inside a composable, and the deps of this
 * half stay the four names `useNoteDialogs.test.ts` pins - and picks between the two row writes
 * `src/stores/notesStore.ts` already owns: `patchRow(id, { active: false })`, the same in-place patch the save and
 * rename paths use, or the shipped `removeRow(id)`. No second request, no new name: that flag is the one flag
 * `NoteService.deleteNoteById` changes and `../trash/trashLabels.ts` prints.
 */

export interface NoteNewAndDeleteDeps {
  /** The tree: the New note's parent (`selectedNode`). It already lives in `treeStore` (`P4.4`), so the dialog
   *  asks the store rather than holding a copy — that is what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The notes table's rows and selection (`P4.4`). Row writes stay here because this is where the request
   *  that answers them is awaited; the store itself keeps no requests. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** Everything the handlers need from the editor: `src/features/note/noteEditorPort.ts`. */
  editor: NoteEditorPort;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNoteNewAndDeleteDialogs(deps: NoteNewAndDeleteDeps) {
  const { treeStore, notesStore, editor, showNetworkError } = deps;

  /* THE NOTES PANEL'S SHOW-DELETED TICK, read from its one owner at the moment the delete lands rather than handed in
     as a dep - `../trash/useTrashPanel.ts` reaches `useTrashStore()` and `useTreeStore()` from inside a composable the
     same way, and `useNoteDialogs.test.ts` pins that this half's deps are exactly the four names below. */
  const trash = useTrashStore();

  /* THE RE-READ A MARKING DELETE OWES (docs/P5-PLAN.md section 2 item 27). The row this handler keeps in the table is a
     row the delete RAISED the counter of - `NoteRepository.markNoteInactive` reads `SET active = FALSE, revision =
     :next` - and `../trash/useTrashPanel.ts` reads a restore's claim off that very row (`row.revision`), so a
     delete-then-restore in one window named the number from BEFORE its own delete and took a 409 from its own write.
     Adopting a counter here was rejected; what ships is the read: ask the selected folder's rows again, through the
     read `../trash/useTrashPanel.ts` already owns - one call, no new dep, and the selection follows the fresh row onto
     the `Restore` entry reads. */
  const reRead = useReReadAfterMarking({ showNetworkError });

  const newNoteDialogVisible = ref(false);
  const newNoteInput = ref('');

  /* D3: THE PICK, and this ref is that pick. Three things it is and one thing it is not.
     1. PRE-FILLED from the tree's selection on every open (`handleNewNote` below), which makes it a PICKER and not a
        second selection the sidebar does not know about; the D2 grey-out is what guarantees the opener ever opens on
        a usable one.
     2. THIS dialog's own key, deliberately not `treeStore.selectedKey` and not `treeStore.moveTargetKey`: a stale
        pick must not survive from one dialog into another, which is the class of bug D-1 was (the same rule
        `../move/useMoveFolderDialog.ts` writes for the folder move's pick).
     3. The create is filed under WHAT THIS PICK NAMES, read through the one index the tree is built on
        (`treeStore.index`, D-1's single model: the picker renders the array the sidebar renders, it builds no second
        tree), so a pick made inside the dialog and the row it lands on cannot drift apart.
     NOT a new account of anything: the picker is a LABELLED chooser - a marked folder drawn struck through with its
     `Deleted` badge, exactly as `../trash/trashLabels.ts` draws it in both move dialogs and the sidebar - and the
     refusal of what it offers is asked ONCE, in `confirmNewNote` below. */
  const newNoteParentKey = ref<string | null>(null);

  const deleteNoteDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * New note
   * ------------------------------------------------------------------ */

  const handleNewNote = () => {
    // REMAINS row 3 item 3 (owner-ordered console strip): 4 debug console.log lines removed here; 0 behavior moved beyond the printing.

    /* D2: refused BEFORE the dialog, in the shape ask 29 (29b A) set for `handleDeleteNote` below. A dark menu entry
       does not dark a keyboard - `src/features/navigation/useShortcuts.ts` brings `Alt+N` / `Cmd+N` straight here,
       past any menu. The answer is a SILENT return: no dialog, no alert, no request - the same nothing
       `handleDeleteNote` answers, on the ONE account `../tree/newRowRules.ts`.

       THE TWO REFUSALS INSIDE `confirmNewNote` BELOW STAY EXACTLY AS THEY ARE, and stay pinned: D2 darkens the OPENER,
       not the confirm. A selection can be lost while a dialog is already open (a marking elsewhere takes the key out of
       `treeStore.index`), so the no-folder and marked-folder sentences remain the backstop this file answers with. */
    if (noteCreateBlocked(treeStore.selectedNode)) {
      return;
    }

    // D3: the dialog opens ON the folder the tree is standing on. `selectedKey` is the tree's own state, read through the
    // store that owns it (D-1), and this line is the only place the sidebar's pick crosses into this dialog - after it the
    // dialog answers to its own ref.
    newNoteParentKey.value = treeStore.selectedKey;

    newNoteDialogVisible.value = true;
  };

  /** D3: the picker's route, and deliberately NOTHING MORE than writing the pick. A marked folder is NOT refused here -
   *  `../move/useMoveFolderDialog.ts`'s `onMoveFolderTargetSelect` refuses its pick because a MOVE with no destination has
   *  nothing to say, while this dialog's refusal DOES have something to say: the two ruled sentences in `confirmNewNote`
   *  below. Refusing the pick here would silence a refusal the ruling keeps, so the pick is recorded and the confirm
   *  judges it once, through `../tree/newRowRules.ts`. */
  const onNewNoteParentSelect = (key: string | null) => {
    newNoteParentKey.value = key ?? null;
  };

  /* THE TWO CONFIRM HANDLERS - this half's only two requests - live in ./useNoteConfirmHandlers.ts (P6 row 5, ASK 24
     "(b)": this file stood over D20's 250-line aim). THE REFS THOSE HANDLERS WRITE STAY HERE and are handed in, so the
     cut added no second owner of them (D26). */
  const { confirmNewNote, confirmDeleteNote } = useNoteConfirmHandlers({
    ...deps,
    newNoteInput,
    newNoteDialogVisible,
    newNoteParentKey,
    deleteNoteDialogVisible,
    trash,
    reRead,
  });

  const cancelNewNote = () => {
    newNoteDialogVisible.value = false;
    // D3: a pick made inside a dialog the user threw away is not a pick any more. `handleNewNote` re-fills this ref on
    // EVERY open, so this is hygiene and not the only thing standing between two dialogs - the twin of
    // `../move/useMoveFolderDialog.ts`'s `cancelMoveFolder` clearing its target for the same reason.
    newNoteParentKey.value = null;
  };

  /* ------------------------------------------------------------------ *
   * Delete note
   * ------------------------------------------------------------------ */

  const handleDeleteNote = () => {
    // ASK 29 (29a C + 29b A): a marked note is not marked again - refused BEFORE the confirmation dialog, because the
    // `Delete` entry is dark over one and `useShortcuts.ts` brings `Alt+D` / `Cmd+D` here, past any menu.
    if (noteActionIsBlocked(notesStore.selected[0], editor.currentNote.value)) {
      return;
    }

    if (editor.openNote()) {
      deleteNoteDialogVisible.value = true;
    }
  };

  /* `confirmDeleteNote` - the delete's confirm, its row-write fork and the re-read the ticked half owes - lives in
     ./useNoteConfirmHandlers.ts, with `trash` and `reRead` handed in as before. */

  const cancelDeleteNote = () => {
    deleteNoteDialogVisible.value = false;
  };

  return {
    newNoteDialogVisible,
    newNoteInput,
    newNoteParentKey,
    onNewNoteParentSelect,
    handleNewNote,
    confirmNewNote,
    cancelNewNote,

    deleteNoteDialogVisible,
    handleDeleteNote,
    confirmDeleteNote,
    cancelDeleteNote,
  };
}
