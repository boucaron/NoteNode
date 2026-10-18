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
 *  - `ancestorKeys`     ← NEW (`P4.4b`, defect **D-10**). No `expanded` binding existed anywhere, and QTree
 *                       renders a node's body only while an ancestor is expanded, so a programmatically
 *                       selected node was never revealed. This is the walk that says which keys have to be
 *                       open for a given node to be in the DOM at all.
 *  - `mergeKeys`        ← NEW (`P4.4b`): reveal the selection without throwing away what the user had
 *                       already opened by hand.
 *
 * **Behaviour is pinned, quirks included** (`P4` is behaviour-preserving, docs/P4-PLAN.md §C): a record
 * whose parent is missing from the response becomes a **root**; inserting is an **unshift** (a new child
 * or a new root lands at the front, which is what `Browse.vue` did); a leaf keeps an empty `children`
 * array; and deleting a node removes it from its parent's list and from the index but leaves its
 * **descendants in the index** (they are unreachable through the tree, which is the only way to reach a
 * node today, so nothing reads them). `treeOps.test.ts` names each of these.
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

/**
 * The keys that have to be OPEN for `key` to be in the DOM at all — defect **D-10**.
 *
 * Why this exists: `q-tree` renders a node's body only while its parent is expanded (`QTree.js:597-611`
 * computes `expanded`/`hasVisibleChildren` per row from the expanded flag set), and until `P4.4b` nothing in
 * this app bound `expanded` at all. Proven with the `docs/P4-PLAN.md` §F.6 render probe: selecting
 * `child-1` with nothing expanded does not put that node in the rendered HTML at all; adding
 * `expanded: ['root-1']` renders it, marked selected.
 *
 * The node's OWN key is not included: revealing is about making the selected node visible, not about silently
 * opening its subtree, and a node is rendered by its ancestors, not by itself. Walking `parentId` through the
 * index (rather than climbing the tree) is what makes this O(depth) and independent of how the tree is nested.
 *
 * Two guards, both pinned in `treeOps.test.ts`: a key that is not in the index answers `[]`, and a chain that
 * does not terminate (`parentId` pointing at a node that is not in the index, or a cycle) stops instead of
 * looping. An orphan — a node `buildTree` filed as a root because its parent is missing from the response —
 * also answers `[]`: it is already rendered, and expanding a key no node owns does nothing.
 */
export function ancestorKeys(index: TreeIndex, key: string): string[] {
  const keys: string[] = [];
  const seen = new Set<string>([key]);
  let parentId = index[key]?.parentId ?? null;

  while (parentId !== null && parentId !== undefined && !seen.has(parentId)) {
    const parent = index[parentId];

    if (!parent) {
      break;
    }

    keys.push(parentId);
    seen.add(parentId);
    parentId = parent.parentId;
  }

  // The walk climbs inward (nearest ancestor first); the answer is read outward, which is the order a user
  // expanding from the top of the tree would produce. Order means nothing to QTree (it builds a Set) and
  // everything to a test that has to say what `expandedKeys` became.
  return keys.reverse();
}

/**
 * Union of two key lists: keep the current order (that is what the user has open) and append only what is
 * new. Order does not matter to `<q-tree>` — it builds a `Set` — but it matters to a test that has to say
 * what `expandedKeys` became, and to a user reading a diff of this file.
 *
 * Returns a NEW array. QTree's own `localSetExpanded` copies before it toggles (`QTree.js:1046-1049`) and
 * emits the copy, because it delegates to the parent when `props.expanded` is defined; matching that (never
 * mutate the array a component may still be holding) is what keeps the two-way binding honest.
 */
export function mergeKeys(current: string[], added: string[]): string[] {
  const merged = [...current];

  added.forEach((key) => {
    if (!merged.includes(key)) {
      merged.push(key);
    }
  });

  return merged;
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
