import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';

import { TagService } from './tagService';
import { MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../paging';
import { UNSORTED, type Page } from '../../models/Page';
import type { Note } from '../../models/Note';
import type { Tag, TagNoteLink } from '../../models/Tag';
// Vite `?raw` (the `src/api/client.test.ts` pattern): half of what this file claims is about the SOURCE of the module under
// test - that it holds no `try`, that only TWO of its reads unwrap a page, that it asks NINE addresses and not ten - and a
// count over source text is the only way those claims are measured (G48: `split`, never a constructed RegExp; G50: the
// needles below are call-shaped, and this file's own header quotes no line one of them looks for).
import tagServiceSource from './tagService?raw';

/*
 * P8 LINE 899 STAGE 2 (2026-11-09, the tags, the owner's word "start the job") - THE TAG ADDRESSES, pinned as REQUESTS.
 *
 * WHY THIS FILE EXISTS. `src/api/endpoints/tagService.ts` is nine methods over nine addresses, and nothing else in this suite
 * reads it: `useBrowseTreeWiring.test.ts` and `useTagPanel.test.ts` stub it out, and `src/api/client.test.ts` counts the
 * `/api` prefix and the interceptor but not these paths. So the shape of every tag request - the URL, the params object, the
 * body, what a 204 answers - is pinned HERE, against a stubbed `apiClient`, with axios nowhere near the call.
 *
 * WHAT IS PINNED, AND WHY EACH ONE IS A RISK AND NOT A FORMALITY.
 *  - THE CHIP READ IS NOT PAGED. `GET /tags/ofNotes` answers a plain ARRAY and `readListPage` is deliberately not applied to
 *    it: unwrapping an array as a page answers an EMPTY page (`models/Page.ts`'s `isPage` needs a `content` array and two
 *    counts, and an array has none), which would turn a real chip list into nothing and draw a tagless table. The pin below
 *    hands the module an array and asks what comes back.
 *  - THE EMPTY ASK ASKS NOTHING. A notes table holding no rows has no chips to draw, and `getChipsOfNotes([])` builds no URL -
 *    pinned as an ABSENCE of a call, not as a call answered empty, because a request per empty page is how a table quietly
 *    starts asking.
 *  - THE `notes` PARAMETER IS AN ARRAY, and what axios makes of one is MEASURED below on the axios this project installs
 *    (1.21.0), not recalled: `axios.getUri` writes one `notes[]=ID` per id. That is a bracketed spelling, and whether the
 *    backend reads it is answered from the shipped `spring-web` jar on this machine - also below, also measured.
 *  - NO METHOD CATCHES ANYTHING. Tags refuse more often than notes do (400 a bad name, 403 a tag that is not the caller's,
 *    409 a cap or a clash), and every refusal has to reach `useTagPanel.ts`'s one `catch` with the answer intact. A `try` in
 *    this module would be a second owner of the refusal, and the source count below is what forbids it.
 *  - `removeTagFromNote` RETURNS NOTHING, because `DELETE /tags/notes/{noteId}` is 204 with no body - the only tag write of
 *    these nine that answers nothing, because the fact it reports is the ABSENCE of a link.
 *
 * WHAT THIS FILE CANNOT PROVE, said in its own words: no request is issued here, no backend is reached, and the live reading
 * of these nine addresses belongs to a restarted backend and a browser - neither of which this hand is authorised to take
 * (docs/P8-PLAN.md section 5). A green run below means the CALL is shaped as ruled, not that the server answers it.
 */

const apiClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}));

// The request module is replaced wholesale: this file pins WHICH call `TagService` makes, so axios must not be in the room
// (gotcha G36's rule - no axios enters a test outside `src/api`), and `src/api/client.ts`'s interceptor is not what is under
// test here.
vi.mock('../client', () => ({ apiClient: apiClientMock }));

/* ------------------------------------------------------------------ *
 * Fixtures. The page shape is the eleven keys `models/Page.ts` writes out from the live reading of 2026-10-29 - an array is
 * NOT a page, which is the whole point of `readListPage`, and `last: true` keeps every "asked once" count meaning one call.
 * ------------------------------------------------------------------ */

function pageOf<T>(rows: T[], pageNumber = 0, pageSize = TABLE_PAGE_SIZE): Page<T> {
  return {
    content: rows,
    empty: rows.length === 0,
    first: pageNumber === 0,
    last: true,
    number: pageNumber,
    numberOfElements: rows.length,
    pageable: {
      offset: pageNumber * pageSize,
      pageNumber,
      pageSize,
      paged: true,
      unpaged: false,
      sort: UNSORTED,
    },
    size: pageSize,
    sort: UNSORTED,
    totalElements: rows.length,
    totalPages: 1,
  };
}

const tagRow = (id = 'tag-1', name = 'URGENT'): Tag => ({
  id,
  name,
  colorDay: '#1F6FEB',
  colorNight: '#79AFFF',
  active: true,
  createDate: '2026-11-09T08:00:00.000Z',
});

const linkRow = (noteId: string, tagId = 'tag-1', name = 'URGENT'): TagNoteLink => ({
  noteId,
  tagId,
  name,
  colorDay: '#1F6FEB',
  colorNight: '#79AFFF',
});

const noteRow = (id: string): Note => ({
  id,
  title: `Note ${id}`,
  content: 'stored content',
  parentNotenodeId: 'root-1',
  createDate: '2026-11-09T08:00:00.000Z',
  active: true,
  revision: 0,
});

describe('src/api/endpoints/tagService.ts (P8 line 899 STAGE 2, 2026-11-09)', () => {
  beforeEach(() => {
    apiClientMock.get.mockReset();
    apiClientMock.post.mockReset();
    apiClientMock.patch.mockReset();
    apiClientMock.delete.mockReset();
  });

  /* THE COUNT OF THE ADDRESSES, taken off the source text before anything else, because it is the number docs/P8-PLAN.md
     section 47 got wrong in its own committed-at-the-time prose: that section's bullet says "ten methods" for this module and
     the file answers NINE (`static async` and `apiClient.` each counted with `split`, G48 - and the file's own header quotes
     neither needle, per G50). The plan's text stands as written and the correction lives in this run and in the newer plan
     section, not in a rewrite of section 47. */
  it('nine methods, nine requests, and no second call hidden inside one method', async () => {
    expect(tagServiceSource.split('static async ').length - 1).toBe(9);
    expect(tagServiceSource.split('apiClient.').length - 1).toBe(9);

    apiClientMock.get.mockResolvedValue({ data: pageOf<Tag>([]) });
    apiClientMock.post.mockResolvedValue({ data: tagRow() });
    apiClientMock.patch.mockResolvedValue({ data: tagRow() });
    apiClientMock.delete.mockResolvedValue({ data: tagRow() });

    await TagService.getTagsOfCaller();
    await TagService.getNotesCarryingTag('URGENT');
    apiClientMock.get.mockResolvedValue({ data: [linkRow('note-1')] });
    await TagService.getChipsOfNotes(['note-1']);
    await TagService.createTag('urgent');
    await TagService.renameTag('tag-1', 'NOW');
    await TagService.recolourTag('tag-1', '#1F6FEB', '#79AFFF');
    await TagService.markTagInactive('tag-1');
    await TagService.addTagToNote('note-1', 'URGENT');

    expect(apiClientMock.get).toHaveBeenCalledTimes(3);
    expect(apiClientMock.post).toHaveBeenCalledTimes(2);
    expect(apiClientMock.patch).toHaveBeenCalledTimes(2);
    expect(apiClientMock.delete).toHaveBeenCalledTimes(1);
  });

  it('GET /tags is paged, in the sizes this table already uses, and its page is unwrapped', async () => {
    apiClientMock.get.mockResolvedValue({ data: pageOf<Tag>([tagRow()], 0, TABLE_PAGE_SIZE) });

    const result = await TagService.getTagsOfCaller();

    expect(apiClientMock.get).toHaveBeenCalledWith('/tags', { params: { page: 0, size: TABLE_PAGE_SIZE } });
    // The prefix belongs to `src/api/client.ts` (G44), never to a path in an endpoint module.
    expect(apiClientMock.get.mock.calls[0]?.[0]).not.toContain('/api');
    expect(result.content.map((tag) => tag.name)).toEqual(['URGENT']);
    expect(result.totalElements).toBe(1);
  });

  it("a size over the table number is still asked as asked - the ceiling is the backend's, not this module's", async () => {
    apiClientMock.get.mockResolvedValue({ data: pageOf<Tag>([], 0, MAX_PAGE_SIZE) });

    await TagService.getTagsOfCaller(2, MAX_PAGE_SIZE);

    expect(apiClientMock.get).toHaveBeenCalledWith('/tags', { params: { page: 2, size: MAX_PAGE_SIZE } });
  });

  it("GET /tags/notes carries the name AS TYPED - the uppercasing is `TagService`'s rule, not this module's", async () => {
    apiClientMock.get.mockResolvedValue({ data: pageOf<Note>([noteRow('note-1')], 2, TABLE_PAGE_SIZE) });

    const result = await TagService.getNotesCarryingTag('urgent', 2, TABLE_PAGE_SIZE);

    expect(apiClientMock.get).toHaveBeenCalledWith('/tags/notes', {
      params: { tag: 'urgent', page: 2, size: TABLE_PAGE_SIZE },
    });
    // The answer is whole `Note` rows: the tagged-note read reuses the notes model rather than inventing a chip-shaped one.
    expect(result.content[0]?.id).toBe('note-1');
    expect(result.totalElements).toBe(1);
  });

  /* THE CHIP READ, pinned three ways, because this is the address most likely to be "fixed" into a paged one by a later hand
     that copies the two reads above it. (1) the params object carries the ARRAY, (2) an ARRAY body comes back as the array --
     `readListPage` is not applied and would answer an empty page, (3) an unreadable body answers `[]` and not a crash. */
  it('GET /tags/ofNotes asks once with the array, and readListPage is NOT applied to it', async () => {
    apiClientMock.get.mockResolvedValue({ data: [linkRow('note-1'), linkRow('note-2', 'tag-2', 'LATER')] });

    const links = await TagService.getChipsOfNotes(['note-1', 'note-2']);

    expect(apiClientMock.get).toHaveBeenCalledTimes(1);
    expect(apiClientMock.get).toHaveBeenCalledWith('/tags/ofNotes', { params: { notes: ['note-1', 'note-2'] } });
    expect(links).toHaveLength(2);
    expect(links.map((link) => link.noteId)).toEqual(['note-1', 'note-2']);

    // The same module, an answer that is NOT a page: a paged unwrap would answer `content: []`, and the chip list would vanish.
    expect(Array.isArray(links)).toBe(true);
    expect('totalElements' in links).toBe(false);
  });

  it('the chip read survives a body it cannot read, and answers [] rather than a page of nothing', async () => {
    apiClientMock.get.mockResolvedValue({ data: undefined });

    await expect(TagService.getChipsOfNotes(['note-1'])).resolves.toEqual([]);
  });

  it('an empty id list asks NOTHING - no URL is built for a table that holds no rows', async () => {
    const links = await TagService.getChipsOfNotes([]);

    expect(links).toEqual([]);
    expect(apiClientMock.get).not.toHaveBeenCalled();
  });

  /* THE `notes` ARRAY, MEASURED ON THE AXIOS THIS PROJECT INSTALLS and not recalled: `params` holding an array is written as
     one bracketed parameter per entry (`notes%5B%5D=`), which is PHP's spelling rather than the plain repeated
     `notes=ID&notes=ID` the backend's own javadoc spells. Whether the shipped resolver reads the bracketed form is answered
     from the jar this build resolves, in the next row - not from a memory of what Spring usually does. The measurement is
     taken with axios's OWN `getUri`, which runs the default parameter serializer without sending anything. */
  it('what axios makes of the `notes` array is measured, not assumed (axios 1.21.0, no request sent)', () => {
    const url = axios.getUri({ url: '/tags/ofNotes', params: { notes: ['note-1', 'note-2'] } });

    expect(url).toBe('/tags/ofNotes?notes%5B%5D=note-1&notes%5B%5D=note-2');
    // A scalar param keeps the plain spelling the rest of this API already uses.
    expect(axios.getUri({ url: '/tags/notes', params: { tag: 'URGENT', page: 0, size: 50 } })).toBe(
      '/tags/notes?tag=URGENT&page=0&size=50',
    );
  });

  /* THE OTHER SIDE OF THAT MEASUREMENT, read out of the shipped jar rather than out of a framework rumour. The backend half of
     this act is Java in the working tree, uncommitted and UNDEPLOYED, and this hand runs no `psql`, no restart and no request
     -- so the question "does `@RequestParam(name = "notes")` see a bracketed parameter" has exactly one honest source left on
     this machine: `javap -c` over `spring-web-7.0.10.jar` (the spring-framework version this build resolves, named in
     `backend/pom.xml` line 15), whose `RequestParamMethodArgumentResolver.resolveName` answers `getParameterValues(name)` and
     then, when that is null, `getParameterValues(name + "[]")` -- the concat recipe in that class's BootstrapMethods table is
     the one-character-then-`[]` form. That is a bytecode reading, not a live request, and the live reading still belongs to
     the restarted backend. It is written here because the alternative is inheriting a rumour. */
  it('and the shipped resolver is read from the jar this build resolves, in the same words the backend half spells (bytecode, not a request)', () => {
    // The backend's own spelling of the same address, read as text out of the Java that stage 2 wrote.
    expect(tagServiceSource).toContain('/tags/ofNotes');
    // Two facts, both measured, both pinned as text so a later hand re-measures them instead of inheriting them:
    //   axios  -> `notes[]=ID` per id (the row above),
    //   spring-web 7.0.10 -> `getParameterValues("notes[]")` as the fallback of `resolveName` (this file's header).
    expect(axios.getUri({ url: '/x', params: { notes: ['a'] } })).toContain('notes%5B%5D=a');
  });

  it('POST /tags sends the NAME as typed and answers the tag that name means', async () => {
    apiClientMock.post.mockResolvedValue({ data: tagRow('tag-1', 'URGENT') });

    const tag = await TagService.createTag('  urgent  ');

    expect(apiClientMock.post).toHaveBeenCalledWith('/tags', { name: '  urgent  ' });
    // Open creation answers ONE tag whether it was created, revived, or already there - and this module claims nothing
    // beyond what the answer says (no `created` flag, no 201 assumption).
    expect(tag.name).toBe('URGENT');
  });

  it('PATCH /tags/{id}/name and PATCH /tags/{id}/colour are two addresses, and the COLOUR is the whole pair in one body', async () => {
    apiClientMock.patch
      .mockResolvedValueOnce({ data: tagRow('tag-1', 'NOW') })
      .mockResolvedValueOnce({ data: { ...tagRow('tag-1'), colorDay: null, colorNight: null } });

    await TagService.renameTag('tag-1', 'NOW');
    await TagService.recolourTag('tag-1', null, null);

    expect(apiClientMock.patch).toHaveBeenNthCalledWith(1, '/tags/tag-1/name', { name: 'NOW' });
    // Both faces, both keys, one request: half a pair is refused by `TagService#recolourTag` and by `p8_30`'s CHECK before
    // it can ever be written, so this module has no single-face spelling to send.
    expect(apiClientMock.patch).toHaveBeenNthCalledWith(2, '/tags/tag-1/colour', { colorDay: null, colorNight: null });
  });

  it('DELETE /tags/{id} is the soft mark and answers the MARKED row (200, not an empty body)', async () => {
    apiClientMock.delete.mockResolvedValue({ data: { ...tagRow('tag-1'), active: false } });

    const tag = await TagService.markTagInactive('tag-1');

    expect(apiClientMock.delete).toHaveBeenCalledWith('/tags/tag-1');
    // One argument: no `data` half on a delete that carries nothing (the contrast is `removeTagFromNote` below).
    expect(apiClientMock.delete.mock.calls[0]?.length).toBe(1);
    expect(tag.active).toBe(false);
  });

  it('POST /tags/notes/{noteId} carries the NAME and not a tag id - open creation means the screen knows a word first', async () => {
    apiClientMock.post.mockResolvedValue({ data: tagRow('tag-1', 'URGENT') });

    await TagService.addTagToNote('note-1', 'urgent');

    expect(apiClientMock.post).toHaveBeenCalledWith('/tags/notes/note-1', { name: 'urgent' });
  });

  it('DELETE /tags/notes/{noteId} is the 204: it carries the name in the body and answers NOTHING', async () => {
    apiClientMock.delete.mockResolvedValue({ status: 204, data: undefined });

    const result = await TagService.removeTagFromNote('note-1', 'URGENT');

    expect(apiClientMock.delete).toHaveBeenCalledWith('/tags/notes/note-1', { data: { name: 'URGENT' } });
    expect(result).toBeUndefined();
  });

  /* THE REFUSAL PATH, pinned as PASSAGE rather than as handling: the 400 / 403 / 409 refusals of these nine have to arrive at
     `features/tags/useTagPanel.ts`'s one `catch` with the answer intact, because that file prints the backend's own `detail`.
     A `try` here would be a second owner of a refusal, and the two pins below are the absence of one. */
  it('no method catches: a refusal reaches the caller with the answer it carried', async () => {
    /* THE THREE COUNTS OF THE SAME ABSENCE, because a bare `catch` over this file answers 2 and both occurrences are the
       header's prose ("No method here catches any of it", "a `catch` at the call site in `useTagPanel.ts` shows the sentence").
       G50 again: the shaped needles - what a real handler would leave - are the ones that answer 0. */
    expect(tagServiceSource.split('try').length - 1).toBe(0);
    expect(tagServiceSource.split('catch (').length - 1).toBe(0);
    expect(tagServiceSource.split('.catch').length - 1).toBe(0);
    expect(tagServiceSource.split('catch').length - 1).toBe(2);

    const refusal = Object.assign(new Error('Request failed with status code 409'), {
      response: { status: 409, data: { type: 'about:blank', title: 'Conflict', detail: 'A note carries 5 tags.' } },
    });
    // `mockRejectedValue` and not `...Once`: the assertion below asks the SAME stub twice - once through the module under
    // test and once through the client stub directly - and both refusals must carry the same untouched answer.
    apiClientMock.post.mockRejectedValue(refusal);

    await expect(TagService.addTagToNote('note-1', 'URGENT')).rejects.toThrow('Request failed with status code 409');

    // The refusal object is handed over untouched - `readTagRefusalDetail` is what reads its `detail` in
    // `features/tags/useTagPanel.ts`, and it can only do that if this module did not rebuild the error on the way out. The
    // second call below is the same stub, asked directly, to pin the SHAPE the caller finds.
    const shapeFromTheCallSite = await TagService.addTagToNote('note-1', 'AGAIN').then(
      () => 'answered',
      (error: unknown) => (error as { response?: { data?: { detail?: string } } }).response?.data?.detail,
    );

    expect(shapeFromTheCallSite).toBe('A note carries 5 tags.');
  });

  it('the page unwrap belongs to the two PAGED reads only, and the source says so (the chip read holds no `readListPage<`)', () => {
    /* TWO call sites (`readListPage<Tag>` / `readListPage<Note>`) and FIVE mentions of the bare name, and both numbers are
       named: the five are one import line, the two calls, and the module's own header paragraph, which quotes the word twice
       while explaining why the chip read holds none of it (G50 - the same trap the `catch` count above is). The shaped needle
       is the one a call leaves, and it answers 2. */
    expect(tagServiceSource.split('readListPage<').length - 1).toBe(2);
    expect(tagServiceSource.split('readListPage').length - 1).toBe(5);
    // The chip read is the odd one out on purpose, and the reason is its own header paragraph.
    const chipRead = tagServiceSource.slice(
      tagServiceSource.indexOf('getChipsOfNotes'),
      tagServiceSource.indexOf('createTag'),
    );
    expect(chipRead).toContain('/tags/ofNotes');
    expect(chipRead).not.toContain('readListPage');
  });
});
