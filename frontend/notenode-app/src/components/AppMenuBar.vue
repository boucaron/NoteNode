<template>
  <div class="row q-gutter-sm items-center">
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
          dense
          clickable
          class="q-pa-xs"
          @click="onItemClick(item)"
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
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue'

type MenuItem = {
  label: string
  icon: string
  command?: () => void
}

type MenuGroup = {
  label: string
  icon: string
  items: MenuItem[]
}

export default defineComponent({
  name: 'AppMenuBar',

  props: {
    menus: {
      type: Array as PropType<MenuGroup[]>,
      required: true
    }
  },

  setup() {
    const onItemClick = (item: MenuItem) => {
      item.command?.()
    }

    return {
      onItemClick
    }
  }
})
</script>