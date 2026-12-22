import type { QTableColumn } from 'quasar';
import type { ComputedRef, Ref, UnwrapNestedRefs } from 'vue';

import type { Note } from '../../models/Note';
import type { NoteAttachment } from '../../models/NoteAttachment';
import type { AppTreeNode } from '../../models/TreeNode';

/**
 * P4.collapse-2d / 2e / 2f (docs/P4-PLAN.md sec E.1) - the three HAND-OFF types the dialog components are fed,
 * decision **D-17** (2026-10-22): a child's `model` prop is typed to THE SURFACE THAT CHILD RENDERS, never to the
 * whole model - `BrowseModel` carries 17 members, `BrowseChrome.vue` binds 10. vue-tsc enforces it: a `model.`
 * read of a name the interface does not list is a typecheck error, and typecheck is gate 1. D25 (shape B) and D26
 * (option 1) are not re-opened: a child still gets ONE `reactive` prop and a name still has ONE owner (D26 rule
 * 2) - D-17 changes only the prop's SIZE.
 *
 * Sizes **17 / 19 / 20**, pinned by `src/components/BrowseDialogs.test.ts`, which pins member count and `model.`
 * READ count as two numbers: they differ because `treeData` feeds three pickers across the two groups (D3,
 * 2026-11-02). This file declares NO ref and NO handler - boundary between owners, not an owner; the test counts
 * the ref declarations made in it as evidence. `Reactive*` is `UnwrapNestedRefs`, as `2c` used for
 * `ReactiveBrowseModel`: a read sees the unwrapped value, a write lands on the Ref the owner declared.
 */

/**
 * `2d` - `src/components/BrowseNoteDialogs.vue` renders four dialogs (Rename / New / Delete / Move): 17 members.
 *
 * Twelve are `src/features/note/useNoteDialogs.ts`'s (it returns 18; the four `handle*` openers and `newNoteInput`
 * stay in the view for the menu thunks, `useShortcuts` deps and composer - the dead half `2g` recorded, not a name
 * this component may reach). Three cross by reference, never by re-declaration: `treeData` and `moveTargetKey` are
 * `src/stores/treeStore.ts`'s (the very array both layouts render - D-1), `onMoveNoteSelect` is
 * `src/features/browse/useBrowseTreeWiring.ts`'s.
 *
 * D3 (2026-11-02, 15 became 17): the New note dialog gained the picker the move dialogs always had -
 * `newNoteParentKey` and `onNewNoteParentSelect`, owned by
 * `src/features/note/useNoteNewAndDeleteDialogs.ts`. `treeData` is not copied for it (the same one array), hence
 * 17 members read 18 times.
 *
 * `confirmDeleteNote` is the one `async` half. `RenameNoteDialog` declares no `cancel` emit while the shipped
 * markup binds `@cancel`: moved verbatim, not corrected (D18), pinned as shipped.
 */
export interface BrowseNoteDialogModel {
  renameNoteDialogVisible: Ref<boolean>;
  renameNoteInput: Ref<string>;
  confirmNoteRename: (newTitle: string) => void;
  cancelNoteRename: () => void;

  newNoteDialogVisible: Ref<boolean>;
  confirmNewNote: (title: string) => void;
  /** D3 (2026-11-02): this dialog's OWN picked parent, pre-filled from the tree's selection and rewritten by its
   *  picker; declared by `src/features/note/useNoteNewAndDeleteDialogs.ts`. Neither `treeStore.selectedKey` nor
   *  `treeStore.moveTargetKey` - one ref shared by two dialogs is how a stale pick survives. */
  newNoteParentKey: Ref<string | null>;
  onNewNoteParentSelect: (key: string | null) => void;

  deleteNoteDialogVisible: Ref<boolean>;
  confirmDeleteNote: () => Promise<void>;
  cancelDeleteNote: () => void;

  moveNoteDialogVisible: Ref<boolean>;
  confirmMoveNote: () => void;
  cancelMoveNote: () => void;
  /** The SAME array the sidebar renders, not a copy (`MoveNoteDialog.vue:62`). Read by TWO dialogs of this group -
   *  hence 17 members but 18 `model.` reads, both pinned. */
  treeData: Ref<AppTreeNode[]>;
  /** One QTree node key, `null` when nothing is picked yet. */
  moveTargetKey: Ref<string | null>;
  onMoveNoteSelect: (key: string | null) => void;
}

/**
 * `2e` - `src/components/BrowseNodeDialogs.vue` renders four dialogs (New / Delete / Rename node, Move folder): 19
 * members.
 *
 * Eleven are `src/features/node/useNodeDialogs.ts`'s (it answers 14; the view keeps the three `handle*` openers
 * for the menu thunks that name them). The three `confirm*` handlers are `async` in their owners - the shape is
 * theirs, not invented.
 *
 * Item 26 (2026-10-30, 11 became 17): the folder move's visibility flag, picked target key, select route, Confirm
 * and Cancel come from `src/features/move/useMoveFolderDialog.ts`, plus `treeData` (`src/stores/treeStore.ts`'s
 * own array, crossing this boundary a second time - D-1). The pick is deliberately NOT shared with the note half:
 * `moveTargetKey` and `moveFolderTargetKey` stay separate - one ref held between two dialogs is how a stale pick
 * survives.
 *
 * D3 (2026-11-02, 17 became 19): the New node dialog gained the same picker - `newNodeParentKey` and
 * `onNewNodeParentSelect` cross from `src/features/node/useNewNodeDialog.ts` through `useNodeDialogs.ts`. Third
 * crossing of `treeData` in this file, hence 19 members read 20 times.
 */
export interface BrowseNodeDialogModel {
  newNodeDialogVisible: Ref<boolean>;
  newNodeInput: Ref<string>;
  confirmNewNode: (title: string) => Promise<void>;
  cancelNewNode: () => void;
  /** D3 (2026-11-02): this dialog's OWN picked parent, declared by `src/features/node/useNewNodeDialog.ts`,
   *  pre-filled from the tree's selection by the opener and rewritten by its picker. `null` here is not a missing
   *  pick - it is a ROOT. */
  newNodeParentKey: Ref<string | null>;
  onNewNodeParentSelect: (key: string | null) => void;

  renameNodeDialogVisible: Ref<boolean>;
  renameNodeInput: Ref<string>;
  confirmNodeRename: (title: string) => Promise<void>;
  cancelNodeRename: () => void;

  deleteNodeDialogVisible: Ref<boolean>;
  confirmDeleteNode: () => Promise<void>;
  cancelDeleteNode: () => void;

  /** The flag `src/features/move/useMoveFolderDialog.ts` declares (item 26, 2026-10-30). */
  moveFolderDialogVisible: Ref<boolean>;
  /** `async` in the owner that owns it - the shape is the owner's. */
  confirmMoveFolder: () => Promise<void>;
  cancelMoveFolder: () => void;
  /** One QTree node key, `null` when nothing is picked yet - THIS dialog's own pick, not `treeStore.moveTargetKey`. */
  moveFolderTargetKey: Ref<string | null>;
  onMoveFolderTargetSelect: (key: string | null) => void;
  /** The SAME array the sidebar renders, not a copy (`treeStore.roots`, D-1) - read by THREE pickers across the
   *  two groups: the note move's, the folder move's and the New node's. */
  treeData: Ref<AppTreeNode[]>;
}

/**
 * `2f` - `src/components/BrowseOtherDialogs.vue` renders four dialogs (About / NetworkError / History /
 * Attachments), reaching across four owners: 20 members.
 *
 * Four are `useBrowseModel.ts`'s - the About pair and the network-error trio minus the opener
 * (`showNetworkErrorDialog` is a dep other composables are handed, not a binding). `historyDialogVisible` and
 * `selected` are `src/features/history/useHistory.ts`'s and `src/stores/notesStore.ts`'s; `isDark` is
 * `useLayoutPanels.ts`'s read-only `computed` over `src/stores/uiStore.ts`, declared as a `ComputedRef` because
 * that is the shape its owner hands out. Seven are `src/features/attachments/useAttachments.ts`'s,
 * `showAttachmentDialog` excepted (a dep thunk the view uses; this component never opens the dialog itself).
 *
 * P5.10 (2026-10-29, 15 became 18) and P5.11 (2026-10-30, 18 became 20) added the attachment table's server-
 * driven paging and its scope switch: `attachmentsTotal`, `attachmentsPagination`, `onAttachmentPagination`,
 * `attachmentsScope`, `onAttachmentScopeToggle` - all `useAttachments.ts`'s own names, two of them refs the
 * shared `../table/useServerPage.ts` declares. They cross here because `AttachmentDialog.vue` owns no state and
 * no request.
 *
 * Piece B (2026-10-25, 14 became 15) added `historyTarget`, `useHistory.ts`'s own ref: note row or folder, a
 * member here only because the dialog's markup reads it. The folder side reuses `selectedNote`,
 * `historyDialogVisible` and `isDark` unchanged and reads the folder itself from `src/stores/treeStore.ts`.
 */
export interface BrowseOtherDialogModel {
  user: Ref<string>;
  aboutDialogVisible: Ref<boolean>;
  networkErrorDialogVisible: Ref<boolean>;
  networkErrorDialogMessage: Ref<string>;

  historyDialogVisible: Ref<boolean>;
  /** Piece B (2026-10-25): which saved-version list `HistoryDialog.vue` was opened for. The two-value union is
   *  spelled here rather than imported from `src/features/history/useHistory.ts` because this file is a boundary
   *  between owners and imports no feature module - the same reason it declares no ref and calls no composable. */
  historyTarget: Ref<'note' | 'node'>;
  selectedNote: Ref<Note[]>;
  isDark: ComputedRef<boolean>;

  attachmentDialogVisible: Ref<boolean>;
  attachments: Ref<NoteAttachment[]>;
  attachmentsColumns: Ref<QTableColumn[]>;
  selectedAttachment: Ref<NoteAttachment[]>;
  onRowAttachmentClick: (evt: Event, row: NoteAttachment, index: number) => void;
  insertDialogAttachment: (attachments: NoteAttachment[]) => void;
  closeDialogAttachment: () => void;
  // P5.10 (2026-10-29): the three names the attachment table's server-driven pager is drawn from.
  attachmentsTotal: Ref<number>;
  attachmentsPagination: ComputedRef<{ page: number; rowsPerPage: number }>;
  onAttachmentPagination: (payload: { page?: number }) => void | Promise<void>;
  /* P5.11 (2026-10-30): the switch between this screen note's attachments and every attachment the application
   * holds. `attachmentsScope` is the state `src/features/attachments/useAttachments.ts` declares, spelled here
   * for the same reason `historyTarget`'s union is; `onAttachmentScopeToggle` is the one handler its dialog may
   * ask for it. Neither is an opener: the dialog reads one and emits the other. */
  attachmentsScope: Ref<'note' | 'all' | 'none'>;
  onAttachmentScopeToggle: () => void | Promise<void>;
}

/* The three `reactive` views the view builds and hands, exactly as `2c` hands `ReactiveBrowseModel`: the member
   types below are what a template sees - a read is the unwrapped value, a write lands on the ref the owner
   declared. */
export type ReactiveBrowseNoteDialogModel = UnwrapNestedRefs<BrowseNoteDialogModel>;
export type ReactiveBrowseNodeDialogModel = UnwrapNestedRefs<BrowseNodeDialogModel>;
export type ReactiveBrowseOtherDialogModel = UnwrapNestedRefs<BrowseOtherDialogModel>;
