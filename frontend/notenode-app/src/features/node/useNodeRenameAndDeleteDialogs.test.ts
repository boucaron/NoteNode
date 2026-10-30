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
 *
 * **2026-10-27, WHAT THE DELETE HALF NOW HAS TO PINS: which of the two model answers a marking-delete gets.**
 * `confirmDeleteNode` had one answer for every delete (`treeStore.removeNode`) and it is right only for a tree built
 * out of the active walk alone; while `src/components/TreePanel.vue`'s show-deleted tick is on the marked folder is in
 * the model and must stay there, marked (your word: "if 'Show deleted' is selected and you delete a note or a node, it
 * is not shown while it should be shown"). So the harness below can raise that tick — through the tick's own owner,
 * `src/stores/trashStore.ts`, the only writer it has — and the new `it`s under "the Delete node dialog" hold both
 * sides: the shipped splice with the tick off, the marking with it on, and the fact that the REQUEST is identical on
 * both sides. No existing pin moved: every `makeHarness()` call that does not name `showDeletedFolders` writes that
 * tick off through the store's own action, and `beforeEach` installs a fresh pinia for every test.
 *
 * **2026-10-30, WHAT THE TICKED SIDE NOW PINS: the re-read docs/P5-PLAN.md section 2 item 27 rules.** A folder delete is
 * a write on the row (`NoteNodeRepository.markNodeInactive` reads `SET active = FALSE, revision = :next`), and the tick
 * kept that folder in the tree carrying the counter it had BEFORE the delete - the counter `../trash/useTrashPanel.ts`
 * then read off `treeStore.index[key].data.revision` for the user's own `Restore`, so the app refused its own write with
 * a 409. What ships is the ruled fix, option (b): `../trash/useReReadAfterMarking.ts` asks both folder walks and the
 * selected folder's note rows again, the two halves a `Restore` already does. The stubs below are therefore a stand for
 * the FOLDER TABLE, not four flat answers: a delete marks a row and raises its counter there, every walk answers a COPY
 * of what it holds now, and the marked walk answers the marked rows - which is how the tree ends up holding a folder the
 * server itself calls deleted, at the number the server wrote.
 */

/* One page, the shape every list answer carries (`../../models/Page.ts`), spelled the way
   `../trash/useTrashPanel.test.ts` spells it: `last: true` and `totalPages: 1`, because every fixture list here fits in
   one page and the page loop has to stop after the first call for the request counts below to mean anything. */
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
 * The requests, stubbed (never axios - see the header).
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
/* The re-read reaches the tree through `../trash/useTrashPanel.ts`, which imports BOTH endpoint modules, so the notes
   reads are faked here too - otherwise a live one enters a test outside `src/api` (gotcha G36). They are the second
   half of what a folder re-read asks, and one test below pins that they are asked. */
vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));

/* ------------------------------------------------------------------ *
 * Fixtures + harness.
 * ------------------------------------------------------------------ */

const nodeRecords = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
];

let alertsRecorded: string[] = [];

/* The stands for what the SERVER holds, item 27: the folders and the notes, as separate objects from the ones the
   stores hold. `makeHarness` writes both from the very fixtures a test puts on screen, and the five list stubs answer a
   COPY of them - so a counter a delete raises on a row can only reach the client through a read, never a patch. */
let serverFolders: NoteNode[] = [];
let serverNotes: Note[] = [];

/** The folder stand narrowed to one walk, the way the backend's own two addresses narrow it: `GET /notenodes/active`
 *  answers the live folders and `GET /notenodes/inactive` answers the marked ones, newest first, and neither names what
 *  a marked folder hides. */
const foldersInWalk = (marked: boolean): NoteNode[] =>
  serverFolders.filter((row) => row.active === !marked).map((row) => ({ ...row }));

interface Harness {
  dialogs: ReturnType<typeof useNodeRenameAndDeleteDialogs>;
  treeStore: ReturnType<typeof useTreeStore>;
  /** The tick's one owner, handed back so a test can read the flag the handler read rather than assume it. */
  trash: ReturnType<typeof useTrashStore>;
  networkErrors: string[];
  alerts: string[];
  /** The node dialogs are all `async` (unlike three of the note ones), so a plain `await` reaches the end of
   *  each of their bodies — no microtask flush needed. */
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

  // The tick is raised through the store that owns it (`TreePanel.vue`'s own write path), never by writing a flag on
  // the harness: a handler that read a copy of the tick instead of the store would pass this and fail in the page.
  // It is written on EVERY harness - off spelled as an action too - because the two harnesses of one test share one
  // pinia and one trash store, and a tick left raised by the first would silently raise the second's.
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
  /* The folder stand, item 27. A delete is a WRITE on the row it marks - `NoteNodeRepository.markNodeInactive` reads
     `SET active = FALSE, revision = :next` - so the stand marks the folder AND raises its counter, and the two walks then
     answer a copy of what it holds: the marked folder leaves the active walk and joins the marked walk, which is exactly
     what `folderRecords()` concatenates when the tree tick is on. */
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
  /* The notes half of a folder re-read. The stand starts empty - this file is about the tree - and one test below fills
     it to pin that a folder re-read really does ask the selected folder's rows too. */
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
    // P5.7: THIS ANSWER NAMES its counter (7), so the tree row has to end up holding the server's number and not the
    // one the request named (0). That is the branch `carriedRevision` takes when a write answers.
    nodeServiceMock.renameNode.mockImplementation(async () => ({ id: 'child-1', revision: 7 }));

    await h.dialogs.confirmNodeRename('Renamed reports');

    expect(nodeServiceMock.renameNode).toHaveBeenCalledWith('child-1', 'Renamed reports', 0);

    const node = h.treeStore.index['child-1']!;

    expect(node.label).toBe('Renamed reports');
    expect(node.data.name).toBe('Renamed reports');
    /* THE ADOPTION PIN (docs/P5-PLAN.md section 6 row 5, the load-bearing half of the piece): `data` is the SAME object
       the index, the rendered tree and the Move-note dialog share, so the counter written here is the counter the NEXT
       folder write on this node names. A row left holding 0 - the number this very request claimed - is refused by its
       own next rename / delete / restore with a 409 about a race that never happened. */
    expect(node.data.revision).toBe(7);
    expect(h.dialogs.renameNodeDialogVisible.value).toBe(false);
  });

  /** THE OTHER BRANCH, pinned because the fallback is the one that keeps a save working when the answer says nothing:
   *  an answer with no `revision` key adopts the guarded write's own rule - one higher than the claim - and the tree row
   *  carries THAT, not the stale number it started with. */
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

  /** NEW 2026-10-30, your word after the live two-tab walk ("On the delete I just had a network error but not the
   *  message"): a REFUSAL is not a network failure. This application says why in the body - `detail`, in the one
   *  `application/problem+json` shape (the ruling of 2026-10-25) - and `refusalSentence` reads that key. The test above is
   *  the FALLBACK half (a plain `Error` names no sentence, so the shipped copy still shows); this one is the refusal half,
   *  and the sentence below is the one `RevisionGuard.stale("folder", "rename")` builds, character for character. */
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

  /** THE BACKEND STAYS THE AUTHORITY, recorded not assumed: if a delete of the last root ever reached the request
   *  anyway, the answer is 409 and this handler's catch turns any failed delete into the network-error dialog while
   *  keeping the node. Pinned here on a rejected request, because the 409 itself is not yet evidenced in the shipped
   *  process (no restart yet in this rung) and a browser can only be answered by the user (G46). */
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

  /** NEW 2026-10-27, your word: "if 'Show deleted' is selected and you delete a note or a node, it is not shown while
   *  it should be shown". THE OTHER ANSWER, for the other tree: while the tree panel's tick is on the folder the
   *  delete marked IS in the model - `folderRecords()` in `../trash/useTrashPanel.ts` hands `treeStore.loadTree` the
   *  active walk AND `GET /notenodes/inactive` - so every `removeNode` pin above is the answer for an UNTICKED tree
   *  only. Splicing a ticked one hid the row the tick had just asked for. */
  it('with the tree tick on it MARKS the folder and keeps it, marked soft deleted in the rendered tree', async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('child-1', 0);

    const marked = h.treeStore.index['child-1']!;
    /* THE STALE NUMBER IS NO LONGER WHAT THIS ROW CARRIES, and the pin is in the next `it`. What used to sit here is the
       account item 27 of docs/P5-PLAN.md section 2 was written to close: a folder delete IS a write -
       `NoteNodeRepository.markNodeInactive` sets `revision = :next` - and this handler adopted nothing, so the folder the
       tick kept in the tree carried the number from BEFORE its own delete, `useTrashPanel.ts` read the next `Restore`'s
       claim off `treeStore.index[key]?.data?.revision`, and the backend answered 409 to the user's own write. No test was
       written on the stale number, on the rule that a test on a defect is a defect with a guard on it. Your word of
       2026-10-30 ruled the fix - option (b), read it again - and `../trash/useReReadAfterMarking.ts` is that read. The
       marking this handler still does is what the tree keeps when that read fails. */

    expect(marked.data.active).toBe(false);
    // still hanging where it hung, which is what keeps `<q-tree>` drawing it at all - and `folderStateLabel` is the
    // word `TreePanel.vue` prints, read off the very flag this handler wrote through `treeStore.markNodeInactive`
    expect(h.treeStore.index['root-1']!.children.map((child) => child.key)).toEqual(['child-1']);
    expect(folderStateLabel(marked.data)).toBe('Deleted');
    // and it is still the selection: your ruling of 2026-10-27 says a soft deleted folder is selected and writes
    // nothing, and this one is now selected AND marked, which is the state the `Restore` entry reads
    expect(h.treeStore.selectedKey).toBe('child-1');
    expect(h.treeStore.selectedNode).toBe(marked);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
  });

  /** THE TICK IS THE ONLY DIFFERENCE. The delete itself is one `DELETE /notenodes/{id}` whichever way the checkbox
   *  sits; only what the model does with the row that stopped being live changes. Pinned on ONE harness, walking the
   *  real sequence - tick on, delete, tick off, the tree re-loaded the way the watcher in
   *  `src/features/browse/useBrowseTreeWiring.ts` re-loads it on a tick, delete again - so the pair says something
   *  about the same handler on the same page and not about two fixtures. */
  it('the request is identical on both sides of the tick, and only the model answer differs', async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });

    await h.dialogs.confirmDeleteNode();

    expect(h.trash.showDeletedFolders).toBe(true);
    expect(h.treeStore.index['child-1']!.data.active).toBe(false);

    // A tick, in the page, means both walks are asked again - `loadNodeNodes()` -> `treeStore.loadTree` over a fresh
    // set of records - so the folder is live in the model again and the ONLY other difference is the flag
    h.trash.setShowDeletedFolders(false);
    h.treeStore.loadTree(nodeRecords());
    h.treeStore.selectNodeKey('child-1');

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledTimes(2);
    expect(h.treeStore.index['child-1']).toBeUndefined();
    expect(h.treeStore.index['root-1']!.children).toEqual([]);
  });

  /** Measured in `backend/`, not assumed (`NoteNodeService.deleteNodeById` marks one row and saves): a folder the
   *  delete marked is the only route to the live folders under it, and they are NOT marked. The splice above strands
   *  them keyed-and-unreachable - the quirk `treeOps.test.ts` pins - which on a ticked tree means losing them from
   *  the screen for as long as the folder stays deleted. */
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

  /** THE PIN ITEM 27 OWES, folder table. Four requests, every one of them a read this application already makes:
   *  `folderRecords()` asks `GET /notenodes/active` and `GET /notenodes/inactive`, and the second half asks the selected
   *  folder's rows through `GET /notes/parent/{key}` plus the whole-application marked-note list that has to be read to
   *  its end before one folder's share can be counted. MEASURED - and it is four where the plan's cost line counted two,
   *  because the ruling's folder half re-reads the note rows too. The numbers are written in both places, not smoothed.
   *  There is no new address: this application has no `GET /notenodes/{id}` to invent. The counter is the point - the
   *  stand raised `child-1` to 1 when the delete marked it, the client's own tree row is still in this test's hand at 0,
   *  and the folder the TREE now holds is the answer's row at 1, so the claim `useTrashPanel.ts` reads for the next
   *  `Restore` is the number the database wrote. Adopting it here - the answer your ruling rejected - would pass the
   *  counter line alone, which is why the row is pinned as a different OBJECT: only a read brings one. */
  it('the re-read ran, and the kept folder carries the counter THE ANSWER named - not 0, not a patched 0', async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });
    const clientRowBefore = h.treeStore.index['child-1']!;

    await h.dialogs.confirmDeleteNode();

    expect(nodeServiceMock.deleteNode).toHaveBeenCalledWith('child-1', 0);
    expect(nodeServiceMock.listActiveNodes).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
    expect(nodeServiceMock.listTrashNodes).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
    /* THE COST, COUNTED AND NOT ESTIMATED: four list reads on a folder marking-delete - the two walks that rebuild the
       tree and the two that re-read its rows. The plan's cost line counted two; the plan now carries four, and the extra
       pair is what the ruling's second half pays for. */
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

  /** THE SECOND HALF OF A FOLDER RE-READ, pinned because the ruling names it: `restoreFolderAndReload` re-reads the tree
   *  AND the selected folder's rows, and a marking delete now asks the same two halves. The folder stand is filled with
   *  one live note of `child-1` so the read has an answer to bring back. */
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

  /** THE TICK-OFF HALF OWES ITS OWN PIN: a folder delete with the checkbox off asks NOTHING beyond the delete. The
   *  splice is the whole answer there - the folder leaves the model, the selection and the Move target go with it, and
   *  the next read of it is the one the page already does. */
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

  /** THE STATE A FAILED RE-READ LANDS IN, pinned so it cannot become a surprise. The delete SUCCEEDED, so the copy names
   *  the re-read and not the delete - `Failed to re-read after deleting a folder`, never an `Error deleting node` - and
   *  what the tree keeps is the marking the handler already made, at the number it already had. Nothing is invented on
   *  top of a read that did not come back. */
  it('a re-read that fails says so as a re-read, keeps the marking, and invents no counter', async () => {
    const h = makeHarness({ selectNode: 'child-1', showDeletedFolders: true });

    nodeServiceMock.listActiveNodes.mockRejectedValue(new Error('no answer'));

    await h.dialogs.confirmDeleteNode();

    expect(h.networkErrors).toEqual(['Failed to re-read after deleting a folder']);
    expect(h.treeStore.index['child-1']!.data.active).toBe(false);
    expect(h.treeStore.index['child-1']!.data.revision).toBe(0);
    expect(h.dialogs.deleteNodeDialogVisible.value).toBe(false);
  });

  /** THE INTERACTION THE NEW ANSWER CREATES, pinned so it cannot be a surprise: a marked root the tick left in the
   *  tree is a row of `treeStore.roots`, and the backend's guard counts ACTIVE roots
   *  (`WHERE n.parent_id IS NULL AND n.active = TRUE`). `../tree/rootRules.ts` now counts the same half, so the last
   *  LIVE root is still refused in the browser instead of walking into the 409 - which is why that file exists. */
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
    /* RE-POINTED 2026-10-30 on the re-read: the tree this handler ends with is the tree the two walks answer, and
       `folderRecords()` hands them to `treeStore.loadTree` in ITS order - the live walk first, the marked walk after it.
       `root-1` is a marked row now, so it comes back last instead of keeping the place the pre-rebuild tree had it in.
       What this test was written for is untouched: a marked root is still a row of `roots`, the live `root-2` is still the
       last live root, and deleting it is still refused in the browser. */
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

  /** THE OTHER HALF OF THE SAME RULE, and the exact case you hit in the browser: a delete refused by the counter reads as
   *  the server's sentence, not as "Error deleting node: …". The sentence is `RevisionGuard.stale("folder", "delete")`'s
   *  own, and the row stays where it hung because nothing was written. */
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
