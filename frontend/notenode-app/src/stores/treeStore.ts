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
 *
 * P5.2 ROW 1 PIN 3 (2026-11-02, docs/P5.2-PLAN.md section 10 item 2, carried by item 3's pin) put the FOLDER half of "a
 * selection may not survive its own row being hidden or marked - it clears, and the panel says so" here, because this store
 * is the only place either pick of the tree exists. The shape was read live and not imagined:
 * `docs/P5-ITEM26-STOP-20261031-1640.md` finding 3 watched a marked folder come back ALREADY SELECTED after a tick-off /
 * tick-on ("a menu can act on a selection that is not on screen"), and this file's own `loadTree` header promised it: a
 * sentence saying selection "is left alone" was written when leaving a key behind looked harmless, because the getters
 * answer `null` for a key the index does not have. It was not harmless: the key survived the load that made it meaningless,
 * so the next load that brought the folder back found a pick waiting for it. Pin 2 (`ad3959f`) closed the same rule for the
 * notes table; `2efa8ff` and `62056d3` recorded those pins. The rule itself is `../features/trash/clearedSelection.ts`'s,
 * its wording is that file's, this store owns the ONE name and answers it at the moments it already owns, and
 * `src/components/TreePanel.vue` prints it. What pin 3 deliberately did NOT change is the older ruling this store already
 * carries: a marked folder that is STILL IN THE MODEL keeps the selection on it (your word of 2026-10-27,
 * `markNodeInactive`'s header), because that pick is what the folder `Restore` entry reads.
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
  /** P5.2 row 1 pin 3 (2026-11-02): WHY this tree holds no pick, when the reason is one this application caused.
   *  `''` means there is nothing to say - nothing left the tree, or what left was a live folder, which has always left in
   *  silence. The two names, and every sentence printed from them, are `../features/trash/clearedSelection.ts`'s; the ONE
   *  reader is `src/components/TreePanel.vue`, which reaches it through `storeToRefs` and copies nothing (D26 rule 2, the
   *  same reach `src/features/history/FolderHistoryPane.vue` uses on this store and this panel already uses on
   *  `src/stores/trashStore.ts`). It is the shape `src/stores/notesStore.ts`'s `selectionClearedReason` of pin 2 has for the
   *  other table, and the two are deliberately NOT one name: the notes table clears its pick on every load (`P4.3b`'s D-8)
   *  and this one does not, and one sentence cannot be shared by two tables with different clears. */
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
    /** Adopt a freshly built tree. EXPANSION is left alone exactly as `loadNodeNodes()` always left it: a refresh never
     *  closed what the user had open, and keys of nodes that are gone simply stop matching anything (QTree prunes flags for
     *  keys not in its structure, `QTree.js:672-679`).
     *
     *  SELECTION IS NO LONGER LEFT ALONE, and this paragraph is the re-pointing of the sentence that used to promise it
     *  (P5.2 row 1 pin 3, 2026-11-02 - the folder half of the rule `ad3959f` wrote for the notes table, and the defect
     *  `docs/P5-ITEM26-STOP-20261031-1640.md` finding 3 read in the owner's tab on 2026-10-31). Two questions, both asked
     *  BEFORE the new model is written, because after the write the old model is gone and neither can be answered: is the
     *  folder this sidebar was picking absent from what is about to be drawn, and was it one the delete marked? A MARKED
     *  folder the new model HOLDS keeps its pick - your word of 2026-10-27, kept whole, and it is that pick the folder
     *  `Restore` entry reads. A key whose folder is absent goes, marked or not; only the marked case gets a sentence,
     *  because a live folder that left with the walk has been dropped in silence since this store existed (the same split
     *  `../features/trash/clearedSelection.ts` wrote for the rows). The Move target goes with the same load, with one extra
     *  way to go: a target the new model HOLDS and has MARKED cannot receive a move either - which is what both move pickers
     *  already answer at the pick, and what this answers for a pick made before the marking happened. */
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

    /** THE ONE WRITER OF THE NAME (decision D26 rule 2, the shape `src/stores/notesStore.ts` uses for the same rule on the
     *  other table): every clear and every pick of the tree that can retire the notice goes through this action, so no
     *  reader holds a private copy of it and no second line can wipe it. `''` is not a clearing, it is "there is nothing to
     *  say", which is what makes the panel line disappear when the folder is back on show or the user has picked something. */
    setSelectionClearedReason(reason: ClearedSelectionReason | '') {
      this.selectionClearedReason = reason;
    },

    /** A tree pick made or un-made retires the notice: the sentence answers "why is nothing picked", and a pick - or an
     *  un-pick the user asked for, which names no row - has stopped that question. The MOVE-target pick is another pick and
     *  retires nothing here: it is answered where it is taken (`onMoveNoteSelect` and `onMoveFolderTargetSelect` both refuse
     *  a marked folder) and said, when nothing is picked, by the Move dialog's own shipped alert. */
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
      const marked = markNodeInactiveInTree(this.index, key);

      if (!marked) {
        return false;
      }

      /* THE SELECTION STAYS (the ruling above, and your word of 2026-10-27 in this action's own header). THE MOVE TARGET
         DOES NOT: a folder the delete marked is not a destination either Move dialog takes -
         `../browse/useBrowseTreeWiring.ts`'s `onMoveNoteSelect` and `../move/useMoveFolderDialog.ts`'s
         `onMoveFolderTargetSelect` each answer a pick of one as NO pick - so a target left held through its own marking is
         the stale target `removeNode`'s comment below calls "the same class of bug as D-1", for the case `removeNode` never
         sees: a ticked tree MARKS the row instead of splicing it out. Pin 3 re-pointed the test row that used to pin the
         opposite half of this line, and named which half it was ever about. It writes no sentence: the tree's own pick is
         untouched, so there is nothing for the panel to explain. */
      if (markingClearsTheTarget(this.moveTargetNode, key)) {
        this.moveTargetKey = null;
      }

      return true;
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

        // P5.2 row 1 pin 3: this is the tick-off answer of `confirmDeleteNode`, which removes the row the delete just
        // marked, so the folder that left IS the folder this application marked out of the tree - the 'marked' half of the
        // rule, the twin of `src/stores/notesStore.ts`'s `removeRow`. A folder leaving BESIDE the pick still leaves the pick
        // alone and still says nothing, which is what `src/stores/treeStore.test.ts` has always pinned and now says by name.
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
