<template>
  <!-- DESKTOP MODE -->
  <div v-if="mode === 'desktop'" class="row q-gutter-sm items-center">
    <q-btn-dropdown
      v-for="menu in items"
      :key="menu.label"
      flat dense round
      :icon="menu.icon"
      :label="menu.label"
      auto-close
      size="sm"
    >
      <q-list padding class="q-pa-none text-caption">
        <q-item
          v-for="item in menu.items"
          :key="item.label"
          dense
          clickable
          class="q-pa-xs"
          @click="run(item)"
        >
          <q-item-section avatar>
            <q-icon :name="item.icon" size="16px" />
          </q-item-section>

          <q-item-section class="text-caption">
            {{ item.label }}
          </q-item-section>
        </q-item>
      </q-list>
    </q-btn-dropdown>
  </div>

  <!-- MOBILE MODE -->
  <q-list v-else padding>
    <q-expansion-item
      v-for="menu in items"
      :key="menu.label"
      :icon="menu.icon"
      :label="menu.label"
      expand-separator
    >
      <q-list dense>
        <q-item
          v-for="item in menu.items"
          :key="item.label"
          clickable
          v-ripple
          @click="run(item)"
        >
          <q-item-section avatar>
            <q-icon :name="item.icon" />
          </q-item-section>

          <q-item-section>
            {{ item.label }}
          </q-item-section>
        </q-item>
      </q-list>
    </q-expansion-item>
  </q-list>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';

type MenuItem = {
  label: string;
  icon: string;
  command?: () => void;
};

type MenuGroup = {
  label: string;
  icon: string;
  items: MenuItem[];
};

export default defineComponent({
  name: 'MenuRenderer',

  props: {
    mode: {
      type: String as PropType<'desktop' | 'mobile'>,
      required: true
    },
    items: {
      type: Array as PropType<MenuGroup[]>,
      required: true
    }
  },

  setup() {
    const run = (item: MenuItem) => {
      item.command?.();
    };

    return { run };
  }
});
</script>