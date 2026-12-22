import { computed, ref } from 'vue';

import { NoteRestoreHistoryService } from '../../api/endpoints/noteRestoreHistoryService';
import { refusalSentence } from '../../api/revisionAdoption';
import { msg } from '../../i18n/messages';
import { changedLine } from '../changeAttribution/changeLabels';
import type { NoteRestoreEvent } from '../../models/NodeHistory';

/**
 * The saved-version list says WHAT states exist and when each was saved, and nothing in it says WHO brought one
 * back: its rows are written by postgres triggers, which never see an HTTP caller. Ruling 4 (2026-10-30, answer
 * "4b"): the two facts stay visibly different. This file asks the one address that can answer the who:
 * `GET /notesVersionRestores/{noteId}` (`backend/.../controller/NoteRestoreHistoryController`).
 *
 * A file of its own, not grown inside `./useHistoryPanel.ts`: that file owns the saved-version page and its pager,
 * and this is a second read with a different subject (events, not states) - one composable answering two paged
 * addresses would mix two totals. The split `./useVersionRestore.ts` already made for the write half of this
 * feature is the precedent. The URL is spelled nowhere here: it lives in
 * `../../api/endpoints/noteRestoreHistoryService.ts`, the only place this feature names it (D16 / G44; the
 * `src/api/client.test.ts` sweep rejects a proxy prefix outside `src/api`).
 *
 * Pinned: ONE page, asked once per history load - page 0, the shipped size 50. The count the dialog prints is the
 * answer's own `totalElements`, never a client-side length. More than 50 restore events is not paged today (ruling
 * 4 asked only for the line naming the last one); `restoreTotal` is exposed so a later ruling can page it.
 *
 * Pinned: a failure KEEPS whatever was last read - a failed read is not an answer of "nobody has ever brought a
 * version back", and printing that out of a network problem would be a claim about the data. The backend's
 * sentence wins first (`refusalSentence` reads `detail` from this application's one error shape); the file's copy
 * answers only when the answer carried no body at all.
 */
export interface RestoreRecordDeps {
  /** `useHistoryPanel`'s network-error pair, handed over rather than duplicated (D26 rule 2: the dialog's owner owns it). */
  showNetworkError: (message?: string) => void;
}

export function useRestoreRecord(deps: RestoreRecordDeps) {
  const { showNetworkError } = deps;

  /** The events page 0 answered, newest first. Empty only because the ANSWER was empty - a failure leaves this alone. */
  const restoreEvents = ref<NoteRestoreEvent[]>([]);
  const restoreTotal = ref(0);
  const restoreRecordLoaded = ref(false);
  const loadingRestoreRecord = ref(false);

  /** The newest event of the note on screen, or `null` when the answer carried none. */
  const latestRestoreEvent = computed(() => restoreEvents.value[0] ?? null);

  /**
   * What the History window prints beside its heading: the name and the moment, in the words the whole application
   * uses for them (`../changeAttribution/changeLabels.ts`: `nobody` for no name, `never` for no moment), so the note
   * list, the folder row's hover text, the `Properties` dialog and this line cannot drift into three spellings.
   *
   * Pinned (2026-10-22 browser pass): printed in the open, no hover. That pass rejected the tooltip family twice
   * ("the dialog is shrinking and growing very quickly", "This is worse actually") and the plain hover attribute
   * ("It does not work"); what it left committed is the value printed in the cell, to the second.
   */
  const restoreRecordLine = computed(() =>
    latestRestoreEvent.value === null
      ? `${changedLine({})}`
      : changedLine({
          lastChangedBy: latestRestoreEvent.value.restoredBy,
          lastChangedAt: latestRestoreEvent.value.restoredAt,
        }),
  );

  /**
   * Ask for the events of the note the dialog was opened for. `null` (a row with no identifier) asks nothing: the
   * shipped guard upstream (`./useHistory.ts`'s `showHistory`) already refuses to open this dialog for such a row.
   */
  const loadRestoreRecord = async (noteId: string | null): Promise<void> => {
    if (noteId === null || noteId === '') {
      return;
    }

    loadingRestoreRecord.value = true;

    try {
      const page = await NoteRestoreHistoryService.getRestoresOfNote(noteId);

      restoreEvents.value = page.content;
      restoreTotal.value = page.totalElements;
      restoreRecordLoaded.value = true;
    } catch (error) {
      console.error('Could not read the version-restore record of this note:', error);

      const spoken = refusalSentence(error);
      // KEYED 2026-11-07 (census #4 group G, the owner's "Finish all the sentences remaining"): the fallback is the
      // row `dialog.networkError.restoreRecordReadFailedPrefix.copy`, cut at the identifier - the row ends at
      // `(note id=` and this file supplies the note id and the closing bracket. The server's own sentence still
      // wins first, and it is the BACKEND's English (STAGE E), not this file's.
      showNetworkError(spoken || msg('dialog.networkError.restoreRecordReadFailedPrefix.copy') + noteId + ')');
    } finally {
      loadingRestoreRecord.value = false;
    }
  };

  /**
   * A write just happened, so the record this line reads is out of date: the caller re-asks rather than inserting the
   * event by hand - its identifier and moment are the SERVER's, and a client-written copy would keep a second account
   * of a fact the record already owns.
   */
  const refreshRestoreRecord = (noteId: string | null): Promise<void> => loadRestoreRecord(noteId);

  return {
    restoreEvents,
    restoreTotal,
    restoreRecordLoaded,
    loadingRestoreRecord,
    latestRestoreEvent,
    restoreRecordLine,
    loadRestoreRecord,
    refreshRestoreRecord,
  };
}
