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
 * New note dialog and the Delete note dialog. The pair is the other side of the cut the D23 answer asked for
 * (the Rename / Move half is `./useNoteRenameAndMoveDialogs.ts`, and `./useNoteDialogs.ts` stays the one entry
 * point `Browse.vue` calls): these two are the note dialogs that change which rows the table has
 * (`notesStore.prependRow` + `selectRow`, and `notesStore.removeRow`) and, with them, what the editor is
 * holding — `editor.writeContent(…)` + `editor.currentNote.value` are written on both the create path and the
 * delete path, while the Rename / Move half leaves the open note where it is.
 *
 * The bodies are `P4.5`'s, moved as they were — same `alert()` copy, same `console` lines, same empty-title
 * checks, same order of `notesStore` writes — carrying their own `P4.4` / `P4.5` inline comments. The two
 * deviations `P4.5` named (the note writes going onto `NoteService` on the shared client, and each handler
 * reading the note it acts on once through the editor port) are written out in full in `./useNoteDialogs.ts`;
 * this half is the one where reading it once matters most, because a delete acts on the note the editor holds
 * and a create answers with a note the editor then has to adopt.
 *
 * The deps say what this half never does: **no `guard`, no `findAndSelectNode`**. A note being created or
 * deleted is never "discarded" by an unsaved-changes dialog, and neither dialog jumps to another node — the
 * guard belongs to the Move opener and the row-jump belongs to the move's tail.
 *
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving, docs/P4-PLAN.md §C): a created note lands at the
 * **front** of the rows and the editor is re-loaded with the **answer's** content, not the empty body the dialog
 * posted; `confirmDeleteNote` sends nothing when nothing is on screen, and its `finally` closes the dialog on the
 * failure path too.
 *
 * ONE QUIRK THAT WAS A RULING, AND IS NOW REVERSED - named as a reversal rather than quietly re-pointed (2026-11-02, P5.1
 * row 5's frontend half, docs/P5.1-PLAN.md section 21 item 2, your words "Notes should always have a folder" and then "Fix
 * the data, and check the schema to enforce that, and also we need to update the backend and the frontend to prevent it. So
 * everything is aligned`). The paragraph below describes the shape row 5's frontend half closes: `confirmNewNote` with nothing
 * picked no longer posts at all. It alerts - one sentence that says what to do - and closes, and NO request is sent, so nothing
 * is written and no counter is spent. The reason it refuses rather than names a folder of its own is that naming THE root is
 * not this app's rule to own: `backend/…/service/NoteService#fileParentlessOnRoot` is the one place that says which folder a
 * parentless note lands on (row 5 commit 10 made it the CALLER'S oldest active root), and a browser that guessed one would be
 * a second account of that rule (D26 rule 2) and would guess wrong for an account that owns two roots. The backend half is
 * UNCHANGED and still answers any caller that asks it; this dialog simply never asks. The empty-title path is untouched, and so
 * is every case a live folder IS picked: that body still names its parent, exactly as the pinned row below holds.
 *
 * THE OTHER HALF OF THE SAME ITEM, in the same handler: a folder the delete marked is not a folder this create may file a note
 * under. Selecting one stays ruled (your word of 2026-10-27, "it is selected but not restored") and the Tree Nodes tick keeps
 * showing one - what stops is the PARENT role. The backend refuses the same pick since row 5 commit 11 (`NoteService#
 * requireUsableParentFolder`, 409 with its own sentence; measured live before it at `C:/msys64/tmp/p6_r141_out.txt`, where a
 * `POST /notes` into `deletedchild` answered **200 with a row written**, and after it at `C:/msys64/tmp/p6_r154_out.txt`), and
 * the courtesy the SPA adds is the refusal BEFORE the request - the same one `features/tree/rootRules.ts` states for the
 * protected root: never let a user walk into a 409 the application offered them. It asks the one account this app has
 * (`../trash/deletedSelection.ts`'s `folderRowIsDeleted`, pinned as text by this file's G48 row) and writes no flag comparison
 * of its own.
 * THE SAME DAY, THE SAME TWO REFUSALS MOVED UP, on your word "Yes it makes sense" to D2 (docs/P5.1-PLAN.md section 29's
 * queue): the `Note` group's `New` entry is dark over both states AND `handleNewNote` answers nothing over them, before the
 * dialog opens, because `Alt+N` reaches this handler past any menu - which is the road D1's first reading came down
 * (`C:/msys64/tmp/p6_r285_d1_out.txt`). The opener and the confirm ask the ONE account `../tree/newRowRules.ts`'s
 * `noteCreateBlocked`, and the two sentences below stay exactly where they are as the backstop.
 *
 * **D3, THE SAME DAY, YOUR WORD "YES": THE NEW-NOTE DIALOG NOW PICKS ITS OWN FOLDER.** Until this stop the parent was
 * whatever the sidebar happened to be standing on, so the only way to file a note somewhere else was to close the dialog,
 * click another folder in the tree, and open it again - and since D2 the dialog would not even open until that click had
 * happened. `NewNoteDialog.vue` now renders the ONE tree array (`treeStore.roots`, D-1 - the same array both layouts and
 * both move dialogs render, not a second tree), the pick lives in `newNoteParentKey` here, `handleNewNote` pre-fills it
 * from the sidebar's own selection, and `confirmNewNote` files the note under WHAT THE DIALOG PICKED, looked up in
 * `treeStore.index`. Two shapes were chosen and both are named: the pick is this dialog's own ref and not a shared one
 * (D-1's lesson, the same rule `../move/useMoveFolderDialog.ts:77` writes for the folder move), and the picker is a
 * LABELLED chooser rather than a refusing one - a marked folder is drawn struck through with its `Deleted` badge and the
 * refusal is asked ONCE, in the confirm, by the two ruled sentences. Refusing the pick itself, as the move dialog does,
 * would have silenced a refusal this ruling keeps and (on the node twin) turned a refused parent into a silent ROOT.
 *
 * A FOREIGN PARENT is not refused here, and is not refused anywhere in this app, because since row 5 commit 9 there is no
 * foreign row left to refuse: both folder reads carry the caller, so no other account's folder is ever in the tree a pick can
 * reach (`C:/msys64/tmp/p6_r170_out.txt`, `C:/msys64/tmp/p6_r171_out.txt`).
 *
 * **2026-10-27, A DELETED NOTE NOW STAYS IN THE TABLE WHEN THE NOTES TICK ASKS IT (your word: "if 'Show deleted' is
 * selected and you delete a note or a node, it is not shown while it should be shown"). `confirmDeleteNote` had one
 * answer - `notesStore.removeRow(noteId)` - which is right only for an unticked table. While the tick
 * `src/components/NotesPanel.vue` draws is on, that node's soft deleted rows ARE the table: `noteRows()` in
 * `../trash/useTrashPanel.ts` joins the node's live rows with its soft deleted ones, so splicing hid the row the
 * delete had just marked. The handler reads the tick from its one owner the way `../trash/useTrashPanel.ts` reads a
 * store from inside a composable - the deps of this half stay the four names `useNoteDialogs.test.ts` pins - and
 * picks between the two row writes `src/stores/notesStore.ts` already owns: `patchRow(id, { active: false })`, the
 * same in-place patch the save and rename paths use, or the shipped `removeRow(id)`. No second request, no new name:
 * the flag this line writes is the one flag `NoteService.deleteNoteById` changes, and `../trash/trashLabels.ts`
 * prints it.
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

  /* THE RE-READ A MARKING DELETE OWES (docs/P5-PLAN.md section 2 item 27, your word "b is the maintanable way to do it").
     The row this handler keeps in the table is a row the delete RAISED the counter of - `NoteRepository.markNoteInactive`
     reads `SET active = FALSE, revision = :next` - and `../trash/useTrashPanel.ts` reads a restore's claim off that very
     row (`row.revision`), so a delete-then-restore in one window named the number from BEFORE its own delete and took a
     409 from its own write. Rejected on your word was adopting a counter here; what ships is the read: ask the selected
     folder's rows again, through the read `../trash/useTrashPanel.ts` already owns. One call, no new dep, nothing
     adopted - and the table's selection follows the fresh row onto the `Restore` entry reads. */
  const reRead = useReReadAfterMarking({ showNetworkError });

  const newNoteDialogVisible = ref(false);
  const newNoteInput = ref('');

  /* D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES" to "should the SPA get a folder picker inside
     the New note dialog"): THE NEW-NOTE DIALOG PICKS ITS OWN PARENT, and this ref is that pick. Three things it is and
     one thing it is not.
     1. It is PRE-FILLED from the tree's selection every time the dialog opens (`handleNewNote` below), which is what makes
        this a PICKER and not a second selection the sidebar does not know about: the row highlighted in the dialog is the
        row the sidebar was standing on, and the D2 grey-out is what guarantees the opener ever opens with a usable one.
    2. It is THIS dialog's own key, deliberately not `treeStore.selectedKey` and not `treeStore.moveTargetKey`. Sharing a
        ref between dialogs is the class of bug D-1 was, and `../move/useMoveFolderDialog.ts:77` writes the same rule for
        the folder move's pick for the same reason: a stale pick must not survive from one dialog into another.
    3. The create is filed under WHAT THIS PICK NAMES, read through the one index the tree is built on
        (`treeStore.index`, D-1's single model - the picker renders the very array the sidebar renders, it does not build
        a second tree), so a pick made inside the dialog and the row it lands on can never drift apart.
    NOT a new account of anything: the picker is a LABELLED chooser - the marked folder is drawn struck through with its
    `Deleted` badge exactly as both move dialogs and the sidebar draw it (`../trash/trashLabels.ts`) - and the refusal of
    what it offers is asked of `../tree/newRowRules.ts` in `confirmNewNote` below, the same two ruled sentences, unchanged.
    The picker therefore cannot hand this file a parent the ruling has already refused, because it is the confirm that
    judges the parent, and the confirm judges it once. */
  const newNoteParentKey = ref<string | null>(null);

  const deleteNoteDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * New note
   * ------------------------------------------------------------------ */

  const handleNewNote = () => {
    console.log('NewNote action triggered!');

    /* D2 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense" to the observation section 23
       opened): refused BEFORE the dialog, in the shape ask 29 (29b A) set for `handleDeleteNote` below. The `Note` group's
       `New` entry is dark over these two states since the same ruling, and a dark entry does not dark a keyboard -
       `src/features/navigation/useShortcuts.ts:90` brings `Alt+N` / `Cmd+N` straight here, past any menu, which is how D1
       read this refusal live on 2026-11-02 (`C:/msys64/tmp/p6_r285_d1_out.txt`). The answer is a SILENT return: no dialog,
       no alert, no request - the same nothing `handleDeleteNote` answers. The ONE account of it is `../tree/newRowRules.ts`.

       THE TWO REFUSALS INSIDE `confirmNewNote` BELOW STAY EXACTLY AS THEY ARE, and stay pinned. D2 darkens the OPENER, not
       the confirm: a selection can be lost while a dialog is already open (a marking elsewhere takes the key out of
       `treeStore.index`, and `selectedNode` answers `null` for a key the index no longer holds), so the no-folder sentence
       and the marked-folder sentence remain the backstop this file answers with. */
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
   *  below, read live on 2026-11-02 (`C:/msys64/tmp/p6_r285_d1_out.txt`, `C:/msys64/tmp/p6_r293_d1_out.txt`). Refusing the
   *  pick here would silence a refusal the ruling keeps, so the pick is recorded and the confirm judges it once, through
   *  `../tree/newRowRules.ts`. */
  const onNewNoteParentSelect = (key: string | null) => {
    newNoteParentKey.value = key ?? null;
  };

  /* THE TWO CONFIRM HANDLERS - this half's only two requests - moved VERBATIM to ./useNoteConfirmHandlers.ts
     on 2026-11-03 (P6 row 5, ASK 24 "(b)": this file read 412 lines against D20's 250-line aim). THE REFS
     THOSE HANDLERS WRITE STAY HERE and are handed in, so the cut added no second owner of them (D26). */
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
    console.log('NewNote canceled');
    newNoteDialogVisible.value = false;
    // D3 (2026-11-02): a pick made inside a dialog the user threw away is not a pick any more. `handleNewNote` re-fills
    // this ref on EVERY open, so this is hygiene and not the only thing standing between two dialogs - the twin of
    // `../move/useMoveFolderDialog.ts`'s `cancelMoveFolder` clearing its target for the same reason.
    newNoteParentKey.value = null;
  };

  /* ------------------------------------------------------------------ *
   * Delete note
   * ------------------------------------------------------------------ */

  const handleDeleteNote = () => {
    console.log('Delete action triggered!');

    // ASK 29 (29a C + 29b A): a marked note is not marked again - refused BEFORE the confirmation dialog, because the
    // `Delete` entry is dark over one and `useShortcuts.ts` brings `Alt+D` / `Cmd+D` here, past any menu.
    if (noteActionIsBlocked(notesStore.selected[0], editor.currentNote.value)) {
      return;
    }

    if (editor.openNote()) {
      deleteNoteDialogVisible.value = true;
    }
  };

  /* `confirmDeleteNote` - the delete's confirm, its row-write fork and the re-read the ticked half owes -
     travelled to ./useNoteConfirmHandlers.ts in the same cut, with `trash` and `reRead` handed in as before. */

  const cancelDeleteNote = () => {
    console.log('DeleteNote canceled');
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
