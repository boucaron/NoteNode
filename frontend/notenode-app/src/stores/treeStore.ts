import { defineStore } from 'pinia';

import { buildTree, insertNodeIntoTree, removeNodeFromTree, renameNodeInTree } from '../features/tree/treeOps';
import { toTreeNode } from '../mappers/nodeMapper';
import type { NoteNode } from '../models/NoteNode';
import type { AppTreeNode, TreeIndex } from '../models/TreeNode';

/**
 * P4.4 (docs/P4-PLAN.md §E.1, `P4.4` row) — the ONE tree model the whole `/browse` view reads.
 *
 * `Risk R5` in the plan is the sentence "`nodeSelected` ↔ `nodeMap` ↔ `selectedKeys` ↔ `notesData`".
 * Before this pass those four were four separate declarations in `Browse.vue`'s `setup()`, kept in step
 * by hand, and there was a **fifth** one nobody kept in step: `moveNoteTreeData` / `moveNoteNodeMap`,
 * built by the same `fetchNodeTrees()` call and then never patched by node create/rename/delete. That is
 * defect **D-1** (walk step 11 — the Move-note dialog offers nodes that were deleted), and it is why this
 * store is the place where a tree exists at all: **one model, two views** (the sidebar tree and the
 * Move-note dialog's tree read the same array).
 *
 * What the store owns:
 *  - `roots` / `index` — the tree and its key index, holding the **same node objects** in both, which is
 *    how a rename or a delete reaches what `<q-tree>` is rendering without rebuilding anything;
 *  - `selectedKey` — one QTree node key (the shape `P4.fix-4` proved QTree reads, D-9);
 *  - `selectedNode` — a getter over the index, so it can never be a stale object the way `nodeSelected`
 *    was after a `Node → Refresh` (today a refresh rebinds `treeData`/`nodeMap` and leaves `nodeSelected`
 *    pointing at the previous tree's object — the handlers survived only because they look the id up again);
 *  - `moveTargetKey` / `moveTargetNode` — the Move-note dialog's selection, now on the same model.
 *
 * What it does **not** own: the requests. `loadTree()` takes the `NoteNode[]` the caller fetched; the
 * `NodeService` / `NoteService` calls stay where the error dialogs are (`Browse.vue` until `P4.5` moves
 * the dialogs), for the same reason `uiStore` kept theme side effects out of the store: a store that owns
 * state only is a store a unit test can drive without a network and without a DOM.
 */
export interface TreeState {
  roots: AppTreeNode[];
  index: TreeIndex;
  /** ONE key, not a collection — see the `P4.fix-4` record and the comment on the QTree source in `Browse.vue`. */
  selectedKey: string | null;
  /** The node the Move-note dialog has picked. Cleared when the dialog opens (`Browse.vue`). */
  moveTargetKey: string | null;
}

export const useTreeStore = defineStore('tree', {
  state: (): TreeState => ({
    roots: [],
    index: {},
    selectedKey: null,
    moveTargetKey: null,
  }),

  getters: {
    /** `null` when nothing is selected or the key is no longer in the tree (e.g. it was just deleted). */
    selectedNode(state): AppTreeNode | null {
      return state.selectedKey !== null ? (state.index[state.selectedKey] ?? null) : null;
    },

    moveTargetNode(state): AppTreeNode | null {
      return state.moveTargetKey !== null ? (state.index[state.moveTargetKey] ?? null) : null;
    },
  },

  actions: {
    /** Adopt a freshly built tree. Selection and notes are left alone, exactly as `loadNodeNodes()` left
     *  them: `Node → Refresh` never used to clear what the user had open. */
    loadTree(records: NoteNode[]) {
      const model = buildTree(records);

      this.roots = model.roots;
      this.index = model.index;
    },

    selectNodeKey(key: string | null) {
      this.selectedKey = key ?? null;
    },

    selectMoveTarget(key: string | null) {
      this.moveTargetKey = key ?? null;
    },

    /** Map a created `NoteNode` into the model and insert it (front of its parent's children, or front of
     *  the root list) — the two steps `confirmNewNode` used to do by hand through `updateNewNodeAppendChild`.
     *
     *  The handle handed back is the one the model holds, read back out of the index: Pinia state is reactive,
     *  so every other reader (`roots`, `selectedNode`, `moveTargetNode`, both layouts' `:tree-data`) gets Vue's
     *  proxy of that node, and a raw object would be a handle nobody else can compare it with. Same node,
     *  one identity — which is what `treeStore.test.ts` pins and what a rename patch depends on. */
    insertNode(record: NoteNode, parentKey: string | null): AppTreeNode {
      const node = toTreeNode(record, parentKey);

      insertNodeIntoTree({ roots: this.roots, index: this.index }, node, parentKey);

      return this.index[node.key];
    },

    renameNodeLabel(key: string, label: string): boolean {
      return renameNodeInTree(this.index, key, label);
    },

    /** Remove a node from the tree and the index. When it is the selected node (or the move target) the
     *  key goes with it — `confirmDeleteNode` already set `nodeSelected = null`, and leaving a stale
     *  `moveTargetKey` pointing at a node that no longer exists is the same class of bug as D-1. */
    removeNode(key: string): boolean {
      const removed = removeNodeFromTree({ roots: this.roots, index: this.index }, key);

      if (!removed) {
        return false;
      }

      if (this.selectedKey === key) {
        this.selectedKey = null;
      }

      if (this.moveTargetKey === key) {
        this.moveTargetKey = null;
      }

      return true;
    },
  },
});
