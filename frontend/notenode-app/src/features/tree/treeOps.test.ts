import { describe, it, expect, vi } from 'vitest';
import type { QTreeNode } from 'quasar';

import {
  buildTree,
  findNodeByKey,
  insertNodeIntoTree,
  markNodeInactiveInTree,
  removeNodeFromTree,
  renameNodeInTree,
} from './treeOps';
import type { NoteNode } from '../../models/NoteNode';
import type { AppTreeNode, TreeModel } from '../../models/TreeNode';

/*
 * P4.4 (docs/P4-PLAN.md §E.1, the `P4.4` row: "pure functions → unit tests in the same PR").
 *
 * Why these tests exist at all: a tree build is invisible to every gate this project has. Typecheck, lint,
 * build, format:check and the backend capture pair all stay green while `<q-tree>` renders the wrong order,
 * loses a node, or draws an expand arrow where it did not draw one before. `treeOps` is pure on purpose
 * (`vitest.config.ts` runs `node`, there is no DOM and no network here), so the decisions it makes can be
 * pinned as DATA instead of promised.
 *
 * What is pinned is the behaviour `Browse.vue` + `src/api/endpoints/nodeTreeService.ts` (deleted here) +
 * `src/api/endpoints/treeService.ts` (deleted here) already had, quirks included — P4 is behaviour-preserving
 * (docs/P4-PLAN.md §C). The four quirks, each named in its own test below:
 *  1. the response order is the sidebar order. The backend answers `/notenodes/active` as ONE flat list
 *     ordered by `create_date DESC` (`NoteNodeRepository.findAllActiveNodesSortedByCreateDate`, a recursive
 *     CTE with no per-parent grouping), and the old `mainMap.forEach` walk preserved it. `buildTree`
 *     preserves it too, for roots and for each parent's children;
 *  2. a record whose parent is missing from the response becomes a **root** instead of vanishing;
 *  3. inserting is an **unshift** — a new child lands at the FRONT of its parent's children, a new root at
 *     the front of the root list (which lines up with that DESC order: the newest node appears first);
 *  4. deleting a node leaves its **descendants in the index**. They are unreachable through the tree, which
 *     is the only way to reach a node today, so nothing reads them. Recorded, not fixed.
 *
 * `P4.4d` moved the D-10 pair (`ancestorKeys` / `mergeKeys`) and its tests out to `expandKeys.ts` +
 * `expandKeys.test.ts` — see the `P4.4d` note in `treeOps.ts`. What stays here is the tree SHAPE only.
 *
 * **`markNodeInactiveInTree` (2026-10-27, docs/P5-PLAN.md item 22) is the one operation here that is not a move of
 * old code and not a shape change either**: it patches the single flag a marking-delete leaves behind, and the pins
 * below exist to prove it patches ONLY that — the node keeps its key, its label, its parent, its children and its
 * place in the root list, which is exactly what `removeNodeFromTree` above does not do.
 *
 * The last block pins the model decision `src/models/TreeNode.ts` was written for: `AppTreeNode` is
 * assignable to Quasar's `QTreeNode` (that is what lets one array feed `<q-tree :nodes>`), and the
 * assignment is NOT valid the other way round — which is exactly the hole Quasar's `Record<string, any>`
 * index signature used to paper over (defect D-7). A `@ts-expect-error` is a gate assertion: `tsconfig.app.json`
 * type-checks every `.ts` under `src`, test files included, so `npm run typecheck` fails if that line stops
 * being an error.
 */

const record = (id: string | null, name: string, parentId: string | null = null): NoteNode => ({
  id,
  name,
  parentId,
  createDate: null,
  active: true,
  revision: 0,
});

/** A small forest with the shape the real data has: two roots, one of them nested two levels deep. */
const records = (): NoteNode[] => [
  record('root-2', 'Recipes'),
  record('root-1', 'NoteNode Documentation'),
  record('child-1', 'Reports', 'root-1'),
  record('grandchild-1', 'Deep reports', 'child-1'),
  record('child-2', 'Guides', 'root-1'),
];

/* ------------------------------------------------------------------ *
 * buildTree
 * ------------------------------------------------------------------ */

describe('buildTree: one response, one tree, one index', () => {
  it('keeps the response order for the roots', () => {
    const { roots } = buildTree(records());

    expect(roots.map((node) => node.key)).toEqual(['root-2', 'root-1']);
  });

  it('keeps the response order inside a parent', () => {
    const { roots } = buildTree(records());
    const documentation = roots.find((node) => node.key === 'root-1')!;

    expect(documentation.children.map((node) => node.key)).toEqual(['child-1', 'child-2']);
    expect(documentation.children[0]!.children.map((node) => node.key)).toEqual(['grandchild-1']);
  });

  it('keys every node by its backend id, and by nothing else (D-7: there is no second handle)', () => {
    const { index } = buildTree(records());

    expect(Object.keys(index)).toEqual(['root-2', 'root-1', 'child-1', 'grandchild-1', 'child-2']);
    expect(index['child-1']!.key).toBe('child-1');
    expect(index['child-1']!.label).toBe('Reports');
    expect(index['child-1']!.data.name).toBe('Reports');
    expect(index['child-1']!.parentId).toBe('root-1');
  });

  it('puts the SAME objects in the tree and in the index', () => {
    // identity, not equality: this is how a rename or a delete reaches what <q-tree> is rendering
    const { roots, index } = buildTree(records());
    const documentation = roots.find((node) => node.key === 'root-1')!;

    expect(index['root-1']).toBe(documentation);
    expect(index['child-1']).toBe(documentation.children[0]);
  });

  it('leaves a leaf with an empty children array, not undefined', () => {
    // <q-tree> draws its expand arrow from this array; `children: undefined` would change which rows get one
    const { index } = buildTree(records());

    expect(index['grandchild-1']!.children).toEqual([]);
    expect(index['child-2']!.children).toEqual([]);
    expect(Array.isArray(index['grandchild-1']!.children)).toBe(true);
  });

  it('makes an orphan whose parent is missing a ROOT instead of dropping it (quirk 2)', () => {
    const { roots, index } = buildTree([...records(), record('orphan-1', 'Orphan', 'not-in-the-response')]);

    expect(roots.map((node) => node.key)).toEqual(['root-2', 'root-1', 'orphan-1']);
    expect(index['orphan-1']).toBeDefined();
    expect(index['orphan-1']!.parentId).toBe('not-in-the-response');
  });

  it('treats a root as a root: parentId null, and it is not looked for in any children list', () => {
    const { roots, index } = buildTree(records());

    expect(roots[0]!.parentId).toBe(null);
    expect(roots[1]!.parentId).toBe(null);
    expect(index['root-1']!.children.some((node) => node.key === 'root-2')).toBe(false);
  });

  it('skips a record with no id (it cannot be keyed) and says so, rather than filing it under "null"', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const { roots, index } = buildTree([record(null, 'No id'), ...records()]);

      expect(roots.map((node) => node.key)).toEqual(['root-2', 'root-1']);
      expect(index['null']).toBeUndefined();
      expect(Object.keys(index)).toHaveLength(5);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it('answers an empty response with an empty tree (an empty /notenodes/active is not a crash)', () => {
    const model = buildTree([]);

    expect(model.roots).toEqual([]);
    expect(model.index).toEqual({});
  });
});

/* ------------------------------------------------------------------ *
 * findNodeByKey
 * ------------------------------------------------------------------ */

describe('findNodeByKey: the traversal findAndSelectNode needed', () => {
  it('finds a node at every depth', () => {
    const { roots } = buildTree(records());

    expect(findNodeByKey(roots, 'root-1')!.label).toBe('NoteNode Documentation');
    expect(findNodeByKey(roots, 'child-2')!.label).toBe('Guides');
    expect(findNodeByKey(roots, 'grandchild-1')!.label).toBe('Deep reports');
  });

  it('answers null for a key that is not in the tree', () => {
    const { roots } = buildTree(records());

    expect(findNodeByKey(roots, 'nope')).toBe(null);
    expect(findNodeByKey([], 'root-1')).toBe(null);
  });
});

/* ------------------------------------------------------------------ *
 * insertNodeIntoTree (was Browse.vue's updateNewNodeAppendChild + the nodeMap.set() its caller did)
 * ------------------------------------------------------------------ */

describe('insertNodeIntoTree: a created node goes in the index AND into a list', () => {
  const newChild = (): AppTreeNode => ({
    key: 'new-1',
    label: 'Created node',
    data: record('new-1', 'Created node', 'root-1'),
    parentId: 'root-1',
    children: [],
  });

  it('unshifts a new child to the FRONT of its parent (quirk 3)', () => {
    const model = buildTree(records());

    insertNodeIntoTree(model, newChild(), 'root-1');

    // the unshift the sidebar depends on: the node the user just created appears first, matching the
    // backend's create_date DESC answer
    expect(model.index['root-1']!.children.map((node) => node.key)).toEqual(['new-1', 'child-1', 'child-2']);
  });

  it('unshifts a new ROOT to the front of the root list', () => {
    const model = buildTree(records());
    const root = { ...newChild(), parentId: null };

    insertNodeIntoTree(model, root, null);

    expect(model.roots.map((node) => node.key)).toEqual(['new-1', 'root-2', 'root-1']);
  });

  it('writes the index too, so the new node is reachable by key immediately', () => {
    const model = buildTree(records());
    const child = newChild();

    insertNodeIntoTree(model, child, 'root-1');

    expect(model.index['new-1']).toBe(child);
    expect(findNodeByKey(model.roots, 'new-1')).toBe(child);
  });

  it('throws when the parent is not in the index (the "Tree corruption" guard confirmNewNode relies on)', () => {
    const model = buildTree(records());

    expect(() => insertNodeIntoTree(model, newChild(), 'ghost')).toThrow(
      'Tree corruption: parent not found in the tree index',
    );

    // a create whose parent cannot be found must not half-succeed: the tree is untouched
    expect(model.index['new-1']).toBeDefined();
    expect(model.roots.map((node) => node.key)).toEqual(['root-2', 'root-1']);
    expect(model.index['root-1']!.children).toHaveLength(2);
  });

  it('keeps the inserted node a leaf-shaped node', () => {
    const model = buildTree(records());

    insertNodeIntoTree(model, newChild(), 'child-1');

    expect(model.index['new-1']!.children).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * removeNodeFromTree (was src/api/endpoints/treeService.ts's TreeService.removeNode)
 * ------------------------------------------------------------------ */

describe('removeNodeFromTree: the splice, quirks included', () => {
  it('splices a child out of its parent list and out of the index', () => {
    const model = buildTree(records());

    expect(removeNodeFromTree(model, 'child-1')).toBe(true);

    expect(model.index['root-1']!.children.map((node) => node.key)).toEqual(['child-2']);
    expect(model.index['child-1']).toBeUndefined();
    expect(findNodeByKey(model.roots, 'child-1')).toBe(null);
  });

  it('splices a root out of the root list', () => {
    const model = buildTree(records());

    expect(removeNodeFromTree(model, 'root-2')).toBe(true);

    expect(model.roots.map((node) => node.key)).toEqual(['root-1']);
    expect(model.index['root-2']).toBeUndefined();
  });

  it('answers false for a key that is not there (a double delete changes nothing)', () => {
    const model = buildTree(records());

    expect(removeNodeFromTree(model, 'nope')).toBe(false);
    expect(model.roots).toHaveLength(2);
    expect(removeNodeFromTree(model, 'root-1')).toBe(true);
    expect(removeNodeFromTree(model, 'root-1')).toBe(false);
  });

  it('leaves the DESCENDANTS in the index (quirk 4, recorded not fixed)', () => {
    const model = buildTree(records());

    removeNodeFromTree(model, 'child-1');

    // `grandchild-1` is gone from the tree — it hangs off the removed object — but it is still keyed.
    // Nothing can reach it: every path to a node today starts at a rendered tree row. P5.3 (soft delete,
    // no ON DELETE CASCADE) is where a subtree that survives its parent becomes a real question.
    expect(findNodeByKey(model.roots, 'grandchild-1')).toBe(null);
    expect(model.index['grandchild-1']).toBeDefined();
    expect(model.index['grandchild-1']!.key).toBe('grandchild-1');
  });

  it('does not remove an orphan whose recorded parentId points at a node that is not in the index', () => {
    const model = buildTree([...records(), record('orphan-1', 'Orphan', 'not-in-the-response')]);

    expect(removeNodeFromTree(model, 'orphan-1')).toBe(false);
    expect(model.roots.map((node) => node.key)).toContain('orphan-1');

    // As it was: the old TreeService.removeNode looked the parentId up in nodeMap, found nothing and
    // returned without splicing. `/notenodes/active` cannot produce such a row today (deleting a node
    // cascades), which is why no fix is owed here — see P5.3.
  });
});

/* ------------------------------------------------------------------ *
 * renameNodeInTree (was Browse.vue's updateTreeNodeField)
 * ------------------------------------------------------------------ */

describe('renameNodeInTree: the two writes the rendered tree needs', () => {
  it('writes the label AND the NoteNode name behind it', () => {
    const model = buildTree(records());

    expect(renameNodeInTree(model.index, 'child-1', 'Renamed reports')).toBe(true);

    expect(model.index['child-1']!.label).toBe('Renamed reports');
    expect(model.index['child-1']!.data.name).toBe('Renamed reports');
    // the key is the node id, and renaming must not move it: the label is what the user sees, the key is
    // what every operation looks a node up by
    expect(model.index['child-1']!.key).toBe('child-1');
    expect(findNodeByKey(model.roots, 'child-1')!.label).toBe('Renamed reports');
  });

  it('answers false and warns for a key that is not in the index', () => {
    const model = buildTree(records());
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      expect(renameNodeInTree(model.index, 'nope', 'Nothing')).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });
});

/* ------------------------------------------------------------------ *
 * markNodeInactiveInTree (NEW 2026-10-27, docs/P5-PLAN.md item 22) — the flag a soft delete leaves on the model
 * ------------------------------------------------------------------ */

describe('markNodeInactiveInTree: the marking a delete makes, and NOTHING else', () => {
  it('writes the flag on the node, and leaves the key, the label, the parent and the children list alone', () => {
    const model = buildTree(records());

    expect(markNodeInactiveInTree(model.index, 'child-1')).toBe(true);

    const node = model.index['child-1']!;

    expect(node.data.active).toBe(false);
    expect(node.key).toBe('child-1');
    expect(node.label).toBe('Reports');
    expect(node.parentId).toBe('root-1');
    expect(node.children.map((child) => child.key)).toEqual(['grandchild-1']);
  });

  it('is a flag and not a splice: the root list and the index keep every key they had', () => {
    const model = buildTree(records());
    const rootsBefore = model.roots.map((root) => root.key);
    const indexBefore = Object.keys(model.index).sort();

    markNodeInactiveInTree(model.index, 'child-1');

    expect(model.roots.map((root) => root.key)).toEqual(rootsBefore);
    expect(Object.keys(model.index).sort()).toEqual(indexBefore);
    // contrast with `removeNodeFromTree` two blocks above: a spliced `child-1` leaves the subtree keyed but
    // unreachable. A marked one is still the route to it, which is what your ruling of 2026-10-27 says it should be
    // ("active = false it is soft deleted and that's it") and what the tree tick shows on 2026-10-27.
    expect(findNodeByKey(model.roots, 'grandchild-1')).toBe(model.index['grandchild-1']);
  });

  it('marks the node the tree renders, not a copy of it — the identity `renameNodeInTree` already leans on', () => {
    const model = buildTree(records());

    markNodeInactiveInTree(model.index, 'child-1');

    expect(findNodeByKey(model.roots, 'child-1')).toBe(model.index['child-1']);
    expect(findNodeByKey(model.roots, 'child-1')!.data.active).toBe(false);
  });

  it('marks the folder it is asked about and no other: a live folder under a marked one stays live', () => {
    const model = buildTree(records());

    markNodeInactiveInTree(model.index, 'root-1');

    // measured in backend/: `NoteNodeService.deleteNodeById` sets the flag on one row and saves. Marking a folder
    // marks NOTHING ELSE, so its live children are live folders and `folderStateLabel` says nothing about them.
    expect(model.index['root-1']!.data.active).toBe(false);
    expect(model.index['child-1']!.data.active).toBe(true);
    expect(model.index['grandchild-1']!.data.active).toBe(true);
    expect(model.index['root-2']!.data.active).toBe(true);
  });

  it('answers false and warns for a key that is not in the index, changing nothing', () => {
    const model = buildTree(records());
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      expect(markNodeInactiveInTree(model.index, 'nope')).toBe(false);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(model.roots.map((root) => root.key)).toEqual(['root-2', 'root-1']);
    } finally {
      warn.mockRestore();
    }
  });
});

/* ------------------------------------------------------------------ *
 * The model decision (src/models/TreeNode.ts) — pinned as a TYPE, because that is where D-7 lived
 * ------------------------------------------------------------------ */

describe('AppTreeNode is the app model, and it is assignable to what <q-tree> reads', () => {
  it('feeds a QTreeNode[] with no cast (one array serves the sidebar and the Move-note dialog)', () => {
    const model: TreeModel = buildTree(records());

    // The assertion is the assignment itself: `npm run typecheck` is what proves it, and vue-tsc sees this
    // file (tsconfig.app.json type-checks every .ts under src, test files included).
    const asQuasarNodes: QTreeNode[] = model.roots;

    // `key` is the name `AppTreeNode` declares and Quasar's node type does NOT: `QTreeNode` is an Omit of its own
    // label/icon/children/... members intersected with `Record<string, any>` (quasar
    // dist/types/api/qtree.d.ts:94-112), so reading `key` off a `QTreeNode[]` has always been a read out of that
    // map - which is the exact hole the block below pins (D-7). `noPropertyAccessFromIndexSignature` (P4.9 Stage 8,
    // cluster 16) now refuses the dot spelling, and the bracket one says out loud what the type really is. The
    // expected array and every other assertion in this `it` are untouched.
    expect(asQuasarNodes.map((node) => node['key'])).toEqual(['root-2', 'root-1']);
    expect(asQuasarNodes[1]!.label).toBe('NoteNode Documentation');
  });

  it('is NOT assignable the other way round — a QTreeNode is not a tree the app can operate on', () => {
    const quasarNode = { key: 'root-1', label: 'Documentation' } as QTreeNode;

    // @ts-expect-error every AppTreeNode member (key/label/data/parentId/children) is optional on QTreeNode.
    // Quasar's `Record<string, any>` index signature is what made that look harmless for the whole life of
    // this code: it is how `nodeSelected.value.name` compiled (D-12) and how the search feature could read
    // `item.id` off a node that never had one (D-7).
    const appNode: AppTreeNode = quasarNode;

    expect(appNode).toBe(quasarNode);
  });
});
