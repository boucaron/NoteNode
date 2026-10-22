import { ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import type { Note } from '../../models/Note';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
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
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving, docs/P4-PLAN.md §C): `confirmNewNote` with no
 * node selected alerts and leaves its dialog **OPEN** (the `return` is before the `then/catch` that closes it),
 * while the empty-title path does close it — that asymmetry is shipped, not an artefact of the move; a created
 * note lands at the **front** of the rows and the editor is re-loaded with the **answer's** content, not the
 * empty body the dialog posted; `confirmDeleteNote` sends nothing when nothing is on screen, and its `finally`
 * closes the dialog on the failure path too.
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

    if (!selectedNode || !selectedNode.data || !selectedNode.data.id) {
      alert('Please select a node before');
      return;
    }

    const note: Note = {
      id: null,
      title: newNoteInput.value,
      content: '',
      createDate: new Date().toISOString(),
      parentNotenodeId: selectedNode.data.id, //selected parent
      active: true,
    };

    // Not a request: dialog text. The request is `NoteService.saveNote` — the same `POST /notes` the editor
    // save path uses, and `client.test.ts` composes the URI.
    const url = '/api/notes';

    NoteService.saveNote(note)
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
          };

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
        showNetworkError('URL was = ' + url + ' error = ' + error);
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
      await NoteService.deleteNote(noteId);

      console.log('Note deleted successfully!');

      // remove from list (P4.4: notesStore.removeRow — the same "not found in local list" warning)
      if (!notesStore.removeRow(noteId)) {
        console.warn('Note not found in local list');
      }

      // reset editor state
      editor.writeContent('');

      editor.currentNote.value = null;
    } catch (error) {
      console.error('Error deleting note:', error);

      showNetworkError(`Error deleting note (id=${noteId})`);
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
