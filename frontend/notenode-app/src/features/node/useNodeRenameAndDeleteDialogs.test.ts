import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { useNodeRenameAndDeleteDialogs } from './useNodeRenameAndDeleteDialogs';
import { useTreeStore } from '../../stores/treeStore';
import type { NoteNode } from '../../models/NoteNode';

/*
 * P4.5b — why this file exists, and what moved into it.
 *
 * The Rename node dialog and the Delete node dialog — their visibility refs, the rename text input and their
 * six handlers — left `useNodeDialogs.ts` for `./useNodeRenameAndDeleteDialogs.ts` when that file reached 262
 * lines, past the D20 <= 250 budget for a non-test source file, and **D23** answered the line-budget question
 * with SPLIT (the same answer **D22** gave for `treeOps.ts`, executed as `P4.4d`). These two are the node
 * dialogs that act on a node the tree ALREADY has — each addresses it by the handle it already carries
 * (`data.id` for the rename, `key` for the delete) — which is why this half imports no `NoteNode` and why the
 * stub below has no `createNode`: a rename or a delete never creates one. The two `describe` blocks are
 * `P4.5`'s tests, verbatim: same `it` names, same assertions, same fixtures. What changed is only which
 * composable they drive — this half directly, instead of the whole node area.
 *
 * Why a test at all: a move like that is invisible to every gate, so the decisions are pinned here as data,
 * driven through the REAL `treeStore` (the one tree, `P4.4`'s "one model, two views") with only the request
 * faked.
 *
 * What is deliberately reproduced rather than improved (`P4` is behaviour-preserving, docs/P4-PLAN.md §C):
 *  - `confirmNodeRename('')` alerts and returns before the `finally` that closes its dialog, so it stays OPEN;
 *    `confirmDeleteNode` with no node selected does the same, and sends nothing;
 *  - `handleDeleteNode` opens its dialog whether or not anything is selected — the empty-selection answer is the
 *    confirm's problem, not the opener's.
 *
 * The **D-12** half is pinned through this composable, not just the store: the Rename dialog is fed
 * `treeStore.selectedNode.label`, and a rename reaches `label` AND `data.name` on the object the tree and the
 * index share, so the prefill is the NEW name the next time the dialog opens. That is the rung gotcha **G46**
 * says this class of claim needs — a unit test that composes the real model and the real expression — and the
 * browser check `P4.4`'s record already stands behind it.
 */

/* ------------------------------------------------------------------ *
 * The request, stubbed (never axios — gotcha G36).
 * ------------------------------------------------------------------ */

const nodeServiceMock = vi.hoisted(() => ({
  renameNode: vi.fn(),
  deleteNode: vi.fn(),
}));
vi.mock('../../api/endpoints/nodeService', () => ({ NodeService: nodeServiceMock }));

/* ------------------------------------------------------------------ *
 * Fixtures + harness.
 * ------------------------------------------------------------------ */

const nodeRecords = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true },
];

let alertsRecorded: string[] = [];

interface Harness {
  dialogs: ReturnType<typeof useNodeRenameAndDeleteDialogs>;
  treeStore: ReturnType<typeof useTreeStore>;
  networkErrors: string[];
  alerts: string[];
  /** The node dialogs are all `async` (unlike three of the note ones), so a plain `await` reaches the end of
   *  each of their bodies — no microtask flush needed. */
}

const makeHarness = (options: { selectNode?: string | null; records?: NoteNode[] } = {}): Harness => {
  const treeStore = useTreeStore();

  treeStore.loadTree(options.records ?? nodeRecords());
  treeStore.selectNodeKey(options.selectNode === undefined ? 'root-1' : options.selectNode);

  const networkErrors: string[] = [];

  const dialogs = useNodeRenameAndDeleteDialogs({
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
  vi.stubGlobal('alert', (message: string) => {
    alertsRecorded.push(message);
  });

  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});

  nodeServiceMock.renameNode.mockReset();
  nodeServiceMock.deleteNode.mockReset();

  nodeServiceMock.renameNode.mockImplementation(async () => ({ ok: true }));
  nodeServiceMock.deleteNode.mockImplementation(async () => ({ ok: true }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/* ------------------------------------------------------------------ *
 * Rename node — the D-12 prefill, composed through the composable
 * ------------------------------------------------------------------ */

describe('the Rename node dialog', () => {
  it('opens prefilled with the label the tree node really has (D-12, through this composable)', () => {
    const h = makeHarness({ selectNode: 'child-1' });

    h.dialogs.handleRenameNode();

    expect(h.dialogs.renameNodeInput.value).toBe('Deep reports');
    expect(h.dialogs.renameNodeDialogVisible.value).toBe(true);
  });

  it('with nothing selected it opens nothing and prefills nothing', () => {
    const h = makeHarness({ selectNode: null });

    h.dialogs.handleRenameNode();

    expect(h.dialogs.renameNodeDialogVisible.value).toBe(false);
    expect(h.dialogs.renameNodeInput.value).toBe('');
  });

  it('an empty title alerts and leaves the dialog OPEN — the same shipped quirk as the New node one', async () => {
    const h = makeHarness();

    h.dialogs.handleRenameNode();
    await h.dialogs.confirmNodeRename('   ');

    expect(h.alerts).toEqual(['The title cannot be empty!']);
    expect(nodeServiceMock.renameNode).not.toHaveBeenCalled();
    expect(h.dialogs.renameNodeDialogVisible.value).toBe(true);
  });

  it('with no selected node it warns, sends nothing, and returns BEFORE the finally that closes it', async () => {
    const warn = vi.spyOn(console, 'warn');
    const h = makeHarness({ selectNode: null });

    // Reachable the way the walk reaches it: the dialog opens on a selection, and the selection is gone by
    // the time its Save button is pressed (`onNodeSelect(null)` empties the tree the same way).
    h.treeStore.selectNodeKey('child-1');
    h.dialogs.handleRenameNode();
    expect(h.dialogs.renameNodeDialogVisible.value).toBe(true);

    h.treeStore.selectNodeKey(null);
    await h.dialogs.confirmNodeRename('Renamed anyway');

    expect(warn).toHaveBeenCalledWith('No node selected or invalid node');
    expect(nodeServiceMock.renameNode).not.toHaveBeenCalled();
    expect(h.treeStore.index['child-1']!.label).toBe('Deep reports');
    expect(h.dialogs.renameNodeDialogVisible.value).toBe(true);
  });

  it('renames through NoteService and rewrites the ONE tree both views read', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmNodeRename('Renamed reports');

    expect(nodeServiceMock.renameNode).toHaveBeenCalledWith('child-1', 'Renamed reports');

    const node = h.treeStore.index['child-1']!;

    expect(node.label).toBe('Renamed reports');
    expect(node.data.name).toBe('Renamed reports');
    expect(h.dialogs.renameNodeDialogVisible.value).toBe(false);
  });

  it('after a rename the dialog prefills the NEW name — the half that made D-12 a defect and not a one-liner', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    h.dialogs.handleRenameNode();
    expect(h.dialogs.renameNodeInput.value).toBe('Deep reports');

    await h.dialogs.confirmNodeRename('Renamed reports');
    h.dialogs.cancelNodeRename();
    h.dialogs.handleRenameNode();

    expect(h.dialogs.renameNodeInput.value).toBe('Renamed reports');
    // and the tree the sidebar renders shows the same string, from the same node object
    expect(h.treeStore.index['child-1']!.label).toBe('Renamed reports');
    expect(h.treeStore.index['child-1']!.data.name).toBe('Renamed reports');
  });

  it('a failed rename raises the network-error dialog with the node id and leaves the label alone', async () => {
    nodeServiceMock.renameNode.mockRejectedValue(new Error('boom'));
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmNodeRename('Broken');

    expect(h.networkErrors).toEqual(['Failed to rename node (id=child-1)']);
    expect(h.treeStore.index['child-1']!.label).toBe('Deep reports');
    expect(h.dialogs.renameNodeDialogVisible.value).toBe(false);
  });

  it('cancel closes it and renames nothing', () => {
    const h = makeHarness();

    h.dialogs.handleRenameNode();
    h.dialogs.cancelNodeRename();

    expect(h.dialogs.renameNodeDialogVisible.value).toBe(false);
    expect(nodeServiceMock.renameNode).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ *
 * Delete node
 * ------------------------------------------------------------------ */

describe('the Delete node dialog', () => {
  it('opens whether or not anything is selected (the opener never checked)', () => {
    const h = makeHarness({ selectNode: null });

    h.dialogs.handleDeleteNode();

    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(true);
  });

  /**
   * NEW at P5.14 commit 5 (candidate D-30, THE PROTECTED ROOT, logs/p5_f112_answer_d30_ruling.txt). The default
   * harness has ONE root, so this is the live shape: the menu's Delete on the root alerts, its dialog NEVER opens,
   * and NO request leaves. The authority for the rule is the backend (409, backend commit 606e77e); what is refused
   * here is the user walking into that 409 and reading it as the generic network-error dialog - the same lesson
   * P5.8 commit 5 recorded for the 255 cap.
   */
  it('refuses the last root at the opener: the dialog never opens and nothing is sent', async () => {
    const h = makeHarness({ selectNode: 'root-1' });

    h.dialogs.handleDeleteNode();

    expect(h.alerts).toEqual(['The root node cannot be deleted: the tree needs a root.']);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
    expect(nodeServiceMock.deleteNode).not.toHaveBeenCalled();
    expect(h.treeStore.index['root-1']).toBeDefined();
  });

  /** THE SAME RULE AT THE OTHER END OF THE SAME ACTION (the rule itself lives once, in ../tree/rootRules.ts): with the
   *  confirm dialog already open, confirming still refuses, closes the dialog, keeps the node and sends nothing. */
  it('refuses the last root at the confirm too, closes the dialog and keeps the node', async () => {
    const h = makeHarness({ selectNode: 'root-1' });

    h.dialogs.deleteNodeDialogVisible.value = true;
    await h.dialogs.confirmDeleteNode();

    expect(h.alerts).toEqual(['The root node cannot be deleted: the tree needs a root.']);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
    expect(nodeServiceMock.deleteNode).not.toHaveBeenCalled();
    expect(h.treeStore.index['root-1']).toBeDefined();
    expect(h.treeStore.selectedKey).toBe('root-1');
  });

  /** THE HALF A SHORTCUT WOULD GET WRONG, pinned through the handler and not just the rule: a root is only protected
   *  while it is the LAST one. With a second root in the tree the same action opens its dialog and goes through. */
  it('opens and deletes for a root when another root is still alive', async () => {
    const h = makeHarness({
      selectNode: 'root-1',
      records: [
        { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true },
        { id: 'root-2', name: 'Second root', parentId: null, createDate: null, active: true },
        { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true },
      ],
    });

    h.dialogs.handleDeleteNode();
    await h.dialogs.confirmDeleteNode();

    expect(h.alerts).toEqual([]);
    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('root-1');
    expect(h.treeStore.index['root-1']).toBeUndefined();
    expect(h.treeStore.roots.map((node) => node.key)).toEqual(['root-2']);
  });

  /** THE BACKEND STAYS THE AUTHORITY, recorded not assumed: if a delete of the last root ever reached the request
   *  anyway, the answer is 409 and this handler's catch turns any failed delete into the network-error dialog while
   *  keeping the node. Pinned here on a rejected request, because the 409 itself is not yet evidenced in the shipped
   *  process (no restart yet in this rung) and a browser can only be answered by the user (G46). */
  it('a refused delete keeps the node in the tree and raises the error dialog', async () => {
    nodeServiceMock.deleteNode.mockRejectedValue(new Error('409 Conflict'));
    const h = makeHarness({
      selectNode: 'child-1',
      records: [
        { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true },
        { id: 'root-2', name: 'Second root', parentId: null, createDate: null, active: true },
        { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true },
      ],
    });

    await h.dialogs.confirmDeleteNode();

    expect(h.networkErrors).toEqual(['Error deleting node: Error: 409 Conflict']);
    expect(h.treeStore.index['child-1']).toBeDefined();
  });

  it('deletes by KEY, and the node leaves the tree and the index (D-1: the dialog offers only live nodes)', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('child-1');
    expect(h.treeStore.index['child-1']).toBeUndefined();
    expect(h.treeStore.index['root-1']!.children).toEqual([]);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
  });

  /**
   * RE-POINTED at P5.14 commit 5 (the protected root) while keeping the claim it exists to hold, word for word: a
   * delete clears the selection when the node that disappears IS the selected one. Measured red first
   * (logs/p5_f187_c5_red_first.txt: the deletion simply stopped happening, `expected 'root-1' to be null`). The case
   * cannot be walked on a one-root tree any more - that node is protected now - so the harness carries a second root
   * and the node deleted is still a root and still the selected one.
   */
  it('clears the selection when the node that disappears IS the selected one', async () => {
    const h = makeHarness({
      selectNode: 'root-1',
      records: [
        { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true },
        { id: 'root-2', name: 'Second root', parentId: null, createDate: null, active: true },
        { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true },
      ],
    });

    await h.dialogs.confirmDeleteNode();

    expect(h.treeStore.selectedKey).toBe(null);
    expect(h.treeStore.selectedNode).toBe(null);
    expect(h.treeStore.roots.map((node) => node.key)).toEqual(['root-2']);
  });

  it('and clears the Move dialog target too — the stale target `P4.4` named as D-1', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    h.treeStore.selectMoveTarget('child-1');
    await h.dialogs.confirmDeleteNode();

    expect(h.treeStore.moveTargetKey).toBe(null);
    expect(h.treeStore.moveTargetNode).toBe(null);
  });

  it('with nothing selected it sends nothing and leaves the dialog open', async () => {
    const h = makeHarness({ selectNode: null });

    h.dialogs.handleDeleteNode();
    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).not.toHaveBeenCalled();
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(true);
  });

  it('a failed delete raises the network-error dialog and keeps the node', async () => {
    nodeServiceMock.deleteNode.mockRejectedValue(new Error('boom'));
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmDeleteNode();

    expect(h.networkErrors).toEqual(['Error deleting node: Error: boom']);
    expect(h.treeStore.index['child-1']).toBeDefined();
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
  });

  it('cancel closes it and deletes nothing', () => {
    const h = makeHarness();

    h.dialogs.handleDeleteNode();
    h.dialogs.cancelDeleteNode();

    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
    expect(nodeServiceMock.deleteNode).not.toHaveBeenCalled();
  });
});
