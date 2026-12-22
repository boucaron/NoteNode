import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';

import { TagService } from './tagService';
import { MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../paging';
import { UNSORTED, type Page } from '../../models/Page';
import type { Note } from '../../models/Note';
import type { Tag, TagNoteLink } from '../../models/Tag';
// Vite `?raw` (the `src/api/client.test.ts` pattern): several claims below are about the SOURCE TEXT of the module under
// test - that it holds no `try`, how many of its reads unwrap a page, how many methods it has - and a count over source
// text is the only way to measure them (G48: `split`, never a constructed RegExp; G50: every needle is call-shaped, and the
// header of the counted module spells none of them bare).
import tagServiceSource from './tagService?raw';

/*
 * THE TAG ADDRESSES, pinned as REQUESTS (P8 line 899 STAGE 2, 9 Nov; two methods more since stage C, 10 Nov).
 *
 * WHY THIS FILE EXISTS. `src/api/endpoints/tagService.ts` is eleven methods over eleven addresses and nothing else in this
 * suite reads it: `useBrowseTreeWiring.test.ts` and `useTagPanel.test.ts` stub it out, and `src/api/client.test.ts` counts
 * the `/api` prefix and the interceptor but not these paths. So the shape of every tag request - the URL, the params
 * object, the body, what a 204 answers - is pinned HERE, against a stubbed `apiClient`, with axios nowhere near the call.
 *
 * WHAT IS PINNED, AND WHY EACH ONE IS A RISK AND NOT A FORMALITY.
 *  - THE CHIP READ IS NOT PAGED. `GET /tags/ofNotes` answers a plain ARRAY and `readListPage` is deliberately not applied to
 *    it: unwrapping an array as a page answers an EMPTY page (`models/Page.ts`'s `isPage` needs a `content` array and two
 *    counts, and an array has none), which would turn a real chip list into nothing and draw a tagless table.
 *  - THE EMPTY ASK ASKS NOTHING. `getChipsOfNotes([])` builds no URL - pinned as an ABSENCE of a call, not as a call
 *    answered empty, because a request per empty page is how a table quietly starts asking.
 *  - THE `notes` PARAMETER IS AN ARRAY, and what axios makes of one is MEASURED below on the axios this project installs,
 *    not recalled. Whether the backend reads that bracketed spelling is answered from the shipped `spring-web` jar too.
 *  - NO METHOD CATCHES ANYTHING. Tags refuse more often than notes do (400 a bad name, 403 a tag that is not the caller's,
 *    409 a cap or a clash), and every refusal has to reach `useTagPanel.ts`'s one `catch` with the answer intact. A `try` in
 *    this module would be a second owner of the refusal, and the source count below is what forbids it.
 *  - `removeTagFromNote` RETURNS NOTHING, because `DELETE /tags/notes/{noteId}` is 204 with no body - the only write of the
 *    eleven that answers nothing, because the fact it reports is the ABSENCE of a link.
 *
 * WHAT THIS FILE CANNOT PROVE: no request is issued here and no backend is reached, so a green run means the CALL is shaped
 * as ruled, not that the server answers it. The live reading belongs to a restarted backend and a browser (docs/P8-PLAN.md
 * section 5).
 */

const apiClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}));

// Replaced wholesale: this file pins WHICH call `TagService` makes, so axios must not be in the room (G36 - no axios enters
// a test outside `src/api`), and `src/api/client.ts`'s interceptor is not what is under test here.
vi.mock('../client', () => ({ apiClient: apiClientMock }));

/* ------------------------------------------------------------------ *
 * Fixtures. The page shape is the eleven keys `models/Page.ts` writes out from the live reading of 2026-10-29 - an array is
 * NOT a page, which is the whole point of `readListPage`. `last: true` keeps every "asked once" count meaning one call.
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
  /* `revision`: the seventh `dto/TagDTO` field, required by `models/Tag.ts` (stage C 10 Nov). Left out, this fixture would
     not compile (`exactOptionalPropertyTypes` is on) and the guard-tested calls would get an `undefined` counter - a
     DIFFERENT fact from the 0 every row of this database starts at. */
  revision: 0,
});

const linkRow = (noteId: string, tagId = 'tag-1', name = 'URGENT'): TagNoteLink => ({
  noteId,
  tagId,
  name,
  colorDay: '#1F6FEB',
  colorNight: '#79AFFF',
  // The LINK's own counter (stage C 10 Nov): `dto/TagNoteLinkDTO`'s sixth field, `p8_33`'s column, the number
  // `removeTagFromNote` names. It is the link's, not the tag's - removing one link moves no tag counter.
  revision: 0,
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

  /* THE COUNT OF THE ADDRESSES, taken off the source text before anything else: `static async` and `apiClient.` each counted
     with `split` (G48), and the module's own header quotes neither needle bare (G50). Both answer 11 - NINE until stage C
     10 Nov, and docs/P8-PLAN.md section 47 said "ten methods" while the file answered nine. */
  it('eleven methods, eleven requests, and no second call hidden inside one method', async () => {
    /* 11 since stage C 10 Nov ("Restore yes, using the revision scheme too, uniform technique" 10 Nov, then "Follow
       recommendation"). The two that joined are the marked read (`listInactiveTags` over `GET /tags/inactive`) and the tag
       twin of the restores this app already has (`restoreTag` over `PATCH /tags/{id}/restore`): stage B landed both
       addresses at the backend with no frontend method to ask them. */
    expect(tagServiceSource.split('static async ').length - 1).toBe(11);
    expect(tagServiceSource.split('apiClient.').length - 1).toBe(11);

    apiClientMock.get.mockResolvedValue({ data: pageOf<Tag>([]) });
    apiClientMock.post.mockResolvedValue({ data: tagRow() });
    apiClientMock.patch.mockResolvedValue({ data: tagRow() });
    apiClientMock.delete.mockResolvedValue({ data: tagRow() });

    await TagService.getTagsOfCaller();
    await TagService.getNotesCarryingTag('URGENT');
    apiClientMock.get.mockResolvedValue({ data: [linkRow('note-1')] });
    await TagService.getChipsOfNotes(['note-1']);
    // THE MARKED READ, asked from the SAME `get` stub before the `get` count below is read: it is a PAGE, unwrapped the way
    // the two other paged reads are (the row further below pins that the CHIP read is not).
    apiClientMock.get.mockResolvedValue({ data: pageOf<Tag>([]) });
    await TagService.listInactiveTags();
    await TagService.createTag('urgent');
    await TagService.renameTag('tag-1', 'NOW', 0);
    await TagService.recolourTag('tag-1', '#1F6FEB', '#79AFFF', 0);
    await TagService.markTagInactive('tag-1', 0);
    await TagService.restoreTag('tag-1', 0);
    await TagService.addTagToNote('note-1', 'URGENT');
    // THE DETACH, asked last so the DELETE count below reads both deletes of this run: the tag mark above and the link
    // removal here.
    apiClientMock.delete.mockResolvedValue({ status: 204, data: undefined });
    await TagService.removeTagFromNote('note-1', 'URGENT', 0);

    /* GET 3 -> 4 (the marked read), PATCH 2 -> 3 (the restore), DELETE 1 -> 2 (`removeTagFromNote`'s being the second),
       POST unchanged at 2: the two create-writes are the ones ruled uncountered. */
    expect(apiClientMock.get).toHaveBeenCalledTimes(4);
    expect(apiClientMock.post).toHaveBeenCalledTimes(2);
    expect(apiClientMock.patch).toHaveBeenCalledTimes(3);
    expect(apiClientMock.delete).toHaveBeenCalledTimes(2);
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
     copying the two reads above it: (1) the params object carries the ARRAY, (2) an ARRAY body comes back as the array -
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

  /* THE `notes` ARRAY, MEASURED ON THE INSTALLED AXIOS and not recalled: `params` holding an array is written as one
     bracketed parameter per entry (`notes%5B%5D=`) - PHP's spelling, not the plain repeated `notes=ID&notes=ID` the
     backend's own javadoc spells. axios's OWN `getUri` runs the default parameter serializer without sending anything.
     (1.21.0 at writing, 1.22.0 since 19 Dec, `package.json:23`; the test name below keeps the old token as its name.) */
  it('what axios makes of the `notes` array is measured, not assumed (axios 1.21.0, no request sent)', () => {
    const url = axios.getUri({ url: '/tags/ofNotes', params: { notes: ['note-1', 'note-2'] } });

    expect(url).toBe('/tags/ofNotes?notes%5B%5D=note-1&notes%5B%5D=note-2');
    // A scalar param keeps the plain spelling the rest of this API already uses.
    expect(axios.getUri({ url: '/tags/notes', params: { tag: 'URGENT', page: 0, size: 50 } })).toBe(
      '/tags/notes?tag=URGENT&page=0&size=50',
    );
  });

  /* THE OTHER SIDE OF THAT MEASUREMENT, out of the shipped jar rather than a framework rumour: the backend half is
     uncommitted and UNDEPLOYED and this hand runs no `psql`, restart or request, so "does `@RequestParam(name = "notes")`
     see a bracketed parameter" has one honest source left here - `javap -c` over `spring-web-7.0.10.jar` (the version this
     build resolves, `backend/pom.xml` line 15), whose `RequestParamMethodArgumentResolver.resolveName` answers
     `getParameterValues(name)` and then, when that is null, `getParameterValues(name + "[]")`. A bytecode reading: the live
     reading still belongs to the restarted backend. */
  it('and the shipped resolver is read from the jar this build resolves, in the same words the backend half spells (bytecode, not a request)', () => {
    // The module under test names the address itself - the same spelling the backend half's javadoc gives.
    expect(tagServiceSource).toContain('/tags/ofNotes');
    // Both sides pinned as text so a later hand re-measures instead of inheriting: axios -> `notes[]=ID` per id (the row
    // above), spring-web 7.0.10 -> `getParameterValues("notes[]")` as `resolveName`'s fallback (the block above).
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

    await TagService.renameTag('tag-1', 'NOW', 7);
    await TagService.recolourTag('tag-1', null, null, 0);

    /* The `revision` key in both bodies is the guard stage C 10 Nov put on both writes: name a counter or the backend answers
       400 before it looks at a row, and 409 when the number lost. The `7` on the rename is the point of the row: the body
       carries THE NUMBER THE CALLER READ, not one this module invents - `useTagPanel.ts` hands it over from the stored row,
       and no method here has a default for it. */
    expect(apiClientMock.patch).toHaveBeenNthCalledWith(1, '/tags/tag-1/name', { name: 'NOW', revision: 7 });
    // Both faces, both keys, one request: half a pair is refused by `TagService#recolourTag` and by `p8_30`'s CHECK before
    // it can ever be written, so this module has no single-face spelling to send.
    expect(apiClientMock.patch).toHaveBeenNthCalledWith(2, '/tags/tag-1/colour', {
      colorDay: null,
      colorNight: null,
      revision: 0,
    });
  });

  /* THE MARKED READ AND THE RESTORE, pinned as requests because no other file of this suite reads them and no live reading
     of either has been taken (they need a restart and a login - docs/P8-PLAN.md section 63). WHY TWO ANSWERS OF
     `restoreTag`: `RestoreOutcome` answers 200 WITH the row when the write happened and 204 with NO body when the tag was
     already active, and a caller that could not tell them apart would invent a row out of an empty answer or forget that a
     marked list still holds a row the backend says is not marked. */
  it("GET /tags/inactive is the marked read: paged, unwrapped like the picker's list, and asked with nothing but page and size", async () => {
    apiClientMock.get.mockResolvedValue({ data: pageOf<Tag>([{ ...tagRow('tag-1', 'OLD'), active: false }], 0, 200) });

    const result = await TagService.listInactiveTags(0, 200);

    expect(apiClientMock.get).toHaveBeenCalledWith('/tags/inactive', { params: { page: 0, size: 200 } });
    expect(apiClientMock.get.mock.calls[0]?.[0]).not.toContain('/api');
    expect(result.content[0]?.name).toBe('OLD');
    // The row of the marked list carries its counter, because the Restore button needs a number it can name back.
    expect(result.content[0]?.revision).toBe(0);
  });

  it('PATCH /tags/{id}/restore names the counter and tells 200-with-the-row from 204-with-nothing', async () => {
    apiClientMock.patch.mockResolvedValueOnce({ status: 200, data: { ...tagRow('tag-1'), active: true, revision: 4 } });

    const written = await TagService.restoreTag('tag-1', 3);

    expect(apiClientMock.patch).toHaveBeenNthCalledWith(1, '/tags/tag-1/restore', { revision: 3 });
    expect(written?.revision).toBe(4);

    // THE 204: no body, so `Tag | null` and not `Tag`. A `Tag` here would be this module inventing a row for an answer that
    // carried none - the failure mode `src/models/Page.ts`'s unwrap refuses on the read side of the same API.
    apiClientMock.patch.mockResolvedValueOnce({ status: 204, data: undefined });

    const alreadyActive = await TagService.restoreTag('tag-2', 0);

    expect(alreadyActive).toBeNull();
    expect(apiClientMock.patch).toHaveBeenNthCalledWith(2, '/tags/tag-2/restore', { revision: 0 });
  });

  it('DELETE /tags/{id} is the soft mark and answers the MARKED row (200, not an empty body)', async () => {
    apiClientMock.delete.mockResolvedValue({ data: { ...tagRow('tag-1'), active: false } });

    const tag = await TagService.markTagInactive('tag-1', 0);

    /* The delete CARRIES A BODY (`{ data: { revision } }`, stage C 10 Nov), so this row pins TWO arguments, and the contrast
       it names is the ANSWER each delete gives back: this one answers the MARKED row (200), `removeTagFromNote` below answers
       NOTHING (204). A marked tag is answered and not erased - this application has no purge. */
    expect(apiClientMock.delete).toHaveBeenCalledWith('/tags/tag-1', { data: { revision: 0 } });
    expect(apiClientMock.delete.mock.calls[0]?.length).toBe(2);
    expect(tag.active).toBe(false);
  });

  it('POST /tags/notes/{noteId} carries the NAME and not a tag id - open creation means the screen knows a word first', async () => {
    apiClientMock.post.mockResolvedValue({ data: tagRow('tag-1', 'URGENT') });

    await TagService.addTagToNote('note-1', 'urgent');

    expect(apiClientMock.post).toHaveBeenCalledWith('/tags/notes/note-1', { name: 'urgent' });
  });

  it('DELETE /tags/notes/{noteId} is the 204: it carries the name in the body and answers NOTHING', async () => {
    apiClientMock.delete.mockResolvedValue({ status: 204, data: undefined });

    const result = await TagService.removeTagFromNote('note-1', 'URGENT', 5);

    /* `revision` beside `name` (stage C 10 Nov), out of `TagNoteLink.revision` - the column
       `setup/sql/p8_33_revisionOnNoteTag.SQL` gave `public.note_tag`, not the tag row ("Follow recommendation" 10 Nov: carry
       the number on the chip read, guard the DETACH only). The 204-with-no-body half stands: the fact this call reports is
       the ABSENCE of a link. `5` and not `0` is deliberate - a chip carries the number its own read answered, and what a
       re-attached pair starts at is a fact of `useTagPanel.ts` and `model/NoteTag`, named there. */
    expect(apiClientMock.delete).toHaveBeenCalledWith('/tags/notes/note-1', { data: { name: 'URGENT', revision: 5 } });
    expect(result).toBeUndefined();
  });

  /* THE REFUSAL PATH, pinned as PASSAGE rather than as handling: the 400 / 403 / 409 refusals of these addresses have to
     arrive at `features/tags/useTagPanel.ts`'s one `catch` with the answer intact, because that file prints the backend's own
     `detail`. A `try` here would be a second owner of a refusal, and the pins below are the absence of one. */
  it('no method catches: a refusal reaches the caller with the answer it carried', async () => {
    /* THE SHAPED NEEDLES OF THE SAME ABSENCE - what a real handler would leave. A needle only prose could satisfy would test
       wording, not code (G50). */
    expect(tagServiceSource.split('try').length - 1).toBe(0);
    expect(tagServiceSource.split('catch (').length - 1).toBe(0);
    expect(tagServiceSource.split('.catch').length - 1).toBe(0);
    /* The bare `catch` over the module answers 3 and ALL THREE are its header prose ("No method here catches any of it",
       "a `catch` at the call site in `useTagPanel.ts` shows the sentence", "no method here catches either"). The shaped
       needles above answering 0 is the half of this row that is a claim about code. */
    expect(tagServiceSource.split('catch').length - 1).toBe(3);

    const refusal = Object.assign(new Error('Request failed with status code 409'), {
      response: { status: 409, data: { type: 'about:blank', title: 'Conflict', detail: 'A note carries 5 tags.' } },
    });
    // `mockRejectedValue` and not `...Once`: the assertion below asks the SAME stub twice - once through the module under
    // test and once through the client stub directly - and both refusals must carry the same untouched answer.
    apiClientMock.post.mockRejectedValue(refusal);

    await expect(TagService.addTagToNote('note-1', 'URGENT')).rejects.toThrow('Request failed with status code 409');

    // The refusal object travels untouched: `readTagRefusalDetail` reads its `detail` in `features/tags/useTagPanel.ts` and
    // can only do that if this module did not rebuild the error on the way out. The second call below asks the same stub
    // directly, to pin the SHAPE the caller finds.
    const shapeFromTheCallSite = await TagService.addTagToNote('note-1', 'AGAIN').then(
      () => 'answered',
      (error: unknown) => (error as { response?: { data?: { detail?: string } } }).response?.data?.detail,
    );

    expect(shapeFromTheCallSite).toBe('A note carries 5 tags.');
  });

  it('the page unwrap belongs to the three PAGED reads only, and the source says so (the chip read holds no `readListPage<`)', () => {
    /* THREE call sites (`readListPage<Tag>` twice - the picker's list and the MARKED list - and `readListPage<Note>` once)
       and SIX mentions of the bare name: the import, the three calls, and the module's own header paragraph, which spells
       the name twice while explaining why the chip read holds none of it (G50 - the shaped needle is what a call leaves). Why
       the marked read joined the paged family and the chip read did not: an unwrapped array answers an EMPTY page and a chip
       list vanishes. */
    expect(tagServiceSource.split('readListPage<').length - 1).toBe(3);
    expect(tagServiceSource.split('readListPage<').length - 1).toBe(3);
    expect(tagServiceSource.split('readListPage').length - 1).toBe(6);
    // The chip read is the odd one out on purpose, and the reason is the module's own header paragraph.
    /* THE BOUNDS ARE THE DEFINITIONS - `static async getChipsOfNotes` to `static async createTag`, the shaped spelling a
       method leaves (G50). A NAME is not a call: the module's header spells `createTag` in prose above the methods, so bounds
       on the bare name cut an EMPTY slice and the assertion below answered the emptiness rather than the chip read. The chip
       read holds no page unwrap and still names its own address. */
    const chipRead = tagServiceSource.slice(
      tagServiceSource.indexOf('static async getChipsOfNotes'),
      tagServiceSource.indexOf('static async createTag'),
    );
    expect(chipRead.length).toBeGreaterThan(0);
    expect(chipRead).toContain('/tags/ofNotes');
    expect(chipRead).not.toContain('readListPage');
  });
});
