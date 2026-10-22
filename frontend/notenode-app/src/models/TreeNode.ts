import type { NoteNode } from './NoteNode';

/**
 * P4.4 (docs/P4-PLAN.md §E.1, the `P4.4` brief) — the app's **one** tree model.
 *
 * Before this there were two shapes in play and one of them was a copy:
 *  - `fetchNodeTrees()` (`src/api/endpoints/nodeTreeService.ts`) built `mainTree`/`mainMap` **and**
 *    a second, independent `moveTree`/`moveMap` out of the same `/notenodes/active` response, and
 *    `MoveNoteDialog` rendered the copy. Node create/rename/delete patched only the main pair, which
 *    is defect **D-1** (walk step 11): the move dialog kept offering nodes that had been deleted.
 *  - a tree node was `{ key, label, data, parentId, children }` with **no top-level `id`**, while the
 *    search feature asked it for `item.id` — defect **D-7**: picking a tree row called
 *    `onNodeSelect(undefined)`, which emptied the notes table, and only then highlighted the real key.
 *
 * One model, one name for the handle: **`key`**, and `key` is the backend node id
 * (`node.id` is copied into it by `toTreeNode()`). There is no second handle to confuse it with, which
 * is what makes `onNodeSelect(undefined)` unrepresentable instead of merely discouraged.
 *
 * Why a **type alias** and not an `interface`: Quasar's `QTreeNode<TExtra>` ends in
 * `& Record<string, any>` (see `node_modules/quasar/dist/types/api/qtree.d.ts`), and TypeScript only
 * synthesises an implicit index signature for object-literal *type aliases*, not for interfaces. As an
 * alias this type stays assignable to `QTreeNode`, so the same array can be handed to `<q-tree :nodes>`
 * and read by `treeOps` without a cast. `treeOps.test.ts` pins that assignability as data.
 *
 * `data` and `parentId` are kept because the handlers still need the `NoteNode` behind a node
 * (`confirmNodeRename` needs `data.id`, the breadcrumb-era code needed `parentId`, `treeOps` needs both)
 * and because the node objects are **shared by identity** between the tree and the index — that sharing
 * is how a rename patch reaches the rendered tree today, and `P4.4` keeps it rather than re-deriving.
 */
export type AppTreeNode = {
  /** = `NoteNode.id`. The only handle any caller needs (D-7). */
  key: string;
  label: string;
  data: NoteNode;
  /** `null` = a root node. Kept on the node so an operation can find its parent without a second walk. */
  parentId: string | null;
  /** Always an array, even for a leaf — the shape `fetchNodeTrees()` produced and `<q-tree>` reads.
   *  Making leaves `children: undefined` would change which nodes Quasar draws an expand arrow on. */
  children: AppTreeNode[];
};

/** key → node. The same objects the tree holds, not copies. */
export type TreeIndex = Record<string, AppTreeNode>;

/** A tree and its index, built together, so no caller can pair one stale half with a fresh half. */
export type TreeModel = {
  roots: AppTreeNode[];
  index: TreeIndex;
};
