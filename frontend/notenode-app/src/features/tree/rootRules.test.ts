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
 *
 * **2026-10-27, THE RULE NOW READS THE SAME FLAG THE BACKEND'S GUARD READS.** `src/features/tree/rootRules.ts` counted
 * `roots.length` while that array could only ever hold live folders; since the tree panel's show-deleted tick can be
 * on - and since a delete now LEAVES a marked root in the tree while the tick is on (docs/P5-PLAN.md item 22, your
 * word: "if 'Show deleted' is selected and you delete a note or a node, it is not shown while it should be shown") -
 * the whole list can name roots the tree cannot hold notes on. The guard the frontend is matching is
 * `WHERE n.parent_id IS NULL AND n.active = TRUE`, so the count is of ACTIVE roots and the key has to be a root of
 * this model, marked or not. With a tick off nothing in the array is marked, every row below that predates this
 * paragraph reads exactly what it read before, and the control rung underneath them is re-taken against both halves.
 */

const record = (id: string, parentId: string | null, active = true): NoteNode => ({
  id,
  name: id,
  parentId,
  createDate: null,
  active,
  revision: 0,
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
   *  was built from, spelled a different way - a node is a root when its OWN parentId is null, and the count that
   *  protects them is of the roots still marked active. isLastRootNode must agree on every key, for one-root and
   *  many-root shapes, ticked and unticked (the last two shapes are the ones 2026-10-27 added: a marked root the tree
   *  tick keeps in the model). */
  it('agrees with the parentId and the active flag the records themselves carry, on every key', () => {
    const shapes: NoteNode[][] = [
      [record('root-1', null), record('child-1', 'root-1')],
      [record('root-1', null), record('root-2', null), record('child-1', 'root-2')],
      [record('root-1', null)],
      [record('root-1', null), record('marked-1', null, false), record('child-1', 'root-1')],
      [record('root-1', null), record('root-2', null), record('marked-1', null, false)],
    ];

    shapes.forEach((records) => {
      const model = buildTree(records);
      const rootIds = records.filter((node) => node.parentId === null).map((node) => node.id);
      const liveRootCount = records.filter((node) => node.parentId === null && node.active).length;

      records.forEach((node) => {
        const key = node.id!;
        const expected = liveRootCount <= 1 && rootIds.includes(key);

        expect(isLastRootNode(model, key)).toBe(expected);
      });
    });
  });

  /** NEW 2026-10-27: the shape the tree tick creates, and the reason the count had to change with it. Delete one of
   *  two roots with the tick on and the model keeps BOTH - one live, one marked - so a `roots.length` count would say
   *  "two roots, neither protected" and let `confirmDeleteNode` ask for the last live root, which is exactly the 409
   *  this file exists to keep a user from ever seeing. */
  it('a marked root is not a live root: with one live root left, it and the marked one are both protected', () => {
    const model = buildTree([record('live-1', null), record('marked-1', null, false), record('child-1', 'live-1')]);

    expect(model.roots.map((root) => root.key)).toEqual(['live-1', 'marked-1']);
    expect(isLastRootNode(model, 'live-1')).toBe(true);
    // the other half of the backend's own guard (`marked.parentId IS NULL` AND `countActiveRoots() <= 1`): the backend
    // answers 409 for a marked root too while a single live root is all the tree has, so the browser refuses it here
    // rather than forwarding a refusal it cannot explain
    expect(isLastRootNode(model, 'marked-1')).toBe(true);
    expect(isLastRootNode(model, 'child-1')).toBe(false);
  });

  it('a marked root beside two live roots protects nothing - which is what the backend allows as well', () => {
    const model = buildTree([record('live-1', null), record('live-2', null), record('marked-1', null, false)]);

    expect(isLastRootNode(model, 'live-1')).toBe(false);
    expect(isLastRootNode(model, 'live-2')).toBe(false);
    expect(isLastRootNode(model, 'marked-1')).toBe(false);
  });

  it('a marked folder BELOW the roots changes nothing: it is not a root of this model and it is not protected', () => {
    const model = buildTree([
      record('root-1', null),
      record('marked-1', 'root-1', false),
      record('child-1', 'marked-1'),
    ]);

    // `buildTree` nests a marked folder under the live parent it still names, and nests the live child under IT -
    // which is what keeps the subtree on screen while the folder above is deleted
    expect(model.roots.map((root) => root.key)).toEqual(['root-1']);
    expect(isLastRootNode(model, 'root-1')).toBe(true);
    expect(isLastRootNode(model, 'marked-1')).toBe(false);
    expect(isLastRootNode(model, 'child-1')).toBe(false);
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
