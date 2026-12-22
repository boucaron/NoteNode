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
 * P4.7 (docs/P4-PLAN.md §E.1): the state and the request this dialog used to own in its own `setup()`
 * — the history rows, the table column, the selection the preview renders from, the network-error
 * pair, the saved-version read. `./useHistoryPreview.ts` owns the preview editor this file writes
 * into; `HistoryDialog.vue` keeps its template, its props and — deliberately — the `{ deep: true }`
 * selection watcher that closed D-2. Same order of writes, same two timer delays (100 ms preview
 * mount, 300 ms newest entry).
 *
 * THE OPENING TICKS THE ROW IT SHOWS. The opening put the newest saved version's TEXT in the preview
 * but never made that row the selection, and a stale tick survived until the new answer arrived. Two
 * writes close it: `loadHistory` clears the selection where it clears the rows, and the first element
 * of the answer — the newest, the row the 300 ms timer prints — becomes the selection.
 * `./useFolderHistoryPanel.ts` does the identical thing. D-13 untouched: ONE selection state, both
 * click routes writing it, one tick.
 *
 * THE ONE REQUEST CHANGE (D16, G44): the read is `NoteService.notesHistory(...)` on the shared
 * `src/api/client.ts`; the path is prefix-free in the service because the client joins
 * `baseURL: '/api'` (a kept prefix would request `/api/api/notesHistory/…`, the trap `client.test.ts`
 * documents), and the service unwraps the envelope. The dialog TEXT below keeps the `/api` prefix: it
 * is the sentence the user reads, not a request (G27/G44), and `client.test.ts` counts it as a
 * non-request literal.
 *
 * PINNED AS SHIPPED (the repo's rule for a move): the read of `selectedNote.value[0].id` is unguarded
 * here — the guard is upstream, `./useHistory.ts`'s `showHistory` never opens the dialog on an empty
 * or multi selection (`docs/baseline/smoke-ui.md` step 12).
 */
export interface HistoryPanelDeps {
  /** The dialog's `selectedNote` prop (`toRef` of it in `HistoryDialog.vue`): the ONE row whose
   * history is listed, handed straight from `storeToRefs(notesStore)` by `Browse.vue`. */
  selectedNote: Ref<Note[]>;
  /** The preview editor (`./useHistoryPreview.ts`): built after the dialog is up, written to on every
   * pick. */
  preview: HistoryPreview;
}

export function useHistoryPanel(deps: HistoryPanelDeps) {
  const { selectedNote, preview } = deps;

  /* The column list moved to ./historyPanelColumns.ts (P6 row 5, ASK 24 "(b)", 2026-11-03: this file
     read 370 lines against D20's 250-line aim). The state stays here: this file owns the rows. */
  /* `ref` became `computed` at R8.3 (2026-11-07): the list is asked from the dictionary at build
     time, and a header a language press cannot rebuild is a header that is not translated — the same
     reason `useMenu.ts`'s model became a `computed`. */
  const noteHistoryColumns = computed<QTableColumn[]>(() => historyPanelColumns());

  /** `HistoryDialog`'s `selectedHistoryEntry` — the ONE selection state of the history table
   * (`selection="single"`, `row-key="id"`, since D-13 bound as `:selected` + `@update:selected`).
   * The dialog's `{ deep: true }` watcher watches THIS ref, and since D-13 it is also the single
   * place both click routes write. */
  const selectedHistoryEntry = ref<NoteHistory[]>([]); // Object to store selected note history key
  const historyEntries = ref<NoteHistory[]>([]);

  /* P5.10 (server-driven pagination): the count of this note's saved states and which page of them is
     on screen, held by the one helper the three paged tables of this app share
     (`./useServerPage.ts`). */
  const tablePage = useServerPage();

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  /** WHICH MOMENT THE WORD THIS TABLE'S ACTIVE COLUMN PRINTS SPEAKS ABOUT: the note twin of
   * `./useFolderHistoryPanel.ts`'s `rowText` line. A bare `Active: true` beside a saved version
   * would read as a claim about the present — ASK 1's ruling forbids it: the flag is the
   * subject's state AT THE MOMENT the trigger wrote that row. It speaks about the row the dialog
   * ticks (the newest when nothing has been picked); an answer with no rows says THAT rather
   * than printing nothing, the honesty the folder pane keeps with
   * 'This folder has no saved state to read.' */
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

  /* Item 28's SECOND READ this dialog makes: who last brought a saved version of this note back, and
     when. Its own file (`./useRestoreRecord.ts`) — a different subject from the rows above: the saved
     states versus the act of bringing one back. Declared before `loadHistory`: that asks for it. */
  const { latestRestoreEvent, restoreRecordLine, restoreTotal, loadRestoreRecord } = useRestoreRecord({
    showNetworkError: showNetworkErrorDialog,
  });

  /**
   * `HistoryDialog`'s `showHistory()`, renamed here to `loadHistory()` because `./useHistory.ts` owns
   * the other `showHistory` — the one that decides whether the dialog may open at all. Same body,
   * same two timers: the preview is mounted 100 ms after the request starts (Vditor needs its
   * container), the newest entry put in the preview 300 ms later — the reading the user sees.
   */
  const loadHistory = (pageNumber = 0) => {
    const row = selectedNote.value[0];

    if (!row) {
      // No row: nothing to load, no request, no error dialog. Under noUncheckedIndexedAccess
      // `selectedNote.value[0]` is `Note | undefined`, and the refusal that keeps `row` unset lives
      // upstream — `./useHistory.ts`'s `showHistory` (D-5, docs/baseline/smoke-ui.md step 12).
      return;
    }

    // Console strip (REMAINS row 3 item 3, 2026-12-19): 4 debug console.log lines removed; 0 behavior
    // moved.
    historyEntries.value = [];
    // P5.10: the count leaves with the rows, so a pager never draws pages for a list this table
    // dropped.
    tablePage.clear();
    // The rows and the tick leave together: a stale tick would otherwise sit in this table — and in
    // the preview, through the dialog's selection watcher — until this answer landed; an answer with
    // no rows would leave it pointing at another note's saved version.
    selectedHistoryEntry.value = [];

    // Item 28: the OTHER read this dialog makes, asked in the same breath as the saved versions. The
    // saved-version rows carry no author (six postgres triggers write them; a trigger never sees an
    // HTTP caller), the line naming who last brought one back can only come from `note_restore` —
    // asked here so the two reads start together, and `void` because `loadHistory` answers nothing.
    void loadRestoreRecord(row.id);

    // Not a request: the network-error dialog's text (`client.test.ts` counts it as the one
    // non-request URL here). The request is `/notesHistory/{id}` on the shared client.
    const url = '/api/notesHistory/' + row.id;

    NoteService.notesHistory(row.id, pageNumber, TABLE_PAGE_SIZE)
      .then(function (response) {
        // handle success
        if (response !== null && response !== undefined) {
          // `NoteService.notesHistory` answers a PAGE (P5.10): rows `response.content`, the pager's
          // count `response.totalElements`. An id with no history answers an empty page — data, not a
          // failure.
          historyEntries.value = response.content;
          tablePage.loaded(pageNumber, response.totalElements);

          // The first row OF THIS PAGE is what is selected and printed: for page 0 that is the newest
          // saved state, the one the shipped 300 ms timer shows.
          const lastEntry = historyEntries.value.length > 0 ? historyEntries.value[0] : undefined;
          if (lastEntry !== undefined) {
            // The row whose text the timer below prints is ALSO the tick, written here, not inside
            // the timer: the selection is Quasar's own state and needs no mounted editor. The preview
            // write keeps its delays (100 ms mount, 300 ms content); `setPreviewContent` is a no-op
            // until the editor exists.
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
        // KEYED at R8.3 (2026-11-07): the dialog text is a dictionary pair now —
        // `dialog.networkError.urlStart.copy`, the address, `dialog.networkError.errorWord.copy`,
        // then the error. The sentence the user reads is unchanged; only its spelling moved.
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

  /* P5.4 row 8: THE WRITE THIS FEATURE NEVER USED TO MAKE. Built here because this file owns the
     three things a version restore needs and no one else owns them — the note the dialog was opened
     for, the dialog's own network-error pair, and which page of saved versions is on screen. WHEN the
     button is dark, what the request names and what the answer is adopted into are in
     `./useVersionRestore.ts`, and nothing is decided here.
     *
     * `reloadHistory` re-asks the page already showing (`tablePage.page` is 0-based): a restore writes
     a new newest row, so the list is out of date the moment one succeeds, and page 0 would lose the
     user's place. */
  const { canRestoreSavedVersion, restoreSavedVersion, restoringSavedVersion } = useVersionRestore({
    selectedNote,
    showNetworkError: showNetworkErrorDialog,
    reloadHistory: () => loadHistory(tablePage.page.value),
    // Item 28: a version restore writes a NEW event into the record this dialog prints, so the record
    // is re-asked beside the saved-version page. Re-asked and not appended locally: the event's
    // identifier and its moment belong to the server
    // (`backend/.../service/NoteVersionRestoreService.java`), and a client copy would be a second
    // account of a fact the record already owns.
    refreshRestoreRecord: () => void loadRestoreRecord(selectedNote.value[0]?.id ?? null),
  });

  /* The three table routes (row click, checkbox payload, pager) live in ./useHistoryTableRoutes.ts
     with the D-13 block that explains them. The selection ref stays here. */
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
    // P5.2 pin 1: the which-moment line the dialog prints above its table. It travels from here
    // because this file owns the rows and the selection it is read off, and the dialog renders and
    // asks nothing.
    selectedHistoryActiveLine,
    loadHistory,
    onHistoryPagination,
    onRowHistorySelect,
    onHistorySelected,
    canRestoreSavedVersion,
    restoreSavedVersion,
    restoringSavedVersion,
    // Item 28: what the dialog prints above its saved-version table, plus the two facts behind it.
    // The dialog renders `restoreRecordLine`; `latestRestoreEvent` and `restoreTotal` travel with it
    // so the printed line can be checked against the read (`restoreTotal` is the answer's own count)
    // — no page of the record is paged in the UI today.
    restoreRecordLine,
    latestRestoreEvent,
    restoreTotal,
  };
}
