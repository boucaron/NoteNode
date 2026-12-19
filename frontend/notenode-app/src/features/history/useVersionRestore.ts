import { ref, type Ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';

/**
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8 - "bring back a saved version of a note, and record who
 * changed it"): the browser half of the version restore. One button on a saved-version row, one request, and the three
 * rules about when that button is dark - all three yours.
 *
 * WHY A FILE OF ITS OWN INSIDE THE HISTORY FEATURE. The History dialog has only ever READ: `./useHistoryPanel.ts` owns
 * its rows, its page and its network-error pair, and `./useHistoryPreview.ts` owns the preview editor. Neither of them
 * owns a WRITE, and this feature had never made one. Splitting a new concern with its own rules into a file of its own is
 * the idiom this phase uses (`../table/useServerPage.ts`, `../trash/`, `../attachments/useAttachments.ts`), and
 * `./useHistoryPanel.ts` is already at 256 lines against the 250-line aim your ruling of 2026-10-30 sets.
 *
 * THE THREE RULES THAT DECIDE WHEN THE BUTTON IS DARK, your word "accepted" of 2026-10-30, each one following a ruling
 * this application already holds:
 *  1. **No button on the text the note already carries.** Bringing back the words the row is wearing now writes nothing,
 *     and the server answers that as 204 with no body - the answer the recycle-bin restore has given for a row that is
 *     already active since 2026-10-27. A button that can only ever answer "nothing happened" is the kind of control this
 *     phase removes rather than explains.
 *  2. **No button on a marked note.** A marked note already opens READ-ONLY (the correctness round of 2026-10-27) and a
 *     version restore is a write. Un-marking is the `Restore` menu entry's job and its alone; bringing text back is this
 *     button's job and its alone - one control, one meaning, the same rule row 7 spelled as "a note delete touches
 *     neither the link nor the file".
 *  3. **One at a time.** While a restore is in flight the buttons are dark, so one double click cannot ask the server for
 *     the same write twice.
 *
 * WHAT THE BUTTON NAMES, the load-bearing part of this file. The counter a version restore names is the counter of the
 * NOTE the dialog was opened for (`Note.revision`, the row in the notes table) - not a number belonging to the saved
 * version, which has none: `note_history` carries no counter, and your answer 4 of this row's seven opening questions
 * (the one you asked back) ruled no new one. A restore is therefore judged against the note's current state exactly as a
 * save is. If the note moved since this dialog was opened, the restore is refused 409 with the server's own sentence -
 * and that refusal is the piece working as ruled, not a defect: it is the same refusal two windows have earned from each
 * other since 2026-10-30.
 *
 * WHY THE ANSWER IS ADOPTED RATHER THAN THE ROW BEING READ AGAIN. The ruled answer for a marking delete (section 2
 * item 27, your word "b is the maintanable way to do it") was to READ THE ROW AGAIN, and this file does not do that -
 * the difference is what the two answers carry. A delete answers a sentence and no row, so its new counter is nowhere to
 * be read and the only honest way to get it is to ask again. A version restore answers THE ROW IT JUST WROTE: title, text,
 * the counter the row now carries, `lastChangedBy` and `lastChangedAt`. Adopting a number the answer itself carries is
 * what the six other write sites of this app already do (`../../api/revisionAdoption.ts`, and the `carriedRevision` call
 * below is that one rule, not a copy of it); inventing a re-read here would be two requests to discover a number this
 * response already names. WHAT IS PATCHED onto the row the table is showing used to be three keys - title, text, counter
 * - and the fourth and fifth were named as left out: `lastChangedBy` / `lastChangedAt` travelled in the answer and no
 * screen of this feature printed them. THAT SENTENCE IS NO LONGER TRUE (item 28, 2026-10-30, your word "3 (a)"): every
 * write of both tables stamps those two keys, this file adopts them through `adoptStamp` below, and the History window
 * prints a stamp. What is still NOT patched here is the restore RECORD itself - who brought an old version back is kept
 * in `note_restore`, is answered by `GET /notesVersionRestores/{noteId}` and is read beside this file by
 * `./useRestoreRecord.ts`, because the note row's own stamp is overwritten by the next ordinary save and cannot be made
 * to carry two facts at once (your ruling 4: the two stay visibly different).
 *
 * WHAT A REFUSAL SAYS, and whose words they are: the backend's, read out of `detail` by
 * `../../api/revisionAdoption.ts` BEFORE this file's own fallback - the idiom the six other failure halves of this app
 * were fixed to follow on your word of 2026-10-30. A refused version restore therefore reads "This note has been changed
 * by someone else since it was last seen: the version restore was refused.", and a failure with no body at all reads
 * exactly as it always did.
 *
 * WHAT THIS FILE DECIDES ABOUT NOTHING ELSE: no counter of its own, no retry, no pager, no copy of the history read, no
 * reach into a store. It asks for one write, patches the row the answer describes, and asks the panel to read its saved
 * versions again - because a restore writes a new newest row, so the list on screen is out of date the moment one
 * succeeds.
 */

/** What this half needs from its host, one name per owner. */
export interface VersionRestoreDeps {
  /** The dialog's `selectedNote` (`toRef` of it in `./HistoryDialog.vue`; the same array `./useHistoryPanel.ts` reads its
   *  rows from): the ONE note a version restore may write. Empty is the case the guard upstream already refuses -
   *  `../history/useHistory.ts`'s `showHistory` does not open this dialog with nothing selected, or with more than one
   *  row selected - and it is answered here by doing nothing at all. */
  selectedNote: Ref<Note[]>;
  /** The dialog's own network-error opener (`./useHistoryPanel.ts`'s `showNetworkError`), handed over untouched so a
   *  failure lands in the dialog the user is looking at, carrying the sentence the server wrote. */
  showNetworkError: (message: string) => void;
  /** Ask the panel to read ITS saved versions again, on the page it is already showing. Owned by the panel, which is the
   *  only place that knows which page is on screen. */
  reloadHistory: () => void;
  /**
   * Ask for the RESTORE RECORD again, added 2026-10-30 with `./useRestoreRecord.ts` (your word "4b"). Optional, and the
   * reason it is optional is the difference between the two reads this dialog now makes: the saved-version list is what
   * this file has always made stale by writing, and it is re-asked through `reloadHistory`; the record of who brought a
   * version back is a second read with its own address, and a caller that does not have one (`useVersionRestore.test.ts`
   * drives this file on its own) still drives it exactly as before. A write that succeeded and did not re-ask the record
   * would leave the History window naming the PREVIOUS restore as the last one.
   */
  refreshRestoreRecord?: () => void;
}

export interface VersionRestore {
  /** Whether this saved version may be brought back right now, read off the note the dialog describes. */
  canRestoreSavedVersion: (saved: NoteHistory) => boolean;
  /** The button's handler: one write, then the answer adopted, then the list read again. A refusal is reported. */
  restoreSavedVersion: (saved: NoteHistory) => Promise<void>;
  /** True while a restore is in flight - the third dark rule. */
  restoringSavedVersion: Ref<boolean>;
}

export function useVersionRestore(deps: VersionRestoreDeps): VersionRestore {
  const { selectedNote, showNetworkError, reloadHistory, refreshRestoreRecord } = deps;

  const restoringSavedVersion = ref(false);

  /** The note this dialog was opened for, or `undefined` when there is none. */
  const noteUnderDialog = (): Note | undefined => selectedNote.value?.[0];

  /**
   * Rule 1, spelled as the pair the write actually sets - title AND content - because a version restore writes both and
   * because the server makes the same pair its 204 test (`backend/.../service/NoteVersionRestoreService`'s own
   * judgement, and its test says why a differing title is still something to write). A saved state that matches both is
   * not a version to bring back; it is the note as it stands.
   */
  const isTheTextTheRowAlreadyCarries = (note: Note, saved: NoteHistory): boolean =>
    note.title === saved.title && note.content === saved.content;

  /** Rules 1, 2 and 3 in one reading. `active === false` is the whole test of "marked" in this application - your word
   *  of 2026-10-27 that closed item 22's ask 5 spelled it - and a marked row is not this button's to write. */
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

  /**
   * The answer this address answers 200 with, read only for the three keys this feature writes back onto the row. A body
   * that is not an object is not a restored note, and the caller treats it as "nothing was written" rather than guessing
   * at a row.
   */
  const restoredRowOf = (answered: unknown): Note | undefined => {
    if (answered === null || answered === undefined || typeof answered !== 'object' || Array.isArray(answered)) {
      return undefined;
    }

    return answered as Note;
  };

  /**
   * The write. The counter named is the note row's own; the saved version comes from the row the button sits on; nothing
   * about the folder or the mark is asked for, because the address takes neither (your answer 5: a version restore does
   * not un-mark a row and does not move one).
   */
  const restoreSavedVersion = async (saved: NoteHistory): Promise<void> => {
    const note = noteUnderDialog();

    if (note === undefined) {
      // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 1 debug console.log lines removed here and 2 re-classified log -> warn. Both re-classifications report a problem the path otherwise leaves silent; 0 other behavior moved.
      // log -> warn (REMAINS row 3 item 3, 2026-12-19): this reports a refusal or an invalid attempt the path
      // otherwise leaves silent; re-classified so the record survives the strip. 0 other behavior moved.
      console.warn('No note is open in the history dialog: nothing to restore, no request made.');
      return;
    }

    if (!canRestoreSavedVersion(saved)) {
      // A dark button is not a request. Reachable from a click only in the race where a row stopped being restorable
      // between the render and the click, and the answer to that race is the refusal the button already showed.
      // log -> warn (REMAINS row 3 item 3, 2026-12-19): this reports a refusal or an invalid attempt the path
      // otherwise leaves silent; re-classified so the record survives the strip. 0 other behavior moved.
      console.warn('That saved version cannot be restored right now: no request made.');
      return;
    }

    const claimed = note.revision;

    restoringSavedVersion.value = true;

    try {
      const answered = await NoteService.restoreVersion(note.id, saved.id, claimed);
      const restored = restoredRowOf(answered);

      if (restored === undefined) {
        // 204, the only other success this address answers: the saved version was already the text the row carries.
        // Nothing was written, so nothing is re-read and nothing is patched - the screen already agrees with the server,
        // and a request here would prove nothing.
        return;
      }

      // The row on screen becomes the row the server described, so the table shows the restored text and the next write
      // from this window names the counter the ROW carries instead of the one their restore made old.
      note.title = restored.title;
      note.content = restored.content;
      note.revision = carriedRevision(restored, claimed);
      // Item 28 (2026-10-30, your word "3 (a)") plus the ruling that the two facts stay DIFFERENT: the note row now says
      // who wrote it last (`adoptStamp`, from this very answer), and who brought an old saved version back is a separate
      // record, read beside this file by `./useRestoreRecord.ts` off `GET /notesVersionRestores/{noteId}`. Patching the
      // stamp here is what stops the row on screen going on claiming the author of some earlier write.
      adoptStamp(note, restored);

      // The saved-version list is out of date the moment a restore writes: the restored text is the newest row now,
      // written by the after_note_update trigger. The page on screen is asked for again, not page 0.
      reloadHistory();
      // Item 28 (2026-10-30, your word "4b"): the record of who brought a version back has a new newest entry the
      // moment this write lands, and the History window reads that record from its own address. Re-asked, not appended
      // by hand - the event's identifier and its moment are the server's to choose.
      refreshRestoreRecord?.();
    } catch (error) {
      console.error('Error restoring a saved version:', error);

      // The server's own sentence first - it is the one that says WHY - and this file's copy only when the answer
      // carried no body at all.
      const spoken = refusalSentence(error);

      // KEYED 2026-11-07 (the owner's "Finish all the sentences remaining", census #4's group G): the copy the comment
      // above names is the row `dialog.networkError.versionRestoreFailedPrefix.copy`, cut at `(id=` with the saved version's
      // identifier and the bracket supplied here.
      showNetworkError(spoken || msg('dialog.networkError.versionRestoreFailedPrefix.copy') + saved.id + ')');
    } finally {
      restoringSavedVersion.value = false;
    }
  };

  return { canRestoreSavedVersion, restoreSavedVersion, restoringSavedVersion };
}
