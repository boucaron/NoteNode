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
      const link: TagNoteLink = {
        noteId,
        tagId: tag.id,
        name: tag.name,
        colorDay: tag.colorDay,
        colorNight: tag.colorNight,
      };

      tagsStore.applyTagWrite(tag);
      tagsStore.addChip(link);
      return link;
    } catch (error) {
      showRefusal(error);
      return null;
    }
  };

  /** TAKE A NAME OFF ONE ROW. The tag row stays (soft delete only, and another note may carry it); the chip leaves. A
   *  204 answers nothing, so the store is written from what this call already knows rather than from a body. */
  const detachFromNote = async (noteId: string, tagId: string, name: string) => {
    try {
      await TagService.removeTagFromNote(noteId, name);
      tagsStore.dropChip(noteId, tagId);
    } catch (error) {
      showRefusal(error);
    }
  };

  return {
    tagsScreenEnabled,
    tagOptions,
    filterTag,
    selectedNoteId,
    loadTags,
    loadChipsFor,
    setFilter,
    createTag,
    attachToSelectedNote,
    detachFromNote,
  };
}
