import type { QTableColumn } from 'quasar';
import type { ComputedRef, Ref, UnwrapNestedRefs } from 'vue';

import type { Note } from '../../models/Note';
import type { NoteAttachment } from '../../models/NoteAttachment';
import type { AppTreeNode } from '../../models/TreeNode';

/**
 * P4.collapse-2d / 2e / 2f (docs/P4-PLAN.md sec E.1) - the three HAND-OFF types the dialog components are fed, written
 * where the decision they record lives: decision **D-17**.
 *
 * D25 (shape B) and D26 (option 1) are not re-opened here: a D25 child is still fed ONE `reactive` model prop, and a
 * name still has exactly ONE owner - the composable or store that declares it (D26 rule 2). D-17 changes only the SIZE
 * of that prop. `BrowseModel` carries 17 members and `BrowseChrome.vue` binds 10 of them, so every child the model was
 * handed received names it could read and never did. The ruling: a child's `model` prop is typed to THE SURFACE THAT
 * CHILD RENDERS, never to the whole model. `vue-tsc` makes that a fact and not a wish - a `model.` read of a name the
 * interface does not list is a typecheck error, and typecheck is gate 1.
 *
 * Three types, sized to what each component's markup binds: **17 / 19 / 20**, pinned by
 * `src/components/BrowseDialogs.test.ts`. A group's member count and its `model.` READ count are two different pins
 * (17 members read 18 times in the note group, 19 read 20 in the node group, because `treeData` feeds three pickers
 * across the two groups); both are pinned, and D3 is the stop that made them differ. This file declares NO ref and NO
 * handler: it is the boundary between owners, not an owner, and that test counts the ref declarations made in it as
 * evidence of exactly that. The names are the owners' own keys with the owners' own types, and `Reactive*` is the same
 * `UnwrapNestedRefs` act `2c` used for `ReactiveBrowseModel`: `reactive(...)` unwraps the refs for a child, so
 * `model.renameNoteDialogVisible` reads a boolean and `model.renameNoteDialogVisible = $event` writes onto the Ref
 * `useNoteDialogs` declared.
 */

/**
 * `2d` - `src/components/BrowseNoteDialogs.vue` renders four dialogs (Rename / New / Delete / Move): 17 members.
 *
 * Twelve are `src/features/note/useNoteDialogs.ts`'s (it returns 18: the four `handle*` openers and `newNoteInput`
 * stay in the view, where the menu thunks, `useShortcuts`' deps and the composer read them - the dead half `2g`
 * recorded, not a name this component may reach). Three cross by reference, never by re-declaration: `treeData` and
 * `moveTargetKey` are `src/stores/treeStore.ts`'s (the very array both layouts render - D-1), `onMoveNoteSelect` is
 * `src/features/browse/useBrowseTreeWiring.ts`'s.
 *
 * D3 (15 became 17): the New note dialog gained the picker the two move dialogs always had, so `newNoteParentKey` and
 * `onNewNoteParentSelect` cross too, both owned by `src/features/note/useNoteNewAndDeleteDialogs.ts`. `treeData` is
 * not a new member and is not copied for it - that picker renders the same one array the move picker renders - which
 * is why this group reads its 17 members 18 times.
 *
 * `confirmNewNote` / `confirmNoteRename` take the title the dialog built; `confirmDeleteNote` is the one `async` half.
 * `RenameNoteDialog` declares no `cancel` emit while the shipped markup binds `@cancel`: moved verbatim, not corrected
 * (D18), pinned as shipped in `BrowseDialogs.test.ts`.
 */
export interface BrowseNoteDialogModel {
  renameNoteDialogVisible: Ref<boolean>;
  renameNoteInput: Ref<string>;
  confirmNoteRename: (newTitle: string) => void;
  cancelNoteRename: () => void;

  newNoteDialogVisible: Ref<boolean>;
  confirmNewNote: (title: string) => void;
  /** D3: this dialog's OWN picked parent, pre-filled from the tree's selection and rewritten by its picker; declared
   *  by `src/features/note/useNoteNewAndDeleteDialogs.ts`. Neither `treeStore.selectedKey` nor
   *  `treeStore.moveTargetKey` - one ref shared by two dialogs is how a stale pick survives. */
  newNoteParentKey: Ref<string | null>;
  onNewNoteParentSelect: (key: string | null) => void;

  deleteNoteDialogVisible: Ref<boolean>;
  confirmDeleteNote: () => Promise<void>;
  cancelDeleteNote: () => void;

  moveNoteDialogVisible: Ref<boolean>;
  confirmMoveNote: () => void;
  cancelMoveNote: () => void;
  /** The SAME array the sidebar renders, not a copy of it (`MoveNoteDialog.vue:62`). Read by TWO dialogs of this
   *  group - the note move's picker and the new note's - hence 17 members but 18 `model.` reads, both pinned. */
  treeData: Ref<AppTreeNode[]>;
  /** One QTree node key, `null` when nothing is picked yet. */
  moveTargetKey: Ref<string | null>;
  onMoveNoteSelect: (key: string | null) => void;
}

/**
 * `2e` - `src/components/BrowseNodeDialogs.vue` renders four dialogs (New / Delete / Rename node, Move folder): 19
 * members.
 *
 * Eleven are `src/features/node/useNodeDialogs.ts`'s (it answers 14; the view keeps the three `handle*` openers for
 * the menu thunks that name them). The three `confirm*` handlers are `async` in their owners - the shape here is
 * theirs, not invented.
 *
 * Item 26 (11 became 17): the folder move brings a visibility flag, its picked target key, its select route, Confirm
 * and Cancel, all from `src/features/move/useMoveFolderDialog.ts`, plus the tree array. The one name there that is not
 * a new one at all is `treeData`: `src/stores/treeStore.ts`'s own array, crossing this boundary a second time because
 * a second component reads it (D-1). The PICK is deliberately not shared with the note half: `moveTargetKey` and
 * `moveFolderTargetKey` stay separate, because one ref held between two dialogs is how a stale pick survives.
 *
 * D3 (17 became 19): the New node dialog gained the same picker, so `newNodeParentKey` and `onNewNodeParentSelect`
 * cross from `src/features/node/useNewNodeDialog.ts` through `useNodeDialogs.ts`. That is the third crossing of
 * `treeData` in this file, hence 19 members read 20 times.
 */
export interface BrowseNodeDialogModel {
  newNodeDialogVisible: Ref<boolean>;
  newNodeInput: Ref<string>;
  confirmNewNode: (title: string) => Promise<void>;
  cancelNewNode: () => void;
  /** D3: this dialog's OWN picked parent, declared by `src/features/node/useNewNodeDialog.ts`, pre-filled from the
   *  tree's selection by the opener and rewritten by its picker. `null` here is not a missing pick - it is a ROOT. */
  newNodeParentKey: Ref<string | null>;
  onNewNodeParentSelect: (key: string | null) => void;

  renameNodeDialogVisible: Ref<boolean>;
  renameNodeInput: Ref<string>;
  confirmNodeRename: (title: string) => Promise<void>;
  cancelNodeRename: () => void;

  deleteNodeDialogVisible: Ref<boolean>;
  confirmDeleteNode: () => Promise<void>;
  cancelDeleteNode: () => void;

  /** The flag `src/features/move/useMoveFolderDialog.ts` declares (item 26). */
  moveFolderDialogVisible: Ref<boolean>;
  /** `async` in the owner that owns it - the shape is the owner's. */
  confirmMoveFolder: () => Promise<void>;
  cancelMoveFolder: () => void;
  /** One QTree node key, `null` when nothing is picked yet - THIS dialog's own pick, not `treeStore.moveTargetKey`. */
  moveFolderTargetKey: Ref<string | null>;
  onMoveFolderTargetSelect: (key: string | null) => void;
  /** The SAME array the sidebar renders, not a copy of it (`treeStore.roots`, D-1) - carried by the note half too, and
   *  read by THREE pickers across these two groups: the note move's, the folder move's and the New node's. */
  treeData: Ref<AppTreeNode[]>;
}

/**
 * `2f` - `src/components/BrowseOtherDialogs.vue` renders four dialogs (About / NetworkError / History / Attachments)
 * and therefore reaches across four owners: 20 members.
 *
 * Four are `useBrowseModel.ts`'s - the About pair and the network-error trio minus the opener
 * (`showNetworkErrorDialog` is a dep other composables are handed, not a binding). Two are
 * `src/features/history/useHistory.ts`'s and `src/stores/notesStore.ts`'s (`historyDialogVisible` and the `selected`
 * selection `HistoryDialog` renders); `isDark` is `useLayoutPanels.ts`'s read-only `computed` over
 * `src/stores/uiStore.ts` - a `ComputedRef`, declared as one here because that is the shape its owner hands out.
 * Seven are `src/features/attachments/useAttachments.ts`'s, `showAttachmentDialog` excepted for the same reason as
 * the node `handle*` names: the view uses it as a dep thunk and this component never opens the dialog itself.
 *
 * P5.10 (15 became 18) and P5.11 (18 became 20) added the attachment table's server-driven paging and its scope
 * switch: `attachmentsTotal`, `attachmentsPagination`, `onAttachmentPagination`, `attachmentsScope`,
 * `onAttachmentScopeToggle` - all `useAttachments.ts`'s own names, two of them refs the shared
 * `../table/useServerPage.ts` declares. They cross here because `AttachmentDialog.vue` is a renderer that owns no
 * state and no request.
 *
 * Piece B (14 became 15) added `historyTarget`, `useHistory.ts`'s own ref: the one name that says whether this dialog
 * was opened for a note row or for a folder, a member here only because the dialog's markup reads it - not an opener,
 * not a request, read by no other component. The folder side reuses `selectedNote`, `historyDialogVisible` and
 * `isDark` unchanged and reads the folder itself from `src/stores/treeStore.ts`.
 */
export interface BrowseOtherDialogModel {
  user: Ref<string>;
  aboutDialogVisible: Ref<boolean>;
  networkErrorDialogVisible: Ref<boolean>;
  networkErrorDialogMessage: Ref<string>;

  historyDialogVisible: Ref<boolean>;
  /** Piece B: which saved-version list `HistoryDialog.vue` was opened for. The two-value union is spelled here rather
   *  than imported from `src/features/history/useHistory.ts` because this file is a boundary between owners and imports
   *  no feature module - the same reason it declares no ref and calls no composable. */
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
  // P5.10: the three names the attachment table's server-driven pager is drawn from.
  attachmentsTotal: Ref<number>;
  attachmentsPagination: ComputedRef<{ page: number; rowsPerPage: number }>;
  onAttachmentPagination: (payload: { page?: number }) => void | Promise<void>;
  /* P5.11: the switch between the note on this screen's attachments and every attachment this application holds.
   * `attachmentsScope` is the state `src/features/attachments/useAttachments.ts` declares, spelled here for the same
   * reason `historyTarget`'s union is; `onAttachmentScopeToggle` is the one handler its dialog may ask for it. Neither
   * is an opener: the dialog reads one and emits the other. */
  attachmentsScope: Ref<'note' | 'all' | 'none'>;
  onAttachmentScopeToggle: () => void | Promise<void>;
}

/* The three `reactive` views the view builds and hands, exactly as `2c` hands `ReactiveBrowseModel`: the member
   types below are what a template sees - `model.renameNoteInput` is a string, `model.treeData` an array, and a
   write lands on the ref the owner declared. */
export type ReactiveBrowseNoteDialogModel = UnwrapNestedRefs<BrowseNoteDialogModel>;
export type ReactiveBrowseNodeDialogModel = UnwrapNestedRefs<BrowseNodeDialogModel>;
export type ReactiveBrowseOtherDialogModel = UnwrapNestedRefs<BrowseOtherDialogModel>;
