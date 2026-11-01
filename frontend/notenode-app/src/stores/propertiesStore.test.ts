import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { toRaw } from 'vue';

import { usePropertiesStore } from './propertiesStore';
import type { Note } from '../models/Note';
import type { NoteNode } from '../models/NoteNode';

// Vite `?raw` (the `src/api/client.test.ts` pattern): two of this file's claims are about SOURCE TEXT - that the store
// holds a subject and no sentences, and that it reaches no request library and no other store.
import storeSource from './propertiesStore?raw';

/*
 * ITEM 28 (2026-10-30, docs/P5-PLAN.md section 2, your word "1 both") — the ONE subject the `Properties` dialog shows.
 * Two menu groups open that dialog over two different selections in two different stores, so the subject needs one
 * owner (D26 rule 2); the store is that owner and the dialog mounted once by `src/components/BrowseOtherDialogs.vue`
 * reads it there.
 *
 * WHAT THIS HARNESS PROVES. The store is DRIVEN: a real Pinia, the real actions, the real state. Three claims are real
 * risks rather than formalities:
 *  - a row with no identifier writes NOTHING. `Note.id` is typed `string | null` precisely because such a row exists in
 *    this application (a note created by a dialog whose answer had no body), and a dialog with nothing to name would be
 *    a dialog printing an empty identifier as if it were a fact.
 *  - `close` writes `null`, and it is the ONLY way a person clears it: Quasar's own close popup calls it, so the subject
 *    and "is the dialog open" cannot be out of step. There is no second boolean to drift against, and the source pin
 *    below counts that absence.
 *  - THE SUBJECT IS A REFERENCE TO THE ROW, NOT A COPY OF IT. `Note` rows are the very objects `notesStore` renders and
 *    patches in place (`patchRow` / `Object.assign`, D-2), and a folder row is the same `NoteNode` the tree and its
 *    index share (`src/models/TreeNode.ts`, D-1 closed that way in P4.4). Copying the fields would make the dialog show
 *    the row as it was when the entry was clicked — through a rename or a save that happened while it was open. The
 *    reference is pinned by identity AND by a write made to the row after the subject was taken.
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

    // Closing something that was never opened writes the same name. There is no "was it open" second state to unwind.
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

    // Identity, first: the very object, read through `toRaw` because a Pinia state read hands back a reactive proxy
    // (G48's trap: a `toBe` on the proxy and the raw object answer differently).
    expect(toRaw(subject.row)).toBe(row);

    // Then the claim the identity is FOR: a write that lands after the entry was clicked reaches the subject, because
    // the subject is the row the table patches in place. A copy of the fields would have frozen `first-name` in the
    // dialog while the table moved on to `second-name`.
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

/* Needles built from pieces (G36 / G50): this store's own header names the words and the files it refuses to hold, so
   an assertion that spelled them plainly would be counting prose. */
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
    // The words are printed by `../features/changeAttribution/changeLabels.ts` — by the DIALOG, not by the store. This
    // file could import it and does not, which is the difference between holding a subject and holding an account.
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
    // `src/components/PropertiesDialog.vue` derives `visible` as a getter over this subject. A boolean here would be a
    // second name for one fact — the pair that drifts.
    expect(storeSource).not.toContain(VISIBLE_FIELD);
    expect(storeSource).toContain('subject: null');
  });
});
