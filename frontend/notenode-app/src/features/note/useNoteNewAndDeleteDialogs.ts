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
 * The half of `useNoteDialogs` that ADDS or REMOVES a row: the New note and the Delete note dialogs (decision
 * **D23**). The Rename / Move half is `./useNoteRenameAndMoveDialogs.ts`; `./useNoteDialogs.ts` stays the entry
 * point `Browse.vue` calls. These two change which rows the table has and what the editor is holding; each handler
 * reads the note it acts on ONCE, through the editor port — a delete acts on the open note, a create answers with
 * a note the editor must adopt.
 *
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving, docs/P4-PLAN.md §C): a created note lands at the
 * **front** of the rows and the editor is re-loaded with the **answer's** content, not the empty body the dialog
 * posted; `confirmDeleteNote` sends nothing when nothing is on screen, and its `finally` closes the dialog on the
 * failure path too. The deps say what this half never does: **no `guard`, no `findAndSelectNode`** — exactly the
 * four names `useNoteDialogs.test.ts` pins.
 *
 * The refusals, all asked BEFORE the request, each on the ONE account of its state:
 * - nothing picked: `confirmNewNote` posts NOTHING — one alert naming what to do, then close (2026-11-02, P5.1
 *   row 5's frontend half). It refuses rather than naming a folder because
 *   `backend/…/service/NoteService#fileParentlessOnRoot` is the one account of which folder a parentless note
 *   lands on; a browser that guessed one would be a second account of that rule (D26 rule 2) and would guess
 *   wrong for an account owning two roots. The backend half still answers any caller; this dialog never asks.
 *   The empty-title path and every pick of a live folder are untouched.
 * - a folder the delete marked is never a create parent (same item). The backend refuses the pick with 409
 *   (`NoteService#requireUsableParentFolder`); the SPA refuses BEFORE the request — `features/tree/rootRules.ts`
 *   states the rule: never let a user walk into a 409 the application offered them. The one account is
 *   `../trash/deletedSelection.ts`'s `folderRowIsDeleted` (counted once over the half pair by this suite's G48
 *   row); no flag comparison of its own.
 * - over both states the `Note` group's `New` entry is dark and `handleNewNote` answers nothing before the dialog
 *   opens, because `Alt+N` reaches this handler past any menu (D2). The opener and the confirm ask the ONE
 *   account `../tree/newRowRules.ts`'s `noteCreateBlocked`; the two sentences in the confirm stay as the backstop.
 *
 * **D3 (2026-11-02): the New-note dialog picks its own folder** — `handleNewNote` pre-fills the pick from the
 * sidebar's selection, `confirmNewNote` files the note under what the dialog picked, and the picker is a LABELLED
 * chooser: a marked folder is drawn struck through with its `Deleted` badge and the refusal is asked ONCE, in the
 * confirm (refusing the pick would silence a refusal the ruling keeps). A FOREIGN parent is refused nowhere in
 * this app: since row 5 commit 9 every folder read carries the caller, so no other account's folder is ever in
 * the tree a pick can reach.
 *
 * THE NOTES TICK: while `src/components/NotesPanel.vue`'s Show-deleted tick is on, that node's soft deleted rows
 * ARE the table (`noteRows()` in `../trash/useTrashPanel.ts` joins them in), so `removeRow` hid the row the delete
 * had just marked (2026-10-27). The handler reads the tick from its one owner and picks between the two row writes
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

  /* THE NOTES PANEL'S SHOW-DELETED TICK, read from its one owner at the moment the delete lands rather than
     handed in as a dep — `useNoteDialogs.test.ts` pins this half's deps to exactly the four names above,
     and `../trash/useTrashPanel.ts` reaches a store from inside a composable the same way. */
  const trash = useTrashStore();

  /* THE RE-READ A MARKING DELETE OWES (docs/P5-PLAN.md section 2 item 27, 2026-10-30). The row the delete
     keeps on the table is a row whose counter the delete RAISED — `NoteRepository.markNoteInactive` reads
     `SET active = FALSE, revision = :next` — and `../trash/useTrashPanel.ts` reads a restore's claim off
     that very row, so a delete-then-restore in one window named the number from BEFORE its own delete and
     took a 409 from its own write. Adopting a counter here was rejected; what ships is the read: ask the
     selected folder's rows again through the read `../trash/useTrashPanel.ts` already owns — one call,
     no new dep, and the selection follows the fresh row onto the `Restore` entry reads. */
  const reRead = useReReadAfterMarking({ showNetworkError });

  const newNoteDialogVisible = ref(false);
  const newNoteInput = ref('');

  /* D3 (2026-11-02): THE PICK. Prefilled from the tree's selection on every open (`handleNewNote`), so it
     is a picker, not a second selection the sidebar does not know about. THIS dialog's own key,
     deliberately not `treeStore.selectedKey` and not `treeStore.moveTargetKey`: a stale pick must not
     survive from one dialog into another — the class of bug D-1 was, the rule
     `../move/useMoveFolderDialog.ts` writes for the folder move. The create is filed under what the pick
     names, read through the one index the tree is built on (`treeStore.index`), so a pick made inside the
     dialog and the row it lands on cannot drift apart. NOT a new account of anything: the picker is a
     LABELLED chooser — a marked folder drawn struck through with its `Deleted` badge, as
     `../trash/trashLabels.ts` draws it — and the refusal of what it offers is asked ONCE, in
     `confirmNewNote` below. */
  const newNoteParentKey = ref<string | null>(null);

  const deleteNoteDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * New note
   * ------------------------------------------------------------------ */

  const handleNewNote = () => {
    // 2026-12-19 console strip (REMAINS row 3 item 3): 4 debug lines removed here, 0 behavior moved.

    /* D2: refused BEFORE the dialog, in the shape ask 29 (29b A) set for `handleDeleteNote` below. A dark
       menu entry does not dark a keyboard — `src/features/navigation/useShortcuts.ts` brings `Alt+N` /
       `Cmd+N` straight here, past any menu — so the answer is a SILENT return: no dialog, no alert, no
       request, on the ONE account `../tree/newRowRules.ts`.

       THE TWO REFUSALS INSIDE `confirmNewNote` BELOW STAY EXACTLY AS THEY ARE, and stay pinned: D2 darkens
       the OPENER, not the confirm — a selection can be lost while a dialog is already open (a marking
       elsewhere takes the key out of `treeStore.index`), so the no-folder and marked-folder sentences
       remain the backstop this file answers with. */
    if (noteCreateBlocked(treeStore.selectedNode)) {
      return;
    }

    // D3: the dialog opens ON the folder the tree is standing on, read through the store that owns it. This
    // line is the only place the sidebar's pick crosses into this dialog; after it the dialog answers to
    // its own ref.
    newNoteParentKey.value = treeStore.selectedKey;

    newNoteDialogVisible.value = true;
  };

  /** D3: the picker's route, and deliberately NOTHING MORE than writing the pick. Unlike
   *  `../move/useMoveFolderDialog.ts`'s target route, which refuses its pick because a MOVE with no
   *  destination has nothing to say, this dialog's refusal DOES have something to say: the two ruled
   *  sentences in `confirmNewNote` below. The pick is recorded; the confirm judges it once, through
   *  `../tree/newRowRules.ts`. */
  const onNewNoteParentSelect = (key: string | null) => {
    newNoteParentKey.value = key ?? null;
  };

  /* THE TWO CONFIRM HANDLERS — this half's only two requests — live in ./useNoteConfirmHandlers.ts (P6
     row 5, ASK 24 "(b)", 2026-11-03). THE REFS THOSE HANDLERS WRITE STAY HERE and are handed in, so the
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
    // D3: a pick made inside a dialog the user threw away is not a pick any more. `handleNewNote` re-fills
    // this ref on EVERY open, so this is hygiene and not the only thing standing between two dialogs — the
    // twin of `../move/useMoveFolderDialog.ts`'s `cancelMoveFolder` clearing its target for the same reason.
    newNoteParentKey.value = null;
  };

  /* ------------------------------------------------------------------ *
   * Delete note
   * ------------------------------------------------------------------ */

  const handleDeleteNote = () => {
    // ASK 29 (29a C + 29b A): a marked note is not marked again — refused BEFORE the confirmation dialog,
    // because the `Delete` entry is dark over one and `useShortcuts.ts` brings `Alt+D` / `Cmd+D` here, past
    // any menu.
    if (noteActionIsBlocked(notesStore.selected[0], editor.currentNote.value)) {
      return;
    }

    if (editor.openNote()) {
      deleteNoteDialogVisible.value = true;
    }
  };

  /* `confirmDeleteNote` — the delete's confirm, its row-write fork and the re-read the ticked half owes —
     lives in ./useNoteConfirmHandlers.ts, with `trash` and `reRead` handed in as before. */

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
