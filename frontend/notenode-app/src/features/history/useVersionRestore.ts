import { ref, type Ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';

/**
 * The browser half of the version restore (P5.4 row 8, 2026-10-30): one button on a saved-version row, one request,
 * and the three rules that decide when it is dark at `canRestoreSavedVersion`. A file of its own because the dialog's
 * other history files only read; this one writes. It decides nothing else: no counter of its own, no retry, no pager,
 * no copy of the history read, no store.
 *
 * WHAT THE BUTTON NAMES: the NOTE row's own `revision` (notes table), never a saved-version counter - `note_history`
 * carries no counter and row 8 answer 4 ruled that none be added. A restore is judged against the note's current
 * state exactly as a save is, so a note that moved since the dialog opened is refused 409 with the server's sentence.
 */

/** What this half needs from its host, one name per owner. */
export interface VersionRestoreDeps {
  /** The dialog's `selectedNote`: the ONE note a restore may write. Empty answers nothing, and the upstream guard
   *  already refuses it: `useHistory.ts`'s `showHistory` never opens this dialog empty or with more than one row. */
  selectedNote: Ref<Note[]>;
  /** The dialog's network-error opener, handed over untouched so a failure lands in the dialog the user is looking
   *  at, carrying the sentence the server wrote. */
  showNetworkError: (message: string) => void;
  /** Ask the panel to read ITS saved versions again, on the page it is already showing - only the panel knows which. */
  reloadHistory: () => void;
  /** Ask for the RESTORE RECORD again (item 28, ruling 4b; reader arrives with `./useRestoreRecord.ts`). Optional:
   *  the stale version list and the record are two reads at two addresses, and a caller with no record still drives
   *  this. Without the re-ask the window names the PREVIOUS restore. */
  refreshRestoreRecord?: () => void;
}

export interface VersionRestore {
  /** Whether this saved version may be brought back right now, read off the note the dialog describes. */
  canRestoreSavedVersion: (saved: NoteHistory) => boolean;
  /** The button's handler: one write, the answer adopted, the list read again. A refusal is reported. */
  restoreSavedVersion: (saved: NoteHistory) => Promise<void>;
  /** True while a restore is in flight - the third dark rule. */
  restoringSavedVersion: Ref<boolean>;
}

export function useVersionRestore(deps: VersionRestoreDeps): VersionRestore {
  const { selectedNote, showNetworkError, reloadHistory, refreshRestoreRecord } = deps;

  const restoringSavedVersion = ref(false);

  /** The note this dialog was opened for, or `undefined` when there is none. */
  const noteUnderDialog = (): Note | undefined => selectedNote.value?.[0];

  /** Rule 1 as the pair the write actually sets - title AND content - because a restore writes both and the server
   *  makes that pair its own 204 test (`NoteVersionRestoreService`: a differing title is still something to write). */
  const isTheTextTheRowAlreadyCarries = (note: Note, saved: NoteHistory): boolean =>
    note.title === saved.title && note.content === saved.content;

  /** THE THREE DARK RULES (row 8 ruling), and a dark button asking for nothing at all. 1. No button on text the note
   *  already carries: the server would answer 204 with no body, so the control is removed, not explained. 2. No button
   *  on a marked note: it already opens READ-ONLY, and un-marking is the `Restore` menu entry's job alone (item 22,
   *  ask 5; `active === false` is the whole test of "marked"). 3. One at a time: while a restore is in flight every
   *  button is dark, so one double click cannot ask the server for the same write twice. */
  const canRestoreSavedVersion = (saved: NoteHistory): boolean => {
    const note = noteUnderDialog();

    if (note === undefined) {
      return false;
    }

    if (restoringSavedVersion.value) {
      return false;
    }

    if (note.active === false) {
      return false;
    }

    return !isTheTextTheRowAlreadyCarries(note, saved);
  };

  /** The 200 answer, read only for the keys this feature writes back onto the row: a body that is not an object is not
   *  a restored note, and the caller treats it as "nothing was written" rather than guessing at a row. */
  const restoredRowOf = (answered: unknown): Note | undefined => {
    if (answered === null || answered === undefined || typeof answered !== 'object' || Array.isArray(answered)) {
      return undefined;
    }

    return answered as Note;
  };

  /** The write. The counter named is the note row's own and the saved version comes from the row the button sits on;
   *  nothing about the folder or the mark is asked (row 8 answer 5: a restore neither un-marks a row nor moves one). */
  const restoreSavedVersion = async (saved: NoteHistory): Promise<void> => {
    const note = noteUnderDialog();

    if (note === undefined) {
      // Nothing is restorable without a note under the dialog: no request, no error dialog. The warn follows the
      // log -> warn re-classification (REMAINS row 3 item 3, 2026-12-19) for attempts this path would otherwise leave
      // silent.
      console.warn('No note is open in the history dialog: nothing to restore, no request made.');
      return;
    }

    if (!canRestoreSavedVersion(saved)) {
      // A dark button is not a request: only the render/click race reaches it, answered by the refusal shown.
      console.warn('That saved version cannot be restored right now: no request made.');
      return;
    }

    const claimed = note.revision;

    restoringSavedVersion.value = true;

    try {
      const answered = await NoteService.restoreVersion(note.id, saved.id, claimed);
      const restored = restoredRowOf(answered);

      if (restored === undefined) {
        // 204, the only other success here: the text was already the row's, so nothing is patched or re-read - the
        // screen already agrees with the server.
        return;
      }

      // The row on screen becomes the row the server described, so the next write names the counter the ROW carries.
      // ADOPTED rather than re-read (item 27's ruled difference from a delete): a restore answers THE ROW IT JUST
      // WROTE - text, counter, `lastChangedBy`, `lastChangedAt` - while a delete answers a sentence and no row.
      note.title = restored.title;
      note.content = restored.content;
      note.revision = carriedRevision(restored, claimed);
      // Item 28, ruling 4: the row says WHO WROTE IT LAST (`adoptStamp`), while WHO BROUGHT AN OLD VERSION BACK stays
      // a separate record read beside this file by `./useRestoreRecord.ts` - the row's own stamp is overwritten by the
      // next ordinary save.
      adoptStamp(note, restored);

      // Out of date the moment a restore writes: the after_note_update trigger makes the restored text the newest
      // saved-version row, and the page on screen is asked for again rather than page 0.
      reloadHistory();
      // Item 28, ruling 4b: this write adds an entry to the restore record, which the History window reads from its
      // own address - re-asked, not appended by hand, since the event's identifier and moment are the server's.
      refreshRestoreRecord?.();
    } catch (error) {
      console.error('Error restoring a saved version:', error);

      // The refusal's words are the BACKEND'S, read out of `detail` by `../../api/revisionAdoption.ts` before this
      // file's fallback - the idiom every other failure half here follows.
      const spoken = refusalSentence(error);

      // KEYED (census #4 group G): that fallback is the dictionary key
      // dialog.networkError.versionRestoreFailedPrefix.copy, cut at `(id=`, the saved version's identifier and the
      // closing bracket supplied here.
      showNetworkError(spoken || msg('dialog.networkError.versionRestoreFailedPrefix.copy') + saved.id + ')');
    } finally {
      restoringSavedVersion.value = false;
    }
  };

  return { canRestoreSavedVersion, restoreSavedVersion, restoringSavedVersion };
}
