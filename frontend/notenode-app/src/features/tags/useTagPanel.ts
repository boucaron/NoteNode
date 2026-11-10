import { computed } from 'vue';
import { Notify } from 'quasar';

import { TagService } from '../../api/endpoints/tagService';
import { featureEnabled } from '../../flags';
import { msg } from '../../i18n/messages';
import { useNotesStore } from '../../stores/notesStore';
import { useTagsStore } from '../../stores/tagsStore';
import type { Tag, TagNoteLink } from '../../models/Tag';

/**
 * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): THE TAG PANEL'S ASKING, in one file, the way
 * `src/features/browse/useBrowseTreeWiring.ts` is the notes panel's asking and `src/features/trash/useTrashPanel.ts` is
 * the trash's. It owns the requests and the flag read; `src/stores/tagsStore.ts` owns the state the requests write; the
 * component (`src/components/TagPickerBar.vue`) owns no state of its own beyond what a control must hold to draw.
 *
 * THE FLAG, READ ONCE, HERE (`src/flags.ts`, the mechanism `ASK 112` ruled "(A)"): `VITE_FEATURE_TAGS` is asked in this
 * file and nowhere else under `src` except `flags.ts` and `flags.test.ts`, and `flags.test.ts` counts it. One read is the
 * house rule the export entries follow (`menuGroups.ts` reads its key once, the export feature files read none), and the
 * two tag surfaces - the picker and the chips - both answer to this file's `tagsScreenEnabled`. THE DEFAULT IS ON, named
 * in `flags.ts` with the reason the other three keys give: the feature is landed, so the key exists to switch it OFF, not
 * to hide something unbuilt. OFF answers the shipped screen exactly: no picker row is rendered and no chip is drawn, and
 * no tag request is issued by anything in this file.
 *
 * WHAT THIS FILE OWNS THAT A COMPONENT CANNOT: the two cap refusals and the name clash. A tag write can answer 400 (a
 * blank name, a name over 64, half a colour pair), 401 (credentials that name nobody), 403 (a tag that is not the
 * caller's) and 409 (5 tags on one note, 50 names in one account, a name already held). Every one arrives in the one
 * problem shape `backend/.../web/ApiProblemAdvice.java` writes with the refusing site's sentence in `detail`, and this
 * file prints THAT sentence, verbatim, through Quasar's `Notify` - the same reading `useTrashPanel.ts`'s
 * `readRefusalDetail` is. It is not a translated row and it is not paraphrased: a refusal the screen rewords is a refusal
 * the application disagrees with. The 401/403 pair is the exception it does not have to handle - `src/api/client.ts`'s
 * interceptor already opens the permission dialog for those two statuses, and `Notify` is asked only for the 400/409
 * sentences the interceptor leaves alone.
 *
 * WHAT IS NOT WIRED HERE, said rather than left for a later hand to discover from what is missing: the tag row's own
 * RENAME, RECOLOUR and MARK-INACTIVE writes have addresses (`PATCH /tags/{id}/name`, `PATCH /tags/{id}/colour`, `DELETE
 * /tags/{id}`) and unit tests and NO control on this screen yet. The reason is a ruling this hand was not given: docs/
 * P8-PLAN.md section 40's open item 1 leaves WHICH EIGHT DAY/NIGHT COLOUR PAIRS are offered to the owner's eye on the
 * real panels, and a colour control with no pair list would be a raw-colour input, which the same ruling refuses ("chosen
 * as a pair from eight offered pairs and never as a raw colour"). Until the pairs are chosen, offering the write would
 * break the ruling it serves. Renaming and marking a tag have no such blocker and are the next ask, not this one.
 *
 * SUPERSEDED 2026-11-09 BY THIS FILE'S OWN NEXT ACT, in a NEW paragraph beside the one above rather than by editing it
 * (house rule 8): the owner ruled the eight pairs on this hand's proposal, his word verbatim "ok implement it", and the
 * list is spelled in `src/features/tags/tagColourPairs.ts`. The blocker that paragraph named is therefore gone, and this
 * file now holds all three writes - `renameTag`, `recolourTag`, `markTagInactive` - behind one surface,
 * `src/components/TagManageDialog.vue`, opened from the picker row. The owner's own report of this stop is what asked for
 * it, verbatim: "There is nothing to edit a tag, or set the colors of tag." WHAT THE OLDER PARAGRAPH STILL GETS RIGHT is
 * its second half: the pairs had to be ruled BEFORE a colour control could exist, and a raw-colour input is still not
 * offered anywhere - the dialog offers the eight and the absence of a pair, and nothing else.
 *
 * THE COUNTERS, THE TICK AND THE RESTORE (2026-11-10, `P8` STAGE C, docs/P8-PLAN.md section 63; the owner's words,
 * verbatim and in order: "I want to see only the active tags and have a checkbox to hide/show the 'deleted' ones" --
 * "Let's use the same terminology 'inactive' is 'deleted' so we don't change it" -- "1 Yes 2 one new word row 3 Restore
 * yes, using the revision scheme too, uniform technique" -- and, on this hand's named shape, "Follow recommendation").
 * WHAT THIS FILE DOES NOW, in one list: every tag-ROW write names the counter the store's copy of that row carries
 * (`Tag.revision`, from `GET /tags`), the chip detach names the counter of THE LINK (`TagNoteLink.revision`, from `GET
 * /tags/ofNotes`), and the two creates name none because a create has no row to name. WHY THE PANEL AND NOT THE DIALOG
 * OR THE STORE: asking is this file's job (decision D26 rule 2, the split `useBrowseTreeWiring.ts` and `useTrashPanel.ts`
 * follow), the state is the store's, and the markup is the dialog's. A write that names nothing is refused 400 by the
 * backend before it looks at a row, so a panel that forgot the counter would be a screen that can never write - which is
 * the safe direction to fail in, and the reason the counter is read off the STORED row here and never re-typed from a
 * literal.
 *
 * THE ONE REFUSAL THAT IS NOT A `Notify`: a refused tag RESTORE. The owner's word of 2026-10-28 (docs/P5-PLAN.md section
 * 0 item 27, "I want a dialog with the message") made a restore refusal a dialog on both other tables, and the tag half
 * follows it rather than inventing a third voice: the sentence goes to `tagsStore.tagRestoreRefusal`, which
 * `BrowseOtherDialogs.vue` hands to the third `RestoreRefusalDialog`. Every other tag refusal stays the `Notify` sentence
 * it was, because no ruling moved those.
 */

/** A tag refusal's sentence, read out of a caught answer without naming the request library - the shape
 *  `features/trash/useTrashPanel.ts`'s `readRefusalDetail` is, for the same reason: `detail` is where this backend puts
 *  the refusing site's own words, and a sentence a screen cannot read is a refusal the user never sees. */
export function readTagRefusalDetail(error: unknown): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (!data || typeof data !== 'object') {
    return '';
  }

  const detail = (data as { detail?: unknown }).detail;
  return typeof detail === 'string' ? detail : '';
}

export interface TagPanelDeps {
  /** The one tag model. Handed in rather than reached, the way `useBrowseTreeWiring` takes its stores, so a test can
   *  hand this file a store of its own. */
  tagsStore: ReturnType<typeof useTagsStore>;
  /** Read for ONE name and for nothing else: `selected`, the notes table's own pick, which is the row an attach writes.
   *  This file does not select, clear or re-declare a selection - `src/stores/notesStore.ts` owns it (D26 rule 2). */
  notesStore: ReturnType<typeof useNotesStore>;
}

export function useTagPanel(deps: TagPanelDeps) {
  const { tagsStore, notesStore } = deps;

  /** THE ONE FLAG READ of the tag screen. Read at the call of the composable, which is the moment a surface is built. */
  const tagsScreenEnabled = featureEnabled('VITE_FEATURE_TAGS');

  /** The selected note row, or null. Read from the owner of the pick, never copied. */
  const selectedNoteId = computed<string | null>(() => {
    const picked = notesStore.selected;
    const first = Array.isArray(picked) ? picked[0] : undefined;
    return first?.id ?? null;
  });

  /** The picker's options, in the order the backend answered them. `label` is the stored word: a tag name is USER data
   *  and is never translated, in any of the nine locales (docs/P8-PLAN.md section 40, the ruling this screen honours). */
  const tagOptions = computed(() => tagsStore.tags.map((tag) => ({ label: tag.name, value: tag.name, id: tag.id })));

  const filterTag = computed<string | null>(() => tagsStore.filterTag);

  const showRefusal = (error: unknown) => {
    const sentence = readTagRefusalDetail(error);
    Notify.create({
      type: 'negative',
      message: sentence === '' ? msg('tags.refusal.copy') : sentence,
      timeout: 6000,
    });
  };

  /** THE PICKER'S LIST. An empty answer is an honest answer: this account has typed no tag name yet. */
  const loadTags = async () => {
    if (!tagsScreenEnabled) {
      return;
    }

    try {
      const page = await TagService.getTagsOfCaller(0, 200);
      tagsStore.applyTags(page.content, page.totalElements);
    } catch (error) {
      showRefusal(error);
    }
  };

  /** THE CHIPS of the rows a page is holding - ONE request for the whole page, which is the whole reason `GET
   *  /tags/ofNotes` exists instead of one read per row. */
  const loadChipsFor = async (noteIds: string[]) => {
    if (!tagsScreenEnabled || noteIds.length === 0) {
      return;
    }

    try {
      const links = await TagService.getChipsOfNotes(noteIds);
      tagsStore.applyChips(links, noteIds);
    } catch (error) {
      // A chip read that fails draws NO chip. That is the honest half: a row that might carry tags and is not known to
      // carries none on screen, and the sentence says what happened rather than leaving the table looking certain.
      tagsStore.applyChips([], noteIds);
      showRefusal(error);
    }
  };

  /** FILTER the notes table by a name, or clear it. The wiring (`useBrowseTreeWiring.ts`) reads `filterTag` and changes
   *  which address it asks; this file only writes the name. */
  const setFilter = (name: string | null) => {
    tagsStore.setFilterTag(name);
  };

  /** TYPE A NAME AND IT EXISTS, with no note involved - the picker's own half of open creation. The answer is the tag the
   *  name means (created, revived, or already there), and only a NEW row moves the store's count, because `applyTagWrite`
   *  replaces a row it already holds instead of adding a second one. */
  const createTag = async (name: string): Promise<Tag | null> => {
    try {
      const tag = await TagService.createTag(name);
      tagsStore.applyTagWrite(tag);
      return tag;
    } catch (error) {
      showRefusal(error);
      return null;
    }
  };

  /** PUT A NAME ON THE NOTE THE TABLE IS PICKING, which is the attach: `{"name": ...}` on `POST /tags/notes/{noteId}`,
   *  the word rather than the tag id, because open creation means the screen knows a word before it knows a row. A
   *  refusal writes nothing, so a cap refusal adds no chip and no tag row. */
  const attachToSelectedNote = async (name: string): Promise<TagNoteLink | null> => {
    const noteId = selectedNoteId.value;
    if (noteId === null) {
      Notify.create({ type: 'warning', message: msg('tags.attach.noSelection.copy'), timeout: 5000 });
      return null;
    }

    try {
      const tag = await TagService.addTagToNote(noteId, name);
      /* THE CHIP THIS SCREEN BUILDS CARRIES A COUNTER NOW, and the number it carries is 0 on purpose and not by omission
       * (2026-11-10, `P8` STAGE C, docs/P8-PLAN.md section 63). WHY 0 IS THE HONEST ANSWER AND WHERE IT COMES FROM: an attach
       * CREATES a link, `setup/sql/p8_33_revisionOnNoteTag.SQL` gave every row of `public.note_tag` a `DEFAULT 0`, and
       * `POST /tags/notes/{noteId}` answers the TAG row - the pair it just wrote is answered by nothing. So 0 is the counter of
       * a link that has just been made and has never been detached, which is the case an attach is. WHAT 0 IS NOT: it is not a
       * proof that this screen's chip and the database's row are the same writing, and the finding is in `model/NoteTag` and in
       * `NoteTagRepository` at the backend for the same reason it is here - a link's counter dies with its row, so a pair that
       * was detached and attached again starts at 0 again, and a chip holding a number the screen never read can detach a link
       * it never saw. Closing that gap (an attach that names a number, or a link kept as a marked row the way a tag row is) is
       * the owner's ruling to give and not this hand's to invent. The alternative this file DECLINED is a re-read after every
       * attach: one more request per tag typed, for a number a screen could instead read from the row read it already makes.
       * THE CHIP THAT ARRIVES FROM `GET /tags/ofNotes` carries the real number and is the one `NotesPanel.vue` detaches with. */
      const link: TagNoteLink = {
        noteId,
        tagId: tag.id,
        name: tag.name,
        colorDay: tag.colorDay,
        colorNight: tag.colorNight,
        revision: 0,
      };

      tagsStore.applyTagWrite(tag);
      tagsStore.addChip(link);

      /* THE NUMBER ON THE CHIP IS READ FROM HERE ON, AND IT IS NOT THE ZERO THE BLOCK ABOVE ARGUES FOR (2026-11-10, `P8`
       * working session 46, the owner's report verbatim: "I take a note and select it, add a tag [OK], then I remove the tag
       * and an error is shown" and his word on this shape, verbatim: "A"). WHAT WAS MEASURED, both sides of the wire: HIS
       * `logs/backend.log` reads `14:24:47 Detached tag bf52723d-... from note 1f5c5d2c-... its counter moved 2 -> 3` and then
       * `15:41:04 Revived the link of tag bf52723d-... on note 1f5c5d2c-...` -- his attach, through the control this session
       * just fixed -- and NO `Detached` line follows it, because `TagService` logs a detach only when one completes (`:754`):
       * the remove he pressed was REFUSED. And his live tab, read with `C:/msys64/tmp/p8_r1004_read_firefox_state.mjs` (DOM
       * only, 0 press, 0 fetch), answered 3 chips and 3 remove controls on the selected row with the attach box empty. THE
       * CAUSE IS THE `revision: 0` NAMED ABOVE: an attach that REVIVES a marked link -- which is the ruled bring-back, "type
       * the same word again" -- puts a chip on the screen carrying 0 while the row in `public.note_tag` stands at 3 + 1 = 4
       * (a revive moves the counter one step, measured live in ledger block `p6_r851`: 1 -> 2). Pressing the X then asks
       * `DELETE /tags/notes/{id}` naming 0, `p8_34`'s `RevisionGuard` refuses 409, and `showRefusal` prints the staleness
       * sentence. THE GUARD IS RIGHT AND THE CHIP WAS WRONG, and the decline named in the block above is what the error costs:
       * one more request per tag typed is the price of a chip that carries a number this application actually read. WHAT
       * `loadChipsFor` DOES ON A FAILURE still stands and is not softened here: a chip read that fails draws NO chip for that
       * row and prints the backend's own sentence -- and after a write that landed, that is the honest face, because the
       * alternative is a chip holding the invented 0 again. THE RETURNED LINK IS THE READ ONE when the read answered, so the
       * lie is not handed back to the caller through the return value. WHAT DID NOT CHANGE: the address, the DTO, the guard,
       * the `TagNoteLink` model, the nine locales, and the fact that an attach answers the TAG row and not the link. */
      await loadChipsFor([noteId]);

      const readChip = tagsStore.chipsFor(noteId).find((chip) => chip.tagId === tag.id);

      return readChip ?? link;
    } catch (error) {
      showRefusal(error);
      return null;
    }
  };

  /** TAKE A NAME OFF ONE ROW. The tag row stays (soft delete only, and another note may carry it); the chip leaves. A
   *  204 answers nothing, so the store is written from what this call already knows rather than from a body.
   *
   *  THE COUNTER IT NOW NAMES (2026-11-10, `P8` STAGE C): the caller hands the number its copy of the CHIP carries -
   *  `TagNoteLink.revision`, which is the link's own counter and not the tag row's, because a tag row is shared by every
   *  note of its owner and removing one link moves none of it. A link that moved since the table drew it is refused 409
   *  with the backend's own sentence and the chip STAYS on screen: the screen does not forget a chip it can no longer
   *  prove, and the next re-read of the row is what replaces it. */
  const detachFromNote = async (noteId: string, tagId: string, name: string, revision: number) => {
    try {
      await TagService.removeTagFromNote(noteId, name, revision);
      tagsStore.dropChip(noteId, tagId);
    } catch (error) {
      showRefusal(error);
    }
  };

  /** THE TAG MANAGER'S OPEN FLAG, read. 2026-11-09 (the owner's word "ok implement it"). The FACT lives in the store, as a
   *  field of `useTagsStore` and not as a value of this file; this file is the only writer of it and the only route to it, the
   *  same way the filter name is held by the store and written here. */
  const tagManagerOpen = computed<boolean>(() => tagsStore.manageOpen);

  /** OPEN THE MANAGER. Guarded by the same flag that keeps the picker row off the screen, so a surface the flag has
   *  switched off cannot be opened from a control that is not rendered. */
  const openTagManager = () => {
    if (!tagsScreenEnabled) {
      return;
    }

    tagsStore.setManageOpen(true);
  };

  /** CLOSE IT. Not flag-guarded on purpose: a close is always legal, including for a flag state that changed while the
   *  dialog was up, and refusing it would leave a boolean the screen has already left. */
  const closeTagManager = () => {
    tagsStore.setManageOpen(false);
  };

  /** THE TAG'S OWN NAME, on the tag's own row: `PATCH /tags/{tagId}/name`, built and gated at `9674fac` and waiting for
   *  a control since. The answer is the row as it now is (name normalised by the backend, both colour faces and the
   *  identifier unchanged) and `applyTagWrite` replaces it in place, so the picker's options, the manager's rows and every
   *  chip already drawn on a note move on one store write.
   *
   *  THE FILTER FOLLOWS THE ROW IT NAMES, which is the half a rename can break quietly: `filterTag` holds a NAME, and if
   *  the tag being renamed IS the tag the notes table is filtered by, a filter left on the old word is a page of nothing.
   *  So the name moves with the row it named. The cost is named rather than hidden: `useBrowseTreeWiring.ts` watches
   *  `filterTag` and re-asks page 0, so a rename of the tag being filtered costs one notes page re-read. */
  /** THE COUNTER OF A ROW THIS SCREEN HOLDS, asked of BOTH lists (2026-11-10, `P8` STAGE C, docs/P8-PLAN.md section 63):
   *  a manager with the tick ON can hold a marked row the picker's list has dropped, and a marked row carries its own
   *  counter out of `GET /tags/inactive`. WHY A NULL IS AN ANSWER AND NOT A 0: every guarded write of this application
   *  refuses a body that names no counter (400), and a 0 handed to a row this screen cannot see would be this file naming
   *  a number it never read - the failure mode `src/api/revisionAdoption.ts` was written to keep out of the client, seen
   *  from the other side. A write whose row is not held therefore asks for NOTHING: no request, no write, no invented
   *  number. */
  const counterOf = (tagId: string): number | null => {
    const live = tagsStore.tags.find((row) => row.id === tagId);
    if (live) {
      return live.revision;
    }

    const marked = tagsStore.inactiveTags.find((row) => row.id === tagId);
    return marked ? marked.revision : null;
  };

  const renameTag = async (tagId: string, name: string): Promise<Tag | null> => {
    const previous = tagsStore.tags.find((row) => row.id === tagId)?.name ?? null;
    const claimed = counterOf(tagId);
    if (claimed === null) {
      return null;
    }

    try {
      const tag = await TagService.renameTag(tagId, name, claimed);
      tagsStore.applyTagWrite(tag);

      if (previous !== null && tagsStore.filterTag !== null && tagsStore.filterTag === previous) {
        tagsStore.setFilterTag(tag.name);
      }

      return tag;
    } catch (error) {
      showRefusal(error);
      return null;
    }
  };

  /** THE PAIR, asked as the pair: `PATCH /tags/{tagId}/colour`, one body carrying both faces or neither, which is the
   *  shape `p8_30`'s `ck_tag_colour_pair_is_whole` and `TagService`'s own `requireColourPair` both insist on. A CLEAR is
   *  the same call with two nulls - "no colour chosen" is section 40's ruled state and the plain outlined chip is what the
   *  chip rules then paint. A half pair never leaves this file: the dialog hands two nulls or one of its eight pairs, and
   *  a 400 from anywhere else still arrives intact through `showRefusal`. */
  const recolourTag = async (
    tagId: string,
    colorDay: string | null,
    colorNight: string | null,
  ): Promise<Tag | null> => {
    const claimed = counterOf(tagId);
    if (claimed === null) {
      return null;
    }

    try {
      const tag = await TagService.recolourTag(tagId, colorDay, colorNight, claimed);
      tagsStore.applyTagWrite(tag);
      return tag;
    } catch (error) {
      showRefusal(error);
      return null;
    }
  };

  /** MARK THE TAG INACTIVE, which is this application's soft delete of a tag row and the only tag removal a screen can
   *  ask: `DELETE /tags/{id}` answers the MARKED row and `dropTag` is the screen forgetting it - from the picker's list,
   *  from this manager's rows, and from every chip on a note row, which is the same ruling `TagRepository`
   *  `#findActiveTagsOfCallerWithIds` answers server-side. Nothing here deletes a row and nothing here can: `p8_30` /
   *  `p8_31` keep the rows, and the bring-back is typing the same word into the attach again.
   *
   *  THE WORD THE CONTROL CARRIES IS "Delete" and the write behind it is still a MARK (2026-11-10, `P8` STAGE C, the
   *  owner's word, verbatim: "Let's use the same terminology 'inactive' is 'deleted' so we don't change it"). The key
   *  `tags.manage.markInactive.copy` is UNCHANGED and so is the address it asks; only the nine words it holds moved, to
   *  the word the notes table and the tree already use for the same act. `TagManageDialog.test.ts` pins the KEY and not
   *  the word, which is why a re-word moves no other pin.
   *
   *  THE MARKED ROW GOES INTO THE MARKED LIST WHEN THE TICK IS ON (`tagsStore.addInactiveTag`), for the reason that
   *  store's own action names: without it a manager with the tick ON watches the row leave one list and land in neither.
   *
   *  THE FILTER IS CLEARED WHEN IT IS THE FILTERED TAG, because a filter on a marked tag is a page of nothing: an inactive
   *  tag answers no notes. Same cost as the rename's follow - the wiring re-asks page 0. */
  const markTagInactive = async (tagId: string): Promise<Tag | null> => {
    const previous = tagsStore.tags.find((row) => row.id === tagId)?.name ?? null;
    const claimed = counterOf(tagId);
    if (claimed === null) {
      return null;
    }

    try {
      const tag = await TagService.markTagInactive(tagId, claimed);
      tagsStore.dropTag(tag.id);
      tagsStore.addInactiveTag(tag);

      if (previous !== null && tagsStore.filterTag === previous) {
        tagsStore.setFilterTag(null);
      }

      return tag;
    } catch (error) {
      showRefusal(error);
      return null;
    }
  };

  /** THE MARKED LIST (2026-11-10, `P8` STAGE C, the owner's ask, verbatim: "I want to see only the active tags and have a
   *  checkbox to hide/show the 'deleted' ones"). `GET /tags/inactive`, paged and ordered the way the picker's list is, at
   *  the same 200 the picker asks - because the manager draws one scroll of both lists and a 50-row default would draw a
   *  scroll of one. An empty answer is an honest answer, the same shape `loadTags` gives: this account has deleted no tag
   *  name yet. A refusal prints the backend's sentence and leaves the marked list EMPTY rather than half-filled, which is
   *  what `loadChipsFor` already does for the same reason one screen over. */
  const loadInactiveTags = async () => {
    if (!tagsScreenEnabled) {
      return;
    }

    try {
      const page = await TagService.listInactiveTags(0, 200);
      tagsStore.applyInactiveTags(page.content);
    } catch (error) {
      tagsStore.applyInactiveTags([]);
      showRefusal(error);
    }
  };

  /** THE TICK ITSELF. It writes one boolean into the store (the store owns it, as it owns every other name here), and
   *  turning it ON asks the marked read; turning it OFF drops the marked list in the store and asks NOTHING - no address,
   *  no page, no guess about which rows are deleted. */
  const setShowDeletedTags = (show: boolean): void => {
    tagsStore.setShowDeletedTags(show);

    if (show) {
      void loadInactiveTags();
    }
  };

  /** BRING ONE MARKED TAG BACK: `PATCH /tags/{id}/restore`, the tag twin of the two restores `useTrashPanel.ts` asks, and
   *  the owner's word of 2026-11-10 on this hand's proposal, verbatim: "Restore yes, using the revision scheme too,
   *  uniform technique". WHAT "uniform" MEANS IN THE FOUR LINES THIS FUNCTION HOLDS: the same `RevisionGuard` on the other
   *  side of the wire, the same two refusals, and the same caller behaviour - this file names the counter the marked read
   *  handed it, and a refusal changes NOTHING here, not the marked list, not the picker's list, not a filter.
   *
   *  ITS TWO SUCCESS ANSWERS, told apart because they are two different facts. 200 with the row: the write happened, the
   *  row is active again, `applyTagWrite` puts it back in the picker's list and every chip of every note that kept its link
   *  while the tag was hidden comes back with it. 204 with no body: the tag was ALREADY active, nothing was written and no
   *  counter moved, so nothing is added to the picker's list out of a body that carried no row - what stops is the marked
   *  list showing a row the backend says is not marked. WHY THE REFUSAL IS NOT A `Notify`: a restore refusal is a DIALOG on
   *  this application's own ruling of 2026-10-28 (docs/P5-PLAN.md section 0 item 27, "I want a dialog with the message"),
   *  which is why the sentence goes to `tagsStore.tagRestoreRefusal` and out through the third `RestoreRefusalDialog` in
   *  `BrowseOtherDialogs.vue`, and why no other tag write of this file is treated the same way. */
  const restoreTag = async (tagId: string): Promise<Tag | null> => {
    const claimed = counterOf(tagId);
    if (claimed === null) {
      return null;
    }

    try {
      const tag = await TagService.restoreTag(tagId, claimed);
      tagsStore.dropInactiveTag(tagId);

      if (tag === null) {
        return null;
      }

      tagsStore.applyTagWrite(tag);
      return tag;
    } catch (error) {
      tagsStore.setTagRestoreRefusal(readTagRefusalDetail(error));
      return null;
    }
  };

  return {
    tagsScreenEnabled,
    tagOptions,
    filterTag,
    selectedNoteId,
    tagManagerOpen,
    showDeletedTags: computed<boolean>(() => tagsStore.showDeletedTags),
    inactiveTags: computed<Tag[]>(() => tagsStore.inactiveTags),
    loadTags,
    loadChipsFor,
    loadInactiveTags,
    setShowDeletedTags,
    setFilter,
    createTag,
    attachToSelectedNote,
    detachFromNote,
    openTagManager,
    closeTagManager,
    renameTag,
    recolourTag,
    markTagInactive,
    restoreTag,
  };
}
