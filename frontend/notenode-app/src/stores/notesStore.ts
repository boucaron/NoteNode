import { defineStore } from 'pinia';

import type { Note } from '../models/Note';

/**
 * P4.4 (docs/P4-PLAN.md §E.1, `P4.4` row: "**Half of D-5**: the two `@update:selectedNote` bindings and
 * `selectedNote` land in `notesStore` here") — the notes table's state.
 *
 * Two declarations, both of them reached from more than one place, which is how `R5` in the plan got
 * written down as the risk of this pass:
 *  - `notesData` — the rows of the node that is open. Written by `onNodeSelect` (a fetch), by
 *    `confirmNewNote` (prepend), by `handleSaveNote` / `confirmNoteRename` / `confirmMoveNote` (patch one
 *    row in place) and by `confirmDeleteNote` — which patches the row it marked when the notes panel's
 *    show-deleted tick is on and splices it out when the tick is off (2026-10-27, docs/P5-PLAN.md item 22).
 *  - `selectedNote` — the QTable selection. Written by `onNodeSelect` (cleared), by `onRowClick`, by
 *    `confirmNewNote`, by the search feature, and — since `P4.5a` — by the two `@update:selectedNote` bindings
 *    in the layouts, which hand the table's own payload to `Browse.vue`'s `onTableSelection`; that path defect
 *    is **D-5** (`P4.4` moved the state, `P4.5` merged the guard copies, `P4.5a` fed the fourth path through
 *    that one guard and closed it).
 *
 * Like `uiStore` and `treeStore`, this store holds **state only**. The requests stay with the caller that
 * owns the error dialogs: `applyLoadedNotes(notes)` is `onNodeSelect`'s tail — set the rows, clear the
 * selection — without a `NoteService` call inside the store, so a unit test can prove the tail without a
 * network and without a DOM.
 *
 * Row patches are in place (`patchRow`), because the array elements are the objects the table is
 * rendering and `QTable` mutates `selected` in place too — the behaviour `P4.fix-1` had to lean on for
 * the history preview (`{ deep: true }` in `HistoryDialog.vue`, D-2).
 */
export interface NotesState {
  /** The rows of the open node (`Browse.vue`'s `notesData`). */
  rows: Note[];
  /** The QTable selection, kept as an array because `selection="single"` still hands Quasar a list. */
  selected: Note[];
}

export const useNotesStore = defineStore('notes', {
  state: (): NotesState => ({
    rows: [],
    selected: [],
  }),

  actions: {
    /** `onNodeSelect`'s tail, as one action: a node's notes replace the rows and the selection is cleared.
     *  The clearing is load-bearing — it is the write `useSearch` had to await (`P4.3b`, D-8). */
    applyLoadedNotes(rows: Note[]) {
      this.rows = rows;
      this.selected = [];
    },

    setSelected(selection: Note[]) {
      this.selected = selection;
    },

    clearSelected() {
      this.selected = [];
    },

    selectRow(note: Note) {
      this.selected = [note];
    },

    prependRow(note: Note) {
      this.rows = [note, ...this.rows];
    },

    /** Merge a patch into the row with this id, the way `handleSaveNote` and `confirmNoteRename` did with
     *  `Object.assign`. `true` when the row was found; both callers logged when it was not. Since 2026-10-27 it is
     *  also the write `confirmDeleteNote` uses when the notes tick is on: a note the delete marked keeps its place in
     *  the table with `{ active: false }` on it, which is the flag `../trash/trashLabels.ts` turns into `Deleted`. */
    patchRow(id: string | null, patch: Partial<Note>): boolean {
      const row = this.rows.find((candidate) => candidate.id === id);

      if (!row) {
        return false;
      }

      Object.assign(row, patch);
      return true;
    },

    /** `confirmDeleteNote`'s splice — the answer for an UNTICKED table, where a marked row is neither in the list nor
     *  in the address it came from — with the "not found in the local list" answer the caller logged. */
    removeRow(id: string | null): boolean {
      const index = this.rows.findIndex((candidate) => candidate.id === id);

      if (index === -1) {
        return false;
      }

      this.rows.splice(index, 1);
      return true;
    },

    findRow(id: string | null): Note | undefined {
      return this.rows.find((candidate) => candidate.id === id);
    },
  },
});
