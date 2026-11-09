import { defineStore } from 'pinia';

import type { Tag, TagNoteLink } from '../models/Tag';

/**
 * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): THE ONE OWNER of what the screen knows about tags
 * - the caller's own tag list, the chips of the note rows it is holding, and the tag the notes table is currently
 * filtered by. Three names, one writer each, the same rule `src/stores/trashStore.ts` and `src/stores/notesStore.ts`
 * are built on (decision D26 rule 2: a panel reads an owner, it never re-declares a name one of them already owns).
 *
 * WHAT THIS STORE DELIBERATELY DOES NOT DO, because the split this application already chose says a store owns state
 * and a feature file owns asking: it issues NO request. `src/features/tags/useTagPanel.ts` asks `TagService` and hands
 * the answers here, the way `src/features/browse/useBrowseTreeWiring.ts` asks `NoteService` and hands the notes to
 * `notesStore`. That is also why no action here is async.
 *
 * WHY THE CHIPS ARE A MAP KEYED BY NOTE ID and not a field on the note row: `backend/.../controller/NoteController`
 * answers whole `Note` rows and `models/Note.ts` carries no tags, and putting tags there would mean changing the shape of
 * every note read of this application for one feature. The map is the narrow version of the same fact - `GET
 * /tags/ofNotes` answers a flat row per link, and this store groups it. It is a CACHE of one thing only, the chips of
 * rows a page is holding; it is not a second owner of the rows themselves, and a row leaving the table takes its chips
 * with it the next time `applyChips` is asked for a list that no longer names it.
 *
 * WHY `filterTag` LIVES HERE and not beside the picker control: the filter changes what the NOTES TABLE asks for, and the
 * file that owns the notes request (`useBrowseTreeWiring.ts`) reads it from this owner rather than from a component's
 * private ref. One name, one owner, two readers - the picker writes it, the wiring reads it.
 *
 * WHY NO `active` HALF OF THE TAG LIST IS KEPT: `TagRepository#findActiveTagsOfCaller` answers ACTIVE rows only, so
 * `tags` is the picker's list and nothing else. A tag that was just marked inactive is REMOVED from this list by
 * `dropTag`, which is the screen's half of the ruling that a marked tag hides from the picker and from filtering - and
 * the bring-back ruling (typing the same name again revives the row) reaches it through `applyTagWrite`, because the
 * backend answers the revived row.
 */
export interface TagsState {
  /** The caller's ACTIVE tags, last answer wins. The picker draws this; the cap sentences name it. */
  tags: Tag[];
  /** How many active tag names this account has, out of the page's own `totalElements` - the number the 50-name cap reads. */
  tagTotal: number;
  /** The chips of the note rows the table is holding, keyed by note id. A note with no tags has NO key, which is the
   *  same answer as an empty array for every reader of it - `chipsFor` answers `[]` either way. */
  chipsByNoteId: Record<string, TagNoteLink[]>;
  /** The tag name the notes table is filtered by, or null for "show this folder's notes". AS TYPED is not stored: the
   *  writer normalises through the backend's answer, and the wiring asks `GET /tags/notes?tag=` with this value. */
  filterTag: string | null;
  /** ADDED 2026-11-09 (`P8` working session 35, the owner's word "ok implement it"): whether the tag manager is open.
   *  A boolean lives HERE and not in `src/components/TagManageDialog.vue` for the reason `PropertiesDialog.vue` writes
   *  about its own visibility: a store-held flag beside a component-held flag is two names for one fact, and the open
   *  button lives in a different component (`src/components/TagPickerBar.vue`) from the dialog it opens. `useTagPanel.ts`
   *  is the only writer; `TagManageDialog.vue` reads it and asks the panel to clear it. */
  manageOpen: boolean;
}

export const useTagsStore = defineStore('tags', {
  state: (): TagsState => ({
    tags: [],
    tagTotal: 0,
    chipsByNoteId: {},
    filterTag: null,
    manageOpen: false,
  }),

  getters: {
    /** The chips of ONE row, `[]` for a row this store was never asked about. A getter and not a state name, so no
     *  second copy of a chip list can exist beside the map. */
    chipsFor(state: TagsState) {
      return (noteId: string | null | undefined): TagNoteLink[] =>
        (noteId ? state.chipsByNoteId[noteId] : undefined) ?? [];
    },

    /** Is this name already among the picker's tags? Asked of the STORED spelling, which is what `TagService` answers
     *  after its one normalisation - so a caller typing `urgent` and a tag stored `URGENT` meet at the tag row. */
    holdsTag(state: TagsState) {
      return (name: string | null): boolean => Boolean(name) && state.tags.some((tag) => tag.name === name);
    },
  },

  actions: {
    /** One writer for the picker's list. The `total` travels with it because the picker's own honesty about a cap needs
     *  the number the page carried, not the length of the page. */
    applyTags(tags: Tag[], total = tags.length) {
      this.tags = tags;
      this.tagTotal = total;
    },

    /** THE CHIP WRITE, and the half worth reading: the ids named are the ids REPLACED. A row that now carries no tag gets
     *  an empty array (so a stale chip cannot survive its own detach), and a row this read never named keeps whatever it
     *  had - which is the cost of a per-page read and is named here rather than left to surprise a later hand. */
    applyChips(links: TagNoteLink[], forNoteIds: string[]) {
      const grouped: Record<string, TagNoteLink[]> = {};
      for (const link of links) {
        const bucket = grouped[link.noteId];
        if (bucket) {
          bucket.push(link);
        } else {
          grouped[link.noteId] = [link];
        }
      }

      for (const noteId of forNoteIds) {
        this.chipsByNoteId[noteId] = grouped[noteId] ?? [];
      }
    },

    /** An attach that the backend answered as a LINK: the chip joins its row without waiting for the next page load. A
     *  cap refusal never reaches here - the write threw, and a refusal that wrote nothing adds no chip. */
    addChip(link: TagNoteLink) {
      const bucket = this.chipsByNoteId[link.noteId];
      if (bucket) {
        if (!bucket.some((held) => held.tagId === link.tagId)) {
          bucket.push(link);
        }
        return;
      }

      this.chipsByNoteId[link.noteId] = [link];
    },

    /** A detach removes ONE chip and nothing else. The tag row itself stays in `tags` - the ruling is soft delete only,
     *  and another note may still carry it. */
    dropChip(noteId: string, tagId: string) {
      const bucket = this.chipsByNoteId[noteId];
      if (!bucket) {
        return;
      }

      this.chipsByNoteId[noteId] = bucket.filter((held) => held.tagId !== tagId);
    },

    /** A write that answered a tag row replaces that row, wherever it came from: a rename answers the renamed row, a
     *  recolour answers the recoloured pair, and the bring-back of a marked name answers the revived row - which is how
     *  a tag the picker had dropped comes back into it. */
    applyTagWrite(tag: Tag) {
      const index = this.tags.findIndex((held) => held.id === tag.id);
      if (index >= 0) {
        this.tags[index] = tag;
        return;
      }

      this.tags = [tag, ...this.tags];
      this.tagTotal = this.tagTotal + 1;
    },

    /** THE MARKED TAG LEAVES THE PICKER, the screen's half of the ruling that a marked tag hides from the picker and from
     *  filtering. The row is not deleted anywhere: `DELETE /tags/{id}` marked it and answered it, and this is the list
     *  forgetting it. `tagTotal` follows, because the 50-name cap counts ACTIVE rows. */
    dropTag(tagId: string) {
      const before = this.tags.length;
      this.tags = this.tags.filter((held) => held.id !== tagId);
      if (this.tags.length !== before) {
        this.tagTotal = Math.max(0, this.tagTotal - 1);
      }

      // A marked tag draws no chip either, so every row carrying it loses that chip. This is the same ruling the backend's
      // `findActiveTagsOfCallerWithIds` answers on the server side; here it is the chip that is already on screen. The
      // `bucket` idiom is the one `addChip` and `dropChip` above use: `chipsByNoteId` is a `Record` and TypeScript 7's
      // `noUncheckedIndexedAccess` refuses an index read as possibly undefined -- `Object.keys` names only keys that ARE
      // there, so the guard is the type's request, not a second account of the chip rule.
      for (const noteId of Object.keys(this.chipsByNoteId)) {
        const bucket = this.chipsByNoteId[noteId];
        if (!bucket) {
          continue;
        }

        const kept = bucket.filter((held) => held.tagId !== tagId);
        if (kept.length !== bucket.length) {
          this.chipsByNoteId[noteId] = kept;
        }
      }
    },

    /** THE FILTER, written here so the notes table's owner can read it. `null` is not "no filter selected yet", it is
     *  "the folder's own notes", and the wiring treats the two as the same ask. */
    setFilterTag(name: string | null) {
      this.filterTag = name === null || name === '' ? null : name;
    },

    /** THE TAG MANAGER'S OPEN FLAG, 2026-11-09 (the owner's word "ok implement it"). State only, as every action here is:
     *  no request, no async, no URL. The dialog this flag draws issues the writes; this flag only says the dialog is up,
     *  and `TagManageDialog.test.ts` pins that the panel is the file that calls it and this store is the file that holds
     *  it. */
    setManageOpen(open: boolean) {
      this.manageOpen = open;
    },
  },
});
