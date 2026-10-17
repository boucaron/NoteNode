<template>
  <!-- P3.3 (decision D15): ONE menu component for both surfaces.
       It replaces AppMenuBar.vue (desktop toolbar) and MenuRenderer.vue (mobile drawer), which
       duplicated each other - MenuRenderer's `mode === 'desktop'` branch was dead code because
       the only call site passed mode="mobile". Both took the same shape of data and both ignored
       `item.tooltip`; this one renders it. -->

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
    <q-expansion-item
      v-for="menu in menus"
      :key="menu.label"
      :icon="menu.icon"
      :label="menu.label"
      expand-separator
    >
      <q-list dense>
        <q-item
          v-for="item in menu.items"
          :key="item.label"
          v-ripple
          clickable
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
import { defineComponent, PropType } from 'vue'

import type { MenuGroup, MenuItem } from '../models/MenuModel'

export default defineComponent({
  name: 'MenuList',

  props: {
    variant: {
      type: String as PropType<'bar' | 'drawer'>,
      required: true
    },
    menus: {
      type: Array as PropType<MenuGroup[]>,
      required: true
    }
  },

  setup() {
    const runItem = (item: MenuItem) => {
      item.command?.()
    }

    return { runItem }
  }
})
</script>
