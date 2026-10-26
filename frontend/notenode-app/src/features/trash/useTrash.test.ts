import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { QTableColumn } from 'quasar';

import { buildFolderTrashColumns, buildNoteTrashColumns, noteStateLabel } from './trashColumns';
import { useTrash } from './useTrash';
import { useTrashPanel } from './useTrashPanel';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';

/*
 * THE TRASH FEATURE'S OWN TEST (2026-10-26, docs/P5-PLAN.md item 21, WHAT IS LEFT item 2), written in the
 * `src/features/attachments/useAttachments.test.ts` shape: the two request modules are MOCKED, the decisions the
 * handlers make are DRIVEN through the real composables, and the shape of the four new files is pinned as SOURCE TEXT
 * with Vite `?raw` (no `node:fs` - this project has no @types/node).
 *
 * THE RUNGS (gotcha G46), said here because a reader of a green run must know what it does NOT prove:
 *  - Rung 1 (driven): the opening (one flag, one target, no guard), the reading (BOTH lists, every time), the
 *    restoring (one row, one endpoint, then a re-read), and the two kinds of failure - a refusal that DID get an
 *    answer against a request that got none. `NoteService` and `NodeService` are mocked, so no axios enters a test
 *    outside `src/api` (gotcha G36, and `src/api/client.test.ts` sweeps for exactly that). The URIs themselves are
 *    composed in `src/api/client.test.ts` and proven LIVE in the plan's item 21 proof; nothing here touches a network.
 *  - Rung 2 (data): the two column sets and the state labels, read out of the arrays the panel hands the dialog.
 *  - Rung 3 (source text): who owns what, counted with `split` (gotcha G48), on the four new files and on the two
 *    wiring files they hang off.
 *  - What NO rung here reaches: what the dialog renders. `vitest.config.ts` runs `environment: 'node'` and this
 *    project installs no mount harness, so `TrashDialog.vue` is read as text only - the browser reading of the two
 *    menu entries is the user's, on the plan's rule that browser evidence is never mine.
 *
 * THE RULINGS THIS FILE IS DRAWN FROM, all the user's word, 2026-10-26 (item 21 of the plan): (b)4 both kinds in two
 * menu entries, (c)1 two new addresses that are the twins of the active lists, (d)1 a note that is still active under
 * a marked folder IS in the trash and is labelled as such, (e)1 the restore refusal is allowed to come back and is
 * shown as the backend wrote it, (f) one entry at the end of the `Node` menu and one at the end of the `Note` menu.
 */

/* ------------------------------------------------------------------ *
 * The two requests, stubbed (never axios - see the header).
 * ------------------------------------------------------------------ */

const trashMocks = vi.hoisted(() => ({
  listTrashNotes: vi.fn(),
  listTrashNodes: vi.fn(),
  restoreNote: vi.fn(),
  restoreNode: vi.fn(),
}));

vi.mock('../../api/endpoints/noteService', () => ({
  NoteService: { listTrashNotes: trashMocks.listTrashNotes, restoreNote: trashMocks.restoreNote },
}));

vi.mock('../../api/endpoints/nodeService', () => ({
  NodeService: { listTrashNodes: trashMocks.listTrashNodes, restoreNode: trashMocks.restoreNode },
}));

/* ------------------------------------------------------------------ *
 * Needles, built from pieces (gotcha G36) and counted with `split` (gotcha G48).
 * ------------------------------------------------------------------ */

const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";
const CLIENT_IMPORT_TEXT = "from '" + '../../api/client' + "'";
const AXIOS_FROM = ['from', "'axios'"].join(' ');

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** `wc -l`'s number, not `split('\n').length` (the same helper `useBrowseDialogViews.test.ts` and
 *  `useAttachments.test.ts` use - the latter's budget pin is the pattern this file's four numbers follow). */
const lineCount = (source: string) => source.replace(/\n$/, '').split('\n').length;

/** A file's `<template> ... </template>` block only: a binding count is markup, not the header prose that talks
 *  about the markup (gotcha G50). Same helper `BrowseDialogs.test.ts` and `useAttachments.test.ts` use. */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

/** A `field` of one column, called the way `q-table` calls it. The cast is the same one
 *  `useAttachments.test.ts` uses for its `createDate` column: `QTableColumn` types a field as a name OR a function. */
const cell = <T>(columns: QTableColumn[], name: string, row: T): string => {
  const column = columns.find((candidate) => candidate.name === name);

  if (!column) throw new Error(`no column named ${name}`);

  return (column.field as (r: T) => string)(row);
};

/* ------------------------------------------------------------------ *
 * The two sources of `?raw` text this file reads for its shape pins.
 * ------------------------------------------------------------------ */

import useTrashSource from './useTrash?raw';
import useTrashPanelSource from './useTrashPanel?raw';
import trashColumnsSource from './trashColumns?raw';
import trashDialogSource from './TrashDialog.vue?raw';
// The component that mounts this dialog, and the two endpoint modules whose addresses the panel calls: both are read
// here for ONE claim each - that the dialog is mounted once with two bindings, and that the four new calls live in
// the two modules that already own every other note and node request.
import otherDialogsSource from '../../components/BrowseOtherDialogs.vue?raw';
import noteServiceSource from '../../api/endpoints/noteService?raw';
import nodeServiceSource from '../../api/endpoints/nodeService?raw';

/* ------------------------------------------------------------------ *
 * Fixtures - the two kinds ruling (d)1 puts on ONE list, and the folder side's three parent cases.
 * ------------------------------------------------------------------ */

/** A note the delete MARKED (`active: false`): ruling (d)1's first kind. */
const markedNote = (overrides: Partial<Note> = {}): Note => ({
  id: 'note-1',
  title: 'The note the delete marked',
  content: 'body of the marked note',
  parentNotenodeId: 'node-1',
  createDate: '2026-10-20T10:00:00.000Z',
  active: false,
  ...overrides,
});

/** A note that is WHOLE and still active (`active: true`) and hangs under the marked folder below. Ruling (d)1 put it
 *  on the same list, and its own flag is the only thing the answer gives that tells the two kinds apart. */
const noteUnderADeletedFolder = (overrides: Partial<Note> = {}): Note => ({
  id: 'note-2',
  title: 'The note the folder hides',
  content: 'body of the whole note',
  parentNotenodeId: 'node-1',
  createDate: '2026-10-21T10:00:00.000Z',
  active: true,
  ...overrides,
});

/** A marked note with NOTHING above it. The model spells a missing parent as an ABSENT key
 *  (`parentNotenodeId?: string` in `src/models/Note.ts`, and `exactOptionalPropertyTypes` is on, so writing an
 *  explicit `undefined` here would be a type error); the answer spells it as a null. `trashColumns.ts` reads both as
 *  the same fact - `row.parentNotenodeId ?? null` - and the resolver answers it with `none`. */
const parentlessMarkedNote = (): Note => ({
  id: 'note-3',
  title: 'The note with no folder',
  content: 'body',
  createDate: '2026-10-19T10:00:00.000Z',
  active: false,
});

/** A marked folder whose OWN folder above it is also marked - the pair the 409 orders, visible in the folder table
 *  before anyone clicks because the parent is a row of the same table. */
const markedChildFolder = (): NoteNode => ({
  id: 'node-2',
  name: 'The folder under the folder',
  parentId: 'node-1',
  createDate: '2026-10-22T09:00:00.000Z',
  active: false,
});

/** A marked folder whose parent is NOT on the trash list - in the fixture, and in the scratch case the plan's item 21
 *  proof creates, that parent is an ACTIVE folder. What the resolver answers here is pinned below, and the fact that
 *  it is the wrong sentence for a live parent is written down in the plan, not fixed here. */
const markedFolder = (overrides: Partial<NoteNode> = {}): NoteNode => ({
  id: 'node-1',
  name: 'The folder the delete marked',
  parentId: 'node-0',
  createDate: '2026-10-20T09:00:00.000Z',
  active: false,
  ...overrides,
});

/** Its marked parent - a root, the one row of this table a restore can never be refused about. */
const markedRoot = (): NoteNode => ({
  id: 'node-0',
  name: 'The top of the tree',
  parentId: null,
  createDate: '2026-10-18T09:00:00.000Z',
  active: false,
});

/** A marked folder whose parent is a row NO list of this application answers: the hard delete the old code did, the
 *  5 notes and 3 folders of item 18 that no address can bring back. */
const folderWithAGoneParent = (): NoteNode => ({
  id: 'node-3',
  name: 'The folder whose parent is not a row',
  parentId: 'node-gone',
  createDate: '2026-10-23T09:00:00.000Z',
  active: false,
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

const NOTE_REFUSAL =
  'The folder this note hung under is gone: restore the folder with ID node-1 before restoring the note.';
const FOLDER_REFUSAL =
  'The folder this folder hung under is gone: restore the folder with ID node-0 before restoring this one.';

let logs: string[];
let logSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logs = [];
  trashMocks.listTrashNotes.mockReset();
  trashMocks.listTrashNodes.mockReset();
  trashMocks.restoreNote.mockReset();
  trashMocks.restoreNode.mockReset();
  trashMocks.listTrashNotes.mockResolvedValue([noteUnderADeletedFolder(), markedNote()]);
  trashMocks.listTrashNodes.mockResolvedValue([markedChildFolder(), markedFolder()]);
  trashMocks.restoreNote.mockResolvedValue(markedNote());
  trashMocks.restoreNode.mockResolvedValue(markedFolder());
  logSpy = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args.map((arg) => String(arg)).join(' '));
  });
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
  errorSpy.mockRestore();
});

/** Both halves of the feature, wired the way `TrashDialog.vue` wires them - and pinned by that: the DIALOG reads its
 *  target out of `useTrash`'s own ref and hands that SAME ref to the panel, so nothing copies the target and nothing
 *  second decides which table is on screen (decision D26 rule 2: one owner per name). */
const harness = () => {
  const opener = useTrash();
  const panel = useTrashPanel({ target: opener.trashTarget });

  return { ...opener, ...panel };
};

/* ------------------------------------------------------------------ *
 * Rung 1a - the opening: one flag, one target, no guard, no request.
 * ------------------------------------------------------------------ */

describe('useTrash (the opening half): two menu entries, one dialog, no guard', () => {
  it('the Note menu entry opens the DIALOG and names the KIND', () => {
    const h = harness();

    expect(h.trashDialogVisible.value).toBe(false);

    h.handleNoteTrash();

    expect(h.trashDialogVisible.value).toBe(true);
    expect(h.trashTarget.value).toBe('note');
  });

  it('the Node menu entry opens the SAME dialog and names the other kind', () => {
    const h = harness();

    h.handleNodeTrash();

    expect(h.trashDialogVisible.value).toBe(true);
    expect(h.trashTarget.value).toBe('node');
  });

  it('the target is written on EVERY opening, so a second opening cannot render a leftover of the first', () => {
    const h = harness();

    h.handleNoteTrash();
    expect(h.trashTarget.value).toBe('note');

    h.handleNodeTrash();
    expect(h.trashTarget.value).toBe('node');

    h.handleNoteTrash();
    expect(h.trashTarget.value).toBe('note');
  });

  it('opening asks NOTHING of the backend: the flag and the target are the whole of what an entry does', () => {
    const h = harness();

    h.handleNoteTrash();
    h.handleNodeTrash();

    expect(trashMocks.listTrashNotes).not.toHaveBeenCalled();
    expect(trashMocks.listTrashNodes).not.toHaveBeenCalled();
    expect(trashMocks.restoreNote).not.toHaveBeenCalled();
    expect(trashMocks.restoreNode).not.toHaveBeenCalled();
  });

  it('the opening reads no selection and no store (ruling (f) measured, not assumed)', () => {
    // The two menu entries open with NOTHING selected, and the reason is in the plan's own measurement: a marked
    // folder is not in the tree at all, so an entry that waited for a selection could never list the folders it
    // lists. Pinned as behaviour first - a call with no arguments, no selected note, no tree key - and as text in
    // the block below, where the file is shown to import Vue and nothing else.
    const h = harness();

    h.handleNoteTrash();
    h.handleNodeTrash();

    expect(h.trashDialogVisible.value).toBe(true);
    expect(h.trashTarget.value).toBe('node');
  });

  it('each entry logs its own name first (the shipped console line the other menu openers write)', () => {
    const note = useTrash();

    note.handleNoteTrash();
    expect(logs).toEqual(['Note Trash']);

    const node = useTrash();

    node.handleNodeTrash();
    expect(logs).toEqual(['Note Trash', 'Node Trash']);
  });

  it('there is no second way to close this flag in this file (the Close button is `v-close-popup`)', () => {
    // `v-close-popup` writes `update:modelValue`, `BrowseOtherDialogs.vue` carries that onto the ref this file
    // declared, and a `close*` handler here would be a second owner of the same flag (D26 rule 2). The spelling of
    // the handler this file does NOT have appears exactly once in it - inside the comment that explains the absence,
    // above the function (G50: the text that records an absence is the only place the absent thing can appear, so
    // the pin is its POSITION in the header plus the bundle that names what really is returned, never a bare count).
    const closer = ['close', 'Dialog'].join('');

    expect(count(useTrashSource, closer)).toBe(1);
    // ...and the ONE occurrence is inside a block comment, not a declaration: measured by the comment that is still
    // open at that offset, and by the two call shapes that would exist if a handler were there.
    const closerAt = useTrashSource.indexOf(closer);

    expect(useTrashSource.slice(0, closerAt).lastIndexOf('/*')).toBeGreaterThan(
      useTrashSource.slice(0, closerAt).lastIndexOf('*/'),
    );
    expect(count(useTrashSource, closer + '(')).toBe(0);
    expect(count(useTrashSource, closer + ' =')).toBe(0);
    expect(
      [...useTrashSource.slice(useTrashSource.indexOf('\n  return {')).matchAll(/^ {4}(\w+),$/gm)].map((m) => m[1]!),
    ).toEqual(['trashDialogVisible', 'trashTarget', 'showTrash', 'handleNoteTrash', 'handleNodeTrash']);
    expect(count(otherDialogsSource, 'v-model="model.trashDialogVisible"')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * Rung 1b - the reading: BOTH lists, every time, and this panel's own failure pair.
 * ------------------------------------------------------------------ */

describe('loadTrash (the reading half): both addresses, one open, newest first as answered', () => {
  it('ONE load asks BOTH addresses exactly once and stores both answers', async () => {
    const h = harness();

    await h.loadTrash();

    expect(trashMocks.listTrashNotes).toHaveBeenCalledTimes(1);
    expect(trashMocks.listTrashNodes).toHaveBeenCalledTimes(1);
    expect(h.trashNotes.value).toEqual([noteUnderADeletedFolder(), markedNote()]);
    expect(h.trashFolders.value).toEqual([markedChildFolder(), markedFolder()]);
  });

  it('the folder list is read even when the NOTE table is the one on screen (ruling (d)1 needs both)', async () => {
    // The note table cannot name the folder it is talking about out of its own rows: the name lives on the OTHER
    // address. Ruling (e)1's order is the same fact seen from the other side - which folders are marked is a fact
    // about the folder list. So the second call is not waste, and the dialog does not have to be a folder opening
    // for it to happen: `trashTarget` here is the note kind, and the folder address is still asked.
    const h = harness();

    h.handleNoteTrash();
    expect(h.isNoteTrash()).toBe(true);

    await h.loadTrash();

    expect(trashMocks.listTrashNodes).toHaveBeenCalledTimes(1);
  });

  it("an empty trash answers two empty lists and shows nothing else (what today's data supports)", async () => {
    trashMocks.listTrashNotes.mockResolvedValue([]);
    trashMocks.listTrashNodes.mockResolvedValue([]);
    const h = harness();

    await h.loadTrash();

    expect(h.trashNotes.value).toEqual([]);
    expect(h.trashFolders.value).toEqual([]);
    expect(h.networkErrorDialogVisible.value).toBe(false);
    expect(h.restoreRefusal.value).toBe('');
  });

  it("a failed load raises THIS PANEL'S own network pair with its own copy - not the browse page's dialog", async () => {
    trashMocks.listTrashNotes.mockRejectedValueOnce(new Error('no answer from the server'));
    const h = harness();

    await h.loadTrash();

    expect(h.networkErrorDialogVisible.value).toBe(true);
    expect(h.networkErrorDialogMessage.value).toBe('Failed to load the trash');
    // ...and it is NOT a refusal: the panel has no `detail` to show for a request that got no answer at all.
    expect(h.restoreRefusal.value).toBe('');
  });

  it("a failed load leaves the previous lists in place (the same choice useAttachments' load makes)", async () => {
    const h = harness();

    await h.loadTrash();
    expect(h.trashNotes.value).toHaveLength(2);

    trashMocks.listTrashNodes.mockRejectedValueOnce(new Error('no answer from the server'));
    await h.loadTrash();

    expect(h.trashNotes.value).toHaveLength(2);
    expect(h.trashFolders.value).toEqual([markedChildFolder(), markedFolder()]);
  });

  it('the failure path logs the error it caught (the shipped console line)', async () => {
    trashMocks.listTrashNodes.mockRejectedValueOnce(new Error('no answer from the server'));
    const h = harness();

    await h.loadTrash();

    expect(errorSpy).toHaveBeenCalledWith('Error loading the trash:', new Error('no answer from the server'));
  });

  it('a re-read clears a refusal a previous attempt wrote (a sentence cannot outlive the attempt that wrote it)', async () => {
    trashMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = harness();

    await h.loadTrash();
    await h.restoreTrashNote(markedNote());
    expect(h.restoreRefusal.value).toBe(NOTE_REFUSAL);

    await h.loadTrash();

    expect(h.restoreRefusal.value).toBe('');
  });

  it('the table shown follows the target ref on every read, not once at construction', async () => {
    const h = harness();

    expect(h.isNoteTrash()).toBe(true); // the ref's own starting value, before any entry was clicked
    h.handleNodeTrash();
    expect(h.isNoteTrash()).toBe(false);
    h.handleNoteTrash();
    expect(h.isNoteTrash()).toBe(true);
  });
});

/* ------------------------------------------------------------------ *
 * Rung 1c - the restoring: one row, the right endpoint, then a re-read.
 * ------------------------------------------------------------------ */

describe('restoreTrashNote / restoreTrashFolder: one row, one endpoint, then the lists again', () => {
  it("a note restore calls the note endpoint with THAT row's identifier and asks for both lists again", async () => {
    const h = harness();

    await h.loadTrash();
    trashMocks.listTrashNotes.mockResolvedValue([noteUnderADeletedFolder()]);

    await h.restoreTrashNote(markedNote());

    expect(trashMocks.restoreNote).toHaveBeenCalledTimes(1);
    expect(trashMocks.restoreNote).toHaveBeenCalledWith('note-1');
    expect(trashMocks.listTrashNotes).toHaveBeenCalledTimes(2);
    expect(trashMocks.listTrashNodes).toHaveBeenCalledTimes(2);
    // The row left the table because the SECOND READ said so - the panel does not keep its own account of a flag the
    // database owns. `markedNote()` is gone from the answer and the table agrees.
    expect(h.trashNotes.value).toEqual([noteUnderADeletedFolder()]);
  });

  it("a folder restore calls the folder endpoint with THAT row's identifier and asks for both lists again", async () => {
    const h = harness();

    await h.loadTrash();
    trashMocks.listTrashNodes.mockResolvedValue([]);

    await h.restoreTrashFolder(markedFolder());

    expect(trashMocks.restoreNode).toHaveBeenCalledTimes(1);
    expect(trashMocks.restoreNode).toHaveBeenCalledWith('node-1');
    expect(trashMocks.listTrashNotes).toHaveBeenCalledTimes(2);
    expect(trashMocks.listTrashNodes).toHaveBeenCalledTimes(2);
    expect(h.trashFolders.value).toEqual([]);
  });

  it('the two restores never cross: a note never reaches the folder address and a folder never the note address', async () => {
    const h = harness();

    await h.restoreTrashNote(markedNote());
    expect(trashMocks.restoreNote).toHaveBeenCalledTimes(1);
    expect(trashMocks.restoreNode).not.toHaveBeenCalled();

    await h.restoreTrashFolder(markedFolder());
    expect(trashMocks.restoreNode).toHaveBeenCalledTimes(1);
    expect(trashMocks.restoreNote).toHaveBeenCalledTimes(1);
  });

  it('a restore writes nothing into the lists itself: every row on screen came from an address', async () => {
    const h = harness();

    await h.loadTrash();
    trashMocks.listTrashNotes.mockResolvedValue([]);
    trashMocks.listTrashNodes.mockResolvedValue([]);
    trashMocks.restoreNote.mockResolvedValue(markedNote());

    await h.restoreTrashNote(markedNote());

    expect(h.trashNotes.value).toEqual([]);
    expect(h.trashFolders.value).toEqual([]);
    // Pinned as text too: the panel's only list writes are the two it makes after the reads, and it owns no local
    // splice, push or filter of a trash list (D26 rule 2 - the database owns the flag, this file reports it).
    expect(count(useTrashPanelSource, '.splice(')).toBe(0);
    expect(count(useTrashPanelSource, '.push(')).toBe(0);
    expect(count(useTrashPanelSource, '.filter(')).toBe(0);
    expect(count(useTrashPanelSource, 'trashNotes.value =')).toBe(1);
    expect(count(useTrashPanelSource, 'trashFolders.value =')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * Rung 1d - the refusal (ruling (e)1): the 409 comes back and is SHOWN.
 * ------------------------------------------------------------------ */

describe('the restore refusal (ruling (e)1): shown as the backend wrote it, not worked around', () => {
  it("a refused note restore puts the backend's own sentence in restoreRefusal, VERBATIM", async () => {
    trashMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = harness();

    await h.restoreTrashNote(markedNote());

    expect(h.restoreRefusal.value).toBe(NOTE_REFUSAL);
  });

  it("...in the panel's own name, NOT in the network pair, and NOT rewritten here", async () => {
    trashMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = harness();

    await h.restoreTrashNote(markedNote());

    expect(h.restoreRefusal.value).toBe(NOTE_REFUSAL);
    expect(h.networkErrorDialogVisible.value).toBe(false);
    expect(h.networkErrorDialogMessage.value).toBe('');
    // The sentence this file is about is the one the plan measured out of the two services, and the panel writes no
    // copy of its own: the only sentence-shaped string in the whole feature is the one that came out of `detail`.
    expect(count(useTrashPanelSource, NOTE_REFUSAL)).toBe(0);
  });

  it('a refused note restore does NOT re-read the lists - the row is still trash and the table says so', async () => {
    trashMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = harness();

    await h.loadTrash();
    await h.restoreTrashNote(markedNote());

    expect(trashMocks.listTrashNotes).toHaveBeenCalledTimes(1);
    expect(trashMocks.listTrashNodes).toHaveBeenCalledTimes(1);
    expect(h.trashNotes.value).toEqual([noteUnderADeletedFolder(), markedNote()]);
  });

  it("a refused folder restore carries the folder side's own sentence, shown the same way", async () => {
    trashMocks.restoreNode.mockRejectedValueOnce(refused(FOLDER_REFUSAL));
    const h = harness();

    await h.restoreTrashFolder(markedFolder());

    expect(h.restoreRefusal.value).toBe(FOLDER_REFUSAL);
    expect(h.networkErrorDialogVisible.value).toBe(false);
    expect(count(useTrashPanelSource, FOLDER_REFUSAL)).toBe(0);
  });

  it('a new attempt clears the previous refusal before the request goes out', async () => {
    trashMocks.restoreNote.mockRejectedValueOnce(refused(NOTE_REFUSAL));
    const h = harness();

    await h.restoreTrashNote(markedNote());
    expect(h.restoreRefusal.value).toBe(NOTE_REFUSAL);

    await h.restoreTrashNote(markedNote());

    expect(h.restoreRefusal.value).toBe('');
    expect(trashMocks.restoreNote).toHaveBeenCalledTimes(2);
  });

  it('a failure with NO answer at all goes to the network pair instead, with the row named', async () => {
    trashMocks.restoreNote.mockRejectedValueOnce(new Error('network down'));
    const h = harness();

    await h.restoreTrashNote(markedNote());

    expect(h.restoreRefusal.value).toBe('');
    expect(h.networkErrorDialogVisible.value).toBe(true);
    expect(h.networkErrorDialogMessage.value).toBe('Failed to restore note (id=note-1)');
  });

  it('...and the same for a folder that got no answer', async () => {
    trashMocks.restoreNode.mockRejectedValueOnce(new Error('network down'));
    const h = harness();

    await h.restoreTrashFolder(markedFolder());

    expect(h.restoreRefusal.value).toBe('');
    expect(h.networkErrorDialogMessage.value).toBe('Failed to restore folder (id=node-1)');
  });

  it('an answer with no `detail` string is treated as no answer (the pair is not a catch-all for junk)', async () => {
    trashMocks.restoreNote.mockRejectedValueOnce(new Error('empty body, no detail'));
    const noDetail = new Error('answer with a body but no detail');

    (noDetail as Error & { response: { status: number; data: Record<string, unknown> } }).response = {
      status: 500,
      data: { title: 'Something else' },
    };
    const h = harness();

    await h.restoreTrashNote(markedNote());
    expect(h.networkErrorDialogMessage.value).toBe('Failed to restore note (id=note-1)');

    trashMocks.restoreNote.mockReset();
    trashMocks.restoreNote.mockRejectedValueOnce(noDetail);
    await h.restoreTrashNote(markedNote());

    expect(h.restoreRefusal.value).toBe('');
    expect(h.networkErrorDialogMessage.value).toBe('Failed to restore note (id=note-1)');
  });

  it('the panel reads the SENTENCE, never the status code - which is what keeps it out of the 403 gate', () => {
    /* `src/api/permissionRefusal.ts` is the app's own refusal gate and it opens only for 403 plus the exact words
       "Not authorized". A restore refused because the folder above is still marked answers 409 with different words,
       and ruling (e)1 put that answer in THIS dialog rather than in that gate. The panel's side of that ruling is
       measured here: nowhere in the file is a status number read. */
    expect(useTrashPanelSource).not.toContain('status');
    expect(useTrashPanelSource).toContain('.detail');
    // THREE reads of it: the one inside the helper that pulls it out of a caught error without naming a request
    // library, and one in each of the two restores, each guarded by the same `if (detail)` arm that decides refusal
    // against no-answer-at-all.
    expect(count(useTrashPanelSource, 'const detail =')).toBe(3);
  });

  it("the panel is handed ONE name and hands out ten (its own network pair is not the page's)", () => {
    const depsBody = useTrashPanelSource.slice(
      useTrashPanelSource.indexOf('export interface TrashPanelDeps {'),
      useTrashPanelSource.indexOf('\n}', useTrashPanelSource.indexOf('export interface TrashPanelDeps {')),
    );
    const deps = [...depsBody.matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]!);

    expect(deps).toEqual(['target']);
    expect(count(useTrashPanelSource, "from '../browse/")).toBe(0);
    // Its own pair, declared once and called three times - the load, and the two restores that got no answer.
    expect(count(useTrashPanelSource, 'const showNetworkErrorDialog = (msg?: string) => {')).toBe(1);
    expect(count(useTrashPanelSource, 'showNetworkErrorDialog(')).toBe(3);
  });
});

/* ------------------------------------------------------------------ *
 * Rung 2 - the labels (ruling (d)1) and the two tables, pinned as data.
 * ------------------------------------------------------------------ */

describe('the two tables and the labels (ruling (d)1), read out of the arrays the panel hands the dialog', () => {
  it("the flag alone decides the note table's State column: Deleted against Under a deleted folder", () => {
    expect(noteStateLabel(markedNote())).toBe('Deleted');
    expect(noteStateLabel(noteUnderADeletedFolder())).toBe('Under a deleted folder');

    const h = harness();

    expect(cell(h.noteTrashColumns.value, 'state', markedNote())).toBe('Deleted');
    expect(cell(h.noteTrashColumns.value, 'state', noteUnderADeletedFolder())).toBe('Under a deleted folder');
  });

  it("a folder whose parent is ALSO on the loaded list is named by that parent's name (the 409 pair, readable early)", async () => {
    const h = harness();

    await h.loadTrash();

    // `node-1` is a row of the very same table, which is what ruling (e)1 asked for instead of ordering or
    // disabling anything: the order the 409 will name is on the screen before anybody clicks.
    expect(cell(h.folderTrashColumns.value, 'folder', markedChildFolder())).toBe('The folder the delete marked');
  });

  it('the top of the tree is named as the top, and the resolver is never asked about a null parent', () => {
    const h = harness();

    expect(cell(h.folderTrashColumns.value, 'folder', markedRoot())).toBe('none: this folder is the top of the tree');
  });

  it("a parent with NO row on the loaded list gets the gone sentence (item 18's hard-deleted parents)", async () => {
    const h = harness();

    await h.loadTrash();

    expect(cell(h.folderTrashColumns.value, 'folder', folderWithAGoneParent())).toBe(
      'a folder that is gone: no row of it exists to restore',
    );
  });

  it('THE SAME SENTENCE IS ANSWERED FOR A PARENT THAT IS ALIVE - measured, written down, NOT fixed here', async () => {
    /* `node-1`'s own folder above it, `node-0`, is not a row of this list because the folder address answers MARKED
       folders only - and in the scratch case the plan's item 21 live proof builds, that parent is an ACTIVE folder
       the tree still shows. The resolver is handed one list and cannot tell the two cases apart, so a child of a
       live parent is printed as hanging under "a folder that is gone: no row of it exists to restore" - a sentence
       this application says about data it is wrong about. It is pinned here AS MEASURED and named in the plan, not
       quietly corrected: no piece of this work was told to build a different answer, and writing one now would be
       answering a question that has not been asked (the plan's rule: ask, do not answer). */
    const h = harness();

    await h.loadTrash();

    expect(cell(h.folderTrashColumns.value, 'folder', markedFolder())).toBe(
      'a folder that is gone: no row of it exists to restore',
    );
  });

  it('the note table reads the SAME resolver: the hiding folder named when it is a row, `none` when nothing is above', async () => {
    const h = harness();

    await h.loadTrash();

    expect(cell(h.noteTrashColumns.value, 'folder', markedNote())).toBe('The folder the delete marked');
    expect(cell(h.noteTrashColumns.value, 'folder', noteUnderADeletedFolder())).toBe('The folder the delete marked');
    expect(cell(h.noteTrashColumns.value, 'folder', parentlessMarkedNote())).toBe('none');
  });

  it("the note table's five columns, in the order the address answers them", () => {
    const built = buildNoteTrashColumns(() => 'none');

    expect(built.map((column) => column.name)).toEqual(['title', 'state', 'folder', 'createDate', 'restore']);
    expect(built.map((column) => column.label)).toEqual([
      'Title',
      'State',
      'Folder it hung under',
      'Created At',
      'Restore',
    ]);
    expect(built.map((column) => column.sortable)).toEqual([true, true, true, true, undefined]);
    expect(built.map((column) => column.align)).toEqual(['left', 'left', 'left', 'left', 'center']);
  });

  it("the folder table's five columns, the same shape as the note table's (and one label that was measured missing)", () => {
    const built = buildFolderTrashColumns(() => 'none');

    expect(built.map((column) => column.name)).toEqual(['name', 'state', 'folder', 'createDate', 'restore']);
    /* THE THIRD COLUMN OF THE FOLDER TABLE HAD NO LABEL WHEN THIS FILE WAS WRITTEN, and that is not a wording
       preference: `QTableColumn` requires `label`, so the file failed `npm run typecheck` with TS2322 - the gate
       caught it in the first typecheck run that happened after the columns moved out of the panel (the earlier run
       of the day predates the split by two minutes and answered 0 against a file that did not exist yet). It is
       fixed with the note table's own words, so both tables of one dialog name the same fact the same way, and the
       number below is the measurement of the file after that fix rather than before it. */
    expect(built.map((column) => column.label)).toEqual([
      'Name',
      'State',
      'Folder it hung under',
      'Created At',
      'Restore',
    ]);
    expect(built.map((column) => column.sortable)).toEqual([true, true, true, true, undefined]);
    expect(built.map((column) => column.align)).toEqual(['left', 'left', 'left', 'left', 'center']);
  });

  it("the Restore column carries the row identifier (Quasar wants a value per cell; the button is the dialog's)", () => {
    const h = harness();

    expect(cell(h.noteTrashColumns.value, 'restore', markedNote())).toBe('note-1');
    expect(cell(h.folderTrashColumns.value, 'restore', markedFolder())).toBe('node-1');
  });

  it('the panel hands its OWN resolver to the columns: the shape file reads no list of its own', () => {
    expect(count(trashColumnsSource, 'ref(')).toBe(0);
    expect(count(trashColumnsSource, 'Service')).toBe(0);
    expect(count(trashColumnsSource, 'folderLabelFor(')).toBe(2); // the two `folder` columns, one per table
    expect(count(useTrashPanelSource, 'buildNoteTrashColumns(trashFolderLabel)')).toBe(1);
    expect(count(useTrashPanelSource, 'buildFolderTrashColumns(trashFolderLabel)')).toBe(1);
  });

  it('the folder table prints the flag it was given rather than a word this file invented', () => {
    const built = buildFolderTrashColumns(() => 'none');

    expect(cell(built, 'state', { ...markedFolder(), active: false })).toBe('Deleted');
    expect(cell(built, 'state', { ...markedFolder(), active: true })).toBe('Active');
  });
});

/* ------------------------------------------------------------------ *
 * Rung 3 - the four files, as text, inside the budget (decision D20).
 * ------------------------------------------------------------------ */

describe('the four new files, as source text (G48: counted with split, never new RegExp)', () => {
  it('all four are inside the 250-line non-test budget, MEASURED (71 / 205 / 139 / 183)', () => {
    /* The numbers are the measurement, and the 277 that made the split is written in the panel's own header and in
       the plan: the answer to a file over the cap is a smaller file, never an exception (G40 / D24). The columns file
       reads 139 and not the 131 the split produced, because its folder table's missing label is a line and the lines
       that record why it was asked for are lines too (see the column test above). */
    expect(lineCount(useTrashSource)).toBe(71);
    expect(lineCount(useTrashPanelSource)).toBe(205);
    expect(lineCount(trashColumnsSource)).toBe(139);
    expect(lineCount(trashDialogSource)).toBe(183);
  });

  it('no file of this feature imports axios or the shared client: every request goes through the two endpoint modules', () => {
    for (const source of [useTrashSource, useTrashPanelSource, trashColumnsSource, trashDialogSource]) {
      expect(source, 'axios import').not.toContain(AXIOS_IMPORT_TEXT);
      expect(source, 'axios from').not.toContain(AXIOS_FROM);
      expect(source, 'client import').not.toContain(CLIENT_IMPORT_TEXT);
    }
    expect(useTrashPanelSource).toContain("from '../../api/endpoints/noteService'");
    expect(useTrashPanelSource).toContain("from '../../api/endpoints/nodeService'");
  });

  it('the opening half imports Vue and nothing else - no store, no service, no tree (ruling (f) measured)', () => {
    /* IMPORTS are the claim, not prose: the header of this very file quotes the measured reason for the absence, so
       it names a store and the tree in words (G50), and a bare `not.toContain('Store')` would be a claim about
       comments. The import list is read whole instead. */
    expect(useTrashSource.split('\n').filter((line) => line.startsWith('import '))).toEqual([
      "import { ref } from 'vue';",
    ]);
    expect(count(useTrashSource, 'import ')).toBe(1);
    expect(useTrashSource).toContain("import { ref } from 'vue';");
    // the two names the file declares are its own refs and nothing else, and no request is made anywhere in it
    expect(count(useTrashSource, '= ref(')).toBe(1);
    expect(count(useTrashSource, '= ref<')).toBe(1);
    expect(count(useTrashSource, 'await')).toBe(0);
    expect(count(useTrashSource, 'Service')).toBe(0);
    expect(count(useTrashSource, 'Store')).toBe(1);
    expect(count(useTrashSource, 'treeStore')).toBe(1); // the same occurrence: the header's quotation of the reason
    expect(useTrashSource.indexOf('treeStore')).toBeLessThan(useTrashSource.indexOf('export type TrashTarget'));
  });

  it('the dialog owns no state, no request and no column: it calls its own panel once', () => {
    expect(count(trashDialogSource, '= ref(')).toBe(0);
    expect(count(trashDialogSource, 'useTrashPanel(')).toBe(1);
    expect(count(trashDialogSource, 'useTrash(')).toBe(0); // the OPENING is not called here - the menu half owns it
    expect(trashDialogSource).not.toContain('Service');
    expect(trashDialogSource).not.toContain('buildNoteTrashColumns');
    expect(trashDialogSource).toContain('NetworkErrorDialog');
    expect(count(trashDialogSource, 'formatDetailDate(')).toBe(2); // both tables print the one dialog formatter
  });

  it("the markup reads TWO names out of the browse page's view and no more (D-17, 15 to 17 and not 15 to 24)", () => {
    const otherTemplate = templateBlock(otherDialogsSource);

    expect(count(otherDialogsSource, '<TrashDialog')).toBe(1);
    expect(count(otherTemplate, 'model.trash')).toBe(2);
    expect(otherTemplate).toContain('v-model="model.trashDialogVisible"');
    expect(otherTemplate).toContain(':trash-target="model.trashTarget"');
    expect(count(otherDialogsSource, "from '../features/trash/TrashDialog.vue'")).toBe(1);
  });

  it('the four calls the two endpoint modules gained are in those modules, and they name the two new addresses', () => {
    const literals = (source: string) => [...source.matchAll(/`[^`]*\$\{[^`]*`|'\/[^']*'/g)].map((m) => m[0]!);

    expect(literals(noteServiceSource)).toContain("'/notes/inactive'");
    expect(literals(noteServiceSource)).toContain('`/notes/${noteId}/restore`');
    expect(literals(nodeServiceSource)).toContain("'/notenodes/inactive'");
    expect(literals(nodeServiceSource)).toContain('`/notenodes/${nodeId}/restore`');
    /* The four are read as TEXT here for one reason only: which file a request lives in. Whether the URI axios
       finally composes out of `baseURL` is claimed by `src/api/client.test.ts` (its own `urlLiterals` helper reads
       `const url =` lines, which is a different sweep and is NOT redone here - the four new calls have no such line),
       and the two new addresses themselves are proven on the live stack in the plan's item 21 proof. */
    for (const source of [noteServiceSource, nodeServiceSource]) {
      expect(count(source, 'listTrashNotes') + count(source, 'listTrashNodes')).toBeGreaterThanOrEqual(1);
      expect(source).not.toContain(AXIOS_IMPORT_TEXT);
    }
  });

  it('no tree code reads either new list: the sidebar still comes from the active walk alone', () => {
    for (const source of [useTrashPanelSource, trashColumnsSource, trashDialogSource]) {
      expect(source).not.toContain('treeStore');
      expect(source).not.toContain('treeOps');
    }
    expect(count(useTrashPanelSource, 'listActiveNodes')).toBe(0);
  });
});
