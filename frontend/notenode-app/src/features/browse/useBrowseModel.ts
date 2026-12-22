import { ref, computed, type ComputedRef, type Ref, type UnwrapNestedRefs } from 'vue';

// Quasar's column type (types/api/qtable.d.ts): it keeps `align: 'left'` a literal instead of widening to `string`.
import type { QTableColumn } from 'quasar';

import { useUserStore } from '../../stores/userStore';
import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { MenuGroup } from '../../models/MenuModel';
import type { SuggestionItem } from '../../models/SuggestionItem';

/**
 * The Browse MODEL facade: D26 option 1 (2026-10-21) - ONE `reactive` model prop, not 40 explicit props - and
 * D25 shape B (chrome + dialogs split by feature). D26 rule 1: a named type, not an inferred blob (`no-explicit-any`
 * is `error`, D9).
 *
 * FACADE, NOT A STATE LAYER (D26 rule 2): no state added, no store mirrored. The five refs and two handlers below
 * are `BrowseView.vue`'s own declarations moved verbatim; the chrome's ten names arrive through
 * `BrowseModelDeps` and are passed on by reference, never re-declared (`model.searchQuery` and `searchQuery` are
 * the same ref). The facade call sits below the dep calls in `setup()`.
 *
 * Three groups:
 *  - the About pair (`user`, `aboutDialogVisible`, `showAboutDialog`). The copy comes from the user store (only
 *    writer: the router guard); the facade owns no request, pinned by its own test. Known gap D-16: a failed
 *    identity read, or four empty strings from a profile-less account, renders as two spaces and parentheses.
 *  - the network-error trio, written directly by `src/features/browse/useBrowseTreeWiring.ts`'s catches. The
 *    opener's argument is optional on purpose: the `onNodeSelect` catch writes the copy first, then opens with no
 *    argument (`if (msg)`), so the copy is not overwritten. The editor, attachments and dialog features get the
 *    same opener.
 *  - `noteColumns`, the ONE notes-table column array both layouts render. The commented-out `createDate` column
 *    travels unrendered: dead code moved, not cleaned (D18 + G41).
 *
 * The `reactive` wrapper is built where the model is first consumed, not here: `reactive()` unwraps refs on
 * property access (`model.x = $event` writes through), so this step ships no unused object.
 */
export interface BrowseModel {
  /** `AboutDialog`'s `:user` prop - the one string that pair renders. */
  user: Ref<string>;
  /** `AboutDialog`'s `v-model`. */
  aboutDialogVisible: Ref<boolean>;
  /** The menu's `About` entry, and the only writer of the two above. */
  showAboutDialog: () => void;
  /** `NetworkErrorDialog`'s `v-model`, written directly by `useBrowseTreeWiring`'s `loadNodeNodes` catch. */
  networkErrorDialogVisible: Ref<boolean>;
  /** `NetworkErrorDialog`'s `:message`, written directly by both of that file's `catch` blocks. */
  networkErrorDialogMessage: Ref<string>;
  /** The opener every other feature is handed as its `showNetworkError` dep. Optional argument on purpose: the
   *  shipped `onNodeSelect` catch writes the copy itself, then calls this with nothing. */
  showNetworkErrorDialog: (msg?: string) => void;
  /** The notes table's columns - one array, both layouts (the tree's second copy closed D-1). A `ComputedRef`
   *  because the header is asked from the dictionary: an array built once at creation time is one a language
   *  press cannot rebuild. */
  noteColumns: ComputedRef<QTableColumn[]>;

  /* --- the ten chrome names: arrived as deps, passed on by reference (D26 rule 2). The first four are
     `src/features/navigation/useLayoutPanels.ts`'s, the fifth `useMenu`'s, the rest `useSearch`'s. --- */
  /** Written by BOTH chrome surfaces - the `lt-md` toggle button and the drawer's own `v-model` - as one flag,
   *  not a copy per surface. */
  mobileMenuOpen: Ref<boolean>;
  /** `useLayoutPanels`' handler: desktop flips the sidebar, mobile cycles `mobileMode`, which is why the label
   *  below is a computed and not a boolean. */
  toggleSidebar: () => void;
  /** The `q-chip` label (Desktop / Tree / Editor / AI). Computed because it is derived (`modeLabelFor` in
   *  `useLayoutPanels.ts`): a derived name has one owner, not a re-declaration per component. */
  modeLabel: ComputedRef<string>;
  /** The `gt-sm` lightbulb button's handler. */
  toggleAssistant: () => void;
  /** `useMenu`'s grouped entries (`src/features/ui/useMenu.ts`), rendered twice by `MenuList.vue`:
   *  `variant="bar"` in the toolbar, `variant="drawer"` in the drawer. */
  modelItems: Ref<MenuGroup[]>;
  /** `SearchBar.vue`'s `v-model` - the typed text, the parent's, not `SearchBar`'s own `picked` ref (that is its
   *  `q-select` model). Written through the proxy by `update:modelValue`. */
  searchQuery: Ref<string>;
  /** `SearchBar.vue`'s `:filtered-suggestions` - the merged tree + FTS list `useSearch` builds. */
  filteredSuggestions: Ref<SuggestionItem[]>;
  /** `SearchBar.vue`'s `:get-icon` - the bound `iconForSuggestion` (D-6: the parent owns the options, the
   *  renderer only draws them). */
  getIcon: (item: SuggestionItem) => string;
  /** `SearchBar.vue`'s `@search` handler - no argument of its own: the payload the renderer emits is not read. */
  onAutocompleteSearch: () => Promise<void>;
  /** `SearchBar.vue`'s `@select` handler - one body for a picked node, an already-loaded note and an FTS note
   *  whose owning node must load first (the FTS flow stays one function). */
  onAutocompleteSelect: (value: SuggestionItem | null) => Promise<void>;
}

/**
 * The chrome's ten names, from the three composables that already own them (`useLayoutPanels`, `useMenu`,
 * `useSearch`), passed on by reference with no ref or handler declared here (D26 rule 2, 2026-10-21).
 * `useBrowseModel.test.ts` pins the object identity: "no second source of truth" is a claim about identity, and
 * identity is measurable.
 */
export interface BrowseModelDeps {
  mobileMenuOpen: Ref<boolean>;
  toggleSidebar: () => void;
  modeLabel: ComputedRef<string>;
  toggleAssistant: () => void;
  modelItems: Ref<MenuGroup[]>;
  searchQuery: Ref<string>;
  filteredSuggestions: Ref<SuggestionItem[]>;
  getIcon: (item: SuggestionItem) => string;
  onAutocompleteSearch: () => Promise<void>;
  onAutocompleteSelect: (value: SuggestionItem | null) => Promise<void>;
}

/**
 * What a D25 component receives (D26 option 1: one `reactive` model prop). `reactive(browseModel)` produces this
 * type exactly: same members, refs unwrapped, so `model.modeLabel` reads the value and `model.searchQuery = $event`
 * writes the ref `useSearch` owns. A view of the same state, never a copy: `toRaw` of it is the object this
 * composable returned.
 */
export type ReactiveBrowseModel = UnwrapNestedRefs<BrowseModel>;

export function useBrowseModel(deps: BrowseModelDeps): BrowseModel {
  const user = ref('');
  const aboutDialogVisible = ref(false);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  // Define Quasar table columns
  /* The one live header is asked from `src/i18n/messages.ts`, REUSING `common.title.label`: the column and the
   *  Properties dialog's first line are one word. `computed` because the header comes from the dictionary (the
   *  reason on its type). The commented-out `createDate` column stands as written: commented markup, not screen
   *  copy. */
  const noteColumns = computed<QTableColumn[]>(() => [
    {
      name: 'title',
      label: msg('common.title.label'),
      field: (row: Note) => row.title,
      align: 'left',
      /* No `sortable` key, and not a style choice: the table is paginated server-side. `rows-number` in
         `src/components/NotesPanel.vue` tells Quasar the rows are ONE page it must not slice or sort, and
         `backend/src/main/java/com/notenode/backend/web/Paging.java` drops a caller's sort outright. An arrow that
         changes nothing on the way to the database is a lie; which column a list may order by is still an open
         ruling there. */
    },
    /*  {
          name: 'createDate',
          label: 'Created At',
          field: (row: Note) => row.createDate,
          align: 'left',
          sortable: true
        } */
  ]);

  // ABOUT
  const showAboutDialog = () => {
    // 2026-12-19 (review row 3 item 3, console strip): the log is gone; the copy read and the open are the whole
    // behavior.

    const userStore = useUserStore();
    user.value = `${userStore.firstname} ${userStore.lastname} (${userStore.login})`;

    aboutDialogVisible.value = true;
  };

  // NETWORK ERROR
  const showNetworkErrorDialog = (msg?: string) => {
    if (msg) networkErrorDialogMessage.value = msg;
    networkErrorDialogVisible.value = true;
  };

  return {
    user,
    aboutDialogVisible,
    showAboutDialog,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    showNetworkErrorDialog,
    noteColumns,
    // The ten chrome names are passed on BY REFERENCE: the very objects the caller passed in, never fresh
    // declarations (D26: no new refs, no second source of truth). G50: the needles `useBrowseModel.test.ts` counts
    // in this body are deliberately not spelled here.
    mobileMenuOpen: deps.mobileMenuOpen,
    toggleSidebar: deps.toggleSidebar,
    modeLabel: deps.modeLabel,
    toggleAssistant: deps.toggleAssistant,
    modelItems: deps.modelItems,
    searchQuery: deps.searchQuery,
    filteredSuggestions: deps.filteredSuggestions,
    getIcon: deps.getIcon,
    onAutocompleteSearch: deps.onAutocompleteSearch,
    onAutocompleteSelect: deps.onAutocompleteSelect,
  };
}
