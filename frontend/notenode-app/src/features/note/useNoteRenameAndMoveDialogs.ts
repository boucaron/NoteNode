import { ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import { adoptStamp, carriedRevision, carriedStamp, refusalSentence } from '../../api/revisionAdoption';
import type { Note } from '../../models/Note';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import { noteActionIsBlocked } from '../trash/deletedSelection';
import type { NoteEditorPort } from './noteEditorPort';
import type { UnsavedChangesGuard } from './useUnsavedChangesGuard';
import { msg } from '../../i18n/messages';

/**
 * P4.5b (**D23**, docs/P4-PLAN.md §B): the half of `useNoteDialogs` that EDITS the note row the table already
 * has — the Rename and the Move dialog. Split when `useNoteDialogs.ts` reached 393 lines, past the <= 250
 * budget: **D23** answered SPLIT, not an exception accepted by name (as **D22** did for `treeOps.ts`). The
 * halves are chosen by what they do to the row: this half patches a row that exists (`notesStore.patchRow`;
 * the move also writes `parentNotenodeId` and calls `findAndSelectNode`, which re-opens the moved note through
 * the row path); the half that ADDS or REMOVES a row is `./useNoteNewAndDeleteDialogs.ts`; `./useNoteDialogs.ts`
 * stays the one entry point `Browse.vue` calls. The bodies are `P4.5`'s, moved as they were; the two deviations
 * P4.5 named (the three writes on `NoteService`'s shared client, each handler reading its note once through the
 * editor port) are written out in `./useNoteDialogs.ts`. `confirmMoveNote` is the exception to the editor-port
 * rule — its original check was on `currentNote` alone — so it reads `editor.currentNote.value` and nothing else.
 *
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving, docs/P4-PLAN.md §C — the tests assert the quirk,
 * not the wish): the rename patches the row with the **editor** baseline, not the stored one (a rename can
 * precede a save); a rename whose row is gone logs it and invents nothing; the Move opener is the only one in
 * the note area that runs inside the shared guard (Cancel therefore means the dialog never opened);
 * `confirmMoveNote` checks the NOTE only and never the editor; a Move with no node picked alerts and its dialog
 * still closes, because the close is the tail of the handler.
 *
 * `NoteRenameAndMoveDeps` repeats the shape of `NoteDialogDeps` instead of importing it, so the arrows run one
 * way and each half can be read, typed and tested on its own. The guard is here because `handleMoveNote` is the
 * guarded opener; the New / Delete half takes none, the proof that creating or deleting a note is never
 * discarded by an unsaved-changes dialog.
 */

export interface NoteRenameAndMoveDeps {
  /** `useUnsavedChangesGuard()`'s `guard` — `handleMoveNote` raised this dialog by hand until now. */
  guard: UnsavedChangesGuard;
  /** The tree: the Move dialog's picked node (`moveTargetNode`), asked of the store rather than held here —
   *  that is what closed **D-1** (`P4.4`). */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The notes table's rows and selection (`P4.4`). Row writes stay here because this is where the request
   *  that answers them is awaited; the store itself keeps no requests. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** Everything the handlers need from the editor: `src/features/note/noteEditorPort.ts`. */
  editor: NoteEditorPort;
  /** `Browse.vue`'s helper: load a node's notes, then open one of its notes through the row path; used by the
   *  move path (`P4.7`'s history and attachment jumps use the same two steps). */
  findAndSelectNode: (nodeKey: string, noteKey: string) => void | Promise<void>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `showNetworkError(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNoteRenameAndMoveDialogs(deps: NoteRenameAndMoveDeps) {
  const { guard, treeStore, notesStore, editor, findAndSelectNode, showNetworkError } = deps;

  const renameNoteDialogVisible = ref(false);
  const renameNoteInput = ref('');

  const moveNoteDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * Rename note
   * ------------------------------------------------------------------ */

  const handleRenameNote = () => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 12 debug console.log lines removed here; 0 behavior moved beyond the printing.

    // ASK 29 (2026-10-28): the `Rename` entry is dark over a deleted note, and this handler refuses on the same
    // one account because its own tooltip advertises two openers a menu cannot grey out - `Alt+R` / `Cmd+R` and
    // `F2`, both wired in `src/features/navigation/useShortcuts.ts`.
    if (noteActionIsBlocked(notesStore.selected[0], editor.currentNote.value)) {
      return;
    }

    const note = editor.openNote();

    if (note) {
      // Set the rename input to the current title and show the rename dialog
      renameNoteInput.value = note.title;
      renameNoteDialogVisible.value = true;
    }
  };

  const confirmNoteRename = (newTitle: string) => {
    renameNoteInput.value = newTitle;

    if (!renameNoteInput.value.trim()) {
      alert(msg('alert.titleEmpty.copy'));
      renameNoteDialogVisible.value = false;
      return;
    }

    const note = editor.openNote();

    if (note) {
      // Not a request: this is the text of the network-error dialog. The request is `NoteService.renameNote`
      // below, on the shared client, which writes the same path without the prefix (G44).
      const url = '/api/notes/' + note.id + '/rename'; // /notes/{noteId}/rename

      NoteService.renameNote(note.id, renameNoteInput.value, note.revision)
        .then(function (response) {
          // handle success
          renameNoteDialogVisible.value = false;
          if (response !== null && response !== undefined) {
            const patched: Note = {
              id: note.id,
              title: renameNoteInput.value,
              content: editor.contentBaseline.value, // we can rename before saving
              createDate: note.createDate,
              // Same shape as `savePayloadFor` (cluster 4): under exactOptionalPropertyTypes an explicit
              // `undefined` and a missing key are two shapes; the key keeps its position, a parentless row has none.
              ...(note.parentNotenodeId === undefined ? {} : { parentNotenodeId: note.parentNotenodeId }),
              active: note.active,
              // P5.7 (docs/P5-PLAN.md section 6 row 5): the row must carry the counter the ANSWER carries - a row
              // left holding the counter this request named would be refused by its own next save, on either table.
              revision: carriedRevision(response, note.revision),
              // Item 28 (2026-10-30, the owner's "3 (a)"): the answer's WHO and WHEN, adopted beside the counter.
              // Held value is `note` itself - the row the table renders - so an answer that named nothing cannot
              // turn a known author into "nobody", and an answering rename lands on the row being read.
              ...carriedStamp(response, note),
            };

            if (!notesStore.patchRow(note.id, patched)) {
              console.error('After save - cannot find the row in the list to update...');
            }

            // The editor's own row is what the next save reads (`editor.openNote()`), so it takes the same number.
            if (editor.currentNote.value === note) {
              editor.currentNote.value = patched;
            }
          }
        })
        .catch(function (error) {
          renameNoteDialogVisible.value = false;
          // handle error
          console.error('Error ' + error);
          // P5.7 (the owner's "a network error but not the message", 2026-10-30): a refusal is not a network
          // failure - the application says why in the body (`detail`, in the one `application/problem+json`
          // shape, the ruling of 2026-10-25), and the URL text below is only the fallback for a real network
          // failure. KEYED 2026-11-07 (`R8.3` group D's leftover): the fallback is the pair
          // `dialog.networkError.urlStart.copy` + the address + `dialog.networkError.errorWord.copy` + the error.
          showNetworkError(
            refusalSentence(error) ||
              msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error,
          );
        })
        .finally(function () {
          // always executed
        });
    }
  };

  const cancelNoteRename = () => {
    renameNoteDialogVisible.value = false;
  };

  /* ------------------------------------------------------------------ *
   * Move note
   * ------------------------------------------------------------------ */

  const handleMoveNote = () => {
    // P4.4: the picked node lives on the tree store now, so it is cleared here - one place - instead of a
    // dialog-local collection that kept whatever the last move had picked. The dialog opens with nothing selected.
    treeStore.selectMoveTarget(null);

    // P4.5: the `Unsaved Changes / Discard` dialog this wrote out by hand is the shared guard. The action it
    // guards is unchanged: the Move dialog opens only when a note is on screen to move.
    guard(() => {
      if (editor.openNote()) {
        moveNoteDialogVisible.value = true;
      }
    });
  };

  /**
   * Did this answer describe a note that moved? The 200 half carries the row; the 204 half carries no body at
   * all, and a body that is not an object is not a row. "Nothing was written" is read off the ANSWER rather than
   * guessed from a missing field, the same reading `../features/history/useVersionRestore.ts` and
   * `../features/move/useMoveFolderDialog.ts` give their own 204s.
   */
  const movedNoteWasWritten = (answered: unknown): boolean =>
    answered !== null && answered !== undefined && typeof answered === 'object' && !Array.isArray(answered);

  const confirmMoveNote = () => {
    const currentNote = editor.currentNote.value;

    if (currentNote !== null && currentNote !== undefined) {
      // `treeStore.moveTargetNode` is a node read out of the one tree index, so the node this moves the note
      // onto is a node the tree still has (D-1). The alert is unchanged.
      const newParentId = treeStore.moveTargetNode?.data.id;

      if (!newParentId) {
        alert(msg('alert.moveNoteTargetMissing.copy'));
        return;
      }

      // Not a request: dialog text, as in `confirmNoteRename` above.
      const url = '/api/notes/' + currentNote.id + '/move/' + newParentId;

      NoteService.moveNote(currentNote.id, newParentId, currentNote.revision)
        .then(function (response) {
          // THE NOTHING-WRITTEN ANSWER (the owner's "Yes same job", 2026-10-31; item 26's answer (b), first given
          // to the FOLDER move on 2026-10-30): the 204 half carries no body, so NOTHING is adopted - no counter,
          // no stamp, no re-hang in the list, no `findAndSelectNode` - and the dialog closes at the tail all the same.
          if (!movedNoteWasWritten(response)) {
            return;
          }

          moveNoteDialogVisible.value = false;

          if (response !== null && response !== undefined) {
            // update local state
            const note = notesStore.findRow(currentNote.id);

            if (note) {
              note.parentNotenodeId = newParentId;
              // P5.7: the move is a guarded write on the note row, so the row carries the counter the answer
              // carries - otherwise the note just moved cannot be saved, renamed or deleted without a refusal.
              note.revision = carriedRevision(response, currentNote.revision);
              // Item 28 (2026-10-30): the move stamps who moved it (both tables' rule), and the list row is the
              // object the table renders, so the stamp is written onto it in place.
              adoptStamp(note, response);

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

          // KEYED 2026-11-07 (`R8.3` group D's leftover): the move's fallback, same pair as the rename above.
          showNetworkError(
            refusalSentence(error) ||
              msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error,
          );
        })
        .finally(function () {
          // optional cleanup
        });
    }

    moveNoteDialogVisible.value = false;
  };

  const cancelMoveNote = () => {
    moveNoteDialogVisible.value = false;
  };

  return {
    renameNoteDialogVisible,
    renameNoteInput,
    handleRenameNote,
    confirmNoteRename,
    cancelNoteRename,

    moveNoteDialogVisible,
    handleMoveNote,
    confirmMoveNote,
    cancelMoveNote,
  };
}
