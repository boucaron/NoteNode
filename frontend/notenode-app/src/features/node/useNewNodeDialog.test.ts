import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { toRaw } from 'vue';

import { useNewNodeDialog } from './useNewNodeDialog';
import nodeDialogSource from './useNewNodeDialog?raw';
import { useTreeStore } from '../../stores/treeStore';
import type { NoteNode } from '../../models/NoteNode';

/*
 * P4.5b — why this file exists, and what moved into it.
 *
 * The New node dialog — its visibility ref, its text input and its three handlers — left `useNodeDialogs.ts`
 * for `./useNewNodeDialog.ts` when that file reached 262 lines, past the D20 <= 250 budget for a non-test
 * source file, and **D23** answered the line-budget question with SPLIT (the same answer **D22** gave for
 * `treeOps.ts`, executed as `P4.4d`). The cut is the one this folder makes by itself: New node is the only node
 * dialog that BUILDS a `NoteNode`, so it is the only half that imports the model. The `describe` block below is
 * `P4.5`'s test, verbatim: same `it` names, same assertions, same fixtures. What changed is only which
 * composable it drives — this half directly, instead of the whole node area.
 *
 * Why a test at all: a move like that is invisible to every gate. Typecheck, lint, build, format:check and the
 * backend capture pair all stay green while a created node lands in the wrong place, or the tree and the index
 * stop sharing the object a later rename patches. So the decisions are pinned here as data, driven through the
 * REAL `treeStore` (the one tree, `P4.4`'s "one model, two views") with only the request faked.
 *
 * What is deliberately reproduced rather than improved (`P4` is behaviour-preserving, docs/P4-PLAN.md §C):
 *  - `confirmNewNode('')` alerts and `return`s BEFORE the `try/finally` that closes the dialog, so an empty name
 *    leaves the New-node dialog open;
 *  - a node created with nothing selected is a ROOT (`parentId: null`), and the parentless insert goes to the
 *    FRONT of the root list;
 *  - the shipped `node.id = created.id` mutation: the handler stamps the answer's id onto the very record it
 *    posted, and `toRaw` is what proves the tree and the index hold that same object (gotcha **G48**).
 *
 * The `confirmNodeRename` / `confirmDeleteNode` quirks and the **D-12** prefill pins belong to the other half
 * (`./useNodeRenameAndDeleteDialogs.test.ts`).
 */

/* ------------------------------------------------------------------ *
 * The request, stubbed (never axios — gotcha G36).
 * ------------------------------------------------------------------ */

const nodeServiceMock = vi.hoisted(() => ({
  createNode: vi.fn(),
  renameNode: vi.fn(),
  deleteNode: vi.fn(),
}));

vi.mock('../../api/endpoints/nodeService', () => ({ NodeService: nodeServiceMock }));

/* ------------------------------------------------------------------ *
 * Fixtures + harness.
 * ------------------------------------------------------------------ */

const nodeRecords = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
];

let alertsRecorded: string[] = [];

/** Shallow copies of the record `confirmNewNode` posts, taken INSIDE the stub at call time. The shipped
 *  handler stamps the answer's id onto the very object it posted (`node.id = created.id`) before inserting
 *  it, so reading the recorded call afterwards would see the mutated version. */
let postedRecords: NoteNode[] = [];

interface Harness {
  dialogs: ReturnType<typeof useNewNodeDialog>;
  treeStore: ReturnType<typeof useTreeStore>;
  networkErrors: string[];
  alerts: string[];
  /** The node dialogs are all `async` (unlike three of the note ones), so a plain `await` reaches the end of
   *  each of their bodies — no microtask flush needed. */
}

const makeHarness = (options: { selectNode?: string | null } = {}): Harness => {
  const treeStore = useTreeStore();

  treeStore.loadTree(nodeRecords());
  treeStore.selectNodeKey(options.selectNode === undefined ? 'root-1' : options.selectNode);

  const networkErrors: string[] = [];

  const dialogs = useNewNodeDialog({
    treeStore,
    showNetworkError: (message) => {
      networkErrors.push(message);
    },
  });

  return { dialogs, treeStore, networkErrors, alerts: alertsRecorded };
};

beforeEach(() => {
  setActivePinia(createPinia());

  alertsRecorded = [];
  postedRecords = [];
  vi.stubGlobal('alert', (message: string) => {
    alertsRecorded.push(message);
  });

  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});

  nodeServiceMock.createNode.mockReset();
  nodeServiceMock.renameNode.mockReset();
  nodeServiceMock.deleteNode.mockReset();

  nodeServiceMock.createNode.mockImplementation(async (record: NoteNode) => {
    postedRecords.push({ ...record });

    return { ...record, id: 'created-1' };
  });
  nodeServiceMock.renameNode.mockImplementation(async () => ({ ok: true }));
  nodeServiceMock.deleteNode.mockImplementation(async () => ({ ok: true }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/* ------------------------------------------------------------------ *
 * New node
 * ------------------------------------------------------------------ */

describe('the New node dialog', () => {
  it('opens from the menu handler and closes from its cancel, writing nothing', () => {
    const h = makeHarness();

    h.dialogs.handleNewNode();
    expect(h.dialogs.newNodeDialogVisible.value).toBe(true);

    h.dialogs.cancelNewNode();
    expect(h.dialogs.newNodeDialogVisible.value).toBe(false);
    expect(nodeServiceMock.createNode).not.toHaveBeenCalled();
  });

  it('an empty name alerts and leaves the dialog OPEN — the shipped quirk, pinned not fixed', async () => {
    const h = makeHarness();

    h.dialogs.handleNewNode();
    await h.dialogs.confirmNewNode('   ');

    expect(h.alerts).toEqual(['The name cannot be empty!']);
    expect(nodeServiceMock.createNode).not.toHaveBeenCalled();
    expect(h.dialogs.newNodeDialogVisible.value).toBe(true);
  });

  it('trims the name and posts it under the node the tree has selected', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmNewNode('  Nested child  ');

    const posted = postedRecords[0]!;

    expect(posted.id).toBe(null);
    expect(posted.name).toBe('Nested child');
    expect(posted.parentId).toBe('child-1');
    expect(posted.active).toBe(true);
    expect(h.networkErrors).toEqual([]);
  });

  /**
   * THE FOLDER CREATE NAMES NO CREATION DATE EITHER (2026-11-01, docs/P5-ITEM26-STOP-20261101-1125.md WHAT REMAINS
   * ask 3, your word `b`), the folder twin of the note dialog's same ruling: `backend/…/model/NoteNode.java` maps
   * `create_date` `insertable = false` + `@Generated(event = INSERT)`, the column's `DEFAULT CURRENT_TIMESTAMP` answers
   * it on the database's clock, and the `new Date().toISOString()` this dialog used to stamp could only ever be
   * ignored by the backend. The key stays (`models/NoteNode.ts:5` declares `createDate: string | null`); its value is
   * `null` - "this request names no date". The date the tree then shows is the answer's, which `adoptStamp` already
   * reads. WATCHED FAILING at this stop: with the old line put back in `useNewNodeDialog.ts` this row goes red
   * `expected: <null> but was: <a 2026-11-01T…Z string>` (C:/msys64/tmp/p5_r235_guard_bites_node.txt), and it was green
   * again once the file was restored (`diff` exit 0).
   */
  it('posts NO creation date: the key is there and its value is null (2026-11-01 ask 3, your `b`)', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmNewNode('No date named');

    const posted = postedRecords[0]!;

    expect('createDate' in posted).toBe(true);
    expect(posted.createDate).toBe(null);
  });

  it("stamps the answer's id onto the record it posted, then inserts THAT record (the shipped `node.id = created.id`)", async () => {
    const h = makeHarness();

    await h.dialogs.confirmNewNode('New branch');

    const postedObject = nodeServiceMock.createNode.mock.calls[0]![0] as NoteNode;

    expect(postedObject.id).toBe('created-1');
    // `toRaw` because Pinia state is reactive: the store hands out Vue's proxy of the very object the handler
    // posted, and the proxy is what every reader (the tree, the index, `selectedNode`) shares.
    expect(toRaw(h.treeStore.index['created-1']!.data)).toBe(postedObject);
  });

  it('lands the created node in the ONE tree — under its parent, in the index too, dialog closed', async () => {
    const h = makeHarness();

    await h.dialogs.confirmNewNode('New branch');

    const parent = h.treeStore.index['root-1']!;

    expect(parent.children.map((child) => child.key)).toContain('created-1');
    expect(h.treeStore.index['created-1']!.label).toBe('New branch');
    expect(h.treeStore.index['created-1']!.data.parentId).toBe('root-1');
    // the tree and the index hold the SAME object, which is what a later rename patches through
    expect(parent.children[0]).toBe(h.treeStore.index['created-1']);
    expect(h.dialogs.newNodeDialogVisible.value).toBe(false);
  });

  /** P5.7 (docs/P5-PLAN.md section 6 row 5), the folder twin of the note create's rule: the row the tree GAINS has to
   *  carry the counter the ANSWER names, because that row is what the next folder rename, delete and restore names.
   *  The posted body carries 0 (a create names no claim, `NoteNodeService.insertNoteNode` writes 0 whatever it names);
   *  the answer below names a different number on purpose, so the pin reads the answer and not a constant. */
  it('adopts the counter the answer carries into the row the tree gains', async () => {
    nodeServiceMock.createNode.mockImplementation(async (record: NoteNode) => {
      // The snapshot is taken inside the stub because the handler ADOPTS INTO THE OBJECT IT POSTED (`node.revision =
      // …` after the request), so the body as sent is only readable before that write - the same reason this file's
      // stub copies the record into `postedRecords` at all.
      postedRecords.push({ ...record });
      return { ...record, id: 'created-1', revision: 4 };
    });
    const h = makeHarness();

    await h.dialogs.confirmNewNode('New branch');

    expect(postedRecords[0]!.revision).toBe(0);
    expect(h.treeStore.index['created-1']!.data.revision).toBe(4);
  });

  it('with nothing selected the new node is a ROOT (parentId null is the shipped meaning of "no selection")', async () => {
    const h = makeHarness({ selectNode: null });

    await h.dialogs.confirmNewNode('New root');

    expect(postedRecords[0]).toMatchObject({ parentId: null });
    // `treeOps.insertNodeIntoTree` puts a parentless insert at the FRONT of the root list, and `child-1` was
    // never a root of its own (it hangs under `root-1` in the fixture)
    expect(h.treeStore.roots.map((root) => root.key)).toEqual(['created-1', 'root-1']);
  });

  it('an answer without an id inserts nothing and still closes the dialog', async () => {
    nodeServiceMock.createNode.mockResolvedValue({});
    const h = makeHarness();

    await h.dialogs.confirmNewNode('Ghost');

    expect(h.treeStore.index['created-1']).toBeUndefined();
    expect(h.dialogs.newNodeDialogVisible.value).toBe(false);
  });

  it('a failed create raises the network-error dialog and changes no tree', async () => {
    nodeServiceMock.createNode.mockRejectedValue(new Error('boom'));
    const h = makeHarness();

    await h.dialogs.confirmNewNode('Failed');

    expect(h.networkErrors).toEqual(['Failed to create node']);
    expect(Object.keys(h.treeStore.index)).toEqual(['root-1', 'child-1']);
    expect(h.dialogs.newNodeDialogVisible.value).toBe(false);
  });

  /** Rung 3 (G48: counted with `split`, never `new RegExp`), and why this site has NO behaviour test of its own: a create
   *  names no counter the backend has to judge, so no `RevisionGuard` refusal can land here today. What is pinned is the
   *  READING - the failure half asks `refusalSentence` first and keeps the shipped copy as the fallback - because the
   *  refusals this address CAN answer (a create naming an identifier the database has or has not, a tree with no root) all
   *  speak in `detail`, and since 2026-10-30 the dialog shows what they say instead of "Failed to create node".
   *  Your word of that close: "On the delete I just had a network error but not the message". */
  it('the create half reads `detail` first and keeps the shipped copy as the fallback (G48)', () => {
    expect(nodeDialogSource.split('refusalSentence(error) ||').length - 1).toBe(1);
    expect(nodeDialogSource.split('Failed to create node').length - 1).toBe(1);
  });
});
