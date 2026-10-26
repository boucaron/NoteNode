import { reactive, type ComputedRef, type Ref } from 'vue';

import { useSearch } from '../search/useSearch';
import type { UnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import type { MenuGroup } from '../../models/MenuModel';
import type { Note } from '../../models/Note';
import type { AppTreeNode } from '../../models/TreeNode';

import { useBrowseModel } from './useBrowseModel';

/**
 * 2026-10-26 - P5 Piece B's follow-on (docs/P5-PLAN.md sec 6, the folder-history read side): the chrome half leaves
 * `./useBrowseComposition.ts` as a wiring file, the same way `P4.collapse-2c` handed the chrome its own component and
 * the same way 2026-10-25's **D20** splits handed the row half to `./useBrowseRowWiring.ts` and the tree half to
 * `./useBrowseTreeWiring.ts`. A MOVE, not a rewrite: `useSearch` is called with the same seven deps in the same order,
 * `useBrowseModel` with the same ten, `reactive(browseModel)` is the one wrapper, and the same seven names are read
 * off the facade. No dep is re-typed, no handler body moved, no call order changed.
 *
 * WHY THIS BLOCK AND NOT ANOTHER, measured before choosing. Moving a call out of the composition sheds nothing,
 * because its deps and its return names have to travel with it: the menu block is 23 lines in the composition and
 * would be a 23-line call to any file, and the facade call is 15 lines and would be 16. A seam sheds lines only
 * where a NAME stops travelling, and the only place in the composition where that is true is the search output -
 * `searchQuery`, `filteredSuggestions`, `onAutocompleteSearch`, `onAutocompleteSelect` and `getIcon` are destructured
 * there for exactly ONE consumer, the facade three lines below, and they are not in its return bundle: the chrome
 * reads them off `model`. Hand both calls to one file and those five names exist only inside it, which is the shed
 * (38 lines out of the composition, 27 back in) that the menu entry needed.
 *
 * WHAT THIS FILE DOES NOT OWN: no state but the one `reactive` VIEW of the facade (`toRaw(model)` IS the object
 * `useBrowseModel` returned - `useBrowseModel.test.ts` pins that identity), no handler body, no request, no `Notify`.
 * `useSearch` still owns every search name and `useBrowseModel` stays a pass-through facade that hands the ten chrome
 * names on by reference and declares five refs and no more (D26 rule 2). This file is a wiring file: it calls owners
 * in the order the composition called them and hands back the seven names the composition reads.
 *
 * WHY THE ORDER IS SAFE TO MOVE AS A BLOCK: `useSearch` and `useBrowseModel` register no lifecycle hook, so the three
 * mounted hooks the shipped page depends on - the editor's Vditor build, the tree load in `./useBrowseTreeWiring.ts`,
 * the keydown listener in `../navigation/useShortcuts.ts` - keep the registration order `src/features/navigation/useShortcuts.test.ts`
 * pins from the composition's call positions. Inside this file the two calls keep the order the composition had them
 * in, and this file is called at that same position: after `useMenu` (it is handed `modelItems`) and after
 * `./useBrowseRowWiring.ts` (it is handed the `guard` the search takes), before the tree wiring and the dialog half
 * that read the facade names back out of it.
 *
 * THE ONE NAMED DEVIATION TRAVELS WITH THE CODE IT DESCRIBES: `onNodeSelect` is still a forward thunk, because this
 * call sits above the wiring that creates the handler - the deviation `P4.collapse-2c` recorded for the composition,
 * and `src/features/search/useSearch.test.ts` still pins the two branches that call it.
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

  /* P4.3: the search feature keeps its own `searchQuery`; this supplies the tree / notes it filters, the store's
     key writer (D-9's single key), the shared guard and the row loader. `onNodeSelect` is a thunk: this call sits
     above the wiring that creates it - the one named deviation `P4.collapse-2c` recorded, and `useSearch.test.ts`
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
     view; `noteColumns` is the ONE column array both layouts render; the About pair and the network-error trio are
     the facade's (`P4.collapse-2b`). */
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
