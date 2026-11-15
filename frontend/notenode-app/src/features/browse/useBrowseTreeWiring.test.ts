import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { createPinia, setActivePinia, storeToRefs } from 'pinia';
import { ref, toRaw, type Ref } from 'vue';

import { useBrowseTreeWiring } from './useBrowseTreeWiring';
import { useTreeStore } from '../../stores/treeStore';
import { useNotesStore } from '../../stores/notesStore';
import { useTrashStore } from '../../stores/trashStore';
import type { AppTreeNode } from '../../models/TreeNode';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';
/* P5.10 (2026-10-29): the two page sizes the shipped wiring asks its lists with, and the `Page` shape its stubs now
   answer. The numbers are imported rather than written here so a change to `src/api/paging.ts` moves the pins too. */
import { MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
// Vite `?raw` imports (the pattern src/api/client.test.ts set in P4.0e): the SHAPE of this move - which file
// declares which handler, which names the view's `return {…}` block still lists - is a claim about source text,
// and only source text answers it.
import browseSource from '../../views/BrowseView.vue?raw';
import wiringSource from './useBrowseTreeWiring?raw';
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1): the CALL of this composable, its deps and its destructuring left the
   view with the rest of the setup body - they are in the composition now, so every call-shaped slice below is cut
   from it. RE-POINTED, never dropped, never softened; the view-side 0-pins stay where the claim is "the view is empty
   of it". G52 is why these slices now refuse to build one from a -1 index. P5.10 (2026-10-29) added two names to
   that destructure - `notesPage` and `onNotesPagination`, the notes table's server-driven pager. */
import compositionSource from './useBrowseComposition?raw';
import dialogViewsSource from './useBrowseDialogViews?raw';

/*
 * P4.collapse-2a (docs/P4-PLAN.md §E.1 "final, parts 2+") — the tree/notes JOIN, driven.
 *
 * Why this file exists: a move of this shape is invisible to every gate. Typecheck, lint, build, format:check and
 * the backend capture pair all stay green if the load order, the reveal or the dialog copy breaks on the way -
 * the pair cannot see a tree being built, and none of it is a request-shape change it could notice. So the
 * behaviour is pinned HERE, over the REAL `treeStore` / `notesStore` with the request modules stubbed (`vi.mock`,
 * gotcha G36: no axios enters a test outside src/api), and the shape of the move is pinned from the source text.
 *
 * What the five handlers are, in the order the shipped view ran them: `handleRefresh` (the menu's Refresh, only a
 * log line over `loadNodeNodes`), `loadNodeNodes` (ONE request feeding ONE model - the shape that closed D-1),
 * `onNodeSelect` (a key becomes a tree selection, a reveal of its ANCESTORS only (D-10) and a notes request whose
 * tail CLEARS the row selection - the clearing `P4.3b` had to await for D-8), `onMoveNoteSelect` (the Move dialog's
 * pick, a key on the same index (D-1)) and `findAndSelectNode` (open a note that belongs to a node: load, look the
 * row up in the store, hand the STORE's row to the row path).
 *
 * Two lifecycles are mocked, and each mock is named where it is used:
 *  - `vue`'s `onMounted` is CAPTURED, never run: `vitest.config.ts` runs in a `node` environment and
 *    `renderToString` never runs mounted hooks at all (gotcha G46's other half), so the only honest way to pin
 *    "mounted exactly once, and what the mount does" is to hold the hook and call it from the test.
 *  - `quasar`'s `Notify` needs a fake (`Notify.create` is `undefined` in the node build, gotcha G49) because one
 *    `catch` below raises it.
 *
 * GOTCHA **G50** applies to every count below: both files' header comments quote the very lines these tests look
 * for (`onMounted(() => { handleRefresh(); })`, the handler names). Needles are therefore declaration-shaped or
 * call-shaped (`const onNodeSelect = async (key: string | null) => {`, `treeStore.revealNode(key)`), counts are
 * taken with `split` (G48: a literal carrying `$` `(` `)` matches nothing when built into a `RegExp`), and the
 * composable's own body is SLICED off its doc comment before it is counted.
 */

/* ------------------------------------------------------------------ *
 * Mocks: the requests (never axios, G36), Notify (G49), vue's mount hook (G46).
 * ------------------------------------------------------------------ */

/* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22): this file mocked TWO requests because the join asked two. It mocks
   SIX now, because both feeds ask both addresses on every load - the active walk and `GET /notenodes/inactive` for the
   tree, the node's own list and `GET /notes/inactive` for the table - and the two restore addresses are mocked too so
   the "selecting a soft deleted folder writes nothing" ruling can be pinned as ABSENCE rather than asserted. */
const nodeServiceMock = vi.hoisted(() => ({
  listActiveNodes: vi.fn(),
  listTrashNodes: vi.fn(),
  restoreNode: vi.fn(),
}));
const noteServiceMock = vi.hoisted(() => ({
  getNotesByParent: vi.fn(),
  listTrashNotes: vi.fn(),
  restoreNote: vi.fn(),
}));
const notifyCreate = vi.hoisted(() => vi.fn());
/* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 2): SIX mocked requests became SEVEN, and the
   new one is `../../api/endpoints/tagService`. `loadNotesFor` now ends in `useTagPanel`'s `loadChipsFor` on EVERY path this
   file owns (the join, both ticks, the table's pager, the jump, the filter watch), so WITHOUT this mock the chip tail reaches
   the REAL `TagService` and through it `axios` -- gotcha G36 is exactly this: no axios enters a test outside `src/api`. The
   three reads the wiring can reach are stubbed (the chip read, the filtered page, the picker's list); the six tag WRITES are
   not reachable from this file at all and are not stubbed, which is the claim `useTagPanel.test.ts` carries. The same hoisted
   idiom as the two modules above, and the same `vi.mock` factory shape. */
const tagServiceMock = vi.hoisted(() => ({
  getTagsOfCaller: vi.fn(),
  getNotesCarryingTag: vi.fn(),
  getChipsOfNotes: vi.fn(),
}));

vi.mock('../../api/endpoints/nodeService', () => ({ NodeService: nodeServiceMock }));
vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));
vi.mock('../../api/endpoints/tagService', () => ({ TagService: tagServiceMock }));
vi.mock('quasar', () => ({ Notify: { create: notifyCreate } }));

let mountedHooks: (() => void)[] = [];

vi.mock('vue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue')>();
  return {
    ...actual,
    onMounted: (hook: () => void) => {
      mountedHooks.push(hook);
    },
  };
});

/* ------------------------------------------------------------------ *
 * Fixtures - fresh every test (G48: `notesStore.patchRow` mutates rows in place, and a stale tree index would
 * make a reveal look green for the wrong reason).
 * ------------------------------------------------------------------ */

const nodeRecords = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
];

/** The second walk's answer: a folder the delete marked, hung under a root the first walk answers. It is only in the
 *  tree while the folders tick is on - `../trash/useTrashPanel.ts` decides that, not this file. */
const markedNodeRecord = (): NoteNode[] => [
  {
    id: 'node-marked',
    name: 'A folder the delete marked',
    parentId: 'root-1',
    createDate: null,
    active: false,
    revision: 0,
  },
];

const noteRow = (id: string, parentNotenodeId = 'root-1'): Note => ({
  id,
  title: `Note ${id}`,
  content: `stored content of ${id}`,
  parentNotenodeId,
  createDate: '2026-10-20T00:00:00.000Z',
  active: true,
  revision: 0,
});

/** A row `GET /notes/inactive` answers that belongs to the node on screen: the only kind of trash row the table
 *  keeps, and only while the notes tick is on. */
const markedRow = (id = 'note-marked', parentNotenodeId = 'root-1'): Note => ({
  id,
  title: `Marked note ${id}`,
  content: 'stored content of a marked note',
  parentNotenodeId,
  createDate: '2026-10-19T00:00:00.000Z',
  active: false,
  revision: 0,
});

/** P5.10 (2026-10-29) RE-POINTS every stub in this file: the four list addresses it stubs answer a PAGE now - the
 *  eleven keys `src/models/Page.ts` writes out from the live reading of 2026-10-29 - and an array is not one. The
 *  shipped readers (`../../api/paging.ts`'s `readListPage` and `collectAllPages`, through
 *  `../trash/useTrashPanel.ts`) stop at the answer's own word, so `last: true` / `totalPages: 1` is what keeps every
 *  "asked once" count below meaning ONE call rather than an endless walk. Default size is the folder walks' (the
 *  panel asks `MAX_PAGE_SIZE` 200); the notes-table stubs pass the table's own `TABLE_PAGE_SIZE` 50, which is the size
 *  `../trash/notesWindow.ts` cuts its window with. */
function pageOf<T>(rows: T[], pageNumber = 0, pageSize = MAX_PAGE_SIZE): Page<T> {
  return {
    content: rows,
    empty: rows.length === 0,
    first: pageNumber === 0,
    last: true,
    number: pageNumber,
    numberOfElements: rows.length,
    pageable: { offset: pageNumber * pageSize, pageNumber, pageSize, paged: true, unpaged: false, sort: UNSORTED },
    size: pageSize,
    sort: UNSORTED,
    totalElements: rows.length,
    totalPages: 1,
  };
}

interface Harness {
  treeStore: ReturnType<typeof useTreeStore>;
  notesStore: ReturnType<typeof useNotesStore>;
  /** The view's `storeToRefs` ref, handed in so the load's log line reads as it did (verbatim move). */
  treeData: Ref<AppTreeNode[]>;
  networkErrorDialogMessage: Ref<string>;
  networkErrorDialogVisible: Ref<boolean>;
  /** The view's own opener, spied so the CALL SHAPE is readable: the shipped catch calls it with no argument. */
  showNetworkErrorDialog: Mock<(msg?: string) => void>;
  onRowClick: Mock<(evt: Event, row: Note, index: number) => void>;
  wiring: ReturnType<typeof useBrowseTreeWiring>;
}

function makeHarness(): Harness {
  setActivePinia(createPinia());
  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  const treeData = storeToRefs(treeStore).roots;
  const networkErrorDialogMessage = ref('');
  const networkErrorDialogVisible = ref(false);
  const showNetworkErrorDialog = vi.fn((msg?: string) => {
    if (msg) networkErrorDialogMessage.value = msg;
    networkErrorDialogVisible.value = true;
  });
  const onRowClick = vi.fn<(evt: Event, row: Note, index: number) => void>();

  const wiring = useBrowseTreeWiring({
    treeStore,
    treeData,
    notesStore,
    networkErrorDialogMessage,
    networkErrorDialogVisible,
    showNetworkErrorDialog,
    onRowClick,
  });

  return {
    treeStore,
    notesStore,
    treeData,
    networkErrorDialogMessage,
    networkErrorDialogVisible,
    showNetworkErrorDialog,
    onRowClick,
    wiring,
  };
}

function count(haystack: string, needle: string) {
  return haystack.split(needle).length - 1;
}

/** `handleRefresh` and the mount hook are NOT async - they call `loadNodeNodes()` and walk away (shipped shape,
 *  not invented here), so a test that wants the load FINISHED needs a macrotask flush (gotcha G48). */
function settled() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/** The composable's CODE only - its header quotes the mount hook (G50), so the header is sliced off. */
const wiringBody = wiringSource.slice(wiringSource.indexOf('export function useBrowseTreeWiring'));

/** `P4.collapse-2g` RE-POINTS this pair (re-pointed, never deleted): the view's setup return block - the place
 *  G39's `TS18004` used to fire when a name was dropped - is gone, because `<script setup>` hands every top-level
 *  binding to the template by itself. What is read now is the `<script setup>` body (to pin that the block really
 *  is absent) and the destructuring line the names now have to live on. */
const scriptTagAt = browseSource.indexOf('<script setup lang="ts">');
const browseScript = browseSource.slice(scriptTagAt, browseSource.indexOf('\n</script>', scriptTagAt));
/* G52 defense, named because this exact shape is what once passed four assertions against an empty string: a slice
   built from an index of -1 is silent. `P4.collapse-2h` moves the anchor to the composition, and the anchor now
   THROWS if it is missing. */
const at = (source: string, needle: string, from = 0) => {
  const index = source.indexOf(needle, from);
  if (index < 0) throw new Error(`no anchor ${JSON.stringify(needle)}`);
  return index;
};
/* RE-POINTED 2026-10-29 (P5.10 paging): the composition's destructure of this composable's result gained two names
   (`notesPage` and `onNotesPagination`) and Prettier re-broke the statement, so the call now starts on the line AFTER
   the `} =`. Both anchors are re-taken off the shipped file; the claim - the names are bound here and nowhere else -
   is the same one `P4.collapse-2h` wrote. */
const wiringDestructureStart = at(
  compositionSource,
  'const { handleRefresh, onNodeSelect, onNotesPagination, notesPage, onMoveNoteSelect, findAndSelectNode } =',
);
const wiringDestructure = compositionSource.slice(
  wiringDestructureStart,
  at(compositionSource, '\n    useBrowseTreeWiring({', wiringDestructureStart),
);

let warn: Mock;
let error: Mock;

beforeEach(() => {
  mountedHooks = [];
  nodeServiceMock.listActiveNodes.mockReset();
  nodeServiceMock.listTrashNodes.mockReset();
  nodeServiceMock.restoreNode.mockReset();
  noteServiceMock.getNotesByParent.mockReset();
  noteServiceMock.listTrashNotes.mockReset();
  noteServiceMock.restoreNote.mockReset();
  tagServiceMock.getTagsOfCaller.mockReset();
  tagServiceMock.getNotesCarryingTag.mockReset();
  tagServiceMock.getChipsOfNotes.mockReset();
  /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2): the chip read has an answer of its own, and it is an EMPTY LIST -- a page of
     rows whose tags are unknown draws no chip, which is what `useTagPanel`'s own catch applies too. The filtered page has an
     empty PAGE, the same shape `noteRows` answers, so a test that turns the filter on without naming an answer sees a table
     with no rows rather than an `undefined` one. Both are reset every test, so a chip count never survives its own test. */
  tagServiceMock.getChipsOfNotes.mockResolvedValue([]);
  tagServiceMock.getNotesCarryingTag.mockResolvedValue(pageOf<Note>([], 0, TABLE_PAGE_SIZE));
  // Both walks asked, one of them empty: the shipped tests below keep the tree they had, and the trash cases name
  // their own second answer where they need one. P5.10: the answers are pages, because that is what the two addresses
  // send - an empty PAGE, not an empty array.
  nodeServiceMock.listTrashNodes.mockResolvedValue(pageOf<NoteNode>([]));
  noteServiceMock.listTrashNotes.mockResolvedValue(pageOf<Note>([]));
  notifyCreate.mockReset();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  error = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ------------------------------------------------------------------ *
 * 1. The mount hook - the reason the move had to preserve a call order.
 * ------------------------------------------------------------------ */

describe('the mount hook moved with the handler it calls', () => {
  it('the composable registers exactly one, and running it is the tree load and nothing else', async () => {
    const h = makeHarness();
    nodeServiceMock.listActiveNodes.mockResolvedValue(pageOf(nodeRecords()));

    expect(mountedHooks).toHaveLength(1);

    mountedHooks[0]!();
    await settled();

    expect(nodeServiceMock.listActiveNodes).toHaveBeenCalledTimes(1);
    expect(nodeServiceMock.listTrashNodes).toHaveBeenCalledTimes(1); // BOTH walks, every time, tick or no tick
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledTimes(0);
    expect(h.treeStore.roots.map((node) => node.key)).toEqual(['root-1']);
    expect(h.treeStore.roots[0]!.children?.map((child) => child.key)).toEqual(['child-1']);
  });

  it('handleRefresh is the menu command behind a log line: same single request', async () => {
    const h = makeHarness();
    nodeServiceMock.listActiveNodes.mockResolvedValue(pageOf(nodeRecords()));

    h.wiring.handleRefresh();
    await settled();

    expect(nodeServiceMock.listActiveNodes).toHaveBeenCalledTimes(1);
    expect(nodeServiceMock.listTrashNodes).toHaveBeenCalledTimes(1);
    expect(h.treeStore.roots.map((node) => node.key)).toEqual(['root-1']);
  });

  it('a failed load writes the dialog copy verbatim, opens the dialog and raises the Notify', async () => {
    const h = makeHarness();
    nodeServiceMock.listActiveNodes.mockRejectedValue(new Error('boom'));

    await h.wiring.loadNodeNodes();

    expect(h.networkErrorDialogMessage.value).toBe('URL = /api/notenodes/active, error = Error: boom');
    expect(h.networkErrorDialogVisible.value).toBe(true);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate).toHaveBeenCalledWith({ type: 'negative', message: 'Error loading tree' });
    expect(h.showNetworkErrorDialog).toHaveBeenCalledTimes(0);
    expect(error).toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ *
 * 2. onNodeSelect - the join itself.
 * ------------------------------------------------------------------ */

describe('onNodeSelect: a key becomes a selection, a reveal and a notes request', () => {
  it('a null key clears the tree AND the table and asks for nothing', async () => {
    const h = makeHarness();
    h.notesStore.applyLoadedNotes([noteRow('note-1')]);
    h.notesStore.selectRow(h.notesStore.rows[0]!);

    await h.wiring.onNodeSelect(null);

    expect(h.treeStore.selectedKey).toBe(null);
    expect(h.notesStore.rows).toEqual([]);
    expect(h.notesStore.selected).toEqual([]);
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledTimes(0);
  });

  it('a known key: selected on the store, ANCESTORS revealed (D-10, never the node itself), notes loaded', async () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf([noteRow('note-2', 'child-1')], 0, TABLE_PAGE_SIZE));

    await h.wiring.onNodeSelect('child-1');

    expect(h.treeStore.selectedKey).toBe('child-1');
    expect(h.treeStore.expandedKeys).toEqual(['root-1']);
    expect(h.treeStore.expandedKeys.includes('child-1')).toBe(false);
    // P5.10: the request carries the page it wants (0 is the first, the backend's counting) and the table's page size.
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledWith('child-1', 0, TABLE_PAGE_SIZE);
    expect(noteServiceMock.listTrashNotes).toHaveBeenCalledTimes(1); // both note lists, every load, tick or no tick
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['note-2']);
  });

  it('its tail CLEARS the selection (the clearing P4.3b had to await for D-8)', async () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());
    h.notesStore.applyLoadedNotes([noteRow('note-1')]);
    h.notesStore.selectRow(h.notesStore.rows[0]!);
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf([noteRow('note-2', 'child-1')], 0, TABLE_PAGE_SIZE));

    await h.wiring.onNodeSelect('child-1');

    expect(h.notesStore.selected).toEqual([]);
  });

  it('a key the tree does not have: warn, selection cleared, NO request', async () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());

    await h.wiring.onNodeSelect('ghost-9');

    expect(warn).toHaveBeenCalledWith('Node not found for key:', 'ghost-9');
    expect(h.treeStore.selectedKey).toBe(null);
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledTimes(0);
    expect(noteServiceMock.listTrashNotes).toHaveBeenCalledTimes(0);
    expect(h.notesStore.rows).toEqual([]);
  });

  it('a failed notes request: the copy names the node, and the opener is called with NO argument', async () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());
    noteServiceMock.getNotesByParent.mockRejectedValue(new Error('offline'));

    await h.wiring.onNodeSelect('root-1');

    expect(h.networkErrorDialogMessage.value).toBe('Failed to load notes for node root-1');
    // The shipped catch writes the copy first and then calls the opener empty - which is what keeps THAT copy
    // on screen instead of overwriting it with the opener's own default.
    expect(h.showNetworkErrorDialog.mock.calls[0]).toEqual([]);
    expect(h.networkErrorDialogVisible.value).toBe(true);
    expect(notifyCreate).toHaveBeenCalledTimes(0);
  });
});

/* ------------------------------------------------------------------ *
 * 3. onMoveNoteSelect and findAndSelectNode.
 * ------------------------------------------------------------------ */

describe('the Move dialog pick and the note jump', () => {
  it('onMoveNoteSelect writes one key on the same index the sidebar uses (D-1)', () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());

    h.wiring.onMoveNoteSelect('child-1');
    expect(h.treeStore.moveTargetKey).toBe('child-1');
    expect(h.treeStore.moveTargetNode?.key).toBe('child-1');

    h.wiring.onMoveNoteSelect(null);
    expect(h.treeStore.moveTargetKey).toBe(null);
  });

  it('a pick the tree cannot answer is cleared, not trusted', () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());

    h.wiring.onMoveNoteSelect('ghost-9');

    expect(warn).toHaveBeenCalledWith('Node not found for key:', 'ghost-9');
    expect(h.treeStore.moveTargetKey).toBe(null);
  });

  /* YOUR WORD OF 2026-10-30 ON THE DESTINATION, AND "YES SAME JOB" OF 2026-10-31 FOR THIS DIALOG TOO: a folder the delete
   * has marked is not a destination the Move-note dialog takes either. The refusal is the pick and it lands as no pick at
   * all, which is what keeps the dialog's own tree honest - `q-tree` is driven by `treeStore.moveTargetKey`. */
  it('onMoveNoteSelect refuses a folder the delete has marked as the destination, and drops a pick that was good', () => {
    const h = makeHarness();
    h.treeStore.loadTree([...nodeRecords(), ...markedNodeRecord()]);

    h.wiring.onMoveNoteSelect('child-1');
    expect(h.treeStore.moveTargetKey).toBe('child-1');

    h.wiring.onMoveNoteSelect('node-marked');

    expect(h.treeStore.moveTargetKey).toBe(null);
    expect(h.treeStore.moveTargetNode).toBe(null);
  });

  it('findAndSelectNode loads first, then hands the STORE row to the row path with its index', async () => {
    const h = makeHarness();
    // The node has to be in the tree for the load to run at all - `onNodeSelect` looks the key up on the store's
    // index first and stops when the tree cannot answer it (that path is its own test above).
    h.treeStore.loadTree(nodeRecords());
    noteServiceMock.getNotesByParent.mockResolvedValue(
      pageOf([noteRow('note-1'), noteRow('note-2')], 0, TABLE_PAGE_SIZE),
    );

    await h.wiring.findAndSelectNode('root-1', 'note-2');

    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledTimes(1);
    expect(h.treeStore.selectedKey).toBe('root-1');
    expect(h.onRowClick).toHaveBeenCalledTimes(1);

    const [event, row, index] = h.onRowClick.mock.calls[0]!;
    expect(event).toEqual({});
    // Identity, not look-alike (G48): the row the table is rendering is the one that opens.
    expect(toRaw(row)).toBe(toRaw(h.notesStore.rows[1]));
    expect(row.id).toBe('note-2');
    expect(index).toBe(1);
  });

  it('a note the load did not answer calls nothing on the row path', async () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf([noteRow('note-1')], 0, TABLE_PAGE_SIZE));

    await h.wiring.findAndSelectNode('root-1', 'ghost-note');

    expect(warn).toHaveBeenCalledWith('Note not found after node load:', 'ghost-note');
    expect(h.onRowClick).toHaveBeenCalledTimes(0);
  });
});

/* ------------------------------------------------------------------ *
 * 4. Both feeds, both ticks, and a soft deleted folder that writes nothing (2026-10-27).
 * ------------------------------------------------------------------ */

describe('the two ticks and the soft deleted rows (item 22, your word 2026-10-27)', () => {
  it('the folders tick re-reads BOTH walks, and the marked folder arrives as a row of the one tree model', async () => {
    const h = makeHarness();
    const trash = useTrashStore();

    nodeServiceMock.listActiveNodes.mockResolvedValue(pageOf(nodeRecords()));
    nodeServiceMock.listTrashNodes.mockResolvedValue(pageOf(markedNodeRecord()));
    trash.setShowDeletedFolders(true);
    await settled(); // the watcher owns the re-read: a tick is not a click and never was a panel-local edit

    expect(nodeServiceMock.listActiveNodes).toHaveBeenCalledTimes(1);
    expect(nodeServiceMock.listTrashNodes).toHaveBeenCalledTimes(1);
    expect(h.treeStore.roots.map((node) => node.key)).toEqual(['root-1']);
    expect(h.treeStore.index['root-1']?.children?.map((child) => child.key)).toEqual(['child-1', 'node-marked']);
    expect(h.treeStore.index['node-marked']?.data.active).toBe(false);
  });

  it('with the tick OFF the marked folder is not in the model at all, though the address was still asked', async () => {
    const h = makeHarness();

    nodeServiceMock.listActiveNodes.mockResolvedValue(pageOf(nodeRecords()));
    nodeServiceMock.listTrashNodes.mockResolvedValue(pageOf(markedNodeRecord()));

    await h.wiring.loadNodeNodes();

    expect(nodeServiceMock.listTrashNodes).toHaveBeenCalledTimes(1);
    expect(
      h.treeStore.index['node-marked'],
      'hidden means absent from the model, not merely un-rendered',
    ).toBeUndefined();
  });

  it('SELECTING a soft deleted folder selects it, reveals it, loads its rows and writes NOTHING', async () => {
    const h = makeHarness();
    const trash = useTrashStore();

    nodeServiceMock.listActiveNodes.mockResolvedValue(pageOf(nodeRecords()));
    nodeServiceMock.listTrashNodes.mockResolvedValue(pageOf(markedNodeRecord()));
    /* P5.10 names why this stub has to be spelled out here when it used to be left unstubbed: the notes reader now
       READS the answer (`../trash/useTrashPanel.ts` hands `NoteService.getNotesByParent`'s page to
       `../trash/notesWindow.ts`), so an answer that is not a page is a failure on screen and would open the network
       dialog for the wrong reason. What the folder's live page HOLDS is not this claim - an empty page is the
       smallest answer that lets the load finish. */
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf<Note>([], 0, TABLE_PAGE_SIZE));
    trash.setShowDeletedFolders(true);
    await settled();

    await h.wiring.onNodeSelect('node-marked');

    expect(h.treeStore.selectedKey).toBe('node-marked');
    expect(h.treeStore.expandedKeys).toContain('root-1'); // D-10: the ancestors, never the node itself
    expect(h.treeStore.expandedKeys).not.toContain('node-marked');
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledWith('node-marked', 0, TABLE_PAGE_SIZE);
    // The ruling is a claim about ABSENCE, and it is pinned as one: neither restore address is asked by a selection.
    expect(nodeServiceMock.restoreNode).not.toHaveBeenCalled();
    expect(noteServiceMock.restoreNote).not.toHaveBeenCalled();
    expect(h.networkErrorDialogVisible.value).toBe(false);
  });

  it("the notes tick shows the node's live rows AND its own soft deleted rows - never another node's", async () => {
    const h = makeHarness();
    const trash = useTrashStore();

    h.treeStore.loadTree(nodeRecords());
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf([noteRow('note-1')], 0, TABLE_PAGE_SIZE));
    noteServiceMock.listTrashNotes.mockResolvedValue(
      pageOf(
        [
          markedRow('note-marked', 'root-1'), // the node on screen: kept
          markedRow('note-other', 'child-1'), // another node's trash: dropped
          // ASK 19 (2026-10-28, your word) took the panel's `!row.active` term out, so this answer is mocked as the
          // shipped query answers it - `NoteRepository.findTrashNotes` reads `WHERE n.active = FALSE`, and a whole note
          // hidden by a marked folder is a row `GET /notes/inactive` cannot send. It used to be mocked here, to be
          // thrown away by that term.
        ],
        0,
        MAX_PAGE_SIZE,
      ),
    );
    trash.setShowDeletedNotes(true);
    await settled();

    await h.wiring.onNodeSelect('root-1');

    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['note-1', 'note-marked']);
  });

  it("the same load with the tick off is the shipped table again: the node's live rows only", async () => {
    const h = makeHarness();

    h.treeStore.loadTree(nodeRecords());
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf([noteRow('note-1')], 0, TABLE_PAGE_SIZE));
    noteServiceMock.listTrashNotes.mockResolvedValue(pageOf([markedRow('note-marked', 'root-1')]));

    await h.wiring.onNodeSelect('root-1');

    expect(noteServiceMock.listTrashNotes).toHaveBeenCalledTimes(1); // asked, then thrown away: the measured cost
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['note-1']);
  });

  /* P5.2 ROW 1 PIN 3 (2026-11-02, docs/P5.2-PLAN.md section 10 item 2, carried by item 3's pin): the FOLDER half of
     "a selection may not survive its own row being hidden or marked - it clears, and the panel says so".
     docs/P5-ITEM26-STOP-20261031-1640.md finding 3 read the shape live: after a tick-off / tick-on, `deletedchild`
     came back ALREADY selected without being re-tapped - "a menu can act on a selection that is not on screen" - and
     `treeStore.loadTree`'s own header promised it ("Selection, expansion and notes are left alone"). The CLEAR itself
     is written in `../../stores/treeStore.ts`, which owns both keys; what this file can prove is what the JOIN does
     once the pick has ended, because the join is the only thing that decides which folder the table is showing. */
  it('the folders tick going off ends the pick of the folder it hid, and the notes request that follows names NOTHING', async () => {
    const h = makeHarness();
    const trash = useTrashStore();

    nodeServiceMock.listActiveNodes.mockResolvedValue(pageOf(nodeRecords()));
    nodeServiceMock.listTrashNodes.mockResolvedValue(pageOf(markedNodeRecord()));
    noteServiceMock.getNotesByParent.mockResolvedValue(
      pageOf([noteRow('note-of-marked', 'node-marked')], 0, TABLE_PAGE_SIZE),
    );

    trash.setShowDeletedFolders(true);
    await settled();

    await h.wiring.onNodeSelect('node-marked');
    expect(h.treeStore.selectedKey).toBe('node-marked');
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledWith('node-marked', 0, TABLE_PAGE_SIZE);

    trash.setShowDeletedFolders(false);
    await settled();

    expect(h.treeStore.index['node-marked'], 'hidden means absent from the model').toBeUndefined();
    expect(h.treeStore.selectedKey).toBe(null);
    expect(h.treeStore.selectedNode).toBe(null);
    expect(h.treeStore.selectionClearedReason).toBe('hidden');
    /* The table follows the pick, and the pick names nothing. `useTrashPanel.ts`'s `noteRows(null, page)` answers an
       empty window and asks no address - the same answer `onNodeSelect(null)` has always given - so the ONE notes
       request of this walk is still the one made while the folder was on screen. Before pin 3 the watcher asked that
       address AGAIN, for a folder the tree had just stopped drawing. */
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledTimes(1);
    expect(h.notesStore.rows).toEqual([]);
  });

  it('and the tick coming back on brings the marked folder back UNSELECTED - the 2026-10-31 finding, closed', async () => {
    const h = makeHarness();
    const trash = useTrashStore();

    nodeServiceMock.listActiveNodes.mockResolvedValue(pageOf(nodeRecords()));
    nodeServiceMock.listTrashNodes.mockResolvedValue(pageOf(markedNodeRecord()));
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf<Note>([], 0, TABLE_PAGE_SIZE));

    trash.setShowDeletedFolders(true);
    await settled();
    await h.wiring.onNodeSelect('node-marked');
    trash.setShowDeletedFolders(false);
    await settled();

    trash.setShowDeletedFolders(true);
    await settled();

    expect(h.treeStore.index['node-marked']).toBeDefined();
    expect(h.treeStore.selectedKey).toBe(null);
    expect(h.treeStore.selectedNode).toBe(null);
    // ...and the notice retires: the folder IS on show again, so the sentence that explained its absence has stopped
    // being an answer. `TreePanel.vue` prints nothing on an empty reason.
    expect(h.treeStore.selectionClearedReason).toBe('');
  });

  it('a tick goes through the two functions that load, and not through the selection path', () => {
    /* The watcher is the third caller of the two loads, and the reason it must not call `onNodeSelect` is the 2026-10-27
       ruling: the key on screen may be a soft deleted folder, and a re-read must never restore it. */
    const watchAt = at(wiringBody, 'watch(');
    const watchBlock = wiringBody.slice(watchAt, at(wiringBody, 'onMounted('));

    /* RE-POINTED 2026-11-09 (P8 TAGS, STAGE 2 -- docs/P8-PLAN.md section 48's item 2): 1 -> 2. The two ticks' watch stands
       exactly as it was; the SECOND is `tagsStore.filterTag`'s, added by the tag branch of `loadNotesFor` and re-asking PAGE 0
       through that same function (the ruling `onNodeSelect` carries for a folder the user picks). The slice below is still cut
       from the FIRST `watch(`, so it now spans BOTH watches -- and the claim it carries is unchanged and still true: neither
       watch goes through the selection path, and neither restores a key the tree stopped drawing. */
    expect(count(wiringBody, 'watch(')).toBe(2);
    expect(watchBlock).toContain('trash.showDeletedFolders, trash.showDeletedNotes');
    expect(watchBlock).toContain('await loadNodeNodes();');
    expect(watchBlock).toContain('await loadNotesFor(treeStore.selectedKey, notesStore.pageNumber);');
    expect(count(watchBlock, 'onNodeSelect(')).toBe(0);
  });

  it('this file asks the panel for the two READS and reaches no restore address of its own', () => {
    expect(count(wiringBody, 'const { folderRecords, noteRows } = useTrashPanel({')).toBe(1);
    expect(count(wiringBody, 'NodeService.restoreNode(')).toBe(0);
    expect(count(wiringBody, 'NoteService.restoreNote(')).toBe(0);
    expect(count(wiringBody, 'NodeService.listActiveNodes(')).toBe(0); // the walks belong to the panel now
    expect(count(wiringBody, 'NoteService.getNotesByParent(')).toBe(0);
    expect(count(wiringBody, 'useTrashStore()')).toBe(1);
  });

  it('a failed tree load still names the address it could not reach, whatever the ticks say', async () => {
    const h = makeHarness();

    nodeServiceMock.listActiveNodes.mockResolvedValue(pageOf(nodeRecords()));
    nodeServiceMock.listTrashNodes.mockRejectedValue(new Error('no answer from the inactive walk'));

    await h.wiring.loadNodeNodes();

    // The copy is the shipped one and it names `/notenodes/active` - which is one of the two walks this load asked.
    // Whether that sentence should name both is the plan's open item 22 "MEASURED AND NOT FIXED" entry, not a fix.
    // P5.10 names one thing this test has to spell out: the FIRST walk now has to answer (a page, `last: true`, one
    // page of it), because `collectAllPages` reads that answer to its end before the second walk is ever asked.
    expect(h.networkErrorDialogMessage.value).toBe(
      'URL = /api/notenodes/active, error = Error: no answer from the inactive walk',
    );
    expect(notifyCreate).toHaveBeenCalledTimes(1);
  });
});

/* ------------------------------------------------------------------ *
 * 5. The shape of the move, pinned from source.
 * ------------------------------------------------------------------ */

describe('the move, pinned as a move (G39 / G50)', () => {
  const declarations = [
    'const handleRefresh = () => {',
    'const loadNodeNodes = async () => {',
    'const onNodeSelect = async (key: string | null) => {',
    'const onMoveNoteSelect = (key: string | null) => {',
    'const findAndSelectNode = async (nodeKey: string, noteKey: string) => {',
  ];

  it.each(declarations)('no file left standing declares the moved handler: %s', (needle) => {
    // The view has been empty of them since `2a`; `2h` adds the two files the view's script moved into to the same
    // claim, so "the handlers live in the wiring composable" cannot be re-hiding one of them there.
    expect(count(browseSource, needle)).toBe(0);
    expect(count(compositionSource, needle)).toBe(0);
    expect(count(dialogViewsSource, needle)).toBe(0);
    expect(count(wiringBody, needle)).toBe(1);
  });

  it('the composition calls the wiring composable exactly once and hands it the row path it needs', () => {
    /* RE-POINTED by `P4.collapse-2h`: the call moved one directory down with the setup body, so the import-shaped
       needle re-spells itself to `./useBrowseTreeWiring` - the claim (one import, one call) is unchanged and the
       view answers 0 for both spellings. */
    expect(count(compositionSource, 'useBrowseTreeWiring({')).toBe(1);
    expect(count(compositionSource, "from './useBrowseTreeWiring'")).toBe(1);
    for (const source of [browseSource, dialogViewsSource]) {
      expect(count(source, 'useBrowseTreeWiring({'), 'no call here').toBe(0);
      expect(count(source, "from '../features/browse/useBrowseTreeWiring'"), 'no import here').toBe(0);
      expect(count(source, "from './useBrowseTreeWiring'"), 'no import here either').toBe(0);
    }

    // The CALL - sliced out of the file that makes it, because that file's comments name the same handlers (G50).
    // The row path is one of its deps: `findAndSelectNode` calls it directly.
    const callStart = at(compositionSource, 'useBrowseTreeWiring({');
    const wiringCall = compositionSource.slice(callStart, at(compositionSource, '});', callStart));
    expect(count(wiringCall, 'onRowClick,')).toBe(1);

    // the request modules and the Notify import left with the handlers that used them (import-shaped needles:
    // the view's comments still NAME `NodeService` / `Notify` while explaining what left, G50) - and `2h` extends
    // the same claim to the two files the script moved into, so no request can hide in the new browse wiring
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(count(source, "from '../api/endpoints/"), 'no endpoint import here').toBe(0);
      expect(count(source, "from '../../api/endpoints/"), 'no endpoint import here').toBe(0);
      expect(count(source, 'import { Notify }'), 'no Notify import here').toBe(0);
    }
  });

  it('every name the setup block used to list is still a name the composition destructures, and the block is gone (G39 TS18004)', () => {
    /* RE-POINTED by `P4.collapse-2g`, then by `P4.collapse-2h`, not deleted and not softened: the four names were
       counted as ENTRIES of the returned object. There is no returned object, so the same claim is read where a name
       is actually bound now - the destructuring of `useBrowseTreeWiring`'s result, which `2h` moved to the
       composition - and the block that used to keep the two halves in step is pinned ABSENT, which is why
       `TS18004` can no longer fire here. */
    expect(count(browseScript, 'return {'), 'return {').toBe(0);
    for (const entry of ['handleRefresh,', 'onNodeSelect,', 'onNotesPagination,', 'notesPage,', 'onMoveNoteSelect,']) {
      expect(count(wiringDestructure, entry), entry).toBe(1);
    }
    // the two names P5.10 added to this destructure, each counted as the two lines it has in the composition: the
    // destructure line that binds it and the `return {` line that hands it up
    expect(count(compositionSource, 'onNotesPagination,'), 'onNotesPagination count').toBe(2);
    expect(count(compositionSource, '} =\n    useBrowseTreeWiring({')).toBe(1);
    for (const source of [browseSource, dialogViewsSource]) {
      expect(count(source, 'const { handleRefresh,'), 'no such destructure here').toBe(0);
    }
    // The view's own script binds the ONE wiring name its markup uses (`onNodeSelect`, handed up by both layouts)
    // and none of the other three: they are wiring, not markup.
    expect(count(browseScript, 'onNodeSelect,')).toBe(1);
    for (const name of ['handleRefresh,', 'onMoveNoteSelect,', 'findAndSelectNode,']) {
      expect(count(browseScript, name), name).toBe(0);
    }
    // The loader the old block also listed was never a template binding: it left with the block (dead code left,
    // nothing fixed, D18) while the composable still declares it - so it is pinned as a DECLARATION the view does
    // not destructure, not as a name wiped from the app.
    expect(count(browseSource, 'const { handleRefresh, loadNodeNodes')).toBe(0);
    expect(count(compositionSource, 'const { handleRefresh, loadNodeNodes')).toBe(0);
    expect(count(wiringBody, 'const loadNodeNodes = async () => {')).toBe(1);
    /* RE-POINTED by `P4.collapse-2h`: the ONE comma-ended spelling is the note composers' dep, spelled inside the
       composition's call to the dialog half. G54 named: the composition's own wiring destructure spells the same
       name as `findAndSelectNode }` - no comma - which is what keeps this count at 1, and the dialog half spells it
       twice (its deps destructure + the composers' dep), which is what the 2 names. */
    expect(count(compositionSource, 'findAndSelectNode,')).toBe(1);
    expect(count(browseSource, 'findAndSelectNode,')).toBe(0);
    expect(count(dialogViewsSource, 'findAndSelectNode,')).toBe(2);
  });

  it('the new file owns the mount hook and no component of its own', () => {
    expect(count(wiringBody, 'onMounted(() => {')).toBe(1);
    expect(count(wiringBody, 'handleRefresh();')).toBe(1);
    expect(count(wiringSource, 'defineComponent')).toBe(0);
    expect(count(wiringSource, 'revealNode(key)')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * THE FOLDER CLICK AND THE UNSAVED EDITOR (2026-11-15, `../../../REPO_ANALYSIS.md` section 15).
 *
 * What was found, in plain words: `REPO_ANALYSIS.md:364` says the app loses what you had typed but not saved when you
 * click another folder, and marks that gap CLOSED on `ASK 216`'s 2 h session timeout. Both halves were measured at this
 * stop and both were wrong or wrong-justified, so this block pins the mechanism that actually protects the text.
 *
 *  - The ONE door that puts text into the editor is `../editor/useMarkdownEditor.ts`'s `loadRowContent` (its `setValue`
 *    + `setContentBaseline` + `setCurrentNote`, in that order). It is reached from three places and no more:
 *    `../note/useNoteRowSelection.ts` (its two writes) and `../search/useSearch.ts` (its one pick). All three wrap the
 *    write in the shared `guard(...)` -- pinned in `../note/useNoteRowSelection.test.ts` (the row path, the checkbox
 *    path, the dirty + Discard and dirty + Cancel cases) and in `../search/useSearch.test.ts`.
 *  - A folder click is `onNodeSelect` below. It is handed NEITHER the guard, NOR an editor, NOR `loadRowContent`:
 *    the composition's call of this composable names seven deps and none of them is an editor name. An action that
 *    opens no note has nothing to guard -- which is why the audit's "reuse `hasContentChanged()` in node select"
 *    recommendation is not the fix, and why a dialog here today would ask you to discard text that nothing discards.
 *  - What a folder click DOES take is the table's PICK. That is pinned above ("its tail CLEARS the selection") and in
 *    `../../stores/notesStore.ts`, and it is not text: the editor keeps its note, its content and its baseline.
 *
 * So this block pins the guarantee the audit believed was missing, and it is the pin that fires the day someone gives
 * a folder click the row path -- because on that day the dialog has to arrive with it.
 * ------------------------------------------------------------------ */

/* Two slices, both off the shipped files, both named so no claim below reads a header comment (G50): the composition's
   CALL of this composable, and this file's own `onNodeSelect` body. `at` throws if an anchor moves -- G52. */
const wiringCallStart = at(compositionSource, '} =\n    useBrowseTreeWiring({');
const wiringCall = compositionSource.slice(wiringCallStart, at(compositionSource, '\n    });', wiringCallStart));
const nodeSelectStart = at(wiringBody, 'const onNodeSelect = async (key: string | null) => {');
const nodeSelectBody = wiringBody.slice(nodeSelectStart, at(wiringBody, '\n  };', nodeSelectStart));

describe('the folder click and the unsaved editor (REPO_ANALYSIS.md sec 15)', () => {
  it('a folder click hands NOTHING to the row path, which is the only door into the editor', async () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());
    // The state the audit feared: a note is open, its editor holds text the save has not written, and the table's pick
    // is what shows that note. The pick is the only visible sign of it, so it is what this test seeds.
    h.notesStore.applyLoadedNotes([noteRow('note-1')]);
    h.notesStore.selectRow(h.notesStore.rows[0]!);
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf([noteRow('note-2', 'child-1')], 0, TABLE_PAGE_SIZE));

    await h.wiring.onNodeSelect('child-1');

    expect(h.onRowClick).toHaveBeenCalledTimes(0);
    // the click did its own job, and only its own job: selected, ancestors revealed, that folder's rows loaded
    expect(h.treeStore.selectedKey).toBe('child-1');
    expect(h.treeStore.expandedKeys).toEqual(['root-1']);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['note-2']);
  });

  it('and the harness can answer YES: the jump path calls the row path once, so the 0 above is the path and not the harness', async () => {
    const h = makeHarness();
    h.treeStore.loadTree(nodeRecords());
    noteServiceMock.getNotesByParent.mockResolvedValue(pageOf([noteRow('note-2', 'child-1')], 0, TABLE_PAGE_SIZE));

    await h.wiring.findAndSelectNode('child-1', 'note-2');

    expect(h.onRowClick).toHaveBeenCalledTimes(1);
  });

  it('the wiring is handed no guard, no editor and no row loader -- so a folder click has nothing to guard', () => {
    for (const name of ['guard', 'editor', 'loadRowContent', 'hasContentChanged', 'setCurrentNote']) {
      expect(count(wiringCall, name), name).toBe(0);
    }
    // the seven deps it IS handed, counted so an empty slice cannot pass this block (G52's shape again)
    for (const name of ['treeStore,', 'treeData,', 'notesStore,', 'showNetworkErrorDialog,', 'onRowClick,']) {
      expect(count(wiringCall, name), name).toBe(1);
    }
  });

  it('its own body writes a key, a reveal and a list -- and names no editor half at all', () => {
    expect(count(nodeSelectBody, 'treeStore.selectNodeKey(key)')).toBe(1);
    expect(count(nodeSelectBody, 'treeStore.revealNode(key)')).toBe(1);
    expect(count(nodeSelectBody, 'await loadNotesFor(key, 0)')).toBe(1);
    for (const name of ['loadRowContent(', 'onRowClick(', 'setCurrentNote', 'editor.', 'guard(']) {
      expect(count(nodeSelectBody, name), name).toBe(0);
    }
  });
});
