import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { useNodeRenameAndDeleteDialogs } from './useNodeRenameAndDeleteDialogs';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import { folderStateLabel } from '../trash/trashLabels';
import { MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';

/*
 * P4.5b - the Rename / Delete node half of the node dialogs: the two visibility refs, the rename text input and the
 * six handlers left `useNodeDialogs.ts` at 262 lines (past the D20 <= 250 budget for a non-test source file) when
 * **D23** answered SPLIT, as **D22** did for `treeOps.ts` in `P4.4d`. `P4.5`'s tests, verbatim - same `it` names,
 * assertions and fixtures; only the composable they drive changed. These two dialogs act on a node the tree ALREADY
 * has, each addressed by the handle it carries (`data.id` for the rename, `key` for the delete): this half imports no
 * `NoteNode` and its stub has no `createNode`.
 *
 * Pinned as DATA, driven through the REAL `treeStore` (`P4.4`'s "one model, two views") with only the requests
 * faked, because a move like that is invisible to every gate. The shipped quirks are reproduced, not improved
 * (docs/P4-PLAN.md section C): `confirmNodeRename('')` alerts and leaves its dialog OPEN, `confirmDeleteNode` with
 * no node selected sends nothing and stays open too, and `handleDeleteNode` opens whatever the selection is.
 *
 * **D-12** is pinned through this composable, not just the store: the Rename dialog is fed
 * `treeStore.selectedNode.label`, and a rename writes `label` AND `data.name` on the object the tree and the index
 * share, so the prefill is the NEW name the next time it opens: the rung **G46** asks for (a real model, a real
 * expression), with `P4.4`'s browser check standing behind it.
 *
 * **27 Oct: which of the TWO model answers a marking-delete gets** (your word "if 'Show deleted' is selected and you
 * delete a note or a node, it is not shown while it should be shown"). `treeStore.removeNode`, the one answer
 * `confirmDeleteNode` had, is right only for a tree built out of the active walk alone; while
 * `src/components/TreePanel.vue`'s show-deleted tick is on, the marked folder is in the model and must stay there,
 * marked. Both sides are pinned below. The harness raises the tick through its only writer
 * `src/stores/trashStore.ts`, and a `makeHarness()` that does not name `showDeletedFolders` writes it OFF through
 * that same action.
 *
 * **30 Oct: what the ticked side pins, the re-read docs/P5-PLAN.md section 2 item 27 rules.** A folder delete is a
 * write on the row (`NoteNodeRepository.markNodeInactive` reads `SET active = FALSE, revision = :next`), and the tick
 * kept that folder carrying the counter from BEFORE that write - the one `../trash/useTrashPanel.ts` read for the
 * user's own `Restore`, so the app refused its own write with a 409. The ruled fix, option (b):
 * `../trash/useReReadAfterMarking.ts` asks both folder walks and the selected folder's note rows again. Hence the
 * stubs below stand for the FOLDER TABLE, not four flat answers: a delete marks a row and raises its counter there,
 * every walk answers a COPY of what it holds now, and the marked walk answers the marked rows - so the tree ends up
 * holding a folder the server itself calls deleted, at the number the server wrote.
 */

/* One page, the shape every list answer carries (`../../models/Page.ts`): `last: true`, `totalPages: 1` - the page
   loop has to stop after the first call or the request counts below mean nothing. */
function singlePage<T>(rows: T[], pageNumber = 0, pageSize = TABLE_PAGE_SIZE): Page<T> {
  const size = rows.length > pageSize ? pageSize : Math.max(pageSize, rows.length);

  return {
    content: rows,
    empty: rows.length === 0,
    first: pageNumber === 0,
    last: true,
    number: pageNumber,
    numberOfElements: rows.length,
    pageable: {
      offset: pageNumber * size,
      pageNumber,
      pageSize: size,
      paged: true,
      unpaged: false,
      sort: UNSORTED,
    },
    size,
    sort: UNSORTED,
    totalElements: rows.length,
    totalPages: 1,
  };
}

/* ------------------------------------------------------------------ *
 * The requests, stubbed (never axios - gotcha G36).
 * ------------------------------------------------------------------ */

const nodeServiceMock = vi.hoisted(() => ({
  renameNode: vi.fn(),
  deleteNode: vi.fn(),
  // The two folder walks the re-read asks (item 27). `folderRecords()` in `../trash/useTrashPanel.ts` is their reader.
  listActiveNodes: vi.fn(),
  listTrashNodes: vi.fn(),
}));

const noteServiceMock = vi.hoisted(() => ({
  getNotesByParent: vi.fn(),
  listTrashNotes: vi.fn(),
}));

vi.mock('../../api/endpoints/nodeService', () => ({ NodeService: nodeServiceMock }));
/* `../trash/useTrashPanel.ts` imports BOTH endpoint modules, so the notes reads are faked here too - else a live one
   enters a test outside `src/api` (gotcha G36). */
vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));

/* ------------------------------------------------------------------ *
 * Fixtures + harness.
 * ------------------------------------------------------------------ */

const nodeRecords = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
];

let alertsRecorded: string[] = [];

/* The stands for what the SERVER holds (item 27): objects SEPARATE from what the stores hold. The five list stubs
   answer a COPY of them, so a counter a delete raises on a row reaches the client only through a read, never a
   patch. */
let serverFolders: NoteNode[] = [];
let serverNotes: Note[] = [];

/** One walk of the folder stand, as the backend's own two addresses narrow it: `GET /notenodes/active` the live
 *  folders, `GET /notenodes/inactive` the marked ones; neither names what a marked folder hides. */
const foldersInWalk = (marked: boolean): NoteNode[] =>
  serverFolders.filter((row) => row.active === !marked).map((row) => ({ ...row }));

interface Harness {
  dialogs: ReturnType<typeof useNodeRenameAndDeleteDialogs>;
  treeStore: ReturnType<typeof useTreeStore>;
  /** The tick's one owner, handed back so a test can read the flag the handler read rather than assume it. */
  trash: ReturnType<typeof useTrashStore>;
  networkErrors: string[];
  alerts: string[];
  /** The node dialogs are all `async`, so a plain `await` reaches the end of each body - no microtask flush needed. */
}

const makeHarness = (
  options: { selectNode?: string | null; records?: NoteNode[]; showDeletedFolders?: boolean } = {},
): Harness => {
  const treeStore = useTreeStore();
  const trash = useTrashStore();

  const records = options.records ?? nodeRecords();

  serverFolders = records.map((row) => ({ ...row }));
  serverNotes = [];

  treeStore.loadTree(records);
  treeStore.selectNodeKey(options.selectNode === undefined ? 'root-1' : options.selectNode);

  // The tick is raised through its owner (`TreePanel.vue`'s own write path), never as a flag on the harness: a
  // handler reading a copy of it would pass here and fail in the page. Written on EVERY harness, off spelled as an
  // action too - the two harnesses of one test share one pinia.
  trash.setShowDeletedFolders(options.showDeletedFolders === true);

  const networkErrors: string[] = [];

  const dialogs = useNodeRenameAndDeleteDialogs({
    treeStore,
    showNetworkError: (message) => {
      networkErrors.push(message);
    },
  });

  return { dialogs, treeStore, trash, networkErrors, alerts: alertsRecorded };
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
  nodeServiceMock.listActiveNodes.mockReset();
  nodeServiceMock.listTrashNodes.mockReset();
  noteServiceMock.getNotesByParent.mockReset();
  noteServiceMock.listTrashNotes.mockReset();

  nodeServiceMock.renameNode.mockImplementation(async () => ({ ok: true }));
  /* The folder stand, item 27: a delete is a WRITE on the row it marks (`NoteNodeRepository.markNodeInactive` =
       `SET active = FALSE, revision = :next`), so the stand marks the folder AND raises its counter, and the walks
       then answer a copy of what it holds - what `folderRecords()` concatenates when the tree tick is on. */
  nodeServiceMock.deleteNode.mockImplementation(async (id: string) => {
    const row = serverFolders.find((candidate) => candidate.id === id);

    if (row) {
      row.active = false;
      row.revision += 1;
    }

    return { ok: true };
  });
  nodeServiceMock.listActiveNodes.mockImplementation(async (page = 0, size = MAX_PAGE_SIZE) =>
    singlePage(foldersInWalk(false), page, size),
  );
  nodeServiceMock.listTrashNodes.mockImplementation(async (page = 0, size = MAX_PAGE_SIZE) =>
    singlePage(foldersInWalk(true), page, size),
  );
  /* The notes half of a folder re-read: the stand starts empty (this file is about the tree) and one test below
       fills it. */
  noteServiceMock.getNotesByParent.mockImplementation(async (parentId: string, page = 0, size = TABLE_PAGE_SIZE) =>
    singlePage(
      serverNotes.filter((row) => row.parentNotenodeId === parentId && row.active).map((row) => ({ ...row })),
      page,
      size,
    ),
  );
  noteServiceMock.listTrashNotes.mockImplementation(async (page = 0, size = MAX_PAGE_SIZE) =>
    singlePage(
      serverNotes.filter((row) => !row.active).map((row) => ({ ...row })),
      page,
      size,
    ),
  );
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

    // Reachable the way the walk reaches it: the dialog opens on a selection that is gone by the Save press.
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
    // P5.7: the answer NAMES its counter (7), so the row ends holding the server's number, not the one the request
    // named (0) - the branch `carriedRevision` takes when a write answers.
    nodeServiceMock.renameNode.mockImplementation(async () => ({ id: 'child-1', revision: 7 }));

    await h.dialogs.confirmNodeRename('Renamed reports');

    expect(nodeServiceMock.renameNode).toHaveBeenCalledWith('child-1', 'Renamed reports', 0);

    const node = h.treeStore.index['child-1']!;

    expect(node.label).toBe('Renamed reports');
    expect(node.data.name).toBe('Renamed reports');
    /* THE ADOPTION PIN (P5-PLAN section 6 row 5): `data` is the SAME object the index, the rendered tree and the
       Move-note dialog share, so the counter written here is the one the NEXT write on this node names. A row left
       holding 0 - what this very request claimed - is refused by its own next rename / delete / restore with a 409. */
    expect(node.data.revision).toBe(7);
    expect(h.dialogs.renameNodeDialogVisible.value).toBe(false);
  });

  /** THE OTHER BRANCH: an answer with no `revision` key adopts the guarded write's own rule - one higher than the
   *  claim - and the row carries THAT, not the stale number it started with. */
  it("adopts one above the claim when the answer names no counter (the guarded write's own rule)", async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmNodeRename('Renamed reports');

    expect(nodeServiceMock.renameNode).toHaveBeenCalledWith('child-1', 'Renamed reports', 0);
    expect(h.treeStore.index['child-1']!.data.revision).toBe(1);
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

  /** 30 Oct, your word after the live two-tab walk ("On the delete I just had a network error but not the message"):
   *  a REFUSAL is not a network failure - the body carries why (`detail`, in the one `application/problem+json`
   *  shape, the ruling of 25 Oct) and `refusalSentence` reads it. The test above is the FALLBACK half (a plain
   *  `Error` names no sentence); this is the refusal half, and the sentence below is
   *  `RevisionGuard.stale("folder", "rename")`'s, character for character. */
  it('a rename refused as stale shows THE SENTENCE THE SERVER WROTE, and writes nothing locally', async () => {
    const sentence = 'This folder has been changed by someone else since it was last seen: the rename was refused.';
    nodeServiceMock.renameNode.mockRejectedValue({ response: { data: { detail: sentence } } });
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmNodeRename('Renamed over a race');

    expect(h.networkErrors).toEqual([sentence]);
    expect(h.treeStore.index['child-1']!.label).toBe('Deep reports');
    expect(h.treeStore.index['child-1']!.data.name).toBe('Deep reports');
    // the counter is NOT adopted on a refusal either: the row this client keeps still names what it named before
    expect(h.treeStore.index['child-1']!.data.revision).toBe(0);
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

  /** P5.14 commit 5 (candidate D-30, THE PROTECTED ROOT, logs/p5_f112_answer_d30_ruling.txt): on the ONE root of the
   *  default harness the menu's Delete alerts, its dialog NEVER opens and NO request leaves. The authority is the
   *  backend (409, backend commit 606e77e); what is refused here is the user walking into that 409 and reading it as
   *  the generic network-error dialog. */
  it('refuses the last root at the opener: the dialog never opens and nothing is sent', async () => {
    const h = makeHarness({ selectNode: 'root-1' });

    h.dialogs.handleDeleteNode();

    expect(h.alerts).toEqual(['The root node cannot be deleted: the tree needs a root.']);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
    expect(nodeServiceMock.deleteNode).not.toHaveBeenCalled();
    expect(h.treeStore.index['root-1']).toBeDefined();
  });

  /** THE SAME RULE AT THE OTHER END OF THE ACTION (it lives once, in `../tree/rootRules.ts`): confirming with the
   *  dialog already open still refuses, closes it, keeps the node and sends nothing. */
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

  /** THE HALF A SHORTCUT WOULD GET WRONG, pinned through the handler: a root is protected only while it is the LAST
   *  one. With a second root the same action opens its dialog and goes through. */
  it('opens and deletes for a root when another root is still alive', async () => {
    const h = makeHarness({
      selectNode: 'root-1',
      records: [
        { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'root-2', name: 'Second root', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
      ],
    });

    h.dialogs.handleDeleteNode();
    await h.dialogs.confirmDeleteNode();

    expect(h.alerts).toEqual([]);
    // P5.7: the claim a folder delete names is the counter the tree row carries (0 - `nodeRecords()` writes it).
    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('root-1', 0);
    expect(h.treeStore.index['root-1']).toBeUndefined();
    expect(h.treeStore.roots.map((node) => node.key)).toEqual(['root-2']);
  });

  /** THE BACKEND STAYS THE AUTHORITY, recorded not assumed: a delete of the last root that ever reached the request
   *  answers 409, and this catch turns it into the network-error dialog. The 409 itself is not yet evidenced in the
   *  shipped process, so it is pinned on a rejected request (G46). */
  it('a refused delete keeps the node in the tree and raises the error dialog', async () => {
    nodeServiceMock.deleteNode.mockRejectedValue(new Error('409 Conflict'));
    const h = makeHarness({
      selectNode: 'child-1',
      records: [
        { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'root-2', name: 'Second root', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
      ],
    });

    await h.dialogs.confirmDeleteNode();

    expect(h.networkErrors).toEqual(['Error deleting node: Error: 409 Conflict']);
    expect(h.treeStore.index['child-1']).toBeDefined();
  });

  it('deletes by KEY, and the node leaves the tree and the index (D-1: the dialog offers only live nodes)', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('child-1', 0);
    expect(h.treeStore.index['child-1']).toBeUndefined();
    expect(h.treeStore.index['root-1']!.children).toEqual([]);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
  });

  /** RE-POINTED at P5.14 commit 5 (the protected root), the claim unchanged: a delete clears the selection when the
   *  node that disappears IS the selected one (measured red first, logs/p5_f187_c5_red_first.txt). A one-root tree
   *  cannot be walked any more, so the harness carries a second root and the node deleted is still a root and still
   *  the selected one. */
  it('clears the selection when the node that disappears IS the selected one', async () => {
    const h = makeHarness({
      selectNode: 'root-1',
      records: [
        { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'root-2', name: 'Second root', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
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

  /** 27 Oct: THE OTHER ANSWER, for the ticked tree. `folderRecords()` in `../trash/useTrashPanel.ts` hands
   *  `treeStore.loadTree` the active walk AND `GET /notenodes/inactive`, so the folder the delete marked IS in the
   *  model: every `removeNode` pin above answers an UNTICKED tree only, and splicing a ticked one hid the row the
   *  tick had just asked for. */
  it('with the tree tick on it MARKS the folder and keeps it, marked soft deleted in the rendered tree', async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('child-1', 0);

    const marked = h.treeStore.index['child-1']!;
    /* THE STALE NUMBER IS NO LONGER WHAT THIS ROW CARRIES (the next `it` pins the new one): the handler adopted
       nothing, so the folder the tick kept carried the counter from BEFORE its own delete, `useTrashPanel.ts` read
       the next `Restore`'s claim off `treeStore.index[key]?.data?.revision`, and the backend answered 409 to the
       user's own write (item 27, ruled 30 Oct, option (b)). The marking this handler still does is what the tree
       keeps when that re-read fails. */

    expect(marked.data.active).toBe(false);
    // still hanging where it hung - what keeps `<q-tree>` drawing it - and `folderStateLabel` is the word
    // `TreePanel.vue` prints, read off the flag `treeStore.markNodeInactive` wrote
    expect(h.treeStore.index['root-1']!.children.map((child) => child.key)).toEqual(['child-1']);
    expect(folderStateLabel(marked.data)).toBe('Deleted');
    // still the selection: 27 Oct's ruling - a soft deleted folder is selected and writes nothing - and this one is
    // selected AND marked, the state the `Restore` entry reads
    expect(h.treeStore.selectedKey).toBe('child-1');
    expect(h.treeStore.selectedNode).toBe(marked);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
  });

  /** THE TICK IS THE ONLY DIFFERENCE: one `DELETE /notenodes/{id}` whichever way the checkbox sits, and only the
   *  model answer for the row that stopped being live changes. Pinned on ONE harness walking the real sequence - tick
   *  on, delete, tick off, the tree re-loaded as `src/features/browse/useBrowseTreeWiring.ts` re-loads it on a tick,
   *  delete again - so it is one handler on one page, not two fixtures. */
  it('the request is identical on both sides of the tick, and only the model answer differs', async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });

    await h.dialogs.confirmDeleteNode();

    expect(h.trash.showDeletedFolders).toBe(true);
    expect(h.treeStore.index['child-1']!.data.active).toBe(false);

    // a tick, in the page, asks both walks again (`loadNodeNodes()` -> `loadTree` over fresh records): the folder is
    // live in the model again, and the ONLY other difference is the flag
    h.trash.setShowDeletedFolders(false);
    h.treeStore.loadTree(nodeRecords());
    h.treeStore.selectNodeKey('child-1');

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledTimes(2);
    expect(h.treeStore.index['child-1']).toBeUndefined();
    expect(h.treeStore.index['root-1']!.children).toEqual([]);
  });

  /** Measured in `backend/`, not assumed (`NoteNodeService.deleteNodeById` marks one row and saves): a marked folder
   *  is the only route to the live folders under it, and they are NOT marked. The splice above strands them
   *  keyed-and-unreachable (the quirk `treeOps.test.ts` pins) - on a ticked tree, off the screen while it stays
   *  deleted. */
  it('the live folders under a marked one stay under it and stay live', async () => {
    const h = makeHarness({
      selectNode: 'child-1',
      showDeletedFolders: true,
      records: [
        { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
        { id: 'grandchild-1', name: 'Deeper still', parentId: 'child-1', createDate: null, active: true, revision: 0 },
      ],
    });

    await h.dialogs.confirmDeleteNode();

    expect(h.treeStore.index['child-1']!.data.active).toBe(false);
    expect(h.treeStore.index['child-1']!.children.map((child) => child.key)).toEqual(['grandchild-1']);
    expect(h.treeStore.index['grandchild-1']!.data.active).toBe(true);
    expect(folderStateLabel(h.treeStore.index['grandchild-1']!.data)).toBe(null);
  });

  /** THE PIN ITEM 27 OWES, folder table: four requests, every one a read this application already makes - the two
   *  folder walks, `GET /notes/parent/{key}`, and the whole-application marked-note list. MEASURED four where the
   *  plan's cost line counted two (the ruling's folder half re-reads the note rows too); no new address exists - this
   *  application has no `GET /notenodes/{id}` to invent. The counter is the point: the stand raised `child-1` to 1
   *  when the delete marked it, the client's own row is still in hand at 0, and the folder the TREE now holds is the
   *  answer's row at 1 - the claim `useTrashPanel.ts` reads for the next `Restore`. Adopting it here (the answer your
   *  ruling rejected) would pass the counter line alone, hence the pin on a different OBJECT: only a read brings
   *  one. */
  it('the re-read ran, and the kept folder carries the counter THE ANSWER named - not 0, not a patched 0', async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });
    const clientRowBefore = h.treeStore.index['child-1']!;

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('child-1', 0);
    expect(nodeServiceMock.listActiveNodes).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
    expect(nodeServiceMock.listTrashNodes).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
    /* THE COST, COUNTED NOT ESTIMATED: four list reads on a marking-delete - two walks that rebuild the tree and two
       that re-read its rows - where the plan's cost line counted two. */
    expect(nodeServiceMock.listActiveNodes).toHaveBeenCalledTimes(1);
    expect(nodeServiceMock.listTrashNodes).toHaveBeenCalledTimes(1);
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledTimes(1);
    expect(noteServiceMock.listTrashNotes).toHaveBeenCalledTimes(1);

    const kept = h.treeStore.index['child-1']!;

    expect(kept).not.toBe(clientRowBefore);
    expect(kept.data.revision).toBe(1);
    expect(kept.data.active).toBe(false);
    // the row the client was holding keeps its old number, which is what makes the line above mean a read
    expect(clientRowBefore.data.revision).toBe(0);
    // a folder the delete did not write keeps the counter the answer gave it
    expect(h.treeStore.index['root-1']!.data.revision).toBe(0);
    // the selection survived the rebuild, which is what keeps `Restore` one click on the row that now names 1
    expect(h.treeStore.selectedKey).toBe('child-1');
    expect(h.treeStore.selectedNode).toBe(kept);
  });

  /** THE SECOND HALF OF A FOLDER RE-READ, pinned because the ruling names it: `restoreFolderAndReload` re-reads the
   *  tree AND the selected folder's rows, and a marking delete now asks the same two halves. */
  it("a folder re-read asks the selected folder's note rows too, the way a restore does", async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });

    serverNotes = [
      {
        id: 'n-under-child-1',
        title: 'A note under the folder being deleted',
        content: 'stored body',
        parentNotenodeId: 'child-1',
        createDate: '2026-10-18T00:00:00.000Z',
        active: true,
        revision: 0,
      },
    ];

    await h.dialogs.confirmDeleteNode();

    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledWith('child-1', 0, TABLE_PAGE_SIZE);
    expect(noteServiceMock.listTrashNotes).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
  });

  /** THE TICK-OFF HALF OWES ITS OWN PIN: with the checkbox off a folder delete asks NOTHING beyond the delete - the
   *  splice is the whole answer there. */
  it('with the checkbox off the delete asks no list read of its own, and nothing is re-read', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('child-1', 0);
    expect(nodeServiceMock.listActiveNodes).not.toHaveBeenCalled();
    expect(nodeServiceMock.listTrashNodes).not.toHaveBeenCalled();
    expect(noteServiceMock.getNotesByParent).not.toHaveBeenCalled();
    expect(noteServiceMock.listTrashNotes).not.toHaveBeenCalled();
    expect(h.treeStore.index['child-1']).toBeUndefined();
  });

  /** THE STATE A FAILED RE-READ LANDS IN: the delete SUCCEEDED, so the copy names the re-read and not the delete
   *  (`Failed to re-read after deleting a folder`, never an `Error deleting node`), and the tree keeps the marking at
   *  the number it already had - nothing invented on top of a read that did not come back. */
  it('a re-read that fails says so as a re-read, keeps the marking, and invents no counter', async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });

    nodeServiceMock.listActiveNodes.mockRejectedValue(new Error('no answer'));

    await h.dialogs.confirmDeleteNode();

    expect(h.networkErrors).toEqual(['Failed to re-read after deleting a folder']);
    expect(h.treeStore.index['child-1']!.data.active).toBe(false);
    expect(h.treeStore.index['child-1']!.data.revision).toBe(0);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
  });

  /** THE INTERACTION THE NEW ANSWER CREATES: a marked root the tick left in the tree is a row of `treeStore.roots`,
   *  and the backend's guard counts ACTIVE roots (`WHERE n.parent_id IS NULL AND n.active = TRUE`);
   *  `../tree/rootRules.ts` counts the same half, so the last LIVE root is refused in the browser instead of walking
   *  into the 409. */
  it('still refuses the last live root when the tick left a marked root in the tree beside it', async () => {
    const h = makeHarness({
      selectNode: 'root-1',
      showDeletedFolders: true,
      records: [
        { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'root-2', name: 'Second root', parentId: null, createDate: null, active: true, revision: 0 },
        { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
      ],
    });

    await h.dialogs.confirmDeleteNode();

    expect(h.treeStore.index['root-1']!.data.active).toBe(false);
    /* RE-POINTED 30 Oct on the re-read: the tree this handler ends with is the tree the two walks answer, handed to
       `treeStore.loadTree` in `folderRecords()`'s own order - live walk first, marked walk after - so `root-1`, a
       marked row now, comes back last. The claim this test was written for stands: a marked root is still a row of
       `roots`, `root-2` is still the last live root, and deleting it is still refused in the browser. */
    expect(h.treeStore.roots.map((root) => root.key)).toEqual(['root-2', 'root-1']);

    h.treeStore.selectNodeKey('root-2');
    h.dialogs.handleDeleteNode();

    expect(h.alerts).toEqual(['The root node cannot be deleted: the tree needs a root.']);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
    expect(nodeServiceMock.deleteNode).toHaveBeenCalledTimes(1);
    expect(h.treeStore.index['root-2']!.data.active).toBe(true);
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

  /** THE OTHER HALF OF THE SAME RULE, the exact case you hit in the browser: a delete refused by the counter reads
   *  as the server's sentence, not as "Error deleting node: ..." - `RevisionGuard.stale("folder", "delete")`'s own. */
  it('a delete refused as stale shows the folder sentence and keeps the folder', async () => {
    const sentence = 'This folder has been changed by someone else since it was last seen: the delete was refused.';
    nodeServiceMock.deleteNode.mockRejectedValue({ response: { data: { detail: sentence } } });
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmDeleteNode();

    expect(h.networkErrors).toEqual([sentence]);
    expect(h.treeStore.index['child-1']).toBeDefined();
    expect(h.treeStore.index['root-1']!.children.map((child) => child.key)).toEqual(['child-1']);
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
