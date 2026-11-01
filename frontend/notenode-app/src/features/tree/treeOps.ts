import type { NoteNode } from '../../models/NoteNode';
import type { AppTreeNode, TreeIndex, TreeModel } from '../../models/TreeNode';
import { toTreeNode } from '../../mappers/nodeMapper';

/**
 * P4.4 (docs/P4-PLAN.md §E.1, `P4.4` row: "**pure functions → unit tests in the same PR**") — the tree
 * operations that used to live inside `Browse.vue` and inside `src/api/endpoints/treeService.ts`.
 *
 * They are pure on purpose: no `ref`, no store, no DOM, no network. Every one of them takes the model it
 * works on, so `treeOps.test.ts` can drive them with a plain object and a `node`-environment Vitest run
 * (see `vitest.config.ts`). `src/stores/treeStore.ts` is the thin wiring that owns the state they mutate.
 *
 * What this file takes over, and where each one came from:
 *  - `buildTree`      ← `fetchNodeTrees()` (`src/api/endpoints/nodeTreeService.ts`), which built **two**
 *                       trees out of one response (that second copy is defect **D-1**) and was an API
 *                       module doing data shaping. The request stays an API concern; the shaping moves here.
 *  - `insertNodeIntoTree` ← `Browse.vue`'s `updateNewNodeAppendChild` (+ the `nodeMap.set()` its caller
 *                       did just before calling it).
 *  - `removeNodeFromTree` ← `src/api/endpoints/treeService.ts`'s `TreeService.removeNode` (deleted: an
 *                       endpoint module is the wrong home for tree surgery, and 3 of the 22 remaining
 *                       `any` warnings were in it).
 *  - `renameNodeInTree` ← `Browse.vue`'s `updateTreeNodeField`.
 *  - `findNodeByKey`    ← the traversal `Browse.vue`'s `findAndSelectNode` and `useSearch`'s `findNodeById`
 *                       both needed. `P4.4a` deleted the second copy: one tree, one lookup function, in the
 *                       module that owns trees.
 *  - the two halves of revealing a selection (`ancestorKeys` + `mergeKeys`, both NEW in `P4.4b` for defect
 *                       **D-10**) live in `expandKeys.ts`, not here — see the `P4.4d` note at the end of
 *                       this comment.
 *  - `markNodeInactiveInTree` — NEW 2026-10-27 (docs/P5-PLAN.md item 22), the only entry here that is not a move:
 *                       the one field a marking-delete changes, spelled on the model so a soft deleted folder can
 *                       stay in the tree instead of being spliced out of it.
 *
 * **Behaviour is pinned, quirks included** (`P4` is behaviour-preserving, docs/P4-PLAN.md §C): a record
 * whose parent is missing from the response becomes a **root**; inserting is an **unshift** (a new child
 * or a new root lands at the front, which is what `Browse.vue` did); a leaf keeps an empty `children`
 * array; and deleting a node removes it from its parent's list and from the index but leaves its
 * **descendants in the index** (they are unreachable through the tree, which is the only way to reach a
 * node today, so nothing reads them). `treeOps.test.ts` names each of these.
 *
 * `P4.4d` (docs/P4-PLAN.md §B, the file-size question the user was asked after `P4.4b`): this file had grown
 * to 268 lines, over the D20 ≤ 250 budget, because `P4.4b` added the D-10 pair here. The pair is a different
 * job from everything above — treeOps changes the tree's SHAPE (build / find / insert / remove / rename) and
 * the pair changes nothing about the tree at all: it reads `parentId` out of the index and computes which
 * keys `<q-tree>` must be told to open. So it was split out to `expandKeys.ts` rather than accepted as a
 * named exception. A pure move: no behaviour change, no call-site change beyond the import line.
 */

/* ------------------------------------------------------------------ *
 * Build
 * ------------------------------------------------------------------ */

/**
 * One response, one tree. The order the backend sent is preserved: roots come out in response order and
 * so do a parent's children — the traversal order a user sees in the sidebar.
 *
 * A record whose `id` is null cannot be keyed, and every operation here is keyed, so it is skipped with
 * a warning instead of being stored under a coerced `'null'` key (what the untyped `Map<string, any>`
 * quietly accepted). `/notenodes/active` never returns one today.
 */
export function buildTree(records: NoteNode[]): TreeModel {
  const roots: AppTreeNode[] = [];
  const index: TreeIndex = {};
  const built: AppTreeNode[] = [];

  records.forEach((record) => {
    if (record.id === null || record.id === undefined) {
      console.warn('buildTree: skipping a node record with no id', record);
      return;
    }

    const node = toTreeNode(record, record.parentId ?? null);
    index[node.key] = node;
    built.push(node);
  });

  built.forEach((node) => {
    if (node.parentId === null) {
      roots.push(node);
      return;
    }

    const parent = index[node.parentId];

    if (parent) {
      parent.children.push(node);
    } else {
      // The quirk `fetchNodeTrees()` had and this keeps: an orphan becomes a root rather than vanishing.
      roots.push(node);
    }
  });

  return { roots, index };
}

/* ------------------------------------------------------------------ *
 * Lookups
 * ------------------------------------------------------------------ */

/** Depth-first search of the tree for a node key — the traversal `findAndSelectNode` needed. */
export function findNodeByKey(nodes: AppTreeNode[], key: string): AppTreeNode | null {
  for (const node of nodes) {
    if (node.key === key) {
      return node;
    }

    if (node.children && node.children.length > 0) {
      const found = findNodeByKey(node.children, key);

      if (found) {
        return found;
      }
    }
  }

  return null;
}

/* ------------------------------------------------------------------ *
 * Mutations — all of them in place, on the shared objects
 * ------------------------------------------------------------------ */

/**
 * Insert a node the way `confirmNewNode` did: the index first, then the parent's child list — at the
 * **front** of it — or the root list, also at the front.
 *
 * The throw is the guard `updateNewNodeAppendChild` threw ("Tree corruption: parent not found…"), kept
 * because its caller (`confirmNewNode`) wraps the whole create in a try/catch and shows the network
 * error dialog: a create whose parent cannot be found must not half-succeed with the tree left stale.
 */
export function insertNodeIntoTree(model: TreeModel, child: AppTreeNode, parentKey: string | null): void {
  model.index[child.key] = child;

  if (parentKey === null || parentKey === undefined) {
    model.roots.unshift(child);
    return;
  }

  const parent = model.index[parentKey];

  if (!parent) {
    console.error(`insertNodeIntoTree: parent '${parentKey}' is not in the tree index`, { parentKey, child });
    throw new Error('Tree corruption: parent not found in the tree index');
  }

  parent.children.unshift(child);
}

/**
 * Splice a node out of the model. `true` when something was removed.
 *
 * Two things this deliberately does **not** do, both inherited from `TreeService.removeNode`:
 *  - it does not hunt the node down by walking the tree — it trusts `parentId` (or the root list), which
 *    is what the old signature passed in;
 *  - it does not remove the node's descendants from the index. They are gone from the tree (they hang off
 *    the removed object) but stay keyed. Nothing can reach them: every path to a node today starts at a
 *    rendered tree row. Recorded in `treeOps.test.ts`, not fixed here.
 *
 * If the recorded `parentId` points at a node that is not in the index, the node is left where it is —
 * again as it was, and it can only happen for an orphan that `buildTree` already put in the root list.
 */
export function removeNodeFromTree(model: TreeModel, key: string): boolean {
  const node = model.index[key];

  if (!node) {
    return false;
  }

  if (node.parentId === null || node.parentId === undefined) {
    const index = model.roots.findIndex((candidate) => candidate.key === key);

    if (index === -1) {
      return false;
    }

    model.roots.splice(index, 1);
    delete model.index[key];
    return true;
  }

  const parent = model.index[node.parentId];

  if (!parent || !parent.children) {
    return false;
  }

  const index = parent.children.findIndex((candidate) => candidate.key === key);

  if (index === -1) {
    return false;
  }

  parent.children.splice(index, 1);
  delete model.index[key];
  return true;
}

/** Rename in place: the rendered `label` AND the `NoteNode.name` behind it (the same two writes `updateTreeNodeField` made). */
export function renameNodeInTree(index: TreeIndex, key: string, label: string): boolean {
  const node = index[key];

  if (!node) {
    console.warn(`renameNodeInTree: node '${key}' not found in the tree index`);
    return false;
  }

  node.label = label;

  if (node.data) {
    node.data.name = label;
  }

  return true;
}

/**
 * Mark one folder soft deleted in the model, in place (NEW 2026-10-27, docs/P5-PLAN.md item 22) — the ONE field
 * `DELETE /notenodes/{id}` changes behind it. Measured in `backend/`, not assumed: `NoteNodeService.deleteNodeById`
 * sets the flag and saves, and marks NOTHING ELSE — not the name, not the parent, not a descendant — so this line
 * patches the flag and touches nothing else either. It is the same identity-sharing `renameNodeInTree` depends on:
 * the object the index holds IS the object `<q-tree>` is rendering, so this is what puts the `Deleted` badge and the
 * strike on the row `src/components/TreePanel.vue` draws, with no rebuild and no second request.
 *
 * WHY A SEPARATE OPERATION AND NOT A FLAG INSIDE `removeNodeFromTree`: while the tree panel's show-deleted tick is on,
 * a soft deleted folder IS in the one tree model — `src/features/trash/useTrashPanel.ts`'s `folderRecords()` hands
 * `treeStore.loadTree` the active walk AND `GET /notenodes/inactive` — so splicing it out would hide a row the tick
 * had just asked for, and would strand every live folder hanging under it (the descendants `removeNodeFromTree`
 * deliberately leaves keyed and unreachable). Splicing is still the right answer when the tick is off; which of the
 * two a delete uses is decided by the tick, in `src/features/node/useNodeRenameAndDeleteDialogs.ts`.
 */
export function markNodeInactiveInTree(index: TreeIndex, key: string): boolean {
  const node = index[key];

  if (!node) {
    console.warn(`markNodeInactiveInTree: node '${key}' not found in the tree index`);
    return false;
  }

  node.data.active = false;

  return true;
}
