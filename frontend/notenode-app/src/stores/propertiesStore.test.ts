import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { toRaw } from 'vue';

import { usePropertiesStore } from './propertiesStore';
import type { Note } from '../models/Note';
import type { NoteNode } from '../models/NoteNode';

// Vite `?raw` (the `src/api/client.test.ts` pattern): two claims here are SOURCE TEXT - the store holds a subject and
// no sentences, and reaches no request library and no other store.
import storeSource from './propertiesStore?raw';

/*
 * ITEM 28 (2026-10-30, docs/P5-PLAN.md section 2, your word "1 both") — the ONE subject the `Properties` dialog shows:
 * two menu groups open it over two selections in two different stores, so the subject needs one owner (decision D26
 * rule 2). This store is it, and the dialog that `src/components/BrowseOtherDialogs.vue` mounts ONCE reads it there.
 *
 * DRIVEN harness: real Pinia, real actions, real state. Three claims here are real risks, not formalities:
 *  - a row with no identifier writes NOTHING: `Note.id` is `string | null` because such a row exists (a dialog answer
 *    with no body), and a dialog with nothing to name must not print an empty identifier as a fact;
 *  - `close` writes `null` and is the ONLY clear a person has — Quasar's own close popup calls it — so subject and
 *    open state cannot drift; no second boolean exists, which the source pin below counts as an absence;
 *  - THE SUBJECT IS A REFERENCE TO THE ROW, NOT A COPY: `notesStore` patches these very `Note` objects in place
 *    (`patchRow` / `Object.assign`, D-2) and a folder row is the same `NoteNode` the tree and its index share
 *    (`TreeNode.ts`, D-1 closed that way in P4.4). A copy would show the row as of the click, through a rename or
 *    save made while the dialog was open — hence identity AND a write after the subject was taken.
 *
 * What this file does NOT prove: what the dialog draws from the subject (its own test file pins the shape) and what a
 * person sees when a menu entry is clicked, which is your browser reading and none has been taken of this piece.
 */

const note = (id: string | null, overrides: Partial<Note> = {}): Note => ({
  id,
  title: 'A note',
  content: 'body',
  createDate: null,
  active: true,
  revision: 0,
  ...overrides,
});

const folder = (id: string | null, overrides: Partial<NoteNode> = {}): NoteNode => ({
  id,
  name: 'A folder',
  parentId: null,
  createDate: null,
  active: true,
  revision: 0,
  ...overrides,
});

let store: ReturnType<typeof usePropertiesStore>;

beforeEach(() => {
  setActivePinia(createPinia());
  store = usePropertiesStore();
});

describe('propertiesStore — one subject, one owner, no copy', () => {
  it('nothing was asked for: the subject starts null, and null is ALSO the close', () => {
    expect(store.subject).toBeNull();

    // Closing what was never opened writes the same name: no "was it open" second state to unwind.
    store.closeProperties();

    expect(store.subject).toBeNull();
  });

  it('a note row with no identifier writes NOTHING (the id is `string | null` for a reason)', () => {
    store.openNoteProperties(note(null));

    expect(store.subject).toBeNull();

    store.openNoteProperties(undefined);

    expect(store.subject).toBeNull();
  });

  it('a folder row with no identifier writes nothing, and neither does a tree with nothing picked', () => {
    store.openFolderProperties(folder(null));

    expect(store.subject).toBeNull();

    store.openFolderProperties(undefined);
    store.openFolderProperties(null);

    expect(store.subject).toBeNull();
  });

  it('a row that HAS an identifier becomes the subject, and the store says which group asked', () => {
    const row = note('n-1', { lastChangedBy: 'notenodedemo', lastChangedAt: '2026-10-30T13:11:25.00086Z' });

    store.openNoteProperties(row);

    expect(store.subject?.kind).toBe('note');
    expect(toRaw(store.subject!.row)).toBe(row);
  });

  it('THE SUBJECT IS THE ROW ITSELF, NOT A COPY — so the dialog and the panel cannot disagree', () => {
    const row = note('n-1', { lastChangedBy: 'first-name', lastChangedAt: '2026-10-30T13:11:25.00086Z' });

    store.openNoteProperties(row);

    const subject = store.subject!;

    // Identity first: the very object, through `toRaw` — a Pinia state read hands back a reactive proxy, and G48's trap
    // is that `toBe` on the proxy and on the raw object answer differently.
    expect(toRaw(subject.row)).toBe(row);

    // What the identity is FOR: a write landing after the click reaches the subject because the subject IS the row the
    // table patches in place. A copy would have frozen `first-name` while the table moved to `second-name`.
    row.lastChangedBy = 'second-name';
    row.revision = 7;

    expect(store.subject?.row.lastChangedBy).toBe('second-name');
    expect(store.subject?.row.revision).toBe(7);
  });

  it('the folder side holds the tree’s own row the same way (`AppTreeNode.data` is the backend row)', () => {
    const row = folder('f-1', { lastChangedBy: 'folder-writer', lastChangedAt: '2026-10-30T18:56:03.330+01:00' });

    store.openFolderProperties(row);

    expect(store.subject?.kind).toBe('folder');
    expect(toRaw(store.subject!.row)).toBe(row);
  });

  it('ONE subject, not a stack: the second ask replaces the first', () => {
    const a = note('n-1');
    const b = folder('f-1');

    store.openNoteProperties(a);
    store.openFolderProperties(b);

    expect(store.subject?.kind).toBe('folder');
    expect(toRaw(store.subject!.row)).toBe(b);
  });

  it('closing writes null, and opening again after a close writes a fresh subject', () => {
    store.openNoteProperties(note('n-1'));
    store.closeProperties();

    expect(store.subject).toBeNull();

    const again = note('n-2');
    store.openNoteProperties(again);

    expect(toRaw(store.subject!.row)).toBe(again);
  });
});

/* Needles built from pieces (G36 / G50): the store's own header names the words and files it refuses to hold, so a
   plainly spelled assertion would count prose. */
const NO_BODY_STRING = "'nobody'";
const NO_MOMENT_STRING = "'never'";
const AXIOS_FROM = ['from', "'axios'"].join(' ');
const CLIENT_IMPORT = ['..', "/api/client'"].join('');
const PROXY_PREFIX = ["'", '/api/'].join('');
const LABELS_IMPORT = ['from', "'../features/changeAttribution/changeLabels'"].join('');
const VISIBLE_FIELD = 'visible: ';

describe('what this store is NOT (the boundaries its own header claims)', () => {
  it('it holds a subject and no sentences: no `nobody` / `never` literal, and no import of the file that owns them', () => {
    expect(storeSource).not.toContain(NO_BODY_STRING);
    expect(storeSource).not.toContain(NO_MOMENT_STRING);
    // `nobody` / `never` are printed by `../features/changeAttribution/changeLabels.ts` — by the DIALOG, not the store.
    // This file could import it and does not: the store holds a subject, not an account.
    expect(storeSource).not.toContain(LABELS_IMPORT);
  });

  it('it issues no request and reaches no other store: no axios, no client, no `/api/`, no second store read', () => {
    expect(storeSource).not.toContain(AXIOS_FROM);
    expect(storeSource).not.toContain(CLIENT_IMPORT);
    expect(storeSource).not.toContain(PROXY_PREFIX);
    expect(storeSource).not.toContain('useNotesStore(');
    expect(storeSource).not.toContain('useTreeStore(');
    expect(storeSource).not.toContain('useEditorStore(');
  });

  it('there is no second open-flag: the subject IS the open state, pinned as the absence of a `visible` field', () => {
    // `PropertiesDialog.vue` derives `visible` as a getter over this subject; a boolean here would be a second name for
    // one fact — the pair that drifts.
    expect(storeSource).not.toContain(VISIBLE_FIELD);
    expect(storeSource).toContain('subject: null');
  });
});
