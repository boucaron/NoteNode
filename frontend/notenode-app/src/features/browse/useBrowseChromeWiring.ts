import { reactive, type ComputedRef, type Ref } from 'vue';

import { useSearch } from '../search/useSearch';
import type { UnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import type { MenuGroup } from '../../models/MenuModel';
import type { Note } from '../../models/Note';
import type { AppTreeNode } from '../../models/TreeNode';

import { useBrowseModel } from './useBrowseModel';

/**
 * The chrome half of `./useBrowseComposition.ts`, split out 2026-10-26 (the chrome seam, on top of `P4.collapse-2c`;
 * same shape as the 2026-10-25 **D20** row/tree splits). A MOVE, not a rewrite: `useSearch` takes the same seven deps
 * in the same order, `useBrowseModel` the same ten, `reactive(browseModel)` is the one wrapper, and the same seven
 * names are read off the facade. No dep re-typed, no handler body moved, no call order changed.
 *
 * WHY THIS SEAM: a call moved out of the composition sheds nothing unless a NAME stops travelling with it, and the
 * only such place there is the search output - `searchQuery`, `filteredSuggestions`, `onAutocompleteSearch`,
 * `onAutocompleteSelect` and `getIcon` are destructured there for exactly ONE consumer (the facade below) and are not
 * in its return bundle; the chrome reads them off `model`. Handing both calls here confines those five names to this
 * file: 38 lines out of the composition, 27 back in.
 *
 * WHAT THIS FILE DOES NOT OWN: no state but the one `reactive` VIEW of the facade - `toRaw(model)` IS the object
 * `useBrowseModel` returned (identity pinned by `useBrowseModel.test.ts`) - no handler body, no request, no `Notify`.
 * `useSearch` still owns every search name; `useBrowseModel` stays a pass-through facade (D26 rule 2: ten chrome
 * names on by reference, five refs and no more).
 *
 * CALL ORDER IS LOAD-BEARING: neither owner registers a lifecycle hook, so the three mounted hooks the page depends
 * on - the editor's Vditor build, the tree load in `./useBrowseTreeWiring.ts`, the keydown listener in
 * `../navigation/useShortcuts.ts` - keep the registration order `useShortcuts.test.ts` pins. This file is called at
 * the composition's position: after `useMenu` (handed `modelItems`) and after `./useBrowseRowWiring.ts` (handed the
 * `guard` the search takes), before the tree wiring and the dialog half.
 *
 * The one named deviation - `onNodeSelect` as a forward thunk - is documented at the `useSearch` call below.
 */

/** What this wiring needs from the composition, each name typed to the owner that already holds it. */
export interface BrowseChromeWiringDeps {
  /** `../navigation/useLayoutPanels.ts`'s - the mobile drawer's open flag, written by both chrome surfaces. */
  mobileMenuOpen: Ref<boolean>;
  /** `../navigation/useLayoutPanels.ts`'s. */
  toggleSidebar: () => void;
  /** `../navigation/useLayoutPanels.ts`'s derived label - a computed, not a copy per component. */
  modeLabel: ComputedRef<string>;
  /** `../navigation/useLayoutPanels.ts`'s. */
  toggleAssistant: () => void;
  /** `../ui/useMenu.ts`'s model, rendered twice by `MenuList.vue` (D15). */
  modelItems: Ref<MenuGroup[]>;
  /** `src/stores/treeStore.ts`'s `roots`, via `storeToRefs` - the tree `SearchBar` filters. */
  treeData: Ref<AppTreeNode[]>;
  /** `src/stores/notesStore.ts`'s `rows`, via `storeToRefs`. */
  notesData: Ref<Note[]>;
  /** `src/stores/notesStore.ts`'s `selected`, via `storeToRefs`. */
  selectedNote: Ref<Note[]>;
  /** A FORWARD THUNK over `./useBrowseTreeWiring.ts`'s handler - see the header. */
  onNodeSelect: (key: string | null) => void | Promise<void>;
  /** `treeStore.selectNodeKey` - the only writer of the single QTree key (D-9) - handed as the composition already
   *  hands it, and passed on to `useSearch` untouched. */
  selectNodeKey: (key: string) => void;
  /** `./useBrowseRowWiring.ts`'s shared unsaved-changes dialog (D-5). */
  guard: UnsavedChangesGuard;
  /** `../editor/useMarkdownEditor.ts`'s row loader. */
  loadRowContent: (row: Note) => void;
}

export function useBrowseChromeWiring(deps: BrowseChromeWiringDeps) {
  const {
    mobileMenuOpen,
    toggleSidebar,
    modeLabel,
    toggleAssistant,
    modelItems,
    treeData,
    notesData,
    selectedNote,
    onNodeSelect,
    selectNodeKey,
    guard,
    loadRowContent,
  } = deps;

  /* P4.3: search keeps its own `searchQuery`; this call supplies the tree / notes it filters, the store's key writer
     (the single QTree key, D-9), the shared guard and the row loader. `onNodeSelect` is a forward thunk because this
     call sits above the wiring that creates it - the one named deviation `P4.collapse-2c` recorded; `useSearch.test.ts`
     pins the two branches that call it. */
  const { searchQuery, filteredSuggestions, onAutocompleteSearch, onAutocompleteSelect, getIcon } = useSearch({
    treeData,
    notesData,
    selectedNote,
    onNodeSelect: (key) => onNodeSelect(key),
    selectNodeKey,
    guard,
    loadRowContent,
  });

  /* P4.2's `isDark` is read from its single source (`src/stores/uiStore.ts`) and handed to the History / Attachment
     view; `noteColumns` is the ONE column array both layouts render; the About pair and the network-error trio are the
     facade's (`P4.collapse-2b`). */
  const browseModel = useBrowseModel({
    mobileMenuOpen,
    toggleSidebar,
    modeLabel,
    toggleAssistant,
    modelItems,
    searchQuery,
    filteredSuggestions,
    onAutocompleteSearch,
    onAutocompleteSelect,
    getIcon,
  });
  const model = reactive(browseModel);
  const {
    user,
    aboutDialogVisible,
    showAboutDialog,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    showNetworkErrorDialog,
    noteColumns,
  } = browseModel;

  return {
    model,
    user,
    aboutDialogVisible,
    showAboutDialog,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    showNetworkErrorDialog,
    noteColumns,
  };
}
