import { ref, type Ref } from 'vue';

import type { Note } from '../../models/Note';
import type { useTreeStore } from '../../stores/treeStore';

/**
 * The half of the History feature `Browse.vue` owns (P4.7): the dialog's visibility, the rule about WHEN it may
 * open, and the menu / layout command that asks for it. The dialog's own state, its request and its preview are in
 * `./useHistoryPanel.ts` + `./useHistoryPreview.ts`; the component itself in `./HistoryDialog.vue`.
 *
 * Pinned (D-5): the guard is the load-bearing part of this file. `showHistory` returns without opening anything
 * when the notes table has no selection - since P4.5a (0655fd5) an un-tick is reachable, so "select nothing, press
 * History" is a real path (docs/baseline/smoke-ui.md step 12: nothing loads, no dialog, no error). The `length > 1`
 * arm is the same guard for a multi-selection QTable could hand over - one note per history dialog, always.
 * `handleHistory` keeps its name because both layouts emit `@history` and `Browse.vue` binds it, and its
 * `return { … }` still lists it (G39's TS18004: a name a template binds, dropped from that block).
 *
 * Pinned (2026-10-25, Piece B): this file owns BOTH ways in. One dialog, one visibility flag, and `historyTarget`
 * is the name that says which was asked for: `'note'` for the notes-table route, `'node'` for the folder menu
 * entry. It is written at the only two places that can open this dialog, nowhere else, and `HistoryDialog.vue`
 * reads it to decide which body to mount.
 *
 * The folder guard is the note guard spelled for the tree: `showFolderHistory` returns before it touches the flag
 * when the tree has no selection - the store's `selectedNode` is `null` then, and also for a key no longer in the
 * tree (what a deleted folder leaves behind). One folder per dialog, always; no `length > 1` arm because QTree
 * holds exactly one selected key (D-9). The folder comes from `treeStore` as a dep, not a name declared here: the
 * tree's selection has one owner (D26 rule 2), and a copy here would be a second account of what the user picked -
 * the shape defect D-1 was opened for.
 */

/** What this owner needs from the callers, one name per owner. */
export interface HistoryDeps {
  /** The notes table's selection (`storeToRefs(notesStore)` in `Browse.vue`, P4.4): the ONE row a history dialog
   *  is allowed to describe. */
  selectedNote: Ref<Note[]>;
  /** The one tree (P4.4): `selectedNode` is the folder a folder-history dialog is allowed to describe, and `null`
   *  is the case the guard below answers by opening nothing. */
  treeStore: ReturnType<typeof useTreeStore>;
}

export function useHistory(deps: HistoryDeps) {
  const { selectedNote, treeStore } = deps;

  const historyDialogVisible = ref(false);

  /** Which saved-version list this dialog was opened for: `HistoryDialog.vue` mounts the folder body on `'node'`
   *  and the note table plus its preview on `'note'`. Written at the moment the dialog is opened, so no read of it
   *  can see a leftover from the previous opening. */
  const historyTarget = ref<'note' | 'node'>('note');

  /** `Browse.vue`'s `showHistory`, body unchanged. */
  const showHistory = () => {
    if (
      selectedNote.value === undefined ||
      selectedNote.value === null ||
      selectedNote.value.length === 0 ||
      selectedNote.value.length > 1
    ) {
      return;
    }
    // Show dialog box
    historyTarget.value = 'note';
    historyDialogVisible.value = true;
    // REMAINS row 3 item 3 (2026-12-19 console strip): 4 debug console.log lines removed here; 0 behavior moved.
  };

  /** Piece B's opener, the folder twin of `showHistory`: reads the tree's own selection through its owner and
   *  opens nothing when there is none - no dialog, no request, no error dialog, the same three "nothing happens"
   *  the notes-table route has always answered for the same case. */
  const showFolderHistory = () => {
    const folder = treeStore.selectedNode;

    if (folder === null) {
      return;
    }

    historyTarget.value = 'node';
    historyDialogVisible.value = true;
  };

  const closeDialogHistory = () => {
    historyDialogVisible.value = false;
  };

  /** `Browse.vue`'s `handleHistory`, body unchanged: the Desktop/Mobile layout `@history` emit and nothing else. */
  const handleHistory = () => {
    showHistory();
  };

  /** The folder menu entry's handler (Piece B): the Node group's `History` item and nothing else. Name follows the
   *  shipped idiom `handleNewNode` / `handleRenameNode` / `handleDeleteNode`; the same menu-thunk indirection
   *  reaches it (`src/features/browse/useBrowseComposition.ts`). */
  const handleNodeHistory = () => {
    showFolderHistory();
  };

  return {
    historyDialogVisible,
    historyTarget,
    showHistory,
    showFolderHistory,
    closeDialogHistory,
    handleHistory,
    handleNodeHistory,
  };
}
