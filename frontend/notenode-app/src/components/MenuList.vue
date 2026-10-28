<template>
  <!-- P3.3 (decision D15): ONE menu component for both surfaces.
       It replaces AppMenuBar.vue (desktop toolbar) and MenuRenderer.vue (mobile drawer), which
       duplicated each other - MenuRenderer's `mode === 'desktop'` branch was dead code because
       the only call site passed mode="mobile". Both took the same shape of data and both ignored
       `item.tooltip`; this one renders it. -->

  <!-- ASK 29 (your word of 2026-10-28): an entry whose `disable` thunk answers true is drawn greyed and marked, in
       both surfaces, by Quasar's own `q-item` disable - it is not removed from its group. `runItem` below refuses the
       same entry, for the measured reason written in the script block. -->
  <!-- variant="bar": the desktop toolbar, one dropdown per group (was <AppMenuBar>) -->
  <div v-if="variant === 'bar'" class="row q-gutter-sm items-center">
    <q-btn-dropdown
      v-for="menu in menus"
      :key="menu.label"
      flat
      dense
      round
      :icon="menu.icon"
      :label="menu.label"
      auto-close
      size="sm"
    >
      <q-list padding class="q-pa-none text-caption">
        <q-item
          v-for="item in menu.items"
          :key="item.label"
          v-ripple
          dense
          clickable
          :disable="isDisabled(item)"
          class="q-pa-xs"
          @click="runItem(item)"
        >
          <q-item-section avatar>
            <q-icon :name="item.icon" size="16px" />
          </q-item-section>

          <q-item-section class="text-caption">
            {{ item.label }}
          </q-item-section>

          <!-- The hint the model always had and no component ever showed. QItem + QTooltip is
               the Quasar pattern: the tooltip anchors to the parent (the q-item) on hover.
               On a touch surface there is no hover, which is why the drawer variant below keeps
               the label self-explanatory and the hint is a nice-to-have there. -->
          <q-tooltip v-if="item.tooltip">{{ item.tooltip }}</q-tooltip>
        </q-item>
      </q-list>
    </q-btn-dropdown>
  </div>

  <!-- variant="drawer": the mobile drawer, one expansion item per group (was <MenuRenderer mode="mobile">) -->
  <q-list v-else padding>
    <q-expansion-item v-for="menu in menus" :key="menu.label" :icon="menu.icon" :label="menu.label" expand-separator>
      <q-list dense>
        <q-item
          v-for="item in menu.items"
          :key="item.label"
          v-ripple
          clickable
          :disable="isDisabled(item)"
          @click="runItem(item)"
        >
          <q-item-section avatar>
            <q-icon :name="item.icon" />
          </q-item-section>

          <q-item-section>
            {{ item.label }}
          </q-item-section>

          <q-tooltip v-if="item.tooltip">{{ item.tooltip }}</q-tooltip>
        </q-item>
      </q-list>
    </q-expansion-item>
  </q-list>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';

import type { MenuGroup, MenuItem } from '../models/MenuModel';

export default defineComponent({
  name: 'MenuList',

  props: {
    variant: {
      type: String as PropType<'bar' | 'drawer'>,
      required: true,
    },
    menus: {
      type: Array as PropType<MenuGroup[]>,
      required: true,
    },
  },

  setup() {
    /* THE GREY-OUT, in two parts, both reading the entry's own thunk and nothing else.
     *
     * `:disable` is Quasar's own prop and it does the visible half by itself, measured in
     * `node_modules/quasar/src/components/item/QItem.js`: `:76` `isClickable = computed(() => !props.disable &&
     * isActionable.value)`, `:110` adds the `disabled` class and drops the clickable / cursor-pointer classes, `:196-199`
     * binds no click handler at all and sets `aria-disabled="true"` instead. `getContent()` renders the slot children
     * either way, so a greyed entry keeps its label, its icon and its `q-tooltip` - which is what your answer 29c asks
     * for: disabled, still there, still named.
     *
     * `runItem` refuses too, and that is not a second rule - it is the same thunk, asked twice for two different jobs.
     * The reason it has to be asked here is measured rather than assumed: this file's `@click="runItem(item)"` is not a
     * Quasar prop, it is a fall-through attribute, and Vue attaches fall-through attributes to the child's root element
     * (`QItem.js` declares no `inheritAttrs: false` and never reads `useAttrs()`), so the handler this template writes
     * survives `disable` on the element even though Quasar has stopped binding its own. Dropping the guard would leave
     * a greyed row that still opens its dialog. */
    const isDisabled = (item: MenuItem) => item.disable?.() === true;

    const runItem = (item: MenuItem) => {
      if (isDisabled(item)) {
        return;
      }

      item.command?.();
    };

    return { isDisabled, runItem };
  },
});
</script>
