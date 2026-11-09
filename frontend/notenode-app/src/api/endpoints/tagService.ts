import { apiClient } from '../client';
import { readListPage, TABLE_PAGE_SIZE } from '../paging';
import type { Page } from '../../models/Page';
import type { Note } from '../../models/Note';
import type { Tag, TagNoteLink } from '../../models/Tag';

/**
 * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): the tag ADDRESSES, one method each, in
 * `noteService.ts`'s shape - `apiClient`, a `Page` unwrapped by `readListPage`, a body on the write, nothing else.
 *
 * WHAT THIS MODULE DOES NOT OWN, said because a tag screen needs somewhere to put these facts and this is not it: no
 * list, no selection, no filter value. `src/stores/tagsStore.ts` owns the tag state and `src/features/tags/useTagPanel.ts`
 * owns the asking (decision D26 rule 2, the same split `noteService.ts` / `useBrowseTreeWiring.ts` already are). This
 * file turns a call into a request and a response into a model, which is the whole of what it does.
 *
 * THE ONE REFUSAL PATH, because tags refuse more often than notes do: every tag write can answer 400 (a name that is
 * blank, over 64, or half a colour pair), 401 (credentials that name nobody), 403 (a tag that is not the caller's) and
 * 409 (the 5-per-note cap, the 50-name cap, a name clash) - and every one of them arrives in the ONE problem shape
 * `backend/.../web/ApiProblemAdvice.java` writes, with the refusing site's sentence verbatim in `detail`. No method here
 * catches any of it. `src/api/client.ts`'s response interceptor already records the failure frame and opens the
 * permission dialog for the 401/403 pair, and a `catch` at the call site in `useTagPanel.ts` shows the sentence, the way
 * `confirmDeleteNote`'s refusal and the trash refusal are shown. A tag refusal is a sentence to print, not an error to
 * swallow.
 *
 * WHY THE TWO READS RETURN A `Page` AND THE CHIP READ RETURNS AN ARRAY, which reads like an inconsistency and is one:
 * the picker's list and the tagged-notes read are PAGED addresses (docs/P5-PLAN.md section 6 row 3, default 50, ceiling
 * 200, the caller's sort dropped by `web/Paging`), while `GET /tags/ofNotes` answers a set bounded on both ends by
 * ruling - at most 200 note ids refused above that, at most 5 links per note - so it answers a plain list and there is
 * nothing to page over. `readListPage` is not applied to it: a `Page` unwrap of an array answers an empty page, which
 * would turn a real chip list into nothing.
 *
 * WHY `removeTagFromNote` RETURNS NOTHING: `DELETE /tags/notes/{noteId}` is 204 with no body - the only tag write that
 * answers nothing, because the fact it reports is the ABSENCE of a link. The caller re-reads the row's chips rather than
 * being handed a body.
 */
export class TagService {
  /** The picker's list: this caller's ACTIVE tags, one page, newest first (the order `TagRepository` spells). */
  static async getTagsOfCaller(page = 0, size = TABLE_PAGE_SIZE): Promise<Page<Tag>> {
    const res = await apiClient.get('/tags', { params: { page, size } });

    return readListPage<Tag>(res.data, page, size);
  }

  /** EVERY note of this caller carrying that name, ANYWHERE in the tree - the read stage 1 built and stage 2 filters
   *  with. An absent or unknown name answers an empty page, not a refusal. */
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
   *  carrying it. */
  static async renameTag(tagId: string, name: string): Promise<Tag> {
    const res = await apiClient.patch(`/tags/${tagId}/name`, { name });

    return res.data as Tag;
  }

  /** The colour PAIR, in one request. Both null is the clearing of the colour - the plain outlined chip; one null is the
   *  half pair the backend refuses at 400 before it writes. */
  static async recolourTag(tagId: string, colorDay: string | null, colorNight: string | null): Promise<Tag> {
    const res = await apiClient.patch(`/tags/${tagId}/colour`, { colorDay, colorNight });

    return res.data as Tag;
  }

  /** The SOFT delete. It answers the MARKED row (200), not an empty body, so the caller can read the flag it now carries.
   *  This is not a purge and nothing in this module can make it one. */
  static async markTagInactive(tagId: string): Promise<Tag> {
    const res = await apiClient.delete(`/tags/${tagId}`);

    return res.data as Tag;
  }

  /** Put that NAME on that note, creating the tag under the caller first if the account does not hold it - the attach the
   *  chip row needs, in the shape open creation implies: the screen knows a WORD before it knows a row. */
  static async addTagToNote(noteId: string, name: string): Promise<Tag> {
    const res = await apiClient.post(`/tags/notes/${noteId}`, { name });

    return res.data as Tag;
  }

  /** Take that NAME off that note. 204, no body: the tag row stays (soft delete only, and other notes may carry it) and
   *  only the link is gone. */
  static async removeTagFromNote(noteId: string, name: string): Promise<void> {
    await apiClient.delete(`/tags/notes/${noteId}`, { data: { name } });
  }
}
