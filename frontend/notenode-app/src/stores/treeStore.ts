import { defineStore } from 'pinia';

import {
  buildTree,
  insertNodeIntoTree,
  markNodeInactiveInTree,
  removeNodeFromTree,
  renameNodeInTree,
} from '../features/tree/treeOps';
import { ancestorKeys, mergeKeys } from '../features/tree/expandKeys';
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
 *  - `moveTargetKey` / `moveTargetNode` — the Move-note dialog's selection, now on the same model;
 *  - `expandedKeys` — what is open (`P4.4b`, defect **D-10**). QTree's `expanded` is an ARRAY of node keys
 *    (`QTree.js:197`, commented `// v-model:expanded`) and when that prop is defined the component
 *    **delegates**: `localSetExpanded` (`QTree.js:1046-1086`) copies the set, applies the toggle and
 *    `emit('update:expanded', target)` instead of writing `innerExpanded`. So a one-way `:expanded` freezes
 *    the arrows — the click emits, nothing stores it, and QTree's own state never moves. This store is what
 *    stores it, and `revealNode()` is what opens the ancestors of a selection the user did not click.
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
  /** Open nodes, in the order they were opened. NEVER `null`: QTree seeds `innerExpanded` from this prop and
   *  builds a `Set` out of it (`QTree.js:253-255`), so an absent-or-null value is not a legal `expanded`. */
  expandedKeys: string[];
}

export const useTreeStore = defineStore('tree', {
  state: (): TreeState => ({
    roots: [],
    index: {},
    selectedKey: null,
    moveTargetKey: null,
    expandedKeys: [],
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
    /** Adopt a freshly built tree. Selection, expansion and notes are left alone, exactly as
     *  `loadNodeNodes()` left them: `Node → Refresh` never used to clear what the user had open, and keys of
     *  nodes that are gone simply stop matching anything (QTree prunes flags for keys not in its structure,
     *  `QTree.js:672-679`). */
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

    /** The other half of the two-way `expanded` binding: `@update:expanded` from both layouts lands here
     *  verbatim, because QTree already computed the new list — it is the parent that has to remember it. */
    setExpandedKeys(keys: string[] | null) {
      this.expandedKeys = keys ?? [];
    },

    /** Open the ancestors of `key` and nothing else (defect **D-10**): a node picked from the search dropdown,
     *  from a history/attachment jump (`findAndSelectNode`) or loaded by `onNodeSelect` after a refresh is
     *  otherwise selected invisibly — QTree renders a node's body only while an ancestor is expanded. The
     *  node's own key is deliberately NOT added: revealing must not silently open a subtree the user keeps
     *  collapsed, and a node is rendered by its ancestors, not by itself. */
    revealNode(key: string) {
      this.expandedKeys = mergeKeys(this.expandedKeys, ancestorKeys(this.index, key));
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

      // Under noUncheckedIndexedAccess an index read is `AppTreeNode | undefined` while the declared return type is
      // `AppTreeNode`. The invariant is `insertNodeIntoTree`'s own first line (`model.index[child.key] = child`,
      // treeOps.ts), which writes the key this read asks for - and it already throws when the PARENT is missing.
      // So this arm names the assumption the store has always made instead of letting a caller discover a silent
      // `undefined` later; the handle itself is still read out of the index, which is the identity every test of
      // this method pins (a raw object would not compare equal to the proxy every other reader holds).
      const inserted = this.index[node.key];

      if (!inserted) {
        throw new Error(`insertNode: '${node.key}' is missing from the tree index after insertion`);
      }

      return inserted;
    },

    renameNodeLabel(key: string, label: string): boolean {
      return renameNodeInTree(this.index, key, label);
    },

    /** THE MARKING-TWIN OF `removeNode` (2026-10-27, your word: "if 'Show deleted' is selected and you delete a note or
     *  a node, it is not shown while it should be shown"). Patch the flag `DELETE /notenodes/{id}` wrote onto the node
     *  the index and the rendered tree share, so a folder the delete marked keeps its place under its own parent,
     *  keeps its children under it, keeps the selection that was on it, and gains only the word `Deleted` and the
     *  strike `../components/TreePanel.vue` draws (`../features/trash/trashLabels.ts` reads the flag this line wrote).
     *  `removeNode` stays the OTHER answer, unchanged: with the tree tick off a marked folder is not in this model at
     *  all, because a tick decides what the two walks hand this store before the records reach it. Which of the two a
     *  delete uses is `../features/node/useNodeRenameAndDeleteDialogs.ts`'s, reading `src/stores/trashStore.ts`. */
    markNodeInactive(key: string): boolean {
      return markNodeInactiveInTree(this.index, key);
    },

    /** Remove a node from the tree and the index. When it is the selected node (or the move target) the
     *  key goes with it — `confirmDeleteNode` already set `nodeSelected = null`, and leaving a stale
     *  `moveTargetKey` pointing at a node that no longer exists is the same class of bug as D-1. The expanded
     *  list loses the key too, for the same reason: the store does not carry open-state for a node the tree
     *  no longer has (it is invisible to QTree either way, `QTree.js:672-679` prunes it). */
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

      this.expandedKeys = this.expandedKeys.filter((expanded) => expanded !== key);

      return true;
    },
  },
});
