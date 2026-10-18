import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { toRaw } from 'vue';

import { useNodeDialogs } from './useNodeDialogs';
import { useTreeStore } from '../../stores/treeStore';
import type { NoteNode } from '../../models/NoteNode';
// Vite `?raw` (the `src/api/client.test.ts` pattern): the shape of the composable — what it owns, what it
// is handed — is a source-text claim.
import nodeDialogsSource from './useNodeDialogs?raw';
import browseSource from '../../views/Browse.vue?raw';

/*
 * P4.5 — why this test exists.
 *
 * The three node dialogs (New / Rename / Delete) and their nine handlers moved out of `Browse.vue` into
 * `src/features/node/useNodeDialogs.ts`, joining the tree state `P4.4` had already moved into `treeStore`.
 * Like every other move in this phase it is invisible to typecheck, lint, build, format and the backend
 * capture pair, so the decisions the moved handlers make are pinned here — driven through the REAL
 * `treeStore` (the one tree, `P4.4`'s "one model, two views") with only the request faked.
 *
 * What is deliberately reproduced rather than improved (`P4` is behaviour-preserving, `docs/P4-PLAN.md` §C):
 *  - `confirmNewNode('')` alerts and `return`s BEFORE the `try/finally` that closes the dialog, so an empty
 *    name leaves the New-node dialog open. `confirmNodeRename('')` does the same. `confirmDeleteNode` with no
 *    node selected does the same. All three are pinned as shipped.
 *  - `handleDeleteNode` opens its dialog whether or not anything is selected — the empty-selection answer is
 *    the confirm's problem, not the opener's.
 *
 * The **D-12** half is pinned through the composable, not just the store: the Rename dialog is fed
 * `treeStore.selectedNode.label`, and a rename reaches `label` AND `data.name` on the object the tree and the
 * index share, so the prefill is the NEW name the next time the dialog opens. That is the rung gotcha **G46**
 * says this class of claim needs — a unit test that composes the real model and the real expression — and the
 * browser check `P4.4`'s record already stands behind it.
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
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true },
];

let alertsRecorded: string[] = [];

/** Shallow copies of the record `confirmNewNode` posts, taken INSIDE the stub at call time. The shipped
 *  handler stamps the answer's id onto the very object it posted (`node.id = created.id`) before inserting
 *  it, so reading the recorded call afterwards would see the mutated version. */
let postedRecords: NoteNode[] = [];

interface Harness {
  dialogs: ReturnType<typeof useNodeDialogs>;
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

  const dialogs = useNodeDialogs({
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

  it("stamps the answer's id onto the record it posted, then inserts THAT record (the shipped `node.id = created.id`)", async () => {
    const h = makeHarness();

    await h.dialogs.confirmNewNode('New branch');

    const postedObject = nodeServiceMock.createNode.mock.calls[0]![0] as NoteNode;

    expect(postedObject.id).toBe('created-1');
    // `toRaw` because Pinia state is reactive: the store hands out Vue's proxy of the very object the handler
    // posted, and the proxy is what every reader (the tree, the index, `selectedNode`) shares.
    expect(toRaw(h.treeStore.index['created-1'].data)).toBe(postedObject);
  });

  it('lands the created node in the ONE tree — under its parent, in the index too, dialog closed', async () => {
    const h = makeHarness();

    await h.dialogs.confirmNewNode('New branch');

    const parent = h.treeStore.index['root-1']!;

    expect(parent.children.map((child) => child.key)).toContain('created-1');
    expect(h.treeStore.index['created-1'].label).toBe('New branch');
    expect(h.treeStore.index['created-1'].data.parentId).toBe('root-1');
    // the tree and the index hold the SAME object, which is what a later rename patches through
    expect(parent.children[0]).toBe(h.treeStore.index['created-1']);
    expect(h.dialogs.newNodeDialogVisible.value).toBe(false);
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
    expect(h.treeStore.index['child-1'].label).toBe('Deep reports');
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
    expect(h.treeStore.index['child-1'].label).toBe('Renamed reports');
    expect(h.treeStore.index['child-1'].data.name).toBe('Renamed reports');
  });

  it('a failed rename raises the network-error dialog with the node id and leaves the label alone', async () => {
    nodeServiceMock.renameNode.mockRejectedValue(new Error('boom'));
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmNodeRename('Broken');

    expect(h.networkErrors).toEqual(['Failed to rename node (id=child-1)']);
    expect(h.treeStore.index['child-1'].label).toBe('Deep reports');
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

  it('deletes by KEY, and the node leaves the tree and the index (D-1: the dialog offers only live nodes)', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('child-1');
    expect(h.treeStore.index['child-1']).toBeUndefined();
    expect(h.treeStore.index['root-1'].children).toEqual([]);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
  });

  it('clears the selection when the node that disappears IS the selected one', async () => {
    const h = makeHarness({ selectNode: 'root-1' });

    await h.dialogs.confirmDeleteNode();

    expect(h.treeStore.selectedKey).toBe(null);
    expect(h.treeStore.selectedNode).toBe(null);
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

/* ------------------------------------------------------------------ *
 * The shape of the move, pinned from source text
 * ------------------------------------------------------------------ */

describe('the node half is the half that never touches the editor (why it is a second composable)', () => {
  it('it declares its three dialogs and its two inputs, and nothing else', () => {
    const visible = [...nodeDialogsSource.matchAll(/^ *const (\w+DialogVisible) = ref\(false\);$/gm)].map(
      (match) => match[1],
    );
    const inputs = [...nodeDialogsSource.matchAll(/^ *const (\w+Input) = ref\(''\);$/gm)].map((match) => match[1]);

    expect(visible).toEqual(['newNodeDialogVisible', 'deleteNodeDialogVisible', 'renameNodeDialogVisible']);
    expect(inputs).toEqual(['newNodeInput', 'renameNodeInput']);
  });

  it('its deps are EXACTLY the tree and the error dialog — no editor port, no guard', () => {
    const start = nodeDialogsSource.indexOf('export interface NodeDialogDeps {');
    const block = nodeDialogsSource.slice(start, nodeDialogsSource.indexOf('\n}', start));
    const props = [...block.matchAll(/^ {2}(\w+):/gm)].map((match) => match[1]);

    expect(start).toBeGreaterThan(-1);
    expect(props).toEqual(['treeStore', 'showNetworkError']);
  });

  it('Browse.vue supplies its own network-error dialog to BOTH halves, and keeps owning it', () => {
    expect([...browseSource.matchAll(/showNetworkError: showNetworkErrorDialog/g)]).toHaveLength(2);
    expect(browseSource).toContain('const showNetworkErrorDialog = (msg?: string) => {');
    // the dialog itself is not one of the seven that moved
    expect(browseSource).toContain("import NetworkErrorDialog from '../components/NetworkErrorDialog.vue';");
  });

  it('the requests are NodeService calls; this file imports neither axios nor the client', () => {
    expect(nodeDialogsSource).toContain("import { NodeService } from '../../api/endpoints/nodeService';");
    expect(nodeDialogsSource).not.toContain('../api/client');

    for (const call of ['NodeService.createNode(', 'NodeService.renameNode(', 'NodeService.deleteNode(']) {
      expect(nodeDialogsSource).toContain(call);
    }
  });

  it('and Browse.vue no longer declares any of the three node dialog refs', () => {
    for (const name of [
      'newNodeDialogVisible',
      'newNodeInput',
      'deleteNodeDialogVisible',
      'renameNodeDialogVisible',
      'renameNodeInput',
    ]) {
      expect(browseSource, name).not.toContain(`const ${name} = ref(`);
    }
  });
});
