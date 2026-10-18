import { ref } from 'vue';

import { NodeService } from '../../api/endpoints/nodeService';
import type { NoteNode } from '../../models/NoteNode';
import { useTreeStore } from '../../stores/treeStore';

/**
 * P4.5 — the three NODE dialogs and their confirm/cancel handlers, out of `Browse.vue`
 * (`docs/P4-PLAN.md` §E.1, `P4.5` row: "the 8 dialogs + their confirm handlers … → the two feature folders",
 * + store actions). The plan's glob for that new home is quoted in `Browse.vue`'s import comment instead of in
 * this block comment: an asterisk-slash run inside a block comment closes it, which is a parse error in a file
 * that reads fine at a glance.
 *
 * | dialog | open | confirm | cancel |
 * |---|---|---|---|
 * | New node | `handleNewNode` | `confirmNewNode` | `cancelNewNode` |
 * | Rename node | `handleRenameNode` | `confirmNodeRename` | `cancelNodeRename` |
 * | Delete node | `handleDeleteNode` | `confirmDeleteNode` | `cancelDeleteNode` |
 *
 * Nothing here reaches into the editor: a node dialog only ever asks `treeStore` for the selected node and
 * `NodeService` for the write, so this file has exactly two deps and no `NoteEditorPort`. That is the whole
 * reason the note half and the node half are two composables and not one — the note dialogs are the ones
 * that reach past their own dialog into the live editor.
 *
 * The bodies moved as they were (same `alert()` copy, same `console` lines, same order of `treeStore` calls,
 * same `finally` that closes the dialog). The one cosmetic change is that the two lines
 * `networkErrorDialogMessage.value = …` + `showNetworkErrorDialog()` — and, in `confirmDeleteNode`, the pair
 * `networkErrorDialogMessage.value = …` + `networkErrorDialogVisible.value = true` — are now the single
 * `showNetworkError(message)` call `Browse.vue` supplies: setting the message and opening the dialog is what
 * that helper always did.
 *
 * **`confirmNewNode`'s empty-name path still leaves the dialog open** (`alert` + `return`, before the
 * `try`/`finally` that closes it) while `confirmNodeRename`'s does too. That is the shipped behaviour of
 * both handlers, reproduced on purpose, not an oversight of the move.
 *
 * Historical note that moved here with the code it describes (`P4.4` deleted these while it owned this area;
 * the grep was the evidence — gotcha **G38**'s rule):
 *  - `rebuildNodeMap` was already a commented-out helper referencing `nodeMap`;
 *  - `computeBreadcrumb()` / `breadcrumbItems` had no consumer: grepping `breadcrumb` in `Browse.vue` found
 *    the definition and the `return { … }` entry only, never the template — a PrimeVue-era breadcrumb model
 *    Quasar never rendered, and the last reader of `nodeMap`'s `parentId` walk.
 * Deleting them is also what made the `any` on their labels disappear.
 */
export interface NodeDialogDeps {
  /** The one tree (`P4.4`): `selectedNode` is what every node handler acts on, `insertNode` /
   *  `renameNodeLabel` / `removeNode` are the writes, and the Move-note dialog reads the same array — which
   *  is what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNodeDialogs(deps: NodeDialogDeps) {
  const { treeStore, showNetworkError } = deps;

  const newNodeDialogVisible = ref(false);
  const newNodeInput = ref('');

  const deleteNodeDialogVisible = ref(false);

  const renameNodeDialogVisible = ref(false);
  const renameNodeInput = ref('');

  /* ------------------------------------------------------------------ *
   * New node
   * ------------------------------------------------------------------ */

  const handleNewNode = () => {
    console.log('NewNode ');
    newNodeDialogVisible.value = true;
  };

  const cancelNewNode = () => {
    console.log('NewNode canceled');
    newNodeDialogVisible.value = false;
  };

  /**
   * `updateNewNodeAppendChild` moved to `treeOps.insertNodeIntoTree` (via `treeStore.insertNode`) in `P4.4`:
   * the index write, the "Tree corruption: parent not found" guard and the **unshift** into the parent's
   * children (or the root list) are the same three steps, in the same order, in one atomic operation the
   * index and the tree can never drift apart from.
   */
  const confirmNewNode = async (title: string) => {
    const name = title?.trim();

    if (!name) {
      alert('The name cannot be empty!');
      return;
    }

    const parent = treeStore.selectedNode ? treeStore.selectedNode.key : null;

    const node: NoteNode = {
      id: null,
      name,
      parentId: parent,
      createDate: new Date().toISOString(),
      active: true,
    };

    try {
      const created = await NodeService.createNode(node);

      if (!created?.id) return;

      node.id = created.id;

      treeStore.insertNode(node, parent);
    } catch (error) {
      console.error('Error creating node:', error);

      showNetworkError(`Failed to create node`);
    } finally {
      newNodeDialogVisible.value = false;
    }
  };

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
    newNodeDialogVisible,
    newNodeInput,
    handleNewNode,
    confirmNewNode,
    cancelNewNode,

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
