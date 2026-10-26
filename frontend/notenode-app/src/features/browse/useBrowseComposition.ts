import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';

import { storeToRefs } from 'pinia';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';

import { useMarkdownEditor } from '../editor/useMarkdownEditor';
import { useLayoutPanels } from '../navigation/useLayoutPanels';
import { useShortcuts } from '../navigation/useShortcuts';
import { useMenu } from '../ui/useMenu';

import { useBrowseChromeWiring } from './useBrowseChromeWiring';
import { useBrowseDialogViews } from './useBrowseDialogViews';
import { useBrowseRowWiring } from './useBrowseRowWiring';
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
 * dependencies, unchanged: the chrome wiring after `useMenu` and the row half (it is handed `modelItems` and the
 * `guard`, and it is where `useSearch` and the facade are now called), the tree wiring after the chrome wiring (its
 * two `catch` blocks write the facade's network-error pair), the dialog half after the wiring (its deps include
 * `findAndSelectNode`) and `useShortcuts` last (its deps are the openers it returns).
 *
 * THE THUNK IDIOM (P4.1) breaks the one cycle in that chain: the menu is built while the handlers it calls are
 * still below it, so every entry is `() => handleX()` and nothing is looked up until an item is clicked - and
 * `showNetworkError` / `showAttachments` (editor deps) plus `onNodeSelect` / `selectNodeKey` (handed on to the chrome
 * wiring, which hands them to `useSearch`) are the same idiom for the same reason. They are the only indirection
 * here, and the view already had exactly these.
 *
 * What this file does NOT own: NO state at all - not even the `reactive` VIEW of the chrome facade, which travels in
 * `./useBrowseChromeWiring.ts` since 2026-10-26 (D26 rule 2 holds there: `toRaw(model)` IS the object `useBrowseModel`
 * returned, and `useSearch` still owns every search name) - no handler defined here, no request, no `Notify`. The
 * dialog half - the two composers, `useHistory`, `useAttachments` and the three model views D-17 types (15 / 11 / 15)
 * - lives in `./useBrowseDialogViews.ts`. **2026-10-25 (Piece B): the row half lives in `./useBrowseRowWiring.ts` -
 * the folder menu entry took this file over 250 lines and it was SPLIT, not excused (D20); that file's header
 * measures it. 2026-10-26: the chrome half left for the same reason, and that file's header measures why the shed
 * was 11 lines where a moved call alone would have shed none.**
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

  /* P4.1: the 21 caller thunks of a 22-entry menu model live in `src/features/ui/menuGroups.ts` (the array moved out
     of `useMenu.ts` on 2026-10-25, D20); this supplies thunks. */
  const { modelItems } = useMenu({
    newNode: () => handleNewNode(),
    renameNode: () => handleRenameNode(),
    deleteNode: () => handleDeleteNode(),
    refreshTree: () => handleRefresh(),
    nodeHistory: () => handleNodeHistory(),
    nodeTrash: () => handleNodeTrash(),
    newNote: () => handleNewNote(),
    renameNote: () => handleRenameNote(),
    moveNote: () => handleMoveNote(),
    saveNote: () => handleSaveNote(),
    deleteNote: () => handleDeleteNote(),
    noteHistory: () => handleHistory(),
    noteTrash: () => handleNoteTrash(),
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

  /* P4.5's guard and P4.5a's two notes-table paths, wired by `./useBrowseRowWiring.ts` since 2026-10-25. */
  const { guard, onRowClick, onTableSelection } = useBrowseRowWiring({ $q, hasContentChanged, notesStore, editor });

  /* P4.3's search and P4.collapse-2b's chrome facade left this file on 2026-10-26 to `./useBrowseChromeWiring.ts`,
     which calls them in the order they were called here and hands back the eight names this file reads: the chrome's
     `model`, and the seven the tree wiring and the dialog half are fed. The five search names are gone from this
     file because the facade consumes them inside that one - `model.searchQuery` is still the very ref `useSearch`
     owns, and D-17's 15 / 11 / 15 dialog views are untouched. `isDark` still arrives from `src/stores/uiStore.ts`
     through `useLayoutPanels`, as below. */
  const {
    model,
    user,
    aboutDialogVisible,
    showAboutDialog,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    showNetworkErrorDialog,
    noteColumns,
  } = useBrowseChromeWiring({
    mobileMenuOpen,
    toggleSidebar,
    modeLabel,
    toggleAssistant,
    modelItems,
    treeData,
    notesData,
    selectedNote,
    onNodeSelect: (key) => onNodeSelect(key),
    selectNodeKey: (nodeKey) => treeStore.selectNodeKey(nodeKey),
    guard,
    loadRowContent,
  });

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
     dialogs sit in the third view, and the three narrowed model views (D-17: 15 / 11 / 15, the 15th being
     `historyTarget` since 2026-10-25). What comes back is the three views the template feeds plus the openers this
     file's menu thunks and `useShortcuts`' deps call, `handleHistory` and `handleNodeHistory` among them. */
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
    handleNodeHistory,
    handleNoteTrash,
    handleNodeTrash,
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
    handleNodeHistory,
    noteDialogModel,
    nodeDialogModel,
    otherDialogModel,
  };
}
