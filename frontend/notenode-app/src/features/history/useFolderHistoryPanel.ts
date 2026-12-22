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

/* The two word-functions this file used to own now live in ./historyActiveWords.ts (P5.2 row 1 commit 1, D18: a
 * refactor never rides a feature), 0 body line moved: this panel reads `folderHistoryActiveLine`, the pane
 * `folderHistoryActiveWords`. */

/**
 * The state and the request of the FOLDER half of the History dialog: the twin of `./useHistoryPanel.ts`, written
 * to be read beside it - rows, columns, one selection, one request, the network-error pair, and the plain text the
 * right-hand pane prints for the picked row.
 *
 * TEXT INSTEAD OF A PREVIEW: the twin owns a preview editor because `NoteHistory` carries a `content` field; a
 * saved folder state has none - only name, parent, date, active flag, operation, the row that replaced it - so
 * `selectedFolderHistoryText` prints the picked row's stored values as labelled lines (`rowText`), and
 * `./useHistoryPreview.ts` is neither imported nor called; no Vditor is built or mounted here.
 *
 * THE ONE ASK THE TWIN DOES NOT MAKE: a NAME LOOKUP. The ruling shows a row's `parentId`, and a bare identifier
 * is not readable, so `folderLabelFor` hands in the caller's tree as one function - the single read here, no
 * store. A tree that lacks the identifier answers the identifier itself: a history row can name a folder the live
 * tree no longer has (P5-PLAN sec 5 item 18); the identifier is the honest answer, not an empty cell.
 *
 * THE ORDER IS THE BACKEND'S: newest-first, tie broken by the row identifier (why the tie exists:
 * backend/src/main/java/com/notenode/backend/repository/NoteNodeHistoryRepository.java). Like its twin this panel
 * shows AND ticks the FIRST element, so the row on show and the row marked are one row.
 *
 * THE GUARD IS THIS PANEL'S OWN, for the twin's reason: `./useHistory.ts` decides that the dialog may open at all;
 * the panel adds nothing - no folder, no request, no error dialog.
 *
 * P5.10 paging: the answer is a PAGE, asked one page at a time with `TABLE_PAGE_SIZE`, state held by
 * `./useServerPage.ts`. Not cosmetic for the columns: `:rows-number` tells Quasar the rows are one page it must
 * not slice or sort, and the backend's paging rule refuses a caller's sort (backend/.../web/Paging.java), so
 * 0 column is `sortable` and the order is the one the query writes.
 */

/** What the caller hands this panel, and the whole of what it needs. */
export interface FolderHistoryPanelDeps {
  /** The folder the dialog was opened for: the tree's own selected node, read from its owner
   *  (`src/stores/treeStore.ts`'s `selectedNode`), or `null` when the tree has nothing selected. */
  folder: Ref<AppTreeNode | null>;
  /** The caller's tree as one read: an identifier in, the name it holds out, the identifier back when it holds none. */
  folderLabelFor: (nodeId: string | null | undefined) => string;
}

export function useFolderHistoryPanel(deps: FolderHistoryPanelDeps) {
  const { folder, folderLabelFor } = deps;

  /** The rows, in the order the answer gives them - ONE PAGE of them (P5.10). */
  const folderHistoryEntries = ref<NoteNodeHistory[]>([]);

  /** P5.10: the count of this folder's saved states and the page of them on screen. */
  const tablePage = useServerPage();

  /** The single selection, same shape as `useHistoryPanel`'s: the array QTable is handed through `:selected` +
   *  `@update:selected`, one row or none (D-13, P4-LOG sec 4). */
  const selectedFolderHistoryEntry = ref<NoteNodeHistory[]>([]);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  /** The folder's own five columns: name, the operation that wrote the row, its active flag, the folder that held
   *  it, and the date. Every `field` reads the raw value (the active flag stays a boolean even though its cell
   *  prints a word); the date keeps the note table's shape - raw field, cell printing the dialog's detailed
   *  formatter (P5-PLAN sec 3 fixes that text). 0 column is `sortable`, for the paging reason in the header. */
  /* `R8.3`: the five headers ASK the dictionary instead of spelling themselves; the list is a `computed` for the
   *  reason `useMenu.ts`'s model became one in STAGE B - a header built at creation time is a header a language
   *  press cannot move. `Name` reuses `common.name.label` (`R3`: one spelling). */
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
      // A `null` parent is the root, and an empty cell would read as a missing value rather than as the top of the
      // tree. `history.folder.parentTop.copy` is the row this cell and the detail line below both finish with.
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

  /** One saved state as plain text: the values the answer carries, each on its own line, the two the caller reads
   *  better than the row can (the folder it is about and its parent) named from the tree, and the date through the
   *  dialog's own formatter, the same call the table cell makes. An empty `parentId` is the root, and it says so. */
  const rowText = (row: NoteNodeHistory) => {
    // `R8.3`: the labels are dictionary rows and THE PADDING LIVES INSIDE EACH ROW: the block is a `<pre>` and its
    // column is the label's own width, so a code-padded width would be a width PER LANGUAGE. 0 values moved.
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

  /** The right-hand pane's text: the picked row, falling back to the newest one before the answer arrives. The
   *  fallback is also the no-saved-state path - an empty answer is a fact about the data, not a failure - and the
   *  opening tick makes the picked row the normal opening state. */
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
   * THE ONE REQUEST: `/notenodesHistory/{id}` through `src/api/endpoints/nodeService.ts` (the module owning every
   * other node request), prefix-free because `src/api/client.ts` carries the proxy prefix (D16, G44), unwrapped so
   * this reads rows. The `const url` line below is NOT a request: it is the network-error copy's argument and keeps
   * the `/api` prefix because it is the sentence the user reads (G27 / G44); `client.test.ts` counts it as such.
   */
  const loadFolderHistory = (pageNumber = 0) => {
    const node = folder.value;

    if (!node) {
      // Nothing selected, nothing to read: `showFolderHistory` in `./useHistory.ts` keeps this unreachable.
      return;
    }

    // REMAINS row 3 item 3 (2026-12-19 console strip): 5 debug console.log lines removed; 0 behavior moved.
    folderHistoryEntries.value = [];
    // P5.10: the count and the page leave with the rows, for the same reason the note twin does it.
    tablePage.clear();
    // The rows and the tick clear together (`FolderHistoryPane.vue` also clears on mount): a tick left by the
    // folder read before must not print beside this table, and an empty answer must leave nothing ticked.
    selectedFolderHistoryEntry.value = [];

    const url = '/api/notenodesHistory/' + node.key;

    NodeService.listNodeHistory(node.key, pageNumber, TABLE_PAGE_SIZE)
      .then(function (response) {
        if (response !== null && response !== undefined) {
          folderHistoryEntries.value = response.content;
          tablePage.loaded(pageNumber, response.totalElements);

          // This IS a selection: the newest saved state is what the pane prints AND what the table ticks (D-13);
          // on a paged table (P5.10) "the newest" is the first row of the page the dialog opens on.
          const newest = folderHistoryEntries.value[0];

          if (newest !== undefined) {
            selectedFolderHistoryEntry.value = [newest];
          }
        }
      })
      .catch(function (error) {
        console.error('Error ' + error);
        // `R8.3` group D's leftover, keyed: the two fragments of this copy are dictionary rows now, the address
        // sitting between them.
        networkErrorDialogMessage.value =
          msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error;
        showNetworkErrorDialog();
      });
  };

  /** P5.10: the table's own pager; the payload goes through the shared helper into the same `loadFolderHistory`
   *  every other path uses.
   *
   *  A payload naming the page already on screen asks NOTHING (the refusal `useAttachments.ts` and
   *  `./useHistoryPanel.ts` carry): the answer's own count makes Quasar emit `update:pagination` back, and obeying
   *  that echo re-reads the page just loaded. The refusal sits in the pager handler only; every other caller still
   *  clears and re-asks.
   */
  const onFolderHistoryPagination = (payload: { page?: number }) => {
    const requestedPage = tablePage.requestedPage(payload);

    // The echo names the page the last load answered: the table on screen IS the answer to that ask.
    if (requestedPage === tablePage.page.value) {
      return;
    }

    loadFolderHistory(requestedPage);
  };

  /** The ONE write both click routes converge on, D-13's rule unchanged: a row click and a checkbox tick both end
   *  with THAT row ticked, single selection; with no preview on this path the write IS the whole handler. */
  const selectFolderHistoryRow = (row: NoteNodeHistory) => {
    selectedFolderHistoryEntry.value = [row];
  };

  /** The row route: QTable emits `rowClick` and touches no selection of its own, so the write is what ticks the row. */
  const onRowFolderHistorySelect = (_evt: Event, row: NoteNodeHistory, _index: number) => {
    selectFolderHistoryRow(row);
  };

  /** The checkbox route, D-13's rule: an empty payload is QTable's own un-click of the row already ticked, so it
   *  re-asserts that row instead of emptying the selection. An empty payload with nothing selected before it selects
   *  nothing - no invented row (D21). */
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
