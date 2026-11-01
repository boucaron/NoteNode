import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { ref } from 'vue';

import { useNoteRenameAndMoveDialogs, type NoteRenameAndMoveDeps } from './useNoteRenameAndMoveDialogs';
import type { NoteEditorPort } from './noteEditorPort';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';

/*
 * P4.5b — why this file exists, and what moved into it.
 *
 * The Rename note dialog and the Move note dialog — their visibility refs, the rename text input and their six
 * handlers — left `useNoteDialogs.ts` for `./useNoteRenameAndMoveDialogs.ts` when that file reached 393 lines,
 * past the D20 <= 250 budget for a non-test source file, and **D23** answered the question with SPLIT (the same
 * answer **D22** gave for `treeOps.ts`, executed as `P4.4d`). The two `describe` blocks below are `P4.5`'s
 * tests, verbatim: the same `it` names, the same assertions, the same fixtures, the same macrotask `settle()`.
 * What changed is which composable they drive — this half directly, instead of the whole note area — and where
 * the harness is spelled out, because harness a test file cannot reach is harness that silently stops pinning.
 *
 * Why a test at all: a move like that is invisible to every gate. Typecheck, lint, build, format:check and the
 * backend capture pair all stay green while a dialog stops opening, opens on the wrong condition, or patches the
 * wrong row. So the DECISIONS the handlers make are pinned here as data, driven through the real `treeStore` and
 * the real `notesStore` — the two stores `P4.4` put the state in — with only the request and the editor faked.
 *
 * One thing is deliberately NOT tested as if it were fixed: `confirmMoveNote` checks `currentNote` alone and
 * never the editor. The port's `openNote()` bundles both checks and the other three note handlers use it; the
 * move path deliberately does not, and the test below is what proves the difference was carried over rather than
 * "improved". (The other quirk `P4.5` pinned — `confirmNewNote` leaving its dialog OPEN when nothing is
 * selected — belongs to the New / Delete half and is pinned in `./useNoteNewAndDeleteDialogs.test.ts`.)
 *
 * The rung (gotcha **G46**): a unit test that composes the real stores, the real guard hook and the real
 * expressions. The request itself is proven by `src/api/client.test.ts`, which composes the three new
 * `NoteService` URIs; `vi.mock` stands in for it here so this file never pulls axios into a test outside
 * `src/api` (gotcha **G36**).
 */

/* ------------------------------------------------------------------ *
 * The request, stubbed (never axios — see the header).
 * ------------------------------------------------------------------ */

const noteServiceMock = vi.hoisted(() => ({
  createNote: vi.fn(),
  renameNote: vi.fn(),
  moveNote: vi.fn(),
  deleteNote: vi.fn(),
}));

vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));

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
 */
type GuardMode = 'run' | 'refuse' | 'defer';

interface GuardSpy {
  deps: Pick<NoteRenameAndMoveDeps, 'guard'>;
  calls: string[];
  deferred: Array<() => void>;
  rejected: string[];
  mode: GuardMode;
}

const makeGuard = (mode: GuardMode = 'run'): GuardSpy => {
  const calls: string[] = [];
  const deferred: Array<() => void> = [];
  const rejected: string[] = [];

  const guard = (action: () => void, options?: { onDiscardRejected?: () => void }) => {
    calls.push('guarded');

    if (mode === 'run') {
      action();
    } else if (mode === 'refuse') {
      options?.onDiscardRejected?.();
    } else {
      deferred.push(action);
    }
  };

  return { deps: { guard }, calls, deferred, rejected, mode };
};

/* ------------------------------------------------------------------ *
 * The wiring under test.
 * ------------------------------------------------------------------ */

interface Harness {
  dialogs: ReturnType<typeof useNoteRenameAndMoveDialogs>;
  editor: EditorSpy;
  guard: GuardSpy;
  treeStore: ReturnType<typeof useTreeStore>;
  notesStore: ReturnType<typeof useNotesStore>;
  networkErrors: string[];
  nodeLookups: string[];
  alerts: string[];
  /** Drain the `.then/.catch` chain the moved handlers build but do not return: `confirmNoteRename`,
   *  `confirmNewNote` and `confirmMoveNote` are NOT `async`, they chain on the request promise and hand back
   *  `undefined`, so awaiting the call does NOT await the response. `confirmDeleteNote` is `async` and does
   *  not need it — that difference is the shipped shape, not a test artifact. */
  settle: () => Promise<void>;
}

const makeHarness = (
  options: { guardMode?: GuardMode; selectNode?: string | null; rows?: Note[]; currentNote?: Note } = {},
): Harness => {
  const treeStore = useTreeStore();
  const notesStore = useNotesStore();

  treeStore.loadTree(nodeRecords());

  if (options.selectNode !== undefined) {
    treeStore.selectNodeKey(options.selectNode);
  } else {
    treeStore.selectNodeKey('root-1');
  }

  const current = options.currentNote ?? openNoteFixture();
  notesStore.applyLoadedNotes(options.rows ?? [current, note('n-2')]);

  const editor = makeEditor(current);
  const guard = makeGuard(options.guardMode ?? 'run');
  const networkErrors: string[] = [];
  const nodeLookups: string[] = [];

  const dialogs = useNoteRenameAndMoveDialogs({
    ...guard.deps,
    treeStore,
    notesStore,
    editor: editor.port,
    findAndSelectNode: (nodeKey, noteKey) => {
      nodeLookups.push(`${nodeKey}/${noteKey}`);
    },
    showNetworkError: (message) => {
      networkErrors.push(message);
    },
  });

  return {
    dialogs,
    editor,
    guard,
    treeStore,
    notesStore,
    networkErrors,
    nodeLookups,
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
  noteServiceMock.deleteNote.mockImplementation(async () => ({ ok: true }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/* ------------------------------------------------------------------ *
 * Rename note
 * ------------------------------------------------------------------ */

describe('the Rename note dialog', () => {
  it('opens only when a note is actually on screen, prefilled with its title', () => {
    const h = makeHarness();

    h.dialogs.handleRenameNote();

    expect(h.dialogs.renameNoteDialogVisible.value).toBe(true);
    expect(h.dialogs.renameNoteInput.value).toBe('Note n-1');
  });

  it('does not open when there is no note to rename', () => {
    const h = makeHarness();
    h.editor.setLive(false);

    h.dialogs.handleRenameNote();

    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
  });

  /* ASK 29 (29d B reached this entry too: your answer was the whole set of note entries, not `Delete` alone). The
     `Rename` entry is dark over a deleted note in both surfaces, and this handler refuses on the same one account
     because its own tooltip advertises the two openers a grey-out cannot grey out - `Alt+R` / `Cmd+R` and `F2`, both
     wired in `src/features/navigation/useShortcuts.ts`. */
  it('ASK 29 (29a C): a MARKED note on screen raises no rename dialog and sends no request', () => {
    const h = makeHarness({ currentNote: note('n-1', { active: false }) });

    h.dialogs.handleRenameNote();

    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.renameNote).not.toHaveBeenCalled();
  });

  it('ASK 29 (29a C): a MARKED row picked in the table blocks it while a live note is on screen', () => {
    const h = makeHarness();
    h.notesStore.selectRow(note('n-1', { active: false }));

    h.dialogs.handleRenameNote();

    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.renameNote).not.toHaveBeenCalled();
  });

  it('ASK 29 at rest: two live handles still open it, prefilled as before', () => {
    const h = makeHarness();
    h.notesStore.selectRow(note('n-1'));

    h.dialogs.handleRenameNote();

    expect(h.dialogs.renameNoteDialogVisible.value).toBe(true);
    expect(h.dialogs.renameNoteInput.value).toBe('Note n-1');
  });

  it('an empty title alerts, closes the dialog and sends no request', async () => {
    const h = makeHarness();

    await h.dialogs.confirmNoteRename('   ');
    await h.settle();

    expect(h.alerts).toEqual(['The title cannot be empty!']);
    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.renameNote).not.toHaveBeenCalled();
  });

  it('sends the rename through NoteService on the note that is open, and closes the dialog', async () => {
    const h = makeHarness();

    await h.dialogs.confirmNoteRename('Renamed on screen');
    await h.settle();

    // P5.7: the rename names the counter the editor's open note carries (the fixture's 0).
    expect(noteServiceMock.renameNote).toHaveBeenCalledWith('n-1', 'Renamed on screen', 0);
    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
    expect(h.networkErrors).toEqual([]);
    /* THE ADOPTION PIN, read on BOTH rows this handler writes (docs/P5-PLAN.md section 6 row 5): the table row and the
       editor's own note. The answer here names no counter, so the guarded write's own rule applies - one above the
       claim. A row left holding 0 is refused by its own next save / rename / move / delete. */
    expect(h.notesStore.rows[0]!.revision).toBe(1);
    expect(h.editor.port.openNote()!.revision).toBe(1);
  });

  it('patches the row with the EDITOR baseline, not the stored one — the shipped "we can rename before saving"', async () => {
    const h = makeHarness();
    // editor baseline differs from the row's stored content on purpose
    expect(h.editor.port.contentBaseline.value).toBe('live editor text');
    expect(h.notesStore.rows[0]!.content).toBe('stored content of n-1');

    await h.dialogs.confirmNoteRename('Renamed');
    await h.settle();

    expect(h.notesStore.rows[0]!.title).toBe('Renamed');
    expect(h.notesStore.rows[0]!.content).toBe('live editor text');
  });

  it('a patch that finds no row logs it and does NOT invent a row', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = makeHarness({ rows: [note('somewhere-else')] });
    // `openNote()` still answers n-1 while the table holds a different note — the pre-existing shape
    expect(h.notesStore.findRow('n-1')).toBeUndefined();

    await h.dialogs.confirmNoteRename('Renamed');
    await h.settle();

    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['somewhere-else']);
    expect(error).toHaveBeenCalledWith('After save - cannot find the row in the list to update...');
  });

  it('a failed request closes the dialog and raises the network-error dialog with the URL text it always showed', async () => {
    noteServiceMock.renameNote.mockRejectedValue(new Error('boom'));
    const h = makeHarness();

    await h.dialogs.confirmNoteRename('Renamed');
    await h.settle();

    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
    expect(h.networkErrors).toEqual(['URL was = /api/notes/n-1/rename error = Error: boom']);
    expect(h.notesStore.rows[0]!.title).toBe('Note n-1');
  });

  /** NEW 2026-10-30, your word after the live two-tab walk ("a network error but not the message"): the shipped URL text is
   *  now the FALLBACK, and a refusal shows what the server wrote instead. The sentence is `RevisionGuard.stale("note",
   *  "rename")`'s own, character for character; the URL text is not lost, it stays in `console.error`. */
  it('a rename refused as stale shows the sentence the server wrote and patches no row', async () => {
    const sentence = 'This note has been changed by someone else since it was last seen: the rename was refused.';
    noteServiceMock.renameNote.mockRejectedValue({ response: { data: { detail: sentence } } });
    const h = makeHarness();

    await h.dialogs.confirmNoteRename('Renamed over a race');
    await h.settle();

    expect(h.networkErrors).toEqual([sentence]);
    expect(h.notesStore.rows[0]!.title).toBe('Note n-1');
    expect(h.notesStore.rows[0]!.revision).toBe(0);
    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
  });

  it('cancel closes it and writes nothing', () => {
    const h = makeHarness();

    h.dialogs.renameNoteDialogVisible.value = true;
    h.dialogs.cancelNoteRename();

    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.renameNote).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ *
 * Move note — the guarded dialog
 * ------------------------------------------------------------------ */

describe('the Move note dialog', () => {
  it('opens through the shared guard, and only when a note is on screen', () => {
    const h = makeHarness();

    h.dialogs.handleMoveNote();

    expect(h.guard.calls).toEqual(['guarded']);
    expect(h.dialogs.moveNoteDialogVisible.value).toBe(true);
  });

  it('a Cancel from the guard means the dialog never opens (the action runs inside the guard, not around it)', () => {
    const h = makeHarness({ guardMode: 'refuse' });

    h.dialogs.handleMoveNote();

    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
  });

  it('with no note open the guarded action runs and still opens nothing', () => {
    const h = makeHarness();
    h.editor.setLive(false);

    h.dialogs.handleMoveNote();

    expect(h.guard.deferred).toHaveLength(0);
    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
  });

  it('clears the tree store move target when it opens, so a new move cannot inherit the last one (D-1)', () => {
    const h = makeHarness();

    h.treeStore.selectMoveTarget('child-1');
    expect(h.treeStore.moveTargetKey).toBe('child-1');

    h.dialogs.handleMoveNote();

    expect(h.treeStore.moveTargetKey).toBe(null);
  });

  it('with no node picked it alerts and sends no request', async () => {
    const h = makeHarness();

    h.treeStore.selectMoveTarget(null);
    await h.dialogs.confirmMoveNote();
    await h.settle();

    expect(h.alerts).toEqual(['Please select a node on which to move !']);
    expect(noteServiceMock.moveNote).not.toHaveBeenCalled();
    // the tail `moveNoteDialogVisible.value = false` closes it on this path too
    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
  });

  it('moves onto the node the tree holds, patches the row, and re-opens the note through the row path', async () => {
    const h = makeHarness();

    h.treeStore.selectMoveTarget('child-1');
    await h.dialogs.confirmMoveNote();
    await h.settle();

    expect(noteServiceMock.moveNote).toHaveBeenCalledWith('n-1', 'child-1', 0);
    expect(h.notesStore.rows[0]!.parentNotenodeId).toBe('child-1');
    // P5.7: the moved row carries the counter the ANSWER carries (no counter named -> one above the claim), the same
    // adoption the rename above pins. A moved row left on its old number cannot be saved without a 409 about itself.
    expect(h.notesStore.rows[0]!.revision).toBe(1);
    expect(h.nodeLookups).toEqual(['child-1/n-1']);
    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
  });

  /* THE SAME JOB ON THE NOTE TWIN (your word of 2026-10-31: item 26's answer (b), given to the FOLDER move on
   * 2026-10-30 first). The
   * pick here is `root-1`, the folder `n-1` ALREADY hangs under on this file's own fixture, so the backend has nothing to
   * write and answers 204 with no body. What this half must not do is adopt a row that was never described. */
  it('a move to the folder the note already hangs under writes nothing: no counter, no stamp, no re-open', async () => {
    noteServiceMock.moveNote.mockResolvedValue(undefined); // the 204 half carries no body
    const h = makeHarness();

    h.treeStore.selectMoveTarget('root-1');
    h.notesStore.rows[0]!.lastChangedBy = 'known-author';
    h.notesStore.rows[0]!.lastChangedAt = '2026-10-30T20:00:00.000Z';

    await h.dialogs.confirmMoveNote();
    await h.settle();

    expect(noteServiceMock.moveNote).toHaveBeenCalledWith('n-1', 'root-1', 0);
    // The row keeps everything it had: the parent it already had, the counter it already had - so the next save, rename,
    // delete or move of this note is still writable - and the stamp nobody wrote.
    expect(h.notesStore.rows[0]!.parentNotenodeId).toBe('root-1');
    expect(h.notesStore.rows[0]!.revision).toBe(0);
    expect(h.notesStore.rows[0]!.lastChangedBy).toBe('known-author');
    expect(h.notesStore.rows[0]!.lastChangedAt).toBe('2026-10-30T20:00:00.000Z');
    // No tree re-read and no note re-open for a note that never moved, and no refusal dialog - nothing went wrong.
    expect(h.nodeLookups).toEqual([]);
    expect(h.networkErrors).toEqual([]);
    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
  });

  it('a 204 that arrives as an empty string is the same answer - no row, so nothing is written on this side', async () => {
    noteServiceMock.moveNote.mockResolvedValue('');
    const h = makeHarness();

    h.treeStore.selectMoveTarget('root-1');
    await h.dialogs.confirmMoveNote();
    await h.settle();

    expect(h.notesStore.rows[0]!.parentNotenodeId).toBe('root-1');
    expect(h.notesStore.rows[0]!.revision).toBe(0);
    expect(h.nodeLookups).toEqual([]);
    expect(h.networkErrors).toEqual([]);
  });

  it('a moved note that is not in the list is reported and re-opens nothing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = makeHarness({ rows: [note('different-table')] });

    h.treeStore.selectMoveTarget('child-1');
    await h.dialogs.confirmMoveNote();
    await h.settle();

    expect(noteServiceMock.moveNote).toHaveBeenCalled();
    expect(h.nodeLookups).toEqual([]);
    expect(error).toHaveBeenCalledWith('After move - cannot find note in list to update...');
  });

  it('a failed move names the move URL in the network-error dialog and leaves the row where it was', async () => {
    noteServiceMock.moveNote.mockRejectedValue(new Error('boom'));
    const h = makeHarness();

    h.treeStore.selectMoveTarget('child-1');
    await h.dialogs.confirmMoveNote();
    await h.settle();

    expect(h.networkErrors).toEqual(['URL was = /api/notes/n-1/move/child-1 error = Error: boom']);
    expect(h.notesStore.rows[0]!.parentNotenodeId).toBe('root-1');
    expect(h.nodeLookups).toEqual([]);
  });

  /** THE MOVE TWIN OF THE SAME RULE (2026-10-30, your word): `RevisionGuard.stale("note", "move")`'s own sentence, and the
   *  row keeps both its parent and its counter because nothing was written. */
  it('a move refused as stale shows the move sentence and leaves the row where it hung', async () => {
    const sentence = 'This note has been changed by someone else since it was last seen: the move was refused.';
    noteServiceMock.moveNote.mockRejectedValue({ response: { data: { detail: sentence } } });
    const h = makeHarness();

    h.treeStore.selectMoveTarget('child-1');
    await h.dialogs.confirmMoveNote();
    await h.settle();

    expect(h.networkErrors).toEqual([sentence]);
    expect(h.notesStore.rows[0]!.parentNotenodeId).toBe('root-1');
    expect(h.notesStore.rows[0]!.revision).toBe(0);
    expect(h.nodeLookups).toEqual([]);
    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
  });

  it('the move path checks the NOTE only — no editor check (the deviation the port header names)', async () => {
    const h = makeHarness();
    h.editor.setLive(false); // no live editor…
    expect(h.editor.port.openNote()).toBe(null);

    h.treeStore.selectMoveTarget('child-1');
    await h.dialogs.confirmMoveNote();
    await h.settle();

    // …and the move still goes ahead, exactly as `Browse.vue` wrote it - claim and all (`currentNote.revision`).
    expect(noteServiceMock.moveNote).toHaveBeenCalledWith('n-1', 'child-1', 0);
  });

  it('cancel closes it and moves nothing', () => {
    const h = makeHarness();

    h.dialogs.moveNoteDialogVisible.value = true;
    h.dialogs.cancelMoveNote();

    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.moveNote).not.toHaveBeenCalled();
  });
});
