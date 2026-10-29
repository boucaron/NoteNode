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
  static async listAttachments(page = 0, size = TABLE_PAGE_SIZE): Promise<Page<NoteAttachment>> {
    const res = await apiClient.get('/attachments/list', { params: { page, size } });

    return readListPage<NoteAttachment>(res.data, page, size);
  }
}
