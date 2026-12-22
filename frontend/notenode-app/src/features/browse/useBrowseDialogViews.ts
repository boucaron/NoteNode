import { reactive, type ComputedRef, type Ref } from 'vue';

import type { Note } from '../../models/Note';
import type { AppTreeNode } from '../../models/TreeNode';
import type { useNotesStore } from '../../stores/notesStore';
import type { useTreeStore } from '../../stores/treeStore';
import { useAttachments } from '../attachments/useAttachments';
import { useHistory } from '../history/useHistory';
import { useMoveFolderDialog } from '../move/useMoveFolderDialog';
import type { NoteEditorPort } from '../note/noteEditorPort';
import type { UnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import { useNoteDialogs } from '../note/useNoteDialogs';
import { useNodeDialogs } from '../node/useNodeDialogs';

/**
 * The DIALOG HALF of the browse setup that left `src/views/BrowseView.vue` (P4.collapse-2h,
 * docs/P4-PLAN.md sec E.1): it COMPOSES - five state owners are called here and the three `reactive` model
 * views the dialog components are typed to are built here - yet nothing is declared here: every member of
 * every literal below IS the owner's own ref (D26 rule 2), and openers travel UP to the caller, never down
 * to a renderer (D-17).
 *
 * THE VIEWS are built here because `reactive()` unwraps a ref for a child: the dialog markup reads a boolean
 * and writes through to the owner's ref, so `toRaw()` of each view is the literal below.
 * `src/components/BrowseDialogs.test.ts` pins the identity, the write-through and the three member counts
 * (17 / 19 / 20 since D3, 2026-11-02); `./browseDialogModels.ts` still types the component side of each.
 *
 * WHAT STAYS WITH THE CALLER (`./useBrowseComposition.ts`) is the opener half: the eight note/node dialog
 * openers (the folder move's since item 26, 2026-10-30), `handleHistory` / `handleNodeHistory` (both
 * layouts bind `@history`), `showAttachmentDialog` (a `useMarkdownEditor` dep) - each reached by a menu
 * thunk or a dep, none of them markup a child may reach.
 *
 * CALL POSITION is load-bearing: this file is called after `useBrowseTreeWiring` (the note composers' deps
 * include `findAndSelectNode`, the move path re-opening the moved note through the row path) and before
 * `useShortcuts` (its deps are the openers). None of the five owners registers a lifecycle hook, so moving
 * these calls one file down cannot change the mounted-hook order the shipped page depends on.
 *
 * The trash left this half on 2026-10-26 (docs/P5-PLAN.md item 22): its reading and its restoring live in
 * `../trash/useTrashPanel.ts`, called by the two panel wiring files, so no trash name crosses this boundary.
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
  /** The tree's own re-read - `./useBrowseTreeWiring.ts`'s `handleRefresh`, handed by the caller as a thunk
   *  (item 26, 2026-10-30, same TS2448 reason as every other dep of this chain). A folder move changes which
   *  parent the row hangs under, so the model is RE-BUILT from the answer rather than spliced (D-1). */
  reloadTree: () => void | Promise<void>;
  selectedNote: Ref<Note[]>;
  isDark: ComputedRef<boolean>;
  insertValue: (markdown: string, render: boolean) => void;
  /** Which note the Attachments dialog is opened for - a thunk over `currentNote`, decided by
   *  `useBrowseComposition.ts` (P5.11, 2026-10-30, docs/P5-PLAN.md sec 6 row 7, answer 4). */
  attachmentNoteId: () => string | null;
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
    reloadTree,
    selectedNote,
    isDark,
    insertValue,
    attachmentNoteId,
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
    attachmentsTotal,
    attachmentsPagination,
    onAttachmentPagination,
    attachmentsScope,
    onAttachmentScopeToggle,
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
    attachmentNoteId,
  });

  /* D3 (2026-11-02, docs/P5.1-PLAN.md sec 29's queue, the word "YES"): `newNoteParentKey` and
     `onNewNoteParentSelect` joined this composer's list - both declared by
     `../note/useNoteNewAndDeleteDialogs.ts`, handed up, not held. No comment INSIDE the destructure below:
     `destructureNames` in `./useBrowseDialogViews.test.ts` reads the block line by line and counts a comment
     as a name. */
  const {
    renameNoteDialogVisible,
    renameNoteInput,
    handleRenameNote,
    confirmNoteRename,
    cancelNoteRename,
    newNoteDialogVisible,
    handleNewNote,
    confirmNewNote,
    newNoteParentKey,
    onNewNoteParentSelect,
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

  /* D3 (2026-11-02, same ruling): `newNodeParentKey` and `onNewNodeParentSelect` joined the node composer's
     list - declared by `../node/useNewNodeDialog.ts`, merged through `../node/useNodeDialogs.ts`, handed up,
     not held. No comment INSIDE the destructure below (same counted-as-a-name reason). */
  const {
    newNodeDialogVisible,
    newNodeInput,
    handleNewNode,
    confirmNewNode,
    cancelNewNode,
    newNodeParentKey,
    onNewNodeParentSelect,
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

  /* ITEM 26 (2026-10-30): the folder move's owner, the fifth this half calls. It reaches the tree through the
     dep this file is already typed for and is handed the tree's re-read instead of doing one of its own
     (`../move/useMoveFolderDialog.ts`: one guarded write, then the re-read the tree's owner already has). It
     declares no lifecycle hook, so the mounted-hook order the header keeps cannot change. */
  const {
    moveFolderDialogVisible,
    moveFolderTargetKey,
    handleMoveFolder,
    onMoveFolderTargetSelect,
    confirmMoveFolder,
    cancelMoveFolder,
  } = useMoveFolderDialog({
    treeStore,
    showNetworkError: showNetworkErrorDialog,
    reloadTree,
  });

  /* The trash is not here (2026-10-26, docs/P5-PLAN.md item 22): the dialog it opened is gone, its reading and
     its restoring belong to `../trash/useTrashPanel.ts`, and the two restore openers the menu calls travel up
     through `./useBrowseRowWiring.ts` - they open no dialog, so they are not this half's business. */

  const noteDialogModel = reactive({
    renameNoteDialogVisible,
    renameNoteInput,
    confirmNoteRename,
    cancelNoteRename,
    newNoteDialogVisible,
    confirmNewNote,
    // D3: the two names the New note dialog's picker is drawn from (`../note/useNoteNewAndDeleteDialogs.ts` owns both).
    newNoteParentKey,
    onNewNoteParentSelect,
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
    // D3: the two names the New node dialog's picker is drawn from (`../node/useNewNodeDialog.ts` owns both).
    newNodeParentKey,
    onNewNodeParentSelect,
    renameNodeDialogVisible,
    renameNodeInput,
    confirmNodeRename,
    cancelNodeRename,
    deleteNodeDialogVisible,
    confirmDeleteNode,
    cancelDeleteNode,
    // 2026-10-30 (item 26): the six the Move Folder dialog reads. Five are `../move/useMoveFolderDialog.ts`'s
    // own refs and handlers; `treeData` is the treeStore's array - the same ref `noteDialogModel` carries (D-1).
    moveFolderDialogVisible,
    confirmMoveFolder,
    cancelMoveFolder,
    moveFolderTargetKey,
    onMoveFolderTargetSelect,
    treeData,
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
    attachmentsTotal,
    attachmentsPagination,
    onAttachmentPagination,
    attachmentsScope,
    onAttachmentScopeToggle,
    selectedAttachment,
    onRowAttachmentClick,
    insertDialogAttachment,
    closeDialogAttachment,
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
    handleMoveFolder,
  };
}
