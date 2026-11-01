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
  /** The rows of the open node (`Browse.vue`'s `notesData`). P5.10: this is ONE PAGE of the node's rows, not the whole
   *  node - which is what `totalRows` is for, and the reason the table's pager is drawn from it. */
  rows: Note[];
  /** The QTable selection, kept as an array because `selection="single"` still hands Quasar a list. */
  selected: Note[];
  /** How many rows this table's whole list has - live rows plus, while the notes tick is on, this folder's deleted
   *  rows (the sum `../features/trash/notesWindow.ts` pages over). 0 until a load answers. */
  totalRows: number;
  /** Which page of that list is on screen, counting the way the backend counts: 0 is the first page. Quasar's own
   *  pager counts from 1 and converts at the table's boundary (`src/features/browse/useBrowseTreeWiring.ts`). */
  pageNumber: number;
}

export const useNotesStore = defineStore('notes', {
  state: (): NotesState => ({
    rows: [],
    selected: [],
    totalRows: 0,
    pageNumber: 0,
  }),

  actions: {
    /** `onNodeSelect`'s tail, as one action: a node's rows replace the table's and the selection is cleared.
     *  The clearing is load-bearing - it is the write `useSearch` had to await (`P4.3b`, D-8).
     *
     *  P5.10 grew two arguments, both needed to draw a pager: `totalRows` (how many the whole list has) and
     *  `pageNumber` (which page of it is being applied). Both default to the single-page reading - a caller that hands
     *  a page and says nothing gets that page's own count - so the callers that do not page yet keep working, and the
     *  notes table's owner passes both. */
    applyLoadedNotes(rows: Note[], totalRows = rows.length, pageNumber = 0) {
      this.rows = rows;
      this.selected = [];
      this.totalRows = totalRows;
      this.pageNumber = pageNumber;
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
      // P5.10: a row the app created is a row the list now has, and the pager has to know it or the count the user
      // reads stops matching what the table holds.
      this.totalRows += 1;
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
      // The twin of `prependRow`'s line, for the same reason (`../note/useNoteNewAndDeleteDialogs.ts` splices here when
      // the notes tick is OFF, so the row is gone from the list and from the count).
      this.totalRows = Math.max(0, this.totalRows - 1);
      return true;
    },

    findRow(id: string | null): Note | undefined {
      return this.rows.find((candidate) => candidate.id === id);
    },
  },
});
