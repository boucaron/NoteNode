import { defineStore } from 'pinia';

import type { Note } from '../models/Note';
import {
  markingClearsThePick,
  noteSelectionIsHidden,
  type ClearedSelectionReason,
} from '../features/trash/clearedSelection';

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
 *
 * P5.2 ROW 1 PIN 2 (2026-11-02, docs/P5.2-PLAN.md section 10 item 2) added ONE state name, `selectionClearedReason`,
 * and it is the reason the two row writes below now answer a question instead of just wiping: a selection may not
 * survive its own row being hidden or marked - it clears, and the panel says so. The rule itself lives in
 * `../features/trash/clearedSelection.ts`, which `src/components/NotesPanel.vue` reads for its wording; this store owns
 * the name and answers it at the two moments it already owns (`applyLoadedNotes` and `removeRow`) and retires it at the
 * three moments a pick is made or un-made. Nothing new here reaches a request: `src/api/client.test.ts`'s axios gate
 * still answers 0 for every file outside `src/api`, and no `/api` literal joined this file.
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
  /** P5.2 row 1 pin 2 (2026-11-02): WHY the table holds no pick, when the reason is one this application caused.
   *  `''` means there is nothing to say - nothing left the table, or what left was a live row, which has been dropped
   *  in silence since `P4.3b` closed D-8. The two names come from `../features/trash/clearedSelection.ts`, and the ONE
   *  reader is `src/components/NotesPanel.vue`, which turns them into its line through that file's own wording. It is
   *  the shape `src/stores/trashStore.ts`'s two refusal sentences already use - the last answer the table got, kept
   *  until something else answers it - and it is written by one action of this store, named below. */
  selectionClearedReason: ClearedSelectionReason | '';
}

export const useNotesStore = defineStore('notes', {
  state: (): NotesState => ({
    rows: [],
    selected: [],
    totalRows: 0,
    pageNumber: 0,
    selectionClearedReason: '',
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
      /* P5.2 row 1 pin 2, ASKED BEFORE the rows are replaced: is the row this table was picking one the delete marked,
         and is it absent from the rows about to be shown? Asking after the write cannot answer it, and asking the OLD
         list would answer the wrong question - the new list IS what the table shows. A marked row the new list holds is
         on show and keeps its pick (your word of 2026-10-27, kept by `../trash/useReReadAfterMarking.ts`); a live row
         that left with the list is the silent clear `P4.3b` made load-bearing and it is still silent. */
      const hidden = noteSelectionIsHidden(this.selected[0], rows);

      /* THE PICK NOW OUTLIVES A RE-ASK OF THE SAME LIST (2026-11-10, `P8` working session 46, the owner's report verbatim:
       * "actually, I cannot add a tag now to a selected note !" and his word on this shape, verbatim: "Ok do it"). WHAT WAS
       * MEASURED LIVE, not inferred: read out of his own tab with `C:/msys64/tmp/p8_r1012_read_after_commit.mjs` (DOM only --
       * 0 click, 0 key, 0 fetch, 0 write, 0 cookie read) the notes row stood `class="cursor-pointer"` with NO `selected`, the
       * table's own bottom line read `1-1 of 1` with no `1 record selected`, and the tag attach read `disabled: true` -- the
       * table held no pick, and `src/components/TagPickerBar.vue` gates the attach on `:disable="selectedNoteId === null"`. A
       * load, a folder re-pick, a filter pick, a tick, a pager press or a jump all reach this action, and until now EVERY one
       * of them wiped a pick that the new answer still contained. WHAT CHANGES: the pick is kept when the rows about to be
       * shown hold a row with the SAME ID, and it is kept as the NEW object, not the old one -- row identity is load-bearing
       * here (`patchRow` above, `P4.fix-1` / D-2: `QTable` mutates `selected` in place and re-emits the same reference, and
       * `HistoryDialog.vue`'s `{ deep: true }` watcher leans on it), so the selection now names a row the table is rendering.
       * WHAT DOES NOT CHANGE, and it is the half the owner ruled on 2026-10-27 and 2026-11-02: a pick whose row genuinely LEFT
       * the list is still cleared, `noteSelectionIsHidden` still answers the marked case, `selectionClearedReason` still says
       * `hidden` for it and stays silent for a live row that left (`P4.3b`'s D-8 stands exactly as decided), and `removeRow` /
       * `markingClearsThePick` are untouched. NO new name, NO request, NO `/api` literal, NO new state field: `selected` is
       * written by the same four actions that already own it (D26 rule 2). */
      const stillOnShow =
        this.selected[0] === undefined ? undefined : rows.find((row) => row.id === this.selected[0]?.id);

      this.rows = rows;
      this.selected = stillOnShow === undefined ? [] : [stillOnShow];
      this.totalRows = totalRows;
      this.pageNumber = pageNumber;

      this.setSelectionClearedReason(hidden ? 'hidden' : '');
    },

    /** THE ONE WRITER OF THE NAME (decision D26 rule 2): every clear and every pick in this store goes through this
     *  action, so no reader can hold a private copy of it and no second line can wipe it. `''` is not a clearing, it is
     *  "there is nothing to say": a pick made or un-made retires a sentence that has stopped being an answer. */
    setSelectionClearedReason(reason: ClearedSelectionReason | '') {
      this.selectionClearedReason = reason;
    },

    setSelected(selection: Note[]) {
      this.selected = selection;

      this.setSelectionClearedReason('');
    },

    clearSelected() {
      this.selected = [];

      // An un-pick the caller asked for names no row and announces nothing of its own.
      this.setSelectionClearedReason('');
    },

    selectRow(note: Note) {
      this.selected = [note];

      this.setSelectionClearedReason('');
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
     *  in the address it came from — with the "not found in the local list" answer the caller logged.
     *
     *  Since 2026-11-02 (P5.2 row 1 pin 2, docs/P5.2-PLAN.md section 10 item 2) it also ends a pick that named this row: the row leaving
     *  IS the row the delete just marked, which is the 'marked' half of "a selection must not survive its own row being
     *  hidden or marked", and the defect `docs/P5-ITEM26-STOP-20261031-1640.md` finding 3 read live. Until that pin the
     *  selection went on holding a row no table renders - a pick `src/features/ui/useMenu.ts` and
     *  `src/features/browse/useBrowseComposition.ts` could still act on. A row leaving BESIDE the pick still leaves the
     *  pick alone, which is what `src/stores/notesStore.test.ts` has always pinned and now says by name. */
    removeRow(id: string | null): boolean {
      const index = this.rows.findIndex((candidate) => candidate.id === id);

      if (index === -1) {
        return false;
      }

      const marking = markingClearsThePick(this.selected[0], id);

      this.rows.splice(index, 1);
      // The twin of `prependRow`'s line, for the same reason (`../note/useNoteNewAndDeleteDialogs.ts` splices here when
      // the notes tick is OFF, so the row is gone from the list and from the count).
      this.totalRows = Math.max(0, this.totalRows - 1);

      if (marking) {
        this.selected = [];

        this.setSelectionClearedReason('marked');
      }

      return true;
    },

    findRow(id: string | null): Note | undefined {
      return this.rows.find((candidate) => candidate.id === id);
    },
  },
});
