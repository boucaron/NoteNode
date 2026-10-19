import { ref, type Ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { NoteService } from '../../api/endpoints/noteService';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';
import type { HistoryPreview } from './useHistoryPreview';

/**
 * P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row) — the state and the request `HistoryDialog.vue` owned in its own
 * `setup()`: the history rows, the one table column, the selection the preview renders from, the dialog's own
 * network-error pair, and `GET /api/notesHistory/{id}`. `./useHistoryPreview.ts` owns the preview editor this
 * file writes into; `HistoryDialog.vue` keeps its template, its props and — deliberately — the `P4.fix-1`
 * `{ deep: true }` selection watcher that closed D-2. Nothing was redesigned: same `console` lines, same order
 * of writes, same two `setTimeout` delays (100 ms for the preview build, 300 ms for "show the last entry").
 *
 * **The one request change (the reason this step is the axios gate's last one).** The call used to be
 * `axios.get('/api/notesHistory/' + selectedNote.value[0].id)`. It is now
 * `NoteService.notesHistory(selectedNote.value[0].id)` on the shared `src/api/client.ts` (decision D16, G44):
 *  - the path is prefix-free in the service, because the client joins `baseURL: '/api'` — keeping the prefix
 *    would request `/api/api/notesHistory/…`, the trap `client.test.ts` documents and composes;
 *  - the service unwraps the envelope (`res.data || []`), so the handler reads the array directly instead of
 *    `response.data` — the same pair `P4.5` recorded for the note writes;
 *  - the dialog TEXT keeps the prefix: `'URL was = ' + url + ' error = ' + error` is what the user reads, and
 *    `url` below is that text, not a request (G27/G44). `client.test.ts` counts it as a non-request literal.
 *
 * **What is NOT changed** (pinned as shipped, the repo's rule for a move): the read of
 * `selectedNote.value[0].id` is unguarded here because the guard is upstream — `./useHistory.ts`'s `showHistory`
 * is what lets this dialog open at all (nothing selected, or more than one row selected, and the dialog never
 * opens). `docs/baseline/smoke-ui.md` step 12 and `P4.5a`'s row are the record of why that pairing exists.
 */
export interface HistoryPanelDeps {
  /** The dialog's `selectedNote` prop (`toRef` of it in `HistoryDialog.vue`): the ONE row whose history is
   *  listed. `Browse.vue` hands it straight from `storeToRefs(notesStore)`. */
  selectedNote: Ref<Note[]>;
  /** The preview editor (`./useHistoryPreview.ts`): built after the dialog is up, written to on every pick. */
  preview: HistoryPreview;
}

export function useHistoryPanel(deps: HistoryPanelDeps) {
  const { selectedNote, preview } = deps;

  /** `HistoryDialog`'s `noteHistoryColumns`, body unchanged: one sortable `createDate` column, and the cell is
   *  rendered by the dialog's own `body-cell-createDate` slot (`formatShortDate`). */
  const noteHistoryColumns = ref<QTableColumn[]>([
    {
      name: 'createDate',
      label: 'Created At',
      field: (row: NoteHistory) => row.createDate,
      align: 'left',
      sortable: true,
    },
  ]);

  /** `HistoryDialog`'s `selectedHistoryEntry` — the QTable selection of the history table (`selection="single"`,
   *  `row-key="id"`). The `P4.fix-1` `{ deep: true }` watcher in the dialog watches THIS ref: QTable mutates the
   *  `selected` array in place and re-emits the same reference, so the row objects are what carry the change. */
  const selectedHistoryEntry = ref<NoteHistory[]>([]); // Object to store selected note history key
  const historyEntries = ref<NoteHistory[]>([]);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  // NETWORK ERROR
  const showNetworkErrorDialog = (msg?: string) => {
    if (msg) networkErrorDialogMessage.value = msg;
    networkErrorDialogVisible.value = true;
  };

  /**
   * `HistoryDialog`'s `showHistory()`, renamed here to `loadHistory()` because `./useHistory.ts` owns the other
   * `showHistory` — the one that decides whether the dialog may open at all. Same body, same two timers: the
   * preview is rebuilt 100 ms after the request starts (the dialog needs to be mounted for Vditor to find its
   * container) and the newest entry is put in the preview 300 ms later, which is the reading the user sees.
   */
  const loadHistory = () => {
    console.log('selectedNote = ' + JSON.stringify(selectedNote.value[0]));
    historyEntries.value = [];

    // Not a request: the text of the network-error dialog (`client.test.ts` counts it as the one non-request
    // URL in this feature). The request itself is `/notesHistory/{id}` on the shared client (P4.0e, D16/G44).
    const url = '/api/notesHistory/' + selectedNote.value[0].id;

    NoteService.notesHistory(selectedNote.value[0].id)
      .then(function (response) {
        // handle success
        console.log(response);
        console.log('Success');
        if (response !== null && response !== undefined) {
          // Update note history data — `NoteService.notesHistory` already unwrapped the envelope (P4.5's pair of
          // changes), and it answers `[]` for an id with no history, which is what axios' `response.data` did.
          historyEntries.value = response;

          // Select the first entry and update the vditor history instance
          const lastEntry = historyEntries.value.length > 0 ? historyEntries.value[0] : undefined;
          if (lastEntry !== undefined) {
            setTimeout(() => {
              if (lastEntry) {
                console.log('Set content of the history on the last instance');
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
        networkErrorDialogMessage.value = 'URL was = ' + url + ' error = ' + error;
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

  /** `HistoryDialog`'s `onRowHistorySelect`, body unchanged — a row click in the history table writes that
   *  entry's content straight into the preview (`index` is QTable's argument, unused, as it was). */
  const onRowHistorySelect = (_evt: Event, row: NoteHistory, index: number) => {
    console.log('onRowHistorySelect row =', row, 'index =', index);

    console.log('onRowHistorySelect = ' + JSON.stringify(row));

    // Update content
    preview.setPreviewContent(row.content);
  };

  return {
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    historyEntries,
    noteHistoryColumns,
    selectedHistoryEntry,
    loadHistory,
    onRowHistorySelect,
  };
}
