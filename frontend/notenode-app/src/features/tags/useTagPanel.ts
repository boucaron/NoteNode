import { computed } from 'vue';
import { Notify } from 'quasar';

import { TagService } from '../../api/endpoints/tagService';
import { featureEnabled } from '../../flags';
import { msg } from '../../i18n/messages';
import { useNotesStore } from '../../stores/notesStore';
import { useTagsStore } from '../../stores/tagsStore';
import type { Tag, TagNoteLink } from '../../models/Tag';

/**
 * P8 line 899 STAGE 2: THE TAG PANEL'S ASKING, in one file, the way `src/features/browse/useBrowseTreeWiring.ts`
 * is the notes panel's asking and `src/features/trash/useTrashPanel.ts` is the trash's. It owns the requests and
 * the flag read; `src/stores/tagsStore.ts` owns the state the requests write; the component
 * (`src/components/TagPickerBar.vue`) owns no state of its own beyond what a control must hold to draw
 * (decision D26 rule 2).
 *
 * THE FLAG, READ ONCE, HERE: `VITE_FEATURE_TAGS` is asked in this file and nowhere else under `src` except
 * `flags.ts` and `flags.test.ts`, and `flags.test.ts` counts it. One read is the house rule the export entries
 * follow, and the two tag surfaces - the picker and the chips - both answer to this file's `tagsScreenEnabled`.
 * THE DEFAULT IS ON: the feature is landed, so the key exists to switch it OFF, not to hide something unbuilt.
 * OFF answers the shipped screen exactly: no picker row, no chip, and no tag request issued by anything here.
 *
 * WHAT THIS FILE OWNS THAT A COMPONENT CANNOT: the cap refusals and the name clash. A tag write answers 400 (a
 * blank name, a name over 64, half a colour pair), 401/403 (credentials that name nobody; a tag that is not the
 * caller's) and 409 (5 tags on one note, 50 names in one account, a name already held) in the one ApiProblem
 * shape with the refusing site's sentence in `detail`, and this file prints THAT sentence, verbatim, through
 * Quasar's `Notify` - the same reading `useTrashPanel.ts`'s `readRefusalDetail` is. A refusal the screen rewords
 * is a refusal the application disagrees with. The 401/403 pair needs no handling here: `src/api/client.ts`'s
 * interceptor already opens the permission dialog for those two statuses, and `Notify` is asked only for the
 * 400/409 sentences the interceptor leaves alone.
 *
 * EVERY TAG-ROW WRITE NAMES THE COUNTER the store's copy of that row carries (`Tag.revision`); the chip detach
 * names the counter of THE LINK (`TagNoteLink.revision`); the two creates name none because a create has no row
 * to name. WHY THE PANEL AND NOT THE DIALOG OR THE STORE: asking is this file's job (decision D26 rule 2, the
 * split `useBrowseTreeWiring.ts` and `useTrashPanel.ts` follow), the state is the store's, and the markup is the
 * dialog's. A write that names nothing is refused 400 before the backend looks at a row, so a panel that forgot
 * the counter can never write - the counter is read off the STORED row, never re-typed from a literal.
 *
 * THE ONE REFUSAL THAT IS NOT A `Notify`: a refused tag RESTORE. The owner's ruling of 2026-10-28 made a restore
 * refusal a dialog on both other tables, and the tag half follows it rather than inventing a third voice: the
 * sentence goes to `tagsStore.tagRestoreRefusal`, which `BrowseOtherDialogs.vue` hands to the third
 * `RestoreRefusalDialog`. Every other tag refusal stays the `Notify` sentence it was. The eight day/night colour
 * pairs the manager offers are ruled and spelled in `src/features/tags/tagColourPairs.ts`; a raw-colour input is
 * offered nowhere.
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
      /* THE CHIP THIS SCREEN BUILDS CARRIES A COUNTER, and 0 is its honest starting answer - by argument, not by
       * omission: an attach CREATES a link, the link table gives every row a `DEFAULT 0`, and the attach answers the
       * TAG row only - the pair it just wrote is answered by nothing. So 0 is the counter of a link that has just
       * been made and has never been detached. WHAT 0 IS NOT: a proof that this screen's chip and the database's row
       * are the same writing - a link's counter dies with its row, so a pair that was detached and attached again
       * starts at 0 again while the database's row stands higher, and a chip holding a number the screen never read
       * can detach a link it never saw. */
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

      /* THE NUMBER ON THE CHIP IS READ FROM HERE ON, AND IT IS NOT THE ZERO THE BLOCK ABOVE ARGUES FOR. What was
       * measured, both sides of the wire: an attach that REVIVES a marked link -- which is the ruled bring-back,
       * "type the same word again" -- put a chip carrying 0 on screen while the row in the database stood at a higher
       * counter; the next remove named 0, the revision guard refused 409, and the staleness sentence printed. THE
       * GUARD WAS RIGHT AND THE CHIP WAS WRONG, and the re-read named in the block above is what the error costs:
       * one more request per tag typed buys a chip carrying a number this application actually read. So a landed
       * attach re-reads the row's chips and returns the READ chip when the read answered -- the invented 0 is not
       * handed back through the return value. WHAT `loadChipsFor` DOES ON A FAILURE stands unchanged: a chip read
       * that fails draws NO chip for that row and prints the backend's own sentence. WHAT DID NOT CHANGE: the
       * address, the DTO, the guard, the `TagNoteLink` model, and the fact that an attach answers the TAG row and
       * not the link. */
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

  /** THE TAG MANAGER'S OPEN FLAG, read. The FACT lives in the store, as a field of `useTagsStore` and not as a
   *  value of this file; this file is the only writer of it and the only route to it, the same way the filter
   *  name is held by the store and written here. */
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

  /** THE TAG'S OWN NAME, on the tag's own row: `PATCH /tags/{tagId}/name`, reached from the tag manager. The
   *  answer is the row as it now is (name normalised by the backend, both colour faces and the identifier
   *  unchanged) and `applyTagWrite` replaces it in place, so the picker's options, the manager's rows and every
   *  chip already drawn on a note move on one store write.
   *
   *  THE FILTER FOLLOWS THE ROW IT NAMES, which is the half a rename can break quietly: `filterTag` holds a NAME,
   *  and if the tag being renamed IS the tag the notes table is filtered by, a filter left on the old word is a
   *  page of nothing. So the name moves with the row it named. The cost is named rather than hidden: a rename of
   *  the filtered tag costs one notes page re-read by the wiring. */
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

  /** MARK THE TAG INACTIVE, which is this application's soft delete of a tag row and the only tag removal a
   *  screen can ask: `DELETE /tags/{id}` answers the MARKED row and `dropTag` is the screen forgetting it - from
   *  the picker's list, from this manager's rows, and from every chip on a note row, the same ruling the backend
   *  answers server-side. Nothing here deletes a row and nothing here can: the rows are kept, and the bring-back
   *  is typing the same word into the attach again.
   *
   *  THE WORD THE CONTROL CARRIES IS "Delete" and the write behind it is still a MARK (the owner's terminology
   *  ruling: 'inactive' is 'deleted', so the UI word stays the one the notes table and the tree already use for
   *  the same act). The key `tags.manage.markInactive.copy` is UNCHANGED and so is the address it asks;
   *  `TagManageDialog.test.ts` pins the KEY and not the word, which is why a re-word moves no other pin.
   *
   *  THE MARKED ROW GOES INTO THE MARKED LIST WHEN THE TICK IS ON, so a manager with the tick ON does not watch
   *  the row leave one list and land in neither. THE FILTER IS CLEARED WHEN IT IS THE FILTERED TAG, because a
   *  filter on a marked tag is a page of nothing: an inactive tag answers no notes. Same cost as the rename's
   *  follow - the wiring re-asks page 0. */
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

  /** THE MARKED LIST. `GET /tags/inactive`, paged and ordered the way the picker's list is, at the same 200 the
   *  picker asks - because the manager draws one scroll of both lists and a 50-row default would draw a scroll of
   *  one. An empty answer is an honest answer, the same shape `loadTags` gives. A refusal prints the backend's
   *  sentence and leaves the marked list EMPTY rather than half-filled. */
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

  /** BRING ONE MARKED TAG BACK: `PATCH /tags/{id}/restore`, the tag twin of the two restores `useTrashPanel.ts`
   *  asks, on the same revision scheme ("uniform technique", the owner's ruling on this shape). WHAT "uniform"
   *  MEANS IN THE LINES THIS FUNCTION HOLDS: the same guard on the other side of the wire, the same two refusals,
   *  and the same caller behaviour - this file names the counter the marked read handed it, and a refusal changes
   *  NOTHING here, not the marked list, not the picker's list, not a filter.
   *
   *  ITS TWO SUCCESS ANSWERS, told apart because they are two different facts. 200 with the row: the write
   *  happened, the row is active again, `applyTagWrite` puts it back in the picker's list and every chip of every
   *  note that kept its link while the tag was hidden comes back with it. 204 with no body: the tag was ALREADY
   *  active, nothing was written and no counter moved, so nothing is added to the picker's list out of a body that
   *  carried no row - what stops is the marked list showing a row the backend says is not marked. WHY THE REFUSAL
   *  IS NOT A `Notify`: a restore refusal is a DIALOG on this application's ruling, which is why the sentence goes
   *  to `tagsStore.tagRestoreRefusal` and out through the `RestoreRefusalDialog`, and why no other tag write of
   *  this file is treated the same way. */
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
