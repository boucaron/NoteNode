import { computed, onMounted, watch, type Ref } from 'vue';

import { Notify } from 'quasar';

import { useTrashPanel } from '../trash/useTrashPanel';
import { useTrashStore } from '../../stores/trashStore';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { msg } from '../../i18n/messages';
import type { AppTreeNode } from '../../models/TreeNode';
import type { Note } from '../../models/Note';
import type { useNotesStore } from '../../stores/notesStore';
import type { useTreeStore } from '../../stores/treeStore';
import { folderStateLabel } from '../trash/trashLabels';

/** Quasar's own pager counts pages from 1; the backend and `src/stores/notesStore.ts` count them from 0. The two
 *  numberings meet at this file's table boundary and nowhere else. */
export interface NotesPagination {
  page?: number;
  rowsPerPage?: number;
}

/**
 * P4.collapse-2a (docs/P4-PLAN.md §E.1 "final, parts 2+") - the tree/notes JOIN leaves `BrowseView.vue`.
 *
 * Five handlers and the one mount hook that started them are this file, and they are the wiring risk `R5` in the plan
 * is about: one place where a node key becomes a tree selection, a reveal and a notes request.
 *
 *  - `loadNodeNodes` - ONE walk of the tree feeding ONE model (`treeStore.loadTree` -> `treeOps.buildTree`), which
 *    is what closed D-1 (`P4.4`). Its `catch` is the only place in this whole feature that writes the network-error
 *    dialog's two refs, and the `'/api/notenodes/active'` literal inside it is NOT a request - it is the text of the
 *    "tree could not load" message (`src/api/client.test.ts` counts exactly that distinction, G44: the proxy prefix
 *    belongs to `src/api/client.ts`).
 *  - `onNodeSelect` - the join itself: `selectNodeKey` (one key, the shape `P4.fix-4` proved QTree reads, D-9), then
 *    `revealNode` (D-10, `P4.4b`: a selection the user did not click is invisible unless its ancestors are open),
 *    then the notes request, then `notesStore.applyLoadedNotes` - whose tail CLEARS the row selection, which is why
 *    `useSearch` had to await it in `P4.3b` (D-8).
 *  - `onMoveNoteSelect` - the Move-note dialog's pick, now a key on the same index the sidebar uses (D-1).
 *  - `findAndSelectNode` - the "open this note that belongs to that node" jump the note dialogs use after a move:
 *    load first, look the row up in the store, then hand it to the row path with a synthetic event.
 *
 * The mount hook travelled with the thing it calls. `onMounted(() => { handleRefresh(); })` is registered HERE, and
 * the mount ORDER is what it always was because this composable is CALLED after `useMarkdownEditor` (whose own
 * `onMounted` builds Vditor first) and before `useShortcuts`: Vue runs mounted hooks in registration order, and
 * `useShortcuts.test.ts` pins that order.
 *
 * What this file does NOT own: the network-error dialog itself (its two refs are passed in, belonging to
 * `src/features/browse/useBrowseModel.ts`) and the row path (`findAndSelectNode` calls the `onRowClick`
 * `useNoteRowSelection` owns, D-5's row half). Refs are passed in rather than re-made: this file cannot become a
 * second source of truth (decision D26).
 *
 * **2026-10-26, the trash reshaped (docs/P5-PLAN.md item 21, your word about the two checkboxes); 2026-10-27, both
 * feeds retrieve everything, every time (your word "you retrieve all and you just show or hide"). What the two ticks
 * decide is what is SHOWN, never what is asked: both folder walks and both note lists are asked on every load,
 * `../trash/useTrashPanel.ts` joins them, and only what a tick allows reaches the store. Both `catch` blocks, both
 * dialog copies and the `Notify` are unchanged, selecting a soft deleted folder is a selection and nothing else (your
 * word 2026-10-27 - the restoring is the `Restore` menu entry's), and both ticks are watched so a tick re-reads both
 * feeds. `src/stores/treeStore.ts` and `src/stores/notesStore.ts` stay the only owners of the tree
 * and the rows: still the join, no model of its own.
 */
export interface BrowseTreeWiringDeps {
  /** The one tree model (`P4.4`): `loadTree` / `selectNodeKey` / `selectMoveTarget` / `revealNode` are its actions. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** `storeToRefs(treeStore).roots` - the SAME array the two layouts render, handed in rather than re-derived so
   *  `loadNodeNodes`'s log line reads exactly as it did in the view (a verbatim move, not a re-derivation). */
  treeData: Ref<AppTreeNode[]>;
  /** The one notes model (`P4.4`): `applyLoadedNotes` is the load's tail, `findRow` the jump's lookup. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** The dialog's message ref, written directly by the two `catch` blocks below (not through a helper - the
   *  shipped copy is `URL = …, error = …` and `Failed to load notes for node …`). */
  networkErrorDialogMessage: Ref<string>;
  /** The dialog's visibility ref. */
  networkErrorDialogVisible: Ref<boolean>;
  /** The view's own opener, passed as the handler it is: the shipped `onNodeSelect` catch writes the message
   *  first and then calls this with NO argument, which is what shows the dialog without overwriting that copy. */
  showNetworkErrorDialog: (msg?: string) => void;
  /** `useNoteRowSelection`'s row path, called directly (no synthetic-guard detour) by `findAndSelectNode`. */
  onRowClick: (evt: Event, row: Note, index: number) => void;
}

export function useBrowseTreeWiring(deps: BrowseTreeWiringDeps) {
  const {
    treeStore,
    treeData,
    notesStore,
    networkErrorDialogMessage,
    networkErrorDialogVisible,
    showNetworkErrorDialog,
    onRowClick,
  } = deps;

  /* The trash half (2026-10-26), called here and again by `./useBrowseRowWiring.ts`: it declares no state, so two
     hosts calling it is two uses of one set of functions, not a second owner of a name (D26 rule 2). This file asks it
     for the two READS only. Your word of 2026-10-27 - "if I click on a deleted node, it is selected but not restored,
     only if I click on restore it is restored" - moved the restoring out of the selection path and left it in the menu
     path, which is `./useBrowseRowWiring.ts`'s to hand to the composition; nothing in this file calls it. */
  const { folderRecords, noteRows } = useTrashPanel({
    notesStore,
    showNetworkError: (msg) => showNetworkErrorDialog(msg),
  });
  const trash = useTrashStore();

  const handleRefresh = () => {
    console.log('RefreshNodeNotes');
    loadNodeNodes();
  };

  const loadNodeNodes = async () => {
    console.log('loadNodeNodes called');

    try {
      // P4.4: one request, one build. `fetchNodeTrees()` (src/api/endpoints/nodeTreeService.ts, now
      // deleted) built TWO trees out of this one response - `mainTree`/`mainMap` for the sidebar and a
      // never-patched copy for the Move-note dialog, which is defect D-1. `folderRecords()` is the request now, and it
      // asks BOTH walks every time (2026-10-27), handing over only what the tree tick allows; `treeStore.loadTree`
      // -> `treeOps.buildTree` is still the shaping, read by both the sidebar and the Move dialog.
      const records = await folderRecords();

      treeStore.loadTree(records);

      console.log('Tree loaded:', treeData.value);
    } catch (error) {
      // Not a request: this literal is the text of the "tree could not load" dialog, and `src/api/client.test.ts`
      // counts it as the one non-request URL in this file. The request itself is `/notenodes/active` on
      // the shared client (P4.0e, decision D16) - the proxy prefix is the client's, not this file's (G44).
      const url = '/api/notenodes/active';

      console.error('Error loading tree:', error);

      // KEYED 2026-11-07 (the owner's "Finish all the sentences remaining", census #4's group G): the two words around
      // the address ask the dictionary (`dialog.networkError.urlEqual.copy` / `.errorComma.copy`). The address and the
      // answer stay as they are -- `String(error)` is what the request library wrote, in no language. THE ENGLISH THE
      // USER READS IS UNCHANGED, character for character: the two rows concatenate into `URL = ..., error = ...`.
      networkErrorDialogMessage.value =
        msg('dialog.networkError.urlEqual.copy') + url + msg('dialog.networkError.errorComma.copy') + String(error);

      networkErrorDialogVisible.value = true;

      Notify.create({
        type: 'negative',
        message: msg('browse.tree.loadFailed.copy'),
      });
    }
  };

  /** THE NOTES REQUEST, one function so the join, the two ticks and the table's own pager below share one request path,
   *  one copy and one dialog. P5.10: `pageNumber` is which page of this folder's rows is wanted (0 is the first, the
   *  counting the backend uses) and the tail is `notesStore.applyLoadedNotes(rows, total, page)` - rows replaced,
   *  selection cleared (D-8), and the count the pager is drawn from landed with them. */
  const loadNotesFor = async (key: string | null, pageNumber = 0) => {
    try {
      console.log('Fetching notes for node:', key, 'page:', pageNumber);

      const window = await noteRows(key, pageNumber);

      notesStore.applyLoadedNotes(window.rows, window.total, window.pageNumber);
    } catch (error) {
      console.error(error);

      // KEYED 2026-11-07 (the owner's "Finish all the sentences remaining"): the words end at the interpolation point
      // (`browse.tree.notesLoadFailedPrefix.copy`) and the node key is supplied here, the idiom `history.diff.countNewer.copy`
      // uses. The key is an identifier, not a word to translate.
      networkErrorDialogMessage.value = msg('browse.tree.notesLoadFailedPrefix.copy') + key;

      showNetworkErrorDialog();
    }
  };

  /** THE NOTES TABLE'S OWN PAGER (P5.10). Quasar emits its pagination object when the page changes; the number it
   *  emits counts from 1, so this is the one place that converts, and the request then goes through the same
   *  `loadNotesFor` every other path uses. */
  const onNotesPagination = async (pagination: NotesPagination) => {
    const page = Math.max(1, pagination.page ?? 1);

    await loadNotesFor(treeStore.selectedKey, page - 1);
  };

  const onNodeSelect = async (key: string | null) => {
    console.log('onNodeSelect key:', key);

    if (!key) {
      treeStore.selectNodeKey(null);
      await loadNotesFor(null, 0);
      return;
    }

    treeStore.selectNodeKey(key);

    if (!treeStore.selectedNode) {
      console.warn('Node not found for key:', key);
      treeStore.selectNodeKey(null);
      return;
    }

    /* A SOFT DELETED FOLDER IS SELECTED AND NOTHING ELSE (your word 2026-10-27, replacing the 2026-10-26 "click a
       deleted folder and it comes back"): it runs the same three steps a live folder runs - selected, revealed, its
       notes loaded - and writes nothing. Bringing it back is the `Restore` menu entry's, guarded in
       `../trash/useTrashPanel.ts`'s `handleNodeRestore`. */

    // D-10 (P4.4b): open the ancestors of what was just selected. Without this a node reached from the
    // search dropdown, from a history/attachment jump (findAndSelectNode below) or from a refresh is
    // selected INVISIBLY - QTree renders a node's body only while an ancestor is expanded, measured with
    // the docs/P4-PLAN.md §F.6 render probe (selected='child-1' with nothing expanded: the node is not in
    // the DOM at all; expanded=['root-1'] renders it, marked selected). No scroll-into-view exists for a
    // non-virtual-scroll tree (QTree.js:1579), so expansion is the only thing that makes it visible.
    treeStore.revealNode(key);

    // P5.10: a node the user picks starts on its first page - the page the table was on belongs to the folder that
    // was open before, and carrying it over would land the new folder on a page it may not have.
    await loadNotesFor(key, 0);
  };

  /**
   * The Move-note dialog's pick. `moveNoteNodeMap` - the copy of the tree the dialog used to own - is
   * gone, so the key lands on the same index the sidebar uses: a node the dialog can offer is a node the
   * tree has (D-1).
   *
   * AND ONE PICK IT REFUSES, your word of 2026-10-30 on item 26's third open question and "Yes same job" of 2026-10-31,
   * so the note
   * dialog and the folder dialog treat a destination the same way): a folder the delete has marked is not pickable as
   * the destination a note moves into. The row stays on screen struck through with its `Deleted` badge - the refusal is
   * the pick, not a message, and `treeStore.moveTargetKey` is what `MoveNoteDialog.vue`'s `q-tree` is driven by, so
   * refusing here un-marks the row instead of leaving a highlight the confirm would then ignore.
   */
  const onMoveNoteSelect = (key: string | null) => {
    console.log('onMoveNoteSelect key:', key);

    if (!key) {
      treeStore.selectMoveTarget(null);
      return;
    }

    // `../trash/trashLabels.ts`'s one reading of the row's own `active` - the same one the sidebar, the badges of both
    // move dialogs and `useMoveFolderDialog.ts`'s refusal of a marked folder read, so no second account of "is this row
    // deleted" is written here.
    const picked = treeStore.index[key]?.data;

    if (picked !== undefined && folderStateLabel(picked) !== null) {
      console.log('Target refused: this folder is deleted and cannot receive a move. key:', key);
      treeStore.selectMoveTarget(null);
      return;
    }

    treeStore.selectMoveTarget(key);

    if (!treeStore.moveTargetNode) {
      console.warn('Node not found for key:', key);
      treeStore.selectMoveTarget(null);
    }
  };

  const findAndSelectNode = async (nodeKey: string, noteKey: string) => {
    console.log('findAndSelectNode node:', nodeKey, 'note:', noteKey);
    // 1. load node + notes (WAIT for it)
    await onNodeSelect(nodeKey);
    treeStore.selectNodeKey(nodeKey);
    // 2. now data is guaranteed ready - for the page it loads, which is the first one. P5.10's cost, named: a note that
    //    is not on the first page is looked for by walking this folder's pages, one at a time, up to the count the
    //    answer gave. The walk stops at the last page the answer names, so it cannot run on.
    let row = notesStore.findRow(noteKey);

    for (let page = 1; row === undefined && (page - 1) * TABLE_PAGE_SIZE < notesStore.totalRows; page += 1) {
      await loadNotesFor(nodeKey, page);
      row = notesStore.findRow(noteKey);
    }

    if (!row) {
      console.warn('Note not found after node load:', noteKey);
      return;
    }
    console.log('findAndSelectNode key found = loading');
    // 3. directly call row click (no fake event)
    onRowClick({} as Event, row, notesStore.rows.indexOf(row));
  };

  /* BOTH TICKS, watched, and a tick re-reads BOTH feeds rather than editing one panel locally: a marked folder that
     appears in the tree may hide children only the second walk can answer, and the notes tick changes which ADDRESS
     the table is fed by. Going through the two functions that already load these lists keeps one request path, one
     copy and one dialog - and NOT `onNodeSelect`, because the key on screen may be a deleted folder and a reload must
     never restore it. */
  watch(
    () => [trash.showDeletedFolders, trash.showDeletedNotes],
    async () => {
      await loadNodeNodes();
      await loadNotesFor(treeStore.selectedKey, notesStore.pageNumber);
    },
  );

  /* The mount hook, moved with the handler it calls. Registered AFTER `useMarkdownEditor`'s own `onMounted`
     (the editor must exist before the tree load can open a note) and BEFORE `useShortcuts`'s (the `keydown`
     listener is attached after the load, exactly where `P4.8` found it). `P4.8`'s row in `docs/P4-LOG.md` §1
     names this the load-bearing decision; `useShortcuts.test.ts` pins the call order in the view. */
  onMounted(() => {
    handleRefresh();
  });

  /* P5.10: the notes table's page, in QUASAR's counting (its pager starts at 1) while the store and the backend both
   * count from 0. The +1 is written here and nowhere else, and `onNotesPagination` above converts in the other
   * direction - two conversions, one in each direction, no third one anywhere in the browse page. */
  const notesPage = computed(() => notesStore.pageNumber + 1);

  return {
    handleRefresh,
    loadNodeNodes,
    loadNotesFor,
    notesPage,
    onNotesPagination,
    onNodeSelect,
    onMoveNoteSelect,
    findAndSelectNode,
  };
}
