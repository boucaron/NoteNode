<template>
  <!-- THE NOTES PANEL, in one file since 2026-10-26 (docs/P5-PLAN.md item 22, your word: "I want to make a drastic
       change, I want to add a checkbox for both the node panel and the note panel to show deleted item"). Until then
       this markup was written TWICE - `DesktopLayout.vue` and `MobileLayout.vue` - the same defect `TreePanel.vue`
       removed for the tree on the same day. A MOVE, not a rewrite: the table and its attributes, both custom cells
       (`body-cell-createDate`, `body-cell-title`), the `selection="single"` / `:selected` / `@update:selected` /
       `@row-click` binding four (decision D-5's layout half), the tick column that only exists because `selection` is
       set, and the History button under the table are the shipped ones, kept in the shipped order. The panel class is
       the one thing each surface still decides for itself - the desktop panel scrolls and the mobile one does not - so
       it is passed on the component tag, where Vue lands it on this component's root element, exactly as both layouts
       already pass it to `TreePanel.vue`.

       WHAT IS NEW HERE, both of them yours by name: the show-deleted tick and the marking of the deleted rows. A third
       thing was new here between 2026-10-27 and 2026-10-28 - the `Restore` BUTTON under this table - and it is OUT on
       your word of 2026-10-28 (ask 30: "it does not bring anything, the menu entries are enough"); the ruling of that
       ask, 30a (A), kept the row this button shared with `History`, so the row stays and holds one button. A restore is
       now reached from this panel by ONE route only, the `Note` group's `Restore` MENU entry, and ask 29 darkens that
       entry whenever a deleted note is in play. Nothing new is a state owner: the tick lives in
       `src/stores/trashStore.ts`, which is read here the way `src/features/history/FolderHistoryPane.vue` reads
       `src/stores/treeStore.ts` - threading the names through both layouts (each one prop, each one emit, twice) is
       what the two 249-line files cannot pay for, and that file's own header writes the measured reason down. The
       sentence a refused restore answered is no longer read here at all (ask 27, 2026-10-28): it reaches a dialog
       mounted once in `src/components/BrowseOtherDialogs.vue`, and the reason that dialog is not mounted here is
       written in `src/components/RestoreRefusalDialog.vue`'s own header.

       WHAT IS NEW HERE NOW, 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your answer (b) of that stop's question - the
       note list gets "the same TOOLTIP shape it now has on the tree row, plus its `Properties` entry"): a THIRD thing,
       and it is one line of hover text, inside the title cell's existing `q-tooltip` - the who-and-when of the row.
       NO column joined `noteColumns` and no new cell slot, which is what your answer decided against item 28's older
       ruling (3) ("a column in the note list showing the date with the name in its mouse-over"), and the dead
       `createDate` column and its unused `body-cell-createDate` slot stayed dead exactly as they were. The new line
       issues no request and owns no state: it prints the two names the row already carries. -->
  <q-expansion-item dense dense-toggle default-opened icon="description" :label="msg('notes.panel.title.label')">
    <!-- Notes Table -->
    <!-- P4.5a (D-5): the tick column this table draws exists only because `selection` is set (render probe
         case F), and ticking it makes QTable emit its own proposed selection. The emit goes to `onNoteSelected`
         below, which hands QTable's own payload up untouched - this panel decides nothing about selection, which is
         what keeps `src/stores/notesStore.ts` its only owner. CLICKING A ROW - deleted or not - is the shipped row
         path and this file decides nothing about it: your word of 2026-10-27 ("no change on the selection, only if the
         user click on restore") left the restoring to the `Note` group's `Restore` MENU entry (the panel's own twin of
         that button came out on 2026-10-28, ask 30), guarded in
         `src/features/trash/useTrashPanel.ts`.
         `:table-row-class-fn` is Quasar's own row-marking hook (typed `quasar/dist/types/index.d.ts:14046`,
         `(row) => string`, added in v2.18): it answers a class for every row and this panel answers one name for a
         trash row and nothing for a live one. -->
    <q-table
      :rows="notesData"
      :columns="noteColumns"
      row-key="id"
      dense
      selection="single"
      :selected="selectedNote"
      @update:selected="onNoteSelected"
      @row-click="onRowClick"
      :table-row-class-fn="noteRowClass"
      :rows-number="notesTotal"
      :pagination="notesPagination"
      :rows-per-page-options="[TABLE_PAGE_SIZE]"
      @update:pagination="onNotesPagination"
    >
      <!-- Custom cell for createDate -->
      <template v-slot:body-cell-createDate="props">
        <q-td>
          <span :title="props.row.createDate">
            {{ formatShortDate(props.row.createDate) }}
          </span>
        </q-td>
      </template>

      <!-- Custom cell for name. The shipped cell - title, tooltip, date - moved unchanged; the badge is the new half
           and it says the one thing there is to say about a row (your word 2026-10-27: `active: true` is not deleted,
           `active: false` is soft deleted, and that is the whole of it): a soft deleted row gets `Deleted` and every
           other row gets nothing. The old second badge - "Under a deleted folder", item 21's ruling (d)1 - left with
           that ruling. The tooltip keeps `props.row.active`, the shipped word. -->
      <template v-slot:body-cell-title="props">
        <q-td>
          <span>
            {{ props.row.title }}

            <q-badge v-if="rowLabel(props.row)" color="grey-7" class="q-ml-xs vertical-middle">
              {{ rowLabel(props.row) }}
            </q-badge>

            <!-- THE TAG CHIPS OF THIS ROW, added 2026-11-09 at `P8` line 899 STAGE 2 (the owner's word "start the job"). They join
                 THE CELL THAT ALREADY EXISTS -- no column joined `noteColumns` and no new cell slot, which is the same ruling the
                 who-and-when line below follows from item 28's answer (b) of 2026-10-30 ("a column in the note list" was answered
                 AGAINST) and is what keeps the four-column pins of `../features/browse/useBrowseModel.test.ts` and the table-shape
                 rows of `../stores/notesStore.test.ts` standing untouched. THE WORD A CHIP PRINTS IS THE TAG NAME, which is USER
                 data and is never translated in any locale (docs/P8-PLAN.md section 40's ruling), so this markup adds NO ask of
                 `../i18n/messages.ts` -- the count `../i18n/messages.test.ts` pins for this file does not move because of a chip.
                 THE COLOUR IS PAINTED BY CSS AND NOT BY JS READING THE MODE: the two faces of the stored pair arrive as the inline
                 custom properties `--tag-day` / `--tag-night` and `src/style.css` answers which face to paint, keyed on `body`
                 (App.vue's own idiom -- a SCOPED block of this file cannot match `<body>`, and this file's own scoped block below
                 needed `:deep()` just to reach a `<tr>`). A tag with no pair paints nothing of its own and Quasar's outlined chip
                 is what a reader sees -- section 40's "a tag with no colour chosen is a plain outlined chip". `closable` +
                 `@hide` is the ONLY tag write this table can make today: it goes to `../features/tags/useTagPanel.ts`'s
                 `detachFromNote`, which deletes the LINK and keeps the tag row (another note may carry it), and it is not a soft
                 delete of the tag itself. `tagsScreenEnabled` -- the one read of `VITE_FEATURE_TAGS`, held by that same file --
                 answers `[]` for every row when the flag is off, so OFF draws the shipped table with no chip and asks nothing.
                 WHAT THIS MARKUP CANNOT PROVE, in this file's own words: no test of this project mounts a component, so what five
                 chips plus a title do to a narrow panel or to the mobile drawer is docs/P8-PLAN.md section 40's open item 3, still
                 unmeasured, and the NIGHT face of a pair has nothing to paint against while `main.ts` turns no dark mode on
                 (section 47's finding 1). Named, not smoothed over. -->

            <!-- WHICH CONTROL THIS CHIP ACTUALLY HAS, MEASURED AND NOT ASSUMED (2026-11-10, `P8` STAGE F, the owner's
                 word, verbatim: "2. ok do it"; docs/P8-PLAN.md section 73). The paragraph above it stands as committed and
                 it is wrong on one point, so the correction is this paragraph and not an edit of that one: the control it
                 calls "the little x" WAS NEVER DRAWN. The Quasar this application pins (`package.json:25` = 2.36.0 --
                 pointer and pin corrected 19 Dec 2026; 2.35.2 at `:22` was the pin of this block's day)
                 declares NO `closable` prop and NO `hide` event on its chip -- `node_modules/quasar/src/components/chip/
                 QChip.js:37-85` lists `removable`, `iconRemove` and `removeAriaLabel` and spells its emits as
                 `update:modelValue` / `update:selected` / `remove` -- and the class every earlier live needle of this phase
                 looked for (`q-chip__close`) occurs ZERO times anywhere in the installed package. No press could ever have
                 reached the panel's detach (re-read 19 Dec 2026 on the installed 2.36.0, 0 word above rewritten:
                 `QChip.js` props open at :37 and emits at :85 spelling `update:modelValue` / `update:selected` /
                 `remove`, `closable` and `hide` answer 0 and `q-chip__close` answers 0 files -- the readings above
                 stand unchanged on today's package), and docs/P8-PLAN.md section 67's `closableIcon:false` answer was a TRUE answer
                 about a missing control and not a reader's fault. WHAT LANDS HERE: `closable` -> `removable`, and the
                 binding below moves to the chip's own `@remove` -- the control this framework really draws is
                 `QChip.js:222-232`, a glyph of class `q-chip__icon q-chip__icon--remove cursor-pointer`, named `cancel` by
                 `node_modules/quasar/icon-set/material-icons.js:36`, carrying its `aria-label` from Quasar's OWN language
                 pack (`QChip.js:145-152`) and not from this app's dictionary, and answering Enter and Space through
                 `onKeyup` (`:229-230`) which is a route the keyboard has and a dispatched click chain does not. NOTHING
                 ELSE MOVED: the stored colour pair, the CSS half that chooses a face, the counter the chip carries, and
                 everything behind the panel. WHAT NO SUITE HERE CAN PROVE, said rather than left for a browser to find:
                 this project mounts no component (G50), so the control is pinned below as a SHAPE of the source, and its
                 live appearance is a read this phase took separately. -->
            <q-chip
              v-for="chip in chipsOf(props.row.id)"
              :key="chip.tagId"
              dense
              size="sm"
              outline
              removable
              class="tag-chip q-ml-xs vertical-middle"
              :style="chipColourVars(chip)"
              @remove="onChipRemove(props.row.id, chip)"
            >
              {{ chip.name }}
            </q-chip>

            <!-- THE WHO-AND-WHEN OF A NOTE ROW, added to this hover text on 2026-10-30 (docs/P5-PLAN.md section 2
                 item 28, your answer (b) of that stop's question, the shape named in this file's header). The words are
                 `../features/changeAttribution/changeLabels.ts`'s - `nobody` for a name the row does not carry, `never`
                 for a moment it does not - the same words the tree row's hover text, the `Properties` dialog and the
                 History window's restore line print, so no two of them can spell the pair differently. Nothing here asks
                 a request: the pair is what the row already carries, landed by `src/api/revisionAdoption.ts` out of the
                 answer that wrote it. The two shipped lines above it are untouched, the date and the shipped word. -->
            <q-tooltip>
              {{ formatShortDate(props.row.createDate) }}
              {{ props.row.active }}
              {{ noteChangedLine(props.row) }}
            </q-tooltip>
          </span>
        </q-td>
      </template>
    </q-table>

    <!-- THE SENTENCE A REFUSED RESTORE ANSWERED IS NOT PRINTED HERE ANY MORE (ask 27, 2026-10-28, your words "I want a
         dialog with the message, I don't want that under the history" and your answer to 27b, "Yes both"). Until this
         ask the 409's own sentence - ruling (e)1's, read out of `detail` verbatim by
         `src/features/trash/useTrashPanel.ts` and landed in `src/stores/trashStore.ts` - rendered as a caption-sized
         line under this table. It is a dialog now: `src/components/RestoreRefusalDialog.vue`, mounted once in
         `src/components/BrowseOtherDialogs.vue` and fed this panel's own store name, because the two panels are each
         mounted twice (`DesktopLayout` and `MobileLayout`, hidden from each other by CSS only) while a Quasar dialog is
         teleported out of its parent to a node beside `body` - one dialog written per panel would answer one refusal
         with two. Not a network error and not the 403 pair, which is still true: `NetworkErrorDialog.vue` and
         `NotAuthorizedDialog.vue` stay out of it. Nothing is decided here about a refusal, and since this ask this file
         no longer even reads the name one. -->

    <!-- WHY NOTHING IS PICKED (P5.2 row 1 pin 2, 2026-11-02, docs/P5.2-PLAN.md section 10 item 2, ASK 1's ruling of
         2026-11-02: "a selection that survives its own row being hidden or marked - it clears, and the panel says so").
         The defect is the one docs/P5-ITEM26-STOP-20261031-1640.md finding 3 read live in your tab on 2026-10-31 - "a
         menu can act on a selection that is not on screen" - and the half that was missing was the SAYING: the store
         that owns this table's rows and its pick now answers which of the two ways the row left (this application marked
         it out, or a load stopped holding it) and this line says it, in the one wording `../features/trash/clearedSelection.ts`
         spells. It is drawn only when there is something to say and nothing is picked. THE WORDING IS NOT A RULING I WAS
         GIVEN - docs/P5.2-PLAN.md section 9 leaves the wording of the two `alert()` sentences open and no ruling has been
         given for this line either, so it is mine to write and yours to re-word. Whether the line belongs HERE, how big
         it should be, and what it looks like beside the tick and `History` is reading C of docs/P5.2-PLAN.md section 10,
         which is your tab and not a row of mine; the unit rows pin the rule as data and this line as a count.
         NOT the refusal sentence ask 27 moved into a dialog on 2026-10-28: that stays in
         `src/components/RestoreRefusalDialog.vue`, mounted once in `src/components/BrowseOtherDialogs.vue`, and the class
         it used to be drawn with is pinned gone in `src/components/RestoreRefusalDialog.test.ts`. -->
    <div v-if="selectionClearedSentence" class="q-mt-xs text-caption text-grey-8">
      {{ selectionClearedSentence }}
    </div>

    <!-- THE ROW UNDER THE TABLE: the show-deleted TICK and the ONE entry (`History`). `History` is the shipped one,
         kept in the shipped order. `Restore` was added
         here on 2026-10-27 (docs/P5-PLAN.md item 22) as the note twin of the folder entry `TreePanel.vue` carried -
         your ruling of that day left a marked note SELECTED in this table and visible, so the shortest way back was one
         click here - and it came OUT on 2026-10-28 (ask 30, your word quoted in this file's header). It declared NO
         guard and called nothing: the click was emitted, the two layouts relayed it, `src/views/BrowseView.vue` bound
         it, and the opener `src/features/trash/useTrashPanel.ts` owns answered nothing when the table had no picked row
         or the picked row was not one the delete marked - restoring an already active note being the 200-answers-and-
         writes-nothing case item 22 closed as Finding 3, which this button never reached. What still reaches that opener
         is the `Note` group's menu entry alone: `useMenu.ts`'s entry, thumbed by
         `src/features/browse/useBrowseComposition.ts`'s `noteRestore` thunk, drawn with the same `restore` glyph.

         THE SHOW-DELETED TICK MOVED INTO THIS ROW on 2026-10-28 (ask 31, your word: "I don't like the placement of the
         Show deleted checkboxes, put thoses next to the 'history' button, do it for both of those"). It used to open
         this panel, in its own `q-mb-xs` row above the table; ONLY its place in the markup changed. It still writes
         `src/stores/trashStore.ts` through that store's own action (`setShowDeletedNotes`, the one line in this file
         that touches the flag, `:model-value` + handler rather than `v-model`), the re-read it causes still happens in
         `src/features/browse/useBrowseTreeWiring.ts`, which watches both ticks and asks both feeds again, and both
         note lists are still asked on every load (your word 2026-10-27: "you retrieve all and you just show or hide"):
         the tick only decides what this table SHOWS - the selected folder's own live rows are always there
         (`GET /notes/parent/{key}`) and while the tick is on that same folder's soft deleted rows are there too, the
         rows `GET /notes/inactive` answers whose own `active` flag says soft deleted and whose `parentNotenodeId`
         names the folder picked. Where that joining and that showing happen: `../features/trash/useTrashPanel.ts`.
         `q-ml-xs` travelled from the removed `Restore` button to `History`, so the gap inside this row is the gap that
         was already there. -->
    <div class="q-mt-sm">
      <!-- P8 ROW `R8.3` GROUP B (2026-11-07, "Do the whole thing"): the tick's label, its hover word and this panel's
           History tooltip are rows of `src/i18n/messages.ts` now, and the button reuses `common.history.label` -- the row
           `TreePanel.vue` asks in the same commit, and the six dialogs asked a year earlier. The heading is the one word
           here that French spells as English does ('Notes'), named in `messages.ts` and pinned as the sixth shared key in
           `src/i18n/messages.test.ts` rather than left to look like an untranslated row. -->
      <q-checkbox
        :model-value="showDeletedNotes"
        dense
        size="xs"
        :label="msg('common.tick.showDeleted.label')"
        @update:model-value="onShowDeletedNotes"
      >
        <q-tooltip>{{ msg('notes.panel.showDeleted.tip') }}</q-tooltip>
      </q-checkbox>
      <q-btn
        flat
        icon="history"
        :label="msg('common.history.label')"
        class="q-ml-xs"
        @click="handleHistory"
        dense
        size="sm"
      >
        <q-tooltip>{{ msg('notes.panel.history.tip') }}</q-tooltip>
      </q-btn>
    </div>
  </q-expansion-item>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, type CSSProperties } from 'vue';
import { storeToRefs } from 'pinia';
import type { QTableColumn } from 'quasar';

import { TABLE_PAGE_SIZE } from '../api/paging';
import { msg } from '../i18n/messages';
import type { Note } from '../models/Note';
import type { TagNoteLink } from '../models/Tag';
import { useTagPanel } from '../features/tags/useTagPanel';
import { useTrashStore } from '../stores/trashStore';
import { useNotesStore } from '../stores/notesStore';
import { useTagsStore } from '../stores/tagsStore';
import { noteSelectionClearedSentence } from '../features/trash/clearedSelection';
import { noteStateLabel } from '../features/trash/trashLabels';
import { changedLine } from '../features/changeAttribution/changeLabels';
import { formatShortDate } from '../utils/dateUtils';

export default defineComponent({
  name: 'NotesPanel',

  props: {
    /** The one notes model (`P4.4`): `src/stores/notesStore.ts`'s `rows`, arrived through `storeToRefs`. */
    notesData: { type: Array as PropType<Note[]>, required: true },
    /** The shipped column array (`src/features/browse/useBrowseModel.ts`). No second table shape is built for the
     *  tick: the same four columns render a trash row and a live row, and the difference is printed, not reshaped. */
    noteColumns: { type: Array as PropType<QTableColumn[]>, required: true },
    /** The table's own selection, the same array `src/stores/notesStore.ts` owns and `onTableSelection` writes.
     *  `Note[] | undefined` is the shape BOTH layouts hand it: their own `selectedNote` prop is optional
     *  (`Array as PropType<Note[]>`, which under `exactOptionalPropertyTypes` reads as `Note[] | undefined`), the same
     *  shape the shipped `<q-table :selected>` binding accepted. A panel prop typed `Note[]` refused that binding with
     *  TS2379 on both layout tags - measured on the first mount of this file. */
    selectedNote: Array as PropType<Note[] | undefined>,
    /** P5.10 (server-driven pager). `notesTotal` is how many rows this folder's whole list has - the number Quasar
     *  draws the pager from, because `:rows-number` is also what tells QTable the rows it is handed are ONE PAGE and
     *  not the list (with it set, QTable neither slices nor sorts the rows itself, which is the only honest reading
     *  now that the backend refuses a caller's sort). `notesPage` is which page is on screen, in QUASAR's counting,
     *  which starts at 1; the store and the backend count from 0 and `../features/browse/useBrowseTreeWiring.ts` is
     *  the one place that converts. */
    notesTotal: { type: Number, required: true },
    notesPage: { type: Number, required: true },
  },

  /* The three events both layouts already relayed, spelled as they spelled them. A tick is NOT one of them: the tick
     writes its own store, and the composition re-reads both feeds from it (see the watch in
     `src/features/browse/useBrowseTreeWiring.ts`). */
  emits: ['update:selectedNote', 'row-click', 'history', 'pagination'],

  setup(props, { emit }) {
    const trashStore = useTrashStore();

    /* `storeToRefs` so the one store name this markup reads stays reactive without a copy of its own (D26 rule 2: this
       panel reads owners, it never re-declares a name one of them already owns) - the same reach
       `src/features/history/FolderHistoryPane.vue` uses on `src/stores/treeStore.ts`. The rows and the columns are
       props, not a store read: this panel renders the model its parent hands it and owns no list of its own. The second
       name this file used to read, the sentence a refused restore answered, left with the caption line ask 27 removed
       (2026-10-28) - the dialog that prints it reads it from the same store, in
       `src/components/BrowseOtherDialogs.vue`. */
    const { showDeletedNotes } = storeToRefs(trashStore);

    /* THE SECOND STORE THIS PANEL READS, read for ONE name and for nothing else (P5.2 row 1 pin 2, 2026-11-02,
       docs/P5.2-PLAN.md section 10 item 2). The same reason `src/stores/trashStore.ts` is read here rather than
       threaded through the two layouts applies: `DesktopLayout.vue` and `MobileLayout.vue` are at 224 and 200 lines and
       `src/features/browse/useBrowseComposition.ts` is over its aim already, and the name is written by the store that
       owns the rows and the pick. What this panel still decides about nothing: not the selection, not the rows, not the
       wording - `../features/trash/clearedSelection.ts` holds the wording and `src/stores/notesStore.ts` holds the fact
       that a pick ended because its own row left the show. */
    const notesStore = useNotesStore();
    const { selectionClearedReason } = storeToRefs(notesStore);

    /* THE THIRD STORE THIS PANEL READS, and the ONE tag composable it calls, added 2026-11-09 at `P8` line 899 STAGE 2 (the
       tags). The reason is the same one that put `trashStore` and `notesStore` here instead of threading names through
       `DesktopLayout.vue` and `MobileLayout.vue`: this panel already reads the owners, and a chip belongs to an owner. What it
       reads and what it does not: `chipsFor`, the STORE's own getter for one row's chips (read through `storeToRefs`, so the map
       has one owner and this file holds no copy of it), and `tagsScreenEnabled` / `detachFromNote` from
       `../features/tags/useTagPanel.ts` -- the file that holds the ONE read of `VITE_FEATURE_TAGS` and the ONE tag write this
       table can make. This panel decides nothing about tags: not which tag exists, not which note is filtered, not which page is
       asked -- the filter and the chip READ belong to `../features/browse/useBrowseTreeWiring.ts`, which owns the notes request.
       It issues no request of its own either: `detachFromNote` is the only asking any chip does, and asking is that file's. */
    const tagsStore = useTagsStore();
    const { chipsFor } = storeToRefs(tagsStore);
    const { tagsScreenEnabled, detachFromNote } = useTagPanel({ tagsStore, notesStore });

    /** THE CHIPS OF ONE ROW, or no chips at all when the tag screen is switched off. `[]` and not `undefined` is the store's
     *  own answer for a row it was never asked about (`tagsStore.chipsFor`), which is what lets this markup draw the same loop
     *  for a tagless note and for a note its page read has not reached yet. */
    const chipsOf = (noteId: string): TagNoteLink[] => (tagsScreenEnabled ? chipsFor.value(noteId) : []);

    /** THE TWO FACES OF THE PAIR, handed to CSS as the inline custom properties `--tag-day` / `--tag-night` and nothing else.
     *  WHY JS NEVER ASKS WHICH MODE THE SCREEN IS IN: the pair is STORED on the tag row (section 40's ruling) and the choice of
     *  face is a CSS question -- `src/style.css` carries the two `body`-keyed rules that make it. An inline `color` decided here
     *  would be a second owner of the day/night fact and would fight Quasar's own `q-chip` colours. A half pair cannot arrive
     *  from a correct server (`p8_30`'s `ck_tag_colour_pair_is_whole` and `TagService#recolourTag` both refuse it), so the only
     *  answer here is BOTH or NEITHER, and NEITHER hands over no property -- the plain outlined chip of the same ruling. */
    const chipColourVars = (chip: TagNoteLink): CSSProperties =>
      chip.colorDay === null || chip.colorNight === null
        ? {}
        : { '--tag-day': chip.colorDay, '--tag-night': chip.colorNight };

    /** THE ONE TAG WRITE THIS TABLE MAKES. `@hide` is what `closable` answers when the little x is pressed: the LINK goes, the
     *  TAG ROW STAYS (soft delete only, and another note may carry it) -- `detachFromNote` is that ruling's screen half. A
     *  refusal (a tag that is not this caller's, a link that is gone) is printed by `useTagPanel` from the backend's own
     *  `detail` and this panel holds no copy of that sentence, the way it holds none of the restore refusal ask 27 moved to
     *  `RestoreRefusalDialog.vue` on 2026-10-28.
     *
     *  NEW HERE 2026-11-10 (`P8` STAGE C, docs/P8-PLAN.md section 63, the owner's word "Follow recommendation" on this hand's
     *  named shape -- carry the number on the chip read, guard the detach only): the write now names a FOURTH thing, the
     *  number THIS CHIP carries. `TagNoteLink.revision` is the LINK's own counter, answered by the same read that drew the
     *  chip (`GET /tags/ofNotes`), and it is handed over as read rather than re-typed -- this panel holds no copy of it and
     *  invents no number for a chip it cannot see. What that buys is stated plainly: a link that moved since this table drew
     *  it is refused 409 and the chip stays on screen, and what follows it is the row's own next re-read. What it does NOT
     *  buy, named in the same breath: a link's counter dies with its row, so a pair that was detached and attached again
     *  starts at 0 and a stale chip naming 0 can still remove a link this screen never saw. That limit is written in
     *  `../features/tags/useTagPanel.ts` and in the backend's own `model/NoteTag`, and it is the honest half of "uniform
     *  technique" for a table whose rows are made and undone instead of edited.
     *
     *  NEW HERE 2026-11-10 (`P8` STAGE F, the owner's word, verbatim: "2. ok do it"; docs/P8-PLAN.md section 73), in new
     *  text and nothing above it touched. (1) THE EVENT IS NOT `hide`. This handler now answers the chip's own `@remove`,
     *  because `remove` is the emit the pinned Quasar actually has and `hide` is not -- the markup comment above the chip
     *  carries the measured proof, file and line by file and line -- and the handler is RENAMED `onChipHide` ->
     *  `onChipRemove` for the same reason, its old name written here so a reader searching for it lands somewhere. (2) THE
     *  SENTENCE ABOVE ABOUT A COUNTER DYING WITH ITS ROW IS NO LONGER TRUE OF THIS BUILD, and it is left standing as the
     *  honest record of the stage it was written in: `setup/sql/p8_34_activeFlagOnTagLinks.SQL` (applied by the owner's own
     *  hand) plus `../api/endpoints/tagService.ts`'s guarded detach mean a detached pair KEEPS the number it raised, and it
     *  was measured on his own data the same day -- the detach answered 204 and moved one link 0 -> 1, the attach that
     *  followed answered 200 and brought THE SAME ROW back at 2 rather than at 0, so a stale chip naming 0 is refused 409
     *  instead of obeyed. WHAT THIS HANDLER STILL DOES NOT DO: it issues no request of its own, it holds no copy of the
     *  refusal sentence, and it re-reads nothing -- the chip leaves the screen because the store drops it, and a refused
     *  write leaves the chip exactly where it stood. */
    const onChipRemove = async (noteId: string, chip: TagNoteLink) => {
      await detachFromNote(noteId, chip.tagId, chip.name, chip.revision);
    };

    /** THE LINE, or its absence. The sentence answers "why is nothing picked", so the moment this table is handed a
     *  pick it has nothing left to say - and the pick it is handed is the same array the store owns
     *  (`useBrowseComposition.ts`'s `selectedNote`), which is why the check reads the prop instead of copying it. */
    const selectionClearedSentence = computed(() => {
      const picked = props.selectedNote ?? [];

      return picked.length > 0 ? '' : noteSelectionClearedSentence(selectionClearedReason.value);
    });

    /** THE LABEL AND THE MARKING, read off the row's own flag and nothing else, on your word of 2026-10-27 ("active =
     *  true, the note or the node is not deleted, if active = false it is soft deleted and that's it"). The tick plays
     *  no part in this: an unticked table holds no soft deleted row at all, so asking the flag every time is the same
     *  answer with one condition fewer - and it is the answer `./trashLabels.ts` gives without reasoning about a row's
     *  folder. */
    const rowLabel = (row: Note): string => noteStateLabel(row);

    const noteRowClass = (row: Note): string => (rowLabel(row) === '' ? '' : 'note-deleted');

    /** THE HOVER LINE OF A NOTE ROW (2026-10-30, item 28's answer (b)), the twin of `TreePanel.vue`'s
     *  `folderChangedLine`: both are one call to `changeLabels.ts`'s `changedLine`, so the tree row, this table's row,
     *  the `Properties` dialog and the History window's restore line all read the same two names off the same row. */
    const noteChangedLine = (row: Note): string => changedLine(row);

    const onShowDeletedNotes = (value: boolean) => {
      // The ONE write path of this tick, spelled once: `:model-value` + this handler rather than `v-model`, so the
      // store's own action is the only line in this file that changes the flag (`trashStore.setShowDeletedNotes`).
      trashStore.setShowDeletedNotes(value);
    };

    const onNoteSelected = (selection: readonly Note[]) => {
      // P4.5a (D-5): the pass-through the layouts relayed and Browse.vue's `onTableSelection` needs. QTable's own
      // payload (table-row-selection.js:54-62), typed `readonly` by `quasar/dist/types/index.d.ts` and handed up
      // untouched; the copy is what `notesStore` owns as its own state - the row OBJECTS are shared, only the array
      // is new.
      emit('update:selectedNote', [...selection]);
    };

    /* QTable's `@row-click` hands over (event, row, index); the row is typed by the notes list's one owner (P4.4's
       `notesStore`). Whether this row is a restore is decided one file up, in the row wiring. */
    const onRowClick = (event: Event, row: Note, index: number) => {
      emit('row-click', event, row, index);
    };

    const handleHistory = () => {
      emit('history');
    };

    /* The pagination object QTable is shown (its own prop, rebuilt from the two P5.10 props), and the emit that carries
       QTable's own payload up to the owner that asks for the page (`useBrowseTreeWiring.ts`). This panel decides
       nothing about which page is wanted - the same rule the selection binding follows (D-5). */
    const notesPagination = computed(() => ({ page: props.notesPage, rowsPerPage: TABLE_PAGE_SIZE }));

    const onNotesPagination = (pagination: { page?: number }) => {
      emit('pagination', pagination);
    };

    return {
      msg, // P8 `R8.3` GROUP B: an Options-API template reaches a function only through this list -- the two names this file already hands up that way are above it, and neither is spelled here so a needle elsewhere keeps counting what it counts
      formatShortDate,
      showDeletedNotes,
      selectionClearedSentence,
      rowLabel,
      noteRowClass,
      noteChangedLine,
      onShowDeletedNotes,
      onNoteSelected,
      chipsOf,
      chipColourVars,
      onChipRemove,
      onRowClick,
      handleHistory,
      TABLE_PAGE_SIZE,
      notesPagination,
      onNotesPagination,
    };
  },
});
</script>

<style scoped>
/* Scoped CSS reaches this component's own elements and a child component's ROOT - and a QTable row is neither: the
   `<tr>` is QTable's own element, so the name `noteRowClass` hands it needs `:deep()` to reach it at all. Without the
   wrapper this rule matches nothing and the marking is invisible while the badge is not. */
:deep(tr.note-deleted) {
  text-decoration: line-through;
  opacity: 0.65;
}
</style>
