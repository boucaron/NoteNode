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
import noteConfirmHandlersSource from './useNoteConfirmHandlers?raw';
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
// Re-pointed by P4.collapse-2d (docs/P4-PLAN.md sec E.1, decision D-17): the four NOTE dialogs' markup left
// BrowseView.vue for src/components/BrowseNoteDialogs.vue, which is fed ONE prop typed to the 15 names its own
// markup reads. The title binding this file pins moved there, and it is counted on that file's `<template>` slice:
// its header QUOTES the old `:title="renameInput"` spelling it replaced, so a whole-file count reads 2 (G50).
import browseNoteDialogsSource from '../../components/BrowseNoteDialogs.vue?raw';
// Re-pointed by `P4.collapse-2h` (docs/P4-PLAN.md sec E.1): the CONSUMER of this composer left BrowseView.vue's
// setup body for src/features/browse/useBrowseDialogViews.ts (the dialog half), reached through
// src/features/browse/useBrowseComposition.ts. `destructuresFrom` reads the consumer side - the side a dropped name
// would break - so it reads the dialog half now, and the composition + the view are pinned by what they do NOT
// contain. RE-POINTED, never dropped, never softened.
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';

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
  createNote: vi.fn(),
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

/** A file's `<template> ... </template>` block only: a binding count is markup, not the prose a `2d` header writes
 *  about the markup it moved (G50). Same helper `BrowseChrome.test.ts` and `BrowseDialogs.test.ts` use. */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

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

/** The CALL-shaped count (G50: call-shaped, never a bare name - `2h`'s two new files NAME the composers they hand
 *  back in their headers, so only the closing of a real call answers). Counted with `split` (G48). */
const countsOfCall = (source: string) => source.split('} = useNoteDialogs({').length - 1;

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

  noteServiceMock.createNote.mockReset();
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

  it('no caller file declares any of the eleven refs that moved - view, composition, dialog half', () => {
    /* `P4.collapse-2h` extends the set to the two files the view's setup body moved into: a pin that only checks
       the old folder cannot tell an empty file from a declaration that simply moved one file down. */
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
      for (const source of [browseSource, compositionSource, dialogViewsSource]) {
        expect(source, name).not.toContain(`const ${name} = ref(`);
      }
    }
  });

  /* RE-POINTED 2026-11-03 (docs/P6-PLAN.md section 19, P6 row 5, ASK 24 ruled "(b)"): the New / Delete half split in
     two. Its two CONFIRM handlers - the only places in that half that issue a request - moved VERBATIM (124 lines + 50,
     124 of 124 and 50 of 50 identical against `git show HEAD`) into ./useNoteConfirmHandlers.ts, which is handed the
     refs and the stores rather than holding them. So the three claims below moved with the text they count, and they
     come out STRONGER: the dialog half now answers 0 for the endpoint import and 0 for every write, and the ONE file
     that holds both note writes is named by path. The composer and the Rename / Move half are untouched. */
  it('the three note writes are NoteService calls on the shared client — this file never reaches axios', () => {
    for (const [name, source] of [
      ['useNoteDialogs.ts', noteDialogsSource],
      ['./useNoteRenameAndMoveDialogs.ts', noteEditHalfSource],
      ['./useNoteNewAndDeleteDialogs.ts', noteRowSetHalfSource],
      ['./useNoteConfirmHandlers.ts', noteConfirmHandlersSource],
    ] as const) {
      expect(source, name).not.toContain(AXIOS_IMPORT_TEXT);
      expect(source, name).not.toContain('../api/client');
    }

    // The composer holds no request and no handler: it only merges. The writes live where the handlers do.
    expect(noteDialogsSource).not.toContain(NOTE_SERVICE_IMPORT_TEXT);
    expect(noteEditHalfSource).toContain(NOTE_SERVICE_IMPORT_TEXT);
    expect(noteConfirmHandlersSource).toContain(NOTE_SERVICE_IMPORT_TEXT);
    expect(noteRowSetHalfSource).not.toContain(NOTE_SERVICE_IMPORT_TEXT);

    const callsIn = (source: string) =>
      ['NoteService.renameNote(', 'NoteService.moveNote(', 'NoteService.createNote(', 'NoteService.deleteNote(']
        .filter((call) => source.includes(call))
        .map((call) => call.replace('NoteService.', '').replace('(', ''));

    // P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "b"): `saveNote` is `createNote` in this half and
    // `updateNote` in the editor half. This half is the New / Delete pair, so it creates and deletes and nothing else.
    /* RE-POINTED 2026-11-03 (P6 row 5, ASK 24 "(b)"): the pair still creates and deletes and nothing else - it no
       longer does either INSIDE the file that holds its dialogs. The two calls travelled with the two confirms to
       ./useNoteConfirmHandlers.ts, unchanged. Re-taken: 0 in the dialog half, `['createNote','deleteNote']` in the file
       they moved into, 0 in the composer, exactly as the row above says. */
    expect(callsIn(noteEditHalfSource)).toEqual(['renameNote', 'moveNote']);
    expect(callsIn(noteRowSetHalfSource)).toEqual([]);
    expect(callsIn(noteConfirmHandlersSource)).toEqual(['createNote', 'deleteNote']);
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
  it('the composer still hands Browse.vue every name it destructures - 18 destructured of 20 answered (re-pointed by P4.collapse-2g + 2d + 2h, and by D3 on 2026-11-02)', () => {
    const names = destructuresFrom(dialogViewsSource, 'useNoteDialogs');
    const { dialogs } = makeComposerHarness();
    /* Default source is the CONSUMER (the dialog half) since `2h`: every count below is about what the file that
       calls this composer does and does not hold. The view is named explicitly wherever the point is "the view is
       empty of it". */
    const occurrences = (needle: string, source: string = dialogViewsSource) => source.split(needle).length - 1;

    // The CALL itself: 1 in the dialog half, 0 wherever it used to be.
    expect(countsOfCall(dialogViewsSource)).toBe(1);
    expect(countsOfCall(browseSource)).toBe(0);
    expect(countsOfCall(compositionSource)).toBe(0);

    /* The composer's own surface, pinned whole: 20 keys since D3 (2026-11-02), 18 through the whole P4 collapse. */
    const composerKeys = [
      'renameNoteDialogVisible',
      'renameNoteInput',
      'handleRenameNote',
      'confirmNoteRename',
      'cancelNoteRename',
      'newNoteDialogVisible',
      'newNoteInput',
      // D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES"): the New note dialog's own picked parent and
      // the route its picker writes it through, both declared by `./useNoteNewAndDeleteDialogs.ts` in the order that file
      // returns them.
      'newNoteParentKey',
      'onNewNoteParentSelect',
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
    ];

    /* RE-POINTED by `P4.collapse-2g`, not deleted and not softened: 18 -> 16 on the VIEW side only. `2g` deleted the
       setup return block, and with it the two entries no binding in this template ever reached - `newNoteInput`
       (the New-note dialog renders no title binding) and `cancelNewNote` (it renders no cancel binding, the shipped
       quirk `useNoteNewAndDeleteDialogs.test.ts` pins as shipped). Both stay keys of the composer, which is the
       half that must not move: the composer answers 18, the consumer destructures 16, and the two left over are
       pinned as the block's dead half (dead code left, nothing fixed, D18), not as names wiped from the app.
       One entry USED to be an ALIAS, spelled `renameNoteInput: renameInput`: the shipped binding was
       `:title="renameInput"` and the owner's name is `renameNoteInput`, which the old block carried as
       `renameInput: renameNoteInput`. `<script setup>` can only alias in the destructuring, so `2g` moved the alias
       there and the markup did not. `P4.collapse-2d` ends the alias by MOVING, not by renaming - the alias existed
       for that one title binding, the binding left the view for src/components/BrowseNoteDialogs.vue, and an alias
       whose markup has left is an unused local, so it leaves in the SAME commit the markup left in (a move
       consequence, never a rename ride, D18). The owner's name is untouched and is still the name handed down -
       `renameNoteInput`, read there as `model.renameNoteInput` - and 16 names are still 16, alias or no alias.
       RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES"): 16 became 18 HERE, on the caller
       side, because the New note dialog's folder picker is drawn from two names this file must hand down -
       `newNoteParentKey` and `onNewNoteParentSelect`. The composer answers 20, the caller destructures 18, and the two left
       over are STILL the same dead half `2g` recorded (`newNoteInput`, `cancelNewNote`): D3 added nothing to that pair and
       the picker did not make either name live. Both counts are re-taken from this tree, not inherited. */
    expect(names).toHaveLength(18);
    expect(names).toEqual([
      'renameNoteDialogVisible',
      'renameNoteInput',
      'handleRenameNote',
      'confirmNoteRename',
      'cancelNoteRename',
      'newNoteDialogVisible',
      'handleNewNote',
      'confirmNewNote',
      'newNoteParentKey',
      'onNewNoteParentSelect',
      'deleteNoteDialogVisible',
      'handleDeleteNote',
      'confirmDeleteNote',
      'cancelDeleteNote',
      'moveNoteDialogVisible',
      'handleMoveNote',
      'confirmMoveNote',
      'cancelMoveNote',
    ]);

    for (const entry of names) {
      const name = entry.includes(': ') ? entry.split(': ')[0]! : entry;
      expect(dialogs, name).toHaveProperty(name);
    }

    // Nothing extra either: the composer neither loses nor gains a key on the way to the dialog step.
    expect(Object.keys(dialogs).sort()).toEqual([...composerKeys].sort());

    // The two names the view stopped destructuring: still the composer's, no longer the view's.
    for (const dropped of ['newNoteInput', 'cancelNewNote']) {
      /* FOUR-space and NEWLINE-ANCHORED (gotcha G54, the third trap `2d`-`2f` tripped): the destructure sits inside a
         function body now, so prettier indents its members with four spaces and a bare two-space needle is a
         SUBSTRING of a four-space line - a count that would pass on the wrong indentation or the wrong number of
         hits. Both files are pinned with the spelling each one really has. */
      expect(occurrences(`\n    ${dropped},`), dropped).toBe(0);
      expect(occurrences(`\n  ${dropped},`, browseSource), dropped).toBe(0);
      expect(occurrences(`const ${dropped} = `), dropped).toBe(0);
      expect(occurrences(`const ${dropped} = `, browseSource), dropped).toBe(0);
      expect(composerKeys).toContain(dropped);
    }

    /* ...and the alias is gone from BOTH sides in the same commit the markup left in: 1 -> 0 here, re-pointed and
       not softened, and the title binding it served is pinned in the component that renders it now. The count is on
       that file's `<template>` slice because its own header quotes the old spelling (G50) - the old spelling is
       spelled here as the reason for the pin, never as a needle this file counts in a file it counts. */
    expect(occurrences('renameNoteInput: renameInput,'), 'the destructured alias').toBe(0);
    expect(occurrences('renameNoteInput: renameInput,', browseSource), 'the alias, in the view too').toBe(0);
    expect(occurrences(':title="renameInput"'), 'the markup that alias served').toBe(0);
    expect(occurrences(':title="renameInput"', browseSource), 'that markup, in the view too').toBe(0);
    expect(
      occurrences(':title="model.renameNoteInput"', templateBlock(browseNoteDialogsSource)),
      'the moved title binding',
    ).toBe(1);
  });

  it('the two halves between them declare exactly the 18 handlers and refs the composer merges', () => {
    /* RE-POINTED 2026-11-03 (docs/P6-PLAN.md section 19, P6 row 5, ASK 24 ruled "(b)"): the scan below read "a name alone
       on a line at four-space indentation" as "a name a half returns", and the 2026-11-03 cut broke the PROXY rather than
       the claim. `useNoteNewAndDeleteDialogs.ts` now also spells the six names it HANDS IN to
       ./useNoteConfirmHandlers.ts in exactly that shape (`newNoteInput,` through `reRead,`), so the old scan answered 26
       for a half that still returns 11. What this row claims is what a half RETURNS, so the scan now reads each half's
       own `return { ... };` block. Measured on this tree: 9 names in the Rename / Move half, 11 in the New / Delete half
       (unchanged by the cut), 20 keys on the harness - the 18 this title names plus the two D3 names
       (`newNoteParentKey`, `onNewNoteParentSelect`) that the composer-key rows above already count. */
    const exported = (source: string) => {
      const returned = source.slice(source.lastIndexOf('\n  return {'));
      return [...returned.matchAll(/^ {4}(\w+),$/gm)].map((match) => match[1]!);
    };

    expect([...exported(noteEditHalfSource), ...exported(noteRowSetHalfSource)].sort()).toEqual(
      Object.keys(makeComposerHarness().dialogs).sort(),
    );
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});
