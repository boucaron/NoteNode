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
 *
 * THE MARKED LIST ARRIVES BESIDE THAT, AND IT IS A SECOND LIST AND NOT A FILTER OF THE FIRST (2026-11-10, `P8` STAGE C,
 * docs/P8-PLAN.md section 63; the owner's ask, verbatim: "I want to see only the active tags and have a checkbox to
 * hide/show the 'deleted' ones", and his word on the wording, verbatim: "Let's use the same terminology 'inactive' is
 * 'deleted' so we don't change it"). WHY A NAME AND A LIST AND NOT ONE LIST WITH A PREDICATE ON IT: the two lists come
 * from two addresses (`GET /tags` and `GET /tags/inactive`) and a marked tag is ANSWERED BY NEITHER OF THE READ THAT THE
 * OTHER ONE IS - `findActiveTagsOfCaller` filters `t.active = TRUE` and `findInactiveTagsOfCaller` filters `active =
 * FALSE`, so no page of either one can be filtered locally into the other without pretending a page is the whole account.
 * `showDeletedTags` is therefore a control state and not a query predicate: it decides whether the manager draws a
 * second list, and the list itself is only ever filled by its own read.
 *
 * WHAT THE MARKED LIST IS FOR, in one sentence, because a list with no purpose is a list that drifts: it is what the
 * Restore button needs. A restore is a GUARDED write, and a guarded write names the counter the row carries - which only
 * the marked read answers. A `Tag` in `inactiveTags` is the same model as a `Tag` in `tags`, carrying its own counter.
 *
 * `tagRestoreRefusal` is the third name of its kind in this application, after `trashStore`'s `noteRestoreRefusal` and
 * `folderRestoreRefusal`: a restore REFUSAL is a dialog and not a caption line, which is the owner's word of 2026-10-28
 * (docs/P5-PLAN.md section 0 item 27, "I want a dialog with the message") and the reason `RestoreRefusalDialog` is mounted
 * in `BrowseOtherDialogs.vue` instead of under a panel. It holds the backend's sentence verbatim, is written by
 * `useTagPanel.ts` alone, and is read by that dialog alone.
 *
 * THE CHIP HALF OF A TAG-ROW WRITE, ADDED 2026-11-10 ON THE OWNER'S WORD, VERBATIM: "Do A", on the bug he reported in his
 * own words, verbatim: "when the user change the colors of a given tag, it does not update the ui for the notes" (docs/
 * P8-PLAN.md section 69's open list). WHY THE MANAGER MOVED AND THE CHIPS DID NOT, in one sentence: a CHIP IS A COPY -
 * `models/Tag.ts` gives `TagNoteLink` its own `name`, `colorDay` and `colorNight`, filled by `GET /tags/ofNotes` (or by the
 * attach answer), and `applyTagWrite` wrote `tags` and stopped, so a recolour or a rename reached the picker's options and
 * the manager's rows while every chip already drawn on a note row went on wearing the pair and the word its own read had
 * carried. `src/components/NotesPanel.vue` paints from the CHIP (`chipColourVars`, `--tag-day` / `--tag-night`) and never
 * looks a tag row up, and the only thing that re-reads chips is a notes page load (`src/features/browse/
 * useBrowseTreeWiring.ts` -> `loadChipsFor`), which is why the screen looked right again after a folder re-pick and wrong
 * right after the colour click. WHAT THIS STORE DOES NOW is what `dropTag` already did for a mark: the action that lands a
 * tag row also re-paints every held chip of that tag, with the same `Object.keys` / `bucket` idiom `addChip`, `dropChip`
 * and `dropTag` use. WHAT IT DOES NOT TOUCH IS A CHIP'S `revision`, and that is a rule and not an oversight: a rename or a
 * recolour writes the TAG row and moves no link's counter - `TagService#recolourTag` and `TagRepository`'s four guarded
 * writes say so at the backend, and `TagNoteLink`'s own comment above says it here - and the guarded detach a chip can ask
 * depends on those two numbers staying apart. WHAT THIS FIX DOES NOT CLAIM is named too: it makes this screen consistent
 * with the writes THIS screen made. A change made in another window, another device or another tab is still answered only
 * by the next chip read, exactly as a link that moved under a chip is answered by the 409 and not by the store.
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
  /** ADDED 2026-11-10 (`P8` STAGE C, the owner's ask of 2026-11-10 quoted in this file's header): the tick's own state,
   *  and the ONLY thing the checkbox writes. It is not a filter, not a request and not a query predicate - see the header
   *  paragraph above. `TagManageDialog.vue` reads it; `useTagPanel.ts` is the only writer, and asking for the marked list
   *  is the panel's act and not this store's (no owner of state here issues a request, the rule every store of this app
   *  follows). */
  showDeletedTags: boolean;
  /** ADDED 2026-11-10: this caller's MARKED tags, last answer wins, in the order `TagRepository#
   *  findInactiveTagsOfCaller` spells (the picker's own `createDate DESC, id`). Empty until the tick is on and the read
   *  has answered; a tag whose marked read was never asked is not hidden by guesswork. */
  inactiveTags: Tag[];
  /** ADDED 2026-11-10: the sentence a refused tag restore answered, or '' for none. The third name of this shape in this
   *  application and the same reading rule as the other two: the backend's words, verbatim, and nothing rewritten. */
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
     *  a tag the picker had dropped comes back into it.
     *
     *  THE CHIP HALF JOINED IT 2026-11-10 (the owner's word, verbatim: "Do A"; the bug he reported, verbatim: "when the
     *  user change the colors of a given tag, it does not update the ui for the notes"), and the reason it belongs HERE
     *  and not in a component is this file's own rule: the chips have one owner, so the write that changed what a tag IS
     *  is the write that must change what a chip of that tag LOOKS like. `NotesPanel.vue` paints from the chip's copy of
     *  `name` / `colorDay` / `colorNight`, so replacing only the row left the notes table drawing a pair and a word the
     *  backend had already stopped answering. THREE FIELDS MOVE, ONE FIELD DOES NOT: `name`, `colorDay` and
     *  `colorNight` follow the row; `revision` stays the number the CHIP read out of `GET /tags/ofNotes`, because a tag
     *  row's counter and a link's counter are two different numbers and the guarded detach names the second one -
     *  stamping the tag's new counter onto a chip would make the next detach refuse a link that had not moved. A NEW row
     *  cannot hold chips of its own (a tag this screen never held cannot already be on a row this screen holds chips
     *  for), and the loop is run the same way for both branches anyway, because a rule written for one shape is a rule
     *  that drifts on the other. */
    applyTagWrite(tag: Tag) {
      for (const noteId of Object.keys(this.chipsByNoteId)) {
        const bucket = this.chipsByNoteId[noteId];
        if (!bucket || !bucket.some((held) => held.tagId === tag.id)) {
          continue;
        }

        // A NEW array of NEW chip objects, the same shape `dropTag`'s `filter` hands back: the map keeps its key, the
        // chips the write is not about keep their own objects, and Pinia sees one assignment instead of a field-by-field
        // edit of an object a row may still be holding a reference to.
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

    /** THE TICK, 2026-11-10 (`P8` STAGE C, the owner's ask "a checkbox to hide/show the 'deleted' ones"). It writes the
     *  tick and nothing else: the marked list is filled by `applyInactiveTags`, which only `useTagPanel.ts` calls after
     *  its own read, and turning the tick off drops the list the screen has stopped drawing. */
    setShowDeletedTags(show: boolean) {
      this.showDeletedTags = show;
      if (!show) {
        this.inactiveTags = [];
      }
    },

    /** THE MARKED LIST, last answer wins - the twin of `applyTags`, for the other address and with its own total left
     *  where it belongs. WHY NO TOTAL FIELD TRAVELS WITH IT: the 50-name cap counts ACTIVE rows only, so the marked page's
     *  `totalElements` answers "how many deleted names" and nothing the screen rules on. A restore can put a row BACK
     *  into `tags`, so the cap can move; `applyTagWrite` is where it moves and not here. */
    applyInactiveTags(tags: Tag[]) {
      this.inactiveTags = tags;
    },

    /** A tag this screen just MARKED joins the marked list it can now be seen in, and only if the tick is on. WHY THE
     *  ANSWERED ROW IS NOT ENOUGH ON ITS OWN: `DELETE /tags/{id}` answers the marked row and `dropTag` takes it out of
     *  the picker's list; without this half, a manager with the tick ON would watch the row vanish from one list and
     *  appear in neither - a row the screen knows is deleted and cannot show. A refusal never reaches here: a write that
     *  threw wrote nothing. */
    addInactiveTag(tag: Tag) {
      if (!this.showDeletedTags) {
        return;
      }

      if (!this.inactiveTags.some((held) => held.id === tag.id)) {
        this.inactiveTags = [tag, ...this.inactiveTags];
      }
    },

    /** A tag this screen just RESTORED leaves the marked list, which is the whole of what a restore does on this screen:
     *  `applyTagWrite` puts it back into the picker's list and every chip of every row it still carries comes back with
     *  it, because a marked tag draws no chip and an active one does. */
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
