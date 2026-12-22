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
// Vite `?raw` (the `src/api/client.test.ts` pattern): the ONE flag read is counted from source text - from the file it names
// and from the files that must hold none of it (`flags.test.ts` asks the other side).
import tagPanelSource from './useTagPanel?raw';

/*
 * P8 LINE 899 STAGE 2 (2026-11-09, docs/P8-PLAN.md section 48) - THE TAG PANEL'S ASKING and the REFUSAL, driven: the ONE read
 * of `VITE_FEATURE_TAGS`, the two reads a mounted screen issues on its own, every tag write the picker and the manager make, and
 * the reading of a refusal's `detail`. The state (`src/stores/tagsStore.ts`) and the control (`src/components/TagPickerBar.vue`)
 * are pinned in their own files; the ASKING and the REFUSAL are what no other file can answer.
 *
 * THE THREE CLAIMS.
 *  - OFF issues NOTHING on its own: `loadTags` (the picker's list at build time) and `loadChipsFor` (the chip read at the tail
 *    of every notes load) return before they reach `TagService` when the flag is off. THE LIMIT, said rather than padded:
 *    `createTag` and `attachToSelectedNote` hold no flag read - only the picker row reaches them, and it renders under
 *    `v-if="tagsScreenEnabled"` (`TagPickerBar.test.ts` pins that from the other file's text). A flag read at every function is
 *    `ASK 112` option (B), which the owner did not choose.
 *  - A REFUSAL IS PRINTED, NOT REWORDED: the cap and clash sentences are `TagService`'s and the applied `p8_31` guards', and
 *    the answer's own `detail` is printed VERBATIM (as `../features/trash/useTrashPanel.ts`'s `readRefusalDetail` already
 *    does). `tags.refusal.copy` is asked ONLY when an arrival carries no `detail` at all.
 *  - AN ATTACH WITH NO PICKED ROW WRITES NOTHING - the rule the trash openers follow (a restore with no picked row is refused
 *    rather than invented), pinned as an ABSENCE of a call.
 *
 * NOT HERE: no axios, backend, browser, login, cookie or SQL, nothing launched or restarted (docs/P8-PLAN.md section 5).
 * `quasar`'s `Notify` is faked (gotcha G49 - `Notify.create` is undefined in the node build) and `TagService` is replaced
 * wholesale, which is what lets "no request" be pinned as a count of 0 instead of asserted.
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
  /* ADDED 2026-11-10 (`P8` STAGE C, docs/P8-PLAN.md section 63): the two methods `GET /tags/inactive` and `PATCH
     /tags/{id}/restore` reach through this mock, so "the marked read asks nothing when the flag is off" and "a restore refusal
     is a dialog name, not a Notify" are pinned as counts and not as sentences. */
  listInactiveTags: vi.fn(),
  restoreTag: vi.fn(),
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
  /* ADDED 2026-11-10 (`P8` STAGE C): `Tag.revision`, required in `models/Tag.ts` since `p8_32` gave `public.tag` its column.
     Every guarded write of this panel names the counter the STORED row carries, so a fixture without one is a fixture the panel
     cannot write. 0 because that is where every row of this database starts (the owner's pasted `p8_32` answer: 13 tags, 13 at
     zero). */
  revision: 0,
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

  /* OFF, pinned as an ABSENCE of a request rather than a quieter one. `vi.stubEnv` is the only way a test reaches the OFF state
     of a flag read from `import.meta.env` (`src/flags.test.ts` uses it too); the flag is read when the composable is BUILT - the
     moment a surface is drawn. */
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

  /* THE CHIP READ THAT FAILS, pinned two ways at once: it draws NO chip AND it says what happened - a silent failure would
     leave a table looking certain about rows it cannot read. */
  it('a chip read that fails draws no chip AND prints the refusal', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyChips(
      [{ noteId: 'note-1', tagId: 'tag-9', name: 'OLD', colorDay: null, colorNight: null, revision: 0 }],
      ['note-1'],
    );
    tagServiceMock.getChipsOfNotes.mockRejectedValue(refusal(500, 'The chip read failed.'));

    await panel.loadChipsFor(['note-1']);

    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ type: 'negative', message: 'The chip read failed.' });
  });

  /* THE REFUSAL SENTENCE, printed VERBATIM: the sentences `TagService` and the applied `p8_31` guards raise, said unchanged in
     every locale - a refusal the screen rewords is a refusal the application disagrees with. */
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

  /* THE FALLBACK ROW, and the only case that reads it: the English is the row of `src/i18n/messages.ts`, NOT a sentence of this
     file, and it NEVER replaces a sentence a refusal actually carried (the two rows above pin that half). */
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
     reason is the SAME dictionary row the disabled control says beside it (`tags.attach.noSelection.copy`, asked twice on purpose
     - once as the control's hint, once here). */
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

  /* THE ATTACH THAT LANDS makes its two store writes in one go: the TAG (open creation may have just made that row, so the
     picker has to learn it) and the CHIP (the row on screen wears it without waiting for the next page read). */
  it('an attach on the picked row puts the tag in the picker AND its chip on the row', async () => {
    const { panel, tagsStore, notesStore } = build();

    notesStore.selectRow(noteRow('note-1'));
    tagServiceMock.addTagToNote.mockResolvedValue(tagRow('tag-1', 'URGENT'));
    /* RE-POINTED 2026-11-10 (`P8` working session 46, the owner's report "add a tag [OK], then I remove the tag and an error is
       shown", his word on the shape "A"): the attach now READS the chip it just made, through the address `loadChipsFor` already
       owns. The mock has to answer - an unanswered `vi.fn()` answers `undefined`, and a chip read that cannot answer draws no
       chip - so the chip this row carries is the one the read answered, at counter `4`, not the `0` the write path used to invent
       for a link it had never seen. The old shape put 0 here, and that is what made his X refuse. */
    tagServiceMock.getChipsOfNotes.mockResolvedValue([
      { noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: '#1F6FEB', colorNight: '#79AFFF', revision: 4 },
    ]);

    const link = await panel.attachToSelectedNote('urgent');

    // The word goes to the backend AS TYPED: `TagService`'s one normalisation is the rule, not a browser-side guess of it.
    expect(tagServiceMock.addTagToNote).toHaveBeenCalledWith('note-1', 'urgent');
    expect(link).toMatchObject({ noteId: 'note-1', tagId: 'tag-1', name: 'URGENT' });
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['URGENT']);
    expect(tagsStore.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1']);
    // THE ONE EXTRA ROUND TRIP HIS WORD "A" BUYS, pinned as exactly one call for exactly one row.
    expect(tagServiceMock.getChipsOfNotes).toHaveBeenCalledTimes(1);
    expect(tagServiceMock.getChipsOfNotes).toHaveBeenCalledWith(['note-1']);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  /* THE CASE HIS ERROR IS, pinned end to end: attach a word that REVIVES a marked link, then take it off again. The row of
     `public.note_tag` is ONE row, and a revive moves its counter one step (measured live in ledger block `p6_r851`: `1 -> 2`),
     so his log's `2 -> 3` plus his own attach put the link at 4 - the number the X must name, where the old code handed 0 and got
     the 409 he saw. `p8_34` STANDS UNTOUCHED: this row does not relax the guard, it stops lying to it. */
  it('an attach that revives a link READS the chip, so the X names 4 and not an invented 0', async () => {
    const { panel, notesStore } = build();

    notesStore.selectRow(noteRow('note-1'));
    tagServiceMock.addTagToNote.mockResolvedValue(tagRow('tag-1', 'URGENT'));
    tagServiceMock.getChipsOfNotes.mockResolvedValue([
      { noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null, revision: 4 },
    ]);

    const attached = await panel.attachToSelectedNote('URGENT');

    expect(attached?.revision).toBe(4);

    tagServiceMock.removeTagFromNote.mockResolvedValue(undefined);
    await panel.detachFromNote('note-1', 'tag-1', 'URGENT', attached?.revision ?? 0);

    expect(tagServiceMock.removeTagFromNote).toHaveBeenCalledWith('note-1', 'URGENT', 4);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  /* THE HONEST HALF OF THE SAME FIX: a chip read that FAILS after a write that LANDED draws NO chip and prints the backend's own
     sentence - the rule `loadChipsFor` already carries. The alternative is the lie this act exists to close: a row wearing a
     chip whose number nobody read. */
  it('a chip read that fails after a landed attach leaves NO chip and prints the read refusal', async () => {
    const { panel, tagsStore, notesStore } = build();

    notesStore.selectRow(noteRow('note-1'));
    tagServiceMock.addTagToNote.mockResolvedValue(tagRow('tag-1', 'URGENT'));
    tagServiceMock.getChipsOfNotes.mockRejectedValue(refusal(500, 'The chip read failed.'));

    const attached = await panel.attachToSelectedNote('URGENT');

    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    expect(attached?.tagId).toBe('tag-1');
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ type: 'negative', message: 'The chip read failed.' });
  });

  it('a refusal on an attach adds NO chip and NO tag row - a write that wrote nothing cannot show a result', async () => {
    const { panel, tagsStore, notesStore } = build();

    notesStore.selectRow(noteRow('note-1'));
    tagServiceMock.addTagToNote.mockRejectedValue(refusal(403, 'That tag belongs to one account.'));

    const link = await panel.attachToSelectedNote('URGENT');

    expect(link).toBeNull();
    expect(tagsStore.tags).toEqual([]);
    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    // A write that wrote nothing asks no chip read: the re-read sits AFTER a landed attach, not before it.
    expect(tagServiceMock.getChipsOfNotes).not.toHaveBeenCalled();
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({
      type: 'negative',
      message: 'That tag belongs to one account.',
    });
  });

  it("a detach asks the DELETE with the NAME and the LINK'S counter, and the chip leaves while the tag row stays", async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT')], 1);
    tagsStore.applyChips(
      [{ noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null, revision: 5 }],
      ['note-1'],
    );
    tagServiceMock.removeTagFromNote.mockResolvedValue(undefined);

    await panel.detachFromNote('note-1', 'tag-1', 'URGENT', 5);

    /* RE-POINTED 2026-11-10 (`P8` STAGE C, the owner's word "Follow recommendation" on this hand's named shape): the call gained
       its FOURTH argument, and it is the CHIP's counter, handed over as the caller's copy of the chip carries it. `5` and not
       `0` is the point: the detach names the counter the chip read answered, and a `0` here would be indistinguishable from the
       counter of a link this screen never saw. 204, no body: the caller already knows which link it meant. */
    expect(tagServiceMock.removeTagFromNote).toHaveBeenCalledWith('note-1', 'URGENT', 5);
    expect(tagsStore.chipsFor('note-1')).toEqual([]);
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['URGENT']);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  /* A DETACH THAT REFUSES BECAUSE THE LINK MOVED. The sentence is the backend's own (`RevisionGuard` in
     `backend/.../service/TagService.java`); the half that belongs to THIS file is what a 409 leaves on the screen - the chip is
     still there, because the screen cannot prove the link it drew is the link it removed. */
  it('a detach the counter loses prints the staleness sentence and keeps the chip', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyChips(
      [{ noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null, revision: 0 }],
      ['note-1'],
    );
    tagServiceMock.removeTagFromNote.mockRejectedValue(
      refusal(409, 'This tag has been changed by someone else since it was last seen: the untag was refused.'),
    );

    await panel.detachFromNote('note-1', 'tag-1', 'URGENT', 3);

    expect(tagsStore.chipsFor('note-1').map((chip) => chip.tagId)).toEqual(['tag-1']);
    expect(tagsStore.chipsFor('note-1')[0]?.revision).toBe(0);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({
      type: 'negative',
      message: 'This tag has been changed by someone else since it was last seen: the untag was refused.',
    });
  });

  it('a detach that the backend refuses prints the sentence and keeps the chip it could not remove', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyChips(
      [{ noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null, revision: 2 }],
      ['note-1'],
    );
    tagServiceMock.removeTagFromNote.mockRejectedValue(refusal(403, 'That tag belongs to one account.'));

    await panel.detachFromNote('note-1', 'tag-1', 'URGENT', 2);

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
     (`P8` working session 35, the owner's report "There is nothing to edit a tag, or set the colors of tag", his word "ok
     implement it"): the three writes that had no control on any screen now have a surface (`../components/TagManageDialog.vue`),
     and the eight day/night pairs that blocked a colour control are ruled in `./tagColourPairs.ts`. Pinned below is the half only
     this file can answer: which address each control asks, what the store looks like after the answer lands, what a refusal
     leaves untouched. THE FILTER HALFS ARE WHY THIS BLOCK EXISTS: `filterTag` holds a NAME, so a rename or a mark changes what the
     notes table is asking for, and a screen that let the old name stand would answer an empty page while telling the user their
     tag still exists. */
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

    expect(tagServiceMock.renameTag).toHaveBeenCalledWith('tag-1', 'ASAP', 0);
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

    // The filter follows the row it names; `../browse/useBrowseTreeWiring.ts`'s watch on `filterTag` is what re-asks page 0.
    // That re-read is the cost, and the price of a filter that keeps working instead of one that answers nothing.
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

    expect(tagServiceMock.recolourTag).toHaveBeenCalledWith('tag-1', '#B02A24', '#FF6B61', 0);
    expect(tagsStore.tags[0]?.colorDay).toBe('#B02A24');
    expect(tagsStore.tags[0]?.colorNight).toBe('#FF6B61');
  });

  it('clearing a colour is the SAME call with two nulls - "no colour" is a ruled state, not an absence of a call', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT', { colorDay: '#B02A24', colorNight: '#FF6B61' })], 1);
    tagServiceMock.recolourTag.mockResolvedValue(tagRow('tag-1', 'URGENT', { colorDay: null, colorNight: null }));

    await panel.recolourTag('tag-1', null, null);

    expect(tagServiceMock.recolourTag).toHaveBeenCalledWith('tag-1', null, null, 0);
    expect(tagsStore.tags[0]?.colorDay).toBe(null);
    expect(tagsStore.tags[0]?.colorNight).toBe(null);
  });

  /* THE BUG THE OWNER REPORTED, 2026-11-10 ("the colors of a given tag ... does not update the ui for the notes", his word on
     the fix "Do A"). The recolour rows beside this one pin `tagsStore.tags` only, while the notes table paints from the CHIP's own
     copy of the pair, so this row asks the CLAIM the rename row above names, end to end: this panel's asking, the store's chip
     map, the two fields `NotesPanel.vue` hands CSS as `--tag-day` / `--tag-night`. */
  it("a recolour through the panel re-paints the chip on the note row and leaves that chip's link counter alone", async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT', { colorDay: '#1F6FEB', colorNight: '#79AFFF' })], 1);
    tagsStore.applyChips(
      [
        { noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: '#1F6FEB', colorNight: '#79AFFF', revision: 3 },
        { noteId: 'note-1', tagId: 'tag-2', name: 'LATER', colorDay: null, colorNight: null, revision: 0 },
      ],
      ['note-1'],
    );
    tagServiceMock.recolourTag.mockResolvedValue(
      tagRow('tag-1', 'URGENT', { colorDay: '#B02A24', colorNight: '#FF6B61', revision: 1 }),
    );

    await panel.recolourTag('tag-1', '#B02A24', '#FF6B61');

    expect(tagServiceMock.recolourTag).toHaveBeenCalledWith('tag-1', '#B02A24', '#FF6B61', 0);
    expect(tagsStore.chipsFor('note-1').map((chip) => chip.colorDay)).toEqual(['#B02A24', null]);
    expect(tagsStore.chipsFor('note-1').map((chip) => chip.colorNight)).toEqual(['#FF6B61', null]);
    // The chip's counter is the LINK's, read from `GET /tags/ofNotes`: 3. The tag row this write answered moved to 1, and
    // the next detach of this chip has to name 3 - a link that did not move cannot be refused for a number it never held.
    expect(tagsStore.chipsFor('note-1')[0]?.revision).toBe(3);
    // And the fix asks NOTHING: no chip re-read, no second request, no round trip behind a colour click.
    expect(tagServiceMock.getChipsOfNotes).not.toHaveBeenCalled();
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
        { noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null, revision: 0 },
        { noteId: 'note-2', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null, revision: 0 },
        { noteId: 'note-2', tagId: 'tag-2', name: 'LATER', colorDay: null, colorNight: null, revision: 0 },
      ],
      ['note-1', 'note-2'],
    );
    tagServiceMock.markTagInactive.mockResolvedValue(tagRow('tag-1', 'URGENT', { active: false }));

    await panel.markTagInactive('tag-1');

    expect(tagServiceMock.markTagInactive).toHaveBeenCalledWith('tag-1', 0);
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

  /* --------------------------------------------------------------------------------------------- THE COUNTER, THE TICK AND
     THE RESTORE, 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags, docs/P8-PLAN.md section 63; the owner's ruling, in order:
     hide/show the marked tags, one new word row, a restore "using the revision scheme too, uniform technique"; on this hand's
     named shape, "Follow recommendation"). THE BLOCK PINS THE ASKING, this file's whole job (decision D26 rule 2, as
     `useTrashPanel.ts` and `useBrowseTreeWiring.ts` follow it): WHICH number each write names, what happens when this screen
     holds no row to take one from, when the marked read is asked and when it is not, and where a refused restore's sentence
     goes. THE COUNTER OF EVERY WRITE BELOW IS READ OFF THE ROW THE STORE HOLDS, so a test wanting a different number had to put
     it in the row first - the shape of the staleness row, and why no test here hands the panel a counter of its own. */
  it("EVERY TAG-ROW WRITE NAMES THE COUNTER THE STORED ROW CARRIES, and the chip detach names the LINK'S", async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT', { revision: 7 })], 1);
    tagsStore.applyChips(
      [{ noteId: 'note-1', tagId: 'tag-1', name: 'URGENT', colorDay: null, colorNight: null, revision: 2 }],
      ['note-1'],
    );
    tagServiceMock.renameTag.mockResolvedValue(tagRow('tag-1', 'ASAP', { revision: 8 }));
    tagServiceMock.recolourTag.mockResolvedValue(tagRow('tag-1', 'ASAP', { revision: 9 }));
    tagServiceMock.markTagInactive.mockResolvedValue(tagRow('tag-1', 'ASAP', { active: false, revision: 10 }));
    tagServiceMock.removeTagFromNote.mockResolvedValue(undefined);

    await panel.renameTag('tag-1', 'ASAP');
    await panel.recolourTag('tag-1', '#B02A24', '#FF6B61');
    await panel.markTagInactive('tag-1');
    await panel.detachFromNote('note-1', 'tag-1', 'ASAP', 2);

    // 7, then 8, then 9: each write names the counter the row carried WHEN IT WAS ASKED, and `applyTagWrite` put the ANSWERED
    // row back with its moved counter. A panel holding its own copy of a counter is the failure mode
    // `src/api/revisionAdoption.ts` exists to prevent.
    expect(tagServiceMock.renameTag).toHaveBeenCalledWith('tag-1', 'ASAP', 7);
    expect(tagServiceMock.recolourTag).toHaveBeenCalledWith('tag-1', '#B02A24', '#FF6B61', 8);
    expect(tagServiceMock.markTagInactive).toHaveBeenCalledWith('tag-1', 9);
    // The detach named 2 - the LINK's counter, unchanged by the three writes above: a tag row is shared by every note of its
    // owner, and removing one link moves none of the tag's own number.
    expect(tagServiceMock.removeTagFromNote).toHaveBeenCalledWith('note-1', 'ASAP', 2);
  });

  /* THE HONEST FAILURE OF A GUARD THAT CANNOT BE NAMED: a write whose row this screen does not hold asks for NOTHING. The
     backend's `RevisionGuard#required` answers a body that names no counter with a 400 BEFORE it looks at the row, so a 0 for an
     unseen row is no safe default - it is this file naming a number it never read, the shape `api/revisionAdoption.ts` refuses. */
  it('a write for a row this screen does not hold asks NOTHING - no request, no write, no invented 0', async () => {
    const { panel, tagsStore } = build();

    tagsStore.applyTags([tagRow('tag-1', 'URGENT')], 1);

    const renamed = await panel.renameTag('tag-absent', 'ASAP');
    const coloured = await panel.recolourTag('tag-absent', '#B02A24', '#FF6B61');
    const marked = await panel.markTagInactive('tag-absent');
    const restored = await panel.restoreTag('tag-absent');

    expect(renamed).toBeNull();
    expect(coloured).toBeNull();
    expect(marked).toBeNull();
    expect(restored).toBeNull();

    expect(tagServiceMock.renameTag).not.toHaveBeenCalled();
    expect(tagServiceMock.recolourTag).not.toHaveBeenCalled();
    expect(tagServiceMock.markTagInactive).not.toHaveBeenCalled();
    expect(tagServiceMock.restoreTag).not.toHaveBeenCalled();
    expect(notifyCreate).not.toHaveBeenCalled();
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['URGENT']);
  });

  it('A MARKED ROW IS A ROW THE PANEL CAN NAME: counterOf asks BOTH lists, so a hidden tag can still be restored', async () => {
    const { panel, tagsStore } = build();

    // The picker's list holds nothing of this row - `findActiveTagsOfCaller` answers `active = TRUE` and this tag is not in it.
    tagsStore.setShowDeletedTags(true);
    tagsStore.applyInactiveTags([tagRow('tag-1', 'GONE', { active: false, revision: 4 })]);
    tagServiceMock.restoreTag.mockResolvedValue({ ...tagRow('tag-1', 'GONE', { revision: 5 }), revision: 5 });

    const answer = await panel.restoreTag('tag-1');

    expect(tagServiceMock.restoreTag).toHaveBeenCalledWith('tag-1', 4);
    expect(answer?.revision).toBe(5);
    // 200 WITH the row: the write happened, so the row leaves the marked list and `applyTagWrite` puts it back in the picker's -
    // which brings every chip of every note that kept its link back onto the screen.
    expect(tagsStore.inactiveTags).toEqual([]);
    expect(tagsStore.tags.map((row) => row.name)).toEqual(['GONE']);
    expect(tagsStore.tagTotal).toBe(1);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it("THE TICK: ON asks the marked read once, at the picker's own 200; OFF asks NOTHING and drops the list", async () => {
    const { panel, tagsStore } = build();

    tagServiceMock.listInactiveTags.mockResolvedValue(
      pageOf<Tag>([tagRow('tag-1', 'GONE', { active: false })], 0, 200),
    );

    panel.setShowDeletedTags(true);
    await new Promise((resolve) => setTimeout(resolve, 0));

    // 200 and not the 50 a page default would give: the manager draws ONE scroll of both lists, and the 50-name cap means a page
    // of 200 covers every name an account can legally hold - the arithmetic `loadTags` uses for the picker.
    expect(tagServiceMock.listInactiveTags).toHaveBeenCalledWith(0, 200);
    expect(tagsStore.showDeletedTags).toBe(true);
    expect(tagsStore.inactiveTags.map((row) => row.name)).toEqual(['GONE']);

    panel.setShowDeletedTags(false);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(tagServiceMock.listInactiveTags).toHaveBeenCalledTimes(1);
    expect(tagsStore.showDeletedTags).toBe(false);
    expect(tagsStore.inactiveTags).toEqual([]);
  });

  it('OFF: the marked read is not asked, so a flag that is off issues no tag request at all', () => {
    vi.stubEnv('VITE_FEATURE_TAGS', 'false');

    const { panel, tagsStore } = build();

    panel.setShowDeletedTags(true);

    expect(tagServiceMock.listInactiveTags).not.toHaveBeenCalled();
    expect(tagsStore.inactiveTags).toEqual([]);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('a marked read that FAILS leaves the marked list EMPTY and prints the backend sentence', async () => {
    const { panel, tagsStore } = build();

    tagsStore.setShowDeletedTags(true);
    tagsStore.applyInactiveTags([tagRow('tag-1', 'GONE', { active: false })]);
    tagServiceMock.listInactiveTags.mockRejectedValue(refusal(500, 'The marked tag read failed.'));

    await panel.loadInactiveTags();

    // EMPTY and not half-filled, the rule `loadChipsFor` follows one screen over: a manager offering a Restore for a row it
    // cannot read is a manager offering a write it cannot prove.
    expect(tagsStore.inactiveTags).toEqual([]);
    expect(notifyCreate).toHaveBeenCalledTimes(1);
    expect(notifyCreate.mock.calls[0]?.[0]).toMatchObject({ type: 'negative', message: 'The marked tag read failed.' });
  });

  /* THE TWO SUCCESS ANSWERS OF A RESTORE, told apart because the marked list has to end up right in both. THE 204 IS NOT A
     FAILURE: nothing was written, no counter moved and no row arrived; what stops is the screen showing a row the backend says is
     not marked. */
  it('a restore answered 204 (already active) takes the row out of the marked list and adds NOTHING to the picker list', async () => {
    const { panel, tagsStore } = build();

    tagsStore.setShowDeletedTags(true);
    tagsStore.applyInactiveTags([tagRow('tag-1', 'BOTH', { active: false, revision: 1 })]);
    tagServiceMock.restoreTag.mockResolvedValue(null);

    const answer = await panel.restoreTag('tag-1');

    expect(tagServiceMock.restoreTag).toHaveBeenCalledWith('tag-1', 1);
    expect(answer).toBeNull();
    expect(tagsStore.inactiveTags).toEqual([]);
    // The picker list stays untouched: a `null` carried no row and this file does not invent one out of it - the same reason
    // `tagService.ts` types the method `Tag | null`.
    expect(tagsStore.tags).toEqual([]);
    expect(tagsStore.tagTotal).toBe(0);
    expect(notifyCreate).not.toHaveBeenCalled();
    expect(tagsStore.tagRestoreRefusal).toBe('');
  });

  /* WHY A REFUSAL HERE IS NOT A `Notify`: the owner's ruling of 2026-10-28 (docs/P5-PLAN.md section 0 item 27, "I want a dialog
     with the message") made a refused RESTORE a dialog on both other tables of this application, and the tag half follows it
     rather than invent a third voice for the same fact. The other tag refusals here stay `Notify` - a cap, a clash, a half pair
     and an unowned tag are not restores. */
  it('a refused restore writes the sentence into the store for the dialog, changes NOTHING else, and is not a Notify', async () => {
    const { panel, tagsStore } = build();

    tagsStore.setShowDeletedTags(true);
    tagsStore.applyInactiveTags([tagRow('tag-1', 'GONE', { active: false, revision: 3 })]);
    tagServiceMock.restoreTag.mockRejectedValue(
      refusal(409, 'This tag has been changed by someone else since it was last seen: the restore was refused.'),
    );

    const answer = await panel.restoreTag('tag-1');

    expect(answer).toBeNull();
    expect(tagsStore.tagRestoreRefusal).toBe(
      'This tag has been changed by someone else since it was last seen: the restore was refused.',
    );
    // NOTHING else moved: the marked row is still marked and still carries the counter this screen read, the picker list gained
    // no row the backend refused, and no filter moved.
    expect(tagsStore.inactiveTags.map((row) => row.revision)).toEqual([3]);
    expect(tagsStore.tags).toEqual([]);
    expect(notifyCreate).not.toHaveBeenCalled();
  });

  it('THE SHAPE BESIDE THE BEHAVIOUR: this file is the only route to the three writes and the only writer of the open flag', () => {
    expect(tagPanelSource.split('TagService.renameTag(').length - 1).toBe(1);
    expect(tagPanelSource.split('TagService.recolourTag(').length - 1).toBe(1);
    expect(tagPanelSource.split('TagService.markTagInactive(').length - 1).toBe(1);
    expect(tagPanelSource.split('tagsStore.setManageOpen(').length - 1).toBe(2);
    // The open flag is a store read here, not a second copy held by this file, and the FEATURE flag read is still exactly one.
    expect(tagPanelSource.split('tagsStore.manageOpen').length - 1).toBe(1);
    expect(tagPanelSource.split("featureEnabled('VITE_FEATURE_TAGS')").length - 1).toBe(1);

    /* ADDED 2026-11-10 (`P8` STAGE C, `P8` line 899 the tags, docs/P8-PLAN.md section 63): THE SAME CLAIM FOR THE TWO TAG WRITES
       AND THE ONE TAG READ THIS ACT ADDED - the only route to the marked read and to the restore, the only writer of the tick and
       of the restore refusal. Pinned as ONE call each, like the three above: a second route to a tag write is a second place a
       counter could be named differently, which `src/api/revisionAdoption.ts` exists to keep out of the client. */
    expect(tagPanelSource.split('TagService.listInactiveTags(').length - 1).toBe(1);
    expect(tagPanelSource.split('TagService.restoreTag(').length - 1).toBe(1);
    expect(tagPanelSource.split('TagService.removeTagFromNote(').length - 1).toBe(1);
    expect(tagPanelSource.split('tagsStore.setShowDeletedTags(').length - 1).toBe(1);
    expect(tagPanelSource.split('tagsStore.setTagRestoreRefusal(').length - 1).toBe(1);
    expect(tagPanelSource.split('tagsStore.applyInactiveTags(').length - 1).toBe(2);
    expect(tagPanelSource.split('tagsStore.addInactiveTag(').length - 1).toBe(1);
    expect(tagPanelSource.split('tagsStore.dropInactiveTag(').length - 1).toBe(1);
    // ONE read of the counter of a row this screen holds (its FOUR guarded call sites: the rename, the recolour, the mark and
    // the restore), and it is read off the STORED row and never from a literal. The DEFINITION line is not one of the four - the
    // needle is the shaped spelling a CALL leaves (`counterOf(`) and the definition spells `counterOf = (`.
    expect(tagPanelSource.split('counterOf(').length - 1).toBe(4);
  });
});
