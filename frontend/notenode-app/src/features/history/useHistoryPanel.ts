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
 * P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row) — the state and the request `HistoryDialog.vue` owned in its own
 * `setup()`: the history rows, the one table column, the selection the preview renders from, the dialog's own
 * network-error pair, and `GET /api/notesHistory/{id}`. `./useHistoryPreview.ts` owns the preview editor this
 * file writes into; `HistoryDialog.vue` keeps its template, its props and — deliberately — the `P4.fix-1`
 * `{ deep: true }` selection watcher that closed D-2. Nothing was redesigned: same `console` lines, same order
 * of writes, same two `setTimeout` delays (100 ms for the preview build, 300 ms for "show the last entry").
 *
 * **THE OPENING NOW TICKS THE ROW IT SHOWS (your word of 2026-10-26: "when each history dialog is open, the last
 * item should be selected by default").** What the opening always did was put the newest saved version's TEXT into
 * the preview; what it never did was make that row the table's selection - so the dialog opened with one version
 * printed on the right and nothing ticked on the left, and a tick left over from the note read before it stayed in
 * this table until the new answer arrived. Two writes close it: `loadHistory` clears the selection where it already
 * clears the rows, and the first element of the answer - the newest, the very row the 300 ms timer prints - becomes
 * the selection. `./useFolderHistoryPanel.ts` does the identical thing on the folder body, on the same word. D-13 is
 * untouched: still ONE selection state, still both click routes writing it, still one tick. What changed is that the
 * opening uses that state instead of leaving it empty, so the row on show and the row marked are the same row.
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

  /* THE COLUMN LIST moved VERBATIM to ./historyPanelColumns.ts on 2026-11-03 (P6 row 5, ASK 24 "(b)": this file read 370 lines
     against D20's 250-line budget). The `ref` stays here, because this file owns the table's rows and its selection. */
  /* RE-POINTED 2026-11-07 (P8 row `R8.3`, the history tranche): `ref` became `computed`, because the list it holds is
     now ASKED from the dictionary at build time and a header a language press cannot rebuild is a header that is not
     translated -- the same reason `useMenu.ts`'s model became a `computed` in STAGE B. The comment above this line is
     left exactly as committed: the `ref` it names is the one this line replaced. */
  const noteHistoryColumns = computed<QTableColumn[]>(() => historyPanelColumns());

  /** `HistoryDialog`'s `selectedHistoryEntry` — the ONE selection state of the history table
   *  (`selection="single"`, `row-key="id"`, and since D-13 bound as `:selected` + `@update:selected`). The
   *  `P4.fix-1` `{ deep: true }` watcher in the dialog watches THIS ref, and after D-13 it is also the single
   *  place both click routes write. */
  const selectedHistoryEntry = ref<NoteHistory[]>([]); // Object to store selected note history key
  const historyEntries = ref<NoteHistory[]>([]);

  /* P5.10 (server-driven pagination): the count of this note's saved states and which page of them is on screen, held
   *  by the one helper the three paged tables of this app share (`./useServerPage.ts`). */
  const tablePage = useServerPage();

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  /** WHICH MOMENT THE WORD THE NEW COLUMN PRINTS SPEAKS ABOUT, spelled out for the dialog to read, the note twin of the
   *  line the folder pane prints beside its own table (`./useFolderHistoryPanel.ts`'s `rowText` calling
   *  `folderHistoryActiveLine`). A history row is not a row that exists now, so a bare `Active: true` beside a saved
   *  version reads as a claim about the present, which is what ASK 1's ruling forbids: the flag is the subject's state
   *  AT THE MOMENT the trigger wrote that row. The row it speaks about is the one the dialog ticks - the newest when
   *  nothing has been picked, since your word of 2026-10-26 - and an answer with no rows says THAT rather than printing
   *  nothing, the same honesty the folder pane keeps with 'This folder has no saved state to read.' */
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

  /* THE SECOND READ THIS DIALOG MAKES (item 28, 2026-10-30, your word "4b"): who last brought a saved version of this
     note back, and when. It is its own file (`./useRestoreRecord.ts`) with its own address
     (`../../api/endpoints/noteRestoreHistoryService.ts`) because it is a different subject from the rows above: the
     saved states versus the act of bringing one back. Declared before `loadHistory` because that is what asks for it. */
  const { latestRestoreEvent, restoreRecordLine, restoreTotal, loadRestoreRecord } = useRestoreRecord({
    showNetworkError: showNetworkErrorDialog,
  });

  /**
   * `HistoryDialog`'s `showHistory()`, renamed here to `loadHistory()` because `./useHistory.ts` owns the other
   * `showHistory` — the one that decides whether the dialog may open at all. Same body, same two timers: the
   * preview is rebuilt 100 ms after the request starts (the dialog needs to be mounted for Vditor to find its
   * container) and the newest entry is put in the preview 300 ms later, which is the reading the user sees.
   */
  const loadHistory = (pageNumber = 0) => {
    const row = selectedNote.value[0];

    if (!row) {
      // The guard has always been upstream — `./useHistory.ts`'s `showHistory` refuses to open this dialog when the
      // selection is empty or multi (D-5, docs/baseline/smoke-ui.md step 12), which is what this file's own header
      // says. Under noUncheckedIndexedAccess `selectedNote.value[0]` is `Note | undefined`, so the second half of
      // that promise is now written where it is used: no row, nothing to load, no request, no error dialog.
      return;
    }

    console.log('selectedNote = ' + JSON.stringify(row));
    historyEntries.value = [];
    // P5.10: the count leaves with the rows, so a pager never draws pages for a list this table is no longer showing.
    tablePage.clear();
    // 2026-10-26, your word: the rows and the tick leave together. A tick from the note read before would otherwise
    // sit in this table - and in the preview, through the dialog's own selection watcher - until this answer landed,
    // and an answer with no rows at all would leave it pointing at another note's saved version.
    selectedHistoryEntry.value = [];

    // Item 28 (2026-10-30, your word "4b"): the OTHER read this dialog makes, asked in the same breath as the saved
    // versions. The saved-version rows carry no author (six postgres triggers write them and a trigger never sees an
    // HTTP caller), so the line that names who last brought one back can only come from `note_restore` - asked here so
    // the two reads start together, and `void` because `loadHistory` has always answered nothing to its caller.
    void loadRestoreRecord(row.id);

    // Not a request: the text of the network-error dialog (`client.test.ts` counts it as the one non-request
    // URL in this feature). The request itself is `/notesHistory/{id}` on the shared client (P4.0e, D16/G44).
    const url = '/api/notesHistory/' + row.id;

    NoteService.notesHistory(row.id, pageNumber, TABLE_PAGE_SIZE)
      .then(function (response) {
        // handle success
        console.log(response);
        console.log('Success');
        if (response !== null && response !== undefined) {
          // Update note history data - `NoteService.notesHistory` answers a PAGE now (P5.10), so the rows are
          // `response.content` and the count the pager is drawn from is `response.totalElements`. An id with no
          // history answers an empty page, which is still a fact about the data and not a failure.
          historyEntries.value = response.content;
          tablePage.loaded(pageNumber, response.totalElements);

          // Select the first entry and update the vditor history instance - on a paged table "the first entry" is the
          // first row OF THIS PAGE, which for page 0 is the newest saved state the shipped 300 ms timer prints.
          const lastEntry = historyEntries.value.length > 0 ? historyEntries.value[0] : undefined;
          if (lastEntry !== undefined) {
            // 2026-10-26, your word: the row whose text the timer below prints is now ALSO the tick, written here
            // rather than inside the timer because the selection is Quasar's own state and needs no mounted editor.
            // The shipped preview write keeps its delays - 100 ms mount, 300 ms content - untouched, and
            // `setPreviewContent` is a no-op until the editor exists, so nothing about what the user sees first moves.
            selectedHistoryEntry.value = [lastEntry];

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
        // KEYED 2026-11-07 (`R8.3` group D's leftover, the owner's "Yes all of it"): the dialog text this file's header
        // quotes verbatim is a pair of dictionary rows now -- `dialog.networkError.urlStart.copy` then the address,
        // then `dialog.networkError.errorWord.copy` then the error. The header stands as committed; the spelling moved.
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
   * P5.4 row 8 (2026-10-30): THE WRITE THIS FEATURE NEVER USED TO MAKE. Built here because this file owns the three
   * things a version restore needs and no one else owns them - the note the dialog was opened for, the dialog's own
   * network-error pair, and which page of saved versions is on screen. The rules about WHEN the button is dark, what the
   * request names and what the answer is adopted into are in `./useVersionRestore.ts`; nothing is decided here.
   *
   * `reloadHistory` re-asks the page that is already showing (`tablePage.page` is `useServerPage`'s own 0-based number),
   * because a restore writes a new newest saved row: the list on screen is out of date the moment a restore succeeds,
   * and jumping the user back to page 0 would be this file deciding to lose their place.
   */
  const { canRestoreSavedVersion, restoreSavedVersion, restoringSavedVersion } = useVersionRestore({
    selectedNote,
    showNetworkError: showNetworkErrorDialog,
    reloadHistory: () => loadHistory(tablePage.page.value),
    // Item 28 (2026-10-30, your word "4b"): a version restore writes a NEW event into the record this dialog prints, so
    // the record is re-asked beside the saved-version page. Re-asked and not appended locally: the event's identifier
    // and its moment belong to the server (`backend/.../service/NoteVersionRestoreService.java`), and a client copy of
    // one would be a second account of a fact the record already owns.
    refreshRestoreRecord: () => void loadRestoreRecord(selectedNote.value[0]?.id ?? null),
  });

  /* THE THREE TABLE ROUTES (row click, checkbox payload, pager) moved VERBATIM to ./useHistoryTableRoutes.ts in the same cut,
     with the D-13 block that explains them. The selection ref stays HERE and is handed in, so the state remains owned here. */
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
    // P5.2 pin 1 (2026-11-02): the which-moment line the dialog prints above its table. It travels from here because
    // this file owns the rows and the selection it is read off, and the dialog renders and asks nothing of its own.
    selectedHistoryActiveLine,
    loadHistory,
    onHistoryPagination,
    onRowHistorySelect,
    onHistorySelected,
    canRestoreSavedVersion,
    restoreSavedVersion,
    restoringSavedVersion,
    // Item 28 (2026-10-30): what the dialog prints above its saved-version table, plus the two facts behind it. The
    // dialog renders `restoreRecordLine`; `latestRestoreEvent` and `restoreTotal` travel with it so the line a reader
    // sees can be checked against what the read answered (`restoreTotal` is the answer's own count, not a length this
    // file worked out) - no page of the record is paged in the UI today, and that is named rather than hidden.
    restoreRecordLine,
    latestRestoreEvent,
    restoreTotal,
  };
}
