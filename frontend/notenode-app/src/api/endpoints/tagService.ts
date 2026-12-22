import { apiClient } from '../client';
import { readListPage, TABLE_PAGE_SIZE } from '../paging';
import type { Page } from '../../models/Page';
import type { Note } from '../../models/Note';
import type { Tag, TagNoteLink } from '../../models/Tag';

/**
 * THE TAG ADDRESSES (P8 line 899 STAGE 2, 2026-11-09; two methods added 2026-11-10, STAGE C): eleven methods, one per
 * address, in `noteService.ts`'s shape - `apiClient`, a `Page` unwrapped by `readListPage`, a body on the write.
 *
 * NOT OWNED HERE: no list, no selection, no filter value. `stores/tagsStore.ts` owns the tag state and
 * `features/tags/useTagPanel.ts` owns the asking (decision D26 rule 2, the split `noteService.ts` /
 * `useBrowseTreeWiring.ts` already are). This file turns a call into a request and a response into a model.
 *
 * THE ONE REFUSAL PATH: every tag write can answer 400 (a blank or over-64 name, half a colour pair), 401 (credentials
 * that name nobody), 403 (a tag that is not the caller's) and 409 (the 5-per-note cap, the 50-name cap, a name clash) -
 * all in the one problem shape `backend/.../web/ApiProblemAdvice.java` writes, the refusing site's sentence verbatim in
 * `detail`. No method here catches any of it: `src/api/client.ts`'s response interceptor records the failure frame and
 * opens the permission dialog for the 401/403 pair, and the `catch` at the call site in `useTagPanel.ts` shows the
 * sentence, the way `confirmDeleteNote`'s refusal and the trash refusal are shown. A tag refusal is a sentence to print,
 * not an error to swallow.
 *
 * WHY THE TWO READS RETURN A `Page` AND THE CHIP READ RETURNS AN ARRAY: the picker's list and the tagged-notes read are
 * PAGED addresses (docs/P5-PLAN.md section 6 row 3: default 50, ceiling 200), while `GET /tags/ofNotes` answers a set
 * bounded on both ends by ruling - at most 200 note ids, at most 5 links per note - so there is nothing to page over.
 * `readListPage` is not applied to it: a `Page` unwrap of an array answers an empty page, which would turn a real chip
 * list into nothing.
 *
 * WHY `removeTagFromNote` RETURNS NOTHING: `DELETE /tags/notes/{noteId}` is 204 with no body - the fact it reports is
 * the ABSENCE of a link. The caller re-reads the row's chips rather than being handed a body.
 *
 * COUNTERS (P8 STAGE C, 2026-11-10, docs/P8-PLAN.md section 63): the four tag-ROW writes (`renameTag`, `recolourTag`,
 * `markTagInactive`, `restoreTag`) name `Tag.revision`; the chip detach (`removeTagFromNote`) names `TagNoteLink.revision`,
 * the LINK's counter, which `setup/sql/p8_33_revisionOnNoteTag.SQL` gave `public.note_tag` for exactly this write.
 * `addTagToNote` and `createTag` name none, by ruling: a create holds no row, and a row that does not exist has no
 * counter to name. A body that names nothing is refused 400 before the backend looks at a row, and a counter that lost is
 * refused 409; no method here catches either - `useTagPanel.ts` prints the refusing site's own sentence.
 *
 * WHY NO METHOD HERE CALLS `api/revisionAdoption.ts`: this module hands its caller the ROW the backend answered, and the
 * caller (`useTagPanel.ts`, through `tagsStore.applyTagWrite`) stores it - name, pair, flag and counter together.
 * Adoption exists for the note and folder tables, where three write sites treat the answer as opaque; here the answer is
 * typed `Tag`, so the counter travels with it and a second reading of the rule would be a second place it can drift.
 */
export class TagService {
  /** The picker's list: this caller's ACTIVE tags, one page, newest first (the order `TagRepository` spells). */
  static async getTagsOfCaller(page = 0, size = TABLE_PAGE_SIZE): Promise<Page<Tag>> {
    const res = await apiClient.get('/tags', { params: { page, size } });

    return readListPage<Tag>(res.data, page, size);
  }

  /** EVERY note of this caller carrying that name, ANYWHERE in the tree. An absent or unknown name answers an empty
   *  page, not a refusal. */
  static async getNotesCarryingTag(name: string, page = 0, size = TABLE_PAGE_SIZE): Promise<Page<Note>> {
    const res = await apiClient.get('/tags/notes', { params: { tag: name, page, size } });

    return readListPage<Note>(res.data, page, size);
  }

  /** THE CHIPS of the note rows a page is holding, in ONE request. An empty `noteIds` asks NOTHING: no URL is built,
   *  because a table holding no rows has no chips to draw and the backend's own cap on this read is a refusal a table
   *  must never reach by accident. */
  static async getChipsOfNotes(noteIds: string[]): Promise<TagNoteLink[]> {
    if (noteIds.length === 0) {
      return [];
    }

    const res = await apiClient.get('/tags/ofNotes', { params: { notes: noteIds } });

    return Array.isArray(res.data) ? (res.data as TagNoteLink[]) : [];
  }

  /** Open creation: `{"name": ...}` as typed. The answer is the tag the name means - created, brought back from a marked
   *  row, or already there - which is why no method here pretends to know whether a row was made. */
  static async createTag(name: string): Promise<Tag> {
    const res = await apiClient.post('/tags', { name });

    return res.data as Tag;
  }

  /** Rename one tag. No `note_tag` row moves: a chip reads the tag ROW, so every note carrying the old word keeps
   *  carrying it. `revision` is the number the caller's copy of the row carries - the backend refuses a rename that
   *  names none (400) and refuses one whose number lost (409). */
  static async renameTag(tagId: string, name: string, revision: number): Promise<Tag> {
    const res = await apiClient.patch(`/tags/${tagId}/name`, { name, revision });

    return res.data as Tag;
  }

  /** The colour PAIR, in one request. Both null is the clearing of the colour - the plain outlined chip; one null is the
   *  half pair the backend refuses at 400 before it writes. */
  static async recolourTag(
    tagId: string,
    colorDay: string | null,
    colorNight: string | null,
    revision: number,
  ): Promise<Tag> {
    const res = await apiClient.patch(`/tags/${tagId}/colour`, { colorDay, colorNight, revision });

    return res.data as Tag;
  }

  /** The SOFT delete. It answers the MARKED row (200), not an empty body, so the caller can read the flag it now carries.
   *  This is not a purge and nothing in this module can make it one. */
  static async markTagInactive(tagId: string, revision: number): Promise<Tag> {
    const res = await apiClient.delete(`/tags/${tagId}`, { data: { revision } });

    return res.data as Tag;
  }

  /** THE MARKED LIST: this caller's tags that were marked and never purged - `GET /tags/inactive`, the twin of
   *  `GET /notes/inactive` and `GET /notenodes/inactive`, added 2026-11-10 on the owner's ask. Paged like the picker's
   *  list, in the picker's own order, and every row of it carries its counter - which is what the Restore button needs
   *  to name. */
  static async listInactiveTags(page = 0, size = TABLE_PAGE_SIZE): Promise<Page<Tag>> {
    const res = await apiClient.get('/tags/inactive', { params: { page, size } });

    return readListPage<Tag>(res.data, page, size);
  }

  /** BRING ONE MARKED TAG BACK, by its identifier and with the counter its row carries: `PATCH /tags/{id}/restore`, the
   *  tag twin of the note and node restores, ruled 2026-11-10. TWO ANSWERS, and a caller has to be able to tell them
   *  apart: 200 with the row when the write happened, and 204 with NO body when the tag was already active - spelled the
   *  same way `noteRestoreHistoryService` spells the note restore's. WHY THE ANSWER IS `Tag | null` AND NOT `Tag`: a 204
   *  answers `null`, and a `Tag` here would be this module inventing a row for an answer that carried none. A 204 is not
   *  a failure and not a write: nothing moved, so no counter moved and the caller keeps what it holds. */
  static async restoreTag(tagId: string, revision: number): Promise<Tag | null> {
    const res = await apiClient.patch(`/tags/${tagId}/restore`, { revision });

    return res.status === 204 ? null : (res.data as Tag);
  }

  /** Put that NAME on that note, creating the tag under the caller first if the account does not hold it - the attach the
   *  chip row needs, in the shape open creation implies: the screen knows a WORD before it knows a row. NO counter is
   *  named, by the ruling of docs/P8-PLAN.md section 63: an attach CREATES the link, and a row that does not exist has
   *  no counter to name. */
  static async addTagToNote(noteId: string, name: string): Promise<Tag> {
    const res = await apiClient.post(`/tags/notes/${noteId}`, { name });

    return res.data as Tag;
  }

  /** Take that NAME off that note. 204, no body: the tag row stays (soft delete only, and other notes may carry it) and
   *  only the link is gone. `revision` is THE LINK'S counter - the number `GET /tags/ofNotes` answered on the chip this
   *  control sits in - and it is what makes the removal guarded: a link that moved since the screen drew it is refused
   *  409 instead of being removed by whoever typed last. */
  static async removeTagFromNote(noteId: string, name: string, revision: number): Promise<void> {
    await apiClient.delete(`/tags/notes/${noteId}`, { data: { name, revision } });
  }
}
