import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { useTrashPanel } from './useTrashPanel';
import { folderStateLabel, noteStateLabel } from './trashLabels';
import { MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import { useNotesStore } from '../../stores/notesStore';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';
// Vite `?raw` imports (the pattern `src/api/client.test.ts` set): the ownership claims below are claims about source
// text, and only source text answers them.
import panelSource from './useTrashPanel?raw';
import reReadSource from './useReReadAfterMarking?raw';
import labelsSource from './trashLabels?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';
import treeWiringSource from '../browse/useBrowseTreeWiring?raw';
import rowWiringSource from '../browse/useBrowseRowWiring?raw';
import noteServiceSource from '../../api/endpoints/noteService?raw';
import nodeServiceSource from '../../api/endpoints/nodeService?raw';

/*
 * THE TRASH PANEL'S OWN TEST, re-pointed 2026-10-27 (docs/P5-PLAN.md item 22: "THE TRASH STOPS BEING A DIALOG").
 * What it replaces is `useTrash.test.ts`, which tested the dialog era - `useTrash.ts` (the opening half),
 * `trashColumns.ts` (two table shapes for a table that no longer exists) and `TrashDialog.vue` - all three deleted on
 * your word, and every rung below re-pointed to the half that survived them, `useTrashPanel.ts`, plus the labels file
 * that replaced the column builders. Nothing here is dropped: each old rung is answered by a new one, and the four
 * places where the answer MOVED are written where the number is, not left for the next reader to discover.
 *
 * THE RUNGS (gotcha G46), and what each one can and cannot prove:
 *  - Rung 1 (driven): the two feeds (both addresses, every time, and what the ticks do with the answers), the two
 *    MENU openers (their guards, their log lines, what a guard refuses to write), and the two kinds of failure - a
 *    refusal that DID get an answer against a request that got none. `NoteService` and `NodeService` are MOCKED, so
 *    no axios enters a test outside `src/api` (gotcha G36, which `src/api/client.test.ts` sweeps for), and no
 *    address's URI is claimed here: which URI axios composes out of `baseURL` is `src/api/client.test.ts`'s claim,
 *    and the two inactive addresses themselves were proven live in the plan's item 21 proof.
 *  - Rung 2 (data): the two labels, read out of the two functions the two panels call.
 *  - Rung 3 (source text): who owns what, counted with `split` (gotcha G48) on the panel, the labels file, the two
 *    wiring files that call the panel and the two endpoint modules that hold the requests.
 *  - What NO rung here reaches: what the two PANELS render. `vitest.config.ts` runs `environment: 'node'` and this
 *    project installs no mount harness, so `src/components/TreePanel.vue` and `src/components/NotesPanel.vue` are
 *    read as text only, and the browser reading of a tick, a struck-through row or a badge is the user's, on the
 *    plan's rule that browser evidence is never mine.
 *
 * THE RULINGS THIS FILE IS DRAWN FROM, all the user's word. From 2026-10-26 (item 21): (c)1 the two inactive
 * addresses as twins of the active lists, (e)1 the restore refusal allowed to come back and shown as the backend
 * wrote it, (f) one entry at the end of each menu group. From 2026-10-27 (item 22), which SUPERSEDE parts of those:
 *  - "if I click on a deleted node, it is selected but not restored, only if I click on restore it is restored" and
 *    "same rule for the note, no change on the selection, only if the user click on restore" - so selecting writes
 *    nothing, and the two MENU openers are the only path that restores (rungs C and D).
 *  - "it is not a problem active = true, the note or the node is not deleted, if active = false it is soft deleted
 *    and that's it" - the row's own flag is the whole test, and nothing is inferred from the folder above a row.
 *    Rung E is drawn from this, and it is what retired item 21's ruling (d)1 and its `Under a deleted folder` label.
 *  - "you retrieves all and you just show or hide" - both addresses are asked on every load and the tick decides
 *    what reaches the stores (rungs A and B).
 *  - "in the Notes if there 'show deleted' I should see also the existing entries" - the table is the selected
 *    node's live rows PLUS that node's soft deleted rows, never the whole application's trash (rung B).
 */

/* ------------------------------------------------------------------ *
 * The two requests, stubbed (never axios - see the header).
 * ------------------------------------------------------------------ */

const panelMocks = vi.hoisted(() => ({
  listActiveNodes: vi.fn(),
  listTrashNodes: vi.fn(),
  getNotesByParent: vi.fn(),
  listTrashNotes: vi.fn(),
  restoreNode: vi.fn(),
  restoreNote: vi.fn(),
}));

vi.mock('../../api/endpoints/nodeService', () => ({
  NodeService: {
    listActiveNodes: panelMocks.listActiveNodes,
    listTrashNodes: panelMocks.listTrashNodes,
    restoreNode: panelMocks.restoreNode,
  },
}));

vi.mock('../../api/endpoints/noteService', () => ({
  NoteService: {
    getNotesByParent: panelMocks.getNotesByParent,
    listTrashNotes: panelMocks.listTrashNotes,
    restoreNote: panelMocks.restoreNote,
  },
}));

/* ------------------------------------------------------------------ *
 * Needles, built from pieces (gotcha G36) and counted with `split` (gotcha G48).
 * ------------------------------------------------------------------ */

const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";
const CLIENT_IMPORT_TEXT = "from '" + '../../api/client' + "'";
const AXIOS_FROM = ['from', "'axios'"].join(' ');

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** `wc -l`'s number, not `split('\n').length` - the same helper `useBrowseDialogViews.test.ts` and
 *  `src/api/client.test.ts` use. */
const lineCount = (source: string) => source.replace(/\n$/, '').split('\n').length;

/** `handleNodeRestore` / `handleNoteRestore` hand their work to `void promise` and walk away (the shipped shape,
 *  not invented here), so a test that wants a restore FINISHED needs a macrotask flush (gotcha G48): every pending
 *  microtask of the mocked request chain runs before a timer does. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

/** The panel's CODE only. Its header quotes the words these needles look for (`ref`, `computed`, the two log lines),
 *  so counting the whole file would be counting prose (gotcha G50). */
const panelBody = panelSource.slice(panelSource.indexOf('export function useTrashPanel'));

/* ------------------------------------------------------------------ *
 * P5.10 (2026-10-29): every stubbed list read answers a PAGE now, so the stubs answer the eleven keys the running
 * backend answers (they were re-read live from `GET /notenodes/active` on 2026-10-29 and are written out in
 * `src/models/Page.ts`). `singlePage` builds the shape one page holding everything, which is what these stubs are:
 * `last: true` and `totalPages: 1`, because every fixture list here fits in one page and the panel's page loop must
 * stop after the first call for the call-count rungs below to mean what they always meant.
 * ------------------------------------------------------------------ */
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
 * Fixtures - the tree's two walks, and the four kinds of note row the 2026-10-27 ruling separates.
 * ------------------------------------------------------------------ */

const activeFolders = (): NoteNode[] => [
  {
    id: 'node-0',
    name: 'The top of the tree',
    parentId: null,
    createDate: '2026-10-18T09:00:00.000Z',
    active: true,
    revision: 0,
  },
  {
    id: 'node-1',
    name: 'A folder that is alive',
    parentId: 'node-0',
    createDate: '2026-10-19T09:00:00.000Z',
    active: true,
    revision: 0,
  },
];

const markedFolders = (): NoteNode[] => [
  {
    id: 'node-2',
    name: 'The folder the delete marked',
    parentId: 'node-0',
    createDate: '2026-10-20T09:00:00.000Z',
    active: false,
    revision: 0,
  },
];

const liveNote = (): Note => ({
  id: 'note-1',
  title: 'A live row of the selected node',
  content: 'body of the live note',
  parentNotenodeId: 'node-1',
  createDate: '2026-10-21T10:00:00.000Z',
  active: true,
  revision: 0,
});

/** A note the delete MARKED, hanging under the node every notes test selects (`node-1`): the only kind the flag
 *  ruling keeps in the trash. */
const markedNote = (overrides: Partial<Note> = {}): Note => ({
  id: 'note-2',
  title: 'The note the delete marked',
  content: 'body of the marked note',
  parentNotenodeId: 'node-1',
  createDate: '2026-10-20T10:00:00.000Z',
  active: false,
  revision: 0,
  ...overrides,
});

/** A marked note of ANOTHER node: `GET /notes/inactive` answers the whole application's trash, and this row is the
 *  proof that the panel narrows it to the node on screen instead of showing all of it. */
const markedNoteOfAnotherNode = (): Note => ({
  id: 'note-3',
  title: 'Marked, but under a different folder',
  content: 'body',
  parentNotenodeId: 'node-9',
  createDate: '2026-10-19T10:00:00.000Z',
  active: false,
  revision: 0,
});

/** A note that is WHOLE (`active: true`) under a folder that is marked. Item 21's ruling (d)1 put this row in the
 *  trash and labelled it; the ruling of 2026-10-27 says it is not deleted. No answer this application makes contains
 *  it - the query behind `GET /notes/inactive` reads `WHERE n.active = FALSE` since 2026-10-27 - so it is asked here
 *  directly, by the label test in Rung F, and it is NOT part of the mocked trash answer below. */
const wholeNoteUnderAMarkedFolder = (): Note => ({
  id: 'note-4',
  title: 'Whole, and hidden by a marked folder',
  content: 'body of the whole note',
  parentNotenodeId: 'node-2',
  createDate: '2026-10-17T10:00:00.000Z',
  active: true,
  revision: 0,
});

/** A marked note with NOTHING above it - the model spells a missing parent as an ABSENT key (`parentNotenodeId?:`
 *  with `exactOptionalPropertyTypes` on), the answer spells it as a null, and either way the parent test drops it. */
const parentlessMarkedNote = (): Note => ({
  id: 'note-5',
  title: 'The note with no folder',
  content: 'body',
  createDate: '2026-10-16T10:00:00.000Z',
  active: false,
  revision: 0,
});

/** The refusal, shaped as this application answers every failure: the sentence the backend means, in `detail` of the
 *  body of the failed answer (the ruling of 2026-10-25). Built as a plain object graph on purpose - the panel reads
 *  it as unknown values and imports no request library, so this file needs none either. */
const refused = (detail: string) => {
  const error = new Error('Request failed');

  (error as Error & { response: { status: number; data: { detail: string } } }).response = {
    status: 409,
    data: { detail },
  };

  return error;
};

/** An ANSWER with a body and no `detail` string: not a refusal, because there is no sentence to show. */
const answeredWithoutDetail = () => {
  const error = new Error('Request failed with a body nobody can read');

  (error as Error & { response: { status: number; data: Record<string, unknown> } }).response = {
    status: 500,
    data: { title: 'Something else' },
  };

  return error;
};

/* THE TWO REFUSAL SENTENCES, re-pointed 2026-10-27 (ask 7 answer (b)) and again 2026-10-28 (ask 21, your word "reword
   it"): the backend used to say the folder "is gone", which is false for the case a person actually meets - a folder
   the delete MARKED, which restores fine a moment later (logs/backend.log:812 refused a note over 547107a4-... at
   21:35:12 and 21:35:22 restored that folder). And it used to order the caller to restore that folder first, which no
   caller can do when the folder is missing rather than marked. These two bodies are what `NoteService` /
   `NoteNodeService` answer today, byte for byte, so the panel is shown the sentence it will really be shown. */
const NOTE_REFUSAL = 'This note cannot be restored: the folder it hung under is deleted or missing (folder ID node-2).';
const FOLDER_REFUSAL =
  'This folder cannot be restored: the folder it hung under is deleted or missing (folder ID node-0).';

interface Harness {
  treeStore: ReturnType<typeof useTreeStore>;
  notesStore: ReturnType<typeof useNotesStore>;
  trashStore: ReturnType<typeof useTrashStore>;
  /** The host's opener, spied: the row host hands the browse page's own dialog, the tree host its own copy. */
  showNetworkError: ReturnType<typeof vi.fn>;
  networkMessages: (string | undefined)[];
  panel: ReturnType<typeof useTrashPanel>;
}

function makeHarness(): Harness {
  setActivePinia(createPinia());

  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  const trashStore = useTrashStore();
  const networkMessages: (string | undefined)[] = [];
  const showNetworkError = vi.fn((msg?: string) => {
    networkMessages.push(msg);
  });
  const panel = useTrashPanel({ notesStore, showNetworkError });

  return { treeStore, notesStore, trashStore, showNetworkError, networkMessages, panel };
}

/** Both walks on the tree, the way the tree wiring would hand them after a load with the folders tick on. */
function loadTreeWith(h: Harness, ...records: NoteNode[]) {
  h.treeStore.loadTree(records);
}

let logs: string[];

beforeEach(() => {
  logs = [];
  panelMocks.listActiveNodes.mockReset();
  panelMocks.listTrashNodes.mockReset();
  panelMocks.getNotesByParent.mockReset();
  panelMocks.listTrashNotes.mockReset();
  panelMocks.restoreNode.mockReset();
  panelMocks.restoreNote.mockReset();
  panelMocks.listActiveNodes.mockResolvedValue(singlePage(activeFolders(), 0, MAX_PAGE_SIZE));
  panelMocks.listTrashNodes.mockResolvedValue(singlePage(markedFolders(), 0, MAX_PAGE_SIZE));
  // The one test left in the panel is `row.parentNotenodeId === key` (ask 19, 2026-10-28), so the mock answers per
  // parent: `node-1` has a live row, `node-2` (the marked folder) has no live row of its own, and no other key is
  // ever asked for.
  panelMocks.getNotesByParent.mockImplementation((key: string) =>
    Promise.resolve(singlePage(key === 'node-1' ? [liveNote()] : [])),
  );
  // THE TRASH ANSWER IS MOCKED THE WAY THE SHIPPED QUERY ANSWERS IT - `WHERE n.active = FALSE`, so every row here is
  // one the delete marked: the node on screen's own (`note-2`), another folder's (`note-3`, the narrowing's proof),
  // one hanging under the marked folder itself (`note-6`) and one with no folder at all (`note-5`).
  panelMocks.listTrashNotes.mockResolvedValue(
    singlePage([
      markedNote(),
      markedNoteOfAnotherNode(),
      markedNote({ id: 'note-6', title: 'Marked, under the marked folder', parentNotenodeId: 'node-2' }),
      parentlessMarkedNote(),
    ]),
  );
  panelMocks.restoreNode.mockResolvedValue(markedFolders()[0]!);
  panelMocks.restoreNote.mockResolvedValue(markedNote());
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    logs.push(args.map((arg) => String(arg)).join(' '));
  });
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args.map((arg) => String(arg)).join(' '));
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ------------------------------------------------------------------ *
 * Rung A - the tree's records: BOTH walks, every time, and the tick deciding BEFORE the store.
 * ------------------------------------------------------------------ */

describe("the tree's records (your word: 'you retrieves all and you just show or hide')", () => {
  it('ONE call asks BOTH folder addresses, whatever the tick says', async () => {
    const h = makeHarness();

    const records = await h.panel.folderRecords();

    expect(panelMocks.listActiveNodes).toHaveBeenCalledTimes(1);
    expect(panelMocks.listTrashNodes).toHaveBeenCalledTimes(1);
    expect(
      panelMocks.listActiveNodes,
      'the tree walk asks with the ceiling, the biggest page the backend answers',
    ).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
    // ...and the tick is what decides what comes back: off, the active walk alone, exactly as the sidebar was built
    // before this piece.
    expect(records.map((row) => row.id)).toEqual(['node-0', 'node-1']);
  });

  it('the tick on hands the active walk AND the marked walk, in that order, as the two addresses answered them', async () => {
    const h = makeHarness();

    h.trashStore.setShowDeletedFolders(true);

    const records = await h.panel.folderRecords();

    expect(records.map((row) => row.id)).toEqual(['node-0', 'node-1', 'node-2']);
    expect(panelMocks.listActiveNodes).toHaveBeenCalledTimes(1);
    expect(panelMocks.listTrashNodes).toHaveBeenCalledTimes(1);
  });

  it('a hidden soft deleted folder is ABSENT from the tree model, not merely un-rendered', async () => {
    const h = makeHarness();

    h.treeStore.loadTree(await h.panel.folderRecords());

    expect(h.treeStore.roots.map((node) => node.key)).toEqual(['node-0']);
    expect(h.treeStore.index['node-2'], 'the marked folder never reached the one tree model').toBeUndefined();

    h.trashStore.setShowDeletedFolders(true);
    h.treeStore.loadTree(await h.panel.folderRecords());

    expect(h.treeStore.index['node-2']?.data.active).toBe(false);
    // A marked folder whose parent is alive becomes a reachable row of the same walk, not a new kind of node.
    expect(h.treeStore.index['node-2']?.parentId).toBe('node-0');
  });

  it('every load asks both again: this file keeps no copy of either answer', async () => {
    const h = makeHarness();

    await h.panel.folderRecords();
    await h.panel.folderRecords();

    expect(panelMocks.listActiveNodes).toHaveBeenCalledTimes(2);
    expect(panelMocks.listTrashNodes).toHaveBeenCalledTimes(2);
  });

  it('a feed call writes nothing (the 2026-10-27 ruling: selecting a deleted folder asks for no write at all)', async () => {
    const h = makeHarness();

    await h.panel.folderRecords();
    await h.panel.noteRows('node-1');

    expect(panelMocks.restoreNode).not.toHaveBeenCalled();
    expect(panelMocks.restoreNote).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ *
 * Rung B - the notes table: the selected node's live rows PLUS its own soft deleted rows.
 * ------------------------------------------------------------------ */

describe("the notes table's rows (your word: 'I should see also the existing entries')", () => {
  it('no node selected asks NOTHING and answers nothing', async () => {
    const h = makeHarness();

    h.trashStore.setShowDeletedNotes(true);

    expect(await h.panel.noteRows(null)).toEqual({ rows: [], total: 0, pageNumber: 0 });
    expect(panelMocks.getNotesByParent).not.toHaveBeenCalled();
    expect(panelMocks.listTrashNotes).not.toHaveBeenCalled();
  });

  it("the tick off is the shipped table: the node's own live rows, and the trash still asked and thrown away", async () => {
    const h = makeHarness();

    const rows = await h.panel.noteRows('node-1');

    expect(panelMocks.getNotesByParent).toHaveBeenCalledTimes(1);
    expect(panelMocks.getNotesByParent).toHaveBeenCalledWith('node-1', 0, TABLE_PAGE_SIZE);
    expect(panelMocks.listTrashNotes).toHaveBeenCalledTimes(1); // the measured cost of "retrieve all", pinned honestly
    expect(panelMocks.listTrashNotes).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
    expect(rows.rows.map((row: Note) => row.id)).toEqual(['note-1']);
    // P5.10: a load hands the table the page AND the count of the whole list, because the pager is drawn from the count.
    expect(rows.total).toBe(1);
  });

  it("the tick on is the node's live rows PLUS that node's soft deleted rows - and nothing else of the trash", async () => {
    const h = makeHarness();

    h.trashStore.setShowDeletedNotes(true);

    const rows = await h.panel.noteRows('node-1');

    expect(rows.rows.map((row: Note) => row.id)).toEqual(['note-1', 'note-2']);
    // P5.10: one continuous list over the sum of the two answers, so the count the pager is drawn from is the sum.
    expect(rows.total).toBe(2);
    // `note-3` is soft deleted but hangs under another folder: the parent test is now the whole of the narrowing.
    expect(rows.rows.map((row: Note) => row.id)).not.toContain('note-3');
    // `note-4` was the whole note hidden by a marked folder. No answer carries it (the query marks rows only) and it
    // is not a row of `node-1` either, so it belongs to this table in no way at all.
    expect(rows.rows.map((row: Note) => row.id)).not.toContain('note-4');
    // `note-6` is marked but belongs to `node-2`: it is the other direction of the same test, and it is dropped here
    // for the same reason `note-3` is.
    expect(rows.rows.map((row: Note) => row.id)).not.toContain('note-6');
    // ...and a note with no folder of its own is no kind of trash either.
    expect(rows.rows.map((row: Note) => row.id)).not.toContain('note-5');
  });

  it('the two halves cannot overlap: one answers `active = true`, the other keeps only `active = false`', async () => {
    const h = makeHarness();

    h.trashStore.setShowDeletedNotes(true);

    const rows = await h.panel.noteRows('node-1');
    const ids = rows.rows.map((row: Note) => row.id);

    expect(ids).toEqual([...new Set(ids)]);
    expect(rows.rows.filter((row: Note) => row.active).map((row: Note) => row.id)).toEqual(['note-1']);
    expect(rows.rows.filter((row: Note) => !row.active).map((row: Note) => row.id)).toEqual(['note-2']);
  });

  it('the tick decides, not the folder above: a marked row of the marked folder appears only when the tick is on', async () => {
    const unticked = makeHarness();
    const ticked = makeHarness();
    ticked.trashStore.setShowDeletedNotes(true);

    expect((await unticked.panel.noteRows('node-2')).rows.map((row: Note) => row.id)).toEqual([]);
    // `node-2` IS the marked folder. It has no live row in the mock, so ticked, the only thing that can come back is
    // `note-6` - a row the delete marked, hanging under it - and that is what the parent test keeps for it.
    expect((await ticked.panel.noteRows('node-2')).rows.map((row: Note) => row.id)).toEqual(['note-6']);
  });

  it('every notes load asks both note addresses, whatever the tick says', async () => {
    const h = makeHarness();

    await h.panel.noteRows('node-1');
    h.trashStore.setShowDeletedNotes(true);
    await h.panel.noteRows('node-1');

    expect(panelMocks.getNotesByParent).toHaveBeenCalledTimes(2);
    expect(panelMocks.listTrashNotes).toHaveBeenCalledTimes(2);
  });
});

/* ------------------------------------------------------------------ *
 * Rung C - the two MENU openers: a guard that reads the flag, a log line, and no write for a selection.
 * ------------------------------------------------------------------ */

describe('the two Restore openers (your word: "only if I click on restore it is restored")', () => {
  it('handleNodeRestore with nothing selected asks for nothing', async () => {
    const h = makeHarness();

    h.panel.handleNodeRestore();
    await settled();

    expect(panelMocks.restoreNode).not.toHaveBeenCalled();
    expect(panelMocks.listActiveNodes).not.toHaveBeenCalled();
    expect(h.trashStore.folderRestoreRefusal).toBe('');
  });

  it('handleNodeRestore on a LIVE folder asks for nothing - the flag is the whole test', async () => {
    const h = makeHarness();

    loadTreeWith(h, ...activeFolders());
    h.treeStore.selectNodeKey('node-1');

    h.panel.handleNodeRestore();
    await settled();

    expect(panelMocks.restoreNode).not.toHaveBeenCalled();
  });

  it('handleNodeRestore on a soft deleted folder restores THAT row and then re-reads both feeds', async () => {
    const h = makeHarness();

    h.trashStore.setShowDeletedFolders(true);
    // P5.7: the row carries a counter that is NOT the fallback (6), so the pin under this test proves the claim a
    // restore names is read off the tree's own row (`treeStore.index[key]?.data?.revision`) and not invented here.
    loadTreeWith(h, ...activeFolders(), { ...markedFolders()[0]!, revision: 6 });
    h.treeStore.selectNodeKey('node-2');
    panelMocks.listTrashNodes.mockResolvedValue(singlePage([])); // the row is no longer trash after the restore

    h.panel.handleNodeRestore();
    await settled();

    expect(panelMocks.restoreNode).toHaveBeenCalledTimes(1);
    expect(panelMocks.restoreNode).toHaveBeenCalledWith('node-2', 6);
    // The re-read is the point: the row stops being marked, so the tree has to be walked again.
    expect(panelMocks.listActiveNodes).toHaveBeenCalledTimes(1);
    expect(panelMocks.listTrashNodes).toHaveBeenCalledTimes(1);
    expect(panelMocks.getNotesByParent).toHaveBeenCalledWith('node-2', 0, TABLE_PAGE_SIZE);
    expect(
      h.treeStore.index['node-2'],
      'the re-read replaced the model with an answer that has no marked row',
    ).toBeUndefined();
  });

  it('a soft deleted folder the tree was never allowed to hold cannot be restored from the menu', async () => {
    const h = makeHarness();

    // The folders tick is off, so the marked folder is not in the model at all (rung A), and the guard answers the
    // key the store cannot find with nothing - which is the shape the 2026-10-27 ruling left the menu entry with.
    loadTreeWith(h, ...activeFolders());
    h.treeStore.selectNodeKey('node-2');

    h.panel.handleNodeRestore();
    await settled();

    expect(panelMocks.restoreNode).not.toHaveBeenCalled();
  });

  it('handleNoteRestore with nothing selected asks for nothing', async () => {
    const h = makeHarness();

    h.panel.handleNoteRestore();
    await settled();

    expect(panelMocks.restoreNote).not.toHaveBeenCalled();
  });

  it('handleNoteRestore on a LIVE row asks for nothing', async () => {
    const h = makeHarness();

    h.notesStore.selectRow(liveNote());

    h.panel.handleNoteRestore();
    await settled();

    expect(panelMocks.restoreNote).not.toHaveBeenCalled();
    expect(h.trashStore.noteRestoreRefusal).toBe('');
  });

  it('handleNoteRestore on a soft deleted row restores IT and re-reads the rows', async () => {
    const h = makeHarness();

    h.trashStore.setShowDeletedNotes(true);
    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote({ revision: 4 }));
    panelMocks.listTrashNotes.mockResolvedValue(singlePage([]));

    h.panel.handleNoteRestore();
    await settled();

    expect(panelMocks.restoreNote).toHaveBeenCalledTimes(1);
    // P5.7: the claim is the selected row's OWN counter (4), read from the row the table holds - `row.revision`.
    expect(panelMocks.restoreNote).toHaveBeenCalledWith('note-2', 4);
    expect(panelMocks.getNotesByParent).toHaveBeenCalledTimes(1);
    expect(panelMocks.listTrashNotes).toHaveBeenCalledTimes(1);
    // `applyLoadedNotes` also clears the selection: the row left the table because the re-read said so, and this file
    // keeps no account of a flag the database owns.
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['note-1']);
    expect(h.notesStore.selected).toEqual([]);
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): old truth kept -- the two
     openers logged 'Note Restore' / 'Node Restore' first; those lines left `./useTrashPanel.ts` with the strip
     (dated comment in the file). The openers themselves stay pinned by the restore rows beside this one. */
  it('each opener runs (old truth: each logged its own name first)', async () => {
    const h = makeHarness();

    h.panel.handleNoteRestore();
    h.panel.handleNodeRestore();
    await settled();

    expect(logs).toEqual([]);
  });

  it('the two restores never cross: a note never reaches the folder address and a folder never the note address', async () => {
    const note = makeHarness();
    note.treeStore.selectNodeKey('node-1');
    note.notesStore.selectRow(markedNote());
    note.panel.handleNoteRestore();
    await settled();

    expect(panelMocks.restoreNote).toHaveBeenCalledTimes(1);
    expect(panelMocks.restoreNode).not.toHaveBeenCalled();

    const folder = makeHarness();
    loadTreeWith(folder, ...activeFolders(), ...markedFolders());
    folder.treeStore.selectNodeKey('node-2');
    folder.panel.handleNodeRestore();
    await settled();

    expect(panelMocks.restoreNode).toHaveBeenCalledTimes(1);
    expect(panelMocks.restoreNote).toHaveBeenCalledTimes(1);
  });
});

/* ------------------------------------------------------------------ *
 * Rung D - the two kinds of failure: a refusal that got an answer, against a request that got none.
 * ------------------------------------------------------------------ */

describe('the restore failure pair (ruling (e)1 of item 21, re-hosted on the panels)', () => {
  it("a refused note restore puts the backend's own sentence in the store, VERBATIM, and opens no network dialog", async () => {
    panelMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = makeHarness();

    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote());
    h.panel.handleNoteRestore();
    await settled();

    expect(h.trashStore.noteRestoreRefusal).toBe(NOTE_REFUSAL);
    expect(h.showNetworkError).not.toHaveBeenCalled();
    // The panel writes no sentence of its own: the only sentence-shaped string it could show is the one that came
    // out of `detail`, and it is not in the file.
    expect(count(panelSource, NOTE_REFUSAL)).toBe(0);
  });

  it('a refused restore does NOT re-read: the row is still trash and the table has to keep saying so', async () => {
    panelMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = makeHarness();

    h.trashStore.setShowDeletedNotes(true);
    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote());
    h.panel.handleNoteRestore();
    await settled();

    expect(panelMocks.getNotesByParent).not.toHaveBeenCalled();
    expect(panelMocks.listTrashNotes).not.toHaveBeenCalled();
    expect(h.notesStore.rows).toEqual([]);
  });

  it("a refused folder restore carries the folder side's own sentence, in the folder panel's own name", async () => {
    panelMocks.restoreNode.mockRejectedValueOnce(refused(FOLDER_REFUSAL));
    const h = makeHarness();

    h.trashStore.setShowDeletedFolders(true);
    loadTreeWith(h, ...activeFolders(), ...markedFolders());
    h.treeStore.selectNodeKey('node-2');
    h.panel.handleNodeRestore();
    await settled();

    expect(h.trashStore.folderRestoreRefusal).toBe(FOLDER_REFUSAL);
    expect(h.trashStore.noteRestoreRefusal, "one panel does not show the other panel's sentence").toBe('');
    expect(h.showNetworkError).not.toHaveBeenCalled();
  });

  it("a failure with NO answer at all goes to the host's opener instead, with the row named", async () => {
    panelMocks.restoreNote.mockRejectedValueOnce(new Error('network down'));
    const h = makeHarness();

    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote());
    h.panel.handleNoteRestore();
    await settled();

    expect(h.trashStore.noteRestoreRefusal).toBe('');
    expect(h.showNetworkError).toHaveBeenCalledTimes(1);
    expect(h.networkMessages).toEqual(['Failed to restore note (id=note-2)']);
  });

  it('...and the same for a folder that got no answer', async () => {
    panelMocks.restoreNode.mockRejectedValueOnce(new Error('network down'));
    const h = makeHarness();

    loadTreeWith(h, ...activeFolders(), ...markedFolders());
    h.treeStore.selectNodeKey('node-2');
    h.panel.handleNodeRestore();
    await settled();

    expect(h.trashStore.folderRestoreRefusal).toBe('');
    expect(h.networkMessages).toEqual(['Failed to restore folder (id=node-2)']);
  });

  it('an answer with a body but no `detail` string is treated as no answer (the pair is not a catch-all for junk)', async () => {
    panelMocks.restoreNote.mockRejectedValueOnce(answeredWithoutDetail());
    const h = makeHarness();

    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote());
    h.panel.handleNoteRestore();
    await settled();

    expect(h.trashStore.noteRestoreRefusal).toBe('');
    expect(h.networkMessages).toEqual(['Failed to restore note (id=note-2)']);
  });

  it('a new attempt clears the previous sentence before the request goes out', async () => {
    panelMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = makeHarness();

    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote());
    h.panel.handleNoteRestore();
    await settled();
    expect(h.trashStore.noteRestoreRefusal).toBe(NOTE_REFUSAL);

    h.panel.handleNoteRestore();
    await settled();

    expect(panelMocks.restoreNote).toHaveBeenCalledTimes(2);
    expect(h.trashStore.noteRestoreRefusal).toBe('');
  });

  it('a failed re-read after an ACCEPTED restore is reported and not swallowed', async () => {
    panelMocks.listActiveNodes.mockRejectedValueOnce(new Error('no answer from the server'));
    const h = makeHarness();

    loadTreeWith(h, ...activeFolders(), ...markedFolders());
    h.treeStore.selectNodeKey('node-2');
    h.panel.handleNodeRestore();
    await settled();

    expect(panelMocks.restoreNode).toHaveBeenCalledTimes(1);
    expect(h.networkMessages).toEqual(['Failed to re-read after restoring a folder']);
    expect(logs).toContain('Error re-reading after restoring a folder: Error: no answer from the server');
  });

  it('the panel reads the SENTENCE, never the status code - which is what keeps it out of the 403 gate', () => {
    /* `src/api/permissionRefusal.ts` opens only for 403 plus the exact words "Not authorized". A restore refused
       because the folder above is still marked answers 409 with different words, and ruling (e)1 put that answer in
       the panel rather than in that gate. The panel's side of that ruling is measured here: nowhere in the file is a
       status number read. */
    expect(panelSource).not.toContain('status');
    expect(panelSource).toContain('.detail');
    // THREE reads of it: the one inside the helper that pulls it out of a caught error without naming a request
    // library, and one in each of the two restores, each guarded by the same `if (detail)` arm that decides refusal
    // against no-answer-at-all.
    expect(count(panelSource, 'const detail =')).toBe(3);
  });

  it('a failure logs what it caught (the shipped console line, both restores and both re-reads)', async () => {
    panelMocks.restoreNote.mockRejectedValueOnce(new Error('network down'));
    const h = makeHarness();

    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote());
    h.panel.handleNoteRestore();
    await settled();

    expect(logs).toContain('Error restoring note: Error: network down');
  });
});

/* ------------------------------------------------------------------ *
 * Rung D2 - THE COUNTER AFTER A REFUSAL (P5.2 row 1 pin 4, 2026-11-02, docs/P5.2-PLAN.md section 10 item 4: "a refusal
 * changes nothing, so a counter must not move either").
 *
 * THE HALF OF THIS PIN THAT WAS ALREADY SHIPPED, measured here before a row of it was written and LEFT WHERE IT IS.
 * `useTrashPanel.ts` is the only write site of this application that adopts NOTHING at all: `carriedRevision` appears
 * 0 times in it (counted below), neither restore patches a row, and a refusal `return false`s before the re-read the
 * success path runs -- which Rung D already pins as "a refused restore does NOT re-read". The counter the two restores
 * name is READ off the row each one holds (`:155` for the folder, `:182` for the note), and Rung C already pins that a
 * folder's claim is 6 and not the fallback. What Rung D adds is the SENTENCE and the failure kind; what this rung adds
 * is the NUMBER, which no row of this file said until now.
 * ------------------------------------------------------------------ */
describe('the counter a restore names, and what a refusal leaves exactly where it was', () => {
  it("a refused folder restore names the counter the tree's own row carries and leaves that row carrying it", async () => {
    panelMocks.restoreNode.mockRejectedValueOnce(refused(FOLDER_REFUSAL));
    const h = makeHarness();

    h.trashStore.setShowDeletedFolders(true);
    loadTreeWith(h, ...activeFolders(), { ...markedFolders()[0]!, revision: 6 });
    h.treeStore.selectNodeKey('node-2');

    h.panel.handleNodeRestore();
    await settled();

    expect(panelMocks.restoreNode).toHaveBeenCalledWith('node-2', 6);
    expect(h.treeStore.index['node-2']!.data.revision, 'the refusal wrote nothing, so the row still says 6').toBe(6);
  });

  it('a refused note restore names the counter the picked row carries and leaves that row carrying it', async () => {
    panelMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = makeHarness();

    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote({ revision: 9 }));

    h.panel.handleNoteRestore();
    await settled();

    expect(panelMocks.restoreNote).toHaveBeenCalledWith('note-2', 9);
    expect(h.notesStore.selected[0]!.revision, 'the row is not patched, not removed, not re-read').toBe(9);
  });

  it('a second attempt names THE SAME number on both tables: a refusal spends no counter and invents none', async () => {
    panelMocks.restoreNode.mockRejectedValue(refused(FOLDER_REFUSAL));
    panelMocks.restoreNote.mockRejectedValue(refused(NOTE_REFUSAL));
    const h = makeHarness();

    h.trashStore.setShowDeletedFolders(true);
    loadTreeWith(h, ...activeFolders(), { ...markedFolders()[0]!, revision: 6 });
    h.treeStore.selectNodeKey('node-2');
    h.panel.handleNodeRestore();
    h.panel.handleNodeRestore();

    h.treeStore.selectNodeKey('node-1');
    h.notesStore.selectRow(markedNote({ revision: 9 }));
    h.panel.handleNoteRestore();
    h.panel.handleNoteRestore();
    await settled();

    expect(panelMocks.restoreNode.mock.calls.map((call) => call[1])).toEqual([6, 6]);
    expect(panelMocks.restoreNote.mock.calls.map((call) => call[1])).toEqual([9, 9]);
  });

  it('no restore of this file adopts a counter at all, and the two claims it sends are READ off the rows it holds', () => {
    // The rule a success-half adoption would belong to lives in `../../api/revisionAdoption.ts` and is pinned there.
    // This file never calls it, on a success or on a refusal (gotcha G48).
    expect(count(panelSource, 'carriedRevision')).toBe(0);
    expect(count(panelSource, '.revision =')).toBe(0);
    expect(count(panelSource, 'treeStore.index[key]?.data?.revision ?? 0')).toBe(1);
    expect(count(panelSource, 'NoteService.restoreNote(row.id, row.revision)')).toBe(1);
  });

  it('THE NUMBER THIS FILE WOULD SEND FOR A KEY THE TREE DOES NOT HOLD IS 0, and no path reaches it', async () => {
    /* NAMED rather than quietly kept. `?? 0` is the one invented number in this file, and it is the twin of the claim
       the ruled rule forbids: a key the index lacks has no counter to name, and 0 is not one. What makes it harmless
       today is the opener -- Rung C's "a soft deleted folder the tree was never allowed to hold cannot be restored from
       the menu" pins that `handleNodeRestore` refuses a key the tree does not hold BEFORE a request exists, so no
       refusal here can ever be spent on a 0. Re-read at this stop, not inherited: that guard is what carries it, and a
       change to the guard is what would make the 0 live. */
    const h = makeHarness();

    loadTreeWith(h, ...activeFolders());
    h.treeStore.selectNodeKey('node-2');

    h.panel.handleNodeRestore();
    await settled();

    expect(panelMocks.restoreNode).not.toHaveBeenCalled();
    expect(count(panelSource, '?? 0')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * Rung E - the labels (the ruling of 2026-10-27), read out of the two functions the panels call.
 * ------------------------------------------------------------------ */

describe('the two labels (your word: "active = false it is soft deleted and that\'s it")', () => {
  it('the notes label answers a word for a soft deleted row and NOTHING for a live one', () => {
    expect(noteStateLabel(markedNote())).toBe('Deleted');
    expect(noteStateLabel(liveNote())).toBe('');
  });

  it('the flag alone decides: a whole note under a marked folder says nothing, and no second label exists', () => {
    expect(noteStateLabel(wholeNoteUnderAMarkedFolder())).toBe('');
    // `Under a deleted folder` was item 21's ruling (d)1 label, and it is gone from the code. It is named once in the
    // file - inside the header that records why it left - and nowhere in the two functions (gotcha G50: the sentence
    // that records an absence is the only place the absent thing can appear).
    const labelsBody = labelsSource.slice(labelsSource.indexOf('export function noteStateLabel'));

    /* 2026-12-18 (review row 6, the prose-pin sweep): the whole-file count of 'Under a deleted folder' (1) is OUT. Its
       only match is the header comment at `trashLabels.ts:16` that records the label's removal, so it tested wording.
       The behavior half stands on the line below it -- `count(labelsBody, 'Under a deleted folder')` answering 0 on the
       two functions -- beside the driven reads above (`noteStateLabel(wholeNoteUnderAMarkedFolder())` answering '' and
       `noteStateLabel(markedNote())` answering 'Deleted'). The header comment stands untouched; 0 behavior changed. */
    expect(count(labelsBody, 'Under a deleted folder')).toBe(0);
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B -- the owner's report "The buttons/checkboxes in the Tree node and list of
       notes are not done", his word "Do the whole thing"): the two words these two functions returned are asked from
       `src/i18n/messages.ts` now, and they are the row the history tranche wrote the day before --
       `common.state.deleted.label` ('Deleted' / 'Supprimé') -- rather than a third spelling of the same word in a third
       file (`R3`'s ruling: one word, one row). Two things are pinned and neither is softened: the ASK, twice, and the
       quoted spelling, ZERO times in the two functions. The quote this file pinned at 2 still answers 1 in the WHOLE
       file, and that one is a comment this act wrote, which is why the needle stays CODE-SHAPED -- the same handling
       this tree gives 'This folder has no saved state to read.' and 'Failed to load attachments'. */
    expect(count(labelsBody, "'Deleted'")).toBe(0); // the words are no longer spelled in the two functions
    expect(count(labelsBody, "msg('common.state.deleted.label')")).toBe(2); // the two asks, one per function
    /* 2026-12-18 (review row 6, the prose-pin sweep): the whole-file count of the quoted word 'Deleted' (1) is OUT. Its
       only match is the comment at `trashLabels.ts:23` naming the reuse, so it counted comment wording. The behavior
       half stands on the two lines above it: `count(labelsBody, "'Deleted'")` answering 0 in the two functions and
       `count(labelsBody, "msg('common.state.deleted.label')")` answering 2 -- the asks -- plus the driven
       `noteStateLabel(markedNote())` answering 'Deleted'. The comment stands untouched; 0 behavior changed. */
  });

  it('the tree label answers `Deleted` for a marked folder and `null` for every other row', () => {
    expect(folderStateLabel(markedFolders()[0])).toBe('Deleted');
    expect(folderStateLabel(activeFolders()[0])).toBe(null);
    expect(folderStateLabel(undefined)).toBe(null);
  });

  it('neither label reads a tick, a store or a folder above the row: each takes the row and nothing else', () => {
    expect(noteStateLabel.length).toBe(1);
    expect(folderStateLabel.length).toBe(1);
    expect(labelsSource).not.toContain('trashStore');
    expect(labelsSource).not.toContain('showDeleted');
    expect(count(labelsSource, 'export function')).toBe(2);
  });
});

/* ------------------------------------------------------------------ *
 * Rung F - the panel and the labels file as source text (decision D20), and who is allowed to call what.
 * ------------------------------------------------------------------ */

describe('the two files as source text, re-pointed (G48: counted with split, never new RegExp)', () => {
  it('both measured against the 250-line non-test budget, MEASURED (269 - 19 OVER - / 37)', () => {
    /* RE-POINTED from the four numbers this file used to carry (71 / 205 / 139 / 183 - the opening half, the panel,
       the column builders and the dialog), three of which name files that no longer exist. The panel grew from 205
       to 241 lines by taking over what the dialog and `useTrash.ts` used to own (the two feeds, the two
       guarded menu openers) and shrank again by 8 when the three names no host asks for left its return block on
       2026-10-27. RE-POINTED AGAIN 2026-10-28, ask 29: 241 -> 240, one line, and it is a SHED rather than a move -
       `isDeletedFolder` no longer spells the flag itself, it calls `folderRowIsDeleted` in `./deletedSelection.ts`
       (D26 rule 2: one account of what a deleted row is, now read by this file's guard AND by the `Node` group's
       grey-outs), which turned a three-line body into one. RE-POINTED A THIRD TIME 2026-10-28, ask 18: 240 -> 243,
       three lines of COMMENT and nothing else - the header sentence about this query and the sentence about where a
       refused restore reaches the user were re-pointed to what ships now (marked rows only; a dialog, not a caption
       line). RE-POINTED A FOURTH TIME on the same evening, ask 19: 243 -> 244, one line, and this one is a real change
       - the filter `!row.active && row.parentNotenodeId === key` became `row.parentNotenodeId === key`, the flag term
       going because the query cannot answer a row it would have thrown away. */
    /* RE-POINTED A SEVENTH TIME on the same day (`R8.3` GROUP E -- the owner's word naming the last whole group of this
       row's string job, and the one recommendation he accepted): 269 -> 278, NINE lines and every one of them this act's
       -- the ONE `msg` import plus the EIGHT comment lines of the header paragraph that names the move and pins out loud
       that NO STATE joined this file. No behaviour moved: the two catch blocks now ASK two dictionary rows instead of
       spelling two sentences, and every `NodeService.*` / `NoteService.*` count above still answers as it did. THE PANEL
       IS NOW 28 LINES OVER the 250 D20 measures against -- the number is written as a number, nothing shed, nothing
       split, in the same posture as the 19 above it and the six other files this tree carries over 250. */
    /* RE-POINTED A EIGHTH TIME 2026-11-07 (`R8.3`, the twelve sentences census #4 read -- the owner's word "Finish all 
       the sentences remaining"): 278 -> 282, `git diff --numstat` 6 / 2. The FOUR lines net are the two catch halves 
       asking `dialog.networkError.restoreFolderFailedPrefix.copy` / `.restoreNoteFailedPrefix.copy` where they used to 
       spell the sentences, the two comment lines naming those rows, and one line shed by prettier's join. No behaviour 
       moved and NO STATE joined this file: the two `NodeService.*` / `NoteService.*` counts above still answer as they 
       did, and the refusal half is still the BACKEND's sentence (STAGE E), keyed nowhere. */
    /* THE OLD PIN (282) STANDS IN THE COMMITTED TEXT ABOVE AS THE RECORD; the live assertion follows. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): 282 -> 280 -- two debug
       console.log lines left `useTrashPanel.ts` and the dated line naming the act; prettier joined one blank
       line left at a removal site; 0 behavior moved beyond the printing, and the file stands 30 OVER the 250
       aim where the committed text above names it over. */
    expect(lineCount(panelSource)).toBe(EXPECTED_LINES['features/trash/useTrashPanel.ts']);
    /* RE-POINTED A SEVENTH TIME 2026-11-07 (`R8.3` GROUP B): 33 -> 37, four lines and every one of them this act's -- the
       `msg` import and the three comment lines that name the REUSE instead of spelling the word a second time. No
       behaviour moved: `active` is still the only thing either function looks at, and the file sits far inside the 250
       D20 measures against. THE PANEL DID NOT MOVE: `useTrashPanel.ts` is touched by no part of this act, so its 269 and
       its 19-over stand exactly as the committed text above them writes them. */
    expect(lineCount(labelsSource)).toBe(EXPECTED_LINES['features/trash/trashLabels.ts']);
    /* RE-POINTED A FIFTH TIME 2026-10-29 (P5.10): 244 -> 261, and the 17 lines are this piece's own - both folder walks
       read page by page through `collectAllPages` in `../../api/paging.ts`, the whole-application trash answer read to
       its end before this folder's deleted rows can be counted, the page argument on the notes list, and the window
       arithmetic that moved out to `./notesWindow.ts` (65 lines, inside the budget on its own). THE PANEL IS 11 LINES
       OVER the 250 D20 measures against; the number is written as a number, it was put to you on 2026-10-29 together
       with the six other files this piece left over 250, and the answer was "Ok all" - the measurements stand, nothing
       shed, nothing split.
       RE-POINTED A SIXTH TIME at P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5): 261 -> 269, 8 lines and all of
       them this piece's - both restores now name the counter the row they restore carries, the folder claim read off
       `treeStore.index[key]?.data?.revision` and the note claim off `row.revision`, and the header sentence that says
       why a claim read off a row can only ever REFUSE and never overwrite. THE PANEL IS NOW 19 LINES OVER; the number
       is written as a number, nothing shed and nothing split, and it was put to you with the two line-count pins of
       this piece on 2026-10-29/30 and accepted on your word "Go do it" - the same ruling as the seven files of P5.10,
       and it is NOT covered by your permission 2_8, which named `useMarkdownEditor.ts` alone. */
    /* RE-POINTED A SEVENTH TIME 2026-11-07 (`R8.3` GROUP E): 19 -> 28, the same nine lines as the pin above, read the
       other way. THE MEASUREMENT STANDS AND NOTHING WAS SHED: `scripts/gate.sh` NAMES this file among the non-test files
       over 250 lines, naming is not failing, and the split this panel owes its own header names is the owner's act. */
    /* RE-POINTED A EIGHTH TIME 2026-11-07 (`R8.3`, the twelve sentences census #4 read): 28 -> 32, the same four lines as 
       the pin above, read the other way. THE MEASUREMENT STANDS AND NOTHING WAS SHED: `scripts/gate.sh` NAMES this file 
       among the non-test files over 250 lines, naming is not failing, and the split this panel owes its own header names 
       is the owner's act. */
    // RE-POINTED with the panel pin above, 2026-12-19 (REMAINS row 3 item 3, console strip): 32 -> 30.
    // 30 OVER the 250 aim; the rule now reads the census value.
    expect(EXPECTED_LINES['features/trash/useTrashPanel.ts']).toBeGreaterThan(250);
  });

  it('no file of this feature imports axios or the shared client: every request goes through the two endpoint modules', () => {
    // 2026-10-30, item 27: the re-read file joins the sweep. It issues no request of its own - it asks the panel's two
    // reads - so it imports no endpoint module either, and the claim is the same one the panel and the labels file hold.
    for (const source of [panelSource, labelsSource, reReadSource]) {
      expect(source, 'axios import').not.toContain(AXIOS_IMPORT_TEXT);
      expect(source, 'axios from').not.toContain(AXIOS_FROM);
      expect(source, 'client import').not.toContain(CLIENT_IMPORT_TEXT);
    }

    expect(panelSource).toContain("from '../../api/endpoints/noteService'");
    expect(panelSource).toContain("from '../../api/endpoints/nodeService'");
    expect(reReadSource).not.toContain("from '../../api/endpoints/");
    // It reaches no wiring file at all: the two hosts call IT, never the other way round.
    expect(count(panelSource, "from '../browse/")).toBe(0);
  });

  it('the panel declares NO state: no ref, no computed, no watcher, no lifecycle hook, no Notify', () => {
    // Counted on the BODY only (G50): the header names these very words to explain why none of them is there.
    expect(count(panelBody, '= ref(')).toBe(0);
    expect(count(panelBody, 'ref<')).toBe(0);
    expect(count(panelBody, 'computed(')).toBe(0);
    expect(count(panelBody, 'watch(')).toBe(0);
    expect(count(panelBody, 'onMounted(')).toBe(0);
    expect(count(panelBody, 'onUnmounted(')).toBe(0);
    expect(count(panelBody, 'Notify')).toBe(0);
    // ...and it owns no list either: every row on screen came from an address, and no local splice or push exists.
    expect(count(panelBody, '.splice(')).toBe(0);
    expect(count(panelBody, '.push(')).toBe(0);
  });

  it('it reaches the two stores its actions belong to, once each, the way `../ui/useMenu.ts` reaches the session', () => {
    expect(count(panelBody, 'useTreeStore()')).toBe(1);
    expect(count(panelBody, 'useTrashStore()')).toBe(1);
    expect(count(panelBody, 'treeOps')).toBe(0);
    expect(count(panelBody, 'buildTree(')).toBe(0);
  });

  it('the note narrowing is ONE filter, and the tree hands both walks (both numbers re-pointed)', () => {
    /* The old pair of pins read `.filter(` 0 and `listActiveNodes` 0 in this file, which was true while the dialog
       owned its own two trash lists and the tree wiring asked for the active walk alone. "you retrieves all and you
     just show or hide" moved both feeds here, so: ONE `listActiveNodes` call (the tree's own walk, asked every time)
       and ONE `.filter(` (the per-node narrowing of `GET /notes/inactive`, the cost the plan names in the open item
       about moving that narrowing into `backend/`). */
    /* Call-shaped needles (G50): the panel's own doc comment names `getNotesByParent` and `listTrashNotes` in words
       while explaining what each half answers, so a bare name would count the quotation as well as the call. */
    expect(count(panelBody, 'NodeService.listActiveNodes(')).toBe(1);
    expect(count(panelBody, 'NodeService.listTrashNodes(')).toBe(1);
    expect(count(panelBody, 'NoteService.getNotesByParent(')).toBe(1);
    expect(count(panelBody, 'NoteService.listTrashNotes(')).toBe(1);
    expect(count(panelBody, 'NodeService.restoreNode(')).toBe(1);
    expect(count(panelBody, 'NoteService.restoreNote(')).toBe(1);
    expect(count(panelBody, '.filter(')).toBe(1);
  });

  it('the panel hands out FOUR names and keeps the three no host asks for to itself', () => {
    const returned = panelSource.slice(panelSource.indexOf('\n  return { folderRecords'));

    expect(count(returned, 'folderRecords,')).toBe(1);
    expect(count(returned, 'noteRows,')).toBe(1);
    expect(count(returned, 'handleNodeRestore,')).toBe(1);
    expect(count(returned, 'handleNoteRestore }')).toBe(1);
    // The three that left are still DECLARED here and called from inside it - by the two menu openers - and handed
    // out nowhere.
    for (const name of ['restoreFolderAndReload', 'restoreNoteAndReload']) {
      expect(count(panelBody, `const ${name} =`), name).toBe(1);
      expect(count(panelBody, `void ${name}(`), name).toBe(1);
    }

    expect(count(panelBody, 'const isDeletedFolder =')).toBe(1);
    expect(count(panelBody, '!isDeletedFolder(key))')).toBe(1); // its only caller: the `Node` menu guard
  });

  it('the host interface is the two names both hosts already have, and it is spelled once', () => {
    const depsBody = panelSource.slice(
      panelSource.indexOf('export interface TrashPanelDeps {'),
      panelSource.indexOf('\n}', panelSource.indexOf('export interface TrashPanelDeps {')),
    );
    const deps = [...depsBody.matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]!);

    expect(deps).toEqual(['notesStore', 'showNetworkError']);
  });

  it('the three hosts ask exactly what they destructure, and none reaches a private name', () => {
    /* RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 27, your word "b is the maintanable way to do it"): the panel
       gained a THIRD host, `./useReReadAfterMarking.ts`, which asks the two READS and nothing else - the same two
       `../browse/useBrowseTreeWiring.ts` already asks. A third caller is a third use of one set of functions, not a
       second owner of a name (the rule this folder already lives by), and the rung grows to cover it rather than being
       left to mean two of three. */
    expect(treeWiringSource).toContain('const { folderRecords, noteRows } = useTrashPanel({');
    expect(rowWiringSource).toContain('const { handleNodeRestore, handleNoteRestore } = useTrashPanel({');
    expect(reReadSource).toContain('const { folderRecords, noteRows } = useTrashPanel({');
    for (const source of [treeWiringSource, rowWiringSource, reReadSource]) {
      expect(count(source, 'useTrashPanel(')).toBe(1);
      for (const name of ['isDeletedFolder', 'restoreFolderAndReload', 'restoreNoteAndReload']) {
        expect(count(source, name), name).toBe(0);
      }
    }
  });

  it('the four addresses the panel asks are owned by the two endpoint modules', () => {
    const literals = (source: string) => [...source.matchAll(/`[^`]*\$\{[^`]*`|'\/[^']*'/g)].map((m) => m[0]!);

    expect(literals(noteServiceSource)).toContain("'/notes/inactive'");
    expect(literals(noteServiceSource)).toContain('`/notes/${noteId}/restore`');
    expect(literals(nodeServiceSource)).toContain("'/notenodes/inactive'");
    expect(literals(nodeServiceSource)).toContain('`/notenodes/${nodeId}/restore`');
    // The two feeds the tree and the notes table already had did not move either.
    expect(literals(nodeServiceSource)).toContain("'/notenodes/active'");
    expect(literals(noteServiceSource)).toContain('`/notes/parent/${parentId}`');
  });

  it('nothing in this feature builds a table or a dialog: no column array, no component import, no opener file', () => {
    for (const source of [panelSource, labelsSource]) {
      expect(count(source, 'QTable')).toBe(0);
      expect(count(source, 'QTableColumn')).toBe(0);
      expect(count(source, 'buildNoteTrashColumns')).toBe(0);
      expect(count(source, 'buildFolderTrashColumns')).toBe(0);
      // A dialog this file cannot open, in the four shapes it would have to take: the word `Dialog` itself appears in
      // this file four times (twice in the body), always inside the comments naming the two dialogs a failure does
      // NOT land in - `NetworkErrorDialog.vue` and `NotAuthorizedDialog.vue` - which is why the needles below are
      // declaration-shaped and the counts they answer are 0 (gotcha G50).
      expect(count(source, 'Dialog =')).toBe(0);
      expect(count(source, 'Dialog(')).toBe(0);
      expect(count(source, 'visible')).toBe(0);
      expect(count(source, 'v-model')).toBe(0);
    }
    // The columns file the labels came out of is named twice in the labels file, both times in the header that says
    // where they came from, and not at all in the panel.
    /* 2026-12-18 (review row 6, the prose-pin sweep): the two whole-file counts in the labels file are OUT -- 'Columns'
       at 2 and 'trashColumns' at 1. Every match sits in that file's header comment (`trashLabels.ts:7-8`), so the two
       numbers counted how often a comment names another file -- 0 runtime meaning. The claim that carries weight is the
       line that stays: `count(panelSource, 'trashColumns')` answering 0, with `buildNoteTrashColumns` and
       `buildFolderTrashColumns` answering 0 for both files in the loop above. The header comment stands untouched; 0
       behavior changed. */
    expect(count(panelSource, 'trashColumns')).toBe(0);
    // The three files the dialog era needed are gone from the feature folder, and this file is the one that replaced
    // the opening half: the opener names now live in the panel, which is why this test is named for the panel.
    expect(count(panelBody, 'handleNodeTrash')).toBe(0);
    expect(count(panelBody, 'handleNoteTrash')).toBe(0);
  });

  it('GROUP E of `R8.3` moved here (2026-11-07): the two re-read sentences are DICTIONARY ROWS, asked 2 each and spelled 0', () => {
    /* A count over source text (G48: `split`, never a constructed RegExp), the proof `src/i18n/messages.test.ts` uses for
       every move of this row. The four sentences are the four rows `trash.reread.folderRestore.copy` /
       `trash.reread.noteRestore.copy` (this panel) and `trash.reread.folderDelete.copy` / `trash.reread.noteDelete.copy`
       (the marking half, in `./useReReadAfterMarking.ts`), each asked AT THE CATCH that shows it -- a literal in a catch
       is a word fixed at import time, so a language press could not move it. THE RULE EACH FILE OWNS IS UNCHANGED: a
       re-read that fails is REPORTED and not swallowed, and it is named as a re-read and never as a failed delete. THE
       `console.error` LINES STAY ENGLISH ON PURPOSE, and that is pinned rather than left to be guessed at: they are what
       a developer reads in a console, not what a user sees on a screen -- the census's own rule reads them the same way
       (it counts 1 developer-only literal in this feature today). */
    for (const [source, name] of [
      [panelSource, 'panel'],
      [reReadSource, 're-read'],
    ] as const) {
      expect(count(source, "msg('trash.reread."), `${name}: the asks`).toBe(2);
      expect(count(source, "import { msg } from '../../i18n/messages';"), `${name}: the import`).toBe(1);
    }
    for (const old of [
      "showNetworkError('Failed to re-read after restoring a folder')",
      "showNetworkError('Failed to re-read after restoring a note')",
      "showNetworkError('Failed to re-read after deleting a folder')",
      "showNetworkError('Failed to re-read after deleting a note')",
    ]) {
      const inBoth = count(panelSource, old) + count(reReadSource, old);
      expect(inBoth, old).toBe(0);
    }
    // The four sentences still stand in these two files, but ONLY inside committed comments that name them (G50): the
    // paragraph above `useReReadAfterMarking.ts`'s `reReadAfterFolderMarking` quotes one word for word, and committed
    // text is not rewritten by this act. The CALL shape is what proves the code stopped spelling them.
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of 'Failed to re-read after deleting a folder' in
       `useReReadAfterMarking.ts` (1) is OUT. Its only match is the header comment at `useReReadAfterMarking.ts:41` that
       quotes the old copy, so it tested wording. The code side is pinned by the loop above this block -- the four
       `showNetworkError(...)` spellings answering 0 across both files -- and by the two asks per file
       (`count(source, "msg('trash.reread.")` at 2). The line that follows, counting the panel at 0, stays. The header
       comment stands untouched; 0 behavior changed. */
    expect(
      count(panelSource, 'Failed to re-read after restoring'),
      'the panel names neither sentence even in comment',
    ).toBe(0);
  });
});
