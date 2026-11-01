import { ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import type { Note } from '../../models/Note';
import { useNotesStore } from '../../stores/notesStore';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import { noteActionIsBlocked } from '../trash/deletedSelection';
import { useReReadAfterMarking } from '../trash/useReReadAfterMarking';
import type { NoteEditorPort } from './noteEditorPort';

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
 * ONE QUIRK THAT IS NO LONGER A QUIRK, re-pointed at P5.14 (candidate D-30, the protected root, logs/p5_f112_answer_d30_ruling.txt):
 * `confirmNewNote` with no node selected used to alert "Please select a node before" and leave its dialog OPEN. It no
 * longer refuses: the body it posts simply carries NO parent key, and `NoteService.createNote` on the backend files the
 * note on the tree's root (e0d2d06 wrote it as `saveNote`, renamed at P5.6). This is the user-facing half of closing
 * D-30 - the hole was that a note with no parent was unreachable, and the fix is that the app can no longer create
 * one it cannot show. The empty-title path is untouched, and so is every case where a node IS selected: that body
 * still names the parent, which the pinned test below holds.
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

  const deleteNoteDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * New note
   * ------------------------------------------------------------------ */

  const handleNewNote = () => {
    console.log('NewNote action triggered!');
    newNoteDialogVisible.value = true;
  };

  const confirmNewNote = (title: string) => {
    newNoteInput.value = title;
    console.log('NewNote confirmed:', newNoteInput.value);

    if (!newNoteInput.value.trim()) {
      alert('The title cannot be empty!');
      newNoteDialogVisible.value = false;
      return;
    }

    const selectedNode = treeStore.selectedNode;
    const selectedNodeId = selectedNode?.data?.id ?? undefined;

    const note: Note = {
      id: null,
      title: newNoteInput.value,
      content: '',
      // 2026-11-01 (docs/P5-ITEM26-STOP-20261101-1125.md WHAT REMAINS ask 3, your word `b`, riding on your `(b)` of the
      // same stop and docs/P5-PLAN.md section 5's closed creation-date entry): THE BROWSER'S CLOCK LEFT THIS BODY. The
      // mapping `backend/…/model/Note.java` now sends no creation date at all (`insertable = false` plus
      // `@Generated(event = INSERT)`), the column's own `DEFAULT CURRENT_TIMESTAMP` answers it on the DATABASE's clock,
      // and every value this dialog used to name was thrown away - proved live the same morning, when this very dialog
      // named `2026-11-01T10:18:38.959Z` in its body and the answer named `2026-11-01T11:18:38.996157`. What this file
      // reads the date from was already the ANSWER, not the body: `createDate: data.createDate` in the block below and
      // `adoptStamp`. `null` is "this request names no date", which is now the whole truth; the KEY stays because
      // `models/Note.ts:6` declares `createDate: string | null` and a body with no key at all was option (c) of that
      // ask, which you did not choose. Pinned by `useNoteNewAndDeleteDialogs.test.ts`.
      createDate: null,
      active: true,
      // P5.7 (your answer "start at zero"): a create does not name a counter the backend has to judge - there is no
      // earlier state of this row - and `NoteService.createNote` writes 0 whatever the body says. The key is here
      // because `Note` requires it, and the answer's own 0 is adopted below, off the row the backend sent back.
      revision: 0,
    };

    if (selectedNodeId !== undefined) {
      // A node IS selected: the body names its parent, exactly as it did before P5.14 (selected parent).
      note.parentNotenodeId = selectedNodeId;
    }
    // P5.14 (D-30): nothing selected is not a refusal any more. The key is simply ABSENT from the body and
    // NoteService.createNote files the note on the tree's root, so the note the user just made is one the app can
    // list. Deliberately NOT guessed here: the SPA does not name a root of its own, the backend's rule is the one
    // that says which node the root is (the active parent-NULL node with the earliest create_date).

    // Not a request: dialog text. The request is `NoteService.createNote` — the POST that creates a note, and
    // `client.test.ts` composes the URI. Since P5.6 (2026-10-29) this is the only POST to `/notes` left in this app.
    const url = '/api/notes';

    NoteService.createNote(note)
      .then(function (data) {
        // handle success
        console.log(data);
        console.log('Success');
        if (data !== null && data !== undefined) {
          // Map the response data into the correct Note structure
          const createdNote: Note = {
            id: data.id,
            title: data.title,
            content: data.content,
            createDate: data.createDate,
            parentNotenodeId: data.parentNotenodeId,
            active: data.active,
            // P5.7: the counter is read off the ANSWER, not kept from the body - the row's first counter is the
            // backend's 0, and the note this dialog selects is the note the editor saves next.
            revision: carriedRevision(data, 0),
          };

          // Item 28 (2026-10-30, your word "3 (a)"): the same answer also names who wrote this row and when, and this
          // file builds the row FIELD BY FIELD out of the answer - which is exactly how the stamp used to be lost. A note
          // created at 19:20 by `notenodedemo` reached the tree, the editor and the table carrying no author at all, while
          // the row in the database carried one. `adoptStamp` reads the two keys off the same answer this block already
          // reads the counter off, so the row this dialog selects is the row the next save reads.
          adoptStamp(createdNote, data);

          // Add the created note to the notes list and select it (P4.4: two notesStore actions instead of
          // rebuilding the array here)
          notesStore.prependRow(createdNote);
          notesStore.selectRow(createdNote);
          editor.currentNote.value = createdNote;

          // Select the last note created
          editor.writeContent(createdNote.content);
          editor.currentNote.value = createdNote;
        }
        newNoteDialogVisible.value = false;
      })
      .catch(function (error) {
        newNoteDialogVisible.value = false;
        // handle error
        console.error('Error ' + error);
        /* P5.7, the half this file had WRONG (your word 2026-10-30, "a network error but not the message"): a refusal is
           not a network failure. This application says why in the body - `detail`, in the one `application/problem+json`
           shape (the ruling of 2026-10-25) - and the shipped copy below is now the FALLBACK, so a failure with no
           sentence still reads exactly as it always did while a 409 reads as what the server wrote. */
        showNetworkError(refusalSentence(error) || 'URL was = ' + url + ' error = ' + error);
      })
      .finally(function () {
        // always executed
      });
  };

  const cancelNewNote = () => {
    console.log('NewNote canceled');
    newNoteDialogVisible.value = false;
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

  const confirmDeleteNote = async () => {
    console.log('ConfirmDeleteNote triggered !');

    const currentNote = editor.currentNote.value;

    if (!currentNote) return;

    const noteId = currentNote.id;

    try {
      await NoteService.deleteNote(noteId, currentNote.revision);

      console.log('Note deleted successfully!');

      /* WHICH OF THE TWO ROW WRITES a marking-delete gets is the notes panel's tick, not a rule this handler invents.
         TICK OFF - the shipped splice, unchanged: an unticked table is the node's live rows and a marked row belongs to
         neither the list nor the address it came from.
         TICK ON - the row keeps its place in the table and gains the flag the backend just wrote, by the same
         in-place `patchRow` the save and rename paths use: `noteStateLabel` turns it into the word `Deleted`,
         `noteRowClass` into the strike, and the row stays inside `notesStore.selected`, which is what lets the
         `Restore` menu entry bring it back without a second click anywhere. Your word, 2026-10-27: "if 'Show deleted'
         is selected and you delete a note or a node, it is not shown while it should be shown". */
      const kept = trash.showDeletedNotes
        ? notesStore.patchRow(noteId, { active: false })
        : notesStore.removeRow(noteId);

      if (!kept) {
        console.warn('Note not found in local list');
      }

      /* Only the ticked half re-reads, and it re-reads AFTER the patch, so the patch is what the screen keeps if the
         read fails and the read is what replaces it with what the server says - including the counter the delete just
         raised, which is the whole point of the item. A tick-off delete needs no read of its own: the row left the
         list and the next read of it comes from the server anyway. */
      if (trash.showDeletedNotes) {
        await reRead.reReadAfterNoteMarking();
      }

      // reset editor state
      editor.writeContent('');

      editor.currentNote.value = null;
    } catch (error) {
      console.error('Error deleting note:', error);

      showNetworkError(refusalSentence(error) || `Error deleting note (id=${noteId})`);
    } finally {
      deleteNoteDialogVisible.value = false;
    }
  };

  const cancelDeleteNote = () => {
    console.log('DeleteNote canceled');
    deleteNoteDialogVisible.value = false;
  };

  return {
    newNoteDialogVisible,
    newNoteInput,
    handleNewNote,
    confirmNewNote,
    cancelNewNote,

    deleteNoteDialogVisible,
    handleDeleteNote,
    confirmDeleteNote,
    cancelDeleteNote,
  };
}
