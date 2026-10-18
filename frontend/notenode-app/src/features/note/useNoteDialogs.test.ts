import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { ref } from 'vue';

import { useNoteDialogs, type NoteDialogDeps } from './useNoteDialogs';
import type { NoteEditorPort } from './noteEditorPort';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';
// Vite `?raw` (the `src/api/client.test.ts` pattern): "the eleven dialog refs left the view" is a claim
// about source text, and the text is the evidence.
import noteDialogsSource from './useNoteDialogs?raw';
import browseSource from '../../views/Browse.vue?raw';

/*
 * P4.5 — why this test exists.
 *
 * The four note dialogs (Rename / New / Delete / Move) and their twelve handlers moved out of `Browse.vue`
 * into this composable. A move like that is invisible to every gate: typecheck, lint, build, format and the
 * backend capture pair all stay green while a dialog stops opening, opens on the wrong condition, or patches
 * the wrong row. So the DECISIONS the moved handlers make are pinned here as data, driven through the real
 * `treeStore` and the real `notesStore` — the two stores `P4.4` put the state in — with only the request and
 * the editor faked.
 *
 * Two things are deliberately NOT tested as if they were fixed:
 *  - `confirmNewNote`'s "no node selected" path still leaves its dialog OPEN (`alert` + `return`, before the
 *    `then/catch` that closes it). That is the shipped behaviour of `Browse.vue`'s handler, reproduced on
 *    purpose — `P4` is behaviour-preserving (`docs/P4-PLAN.md` §C).
 *  - `confirmMoveNote` checks `currentNote` alone and never the editor. The port's `openNote()` bundles both
 *    checks and the other three note handlers use it; the move path deliberately does not, and the test
 *    below is what proves the difference was carried over rather than "improved".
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
  saveNote: vi.fn(),
  renameNote: vi.fn(),
  moveNote: vi.fn(),
  deleteNote: vi.fn(),
}));

vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));

/** Built from pieces (G36): the Stage-6 axios gate greps `src` for the axios import and must find it in
 *  `src/api/**` only. An assertion spelling the literal out would match its own test file. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";

/* ------------------------------------------------------------------ *
 * Fixtures.
 * ------------------------------------------------------------------ */

const nodeRecords = (): NoteNode[] => [
  { id: 'root-1', name: 'Documentation', parentId: null, createDate: null, active: true },
  { id: 'child-1', name: 'Deep reports', parentId: 'root-1', createDate: null, active: true },
];

const note = (id: string, overrides: Partial<Note> = {}): Note => ({
  id,
  title: `Note ${id}`,
  content: `stored content of ${id}`,
  parentNotenodeId: 'root-1',
  createDate: '2026-10-18T00:00:00.000Z',
  active: true,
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
  deps: Pick<NoteDialogDeps, 'guard'>;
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
  dialogs: ReturnType<typeof useNoteDialogs>;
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

  const dialogs = useNoteDialogs({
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

  noteServiceMock.saveNote.mockReset();
  noteServiceMock.renameNote.mockReset();
  noteServiceMock.moveNote.mockReset();
  noteServiceMock.deleteNote.mockReset();

  // The moved handlers log the way `Browse.vue` did; silence it so the run output stays readable. Tests that
  // assert a diagnostic re-spy the same method.
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});

  // defaults: every write answers with the row it was given, and `saveNote` answers the id + the stored body
  // the BACKEND would have produced, so "what the dialog posts" and "what the editor is re-loaded with" stay
  // two different values a test can tell apart.
  noteServiceMock.saveNote.mockImplementation(async (payload: Note) => ({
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

    expect(noteServiceMock.renameNote).toHaveBeenCalledWith('n-1', 'Renamed on screen');
    expect(h.dialogs.renameNoteDialogVisible.value).toBe(false);
    expect(h.networkErrors).toEqual([]);
  });

  it('patches the row with the EDITOR baseline, not the stored one — the shipped "we can rename before saving"', async () => {
    const h = makeHarness();
    // editor baseline differs from the row's stored content on purpose
    expect(h.editor.port.contentBaseline.value).toBe('live editor text');
    expect(h.notesStore.rows[0].content).toBe('stored content of n-1');

    await h.dialogs.confirmNoteRename('Renamed');
    await h.settle();

    expect(h.notesStore.rows[0].title).toBe('Renamed');
    expect(h.notesStore.rows[0].content).toBe('live editor text');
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
    expect(h.notesStore.rows[0].title).toBe('Note n-1');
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
 * New note
 * ------------------------------------------------------------------ */

describe('the New note dialog', () => {
  it('an empty title alerts and closes the dialog', async () => {
    const h = makeHarness();

    await h.dialogs.confirmNewNote('');
    await h.settle();

    expect(h.alerts).toEqual(['The title cannot be empty!']);
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.saveNote).not.toHaveBeenCalled();
  });

  it('requires a selected node, and its dialog stays OPEN when there is none — the shipped quirk, pinned not fixed', async () => {
    const h = makeHarness({ selectNode: null });

    // Opened first, because that is how the walk reaches it (New → the menu). The empty-title path closes the
    // dialog explicitly; this branch `return`s before any close, so the dialog stays open. That asymmetry is
    // `Browse.vue`'s shipped behaviour, not an artefact of the move.
    h.dialogs.handleNewNote();
    await h.dialogs.confirmNewNote('Orphan');
    await h.settle();

    expect(h.alerts).toEqual(['Please select a node before']);
    expect(noteServiceMock.saveNote).not.toHaveBeenCalled();
    expect(h.dialogs.newNoteDialogVisible.value).toBe(true);
  });

  it('posts a note whose parent is the tree store selection, with no id yet', async () => {
    const h = makeHarness({ selectNode: 'child-1' });

    await h.dialogs.confirmNewNote('A new note');
    await h.settle();

    const payload = noteServiceMock.saveNote.mock.calls[0]![0] as Note;

    expect(payload.id).toBe(null);
    expect(payload.title).toBe('A new note');
    expect(payload.parentNotenodeId).toBe('child-1');
    expect(payload.content).toBe('');
    expect(payload.active).toBe(true);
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

  it('an answer of nothing still closes the dialog and changes no state', async () => {
    noteServiceMock.saveNote.mockResolvedValue(null);
    const h = makeHarness();

    await h.dialogs.confirmNewNote('Fresh');
    await h.settle();

    expect(h.notesStore.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);
    expect(h.editor.written).toEqual([]);
    expect(h.dialogs.newNoteDialogVisible.value).toBe(false);
  });

  it('a failed request closes the dialog and names the URL in the network-error dialog', async () => {
    noteServiceMock.saveNote.mockRejectedValue(new Error('boom'));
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
    expect(noteServiceMock.saveNote).not.toHaveBeenCalled();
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

  it('deletes through NoteService, splices the row, clears the editor and drops currentNote', async () => {
    const h = makeHarness();

    await h.dialogs.confirmDeleteNote();
    await h.settle();

    expect(noteServiceMock.deleteNote).toHaveBeenCalledWith('n-1');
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

    expect(noteServiceMock.moveNote).toHaveBeenCalledWith('n-1', 'child-1');
    expect(h.notesStore.rows[0].parentNotenodeId).toBe('child-1');
    expect(h.nodeLookups).toEqual(['child-1/n-1']);
    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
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
    expect(h.notesStore.rows[0].parentNotenodeId).toBe('root-1');
    expect(h.nodeLookups).toEqual([]);
  });

  it('the move path checks the NOTE only — no editor check (the deviation the port header names)', async () => {
    const h = makeHarness();
    h.editor.setLive(false); // no live editor…
    expect(h.editor.port.openNote()).toBe(null);

    h.treeStore.selectMoveTarget('child-1');
    await h.dialogs.confirmMoveNote();
    await h.settle();

    // …and the move still goes ahead, exactly as `Browse.vue` wrote it
    expect(noteServiceMock.moveNote).toHaveBeenCalledWith('n-1', 'child-1');
  });

  it('cancel closes it and moves nothing', () => {
    const h = makeHarness();

    h.dialogs.moveNoteDialogVisible.value = true;
    h.dialogs.cancelMoveNote();

    expect(h.dialogs.moveNoteDialogVisible.value).toBe(false);
    expect(noteServiceMock.moveNote).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ *
 * The shape of the move, pinned from source text
 * ------------------------------------------------------------------ */

describe('the move left the view (Browse.vue no longer owns this area)', () => {
  it('the composable declares the four visibility refs and the two text inputs it hands back', () => {
    const visible = [...noteDialogsSource.matchAll(/^ *const (\w+DialogVisible) = ref\(false\);$/gm)].map(
      (match) => match[1],
    );
    const inputs = [...noteDialogsSource.matchAll(/^ *const (\w+Input) = ref\(''\);$/gm)].map((match) => match[1]);

    expect(visible).toEqual([
      'renameNoteDialogVisible',
      'newNoteDialogVisible',
      'deleteNoteDialogVisible',
      'moveNoteDialogVisible',
    ]);
    expect(inputs).toEqual(['renameNoteInput', 'newNoteInput']);
  });

  it('and Browse.vue declares none of the eleven refs that moved', () => {
    for (const name of [
      'renameNoteDialogVisible',
      'renameNoteInput',
      'newNoteDialogVisible',
      'newNoteInput',
      'deleteNoteDialogVisible',
      'moveNoteDialogVisible',
      'newNodeDialogVisible',
      'newNodeInput',
      'deleteNodeDialogVisible',
      'renameNodeDialogVisible',
      'renameNodeInput',
    ]) {
      expect(browseSource, name).not.toContain(`const ${name} = ref(`);
    }
  });

  it('the three note writes are NoteService calls on the shared client — this file never reaches axios', () => {
    expect(noteDialogsSource).toContain("import { NoteService } from '../../api/endpoints/noteService';");
    expect(noteDialogsSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(noteDialogsSource).not.toContain('../api/client');

    for (const call of [
      'NoteService.renameNote(',
      'NoteService.moveNote(',
      'NoteService.saveNote(',
      'NoteService.deleteNote(',
    ]) {
      expect(noteDialogsSource).toContain(call);
    }
  });
});
