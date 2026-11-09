import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { readTagRefusalDetail, useTagPanel } from './useTagPanel';
import { useNotesStore } from '../../stores/notesStore';
import { useTagsStore } from '../../stores/tagsStore';
import { msg } from '../../i18n/messages';
import { MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import type { Note } from '../../models/Note';
import type { Tag } from '../../models/Tag';
// Vite `?raw` (the `src/api/client.test.ts` pattern): "the ONE flag read lives here" is a claim about source text, and it is
// counted here from the file it names as well as from the files that must hold none of it (`flags.test.ts` asks the other side).
import tagPanelSource from './useTagPanel?raw';

/*
 * P8 LINE 899 STAGE 2 (2026-11-09, the tags, the owner's word "start the job") - THE TAG PANEL'S ASKING, driven.
 *
 * `src/features/tags/useTagPanel.ts` is the file the tag screen is built through: the ONE read of `VITE_FEATURE_TAGS`, the two
 * reads the picker and the notes table issue, the two writes a chip needs, and the reading of a refusal's `detail`. The store
 * (`src/stores/tagsStore.ts`) owns the state and is pinned in its own file; the control (`src/components/TagPickerBar.vue`)
 * owns no state and is pinned as source shape in its own file. What is pinned here is the ASKING and the REFUSAL - the two
 * things no other file can answer.
 *
 * THE THREE CLAIMS THAT MATTER.
 *  - OFF issues NOTHING on its own. `loadTags` and `loadChipsFor` are the two paths a mounted screen asks without being asked
 *    to - the picker's list at build time, and the chip read at the tail of every notes load - and both return before they
 *    reach `TagService` when the flag is off. THE HONEST LIMIT OF THAT CLAIM, said rather than padded: `createTag` and
 *    `attachToSelectedNote` hold no flag read of their own, because the only way to reach them is the picker row, and the
 *    picker row is rendered under `v-if="tagsScreenEnabled"` - a claim `TagPickerBar.test.ts` pins from the other file's text.
 *    A flag that had to guard every function would be a flag read at four places, which is the shape `ASK 112` option (B) was
 *    and the owner did not choose.
 *  - A REFUSAL IS PRINTED, NOT REWORDED. The cap sentences and the clash sentence are `TagService`'s and the applied `p8_31`
 *    guards', and this file prints the answer's own `detail` VERBATIM - the reading `../features/trash/useTrashPanel.ts`'s
 *    `readRefusalDetail` already is. `tags.refusal.copy` is asked ONLY when an arrival carries no `detail` at all, and the row
 *    below pins both halves.
 *  - AN ATTACH WITH NO PICKED ROW WRITES NOTHING. The same rule the trash openers follow (`../features/trash/useTrashPanel.ts`
 *    refuses a restore with no picked row rather than inventing one), and it is pinned as an ABSENCE of a call.
 *
 * WHAT THIS FILE DOES NOT DO: no axios, no backend, no browser, no login, no cookie, no SQL, nothing launched or restarted
 * (docs/P8-PLAN.md section 5). `quasar`'s `Notify` is faked (gotcha G49 - `Notify.create` is undefined in the node build), and
 * `TagService` is replaced wholesale, which is what lets "no request" be pinned as a count of 0 instead of asserted.
 */

const tagServiceMock = vi.hoisted(() => ({
  getTagsOfCaller: vi.fn(),
  getNotesCarryingTag: vi.fn(),
  getChipsOfNotes: vi.fn(),
  createTag: vi.fn(),
  renameTag: vi.fn(),
  recolourTag: vi.fn(),
  markTagInactive: vi.fn(),
  addTagToNote: vi.fn(),
  removeTagFromNote: vi.fn(),
}));

const notifyCreate = vi.hoisted(() => vi.fn());

vi.mock('../../api/endpoints/tagService', () => ({ TagService: tagServiceMock }));
vi.mock('quasar', () => ({ Notify: { create: notifyCreate } }));

/* ------------------------------------------------------------------ *
 * Fixtures - fresh every test, on the REAL stores this composable is handed.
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

const tagRow = (id = 'tag-1', name = 'URGENT', over: Partial<Tag> = {}): Tag => ({
  id,
  name,
  colorDay: '#1F6FEB',
  colorNight: '#79AFFF',
  active: true,
  createDate: '2026-11-09T08:00:00.000Z',
  ...over,
});

const noteRow = (id = 'note-1'): Note => ({
  id,
  title: `Note ${id}`,
  content: 'stored content',
  parentNotenodeId: 'root-1',
  createDate: '2026-11-09T08:00:00.000Z',
  active: true,
  revision: 0,
});

/** A refusal in the shape `backend/.../web/ApiProblemAdvice.java` writes, with the refusing site's sentence in `detail`. */
const refusal = (status: number, detail: string) =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    response: { status, data: { type: 'about:blank', title: 'Refused', detail } },
  });

describe('src/features/tags/useTagPanel.ts (P8 line 899 STAGE 2, 2026-11-09)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    Object.values(tagServiceMock).forEach((fn) => fn.mockReset());
    notifyCreate.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const build = () => {
    const tagsStore = useTagsStore();
    const notesStore = useNotesStore();
    return { tagsStore, notesStore, panel: useTagPanel({ tagsStore, notesStore }) };
  };

  it('the flag is read ONCE here, and this file reads `import.meta.env` no other way', () => {
    expect(tagPanelSource.split("featureEnabled('VITE_FEATURE_TAGS')").length - 1).toBe(1);
    expect(tagPanelSource.split('import.meta.env').length - 1).toBe(0);
  });

  /* OFF, pinned as an ABSENCE of a request rather than as a quieter one. `vi.stubEnv` is the only way a test reaches the OFF
     state of a flag this application reads from `import.meta.env` (the same mechanism `src/flags.test.ts` uses), and the flag
     is read when the composable is BUILT - which is the moment a surface is drawn. */
  it('OFF: the two reads a mounted screen asks on its own ask NOTHING', () => {
    vi.stubEnv('VITE_FEATURE_TAGS', 'false');

    const { panel } = build();

    expect(panel.tagsScreenEnabled).toBe(false);

    panel.loadTags();
    panel.loadChipsFor(['note-1', 'note-2']);

    expect(tagServiceMock.getTagsOfCaller).not.toHaveBeenCalled();
    expect(tagServiceMock.getChipsOfNotes).not.toHaveBeenCalled();
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it("ON: the picker list is one page of this caller's own tags, asked at the ceiling the picker is bounded by", async () => {
    const { panel, tagsStore } = build();

    expect(panel.tagsScreenEnabled).toBe(true);

    tagServiceMock.getTagsOfCaller.mockResolvedValue(
      pageOf<Tag>([tagRow('tag-1', 'URGENT'), tagRow('tag-2', 'LATER')], 0, MAX_PAGE_SIZE),
    );

    await panel.loadTags();

    // 200 and not 50: the picker is a SELECT control over at most the account's whole tag list, and the 50-name cap means one
    // page of 200 covers every name an account can legally hold. Asking 50 would hide a name the cap allows.
    expect(tagServiceMock.getTagsOfCaller).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['URGENT', 'LATER']);
    expect(tagsStore.tagTotal).toBe(2);
  });

  it('ON: an empty answer is an honest answer - the account has typed no tag name yet', async () => {
    const { panel, tagsStore } = build();

    tagServiceMock.getTagsOfCaller.mockResolvedValue(pageOf<Tag>([]));

    await panel.loadTags();

    expect(tagsStore.tags).toEqual([]);
    expect(tagsStore.tagTotal).toBe(0);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('the chips of a page are ONE request, and the store is written from what it answered', async () => {
    const { panel, tagsStore } = build();

    tagServiceMock.getChipsOfNotes.mockResolvedValue([
      { noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: '#1F6FEB', colorNight: '#79AFFF' },
    ]);

    await panel.loadChipsFor(['note-1', 'note-2']);

    expect(tagServiceMock.getChipsOfNotes).toHaveBeenCalledTimes(1);
    expect(tagServiceMock.getChipsOfNotes).toHaveBeenCalledWith(['note-1', 'note-2']);
    expect(tagsStore.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1']);
    // The row the read answered nothing for is written as EMPTY, because it was named - `applyChips`'s replace rule.
    expect(tagsStore.chipsFor('note-2')).toEqual([]);
  });

  /* THE CHIP READ THAT FAILS, pinned two ways at once: it draws NO chip (the store is told these rows carry nothing it
     knows of) AND it says what happened. A silent failure would leave a table that looks certain about rows it cannot read. */
  it('a chip read that fails draws no chip AND prints the refusal', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyChips(
      [{ noteId: 'note-1', tagId: 'tag-9', name: 'OLD', colorDay: null, colorNight: null }],
      ['note-1'],
    );
    tagServiceMock.getChipsOfNotes.mockRejectedValue(refusal(500, 'The chip read failed.'));

    await panel.loadChipsFor(['note-1']);

    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ type: 'negative', message: 'The chip read failed.' });
  });

  /* THE REFUSAL SENTENCE, printed VERBATIM. These are the sentences `TagService` and the applied `p8_31` guards raise, and
     this file is the mouth that says them - unchanged, in every locale, because a refusal the screen rewords is a refusal the
     application disagrees with. */
  it("a 409 cap refusal prints the backend's own sentence, unchanged", async () => {
    const { panel } = build();

    tagServiceMock.createTag.mockRejectedValue(refusal(409, 'This account already holds 50 tag names.'));

    const answer = await panel.createTag('SIXTH');

    expect(answer).toBeNull();
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({
      type: 'negative',
      message: 'This account already holds 50 tag names.',
    });
  });

  it("a name clash prints the clash sentence, and the 5-per-note cap prints the guard's own words", async () => {
    const { panel, notesStore } = build();

    notesStore.selectRow(noteRow('note-1'));
    tagServiceMock.addTagToNote.mockRejectedValueOnce(refusal(409, 'A tag name is held by one row at a time.'));
    await panel.attachToSelectedNote('URGENT');
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({
      type: 'negative',
      message: 'A tag name is held by one row at a time.',
    });

    tagServiceMock.addTagToNote.mockRejectedValueOnce(
      refusal(409, 'A note can carry at most 5 tags - remove one before adding another.'),
    );
    await panel.attachToSelectedNote('SIXTH');
    expect(notifyCreate.mock.calls[1]?.[0]).toMatchObject({
      type: 'negative',
      message: 'A note can carry at most 5 tags - remove one before adding another.',
    });
  });

  /* THE FALLBACK ROW, and the only case that reads it. The English the user sees here is the row of `src/i18n/messages.ts`,
     NOT a sentence of this file - and the sentence a refusal actually carried is NEVER replaced by it, which is what the two
     rows above pin. */
  it('an arrival with no `detail` at all falls back to the dictionary row, and nothing else reads that row', async () => {
    const { panel } = build();

    tagServiceMock.createTag.mockRejectedValue(Object.assign(new Error('boom'), { response: { status: 400 } }));

    await panel.createTag('x');

    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ type: 'negative', message: msg('tags.refusal.copy') });
  });

  it('readTagRefusalDetail reads `detail` out of an answer and answers "" when there is nothing to read', () => {
    expect(readTagRefusalDetail(refusal(400, 'A tag name must be more than spaces.'))).toBe(
      'A tag name must be more than spaces.',
    );
    expect(readTagRefusalDetail(new Error('plain error'))).toBe('');
    expect(readTagRefusalDetail(undefined)).toBe('');
    expect(readTagRefusalDetail('a string')).toBe('');
    expect(readTagRefusalDetail({ response: { data: { detail: 7 } } })).toBe('');
  });

  it('setFilter writes the store and issues nothing - the asking belongs to the wiring that reads the name', () => {
    const { panel, tagsStore } = build();

    panel.setFilter('URGENT');
    expect(tagsStore.filterTag).toBe('URGENT');

    panel.setFilter(null);
    expect(tagsStore.filterTag).toBe(null);

    expect(tagServiceMock.getNotesCarryingTag).not.toHaveBeenCalled();
  });

  /* THE ATTACH WITH NO PICKED ROW, pinned as an ABSENCE: `TagService` is not asked, no chip lands, no tag row lands, and the
     screen is told why in the SAME words the disabled control says beside it (`tags.attach.noSelection.copy`, asked twice on
     purpose - once as the control's hint, once here). */
  it('an attach with no picked note row writes NOTHING and says why', async () => {
    const { panel, tagsStore } = build();

    const answer = await panel.attachToSelectedNote('URGENT');

    expect(answer).toBeNull();
    expect(tagServiceMock.addTagToNote).not.toHaveBeenCalled();
    expect(tagsStore.tags).toEqual([]);
    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({
      type: 'warning',
      message: msg('tags.attach.noSelection.copy'),
    });
  });

  /* THE ATTACH THAT LANDS, and the two store writes it makes in one go: the TAG (open creation may have just made that row, so
     the picker has to learn it) and the CHIP (the row on screen now wears it, without waiting for the next page read). */
  it('an attach on the picked row puts the tag in the picker AND its chip on the row', async () => {
    const { panel, tagsStore, notesStore } = build();

    notesStore.selectRow(noteRow('note-1'));
    tagServiceMock.addTagToNote.mockResolvedValue(tagRow('tag-1', 'URGENT'));

    const link = await panel.attachToSelectedNote('urgent');

    // The word goes to the backend AS TYPED: `TagService`'s one normalisation is the rule, not a browser-side guess of it.
    expect(tagServiceMock.addTagToNote).toHaveBeenCalledWith('note-1', 'urgent');
    expect(link).toMatchObject({ noteId: 'note-1', tagId: 'tag-1', name: 'URGENT' });
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['URGENT']);
    expect(tagsStore.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1']);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('a refusal on an attach adds NO chip and NO tag row - a write that wrote nothing cannot show a result', async () => {
    const { panel, tagsStore, notesStore } = build();

    notesStore.selectRow(noteRow('note-1'));
    tagServiceMock.addTagToNote.mockRejectedValue(refusal(403, 'That tag belongs to one account.'));

    const link = await panel.attachToSelectedNote('URGENT');

    expect(link).toBeNull();
    expect(tagsStore.tags).toEqual([]);
    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({
      type: 'negative',
      message: 'That tag belongs to one account.',
    });
  });

  it('a detach asks the DELETE with the NAME, and the chip leaves while the tag row stays', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT')], 1);
    tagsStore.applyChips(
      [{ noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null }],
      ['note-1'],
    );
    tagServiceMock.removeTagFromNote.mockResolvedValue(undefined);

    await panel.detachFromNote('note-1', 'tag-1', 'URGENT');

    // 204, no body: the caller already knows which link it meant, and `removeTagFromNote` answers nothing.
    expect(tagServiceMock.removeTagFromNote).toHaveBeenCalledWith('note-1', 'URGENT');
    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['URGENT']);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('a detach that the backend refuses prints the sentence and keeps the chip it could not remove', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyChips(
      [{ noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null }],
      ['note-1'],
    );
    tagServiceMock.removeTagFromNote.mockRejectedValue(refusal(403, 'That tag belongs to one account.'));

    await panel.detachFromNote('note-1', 'tag-1', 'URGENT');

    expect(tagsStore.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1']);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
  });

  it("the tagOptions list is the picker's shape: the STORED word, never a translated one (section 40's ruling)", () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT'), tagRow('tag-2', 'AUFWÄRTS')], 2);

    expect(panel.tagOptions.value.map((option) => option.label)).toEqual(['URGENT', 'AUFWÄRTS']);
    // `value` is the word too (`map-options` + `emit-value` make the control's model a string), so what the store receives
    // from a pick is the stored spelling and nothing else.
    expect(panel.tagOptions.value.map((option) => option.value)).toEqual(['URGENT', 'AUFWÄRTS']);
  });
  /* --------------------------------------------------------------------------------------------- THE TAG MANAGER, 2026-11-09
     (`P8` working session 35, the owner's report "There is nothing to edit a tag, or set the colors of tag" and his word on
     this hand's proposal, verbatim "ok implement it"). THE THREE WRITES `9674fac` built, tested and gated with NO CONTROL on
     any screen now have a surface - `../components/TagManageDialog.vue` - and the eight day/night pairs that blocked a colour
     control are ruled, in `./tagColourPairs.ts`. What is pinned below is the half only this file can answer: which address
     each control asks, what the store looks like after the answer lands, and what a refusal leaves untouched. THE FILTER
     HALFS ARE THE REASON THIS BLOCK EXISTS AT ALL: `filterTag` holds a NAME, so a rename or a mark that changes what a name
     means changes what the notes table is asking for, and a screen that let the name stand would answer an empty page while
     telling the user their tag still exists. */
  it('the manager is one store boolean: OFF cannot open it, ON opens it, closing it issues nothing', () => {
    const { panel, tagsStore } = build();

    expect(panel.tagManagerOpen.value).toBe(false);

    panel.openTagManager();
    expect(tagsStore.manageOpen).toBe(true);
    expect(panel.tagManagerOpen.value).toBe(true);

    panel.closeTagManager();
    expect(tagsStore.manageOpen).toBe(false);

    // Opening and closing a dialog is not a request: this file already holds the caller's tags from the picker's own read.
    expect(tagServiceMock.getTagsOfCaller).not.toHaveBeenCalled();
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('OFF: the manager cannot be opened, so no control of it can reach a write', () => {
    vi.stubEnv('VITE_FEATURE_TAGS', 'false');

    const { panel, tagsStore } = build();

    panel.openTagManager();

    expect(tagsStore.manageOpen).toBe(false);
    expect(tagServiceMock.renameTag).not.toHaveBeenCalled();
    expect(tagServiceMock.recolourTag).not.toHaveBeenCalled();
    expect(tagServiceMock.markTagInactive).not.toHaveBeenCalled();
  });

  it('a rename asks PATCH with the id and the typed word and REPLACES the row, pair and identifier kept', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT', { colorDay: '#B02A24', colorNight: '#FF6B61' })], 1);
    tagServiceMock.renameTag.mockResolvedValue(tagRow('tag-1', 'ASAP', { colorDay: '#B02A24', colorNight: '#FF6B61' }));

    const answer = await panel.renameTag('tag-1', 'ASAP');

    expect(tagServiceMock.renameTag).toHaveBeenCalledWith('tag-1', 'ASAP');
    expect(answer?.name).toBe('ASAP');
    // One row, replaced in place: the identifier and both colour faces are the row's own, and keeping them is what lets the
    // picker's options and every chip already drawn on a note move on the same store write.
    expect(tagsStore.tags.length).toBe(1);
    expect(tagsStore.tags[0]?.id).toBe('tag-1');
    expect(tagsStore.tags[0]?.name).toBe('ASAP');
    expect(tagsStore.tags[0]?.colorDay).toBe('#B02A24');
    expect(tagsStore.tagTotal).toBe(1);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('renaming the tag the table is FILTERED BY moves the filter to the new word', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT')], 1);
    tagsStore.setFilterTag('URGENT');
    tagServiceMock.renameTag.mockResolvedValue(tagRow('tag-1', 'ASAP'));

    await panel.renameTag('tag-1', 'ASAP');

    // The filter follows the row it names, and `../browse/useBrowseTreeWiring.ts`'s watch on `filterTag` is what re-asks page
    // 0. That re-read is the cost, and it is the price of a filter that keeps working instead of one that answers nothing.
    expect(tagsStore.filterTag).toBe('ASAP');
  });

  it('renaming a DIFFERENT tag leaves the filter exactly where it was', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT'), tagRow('tag-2', 'LATER')], 2);
    tagsStore.setFilterTag('URGENT');
    tagServiceMock.renameTag.mockResolvedValue(tagRow('tag-2', 'SOON'));

    await panel.renameTag('tag-2', 'SOON');

    expect(tagsStore.filterTag).toBe('URGENT');
  });

  it('a refused rename changes NOTHING - not the list, not the filter - and prints the backend sentence', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT')], 1);
    tagsStore.setFilterTag('URGENT');
    tagServiceMock.renameTag.mockRejectedValue(refusal(409, 'This account already holds that tag name.'));

    const answer = await panel.renameTag('tag-1', 'LATER');

    expect(answer).toBe(null);
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['URGENT']);
    expect(tagsStore.tagTotal).toBe(1);
    // A filter is not cleared by a write that did not happen: the page the user was looking at is still the page they asked for.
    expect(tagsStore.filterTag).toBe('URGENT');
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ message: 'This account already holds that tag name.' });
  });

  it('a recolour asks the PAIR as one body and lands both faces on the row', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT')], 1);
    tagServiceMock.recolourTag.mockResolvedValue(
      tagRow('tag-1', 'URGENT', { colorDay: '#B02A24', colorNight: '#FF6B61' }),
    );

    await panel.recolourTag('tag-1', '#B02A24', '#FF6B61');

    expect(tagServiceMock.recolourTag).toHaveBeenCalledWith('tag-1', '#B02A24', '#FF6B61');
    expect(tagsStore.tags[0]?.colorDay).toBe('#B02A24');
    expect(tagsStore.tags[0]?.colorNight).toBe('#FF6B61');
  });

  it('clearing a colour is the SAME call with two nulls - "no colour" is a ruled state, not an absence of a call', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT', { colorDay: '#B02A24', colorNight: '#FF6B61' })], 1);
    tagServiceMock.recolourTag.mockResolvedValue(tagRow('tag-1', 'URGENT', { colorDay: null, colorNight: null }));

    await panel.recolourTag('tag-1', null, null);

    expect(tagServiceMock.recolourTag).toHaveBeenCalledWith('tag-1', null, null);
    expect(tagsStore.tags[0]?.colorDay).toBe(null);
    expect(tagsStore.tags[0]?.colorNight).toBe(null);
  });

  it('a half pair the backend refuses lands as the backend sentence and writes no face', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT', { colorDay: null, colorNight: null })], 1);
    tagServiceMock.recolourTag.mockRejectedValue(
      refusal(400, 'A tag colour is a pair - the day face and the night face together.'),
    );

    const answer = await panel.recolourTag('tag-1', '#B02A24', null);

    expect(answer).toBe(null);
    expect(tagsStore.tags[0]?.colorDay).toBe(null);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
  });

  it('mark-inactive drops the tag from the picker AND from every chip carrying it, and asks no link DELETE', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT'), tagRow('tag-2', 'LATER')], 2);
    tagsStore.applyChips(
      [
        { noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null },
        { noteId: 'note-2', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null },
        { noteId: 'note-2', tagId: 'tag-2', name: 'LATER', colorDay: null, colorNight: null },
      ],
      ['note-1', 'note-2'],
    );
    tagServiceMock.markTagInactive.mockResolvedValue(tagRow('tag-1', 'URGENT', { active: false }));

    await panel.markTagInactive('tag-1');

    expect(tagServiceMock.markTagInactive).toHaveBeenCalledWith('tag-1');
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['LATER']);
    expect(tagsStore.tagTotal).toBe(1);
    // The chip half: a marked tag draws no chip on any row, which is this screen's side of the ruling
    // `TagRepository#findActiveTagsOfCallerWithIds` answers at the database. The OTHER chip on that row is untouched.
    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    expect(tagsStore.chipsFor('note-2').map((chip) => chip.tagId)).toEqual(['tag-2']);
    // And no link DELETE was asked: a tag that stops existing for the picker is not a tag removed from a note.
    expect(tagServiceMock.removeTagFromNote).not.toHaveBeenCalled();
  });

  it('marking the FILTERED tag inactive clears the filter, because an inactive tag answers no notes', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT')], 1);
    tagsStore.setFilterTag('URGENT');
    tagServiceMock.markTagInactive.mockResolvedValue(tagRow('tag-1', 'URGENT', { active: false }));

    await panel.markTagInactive('tag-1');

    expect(tagsStore.filterTag).toBe(null);
  });

  it('THE SHAPE BESIDE THE BEHAVIOUR: this file is the only route to the three writes and the only writer of the open flag', () => {
    expect(tagPanelSource.split('TagService.renameTag(').length - 1).toBe(1);
    expect(tagPanelSource.split('TagService.recolourTag(').length - 1).toBe(1);
    expect(tagPanelSource.split('TagService.markTagInactive(').length - 1).toBe(1);
    expect(tagPanelSource.split('tagsStore.setManageOpen(').length - 1).toBe(2);
    // The open flag is a store read here, not a second copy held by this file, and the FEATURE flag read is still exactly one.
    expect(tagPanelSource.split('tagsStore.manageOpen').length - 1).toBe(1);
    expect(tagPanelSource.split("featureEnabled('VITE_FEATURE_TAGS')").length - 1).toBe(1);
  });
});
