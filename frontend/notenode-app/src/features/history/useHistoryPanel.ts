import { computed, ref, type ComputedRef, type Ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { NoteService } from '../../api/endpoints/noteService';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';
import { historyPanelColumns } from './historyPanelColumns';
import { noteHistoryActiveLine } from './historyActiveWords';
import { useHistoryTableRoutes } from './useHistoryTableRoutes';
import type { HistoryPreview } from './useHistoryPreview';
import { useServerPage } from '../table/useServerPage';
import { useVersionRestore } from './useVersionRestore';
import { useRestoreRecord } from './useRestoreRecord';

/**
 * P4.7 (docs/P4-PLAN.md §E.1): the state and the request this dialog used to own in its own `setup()` —
 * the history rows, the one table column, the selection the preview renders from, the dialog's own
 * network-error pair, and the saved-version read. `./useHistoryPreview.ts` owns the preview editor this
 * file writes into; `HistoryDialog.vue` keeps its template, its props and — deliberately — the
 * `{ deep: true }` selection watcher that closed D-2. Nothing was redesigned: same order of writes, same
 * two timer delays (100 ms for the preview mount, 300 ms for the newest entry).
 *
 * **THE OPENING TICKS THE ROW IT SHOWS.** The opening always put the newest saved version's TEXT in the
 * preview but never made that row the table's selection — one version on the right, nothing ticked on the
 * left — and a tick left over from the note read before it stayed in this table until the new answer
 * arrived. Two writes close it: `loadHistory` clears the selection where it already clears the rows, and
 * the first element of the answer — the newest, the very row the 300 ms timer prints — becomes the
 * selection. `./useFolderHistoryPanel.ts` does the identical thing on the folder body. D-13 is untouched:
 * still ONE selection state, both click routes writing it, one tick; the opening now uses it too.
 *
 * **The one request change (the reason this step is the axios gate's last one).** The read is now
 * `NoteService.notesHistory(...)` on the shared `src/api/client.ts` (decision D16, G44):
 *  - the path is prefix-free in the service, because the client joins `baseURL: '/api'` — keeping the
 *    prefix would request `/api/api/notesHistory/…`, the trap `client.test.ts` documents and composes;
 *  - the service unwraps the envelope (`res.data || []`), so the handler reads the array directly
 *    instead of `response.data` — the same pair `P4.5` recorded for the note writes;
 *  - the dialog TEXT below keeps the `/api` prefix because it is the sentence the user reads, and `url`
 *    is that text, not a request (G27/G44). `client.test.ts` counts it as a non-request literal, and
 *    the two halves of the sentence are dictionary rows (`dialog.networkError.*`).
 *
 * **What is NOT changed** (pinned as shipped, the repo's rule for a move): the read of
 * `selectedNote.value[0].id` is unguarded here because the guard is upstream — `./useHistory.ts`'s
 * `showHistory` never opens the dialog on an empty or multi selection (`docs/baseline/smoke-ui.md` step 12).
 */
export interface HistoryPanelDeps {
  /** The dialog's `selectedNote` prop (`toRef` of it in `HistoryDialog.vue`): the ONE row whose history
   *  is listed, handed straight from `storeToRefs(notesStore)` by `Browse.vue`. */
  selectedNote: Ref<Note[]>;
  /** The preview editor (`./useHistoryPreview.ts`): built after the dialog is up, written to on every pick. */
  preview: HistoryPreview;
}

export function useHistoryPanel(deps: HistoryPanelDeps) {
  const { selectedNote, preview } = deps;

  /* THE COLUMN LIST moved VERBATIM to ./historyPanelColumns.ts (P6 row 5, ASK 24 "(b)": this file read
     370 lines against D20's 250-line budget). The state stays here: this file owns the rows. */
  /* RE-POINTED at P8 row `R8.3`: `ref` became `computed`, because the list it holds is now ASKED from
     the dictionary at build time, and a header a language press cannot rebuild is a header that is not
     translated — the same reason `useMenu.ts`'s model became a `computed`. The block above names the
     `ref` this line replaced. */
  const noteHistoryColumns = computed<QTableColumn[]>(() => historyPanelColumns());

  /** `HistoryDialog`'s `selectedHistoryEntry` — the ONE selection state of the history table
   *  (`selection="single"`, `row-key="id"`, and since D-13 bound as `:selected` + `@update:selected`).
   *  The dialog's `{ deep: true }` watcher watches THIS ref, and since D-13 it is also the single place
   *  both click routes write. */
  const selectedHistoryEntry = ref<NoteHistory[]>([]); // Object to store selected note history key
  const historyEntries = ref<NoteHistory[]>([]);

  /* P5.10 (server-driven pagination): the count of this note's saved states and which page of them is on
   *  screen, held by the one helper the three paged tables of this app share (`./useServerPage.ts`). */
  const tablePage = useServerPage();

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  /** WHICH MOMENT THE WORD THIS TABLE'S ACTIVE COLUMN PRINTS SPEAKS ABOUT, spelled out for the dialog
   *  to read: the note twin of `./useFolderHistoryPanel.ts`'s `rowText` line. A history row is not a row
   *  that exists now, so a bare `Active: true` beside a saved version reads as a claim about the present,
   *  which ASK 1's ruling forbids: the flag is the subject's state AT THE MOMENT the trigger wrote that
   *  row. The row it speaks about is the one the dialog ticks - the newest when nothing has been picked
   *  - and an answer with no rows says THAT rather than printing nothing, the honesty the folder pane
   *  keeps with 'This folder has no saved state to read.' */
  const selectedHistoryActiveLine: ComputedRef<string> = computed(() => {
    const picked = selectedHistoryEntry.value[selectedHistoryEntry.value.length - 1];
    const row = picked ?? historyEntries.value[0];

    if (row === undefined) {
      return msg('history.note.none.copy');
    }

    return noteHistoryActiveLine(row.active);
  });

  // NETWORK ERROR
  const showNetworkErrorDialog = (msg?: string) => {
    if (msg) networkErrorDialogMessage.value = msg;
    networkErrorDialogVisible.value = true;
  };

  /* THE SECOND READ THIS DIALOG MAKES (item 28): who last brought a saved version of this note back, and
     when. It is its own file (`./useRestoreRecord.ts`) with its own address
     (`../../api/endpoints/noteRestoreHistoryService.ts`) — a different subject from the rows above: the
     saved states versus the act of bringing one back. Declared before `loadHistory`: that asks for it. */
  const { latestRestoreEvent, restoreRecordLine, restoreTotal, loadRestoreRecord } = useRestoreRecord({
    showNetworkError: showNetworkErrorDialog,
  });

  /**
   * `HistoryDialog`'s `showHistory()`, renamed here to `loadHistory()` because `./useHistory.ts` owns the
   * other `showHistory` — the one that decides whether the dialog may open at all. Same body, same two
   * timers: the preview is mounted 100 ms after the request starts (Vditor needs its container to exist)
   * and the newest entry is put in the preview 300 ms later, which is the reading the user sees.
   */
  const loadHistory = (pageNumber = 0) => {
    const row = selectedNote.value[0];

    if (!row) {
      // No row: nothing to load, no request, no error dialog. Under noUncheckedIndexedAccess
      // `selectedNote.value[0]` is `Note | undefined`, and the refusal that keeps `row` unset lives upstream
      // — `./useHistory.ts`'s `showHistory` (D-5, docs/baseline/smoke-ui.md step 12).
      return;
    }

    // REMAINS row 3 item 3: 4 debug console.log lines removed here, 0 behavior moved beyond the printing.
    historyEntries.value = [];
    // P5.10: the count leaves with the rows, so a pager never draws pages for a list this table dropped.
    tablePage.clear();
    // The rows and the tick leave together: a tick from the note read before would otherwise sit in this
    // table — and in the preview, through the dialog's own selection watcher — until this answer landed,
    // and an answer with no rows at all would leave it pointing at another note's saved version.
    selectedHistoryEntry.value = [];

    // Item 28: the OTHER read this dialog makes, asked in the same breath as the saved versions. The
    // saved-version rows carry no author (six postgres triggers write them and a trigger never sees an
    // HTTP caller), so the line naming who last brought one back can only come from `note_restore` —
    // asked here so the two reads start together, and `void` because `loadHistory` answers nothing.
    void loadRestoreRecord(row.id);

    // Not a request: the text of the network-error dialog (`client.test.ts` counts it as the one
    // non-request URL in this feature). The request itself is `/notesHistory/{id}` on the shared client.
    const url = '/api/notesHistory/' + row.id;

    NoteService.notesHistory(row.id, pageNumber, TABLE_PAGE_SIZE)
      .then(function (response) {
        // handle success
        if (response !== null && response !== undefined) {
          // `NoteService.notesHistory` answers a PAGE (P5.10): rows `response.content`, the pager's count
          // `response.totalElements`. An id with no history answers an empty page — data, not a failure.
          historyEntries.value = response.content;
          tablePage.loaded(pageNumber, response.totalElements);

          // The first row OF THIS PAGE is what is selected and printed: for page 0 that is the newest
          // saved state, the one the shipped 300 ms timer shows.
          const lastEntry = historyEntries.value.length > 0 ? historyEntries.value[0] : undefined;
          if (lastEntry !== undefined) {
            // The row whose text the timer below prints is ALSO the tick, written here rather than inside
            // the timer because the selection is Quasar's own state and needs no mounted editor. The
            // shipped preview write keeps its delays (100 ms mount, 300 ms content), and `setPreviewContent`
            // is a no-op until the editor exists, so nothing about what the user sees first moves.
            selectedHistoryEntry.value = [lastEntry];

            setTimeout(() => {
              if (lastEntry) {
                preview.setPreviewContent(lastEntry.content);
                preview.updateDarkMode();
              }
            }, 300);
          }
        }
      })
      .catch(function (error) {
        // handle error
        console.error('Error ' + error);
        // KEYED at `R8.3` (group D's leftover): the dialog text is a pair of dictionary rows now —
        // `dialog.networkError.urlStart.copy`, the address, `dialog.networkError.errorWord.copy`, then
        // the error. The sentence the user reads is unchanged; only its spelling moved.
        networkErrorDialogMessage.value =
          msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error;
        showNetworkErrorDialog();
      })
      .finally(function () {
        // always executed
      });

    setTimeout(function () {
      // Re-initialize VDitor after the dialog is shown
      preview.mountHistoryPreview();
    }, 100);
  };

  /* ------------------------------------------------------------------ *
   * P5.4 row 8: THE WRITE THIS FEATURE NEVER USED TO MAKE. Built here because this file owns the three
   * things a version restore needs and no one else owns them — the note the dialog was opened for, the
   * dialog's own network-error pair, and which page of saved versions is on screen. WHEN the button is
   * dark, what the request names and what the answer is adopted into are in `./useVersionRestore.ts`,
   * and nothing is decided here.
   *
   * `reloadHistory` re-asks the page already showing (`tablePage.page` is `useServerPage`'s own 0-based
   * number): a restore writes a new newest saved row, so the list on screen is out of date the moment
   * one succeeds, and jumping back to page 0 would lose the user's place. */
  const { canRestoreSavedVersion, restoreSavedVersion, restoringSavedVersion } = useVersionRestore({
    selectedNote,
    showNetworkError: showNetworkErrorDialog,
    reloadHistory: () => loadHistory(tablePage.page.value),
    // Item 28: a version restore writes a NEW event into the record this dialog prints, so the record is
    // re-asked beside the saved-version page. Re-asked and not appended locally: the event's identifier
    // and its moment belong to the server (`backend/.../service/NoteVersionRestoreService.java`), and a
    // client copy of one would be a second account of a fact the record already owns.
    refreshRestoreRecord: () => void loadRestoreRecord(selectedNote.value[0]?.id ?? null),
  });

  /* THE THREE TABLE ROUTES (row click, checkbox payload, pager) moved VERBATIM to
     ./useHistoryTableRoutes.ts with the D-13 block that explains them. The selection ref stays HERE. */
  const { onHistoryPagination, onRowHistorySelect, onHistorySelected } = useHistoryTableRoutes({
    selectedHistoryEntry,
    preview,
    tablePage,
    loadHistory,
  });

  return {
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    historyEntries,
    historyTotal: tablePage.total,
    historyPagination: tablePage.pagination,
    noteHistoryColumns,
    selectedHistoryEntry,
    // P5.2 pin 1: the which-moment line the dialog prints above its table. It travels from here because
    // this file owns the rows and the selection it is read off, and the dialog renders and asks nothing.
    selectedHistoryActiveLine,
    loadHistory,
    onHistoryPagination,
    onRowHistorySelect,
    onHistorySelected,
    canRestoreSavedVersion,
    restoreSavedVersion,
    restoringSavedVersion,
    // Item 28: what the dialog prints above its saved-version table, plus the two facts behind it. The
    // dialog renders `restoreRecordLine`; `latestRestoreEvent` and `restoreTotal` travel with it so the
    // line a reader sees can be checked against what the read answered (`restoreTotal` is the answer's own
    // count, not a length this file worked out) — no page of the record is paged in the UI today.
    restoreRecordLine,
    latestRestoreEvent,
    restoreTotal,
  };
}
