import { computed, ref, type ComputedRef, type Ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { NodeService } from '../../api/endpoints/nodeService';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { msg } from '../../i18n/messages';
import type { NoteNodeHistory } from '../../models/NodeHistory';
import type { AppTreeNode } from '../../models/TreeNode';
import { formatDetailDate } from './formatHistoryDate';
import { folderHistoryActiveLine } from './historyActiveWords';
import { useServerPage } from '../table/useServerPage';

/* THE TWO WORD-FUNCTIONS THIS FILE USED TO OWN MOVED OUT on 2026-11-02 (P5.2 row 1 pin 1, commit 1, D18: a refactor
 * never rides a feature) to ./historyActiveWords.ts, the one file that now holds them for BOTH halves of the History
 * dialog. Nothing of their bodies changed - the strings `./useHistory.test.ts` pins are answered here exactly as they
 * were - and the move is behaviour-preserving: this panel reads `folderHistoryActiveLine` from the new file, the pane
 * reads `folderHistoryActiveWords` from it, and the reason a file of its own exists (three over-aim files, 305 / 333 /
 * 315 lines, each about to carry a phrase of its own) is measured in docs/P5.2-PLAN.md section 11. */

/**
 * The state and the request of the FOLDER half of the History dialog (Piece B, 2026-10-25). It is the twin of
 * `./useHistoryPanel.ts` and it is written to be read beside it: the rows, the table's columns, the single
 * selection, the one request, the dialog's own network-error pair, and the plain text the dialog's right-hand pane
 * prints for the row that is picked.
 *
 * WHAT THE TWIN HAS THAT THIS DOES NOT, AND WHY. The note panel owns a preview editor: `NoteHistory` carries a
 * `content` field and the dialog feeds it to Vditor. A saved folder state has no text at all - the answer carries a
 * name, a parent, a date, an active flag, the operation that wrote the row and the link to the row that replaced it -
 * so this panel answers TEXT INSTEAD OF A PREVIEW: `selectedFolderHistoryText` is the picked row's own stored values,
 * one per line, labelled, built by `rowText` below. No Vditor is built or mounted on this path, which is what the
 * ruling on this piece asked for and it is measured in `./useHistory.test.ts`: the preview owner
 * (`./useHistoryPreview.ts`) is not imported here, not called here and not changed by this piece at all.
 *
 * THE ONE THING IT DOES THAT THE NOTE PANEL DOES NOT: it asks the caller for a NAME LOOKUP. The note row's parent
 * is not shown at all; a folder row's `parentId` is one of the fields the ruling asked to show, and an identifier on
 * its own is not something a person reads. `folderLabelFor` is the caller's own tree, handed in as a function so this
 * file reaches no store - the same shape `useNodeDialogs` takes `treeStore` as a dep for, spelled as a function here
 * because this panel needs one read and nothing else. When the tree does not hold the identifier the lookup answers
 * the identifier itself: a history row can name a folder the live tree no longer has (13 history rows name the root,
 * and `docs/P5-PLAN.md` section 5 item 18 names rows that exist only in history), and showing the identifier in that
 * case is the honest answer rather than an empty cell.
 *
 * THE ORDER OF THE ANSWER IS THE BACKEND'S, NOT THIS FILE'S. The address answers newest-first, tie broken by the row
 * identifier (the reason that tie-break exists is written in
 * `backend/src/main/java/com/notenode/backend/repository/NoteNodeHistoryRepository.java`). Like its twin, this panel
 * shows AND TICKS the FIRST element of the answer when the dialog opens - your word of 2026-10-26, "when each history
 * dialog is open, the last item should be selected by default", the same change the note side took on the same word.
 * Which row that first element is remains a claim about the backend, proven live on 2026-10-25 and pinned here only as
 * "which element of the answer the dialog reads and ticks".
 *
 * THE GUARD IS THIS PANEL'S OWN. The note panel reads `selectedNote.value[0]` and returns when there is no row,
 * because `./useHistory.ts` is what decides the dialog may open at all. This panel keeps the same shape for the same
 * reason and adds nothing: no folder, no request, no error dialog.
 *
 * P5.10 (2026-10-29, the paging piece): the answer is a PAGE, this panel asks for one page at a time with
 * `TABLE_PAGE_SIZE` and holds the page state in `./useServerPage.ts`. The consequence for the columns below is not
 * cosmetic: the `sortable: true` each of the five carried is GONE, because Quasar is told by `:rows-number` that the
 * rows it is handed are one page and must not be sliced or sorted by itself, and the backend's own paging rule refuses
 * a caller's sort (`backend/.../web/Paging.java`). Which column a folder-history list may be ordered by is an unmade
 * ruling this file does not invent; the order is the one the query writes - newest saved state first.
 */

/** What the caller hands this panel, and the whole of what it needs. */
export interface FolderHistoryPanelDeps {
  /** The folder the dialog was opened for: the tree's own selected node, read from its owner
   *  (`src/stores/treeStore.ts`'s `selectedNode`), or `null` when the tree has nothing selected. */
  folder: Ref<AppTreeNode | null>;
  /** The caller's tree, reached as one read: an identifier in, the name that tree holds for it out, and the
   *  identifier back when the tree does not hold it. */
  folderLabelFor: (nodeId: string | null | undefined) => string;
}

export function useFolderHistoryPanel(deps: FolderHistoryPanelDeps) {
  const { folder, folderLabelFor } = deps;

  /** The rows, in the order the answer gives them - ONE PAGE of them (P5.10). */
  const folderHistoryEntries = ref<NoteNodeHistory[]>([]);

  /** P5.10: the count of this folder's saved states and the page of them on screen. */
  const tablePage = useServerPage();

  /** The single selection, the same shape `useHistoryPanel`'s is: an array Quasar's QTable is handed through
   *  `:selected` + `@update:selected`, holding one row or none (decision D-13, docs/P4-LOG.md sec 4). */
  const selectedFolderHistoryEntry = ref<NoteNodeHistory[]>([]);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  /** The folder's own columns, the five the ruling named - its name, the operation that wrote the row, its active
   *  flag, the folder that held it, and the date - beside the one date column the note table already has. The date
   *  column keeps the note table's shape: a `field` that reads the raw value and a cell that prints the dialog's own
   *  detailed formatter (the ruling in `docs/P5-PLAN.md` section 3 fixes that text, folder included). Every `field`
   *  still reads the raw value - the active flag stays a boolean read even though the cell prints a word - but none of
   *  them is `sortable` any more, for the reason spelled in this file's header. */
  /* P8 ROW `R8.3` THE HISTORY TRANCHE (2026-11-07): the five headers below ASK the dictionary instead of spelling
   *  themselves, and the list is now a `computed` rather than a `ref` for the same reason `useMenu.ts`'s model became
   *  one in STAGE B -- a header built at creation time is a header a language press cannot move. `Name` is the row
   *  `common.name.label` this app already held (one spelling, `R3`'s ruling), not a sixth copy of the word. */
  const folderHistoryColumns = computed<QTableColumn[]>(() => [
    {
      name: 'name',
      label: msg('common.name.label'),
      field: (row: NoteNodeHistory) => row.name,
      align: 'left',
    },
    {
      name: 'operation',
      label: msg('history.table.operation.label'),
      field: (row: NoteNodeHistory) => row.operation,
      align: 'left',
    },
    {
      name: 'active',
      label: msg('history.table.active.label'),
      field: (row: NoteNodeHistory) => row.active,
      align: 'left',
    },
    {
      name: 'parent',
      label: msg('history.table.parent.label'),
      // The root folder's rows carry no parent at all - the answer says `null` - and an empty cell would read as a
      // missing value rather than as the top of the tree, so the one case the data genuinely has says what it is.
      // The words are `history.folder.parentTop.copy`, the SAME row the detail line below finishes with.
      field: (row: NoteNodeHistory) =>
        row.parentId ? folderLabelFor(row.parentId) : msg('history.folder.parentTop.copy'),
      align: 'left',
    },
    {
      name: 'createDate',
      label: msg('history.table.createdDate.label'),
      field: (row: NoteNodeHistory) => row.createDate,
      align: 'left',
    },
  ]);

  /** One saved state as plain text: the values the answer carries, each on its own line, with the two values the
   *  caller can read better than the row can (the folder the row is about and its parent) named from the tree. The
   *  date line is the dialog's own formatter, the same call the table cell makes. A row with nothing in `parentId` is
   *  the root, and it says so instead of printing nothing. */
  const rowText = (row: NoteNodeHistory) => {
    // P8 ROW `R8.3` THE HISTORY TRANCHE (2026-11-07): the eight labels of this block are rows of the dictionary, and
    // THE PADDING LIVES INSIDE EACH ROW rather than between the label and the value. The block is a `<pre>`, its column
    // is the label's own width, and a width the code padded would have to be a width PER LANGUAGE -- which is exactly
    // what the rows are: English pads to 11 characters as the literals did, French to 15, the width its own longest
    // label needs. No padding logic was invented here and none of the eight values moved.
    const lines = [
      msg('history.folder.rowName.copy') + row.name,
      msg('history.folder.rowFolder.copy') + folderLabelFor(row.notenodeId),
      msg('history.folder.rowParent.copy') +
        (row.parentId
          ? folderLabelFor(row.parentId)
          : msg('history.folder.noneIsRootStart.copy') + msg('history.folder.parentTop.copy')),
      msg('history.folder.rowActive.copy') + folderHistoryActiveLine(row.active),
      msg('history.folder.rowOperation.copy') + row.operation,
      msg('history.folder.rowCreated.copy') + formatDetailDate(row.createDate),
      msg('history.folder.rowId.copy') + row.id,
      msg('history.folder.rowReplaced.copy') + (row.versionId ? row.versionId : msg('history.folder.newestState.copy')),
    ];

    return lines.join('\n');
  };

  /** The right-hand pane's text. Since 2026-10-26 the opening ticks the newest row, so the normal reading is "the
   *  picked row"; the fallback to the newest row stays for the moment before the answer arrives, and it is the path
   *  that answers with the no-saved-state sentence when the answer carries no rows or the request failed - an empty
   *  answer is a fact about the data and not a failure. */
  const selectedFolderHistoryText: ComputedRef<string> = computed(() => {
    const picked = selectedFolderHistoryEntry.value[selectedFolderHistoryEntry.value.length - 1];
    const row = picked ?? folderHistoryEntries.value[0];

    if (row === undefined) {
      return msg('history.folder.none.copy');
    }

    return rowText(row);
  });

  const showNetworkErrorDialog = (msg?: string) => {
    if (msg) networkErrorDialogMessage.value = msg;
    networkErrorDialogVisible.value = true;
  };

  /**
   * THE ONE REQUEST. `/notenodesHistory/{id}` on the shared client, through the module that owns every other node
   * request (`src/api/endpoints/nodeService.ts`), prefix-free because `src/api/client.ts` carries the proxy prefix
   * (decision D16, gotcha G44), and unwrapped by that module so this reads rows.
   *
   * `const url` below is NOT a request and never was: it is the argument of the shipped network-error copy
   * `'URL was = ' + url + ' error = ' + error`, which keeps the `/api` prefix because it is the sentence the user
   * reads (gotchas G27 / G44). `src/api/client.test.ts` counts it as one of the named non-request literals.
   */
  const loadFolderHistory = (pageNumber = 0) => {
    const node = folder.value;

    if (!node) {
      // Nothing selected, nothing to read: `./useHistory.ts`'s `showFolderHistory` is what keeps this from ever being
      // reached through the menu, and the guard stays here as well because the panel is the one that asks.
      return;
    }

    console.log('selectedFolderNode = ' + JSON.stringify(node));
    folderHistoryEntries.value = [];
    // P5.10: the count and the page leave with the rows, for the same reason the note twin does it.
    tablePage.clear();
    // 2026-10-26, your word: the rows and the tick clear together. `FolderHistoryPane.vue` already clears the
    // selection when it mounts; clearing it here too is what keeps this panel coherent on its own - a tick left from
    // the folder read before must not print that folder's values beside this folder's table, and a load that answers
    // with nothing must leave nothing ticked.
    selectedFolderHistoryEntry.value = [];

    const url = '/api/notenodesHistory/' + node.key;

    NodeService.listNodeHistory(node.key, pageNumber, TABLE_PAGE_SIZE)
      .then(function (response) {
        console.log(response);
        console.log('Success');

        if (response !== null && response !== undefined) {
          folderHistoryEntries.value = response.content;
          tablePage.loaded(pageNumber, response.totalElements);

          // RE-POINTED 2026-10-26 on your word: this IS a selection now. The newest saved state is what the pane
          // prints AND what the table ticks, so from the opening the row on show and the row marked are one row; a
          // click still moves both, exactly as D-13 installed it, and the note twin writes its preview at the same
          // point in its own answer. On a paged table (P5.10) "the newest" is the FIRST ROW OF THE PAGE, which is the
          // newest saved state on page 0 - the page the dialog opens on.
          const newest = folderHistoryEntries.value[0];

          if (newest !== undefined) {
            console.log('Folder history newest state: ' + newest.id);
            selectedFolderHistoryEntry.value = [newest];
          }
        }
      })
      .catch(function (error) {
        console.error('Error ' + error);
        // KEYED 2026-11-07 (`R8.3` group D's leftover, the owner's "Yes all of it"): the two words the comment above
        // this file's request quotes are rows now -- `dialog.networkError.urlStart.copy` then the address, then
        // `dialog.networkError.errorWord.copy` then the error. The comment stands as committed; only the spelling moved.
        networkErrorDialogMessage.value =
          msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error;
        showNetworkErrorDialog();
      });
  };

  /** P5.10: the table's own pager. Quasar's payload is converted by the shared helper and the request then goes
   *  through the same `loadFolderHistory` every other path uses.
   *
   *  **2026-10-31, item 26 ask 5, your word `ok fix that` (the same refusal `useAttachments.ts` and
   *  `./useHistoryPanel.ts` now carry):** a payload naming the page already on screen asks NOTHING. Measured live
   *  (`C:/msys64/tmp/p5_r194_historyOpeners.py`, readings `p5_r194_historyOpeners_readings.txt`): ONE press of the tree
   *  panel's `History` entry on the folder `test` asked `GET /api/notenodesHistory/467e81f7-…?page=0&size=50` **TWICE**,
   *  byte-identical - the answer's own count reaching the table, Quasar emitting `update:pagination` back, and this
   *  handler obeying the echo with a second read of the page just loaded. `tablePage.page` names that page, so the
   *  refusal is safe here as well, and it sits in the PAGER handler only: `loadFolderHistory` itself still clears the
   *  page state and still re-asks whenever a path other than the pager calls it. */
  const onFolderHistoryPagination = (payload: { page?: number }) => {
    const requestedPage = tablePage.requestedPage(payload);

    // The echo names the page the last load answered: the table on screen IS the answer to that ask.
    if (requestedPage === tablePage.page.value) {
      return;
    }

    loadFolderHistory(requestedPage);
  };

  /** The ONE write both click routes converge on, the rule D-13 installed for the note table and carried here
   *  unchanged: a row click and a checkbox tick both end with THAT row ticked, single selection, exactly one tick.
   *  There is no preview to update on this path, so the write IS the whole handler. */
  const selectFolderHistoryRow = (row: NoteNodeHistory) => {
    selectedFolderHistoryEntry.value = [row];
  };

  /** The row route, the shape `onRowHistorySelect` has: QTable emits `rowClick` and touches no selection of its own,
   *  so the selection write is what makes the tick appear. */
  const onRowFolderHistorySelect = (_evt: Event, row: NoteNodeHistory, index: number) => {
    console.log('onRowFolderHistorySelect row =', row, 'index =', index);

    selectFolderHistoryRow(row);
  };

  /** The checkbox route, D-13's rule: an empty payload is QTable's own un-click of the row that was already ticked,
   *  and here it re-asserts that row instead of emptying the selection. An empty payload with nothing selected before
   *  it selects nothing - no invented row (decision D21). */
  const onFolderHistorySelected = (selection: readonly NoteNodeHistory[]) => {
    const row =
      selection.length > 0
        ? selection[selection.length - 1]
        : selectedFolderHistoryEntry.value[selectedFolderHistoryEntry.value.length - 1];

    if (row === undefined) {
      return;
    }

    selectFolderHistoryRow(row);
  };

  return {
    folderHistoryEntries,
    folderHistoryTotal: tablePage.total,
    folderHistoryPagination: tablePage.pagination,
    onFolderHistoryPagination,
    folderHistoryColumns,
    selectedFolderHistoryEntry,
    selectedFolderHistoryText,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    loadFolderHistory,
    onRowFolderHistorySelect,
    onFolderHistorySelected,
  };
}
