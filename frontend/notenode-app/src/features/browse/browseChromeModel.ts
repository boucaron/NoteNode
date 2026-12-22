import type { ComputedRef, Ref, UnwrapNestedRefs } from 'vue';

import type { MenuGroup } from '../../models/MenuModel';
import type { SuggestionItem } from '../../models/SuggestionItem';

/**
 * The chrome's own D-17 half (docs/P4-PLAN.md sec B's D-17 row + sec E.1's narrowing row) - the surface
 * `src/components/BrowseChrome.vue` is fed. D-17 was ruled IN option (c): the chrome is still fed ONE `reactive`
 * model prop (D25 shape B) and every name still has ONE owner, the composable that declares it (D26 rule 2); what
 * D-17 narrows is the SIZE of the prop, and this file is the whole of that change.
 *
 * Measured (`BrowseChrome.test.ts` counts it): the chrome is handed `BrowseModel`, which carries 17 members, and
 * its template binds 10 distinct names across 13 `model.` read sites (`mobileMenuOpen` read three times,
 * `modelItems` twice - D15: one MenuList component, rendered in the bar AND in the drawer). Seven members are
 * outside every read the template asks for - the About pair, the network-error trio, `showNetworkErrorDialog`,
 * `noteColumns` - and belong to other renderers: the dialog components own their surfaces in
 * `browseDialogModels.ts`, and `noteColumns` is bound by the two layouts, not by the chrome.
 *
 * The owners are NOT redeclared: four of the ten names are `src/features/navigation/useLayoutPanels.ts`'s, one is
 * `src/features/ui/useMenu.ts`'s and five are `src/features/search/useSearch.ts`'s - the same ten `BrowseModel`
 * receives as `BrowseModelDeps` and passes on by reference. This file declares no state and no handler: it is a
 * boundary between owners, not an owner. `ReactiveBrowseChromeModel` is the same `UnwrapNestedRefs` act that made
 * `ReactiveBrowseModel` work for `2c`: the proxy unwraps the refs for the child, so `model.modeLabel` reads a
 * string and `model.searchQuery = $event` writes onto the ref `useSearch` owns.
 *
 * The narrowing is enforced by typecheck, not by this file: a `model.` read of a name the interface does not list
 * is `TS2339` (measured by adding such a read and reverting; the run is recorded in docs/P4-LOG.md sec 1's row for
 * this commit). Before this file the same read compiled green - the chrome was typed to a surface broader than the
 * one it renders, which is exactly the defect D-17 was opened for.
 *
 * D18 (2026-12-18, recorded not fixed): the four `useLayoutPanels.ts` resize names (`sidebarWidth` /
 * `startResize` / `onResize` / `stopResize`) are NOT on this surface, because no binding ever read them - the rule
 * is that a name crosses a boundary only when a binding reads it. CORRECTED 2026-12-18: `useBrowseComposition.ts`
 * now destructures four resize names and `BrowseView.vue` / `DesktopLayout.vue` bind them, because the desktop
 * layout began reading them - the rule was OBEYED, not broken. The surface is still the ten names it renders, and
 * the resize mechanics (clamps, listener pairs, width persistence) live in `useLayoutPanels.ts` alone.
 */
export interface BrowseChromeModel {
  /* --- the four `useLayoutPanels.ts` names, the mobile drawer flag written by TWO chrome surfaces --- */

  /** Written by BOTH surfaces of the chrome: `@click="model.mobileMenuOpen = !model.mobileMenuOpen"` and the
   *  `q-drawer`'s own `v-model`. One flag, not a copy per surface. */
  mobileMenuOpen: Ref<boolean>;
  /** The `menu` button's handler: desktop flips the sidebar, mobile cycles `mobileMode` - the reason the label below
   *  is a computed and not a boolean. */
  toggleSidebar: () => void;
  /** The `q-chip` label - Desktop / Tree / Editor / AI. Computed because it is DERIVED (`modeLabelFor(isMobile,
   *  mobileMode)` in its owner), and a derived name has one owner, not a re-declaration per component. */
  modeLabel: ComputedRef<string>;
  /** The `gt-sm` lightbulb button's handler. */
  toggleAssistant: () => void;

  /* --- the one `useMenu.ts` name, rendered twice (D15: one MenuList component, two variants) --- */

  /** `:menus=` on `variant="bar"` in the toolbar AND on `variant="drawer"` inside the drawer. */
  modelItems: Ref<MenuGroup[]>;

  /* --- the five `useSearch.ts` names, all of them `SearchBar.vue`'s props and emits --- */

  /** `SearchBar.vue`'s `v-model` - the typed text, still its owner's. Written through the proxy by
   *  `v-model`'s `update:modelValue`. */
  searchQuery: Ref<string>;
  /** `SearchBar.vue`'s `:filtered-suggestions` - the merged tree + FTS list its owner builds. */
  filteredSuggestions: Ref<SuggestionItem[]>;
  /** `SearchBar.vue`'s `:get-icon` - the bound `iconForSuggestion` (D-6: the owner owns the options, the renderer
   *  only draws them). */
  getIcon: (item: SuggestionItem) => string;
  /** `SearchBar.vue`'s `@search` handler - takes no argument of its own, the payload the renderer emits is simply
   *  not read (the shipped shape). */
  onAutocompleteSearch: () => Promise<void>;
  /** `SearchBar.vue`'s `@select` handler - one body for a picked node, an already-loaded note and an FTS note that
   *  needs its owning node loaded first. */
  onAutocompleteSelect: (value: SuggestionItem | null) => Promise<void>;
}

/**
 * What the chrome RECEIVES: `reactive(browseModel)` - built by `src/features/browse/useBrowseComposition.ts` and
 * handed on by `BrowseView.vue` - read down to the ten names the chrome renders. The hand-over stays legal because
 * a wider object satisfies a narrower prop type: nothing is copied, nothing is re-projected, and a write to any name
 * here still lands on the ref its owner declared (`useBrowseModel.test.ts` pins that identity for the same ten).
 */
export type ReactiveBrowseChromeModel = UnwrapNestedRefs<BrowseChromeModel>;
