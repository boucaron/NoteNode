import { ref, computed, type ComputedRef, type Ref, type UnwrapNestedRefs } from 'vue';

// Quasar's column descriptor type (types/api/qtable.d.ts). It travelled with the array below - it is the reason
// `align: 'left'` stays a literal instead of widening to `string`.
import type { QTableColumn } from 'quasar';

import { useUserStore } from '../../stores/userStore';
import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { MenuGroup } from '../../models/MenuModel';
import type { SuggestionItem } from '../../models/SuggestionItem';

/**
 * P4.collapse-2b (docs/P4-PLAN.md sec E.1 "final, parts 2b+") - the Browse MODEL, the boundary decision **D26**
 * (its option 1: ONE `reactive` model object as a single prop, not 40 explicit props) and the component decision
 * **D25**
 * (shape B: the chrome + the dialogs split by feature) both need ONE named thing to be the boundary, and this
 * interface is that thing. It is named on purpose: D26 rule (1) is "a named type, not an inferred blob", and
 * `no-explicit-any` is `error` in this project (D9), so `Record<string, unknown>` was not an option either.
 *
 * FACADE, NOT A STATE LAYER - D26 rule (2). This file adds NO state of its own and mirrors NO store: the five
 * refs and the two handlers below are the view's OWN declarations, moved verbatim out of `BrowseView.vue`, which
 * is why the view's ref count goes 5 -> 0 and the app's total for these two dialogs stays five. What the other
 * names the new components will bind (`useLayoutPanels`, `useSearch`, `useNoteDialogs`, `useNodeDialogs`,
 * `useAttachments`, `useHistory`, `storeToRefs` of the two stores) own is handed IN as deps when a component step
 * needs it, never re-declared here - that is what keeps P5's data-correctness job separate from P4's size job.
 *
 * Three groups land here in this step, the three the plan lists first:
 *  - the About pair - `user` + `aboutDialogVisible` + `showAboutDialog`, moved AS-IS, empty user included. The
 *    copy renders `${firstname} ${lastname} (${login})` out of the user store, and when this file was written that
 *    store had NO writer anywhere in `src` - candidate **D-16**, recorded here rather than fixed (D18: a fix never
 *    rides inside a refactor commit) and named as waiting for the identity read. THAT READ LANDED 2026-10-25 (the
 *    piece docs/P5-PLAN.md section 0 names) and it landed OUTSIDE this file: the router guard in `src/router/index.ts`
 *    asks `src/api/endpoints/userIdentityService.ts` for the four names the backend reads off the session's own
 *    credentials, and writes them into the store on the way into a signed-in page. This facade still owns no request
 *    (its own test pins that, and the guard's test pins the writer instead), so what it renders is still whatever the
 *    store holds: a filled store renders the name, and a failed read - or a backend answer of four empty strings,
 *    which is what an account with no profile really gets - still renders as two spaces and a pair of parentheses.
 *    What the line shows for one signed-in account in the browser is a browser reading and belongs to the user.
 *  - the network-error trio - the two refs plus `showNetworkErrorDialog`. `src/features/browse/useBrowseTreeWiring.ts`
 *    takes all three as deps and writes the refs directly in its `loadNodeNodes` catch, then calls the opener with
 *    NO argument in its `onNodeSelect` catch - which is the shipped shape of `if (msg)`: write the copy first, open
 *    without overwriting it. `useMarkdownEditor`, `useAttachments`, `useNoteDialogs` and `useNodeDialogs` all reach
 *    the opener too.
 *  - `noteColumns` - the ONE notes-table column array BOTH layouts render (`:note-columns`). Its commented-out
 *    `createDate` column travels with it, unrendered, the way the attachments table's commented-out
 *    `sha256Signature` column travelled to `src/features/attachments/useAttachments.ts` in `P4.7`: dead code
 *    moved, not cleaned (D18 + G41).
 *
 * What this file does NOT do yet: create the `reactive` wrapper. `reactive()` is what unwraps the refs on property
 * access (`model.x = $event` writes through), and it is built where the model is first CONSUMED - the first new
 * component of D25, in the next step - so this step ships no unused object.
 *
 * `P4.collapse-2c` grew the boundary by TEN names, and grew it by DEPS, not by declarations (decision D26 rule 2):
 * the first D25 component - `src/components/BrowseChrome.vue`, the chrome `2-57` - binds four names
 * `useLayoutPanels` owns, one `useMenu` owns and five `useSearch` owns. None of them is declared here. The view
 * hands the three composables' own outputs in through `BrowseModelDeps` and this function passes them on BY
 * REFERENCE, so `model.searchQuery` and `searchQuery` are the same ref, and the ref count this file declares stays
 * five. That is also why the call moved DOWN the view's `setup()`: a facade cannot hand out what its caller has not
 * built yet.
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
  /** The opener every other feature is handed as its `showNetworkError` dep. Optional argument ON PURPOSE: the
   *  shipped `onNodeSelect` catch writes the copy itself and then calls this with nothing. */
  showNetworkErrorDialog: (msg?: string) => void;
  /** The notes table's columns - one array, both layouts (the tree's second copy is D-1, closed in `P4.4`). A
   *  `ComputedRef` and not a `Ref` since `R8.3` group B (2026-11-07): the header is asked from the dictionary, and an
   *  array built once at creation time is an array a language press cannot rebuild -- the same reason `useMenu.ts`'s
   *  model and `useAttachments.ts`'s `attachmentsColumns` changed shape. */
  noteColumns: ComputedRef<QTableColumn[]>;

  /* --- the ten names `P4.collapse-2c`'s chrome binds, arrived as deps and passed on by reference (D26 rule 2). ---
     The four below are `src/features/navigation/useLayoutPanels.ts`'s (`P4.2` owns them): the mobile drawer's open
     flag - written twice, by the `lt-md` toggle button AND by the `q-drawer` itself -, the sidebar toggle, the mode
     chip's label and the AI panel toggle. */
  /** Written by BOTH chrome surfaces: `@click="model.mobileMenuOpen = !model.mobileMenuOpen"` and the drawer's own
   *  `v-model`. It is one flag, not a copy per surface. */
  mobileMenuOpen: Ref<boolean>;
  /** The `menu` button's handler (`toggleSidebar`, `useLayoutPanels.ts:130`): desktop flips the sidebar, mobile
   *  cycles `mobileMode` - the reason the label below is a computed and not a boolean. */
  toggleSidebar: () => void;
  /** The `q-chip` label - Desktop / Tree / Editor / AI. Computed because it is DERIVED (`modeLabelFor(isMobile,
   *  mobileMode)` in `useLayoutPanels.ts`), and a derived name has one owner, not a re-declaration per component. */
  modeLabel: ComputedRef<string>;
  /** The `gt-sm` lightbulb button's handler. */
  toggleAssistant: () => void;
  /** `useMenu`'s 19 grouped entries (`src/features/ui/useMenu.ts`, `P4.1`), rendered twice by `MenuList.vue` -
   *  `variant="bar"` in the toolbar, `variant="drawer"` in the drawer. */
  modelItems: Ref<MenuGroup[]>;
  /** `SearchBar.vue`'s `v-model` - the typed text, still the parent's (`SearchBar.vue`'s own `picked` ref is its
   *  `q-select` model, not the query). Written through the proxy by `v-model`'s `update:modelValue`. */
  searchQuery: Ref<string>;
  /** `SearchBar.vue`'s `:filtered-suggestions` - the merged tree + FTS list `useSearch` builds. */
  filteredSuggestions: Ref<SuggestionItem[]>;
  /** `SearchBar.vue`'s `:get-icon` - the bound `iconForSuggestion` (D-6: the parent owns the options, the renderer
   *  only draws them). */
  getIcon: (item: SuggestionItem) => string;
  /** `SearchBar.vue`'s `@search` handler - takes no argument of its own, the payload the renderer emits is simply
   *  not read (the shipped shape). */
  onAutocompleteSearch: () => Promise<void>;
  /** `SearchBar.vue`'s `@select` handler - one body for a picked node, an already-loaded note and an FTS note that
   *  needs its owning node loaded first (`useSearch.ts`, P4-PLAN sec E.1 "the FTS flow stays one function"). */
  onAutocompleteSelect: (value: SuggestionItem | null) => Promise<void>;
}

/**
 * What the view hands this facade (decision **D26** rule 2 in its measurable form): the chrome's ten names come from
 * the three composables that ALREADY own them - `useLayoutPanels`, `useMenu`, `useSearch` - and this file passes
 * them on, by reference, without declaring one ref or one handler of its own. `useBrowseModel.test.ts` pins that
 * identity (`model.searchQuery === deps.searchQuery`, ...), because "no second source of truth" is a claim about
 * object identity, and identity is measurable.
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
 * What a D25 component RECEIVES (decision **D26** option 1: ONE `reactive` model prop, not forty explicit props).
 * `reactive(browseModel)` - built in `BrowseView.vue`, where the model is first consumed - produces exactly this
 * type: the same members with the refs unwrapped, so `model.modeLabel` reads the value and
 * `model.searchQuery = $event` writes onto the ref `useSearch` owns. It is a VIEW of the same state, never a copy:
 * `toRaw(model)` is the object `useBrowseModel` returned (`useBrowseModel.test.ts` pins that identity).
 */
export type ReactiveBrowseModel = UnwrapNestedRefs<BrowseModel>;

export function useBrowseModel(deps: BrowseModelDeps): BrowseModel {
  const user = ref('');
  const aboutDialogVisible = ref(false);

  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  // Define Quasar table columns
  /* P8 ROW `R8.3` GROUP B (2026-11-07, the owner's "Do the whole thing"): the one live header of the notes table is asked
   *  from `src/i18n/messages.ts` -- and it REUSES `common.title.label`, the row the Properties dialog already asks, because
   *  a table column and a dialog's first line are one word. The list became a `computed` for the reason named on its type
   *  above. The commented-out `createDate` column below stands exactly as it was written, `label: 'Created At'` and all: it
   *  is commented markup, not screen copy, and `useBrowseModel.test.ts` pins its presence. */
  const noteColumns = computed<QTableColumn[]>(() => [
    {
      name: 'title',
      label: msg('common.title.label'),
      field: (row: Note) => row.title,
      align: 'left',
      /* P5.10 (2026-10-29): `sortable: true` is GONE from the one live column of the notes table, and it is not a
         style choice. The table is paginated by the server - `src/components/NotesPanel.vue` hands QTable a
         `rows-number`, which is what tells Quasar the rows it is given are ONE page and that it must neither slice nor
         sort them - and the backend's own paging rule drops a caller's sort outright
         (`backend/src/main/java/com/notenode/backend/web/Paging.java`). An arrow that changes nothing on the way to the
         database is a lie about what the user is looking at. Which column a note list may be ordered by is a ruling
         this phase has not made (it is named as an open decision in that file's own comment), so the order stays the
         one each address's query writes. */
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
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 1 debug console.log lines removed here; 0 behavior moved beyond the printing.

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
    // The chrome's ten names are passed on BY REFERENCE: each one is the very object this function was called
    // with, never a fresh declaration made here. Five refs are declared above and no more, whichever component
    // asks for more names - that is decision D26's "no new refs, no second source of truth". G50: this comment
    // deliberately does NOT spell the needles `useBrowseModel.test.ts` counts in this body (four bare refs, one
    // typed ref, ten hand-offs), because writing them here is what made the counted body answer 11 and 5.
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
