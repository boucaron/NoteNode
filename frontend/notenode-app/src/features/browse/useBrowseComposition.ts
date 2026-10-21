import { reactive } from 'vue';

import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';

import { storeToRefs } from 'pinia';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';

import { useMarkdownEditor } from '../editor/useMarkdownEditor';
import { useLayoutPanels } from '../navigation/useLayoutPanels';
import { useShortcuts } from '../navigation/useShortcuts';
import { useNoteRowSelection } from '../note/useNoteRowSelection';
import { useUnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import { useSearch } from '../search/useSearch';
import { useMenu } from '../ui/useMenu';

import { useBrowseDialogViews } from './useBrowseDialogViews';
import { useBrowseModel } from './useBrowseModel';
import { useBrowseTreeWiring } from './useBrowseTreeWiring';

/**
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse) - the setup BODY leaves
 * `src/views/BrowseView.vue`: every composable call it held, its deps spelled as they were, in the order it called
 * them. A MOVE, not a rewrite - no handler body, no dialog copy, no `console` line, no order of store writes
 * changed - and the pre-move file with every narration comment it carried is kept verbatim in the git-ignored
 * `logs/p4_2h_snap/BrowseView.pre2h-20261021.vue` rather than paraphrased here.
 *
 * THE ORDER IS THE POINT. Three composables in this chain register a mounted hook and Vue runs mounted hooks in
 * registration order: `useMarkdownEditor` (builds Vditor), `useBrowseTreeWiring` (`handleRefresh` starts the tree
 * load), `useShortcuts` (attaches the keydown listener). Call position holds that order, so
 * `src/features/navigation/useShortcuts.test.ts` now pins it from THIS file's source text; `useLayoutPanels`
 * registers an `onUnmounted` (its resize listeners) and keeps its position. Four more positions are forced by
 * dependencies, unchanged: the facade after `useMenu` and `useSearch` (it hands their outputs to the chrome), the
 * wiring after the facade (its two `catch` blocks write the facade's network-error pair), the dialog half after
 * the wiring (its deps include `findAndSelectNode`) and `useShortcuts` last (its deps are the openers it returns).
 *
 * THE THUNK IDIOM (P4.1) breaks the one cycle in that chain: the menu is built while the handlers it calls are
 * still below it, so every entry is `() => handleX()` and nothing is looked up until an item is clicked - and
 * `showNetworkError` / `showAttachments` (editor deps) plus `onNodeSelect` / `selectNodeKey` (search deps) are the
 * same idiom for the same reason. They are the only indirection here, and the view already had exactly these.
 *
 * What this file does NOT own: no state but the one `reactive` VIEW of the facade (D26 rule 2: `toRaw(model)` IS
 * the object `useBrowseModel` returned), no handler defined here, no request, no `Notify`. The dialog half - the
 * two composers, `useHistory`, `useAttachments` and the three model views D-17 types (15 / 11 / 14) - lives in
 * `./useBrowseDialogViews.ts`.
 */
export function useBrowseComposition() {
  const $q = useQuasar();
  // P3.2: only used to reach the new /help page from the Help menu
  const router = useRouter();

  const treeStore = useTreeStore();
  const notesStore = useNotesStore();

  /* `selectedNode` / `moveTargetNode` are not read here: the node dialogs ask `treeStore.selectedNode` and the Move
     dialog's confirm asks `treeStore.moveTargetNode` (`P4.5`). `moveTargetKey` is handed down because the dialog's
     tree binds it; `selectedKey` stays the ONE node key QTree reads (D-9, `P4.fix-4`). */
  const { roots: treeData, selectedKey, expandedKeys, moveTargetKey } = storeToRefs(treeStore);
  const { rows: notesData, selected: selectedNote } = storeToRefs(notesStore);

  /* P4.2's composable owns the sidebar / AI panel / mobile drawer / mode label / font scale / day-night names (D26
     rule 2: the one place a name is declared stays there). Four are chrome deps the facade passes on, two are
     editor deps, the rest are menu thunks' targets. `setEditorTheme` is a thunk because `useMarkdownEditor` is
     called below: day and night re-theme whichever editor instance is live. */
  const {
    showSidebar,
    showAssistant,
    toggleSidebar,
    toggleAssistant,
    mobileMenuOpen,
    mobileMode,
    isMobileLayout,
    modeLabel,
    isDark,
    handleFontIncrease,
    handleFontDecrease,
    handleFontDefaults,
    dayMode,
    nightMode,
  } = useLayoutPanels({
    setEditorTheme: (theme) => setEditorTheme(theme),
  });

  /* P4.6: the live Vditor instance and everything that touches it, `currentNote` and the content baseline
     (`src/stores/editorStore.ts`). `editor` answers the port `P4.5` declared (`noteEditorPort.ts`);
     `handleSaveNote` / `hasContentChanged` / `loadRowContent` are the names the menu entry, the guard and
     `useSearch` already used. `showNetworkError` and `showAttachments` are thunks over names initialised below. */
  const { currentNote, editor, handleSaveNote, hasContentChanged, loadRowContent, insertValue, setEditorTheme } =
    useMarkdownEditor({
      isMobileLayout,
      isDark,
      notesStore,
      showNetworkError: (msg) => showNetworkErrorDialog(msg),
      showAttachments: () => showAttachmentDialog(),
    });

  /* P4.1: the 19 entries live in `src/features/ui/useMenu.ts`; this supplies only the handlers, as thunks. */
  const { modelItems } = useMenu({
    newNode: () => handleNewNode(),
    renameNode: () => handleRenameNode(),
    deleteNode: () => handleDeleteNode(),
    refreshTree: () => handleRefresh(),
    newNote: () => handleNewNote(),
    renameNote: () => handleRenameNote(),
    moveNote: () => handleMoveNote(),
    saveNote: () => handleSaveNote(),
    deleteNote: () => handleDeleteNote(),
    cutNote: () => handleCut(),
    copyNote: () => handleCopy(),
    pasteNote: () => handlePaste(),
    fontIncrease: () => handleFontIncrease(),
    fontDecrease: () => handleFontDecrease(),
    fontDefaults: () => handleFontDefaults(),
    dayMode: () => dayMode(),
    nightMode: () => nightMode(),
    openHelp: () => router.push({ path: '/help', query: { redirect: '/browse' } }),
    showAbout: () => showAboutDialog(),
  });

  /* P4.5: ONE copy of the "Unsaved Changes / Discard" dialog - the three hand-written copies plus the checkbox
     path `P4.5a` added (D-5) - and P4.5 / P4.5a's two notes-table paths, `@row-click` and `@update:selected`,
     which both layouts bind the way they always did. `useSearch` receives this very `guard`. */
  const { guard } = useUnsavedChangesGuard({ $q, hasContentChanged });
  const { onRowClick, onTableSelection } = useNoteRowSelection({ notesStore, guard, editor });

  /* P4.3: the search feature keeps its own `searchQuery`; this supplies the tree / notes it filters, the store's
     key writer (D-9's single key), the shared guard and the row loader. `onNodeSelect` is a thunk: this call sits
     above the wiring that creates it - the one named deviation `P4.collapse-2c` recorded, and `useSearch.test.ts`
     pins the two branches that call it. */
  const { searchQuery, filteredSuggestions, onAutocompleteSearch, onAutocompleteSelect, getIcon } = useSearch({
    treeData,
    notesData,
    selectedNote,
    onNodeSelect: (key) => onNodeSelect(key),
    selectNodeKey: (nodeKey) => treeStore.selectNodeKey(nodeKey),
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

  /* P4.2's own note travels with the wiring it describes: `sidebarWidth` / `startResize` / `onResize` / `stopResize`
     answer 0 in `DesktopLayout.vue`, `MobileLayout.vue` and `BrowseChrome.vue` - no binding in either surface ever
     read them, `2g` left them declared by `useLayoutPanels` and fixed nothing (D18), and they are not destructured
     here either; the composable still wires its own mousemove / mouseup pair and removes it on unmount. */
  const { handleRefresh, onNodeSelect, onMoveNoteSelect, findAndSelectNode } = useBrowseTreeWiring({
    treeStore,
    treeData,
    notesStore,
    networkErrorDialogMessage,
    networkErrorDialogVisible,
    showNetworkErrorDialog,
    onRowClick,
  });

  /* P4.collapse-2h: the dialog half - the two composers `P4.5` / `P4.5b` built, the two `P4.7` owners whose
     dialogs sit in the third view, and the three narrowed model views (D-17: 15 / 11 / 14). What comes back is the
     three views the template feeds plus the openers this file's menu thunks and `useShortcuts`' deps call:
     `showAttachmentDialog` is the editor's thunk target and `handleHistory` is both layouts' `@history`. */
  const {
    noteDialogModel,
    nodeDialogModel,
    otherDialogModel,
    handleHistory,
    showAttachmentDialog,
    handleNewNote,
    handleRenameNote,
    handleDeleteNote,
    handleMoveNote,
    handleNewNode,
    handleRenameNode,
    handleDeleteNode,
  } = useBrowseDialogViews({
    guard,
    treeStore,
    notesStore,
    editor,
    findAndSelectNode,
    showNetworkErrorDialog,
    treeData,
    moveTargetKey,
    onMoveNoteSelect,
    selectedNote,
    isDark,
    insertValue,
    user,
    aboutDialogVisible,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
  });

  /* P4.8: the keyboard, mounted ONCE, called HERE so the listener is attached where the two inline statements used
     to attach it and the four deps are initialised values rather than thunks. `handleCut` / `handleCopy` /
     `handlePaste` are the three `console.log` stubs the menu's cut / copy / paste thunks call - still not a
     clipboard (P5 / P8), and no template binding reads them. */
  const { handleCut, handleCopy, handlePaste } = useShortcuts({
    newNote: handleNewNote,
    deleteNote: handleDeleteNote,
    renameNote: handleRenameNote,
    saveNote: handleSaveNote,
  });

  /* The whole of what `src/views/BrowseView.vue`'s template binds and nothing else: the chrome's model view, the
     two layouts' props (refs cross by reference, so `selectedKey = $event` still writes through to the ref
     `src/stores/treeStore.ts` owns) and the three dialog views. */
  return {
    model,
    showSidebar,
    showAssistant,
    mobileMode,
    treeData,
    selectedKey,
    expandedKeys,
    notesData,
    noteColumns,
    selectedNote,
    currentNote,
    onNodeSelect,
    onRowClick,
    onTableSelection,
    handleHistory,
    noteDialogModel,
    nodeDialogModel,
    otherDialogModel,
  };
}
