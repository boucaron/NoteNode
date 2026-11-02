import type { QTableColumn } from 'quasar';
import type { ComputedRef, Ref, UnwrapNestedRefs } from 'vue';

import type { Note } from '../../models/Note';
import type { NoteAttachment } from '../../models/NoteAttachment';
import type { AppTreeNode } from '../../models/TreeNode';

/**
 * P4.collapse-2d / 2e / 2f (docs/P4-PLAN.md sec E.1) - the three HAND-OFF types the dialog components are fed,
 * written where the decision they record lives: decision **D-17**, ruled 2026-10-22 at this batch.
 *
 * D25 (shape B) and D26 (option 1) are NOT re-opened here: a D25 child is still fed ONE `reactive` model prop, and
 * a name still has exactly ONE owner - the composable or store that declares it (D26 rule 2). What D-17 changes is
 * the SIZE of that prop. `BrowseModel` carries 17 members and `BrowseChrome.vue` binds 10 of them, so every child
 * the model was handed received names it could read and never did. The ruling: a child's `model` prop is typed to
 * THE SURFACE THAT CHILD RENDERS, never to the whole model. `vue-tsc` is what makes that a fact and not a wish - a
 * `model.` read of a name the interface does not list is a typecheck error, and typecheck is gate 1.
 *
 * Three types, sized to what each component's markup actually binds - 15 / 11 / 14, the counts measured on the
 * committed 731-line `BrowseView.vue` (docs/P4-LOG.md sec 1's row names the ranges). Re-measured 2026-10-30: 15 / 17 / 20 -
 * the third number moved with P5.10 and P5.11, the middle one with item 26's folder move today - and
 * `src/components/BrowseDialogs.test.ts` pins all three numbers against this file. RE-MEASURED 2026-11-02 by D3:
 * **17 / 19 / 20** - two names the New note dialog's folder picker is drawn from, two more the New node dialog's is drawn
 * from. A group's member count and its `model.` READ count are two different pins and D3 is the first stop that made them
 * differ (17 members read 18 times in the note group, 19 read 20 in the node group, because `treeData` feeds three pickers
 * across the two groups); both numbers are pinned and the difference is named, not smoothed. This file declares NO ref and
 * NO handler: it is the boundary between owners, not an owner, and `BrowseDialogs.test.ts` counts the ref
 * declarations made in it as evidence of exactly that. The names are the
 * owners' own keys with the owners' own types, and `Reactive*` is the same `UnwrapNestedRefs` act `2c` used for
 * `ReactiveBrowseModel` (`useBrowseModel.ts:132`): `reactive(...)` unwraps the refs for a child, so
 * `model.renameNoteDialogVisible` reads a boolean and `model.renameNoteDialogVisible = $event` writes onto the Ref
 * `useNoteDialogs` declared - the mechanism `useBrowseModel.test.ts` pins for the chrome and
 * `BrowseDialogs.test.ts` now pins for these three.
 */

/**
 * `2d` - `src/components/BrowseNoteDialogs.vue` renders four dialogs (Rename / New / Delete / Move).
 *
 * Twelve members are `src/features/note/useNoteDialogs.ts`'s (its own return lists 18 - the four `handle*` openers
 * and `newNoteInput` stay in the view, where the menu thunks, `useShortcuts`' deps and the composer's own test read
 * them: the dialogs they feed render no title binding and no cancel binding, which is the dead half `2g` recorded,
 * not a name this component may reach). Three more come from their own owners and cross the boundary by reference,
 * never by re-declaration: `treeData` / `moveTargetKey` are `src/stores/treeStore.ts`'s (the very array both
 * layouts render - D-1 closed it that way in `P4.4`), and `onMoveNoteSelect` is `src/features/browse/useBrowseTreeWiring.ts`'s.
 *
 * `confirmNewNote` takes the title the dialog built, `confirmNoteRename` likewise; `confirmDeleteNote` is the one
 * `async` half of this surface. `RenameNoteDialog` declares no `cancel` emit (`RenameNoteDialog.vue:37`) while the
 * shipped markup has bound `@cancel` since Browse.vue - moved verbatim, not corrected (D18), and pinned as shipped
 * in `BrowseDialogs.test.ts`.
 *
 * **D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES"), and 15 became 17.** The New note dialog gained
 * the picker the two move dialogs have always had, so two more names cross this boundary: `newNoteParentKey` and
 * `onNewNoteParentSelect`, both owned by `src/features/note/useNoteNewAndDeleteDialogs.ts` - the file that already owns
 * that dialog's visibility, its text input, its opener and its confirm. `treeData` is NOT a new member and is not copied
 * for the picker: the New note dialog renders the very ref the note move's dialog renders, the one array both layouts
 * render (D-1), which is why this group now reads its 17 members 18 times.
 */
export interface BrowseNoteDialogModel {
  renameNoteDialogVisible: Ref<boolean>;
  renameNoteInput: Ref<string>;
  confirmNoteRename: (newTitle: string) => void;
  cancelNoteRename: () => void;

  newNoteDialogVisible: Ref<boolean>;
  confirmNewNote: (title: string) => void;
  /** D3 (2026-11-02, your word "YES"): the New note dialog's OWN picked parent, pre-filled by its owner from the tree's
   *  selection and rewritten by the picker inside the dialog. `src/features/note/useNoteNewAndDeleteDialogs.ts` declares
   *  it; it is not `treeStore.selectedKey` and not `treeStore.moveTargetKey`, for the measured reason
   *  `src/features/move/useMoveFolderDialog.ts:77` writes - one ref shared by two dialogs is how a stale pick survives. */
  newNoteParentKey: Ref<string | null>;
  onNewNoteParentSelect: (key: string | null) => void;

  deleteNoteDialogVisible: Ref<boolean>;
  confirmDeleteNote: () => Promise<void>;
  cancelDeleteNote: () => void;

  moveNoteDialogVisible: Ref<boolean>;
  confirmMoveNote: () => void;
  cancelMoveNote: () => void;
  /** The SAME array the sidebar renders, not a copy of it (`MoveNoteDialog.vue:62`). Since D3 (2026-11-02) this ONE ref is
   *  read by TWO dialogs of this group - the note move's picker and the new note's - which is why the group's member count
   *  (17) and its `model.` read count (18) are different numbers, both pinned. */
  treeData: Ref<AppTreeNode[]>;
  /** One QTree node key, `null` when nothing is picked yet. */
  moveTargetKey: Ref<string | null>;
  onMoveNoteSelect: (key: string | null) => void;
}

/**
 * `2e` - `src/components/BrowseNodeDialogs.vue` renders four dialogs (New / Delete / Rename node, and since 2026-10-30,
 * docs/P5-PLAN.md section 2 item 26, Move folder).
 *
 * Eleven members are `src/features/node/useNodeDialogs.ts`'s: it answers 14 and the view keeps the three `handle*` openers
 * for the menu thunks that name them (`BrowseView.vue`'s `useMenu` call, `P4.1`'s thunk idiom). The three `confirm*`
 * handlers are `async` in the source that owns them - the shape here is theirs, not invented.
 *
 * **THE SIX THAT ITEM 26 ADDED ON 2026-10-30, and 11 became 17.** The folder move's dialog is fed the same five names the
 * note move's dialog is fed one group up - a visibility flag, the picked target key, the select route, Confirm and Cancel -
 * plus the tree array. All six belong to `src/features/move/useMoveFolderDialog.ts`, the owner your answer 4 to item 26
 * named, with ONE exception that is not a new name at all: `treeData` is `src/stores/treeStore.ts`'s own array, the very
 * ref `BrowseNoteDialogModel` above already carries (`MoveNoteDialog.vue` and `MoveFolderDialog.vue` render the ONE tree the
 * sidebar draws - D-1), crossing this boundary a second time because a second component reads it. What is deliberately NOT
 * shared with the note half is the PICK: `moveTargetKey` is the note move's and `moveFolderTargetKey` is the folder move's,
 * because one ref held between two dialogs is how a stale pick survives from one into the other.
 *
 * **D3 (2026-11-02, docs/P5.1-PLAN.md section 29's queue, your word "YES"), and 17 became 19.** The New node dialog gained the
 * picker its note twin gained in the same ruling, so two more names cross: `newNodeParentKey` and `onNewNodeParentSelect`,
 * both owned by `src/features/node/useNewNodeDialog.ts` and merged through `src/features/node/useNodeDialogs.ts`. The picker's
 * third binding is the third crossing of `treeData` in this file - the note move's picker, the folder move's picker and now
 * the New node's, all rendering the ONE `treeStore.roots` ref (D-1) - which is why this group is 19 members read 20 times.
 */
export interface BrowseNodeDialogModel {
  newNodeDialogVisible: Ref<boolean>;
  newNodeInput: Ref<string>;
  confirmNewNode: (title: string) => Promise<void>;
  cancelNewNode: () => void;
  /** D3 (2026-11-02, your word "YES"): the New node dialog's OWN picked parent, declared by
   *  `src/features/node/useNewNodeDialog.ts`, pre-filled from the tree's selection by the opener and rewritten by the picker
   *  inside the dialog. `null` is not a missing pick on this dialog - it is a ROOT (docs/P5.1-PLAN.md section 21 item 2). */
  newNodeParentKey: Ref<string | null>;
  onNewNodeParentSelect: (key: string | null) => void;

  renameNodeDialogVisible: Ref<boolean>;
  renameNodeInput: Ref<string>;
  confirmNodeRename: (title: string) => Promise<void>;
  cancelNodeRename: () => void;

  deleteNodeDialogVisible: Ref<boolean>;
  confirmDeleteNode: () => Promise<void>;
  cancelDeleteNode: () => void;

  /** 2026-10-30, item 26: the flag `src/features/move/useMoveFolderDialog.ts` declares. */
  moveFolderDialogVisible: Ref<boolean>;
  /** `async` in the owner that owns it - the shape is the owner's, as the three above are theirs. */
  confirmMoveFolder: () => Promise<void>;
  cancelMoveFolder: () => void;
  /** One QTree node key, `null` when nothing is picked yet - THIS dialog's own pick, not `treeStore.moveTargetKey`. */
  moveFolderTargetKey: Ref<string | null>;
  onMoveFolderTargetSelect: (key: string | null) => void;
  /** The SAME array the sidebar renders, not a copy of it (`treeStore.roots`, D-1) - the ref the note half carries too, and
   *  since D3 (2026-11-02) the ref THREE pickers in these two groups render: the note move's, the folder move's and the New
   *  node's. */
  treeData: Ref<AppTreeNode[]>;
}

/**
 * `2f` - `src/components/BrowseOtherDialogs.vue` renders four dialogs (About / NetworkError / History /
 * Attachments) and therefore reaches across four owners. (It was FIVE dialogs and seventeen members for one day:
 * `src/features/trash/TrashDialog.vue` and the two names its markup read, `trashDialogVisible` and `trashTarget`, were
 * added 2026-10-26 by item 21 and removed 2026-10-26 by item 22, on your word "you remove me the dialog for the trash,
 * I don't like that at all". Nothing else about this surface moved, and the trash that replaced the dialog -
 * `src/components/TreePanel.vue` and `src/components/NotesPanel.vue` - is fed by the wiring files, not by this
 * boundary.)
 *
 * Four members are `useBrowseModel.ts`'s - the About pair and the network-error trio minus the opener
 * (`showNetworkErrorDialog` is a dep other composables are handed, not a binding). Two are
 * `src/features/history/useHistory.ts`'s and `src/stores/notesStore.ts`'s (`historyDialogVisible`, and the
 * `selected` selection `HistoryDialog` renders); `isDark` is `useLayoutPanels.ts`'s read-only `computed` over
 * `src/stores/uiStore.ts` - a `ComputedRef`, declared as one here because that is the shape its owner hands out.
 * Seven are `src/features/attachments/useAttachments.ts`'s, `showAttachmentDialog` excepted for the same reason as
 * the node `handle*` names: the view uses it as a dep thunk and this component never opens the dialog itself.
 *
 * **P5.10 (2026-10-29) added three more, and 15 became 18.** The attachment table is paginated by the server now, so
 * its renderer needs the count of the whole list (`attachmentsTotal`), the page Quasar is shown
 * (`attachmentsPagination`) and one route for the page the table asks for (`onAttachmentPagination`). All three are
 * `useAttachments.ts`'s own names - two of them refs the shared `../table/useServerPage.ts` declares - and this file
 * is where they cross, because `AttachmentDialog.vue` is a renderer that owns no state and no request.
 *
 * **THE FIFTEENTH MEMBER, ADDED 2026-10-25 by the folder-history piece (Piece B).** `historyTarget` is
 * `useHistory.ts`'s own ref - the one name that says whether this dialog was opened for a note row or for a folder -
 * and it is a member here because it is a binding the dialog's markup reads (`:historyTarget="model.historyTarget"`)
 * and nothing else: it is not an opener, it is not a request, and no other component reads it. `selectedNote`,
 * `historyDialogVisible` and `isDark` already crossed for the note side of the same dialog; the folder side reuses
 * all three unchanged, and the folder itself is read by the folder body from the store that owns it
 * (`src/stores/treeStore.ts`), for the measured reason that body's own header writes down. So 14 became 15 here, and
 * the interface member and the `reactive` literal member are the same ref, which `BrowseDialogs.test.ts` counts.
 */
export interface BrowseOtherDialogModel {
  user: Ref<string>;
  aboutDialogVisible: Ref<boolean>;
  networkErrorDialogVisible: Ref<boolean>;
  networkErrorDialogMessage: Ref<string>;

  historyDialogVisible: Ref<boolean>;
  /** Piece B, 2026-10-25: which saved-version list `HistoryDialog.vue` was opened for. Its owner spells the two
   *  values as a union in `src/features/history/useHistory.ts`; the spelling is repeated here rather than imported
   *  because this file is a boundary between owners and imports no feature module (the same reason it declares no
   *  ref and calls no composable). */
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
  /* P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7) added TWO more, and 18 became 20: the switch between the note on
   * screen's attachments and every attachment this application holds. `attachmentsScope` is the state
   * `src/features/attachments/useAttachments.ts` declares ('note' | 'all' | 'none' - the spelling is repeated here for
   * the same reason `historyTarget`'s union is: this file is a boundary between owners and imports no feature module),
   * and `onAttachmentScopeToggle` is the one handler its dialog may ask for it. Both are the owner's own names, and
   * neither is an opener: the dialog reads one and emits the other. */
  attachmentsScope: Ref<'note' | 'all' | 'none'>;
  onAttachmentScopeToggle: () => void | Promise<void>;
}

/* The three `reactive` views the view builds and hands, exactly as `2c` hands `ReactiveBrowseModel`: the member
   types below are what a template sees - `model.renameNoteInput` is a string, `model.treeData` an array, and a
   write lands on the ref the owner declared. */
export type ReactiveBrowseNoteDialogModel = UnwrapNestedRefs<BrowseNoteDialogModel>;
export type ReactiveBrowseNodeDialogModel = UnwrapNestedRefs<BrowseNodeDialogModel>;
export type ReactiveBrowseOtherDialogModel = UnwrapNestedRefs<BrowseOtherDialogModel>;
