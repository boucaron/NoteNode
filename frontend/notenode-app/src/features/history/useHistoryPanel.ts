import { computed, ref, type ComputedRef, type Ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { NoteService } from '../../api/endpoints/noteService';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';
import { noteHistoryActiveLine } from './historyActiveWords';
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

  /** `HistoryDialog`'s `noteHistoryColumns`, body unchanged: one sortable `createDate` column, and the cell is
   *  rendered by the dialog's own `body-cell-createDate` slot printing the dialog's DETAILED formatter (D-29 deleted the
   *  short formatter this comment used to name; the literal name of the current one is deliberately NOT spelled here,
   *  because `useHistory.test.ts` counts that name in this file and gotcha G36 is a gate grep matching its own comment). */
  const noteHistoryColumns = ref<QTableColumn[]>([
    {
      name: 'createDate',
      label: 'Created At',
      field: (row: NoteHistory) => row.createDate,
      align: 'left',
      // P5.10: `sortable: true` is GONE, and it is not a style choice. This table is paginated by the server now, so
      // Quasar is told (by `:rows-number`) that the rows it is handed are one page and it must neither slice nor sort
      // them; a sort arrow that sorts nothing is a lie, and the backend's own paging rule refuses a caller's sort
      // outright (`backend/.../web/Paging.java`). Which column a history list may be ordered by is an unmade ruling
      // this file does not invent; the order is the one the query writes - newest saved state first.
    },
    /* THE THIRD COLUMN, added 2026-11-02 by P5.2 row 1 pin 1 commit 2 (ASK 1 ruled at the ~20:3x stop, ASK 2 ruled (a)
       at the ~20:4x one, docs/P5.2-PLAN.md sections 9 and 10). It sits where the folder table's own `active` column
       sits relative to the date - the flag, then the moment - and it does what that one does: `field` hands over the RAW
       flag and only the dialog's cell says the word, the words coming from ./historyActiveWords.ts, the one file that
       holds them for both halves of this dialog. Why this column exists is a ruling and not a taste: ASK 1's sentence
       says a marked row is never called by a word that is not its own state, and this table was printing saved versions
       with no word at all while ./useVersionRestore.ts already refused a write to a marked note off that same flag.
       Not sortable, for the measured reason the other two are not: the server pages this table and
       backend/.../web/Paging.java refuses a caller's sort. */
    {
      name: 'active',
      label: 'Active',
      field: (row: NoteHistory) => row.active,
      align: 'left',
    },
    // P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, your answer 6 of this row's seven opening questions -
    // "button is enough", and your word "accepted" on the three rules that darken it): the SECOND column of this table,
    // and the only cell in this dialog that writes anything. It names nothing of its own (`field: 'id'` is the row key,
    // which is what `row-key` already uses), it is not sortable for the same reason the date column is not, and the
    // button it holds is rendered by the dialog's own `body-cell-restore` slot, whose dark rules live in
    // `./useVersionRestore.ts` - this file holds the column, not the decision.
    {
      name: 'restore',
      label: 'Restore',
      field: 'id',
      align: 'center',
    },
  ]);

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
      return 'nothing on show - this note has no saved version to read';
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

  /* ------------------------------------------------------------------ *
   * D-13 (docs/P4-LOG.md §4's defect list, user report 2026-10-19): a row click in the HISTORY table used to
   * write the preview only. QTable emits `rowClick` and never touches the selection of its own (measured twice:
   * `QTable.js:553-557` is an emit only, and the §F.6 probe case G — `onRowClick` supplied -> `cursor-pointer`
   * rises and NOTHING is marked), so clicking a history row changed the preview and left that row UN-TICKED —
   * which is what the user reported as "the selection checkbox should be always enabled": the box was never
   * disabled (`use-field.js:118` derives `editable` from `disable`/`readonly`, and `QTable.js:532` passes
   * NEITHER to the box it renders; the §F.6 probe finds no ` disabled` / `aria-disabled` in any state), it was
   * simply never reached by the path the user was clicking. The fix is the selection write, not a CSS change.
   *
   * THE RULE THIS INSTALLS: in this dialog every click route — the row or its checkbox — ends with THAT row
   * being the selection, single selection, exactly one tick. `selectedHistoryEntry` is the only selection state
   * and both routes write it, so the two routes are one path (the `P4.fix-1` convergence, extended to the row).
   *
   * RUNG (G46): "writing this ref makes the tick render" is a props -> rendered-DOM claim and it was measured
   * with §F.6 (`logs/p47_d13_probe.txt` case B/C): `selected=[row]` renders 1 `q-checkbox__inner--truthy`,
   * `aria-checked="true"` and `<tr class="selected cursor-pointer">`, matched by ROW KEY, not object identity.
   * What the probe cannot show is a click causing the write — that is a unit test (below) plus the browser check.
   * ------------------------------------------------------------------ */

  /** THE TABLE'S OWN PAGER (P5.10). Quasar emits its pagination object when the page button is pressed; the number is
   *  in Quasar's counting, so this converts and asks the same `loadHistory` every other path uses - nothing else in
   *  this feature changes a page.
   *
   *  **2026-10-31, item 26 ask 5, your word `ok fix that` (the same refusal `useAttachments.ts` carries):** a payload
   *  naming the page already on screen asks NOTHING. Measured live (`C:/msys64/tmp/p5_r194_historyOpeners.py`, readings
   *  `p5_r194_historyOpeners_readings.txt`): ONE press of the notes panel's `History` entry asked FOUR reads -
   *  `GET /api/notesHistory/{noteId}?page=0&size=50` TWICE and `GET /api/notesVersionRestores/{noteId}?page=0&size=50`
   *  twice - and the same shape in the folder dialog. The second of each pair is THIS handler: the count the answer
   *  names arrives in the table, Quasar answers a pagination change by emitting `update:pagination`, the dialog binds
   *  it, and the echo names the page just loaded. `tablePage.page` is the page the last load answered, so it answers
   *  "do we already have it?". This guard sits in the PAGER handler only - `reloadHistory` above re-asks the page that
   *  is already showing ON PURPOSE (a restore writes a new newest saved row) and is untouched, and it is reached from
   *  `./useVersionRestore.ts`, not from here. */
  const onHistoryPagination = (payload: { page?: number }) => {
    const requestedPage = tablePage.requestedPage(payload);

    // The echo names the page the last load answered: the table on screen IS the answer to that ask.
    if (requestedPage === tablePage.page.value) {
      return;
    }

    loadHistory(requestedPage);
  };

  /** The ONE write both click routes converge on. The selection write is the new half; the preview write is the
   *  shipped one, kept in place so a row click still updates the preview synchronously instead of depending on
   *  the dialog's watcher flush. That watcher then fires on this very write and applies the same content again
   *  (plus `updateDarkMode`) — the same string twice into the same preview, recorded rather than optimised away
   *  (D18: a fix commit fixes one thing). */
  const selectHistoryRow = (row: NoteHistory) => {
    // Single selection: replacing the array IS the tick, and it is also the un-tick of whatever was ticked.
    selectedHistoryEntry.value = [row];

    // Update content
    preview.setPreviewContent(row.content);
  };

  /** `HistoryDialog`'s `onRowHistorySelect`, log lines unchanged, plus D-13's selection write. */
  const onRowHistorySelect = (_evt: Event, row: NoteHistory, index: number) => {
    console.log('onRowHistorySelect row =', row, 'index =', index);

    console.log('onRowHistorySelect = ' + JSON.stringify(row));

    selectHistoryRow(row);
  };

  /** D-13's checkbox half, and the reason the dialog stopped using `v-model:selected`: writing the payload
   *  straight onto the ref was what made QTable's own un-toggle (clicking the already-ticked row emits `[]` —
   *  `table-row-selection.js` `updateSelection`, single selection: `added ? rows : []`) reach the table as "no
   *  row is selected". Here the selection is a PICKER, not a multi-select, so an empty payload re-asserts the
   *  row that was just clicked instead of emptying the table. That is a deliberate deviation from the NOTES
   *  table's rule, where an empty payload IS an un-tick and must stay one (`P4.5a`, D-5: a guard there would ask
   *  the user to discard their edits in order to deselect). The binding shape is the one both notes tables
   *  already use: `:selected` + `@update:selected` (`DesktopLayout.vue` / `MobileLayout.vue`). */
  const onHistorySelected = (selection: readonly NoteHistory[]) => {
    const row =
      selection.length > 0
        ? selection[selection.length - 1]
        : selectedHistoryEntry.value[selectedHistoryEntry.value.length - 1];

    if (row === undefined) {
      // Nothing was selected before and nothing is proposed: there is no row to select, and inventing one is
      // not this dialog's business (D21's rule: make the path coherent, do not invent user-facing behaviour).
      return;
    }

    selectHistoryRow(row);
  };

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
