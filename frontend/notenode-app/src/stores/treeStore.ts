import { defineStore } from 'pinia';

import {
  buildTree,
  insertNodeIntoTree,
  markNodeInactiveInTree,
  removeNodeFromTree,
  renameNodeInTree,
} from '../features/tree/treeOps';
import { ancestorKeys, mergeKeys } from '../features/tree/expandKeys';
import {
  folderSelectionIsHidden,
  markingClearsTheTarget,
  type ClearedSelectionReason,
} from '../features/trash/clearedSelection';
import { folderRowIsDeleted } from '../features/trash/deletedSelection';
import { toTreeNode } from '../mappers/nodeMapper';
import type { NoteNode } from '../models/NoteNode';
import type { AppTreeNode, TreeIndex } from '../models/TreeNode';

/**
 * The ONE tree model the whole `/browse` view reads: one model, two views. The sidebar tree and the
 * Move-note dialog's tree read the same array, because a second tree that node create/rename/delete never
 * patched is defect D-1 (a dialog offering nodes that were deleted).
 *
 * What the store owns:
 *  - `roots` / `index` - the tree and its key index, holding the SAME node objects in both, which is how a
 *    rename or a delete reaches what `<q-tree>` renders without rebuilding anything;
 *  - `selectedKey` - one QTree node key (D-9); `selectedNode` - a getter over the index, so it can never be
 *    a stale object the way a selection kept aside from the tree was after a refresh;
 *  - `moveTargetKey` / `moveTargetNode` - the Move-note dialog's pick, on the same model;
 *  - `expandedKeys` (D-10) - what is open. When QTree's `expanded` prop is defined the component delegates:
 *    it emits `update:expanded` instead of writing its own `innerExpanded`, so a one-way `:expanded`
 *    freezes the arrows unless the parent remembers the list. This store is that memory, and `revealNode()`
 *    opens the ancestors of a selection the user did not click.
 *
 * What it must never own: the requests. `loadTree()` takes the `NoteNode[]` the caller fetched and the
 * service calls stay where the error dialogs are, so a unit test can drive this store without a network and
 * without a DOM.
 *
 * P5.2 row 1 pin 3 - the folder half of "a selection may not survive its own row being hidden or marked: it
 * clears, and the panel says so". A key left behind by the load that made it meaningless let the next load
 * find a pick already waiting for it. The rule and its wording are `../features/trash/clearedSelection.ts`'s;
 * this store owns the ONE name and answers it at the moments it already owns; `TreePanel.vue` prints it.
 * What pin 3 did NOT change: a marked folder that is STILL IN THE MODEL keeps its pick, because that pick is
 * what the folder `Restore` entry reads.
 */
export interface TreeState {
  roots: AppTreeNode[];
  index: TreeIndex;
  /** ONE key, not a collection: the single-key shape QTree reads (D-9). */
  selectedKey: string | null;
  /** The node the Move-note dialog has picked. Cleared when the dialog opens. */
  moveTargetKey: string | null;
  /** Open nodes, in the order they were opened. NEVER `null`: QTree seeds `innerExpanded` from this prop and
   *  builds a `Set` out of it (`QTree.js:253-255`), so an absent-or-null value is not a legal `expanded`. */
  expandedKeys: string[];
  /** P5.2 row 1 pin 3: WHY this tree holds no pick when the reason is one this application caused. `''`
   *  means there is nothing to say - nothing left the tree, or what left was a live folder, which has always
   *  left in silence. The names are `../features/trash/clearedSelection.ts`'s; the ONE reader is
   *  `src/components/TreePanel.vue`, reaching it through `storeToRefs` and copying nothing (D26 rule 2). It
   *  is deliberately NOT the same name as `src/stores/notesStore.ts`'s: that table clears its pick on every
   *  load (D-8) and this one does not, so one sentence cannot cover two tables with different clears. */
  selectionClearedReason: ClearedSelectionReason | '';
}

export const useTreeStore = defineStore('tree', {
  state: (): TreeState => ({
    roots: [],
    index: {},
    selectedKey: null,
    moveTargetKey: null,
    expandedKeys: [],
    selectionClearedReason: '',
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
    /** Adopt a freshly built tree. EXPANSION is left alone: a refresh never closed what the user had open,
     *  and keys of nodes that are gone simply stop matching anything (QTree prunes its flags for keys outside
     *  its structure).
     *
     *  SELECTION IS NOT left alone. Two questions, both asked BEFORE the new model is written - after the
     *  write the old model is gone and neither can be answered: is the folder this sidebar was picking absent
     *  from what is about to be drawn, and was it one the delete marked? A MARKED folder the new model HOLDS
     *  keeps its pick - that is the pick the folder `Restore` entry reads. A key whose folder is absent goes,
     *  marked or not, and only the marked case names a reason: a live folder that left with the walk has
     *  always left in silence (the same split `../features/trash/clearedSelection.ts` wrote for the rows). The
     *  move target goes with the same load, with one extra way to go: a target the new model HOLDS and has
     *  MARKED cannot receive a move either, which is what both move pickers already answer at the pick. */
    loadTree(records: NoteNode[]) {
      const model = buildTree(records);

      const hidden = folderSelectionIsHidden(this.selectedNode, model.index);
      const pickedKey = this.selectedKey;
      const targetKey = this.moveTargetKey;
      const targetRow = targetKey === null ? undefined : model.index[targetKey];

      this.roots = model.roots;
      this.index = model.index;

      if (pickedKey !== null && model.index[pickedKey] === undefined) {
        this.selectedKey = null;
      }

      if (targetKey !== null && (targetRow === undefined || folderRowIsDeleted(targetRow))) {
        this.moveTargetKey = null;
      }

      this.setSelectionClearedReason(hidden ? 'hidden' : '');
    },

    /** THE ONE WRITER OF THE NAME (decision D26 rule 2, the shape `src/stores/notesStore.ts` uses for the
     *  same rule on the other table): every clear and every pick of the tree that can retire the notice goes
     *  through this action, so no reader holds a private copy and no second line can wipe it. `''` is not a
     *  clearing, it is "there is nothing to say", which is what makes the panel line disappear. */
    setSelectionClearedReason(reason: ClearedSelectionReason | '') {
      this.selectionClearedReason = reason;
    },

    /** A tree pick made or un-made retires the notice: the sentence answers "why is nothing picked", and a
     *  pick - or an un-pick the user asked for, which names no row - has stopped that question. The MOVE-target
     *  pick is another pick and retires nothing here: both move pickers refuse a marked folder where they take
     *  it, and the Move dialog's own shipped alert says the rest. */
    selectNodeKey(key: string | null) {
      this.selectedKey = key ?? null;

      this.setSelectionClearedReason('');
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
     *  the root list). The handle handed back is the one the model holds, read back out of the index: Pinia
     *  state is reactive, so every other reader (`roots`, `selectedNode`, `moveTargetNode`, both layouts'
     *  `:tree-data`) gets Vue's proxy of that node and a raw object would be a handle nobody else can compare
     *  it with. Same node, one identity - which a rename patch depends on. */
    insertNode(record: NoteNode, parentKey: string | null): AppTreeNode {
      const node = toTreeNode(record, parentKey);

      insertNodeIntoTree({ roots: this.roots, index: this.index }, node, parentKey);

      // Under noUncheckedIndexedAccess an index read is `AppTreeNode | undefined` while the declared return
      // type is `AppTreeNode`. The invariant is `insertNodeIntoTree`'s own first line (`model.index[child.key]
      // = child`, treeOps.ts), which writes the key this read asks for, and it already throws when the PARENT
      // is missing. So this arm names the assumption the store has always made instead of letting a caller
      // discover a silent `undefined` later; the handle is still read out of the index, which is the identity
      // every test of this method pins.
      const inserted = this.index[node.key];

      if (!inserted) {
        throw new Error(`insertNode: '${node.key}' is missing from the tree index after insertion`);
      }

      return inserted;
    },

    renameNodeLabel(key: string, label: string): boolean {
      return renameNodeInTree(this.index, key, label);
    },

    /** THE MARKING-TWIN OF `removeNode`. Patch the flag `DELETE /notenodes/{id}` wrote onto the node the
     *  index and the rendered tree share, so a folder the delete marked keeps its place under its own parent,
     *  keeps its children under it, keeps the selection that was on it, and gains only the word `Deleted` and
     *  the strike `../components/TreePanel.vue` draws (`../features/trash/trashLabels.ts` reads the flag this
     *  line wrote). `removeNode` stays the OTHER answer, unchanged: with the tree tick off a marked folder is
     *  not in this model at all, because the tick decides what the two walks hand this store. Which of the two
     *  a delete uses is `../features/node/useNodeRenameAndDeleteDialogs.ts`'s. */
    markNodeInactive(key: string): boolean {
      const marked = markNodeInactiveInTree(this.index, key);

      if (!marked) {
        return false;
      }

      /* THE SELECTION STAYS (the ruling in this action's header). THE MOVE TARGET DOES NOT: a folder the
         delete marked is not a destination either Move dialog takes - `../browse/useBrowseTreeWiring.ts`'s
         `onMoveNoteSelect` and `../move/useMoveFolderDialog.ts`'s `onMoveFolderTargetSelect` each answer a pick
         of one as NO pick - so a target left held through its own marking is the stale target `removeNode`
         calls "the same class of bug as D-1", for the case `removeNode` never sees: a ticked tree MARKS the
         row instead of splicing it out. It writes no sentence: the tree's own pick is untouched, so there is
         nothing for the panel to explain. */
      if (markingClearsTheTarget(this.moveTargetNode, key)) {
        this.moveTargetKey = null;
      }

      return true;
    },

    /** Remove a node from the tree and the index. When it is the selected node (or the move target) the key
     *  goes with it: a stale `moveTargetKey` pointing at a node that no longer exists is the same class of bug
     *  as D-1. The expanded list loses the key too - this store carries no open-state for a node the tree no
     *  longer has (QTree prunes it either way). */
    removeNode(key: string): boolean {
      const removed = removeNodeFromTree({ roots: this.roots, index: this.index }, key);

      if (!removed) {
        return false;
      }

      if (this.selectedKey === key) {
        this.selectedKey = null;

        // The tick-off answer of `confirmDeleteNode`: the row removed is the row the delete just marked, so
        // the folder that left IS the folder this application marked out of the tree - the 'marked' half of the
        // rule, the twin of `src/stores/notesStore.ts`'s `removeRow`. A folder leaving BESIDE the pick leaves
        // the pick alone and still says nothing.
        this.setSelectionClearedReason('marked');
      }

      if (this.moveTargetKey === key) {
        this.moveTargetKey = null;
      }

      this.expandedKeys = this.expandedKeys.filter((expanded) => expanded !== key);

      return true;
    },
  },
});
