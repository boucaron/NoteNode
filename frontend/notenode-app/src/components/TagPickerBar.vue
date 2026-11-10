<template>
  <!-- THE TAG PICKER, beside the search (docs/P8-PLAN.md section 40's shape: "the tag picker that filters what is on
       screen stays IN the first version, because without it a tag does nothing"). ONE row, THREE controls, no state of
       its own beyond what a control must hold to draw itself: the tag list, the filter value and the note the table is
       picking all belong to stores this row reads (D26 rule 2), and every request goes through `useTagPanel.ts`.

       THE ROW IS NOT RENDERED AT ALL when the flag is off - `v-if="tagsScreenEnabled"`, one read of one key, in
       `useTagPanel.ts`, for the whole tag screen. That is `ASK 112`'s ruled mechanism doing its job: OFF answers the
       shipped screen exactly as it was before tags existed, and nothing in this row issues a request.

       THE FIRST CONTROL FILTERS, THE SECOND ATTACHES, and they are two controls because they ask two different
       questions. The filter picks a name this account already has (single-select, no typing of a new one - filtering by
       a tag that does not exist would be a page of nothing). The attach accepts a name the account may not have yet,
       because open creation is ruled: type a word and the tag exists. THE ATTACH IS DISABLED until a note row is picked
       - `:disable="selectedNoteId === null"` - and its hint says why, because an attach with no row is a write with no
       subject, and the same app already refuses a trash action with no picked row rather than inventing one.

       THE QUASAR HALFS, MEASURED ON THE INSTALLED VERSION rather than recalled (`node_modules/quasar/src/components/
       select/QSelect.js`, quasar 2.35.2):
        - `new-value-mode` is a declared prop (:136) and the Enter-on-a-typed-value path is `emit('newValue', inputValue,
          done)` (:1033), guarded by `newValueModeValid` (:820-822), which is what lets a typed word become a value
          WITHOUT a `@filter` handler. `mode` defaults to `props.newValueMode` (:1016). `add-unique` is the mode this
          row uses: the options are the caller's own tags, and a duplicate of a stored word is not a second tag - it is
          the SAME tag, which `TagService#createTag` answers by reusing the row.
        - `@new-value` in a template compiles to the vnode prop `onNewValue`, and `emit('newValue', ...)` looks a handler
          up as `onNewValue` - the camelCase key. The lesson SearchBar.vue learned the hard way about `@filter` (its
          kebab form found nothing) does not bite here, and it is written down because the next hand will ask.
        - NO `@filter` handler is written on either control on purpose. QSelect filters `options` itself when no handler
          is present, and the options here are ONE local list of at most 200 tag names, already in the store - a handler
          would be a second filter over data this row does not own. `SearchBar`'s handler exists because ITS options come
          from a backend search; these do not.
        - `map-options` + `emit-value` make the model the NAME (a string), not an option object, so what this row writes
          into the store is the word and nothing else. `option-label` / `option-value` name the two keys of the option
          shape `useTagPanel` builds.
        - `clearable` on the filter is Quasar's own single-select clear (:clearable emits `update:model-value` with null),
          which is what makes "stop filtering" one click and one null through the store rather than a fourth control.

       WHAT THIS ROW CANNOT PROVE, the same honest line BrowseChrome.test.ts writes about itself: no test of this project
       mounts a component (`vitest.config.ts` runs `environment: 'node'`, no `@vue/test-utils`), so what a row of chips
       looks like, what a colour pair reads like on the day panel and on `#1d1d1d`, and what a disabled select feels like
       are browser questions. THIS APP ALSO DOES NOT TURN QUASAR'S DARK MODE ON TODAY - `main.ts` registers `Dialog` and
       `Notify` only - so the NIGHT face of a stored pair has nothing to paint against yet; `src/style.css` carries the
       `body.body--dark` rule that would, and the day face is what a screen answers today. Named, not smoothed over. -->
  <!-- LIVE LAYOUT FIX, 2026-11-09, on the owner's word "the layout sucks fix it". Measured in his Firefox (BiDi door,
       my own tab, geometry only) at innerWidth 1280: this ROW stood 68 px tall against the search row's 40, its two controls
       were NOT level (one at y 119 h 40, the other at y 109 h 60 -- the disabled control reserved a 20 px bottom strip for the
       sentence it carries), and the attach's `offer` glyph spilled its 24 px prepend slot (clientWidth 24, scrollWidth 54 --
       the only true internal overflow anywhere on the page). FOUR changes, each answering one of those numbers: (1) both
       controls now spell their dictionary row as a PLACEHOLDER rather than a floating label, which is what `SearchBar.vue`
       does for its own row, so the three controls read as one family and no box grows a label; (2) the row gutter is a COLUMN
       gutter, so nothing between the two controls is vertical; (3) the reserved bottom strip is gone and the same dictionary
       row is now a tooltip on the disabled control -- the words are not lost, the disabled box is no taller than the enabled
       one, and a pick-less attach still prints them through `useTagPanel`'s notice; (4) the 54 px wide `offer` glyph becomes
       `sell`. The row's flag render, the two controls, the filter's clear button, the attach's add-unique typing, its disabled
       state and the four dictionary asks are UNCHANGED, and `TagPickerBar.test.ts` counts them. -->
  <!-- SECOND LAYOUT ACT ON THIS SAME ROW, 2026-11-09, on the owner's word, verbatim: "Reduce the gap between the
       search bar and the tag part vertically". THE MEASUREMENT FIRST (his Firefox, BiDi door, this hand's own tab,
       geometry only, innerWidth 1280): the search row stands y 53 h 40, so its box ends at 93; this row stood y 101 and
       its two controls began at y 109 -- A VERTICAL GAP OF 16 px between the search control and this row's controls, of
       which 8 px is this row's own top margin (the same 8 px the search row uses) and 8 px was ADDED BY THE GUTTER CLASS
       THE ACT ABOVE PUT ON THIS ROW. `q-col-gutter-sm` is Quasar's BOTH-AXES form: `node_modules/quasar/dist/quasar.css`
       lines 9934-9943 pair it with `q-col-gutter-x-sm` for a left padding AND with `q-col-gutter-y-sm` for
       `padding-top: 8px` on every child, which is why this row measured 48 tall while both of its controls measured 40.
       THE SENTENCE IN THE COMMENT ABOVE -- "nothing between the two controls is vertical" -- IS WHERE THIS HAND WAS WRONG,
       and the correction is written HERE, in new text, rather than by editing that committed sentence. WHAT CHANGED: the
       gutter class is now the column-only one, so the gutter is horizontal only; the row measures 40 like the toolbar row
       and the search row above it; and the vertical gap between the search control and this row's two controls is 8 px --
       the same rhythm those two rows already keep, and the 8 px that remains is this row's own top margin, which is
       unchanged and is what every other row of this chrome uses. UNCHANGED, and still counted by
       `TagPickerBar.test.ts`: the flag render, the two controls, the clear button, the add-unique typing, the disabled
       state, the four dictionary asks and the `sell` glyph. -->
  <template v-if="tagsScreenEnabled">
    <div class="row items-center q-col-gutter-x-sm q-mt-sm">
      <q-select
        :model-value="filterTag"
        dense
        dense-options
        filled
        size="sm"
        map-options
        emit-value
        option-label="label"
        option-value="value"
        clearable
        hide-bottom-space
        :options="tagOptions"
        :placeholder="msg('tags.picker.placeholder.copy')"
        class="col"
        @update:model-value="onFilterPick"
      >
        <template v-slot:prepend>
          <q-icon size="xs" name="local_offer" />
        </template>

        <template v-slot:no-option>
          <q-item>
            <q-item-section class="text-grey">
              {{ msg('tags.picker.noOptions.copy') }}
            </q-item-section>
          </q-item>
        </template>
      </q-select>

      <div class="col">
        <q-select
          v-model="attachName"
          dense
          dense-options
          filled
          size="sm"
          use-input
          hide-selected
          fill-input
          input-debounce="0"
          new-value-mode="add-unique"
          map-options
          emit-value
          option-label="label"
          option-value="value"
          hide-bottom-space
          :options="tagOptions"
          :placeholder="msg('tags.attach.placeholder.copy')"
          :disable="selectedNoteId === null"
          class="full-width"
          @new-value="onNewAttachName"
          @update:model-value="onAttachModel"
        >
          <template v-slot:prepend>
            <q-icon size="xs" name="sell" />
          </template>
        </q-select>

        <!-- THE REASON A DISABLED ATTACH IS DISABLED, in the SAME words a pick-less attach prints (the row
         `../tags/useTagPanel.ts` asks too) -- carried on a tooltip and not in the field's bottom strip, because that strip is
         what made this row 68 px tall against the search row's 40. -->
        <q-tooltip v-if="selectedNoteId === null">{{ msg('tags.attach.noSelection.copy') }}</q-tooltip>
      </div>

      <!-- THE MANAGER'S DOOR, 2026-11-09, on the owner's word "ok implement it": one button, opening
         `TagManageDialog.vue`, which is where a tag's own name is renamed, its day/night pair is chosen from the eight
         `../features/tags/tagColourPairs.ts` offers, and the tag is marked inactive. It sits IN this row and not in the
         notes table because a tag is not a note fact: the same tag sits on many rows, and the row's chip is the link,
         not the tag. The glyph name is read out of the installed icon set and not recalled --
         `node_modules/quasar/icon-set/material-icons.js:22` spells `tune` for Quasar's own colour-picker control, so it
         is a name the font this application imports can draw. The word the button carries is one dictionary row, asked
         twice (its accessible name and its tooltip), and the tooltip is here because the icon alone would be a glyph
         with no meaning in any locale. It is a `col-auto` child of the row, which is the class Quasar sizes by CONTENT:
         `quasar.css:10019-10022` hands a `.row > .col-auto` `width: auto; min-width: 0; max-width: 100%` and `:10032-10034`
         gives `.col-auto` `flex: 0 0 auto` - so this button takes its own width and the two `col` controls share what is
         left, which is the same mechanism section 53 measured for a child that carried NO column class at all. -->
      <div class="col-auto">
        <q-btn
          dense
          flat
          no-caps
          size="sm"
          icon="tune"
          :aria-label="msg('tags.manage.open.copy')"
          @click="openTagManager"
        >
          <q-tooltip>{{ msg('tags.manage.open.copy') }}</q-tooltip>
        </q-btn>
      </div>
    </div>

    <!-- OUTSIDE THE ROW AND INSIDE THE FLAG, 2026-11-09: a Quasar dialog is teleported beside `body` and is not laid out
         inside its parent, but it is still a child of it for rendering -- so this mount sits outside the flex row (a hidden
         portal anchor would otherwise be a fourth child of a row whose gutter pads every child) and inside the flag's
         `v-if` (OFF answers the shipped screen: the dialog cannot be opened because nothing that opens it is rendered).
         It carries NO prop and NO handler: it reads the one open boolean from the store through `useTagPanel`, exactly as
         this row does, and `TagManageDialog.test.ts` pins that the mount carries nothing. -->
    <TagManageDialog />
  </template>
</template>

<script lang="ts">
/* THE ONE TAG CONTROL OF THIS APPLICATION, 2026-11-09 (`P8` line 899 STAGE 2, the owner's word "start the job"). Its
 * props are the browse model it is handed by `BrowseChrome.vue` for exactly one reason - this chrome's own rule is that
 * it creates no state and calls no composable, so the composables live in the children that need them - and it reads two
 * stores through `useTagPanel`, which is the file that owns the asking and the flag read.
 *
 * WHY THIS COMPONENT IS MOUNTED BESIDE THE SEARCH AND NOT INSIDE `SearchBar.vue`: `SearchBar` is a component with one
 * owner for one fact already - its own model is the typed text, its options belong to `useSearch`, and its file carries a
 * long measured record of what Quasar's `q-select` does on blur, on Tab and on a pick, including the `@filter`-as-event
 * finding. Bolting a second behaviour onto that control would put a tag filter inside the search text, which is not what
 * the ruling asks (the tag filter and the search ask two different questions and the backend answers them at two
 * different addresses: `GET /tags/notes?tag=` and `GET /notes/search?query=`). Beside it, the search keeps everything it
 * is and this row owns only tags. */
import { defineComponent, ref } from 'vue';

import TagManageDialog from './TagManageDialog.vue';
import { msg } from '../i18n/messages';
import { useTagPanel } from '../features/tags/useTagPanel';
import { useNotesStore } from '../stores/notesStore';
import { useTagsStore } from '../stores/tagsStore';

export default defineComponent({
  name: 'TagPickerBar',

  components: { TagManageDialog },

  setup() {
    const tagsStore = useTagsStore();
    const notesStore = useNotesStore();
    const tagPanel = useTagPanel({ tagsStore, notesStore });

    /** Always empty: the attach control's value is an ACTION, not a state. Quasar hands the typed word to `@new-value`,
     *  this file asks the write, and the model is cleared again so the box is ready for the next word. */
    const attachName = ref<string | null>(null);

    const onFilterPick = (name: string | null) => {
      tagPanel.setFilter(typeof name === 'string' && name !== '' ? name : null);
    };

    /** TYPE IT AND IT EXISTS, then it is on the row the table is picking. `done(mode)` is Quasar's own gate on whether
     *  the typed word enters its model: the model is cleared by this file either way (`attachName.value = null`), so the
     *  box never keeps a word whose write was refused. A refusal - the 5-per-note cap, the 50-name cap, a name clash, a
     *  blank name - is printed by `useTagPanel` from the backend's own `detail` and writes nothing. */
    /* THE ORDER WAS WRONG AND IT IS HALF OF WHY THE ATTACH DID NOTHING, 2026-11-10 (`P8` working session 46, the owner's
     * words verbatim: "Fix the issues !" then "Case: I select a note, adding a tag does not work at all !"). The block above
     * spells Quasar's callback `done(mode)`; that sentence stands as written and is WRONG, and the correction is here in new
     * text beside it. Quasar 2.35.2 spells it `done(val, mode)` -- `node_modules/quasar/src/components/select/QSelect.js:
     * 1011-1035`, where `mode` falls back to `props.newValueMode` at `:1016` and the FIRST argument goes to `add(opt, unique)`
     * at `:578-588`, which emits `update:modelValue` with it -- so `done('add-unique')` handed the MODE where the VALUE belongs
     * and put the literal word `add-unique` into the model. Measured cost of that fault alone: 0 request, 0 write. */
    const onNewAttachName = (
      typed: string,
      // The callback's type is spelled the way the installed Quasar spells it (`quasar/dist/types/index.d.ts`, the `doneFn` of
      // the `newValue` handler: `item?: any` and a MODE that is one of `'toggle' | 'add' | 'add-unique'`). A wider `string` here
      // is REFUSED by `npm run typecheck` (measured at this stop: TS2322 on this line) -- said because the first draft of this
      // handler wrote `mode?: string` and paid for it with a red run of this hand's own.
      done: (item?: string | null, mode?: 'toggle' | 'add' | 'add-unique') => void,
    ) => {
      const name = typeof typed === 'string' ? typed.trim() : '';

      // Value first, mode second -- the order the installed Quasar reads. A blank word hands Quasar nothing, which is its
      // own `val === void 0 || val === null` return at `:1019` and asks nothing here.
      done(name === '' ? null : name, 'add-unique');
    };

    /* THE OTHER HALF, AND THE ONE ROUTE THIS ROW NOW HAS: THE MODEL. Measured in HIS OWN TAB with
     * `C:/msys64/tmp/p8_r1004_read_firefox_state.mjs` + `_expr.mjs` (a DOM and computed-style read only -- 0 click, 0 key,
     * 0 `input.*` command, 0 fetch, 0 cookie read, his tab neither navigated nor closed): the attach stood NOT disabled
     * (`aria-disabled` null, no `disabled` class, 624 x 40), his table drew its 1 row with the note row carrying class
     * `selected`, the chips on it were COMICS and TEST2, the pager read `1-1 of 1` -- AND THE ATTACH BOX WAS STILL HOLDING
     * THE WORD HE HAD TYPED: `inputValue "TEST1"`. Nothing had been written. WHY, read off the same installed Quasar: its
     * Enter handler tries the HIGHLIGHTED OPTION FIRST (`:995-1009`, `optionIndex.value !== -1 && optionIndex.value <
     * optionsLength`, exempted only by `!(newValueModeValid && userInputValue && optionIndexFromModel)`, and
     * `optionIndexFromModel` means the highlight mirrors the MODEL -- not a word the user typed), and only AFTER that does it
     * reach the `newValueModeValid` branch that emits `newValue` (`:1010-1035`). THE ATTACH'S OPTIONS ARE HIS OWN TAGS
     * (`:options="tagOptions"`), so a name the account ALREADY HAS takes the FIRST branch: the option is chosen, `@new-value`
     * NEVER FIRES, and no write was ever asked -- which is the ruled bring-back ("type the same word again") failing on the
     * one name he had just detached. WHAT CHANGES: the model is now the single route. Whatever lands in it -- an option picked
     * from the list, a typed word that matches one, or a word Quasar created because it is new -- reaches ONE handler, which
     * clears the model (the model stays an action and never a state, as the block above already claims) and asks the write
     * ONCE. WHAT DOES NOT CHANGE: no address, no request, no prop, no dictionary row in any of the nine locales. */
    const onAttachModel = async (value: string | null) => {
      const name = typeof value === 'string' ? value.trim() : '';

      attachName.value = null;

      if (name === '') {
        return;
      }

      await tagPanel.attachToSelectedNote(name);
    };

    // THE PICKER'S LIST, asked when this row is built. The chips of the note rows are asked by the notes panel's own
    // request path (`useBrowseTreeWiring.ts`), not here - one owner for the notes page, and the chips belong to it.
    tagPanel.loadTags();

    /* THE DECORATION IS GONE, AND IT IS NAMED RATHER THAN QUIETLY DELETED (2026-11-09, `P8` line 899 STAGE 2, the wiring act).
     * This file used to import the browse model composable and read it for NO name at all - a line the previous stop left, and
     * the kind of line that makes a reader hunt for a browse dependency that is not there. What this row needs from the browse
     * side is the notes table's PICK, and that pick has ONE owner - `useNotesStore`, which is what `useTagPanel` reads it out of
     * (`selectedNoteId`, handed up below). THE CLAIM IS NOW PINNED AS AN ABSENCE in `TagPickerBar.test.ts`: this file imports
     * that module ZERO times and holds no statement whose whole job was to keep an unused import alive -- pinned as an absence
     * so the next hand does not put the decoration back. The word `useBrowseModel` is not spelled anywhere in this file, which
     * is what makes those counts safe to take with a plain needle (gotcha G50, and this file's own header quotes no line a test
     * looks for). */

    /* THE THIRD CONTROL OF THIS ROW, AND THE ONE MODEL THAT WAS A COPY, both 2026-11-09 (`P8` working session 35, the
     * owner's words "There is nothing to edit a tag, or set the colors of tag" then "ok implement it").
     *
     * THE BUTTON IS THE THIRD CONTROL and it opens one thing: `TagManageDialog.vue`, mounted below this row and carrying
     * nothing. Rename, colour and mark-inactive had addresses, tests and a gate since `9674fac` and no control on any
     * screen, and the blocker - the eight day/night pairs were never ruled - is ruled now, in
     * `../features/tags/tagColourPairs.ts`, on his word.
     *
     * THE FILTER MODEL IS NO LONGER A REF, and this is a CORRECTION written in new text rather than an edit of the
     * paragraph above, which still says this file holds no state of its own beyond what a control must hold to draw
     * itself. That paragraph was true of the REF and false of the FACT it copied: `pickedFilter` was initialised from
     * `tagPanel.filterTag` ONCE, at build time, and nothing moved it when the store's own name moved. Now the store's
     * `filterTag` is drawn directly, so a rename that moves the filtered name (see `renameTag` in
     * `../features/tags/useTagPanel.ts`) and a mark-inactive that clears it both move the control, and no control on this
     * screen can hold a word the store has left behind. THE COST IS A TEST PIN, said because it is a price and not a
     * free win: `TagPickerBar.test.ts` used to count two typed refs and no derived value in this file, and it now counts
     * one typed ref and no derived value - the attach keeps its ref, because an attach's value is an action that must be
     * cleared, not a fact with an owner. The needles behind those two numbers are deliberately not spelled here, so that
     * this comment is not counted by the test that reads the file (G50). */

    return {
      msg,
      tagsScreenEnabled: tagPanel.tagsScreenEnabled,
      tagOptions: tagPanel.tagOptions,
      selectedNoteId: tagPanel.selectedNoteId,
      filterTag: tagPanel.filterTag,
      attachName,
      onFilterPick,
      onNewAttachName,
      onAttachModel,
      openTagManager: tagPanel.openTagManager,
    };
  },
});
</script>
