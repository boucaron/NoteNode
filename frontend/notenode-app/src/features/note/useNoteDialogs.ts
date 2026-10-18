import { ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import type { Note } from '../../models/Note';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import type { NoteEditorPort } from './noteEditorPort';
import type { UnsavedChangesGuard } from './useUnsavedChangesGuard';

/**
 * P4.5 — the four NOTE dialogs and their confirm/cancel handlers, out of `Browse.vue`
 * (`docs/P4-PLAN.md` §E.1: "the dialogs + their confirm handlers … + `useUnsavedChangesGuard()` shared").
 *
 * What moved is the dialog's own state (its visibility ref and its text input) together with the three
 * handlers each menu command / dialog button drives:
 *
 * | dialog | open | confirm | cancel |
 * |---|---|---|---|
 * | Rename note | `handleRenameNote` | `confirmNoteRename` | `cancelNoteRename` |
 * | New note | `handleNewNote` | `confirmNewNote` | `cancelNewNote` |
 * | Delete note | `handleDeleteNote` | `confirmDeleteNote` | `cancelDeleteNote` |
 * | Move note | `handleMoveNote` | `confirmMoveNote` | `cancelMoveNote` |
 *
 * The bodies moved as they were — same `alert()` copy, same `console` lines, same empty-title checks, same
 * order of `notesStore` writes. The two deliberate differences are named here so the diff can be read as a
 * move:
 *
 *  1. **the three note-write requests go onto `NoteService`** (`saveNote` / `renameNote` / `moveNote`) on the
 *     shared `src/api/client.ts`, which is what `docs/P4-PLAN.md` §A means by "each axios site is removed by
 *     the PR that owns it". The URI proof is `src/api/client.test.ts`, which now composes all three; a raw
 *     byte diff or a backend capture pair cannot see which module issues a request (gotcha G27/G44), so that
 *     test is the rung this claim stands on, together with the browser check the walk records.
 *     The `'URL was = … error = …'` strings the network-error dialog shows are kept **verbatim**, prefix
 *     included, because they are the text of a dialog, not a request — the same distinction
 *     `P4.4` recorded for `'/api/notenodes/active'` in `Browse.vue`.
 *  2. **each handler reads the note it is acting on once**, through the editor port, instead of re-reading
 *     `currentNote.value` inside the response callback. For every path the walk can reach the value is
 *     identical (nothing else writes `currentNote` while a note request is in flight); the single read is
 *     what lets the note be typed `Note` rather than re-narrowed four times. The four-part guard each handler
 *     used to spell out (`vditorInstance !== undefined && !== null && currentNote !== null && !== undefined`)
 *     is `editor.openNote()`, answering the note or `null`.
 *
 * `confirmMoveNote` is the exception to (2): its original check was on `currentNote` alone (no editor check),
 * so it keeps reading `editor.currentNote.value` and nothing else.
 */

export interface NoteDialogDeps {
  /** `useUnsavedChangesGuard()`'s `guard` — `handleMoveNote` raised this dialog by hand until now. */
  guard: UnsavedChangesGuard;
  /** The tree: the Move dialog's picked node (`moveTargetNode`) and the New note's parent (`selectedNode`).
   *  Both already live in `treeStore` (`P4.4`), so the dialogs ask the store rather than holding copies —
   *  that is what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The notes table's rows and selection (`P4.4`). Row writes stay here because this is where the request
   *  that answers them is awaited; the store itself keeps no requests. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** Everything the handlers need from the editor: `src/features/note/noteEditorPort.ts`. */
  editor: NoteEditorPort;
  /** `Browse.vue`'s helper: load a node's notes, then open one of its notes through the row path. Used by
   *  the move path (`P4.7` is the other owner of it — the history and attachment jumps use the same two
   *  steps). */
  findAndSelectNode: (nodeKey: string, noteKey: string) => void | Promise<void>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNoteDialogs(deps: NoteDialogDeps) {
  const { guard, treeStore, notesStore, editor, findAndSelectNode, showNetworkError } = deps;

  const renameNoteDialogVisible = ref(false);
  const renameNoteInput = ref('');

  const newNoteDialogVisible = ref(false);
  const newNoteInput = ref('');

  const deleteNoteDialogVisible = ref(false);

  const moveNoteDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * Rename note
   * ------------------------------------------------------------------ */

  const handleRenameNote = () => {
    console.log('Rename action triggered!');

    const note = editor.openNote();

    if (note) {
      // Set the rename input to the current title and show the rename dialog
      renameNoteInput.value = note.title;
      renameNoteDialogVisible.value = true;
    }
  };

  const confirmNoteRename = (newTitle: string) => {
    renameNoteInput.value = newTitle;
    console.log('Rename confirmed:', renameNoteInput.value);

    if (!renameNoteInput.value.trim()) {
      alert('The title cannot be empty!');
      renameNoteDialogVisible.value = false;
      return;
    }

    const note = editor.openNote();

    if (note) {
      // Not a request: this is the text of the network-error dialog. The request is `NoteService.renameNote`
      // below, on the shared client, which writes the same path without the prefix (G44).
      const url = '/api/notes/' + note.id + '/rename'; // /notes/{noteId}/rename

      NoteService.renameNote(note.id, renameNoteInput.value)
        .then(function (response) {
          // handle success
          console.log(response);
          console.log('Success');
          renameNoteDialogVisible.value = false;
          if (response !== null && response !== undefined) {
            const patched: Note = {
              id: note.id,
              title: renameNoteInput.value,
              content: editor.contentBaseline.value, // we can rename before saving
              createDate: note.createDate,
              parentNotenodeId: note.parentNotenodeId,
              active: note.active,
            };

            if (!notesStore.patchRow(note.id, patched)) {
              console.error('After save - cannot find the row in the list to update...');
            }
          }
        })
        .catch(function (error) {
          renameNoteDialogVisible.value = false;
          // handle error
          console.error('Error ' + error);
          showNetworkError('URL was = ' + url + ' error = ' + error);
        })
        .finally(function () {
          // always executed
        });
    }
  };

  const cancelNoteRename = () => {
    console.log('Rename canceled');
    renameNoteDialogVisible.value = false;
  };

  /* ------------------------------------------------------------------ *
   * Move note
   * ------------------------------------------------------------------ */

  const handleMoveNote = () => {
    console.log('Move action triggered!');

    // P4.4: the picked node lives on the tree store now, so it is cleared here — one place — instead of
    // relying on a dialog-local collection that kept whatever the last move had picked. The dialog opens
    // with nothing selected, which is what the user saw before too (the array-shaped key marked nothing).
    treeStore.selectMoveTarget(null);

    // P4.5: the `Unsaved Changes / Discard` dialog this wrote out by hand is the shared guard. The action it
    // guards is unchanged: the Move dialog opens only when a note is on screen to move.
    guard(() => {
      if (editor.openNote()) {
        moveNoteDialogVisible.value = true;
      }
    });
  };

  const confirmMoveNote = () => {
    console.log('ConfirmMoveNote triggered !');

    const currentNote = editor.currentNote.value;

    if (currentNote !== null && currentNote !== undefined) {
      // `treeStore.moveTargetNode` is a node read out of the one tree index, so the node this moves the note
      // onto is a node the tree still has (D-1). The alert is unchanged.
      const newParentId = treeStore.moveTargetNode?.data.id;

      if (!newParentId) {
        alert('Please select a node on which to move !');
        return;
      }

      console.log('Moving currentNote id = ' + currentNote.id + ' parent Id = ' + currentNote.parentNotenodeId);
      console.log(' --> to moveNoteNodeSelected = ' + newParentId);

      // Not a request: dialog text, as in `confirmNoteRename` above.
      const url = '/api/notes/' + currentNote.id + '/move/' + newParentId;

      NoteService.moveNote(currentNote.id, newParentId)
        .then(function (response) {
          console.log('Move success:', response);

          moveNoteDialogVisible.value = false;

          if (response !== null && response !== undefined) {
            // update local state
            const note = notesStore.findRow(currentNote.id);

            if (note) {
              note.parentNotenodeId = newParentId;

              if (note.id !== null) {
                // Select the parentNode in the UI and the moved note
                findAndSelectNode(newParentId, note.id);
              } else {
                console.error('note.id is null');
              }
            } else {
              console.error('After move - cannot find note in list to update...');
            }
          }
        })
        .catch(function (error) {
          moveNoteDialogVisible.value = false;

          console.error('Move error:', error);

          showNetworkError('URL was = ' + url + ' error = ' + error);
        })
        .finally(function () {
          // optional cleanup
        });
    }

    moveNoteDialogVisible.value = false;
  };

  const cancelMoveNote = () => {
    console.log('MoveNote canceled');
    moveNoteDialogVisible.value = false;
  };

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
    renameNoteDialogVisible,
    renameNoteInput,
    handleRenameNote,
    confirmNoteRename,
    cancelNoteRename,

    newNoteDialogVisible,
    newNoteInput,
    handleNewNote,
    confirmNewNote,
    cancelNewNote,

    deleteNoteDialogVisible,
    handleDeleteNote,
    confirmDeleteNote,
    cancelDeleteNote,

    moveNoteDialogVisible,
    handleMoveNote,
    confirmMoveNote,
    cancelMoveNote,
  };
}
