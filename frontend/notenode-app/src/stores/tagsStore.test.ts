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
 * THE FIFTH RULE JOINED THE FOUR ABOVE 2026-11-10, ON THE OWNER'S WORD, VERBATIM: "Do A", on the bug he reported, verbatim:
 *  - `applyTagWrite` also RE-PAINTS every CHIP of the tag it wrote. A chip is a COPY of the row `GET /tags/ofNotes` answered
 *    (`models/Tag.ts` gives `TagNoteLink` its own `name` / `colorDay` / `colorNight`) and `src/components/NotesPanel.vue`
 *    paints from that copy, so a write that stopped at the row moved the picker and left the notes table wearing the old
 *    pair and the old word. The list above names FOUR rules and this one is named beside it, not folded into it.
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
  /* ADDED 2026-11-10 (`P8` STAGE C, docs/P8-PLAN.md section 63): `revision` is a REQUIRED field of `models/Tag.ts` now, the
     way it is required in `models/Note.ts`. A store fixture that left it out would not compile, and a store that HELD a row
     without a counter would be a store `useTagPanel.ts` could not write through - `counterOf` answers null for a row it cannot
     name, and a guarded write that names nothing is a 400 at the backend before it looks at the row. */
  revision: 0,
  ...over,
});

const link = (noteId: string, tagId: string, name: string): TagNoteLink => ({
  noteId,
  tagId,
  name,
  colorDay: '#1F6FEB',
  colorNight: '#79AFFF',
  // THE LINK'S counter, 2026-11-10 (`P8` STAGE C): the chip's own number, out of `GET /tags/ofNotes`. `applyChips` REPLACE it
  // with the rest of the chip, which is the point the stale-chip rows above make - a chip cannot outlive its own read.
  revision: 0,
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

  /* THE CHIP HALF OF A TAG-ROW WRITE, 2026-11-10, the owner's word verbatim "Do A" on the bug he reported, verbatim:
     "when the user change the colors of a given tag, it does not update the ui for the notes". THE ONE SENTENCE THAT
     EXPLAINS IT: a chip is a COPY - `models/Tag.ts` gives `TagNoteLink` its own `name` / `colorDay` / `colorNight` out of
     `GET /tags/ofNotes`, and `src/components/NotesPanel.vue` paints from THAT copy and never looks the tag row up. So the
     action that lands the row has to repaint the copies, or the picker moves and the notes table does not. `dropTag` already
     reached the chips for a mark; these rows pin that `applyTagWrite` reaches them for a recolour and for a rename, and that
     the chip's OWN counter is left alone while it does. */
  it('applyTagWrite re-paints every chip of the tag it wrote - a recolour reaches the notes table, not only the picker', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT', { colorDay: '#1F6FEB', colorNight: '#79AFFF' })], 1);
    store.applyChips(
      [link('note-1', 'tag-1', 'URGENT'), link('note-1', 'tag-2', 'LATER'), link('note-2', 'tag-1', 'URGENT')],
      ['note-1', 'note-2'],
    );

    store.applyTagWrite(tag('tag-1', 'URGENT', { colorDay: '#B02A24', colorNight: '#FF6B61' }));

    // The row this write answered (pinned above) AND the copies of it a page is holding.
    expect(store.tags[0]?.colorDay).toBe('#B02A24');
    expect(store.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1', 'tag-2']);
    expect(store.chipsFor('note-1').map((chip) => chip.colorDay)).toEqual(['#B02A24', '#1F6FEB']);
    expect(store.chipsFor('note-1').map((chip) => chip.colorNight)).toEqual(['#FF6B61', '#79AFFF']);
    // EVERY row carrying it, not only the first one the write happened to touch.
    expect(store.chipsFor('note-2').map((chip) => chip.colorDay)).toEqual(['#B02A24']);
    // The chip of a DIFFERENT tag on the same row is left exactly as its own read answered it.
    expect(store.chipsFor('note-1')[1]?.colorNight).toBe('#79AFFF');
  });

  it("applyTagWrite moves the WORD of a chip with the rename, and moves no chip's own counter", () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT')], 1);
    store.applyChips(
      [
        { ...link('note-1', 'tag-1', 'URGENT'), revision: 4 },
        { ...link('note-2', 'tag-1', 'URGENT'), revision: 0 },
      ],
      ['note-1', 'note-2'],
    );

    store.applyTagWrite(tag('tag-1', 'ASAP', { revision: 7 }));

    expect(store.tags[0]?.name).toBe('ASAP');
    expect(store.chipsFor('note-1').map((chip) => chip.name)).toEqual(['ASAP']);
    expect(store.chipsFor('note-2').map((chip) => chip.name)).toEqual(['ASAP']);
    /* THE COUNTER STAYS THE LINK'S OWN, and this is the half a quick fix would break. The tag row this write landed carries
       `revision 7`; the chips carry 4 and 0, which are the numbers `GET /tags/ofNotes` answered for two DIFFERENT links. A
       rename or a recolour writes `public.tag` and moves no row of `public.note_tag`, and the guarded detach a chip asks
       names the LINK's number - stamping 7 onto a chip would make the next detach of that chip name a number the link has
       never held and refuse a link that had not moved. */
    expect(store.tags[0]?.revision).toBe(7);
    expect(store.chipsFor('note-1')[0]?.revision).toBe(4);
    expect(store.chipsFor('note-2')[0]?.revision).toBe(0);
  });

  it('applyTagWrite of a tag no row carries writes no chip, adds no empty key and leaves the map alone', () => {
    const store = useTagsStore();

    store.applyTags([tag('tag-1', 'URGENT')], 1);
    store.applyChips([link('note-1', 'tag-9', 'KEEP')], ['note-1']);

    store.applyTagWrite(tag('tag-1', 'URGENT', { colorDay: '#000000', colorNight: '#FFFFFF' }));

    // The row moves; the one chip on screen belongs to another tag and is not touched, and no empty bucket is invented
    // for a note this write was never about.
    expect(store.tags[0]?.colorNight).toBe('#FFFFFF');
    expect(store.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-9']);
    expect(store.chipsFor('note-1')[0]?.colorDay).toBe('#1F6FEB');
    expect(Object.keys(store.$state.chipsByNoteId)).toEqual(['note-1']);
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

  /* --------------------------------------------------------------------------------------------- THE MARKED LIST, 2026-11-10
     (`P8` STAGE C, `P8` line 899 the tags; the owner's ask, verbatim: "I want to see only the active tags and have a checkbox
     to hide/show the 'deleted' ones", and his word on the wording, verbatim: "Let's use the same terminology 'inactive' is
     'deleted' so we don't change it"). WHAT THIS BLOCK PINS IS THE STATE AND NOTHING ELSE, because this store issues no request
     and asks nothing: the tick is a boolean, the marked list is a list its own read filled, and the refusal is a sentence some
     other file wrote. The asking - `GET /tags/inactive` on a tick turned ON and NOTHING on a tick turned OFF - is pinned in
     `../features/tags/useTagPanel.test.ts`, and the drawing of the second list is pinned in `../components/TagManageDialog.test.ts`. */
  it('THE TICK starts off, is written by one action, and turning it off drops the marked list it stopped drawing', () => {
    const store = useTagsStore();

    expect(store.showDeletedTags).toBe(false);
    expect(store.inactiveTags).toEqual([]);

    store.applyInactiveTags([tag('tag-9', 'GONE')]);
    store.setShowDeletedTags(true);
    expect(store.showDeletedTags).toBe(true);
    expect(store.inactiveTags.map((row) => row.name)).toEqual(['GONE']);

    // OFF is not a quieter ask for the same list: it is the END of that list on this screen. A marked row left in the store
    // after the tick went off would be a row the dialog cannot draw and `counterOf` could still hand to a write.
    store.setShowDeletedTags(false);
    expect(store.inactiveTags).toEqual([]);

    // And the live half is untouched by a tick: the picker's list, its count and the filter are three names this action
    // does not reach, exactly as opening the manager reaches none of them.
    store.applyTags([tag('tag-1', 'URGENT')], 1);
    store.setFilterTag('URGENT');
    store.setShowDeletedTags(true);
    expect(store.tags.map((row) => row.name)).toEqual(['URGENT']);
    expect(store.tagTotal).toBe(1);
    expect(store.filterTag).toBe('URGENT');
  });

  it('applyInactiveTags REPLACES the marked list - the last answer wins, the same rule `applyTags` keeps', () => {
    const store = useTagsStore();

    store.applyInactiveTags([tag('tag-9', 'OLD-A'), tag('tag-8', 'OLD-B')]);
    expect(store.inactiveTags.map((row) => row.name)).toEqual(['OLD-A', 'OLD-B']);

    store.applyInactiveTags([tag('tag-7', 'NEWEST')]);
    expect(store.inactiveTags.map((row) => row.name)).toEqual(['NEWEST']);

    // An EMPTY answer is an answer and not a silence: this account has deleted no tag name, and a marked list that kept the
    // older page would be a manager offering a Restore for a row it cannot prove.
    store.applyInactiveTags([]);
    expect(store.inactiveTags).toEqual([]);

    // WHY NO TOTAL TRAVELS WITH THE MARKED LIST: the 50-name cap counts ACTIVE rows (`countActiveTagsOfCaller`), so the marked
    // page's total answers "how many deleted names" and nothing this screen rules on. `tagTotal` is moved by `applyTagWrite`.
    expect(store.tagTotal).toBe(0);
    expect('inactiveTotal' in store.$state).toBe(false);
  });

  it('addInactiveTag puts a row the tick is showing where the manager can now show it - and does nothing when it is not', () => {
    const store = useTagsStore();

    // THE TICK ON: a tag this screen just marked would otherwise vanish from `tags` (`dropTag`) and land in no list at all -
    // a row the screen KNOWS is deleted and cannot draw or Restore.
    store.setShowDeletedTags(true);
    store.applyTags([tag('tag-1', 'URGENT'), tag('tag-2', 'LATER')], 2);
    store.dropTag('tag-1');
    store.addInactiveTag(tag('tag-1', 'URGENT', { active: false, revision: 1 }));

    expect(store.tags.map((row) => row.name)).toEqual(['LATER']);
    expect(store.inactiveTags.map((row) => row.name)).toEqual(['URGENT']);
    expect(store.inactiveTags[0]?.revision).toBe(1);

    // The same tag, twice: a marked list with one row twice is a manager drawing one tag as two Restore buttons.
    store.addInactiveTag(tag('tag-1', 'URGENT', { active: false, revision: 1 }));
    expect(store.inactiveTags).toHaveLength(1);

    // THE TICK OFF: nothing joins a list the screen is not drawing.
    store.setShowDeletedTags(false);
    store.addInactiveTag(tag('tag-3', 'HIDDEN'));
    expect(store.inactiveTags).toEqual([]);
  });

  it('dropInactiveTag takes the restored row out of the marked list, and takes nothing out of the picker list', () => {
    const store = useTagsStore();

    store.setShowDeletedTags(true);
    store.applyTags([tag('tag-2', 'LATER')], 1);
    store.applyInactiveTags([tag('tag-1', 'URGENT', { active: false })]);

    store.dropInactiveTag('tag-1');

    expect(store.inactiveTags).toEqual([]);
    // The picker half is this action's absence, and it is pinned as one: putting the row BACK in the picker is
    // `applyTagWrite`'s act (it is the only place a tag row enters `tags`), so a marked list cannot be a second owner of the
    // live list. WHY THE LIVE LIST STAYS AS IT IS HERE: the 204 answer (`the tag was ALREADY active`) carries no row at all.
    expect(store.tags.map((row) => row.name)).toEqual(['LATER']);

    store.dropInactiveTag('tag-absent');
    expect(store.inactiveTags).toEqual([]);
  });

  it('tagRestoreRefusal starts empty, is one sentence held verbatim, and an empty string is the close of the dialog', () => {
    const store = useTagsStore();

    expect(store.tagRestoreRefusal).toBe('');

    store.setTagRestoreRefusal(
      'This tag has been changed by someone else since it was last seen: the restore was refused.',
    );
    expect(store.tagRestoreRefusal).toBe(
      'This tag has been changed by someone else since it was last seen: the restore was refused.',
    );

    store.setTagRestoreRefusal('');
    expect(store.tagRestoreRefusal).toBe('');

    // The third name of its shape, pinned as the third and not as a fourth: the two of `trashStore.ts` are pinned in
    // `../components/RestoreRefusalDialog.test.ts`, and this store writes no name of the other two.
    expect('noteRestoreRefusal' in store.$state).toBe(false);
    expect('folderRestoreRefusal' in store.$state).toBe(false);
  });
});
