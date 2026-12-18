import type { ComputedRef, Ref, UnwrapNestedRefs } from 'vue';

import type { MenuGroup } from '../../models/MenuModel';
import type { SuggestionItem } from '../../models/SuggestionItem';

/**
 * The chrome's own D-17 half (docs/P4-PLAN.md sec B's D-17 row + sec E.1's "the chrome's D-17 narrowing" row) - the
 * surface `src/components/BrowseChrome.vue` is fed, spelled out where the ruling lives.
 *
 * D25 (shape B) and D26 (option 1) are NOT re-opened here: the chrome is still fed ONE `reactive` model prop, and a
 * name still has exactly ONE owner - the composable that declares it (D26 rule 2). What D-17 (ruled IN, option (c))
 * changes is the SIZE of that prop, and this file is the whole of that change.
 *
 * MEASURED, not estimated (`BrowseChrome.test.ts` counts it): the chrome is HANDED `BrowseModel`, which carries 17
 * members; its template binds 10 distinct names across 13 `model.` read sites (`mobileMenuOpen` is read twice on the
 * toggle line and once by the drawer's own `v-model`, `modelItems` twice because `MenuList` renders in the bar AND in
 * the drawer - D15's single-component rule). So seven names crossed a boundary no read ever asked for: the About pair,
 * the network-error trio, `showNetworkErrorDialog` and `noteColumns`. Those seven belong to other renderers - the
 * dialog components own their own surfaces in `browseDialogModels.ts` (15 / 11 / 14), and `noteColumns` is bound by
 * the two layouts, not by the chrome.
 *
 * THE OWNERS ARE NOT REDECLARED. Four of the ten names are `src/features/navigation/useLayoutPanels.ts`'s, one is
 * `src/features/ui/useMenu.ts`'s and five are `src/features/search/useSearch.ts`'s - the same ten `BrowseModel`
 * receives as `BrowseModelDeps` and passes on by reference. This file declares NO ref, NO computed, NO handler and
 * NO `reactive` call: it is a boundary between owners, not an owner. `ReactiveBrowseChromeModel` is the same
 * `UnwrapNestedRefs` act that made `ReactiveBrowseModel` work for `2c`: `reactive(...)` unwraps the refs for the
 * child, so `model.modeLabel` reads a string and `model.searchQuery = $event` writes onto the ref `useSearch` owns.
 *
 * WHY THE NARROWING IS A FACT AND NOT A WISH: `vue-tsc` is gate 1. A `model.` read of a name this interface does not
 * list is a typecheck error. Measured at this step the way `2d`-`2f` measured it: adding `{{ model.noteColumns }}` to
 * the chrome's template answered `TS2339` and was reverted (the run is named in `P4-LOG.md` sec 1's row for this
 * commit). Before this file, that same read compiled green - the chrome was typed to a surface broader than the one
 * it renders, which is exactly the defect D-17 was opened for.
 *
 * WHAT THIS FILE DOES NOT DO (D18, recorded not fixed): the four `useLayoutPanels` resize names the chrome was
 * handed for eleven closes - `sidebarWidth` / `startResize` / `onResize` / `stopResize` - are NOT on this surface,
 * because no binding in either surface ever read them. They stay declared by `useLayoutPanels.ts` and stay
 * undestructured by the composition; `2g` recorded that, `2h` moved the note into `useBrowseComposition.ts`'s header
 * and changed no code, and this step changes no code either. The finding is RECORDED, not asked.
 */
/* CORRECTED IN NEW TEXT 2026-12-18, at the owner's ordered word VERBATIM 'Ok delegate to fix the remaining items'. THE
 * BLOCK ABOVE STANDS BYTE-INTACT -- it is the record of the stop that wrote it (D18: recorded, not fixed) -- and one
 * sentence of it is no longer what this tree measures. WHAT WAS RE-TAKEN HERE, off this tree and not from memory:
 * `src/features/browse/useBrowseComposition.ts` DESTRUCTURES FOUR of the resize names at `:85-88` -- `sidebarWidth`,
 * `assistantWidth`, `startResize`, `startResizeAssistant` -- and hands the same four back to its callers at
 * `:277-280`, so they are no longer "undestructured by the composition". `src/views/BrowseView.vue` binds them at
 * `:24-27` (two props, two emits) and `src/components/DesktopLayout.vue` is where they land (`:299-300` declares the
 * two emits, `:357` / `:361` hand the drag events up). WHEN IT MOVED: commit c65eae3, "desktop panels user-resizable:
 * sidebar+assistant drag handles with clamps and localStorage persistence, editor absorbs, 19 new tests" (2026-12-18).
 * That commit already wrote its own correction beside the composition's copy of the same sentence (its `:195` stands,
 * the new text sits at `:196-199`), and this block is the same act done to the copy THAT lives here.
 *
 * WHAT DID NOT MOVE, measured and not assumed: (1) D18 ITSELF -- a finding recorded in a type file is fixed by nobody
 * in a type file, and the rule under it (a name crosses a boundary only when a binding reads it) is what c65eae3
 * OBEYED rather than broke: the four names crossed because the desktop layout began reading them; (2) THIS SURFACE --
 * a count over this file answers ONE occurrence of these four names, and it is the stale sentence above (this block's
 * own spellings sit below that count's slice, which is cut at `export interface BrowseChromeModel` and reads nothing
 * above it), while `src/components/BrowseChrome.vue` answers 0 for all four: the ten-name surface is still the ten it
 * renders; (3) THE MECHANICS, which still live in `src/features/navigation/useLayoutPanels.ts` ALONE -- the mousemove
 * clamp (`onResize` at `:411`, `onResizeAssistant` at `:434`), the mouseup release (`stopResize` at `:416`,
 * `stopResizeAssistant` at `:439`), the two `document` listener pairs (registered at `:407-408` and `:430-431`,
 * removed at `:445-448`) and the width persistence (`browserPanelWidthStorage` at `:197-214`). Across `src` outside
 * that file the two mouse names answer 3 times in all: once in the stale sentence above, twice in the composition's
 * comments. FINDING NAMED, 0 ACT: `useLayoutPanels.ts`'s own header item 1 (`:20-23`, "dead on the current tree") is
 * stale in the same shape -- it already carries its correction in new text at `:31-32`, so this hand adds 0 there. */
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
