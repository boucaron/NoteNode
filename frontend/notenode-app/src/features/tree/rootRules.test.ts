import { describe, expect, it } from 'vitest';

import type { NoteNode } from '../../models/NoteNode';
import { buildTree } from './treeOps';
import { isLastRootNode } from './rootRules';

/**
 * P5.14 (candidate D-30, THE PROTECTED ROOT) - the pins for the one frontend expression that says which node the tree
 * cannot lose. Plain data in, boolean out: no store, no request, no component, and the tree read is the REAL model,
 * built by the REAL `buildTree` from `NoteNode` records shaped like the `/notenodes/active` answer (a pin over a fake
 * model pins a fake: G45, D-8).
 *
 * Authority is the backend: `NoteNodeService.deleteNodeById` answers 409 when it is the last active root (commit
 * 606e77e). These rows pin the frontend agreeing with it on the same data and the same rule, including the half that
 * is NOT "roots are undeletable".
 *
 * 2026-10-27 (docs/P5-PLAN.md item 22): the count is of ACTIVE roots, so it reads the flag the backend's guard reads
 * (`WHERE n.parent_id IS NULL AND n.active = TRUE`). The show-deleted tick keeps a deleted root in `model.roots`, so
 * counting the whole list counts roots the tree cannot hold notes on; with the tick off nothing is marked and both
 * spellings answer the same thing.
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

  /** THE HALF A SHORTCUT WOULD GET WRONG: the rule protects the LAST root, not every root - with two alive, either one
   *  can go and the tree still has a place to hold notes. */
  it('a tree with two roots protects neither of them', () => {
    const model = buildTree([record('root-1', null), record('root-2', null), record('child-1', 'root-1')]);

    expect(model.roots.map((node) => node.key)).toEqual(['root-1', 'root-2']);
    expect(isLastRootNode(model, 'root-1')).toBe(false);
    expect(isLastRootNode(model, 'root-2')).toBe(false);
    expect(isLastRootNode(model, 'child-1')).toBe(false);
  });

  /** A CONTROL, not the function compared with itself (D-8): the rule re-derived from the records it was built from -
   *  a node is a root when its OWN parentId is null, the count that protects them is of the roots still marked active -
   *  and agreed with on every key of every shape. Shapes 4-5 are the ticked ones 2026-10-27 added. */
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

  /** 2026-10-27 (item 22): the shape the tick creates, and why the count had to change with it. Deleting one of two
   *  roots with the tick on keeps BOTH in the model - one live, one marked - so a `roots.length` count says "two roots,
   *  neither protected" and lets `confirmDeleteNode` ask for the last live root: the 409 this file exists to keep a
   *  user from ever seeing. */
  it('a marked root is not a live root: with one live root left, it and the marked one are both protected', () => {
    const model = buildTree([record('live-1', null), record('marked-1', null, false), record('child-1', 'live-1')]);

    expect(model.roots.map((root) => root.key)).toEqual(['live-1', 'marked-1']);
    expect(isLastRootNode(model, 'live-1')).toBe(true);
    // the backend's other half (`countActiveRoots() <= 1` over rows whose own parentId IS NULL) answers 409 for a
    // marked root too while a single live root is all the tree has; the browser refuses it here rather than forwarding
    // a 409 it cannot explain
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

    // `buildTree` nests a marked folder under the live parent it still names, and the live child under IT: that is what
    // keeps the subtree on screen while the folder above is deleted
    expect(model.roots.map((root) => root.key)).toEqual(['root-1']);
    expect(isLastRootNode(model, 'root-1')).toBe(true);
    expect(isLastRootNode(model, 'marked-1')).toBe(false);
    expect(isLastRootNode(model, 'child-1')).toBe(false);
  });

  /** No key is not a root and an empty tree has no root to protect: the delete handler is reachable with nothing
   *  selected (pinned in `useNodeRenameAndDeleteDialogs` since P4.5), so this answers false rather than crash or treat
   *  "nothing" as "the last root". */
  it('answers false for no key and for an empty tree', () => {
    const empty = buildTree([]);

    expect(isLastRootNode(empty, null)).toBe(false);
    expect(isLastRootNode(empty, undefined)).toBe(false);
    expect(isLastRootNode(empty, 'root-1')).toBe(false);
  });

  /** RECORDED AS SHIPPED, not fixed here (treeOps.ts names it): a node whose parent is not in the answer becomes a root
   *  in this model and counts against "the last root" too. 0 rows look like that today
   *  (logs/p5_f147_sql_precheck_counts.tsv: 0 notes and 0 nodes point at a missing parent); pinned so the rule is no
   *  surprise if one appears. */
  it('counts the orphan-becomes-a-root quirk as a root, the way buildTree does', () => {
    const model = buildTree([record('orphan-1', 'not-here')]);

    expect(model.roots.map((node) => node.key)).toEqual(['orphan-1']);
    expect(isLastRootNode(model, 'orphan-1')).toBe(true);
  });
});
