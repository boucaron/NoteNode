import type { Page } from '../../models/Page';
import type { Note } from '../../models/Note';

/**
 * P5.10 (2026-10-29): the math behind ONE page of the notes table when the "Show deleted" tick is on.
 *
 * WHY IT IS ITS OWN FILE. The notes table is fed by two addresses that are paged separately - `GET /notes/parent/{key}`
 * for the selected folder's live rows and `GET /notes/inactive` for the whole application's deleted rows, narrowed to
 * this folder by the row's own `parentNotenodeId` (the ruling of 2026-10-27, ask 19). A page of the TABLE cannot be a
 * page of either address: it is a window over the SUM of them. That arithmetic is the whole of this file, it is pure,
 * and putting it here is what keeps `./useTrashPanel.ts` inside its line budget while the requests stay there.
 *
 * THE RULING THIS IMPLEMENTS (the assistant's recommendation of 2026-10-29, the user's answer still open): ONE
 * CONTINUOUS LIST - the folder's live rows first, its deleted rows after them, and one honest pager over the sum. The
 * other shape that was offered is the same page index asked of both addresses and drawn one after the other, which
 * would make one table row's position depend on which address it came from.
 *
 * WHAT "HONEST" MEANS HERE. `total` is live rows plus this folder's deleted rows, and a row is at the position the
 * user sees it at: page 0 holds live rows and, when the live rows run out on that page, the deleted rows start there;
 * a later page continues where the previous one stopped. The window never repeats a row and never skips one.
 *
 * ONE COST, said plainly. The deleted half is counted from `GET /notes/inactive` read to its end, because that
 * address answers the whole application and nothing about it names a folder until the rows are read. A folder with no
 * deleted notes therefore still costs the same read as one with ten - see `./useTrashPanel.ts`, which does that read
 * only while the tick is on.
 */
export interface NotesWindow {
  rows: Note[];
  total: number;
  /** Which page this window is, echoed back so the store that draws the pager reads it off the answer instead of
   *  remembering what it asked for. */
  pageNumber: number;
}

/**
 * Cut one table page out of the two lists.
 *
 * `live` is the page the parent address answered for THIS page index and page size, so its `content` is exactly the
 * live rows of this window (same size, same 0-based index - the reason the table's page size is the size it asks with).
 * `deletedForNode` is every deleted row of this folder, in the order the trash address answered them, already narrowed
 * by `parentNotenodeId`.
 *
 * The live rows of the window are `live.content` (shorter than `pageSize` only at the end of the live list). Whatever
 * room is left is filled from the deleted rows, starting at how far past the live list this window begins:
 * `pageNumber * pageSize - live.totalElements`, floored at zero.
 *
 * Worked examples, all with a page size of 50:
 *  - 7 live rows, 3 deleted, page 0: 7 live + 3 deleted = 10 rows, total 10, one page.
 *  - 120 live, 40 deleted, page 0 and 1: 50 live each. Page 2: 20 live (the last of them) + 30 deleted. Page 3:
 *    no live rows, deleted rows 30..40 - 11 rows. Total 160, four pages.
 *  - 0 live, 4 deleted, page 0: 4 deleted.
 */
export function joinNotesPage(
  live: Page<Note>,
  deletedForNode: Note[],
  pageNumber: number,
  pageSize: number,
): NotesWindow {
  const liveRows = live.content;
  const room = pageSize - liveRows.length;
  const deletedStart = Math.max(0, pageNumber * pageSize - live.totalElements);
  const rows = room > 0 ? [...liveRows, ...deletedForNode.slice(deletedStart, deletedStart + room)] : liveRows;

  return { rows, total: live.totalElements + deletedForNode.length, pageNumber };
}
