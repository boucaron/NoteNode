import { apiClient } from '../client';
import { readListPage, TABLE_PAGE_SIZE } from '../paging';
import type { Page } from '../../models/Page';
import { NoteAttachment } from '../../models/NoteAttachment';

/**
 * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): `GET /attachments/list` answers a page now, so this read takes
 * a page number and a size and hands back a `Page` (`page` counting from 0, the counting the backend uses). The table
 * that renders it (`./AttachmentDialog.vue`) is paginated by the server from this file's `TABLE_PAGE_SIZE` 50; the
 * `[10]` that file used to pin its size selector to is gone, which is what a server-driven pager costs on the screen.
 */
export class AttachmentService {
  /**
   * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): the SAME address, and a note it can be asked
   * about. `noteId` is optional and travels as a query key when it is there - no new address, no new verb, no new body,
   * and a call that names no note composes the exact URI it composed before this piece (`/api/attachments/list?page=0
   * &size=50`, pinned in `src/api/client.test.ts` entry 1, unchanged character for character). The filtered URI is the
   * sixteenth entry of that inventory.
   *
   * WHY THE KEY IS OMITTED RATHER THAN SENT EMPTY: the backend reads an absent key and an empty one as the same thing -
   * the unfiltered list - and it is the backend that says so, in `NoteAttachmentController#listActiveAttachments`. What
   * this module refuses to do is send a key that names nothing: a `noteId=` with nothing after it is a request that
   * looks filtered and is not, and the honest spelling of "no note" here is no key at all.
   */
  static async listAttachments(
    page = 0,
    size = TABLE_PAGE_SIZE,
    noteId?: string | null,
  ): Promise<Page<NoteAttachment>> {
    const res = await apiClient.get('/attachments/list', {
      params: noteId ? { page, size, noteId } : { page, size },
    });

    return readListPage<NoteAttachment>(res.data, page, size);
  }
}
