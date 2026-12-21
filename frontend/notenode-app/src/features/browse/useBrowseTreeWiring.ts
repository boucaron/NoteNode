import { computed, onMounted, watch, type Ref } from 'vue';

import { Notify } from 'quasar';

import { TagService } from '../../api/endpoints/tagService';
import { useTagPanel } from '../tags/useTagPanel';
import { useTrashPanel } from '../trash/useTrashPanel';
import { useTagsStore } from '../../stores/tagsStore';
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
 * P4.collapse-2a (P4-PLAN §E.1): the tree/notes JOIN left `BrowseView.vue` - the five handlers and the mount hook that
 * started them are this file, and they are the wiring risk R5 the plan is about: one place where a node key becomes a
 * tree selection, a reveal and a notes request, with `treeStore` / `notesStore` still the only owners of the tree and
 * the rows and no model of this file's own. That is also why the dialog's two refs and `useNoteRowSelection`'s row
 * path are handed in as deps: a second source of truth is what decision D26 rules out (D-5's row half).
 *
 * THE MOUNT ORDER is load-bearing: this composable is CALLED after `useMarkdownEditor` (whose own hook builds Vditor
 * first) and before `useShortcuts`, so Vue's registration order runs the tree load after the editor exists and before
 * the `keydown` listener attaches (`P4.8`, pinned by `useShortcuts.test.ts`).
 *
 * THE TRASH RULE (`P5` items 21/26): both folder walks and both note lists are asked on EVERY load, joined by
 * `../trash/useTrashPanel.ts`, and the two ticks decide what is SHOWN, never what is asked - only what a tick allows
 * reaches the store. A soft deleted folder is SELECTED and nothing else (the restoring is the `Restore` menu entry's)
 * and is refused as a move destination while staying selectable for browsing.
 */
export interface BrowseTreeWiringDeps {
  /** The one tree model (`P4.4`): `loadTree` / `selectNodeKey` / `selectMoveTarget` / `revealNode` are its actions, and
   *  the single `selectNodeKey` is D-9, the shape `P4.fix-4` proved QTree reads. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** `storeToRefs(treeStore).roots` - the SAME array the two layouts render, handed in, not re-derived. */
  treeData: Ref<AppTreeNode[]>;
  /** The one notes model (`P4.4`): `applyLoadedNotes` is the load's tail, `findRow` the jump's lookup. */
  notesStore: ReturnType<typeof useNotesStore>;
  /** The dialog's message ref: each `catch` below assembles the whole shipped sentence at its own request path. */
  networkErrorDialogMessage: Ref<string>;
  /** The dialog's visibility ref. */
  networkErrorDialogVisible: Ref<boolean>;
  /** The view's own opener, passed as the handler it is: the notes `catch` writes the message first, then calls this
   *  with NO argument, which shows the dialog without overwriting that copy. */
  showNetworkErrorDialog: (msg?: string) => void;
  /** `useNoteRowSelection`'s row path, called directly (no synthetic-guard detour) by `findAndSelectNode`. */
  onRowClick: (evt: Event, row: Note, index: number) => void;
}

export function useBrowseTreeWiring(deps: BrowseTreeWiringDeps) {
  const {
    treeStore,
    treeData: _treeData, // REMAINS row 3 item 3: its last read was the stripped 'Tree loaded' log; the DEP stands
    notesStore,
    networkErrorDialogMessage,
    networkErrorDialogVisible,
    showNetworkErrorDialog,
    onRowClick,
  } = deps;

  /* The trash half, called here and again by `./useBrowseRowWiring.ts`: it declares no state, so two hosts calling it
     is two uses of one set of functions, not a second owner (D26 rule 2). Only the two READS are asked for. */
  const { folderRecords, noteRows } = useTrashPanel({
    notesStore,
    showNetworkError: (msg) => showNetworkErrorDialog(msg),
  });
  const trash = useTrashStore();

  /* THE TAG HALF (`P8` line 899 STAGE 2), reached as the trash half is: `useTagsStore()` owns `filterTag` and the chip
     map, `../tags/useTagPanel.ts` holds the ONE read of `VITE_FEATURE_TAGS`, and `BrowseTreeWiringDeps` gained NOTHING
     - a new required dep would be a second way of handing over stores the hosts already hand this composable. */
  const tagsStore = useTagsStore();
  const { loadChipsFor } = useTagPanel({ tagsStore, notesStore });

  const handleRefresh = () => {
    // REMAINS row 3 item 3: the debug console.log strip; 0 other behavior moved.
    loadNodeNodes();
  };

  const loadNodeNodes = async () => {
    try {
      // P4.4: ONE request, ONE build - the old `fetchNodeTrees()` built TWO trees out of one response (the sidebar's
      // and a never-patched copy for the Move dialog), the defect D-1. `folderRecords()` asks BOTH walks every time.
      const records = await folderRecords();

      treeStore.loadTree(records);
    } catch (error) {
      // Not a request: the text of the dialog sentence (the one non-request URL `src/api/client.test.ts`'s sweep sees).
      // The request is `/notenodes/active` on the shared client (`P4.0e`, D16) - the prefix is the client's (G44).
      const url = '/api/notenodes/active';

      console.error('Error loading tree:', error);

      // The dictionary supplies the words around the address; `String(error)` is what the request library wrote.
      networkErrorDialogMessage.value =
        msg('dialog.networkError.urlEqual.copy') + url + msg('dialog.networkError.errorComma.copy') + String(error);

      networkErrorDialogVisible.value = true;

      Notify.create({
        type: 'negative',
        message: msg('browse.tree.loadFailed.copy'),
      });
    }
  };

  /** THE NOTES REQUEST, ONE function so the join, the two ticks, the table's own pager and the jump share one request
   *  path, one copy and one dialog. P5.10: `pageNumber` is which page of the list is wanted (0 first, the backend's
   *  counting) and the tail is `applyLoadedNotes(rows, total, page)` - rows replaced, selection cleared (D-8, which is
   *  what `useSearch` had to await in `P4.3b`), the count the pager draws itself from landing with them.
   *
   *  THE TAG BRANCH (`P8` line 899 STAGE 2): with `tagsStore.filterTag` set the page comes from
   *  `GET /tags/notes?tag=NAME`, not `GET /notes/parent/{key}` - a tag filter is not a folder filter. So (1) the trash
   *  window join is NOT applied: the tag read answers ACTIVE notes only
   *  (`TagRepository#findNotesOfCallerCarryingTag` carries `n.active = TRUE`), so no marked row shows and the notes
   *  tick plays no part, though flipping it re-asks the FILTERED page through this same function; and (2) the page
   *  number carries over, which `applyLoadedNotes` already answers for a list shorter than the page on screen. */
  const loadNotesFor = async (key: string | null, pageNumber = 0) => {
    try {
      const filter = tagsStore.filterTag;
      const window = filter === null ? await noteRows(key, pageNumber) : await notesCarryingTag(filter, pageNumber);

      notesStore.applyLoadedNotes(window.rows, window.total, window.pageNumber);

      /* THE CHIP TAIL, the other half of the same load: the rows that just landed are the rows the table can draw chips
         for, so ONE `GET /tags/ofNotes` answers them all instead of one read per row (the reason that address exists -
         `P8` §47). It runs AFTER `applyLoadedNotes` (a chip belongs to a row the table already holds), on EVERY path
         this function owns, and only through `useTagPanel`: a chip read that fails draws NO chip and says so, and a
         page with no rows asks NOTHING. THE FILTER ON THE IDS is a type fact, not a defensive habit: `Note.id` is
         `string | null`, so a page names `(string | null)[]` while the chip read asks `string[]`, and a row with no id
         is a row the backend cannot answer a link for - dropped rather than spelled `null` in a URL. */
      const rowIds = window.rows.map((row) => row.id).filter((id): id is string => id !== null);
      await loadChipsFor(rowIds);
    } catch (error) {
      console.error(error);

      // The copy ends at the interpolation point; the key is added here - an identifier, not a word to translate.
      networkErrorDialogMessage.value = msg('browse.tree.notesLoadFailedPrefix.copy') + key;

      showNetworkErrorDialog();
    }
  };

  /** THE FILTERED PAGE, spelled as the three numbers `noteRows` answers (rows, total, which page) so the tail above
   *  has ONE shape to land and `notesStore` cannot tell the two addresses apart. `size` is this table's own
   *  `TABLE_PAGE_SIZE`, not the walks' `MAX_PAGE_SIZE`: a filtered list uses the same pager as a folder's own. */
  const notesCarryingTag = async (name: string, pageNumber: number) => {
    const tagged = await TagService.getNotesCarryingTag(name, pageNumber, TABLE_PAGE_SIZE);

    return { rows: tagged.content, total: tagged.totalElements, pageNumber: tagged.number };
  };

  /** THE NOTES TABLE'S OWN PAGER (P5.10): Quasar emits its pagination object when the page changes and the number it
   *  emits counts from 1, so this is the one place that converts; the request then goes through `loadNotesFor`. */
  const onNotesPagination = async (pagination: NotesPagination) => {
    const page = Math.max(1, pagination.page ?? 1);

    await loadNotesFor(treeStore.selectedKey, page - 1);
  };

  const onNodeSelect = async (key: string | null) => {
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

    /* A SOFT DELETED FOLDER IS SELECTED AND NOTHING ELSE: it runs the same three steps a live folder runs and writes
       nothing; bringing it back is `../trash/useTrashPanel.ts`'s `handleNodeRestore`, on the menu path only. */

    // D-10 (P4.4b): open the ancestors of what was just selected. Without this a node reached from the search dropdown,
    // from a jump (findAndSelectNode below) or from a refresh is selected INVISIBLY - QTree draws a node's body only
    // while an ancestor is expanded (docs/P4-PLAN.md §F.6 render probe: nothing expanded, the node is not in the DOM)
    // and a non-virtual-scroll QTree has no scroll-into-view, so expansion is the only thing that makes it visible.
    treeStore.revealNode(key);

    // P5.10: a node the user picks starts on its first page - the page on screen belongs to the folder that was open.
    await loadNotesFor(key, 0);
  };

  /** THE MOVE DIALOG'S PICK (D-1): `moveNoteNodeMap` - the tree copy the dialog used to own - is gone, so the key
   *  lands on the same index the sidebar uses; a node the dialog can offer is a node the tree has. THE ONE PICK IT
   *  REFUSES (P5 item 26): a marked folder is not a destination a note moves into, and the refusal IS the pick, not a
   *  message - `moveTargetKey` drives `MoveNoteDialog.vue`'s `q-tree`, so refusing here un-marks the row instead of
   *  leaving a highlight the confirm would then ignore. */
  const onMoveNoteSelect = (key: string | null) => {
    if (!key) {
      treeStore.selectMoveTarget(null);
      return;
    }

    // `../trash/trashLabels.ts`'s one reading of the row's own `active`, the same one the sidebar and both move dialogs
    // read: no second account of "is this row deleted" is written here.
    const picked = treeStore.index[key]?.data;

    if (picked !== undefined && folderStateLabel(picked) !== null) {
      // log -> warn (REMAINS row 3 item 3): reports a refusal the path otherwise leaves silent.
      console.warn('Target refused: this folder is deleted and cannot receive a move. key:', key);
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
    // 1. load node + notes (WAIT for it)
    await onNodeSelect(nodeKey);
    treeStore.selectNodeKey(nodeKey);
    // 2. now data is guaranteed ready - for the page it loads, which is the first one. P5.10's cost, named: a note on a
    //    later page is looked for by walking this folder's pages one at a time, up to the count the answer gave, so the
    //    walk stops at the last page the answer names and cannot run on.
    let row = notesStore.findRow(noteKey);

    for (let page = 1; row === undefined && (page - 1) * TABLE_PAGE_SIZE < notesStore.totalRows; page += 1) {
      await loadNotesFor(nodeKey, page);
      row = notesStore.findRow(noteKey);
    }

    if (!row) {
      console.warn('Note not found after node load:', noteKey);
      return;
    }
    // 3. directly call row click (no fake event)
    onRowClick({} as Event, row, notesStore.rows.indexOf(row));
  };

  /* BOTH TICKS, watched, and a tick re-reads BOTH feeds rather than editing one panel locally: a marked folder in the
     tree may hide children only the second walk can answer, and the notes tick changes which ADDRESS the table is fed
     by; both feeds go through the two functions that already load them, not the selection path. */
  watch(
    () => [trash.showDeletedFolders, trash.showDeletedNotes],
    async () => {
      await loadNodeNodes();
      await loadNotesFor(treeStore.selectedKey, notesStore.pageNumber);
    },
  );

  /* THE TAG FILTER, watched the same way (`P8` line 899 STAGE 2): the picker writes `tagsStore.filterTag` and what it
     CHANGES is which address the next load asks, which is why the filter lives in the store and the asking here. It
     re-asks PAGE 0 through the SAME `loadNotesFor` every other path uses - the page a table was on belongs to the list
     it was showing, and a tag list is a different list. Clearing hands `treeStore.selectedKey`, not `null`. */
  watch(
    () => tagsStore.filterTag,
    async () => {
      await loadNotesFor(treeStore.selectedKey, 0);
    },
  );

  /* The mount hook, moved with the handler it calls, registered AFTER `useMarkdownEditor`'s own hook and BEFORE
     `useShortcuts`'s: the editor exists before the tree load, and the `keydown` listener attaches after it. */
  onMounted(() => {
    handleRefresh();
  });

  /* P5.10: the table's page in QUASAR's counting (its pager starts at 1); `onNotesPagination` converts back. */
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
