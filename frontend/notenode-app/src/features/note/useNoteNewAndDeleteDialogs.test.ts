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
 * behind. So the DECISIONS the handlers make are pinned here as data, driven through the real `treeStore` and the
 * real `notesStore` — the two stores `P4.4` put the state in — with only the request and the editor faked.
 *
 * `P4` is behaviour-preserving (docs/P4-PLAN.md §C): shipped quirks of `Browse.vue`'s handlers were reproduced on
 * purpose. The `confirmNewNote` "no node selected" path was later re-ruled: it is now a refusal BEFORE the request -
 * one alert, no post, dialog closed (2026-11-02, P5.1 row 5's frontend half, docs/P5.1-PLAN.md section 21 item 2;
 * P5.14 commit 4 had first made it a parentless POST the backend filed on the root, row 5 closed that half).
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
   files this row named): the half's two CONFIRM handlers moved OUT - `confirmNewNote` (124 lines) and
   `confirmDeleteNote` (50 lines) - into ./useNoteConfirmHandlers.ts, sliced BY LINE RANGE (190..313 and 342..391 of
   the old file), written VERBATIM: 174 lines out, 174 lines in, checked line by line against `git show HEAD`, 124 of
   124 and 50 of 50 IDENTICAL. What stays is dialog state and ref-only routes, so claims are counted ACROSS the two
   files - NONE of the counts below moved. Measured per file with the same `split` rung (G48), half / handlers:
   `onNewNoteParentSelect` 2 / 0, `newNoteParentKey.value =` 3 / 0, `noteCreateBlocked(` 1 / 0,
   `treeStore.selectedNode` 1 / 0 - the four that stayed; `folderRowIsDeleted(` 0 / 1 and `treeStore.index[` 0 / 1 -
   the two that travelled with the confirm; `.data.active` 0 / 0 and `active === false` 0 / 0 - the no-second-spelling
   negatives, holding in BOTH files. Counting the pair is the STRONGER form: a second account could appear in either
   file, and the sum still answers one. */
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
   walks are faked here too - otherwise a live one enters a test outside `src/api` (gotcha G36). They are never asked,
   and `nodeServiceMock` being asked nothing is pinned below. */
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
 * Handed in through `makeHarness`'s `extraFolders`, not written into `nodeRecords()`: a fixture every harness of this
 * file shares would re-write the pins that count the two-folder tree for a reason unrelated to them.
 * `active: false` is the whole of what makes it what it is - the ruling of 2026-10-27, read once through
 * `../trash/deletedSelection.ts`'s `folderRowIsDeleted`.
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
 * The fake editor port, and the real stores.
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

/* ------------------------------------------------------------------ *
 * The wiring under test. (This half takes no guard — the guard machinery is the Rename / Move half's.)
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

  // `NoteNewAndDeleteDeps` spelled out: this half takes no `guard` and no `findAndSelectNode` - a harness that handed
  // it either would invent a dep no handler reads (both belong to the Rename / Move half's harness).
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
     `SET active = FALSE, revision = :next` - so the stand marks the row AND raises its counter. The two reads answer a
     COPY of what the stand holds when asked: `GET /notes/parent/{id}` one folder's live rows, `GET /notes/inactive`
     every marked row of the whole application (the panel narrows that one to a folder, this stand does not). The folder
     walks are answered empty; the test below pins that the note side never asks them. */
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
   * RE-POINTED at P5.1 row 5's frontend half (2026-11-02, docs/P5.1-PLAN.md section 21 item 2, the owner's words "Notes
   * should always have a folder" then "Fix the data, and check the schema to enforce that, and also we need to update
   * the backend and the frontend to prevent it. So everything is aligned") - a named reversal.
   *
   * It read 'posts ONE note with no parent key when nothing is selected, and closes - the backend files it on the root'
   * and, before P5.14 commit 4, 'requires a selected node, and its dialog stays OPEN when there is none - the shipped
   * quirk, pinned not fixed'. Pinned now is the third answer: the browser REFUSES the create before it sends anything -
   * it has no folder to name, and naming one is not its rule to own. `NoteService#fileParentlessOnRoot` stays the only
   * place that says WHICH folder a parentless note lands on: a second copy of that rule in the SPA could guess the wrong
   * root when an account owns two (D26 rule 2).
   *
   * The consequence, plainly: the shipped convenience of `New note` / `Alt+N` with nothing picked, creating a note on
   * the root, is GONE - one sentence says what to do (pick a folder, or make one), no request, nothing written, no
   * counter spent. The ruling's other side keeps the way in: `New node` with nothing picked still makes a ROOT
   * (`../node/useNewNodeDialog.test.ts` pins it, on an EMPTY tree on purpose).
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
   *  parent"). A folder the delete marked IS selectable - your word of 2026-10-27, "it is selected but not restored" - and
   *  the sidebar shows one while the Tree Nodes tick is on, so this handler is where a marked folder stops being a parent.
   *  The backend has refused the same pick since commit 11 (`NoteService#requireUsableParentFolder`, 409; measured live at
   *  `C:/msys64/tmp/p6_r141_out.txt` before it and `C:/msys64/tmp/p6_r154_out.txt` after); the SPA adds the refusal BEFORE
   *  the request - the courtesy `features/tree/rootRules.ts` states for the protected root: never let a user walk into a
   *  409 they were offered. */
  it('refuses a create whose picked folder is one the delete marked: no request, and the alert names the folder', async () => {
    const h = makeHarness({ selectNode: 'marked-1', extraFolders: [markedFolder()] });

    h.dialogs.handleNewNote();
    /* RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES"): since D2 the OPENER refuses over
       a marked sidebar selection, so this sentence is no longer reached by standing on a marked folder and pressing `New
       note` - it is reached by PICKING the marked folder inside the dialog (the picker draws it struck through with its
       `Deleted` badge, `onNewNoteParentSelect` records the pick as a user's click does) and the CONFIRM refusing that pick.
       The SENTENCE is unchanged byte for byte and still pinned here; only the route moved. `handleNewNote`'s own refusal
       and the null `newNoteParentKey` are the rows below. */
    h.dialogs.onNewNoteParentSelect('marked-1');
    await h.dialogs.confirmNewNote('Into A Hole');
    await h.settle();

    expect(h.alerts).toEqual(['This folder is deleted and cannot hold a new note: restore it, or choose another one.']);
    expect(noteServiceMock.createNote).not.toHaveBeenCalled();
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
    expect(h.notesStore.rows.map((row) => row.title)).toEqual(['Note n-1', 'Note n-2']);
  });

  /** THE OPENER HALF OF D2 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "Yes it makes sense" to section
   *  23's observation "the `New note` / `New node` menu entries are **not greyed out** (the refusal sits in the confirm,
   *  which is what `Alt+N` reaches too)"). Two rows, two states, both read live today: nothing picked
   *  (`C:/msys64/tmp/p6_r285_d1_out.txt`) and a folder the delete marked (`C:/msys64/tmp/p6_r293_d1_out.txt`). The greyed
   *  `New` entry is half of it; `../navigation/useShortcuts.ts:90` brings `Alt+N` / `Cmd+N` to `handleNewNote` past any
   *  menu, so the HANDLER answers nothing before a dialog exists - the shape ask 29 (29b A) set for `Alt+D` on
   *  `handleDeleteNote` below, refused on the one account `../tree/newRowRules.ts` spells. The two rows above still pin
   *  the confirm's two sentences as the backstop - reachable when the selection is lost while the dialog is open
   *  (`treeStore.selectedNode` answers `null` for a key the index no longer holds).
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
     picker inside the New note (and New node) dialog - its own ROW"). Three things this pair pins, in walk order: the dialog
     HOLDS its own pick, the create is filed under that pick, and the picker route that writes the pick refuses NOTHING (the
     refusal stays one account, in the confirm, pinned by the two rows above). What the picker renders - the `q-tree`, the
     struck-through `Deleted` badge, the bound attributes - is `../../components/BrowseDialogs.test.ts`. */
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
    // refusal of a parent stays in `confirmNewNote`, the ONE new-row account stays `../tree/newRowRules.ts`. Re-taken from
    // `useNoteNewAndDeleteDialogs?raw` on 2026-11-02; RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)") across the half's two
    // files - the "THE HALF, read as TWO files" header carries the per-file split, and not one number below moved.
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

    // RE-POINTED 2026-11-02 by D3 (your word "YES"): opened first - the parent is the dialog's OWN pick
    // (`newNoteParentKey`), which the opener fills from the tree's selection.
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
   * `b`). The dialog used to stamp `new Date().toISOString()` into every create body while `backend/…/model/
   * Note.java` mapped `create_date` `insertable = false` + `@Generated(event = INSERT)` - the browser's clock was posted
   * and never reached a statement: measured live that morning this dialog's body named `2026-11-01T10:18:38.959Z` and
   * the answer named `2026-11-01T11:18:38.996157`. Pinned here is the SHAPE of the body: the key stays PRESENT
   * (`models/Note.ts:6` declares `createDate: string | null`; dropping the key was option (c), not your word) and its
   * value is `null` - the request names no date, and the date shown comes from the answer (`createDate: data.createDate`,
   * `adoptStamp`). WATCHED FAILING: with the old line put back this row goes red
   * `expected: <null> but was: <a 2026-11-01T…Z string>` (C:/msys64/tmp/p5_r234_guard_bites_note.txt), green again once
   * restored (`diff` exit 0).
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

    // RE-POINTED 2026-11-02 by D3 (the same re-point rides the three rows below): opened before confirmed - the create
    // is filed under the dialog's own pick now.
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
   *  body - a create names no claim (`NoteService.createNote` writes 0 whatever it says), and the prepended row must
   *  carry what the answer carries: the number the editor's next save names. The answer below names something other
   *  than 0, so the pin reads the answer, not a constant. */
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
     dialog". The `Delete` menu entry is dark over a deleted note (`src/features/ui/menuGroups.ts`); these tests pin
     the OTHER half - the refusal this handler gives `Alt+D` / `Cmd+D`, which reaches it past any menu
     (`src/features/navigation/useShortcuts.ts`). Both directions of your 29a (C) ruling are pinned: the note on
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
   *  handler asks for on the UNTICKED side is the 'marked' half of that sentence: the row removed is the row the delete
   *  just marked, and until this pin `notesStore.selected` went on holding it - the note-side shape of the finding
   *  docs/P5-ITEM26-STOP-20261031-1640.md read live on 2026-10-31 ("a menu can act on a selection that is not on
   *  screen"). The clear belongs to `src/stores/notesStore.ts`, the WORDS to `src/features/trash/clearedSelection.ts`
   *  (which the panel prints); read as data here because the handler is what asks for the write. */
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
   *  folder's soft deleted rows ARE the table (`noteRows()` in `../trash/useTrashPanel.ts` joins live and marked rows),
   *  so the splice above hid the row the delete had just marked. The handler still patches the flag in place - that is
   *  what the table holds if the re-read that follows fails - and then asks for the rows again.
   *  RE-POINTED 2026-10-30 on the re-read item 27 rules: the row no longer keeps THE PLACE it had -
   *  `../trash/notesWindow.ts` pages the folder's live rows FIRST and its marked rows after them, the order a `Restore`
   *  already obeys. `n-1` moves after `n-2` because it is now a marked row, and the selection moves with it. */
  it('with the notes tick on it MARKS the row and keeps it in the table, marked soft deleted', async () => {
    const h = makeHarness({ showDeletedNotes: true });

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).toHaveBeenCalledWith('n-1', 0);
    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-2', 'n-1']);

    const marked = h.notesStore.findRow('n-1')!;
    /* THE STALE NUMBER IS NO LONGER WHAT THIS ROW CARRIES, and the pin is in the next `it`. Item 27 of
       docs/P5-PLAN.md section 2 closed it: a note delete IS a write (`NoteRepository.markNoteInactive` sets
       `revision = :next`), this handler adopted nothing, so the row the tick kept carried the counter from BEFORE its
       own delete, `useTrashPanel.ts` read the next `Restore`'s claim off that row, and the backend answered 409 to the
       user's own write. No test was written on the stale number - a test on a defect is a defect with a guard on it.
       Your word of 2026-10-30 ruled the fix - option (b), read the row again - and `../trash/useReReadAfterMarking.ts`
       is that read. The patch this line still means is the picture the table keeps when the read fails. */

    expect(marked.active).toBe(false);
    // the word `NotesPanel.vue` prints - and `noteRowClass` draws its strike - off the very flag this handler wrote
    expect(noteStateLabel(marked)).toBe('Deleted');
    // the editor is cleared exactly as on the shipped path: the row is on screen, its text is not being edited
    expect(h.editor.written).toEqual(['']);
    expect(h.editor.port.currentNote.value).toBe(null);
    expect(h.dialogs.deleteNoteDialogVisible.value).toBe(false);
  });

  /** THE PIN ITEM 27 OWES, note table. Two requests the application already makes: `noteRows()` asks the selected
   *  folder's page through `GET /notes/parent/{key}` and its marked rows through `GET /notes/inactive` - no new
   *  address, there is no `GET /notes/{id}` to invent. The counter is the point: the stand raised `n-1` to 1, the
   *  client's own copy is still in this test's hand at 0, and the row the TABLE now holds is the answer's copy at 1.
   *  Adopting the number - the answer your ruling rejected - would pass on the number alone, which is why the row is
   *  pinned as a different OBJECT: only a read brings one. The folder walks are not asked. */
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

  /** Why the kept row is not merely VISIBLE but reachable: the re-read moves the table's selection onto the FRESH row
   *  it just got - same id, carrying the counter the answer named - which is the state `../trash/useTrashPanel.ts`'s
   *  `handleNoteRestore` guard reads. Deleting a note and bringing it back stays two menu clicks with no reload and no
   *  hunt - your word of 2026-10-27, "only if the user click on restore".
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

  /* THE OTHER HALF OF P5.2 PIN 2: a pick survives its row being MARKED while that row is ON SHOW, and it says nothing,
   *  because the row is still there to be picked. ASK 1's ruling of 2026-11-02 - "it is inert for new writes" - is
   *  answered for that state by `../trash/deletedSelection.ts`'s `noteActionIsBlocked` and the greyed `Delete` /
   *  `Rename` / `Move` / `Save` entries, not by clearing the pick. What this row protects is your word of 2026-10-27
   *  again: `Restore` stays one click. */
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
   *  message"). A REFUSAL is not a network failure: this application says why in `detail`, the one
   *  `application/problem+json` shape (the ruling of 2026-10-25), and `refusalSentence` reads it. The test above stays
   *  as the FALLBACK half - a plain `Error` names no sentence, so the shipped copy shows. The sentence below is
   *  `RevisionGuard.stale("note", "delete")`'s own, character for character. */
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
   *  counter the backend has to judge - no guard refusal can ever land at this call site today, so its reading of
   *  `detail` is pinned as text (the other refusals on this address do speak in `detail`, and the site now shows what
   *  they say). */
  /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)"): the two uses counted here are no longer in one file - both
     `refusalSentence(error) ||` sites travelled to ./useNoteConfirmHandlers.ts with the two confirms, so the count is
     taken over the pair: 0 in `useNoteNewAndDeleteDialogs.ts`, 2 in `useNoteConfirmHandlers.ts`; each shipped fallback
     sentence travels with its own site (1 / 1 on the two rows below). */
  it('both failure halves of this file read `detail` (G48: counted with split, never new RegExp)', () => {
    expect(occurrencesOf('refusalSentence(error) ||')).toBe(2);
    // the shipped copies are still there, as the fallback - not replaced
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D's leftover, the owner's "Yes all of it"), counted over the SAME halfPair:
    // the create half's fallback is the dictionary pair now - 1 site, in ./useNoteConfirmHandlers.ts - and the spelled
    // sentence is pinned as gone from both files of the pair. The row below is NOT moved: `Error deleting note
    // (id=...)` is named as a finding in `src/i18n/messages.test.ts`, not keyed by this act.
    expect(occurrencesOf('refusalSentence(error) ||')).toBe(2);
    expect(
      occurrencesOf(
        "msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error",
      ),
    ).toBe(1);
    expect(occurrencesOf("'URL was = ' + url + ' error = ' + error")).toBe(0);
    // RE-POINTED AT THE NEXT STOP 2026-11-07 (`R8.3`, census #4's twelve sentences, the owner's "Finish all the
    // sentences remaining"): the delete half is keyed now, the same shape as its create-half twin. The spelled backtick
    // sentence answers ZERO across the pair and the ASK answers ONE, in ./useNoteConfirmHandlers.ts. THE ENGLISH THE
    // DIALOG SHOWS IS UNCHANGED: `dialog.networkError.deleteNoteFailedPrefix.copy` + the identifier + ')' composes to
    // 'Error deleting note (id=n-1)', the string the value pin higher in this file still answers.
    expect(occurrencesOf('`Error deleting note (id=${noteId})`')).toBe(0);
    expect(occurrencesOf("msg('dialog.networkError.deleteNoteFailedPrefix.copy')")).toBe(1);
  });

  /** ONE ACCOUNT OF "is this folder one the delete marked", pinned as text (G48: counted with `split`, never `new
   *  RegExp`): the refusal added at P5.1 row 5's frontend half (2026-11-02, docs/P5.1-PLAN.md section 21 item 2) could
   *  have been a third inline `row.active` comparison - D26 rule 2 is why it was not. The one reading is
   *  `../trash/deletedSelection.ts`'s `folderRowIsDeleted`, the same one both move dialogs' picks and the menu grey-outs
   *  ask; this row pins that the half asks it ONCE and spells nothing itself. */
  /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)"): that ONE ask now sits in ./useNoteConfirmHandlers.ts - measured 0
     in the dialog half and 1 there; the two negative spellings answer 0 in BOTH files, which is what keeps D26 rule 2
     pinned after a move. */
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
