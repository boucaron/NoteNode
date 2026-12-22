<template>
  <!-- THE NOTES PANEL, in one file since 2026-10-26 (docs/P5-PLAN.md item 22): the markup this file holds was written
       TWICE before it, in `DesktopLayout.vue` and `MobileLayout.vue`, and joining them here was a MOVE, not a rewrite -
       the table, both custom cells (`body-cell-createDate`, `body-cell-title`) and the History button are the shipped
       ones, in the shipped order. The panel class is the one thing each surface still decides for itself (the desktop
       panel scrolls, the mobile one does not), so it arrives on the component tag.

       Nothing here owns state: the show-deleted tick lives in `src/stores/trashStore.ts`, read the way
       `src/features/history/FolderHistoryPane.vue` reads `src/stores/treeStore.ts` - threading names through both
       layouts is what the two layout files cannot pay for. A `Restore` button joined this panel on 2026-10-27 and left
       on 2026-10-28 (ask 30): a restore is reached from here by ONE route only, the `Note` group's `Restore` MENU
       entry, guarded in `src/features/trash/useTrashPanel.ts`. The sentence a refused restore answered is not read
       here (ask 27, 2026-10-28): it reaches `src/components/RestoreRefusalDialog.vue`, mounted once in
       `src/components/BrowseOtherDialogs.vue`.

       The who-and-when hover line (2026-10-30, docs/P5-PLAN.md section 2 item 28, answer (b)) is one line inside the
       title cell's existing `q-tooltip`: no column joined `noteColumns`, no new cell slot, and it prints the two names
       the row already carries. -->
  <q-expansion-item dense dense-toggle default-opened icon="description" :label="msg('notes.panel.title.label')">
    <!-- Notes Table -->
    <!-- P4.5a (D-5): the tick column exists only because `selection` is set (render probe case F), and ticking it makes
         QTable emit its own proposed selection; the emit goes to `onNoteSelected`, which hands the payload up
         untouched - this panel decides nothing about selection, which keeps `src/stores/notesStore.ts` its only owner.
         A row click - deleted or not - is the shipped row path (owner's word 2026-10-27: no change on the selection);
         restoring is the `Note` group's MENU entry, guarded in `src/features/trash/useTrashPanel.ts`.
         `:table-row-class-fn` is Quasar's own row-marking hook (typed `quasar/dist/types/index.d.ts:14046`,
         `(row) => string`, added in v2.18): this panel answers one class name for a trash row, nothing for a live one. -->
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

      <!-- Custom cell for name. The shipped cell - title, tooltip, date - moved unchanged; the badge is the new half:
           a soft deleted row (`active: false`, owner's word 2026-10-27: "that is the whole of it") gets `Deleted`,
           every other row nothing. The old second badge - "Under a deleted folder", item 21's ruling (d)1 - left with
           that ruling. The tooltip keeps `props.row.active`, the shipped word. -->
      <template v-slot:body-cell-title="props">
        <q-td>
          <span>
            {{ props.row.title }}

            <q-badge v-if="rowLabel(props.row)" color="grey-7" class="q-ml-xs vertical-middle">
              {{ rowLabel(props.row) }}
            </q-badge>

            <!-- THE TAG CHIPS OF THIS ROW (2026-11-09, `P8` STAGE 2): they join THE CELL THAT ALREADY EXISTS - no column
                 joined `noteColumns` and no new cell slot (the same ruling the who-and-when line below follows), which
                 keeps the four-column pins of `../features/browse/useBrowseModel.test.ts` and the table-shape rows of
                 `../stores/notesStore.test.ts` standing. THE WORD A CHIP PRINTS IS THE TAG NAME - USER data, never
                 translated in any locale (docs/P8-PLAN.md section 40's ruling) - so this markup adds NO ask of
                 `../i18n/messages.ts`: the dictionary count `../i18n/messages.test.ts` pins for this file does not
                 move because of a chip. THE COLOUR IS PAINTED BY CSS, NOT BY JS READING THE MODE: the two faces of the
                 stored pair arrive as the inline custom properties `--tag-day` / `--tag-night` and `src/style.css`
                 answers which face to paint, keyed on `body` (App.vue's idiom - a SCOPED block of this file cannot
                 match `<body>`). A tag with no pair paints nothing of its own: Quasar's outlined chip is what a reader
                 sees (section 40). The ONLY tag write this table can make is the chip's remove: it goes to
                 `../features/tags/useTagPanel.ts`'s `detachFromNote`, which deletes the LINK and keeps the tag row
                 (another note may carry it). `tagsScreenEnabled` - the one read of `VITE_FEATURE_TAGS`, held by that
                 same file - answers `[]` for every row when the flag is off. Open, named not smoothed over: no test of
                 this project mounts a component, so what five chips plus a title do to a narrow panel or the mobile
                 drawer is unmeasured (docs/P8-PLAN.md section 40's open item 3), and the NIGHT face has nothing to
                 paint against while `main.ts` turns no dark mode on (section 47's finding 1). -->

            <!-- WHICH CONTROL THIS CHIP ACTUALLY HAS, MEASURED AND NOT ASSUMED (2026-11-10, `P8` STAGE F; docs/
                 P8-PLAN.md section 73): the paragraph above stands as committed and is wrong on one point, so the
                 correction is this paragraph and not an edit of that one: the control it called "the little x" WAS NEVER
                 DRAWN. The Quasar this application pinned at the reading's day (`package.json:25` = 2.36.0 then)
                 declares NO `closable` prop and NO `hide` event on its chip -
                 `node_modules/quasar/src/components/chip/QChip.js:37-85` spells its emits
                 `update:modelValue` / `update:selected` / `remove`, and `q-chip__close` occurs 0 times in the
                 installed package. WHAT LANDS HERE: `closable` -> `removable`, and the binding is the chip's own
                 `@remove` - the control the framework really draws is `QChip.js:222-232`, a glyph of class
                 `q-chip__icon q-chip__icon--remove cursor-pointer`, named `cancel` by
                 `node_modules/quasar/icon-set/material-icons.js:36`, carrying its `aria-label` from Quasar's OWN
                 language pack (`QChip.js:145-152`), answering Enter and Space through `onKeyup` (`:229-230`). NOTHING
                 ELSE MOVED. WHAT NO SUITE HERE CAN PROVE (G50, no mount harness): the control is pinned below as a
                 SHAPE of the source; its live appearance was a separate browser read. -->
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
                 item 28, answer (b)). The words are `../features/changeAttribution/changeLabels.ts`'s - `nobody` for a
                 name the row does not carry, `never` for a moment it does not - the same words the tree row's hover
                 text, the `Properties` dialog and the History window's restore line print, so no two of them can spell
                 the pair differently. Nothing here asks a request: the pair is what the row already carries, landed by
                 `src/api/revisionAdoption.ts` out of the answer that wrote it. -->
            <q-tooltip>
              {{ formatShortDate(props.row.createDate) }}
              {{ props.row.active }}
              {{ noteChangedLine(props.row) }}
            </q-tooltip>
          </span>
        </q-td>
      </template>
    </q-table>

    <!-- THE SENTENCE A REFUSED RESTORE ANSWERED IS NOT PRINTED HERE ANY MORE (ask 27, 2026-10-28): it is a dialog now,
         `src/components/RestoreRefusalDialog.vue`, mounted once in `src/components/BrowseOtherDialogs.vue` and fed this
         panel's own store name, because the two panels are each mounted twice (`DesktopLayout` and `MobileLayout`,
         hidden from each other by CSS only) while a Quasar dialog is teleported out of its parent - one dialog written
         per panel would answer one refusal with two. Not a network error and not the 403 pair: `NetworkErrorDialog.vue`
         and `NotAuthorizedDialog.vue` stay out of it. -->

    <!-- WHY NOTHING IS PICKED (P5.2 row 1 pin 2, 2026-11-02, docs/P5.2-PLAN.md section 10 item 2, ASK 1's ruling:
         "a selection that survives its own row being hidden or marked - it clears, and the panel says so"). The defect
         is docs/P5-ITEM26-STOP-20261031-1640.md finding 3: "a menu can act on a selection that is not on screen" -
         and the half that was missing was the SAYING: the store that owns this table's rows and its pick answers
         which of the two ways the row left (this application marked it out, or a load stopped holding it), and this
         line says it, in the one wording `../features/trash/clearedSelection.ts` spells. It is drawn only when there
         is something to say and nothing is picked. -->
    <div v-if="selectionClearedSentence" class="q-mt-xs text-caption text-grey-8">
      {{ selectionClearedSentence }}
    </div>

    <!-- THE ROW UNDER THE TABLE: the show-deleted TICK and the ONE entry (`History`, the shipped one, kept in the
         shipped order). A `Restore` button joined here on 2026-10-27 and left on 2026-10-28 (ask 30): what still
         reaches the restore opener is the `Note` group's menu entry alone -
         `useMenu.ts`'s entry, thumbed by `src/features/browse/useBrowseComposition.ts`'s `noteRestore` thunk.

         THE SHOW-DELETED TICK MOVED INTO THIS ROW on 2026-10-28 (ask 31): ONLY its place in the markup changed. It
         still writes `src/stores/trashStore.ts` through that store's own action (`setShowDeletedNotes`, the one line
         in this file that touches the flag, `:model-value` + handler rather than `v-model`); the re-read it causes
         happens in `src/features/browse/useBrowseTreeWiring.ts`, which watches both ticks and asks both feeds again.
         Both note lists are always fetched (owner's word 2026-10-27: "you retrieve all and you just show or hide"):
         the tick only decides what this table SHOWS - the selected folder's live rows are always there
         (`GET /notes/parent/{key}`) and while the tick is on that folder's soft deleted rows are there too, the rows
         `GET /notes/inactive` answers. Where that joining and showing happen: `../features/trash/useTrashPanel.ts`.
         `q-ml-xs` travelled from the removed `Restore` button to `History`. -->
    <div class="q-mt-sm">
      <!-- P8 ROW `R8.3` GROUP B (2026-11-07): the tick's label, its hover word and this panel's History tooltip are
           rows of `src/i18n/messages.ts` now, and the button reuses `common.history.label` - the row `TreePanel.vue`
           asks in the same commit. The heading is the one word here that French spells as English does ('Notes'),
           pinned as the sixth shared key in `src/i18n/messages.test.ts`. -->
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
    /** The table's own selection, the same array `src/stores/notesStore.ts` owns. `Note[] | undefined` is the shape
     *  BOTH layouts hand it (their own `selectedNote` prop is optional, which under `exactOptionalPropertyTypes`
     *  reads as `Note[] | undefined`); a panel prop typed `Note[]` refused the shipped `<q-table :selected>` binding
     *  with TS2379 on both layout tags - measured on the first mount of this file. */
    selectedNote: Array as PropType<Note[] | undefined>,
    /** P5.10 (server-driven pager). `notesTotal` is how many rows this folder's whole list has: `:rows-number` is also
     *  what tells QTable the rows it is handed are ONE PAGE and not the list (with it set, QTable neither slices nor
     *  sorts the rows itself, which is the only honest reading now that the backend refuses a caller's sort).
     *  `notesPage` is which page is on screen, in QUASAR's counting, which starts at 1; the store and the backend
     *  count from 0 and `../features/browse/useBrowseTreeWiring.ts` is the one place that converts. */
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
       props, not a store read: this panel renders the model its parent hands it and owns no list of its own. */
    const { showDeletedNotes } = storeToRefs(trashStore);

    /* THE SECOND STORE THIS PANEL READS, read for ONE name and for nothing else (P5.2 row 1 pin 2, 2026-11-02,
       docs/P5.2-PLAN.md section 10 item 2). Same reason `trashStore` is read here rather than threaded through the
       two layouts: the layout files are over their aim already, and the name is written by the store that owns the
       rows and the pick. What this panel decides about nothing: not the selection, not the rows, not the wording -
       `../features/trash/clearedSelection.ts` holds the wording and `src/stores/notesStore.ts` holds the fact that a
       pick ended because its own row left the show. */
    const notesStore = useNotesStore();
    const { selectionClearedReason } = storeToRefs(notesStore);

    /* THE THIRD STORE THIS PANEL READS, and the ONE tag composable it calls (2026-11-09, `P8` STAGE 2, the tags).
       Same reason as the two stores above: this panel already reads the owners, and a chip belongs to an owner.
       What it reads: `chipsFor`, the STORE's own getter for one row's chips (through `storeToRefs`, so the map has
       one owner and this file holds no copy), and `tagsScreenEnabled` / `detachFromNote` from
       `../features/tags/useTagPanel.ts` - the file that holds the ONE read of `VITE_FEATURE_TAGS` and the ONE tag
       write this table can make. This panel decides nothing about tags: not which tag exists, not which note is
       filtered, not which page is asked - the filter and the chip READ belong to
       `../features/browse/useBrowseTreeWiring.ts`, which owns the notes request. It issues no request of its own:
       `detachFromNote` is the only asking any chip does. */
    const tagsStore = useTagsStore();
    const { chipsFor } = storeToRefs(tagsStore);
    const { tagsScreenEnabled, detachFromNote } = useTagPanel({ tagsStore, notesStore });

    /** THE CHIPS OF ONE ROW, or no chips at all when the tag screen is switched off. `[]` and not `undefined` is the store's
     *  own answer for a row it was never asked about (`tagsStore.chipsFor`), which is what lets this markup draw the same loop
     *  for a tagless note and for a note its page read has not reached yet. */
    const chipsOf = (noteId: string): TagNoteLink[] => (tagsScreenEnabled ? chipsFor.value(noteId) : []);

    /** THE TWO FACES OF THE PAIR, handed to CSS as the inline custom properties `--tag-day` / `--tag-night` and nothing
     *  else. WHY JS NEVER ASKS WHICH MODE THE SCREEN IS IN: the pair is STORED on the tag row (section 40's ruling)
     *  and the choice of face is a CSS question - `src/style.css` carries the two `body`-keyed rules that make it. An
     *  inline `color` decided here would be a second owner of the day/night fact and would fight Quasar's own `q-chip`
     *  colours. A half pair cannot arrive from a correct server (`p8_30`'s `ck_tag_colour_pair_is_whole` and
     *  `TagService#recolourTag` both refuse it), so the only answer here is BOTH or NEITHER, and NEITHER hands over no
     *  property - the plain outlined chip of the same ruling. */
    const chipColourVars = (chip: TagNoteLink): CSSProperties =>
      chip.colorDay === null || chip.colorNight === null
        ? {}
        : { '--tag-day': chip.colorDay, '--tag-night': chip.colorNight };

    /** THE ONE TAG WRITE THIS TABLE MAKES, in the handler `onChipRemove`. The chip's `@remove` goes to
     *  `detachFromNote`: the LINK goes, the TAG ROW STAYS (another note may carry it) - `detachFromNote` is that
     *  ruling's screen half. A refusal (a tag that is not this caller's, a link that is gone) is printed by
     *  `useTagPanel` from the backend's own `detail`; this panel holds no copy of that sentence.
     *
     *  The write names the number THIS CHIP carries (P8 STAGE C, docs/P8-PLAN.md section 63): `TagNoteLink.revision`
     *  is the LINK's own counter, answered by the same read that drew the chip (`GET /tags/ofNotes`), handed over as
     *  read - this panel holds no copy of it and invents no number. A link that moved since this table drew it is
     *  refused 409 and the chip stays on screen; what follows is the row's own next re-read. And since
     *  `setup/sql/p8_34_activeFlagOnTagLinks.SQL` plus `../api/endpoints/tagService.ts`'s guarded detach, a detached
     *  pair KEEPS the number it raised (measured on the owner's data: a detach answered 204 and moved one link 0 -> 1,
     *  the attach that followed answered 200 and brought THE SAME ROW back at 2 rather than at 0), so a stale chip
     *  naming an old number is refused 409 instead of obeyed.
     *
     *  The event is not `hide`: `remove` is the emit the pinned Quasar actually has (the markup comment above the chip
     *  carries the measured proof, file and line), and the handler was renamed from `onChipHide` for the same reason,
     *  its old name written here so a reader searching for it lands somewhere. WHAT THIS HANDLER DOES NOT DO: it
     *  issues no request of its own, it holds no copy of the refusal sentence, and it re-reads nothing - the chip
     *  leaves the screen because the store drops it, and a refused write leaves the chip exactly where it stood. */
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

    /** THE LABEL AND THE MARKING, read off the row's own flag and nothing else (owner's word 2026-10-27: `active`
     *  true is not deleted, `active` false is soft deleted, and that is the whole of it). The tick plays no part in
     *  this: an unticked table holds no soft deleted row at all, so asking the flag every time is the same answer
     *  with one condition fewer - and it is the answer `./trashLabels.ts` gives without reasoning about a row's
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
      msg, // P8 `R8.3` GROUP B: an Options-API template reaches a function only through this list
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
