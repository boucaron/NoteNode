import { defineStore } from 'pinia';

import type { Tag, TagNoteLink } from '../models/Tag';

/**
 * THE ONE OWNER of what the screen knows about tags: the caller's tag list, the chips of the note rows the table holds,
 * and the tag the notes table is filtered by. Three names, one writer each (decision D26 rule 2, the rule `trashStore`
 * and `notesStore` are built on too).
 *
 * Stores own no requests, so no action here is async: `src/features/tags/useTagPanel.ts` asks `TagService` and hands the
 * answers here, as `useBrowseTreeWiring.ts` does for `notesStore`.
 *
 * THE CHIPS ARE A MAP KEYED BY NOTE ID, not a field on the note row: `models/Note.ts` carries no tags, and widening it
 * for one feature would change the shape of every note read. `GET /tags/ofNotes` answers a flat row per link, this store
 * groups it, and the map caches only the chips of the rows a page holds. A chip is a COPY of the tag's name and colours
 * as its own read answered them - that is why `applyTagWrite` repaints held chips: `src/components/NotesPanel.vue`
 * paints from the copy (`chipColourVars`) and only a notes page load re-reads them.
 *
 * `filterTag` lives here because it changes what the NOTES TABLE asks for, and the file that owns that ask
 * (`useBrowseTreeWiring.ts`) reads it from this owner rather than a component's private ref: one name, one owner, two
 * readers.
 *
 * No inactive half of the tag list is kept: `TagRepository#findActiveTagsOfCaller` answers ACTIVE rows only, `dropTag`
 * is the screen's half of "a marked tag hides from the picker and from filtering", `applyTagWrite` the bring-back half.
 *
 * THE MARKED LIST IS A SECOND LIST, NOT A PREDICATE ON THE FIRST (`P8` STAGE C, docs/P8-PLAN.md section 63): the two
 * lists come from `GET /tags` and `GET /tags/inactive`, each read filtering its own half, so no page can be filtered
 * locally into the other without pretending a page is the whole account. The tick is therefore a control state, and the
 * list exists for the Restore button, whose guarded write names a counter only the marked read answers.
 *
 * `tagRestoreRefusal` is the third name of its kind, after `trashStore`'s `noteRestoreRefusal` and
 * `folderRestoreRefusal`: a restore refusal is a dialog, not a caption line (docs/P5-PLAN.md item 27), holding the
 * backend's sentence verbatim, written by `useTagPanel.ts` and read by `RestoreRefusalDialog` alone.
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
  /** Whether the tag manager is open. The boolean lives HERE and not in `src/components/TagManageDialog.vue`: the open
   *  button sits in another component, and a store-held flag beside a component-held flag is two names for one fact. */
  manageOpen: boolean;
  /** The tick's own state (`P8` STAGE C), the ONLY thing the checkbox writes: not a filter, not a request, not a query
   *  predicate (see the header). `useTagPanel.ts` is the only writer, and asking for the marked list is its act. */
  showDeletedTags: boolean;
  /** This caller's MARKED tags, last answer wins, in `TagRepository#findInactiveTagsOfCaller`'s order (`createDate
   *  DESC, id`). Empty until the tick is on and the marked read has answered; never filled by guesswork. */
  inactiveTags: Tag[];
  /** The sentence a refused tag restore answered, or '' for none. The third name of this shape, the same reading rule
   *  as the other two: the backend's words verbatim, nothing rewritten. */
  tagRestoreRefusal: string;
}

export const useTagsStore = defineStore('tags', {
  state: (): TagsState => ({
    tags: [],
    tagTotal: 0,
    chipsByNoteId: {},
    filterTag: null,
    manageOpen: false,
    showDeletedTags: false,
    inactiveTags: [],
    tagRestoreRefusal: '',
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

    /** THE CHIP WRITE: the ids named are the ids REPLACED. A row that now carries no tag gets an empty array, so a
     *  stale chip cannot survive its own detach; a row this read never named keeps what it had, the named cost of a
     *  per-page read. */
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
     *  recolour answers the recoloured pair, and the revival of a marked name answers the revived row - which is how a
     *  tag the picker had dropped comes back into it (docs/P8-PLAN.md section 69).
     *
     *  THE CHIP HALF, because the chips have one owner: the write that changes what a tag IS is the write that changes
     *  what its chips LOOK like. THREE FIELDS MOVE, ONE DOES NOT - `revision` stays the number the chip read out of
     *  `GET /tags/ofNotes`, since a tag row's counter and a link's counter are different numbers, the guarded detach
     *  names the second one, and stamping the tag's counter onto a chip would make the next detach refuse a link that
     *  had not moved. A new row cannot already hold chips, and the loop runs the same way for both branches so the rule
     *  cannot drift on one of them. Writes from another window or tab wait for the next chip read, as a link that moved
     *  under a chip is answered by the 409 and not here. */
    applyTagWrite(tag: Tag) {
      for (const noteId of Object.keys(this.chipsByNoteId)) {
        const bucket = this.chipsByNoteId[noteId];
        if (!bucket || !bucket.some((held) => held.tagId === tag.id)) {
          continue;
        }

        // A NEW array of NEW chip objects, the shape `dropTag`'s `filter` hands back: the map keeps its key, the chips
        // this write is not about keep their own objects, and Pinia sees one assignment rather than a field-by-field
        // edit of an object a row may still hold a reference to.
        this.chipsByNoteId[noteId] = bucket.map((held) =>
          held.tagId === tag.id
            ? { ...held, name: tag.name, colorDay: tag.colorDay, colorNight: tag.colorNight }
            : held,
        );
      }

      const index = this.tags.findIndex((held) => held.id === tag.id);
      if (index >= 0) {
        this.tags[index] = tag;
        return;
      }

      this.tags = [tag, ...this.tags];
      this.tagTotal = this.tagTotal + 1;
    },

    /** THE MARKED TAG LEAVES THE PICKER. The row is not deleted anywhere: `DELETE /tags/{id}` marked it and answered
     *  it, and this is the list forgetting it. `tagTotal` follows, because the 50-name cap counts ACTIVE rows. */
    dropTag(tagId: string) {
      const before = this.tags.length;
      this.tags = this.tags.filter((held) => held.id !== tagId);
      if (this.tags.length !== before) {
        this.tagTotal = Math.max(0, this.tagTotal - 1);
      }

      // A marked tag draws no chip either, the ruling `findActiveTagsOfCallerWithIds` answers server side. The
      // `Object.keys` / `bucket` idiom is `noUncheckedIndexedAccess` asking for a guard on a `Record` read.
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

    /** THE TAG MANAGER'S OPEN FLAG. State only, as every action here is: no request, no async, no URL - the dialog this
     *  flag draws issues the writes, the flag only says it is up. */
    setManageOpen(open: boolean) {
      this.manageOpen = open;
    },

    /** THE TICK (`P8` STAGE C): it writes the tick and nothing else, and off drops the marked list the screen stopped
     *  drawing. That list is filled by `applyInactiveTags`, which only `useTagPanel.ts` calls after its own read. */
    setShowDeletedTags(show: boolean) {
      this.showDeletedTags = show;
      if (!show) {
        this.inactiveTags = [];
      }
    },

    /** THE MARKED LIST, last answer wins - the twin of `applyTags` for the other address, with no total of its own: the
     *  50-name cap counts ACTIVE rows only, and a restore moves it through `applyTagWrite`. */
    applyInactiveTags(tags: Tag[]) {
      this.inactiveTags = tags;
    },

    /** A tag this screen just MARKED joins the marked list it can now be seen in, only while the tick is on: `dropTag`
     *  takes it out of the picker's list, so without this half it would appear in neither. A refusal never reaches here. */
    addInactiveTag(tag: Tag) {
      if (!this.showDeletedTags) {
        return;
      }

      if (!this.inactiveTags.some((held) => held.id === tag.id)) {
        this.inactiveTags = [tag, ...this.inactiveTags];
      }
    },

    /** A tag this screen just RESTORED leaves the marked list: `applyTagWrite` puts it back in the picker's list and its
     *  chips come back with it, because a marked tag draws no chip and an active one does. */
    dropInactiveTag(tagId: string) {
      this.inactiveTags = this.inactiveTags.filter((held) => held.id !== tagId);
    },

    /** THE REFUSAL SENTENCE of a tag restore, written by `useTagPanel.ts` alone and read by the `RestoreRefusalDialog`
     *  mounted in `BrowseOtherDialogs.vue`. An empty string closes the dialog, the same answer the two names in
     *  `trashStore.ts` give their dialogs. */
    setTagRestoreRefusal(sentence: string) {
      this.tagRestoreRefusal = sentence;
    },
  },
});
