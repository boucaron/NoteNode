import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { ref } from 'vue';

import { useNoteNewAndDeleteDialogs, type NoteNewAndDeleteDeps } from './useNoteNewAndDeleteDialogs';
import type { NoteEditorPort } from './noteEditorPort';
import { useNotesStore } from '../../stores/notesStore';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import { noteStateLabel } from '../trash/trashLabels';
import { MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import dialogSource from './useNoteNewAndDeleteDialogs?raw';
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
  options: { selectNode?: string | null; rows?: Note[]; currentNote?: Note; showDeletedNotes?: boolean } = {},
): Harness => {
  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  const trash = useTrashStore();

  // Raised through the store that owns it (`NotesPanel.vue`'s own write path), and written on EVERY harness - the off
  // spelling is an action too - because two harnesses of one test share one pinia and one trash store.
  trash.setShowDeletedNotes(options.showDeletedNotes === true);

  treeStore.loadTree(nodeRecords());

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
   * RE-POINTED at P5.14 commit 4 (candidate D-30, the protected root, logs/p5_f112_answer_d30_ruling.txt). It used to
   * read 'requires a selected node, and its dialog stays OPEN when there is none - the shipped quirk, pinned not
   * fixed' and pinned an alert that is no longer written. Measured red first, the one row of 548 the change broke
   * (logs/p5_f162_c4_red_first.txt), then re-pointed rather than deleted: the case is still walked the same way
   * (New from the menu, nothing selected) and what is pinned now is the shipped answer - no alert, ONE post, and the
   * body carries NO parent key at all, which is the shape NoteService.createNote on the backend files on the tree's
   * root (backend commit e0d2d06). The dialog also CLOSES now: the refusal used to `return` before the then/catch
   * that closes it, and that asymmetry went away with the refusal instead of being preserved.
   */
  it('posts ONE note with no parent key when nothing is selected, and closes - the backend files it on the root', async () => {
    const h = makeHarness({ selectNode: null });

    // Opened first, because that is how the walk reaches it (New -> the menu).
    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('At The Root');
    await h.settle();

    expect(h.alerts).toEqual([]);
    expect(noteServiceMock.createNote).toHaveBeenCalledTimes(1);

    const payload = noteServiceMock.createNote.mock.calls[0]![0] as Note;

    expect('parentNotenodeId' in payload).toBe(false);
    expect(payload.parentNotenodeId).toBeUndefined();
    expect(payload.title).toBe('At The Root');
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
  });

  it('posts a note whose parent is the tree store selection, with no id yet', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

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

    await h.dialogs.confirmNewNote('No date named');
    await h.settle();

    const payload = noteServiceMock.createNote.mock.calls[0]![0] as Note;

    expect('createDate' in payload).toBe(true);
    expect(payload.createDate).toBe(null);
  });

  it('a created note lands at the FRONT of the rows, is selected, and is written into the editor', async () => {
    const h = makeHarness();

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

    await h.dialogs.confirmNewNote('Fresh');
    await h.settle();

    expect(h.notesStore.rows[0]!.revision).toBe(2);
    expect(h.notesStore.selected[0]!.revision).toBe(2);
    expect(h.editor.port.currentNote.value!.revision).toBe(2);
  });

  it('an answer of nothing still closes the dialog and changes no state', async () => {
    noteServiceMock.createNote.mockResolvedValue(null);
    const h = makeHarness();

    await h.dialogs.confirmNewNote('Fresh');
    await h.settle();

    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);
    expect(h.editor.written).toEqual([]);
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
  });

  it('a failed request closes the dialog and names the URL in the network-error dialog', async () => {
    noteServiceMock.createNote.mockRejectedValue(new Error('boom'));
    const h = makeHarness();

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
  it('both failure halves of this file read `detail` (G48: counted with split, never new RegExp)', () => {
    expect(dialogSource.split('refusalSentence(error) ||').length - 1).toBe(2);
    // the shipped copies are still there, as the fallback - not replaced
    expect(dialogSource.split("'URL was = ' + url + ' error = ' + error").length - 1).toBe(1);
    expect(dialogSource.split('Error deleting note (id=${noteId})').length - 1).toBe(1);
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
