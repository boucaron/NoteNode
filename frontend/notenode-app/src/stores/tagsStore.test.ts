import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { useTagsStore } from './tagsStore';
import type { Tag, TagNoteLink } from '../models/Tag';
// Vite `?raw` (the `src/api/client.test.ts` pattern): the claim "this store issues no request" is a claim about SOURCE, and
// `src/stores/notesStore.test.ts` measures its own version of the same kind of claim the same way (G48: `split`, never a
// constructed RegExp). G50 is why the needles below are call-shaped: this store's own header quotes `TagService`, `useTagPanel`
// and `useBrowseTreeWiring` in prose, so a bare `TagService` count would read the header and not the code (measured: 2).
import tagsStoreSource from './tagsStore?raw';

/*
 * P8 LINE 899 STAGE 2 (2026-11-09, the tags, the owner's word "start the job") - THE ONE OWNER of what the screen knows about
 * tags, driven: the picker's list, the chips of the rows a page is holding, and the name the notes table is filtered by.
 *
 * WHY THESE FOUR RULES AND NOT A TOUR OF THE FILE. Each is a place where the obvious implementation is wrong:
 *  - `applyChips` REPLACES the chip list of every id it is named for, and does not merge into what is already there. A merge
 *    would keep a chip whose link was deleted in another window, and the note would go on wearing a tag it no longer carries -
 *    the same class of defect `P5.2`'s "a selection that survives its own row being hidden" closed on the selection side.
 *  - `applyTagWrite` REPLACES the row it already holds. A rename answers the same tag id with a new name; appending instead
 *    would put `URGENT` and `NOW` in one picker as two choices for one tag.
 *  - `dropTag` clears the picker AND every chip AND the count, because a MARKED tag draws nothing anywhere on this screen --
 *    the screen half of the same ruling `TagRepository#findActiveTagsOfCallerWithIds` answers on the server side. Forgetting
 *    the chip half is the failure mode: a note row keeps a chip for a tag the picker no longer offers.
 *  - `tagTotal` counts ACTIVE rows, because the 50-name cap the backend enforces counts them (`countActiveTagsOfCaller`,
 *    docs/P8-PLAN.md section 45's named decision 2), so the number on the screen has to follow a mark or the picker would be
 *    honest about a number the cap does not use.
 *
 * WHAT THIS FILE DOES NOT DO: no request is stubbed because the store issues none; no axios enters; no backend, browser,
 * login or SQL is touched (docs/P8-PLAN.md section 5). The asking lives in `../features/tags/useTagPanel.ts` and is pinned in
 * that file's own test.
 */

const tag = (id: string, name: string, over: Partial<Tag> = {}): Tag => ({
  id,
  name,
  colorDay: null,
  colorNight: null,
  active: true,
  createDate: '2026-11-09T08:00:00.000Z',
  ...over,
});

const link = (noteId: string, tagId: string, name: string): TagNoteLink => ({
  noteId,
  tagId,
  name,
  colorDay: '#1F6FEB',
  colorNight: '#79AFFF',
});

describe('src/stores/tagsStore.ts (P8 line 899 STAGE 2, 2026-11-09)', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('it issues no request, and that is pinned as text: 0 `await`, 0 client, 0 call on the service', () => {
    expect(tagsStoreSource.split('await').length - 1).toBe(0);
    expect(tagsStoreSource.split('apiClient').length - 1).toBe(0);
    // `TagService.` and not `TagService`: this store's own HEADER names the service twice in prose ("`TagService` answers
    // ACTIVE rows only", "the answer reaches it through `applyTagWrite`" - measured 2), and G50 is exactly that trap. The
    // shaped needle is the one a call would leave, and the file answers 0 to it.
    expect(tagsStoreSource.split('TagService.').length - 1).toBe(0);
    expect(tagsStoreSource.split('http').length - 1).toBe(0);
    // The only imports are pinia and the two models - the shape every other store of this project holds.
    expect(tagsStoreSource.split('import ').length - 1).toBe(2);
  });

  it('applyTags lands the picker list AND the count that travels with it', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT'), tag('tag-2', 'LATER')], 51);

    expect(store.tags.map((row) => row.name)).toEqual(['URGENT', 'LATER']);
    // 51 and not 2: the 50-name cap is judged on the account's ACTIVE rows, and the page the answer carried is where that
    // number lives. A count taken from `tags.length` would understate a cap this screen is about to hit.
    expect(store.tagTotal).toBe(51);
  });

  /* THE REPLACE RULE, pinned three ways: a row that now carries nothing gets an EMPTY list (not the old one), a row the read
     named is replaced wholesale, and a row the read never named keeps what it had -- the named cost of a per-page chip read,
     written in the store's own header rather than left to surprise a later hand. */
  it('applyChips REPLACES the chips of every id it is named for, and a stale chip cannot survive its own detach', () => {
    const store = useTagsStore();

    store.applyChips([link('note-1', 'tag-1', 'URGENT'), link('note-1', 'tag-2', 'LATER')], ['note-1']);
    expect(store.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1', 'tag-2']);

    // The same row, one tag fewer. A merge would leave `tag-2` on screen wearing a link the database no longer holds.
    store.applyChips([link('note-1', 'tag-1', 'URGENT')], ['note-1']);
    expect(store.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1']);

    // A row the read named and answered nothing for: an EMPTY list, which is the answer "this row carries no tag" and not
    // "nobody asked".
    store.applyChips([], ['note-1']);
    expect(store.chipsFor('note-1')).toEqual([]);
  });

  it('applyChips leaves a row it was not told about alone - the named cost of a read that covers one page', () => {
    const store = useTagsStore();

    store.applyChips([link('note-9', 'tag-9', 'KEEP')], ['note-9']);
    store.applyChips([link('note-1', 'tag-1', 'URGENT')], ['note-1']);

    expect(store.chipsFor('note-9').map((chip) => chip.tagId)).toEqual(['tag-9']);
    expect(store.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1']);
  });

  it('chipsFor answers [] for a row it was never asked about, and for no row at all', () => {
    const store = useTagsStore();

    expect(store.chipsFor('note-unknown')).toEqual([]);
    expect(store.chipsFor(null)).toEqual([]);
    expect(store.chipsFor(undefined)).toEqual([]);
    // A getter and not a state name: there is no second chip list beside the map to drift out of date.
    expect('chipsFor' in store.$state).toBe(false);
  });

  it('addChip adds one chip to one row and refuses to hold the same tag twice on it', () => {
    const store = useTagsStore();

    store.addChip(link('note-1', 'tag-1', 'URGENT'));
    store.addChip(link('note-1', 'tag-1', 'URGENT'));
    store.addChip(link('note-1', 'tag-2', 'LATER'));

    expect(store.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1', 'tag-2']);
  });

  it('dropChip removes ONE chip and keeps the tag row - the ruling is soft delete, and another note may carry it', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT')], 1);
    store.applyChips([link('note-1', 'tag-1', 'URGENT'), link('note-2', 'tag-1', 'URGENT')], ['note-1', 'note-2']);

    store.dropChip('note-1', 'tag-1');

    expect(store.chipsFor('note-1')).toEqual([]);
    // The other note still wears it: a detach is a LINK deletion, not a tag deletion.
    expect(store.chipsFor('note-2').map((chip) => chip.tagId)).toEqual(['tag-1']);
    expect(store.tags.map((row) => row.name)).toEqual(['URGENT']);
    // And a detach of a chip this store never held changes nothing rather than throwing.
    store.dropChip('note-absent', 'tag-absent');
    expect(store.chipsFor('note-absent')).toEqual([]);
  });

  /* THE REPLACE-ON-WRITE RULE, asked of the three writes that answer a tag row: a rename, a recolour, and the bring-back of a
     marked name (docs/P8-PLAN.md section 45's ruling that typing a marked name revives the SAME row). All three arrive with an
     id this store already holds, and none of them may add a second entry. */
  it('applyTagWrite REPLACES a row it holds instead of duplicating it - a rename is one tag, not two picker choices', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT')], 1);
    store.applyTagWrite(tag('tag-1', 'NOW', { colorDay: '#222222', colorNight: '#EEEEEE' }));

    expect(store.tags).toHaveLength(1);
    expect(store.tags[0]?.name).toBe('NOW');
    expect(store.tags[0]?.colorDay).toBe('#222222');
    // The count does not move either: replacing a row is not creating one, and the 50-name cap counts rows.
    expect(store.tagTotal).toBe(1);
  });

  it('applyTagWrite adds a NEW row at the front and raises the count by ONE', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT')], 1);
    store.applyTagWrite(tag('tag-2', 'FRESH'));

    expect(store.tags.map((row) => row.name)).toEqual(['FRESH', 'URGENT']);
    expect(store.tagTotal).toBe(2);
  });

  /* THE MARK LEAVES EVERYTHING THE SCREEN DRAWS, in one action: the picker, every chip of every row, and the count the cap
     reads. The row is not deleted anywhere - `DELETE /tags/{id}` marks it and answers it, and this is the list forgetting it. */
  it('dropTag clears the picker AND every chip AND the count - a marked tag draws nothing anywhere', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT'), tag('tag-2', 'LATER')], 2);
    store.applyChips(
      [link('note-1', 'tag-1', 'URGENT'), link('note-1', 'tag-2', 'LATER'), link('note-2', 'tag-1', 'URGENT')],
      ['note-1', 'note-2'],
    );

    store.dropTag('tag-1');

    expect(store.tags.map((row) => row.name)).toEqual(['LATER']);
    expect(store.tagTotal).toBe(1);
    expect(store.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-2']);
    expect(store.chipsFor('note-2')).toEqual([]);
  });

  it('dropTag of a tag this store does not hold changes nothing, and does not drag the count below zero', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT')], 0);
    store.dropTag('tag-absent');

    expect(store.tags.map((row) => row.name)).toEqual(['URGENT']);
    expect(store.tagTotal).toBe(0);
  });

  it('holdsTag asks the STORED spelling, because that is what the backend answers after its one normalisation', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT')], 1);

    expect(store.holdsTag('URGENT')).toBe(true);
    // A typed `urgent` is not held: the normalisation is `TagService`'s single rule and this store mirrors what the answer
    // says, rather than guessing the rule a second time in the browser.
    expect(store.holdsTag('urgent')).toBe(false);
    expect(store.holdsTag(null)).toBe(false);
  });

  it('setFilterTag writes the filter, and an empty string is the same ask as null', () => {
    const store = useTagsStore();

    store.setFilterTag('URGENT');
    expect(store.filterTag).toBe('URGENT');

    store.setFilterTag('');
    expect(store.filterTag).toBe(null);

    store.setFilterTag('URGENT');
    store.setFilterTag(null);
    expect(store.filterTag).toBe(null);
  });

  /* THE TAG MANAGER'S OPEN FLAG, 2026-11-09 (`P8` working session 35, the owner's word "ok implement it"). State only, and
     pinned as the state it is: this store HOLDS the boolean and never learns anything about dialogs, because the writer of
     it is `../features/tags/useTagPanel.ts` (pinned there) and the reader is `../components/TagManageDialog.vue` (pinned
     there). What is pinned here is the third fact: a new store starts closed, and the flag is a boolean and not a name. */
  it('the tag manager flag starts closed and is written by one action', () => {
    const store = useTagsStore();

    expect(store.manageOpen).toBe(false);

    store.setManageOpen(true);
    expect(store.manageOpen).toBe(true);

    store.setManageOpen(false);
    expect(store.manageOpen).toBe(false);

    // None of the tag state moved with it: opening a dialog is not a write, and this store holds no second name for it.
    expect(store.tags).toEqual([]);
    expect(store.tagTotal).toBe(0);
    expect(store.filterTag).toBe(null);
  });
});
