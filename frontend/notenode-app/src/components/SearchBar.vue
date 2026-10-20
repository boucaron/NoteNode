<template>
  <div class="row q-mt-sm">
    <q-input
      ref="searchInput"
      filled
      debounce="300"
      dense
      v-model="localQuery"
      placeholder="Search notes..."
      class="col"
      @update:model-value="onInput"
    >
      <template v-slot:prepend>
        <q-icon size="xs" name="search" />
      </template>

      <q-menu v-if="filteredSuggestions.length > 0" v-model="suggestionsOpen" no-focus>
        <q-list padding>
          <q-item v-for="o in filteredSuggestions" :key="o.label" clickable @click="selectItem(o)">
            <q-item-section avatar>
              <q-icon :name="getIcon(o)" :color="o.loaded ? 'positive' : ''" />
            </q-item-section>

            <q-item-section>
              {{ o.label }}
            </q-item-section>
          </q-item>
        </q-list>
      </q-menu>
    </q-input>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, ref } from 'vue';

/* P4.3: the two props this component takes from the search feature are now the model itself -
   `models/SuggestionItem.ts` (a node row or a note row, told apart by `type`) - instead of `any`.
   The renderer did not change: same q-input, same q-menu, same colour-by-state on the glyph. */
import type { SuggestionItem } from '../models/SuggestionItem';

export default defineComponent({
  name: 'SearchBar',

  props: {
    modelValue: {
      type: String,
      required: true,
    },

    filteredSuggestions: {
      type: Array as PropType<SuggestionItem[]>,
      default: () => [],
    },

    getIcon: {
      type: Function as PropType<(item: SuggestionItem) => string>,
      required: true,
    },
  },

  emits: ['update:modelValue', 'search', 'select'],

  setup(props, { emit }) {
    const localQuery = computed({
      get: () => props.modelValue,
      set: (val: string) => emit('update:modelValue', val),
    });

    /* 📌 D-6 fix (found by the user during the P4.3 browser check): the q-menu used to have no model at
       all - Quasar opened it from a click on its anchor (the q-input) and nothing ever closed it, so a
       picked suggestion left the dropdown hanging open over the row it had just been used on. It is now
       a controlled menu: typing opens it, picking a row closes it, and Esc / click-out keep closing it
       the way Quasar already did (QMenu emits its side of `v-model`, so the two stay in sync). Quasar's
       `auto-close` prop is the other way to get this; a model is used instead because the menu is also
       rendered with `v-if` on the suggestion list, and `useModelToggle` shows a menu that mounts with its
       model already true - which is what keeps the dropdown coming back on the next keystroke without the
       user having to click the input again. */
    const suggestionsOpen = ref(false);

    /* 📌 D-15 fix (found by the user during the `P4.collapse-2` pre-check, 2026-10-20): the dropdown took the caret
       out of the search field while the user was still typing. `v-model` on the menu is what D-6 added, and it made
       the menu OPEN FROM TYPING; Quasar 2.35.1 `QMenu` takes focus whenever its portal opens unless `noFocus` is set
       — `usePortalRefocus(props, () => !props.noFocus && !hoverShown && portalIsOpening())`
       (`quasar/src/components/menu/QMenu.js:195-197`, props at `:84 noRefocus` / `:85 noFocus`). So ~300 ms into a
       pause (the `q-input` `debounce`) the input lost focus with Enter never pressed.
       `no-focus` is the fix, and it is safe here for a measured reason: QMenu arms Esc + click-out on `showing`, not
       on focus (`QMenu.js:258-266`), so dismissing still works. The refocus below is the other half of the same
       defect: a `q-item clickable` is focusable, so picking a row blurs the field, and with the menu no longer taking
       focus Quasar captures no refocus target (`use-portal-refocus.js:31-33`, `skip === true` → `refocusTarget = null`)
       and nothing brought the caret back. `focus()` is Quasar's public method — `QField` assigns it onto the component
       proxy (`use-field.js:797  Object.assign(proxy, { focus, blur })`) — and it queues through `addFocusFn`, so it
       lands after the click. */
    const searchInput = ref<{ focus: () => void } | null>(null);

    // q-input types its model-value payload as string | number | null (TS2322 otherwise)
    const onInput = (val: string | number | null) => {
      suggestionsOpen.value = true;
      emit('search', val === null || val === undefined ? '' : String(val));
    };

    const selectItem = (item: SuggestionItem) => {
      suggestionsOpen.value = false;
      emit('select', item);
      // D-15: the picked row is focusable, so hand the caret back to the field (see the note above)
      searchInput.value?.focus();
    };

    return {
      localQuery,
      suggestionsOpen,
      searchInput,
      onInput,
      selectItem,
    };
  },
});
</script>
