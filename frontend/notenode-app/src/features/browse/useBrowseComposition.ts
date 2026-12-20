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
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1, the last row of the view collapse) - the setup BODY leaves
 * `src/views/BrowseView.vue`: every composable call it held, its deps spelled as they were, in the order it called
 * them. A MOVE, not a rewrite - no handler body, no dialog copy, no `console` line, no order of store writes changed
 * (the pre-move file, with every narration comment it carried, is named in the view's own header).
 *
 * THE ORDER IS THE POINT. Three composables in this chain register a mounted hook and Vue runs mounted hooks in
 * registration order: `useMarkdownEditor` (builds Vditor), `useBrowseTreeWiring` (`handleRefresh` starts the tree
 * load), `useShortcuts` (attaches the keydown listener); `src/features/navigation/useShortcuts.test.ts` pins that
 * order from THIS file's source text. `useLayoutPanels` registers an `onUnmounted` (its resize listeners) and keeps
 * its position. Four more positions are forced by dependencies: the chrome wiring after `useMenu` and the row half
 * (it is handed `modelItems` and the `guard`), the tree wiring after the chrome wiring (its two `catch` blocks write
 * the facade's network-error pair), the dialog half after the wiring (its deps include `findAndSelectNode`) and
 * `useShortcuts` last (its deps are the openers it returns).
 *
 * THE THUNK IDIOM (P4.1) breaks the one cycle in that chain: the menu is built while the handlers it calls are still
 * below it, so every entry is `() => handleX()` and nothing is looked up until an item is clicked. `showNetworkError`
 * / `showAttachments` (editor deps), `onNodeSelect` / `selectNodeKey` (chrome deps) and the 2026-10-26
 * `showNetworkErrorDialog` (the row-wiring dep) are the same idiom for the same measured reason: the value is declared
 * further down the file, so what travels is a thunk over it - handing the value itself is TS2448.
 *
 * What this file does NOT own: NO state at all - not even the `reactive` VIEW of the chrome facade, which travels in
 * `./useBrowseChromeWiring.ts` (D26 rule 2: `toRaw(model)` IS the object `useBrowseModel` returned, and `useSearch`
 * still owns every search name) - no handler defined here, no request, no `Notify`. The dialog half, the row half and
 * the chrome half live in `./useBrowseDialogViews.ts`, `./useBrowseRowWiring.ts` and `./useBrowseChromeWiring.ts`,
 * each one a SPLIT rather than an exception to this project's 250-line budget for a non-test source file (decision
 * D20): Piece B paid for the folder `History` entry, the chrome seam paid for the two `History` entries, and item 22
 * (2026-10-26, "you remove me the dialog for the trash, I don't like that at all") paid for the two `Restore` entries
 * the same way - the two `*Trash` openers left this file with the owner that declared them, and the two openers the
 * menu thunks call now come back from the row half. That file's own header carries the prettier and TS2448
 * measurements that shaped the two statements below, because it has the room to hold them and this file does not.
 */
export function useBrowseComposition() {
  const $q = useQuasar();
  // P3.2: only used to reach the new /help page from the Help menu
  const router = useRouter();

  const treeStore = useTreeStore();
  const notesStore = useNotesStore();
  /* Item 28 (2026-10-30, your word "1 both"): the subject of the two `Properties` menu entries. Reached here rather than
     threaded through a model because it is wiring - a menu entry's command, the same kind of name `nodeRestore` and
     `noteRestore` are - and because the dialog that reads it is mounted once in `src/components/BrowseOtherDialogs.vue`
     while the panels that would otherwise hold it are mounted twice. */
  const propertiesStore = usePropertiesStore();

  /* `selectedNode` / `moveTargetNode` are not read here: the node dialogs ask `treeStore.selectedNode` and the Move
     dialog's confirm asks `treeStore.moveTargetNode` (`P4.5`). `moveTargetKey` is handed down because the dialog's
     tree binds it; `selectedKey` stays the ONE node key QTree reads (D-9, `P4.fix-4`). */
  const { roots: treeData, selectedKey, expandedKeys, moveTargetKey } = storeToRefs(treeStore);
  const { rows: notesData, selected: selectedNote, totalRows: notesTotal } = storeToRefs(notesStore);

  /* P4.2's composable owns the sidebar / AI panel / mobile drawer / mode label / font scale / day-night names (D26
     rule 2: the one place a name is declared stays there). Four are chrome deps the facade passes on, two are
     editor deps, the rest are menu thunks' targets. `setEditorTheme` is a thunk because `useMarkdownEditor` is
     called below: day and night re-theme whichever editor instance is live. */
  const {
    showSidebar,
    showAssistant,
    /* THE FOUR RESIZE NAMES, destructured at last (2026-12-18, Option A: user-resizable desktop panels, the owner's
       ordered word VERBATIM: 'Go for recommendation delegate the work, delegate after the review/tests'). The D18 line
       at `:195` of this file, re-taken here and not remembered, recorded that these names crossed no boundary because
       no binding read them;
       `src/views/BrowseView.vue` reads two of them as props and wires two emits with the other two, and the desktop
       half of the layout is where they land. Only the two WIDTHS and the two DRAG STARTS cross: the mousemove / mouseup
       listeners and the storage write stay with the owner in `../navigation/useLayoutPanels.ts`, which is the only
       place a width is ever written. */
    /* RE-POINTED IN NEW TEXT 2026-12-20 (the owner's ordered iPad pointer swap, option 1): the two DRAG STARTS
        above carry a `PointerEvent` now and the listener names on the owner's side are `pointermove` / `pointerup` --
        the sentence above stands as committed and is the record of the stop that wrote it. Nothing of THIS file moved
        in that act: the same four names cross, 0 width is written here, and the listener pair still has ONE owner. */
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
    // Item 28 (2026-10-30, your word "1 both"): the two `Properties` entries. The note one follows the same reading the
    // grey-outs of `../ui/useMenu.ts` use - the picked row, or the note on screen when the table has no picked row - and
    // the folder one follows the tree's single handle (`selectedNode` is a getter over the index, and its `data` IS the
    // backend row the sidebar renders - `src/models/TreeNode.ts`, so the tree and the dialog read the same object).
    // Both are openers and nothing else: this file writes a subject into the store and never a word.
    nodeProperties: () => propertiesStore.openFolderProperties(treeStore.selectedNode?.data),
    // Item 26 (2026-10-30, docs/P5-PLAN.md section 2, your answer 4): the folder `Move` entry calls the opener of the new
    // owner in `src/features/move/`, handed up by the dialog half below. This file owns no part of that move - no dialog
    // state, no request, no tree patch - which is the whole point of your answer 4.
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

  /* P4.5's guard and P4.5a's two notes-table paths, wired by `./useBrowseRowWiring.ts` since 2026-10-25, and the two
     `Restore` openers since 2026-10-26 (item 22); that file's header holds the prettier and TS2448 measurements. Since
     2026-10-27 all five names this line destructures are destructured once here, and the menu thunks went back to the
     plain `() => handleX()` idiom - the `rowWiring.` spelling was the price of not destructuring, and that price is
     gone. ASK 30 (2026-10-28) took the two panels' own `Restore` BUTTONS out, and with them the two names this file
     used to return for `src/views/BrowseView.vue` to bind: the five stay, because the two MENU thunks above
     (`nodeRestore`, `noteRestore`) are now the only callers these two names have. */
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

  /* P4.2's unread names - `sidebarWidth` / `startResize` / `onResize` / `stopResize` - are not destructured here (D18). */
  /* CORRECTED IN NEW TEXT 2026-12-18 (Option A), the line above standing byte-intact as the record of the stop that
     wrote it: this file destructures `sidebarWidth` and `startResize` now, with `assistantWidth` and
     `startResizeAssistant` beside them, because the desktop layout binds all four. `onResize` / `stopResize` and their
     assistant twins stay undestructured -- no binding reads a mousemove or a mouseup. */
  /* RE-POINTED IN NEW TEXT 2026-12-20 (option 1, the pointer swap): as of that stop the machine this sentence names
     runs on `pointermove` / `pointerup`. The claim this row guards survives unchanged -- 0 binding of this file reads a
     drag-step listener, whichever name it carries. */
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
    /* Item 26 (2026-10-30): the tree's own re-read, handed to the folder move's owner as a THUNK (`handleRefresh` is
       destructured above, but the chain's idiom is a thunk and a thunk is what `./useBrowseDialogViews.ts` is typed for).
       `handleRefresh` is the same call the `Refresh` menu entry makes two blocks above: both walks, one build of the model. */
    reloadTree: () => handleRefresh(),
    selectedNote,
    isDark,
    insertValue,
    /* P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): which note the Attachments dialog lists the
     * attachments OF - a THUNK over `currentNote`, because this call runs once at setup and the note to open for is the
     * one on screen when the user opens the dialog. No note open answers null, and null is the whole list. */
    attachmentNoteId: () => currentNote.value?.id ?? null,
    user,
    aboutDialogVisible,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
  });

  /* P4.8: the keyboard, mounted ONCE, called HERE so the listener is attached where the two inline statements used
     to attach it and the four deps are initialised values rather than thunks. `handleCut` / `handleCopy` /
     `handlePaste` are the three clipboard stubs the menu's cut / copy / paste thunks call -- silent no-ops since the
     2026-12-19 strip (`7b985ac`, review row 7), still no clipboard (P5 / P8), and 0 template binding reads them. */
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
    /* 2026-12-18 (Option A): the four names the desktop markup binds, handed on by reference exactly as the two flags
       above them are - this file re-declares none of them. */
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
