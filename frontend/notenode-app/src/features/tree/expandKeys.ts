import type { TreeIndex } from '../../models/TreeNode';

/**
 * `P4.4d` — the two pure halves of **revealing a selection** (defect **D-10**).
 *
 * Why this file exists: `P4.4b` added these two functions to `treeOps.ts`, which took that file 200 → 268
 * lines — over the D20 ≤ 250 budget for a non-test source file, and not one of the two files D20 accepted
 * by name (docs/P4-PLAN.md §B asked the user: split, or record a D22 accepting 268; the answer was split).
 * The cut is honest on more than the line count: `treeOps` is tree SHAPE — build / find / insert / remove /
 * rename, every one of them mutating the shared objects — while these two mutate nothing. They read
 * `parentId` out of the index and answer a question about rendering: which keys must `<q-tree>` be told to
 * OPEN. `treeStore.revealNode` is the only caller, and it composes exactly the two of them.
 *
 * Pure on purpose, exactly like `treeOps`: no `ref`, no store, no DOM, no network, so `expandKeys.test.ts`
 * can drive them with a plain object in the `node` Vitest environment (`vitest.config.ts`). What the two
 * of them do is pinned here; what the STORE does with the answer (`expandedKeys`, the two-way binding, the
 * reveal-then-load order) is pinned in `src/stores/treeStore.test.ts`.
 */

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
 * Two guards, both pinned in `expandKeys.test.ts`: a key that is not in the index answers `[]`, and a chain
 * that does not terminate (`parentId` pointing at a node that is not in the index, or a cycle) stops instead
 * of looping. An orphan — a node `buildTree` filed as a root because its parent is missing from the response
 * — also answers `[]`: it is already rendered, and expanding a key no node owns does nothing.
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
