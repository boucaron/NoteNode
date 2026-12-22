import { computed } from 'vue';
import { Notify } from 'quasar';

import { TagService } from '../../api/endpoints/tagService';
import { featureEnabled } from '../../flags';
import { msg } from '../../i18n/messages';
import { useNotesStore } from '../../stores/notesStore';
import { useTagsStore } from '../../stores/tagsStore';
import type { Tag, TagNoteLink } from '../../models/Tag';

/**
 * P8 line 899 STAGE 2 (2026-11-09): THE TAG PANEL'S ASKING - the requests and the flag read - in one file, the
 * way `useBrowseTreeWiring.ts` is the notes panel's asking and `useTrashPanel.ts` the trash's. The state is
 * `src/stores/tagsStore.ts`'s, the markup `TagPickerBar.vue`'s and `TagManageDialog.vue`'s, and no component
 * holds state beyond what a control must hold to draw (decision D26 rule 2).
 *
 * THE FLAG, READ ONCE HERE: 1 read of `VITE_FEATURE_TAGS` in this file, 0 in `TagPickerBar.vue`,
 * `NotesPanel.vue`, `tagService.ts` and `tagsStore.ts`, and 0 inline environment read here - the counts
 * `flags.test.ts` and `useTagPanel.test.ts` ask. THE DEFAULT IS ON: the key switches a landed feature OFF. OFF
 * renders no picker row and no chip and issues no tag request. `createTag` and `attachToSelectedNote` hold no
 * read of their own - only the picker row reaches them, under `v-if="tagsScreenEnabled"`; a read at every
 * function is `ASK 112` option (B), which the owner did not choose.
 *
 * A REFUSAL IS PRINTED, NOT REWORDED: 400 (blank name, name over 64, half a colour pair) and 409 (5 tags per
 * note, 50 names per account, a name already held) reach these catches in the ApiProblem shape, and their
 * `detail` is printed verbatim - a refusal the screen rewords is a refusal the application disagrees with.
 * `src/api/client.ts`'s interceptor owns 401/403, so `Notify` is asked for the rest only. THE ONE EXCEPTION IS A
 * REFUSED RESTORE (2026-10-28, the tags at `P8` STAGE C 2026-11-10): its sentence goes to
 * `tagsStore.tagRestoreRefusal`, which `BrowseOtherDialogs.vue` mounts in `RestoreRefusalDialog`.
 *
 * EVERY WRITE NAMES A COUNTER OFF THE STORED ROW (`Tag.revision`; `TagNoteLink.revision` for a chip detach), the
 * two creates name none, and a body naming no counter is refused 400 before a row is looked at. The eight
 * day/night colour pairs are spelled in `tagColourPairs.ts`; no raw-colour input exists.
 */

/** A refusal's sentence, read out of a caught answer without naming the request library: `detail` is where this
 *  backend puts the refusing site's own words (`features/trash/useTrashPanel.ts`'s `readRefusalDetail` is it). */
export function readTagRefusalDetail(error: unknown): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (!data || typeof data !== 'object') {
    return '';
  }

  const detail = (data as { detail?: unknown }).detail;
  return typeof detail === 'string' ? detail : '';
}

export interface TagPanelDeps {
  /** The one tag model, handed in rather than reached so a test can hand this file a store of its own. */
  tagsStore: ReturnType<typeof useTagsStore>;
  /** Read for ONE name and nothing else: `selected`, the row an attach writes. This file never selects, clears or
   *  re-declares a pick - `src/stores/notesStore.ts` owns it. */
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

  /** The picker's options, in the order the backend answered them. `label` is the stored word: a tag name is USER
   *  data and is never translated, in any of the nine locales (docs/P8-PLAN.md section 40). */
  const tagOptions = computed(() => tagsStore.tags.map((tag) => ({ label: tag.name, value: tag.name, id: tag.id })));

  const filterTag = computed<string | null>(() => tagsStore.filterTag);

  // A refusal prints the backend's own sentence. `tags.refusal.copy` is asked ONLY when the arrival carried no
  // `detail` at all.
  const showRefusal = (error: unknown) => {
    const sentence = readTagRefusalDetail(error);
    Notify.create({
      type: 'negative',
      message: sentence === '' ? msg('tags.refusal.copy') : sentence,
      timeout: 6000,
    });
  };

  /** THE PICKER'S LIST, page 0 at 200 rather than the 50 a page default gives: a picker selects over the account's
   *  whole tag list and the 50-name cap means 200 covers every name an account may hold. An empty answer is an
   *  honest answer. */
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
      // A chip read that fails draws NO chip for those ids: a row that might carry tags and is not known to
      // carries none on screen, and the backend's own sentence says what happened.
      tagsStore.applyChips([], noteIds);
      showRefusal(error);
    }
  };

  /** FILTER the notes table by a name, or clear it. The wiring (`useBrowseTreeWiring.ts`) reads `filterTag` and changes
   *  which address it asks; this file only writes the name. */
  const setFilter = (name: string | null) => {
    tagsStore.setFilterTag(name);
  };

  /** TYPE A NAME AND IT EXISTS, no note involved: the picker's half of open creation. The answer is the row the
   *  name means (created, revived, or already there), and only a NEW row moves the store's count: a write replaces
   *  a row the store already holds instead of adding a second one. */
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

  /** PUT A NAME ON THE NOTE THE TABLE IS PICKING: `{"name": ...}` on `POST /tags/notes/{noteId}` - the word rather
   *  than a tag id, because open creation knows a word before it knows a row. A refusal writes nothing, so a cap
   *  refusal adds no chip and no tag row; with no picked row nothing is written, in the words the control says. */
  const attachToSelectedNote = async (name: string): Promise<TagNoteLink | null> => {
    const noteId = selectedNoteId.value;
    if (noteId === null) {
      Notify.create({ type: 'warning', message: msg('tags.attach.noSelection.copy'), timeout: 5000 });
      return null;
    }

    try {
      const tag = await TagService.addTagToNote(noteId, name);
      /* THE CHIP BUILT HERE STARTS AT `revision: 0`: an attach CREATES a link, `p8_33` stamped every
       * `public.note_tag` row `DEFAULT 0`, and the attach answers the TAG row only - the pair it just wrote is
       * answered by nothing. 0 is the honest STARTING answer, not a number this screen read: a link's counter dies
       * with its row. */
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

      /* THE READ CHIP IS WHAT THIS RETURNS (2026-11-10, docs/P8-PLAN.md section 78): an attach that REVIVES a
       * marked link - the ruled bring-back, "type the same word again" - leaves that row above 0, so the chip above
       * named a counter the screen never read, the next remove named it, and the revision guard refused 409. THE
       * GUARD WAS RIGHT AND THE CHIP WAS WRONG. One extra chip read per typed tag buys a chip carrying a number this
       * application actually read; the invented link stays the fallback when that read answers nothing (a read that
       * fails draws NO chip for the row and prints the backend's sentence). */
      await loadChipsFor([noteId]);

      const readChip = tagsStore.chipsFor(noteId).find((chip) => chip.tagId === tag.id);

      return readChip ?? link;
    } catch (error) {
      showRefusal(error);
      return null;
    }
  };

  /** TAKE A NAME OFF ONE ROW: the tag row stays (soft delete only; another note may carry it), the chip leaves, and
   *  the 204's empty body means the store is written from what this call already knows. THE COUNTER IS THE CHIP'S
   *  OWN, `TagNoteLink.revision` (2026-11-10 `P8` STAGE C), not the tag row's: a tag row is shared by every note
   *  of its owner and removing one link moves none of it. A link that moved since the table drew it is refused 409
   *  with the backend's own sentence and the chip STAYS - the screen does not forget a chip it can no longer
   *  prove, and the next re-read of the row replaces it. */
  const detachFromNote = async (noteId: string, tagId: string, name: string, revision: number) => {
    try {
      await TagService.removeTagFromNote(noteId, name, revision);
      tagsStore.dropChip(noteId, tagId);
    } catch (error) {
      showRefusal(error);
    }
  };

  /** THE TAG MANAGER'S OPEN FLAG, read. The FACT lives in `useTagsStore`, not as a value of this file, and this
   *  file is its only writer and the only route to it: 2 writes, 1 store read, counted in `TagManageDialog.test.ts`
   *  and `useTagPanel.test.ts`. */
  const tagManagerOpen = computed<boolean>(() => tagsStore.manageOpen);

  /** OPEN THE MANAGER, guarded by the same flag that keeps the picker row off the screen: a surface the flag has
   *  switched off cannot be opened from a control that is not rendered. */
  const openTagManager = () => {
    if (!tagsScreenEnabled) {
      return;
    }

    tagsStore.setManageOpen(true);
  };

  /** CLOSE IT, not flag-guarded on purpose: a close is always legal, including for a flag state that changed while
   *  the dialog was up, and refusing it would leave a boolean the screen has already left. */
  const closeTagManager = () => {
    tagsStore.setManageOpen(false);
  };

  /** THE COUNTER OF A ROW THIS SCREEN HOLDS, asked of BOTH lists (2026-11-10 `P8` STAGE C, docs/P8-PLAN.md section
   *  63): a manager with the tick ON holds a marked row the picker's list dropped, and a marked row carries its own
   *  counter out of `GET /tags/inactive`. WHY A NULL IS AN ANSWER AND NOT A 0: every guarded write here refuses a
   *  body naming no counter (400), and a 0 for a row this screen cannot see is a number this file never read - what
   *  `src/api/revisionAdoption.ts` exists to keep out of the client. A write whose row is not held asks for NOTHING
   *  (4 call sites, pinned as a count in `useTagPanel.test.ts`). */
  const counterOf = (tagId: string): number | null => {
    const live = tagsStore.tags.find((row) => row.id === tagId);
    if (live) {
      return live.revision;
    }

    const marked = tagsStore.inactiveTags.find((row) => row.id === tagId);
    return marked ? marked.revision : null;
  };

  /** THE TAG'S OWN NAME, on the tag's own row: `PATCH /tags/{tagId}/name`, from the tag manager. The answer is the
   *  row as it now is (name normalised by the backend, both colour faces and the identifier unchanged) and the
   *  store write replaces it in place, so the picker's options, the manager's rows and every chip already drawn on a
   *  note move on one write. THE FILTER FOLLOWS THE ROW IT NAMES: `filterTag` holds a NAME, and a rename of the
   *  filtered tag leaves a filter on the old word, which is a page of nothing - so the name moves with the row, and
   *  the wiring re-reads one notes page. */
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

  /** THE PAIR, asked as the pair: `PATCH /tags/{tagId}/colour`, one body carrying both faces or neither, which is
   *  the shape `p8_30`'s `ck_tag_colour_pair_is_whole` and `TagService`'s own `requireColourPair` both insist on. A
   *  CLEAR is the same call with two nulls - "no colour chosen" is section 40's ruled state, and the plain outlined
   *  chip is what the chip rules then paint. The dialog hands two nulls or one of its eight pairs: no half pair
   *  leaves this file. */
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

  /** MARK THE TAG INACTIVE: this application's soft delete of a tag row and the only tag removal a screen can ask.
   *  `DELETE /tags/{id}` answers the MARKED row and the store forgets it from the picker's list, this manager's rows
   *  and every chip on a note row - the ruling the backend answers server-side. Nothing here deletes a row and
   *  nothing here can: the bring-back is typing the same word into the attach again.
   *
   *  THE CONTROL SAYS "Delete" and the write behind it is still a MARK (the owner's terminology ruling,
   *  2026-11-10: 'inactive' is 'deleted', so the UI word stays the one the notes table and the tree already use).
   *  The key `tags.manage.markInactive.copy` and its address are UNCHANGED, and `TagManageDialog.test.ts` pins the
   *  KEY and not the word, which is why a re-word moves no other pin. The marked row joins the marked list only
   *  while the tick is ON, and THE FILTER IS CLEARED when the marked tag is the filtered one - a filter on a marked
   *  tag is a page of nothing, an inactive tag answering no notes - costing the same re-read the rename's follow
   *  costs. */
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

  /** THE MARKED LIST: `GET /tags/inactive`, paged and ordered like the picker's list at the same 200, because the
   *  manager draws one scroll of both lists and a 50-row default draws a scroll of one. A refusal leaves the marked
   *  list EMPTY rather than half-filled. */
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

  /** THE TICK ITSELF: one boolean into the store (the store owns it). ON asks the marked read at the picker's own
   *  200; OFF drops the marked list and asks NOTHING - no address, no page, no guess about which rows are marked. */
  const setShowDeletedTags = (show: boolean): void => {
    tagsStore.setShowDeletedTags(show);

    if (show) {
      void loadInactiveTags();
    }
  };

  /** BRING ONE MARKED TAG BACK: `PATCH /tags/{id}/restore`, the tag twin of the two restores `useTrashPanel.ts`
   *  asks, on the same revision scheme ("uniform technique", the owner's ruling of 2026-11-10). It names the counter
   *  the marked read handed it, and a refusal changes NOTHING: not the marked list, not the picker's list, not a
   *  filter.
   *
   *  ITS TWO SUCCESS ANSWERS ARE TWO DIFFERENT FACTS. 200 with the row: the write happened, the row is active
   *  again, the store puts it back in the picker's list, and every chip of a note that kept its link while the tag
   *  was hidden comes back with it. 204 with no body: the tag was ALREADY active, nothing was written and no
   *  counter moved, so no row is added out of a body carrying none - what stops is the marked list showing a row
   *  the backend says is not marked. WHY THE REFUSAL IS NOT A `Notify`: a restore refusal is a DIALOG on this
   *  application's ruling, so its sentence goes to `tagsStore.tagRestoreRefusal` and out through
   *  `RestoreRefusalDialog`; no other tag write here is treated the same way. */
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
