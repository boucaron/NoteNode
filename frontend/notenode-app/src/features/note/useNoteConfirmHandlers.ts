import type { Ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import type { Note } from '../../models/Note';
import { useNotesStore } from '../../stores/notesStore';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import { folderRowIsDeleted } from '../trash/deletedSelection';
import { useReReadAfterMarking } from '../trash/useReReadAfterMarking';
import type { NoteEditorPort } from './noteEditorPort';
import { msg } from '../../i18n/messages';

/**
 * THE TWO CONFIRM HANDLERS of the New / Delete note half, moved out of
 * ./useNoteNewAndDeleteDialogs.ts under P6 row 5 (ASK 24 "(b)", 2026-11-03) -
 * the second of the two tallest files over decision D20's 250-line aim; these
 * are the only two places in that half that talk to the server. This file owns
 * the two requests (the half's only importer of the note endpoint module), the
 * body a create posts, the row a create adopts, which row write a marking-
 * delete takes, and the sentence each failure shows.
 *
 * It owns NO dialog state: the four refs its handlers write, the Show-deleted
 * tick and the re-read handle are handed in by the dialog half, which keeps
 * owning them (D26); the openers, picker route and two cancels stay there.
 * Claims counted in the file this text left are counted ACROSS BOTH files now:
 * the one account of a marked folder, the one index lookup, both failure halves
 * reading `detail`, and the '/api/notes' string, dialog text not a request.
 */

export interface NoteConfirmHandlerDeps {
  /** The tree, for the ONE index lookup a picked parent is read out of (D-1). Owned by `treeStore`. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The notes table's rows and selection: the row writes happen where the request is awaited. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** Everything the handlers need from the editor: `src/features/note/noteEditorPort.ts`. */
  editor: NoteEditorPort;
  /** The "a request failed" dialog, still owned by `Browse.vue`. */
  showNetworkError: (message: string) => void;
  /** THE DIALOG STATE: written here, owned and HELD by ./useNoteNewAndDeleteDialogs.ts. */
  newNoteInput: Ref<string>;
  newNoteDialogVisible: Ref<boolean>;
  newNoteParentKey: Ref<string | null>;
  deleteNoteDialogVisible: Ref<boolean>;
  /** The notes panel's Show-deleted tick, read from its one owner by the dialog half and handed in. */
  trash: ReturnType<typeof useTrashStore>;
  /** The re-read a marking delete owes, built once by the dialog half and handed in. */
  reRead: ReturnType<typeof useReReadAfterMarking>;
}

export function useNoteConfirmHandlers(deps: NoteConfirmHandlerDeps) {
  const {
    treeStore,
    notesStore,
    editor,
    showNetworkError,
    newNoteInput,
    newNoteDialogVisible,
    newNoteParentKey,
    deleteNoteDialogVisible,
    trash,
    reRead,
  } = deps;

  const confirmNewNote = (title: string) => {
    newNoteInput.value = title;

    if (!newNoteInput.value.trim()) {
      alert(msg('alert.titleEmpty.copy'));
      newNoteDialogVisible.value = false;
      return;
    }

    /* D3 (2026-11-02, owner "YES"): the parent is the folder THIS DIALOG
       PICKED, not the folder the sidebar happens to stand on.
       `newNoteParentKey` is pre-filled from the sidebar by `handleNewNote`, so
       every case that opened the dialog the way it always has lands on the same
       row, and an in-dialog pick changes the parent without touching the
       sidebar's selection. The key is looked up in the tree index (D-1: the
       picker renders that same model, so the key the tree emitted is a key the
       index holds). */
    const pickedKey = newNoteParentKey.value;
    const selectedNode = pickedKey === null ? null : (treeStore.index[pickedKey] ?? null);
    const folderId = selectedNode?.data?.id ?? undefined;

    /* The folder this note would live in is picked BEFORE the request is sent
       (2026-11-02, P5.1 row 5's frontend half): nothing picked is not a request
       with a key missing any more. */
    if (folderId === undefined) {
      alert(msg('alert.noteParentMissing.copy'));
      newNoteDialogVisible.value = false;
      return;
    }

    /* A folder the delete marked is not a parent; the ONE account of that fact
       is asked here (`../trash/deletedSelection.ts`, D26 rule 2), not a third
       spelling of the flag. */
    if (folderRowIsDeleted(selectedNode)) {
      alert(msg('alert.noteParentDeleted.copy'));
      newNoteDialogVisible.value = false;
      return;
    }

    const note: Note = {
      id: null,
      title: newNoteInput.value,
      content: '',
      // createDate pinned to `null` (2026-11-01, P5-ITEM26-STOP ask 3, option
      // `b`): the browser's clock left this body. Note.java sends no creation
      // date (`insertable = false`, `@Generated(event = INSERT)`); the column's
      // DEFAULT CURRENT_TIMESTAMP answers on the DATABASE's clock. The key stays
      // because `models/Note.ts:6` declares `createDate: string | null` (a body
      // with no key was option (c), not chosen); the date is read off the ANSWER.
      createDate: null,
      active: true,
      // The folder this note is filed under, named in every body this dialog
      // sends (P5.1 row 5's frontend half - "Notes should always have a
      // folder"). RE-POINTED by D3 (2026-11-02): the value is the folder THE
      // DIALOG PICKED (`newNoteParentKey`, looked up in the tree index, D-1),
      // pre-filled from the sidebar's selection when the dialog opens.
      parentNotenodeId: folderId,
      // P5.7 (owner "start at zero"): a create names no counter (there is no
      // earlier state of this row) and the service writes 0 whatever the body
      // says. The key stays because `Note` requires it; the answer's own 0 is
      // adopted below, off the row the backend sent back.
      revision: 0,
    };

    // No case is left for a body to omit the key: a create without a folder is
    // refused at the pick, and the backend's filing rule stays where it is for
    // any caller that does ask it.

    // Not a request: dialog text. The request is `NoteService.createNote` -
    // the POST that creates a note - and `client.test.ts` composes the URI.
    // Since P5.6 (2026-10-29) this is the only POST to `/notes` left in the app.
    const url = '/api/notes';

    NoteService.createNote(note)
      .then(function (data) {
        // handle success
        if (data !== null && data !== undefined) {
          // Map the response data into the correct Note structure
          const createdNote: Note = {
            id: data.id,
            title: data.title,
            content: data.content,
            createDate: data.createDate,
            parentNotenodeId: data.parentNotenodeId,
            active: data.active,
            // P5.7: the counter is read off the ANSWER, not kept from the body
            // - the row's first counter is the backend's 0, and the note this
            // dialog selects is the note the editor saves next.
            revision: carriedRevision(data, 0),
          };

          // Item 28 (2026-10-30, owner "3 (a)"): the row is built FIELD BY
          // FIELD out of the answer, which is how the stamp used to be lost - a
          // created note reached tree, editor and table with no author while the
          // database row carried one. `adoptStamp` reads the author and date off
          // the same answer, so the row this dialog selects is the row the next
          // save reads.
          adoptStamp(createdNote, data);

          // Add the created note to the notes list and select it (P4.4: two
          // notesStore actions instead of rebuilding the array here)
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
        // P5.7 (owner 2026-10-30): a refusal is not a network failure. The app
        // says why in the body - `detail`, the one `application/problem+json`
        // shape (ruling 2026-10-25) - so the shipped copy below is only the
        // FALLBACK; a 409 reads as what the server wrote. KEYED 2026-11-07
        // (R8.3): the fallback is a dictionary pair now (urlStart + address,
        // errorWord + error); the refusal sentence still wins first.
        showNetworkError(
          refusalSentence(error) ||
            msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error,
        );
      })
      .finally(function () {
        // always executed
      });
  };

  const confirmDeleteNote = async () => {
    const currentNote = editor.currentNote.value;

    if (!currentNote) return;

    const noteId = currentNote.id;

    try {
      await NoteService.deleteNote(noteId, currentNote.revision);

      /* WHICH OF THE TWO ROW WRITES a marking-delete gets is the notes panel's
         tick, not a rule this handler invents (owner, 2026-10-27).
         TICK OFF - the shipped splice: an unticked table is the node's live
         rows, and a marked row belongs to neither the list nor the address it
         came from.
         TICK ON - the row keeps its place in the table and gains the flag the
         backend just wrote, by the same in-place `patchRow` the save and rename
         paths use: `noteStateLabel` turns it into the word `Deleted`,
         `noteRowClass` into the strike, and the row stays inside
         `notesStore.selected`, which is what lets `Restore` bring it back
         without a second click anywhere. */
      const kept = trash.showDeletedNotes
        ? notesStore.patchRow(noteId, { active: false })
        : notesStore.removeRow(noteId);

      if (!kept) {
        console.warn('Note not found in local list');
      }

      /* Only the ticked half re-reads, and AFTER the patch: the patch is what the
         screen keeps if the read fails, the read replaces it with the server's
         answer - including the counter the delete just raised. A tick-off delete
         needs no read of its own: the row left the list. */
      if (trash.showDeletedNotes) {
        await reRead.reReadAfterNoteMarking();
      }

      // reset editor state
      editor.writeContent('');

      editor.currentNote.value = null;
    } catch (error) {
      console.error('Error deleting note:', error);

      // KEYED 2026-11-07 (R8.3): the delete half's fallback is the row
      // `dialog.networkError.deleteNoteFailedPrefix.copy`, cut at `(id=` with
      // the note identifier and the bracket supplied here. Twin of the create
      // half's keying at the previous stop.
      showNetworkError(refusalSentence(error) || msg('dialog.networkError.deleteNoteFailedPrefix.copy') + noteId + ')');
    } finally {
      deleteNoteDialogVisible.value = false;
    }
  };

  /* The two confirm handlers, unchanged in name and behaviour; the dialog half
     hands them back up through `useNoteDialogs.ts`, leaving `Browse.vue`, the
     four note dialogs and every binding they draw untouched. */
  return { confirmNewNote, confirmDeleteNote };
}
