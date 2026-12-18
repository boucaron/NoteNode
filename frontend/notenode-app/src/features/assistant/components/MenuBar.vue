<script lang="ts" setup>
import { computed, ref } from 'vue';
import { useAppLocale } from '../i18n/app';
import { buildMenuGroups } from '../ui/menuGroups';
import { useMenuSurface } from '../composables/useMenuSurface';
// SPLIT 2026-12-18 (review row 8, the 250-line aim): the open-state group (the two open refs,
// isGroupOpen / isSubOpen / close / toggleGroup, the row press + run, the drawer leaf press and the two
// document handlers with their mount wiring) moved VERBATIM to `../composables/useMenuSurface.ts`, called
// below so the listeners still attach to THIS component. `onMounted` / `onBeforeUnmount` and the
// `MenuItem` type import left with them; `MenuItem` now reads only in that file.
// 0 prop of this file changed and the path stands, so the importer `./Header.vue` needed 0 edit.

// Native top menu bar (row A slice 1, 17 Dec 2026): NoteNode's model and grouping habit
// (src/models/MenuModel.ts + features/ui/menuGroups.ts there) rendered with NATIVE
// elements -- button + panel + role=menu/menuitem -- not a Quasar-component menu, because
// the vitest mount here cannot resolve q-btn-dropdown/q-menu/q-list/q-item (src/test.setup.ts
// installs Quasar with 0 components), so a Quasar menu would be untestable in this repo
// without touching test.setup.ts. One model, one renderer -- NoteNode's decision D15 shape.
//
// A group opens on a press of its button (NoteNode opens its bar menus on hover; a native
// button has no hover reading -- 0 taken, 0 built). A row carrying disable() renders
// :disabled -- dark, drawn, pressing nothing (NoteNode ask 29) -- and a programmatic press
// answers nothing either. Escape and a press outside the open group close it, the least a
// native panel owes.
//
// SLICE 2 (17 Dec 2026, same row): ONE LEVEL DEEPER, still one renderer. A row carrying
// `items` is an OPENING, not a press -- it gets aria-haspopup/aria-expanded and opens a
// nested panel on its own press (NoteNode opens the same level with a nested <q-menu hover>
// on the bar; a press is this renderer's shape, and the press belongs to the child, per the
// rule src/ui/menuModel.ts writes). Escape closes the DEEPEST open thing first, the way
// Quasar's nested menus close. The language submenu is what this level was reserved for.
//
// SLICE 3 (17 Dec 2026, same row): the SECOND SURFACE, the same renderer. variant="bar" is
// the desktop bar -- 0 more than ONE group open at a time, panels fly out, click-outside
// shuts them. variant="drawer" is the body of the mobile drawer Header.vue shells (its
// analogue of NoteNode's MenuList variant="drawer", MenuList.vue:102-157, one
// q-expansion-item per group): groups open INDEPENDENTLY there, the way Quasar's expansion
// items are non-exclusive by default -- and 0 document-click shutter, because a press outside
// a Quasar drawer shuts the DRAWER (the overlay), never the opened expansions inside it.
// The markup was shared whole; only the open-semantics and the CSS (scoped .menu-drawer
// rules) differed -- D15 one component, drawn twice.
//
// SLICE 5 (17 Dec 2026, the owner's word "Not ok, does not behave like the NoteNode one,
// style issue to be fixed, review and adapt"): the DRAWER branch stops being a native
// mimic and becomes NoteNode's drawer markup proper -- q-list padding > q-expansion-item
// (icon, label, expand-separator) per group > q-list dense > clickable v-ripple q-item rows
// with an avatar q-icon, nested q-expansion-item for submenus (MenuList.vue:101-157, read
// whole). What the mimic got wrong and this closes: the mimic's rows inherited the app's
// bordered native button (pills inside the drawer, not flat 48px headers / 32px dense rows);
// its arrow glyph stood at BOTH levels (its own named deviation -- Quasar picks
// keyboard_arrow_down for normal headers, arrow_drop_down for dense ones); and a LEAF press
// shut every group, where NoteNode's drawer leaves the expansions open after a run. The bar
// branch is untouched -- the slice 1 opening comment said a Quasar menu was untestable here
// because test.setup registered 0 components; the mobile-drawer act (same day) fixed exactly
// that, so the drawer can now be the real thing.
//
// STYLE ALIGNMENT (17 Dec 2026, the owner's word "There are various differences on the menubar
// for the style (size, alignment and so on): align based on NoteNode"): every button now wraps
// its children in the span a real QBtn writes -- `q-btn__content text-center col items-center
// row no-wrap text-no-wrap` (QBtn.js:395-404; the row / no-wrap half comes from
// use-btn.js:212-218) -- because a bare .q-btn is inline-flex with flex-direction: column
// (quasar.css:380-382) and stacks icon above label above caret; the span lays them in one row,
// and quasar.css styles every class on it (0 new rule). The border-triangle carets are gone:
// the caret is QBtnDropdown's own glyph now, q-icon name="arrow_drop_down"
// (QBtnDropdown.js:209-215; icon set at dist/quasar.client.js:1018), and it rides on PARENT
// rows too -- NoteNode's bar parents carry no arrow because theirs open on hover, but a native
// parent opens on a press, so it shows what a press opens (named deviation, restackable). Group
// icons drop size="16" and inherit 1.715em like NoteNode's bar (quasar.css:401-403); ITEM icons
// keep 16 -- NoteNode's panel rows carry q-icon size="16px" as well (MenuList.vue:34, :68,
// :83). Sizes, gaps, shadows and the panel's shape live in the app.css alignment block, keyed
// line-by-line to quasar.css.
const props = withDefaults(
  defineProps<{
    newNow: () => void;
    clearSession: () => void;
    fork: (isSel?: boolean) => void;
    remove: () => void;
    restore: () => void;
    selectAll: () => void;
    unselectAll: () => void;
    exportAll: () => void;
    onFile: (e: Event) => void;
    aboutNow: () => void;
    closeTabNow: () => void;
    variant?: 'bar' | 'drawer';
  }>(),
  { variant: 'bar' },
);

const { t } = useAppLocale();
const isBar = computed(() => props.variant !== 'drawer');

// The Import row is an opening, not a press: it clicks the hidden file input at the end of
// this bar; the press is the input's @change, which is App.vue's onFile through Header.
// (The input moved here with the row -- Header.vue no longer carries it.)
const fileRef = ref<HTMLInputElement | null>(null);

const groups = computed(() =>
  buildMenuGroups(t, {
    newNow: props.newNow,
    clearSession: props.clearSession,
    fork: props.fork,
    remove: props.remove,
    restore: props.restore,
    selectAll: props.selectAll,
    unselectAll: props.unselectAll,
    exportAll: props.exportAll,
    importNow: () => fileRef.value?.click(),
    aboutNow: props.aboutNow,
    closeTabNow: props.closeTabNow,
  }),
);

// The open state, the row press, the drawer leaf press and the document click / Escape shutters now
// stand VERBATIM in `../composables/useMenuSurface.ts`; the getter below is the same variant read those
// handlers made here.
const { isGroupOpen, isSubOpen, toggleGroup, press, runLeaf } = useMenuSurface({
  isBar: () => isBar.value,
});
</script>

<template>
  <nav v-if="isBar" class="menu-bar" :aria-label="t('menuBar')">
    <div v-for="g in groups" :key="g.label" class="menu-group" @click.stop>
      <button
        class="q-btn menu-group-btn"
        type="button"
        :aria-haspopup="true"
        :aria-expanded="isGroupOpen(g.label)"
        @click="toggleGroup(g.label)"
      >
        <span class="q-btn__content text-center col items-center row no-wrap text-no-wrap"
          ><q-icon :name="g.icon" class="q-mr-xs" /><span>{{ g.label }}</span
          ><q-icon class="menu-caret" name="arrow_drop_down" aria-hidden="true"
        /></span>
      </button>
      <ul v-if="isGroupOpen(g.label)" class="menu-panel" role="menu">
        <li v-for="item in g.items" :key="item.label" role="none">
          <!-- A PARENT (it carries `items`) and a LEAF are drawn apart, the way NoteNode's
               MenuList draws them: the parent opens and presses nothing, the leaf presses. -->
          <template v-if="item.items">
            <button
              class="q-btn menu-item-btn menu-parent-btn"
              type="button"
              role="menuitem"
              aria-haspopup="true"
              :aria-expanded="isSubOpen(item.label)"
              :disabled="item.disable?.()"
              @click="press(item)"
            >
              <span class="q-btn__content text-center col items-center row no-wrap text-no-wrap"
                ><q-icon size="16" :name="item.icon" class="q-mr-xs" /><span>{{ item.label }}</span
                ><q-icon class="menu-caret" name="arrow_drop_down" aria-hidden="true"
              /></span>
            </button>
            <ul v-if="isSubOpen(item.label)" class="menu-panel menu-sub" role="menu">
              <li v-for="child in item.items" :key="child.label" role="none">
                <button
                  class="q-btn menu-item-btn"
                  type="button"
                  role="menuitem"
                  :disabled="child.disable?.()"
                  @click="press(child)"
                >
                  <span class="q-btn__content text-center col items-center row no-wrap text-no-wrap"
                    ><q-icon size="16" :name="child.icon" class="q-mr-xs" /><span>{{ child.label }}</span></span
                  >
                </button>
              </li>
            </ul>
          </template>
          <template v-else>
            <button
              class="q-btn menu-item-btn"
              type="button"
              role="menuitem"
              :disabled="item.disable?.()"
              @click="press(item)"
            >
              <span class="q-btn__content text-center col items-center row no-wrap text-no-wrap"
                ><q-icon size="16" :name="item.icon" class="q-mr-xs" /><span>{{ item.label }}</span></span
              >
            </button>
          </template>
        </li>
      </ul>
    </div>
    <input ref="fileRef" type="file" accept="application/json" style="display: none" @change="onFile" />
  </nav>
  <!-- Drawer branch (slice 5): NoteNode's MenuList.vue:101-157 markup, prop for prop --
       q-list padding, one q-expansion-item per group (icon + label + expand-separator),
       dense q-list body, clickable v-ripple q-item leaves with an avatar icon, a nested
       dense q-expansion-item for every row that carries `items`, and the same `disable`
       thunk on parents AND children (NoteNode's ask 29 rule: grey-out bound in BOTH
       variants). 0 aria attrs written here: QExpansionItem/QItem write their own. -->
  <q-list v-else padding class="menu-drawer-body">
    <q-expansion-item v-for="g in groups" :key="g.label" :icon="g.icon" :label="g.label" expand-separator>
      <q-list dense>
        <template v-for="item in g.items" :key="item.label">
          <q-expansion-item
            v-if="item.items"
            :icon="item.icon"
            :label="item.label"
            :disable="item.disable?.()"
            dense
            expand-separator
          >
            <q-list dense>
              <q-item
                v-for="child in item.items"
                :key="child.label"
                v-ripple
                clickable
                :disable="child.disable?.()"
                @click="runLeaf(child)"
              >
                <q-item-section avatar>
                  <q-icon :name="child.icon" />
                </q-item-section>
                <q-item-section>
                  {{ child.label }}
                </q-item-section>
              </q-item>
            </q-list>
          </q-expansion-item>
          <q-item v-else v-ripple clickable :disable="item.disable?.()" @click="runLeaf(item)">
            <q-item-section avatar>
              <q-icon :name="item.icon" />
            </q-item-section>
            <q-item-section>
              {{ item.label }}
            </q-item-section>
          </q-item>
        </template>
      </q-list>
    </q-expansion-item>
    <input ref="fileRef" type="file" accept="application/json" style="display: none" @change="onFile" />
  </q-list>
</template>
