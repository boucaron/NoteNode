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

/* The two word-functions this file used to own live in ./historyActiveWords.ts now, one file serving both halves
 * of the dialog (P5.2 row 1 commit 1, D18: a refactor never rides a feature; why a file of its own is worth it is
 * measured in docs/P5.2-PLAN.md sec 11). This panel reads `folderHistoryActiveLine`, the pane reads
 * `folderHistoryActiveWords`, and 0 body line moved with the move. */

/**
 * The state and the request of the FOLDER half of the History dialog: the twin of `./useHistoryPanel.ts`, written
 * to be read beside it - rows, columns, one selection, one request, the network-error pair, and the plain text the
 * right-hand pane prints for the picked row.
 *
 * TEXT INSTEAD OF A PREVIEW. The twin owns a preview editor because `NoteHistory` carries a `content` field it
 * feeds to Vditor; a saved folder state has no text, only a name, a parent, a date, an active flag, the operation
 * that wrote the row and the link to the row that replaced it. So `selectedFolderHistoryText` prints the picked
 * row's stored values, one labelled line each (`rowText`): no Vditor is built or mounted here, and the preview
 * owner `./useHistoryPreview.ts` is neither imported nor called.
 *
 * THE ONE ASK THE TWIN DOES NOT MAKE: a NAME LOOKUP. A folder row's `parentId` is a field the ruling asked to show
 * and an identifier on its own is not something a person reads, so `folderLabelFor` hands in the caller's own tree
 * as one function - the single read this panel needs, and it reaches no store. A tree that does not hold the
 * identifier answers the identifier itself, because a history row can name a folder the live tree no longer has
 * (`docs/P5-PLAN.md` sec 5 item 18) and the identifier is the honest answer rather than an empty cell.
 *
 * THE ORDER OF THE ANSWER IS THE BACKEND'S: newest-first, tie broken by the row identifier, why that tie exists in
 * backend/src/main/java/com/notenode/backend/repository/NoteNodeHistoryRepository.java. Like its twin this panel
 * shows AND ticks the FIRST element of the answer, so the row on show and the row marked are one row.
 *
 * THE GUARD IS THIS PANEL'S OWN, for the twin's reason: `./useHistory.ts` is what decides that the dialog may open
 * at all, and the panel adds nothing - no folder, no request, no error dialog.
 *
 * P5.10 (the paging piece): the answer is a PAGE, asked one page at a time with `TABLE_PAGE_SIZE`, its state held
 * by `./useServerPage.ts`. That is not cosmetic for the columns below: `:rows-number` tells Quasar the rows it is
 * handed are one page it must not slice or sort, and the backend's own paging rule refuses a caller's sort
 * (backend/.../web/Paging.java), so 0 column is `sortable` and the order is the one the query writes.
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
   *  `@update:selected`, one row or none (D-13, docs/P4-LOG.md sec 4). */
  const selectedFolderHistoryEntry = ref<NoteNodeHistory[]>([]);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  /** The folder's own five columns: its name, the operation that wrote the row, its active flag, the folder that held
   *  it, and the date. Every `field` reads the raw value (the active flag stays a boolean read even though its cell
   *  prints a word) and the date keeps the note table's shape: a raw field, a cell printing the dialog's own detailed
   *  formatter (`docs/P5-PLAN.md` sec 3 fixes that text, folder included). 0 column is `sortable`, for the paging
   *  reason in this file's header. */
  /* `R8.3` THE HISTORY TRANCHE: the five headers below ASK the dictionary instead of spelling themselves, and the
   *  list is a `computed` rather than a `ref` for the reason `useMenu.ts`'s model became one in STAGE B -- a header
   *  built at creation time is a header a language press cannot move. `Name` reuses the row `common.name.label` the
   *  app already held (`R3`: one spelling), not a sixth copy of the word. */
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
    // `R8.3`: the labels of this block are dictionary rows and THE PADDING LIVES INSIDE EACH ROW rather than between
    // the label and the value. The block is a `<pre>` and its column is the label's own width, so a width the code
    // padded would be a width PER LANGUAGE. No padding logic was invented here and 0 of the values moved.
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

  /** The right-hand pane's text: the picked row, falling back to the newest one for the moment before the answer
   *  arrives. That fallback is the path answering the no-saved-state sentence when the answer carries no rows or the
   *  request failed - an empty answer is a fact about the data, not a failure - and the opening tick makes the
   *  picked row the normal opening state. */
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
   * THE ONE REQUEST: `/notenodesHistory/{id}` through `src/api/endpoints/nodeService.ts`, the module owning every
   * other node request, prefix-free because `src/api/client.ts` carries the proxy prefix (D16, G44), and unwrapped
   * by that module so this reads rows. The `const url` line below is NOT a request: it is the argument of the
   * network-error copy at the catch and keeps the `/api` prefix because it is the sentence the user reads (G27 /
   * G44); `src/api/client.test.ts` counts it among the named non-request literals.
   */
  const loadFolderHistory = (pageNumber = 0) => {
    const node = folder.value;

    if (!node) {
      // Nothing selected, nothing to read: `showFolderHistory` in `./useHistory.ts` keeps this unreachable.
      return;
    }

    // REMAINS row 3 item 3 (console strip): 5 debug console.log lines left here, 0 behavior moved beyond printing.
    folderHistoryEntries.value = [];
    // P5.10: the count and the page leave with the rows, for the same reason the note twin does it.
    tablePage.clear();
    // The rows and the tick clear together. `FolderHistoryPane.vue` clears the selection when it mounts; doing it here
    // too keeps this panel coherent on its own - a tick left by the folder read before must not print that folder's
    // values beside this table, and a load answering with nothing must leave nothing ticked.
    selectedFolderHistoryEntry.value = [];

    const url = '/api/notenodesHistory/' + node.key;

    NodeService.listNodeHistory(node.key, pageNumber, TABLE_PAGE_SIZE)
      .then(function (response) {
        if (response !== null && response !== undefined) {
          folderHistoryEntries.value = response.content;
          tablePage.loaded(pageNumber, response.totalElements);

          // This IS a selection: the newest saved state is what the pane prints AND what the table ticks, so from the
          // opening the row on show and the row marked are one row, a click moves both exactly as D-13 installed it,
          // and on a paged table (P5.10) "the newest" is the first row of the page the dialog opens on.
          const newest = folderHistoryEntries.value[0];

          if (newest !== undefined) {
            selectedFolderHistoryEntry.value = [newest];
          }
        }
      })
      .catch(function (error) {
        console.error('Error ' + error);
        // `R8.3` group D's leftover, keyed: the two fragments of this copy are dictionary rows now, the address
        // sitting between them. Only the spelling moved; the sentence the user reads is the shipped one.
        networkErrorDialogMessage.value =
          msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error;
        showNetworkErrorDialog();
      });
  };

  /** P5.10: the table's own pager. Quasar's payload is converted by the shared helper and the request then goes
   *  through the same `loadFolderHistory` every other path uses.
   *
   *  A payload naming the page already on screen asks NOTHING (the same refusal `useAttachments.ts` and
   *  `./useHistoryPanel.ts` carry): the answer's own count reaching the table makes Quasar emit `update:pagination`
   *  back, and obeying that echo re-reads the page just loaded. `tablePage.page` names it, and the refusal sits in
   *  the pager handler only - `loadFolderHistory` still clears and re-asks for every other caller.
   */
  const onFolderHistoryPagination = (payload: { page?: number }) => {
    const requestedPage = tablePage.requestedPage(payload);

    // The echo names the page the last load answered: the table on screen IS the answer to that ask.
    if (requestedPage === tablePage.page.value) {
      return;
    }

    loadFolderHistory(requestedPage);
  };

  /** The ONE write both click routes converge on, D-13's rule carried from the note table unchanged: a row click and
   *  a checkbox tick both end with THAT row ticked, single selection, exactly one tick, and with no preview to update
   *  on this path the write IS the whole handler. */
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
