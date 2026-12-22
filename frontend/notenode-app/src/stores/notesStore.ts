import { defineStore } from 'pinia';

import type { Note } from '../models/Note';
import {
  markingClearsThePick,
  noteSelectionIsHidden,
  type ClearedSelectionReason,
} from '../features/trash/clearedSelection';

/**
 * The notes table's state (P4.4, docs/P4-PLAN.md §E.1, the "Half of D-5" row).
 *
 * State only, like `uiStore` and `treeStore`: requests stay with the callers that own the error dialogs, so a
 * unit test drives the store without a network or a DOM. `applyLoadedNotes` is `onNodeSelect`'s tail — set the
 * rows, clear the selection — with no `NoteService` call inside.
 *
 * Two declarations reached from more than one place (the risk plan `R5` named):
 *  - `rows` — written by `onNodeSelect` (a fetch), `confirmNewNote` (prepend) and `handleSaveNote` /
 *    `confirmNoteRename` / `confirmMoveNote` (patch one row in place); `confirmDeleteNote` patches the marked row
 *    when the show-deleted tick is on and splices it out when off (2026-10-27, docs/P5-PLAN.md item 22).
 *  - `selected` — the QTable selection. Written by `onNodeSelect` (cleared), `onRowClick`, `confirmNewNote` and the
 *    search feature; since P4.5a the layouts' two `@update:selectedNote` bindings hand the table's payload to
 *    `Browse.vue`'s `onTableSelection` — the one guard the four paths share (defect D-5).
 *
 * Row patches are in place (`patchRow`): the array elements are the objects the table renders and `QTable` mutates
 * `selected` in place too — the reliance D-2 / `P4.fix-1` leans on (`{ deep: true }` in `HistoryDialog.vue`).
 *
 * `selectionClearedReason` (P5.2 row 1 pin 2, 2026-11-02, docs/P5.2-PLAN.md §10 item 2) is why the two row writes
 * answer a question instead of just wiping: a selection may not survive its own row being hidden or marked. The
 * rule lives in `../features/trash/clearedSelection.ts`, which `src/components/NotesPanel.vue` reads for its
 * wording; this store owns the name, answers it at `applyLoadedNotes` / `removeRow` and retires it at the three
 * moments a pick is made or un-made. Nothing here reaches a request.
 */
export interface NotesState {
  /** The rows of the open node (`Browse.vue`'s `notesData`). P5.10: ONE PAGE of the node's rows, not the whole
   *  node — `totalRows` is the whole list's count, and the pager is drawn from it. */
  rows: Note[];
  /** The QTable selection, kept as an array because `selection="single"` still hands Quasar a list. */
  selected: Note[];
  /** Rows in this table's whole list — live rows plus, while the notes tick is on, this folder's deleted rows
   *  (the sum `../features/trash/notesWindow.ts` pages over). 0 until a load answers. */
  totalRows: number;
  /** Which page is on screen, counting the way the backend counts: 0 is the first page. Quasar's pager counts from
   *  1 and converts at the table's boundary (`src/features/browse/useBrowseTreeWiring.ts`). */
  pageNumber: number;
  /** WHY the table holds no pick, when the reason is one this application caused (P5.2 row 1 pin 2, 2026-11-02).
   *  `''` = nothing to say — nothing left, or a live row left, dropped in silence since `P4.3b` closed D-8. The two
   *  names come from `../features/trash/clearedSelection.ts`; the ONE reader is `src/components/NotesPanel.vue`,
   *  which turns them into its line through that file's wording. Same shape as `src/stores/trashStore.ts`'s two
   *  refusal sentences — the last answer the table got, kept until something else answers it — and written by one
   *  action of this store. */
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
    /** `onNodeSelect`'s tail, as one action: a node's rows replace the table's and the selection is cleared. The
     *  clearing is load-bearing — the write `useSearch` had to await (`P4.3b`, D-8).
     *  P5.10 grew `totalRows` and `pageNumber` for the pager; both default to the single-page reading, so callers
     *  that do not page yet keep working, and the notes table's owner passes both. */
    applyLoadedNotes(rows: Note[], totalRows = rows.length, pageNumber = 0) {
      /* P5.2 row 1 pin 2, asked BEFORE the rows are replaced: is the picked row one the delete marked, and is it
         absent from the rows about to be shown? Asking after the write cannot answer it, and the OLD list would
         answer the wrong question — the new list IS what the table shows. A marked row the new list holds keeps its
         pick (owner ruling 2026-10-27, kept by `../trash/useReReadAfterMarking.ts`); a live row that left stays the
         silent clear `P4.3b` made load-bearing. */
      const hidden = noteSelectionIsHidden(this.selected[0], rows);

      /* The pick outlives a re-ask of the same list (P8 session 46, 2026-11-10, owner-ruled): measured live, every load
       * path — load, folder re-pick, filter pick, tick, pager press, jump — wiped a pick the new answer still held, and
       * `src/components/TagPickerBar.vue` gates the tag attach on `selectedNoteId === null`, so a wiped pick disabled it.
       * The pick is kept when the rows about to be shown hold a row with the SAME ID, as the NEW object: row identity is
       * load-bearing (`patchRow` above, D-2 / P4.fix-1 — `QTable` mutates `selected` in place and re-emits the same
       * reference, `HistoryDialog.vue`'s `{ deep: true }` leans on it), so the selection names a row the table renders.
       * Unchanged (owner rulings 2026-10-27 and 2026-11-02): a pick whose row genuinely left is still cleared;
       * `noteSelectionIsHidden` still answers the marked case, `selectionClearedReason` still says `hidden` for it and
       * stays silent for a live row (D-8 / P4.3b stands); `removeRow` / `markingClearsThePick` untouched; no new name,
       * no request, no new state field — `selected` is written by the same four actions that own it (D26 rule 2). */
      const stillOnShow =
        this.selected[0] === undefined ? undefined : rows.find((row) => row.id === this.selected[0]?.id);

      this.rows = rows;
      this.selected = stillOnShow === undefined ? [] : [stillOnShow];
      this.totalRows = totalRows;
      this.pageNumber = pageNumber;

      this.setSelectionClearedReason(hidden ? 'hidden' : '');
    },

    /** THE ONE WRITER OF THE NAME (D26 rule 2): every clear and every pick goes through this action, so no second line
     *  can wipe it. `''` is not a clearing, it is "nothing to say": a pick made or un-made retires a sentence that has
     *  stopped being an answer. */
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
      // P5.10: a created row joins the list, so the pager's count must follow or the count the user reads stops
      // matching what the table holds.
      this.totalRows += 1;
    },

    /** Merge a patch into the row with this id, the way `handleSaveNote` and `confirmNoteRename` did with
     *  `Object.assign`. `true` when found; both callers logged when not. Since 2026-10-27 also the write
     *  `confirmDeleteNote` uses when the notes tick is on: a marked note keeps its place with `{ active: false }`, the
     *  flag `../trash/trashLabels.ts` turns into `Deleted`. */
    patchRow(id: string | null, patch: Partial<Note>): boolean {
      const row = this.rows.find((candidate) => candidate.id === id);

      if (!row) {
        return false;
      }

      Object.assign(row, patch);
      return true;
    },

    /** `confirmDeleteNote`'s splice — the answer for an UNTICKED table, where a marked row is in neither the list nor
     *  the address it came from — with the "not found" answer the caller logged.
     *  Since P5.2 row 1 pin 2 (2026-11-02) it also ends a pick that named this row: the row leaving IS the row the
     *  delete just marked — the 'marked' half of "a selection must not survive its own row being hidden or marked",
     *  the defect `docs/P5-ITEM26-STOP-20261031-1640.md` finding 3 read live. Before that pin the selection kept
     *  holding a row no table renders — a pick `src/features/ui/useMenu.ts` and `useBrowseComposition.ts` could still
     *  act on. A row leaving BESIDE the pick leaves it alone, which `src/stores/notesStore.test.ts` has always pinned. */
    removeRow(id: string | null): boolean {
      const index = this.rows.findIndex((candidate) => candidate.id === id);

      if (index === -1) {
        return false;
      }

      const marking = markingClearsThePick(this.selected[0], id);

      this.rows.splice(index, 1);
      // The twin of `prependRow`'s line, for the same reason: with the notes tick OFF the row is gone from the list
      // and from the count (`../note/useNoteNewAndDeleteDialogs.ts` splices here).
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
