<template>
  <div class="row q-mt-sm">
    <q-input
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

      <q-menu v-if="filteredSuggestions.length > 0">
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
import { defineComponent, PropType, computed } from 'vue';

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

    // q-input types its model-value payload as string | number | null (TS2322 otherwise)
    const onInput = (val: string | number | null) => {
      emit('search', val === null || val === undefined ? '' : String(val));
    };

    const selectItem = (item: SuggestionItem) => {
      emit('select', item);
    };

    return {
      localQuery,
      onInput,
      selectItem,
    };
  },
});
</script>
