import { ref } from 'vue';

import { NodeService } from '../../api/endpoints/nodeService';
import { isLastRootNode } from '../tree/rootRules';
import { useTreeStore } from '../../stores/treeStore';

/**
 * P4.5b (decision **D23**, docs/P4-PLAN.md §B) — the Rename node dialog and the Delete node dialog, split out of
 * `useNodeDialogs.ts` with the New node dialog (now `./useNewNodeDialog.ts`) when that file reached 262 lines,
 * past the <= 250 budget for a non-test source file. These two are the node dialogs that act on a node the tree
 * ALREADY has: each reads `treeStore.selectedNode` and addresses it by the handle it already carries —
 * `data.id` for the rename, `key` for the delete — and neither one builds a `NoteNode`, which is why this file
 * imports no model. `./useNodeDialogs.ts` stays the one entry point `Browse.vue` calls.
 *
 * The bodies are `P4.5`'s, moved as they were: same `alert()` copy, same `console` lines, same order of
 * `treeStore` calls, same `finally` that closes the dialog. The **D-12** prefill (`renameNodeInput.value =
 * node.label;`) travels with `handleRenameNode`, with the comment that explains why a tree node has a `label`
 * and never a top-level `name`; `treeStore.test.ts` keeps its pins on that line and follows it here.
 *
 * Quirks pinned here, not fixed (`P4` is behaviour-preserving, docs/P4-PLAN.md §C): `confirmNodeRename('')`
 * alerts and returns BEFORE the `finally` that closes it, so its dialog stays OPEN; so does `confirmDeleteNode`
 * with nothing selected, which also sends nothing.
 *
 * WHAT STOPPED BEING A QUIRK AT P5.14 (candidate D-30, the protected root, logs/p5_f112_answer_d30_ruling.txt):
 * `handleDeleteNode` used to open its dialog whether or not anything was selected. It still opens on an empty
 * selection - that half is untouched and still pinned - but it no longer opens for THE LAST ROOT: the tree cannot be
 * left without a root, because a note needs a node to hang under (the backend's own guard is the authority, backend
 * commit 606e77e, and its answer is a 409 a user would otherwise see as the generic network-error dialog). The check
 * is one call to `../tree/rootRules.ts`, which spells the rule off the tree model and not off a uuid.
 */

export interface NodeRenameAndDeleteDeps {
  /** The one tree (`P4.4`): `selectedNode` is what both handlers act on, `renameNodeLabel` / `removeNode` are
   *  the writes, and the Move-note dialog reads the same array — which is what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNodeRenameAndDeleteDialogs(deps: NodeRenameAndDeleteDeps) {
  const { treeStore, showNetworkError } = deps;

  const renameNodeDialogVisible = ref(false);
  const renameNodeInput = ref('');

  const deleteNodeDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * Rename node
   * ------------------------------------------------------------------ */

  const handleRenameNode = () => {
    console.log('RenameNode');

    const node = treeStore.selectedNode;

    if (node !== null && node !== undefined) {
      /* D-12 (found by P4.4's typed tree model, closed in P4.4c). The dialog is supposed to open prefilled
         with the node's name and it never once has: a tree node carries `label` plus `data.name` and has
         never carried a top-level `name`, so the only thing this could read was a literal empty string.
         `QTreeNode`'s index signature (`Record<string, any>`, quasar/dist/types/api/qtree.d.ts) is the
         whole reason a `.name` on it compiled for its entire life. The prefill mechanism inside
         `RenameNodeDialog` (watch `modelValue` -> `props.title`) always worked; it was this line that fed
         it nothing.

         `label` is the name: `toTreeNode()` copies `NoteNode.name` into it, and
         `treeStore.renameNodeLabel` writes BOTH `label` and `data.name` on the object the index and the
         tree share — so a rename is reflected the next time the dialog opens. `treeStore.test.ts` pins the
         model facts (a node has a `label`, has no top-level `name`, and a rename reaches both halves). */
      renameNodeInput.value = node.label;
      renameNodeDialogVisible.value = true;
    }
  };

  const cancelNodeRename = () => {
    console.log('RenameNode canceled');
    renameNodeDialogVisible.value = false;
  };

  /**
   * `updateTreeNodeField` moved to `treeOps.renameNodeInTree` (via `treeStore.renameNodeLabel`) in `P4.4`:
   * the two writes are the same (`label` for the rendered tree, `data.name` for the model behind it) and they
   * run on the object the tree is holding, because the index and the tree share node identity.
   */
  const confirmNodeRename = async (title: string) => {
    const newTitle = title?.trim();

    if (!newTitle) {
      alert('The title cannot be empty!');
      return;
    }

    const node = treeStore.selectedNode;

    if (!node?.data?.id) {
      console.warn('No node selected or invalid node');
      return;
    }

    const nodeId = node.data.id;

    console.log('Rename confirmed:', newTitle);

    try {
      await NodeService.renameNode(nodeId, newTitle);

      console.log('Rename success');

      // update the one tree — the sidebar and the Move-note dialog read the same object
      treeStore.renameNodeLabel(nodeId, newTitle);
    } catch (error) {
      console.error('Rename error:', error);

      showNetworkError(`Failed to rename node (id=${nodeId})`);
    } finally {
      renameNodeDialogVisible.value = false;
    }
  };

  /* ------------------------------------------------------------------ *
   * Delete node
   * ------------------------------------------------------------------ */

  const handleDeleteNode = () => {
    // P5.14 (D-30, THE PROTECTED ROOT): refused here, at the opener, so the confirm dialog never opens for something
    // the app cannot do - the same reasoning P5.8 commit 5 recorded for the 255 cap, where refusing the action in the
    // control is the difference between never seeing an error and losing your work. An EMPTY selection still opens
    // (that answer is confirmDeleteNode's problem, unchanged and still pinned).
    const selected = treeStore.selectedNode;

    if (selected !== null && isLastRootNode(treeStore, selected.key)) {
      alert('The root node cannot be deleted: the tree needs a root.');
      return;
    }

    deleteNodeDialogVisible.value = true;
  };

  const cancelDeleteNode = () => {
    console.log('DeleteNode canceled');
    deleteNodeDialogVisible.value = false;
  };

  const confirmDeleteNode = async () => {
    console.log('ConfirmDeleteNode triggered');

    const node = treeStore.selectedNode;

    if (!node) return;

    // The `typeof node === 'string'` branch this line used to have was dead code: `selectedNode` is
    // `treeStore.selectedNode`, a getter over the index, and the only writer of `selectedKey` puts a key
    // in it. Nothing ever put a bare string in here.
    const key = node.key;

    if (!key) return;

    if (!treeStore.selectedNode) {
      console.error('Node not found in the tree index:', key);
      return;
    }

    // P5.14 (D-30, THE PROTECTED ROOT): the same rule the opener applies, applied again here. The rule lives in ONE
    // place (../tree/rootRules.ts); this is the same guard at the other end of the same action, so the refuse does
    // not depend on which door was used. The backend remains the authority - it answers 409 (backend commit 606e77e).
    if (isLastRootNode(treeStore, key)) {
      alert('The root node cannot be deleted: the tree needs a root.');
      deleteNodeDialogVisible.value = false;
      return;
    }

    try {
      await NodeService.deleteNode(key);

      console.log('Node deleted successfully');

      // P4.4: one call replaces `TreeService.removeNode({ key, parentId, treeData, nodeMap })` plus
      // `nodeMap.delete(key)` plus `nodeSelected.value = null`. treeOps splices the node out of its
      // parent's children (or out of the root list) and out of the index; treeStore clears the selection
      // when the node that disappears IS the selected one — and the move target too, which is the D-1
      // bug the Move-note dialog used to be able to keep.
      treeStore.removeNode(key);
    } catch (error) {
      console.error('Delete error:', error);

      showNetworkError(`Error deleting node: ${String(error)}`);
    } finally {
      deleteNodeDialogVisible.value = false;
    }
  };

  return {
    renameNodeDialogVisible,
    renameNodeInput,
    handleRenameNode,
    confirmNodeRename,
    cancelNodeRename,

    deleteNodeDialogVisible,
    handleDeleteNode,
    confirmDeleteNode,
    cancelDeleteNode,
  };
}
