import { describe, expect, it } from 'vitest';

import type { NoteNode } from '../../models/NoteNode';
import { buildTree } from './treeOps';
import { isLastRootNode } from './rootRules';

/**
 * P5.14 (candidate D-30, THE PROTECTED ROOT) - the pins for the one frontend expression that says which node the tree
 * cannot lose. Plain data in, boolean out: no store, no request, no component. The tree it reads is the REAL model,
 * built by the REAL `buildTree` from `NoteNode` records shaped like the `/notenodes/active` answer - a pin that does
 * not compose the real model is a pin of a fake (gotcha G45, the D-8 precedent).
 *
 * WHY THESE ROWS EXIST AT ALL: the authority is the backend (NoteNodeService.deleteNodeById answers 409 when it is the
 * last active root, backend commit 606e77e). What this file pins is the frontend agreeing with it on the same data and
 * on the same rule - including the half that is NOT "roots are undeletable".
 */

const record = (id: string, parentId: string | null): NoteNode => ({
  id,
  name: id,
  parentId,
  createDate: null,
  active: true,
});

describe('the last root of the tree', () => {
  it('a one-root tree protects its root and protects nothing under it', () => {
    const model = buildTree([record('root-1', null), record('child-1', 'root-1'), record('grand-1', 'child-1')]);

    expect(isLastRootNode(model, 'root-1')).toBe(true);
    expect(isLastRootNode(model, 'child-1')).toBe(false);
    expect(isLastRootNode(model, 'grand-1')).toBe(false);
  });

  /** THE HALF A SHORTCUT WOULD GET WRONG: the rule protects the LAST root, not every root. With two roots alive,
   *  either one can go, and the tree still has a place to hold notes afterwards. */
  it('a tree with two roots protects neither of them', () => {
    const model = buildTree([record('root-1', null), record('root-2', null), record('child-1', 'root-1')]);

    expect(model.roots.map((node) => node.key)).toEqual(['root-1', 'root-2']);
    expect(isLastRootNode(model, 'root-1')).toBe(false);
    expect(isLastRootNode(model, 'root-2')).toBe(false);
    expect(isLastRootNode(model, 'child-1')).toBe(false);
  });

  /** A CONTROL, not the function compared with itself (the D-8 precedent): the rule is checked against the records it
   *  was built from, spelled a different way - a node is a root when its OWN parentId is null, and the root count is
   *  the number of such records. isLastRootNode must agree on every key, for one-root and many-root shapes. */
  it('agrees with the parentId the records themselves carry, on every key', () => {
    const shapes: NoteNode[][] = [
      [record('root-1', null), record('child-1', 'root-1')],
      [record('root-1', null), record('root-2', null), record('child-1', 'root-2')],
      [record('root-1', null)],
    ];

    shapes.forEach((records) => {
      const model = buildTree(records);
      const rootIds = records.filter((node) => node.parentId === null).map((node) => node.id);

      records.forEach((node) => {
        const key = node.id!;
        const expected = rootIds.length === 1 && rootIds[0] === key;

        expect(isLastRootNode(model, key)).toBe(expected);
      });
    });
  });

  /** No key is not a root, and an empty tree has no root to protect. The delete handler can be reached with nothing
   *  selected - `useNodeRenameAndDeleteDialogs` has pinned that shape since P4.5 - so this has to answer false
   *  rather than crash or treat "nothing" as "the last root". */
  it('answers false for no key and for an empty tree', () => {
    const empty = buildTree([]);

    expect(isLastRootNode(empty, null)).toBe(false);
    expect(isLastRootNode(empty, undefined)).toBe(false);
    expect(isLastRootNode(empty, 'root-1')).toBe(false);
  });

  /** RECORDED AS SHIPPED, not fixed here (treeOps.ts names it): a node whose parent is not in the answer becomes a
   *  root in this model, so it counts against "the last root" too. Today ZERO rows look like that - measured on the
   *  live data in logs/p5_f147_sql_precheck_counts.tsv (0 notes and 0 nodes point at a missing parent) - and the pin
   *  is here so the rule is not a surprise if such a row ever appears. */
  it('counts the orphan-becomes-a-root quirk as a root, the way buildTree does', () => {
    const model = buildTree([record('orphan-1', 'not-here')]);

    expect(model.roots.map((node) => node.key)).toEqual(['orphan-1']);
    expect(isLastRootNode(model, 'orphan-1')).toBe(true);
  });
});
