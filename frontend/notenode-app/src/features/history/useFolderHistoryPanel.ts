import { computed, ref, type ComputedRef, type Ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { NodeService } from '../../api/endpoints/nodeService';
import type { NoteNodeHistory } from '../../models/NodeHistory';
import type { AppTreeNode } from '../../models/TreeNode';
import { formatDetailDate } from './formatHistoryDate';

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
 * shows the FIRST element of the answer when the dialog opens and nothing else - which row that is is a claim about
 * the backend, proven live on 2026-10-25 and pinned here only as "which element of the answer the dialog reads".
 *
 * THE GUARD IS THIS PANEL'S OWN. The note panel reads `selectedNote.value[0]` and returns when there is no row,
 * because `./useHistory.ts` is what decides the dialog may open at all. This panel keeps the same shape for the same
 * reason and adds nothing: no folder, no request, no error dialog.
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

  /** The rows, in the order the answer gives them. */
  const folderHistoryEntries = ref<NoteNodeHistory[]>([]);

  /** The single selection, the same shape `useHistoryPanel`'s is: an array Quasar's QTable is handed through
   *  `:selected` + `@update:selected`, holding one row or none (decision D-13, docs/P4-LOG.md sec 4). */
  const selectedFolderHistoryEntry = ref<NoteNodeHistory[]>([]);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  /** The folder's own columns, the five the ruling named - its name, the operation that wrote the row, its active
   *  flag, the folder that held it, and the date - beside the one date column the note table already has. The date
   *  column keeps the note table's shape: a `field` that reads the raw value and a cell that prints the dialog's own
   *  detailed formatter (the ruling in `docs/P5-PLAN.md` section 3 fixes that text, folder included). */
  const folderHistoryColumns = ref<QTableColumn[]>([
    {
      name: 'name',
      label: 'Name',
      field: (row: NoteNodeHistory) => row.name,
      align: 'left',
      sortable: true,
    },
    {
      name: 'operation',
      label: 'Operation',
      field: (row: NoteNodeHistory) => row.operation,
      align: 'left',
      sortable: true,
    },
    {
      name: 'active',
      label: 'Active',
      field: (row: NoteNodeHistory) => row.active,
      align: 'left',
      sortable: true,
    },
    {
      name: 'parent',
      label: 'Parent',
      // The root folder's rows carry no parent at all - the answer says `null` - and an empty cell would read as a
      // missing value rather than as the top of the tree, so the one case the data genuinely has says what it is.
      field: (row: NoteNodeHistory) => (row.parentId ? folderLabelFor(row.parentId) : 'top of the tree'),
      align: 'left',
      sortable: true,
    },
    {
      name: 'createDate',
      label: 'Created At',
      field: (row: NoteNodeHistory) => row.createDate,
      align: 'left',
      sortable: true,
    },
  ]);

  /** One saved state as plain text: the values the answer carries, each on its own line, with the two values the
   *  caller can read better than the row can (the folder the row is about and its parent) named from the tree. The
   *  date line is the dialog's own formatter, the same call the table cell makes. A row with nothing in `parentId` is
   *  the root, and it says so instead of printing nothing. */
  const rowText = (row: NoteNodeHistory) => {
    const lines = [
      'Name:      ' + row.name,
      'Folder:    ' + folderLabelFor(row.notenodeId),
      'Parent:    ' + (row.parentId ? folderLabelFor(row.parentId) : 'none: this folder is the top of the tree'),
      'Active:    ' + String(row.active),
      'Operation: ' + row.operation,
      'Created:   ' + formatDetailDate(row.createDate),
      'Row:       ' + row.id,
      'Replaced:  ' + (row.versionId ? row.versionId : 'nothing yet (this is the newest saved state)'),
    ];

    return lines.join('\n');
  };

  /** The right-hand pane's text. With nothing picked it shows the newest row, which is the same thing the note side
   *  does when its dialog opens; with a row picked it shows that row; with no rows at all it says there are none,
   *  because an empty answer is a fact about the data and not a failure. */
  const selectedFolderHistoryText: ComputedRef<string> = computed(() => {
    const picked = selectedFolderHistoryEntry.value[selectedFolderHistoryEntry.value.length - 1];
    const row = picked ?? folderHistoryEntries.value[0];

    if (row === undefined) {
      return 'This folder has no saved state to read.';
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
  const loadFolderHistory = () => {
    const node = folder.value;

    if (!node) {
      // Nothing selected, nothing to read: `./useHistory.ts`'s `showFolderHistory` is what keeps this from ever being
      // reached through the menu, and the guard stays here as well because the panel is the one that asks.
      return;
    }

    console.log('selectedFolderNode = ' + JSON.stringify(node));
    folderHistoryEntries.value = [];

    const url = '/api/notenodesHistory/' + node.key;

    NodeService.listNodeHistory(node.key)
      .then(function (response) {
        console.log(response);
        console.log('Success');

        if (response !== null && response !== undefined) {
          folderHistoryEntries.value = response;

          // The newest saved state is what the pane shows first, and it is NOT a selection: no row is ticked until a
          // click ticks one. The note twin writes the newest entry into its preview at the same point.
          const newest = folderHistoryEntries.value[0];

          if (newest !== undefined) {
            console.log('Folder history newest state: ' + newest.id);
          }
        }
      })
      .catch(function (error) {
        console.error('Error ' + error);
        networkErrorDialogMessage.value = 'URL was = ' + url + ' error = ' + error;
        showNetworkErrorDialog();
      });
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
