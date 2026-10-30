import { apiClient } from '../client';
import { readListPage, TABLE_PAGE_SIZE } from '../paging';
import type { Page } from '../../models/Page';
import type { NoteRestoreEvent } from '../../models/NodeHistory';

/**
 * THE READ OF `public.note_restore`, added 2026-10-30 on your word "4b" (docs/P5-PLAN.md section 2 item 28). One file
 * of its own rather than another pair of methods bolted onto `noteService.ts`: `NoteService` owns the writes of a note
 * row and the read of its saved versions, and this is neither - it is the read of a DIFFERENT table whose rows are the
 * application's own record of who brought a saved version back. The split is the one the backend already makes
 * (`NoteRestoreHistoryService` beside `NoteVersionRestoreService`, `NoteHistoryService` beside the note writes).
 *
 * WHY THIS ADDRESS HAS TO BE ASKED AT ALL, in one measured fact: the saved copies of a note carry NO author. Six
 * postgres triggers write them (`setup/sql/p5_13_historyChainOneTarget.SQL`), and a trigger never sees an HTTP caller,
 * so nothing in `note_history` can answer "who brought this back". The note row's own `lastChangedBy` answers "who last
 * WROTE the live row", and every write of both tables overwrites it - so an ordinary save after a restore would swallow
 * the restore if the History window had only that key to read. Your ruling 4 ("the two facts stay visibly different",
 * answered "4b") is what this module exists to honour.
 *
 * THE PAGE SHAPE, like every other list of this application since the paging close: `page` from 0, default size 50,
 * ceiling 200, the address's own order (newest event first, ties broken by the row identifier -
 * `backend/.../repository/NoteRestoreRepository.java`), and a caller's `sort` refused before it gets there
 * (`backend/.../web/Paging.java`). `readListPage` is the same unwrap the other reads use: an answer with no body
 * becomes an empty page, which is a fact about the data and not a failure - the answer this address gives for a note
 * that never had a version brought back, and for an identifier the database has never heard of.
 */
export class NoteRestoreHistoryService {
  /**
   * One page of one note's version-restore events, newest first.
   *
   * `noteId` is `string | null` for the same reason `NoteService.notesHistory` spells it that way: `Note.id` is typed
   * `string | null`, and a caller holding a row with no identifier is a caller that has nothing to ask about - which
   * its own caller refuses before this file is reached (`features/history/useRestoreRecord.ts`).
   */
  static async getRestoresOfNote(
    noteId: string | null,
    page = 0,
    size = TABLE_PAGE_SIZE,
  ): Promise<Page<NoteRestoreEvent>> {
    const url = `/notesVersionRestores/${noteId}`;

    const res = await apiClient.get(url, { params: { page, size } });

    return readListPage<NoteRestoreEvent>(res.data, page, size);
  }
}
