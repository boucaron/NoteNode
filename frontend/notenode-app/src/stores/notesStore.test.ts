import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia, storeToRefs } from 'pinia';

import { useNotesStore } from './notesStore';
import type { Note } from '../models/Note';
// Vite `?raw` (the src/api/client.test.ts pattern): half of D-5 is a TEMPLATE question — which two bindings
// write the selection — and the source text is what answers it.
import browseSource from '../views/Browse.vue?raw';

/*
 * P4.4 (docs/P4-PLAN.md §E.1: "Half of D-5: the two `@update:selectedNote` bindings and `selectedNote` land
 * in `notesStore` here") — the notes table's state, out of `Browse.vue` and into a store a test can drive.
 *
 * What is pinned, and why each one is a real risk rather than a formality:
 *  - `applyLoadedNotes` replaces the rows AND clears the selection. That clearing is the write `P4.3b` (D-8)
 *    had to await: `onNodeSelect` is async and its tail wipes `selectedNote`, so an FTS pick that selects
 *    before the load finishes ends up with an unticked row. The pin here is the tail itself.
 *  - `patchRow` mutates the row the table is already rendering (`Object.assign`, as `handleSaveNote` and
 *    `confirmNoteRename` did). Row identity is load-bearing: `P4.fix-1` (D-2) works only because QTable
 *    mutates `selected` in place and re-emits the same reference, which is what `HistoryDialog`'s
 *    `{ deep: true }` watcher leans on. Replacing rows instead of patching them would silently re-open D-2.
 *  - `prependRow` assigns a NEW array (`[note, ...rows]`), which is what `confirmNewNote` did — the front of
 *    the list is where a just-created note belongs, matching the backend's `create_date DESC` answer for
 *    `/notes/parent/{id}`.
 *  - the refs write through (the layouts emit `update:selectedNote` and `Browse.vue` answers with a plain
 *    assignment onto a `storeToRefs` ref), and `useSearch` mutates the selection array in place
 *    (`selectedNote.value = []` then `.push(note)`) — which reaches the store because the array IS the
 *    store's state.
 *
 * D-5 stays OPEN by decision **D19**: this pass moves the state; `P4.5`'s `useUnsavedChangesGuard()` is what
 * wraps both the row-click path and the checkbox path. Pinning the two bindings here is what keeps that
 * promise testable rather than oral.
 */

const note = (id: string, overrides: Partial<Note> = {}): Note => ({
  id,
  title: `Note ${id}`,
  content: `content of ${id}`,
  parentNotenodeId: 'root-1',
  createDate: null,
  active: true,
  ...overrides,
});

let store: ReturnType<typeof useNotesStore>;

beforeEach(() => {
  setActivePinia(createPinia());
  store = useNotesStore();
});

/* ------------------------------------------------------------------ *
 * Loading a node's notes
 * ------------------------------------------------------------------ */

describe("applyLoadedNotes: onNodeSelect's tail, as one action", () => {
  it('replaces the rows', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);

    expect(store.rows.map((row) => row.id)).toEqual(['n-1', 'n-2']);
  });

  it('clears the selection with them — the write P4.3b (D-8) had to await', () => {
    store.applyLoadedNotes([note('n-1')]);
    store.selectRow(note('n-1'));

    store.applyLoadedNotes([note('n-2')]);

    expect(store.rows.map((row) => row.id)).toEqual(['n-2']);
    expect(store.selected).toEqual([]);
  });

  it('an empty load empties both (the onNodeSelect(null) path: nothing open, nothing selected)', () => {
    store.applyLoadedNotes([note('n-1')]);
    store.selectRow(note('n-1'));

    store.applyLoadedNotes([]);

    expect(store.rows).toEqual([]);
    expect(store.selected).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * The selection (the half of D-5 this pass owns)
 * ------------------------------------------------------------------ */

describe('the QTable selection', () => {
  it('selectRow puts one row in the list the table reads (selection="single" still hands Quasar a list)', () => {
    const row = note('n-1');

    store.applyLoadedNotes([row, note('n-2')]);
    store.selectRow(row);

    expect(store.selected).toEqual([row]);
  });

  it('setSelected takes whatever the table emits (a checkbox tick, one row or none)', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.setSelected([note('n-1'), note('n-2')]);

    expect(store.selected.map((row) => row.id)).toEqual(['n-1', 'n-2']);

    store.setSelected([]);
    expect(store.selected).toEqual([]);
  });

  it('clearSelected empties it without touching the rows', () => {
    store.applyLoadedNotes([note('n-1')]);
    store.selectRow(store.rows[0]);
    store.clearSelected();

    expect(store.selected).toEqual([]);
    expect(store.rows).toHaveLength(1);
  });

  it('the two layout bindings that write it are still the two D-5 is about', () => {
    // D-5 stays OPEN (decision D19): a checkbox tick reaches neither hasContentChanged() nor loadRowContent().
    // P4.5 wraps both paths in useUnsavedChangesGuard(); this pins that the paths themselves did not move.
    const bindings = [...browseSource.matchAll(/@update:selectedNote="selectedNote = \$event"/g)];

    expect(bindings).toHaveLength(2);
  });

  it('a mutation the search feature makes on the array lands on the store (selectedNote.value = [] + push)', () => {
    const { selected } = storeToRefs(store);
    const row = note('n-1');

    store.applyLoadedNotes([row]);
    selected.value = [];
    selected.value.push(row);

    expect(store.selected.map((row2) => row2.id)).toEqual(['n-1']);
  });
});

/* ------------------------------------------------------------------ *
 * Row writes
 * ------------------------------------------------------------------ */

describe('row writes', () => {
  it('prependRow puts a created note at the FRONT and leaves the older rows in place', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.prependRow(note('n-new'));

    expect(store.rows.map((row) => row.id)).toEqual(['n-new', 'n-1', 'n-2']);
  });

  it('prependRow assigns a new array but keeps each row object (QTable reads rows by row-key="id")', () => {
    store.applyLoadedNotes([note('n-1')]);
    const before = store.rows;
    const firstRow = store.rows[0];

    store.prependRow(note('n-new'));

    expect(store.rows).not.toBe(before);
    expect(store.rows[1]).toBe(firstRow);
  });

  it('patchRow merges into the row the table is rendering, identity included (the D-2 / P4.fix-1 reliance)', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    const row = store.rows[0];

    const patched = store.patchRow('n-1', { title: 'Renamed', content: 'edited', active: true });

    expect(patched).toBe(true);
    expect(store.rows[0]).toBe(row);
    expect(row.title).toBe('Renamed');
    expect(row.content).toBe('edited');
    // an untouched field keeps its value: a patch is not a rebuild
    expect(row.parentNotenodeId).toBe('root-1');
  });

  it('patchRow answers false when no row has that id (the caller logs it, as handleSaveNote did)', () => {
    store.applyLoadedNotes([note('n-1')]);

    expect(store.patchRow('nope', { title: 'Nothing' })).toBe(false);
    expect(store.patchRow(null, { title: 'Nothing' })).toBe(false);
    expect(store.rows[0].title).toBe('Note n-1');
  });

  it('removeRow splices the deleted note out and reports what it did', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);

    expect(store.removeRow('n-1')).toBe(true);
    expect(store.rows.map((row) => row.id)).toEqual(['n-2']);
    expect(store.removeRow('n-1')).toBe(false);
    expect(store.removeRow(null)).toBe(false);
  });

  it('removeRow does not touch the selection (confirmDeleteNote never cleared it, and the walk shows it does not)', () => {
    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.selectRow(store.rows[0]);

    store.removeRow('n-2');

    expect(store.selected).toHaveLength(1);
    expect(store.selected[0].id).toBe('n-1');
  });

  it('findRow answers the row object, or undefined (confirmMoveNote patches through it)', () => {
    store.applyLoadedNotes([note('n-1')]);

    expect(store.findRow('n-1')).toBe(store.rows[0]);
    expect(store.findRow('nope')).toBeUndefined();
    expect(store.findRow(null)).toBeUndefined();
  });

  it('findRow is the shape QTable needs for a selection match: a different object, the same id', () => {
    store.applyLoadedNotes([note('n-1')]);

    const sameIdDifferentObject = note('n-1', { content: 'loaded from the search endpoint' });

    expect(store.findRow('n-1')).toBe(store.rows[0]);
    expect(sameIdDifferentObject).not.toBe(store.rows[0]);
    // which is why the search pick selects the row the table already has (Browse.vue selects `row`, found
    // through findRow) instead of the object the FTS endpoint returned
    store.selectRow(store.rows[0]);
    expect(store.selected[0]).toBe(store.rows[0]);
  });
});

/* ------------------------------------------------------------------ *
 * The refs the view binds
 * ------------------------------------------------------------------ */

describe('the refs Browse.vue binds write through to the store', () => {
  it('assigning the selection ref lands on the store (the template does this on a layout emit)', () => {
    const { rows, selected } = storeToRefs(store);

    store.applyLoadedNotes([note('n-1')]);
    selected.value = [store.rows[0]];

    expect(store.selected).toHaveLength(1);
    expect(rows.value).toBe(store.rows);
  });

  it('an action writes through to the same refs the template reads', () => {
    const { rows, selected } = storeToRefs(store);

    store.applyLoadedNotes([note('n-1'), note('n-2')]);
    store.selectRow(store.rows[1]);

    expect(rows.value.map((row) => row.id)).toEqual(['n-1', 'n-2']);
    expect(selected.value.map((row) => row.id)).toEqual(['n-2']);
  });

  it('a row patched in place is visible through the rows ref (no rebind needed)', () => {
    const { rows } = storeToRefs(store);

    store.applyLoadedNotes([note('n-1')]);
    store.patchRow('n-1', { title: 'Renamed' });

    expect(rows.value[0].title).toBe('Renamed');
    expect(rows.value).toBe(store.rows);
  });
});
