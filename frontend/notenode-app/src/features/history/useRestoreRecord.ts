import { computed, ref } from 'vue';

import { NoteRestoreHistoryService } from '../../api/endpoints/noteRestoreHistoryService';
import { refusalSentence } from '../../api/revisionAdoption';
import { msg } from '../../i18n/messages';
import { changedLine } from '../changeAttribution/changeLabels';
import type { NoteRestoreEvent } from '../../models/NodeHistory';

/**
 * THE ONE LINE THE HISTORY WINDOW OWES YOUR RULING 4 (2026-10-30, "the two facts stay visibly different", answered
 * "4b"): the note's saved-version list says WHAT states exist and when each was saved, and nothing in it says WHO
 * brought one back - those rows are written by six postgres triggers, which never see an HTTP caller. This file asks
 * the one address that can answer the who: `GET /notesVersionRestores/{noteId}`
 * (`backend/.../controller/NoteRestoreHistoryController`).
 *
 * WHY A FILE OF ITS OWN. `./useHistoryPanel.ts` owns the saved-version page and its pager, and this is a second read
 * with a different subject - the events, not the states. Keeping them in one file would make one composable answer two
 * paged addresses and mix two totals, and it is the split this phase already used for the write half of this same
 * feature (`./useVersionRestore.ts`, opened one day earlier for the same reason). No URL is spelled here either: the
 * address lives in `../../api/endpoints/noteRestoreHistoryService.ts`, which is the only place this feature names it
 * (decision D16 / G44, and the sweep `src/api/client.test.ts` runs over the files outside `src/api` that spell the
 * proxy prefix).
 *
 * ONE PAGE, ASKED ONCE PER HISTORY LOAD: page 0, the shipped size 50. The dialog prints the NEWEST event and how many
 * events exist, and the count is the answer's own `totalElements` rather than a length a client could mis-read. A note
 * with more than 50 restore events is not shown page by page today - what the ruling asked for is the line naming the
 * last one, and asking for more than that would be this file inventing a UI nobody asked for. `totalEvents` is exposed
 * so the number is on the record and a later ruling can page it.
 *
 * WHAT A FAILURE DOES, and it is the shipped idiom, not a new one: the backend's own sentence first
 * (`refusalSentence` reads `detail` from this application's one error shape), the file's copy only when the answer
 * carried no body at all, and the line KEEPS whatever it last read. A read that failed is not a read that answered
 * "nobody has ever brought a version back", and printing that from a failure would be this file making a claim about
 * the data out of a network problem.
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
   * What the History window prints beside its heading: the name and the moment, in the words the whole application uses
   * for them (`../changeAttribution/changeLabels.ts` - `nobody` for no name, `never` for no moment), so the note list,
   * the folder row's hover text, the `Properties` dialog and this line cannot drift into three spellings.
   *
   * IT IS PRINTED IN THE OPEN AND NOT IN A TOOLTIP, and that is a measurement rather than a preference: the History
   * dialog's tooltip family was rejected twice by the browser pass of 2026-10-22 - "the dialog is shrinking and growing
   * very quickly when the tooltip is selected", then "there is a scroll that is shown on the right of the dialog nearly
   * on the outside", then "This is worse actually, so we will have to revert back" - and the plain hover attribute was
   * rejected by the same pass ("It does not work"). What that pass left committed is the value printed in the cell, to
   * the second, with no hover at all.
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
   * Ask for the events of the note the dialog was opened for. `null` (a row with no identifier) asks nothing: there is
   * no address to ask about a row that has no id, and the shipped guard upstream (`./useHistory.ts`'s `showHistory`)
   * already refuses to open this dialog for such a row.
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
      // KEYED 2026-11-07 (the owner's "Finish all the sentences remaining", census #4's group G): the fallback this catch
      // supplies is the row `dialog.networkError.restoreRecordReadFailedPrefix.copy`, cut at the identifier -- the row ends
      // at `(note id=` and this file supplies the note identifier and the closing bracket. The server's own sentence still
      // wins first, exactly as before, and that sentence is the BACKEND's English (STAGE E), not this file's.
      showNetworkError(spoken || msg('dialog.networkError.restoreRecordReadFailedPrefix.copy') + noteId + ')');
    } finally {
      loadingRestoreRecord.value = false;
    }
  };

  /**
   * A write just happened, so the record this line reads is out of date. The caller re-asks rather than inserting the
   * event it just caused by hand: the event has an identifier and a moment the SERVER chose, and a client that wrote one
   * locally would be keeping a second account of a fact the record already owns.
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
