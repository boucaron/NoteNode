<template>
  <!-- THE TAG PICKER, beside the search (docs/P8-PLAN.md section 40's shape: "the tag picker that filters what is on
       screen stays IN the first version, because without it a tag does nothing"). ONE row, THREE controls, no state of
       its own beyond what a control must hold to draw itself: the tag list, the filter value and the note the table is
       picking all belong to stores this row reads (D26 rule 2), and every request goes through `useTagPanel.ts`.

       THE ROW IS NOT RENDERED AT ALL when the flag is off - `v-if="tagsScreenEnabled"`, one read of one key, in
       `useTagPanel.ts`, for the whole tag screen (`ASK 112`): OFF answers the shipped screen exactly as it was before
       tags existed, and nothing in this row issues a request.

       THE FIRST CONTROL FILTERS, THE SECOND ATTACHES, and they are two controls because they ask two different
       questions. The filter picks a name this account already has (single-select, no typing of a new one - filtering by
       a tag that does not exist would be a page of nothing). The attach accepts a name the account may not have yet,
       because open creation is ruled: type a word and the tag exists. THE ATTACH IS DISABLED until a note row is picked
       - `:disable="selectedNoteId === null"` - and its hint says why, because an attach with no row is a write with no
       subject, and the same app already refuses a trash action with no picked row rather than inventing one.

       THE QUASAR HALFS, MEASURED ON THE INSTALLED VERSION (`node_modules/quasar/src/components/select/QSelect.js`,
       quasar 2.35.2):
        - `new-value-mode` is a declared prop (:136) and the Enter-on-a-typed-value path is `emit('newValue',
          inputValue, done)` (:1033), guarded by `newValueModeValid` (:820-822) - that is what lets a typed word become
          a value WITHOUT a `@filter` handler. `mode` defaults to `props.newValueMode` (:1016). `add-unique` is the mode
          this row uses: the options are the caller's own tags, and a duplicate of a stored word is the SAME tag, which
          `TagService#createTag` answers by reusing the row.
        - `@new-value` in a template compiles to the vnode prop `onNewValue`, the camelCase key `emit('newValue', ...)`
          looks a handler up as; the `@filter` kebab-form lesson SearchBar.vue learned does not bite here.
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
       are browser questions. QUASAR'S DARK MODE DOES TURN ON in this app - the host View menu's Day Mode / Night Mode
       rows (`src/features/ui/menuGroupsScreenAndSession.ts`) run `useLayoutPanels.ts`'s `dayMode` / `nightMode`
       handlers, which move Quasar's `Dark` plugin and put `body--dark` on `<body>` (RE-TAKEN 2026-12-22: the claim
       here stood the other way, "does not turn dark mode on", while `useLayoutPanels.ts`'s two handlers already
       moved the plugin) - so the NIGHT face of a stored pair does paint; `src/style.css` carries the
       `body.body--dark .tag-chip` rule that does it. -->
  <!-- TWO LAYOUT ACTS, 2026-11-09, on the owner's word ("the layout sucks fix it", then "Reduce the gap between the
       search bar and the tag part vertically"), measured in his Firefox at innerWidth 1280: this ROW stood 68 px tall
       against the search row's 40 with its two controls unlevel, the attach's `offer` glyph spilled its 24 px prepend
       slot (clientWidth 24, scrollWidth 54), and the both-axes gutter class added 8 px of top padding to every child
       (`quasar.css` lines 9934-9943), leaving a 16 px vertical gap to the search row. The row now spells its dictionary
       rows as placeholders like `SearchBar.vue`, uses the column-only gutter class, carries the disabled attach's
       dictionary row as a tooltip instead of a reserved bottom strip, and uses the 24 px `sell` glyph. UNCHANGED, and
       still counted by `TagPickerBar.test.ts`: the flag render, the two controls, the clear button, the add-unique
       typing, the disabled state, the dictionary asks and the `sell` glyph. -->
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
         `node_modules/quasar/icon-set/material-icons.js:22` spells `tune` for Quasar's own colour-picker control. The
         word the button carries is one dictionary row, asked twice (its accessible name and its tooltip), because the
         icon alone would be a glyph with no meaning in any locale. It is a `col-auto` child of the row, the class
         Quasar sizes by CONTENT (`quasar.css:10019-10022`, `:10032-10034`: `.col-auto` gets `flex: 0 0 auto`) - so this
         button takes its own width and the two `col` controls share what is left. -->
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
 * WHY THIS COMPONENT IS MOUNTED BESIDE THE SEARCH AND NOT INSIDE `SearchBar.vue`: the search is one component with one
 * fact already - its model is the typed text, its options belong to `useSearch`. Bolting a second behaviour onto that
 * control would put a tag filter inside the search text, which is not what the ruling asks (the tag filter and the
 * search ask two different questions and the backend answers them at two different addresses: `GET /tags/notes?tag=`
 * and `GET /notes/search?query=`). Beside it, the search keeps everything it is and this row owns only tags. */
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

    /** TYPE IT AND IT EXISTS, then it is on the row the table is picking. `done(val, mode)` is Quasar's own gate on whether
     *  the typed word enters its model: the model is cleared by this file either way (`attachName.value = null`), so the
     *  box never keeps a word whose write was refused. A refusal - the 5-per-note cap, the 50-name cap, a name clash, a
     *  blank name - is printed by `useTagPanel` from the backend's own `detail` and writes nothing. */
    /* THE ORDER WAS WRONG AND IT IS HALF OF WHY THE ATTACH DID NOTHING, 2026-11-10 (owner: "adding a tag does not work
     * at all !"): `done('add-unique')` handed the MODE where the VALUE belongs and put the literal word `add-unique`
     * into the model - measured cost of that fault alone: 0 request, 0 write. Quasar 2.35.2 spells it `done(val, mode)`
     * (`node_modules/quasar/src/components/select/QSelect.js:1011-1035`; `mode` falls back to `props.newValueMode` at
     * `:1016`, and the FIRST argument goes to `add(opt, unique)` at `:578-588`, which emits `update:modelValue` with it). */
    const onNewAttachName = (
      typed: string,
      // The callback's type is spelled the way the installed Quasar spells it (`quasar/dist/types/index.d.ts`, the `doneFn` of
      // the `newValue` handler: `item?: any` and a MODE that is one of `'toggle' | 'add' | 'add-unique'`). A wider `string`
      // here is refused by `npm run typecheck` (TS2322).
      done: (item?: string | null, mode?: 'toggle' | 'add' | 'add-unique') => void,
    ) => {
      const name = typeof typed === 'string' ? typed.trim() : '';

      // Value first, mode second -- the order the installed Quasar reads. A blank word hands Quasar nothing, which is its
      // own `val === void 0 || val === null` return at `:1019` and asks nothing here.
      done(name === '' ? null : name, 'add-unique');
    };

    /* THE OTHER HALF, AND THE ONE ROUTE THIS ROW NOW HAS: THE MODEL. Measured in the owner's tab (a DOM and
     * computed-style read only, nothing written): the attach stood NOT disabled, the row was picked, and the attach box
     * was still holding the typed word - nothing had been written. WHY, read off the same installed Quasar: its Enter
     * handler tries the HIGHLIGHTED OPTION FIRST (`QSelect.js:995-1009`; `optionIndexFromModel` means the highlight
     * mirrors the MODEL - not a word the user typed), and only AFTER that does it reach the `newValueModeValid` branch
     * that emits `newValue` (`:1010-1035`). THE ATTACH'S OPTIONS ARE THE ACCOUNT'S OWN TAGS (`:options="tagOptions"`),
     * so a name the account ALREADY HAS takes the FIRST branch: the option is chosen, `@new-value` NEVER FIRES, and no
     * write was ever asked. WHAT CHANGES: the model is now the single route. Whatever lands in it -- an option picked
     * from the list, a typed word that matches one, or a word Quasar created because it is new -- reaches ONE handler,
     * which clears the model (the model stays an action and never a state, as the block above already claims) and asks
     * the write ONCE. WHAT DOES NOT CHANGE: no address, no request, no prop, no dictionary row in any of the nine locales. */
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

    /* THE DECORATION IS GONE, AND IT IS NAMED RATHER THAN QUIETLY DELETED (2026-11-09, `P8` line 899 STAGE 2, the wiring
     * act): this file used to import the browse model composable and read it for NO name at all - a line the previous
     * stop left, and the kind of line that makes a reader hunt for a browse dependency that is not there. What this row
     * needs from the browse side is the notes table's PICK, and that pick has ONE owner - `useNotesStore`, which is what
     * `useTagPanel` reads it out of (`selectedNoteId`, handed up below). THE CLAIM IS PINNED AS AN ABSENCE in
     * `TagPickerBar.test.ts`, so the next hand does not put the decoration back.
     *
     * THE THIRD CONTROL OF THIS ROW, AND THE ONE MODEL THAT WAS A COPY, both 2026-11-09 (the owner's words "There is
     * nothing to edit a tag, or set the colors of tag" then "ok implement it"). The button opens
     * `TagManageDialog.vue`, mounted below this row and carrying nothing: rename, colour and mark-inactive had
     * addresses, tests and a gate and no control on any screen, and the eight day/night pairs are now ruled in
     * `../features/tags/tagColourPairs.ts`. The filter model is no longer a copy: `pickedFilter` was initialised from
     * `tagPanel.filterTag` ONCE, at build time, and nothing moved it when the store's own name moved. Now the store's
     * `filterTag` is drawn directly, so a rename that moves the filtered name (see `renameTag` in
     * `../features/tags/useTagPanel.ts`) and a mark-inactive that clears it both move the control, and no control on this
     * screen can hold a word the store has left behind. The attach keeps its ref, because an attach's value is an action
     * that must be cleared, not a fact with an owner. */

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
