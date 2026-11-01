import { describe, it, expect } from 'vitest';

import { ancestorKeys, mergeKeys } from './expandKeys';
import { buildTree } from './treeOps';
import type { NoteNode } from '../../models/NoteNode';
import type { TreeIndex } from '../../models/TreeNode';

/*
 * `P4.4d` (docs/P4-PLAN.md §B): these tests moved here with `ancestorKeys` / `mergeKeys` when `treeOps.ts`
 * passed the D20 <= 250 line budget, which is what the user answered the question about ("split it", not
 * "record a D22 accepting 268"). Nothing was renamed, softened or dropped: every assertion below is the
 * one `treeOps.test.ts` carried, verbatim.
 *
 * Why a test file at all for two small pure functions: expansion is invisible to every gate this project
 * has. Typecheck, lint, build, format:check and the backend capture pair all stay green while `<q-tree>`
 * renders the wrong node, hides a selection, or freezes its own arrows. `expandKeys` is pure (`vitest.config.ts`
 * runs `node`, no DOM, no network), so what has to be open for a node to exist in the document is pinned as
 * DATA rather than promised. The render evidence behind `ancestorKeys` is the docs/P4-PLAN.md §F.6 probe
 * (gotcha G45), measured on exactly the forest below; the store side of the same defect - `expandedKeys`,
 * `setExpandedKeys`, `revealNode`, the two-way binding - is pinned in `src/stores/treeStore.test.ts`.
 */

const record = (id: string | null, name: string, parentId: string | null = null): NoteNode => ({
  id,
  name,
  parentId,
  createDate: null,
  active: true,
  revision: 0,
});

/** The same forest `treeOps.test.ts` builds - and the same one the §F.6 render probe was run on. */
const records = (): NoteNode[] => [
  record('root-2', 'Recipes'),
  record('root-1', 'NoteNode Documentation'),
  record('child-1', 'Reports', 'root-1'),
  record('grandchild-1', 'Deep reports', 'child-1'),
  record('child-2', 'Guides', 'root-1'),
];

/* ------------------------------------------------------------------ *
 * ancestorKeys / mergeKeys — the two halves of revealing a selection (defect D-10)
 * ------------------------------------------------------------------ */

describe('ancestorKeys: which keys must be OPEN for a node to be in the DOM at all', () => {
  /* Why this function exists at all: `q-tree` renders a node's body only while an ancestor is expanded, and
     until P4.4b nothing in this app bound `expanded`. Measured with the docs/P4-PLAN.md §F.6 render probe on
     exactly this shape: `selected: 'child-1'` with nothing expanded renders NO `Deep reports` in the HTML, no
     `q-tree__node--selected`, one `q-tree__arrow`, zero `q-tree__children` blocks — the node is not in the
     document at all. With `expanded: ['root-1']` it renders, marked selected. */
  it('walks parentId through the index, outside in', () => {
    const { index } = buildTree(records());

    expect(ancestorKeys(index, 'grandchild-1')).toEqual(['root-1', 'child-1']);
    expect(ancestorKeys(index, 'child-1')).toEqual(['root-1']);
  });

  it('does NOT include the node itself — revealing is not silently opening a subtree', () => {
    // Probe case D: expanding `child-1` as well renders `documentation nested` too. The user who picks a node
    // from the search dropdown gets its ancestors open; their own collapse of its children survives.
    const { index } = buildTree(records());

    expect(ancestorKeys(index, 'child-1')).not.toContain('child-1');
    expect(ancestorKeys(index, 'grandchild-1')).not.toContain('grandchild-1');
  });

  it('a root has no ancestors', () => {
    const { index } = buildTree(records());

    expect(ancestorKeys(index, 'root-1')).toEqual([]);
    expect(ancestorKeys(index, 'root-2')).toEqual([]);
  });

  it('an unknown key answers [] (a selection the tree does not have reveals nothing)', () => {
    const { index } = buildTree(records());

    expect(ancestorKeys(index, 'nope')).toEqual([]);
    expect(ancestorKeys(index, '')).toEqual([]);
  });

  it('an orphan stops at the missing parent: it is already rendered as a root', () => {
    const { index } = buildTree([...records(), record('orphan-1', 'Orphan', 'not-in-the-response')]);

    // `not-in-the-response` is not a node, so it is not a key worth putting in `expanded` either.
    expect(ancestorKeys(index, 'orphan-1')).toEqual([]);
  });

  it('a cycle in the data terminates instead of looping (defensive: the tree CTE cannot produce one)', () => {
    // Hand-built on purpose. buildTree would make this a real cycle in the tree as well (A in B's children,
    // B in A's), which no traversal here could survive — the parentId walk guards itself with a seen set.
    const a = { key: 'a', label: 'A', data: record('a', 'A', 'b'), parentId: 'b', children: [] };
    const b = { key: 'b', label: 'B', data: record('b', 'B', 'a'), parentId: 'a', children: [] };
    const index: TreeIndex = { a, b };

    expect(ancestorKeys(index, 'a')).toEqual(['b']);
    expect(ancestorKeys(index, 'b')).toEqual(['a']);
  });
});

describe('mergeKeys: reveal without throwing away what the user opened by hand', () => {
  it('keeps the current keys in order and appends only what is new', () => {
    expect(mergeKeys(['root-2', 'root-1'], ['child-1'])).toEqual(['root-2', 'root-1', 'child-1']);
    expect(mergeKeys([], ['root-1', 'child-1'])).toEqual(['root-1', 'child-1']);
    expect(mergeKeys(['root-1'], [])).toEqual(['root-1']);
  });

  it('dedupes: an ancestor already open is not listed twice', () => {
    expect(mergeKeys(['root-1', 'child-1'], ['root-1', 'child-1', 'grandchild-1'])).toEqual([
      'root-1',
      'child-1',
      'grandchild-1',
    ]);
  });

  it('returns a NEW array and leaves the input untouched', () => {
    // QTree does the same thing when it delegates (`localSetExpanded` copies before it toggles,
    // QTree.js:1046-1049) because it is handing the list to a parent that owns it. Neither side may mutate
    // an array the other one is still holding.
    const current = ['root-1'];
    const merged = mergeKeys(current, ['child-1']);

    expect(merged).not.toBe(current);
    expect(current).toEqual(['root-1']);
  });
});
