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
        <!-- P8 ROW `R8.3` (2026-11-07, the owner's word "Ok I want a submenu for the languages and you move all
             inside"): ONE LEVEL DEEPER, and still ONE component - `MenuItem.items` (`../models/MenuModel.ts`) is the
             only field this needed, and this component still holds NO state (D15: one component, drawn twice).
             A PARENT ROW IS NOT A PRESS: it carries no `command` by the rule `MenuModel.ts` writes, so it gets no
             `@click` and no `v-ripple` - Quasar opens what hangs off it. Its children are drawn the way every other
             entry here is drawn: clickable, grey-out bound, tooltip rendered when the model carries one. -->
        <template v-for="item in menu.items" :key="item.label">
          <q-item v-if="hasSubmenu(item)" :disable="isDisabled(item)" class="q-pa-xs">
            <q-item-section avatar>
              <q-icon :name="item.icon" size="16px" />
            </q-item-section>

            <q-item-section class="text-caption">
              {{ item.label }}
            </q-item-section>

            <q-tooltip v-if="item.tooltip">{{ item.tooltip }}</q-tooltip>

            <!-- THE OPENING, Quasar's own and measured in `node_modules/quasar/src/components/menu/QMenu.js`: the
                 `hover` prop (`:105` `...useHoverProps`, defined in
                 `composables/private.use-hover/use-hover.js:4-8` as `hover`, `hover-delay` default 0 and
                 `hover-hide-delay` default 150) wires `hoverShow` / `hoverHide` onto the menu's ANCHOR
                 (`QMenu.js:167-180`) and wires `pointerenter` / `pointerleave` on the popup content too
                 (`:504-516`), so the pointer can travel from the row into the list without the list closing under it,
                 and a nested menu tells its ancestor menu when the pointer leaves it (`:317-331`, `:550-553`).
                 `context-menu` is the RIGHT-CLICK / long-press open and NOT this one
                 (`composables/private.use-anchor/use-anchor.js:262-275`), named because it is the prop a later hand
                 would reach for. WHAT NO TEST IN THIS REPOSITORY CAN PIN: that the hover opens it, that a pick closes
                 the dropdown, and what any of it looks like - `vitest.config.ts` runs `environment: 'node'`, there is
                 no pointer and no DOM here. That is the owner's browser reading. -->
            <q-menu hover>
              <q-list padding class="q-pa-none text-caption">
                <q-item
                  v-for="child in submenuOf(item)"
                  :key="child.label"
                  v-ripple
                  dense
                  clickable
                  :disable="isDisabled(child)"
                  class="q-pa-xs"
                  @click="runItem(child)"
                >
                  <q-item-section avatar>
                    <q-icon :name="child.icon" size="16px" />
                  </q-item-section>

                  <q-item-section class="text-caption">
                    {{ child.label }}
                  </q-item-section>

                  <q-tooltip v-if="child.tooltip">{{ child.tooltip }}</q-tooltip>
                </q-item>
              </q-list>
            </q-menu>
          </q-item>

          <q-item v-else v-ripple dense clickable :disable="isDisabled(item)" class="q-pa-xs" @click="runItem(item)">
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
        </template>
      </q-list>
    </q-btn-dropdown>
  </div>

  <!-- variant="drawer": the mobile drawer, one expansion item per group (was <MenuRenderer mode="mobile">) -->
  <q-list v-else padding>
    <q-expansion-item v-for="menu in menus" :key="menu.label" :icon="menu.icon" :label="menu.label" expand-separator>
      <q-list dense>
        <template v-for="item in menu.items" :key="item.label">
          <!-- THE SUBMENU IN THE DRAWER: a nested `q-expansion-item`, the same opening mechanism this file already
               uses for its groups - a TAP, not a hover, because a touch surface has no hover (the reason written in
               the bar block above). THE PARENT ROW CARRIES NO `q-tooltip` HERE, and the reason is measured rather than
               assumed: `QExpansionItem` builds its header from its own `header` slot or from `props.label`
               (`node_modules/quasar/src/components/expansion-item/QExpansionItem.js:323-328`, the header `QItem` at
               `:382`), so a `q-tooltip` written in the DEFAULT slot lands in the expandable BODY and would anchor to
               the opened list instead of to the row. The children keep their tooltips, as every entry of this drawer
               has - and a parent's `item.tooltip` is still in the model and still drawn on the bar. THE GREY-OUT IS
               BOUND HERE TOO, for ask 29's standing rule that it is bound in BOTH variants: `QExpansionItem` carries
               the same `disable` prop its header is built on (`expansion/QExpansionItem.js:382` renders that header
               as a `QItem`), so a dark parent is dark on the drawer as it is on the bar. -->
          <q-expansion-item
            v-if="hasSubmenu(item)"
            :icon="item.icon"
            :label="item.label"
            :disable="isDisabled(item)"
            dense
            expand-separator
          >
            <q-list dense>
              <q-item
                v-for="child in submenuOf(item)"
                :key="child.label"
                v-ripple
                clickable
                :disable="isDisabled(child)"
                @click="runItem(child)"
              >
                <q-item-section avatar>
                  <q-icon :name="child.icon" />
                </q-item-section>

                <q-item-section>
                  {{ child.label }}
                </q-item-section>

                <q-tooltip v-if="child.tooltip">{{ child.tooltip }}</q-tooltip>
              </q-item>
            </q-list>
          </q-expansion-item>

          <q-item v-else v-ripple clickable :disable="isDisabled(item)" @click="runItem(item)">
            <q-item-section avatar>
              <q-icon :name="item.icon" />
            </q-item-section>

            <q-item-section>
              {{ item.label }}
            </q-item-section>

            <q-tooltip v-if="item.tooltip">{{ item.tooltip }}</q-tooltip>
          </q-item>
        </template>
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

    /* THE TWO READS A SUBMENU NEEDS, both of them a read of the model and nothing else - no ref, no open state, no
     * timer. WHY FUNCTIONS AND NOT `item.items` DIRECTLY: `MenuItem.items` is optional (`MenuModel.ts`), and
     * `submenuOf` is where the `undefined` half is answered, so the `v-for` below iterates an array in both cases and
     * `vue-tsc` never has to guess that the `v-if` branch narrowed it. WHY `hasSubmenu` IS ASKED ONCE PER ENTRY AND
     * NOT TWICE: the `v-if` / `v-else` pair below is one decision about one entry - either it opens something or it
     * is pressed - and the same question must not be answered two different ways in the same render. */
    const hasSubmenu = (item: MenuItem) => item.items !== undefined;
    const submenuOf = (item: MenuItem): MenuItem[] => item.items ?? [];

    const runItem = (item: MenuItem) => {
      if (isDisabled(item)) {
        return;
      }

      item.command?.();
    };

    return { hasSubmenu, isDisabled, runItem, submenuOf };
  },
});
</script>
