import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { ref } from 'vue';

import { useNoteNewAndDeleteDialogs, type NoteNewAndDeleteDeps } from './useNoteNewAndDeleteDialogs';
import type { NoteEditorPort } from './noteEditorPort';
import { useNotesStore } from '../../stores/notesStore';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import { noteStateLabel } from '../trash/trashLabels';
import { noteSelectionClearedSentence } from '../trash/clearedSelection';
import { MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import dialogSource from './useNoteNewAndDeleteDialogs?raw';
import confirmHandlersSource from './useNoteConfirmHandlers?raw';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';

/*
 * P4.5b — why this file exists, and what moved into it.
 *
 * The New note dialog and the Delete note dialog — their visibility refs, the new-note text input and their six
 * handlers — left `useNoteDialogs.ts` for `./useNoteNewAndDeleteDialogs.ts` when that file reached 393 lines,
 * past the D20 <= 250 budget for a non-test source file, and **D23** answered the question with SPLIT (the same
 * answer **D22** gave for `treeOps.ts`, executed as `P4.4d`). The two `describe` blocks below are `P4.5`'s
 * tests, verbatim: the same `it` names, the same assertions, the same fixtures, the same macrotask `settle()`.
 * What changed is which composable they drive — this half directly, instead of the whole note area — and which
 * harness machinery is spelled here: this half is the one that never takes the guard, so the guard spy and the
 * node-lookup record belong to the Rename / Move half (`./useNoteRenameAndMoveDialogs.test.ts`).
 *
 * Why a test at all: a move like that is invisible to every gate. Typecheck, lint, build, format:check and the
 * backend capture pair all stay green while a dialog stops opening, creates the wrong payload, or leaves a row
 * behind. So the DECISIONS the handlers make are pinned here as data, driven through the real `treeStore` and
 * the real `notesStore` — the two stores `P4.4` put the state in — with only the request and the editor faked.
 *
 * One thing is deliberately NOT tested as if it were fixed: `confirmNewNote`'s "no node selected" path still
 * leaves its dialog OPEN (`alert` + `return`, before the `then/catch` that closes it). That is the shipped
 * behaviour of `Browse.vue`'s handler, reproduced on purpose — `P4` is behaviour-preserving
 * (docs/P4-PLAN.md §C). The Move path's deviation (a note check with no editor check) is pinned in the other
 * half's file.
 *
 * **THAT SENTENCE IS OLDER THAN THIS FILE'S ANSWER FOR THAT PATH, and it is left where it was written because it is
 * true of the commit that wrote it** (2026-11-02, P5.1 row 5's frontend half, docs/P5.1-PLAN.md section 21 item 2): the
 * path is now a refusal BEFORE the request - one alert, no post, dialog closed - and the row that walks it is named as a
 * re-point where it stands, twice over: P5.14 commit 4 made it a parentless POST the backend filed on the root, and
 * row 5 closed that half. The OPEN-dialog quirk below it is unchanged for the empty-title path.
 *
 * The rung (gotcha **G46**): a unit test that composes the real stores and the real expressions. The request
 * itself is proven by `src/api/client.test.ts`, which composes the three new `NoteService` URIs; `vi.mock`
 * stands in for it here so this file never pulls axios into a test outside `src/api` (gotcha **G36**).
 *
 * **2026-10-27, WHAT THE DELETE HALF NOW PINS: the two answers a marking-delete gets from the notes tick.**
 * `confirmDeleteNote` had one - `notesStore.removeRow` - and it is right only for an unticked table; while
 * `src/components/NotesPanel.vue`'s "Show deleted" is on, that node's soft deleted rows ARE the table, so splicing hid
 * the row the delete had just marked (your word: "if 'Show deleted' is selected and you delete a note or a node, it is
 * not shown while it should be shown"). The harness can now raise that tick through its owner,
 * `src/stores/trashStore.ts`, and the new `it`s under "the Delete note dialog" hold both sides plus the fact that the
 * request is the same on both. Every existing `it` still walks the shipped side: `makeHarness` writes the tick off
 * unless `showDeletedNotes` names it, through the store's own action.
 *
 * **2026-10-30, WHAT THE TICKED SIDE NOW PINS: the re-read docs/P5-PLAN.md section 2 item 27 rules.** A note delete is a
 * write on the row (`NoteRepository.markNoteInactive` reads `SET active = FALSE, revision = :next`), and the tick kept
 * that row on the table carrying the counter it had BEFORE the delete - which is the number `../trash/useTrashPanel.ts`
 * then handed to the user's own `Restore`, so the app refused its own write with a 409. What ships is the ruled fix,
 * option (b): the handler asks the table's rows again through `../trash/useReReadAfterMarking.ts`, and the counter the
 * ANSWER names is the one the row carries. That is why the stubs below are now a small stand for the notes TABLE rather
 * than four flat answers: a delete marks a row and raises its counter there, and every list read answers a COPY of what
 * that table holds now, never the objects the client is holding. The copy is the point - it is what makes "the row on
 * screen carries the number the answer named" a claim a test can tell apart from "the handler patched the number itself",
 * which is the answer your ruling rejected.
 */

/* ------------------------------------------------------------------ *
 * THE HALF, read as TWO files (P6 row 5, ASK 24 ruled "(b)", 2026-11-03).
 * ------------------------------------------------------------------ */

/* RE-POINTED 2026-11-03 (docs/P6-PLAN.md section 19 - P6 row 5's over-250 frontend row, the SECOND of the two tall
   files this row named): this half's two CONFIRM handlers moved OUT - `confirmNewNote` (124 lines, the pick read, the
   two ruled refusals, the body a create posts, the request, the row built off the answer and both failure halves) and
   `confirmDeleteNote` (50 lines, the delete request, the tick's row-write fork, the re-read, the reset and the catch)
   - into ./useNoteConfirmHandlers.ts, sliced BY LINE RANGE (190..313 and 342..391 of the old file) and written
   VERBATIM: 174 lines out, 174 lines in, checked line by line against `git show HEAD`, 124 of 124 and 50 of 50
   IDENTICAL, nothing reworded. What stays in the half is the dialog state and the routes that only move a ref. So a
   claim that used to be counted "in this file" is counted ACROSS the two files that now hold the half - and NONE of
   the counts below moved. Measured per file on this tree with the same `split` rung (G48), half / handlers:
   `onNewNoteParentSelect` 2 / 0, `newNoteParentKey.value =` 3 / 0, `noteCreateBlocked(` 1 / 0,
   `treeStore.selectedNode` 1 / 0 - the four that stayed; `folderRowIsDeleted(` 0 / 1 and `treeStore.index[` 0 / 1 -
   the two that travelled with the confirm; `.data.active` 0 / 0 and `active === false` 0 / 0 - the no-second-spelling
   negatives, which hold in BOTH files now. Counting the pair is the STRONGER form of the same claim: a second account
   could now appear in either file, and the sum still answers one. */
const halfPair = [dialogSource, confirmHandlersSource];
const occurrencesOf = (needle: string) =>
  halfPair.reduce((total, source) => total + source.split(needle).length - 1, 0);

/* ------------------------------------------------------------------ *
 * The request, stubbed (never axios — see the header).
 * ------------------------------------------------------------------ */

const noteServiceMock = vi.hoisted(() => ({
  createNote: vi.fn(),
  renameNote: vi.fn(),
  moveNote: vi.fn(),
  deleteNote: vi.fn(),
  // The two reads the re-read makes (item 27). `noteRows()` in `../trash/useTrashPanel.ts` is their only reader here.
  getNotesByParent: vi.fn(),
  listTrashNotes: vi.fn(),
}));

const nodeServiceMock = vi.hoisted(() => ({
  listActiveNodes: vi.fn(),
  listTrashNodes: vi.fn(),
}));

vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));

/* The re-read reaches the table through `../trash/useTrashPanel.ts`, which imports BOTH endpoint modules, so the folder
   walks are faked here too - otherwise a live one enters a test outside `src/api` (gotcha G36). They are never asked:
   the note side's re-read is the notes half alone, and `nodeServiceMock` being asked nothing is pinned below. */
vi.mock('../../api/endpoints/nodeService', () => ({ NodeService: nodeServiceMock }));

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
 * Fixtures.
 * ------------------------------------------------------------------ */

const nodeRecords = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
];

/**
 * THE FOLDER THE DELETE MARKED, added 2026-11-02 for P5.1 row 5's frontend half (docs/P5.1-PLAN.md section 21 item 2).
 * It is handed in through `makeHarness`'s `extraFolders` rather than written into `nodeRecords()` above, because every
 * existing harness of this file walks the two-folder tree and two of its rows count the index literally
 * (`Object.keys(h.treeStore.index)`); a fixture every harness shares would re-write those pins for a reason that has
 * nothing to do with what they hold. `active: false` is the whole of what makes it what it is - the ruling of 2026-10-27,
 * read once through `../trash/deletedSelection.ts`'s `folderRowIsDeleted`.
 */
const markedFolder = (): NoteNode => ({
  id: 'marked-1',
  name: 'Old draft',
  parentId: 'root-1',
  createDate: null,
  active: false,
  revision: 3,
});

const note = (id: string, overrides: Partial<Note> = {}): Note => ({
  id,
  title: `Note ${id}`,
  content: `stored content of ${id}`,
  parentNotenodeId: 'root-1',
  createDate: '2026-10-18T00:00:00.000Z',
  active: true,
  revision: 0,
  ...overrides,
});

/** The note that is on screen in the editor. `openNote()` answers this one — a FRESH object per harness,
 *  because `patchRow` mutates the row in place (that is the D-2 / P4.fix-1 reliance) and a shared fixture
 *  would leak one test's patch into the next. */
const openNoteFixture = () => note('n-1');

/** Every `alert()` the moved handlers raise is recorded here instead of reaching a console the harness has
 *  none of (`vitest.config.ts` runs in a `node` environment, where `alert` does not exist at all). */
let alertsRecorded: string[] = [];

/* The stand for the notes TABLE, item 27: the rows the SERVER holds, as opposed to the rows `notesStore` holds. It is
   written by `makeHarness` from the very rows that harness puts on the table, and the two list stubs below answer a COPY
   of it - so a counter this table raises can only reach the client through a read, never through a patch. */
let serverTable: Note[] = [];

/* ------------------------------------------------------------------ *
 * The fake editor port + the fake guard, and the real stores.
 * ------------------------------------------------------------------ */

interface EditorSpy {
  port: NoteEditorPort;
  /** What the port answers from `openNote()` — stands for `vditorInstance !== null` in the four-part check. */
  setLive(live: boolean): void;
  /** Records of `writeContent(content)` — the `setValue` + re-read pair. */
  written: string[];
  loaded: string[];
}

const makeEditor = (current: Note): EditorSpy => {
  const currentNote = ref<Note | null>(current);
  const contentBaseline = ref('live editor text');
  const written: string[] = [];
  const loaded: string[] = [];
  let live = true;

  const port: NoteEditorPort = {
    currentNote,
    contentBaseline,
    openNote: () => (live ? currentNote.value : null),
    writeContent: (content) => {
      written.push(content);
      contentBaseline.value = content;
    },
    loadRowContent: (row) => {
      loaded.push(row.id ?? '');
      currentNote.value = row;
      contentBaseline.value = row.content;
    },
  };

  return {
    port,
    written,
    loaded,
    setLive: (value: boolean) => {
      live = value;
    },
  };
};

/**
 * A guard recorded, not reproduced: it logs what was asked to be guarded, then either runs it, refuses it
 * (Cancel — with the `onDiscardRejected` hook fired the way the real guard fires it) or leaves it pending,
 * which is how a test inspects "the action exists but has not run yet".

/* ------------------------------------------------------------------ *
 * The wiring under test.
 * ------------------------------------------------------------------ */

interface Harness {
  dialogs: ReturnType<typeof useNoteNewAndDeleteDialogs>;
  editor: EditorSpy;
  treeStore: ReturnType<typeof useTreeStore>;
  notesStore: ReturnType<typeof useNotesStore>;
  /** The notes tick's one owner, handed back so a test can read the flag the handler read instead of assuming it. */
  trash: ReturnType<typeof useTrashStore>;
  networkErrors: string[];
  alerts: string[];
  /** Drain the `.then/.catch` chain the moved handlers build but do not return: `confirmNewNote` is NOT
   *  `async` — it chains on the request promise and hands back `undefined`, so awaiting the call does NOT await
   *  the response. `confirmDeleteNote` is `async` and does not need it — that difference is the shipped shape,
   *  not a test artifact. (`confirmNoteRename` and `confirmMoveNote` are the same non-`async` pair, and they
   *  live in the Rename / Move half.) */
  settle: () => Promise<void>;
}

const makeHarness = (
  options: {
    selectNode?: string | null;
    rows?: Note[];
    currentNote?: Note;
    showDeletedNotes?: boolean;
    /** Extra folder records this harness adds to the two the file has always had - the one way to walk a marked
     *  folder, or no folder at all, without moving the fixtures every other harness of this file stands on. */
    extraFolders?: NoteNode[];
  } = {},
): Harness => {
  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  const trash = useTrashStore();

  // Raised through the store that owns it (`NotesPanel.vue`'s own write path), and written on EVERY harness - the off
  // spelling is an action too - because two harnesses of one test share one pinia and one trash store.
  trash.setShowDeletedNotes(options.showDeletedNotes === true);

  treeStore.loadTree([...nodeRecords(), ...(options.extraFolders ?? [])]);

  if (options.selectNode !== undefined) {
    treeStore.selectNodeKey(options.selectNode);
  } else {
    treeStore.selectNodeKey('root-1');
  }

  const current = options.currentNote ?? openNoteFixture();
  const rows = options.rows ?? [current, note('n-2')];

  notesStore.applyLoadedNotes(rows);

  // The server's copy of the same starting state - a separate object per row, because that is what a client copy is.
  serverTable = rows.map((row) => ({ ...row }));

  const editor = makeEditor(current);
  const networkErrors: string[] = [];

  // `NoteNewAndDeleteDeps` spelled out, because it is a claim in its own right: this half takes no `guard` and
  // no `findAndSelectNode`, and a harness that handed it either would be inventing a dep no handler reads. The
  // guard and the node-lookup record belong to the Rename / Move half's harness.
  const deps: NoteNewAndDeleteDeps = {
    treeStore,
    notesStore,
    editor: editor.port,
    showNetworkError: (message) => {
      networkErrors.push(message);
    },
  };

  const dialogs = useNoteNewAndDeleteDialogs(deps);

  return {
    dialogs,
    editor,
    treeStore,
    notesStore,
    trash,
    networkErrors,
    alerts: alertsRecorded,
    settle: () => new Promise((resolve) => setTimeout(resolve, 0)),
  };
};

beforeEach(() => {
  setActivePinia(createPinia());

  alertsRecorded = [];
  vi.stubGlobal('alert', (message: string) => {
    alertsRecorded.push(message);
  });

  noteServiceMock.createNote.mockReset();
  noteServiceMock.renameNote.mockReset();
  noteServiceMock.moveNote.mockReset();
  noteServiceMock.deleteNote.mockReset();
  noteServiceMock.getNotesByParent.mockReset();
  noteServiceMock.listTrashNotes.mockReset();
  nodeServiceMock.listActiveNodes.mockReset();
  nodeServiceMock.listTrashNodes.mockReset();

  // The moved handlers log the way `Browse.vue` did; silence it so the run output stays readable. Tests that
  // assert a diagnostic re-spy the same method.
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});

  // defaults: every write answers with the row it was given, and `createNote` answers the id + the stored body
  // the BACKEND would have produced, so "what the dialog posts" and "what the editor is re-loaded with" stay
  // two different values a test can tell apart.
  noteServiceMock.createNote.mockImplementation(async (payload: Note) => ({
    ...payload,
    id: 'created-1',
    content: 'body as stored by the backend',
  }));
  noteServiceMock.renameNote.mockImplementation(async () => ({ ok: true }));
  noteServiceMock.moveNote.mockImplementation(async () => ({ ok: true }));
  /* The table stand, item 27. A delete is a WRITE on the row it marks - `NoteRepository.markNoteInactive` reads
     `SET active = FALSE, revision = :next` - so the stand marks the row AND raises its counter. The two reads then answer
     a COPY of what the stand holds at the moment they are asked: `GET /notes/parent/{id}` answers one folder's live rows
     and `GET /notes/inactive` answers every marked row of the whole application, which is why the panel narrows that one
     to a folder and this stand does not. The folder walks are answered empty: the note side never asks them, and the
     test below pins that it does not. */
  noteServiceMock.deleteNote.mockImplementation(async (id: string) => {
    const row = serverTable.find((candidate) => candidate.id === id);

    if (row) {
      row.active = false;
      row.revision += 1;
    }

    return { ok: true };
  });
  noteServiceMock.getNotesByParent.mockImplementation(async (parentId: string, page = 0, size = TABLE_PAGE_SIZE) =>
    singlePage(
      serverTable.filter((row) => row.parentNotenodeId === parentId && row.active).map((row) => ({ ...row })),
      page,
      size,
    ),
  );
  noteServiceMock.listTrashNotes.mockImplementation(async (page = 0, size = MAX_PAGE_SIZE) =>
    singlePage(
      serverTable.filter((row) => !row.active).map((row) => ({ ...row })),
      page,
      size,
    ),
  );
  nodeServiceMock.listActiveNodes.mockImplementation(async () => singlePage<NoteNode>([]));
  nodeServiceMock.listTrashNodes.mockImplementation(async () => singlePage<NoteNode>([]));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/* ------------------------------------------------------------------ *
 * New note
 * ------------------------------------------------------------------ */

describe('the New note dialog', () => {
  it('an empty title alerts and closes the dialog', async () => {
    const h = makeHarness();

    await h.dialogs.confirmNewNote('');
    await h.settle();

    expect(h.alerts).toEqual(['The title cannot be empty!']);
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.createNote).not.toHaveBeenCalled();
  });

  /**
   * RE-POINTED a SECOND TIME at P5.1 row 5's frontend half (2026-11-02, docs/P5.1-PLAN.md section 21 item 2, the owner's
   * words "Notes should always have a folder" and then "Fix the data, and check the schema to enforce that, and also we
   * need to update the backend and the frontend to prevent it. So everything is aligned"). Named as a reversal, not quietly
   * re-pointed.
   *
   * It read 'posts ONE note with no parent key when nothing is selected, and closes - the backend files it on the root' and,
   * before P5.14 commit 4, 'requires a selected node, and its dialog stays OPEN when there is none - the shipped quirk, pinned
   * not fixed'. What is pinned now is the third answer: the browser REFUSES the create before it sends anything, because it
   * has no folder to name and naming one is not its rule to own. `NoteService#fileParentlessOnRoot` on the backend is
   * unchanged and stays the only place that says WHICH folder a parentless note would land on - the SPA never asks that
   * question, because asking it here would be a second copy of a rule the service owns (D26 rule 2), and a SPA that guesses
   * a root can guess the wrong one when an account owns two.
   *
   * The consequence, stated plainly rather than smoothed: the shipped convenience of pressing `New note` (or `Alt+N`) with
   * nothing picked and getting a note on your root is GONE. What replaces it is one sentence that says what to do - pick a
   * folder, or make one - and no request, so nothing is written and no counter is spent. The other half of the same ruling
   * keeps that path open from the other side: `New node` with nothing picked still makes a ROOT
   * (`../node/useNewNodeDialog.test.ts` pins it, on an EMPTY tree on purpose), so an account with nothing in its sidebar is
   * not stranded by this refusal.
   */
  it('refuses a create with no folder picked: no request at all, one alert that says what to do, dialog closed', async () => {
    const h = makeHarness({ selectNode: null });

    // Opened first, because that is how the walk reaches it (New from the menu, or Alt+N).
    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('At The Root');
    await h.settle();

    expect(h.alerts).toEqual(['Please select the folder this note should live in !']);
    expect(noteServiceMock.createNote).not.toHaveBeenCalled();
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
    // and nothing lands in the table either: a refusal writes no row
    expect(h.notesStore.rows.map((row) => row.title)).toEqual(['Note n-1', 'Note n-2']);
  });

  /** THE PICKER HALF OF THE SAME RULING (section 21 item 2: "the folder pickers must stop offering a foreign or marked
   *  parent"). A folder the delete marked IS selectable - your word of 2026-10-27, "it is selected but not restored" - and the
   *  sidebar shows one while the Tree Nodes tick is on, so this handler is the place a marked folder stops being a parent.
   *  The backend refuses the same pick since commit 11 (`NoteService#requireUsableParentFolder`, 409 with its own sentence,
   *  measured live at `C:/msys64/tmp/p6_r141_out.txt` BEFORE it and `C:/msys64/tmp/p6_r154_out.txt` after it); what the SPA
   *  adds is the refusal BEFORE the request, the same courtesy `features/tree/rootRules.ts` states for the protected root -
   *  never let the user walk into a 409 they were offered. */
  it('refuses a create whose picked folder is one the delete marked: no request, and the alert names the folder', async () => {
    const h = makeHarness({ selectNode: 'marked-1', extraFolders: [markedFolder()] });

    h.dialogs.handleNewNote();
    /* RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES"), and the re-point is the shape D2
       made reachable: since D2 the OPENER refuses over a marked sidebar selection, so this sentence is no longer reached by
       standing on a marked folder and pressing `New note`. It is reached by PICKING the marked folder inside the dialog -
       the picker draws it struck through with its `Deleted` badge and `onNewNoteParentSelect` records the pick, exactly as
       a user's click does - and the CONFIRM refusing that pick is where the sentence lives. The SENTENCE is unchanged byte
       for byte and still pinned here; only the route to it moved, and D3 is the first stop that can walk it in a unit test.
       The opener half of this row is unchanged: `handleNewNote` still refuses, and `newNoteParentKey` is still null here. */
    h.dialogs.onNewNoteParentSelect('marked-1');
    await h.dialogs.confirmNewNote('Into A Hole');
    await h.settle();

    expect(h.alerts).toEqual(['This folder is deleted and cannot hold a new note: restore it, or choose another one.']);
    expect(noteServiceMock.createNote).not.toHaveBeenCalled();
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
    expect(h.notesStore.rows.map((row) => row.title)).toEqual(['Note n-1', 'Note n-2']);
  });

  /** THE OPENER HALF OF D2 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense" to the ask
   *  section 23 opened as an observation: "the `New note` / `New node` menu entries are **not greyed out** (the refusal
   *  sits in the confirm, which is what `Alt+N` reaches too)"). Two rows because two states, both read live today:
   *  nothing picked (`C:/msys64/tmp/p6_r285_d1_out.txt`) and a folder the delete marked
   *  (`C:/msys64/tmp/p6_r293_d1_out.txt`). The greyed `New` entry is half of it; `../navigation/useShortcuts.ts:90`
   *  brings `Alt+N` / `Cmd+N` to `handleNewNote` past any menu, so the HANDLER answers nothing before a dialog exists -
   *  the shape ask 29 (29b A) set for `Alt+D` on `handleDeleteNote` below, refused on the one account
   *  `../tree/newRowRules.ts` spells and the menu entry asks too. WHAT THE TWO ROWS ABOVE KEEP PINNING is the confirm's
   *  two sentences: they are not removed, they are the backstop, and they stay reachable when the selection is lost
   *  while the dialog is open (`treeStore.selectedNode` answers `null` for a key the index no longer holds).
   */
  it('D2: with nothing picked `handleNewNote` answers NOTHING - no dialog, no alert, no request', async () => {
    const h = makeHarness({ selectNode: null });

    h.dialogs.handleNewNote();
    await h.settle();

    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
    expect(h.alerts).toEqual([]);
    expect(noteServiceMock.createNote).not.toHaveBeenCalled();
    expect(h.notesStore.rows.map((row) => row.title)).toEqual(['Note n-1', 'Note n-2']);
  });

  it('D2: over a folder the delete marked `handleNewNote` answers NOTHING, and over a live folder it still opens', async () => {
    const marked = makeHarness({ selectNode: 'marked-1', extraFolders: [markedFolder()] });

    marked.dialogs.handleNewNote();
    await marked.settle();

    expect(marked.dialogs.newNoteDialogVisible.value).toBe(false);
    expect(marked.alerts).toEqual([]);

    const live = makeHarness({ selectNode: 'child-1' });

    live.dialogs.handleNewNote();
    expect(live.dialogs.newNoteDialogVisible.value).toBe(true);
  });

  /* THE PICKER ITSELF (D3, 2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES" to "should the SPA get a folder
     picker inside the New note (and New node) dialog - its own ROW"). Three things this pair pins, in the order the app walks
     them: the dialog HOLDS its own pick, the dialog's pick is what the create is filed under, and the picker route that writes
     the pick refuses NOTHING (the refusal stays one account, in the confirm, pinned by the two rows above this pair). What the
     picker renders - the `q-tree`, the struck-through `Deleted` badge, the attributes the markup binds - is
     `../../components/BrowseDialogs.test.ts`, and what a user SEES is your browser reading. */
  it('D3: the dialog holds its OWN picked parent - empty until opened, filled from the tree, cleared by Cancel', () => {
    const h = makeHarness({ selectNode: 'child-1' });

    // Not a mirror of the sidebar: nothing has been picked by THIS dialog yet.
    expect(h.dialogs.newNoteParentKey.value).toBe(null);

    h.dialogs.handleNewNote();

    expect(h.dialogs.newNoteDialogVisible.value).toBe(true);
    expect(h.dialogs.newNoteParentKey.value, 'the opener pre-fills the pick from the tree').toBe('child-1');

    h.dialogs.onNewNoteParentSelect('root-1');

    expect(h.dialogs.newNoteParentKey.value).toBe('root-1');
    // and the sidebar did not move, which is the point of the pick being a ref this dialog owns (D-1's lesson, the same one
    // `../move/useMoveFolderDialog.ts:77` writes for the folder move's target).
    expect(h.treeStore.selectedKey, 'a pick inside the dialog is not a pick in the tree').toBe('child-1');

    h.dialogs.cancelNewNote();

    expect(h.dialogs.newNoteParentKey.value, 'a pick thrown away with the dialog is not a pick').toBe(null);
  });

  it('D3: the folder THE DIALOG PICKED is the folder the note is filed under, and the sidebar stays where it was', async () => {
    const h = makeHarness({ selectNode: 'root-1' });

    h.dialogs.handleNewNote();
    h.dialogs.onNewNoteParentSelect('child-1');
    await h.dialogs.confirmNewNote('D3 picked folder');
    await h.settle();

    const payload = noteServiceMock.createNote.mock.calls[0]![0] as Note;

    expect(payload.parentNotenodeId, 'the body names the pick THIS dialog made, not the sidebar').toBe('child-1');
    expect(h.notesStore.rows[0]!.parentNotenodeId).toBe('child-1');
    expect(h.treeStore.selectedKey, 'the tree was never touched').toBe('root-1');
    expect(h.alerts).toEqual([]);
  });

  it('D3: the picker route writes the pick and NOTHING else - the refusal stays one account (`G48`, counted with `split`)', () => {
    // The route a user's click takes (`onNewNoteParentSelect`) contains no refusal, no label read and no request; the ONE
    // refusal of a parent this dialog cannot file under stays in `confirmNewNote`, and the ONE account of the new-row rule
    // stays `../tree/newRowRules.ts`. Re-taken from `useNoteNewAndDeleteDialogs?raw` on 2026-11-02.
    // RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)"): the same needle list re-taken ACROSS the half's two files - the
    // paragraph under "THE HALF, read as TWO files" above carries the per-file split, and not one number below moved.
    const occurrences = occurrencesOf;

    expect(occurrences('onNewNoteParentSelect'), 'one declaration, one return entry - the body is one line').toBe(2);
    expect(occurrences('newNoteParentKey.value ='), 'written in three named places and no fourth').toBe(3);
    expect(occurrences('noteCreateBlocked('), 'the new-row account is asked once, at the opener').toBe(1);
    expect(occurrences('folderRowIsDeleted('), 'the marked-folder account is asked once, in the confirm').toBe(1);
    expect(occurrences('treeStore.selectedNode'), 'the sidebar is read by the opener ALONE').toBe(1);
    expect(occurrences('treeStore.index['), 'the confirm looks the pick up in the one index (D-1)').toBe(1);
    expect(occurrences('.data.active'), 'no second spelling of the flag').toBe(0);
    expect(occurrences('active === false'), 'no third spelling of the flag').toBe(0);
  });

  it('posts a note whose parent is the folder the dialog picked - the tree selection, pre-filled by the opener', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    // RE-POINTED 2026-11-02 by D3 (your word "YES"): opened first, because the parent is no longer read off the sidebar at
    // the moment of the write - it is the dialog's OWN pick (`newNoteParentKey`), and the opener is what fills it from the
    // tree's selection. A row that asks what the confirm files under now has to open the dialog the way the app does.
    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('A new note');
    await h.settle();

    const payload = noteServiceMock.createNote.mock.calls[0]![0] as Note;

    expect(payload.id).toBe(null);
    expect(payload.title).toBe('A new note');
    expect(payload.parentNotenodeId).toBe('child-1');
    expect(payload.content).toBe('');
    expect(payload.active).toBe(true);
  });

  /**
   * THE CREATE NAMES NO CREATION DATE (2026-11-01, docs/P5-ITEM26-STOP-20261101-1125.md WHAT REMAINS ask 3, your word
   * `b`). Until this row the dialog stamped `new Date().toISOString()` into every create body while `backend/…/model/
   * Note.java` mapped `create_date` `insertable = false` + `@Generated(event = INSERT)` - so the browser's clock was
   * posted, copied by `NoteController` into the entity, and then never reached a statement: measured live the same
   * morning, this dialog's own body named `2026-11-01T10:18:38.959Z` and the answer named `2026-11-01T11:18:38.996157`.
   * What is pinned here is the SHAPE of the body: the key is still PRESENT (`models/Note.ts:6` declares
   * `createDate: string | null`, and dropping the key was option (c), not your word) and its value is `null`, which says
   * "this request names no date". The date the app then shows comes from the answer - the next rows of this file already
   * pin that (`createDate: data.createDate`, `adoptStamp`). WATCHED FAILING at this stop: with the old line put back in
   * `useNoteNewAndDeleteDialogs.ts` this row goes red `expected: <null> but was: <a 2026-11-01T…Z string>`
   * (C:/msys64/tmp/p5_r234_guard_bites_note.txt), and it was green again once the file was restored (`diff` exit 0).
   */
  it('posts NO creation date: the key is there and its value is null (2026-11-01 ask 3, your `b`)', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    // RE-POINTED 2026-11-02 by D3: opened first, for the reason the row above names. Nothing else in this row moved.
    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('No date named');
    await h.settle();

    const payload = noteServiceMock.createNote.mock.calls[0]![0] as Note;

    expect('createDate' in payload).toBe(true);
    expect(payload.createDate).toBe(null);
  });

  it('a created note lands at the FRONT of the rows, is selected, and is written into the editor', async () => {
    const h = makeHarness();

    // RE-POINTED 2026-11-02 by D3 (and the same re-point rides the three rows below it in this describe): the dialog is
    // opened before it is confirmed, because its own pick is what the create is filed under now.
    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('Fresh');
    await h.settle();

    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['created-1', 'n-1', 'n-2']);
    expect(h.notesStore.selected.map((row) => row.id)).toEqual(['created-1']);
    expect(h.editor.port.currentNote.value!.id).toBe('created-1');
    // the `setValue` + re-read pair the handler wrote by hand: written once, with the content the ANSWER
    // carried (not the empty body the dialog posted)
    expect(h.editor.written).toEqual(['body as stored by the backend']);
    expect(h.editor.port.contentBaseline.value).toBe('body as stored by the backend');
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
  });

  /** P5.7 (docs/P5-PLAN.md section 6 row 5): the counter of a created note is read off the ANSWER, not kept from the
   *  body. The body names 0 because a create names no claim - `NoteService.createNote` writes 0 whatever it says - and
   *  the row this dialog prepends, selects and hands to the editor has to carry whatever the ANSWER carries: that is
   *  the number the editor's next save names. The answer below deliberately names something other than 0, so the pin
   *  reads the answer rather than a constant this file wrote twice. */
  it('adopts the counter the answer carries into the row it prepends, selects and hands the editor', async () => {
    noteServiceMock.createNote.mockResolvedValue({
      id: 'created-1',
      title: 'Fresh',
      content: 'body as stored by the backend',
      createDate: null,
      parentNotenodeId: 'root-1',
      active: true,
      revision: 2,
    });
    const h = makeHarness();

    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('Fresh');
    await h.settle();

    expect(h.notesStore.rows[0]!.revision).toBe(2);
    expect(h.notesStore.selected[0]!.revision).toBe(2);
    expect(h.editor.port.currentNote.value!.revision).toBe(2);
  });

  it('an answer of nothing still closes the dialog and changes no state', async () => {
    noteServiceMock.createNote.mockResolvedValue(null);
    const h = makeHarness();

    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('Fresh');
    await h.settle();

    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);
    expect(h.editor.written).toEqual([]);
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
  });

  it('a failed request closes the dialog and names the URL in the network-error dialog', async () => {
    noteServiceMock.createNote.mockRejectedValue(new Error('boom'));
    const h = makeHarness();

    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('Fresh');
    await h.settle();

    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
    expect(h.networkErrors).toEqual(['URL was = /api/notes error = Error: boom']);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);
  });

  it('cancel closes it and sends nothing', () => {
    const h = makeHarness();

    h.dialogs.newNoteDialogVisible.value = true;
    h.dialogs.cancelNewNote();

    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.createNote).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ *
 * Delete note
 * ------------------------------------------------------------------ */

describe('the Delete note dialog', () => {
  it('opens only when a note is on screen', () => {
    const h = makeHarness();
    h.editor.setLive(false);

    h.dialogs.handleDeleteNote();

    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
  });

  /* ASK 29 (your word of 2026-10-28): "If a note is deleted, click on delete should not raise the confirmation
     dialog". The `Delete` menu entry is dark over a deleted note (`src/features/ui/menuGroups.ts`), and these two
     tests pin the OTHER half - the refusal this handler gives the `Alt+D` / `Cmd+D` hotkey, which reaches it past any
     menu (`src/features/navigation/useShortcuts.ts`). Both directions of your 29a (C) ruling are pinned: the note on
     screen, and the row picked in the table. */
  it('ASK 29 (29a C): a MARKED note on screen raises no confirmation dialog and sends no request', () => {
    const h = makeHarness({ currentNote: note('n-1', { active: false }) });

    h.dialogs.handleDeleteNote();

    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.deleteNote).not.toHaveBeenCalled();
  });

  it('ASK 29 (29a C): a MARKED row picked in the table blocks it too, while a live note is on screen', () => {
    const h = makeHarness();
    h.notesStore.selectRow(note('n-1', { active: false }));

    h.dialogs.handleDeleteNote();

    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.deleteNote).not.toHaveBeenCalled();
  });

  it('ASK 29 at rest: two live handles still open it, so nothing was lost to the guard', () => {
    const h = makeHarness();
    h.notesStore.selectRow(note('n-1'));

    h.dialogs.handleDeleteNote();

    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(true);
  });

  it('deletes through NoteService, splices the row, clears the editor and drops currentNote', async () => {
    const h = makeHarness();

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    // P5.7: the delete names the counter the editor's open note carries (the fixture's 0).
    expect(noteServiceMock.deleteNote).toHaveBeenCalledWith('n-1', 0);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-2']);
    // the `setValue('')` the handler wrote by hand is now the port's writeContent('')
    expect(h.editor.written).toEqual(['']);
    expect(h.editor.port.currentNote.value).toBe(null);
    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
  });

  it('a row that is not in the list is reported, and the editor is still cleared', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const h = makeHarness({ rows: [note('other')] });

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(warn).toHaveBeenCalledWith('Note not found in local list');
    expect(h.editor.written).toEqual(['']);
    expect(h.editor.port.currentNote.value).toBe(null);
  });

  /* P5.2 ROW 1 PIN 2 (2026-11-02, docs/P5.2-PLAN.md section 10 item 2, ASK 1's ruling closed the same day): "a
   *  selection that survives its own row being hidden or marked - it clears, and the panel says so". The splice this
   *  handler asks for on the UNTICKED side is the 'marked' half of that sentence: the row it removes is the row the
   *  delete just marked, and until this pin `notesStore.selected` went on holding it - a pick no table renders, the
   *  note-side shape of the finding docs/P5-ITEM26-STOP-20261031-1640.md read live on 2026-10-31 ("a menu can act on a
   *  selection that is not on screen"). The clear belongs to `src/stores/notesStore.ts`, which owns both the rows and
   *  the pick; the WORDS belong to `src/features/trash/clearedSelection.ts`, which the panel prints. Read as data here
   *  because the handler is what asks for the write. */
  it('pin 2: with the tick off, deleting the PICKED note clears the selection and records the reason the panel says', async () => {
    const h = makeHarness();

    h.notesStore.selectRow(h.notesStore.findRow('n-1')!);

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).toHaveBeenCalledWith('n-1', 0);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-2']);
    expect(h.notesStore.selected).toEqual([]);
    expect(h.notesStore.selectionClearedReason).toBe('marked');
    // The one sentence the notes panel prints for this reason - the same call `NotesPanel.vue` makes.
    expect(noteSelectionClearedSentence(h.notesStore.selectionClearedReason)).toBe(
      'Selection cleared: the note you picked was deleted and left this table.',
    );
  });

  it('pin 2: with the tick off, deleting a note BESIDE the picked one leaves the pick and says nothing', async () => {
    const h = makeHarness({ rows: [note('n-1'), note('n-2')], currentNote: note('n-2') });

    h.notesStore.selectRow(h.notesStore.findRow('n-1')!);

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).toHaveBeenCalledWith('n-2', 0);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-1']);
    expect(h.notesStore.selected.map((row) => row.id)).toEqual(['n-1']);
    expect(h.notesStore.selectionClearedReason).toBe('');
    expect(noteSelectionClearedSentence(h.notesStore.selectionClearedReason)).toBe('');
  });

  /** NEW 2026-10-27, your word: "if 'Show deleted' is selected and you delete a note or a node, it is not shown while
   *  it should be shown". THE OTHER ANSWER, for a ticked table: while `NotesPanel.vue`'s tick is on, the selected
   *  folder's soft deleted rows ARE the table (`noteRows()` in `../trash/useTrashPanel.ts` joins the node's live rows
   *  with its soft deleted ones), so the splice above hid the row the delete had just marked. The handler still patches
   *  the flag in place - that is what the table holds if the re-read that follows fails - and then asks for the rows
   *  again, so what the table ends up showing is what the server says.
   *  RE-POINTED 2026-10-30 on the re-read item 27 rules: the row no longer keeps THE PLACE it had. A re-read hands the
   *  table what `../trash/notesWindow.ts` pages, and that file's own rule is the folder's live rows FIRST and its marked
   *  rows after them - the order a `Restore` already obeys. `n-1` moves after `n-2` because it is now a marked row, and
   *  the selection moves with it (pinned below). */
  it('with the notes tick on it MARKS the row and keeps it in the table, marked soft deleted', async () => {
    const h = makeHarness({ showDeletedNotes: true });

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).toHaveBeenCalledWith('n-1', 0);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-2', 'n-1']);

    const marked = h.notesStore.findRow('n-1')!;
    /* THE STALE NUMBER IS NO LONGER WHAT THIS ROW CARRIES, and the pin is in the next `it`. What used to sit here is the
       account that item 27 of docs/P5-PLAN.md section 2 was written to close: a note delete IS a write -
       `NoteRepository.markNoteInactive` sets `revision = :next` - and this handler adopted nothing, so the row the tick
       kept carried the counter from BEFORE its own delete, `useTrashPanel.ts` read the next `Restore`'s claim off that
       row, and the backend answered 409 to the user's own write. No test was written on the stale number, on the rule
       that a test on a defect is a defect with a guard on it. Your word of 2026-10-30 ruled the fix - option (b), read
       the row again - and `../trash/useReReadAfterMarking.ts` is that read. The patch this line still means is the
       picture the table keeps when the read fails, and the next `it` pins that nothing invented rides on top of it. */

    expect(marked.active).toBe(false);
    // the word `NotesPanel.vue` prints - and `noteRowClass` draws its strike - off the very flag this handler wrote
    expect(noteStateLabel(marked)).toBe('Deleted');
    // the editor is cleared exactly as on the shipped path: the row is on screen, its text is not being edited
    expect(h.editor.written).toEqual(['']);
    expect(h.editor.port.currentNote.value).toBe(null);
    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
  });

  /** THE PIN ITEM 27 OWES, note table. Two requests, both ones the application already makes: `noteRows()` asks the
   *  selected folder's page through `GET /notes/parent/{key}` and its marked rows through `GET /notes/inactive` - no new
   *  address, because this application has no `GET /notes/{id}` to invent. The counter is the point: the stand for the
   *  table raised `n-1` to 1 when the delete marked it, the client's own copy of that row is still sitting in this
   *  test's hand at 0, and the row the TABLE now holds is the answer's copy at 1. Adopting the number here - the answer
   *  your ruling rejected - would pass this test too on the number alone, which is why the row is pinned as a different
   *  OBJECT: only a read can bring one. The folder walks are not asked, and the note half of the tree is left alone. */
  it('the re-read ran, and the kept row carries the counter THE ANSWER named - not 0, not a patched 0', async () => {
    const h = makeHarness({ showDeletedNotes: true });
    const clientCopyBefore = h.notesStore.findRow('n-1')!;

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledWith('root-1', 0, TABLE_PAGE_SIZE);
    expect(noteServiceMock.listTrashNotes).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
    // THE COST, COUNTED: two list reads on a note marking-delete - the page, and the marked-note list read to its end.
    expect(noteServiceMock.getNotesByParent).toHaveBeenCalledTimes(1);
    expect(noteServiceMock.listTrashNotes).toHaveBeenCalledTimes(1);
    expect(nodeServiceMock.listActiveNodes).not.toHaveBeenCalled();
    expect(nodeServiceMock.listTrashNodes).not.toHaveBeenCalled();

    const kept = h.notesStore.findRow('n-1')!;

    expect(kept).not.toBe(clientCopyBefore);
    expect(kept.revision).toBe(1);
    expect(kept.active).toBe(false);
    // the row the client was holding is untouched at its old number, which is what makes the line above mean a read
    expect(clientCopyBefore.revision).toBe(0);
    // a row the delete did not write keeps the counter the answer gave it, and the pager is rebuilt from the same read
    expect(h.notesStore.findRow('n-2')!.revision).toBe(0);
    expect(h.notesStore.totalRows).toBe(2);
    expect(h.notesStore.pageNumber).toBe(0);
  });

  /** THE TICK-OFF HALF OWES ITS OWN PIN: a delete with the checkbox off asks NOTHING beyond the delete. The row leaves
   *  the list, the count goes with it, and the next read of it is the one the page already does - so there is nothing
   *  here to re-read and no request to pay for. */
  it('with the tick off the delete asks no list read of its own, and nothing is re-read', async () => {
    const h = makeHarness();

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).toHaveBeenCalledWith('n-1', 0);
    expect(noteServiceMock.getNotesByParent).not.toHaveBeenCalled();
    expect(noteServiceMock.listTrashNotes).not.toHaveBeenCalled();
    expect(nodeServiceMock.listActiveNodes).not.toHaveBeenCalled();
    expect(nodeServiceMock.listTrashNodes).not.toHaveBeenCalled();
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-2']);
  });

  /** THE STATE A FAILED RE-READ LANDS IN, pinned so it cannot become a surprise. The delete SUCCEEDED, so the copy names
   *  the re-read and not the delete - a `Failed to re-read after deleting a note` in the browse page's dialog, never an
   *  `Error deleting note` - and what the table keeps is the marking the handler already made, with the number it
   *  already had. Nothing is invented on top of a read that did not come back. */
  it('a re-read that fails says so as a re-read, keeps the marking, and invents no counter', async () => {
    const h = makeHarness({ showDeletedNotes: true });

    noteServiceMock.getNotesByParent.mockRejectedValue(new Error('no answer'));

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(h.networkErrors).toEqual(['Failed to re-read after deleting a note']);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);

    const kept = h.notesStore.findRow('n-1')!;

    expect(kept.active).toBe(false);
    expect(kept.revision).toBe(0);
    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
  });

  /** Why the row is not merely VISIBLE but reachable: the table's selection keeps a row carrying the flag, and the
   *  re-read moves that selection onto the FRESH row it just got - the same id, the row that carries the counter the
   *  answer named. That is the state `../trash/useTrashPanel.ts`'s `handleNoteRestore` guard reads, so deleting a note
   *  and bringing it back stays two menu clicks with no reload and no hunt - your word of 2026-10-27, "only if the user
   *  click on restore" - and it is now two clicks on a row that names a number the delete did not make old.
   *  RE-POINTED 2026-10-30: `selected[0]` is the ANSWER's row, not the one `patchRow` marked. */
  it('the selection follows the re-read row, which is what the Restore entry reads - and it carries the fresh counter', async () => {
    const h = makeHarness({ showDeletedNotes: true });

    h.notesStore.selectRow(h.notesStore.findRow('n-1')!);
    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(h.notesStore.selected.map((row) => row.id)).toEqual(['n-1']);
    expect(h.notesStore.selected[0]).toBe(h.notesStore.findRow('n-1'));
    expect(h.notesStore.selected[0]!.active).toBe(false);
    // the claim `useTrashPanel.ts` reads off this very row (`row.revision`) is the one the delete raised
    expect(h.notesStore.selected[0]!.revision).toBe(1);
  });

  /* THE OTHER HALF OF P5.2 PIN 2, pinned in the same breath as the row above so the split is visible: a pick survives
   *  its row being MARKED while that row is ON SHOW, and it says nothing, because the row is still there to be picked.
   *  ASK 1's ruling of 2026-11-02 - "it is inert for new writes" - is answered for that state by
   *  `../trash/deletedSelection.ts`'s `noteActionIsBlocked` and the greyed `Delete` / `Rename` / `Move` / `Save` entries,
   *  not by clearing the pick. What this row protects is your word of 2026-10-27 again: `Restore` stays one click. */
  it('pin 2: with the tick on the kept row keeps its pick AND records no reason - the 2026-10-27 ruling is untouched', async () => {
    const h = makeHarness({ showDeletedNotes: true });

    h.notesStore.selectRow(h.notesStore.findRow('n-1')!);

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(h.notesStore.selected.map((row) => row.id)).toEqual(['n-1']);
    expect(h.notesStore.selectionClearedReason).toBe('');
    expect(noteSelectionClearedSentence(h.notesStore.selectionClearedReason)).toBe('');
  });

  /** THE TICK IS THE ONLY DIFFERENCE: one `DELETE /notes/{id}` whichever way the checkbox sits, two table answers.
   *  Walked on ONE harness, in the order the page walks it - tick on, delete, tick off, the table re-loaded the way
   *  the watcher in `src/features/browse/useBrowseTreeWiring.ts` re-loads it - because the re-read hands the table
   *  FRESH row objects for the same ids while the editor has been cleared, and that is the state a real tick lands
   *  the page in. */
  it('the request is identical on both sides of the tick, and only the table answer differs', async () => {
    const h = makeHarness({ showDeletedNotes: true });

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(h.trash.showDeletedNotes).toBe(true);
    expect(h.notesStore.findRow('n-1')!.active).toBe(false);

    h.trash.setShowDeletedNotes(false);
    h.notesStore.applyLoadedNotes([note('n-1'), note('n-2')]);
    // the row path opens a row afresh - `editor.currentNote` is what `confirmDeleteNote` acts on, and its own tail
    // cleared it on the first leg
    h.editor.port.loadRowContent(h.notesStore.findRow('n-1')!);

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).toHaveBeenCalledTimes(2);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-2']);
  });

  /** The ticked side of the shipped "not found in the local list" answer: a row this table never held is not invented
   *  here either - the handler patches a row it has or says it has nothing to patch, and the table keeps exactly the
   *  rows it had. */
  it('with the tick on and the row not in the local list it warns, and adds no row of its own', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const h = makeHarness({ rows: [note('other')], showDeletedNotes: true });

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).toHaveBeenCalledWith('n-1', 0);
    expect(warn).toHaveBeenCalledWith('Note not found in local list');
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['other']);
    expect(h.editor.written).toEqual(['']);
    expect(h.editor.port.currentNote.value).toBe(null);
  });

  it('a failed delete keeps the row and names the note id in the dialog it raises', async () => {
    noteServiceMock.deleteNote.mockRejectedValue(new Error('boom'));
    const h = makeHarness();

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);
    expect(h.networkErrors).toEqual(['Error deleting note (id=n-1)']);
    expect(h.editor.written).toEqual([]);
    // the `finally` closes it on the failure path too
    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
  });

  /** NEW 2026-10-30, your word after the live two-tab walk ("On the delete I just had a network error but not the
   *  message" - the note delete is the address you walked). A REFUSAL is not a network failure: this application says why
   *  in the body, `detail` in the one `application/problem+json` shape (the ruling of 2026-10-25), and `refusalSentence`
   *  reads it. The test above stays as the FALLBACK half - a plain `Error` names no sentence, so the shipped copy shows.
   *  The sentence below is `RevisionGuard.stale("note", "delete")`'s own, character for character. */
  it('a delete refused as stale shows THE SENTENCE THE SERVER WROTE, not "Error deleting note"', async () => {
    const sentence = 'This note has been changed by someone else since it was last seen: the delete was refused.';
    noteServiceMock.deleteNote.mockRejectedValue({ response: { data: { detail: sentence } } });
    const h = makeHarness();

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(h.networkErrors).toEqual([sentence]);
    // nothing was written, so the table keeps the row and the editor keeps its state
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);
    expect(h.notesStore.findRow('n-1')!.revision).toBe(0);
    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
  });

  /** Rung 3 (G48: counted with `split`, never `new RegExp`): the FIFTH site is the note CREATE, and a create names no
   *  counter the backend has to judge - so no guard refusal can ever land at this call site today. Its reading of `detail`
   *  is therefore pinned as text (the other refusals on this address - a create naming an identifier the database has or
   *  has not - do speak in `detail`, and the site now shows what they say). The two uses counted here are this file's
   *  create half and its delete half. */
  /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)"): the two uses counted here are no longer in one file - both
     `refusalSentence(error) ||` sites travelled to ./useNoteConfirmHandlers.ts with the two confirms, so the count is
     taken over the pair. Re-taken per file: 0 in `useNoteNewAndDeleteDialogs.ts`, 2 in `useNoteConfirmHandlers.ts`;
     each shipped fallback sentence travels with its own site (1 / 1 on the two rows below). */
  it('both failure halves of this file read `detail` (G48: counted with split, never new RegExp)', () => {
    expect(occurrencesOf('refusalSentence(error) ||')).toBe(2);
    // the shipped copies are still there, as the fallback - not replaced
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D's leftover, the owner's "Yes all of it"), counted over the SAME halfPair:
    // the create half's fallback is the dictionary pair now, so the needle is the composition - 1 site, in
    // ./useNoteConfirmHandlers.ts - and the spelled sentence is pinned as gone from code in both files of the pair.
    // The row below this one is NOT moved: `Error deleting note (id=...)` is a backtick sentence, and it is named as a
    // finding in `src/i18n/messages.test.ts`, not keyed by this act.
    expect(occurrencesOf('refusalSentence(error) ||')).toBe(2);
    expect(
      occurrencesOf(
        "msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error",
      ),
    ).toBe(1);
    expect(occurrencesOf("'URL was = ' + url + ' error = ' + error")).toBe(0);
    // RE-POINTED AT THE NEXT STOP 2026-11-07 (`R8.3`, the twelve sentences census #4 read -- the owner's word "Finish all
    // the sentences remaining"): that row above stands exactly as written and it was true of the commit it belongs to.
    // The delete half is keyed now, the same shape as its create-half twin. The spelled backtick sentence answers ZERO
    // across the pair and the ASK answers ONE, in ./useNoteConfirmHandlers.ts. THE ENGLISH THE DIALOG SHOWS IS UNCHANGED:
    // `dialog.networkError.deleteNoteFailedPrefix.copy` + the identifier + ')' composes to 'Error deleting note
    // (id=n-1)', the string the value pin higher in this file still answers.
    expect(occurrencesOf('`Error deleting note (id=${noteId})`')).toBe(0);
    expect(occurrencesOf("msg('dialog.networkError.deleteNoteFailedPrefix.copy')")).toBe(1);
  });

  /** ONE ACCOUNT OF "is this folder one the delete marked", pinned as text (G48: counted with `split`, never `new
   *  RegExp`), because the refusal added at P5.1 row 5's frontend half (2026-11-02, docs/P5.1-PLAN.md section 21 item 2)
   *  could have been written as a third inline `row.active` comparison - and D26 rule 2 is why it was not. The one reading
   *  this application has is `../trash/deletedSelection.ts`'s `folderRowIsDeleted`, the same one both move dialogs' picks
   *  and the menu grey-outs already ask, so what this row pins is that this file asks it ONCE and spells nothing itself. */
  /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)"): the ONE ask of that account now sits in ./useNoteConfirmHandlers.ts,
     the file that owns the two confirms - measured 0 in the dialog half and 1 there, and the two negative spellings
     answer 0 in BOTH files, which is what keeps D26 rule 2 pinned after a move. */
  it('the create half asks the ONE account of a marked folder and writes no second spelling (G48)', () => {
    expect(occurrencesOf('folderRowIsDeleted(')).toBe(1);
    expect(occurrencesOf('.data.active')).toBe(0);
    expect(occurrencesOf('active === false')).toBe(0);
  });

  it('with nothing on screen it sends nothing at all', async () => {
    const h = makeHarness();
    h.editor.port.currentNote.value = null;

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).not.toHaveBeenCalled();
  });

  it('cancel closes it and deletes nothing', () => {
    const h = makeHarness();

    h.dialogs.deleteNoteDialogVisible.value = true;
    h.dialogs.cancelDeleteNote();

    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.deleteNote).not.toHaveBeenCalled();
  });
});
