import { ref, computed, type ComputedRef, type Ref, type UnwrapNestedRefs } from 'vue';

// Quasar's column type (types/api/qtable.d.ts): it keeps `align: 'left'` a literal instead of widening to `string`.
import type { QTableColumn } from 'quasar';

import { useUserStore } from '../../stores/userStore';
import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { MenuGroup } from '../../models/MenuModel';
import type { SuggestionItem } from '../../models/SuggestionItem';

/**
 * The Browse MODEL - the boundary named by decision D26 option 1 (ONE `reactive` model object as a single prop,
 * not 40 explicit props) and by component decision D25 shape B (chrome + dialogs split by feature). Named on
 * purpose: D26 rule 1 is "a named type, not an inferred blob", and `Record<string, unknown>` was not an option
 * either (`no-explicit-any` is `error`, D9).
 *
 * FACADE, NOT A STATE LAYER - D26 rule 2. No state is added and no store is mirrored: the five refs and the two
 * handlers below are `BrowseView.vue`'s own declarations moved verbatim (its ref count 5 -> 0). Names other
 * composables own arrive as deps and are never re-declared here, which keeps P5's data-correctness job separate
 * from P4's size job.
 *
 * Three groups land here:
 *  - the About pair (`user`, `aboutDialogVisible`, `showAboutDialog`), moved as-is, empty user included. The copy
 *    comes from the user store, whose only writer is the router guard (`src/router/index.ts` reading
 *    `src/api/endpoints/userIdentityService.ts`), not this facade: the facade owns no request, which its own test
 *    pins. Candidate D-16 - a failed identity read, or a backend answer of four empty strings (what an account
 *    with no profile gets), renders as two spaces and a pair of parentheses.
 *  - the network-error trio, which `src/features/browse/useBrowseTreeWiring.ts` writes directly in its
 *    `loadNodeNodes` catch and opens with NO argument in its `onNodeSelect` catch - the shipped shape of `if (msg)`:
 *    write the copy first, open without overwriting it. The editor, attachments and dialog features are handed the
 *    same opener.
 *  - `noteColumns`, the ONE notes-table column array both layouts render (`:note-columns`). Its commented-out
 *    `createDate` column travels unrendered: dead code moved, not cleaned (D18 + G41).
 *
 * The `reactive` wrapper is NOT built here: `reactive()` unwraps refs on property access (`model.x = $event`
 * writes through) and is built where the model is first consumed, so this step ships no unused object.
 *
 * The ten chrome names grew the boundary by DEPS, not declarations (D26 rule 2): `src/components/BrowseChrome.vue`
 * binds four names `useLayoutPanels` owns, one `useMenu` owns and five `useSearch` owns, none declared here. They
 * arrive through `BrowseModelDeps` and are passed on by reference, so `model.searchQuery` and `searchQuery` are
 * the same ref and the ref count declared here stays five. A facade cannot hand out what its caller has not built
 * yet, so the facade call sits below those calls in `setup()`.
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
 * What the view hands this facade (D26 rule 2, in its measurable form): the chrome's ten names come from the three
 * composables that already own them - `useLayoutPanels`, `useMenu`, `useSearch` - and this file passes them on by
 * reference without declaring a ref or a handler of its own. `useBrowseModel.test.ts` pins that identity, because
 * "no second source of truth" is a claim about object identity and identity is measurable.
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
 * What a D25 component receives (D26 option 1: ONE `reactive` model prop, not forty explicit props).
 * `reactive(browseModel)` - built where the model is first consumed - produces exactly this type: the same members
 * with the refs unwrapped, so `model.modeLabel` reads the value and `model.searchQuery = $event` writes onto the
 * ref `useSearch` owns. A view of the same state, never a copy: `toRaw` of it is the object this composable
 * returned.
 */
export type ReactiveBrowseModel = UnwrapNestedRefs<BrowseModel>;

export function useBrowseModel(deps: BrowseModelDeps): BrowseModel {
  const user = ref('');
  const aboutDialogVisible = ref(false);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  // Define Quasar table columns
  /* The one live header of the notes table is asked from `src/i18n/messages.ts`, REUSING `common.title.label` -- a
   *  table column and the Properties dialog's first line are one word. The array is a `computed` for the reason
   *  named on its type. The commented-out `createDate` column below stands exactly as it was written: commented
   *  markup, not screen copy. */
  const noteColumns = computed<QTableColumn[]>(() => [
    {
      name: 'title',
      label: msg('common.title.label'),
      field: (row: Note) => row.title,
      align: 'left',
      /* No `sortable` key, and not as a style choice: the notes table is paginated by the server.
         `src/components/NotesPanel.vue` hands QTable a `rows-number`, which tells Quasar the rows it is given are
         ONE page and that it must neither slice nor sort them, and the backend's paging rule drops a caller's sort
         outright (`backend/src/main/java/com/notenode/backend/web/Paging.java`). An arrow that changes nothing on
         the way to the database is a lie about what the user is looking at; which column a note list may be ordered
         by is still an open ruling there, so the order stays the one each address's query writes. */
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
    // No debug log here: the console strip (review row 3 item 3) removed it. The copy read and the open are the
    // whole behavior.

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
    // The chrome's ten names are passed on BY REFERENCE: each is the very object this function was called with,
    // never a fresh declaration - decision D26's "no new refs, no second source of truth", so the five refs
    // declared above stay five whichever component asks for more. G50: the needles `useBrowseModel.test.ts` counts
    // in this body are deliberately not spelled here (spelling them made the counted body answer 11 and 5).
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
