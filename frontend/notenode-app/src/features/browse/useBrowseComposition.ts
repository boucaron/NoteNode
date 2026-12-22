import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';

import { storeToRefs } from 'pinia';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import { usePropertiesStore } from '../../stores/propertiesStore';

import { useMarkdownEditor } from '../editor/useMarkdownEditor';
import { useLayoutPanels } from '../navigation/useLayoutPanels';
import { useShortcuts } from '../navigation/useShortcuts';
import { useMenu } from '../ui/useMenu';

import { useBrowseChromeWiring } from './useBrowseChromeWiring';
import { useBrowseDialogViews } from './useBrowseDialogViews';
import { useBrowseRowWiring } from './useBrowseRowWiring';
import { useBrowseTreeWiring } from './useBrowseTreeWiring';

/**
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse): the setup BODY of
 * `src/views/BrowseView.vue` -- every composable call it held, in the order it called them. A MOVE, not a rewrite.
 * This file owns NO state, no handler, no request, no `Notify`; the halves live in `./useBrowseDialogViews.ts`,
 * `./useBrowseRowWiring.ts` and `./useBrowseChromeWiring.ts` (D20 splits: each piece paid for its own lines out of
 * the 250-line budget for a non-test source file).
 *
 * THE ORDER IS THE POINT. Three composables in this chain register a mounted hook and Vue runs mounted hooks in
 * registration order: `useMarkdownEditor` (builds Vditor), `useBrowseTreeWiring` (starts the tree load),
 * `useShortcuts` (attaches the keydown listener); `src/features/navigation/useShortcuts.test.ts` pins that order
 * from THIS file's source text. `useLayoutPanels` keeps its position (its unmount hook, the resize listeners).
 * Four more positions are forced by dependencies: the chrome wiring after `useMenu` and the row half (it is handed
 * `modelItems` and the `guard`), the tree wiring after the chrome wiring (its two `catch` blocks write the
 * facade's network-error pair), the dialog half after the wiring (its deps include `findAndSelectNode`) and
 * `useShortcuts` last (its deps are the openers it returns).
 *
 * THE THUNK IDIOM (P4.1) breaks the one cycle in that chain: the menu is built while the handlers it calls are
 * still below it, so every entry is `() => handleX()` and nothing is looked up until an item is clicked. The deps
 * declared further down the file (`showNetworkError` / `showAttachments`, `onNodeSelect` / `selectNodeKey`,
 * `showNetworkErrorDialog`) travel as thunks for the same measured reason: handing the value itself is TS2448.
 */
export function useBrowseComposition() {
  const $q = useQuasar();
  // P3.2: only used to reach the new /help page from the Help menu
  const router = useRouter();

  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  /* Item 28 (2026-10-30, "1 both"): the subject of the two `Properties` menu entries. Reached here rather than
     threaded through a model because it is wiring, and the dialog that reads it is mounted once in
     `src/components/BrowseOtherDialogs.vue` while the panels that would otherwise hold it are mounted twice. */
  const propertiesStore = usePropertiesStore();

  /* `selectedNode` / `moveTargetNode` are not read here: the node dialogs ask `treeStore.selectedNode` and the Move
     dialog's confirm asks `treeStore.moveTargetNode` (`P4.5`). `moveTargetKey` is handed down because the dialog's
     tree binds it; `selectedKey` stays the ONE node key QTree reads (D-9, `P4.fix-4`). */
  const { roots: treeData, selectedKey, expandedKeys, moveTargetKey } = storeToRefs(treeStore);
  const { rows: notesData, selected: selectedNote, totalRows: notesTotal } = storeToRefs(notesStore);

  /* P4.2: `useLayoutPanels` owns the sidebar / AI panel / mobile drawer / mode label / font scale / day-night names
     (D26 rule 2: the one place a name is declared stays there). `setEditorTheme` is a thunk because
     `useMarkdownEditor` is called below: day and night re-theme whichever editor instance is live. */
  const {
    showSidebar,
    showAssistant,
    /* THE FOUR RESIZE NAMES (2026-12-18, Option A: user-resizable desktop panels): the desktop half of the layout
       binds them. Only the two widths and the two drag starts cross this file; the drag-step listeners and the
       storage write stay with the owner in `../navigation/useLayoutPanels.ts`, the only place a width is written.
       Re-pointed 2026-12-20 (the owner's ordered iPad pointer swap, option 1): the drag starts carry a
       `PointerEvent` and the owner's listeners are `pointermove` / `pointerup`. Nothing of this file moved in that
       act: the same four names cross, 0 width is written here. */
    sidebarWidth,
    assistantWidth,
    startResize,
    startResizeAssistant,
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

  const { modelItems } = useMenu({
    newNode: () => handleNewNode(),
    renameNode: () => handleRenameNode(),
    deleteNode: () => handleDeleteNode(),
    refreshTree: () => handleRefresh(),
    nodeHistory: () => handleNodeHistory(),
    nodeRestore: () => handleNodeRestore(),
    // Item 28 (2026-10-30, "1 both"): the two `Properties` entries. The note one follows the reading the grey-outs of
    // `../ui/useMenu.ts` use - the picked row, or the note on screen when the table has none - and the folder one
    // follows the tree's single handle (`selectedNode`'s `data` IS the backend row the sidebar renders,
    // `src/models/TreeNode.ts`). Both are openers: this file writes a subject into the store and never a word.
    nodeProperties: () => propertiesStore.openFolderProperties(treeStore.selectedNode?.data),
    // Item 26 (2026-10-30, docs/P5-PLAN.md sec 2, answer 4): the folder `Move` entry calls the opener of the owner in
    // `src/features/move/`, handed up by the dialog half below. This file owns no part of that move.
    moveFolder: () => handleMoveFolder(),
    newNote: () => handleNewNote(),
    renameNote: () => handleRenameNote(),
    moveNote: () => handleMoveNote(),
    saveNote: () => handleSaveNote(),
    deleteNote: () => handleDeleteNote(),
    noteHistory: () => handleHistory(),
    noteRestore: () => handleNoteRestore(),
    noteProperties: () => propertiesStore.openNoteProperties(notesStore.selected[0] ?? currentNote.value ?? undefined),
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

  /* P4.5's guard and P4.5a's two notes-table paths, wired by `./useBrowseRowWiring.ts` since 2026-10-25, and the
     two `Restore` openers since 2026-10-26 (item 22). Since 2026-10-27 all five returned names are destructured
     once here and the menu thunks use the plain `() => handleX()` idiom. ASK 30 (2026-10-28) took the two panels'
     `Restore` buttons out: the two openers left the return bundle; the menu thunks above are their only callers. */
  const rowWiring = useBrowseRowWiring({
    $q,
    hasContentChanged,
    notesStore,
    editor,
    showNetworkErrorDialog: (msg) => showNetworkErrorDialog(msg),
  });
  const { guard, onRowClick, onTableSelection, handleNodeRestore, handleNoteRestore } = rowWiring;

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

  /* D18: `onResize` / `stopResize` and their assistant twins stay undestructured -- no binding of this file reads a
     drag-step listener, whichever name it carries (re-taken 2026-12-18 Option A and 2026-12-20 pointer swap; the
     four resize names destructured above are the ones the desktop layout binds). */
  const { handleRefresh, onNodeSelect, onNotesPagination, notesPage, onMoveNoteSelect, findAndSelectNode } =
    useBrowseTreeWiring({
      treeStore,
      treeData,
      notesStore,
      networkErrorDialogMessage,
      networkErrorDialogVisible,
      showNetworkErrorDialog,
      onRowClick,
    });

  /* P4.collapse-2h: the dialog half - the two composers `P4.5` / `P4.5b` built, the two `P4.7` owners whose dialogs
     sit in the third view, and the three narrowed model views (D-17: 15 / 11 / 15). What comes back is the three
     views the template feeds plus the openers this file's menu thunks and `useShortcuts`' deps call. */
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
    handleMoveFolder,
    handleNodeHistory,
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
    /* Item 26 (2026-10-30): the tree's own re-read, handed to the folder move's owner as a THUNK (the chain's idiom
       and what `./useBrowseDialogViews.ts` is typed for). `handleRefresh` is the same call the `Refresh` menu entry
       makes: both walks, one build of the model. */
    reloadTree: () => handleRefresh(),
    selectedNote,
    isDark,
    insertValue,
    /* P5.11 (2026-10-30, docs/P5-PLAN.md sec 6 row 7, answer 4): which note the attachments dialog lists - a THUNK
       over `currentNote`, because the note to open for is the one on screen when the dialog opens. No note open
       answers null, and null is the whole list. */
    attachmentNoteId: () => currentNote.value?.id ?? null,
    user,
    aboutDialogVisible,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
  });

  /* P4.8: the keyboard, called HERE so the listener is attached where the two inline statements used to attach it
     and the four deps are initialised values rather than thunks. `handleCut` / `handleCopy` / `handlePaste` are the
     three clipboard stubs the menu's cut / copy / paste thunks call -- silent no-ops since the 2026-12-19 strip
     (`7b985ac`, review row 7); still no clipboard (P5 / P8), and 0 template binding reads them. */
  const { handleCut, handleCopy, handlePaste } = useShortcuts({
    newNote: handleNewNote,
    deleteNote: handleDeleteNote,
    renameNote: handleRenameNote,
    saveNote: handleSaveNote,
  });

  /* The whole of what `src/views/BrowseView.vue`'s template binds and nothing else: the chrome's model view, the
     two layouts' props (refs cross by reference, so `selectedKey = $event` still writes through to the ref
     `src/stores/treeStore.ts` owns) and the three dialog views. The four resize names (2026-12-18, Option A) are
     handed on by reference exactly as the two flags above them are - this file re-declares none of them. */
  return {
    model,
    showSidebar,
    showAssistant,
    sidebarWidth,
    assistantWidth,
    startResize,
    startResizeAssistant,
    mobileMode,
    treeData,
    selectedKey,
    expandedKeys,
    notesData,
    noteColumns,
    selectedNote,
    notesTotal,
    notesPage,
    currentNote,
    onNodeSelect,
    onNotesPagination,
    onRowClick,
    onTableSelection,
    handleHistory,
    handleNodeHistory,
    noteDialogModel,
    nodeDialogModel,
    otherDialogModel,
  };
}
