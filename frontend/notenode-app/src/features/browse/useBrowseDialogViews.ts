import { reactive, type ComputedRef, type Ref } from 'vue';

import type { Note } from '../../models/Note';
import type { AppTreeNode } from '../../models/TreeNode';
import type { useNotesStore } from '../../stores/notesStore';
import type { useTreeStore } from '../../stores/treeStore';
import { useAttachments } from '../attachments/useAttachments';
import { useHistory } from '../history/useHistory';
import type { NoteEditorPort } from '../note/noteEditorPort';
import type { UnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import { useNoteDialogs } from '../note/useNoteDialogs';
import { useNodeDialogs } from '../node/useNodeDialogs';
import { useTrash } from '../trash/useTrash';

/**
 * P4.collapse-2h (docs/P4-PLAN.md sec E.1)  -  the DIALOG HALF leaves `src/views/BrowseView.vue`.
 *
 * Four state owners and the three `reactive` VIEWS they are read through move here verbatim: the two composers
 * `P4.5` / `P4.5b` built (`useNoteDialogs` over the rename+move and new+delete halves, `useNodeDialogs` over the
 * new-node and rename+delete halves), the two `P4.7` owners whose dialogs live in the third view
 * (`useHistory`, `useAttachments`), and the three model views `2d` / `2e` / `2f` built at the foot of the view's
 * setup  -  15 / 11 / 14 names, the same counts, the same order, `src/features/browse/browseDialogModels.ts` still
 * typing the component side of each (decision D-17, option (c)). Nothing is renamed and nothing is re-declared:
 * every member of every literal below IS the owner's own ref (decision D26 rule 2), and this file declares no ref
 * and no handler of its own  -  it composes, it does not own.
 *
 * `reactive()` is what unwraps a ref for a child, which is why the views are built here and not passed raw:
 * `model.renameNoteDialogVisible` reads a boolean and `model.renameNoteDialogVisible = $event` writes onto the ref
 * `useNoteDialogs` declared. `toRaw()` of each view is the literal below (`BrowseDialogs.test.ts` pins the
 * identity and the write-through for all three, the way `useBrowseModel.test.ts` pins them for the chrome).
 *
 * WHAT STAYS WITH THE CALLER (`useBrowseComposition.ts`) is the opener half of the same composables  -  the seven
 * `handle*` openers the menu thunks and `useShortcuts`' deps call, `showAttachmentDialog` (a `useMarkdownEditor`
 * dep) and `handleHistory` (both layouts bind `@history`). Openers are wiring, not markup, and none of them is
 * handed to a child component (the `2d`+`2e`+`2f` rule this file inherits). They are the only names this file
 * hands back besides the three views, so the dead half `2g` recorded stays dead and un-fixed (D18).
 *
 * **2026-10-25 (Piece B, the folder-history read side): the opener list is eight, and the eighth is
 * `handleNodeHistory`.** The folder menu entry is an opener of exactly the same kind - it opens a dialog and is
 * never markup a child may reach - so it follows the rule the other seven follow: declared by its owner
 * (`../features/history/useHistory.ts`, which now owns both ways into this dialog), returned here, called from the
 * caller's menu thunk. Nothing else about this half changed: the dialog it opens is the same `HistoryDialog.vue`, its
 * visibility flag is the same `historyDialogVisible`, and the one new name this file hands to the markup is
 * `historyTarget` - the single member `otherDialogModel` gained, 14 members to 15, because it is the only thing the
 * dialog needs to know that its owner does not already hand it.
 *
 * Call POSITION is load-bearing and the composition keeps it: this file is called after
 * `useBrowseTreeWiring` because the note composers' deps include `findAndSelectNode` (the move path re-opens the
 * moved note through the row path) and before `useShortcuts` because the shortcut deps are the openers below.
 * None of the four owners here registers a lifecycle hook  -  `useHistory` / `useAttachments` / `useNoteDialogs` /
 * `useNodeDialogs` create state and handlers only  -  which is why moving their calls one file down cannot change
 * the mounted-hook order the shipped page depends on.
 */

/** The names this half needs from the composition, each typed to the owner that already holds it. */
export interface BrowseDialogViewsDeps {
  guard: UnsavedChangesGuard;
  treeStore: ReturnType<typeof useTreeStore>;
  notesStore: ReturnType<typeof useNotesStore>;
  editor: NoteEditorPort;
  findAndSelectNode: (nodeKey: string, noteKey: string) => void | Promise<void>;
  showNetworkErrorDialog: (msg?: string) => void;
  treeData: Ref<AppTreeNode[]>;
  moveTargetKey: Ref<string | null>;
  onMoveNoteSelect: (key: string | null) => void;
  selectedNote: Ref<Note[]>;
  isDark: ComputedRef<boolean>;
  insertValue: (markdown: string, render: boolean) => void;
  user: Ref<string>;
  aboutDialogVisible: Ref<boolean>;
  networkErrorDialogVisible: Ref<boolean>;
  networkErrorDialogMessage: Ref<string>;
}

export function useBrowseDialogViews(deps: BrowseDialogViewsDeps) {
  const {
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
  } = deps;

  const { historyDialogVisible, historyTarget, handleHistory, handleNodeHistory } = useHistory({
    selectedNote,
    treeStore,
  });

  const {
    attachments,
    selectedAttachment,
    attachmentsColumns,
    attachmentDialogVisible,
    showAttachmentDialog,
    closeDialogAttachment,
    onRowAttachmentClick,
    insertDialogAttachment,
  } = useAttachments({
    showNetworkError: (msg) => showNetworkErrorDialog(msg),
    insertValue,
  });

  const {
    renameNoteDialogVisible,
    renameNoteInput,
    handleRenameNote,
    confirmNoteRename,
    cancelNoteRename,
    newNoteDialogVisible,
    handleNewNote,
    confirmNewNote,
    deleteNoteDialogVisible,
    handleDeleteNote,
    confirmDeleteNote,
    cancelDeleteNote,
    moveNoteDialogVisible,
    handleMoveNote,
    confirmMoveNote,
    cancelMoveNote,
  } = useNoteDialogs({
    guard,
    treeStore,
    notesStore,
    editor,
    findAndSelectNode,
    showNetworkError: showNetworkErrorDialog,
  });

  const {
    newNodeDialogVisible,
    newNodeInput,
    handleNewNode,
    confirmNewNode,
    cancelNewNode,
    renameNodeDialogVisible,
    renameNodeInput,
    handleRenameNode,
    confirmNodeRename,
    cancelNodeRename,
    deleteNodeDialogVisible,
    handleDeleteNode,
    confirmDeleteNode,
    cancelDeleteNode,
  } = useNodeDialogs({
    treeStore,
    showNetworkError: showNetworkErrorDialog,
  });

  /* THE TRASH OPENING (2026-10-26, docs/P5-PLAN.md item 21, rulings (b)4 and (f)): the fifth owner this half calls,
     and the fourth whose dialog lives in the third view. Only the two names its markup reads come out of it - the flag
     and the target - because everything else the trash has (its rows, its columns, its two requests, the sentence a
     refused restore writes) belongs to `../trash/useTrashPanel.ts`, which `../trash/TrashDialog.vue` calls itself, the
     way `../history/FolderHistoryPane.vue` calls its own panel. That is D-17 doing its job rather than being worked
     around: this surface grew 15 members to 17, one per binding the markup actually reads, not into a bundle the
     dialog could see and never did. */
  const { trashDialogVisible, trashTarget, handleNoteTrash, handleNodeTrash } = useTrash();

  const noteDialogModel = reactive({
    renameNoteDialogVisible,
    renameNoteInput,
    confirmNoteRename,
    cancelNoteRename,
    newNoteDialogVisible,
    confirmNewNote,
    deleteNoteDialogVisible,
    confirmDeleteNote,
    cancelDeleteNote,
    moveNoteDialogVisible,
    confirmMoveNote,
    cancelMoveNote,
    treeData,
    moveTargetKey,
    onMoveNoteSelect,
  });

  const nodeDialogModel = reactive({
    newNodeDialogVisible,
    newNodeInput,
    confirmNewNode,
    cancelNewNode,
    renameNodeDialogVisible,
    renameNodeInput,
    confirmNodeRename,
    cancelNodeRename,
    deleteNodeDialogVisible,
    confirmDeleteNode,
    cancelDeleteNode,
  });

  const otherDialogModel = reactive({
    user,
    aboutDialogVisible,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    historyDialogVisible,
    historyTarget,
    selectedNote,
    isDark,
    attachmentDialogVisible,
    attachments,
    attachmentsColumns,
    selectedAttachment,
    onRowAttachmentClick,
    insertDialogAttachment,
    closeDialogAttachment,
    trashDialogVisible,
    trashTarget,
  });

  return {
    noteDialogModel,
    nodeDialogModel,
    otherDialogModel,
    handleHistory,
    handleNodeHistory,
    showAttachmentDialog,
    handleNewNote,
    handleRenameNote,
    handleDeleteNote,
    handleMoveNote,
    handleNewNode,
    handleRenameNode,
    handleDeleteNode,
    handleNoteTrash,
    handleNodeTrash,
  };
}
