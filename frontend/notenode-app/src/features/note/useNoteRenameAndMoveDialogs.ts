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
 * P4.5b (decision **D23**, docs/P4-PLAN.md §B) — the half of `useNoteDialogs` that EDITS the note row the table
 * already has: the Rename note dialog and the Move note dialog. The cut follows the P4.4d shape again: the file
 * had grown to 393 lines, past the <= 250 budget for a non-test source file, and **D23** answered with SPLIT
 * rather than an exception accepted by name (the same answer **D22** gave for `treeOps.ts`). The halves are
 * chosen by what they do to the row, not by size: this half patches a row that already exists
 * (`notesStore.patchRow`, and for the move `note.parentNotenodeId` plus `findAndSelectNode`, which re-opens the
 * moved note through the row path). The half that ADDS or REMOVES a row and re-writes the editor is
 * `./useNoteNewAndDeleteDialogs.ts`. `./useNoteDialogs.ts` stays the one entry point `Browse.vue` calls.
 *
 * The bodies are `P4.5`'s, moved as they were — same `alert()` copy, same `console` lines, same empty-title
 * checks, same order of `notesStore` writes — and they carry their own `P4.4` / `P4.5` inline comments with
 * them. The two deviations `P4.5` named (the three note-write requests going onto `NoteService` on the shared
 * client, and each handler reading the note it acts on once through the editor port) are written out in full in
 * `./useNoteDialogs.ts`. `confirmMoveNote` is the exception to that editor-port rule — its original check was on
 * `currentNote` alone (no editor check), so it keeps reading `editor.currentNote.value` and nothing else — and it
 * lives here, so the exception is named where the handler is.
 *
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving, docs/P4-PLAN.md §C — the tests assert the quirk,
 * not the wish): the rename patches the row with the **editor** baseline, not the stored one ("we can rename
 * before saving"); a rename whose row is gone logs it and invents nothing; the Move opener is the only one in
 * the note area that runs inside the shared guard (and Cancel therefore means the dialog never opened);
 * `confirmMoveNote` checks the NOTE only and never the editor; a Move with no node picked alerts and its dialog
 * still closes, because the close is the tail of the handler.
 *
 * `NoteRenameAndMoveDeps` repeats the shape of `NoteDialogDeps` instead of importing it, so the arrows run one
 * way (composer to half) and each half can be read, typed and tested on its own. The guard is here because
 * `handleMoveNote` is the guarded opener; the New / Delete half does not take it at all, which is the proof that
 * creating or deleting a note is never discarded by an unsaved-changes dialog.
 */

export interface NoteRenameAndMoveDeps {
  /** `useUnsavedChangesGuard()`'s `guard` — `handleMoveNote` raised this dialog by hand until now. */
  guard: UnsavedChangesGuard;
  /** The tree: the Move dialog's picked node (`moveTargetNode`). It already lives in `treeStore` (`P4.4`), so
   *  the dialog asks the store rather than holding a copy — that is what closed **D-1**. */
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

export function useNoteRenameAndMoveDialogs(deps: NoteRenameAndMoveDeps) {
  const { guard, treeStore, notesStore, editor, findAndSelectNode, showNetworkError } = deps;

  const renameNoteDialogVisible = ref(false);
  const renameNoteInput = ref('');

  const moveNoteDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * Rename note
   * ------------------------------------------------------------------ */

  const handleRenameNote = () => {
    console.log('Rename action triggered!');

    /* ASK 29 (29a C, 29b A, 29d B): the `Rename` entry is dark over a deleted note, and this handler refuses on the
       same one account because its own tooltip advertises two openers a menu cannot grey out - `Alt+R` / `Cmd+R` and
       `F2`, both wired in `src/features/navigation/useShortcuts.ts`. */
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
    console.log('Rename confirmed:', renameNoteInput.value);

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
          console.log(response);
          console.log('Success');
          renameNoteDialogVisible.value = false;
          if (response !== null && response !== undefined) {
            const patched: Note = {
              id: note.id,
              title: renameNoteInput.value,
              content: editor.contentBaseline.value, // we can rename before saving
              createDate: note.createDate,
              // Same shape as `savePayloadFor` (cluster 4): `parentNotenodeId?: string` in src/models/Note.ts means an
              // explicit `undefined` and a missing key are two shapes under exactOptionalPropertyTypes. The key keeps
              // its position; a row with no parent now simply has no key.
              ...(note.parentNotenodeId === undefined ? {} : { parentNotenodeId: note.parentNotenodeId }),
              active: note.active,
              // P5.7 (docs/P5-PLAN.md section 6 row 5): the rename raised the row's counter, and the row this client
              // keeps has to carry the number the ANSWER carries. A row left holding the counter this request named
              // would be refused by its own next save, on either table.
              revision: carriedRevision(response, note.revision),
              // Item 28 (2026-10-30, your word "3 (a)"): and the same answer's WHO and WHEN, adopted beside the counter.
              // Held value is `note` itself - the row the table is rendering - so an answer that named nothing cannot turn
              // a known author into "nobody"; a rename that did answer lands on the row the reader is looking at.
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
          /* P5.7, the half this file had WRONG (your word 2026-10-30, "a network error but not the message"): a refusal is
             not a network failure, and this application says why in the body - `detail`, in the one
             `application/problem+json` shape (the ruling of 2026-10-25). The URL text below is now the fallback, so a real
             network failure still reads as it always did; `console.error` keeps the URL and the error either way. */
          // KEYED 2026-11-07 (`R8.3` group D's leftover, the owner's "Yes all of it"): this rename's fallback is the
          // pair `dialog.networkError.urlStart.copy` + the address + `dialog.networkError.errorWord.copy` + the error.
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

  /**
   * Did this answer describe a note that moved? The 200 half carries the row; the 204 half carries no body at all, and a
   * body that is not an object is not a row (`undefined`, an empty string, an array - none of them a row). "Nothing was
   * written" is read off the ANSWER rather than guessed from a missing field, the same reading
   * `../features/history/useVersionRestore.ts` gives `restoreVersion`'s 204 and `../features/move/useMoveFolderDialog.ts`
   * gives `moveFolder`'s.
   */
  const movedNoteWasWritten = (answered: unknown): boolean =>
    answered !== null && answered !== undefined && typeof answered === 'object' && !Array.isArray(answered);

  const confirmMoveNote = () => {
    console.log('ConfirmMoveNote triggered !');

    const currentNote = editor.currentNote.value;

    if (currentNote !== null && currentNote !== undefined) {
      // `treeStore.moveTargetNode` is a node read out of the one tree index, so the node this moves the note
      // onto is a node the tree still has (D-1). The alert is unchanged.
      const newParentId = treeStore.moveTargetNode?.data.id;

      if (!newParentId) {
        alert(msg('alert.moveNoteTargetMissing.copy'));
        return;
      }

      console.log('Moving currentNote id = ' + currentNote.id + ' parent Id = ' + currentNote.parentNotenodeId);
      console.log(' --> to moveNoteNodeSelected = ' + newParentId);

      // Not a request: dialog text, as in `confirmNoteRename` above.
      const url = '/api/notes/' + currentNote.id + '/move/' + newParentId;

      NoteService.moveNote(currentNote.id, newParentId, currentNote.revision)
        .then(function (response) {
          /* THE NOTHING-WRITTEN ANSWER (your word of 2026-10-31, "Yes same job": item 26's answer (b), which this
             application first gave to the FOLDER move on 2026-10-30). The 204 half carries no body, and a body that is not an object is
             not a row - the same reading `../features/history/useVersionRestore.ts` and `../features/move/useMoveFolderDialog.ts`
             give their own 204s. So NOTHING is adopted: no counter (nothing moved it), no stamp (nobody stamped it), the
             note is not re-hung in the list (it is where it already was) and `findAndSelectNode` is not asked (no tree
             re-read for a tree that already agrees with the server). The dialog closes at the tail all the same. */
          if (!movedNoteWasWritten(response)) {
            console.log('Nothing written: this note is already under the folder that was picked.');
            return;
          }

          console.log('Move success:', response);

          moveNoteDialogVisible.value = false;

          if (response !== null && response !== undefined) {
            // update local state
            const note = notesStore.findRow(currentNote.id);

            if (note) {
              note.parentNotenodeId = newParentId;
              // P5.7: the move is a guarded write on the note row, so the row this client keeps carries the counter the
              // answer carries - otherwise the note this app just moved cannot be saved, renamed or deleted without a
              // refusal about its own counter.
              note.revision = carriedRevision(response, currentNote.revision);
              // Item 28 (2026-10-30): the move is a write of the note row on both tables' rule - it stamps who moved it -
              // and the row in the list is the object the table renders, so the stamp is written onto it in place.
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

          // KEYED 2026-11-07 (`R8.3` group D's leftover, the owner's "Yes all of it"): the move's fallback, same pair as
          // the rename above -- and the reason this file asks the pair FOUR times: two sites, two rows each.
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
    console.log('MoveNote canceled');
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
