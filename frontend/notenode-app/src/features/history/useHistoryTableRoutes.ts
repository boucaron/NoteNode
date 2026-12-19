import type { Ref } from 'vue';

import type { NoteHistory } from '../../models/NodeHistory';
import type { PaginationPayload } from '../table/useServerPage';
import type { HistoryPreview } from './useHistoryPreview';

/**
 * P6 ROW 5 (2026-11-03, ASK 24 ruled "(b)"): the three routes the history table EMITS - a row click, the
 * checkbox's selection payload, and Quasar's pagination object - cut out of ./useHistoryPanel.ts (370 lines,
 * over decision D20's 250-line budget) with its comments moved VERBATIM by line range.
 *
 * WHAT THIS FILE IS NOT: it owns no rows, no selection ref, no page counter and no request. Every one of those
 * stays with ./useHistoryPanel.ts and is HANDED IN here (D26: a new file must not become a second account of a
 * fact an existing file already owns). That is also why the panel keeps the returned names - the dialog binds
 * `onRowHistorySelect`, `onHistorySelected` and `onHistoryPagination` off the panel exactly as it did before
 * this cut, and nothing in `HistoryDialog.vue` changed.
 *
 * The three handlers and the D-13 block that explains why a row click has to write the selection moved as they
 * were: same wording, same order, same indentation, only the closing `}` of a function added around them.
 */
export interface HistoryTablePageState {
  /** Which page the last load answered, in the backend's counting. */
  page: Ref<number>;
  /** Quasar's payload, read into that counting - the one conversion ./useServerPage.ts offers. */
  requestedPage: (payload: PaginationPayload) => number;
}

export interface HistoryTableRoutesDeps {
  /** The ONE selection state of the history table, owned by ./useHistoryPanel.ts. */
  selectedHistoryEntry: Ref<NoteHistory[]>;
  /** The preview editor, owned by ./useHistoryPreview.ts. */
  preview: HistoryPreview;
  /** Which page is on screen and how Quasar's payload maps onto it. */
  tablePage: HistoryTablePageState;
  /** The panel's own load, so a page change asks through the same door every other path uses. */
  loadHistory: (pageNumber?: number) => void;
}

export function useHistoryTableRoutes(deps: HistoryTableRoutesDeps) {
  const { selectedHistoryEntry, preview, tablePage, loadHistory } = deps;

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
  const onRowHistorySelect = (_evt: Event, row: NoteHistory, _index: number) => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 2 debug console.log lines removed here; 0 behavior moved beyond the printing.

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

  // The row/checkbox routes and the pager route, unchanged in name and behaviour. `selectHistoryRow` is NOT
  // returned: it was never part of the panel's own exports either - both click routes converge on it here.
  return { onHistoryPagination, onRowHistorySelect, onHistorySelected };
}
