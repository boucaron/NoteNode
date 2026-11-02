import type { Note } from '../../models/Note';

import { noteRowIsDeleted } from './deletedSelection';

/**
 * P5.2 ROW 1 PIN 2 (2026-11-02, docs/P5.2-PLAN.md section 10 item 2, under ASK 1's ruling closed the same day): the one
 * account of "may this table's selection outlive the row it picked - and what does the panel say when it cannot".
 *
 * WHY A FILE OF ITS OWN. Two writes can end a notes-table selection - `src/stores/notesStore.ts`'s `applyLoadedNotes`
 * (a load replaced the rows) and its `removeRow` (this application marked a row out of the table) - and a third reader
 * prints what happened (`src/components/NotesPanel.vue`). Before this pin the two writes disagreed about the CLEAR and
 * neither of them could say anything: `applyLoadedNotes` wiped the selection in silence, `removeRow` left the selection
 * holding a row no table renders, and the panel printed nothing about either. Two files deciding one rule in two
 * sentences each is decision D26 rule 2's whole reason for a file: the questions and the wording live here, the store
 * asks them at the two moments it owns, and the panel prints the answer it is handed.
 *
 * THE DEFECT, measured and not imagined. docs/P5-ITEM26-STOP-20261031-1640.md finding 3 read it live in the owner's tab
 * on 2026-10-31: "A selection survives its row being hidden: after tick-off/tick-on, deletedchild came back already
 * selected without being re-tapped - a menu can act on a selection that is not on screen." docs/P5-PLAN.md section 5
 * carries it as a CANDIDATE DEFECT with its two shapes spelled out and the ruling it needs named; ASK 1 closed that
 * ruling on 2026-11-02 - "A marked row is a whole row that says it is marked ... it is inert for new writes and the
 * refusal names the remedy" - and ASK 2 answer (a) made this half a pinned pin. The note-side shape sat in
 * `src/stores/notesStore.test.ts` under its own title, in words that said the selection is never cleared, until this
 * pin re-pointed that row.
 *
 * WHAT THE RULE IS NOT, said because the neighbor ruling is load-bearing. A marked row that is STILL ON SHOW keeps its
 * pick, exactly as your word of 2026-10-27 ("if 'Show deleted' is selected and you delete a note or a node, it is not
 * shown while it should be shown") and `src/features/trash/useReReadAfterMarking.ts` decided: that pick is what the
 * `Restore` menu entry reads, and the state `../trash/deletedSelection.ts`'s `noteActionIsBlocked` makes inert for new
 * writes - `src/features/ui/useMenu.ts`'s grey-outs plus the refusals in the handlers it darkens. This file is about a
 * row that LEFT the show. It says nothing about a row the tick is still drawing, and it takes no blocking decision:
 * `./deletedSelection.ts` owns those, and this file reads that one account rather than writing a second one.
 *
 * WHY THE TWO QUESTIONS ARE TWO FUNCTIONS AND NOT ONE FLAG. They are asked at different moments about different
 * evidence. A load can answer only by comparing the pick with the rows about to be shown, and there the flag IS the
 * question - a live row that left with the list has been dropped in silence since `P4.3b` closed D-8, and ASK 1's ruling
 * is about a MARKED row saying what it is. A marking write answers by identity instead: the client copy of the row it is
 * splicing out still reads `active: true`, because the tick-off answer removes the row rather than patching it, so
 * reading the flag there would answer "was this row deleted" from a copy that has not been told it was.
 *
 * DISPLAY PLUS ONE STORE READ, and the sweep proves where the display half stops: nothing here issues a request, imports
 * `axios` or the shared client, holds a `/api` literal or a URL string, or reads a store - `src/api/client.test.ts`
 * reads this file as text in its `src/api` sweep and its count moves 102 -> 103 for the file alone. The state name these
 * functions decide for lives in `src/stores/notesStore.ts`, which is the only writer of it; the panel reads it through
 * `storeToRefs` and never copies it.
 */

/** The two ways a picked row can leave the show, named once, in the order the pin names them. `hidden` is a load that
 *  no longer holds the row (the notes tick went off, the page moved, another folder was picked); `marked` is this
 *  application's own marking write taking the row out of the table. */
export type ClearedSelectionReason = 'hidden' | 'marked';

/** Did a load just take a MARKED picked row out of the rows the table is about to show?
 *
 *  `rowsOnShow` is the list the table is being handed, not the list it is holding, so the caller asks BEFORE it writes.
 *  The match is on the row KEY for the measured reason every other row identity claim in this project names (D-2, probe
 *  case D, `src/features/trash/useReReadAfterMarking.ts`): a re-read hands the table fresh objects for the same ids, and
 *  a pick whose id survives in the new list has not lost its row. The flag read is `./deletedSelection.ts`'s, so a live
 *  row leaving the list answers false and stays as silent as it has been since `P4.3b`. */
export function noteSelectionIsHidden(picked: Note | undefined, rowsOnShow: readonly Note[]): boolean {
  if (picked === undefined) {
    return false;
  }

  if (rowsOnShow.some((row) => row.id === picked.id)) {
    return false;
  }

  return noteRowIsDeleted(picked);
}

/** Is the row this store is marking out of the table the very row the pick names?
 *
 *  Ids only, on purpose, and the paragraph above names why. A row this answer removes is a row the delete already
 *  committed - `confirmDeleteNote` calls `removeRow` after `NoteService.deleteNote` answered - and the client copy in
 *  the selection still carries the flag the request made old. */
export function markingClearsThePick(picked: Note | undefined, removedId: string | null): boolean {
  return picked !== undefined && removedId !== null && picked.id === removedId;
}

/** THE SENTENCE THE NOTES PANEL PRINTS, in the open, for the reason it is handed. Empty for no reason, which is what
 *  keeps the line absent when nothing left the table or when what left was a live row.
 *
 *  THE WORDING IS MINE, and it is not a ruling I was given: docs/P5.2-PLAN.md section 9 leaves "the wording of the two
 *  `alert()` sentences" as a ruling the owner has not given, and no ruling has been given for this line either. The two
 *  sentences below say only what the two functions above measured - the note, and where its row went - in the house's
 *  ASCII-only rule of 2026-11-02. Re-wording them is the owner's call, not this file's. */
export function noteSelectionClearedSentence(reason: ClearedSelectionReason | ''): string {
  switch (reason) {
    case 'marked':
      return 'Selection cleared: the note you picked was deleted and left this table.';

    case 'hidden':
      return 'Selection cleared: the note you picked is deleted and is not on show in this table.';

    default:
      return '';
  }
}
