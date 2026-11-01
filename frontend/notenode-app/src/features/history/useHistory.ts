import { ref, type Ref } from 'vue';

import type { Note } from '../../models/Note';
import type { useTreeStore } from '../../stores/treeStore';

/**
 * P4.7 (docs/P4-PLAN.md §E.1's `P4.7` row: `handleHistory`, `historyDialogVisible`, `showHistory`,
 * `closeDialogHistory` leave `Browse.vue`) — the half of the History feature `Browse.vue` owns: the dialog's
 * visibility, the rule about WHEN it may open, and the menu / layout command that asks for it. The dialog's own
 * state, its request and its preview are in `./useHistoryPanel.ts` + `./useHistoryPreview.ts`; the dialog component
 * itself moved to `features/history/HistoryDialog.vue`. A move: same `console` lines, same four conditions, same
 * order (`historyDialogVisible.value = true` before the log, as written).
 *
 * **The guard is the interesting part of this file, and it is load-bearing for `D-5`.** `showHistory` returns
 * without opening anything when the notes table has no selection — and since `P4.5a` (`0655fd5`) an un-tick is
 * reachable, so "select nothing, press History" is a real path a user takes. `docs/baseline/smoke-ui.md` step 12
 * records what must happen then: nothing loads, no dialog, no error. The `length > 1` arm is the same guard for the
 * multi-selection QTable could hand over — one note per history dialog, always.
 *
 * `handleHistory` keeps its name because the two layouts emit `@history` and `Browse.vue` binds it; the name is
 * also what `Browse.vue`'s `return { … }` still lists (gotcha G39's `TS18004` is what happens when a name the
 * template binds is dropped from that block).
 *
 * ## 2026-10-25, Piece B: this file is now the owner of BOTH ways in.
 *
 * The same dialog answers a note's saved versions and a folder's, and one dialog has one visibility flag - so this
 * composable owns that flag for both and adds the name that says which one was asked for. `historyTarget` is that
 * name: `'note'` for the notes-table route that already existed, `'node'` for the folder menu entry, and it is what
 * `HistoryDialog.vue` reads to decide which body to mount. It is written here, at the only two places that can open
 * this dialog, and nowhere else.
 *
 * THE FOLDER GUARD IS THE NOTE GUARD, spelled for the tree. The ruling this piece inherited is "nothing selected
 * means nothing opens": `showFolderHistory` returns before it touches the flag when the tree has no selection
 * (`src/stores/treeStore.ts`'s `selectedNode` answers `null` for that case, and it answers `null` for a key that is
 * no longer in the tree, which is what a deleted folder leaves behind). One folder per dialog, always, and this
 * route needs no `length > 1` arm because QTree holds exactly one selected key (decision D-9) - there is no
 * multi-selection a folder dialog could be handed.
 *
 * WHY THE FOLDER COMES FROM `treeStore` AS A DEP AND NOT FROM A NAME THIS FILE DECLARES: the tree's selection has
 * one owner (`src/stores/treeStore.ts`, decision D26 rule 2). A copy of it here would be a second account of what
 * the user picked, which is the shape defect D-1 was opened for. `useBrowseDialogViews.ts` already receives that
 * store as a dep for the node dialogs, so handing it one step further asks nothing new of anyone.
 */

/** What this owner needs from the callers, one name per owner. */
export interface HistoryDeps {
  /** The notes table's selection, read straight off `storeToRefs(notesStore)` in `Browse.vue` (`P4.4`): the ONE
   *  row a history dialog is allowed to describe. */
  selectedNote: Ref<Note[]>;
  /** The one tree (`P4.4`): `selectedNode` is the folder a folder-history dialog is allowed to describe, and `null`
   *  is the case the guard below answers by opening nothing. */
  treeStore: ReturnType<typeof useTreeStore>;
}

export function useHistory(deps: HistoryDeps) {
  const { selectedNote, treeStore } = deps;

  const historyDialogVisible = ref(false);

  /** Which saved-version list this dialog was opened for. `HistoryDialog.vue` mounts the folder body when it reads
   *  `'node'` and the note table plus its preview when it reads `'note'`; every write of it below happens at the
   *  moment the dialog is opened, so no read of it can see a leftover from the previous opening. */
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
    console.log('selectedNote = ' + JSON.stringify(selectedNote.value[0]));
  };

  /** Piece B's opener, the folder twin of `showHistory` and the guard the ruling asked for. It reads the tree's own
   *  selection through its owner and opens nothing when there is none: no dialog, no request, no error dialog - the
   *  same three "nothing happens" the notes-table route has always answered for the same case. */
  const showFolderHistory = () => {
    const folder = treeStore.selectedNode;

    if (folder === null) {
      return;
    }

    historyTarget.value = 'node';
    historyDialogVisible.value = true;
    console.log('selectedFolderNode = ' + JSON.stringify(folder));
  };

  const closeDialogHistory = () => {
    historyDialogVisible.value = false;
  };

  /** `Browse.vue`'s `handleHistory`, body unchanged: the Desktop/Mobile layout `@history` emit and nothing else. */
  const handleHistory = () => {
    console.log('History');
    showHistory();
  };

  /** The folder menu entry's handler (Piece B): the Node group's `History` item and nothing else. Its name follows
   *  the shipped idiom of the other node openers `handleNewNode` / `handleRenameNode` / `handleDeleteNode`, and the
   *  same menu-thunk indirection reaches it (`src/features/browse/useBrowseComposition.ts`). */
  const handleNodeHistory = () => {
    console.log('Node History');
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
