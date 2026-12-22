<template>
  <!-- Top bar -->
  <div class="q-pa-sm">
    <!-- Toolbar: Sidebar toggle + App title + menus -->
    <div class="row items-center q-gutter-sm">
      <!-- Mobile drawer toggle -->
      <q-btn
        flat
        dense
        round
        icon="navigation"
        size="sm"
        class="lt-md q-ml-xs"
        @click="model.mobileMenuOpen = !model.mobileMenuOpen"
      />
      <!-- Sidebar toggle -->
      <q-btn
        size="sm"
        flat
        dense
        round
        icon="menu"
        @click="model.toggleSidebar"
        :aria-label="msg('chrome.toggleSidebar.label')"
      />
      <!-- App title -->
      <q-toolbar-title class="text-subtitle2"
        >{{ msg('chrome.brand.label') }}
        <q-chip dense size="sm" class="q-ml-sm" color="grey-3" text-color="dark">
          {{ model.modeLabel }}
        </q-chip>
      </q-toolbar-title>

      <!-- Desktop - Top menus (P3.3: one MenuList for both surfaces, variant="bar") -->
      <MenuList variant="bar" :menus="model.modelItems" class="gt-sm" />

      <!-- AI toggle -->
      <q-btn
        class="gt-sm"
        size="sm"
        flat
        dense
        round
        icon="lightbulb"
        @click="model.toggleAssistant"
        :title="msg('chrome.toggleAssistant.label')"
      />
    </div>

    <!-- Mobile - Drawer -->
    <q-drawer
      v-model="model.mobileMenuOpen"
      side="left"
      overlay
      behavior="mobile"
      bordered
      :width="260"
      swipe-open
      swipe-close
    >
      <MenuList variant="drawer" :menus="model.modelItems" />
    </q-drawer>

    <!-- Full-width search bar -->
    <SearchBar
      v-model="model.searchQuery"
      :filtered-suggestions="model.filteredSuggestions"
      :get-icon="model.getIcon"
      @search="model.onAutocompleteSearch"
      @select="model.onAutocompleteSelect"
    />

    <!-- THE TAG PICKER, added 2026-11-09 at `P8` line 899 STAGE 2 (the owner's word "start the job"), immediately after
         the search it sits BESIDE and never inside: the tag filter and the search ask two questions the backend answers
         at two addresses (`GET /tags/notes?tag=` and `GET /notes/search?query=`), so `SearchBar` keeps everything it is.
         `TagPickerBar` takes NO prop and builds its own composable: this file still declares no state, calls no
         composable and hands up no new name, and the ten names of `../features/browse/browseChromeModel.ts` are still
         the ten this template reads. It renders NOTHING when `VITE_FEATURE_TAGS` is off - the `v-if` lives in that
         component, read once in `../features/tags/useTagPanel.ts` - so OFF answers this chrome exactly as it was before
         tags existed. -->
    <TagPickerBar />
  </div>
</template>

<script lang="ts">
/* P4.collapse-2c (docs/P4-PLAN.md sec E.1 "final, parts 2c-2f") - the FIRST of the four D25 components: the browse
   chrome, the top bar that left `BrowseView.vue`'s template verbatim - the same markup, the same attributes, the same
   order. D25 (shape B): the block leaves the view into a NEW component, never into `DesktopLayout.vue` or
   `MobileLayout.vue`.

   D26 (option 1) says how it is fed: ONE `reactive` model prop, not ten explicit props - `BrowseView.vue` builds
   `reactive(browseModel)` and hands it here as `model`, every name read as `model.x`. They arrive as `BrowseModelDeps`
   of `useBrowseModel`, and this file declares NO state and NO handler of its own - not one `ref`, not one `computed`,
   not one composable call.

   The three writes - the mobile toggle's `@click`, the drawer's `v-model`, `SearchBar`'s `v-model` - are NOT prop
   mutations: `model` is a `reactive()` VIEW of the parent's model object, and a write to `model.x` unwraps onto the
   ref `useLayoutPanels` / `useSearch` declared (D26's mechanism, pinned in `useBrowseModel.test.ts` sec 5: a write
   through the proxy lands on the underlying ref, and `toRaw(model)` IS the object `useBrowseModel` returned). The
   drawer flag and the search text each have exactly one owner, and this component has none.

   Lint, decision D27 (`eslint.config.mjs`): `vue/no-mutating-props` stays an error app-wide, narrowed with the rule's
   own `shallowOnly` option, so a property write passes while a prop reassignment fails. D-17 (option (c)) then typed
   the prop to `ReactiveBrowseChromeModel` - the TEN names spelled in `src/features/browse/browseChromeModel.ts` -
   instead of the 17-member view: nothing is copied or re-projected, a wider object still satisfies the narrower prop,
   and `vue-tsc` enforces the reach (the TS2339 this step deliberately added was reverted, `P4-LOG.md` sec 1).

   EVIDENCE RUNG (G46/G50): `BrowseChrome.test.ts` is source-shape - it proves which file owns which name, that the
   ten bindings are the same ten, and that this file creates nothing. It CANNOT prove a mounted component renders and
   reacts: this project has no component-mounting harness (no `@vue/test-utils`, `vitest.config.ts` runs
   `environment: 'node'`). That half is carried by the browser check and Stage 6's per-step walk. */
import { defineComponent, type PropType } from 'vue';

/* Only the Quasar tags this template renders are registered explicitly - the same three `BrowseView.vue` registered
   (q-btn, q-drawer, q-toolbar-title). `q-chip` is not imported anywhere and still renders: `@quasar/vite-plugin`
   auto-imports what a template uses. */
import { QBtn, QDrawer, QToolbarTitle } from 'quasar';

import type { ReactiveBrowseChromeModel } from '../features/browse/browseChromeModel';
import { msg } from '../i18n/messages';
import MenuList from './MenuList.vue';
import SearchBar from './SearchBar.vue';
// P8 LINE 899 STAGE 2 (2026-11-09, THE TAGS): the picker row, registered like the two components above it and given
// nothing but what the template already holds - it takes no prop of its own.
import TagPickerBar from './TagPickerBar.vue';

export default defineComponent({
  name: 'BrowseChrome',
  components: { QBtn, QDrawer, QToolbarTitle, MenuList, SearchBar, TagPickerBar },
  props: {
    /** D26 option 1: ONE prop, typed to the unwrapped SURFACE THIS TEMPLATE RENDERS - the ten names `reactive`
     *  unwraps, which is what `BrowseView.vue` hands this child - not to the 17-member view it used to be typed as.
     *  `model.modeLabel` is still a string here, and `model.searchQuery = $event` still writes through to the ref
     *  `useSearch` owns. */
    model: {
      type: Object as PropType<ReactiveBrowseChromeModel>,
      required: true,
    },
  },
  // No `setup` body on purpose: this component owns no state to create. Its template reads the one prop it is
  // given, and every write in it lands on a ref another file declared.
  /* RE-POINTED 2026-11-07 by `R8.3` GROUP A (the owner's report that the 'Search notes...' place holder was not
   *  translated for French): the setup below creates NO state - no state primitive, no store, no composable call, no
   *  handler - and hands up ONE name. It exists for one measured reason: an Options-API template can reach only what
   *  `setup` returns, and three words of this chrome (this application's own name, and the two toggle buttons'
   *  accessible words) are rows of `src/i18n/messages.ts` now - the same road `TreePanel.vue` and `HistoryDialog.vue`
   *  take. */
  setup() {
    return { msg };
  },
});
</script>

<style scoped>
/* `button {}` travelled with the markup it can match (D25/D26, the style half of the collapse): the three `q-btn`s
   above are this file's own elements now, and a scoped rule reaches its own elements plus a child component's ROOT -
   so left in `BrowseView.vue` it would have stopped matching them (G41: a moved element changes its scope id).
   `BrowseView.vue` keeps the rules its remaining markup can still match; the dead ones it has never matched are left
   alone, not cleaned (D18). */
button {
  font-size: 1.2rem;
}
</style>
