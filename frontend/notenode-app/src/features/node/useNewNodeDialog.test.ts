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

/** THE FOLDER THE DELETE MARKED, and THE EMPTY TREE, both added 2026-11-02 for P5.1 row 5's frontend half
 *  (docs/P5.1-PLAN.md section 21 item 2). They go through `makeHarness`'s `folders` option rather than through
 *  `nodeRecords()`, because that array is what every existing harness of this file stands on and two of its rows count the
 *  index literally (`Object.keys(h.treeStore.index)`). A marked folder is `active: false` and nothing else - the ruling of
 *  2026-10-27, read once through `../trash/deletedSelection.ts`'s `folderRowIsDeleted`. */
const markedFolder = (): NoteNode => ({
  id: 'marked-1',
  name: 'Old draft',
  parentId: 'root-1',
  createDate: null,
  active: false,
  revision: 3,
});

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

const makeHarness = (options: { selectNode?: string | null; folders?: NoteNode[] } = {}): Harness => {
  const treeStore = useTreeStore();

  // `folders` REPLACES the two records this file has always had, which is how an account with NOTHING in its sidebar is
  // walked at all - the case the ruling needs to be able to make a root in.
  treeStore.loadTree(options.folders ?? nodeRecords());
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

/* RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES"), ONCE FOR THIS WHOLE DESCRIBE and
 * not row by row, because the re-point is one fact: the parent a new folder is filed under is no longer read off the
 * sidebar at the moment of the write — it is the dialog's OWN pick (`newNodeParentKey`), and `handleNewNode` is what
 * fills it from the tree's selection. So every row below that asks what the CONFIRM files under now opens the dialog the
 * way the app does. NOTHING ELSE MOVED: same `it` names (the two renamed rows say so in their titles), same fixtures,
 * same assertions, same shipped quirks pinned as quirks. */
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

  // TITLE RE-SPOKEN 2026-11-02, same trap as `../components/BrowseDialogs.test.ts`'s census title on the same stop:
  // the apostrophe is dropped and the meaning is carried by "the pick the opener pre-filled". No assertion moved.
  it('trims the name and posts it under the folder the dialog picked (the pick the opener pre-filled from the tree)', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    // RE-POINTED 2026-11-02 by D3: opened first, for the reason named at the head of this describe. The assertion is the
    // one this row has always made — `child-1`, the folder the tree was standing on.
    h.dialogs.handleNewNode();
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

    // RE-POINTED 2026-11-02 by D3: opened first. Nothing in this row's assertion moved.
    h.dialogs.handleNewNode();
    await h.dialogs.confirmNewNode('No date named');

    const posted = postedRecords[0]!;

    expect('createDate' in posted).toBe(true);
    expect(posted.createDate).toBe(null);
  });

  it("stamps the answer's id onto the record it posted, then inserts THAT record (the shipped `node.id = created.id`)", async () => {
    const h = makeHarness();

    // RE-POINTED 2026-11-02 by D3: opened first, so the pick the confirm reads is the one the opener pre-filled.
    h.dialogs.handleNewNode();
    await h.dialogs.confirmNewNode('New branch');

    const postedObject = nodeServiceMock.createNode.mock.calls[0]![0] as NoteNode;

    expect(postedObject.id).toBe('created-1');
    // `toRaw` because Pinia state is reactive: the store hands out Vue's proxy of the very object the handler
    // posted, and the proxy is what every reader (the tree, the index, `selectedNode`) shares.
    expect(toRaw(h.treeStore.index['created-1']!.data)).toBe(postedObject);
  });

  it('lands the created node in the ONE tree — under its parent, in the index too, dialog closed', async () => {
    const h = makeHarness();

    // RE-POINTED 2026-11-02 by D3: opened first. Without the open the pick is EMPTY and this row would be reading a ROOT —
    // which is a different row from the one `root-1` names, and the row would pass for the wrong reason.
    h.dialogs.handleNewNode();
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

    // RE-POINTED 2026-11-02 by D3: opened first.
    h.dialogs.handleNewNode();
    await h.dialogs.confirmNewNode('New branch');

    expect(postedRecords[0]!.revision).toBe(0);
    expect(h.treeStore.index['created-1']!.data.revision).toBe(4);
  });

  it('with nothing selected the new node is a ROOT (parentId null is the shipped meaning of "no selection")', async () => {
    // RE-POINTED 2026-11-02 by D3, and the re-point STRENGTHENS this row rather than moving it: the emptiness is now walked
    // through the dialog, not past it. `handleNewNode` over nothing picked OPENS (D2's asymmetry, pinned below) and
    // pre-fills NOTHING, so the empty body below is the dialog's own empty pick read as a root.
    const h = makeHarness({ selectNode: null });

    h.dialogs.handleNewNode();
    await h.dialogs.confirmNewNode('New root');

    expect(postedRecords[0]).toMatchObject({ parentId: null });
    // `treeOps.insertNodeIntoTree` puts a parentless insert at the FRONT of the root list, and `child-1` was
    // never a root of its own (it hangs under `root-1` in the fixture)
    expect(h.treeStore.roots.map((root) => root.key)).toEqual(['created-1', 'root-1']);
  });

  /** AN ACCOUNT WITH AN EMPTY TREE MUST STILL BE ABLE TO MAKE A ROOT (2026-11-02, P5.1 row 5's frontend half,
   *  docs/P5.1-PLAN.md section 21 item 2 - "an account with an empty tree must still be able to make a root"). It is pinned
   *  here, on a tree with NO folders in it at all, because the same commit that refuses a note create with nothing picked
   *  is the commit a later hand could widen into "every write names a folder" - and an account that owns nothing would then
   *  be stranded: no folder, no root, nothing it can create. The pin is the door that must stay open: nothing selected is
   *  NOT a refusal on this dialog, the body names NO parent, and the row that arrives is a root. `notenodeallowed`'s own
   *  `yesy` is this exact path, made live on the owner's tab at 00:41:34 (`C:/msys64/tmp/p6_r133_out.txt`) and read again
   *  at `C:/msys64/tmp/p6_r171_out.txt` as 1 root of a 2-folder tree.
   */
  it('an account whose tree is EMPTY still makes a ROOT: nothing picked, no parent named, one request (section 21 item 2)', async () => {
    const h = makeHarness({ selectNode: null, folders: [] });

    // RE-POINTED 2026-11-02 by D3: opened first, so the empty tree is walked through the picker too — an empty picker over
    // an empty tree, which is exactly what the account that owns nothing sees.
    h.dialogs.handleNewNode();
    await h.dialogs.confirmNewNode('First root');

    expect(h.alerts).toEqual([]);
    expect(nodeServiceMock.createNode).toHaveBeenCalledTimes(1);
    expect(postedRecords[0]).toMatchObject({ parentId: null, name: 'First root' });
    expect(h.treeStore.roots.map((root) => root.key)).toEqual(['created-1']);
    expect(h.treeStore.index['created-1']!.data.parentId).toBe(null);
    expect(h.dialogs.newNodeDialogVisible.value).toBe(false);
  });

  /** THE PICKER HALF (same item: "the folder pickers must stop offering a foreign or marked parent"). A marked folder is
   *  selectable by ruling - your word of 2026-10-27, "it is selected but not restored" - and the Tree Nodes tick shows one,
   *  so the New-node handler is where it stops being a parent to file a folder under. The backend refuses the same pick since
   *  commit 12 (`NoteNodeService#requireUsableParentFolder`, measured live as 409 at `C:/msys64/tmp/p6_r173_out.txt`, probe
   *  P3) and the refusal here runs BEFORE that request, for the reason `features/tree/rootRules.ts` already states: never let
   *  a user walk into a 409 the app offered them. Nothing is posted, nothing is inserted into the tree, and the dialog closes
   *  so the user can pick a folder that is not one the delete marked.
   *
   *  FOREIGN is not refused here and is not refused anywhere in this app, because there is nothing left to refuse: since
   *  commit 9 both folder reads carry the caller (`GET /notenodes/active` and `/notenodes/inactive`, `C:/msys64/tmp/p6_r170_out.txt`
   *  and `p6_r171_out.txt`), so no row of another account is ever in the tree a pick can select. Writing a second guard here
   *  would be a guard that can never fire.
   *
   *  RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES"), and the re-point is the same one the
   *  note twin's row took: since D2 the OPENER refuses over a marked sidebar selection, so this sentence is no longer reached
   *  by standing on a marked folder and pressing `New node`. It is reached from INSIDE the dialog — the picker draws
   *  `marked-1` struck through with its `Deleted` badge and `onNewNodeParentSelect` records the pick exactly as a user's click
   *  does — and the CONFIRM refusing that pick is where the sentence lives. The SENTENCE is unchanged byte for byte and this
   *  row is still its only pin.
   */
  it('refuses to file a new folder under a folder the delete marked: no request, no tree row, dialog closed', async () => {
    // Opened over a LIVE folder, because over `marked-1` the opener answers nothing (D2, pinned two rows below) and this row
    // would then be pinning the opener and not the confirm.
    const h = makeHarness({ selectNode: 'child-1', folders: [...nodeRecords(), markedFolder()] });

    h.dialogs.handleNewNode();
    h.dialogs.onNewNodeParentSelect('marked-1');
    await h.dialogs.confirmNewNode('Under A Hole');

    expect(h.alerts).toEqual([
      'This folder is deleted and cannot hold a new folder: restore it, or choose another one.',
    ]);
    expect(nodeServiceMock.createNode).not.toHaveBeenCalled();
    expect(h.treeStore.index['created-1']).toBeUndefined();
    expect(Object.keys(h.treeStore.index)).toEqual(['root-1', 'child-1', 'marked-1']);
    expect(h.dialogs.newNodeDialogVisible.value).toBe(false);
  });

  /* THE PICKER ITSELF (D3, 2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES" to "should the SPA get a folder
     picker inside the New note (and New node) dialog — its own ROW"). Three rows, in the order the app walks them: the dialog
     HOLDS its own pick, that pick is what the create is filed under, and an EMPTY pick on THIS dialog is a ROOT. What the
     picker RENDERS — the `q-tree`, the struck-through `Deleted` badge, the attributes the markup binds — is
     `../../components/BrowseDialogs.test.ts`, and what a user SEES is your browser reading (G46: a unit rung, said out loud).
     THE ONE DIFFERENCE FROM THE NOTE TWIN is the third row, and it is a ruling and not a detail: on the note dialog nothing
     picked is a refusal, on THIS dialog nothing picked is a root (section 21 item 2). */
  it('D3: the dialog holds its OWN picked parent - empty until opened, filled from the tree, cleared by Cancel', () => {
    const h = makeHarness({ selectNode: 'child-1' });

    // Not a mirror of the sidebar: nothing has been picked by THIS dialog yet.
    expect(h.dialogs.newNodeParentKey.value).toBe(null);

    h.dialogs.handleNewNode();

    expect(h.dialogs.newNodeDialogVisible.value).toBe(true);
    expect(h.dialogs.newNodeParentKey.value, 'the opener pre-fills the pick from the tree').toBe('child-1');

    h.dialogs.onNewNodeParentSelect('root-1');

    expect(h.dialogs.newNodeParentKey.value).toBe('root-1');
    // and the sidebar did not move, which is the point of the pick being a ref this dialog owns (D-1's lesson, the same one
    // `../move/useMoveFolderDialog.ts:77` writes for the folder move's target).
    expect(h.treeStore.selectedKey, 'a pick inside the dialog is not a pick in the tree').toBe('child-1');

    h.dialogs.cancelNewNode();

    expect(h.dialogs.newNodeParentKey.value, 'a pick thrown away with the dialog is not a pick').toBe(null);
  });

  it('D3: the folder THE DIALOG PICKED is the folder the new folder is filed under, and the sidebar stays where it was', async () => {
    const h = makeHarness({ selectNode: 'root-1' });

    h.dialogs.handleNewNode();
    h.dialogs.onNewNodeParentSelect('child-1');
    await h.dialogs.confirmNewNode('D3 picked folder');

    const posted = postedRecords[0]!;

    expect(posted.parentId, 'the body names the pick THIS dialog made, not the sidebar').toBe('child-1');
    expect(h.treeStore.index['created-1']!.data.parentId).toBe('child-1');
    expect(h.treeStore.index['child-1']!.children.map((child) => child.key)).toContain('created-1');
    expect(h.treeStore.selectedKey, 'the tree was never touched').toBe('root-1');
    expect(h.alerts).toEqual([]);
  });

  /** THE DOOR THIS DIALOG MUST KEEP OPEN, and the one thing that makes it a twin-and-a-half of the note picker: clicking the
   *  row the picker ALREADY highlights clears it, and on this dialog a cleared pick is a ROOT and not a refusal.
   *  THE NULL IS MEASURED, NOT ASSUMED (G45 / G46, read out of `node_modules/quasar/src/components/tree/QTree.js:1694`,
   *  2026-11-02): a selectable click emits `update:selected` with `key !== props.selected ? key : null` while
   *  `noSelectionUnset` is unset (the default this markup leaves it), so a SECOND click on the highlighted row answers
   *  `null`. That is the route the dialog's own line names out loud — "or none, which makes it a root" — and this row is what
   *  pins the route's other end: the confirmation files a root and not a refusal (`folderCreateBlocked` asks the MARKED
   *  parent and NOTHING else, `../tree/newRowRules.ts`). */
  it('D3: a pick CLEARED inside the dialog is a ROOT, not a refusal - the one half this dialog does not share with the note twin', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    h.dialogs.handleNewNode();
    expect(h.dialogs.newNodeParentKey.value, 'pre-filled on a real folder').toBe('child-1');

    // The picker's own clearing click, spelled the way `QTree.js:1694` emits it.
    h.dialogs.onNewNodeParentSelect(null);
    expect(h.dialogs.newNodeParentKey.value).toBe(null);

    await h.dialogs.confirmNewNode('Back to a root');

    expect(h.alerts, 'an empty pick is not a refusal on this dialog').toEqual([]);
    expect(postedRecords[0]).toMatchObject({ parentId: null, name: 'Back to a root' });
    expect(h.treeStore.roots.map((root) => root.key)).toEqual(['created-1', 'root-1']);
  });

  /** THE OPENER HALF OF D2 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense"): the
   *  `Node` group's `New` entry is dark over a folder the delete marked, and `handleNewNode` answers nothing over one -
   *  the menu grey-out and the opener refusing on the ONE account, `../tree/newRowRules.ts`'s `folderCreateBlocked`.
   *  There is no keyboard route to this opener (no shortcut is wired to `newNode`, `../navigation/useShortcuts.ts`), so
   *  the greyed entry plus this guard is the whole refusal above the confirm — and the confirm's own sentence
   *  (`useNewNodeDialog.ts:119`, read live at :104 before this file's opener row moved it) stays where it is, pinned by
   *  the row above this one.
   *
   *  THE THIRD HALF OF THIS ROW IS THE DOOR THAT MUST STAY OPEN: over a LIVE folder, and over NOTHING PICKED, the opener
   *  still opens. Nothing picked is a root, and the ruling of docs/P5.1-PLAN.md section 21 item 2 — "an account with an
   *  empty tree must still be able to make a root" — is what keeps `folderCreateBlocked` asking about the marked parent
   *  and NOTHING else. Darkening `New node` over an empty selection would strand an account that owns nothing, which is
   *  why D2 did not do it and why this row pins the empty tree on the opener as well as on the confirm.
   */
  it('D2: `handleNewNode` answers NOTHING over a marked folder, and still opens over a live one AND over an empty tree', () => {
    const marked = makeHarness({ selectNode: 'marked-1', folders: [...nodeRecords(), markedFolder()] });

    marked.dialogs.handleNewNode();

    expect(marked.dialogs.newNodeDialogVisible.value).toBe(false);
    expect(marked.alerts).toEqual([]);
    expect(nodeServiceMock.createNode).not.toHaveBeenCalled();

    const live = makeHarness({ selectNode: 'child-1' });

    live.dialogs.handleNewNode();
    expect(live.dialogs.newNodeDialogVisible.value).toBe(true);

    const empty = makeHarness({ selectNode: null, folders: [] });

    empty.dialogs.handleNewNode();
    expect(empty.dialogs.newNodeDialogVisible.value).toBe(true);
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
    // RE-POINTED 2026-11-07 (`R8.3`, the twelve sentences census #4 read, the owner's "Finish all the sentences
    // remaining"): the shipped copy is a dictionary row now, so the claim reads the other way -- the SPELLING answers
    // ZERO (its backticks are gone from this file) and the ASK answers ONE. The English the dialog shows is unchanged:
    // `dialog.networkError.createNodeFailed.copy` answers exactly 'Failed to create node' in `en`, pinned in all three
    // languages in `src/i18n/messages.test.ts`.
    expect(nodeDialogSource.split('`Failed to create node`').length - 1).toBe(0);
    expect(nodeDialogSource.split("msg('dialog.networkError.createNodeFailed.copy')").length - 1).toBe(1);
  });

  /** ONE ACCOUNT OF "is this folder one the delete marked", pinned as text (G48: counted with `split`, never `new RegExp`),
   *  the twin of the row `../note/useNoteNewAndDeleteDialogs.test.ts` writes for the note create: D26 rule 2 says one account
   *  of a rule, and the refusal this commit adds had to ask `../trash/deletedSelection.ts` rather than write a third inline
   *  flag comparison of its own.
   *
   *  WIDENED 2026-11-02 by D3 (your word "YES") rather than copied by a second row, so the census stays ONE row per file: the
   *  picker's route writes the pick and NOTHING else (no refusal, no label read, no request), the pick itself is written in
   *  three named places and no fourth (the opener's pre-fill, the picker's route, `cancelNewNode`'s hygiene), the ONE marked-
   *  folder account is still asked once, the sidebar is read by the opener ALONE, and the confirm looks the pick up in the ONE
   *  index (D-1). Counts re-taken from `useNewNodeDialog?raw` at this stop. */
  it('the create half asks the ONE account of a marked folder and writes no second spelling (G48)', () => {
    expect(nodeDialogSource.split('folderRowIsDeleted(').length - 1).toBe(1);
    expect(nodeDialogSource.split('.data.active').length - 1).toBe(0);
    expect(nodeDialogSource.split('active === false').length - 1).toBe(0);
    // D3's four, measured on the same reading. THE MESSAGE SITS ON `expect`, not on `toBe` (vue-tsc 2026-11-02:
    // `toBe` takes ONE argument — TS2554 on five rows — while `vitest run` SWALLOWED the extra one silently, so those
    // five messages could never have printed. Re-spelled to this file's own idiom, every number and every word kept).
    expect(
      nodeDialogSource.split('onNewNodeParentSelect').length - 1,
      'one declaration, one return entry — the body is one line',
    ).toBe(2);
    expect(
      nodeDialogSource.split('newNodeParentKey.value =').length - 1,
      'pre-fill, picker route, Cancel — no fourth',
    ).toBe(3);
    expect(
      nodeDialogSource.split('folderCreateBlocked(').length - 1,
      'the new-row account is asked once, at the opener',
    ).toBe(1);
    expect(nodeDialogSource.split('treeStore.selectedNode').length - 1, 'the sidebar is read by the opener ALONE').toBe(
      1,
    );
    expect(
      nodeDialogSource.split('treeStore.index[').length - 1,
      'the confirm looks the pick up in the one index (D-1)',
    ).toBe(1);
  });
});
