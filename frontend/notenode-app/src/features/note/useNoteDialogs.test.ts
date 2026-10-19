import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { ref } from 'vue';

import { useNoteDialogs, type NoteDialogDeps } from './useNoteDialogs';
import type { NoteEditorPort } from './noteEditorPort';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import type { Note } from '../../models/Note';
// Vite `?raw` (the `src/api/client.test.ts` pattern): "the eleven dialog refs left the view" is a claim
// about source text, and the text is the evidence. P4.5b moved that text into three files, so the claim is
// now read out of all three.
import noteDialogsSource from './useNoteDialogs?raw';
import noteEditHalfSource from './useNoteRenameAndMoveDialogs?raw';
import noteRowSetHalfSource from './useNoteNewAndDeleteDialogs?raw';
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now

/*
 * P4.5b — what this file pins now that the dialogs live in two halves.
 *
 * `P4.5` wrote this file as one 706-line unit: the four note dialogs' decisions, plus the source-text proof
 * that the area had left `Browse.vue`. `D23` (docs/P4-PLAN.md §B) answered the line-budget question with
 * SPLIT, so the four dialogs and their twelve handlers now live in `./useNoteRenameAndMoveDialogs.ts` (Rename
 * + Move) and `./useNoteNewAndDeleteDialogs.ts` (New + Delete), and the `describe` blocks that pinned their
 * decisions moved with them — verbatim, same `it` names, same assertions, same fixtures, in
 * `useNoteRenameAndMoveDialogs.test.ts` and `useNoteNewAndDeleteDialogs.test.ts`. Nothing was renamed,
 * softened or dropped: `npm test` on the `P4.5a` tree and on this one drives the same 20 note-dialog tests.
 *
 * What stays here is the proof the split did not lose anything:
 *  - the source-text pins, re-pointed from one file to the three that now hold the area. Their `it` titles are
 *    kept exactly as `P4.5` wrote them; only what they read changed, and each body gained the assertions the
 *    split needs (the composer declares none of the refs and makes no request; each half's deps are exactly
 *    what its handlers read).
 *  - a new one, because a composer that merges two halves is exactly the place a name can vanish: every name
 *    `Browse.vue` destructures from `useNoteDialogs` has to be a key of what this composable returns, or the
 *    view stops compiling (gotcha **G39**'s `TS18004`). It is pinned by reading `Browse.vue`'s own destructure
 *    block out of `browseSource` — the claim is checked against the consumer, not against this file's wish.
 *
 * The rung (gotcha **G46**): these are source-text claims, so the source text IS the evidence; the behavioural
 * claims behind the moved handlers are pinned in the two half files, which compose the real `treeStore` and the
 * real `notesStore` and fake only the request and the editor.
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

/* ------------------------------------------------------------------ *
 * The composer, driven with the deps `Browse.vue` supplies.
 * ------------------------------------------------------------------ */

/** Built from pieces (G36): the Stage-6 axios gate greps `src` for the axios import and must find it in
 *  `src/api/**` only. An assertion spelling the literal out would match its own test file. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";
const NOTE_SERVICE_IMPORT_TEXT = ['import { NoteService }', " from '../../api/endpoints/noteService';"].join('');

/** The names `Browse.vue` lists in the `const { … } = useNoteDialogs({ … })` it still writes. Read out of the
 *  consumer's own source, because that is the side a dropped name would break. */
const destructuresFrom = (source: string, composableCall: string) => {
  const closing = source.indexOf(`} = ${composableCall}({`);
  const opening = source.lastIndexOf('const {', closing);

  if (closing < 0 || opening < 0) {
    throw new Error(`no \`const { … } = ${composableCall}({ … })\` block in the source`);
  }

  return source
    .slice(opening + 'const {'.length, closing)
    .split('\n')
    .map((line) => line.trim().replace(/,$/, ''))
    .filter((line) => line.length > 0);
};

const makeComposerHarness = () => {
  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  const currentNote = ref<Note | null>(null);
  const contentBaseline = ref('');

  const editor: NoteEditorPort = {
    currentNote,
    contentBaseline,
    openNote: () => null,
    writeContent: () => {},
    loadRowContent: () => {},
  };

  const deps: NoteDialogDeps = {
    guard: (action) => action(),
    treeStore,
    notesStore,
    editor,
    findAndSelectNode: () => {},
    showNetworkError: () => {},
  };

  return { deps, dialogs: useNoteDialogs(deps) };
};

beforeEach(() => {
  setActivePinia(createPinia());

  noteServiceMock.saveNote.mockReset();
  noteServiceMock.renameNote.mockReset();
  noteServiceMock.moveNote.mockReset();
  noteServiceMock.deleteNote.mockReset();
});

/* ------------------------------------------------------------------ *
 * The shape of the area, pinned from source text
 * ------------------------------------------------------------------ */

describe('the note dialogs live in two halves, and the composer is still their only entry point', () => {
  it('the composable declares the four visibility refs and the two text inputs it hands back', () => {
    const declared = (source: string) => ({
      visible: [...source.matchAll(/^ *const (\w+DialogVisible) = ref\(false\);$/gm)].map((match) => match[1]),
      inputs: [...source.matchAll(/^ *const (\w+Input) = ref\(''\);$/gm)].map((match) => match[1]),
    });
    const composer = declared(noteDialogsSource);
    const editHalf = declared(noteEditHalfSource);
    const rowSetHalf = declared(noteRowSetHalfSource);

    expect(composer).toEqual({ visible: [], inputs: [] });
    expect(editHalf.visible).toEqual(['renameNoteDialogVisible', 'moveNoteDialogVisible']);
    expect(editHalf.inputs).toEqual(['renameNoteInput']);
    expect(rowSetHalf.visible).toEqual(['newNoteDialogVisible', 'deleteNoteDialogVisible']);
    expect(rowSetHalf.inputs).toEqual(['newNoteInput']);

    // The union is still the same set `P4.5` recorded — four visibility refs and two inputs, no more, no less.
    expect([...editHalf.visible, ...rowSetHalf.visible].sort()).toEqual([
      'deleteNoteDialogVisible',
      'moveNoteDialogVisible',
      'newNoteDialogVisible',
      'renameNoteDialogVisible',
    ]);
    expect([...editHalf.inputs, ...rowSetHalf.inputs].sort()).toEqual(['newNoteInput', 'renameNoteInput']);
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
    for (const [name, source] of [
      ['useNoteDialogs.ts', noteDialogsSource],
      ['./useNoteRenameAndMoveDialogs.ts', noteEditHalfSource],
      ['./useNoteNewAndDeleteDialogs.ts', noteRowSetHalfSource],
    ] as const) {
      expect(source, name).not.toContain(AXIOS_IMPORT_TEXT);
      expect(source, name).not.toContain('../api/client');
    }

    // The composer holds no request and no handler: it only merges. The writes live where the handlers do.
    expect(noteDialogsSource).not.toContain(NOTE_SERVICE_IMPORT_TEXT);
    expect(noteEditHalfSource).toContain(NOTE_SERVICE_IMPORT_TEXT);
    expect(noteRowSetHalfSource).toContain(NOTE_SERVICE_IMPORT_TEXT);

    const callsIn = (source: string) =>
      ['NoteService.renameNote(', 'NoteService.moveNote(', 'NoteService.saveNote(', 'NoteService.deleteNote(']
        .filter((call) => source.includes(call))
        .map((call) => call.replace('NoteService.', '').replace('(', ''));

    expect(callsIn(noteEditHalfSource)).toEqual(['renameNote', 'moveNote']);
    expect(callsIn(noteRowSetHalfSource)).toEqual(['saveNote', 'deleteNote']);
    expect(callsIn(noteDialogsSource)).toEqual([]);
  });

  it('the two halves take only the deps their handlers read, and the composer still declares the whole set', () => {
    const propsOf = (source: string, marker: string) => {
      const start = source.indexOf(marker);
      const block = source.slice(start, source.indexOf('\n}', start));

      return [...block.matchAll(/^ {2}(\w+):/gm)].map((match) => match[1]);
    };

    expect(propsOf(noteDialogsSource, 'export interface NoteDialogDeps {')).toEqual([
      'guard',
      'treeStore',
      'notesStore',
      'editor',
      'findAndSelectNode',
      'showNetworkError',
    ]);
    expect(propsOf(noteEditHalfSource, 'export interface NoteRenameAndMoveDeps {')).toEqual([
      'guard',
      'treeStore',
      'notesStore',
      'editor',
      'findAndSelectNode',
      'showNetworkError',
    ]);
    // The create / delete half never raises the unsaved-changes dialog and never jumps to another node.
    expect(propsOf(noteRowSetHalfSource, 'export interface NoteNewAndDeleteDeps {')).toEqual([
      'treeStore',
      'notesStore',
      'editor',
      'showNetworkError',
    ]);
  });
});

/* ------------------------------------------------------------------ *
 * The composer survives the cut (G39 / TS18004)
 * ------------------------------------------------------------------ */

describe('the composer still hands Browse.vue every name it destructures', () => {
  it('Browse.vue destructures 18 names from useNoteDialogs, and the composer answers all 18', () => {
    const names = destructuresFrom(browseSource, 'useNoteDialogs');
    const { dialogs } = makeComposerHarness();

    expect(names).toHaveLength(18);
    expect(names).toEqual([
      'renameNoteDialogVisible',
      'renameNoteInput',
      'handleRenameNote',
      'confirmNoteRename',
      'cancelNoteRename',
      'newNoteDialogVisible',
      'newNoteInput',
      'handleNewNote',
      'confirmNewNote',
      'cancelNewNote',
      'deleteNoteDialogVisible',
      'handleDeleteNote',
      'confirmDeleteNote',
      'cancelDeleteNote',
      'moveNoteDialogVisible',
      'handleMoveNote',
      'confirmMoveNote',
      'cancelMoveNote',
    ]);

    for (const name of names) {
      expect(dialogs, name).toHaveProperty(name);
    }

    // Nothing extra either: the merge adds no name `Browse.vue` did not already ask for, so the final view
    // collapse has the same 18 to account for.
    expect(Object.keys(dialogs).sort()).toEqual([...names].sort());
  });

  it('the two halves between them declare exactly the 18 handlers and refs the composer merges', () => {
    const exported = (source: string) => [...source.matchAll(/^ {4}(\w+),$/gm)].map((match) => match[1]!).sort();

    expect([...exported(noteEditHalfSource), ...exported(noteRowSetHalfSource)].sort()).toEqual(
      Object.keys(makeComposerHarness().dialogs).sort(),
    );
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});
