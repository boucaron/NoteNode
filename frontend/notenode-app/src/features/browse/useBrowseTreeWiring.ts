import { onMounted, watch, type Ref } from 'vue';

import { Notify } from 'quasar';

import { useTrashPanel } from '../trash/useTrashPanel';
import { useTrashStore } from '../../stores/trashStore';
import type { AppTreeNode } from '../../models/TreeNode';
import type { Note } from '../../models/Note';
import type { useNotesStore } from '../../stores/notesStore';
import type { useTreeStore } from '../../stores/treeStore';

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

      networkErrorDialogMessage.value = `URL = ${url}, error = ${String(error)}`;

      networkErrorDialogVisible.value = true;

      Notify.create({
        type: 'negative',
        message: 'Error loading tree',
      });
    }
  };

  /** THE NOTES REQUEST, one function so the join and the two ticks below share one request path, one copy and one
   *  dialog. Both lists are asked every time - the shipped `NoteService.getNotesByParent` call and its copy verbatim,
   *  plus `GET /notes/inactive`. `../trash/useTrashPanel.ts` builds the table out of them: the node's own live rows
   *  always, and its soft deleted rows only while the notes tick is on - the row's own flag deciding which is which
   *  (your word 2026-10-27). The tail is `notesStore.applyLoadedNotes`: rows replaced, selection cleared (D-8). */
  const loadNotesFor = async (key: string | null) => {
    try {
      console.log('Fetching notes for node:', key);

      const notes = await noteRows(key);

      notesStore.applyLoadedNotes(notes);
    } catch (error) {
      console.error(error);

      networkErrorDialogMessage.value = `Failed to load notes for node ${key}`;

      showNetworkErrorDialog();
    }
  };

  const onNodeSelect = async (key: string | null) => {
    console.log('onNodeSelect key:', key);

    if (!key) {
      treeStore.selectNodeKey(null);
      await loadNotesFor(null);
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

    await loadNotesFor(key);
  };

  /**
   * The Move-note dialog's pick. `moveNoteNodeMap` - the copy of the tree the dialog used to own - is
   * gone, so the key lands on the same index the sidebar uses: a node the dialog can offer is a node the
   * tree has (D-1).
   */
  const onMoveNoteSelect = (key: string | null) => {
    console.log('onMoveNoteSelect key:', key);

    if (!key) {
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
    // 2. now data is guaranteed ready
    const row = notesStore.findRow(noteKey);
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
      await loadNotesFor(treeStore.selectedKey);
    },
  );

  /* The mount hook, moved with the handler it calls. Registered AFTER `useMarkdownEditor`'s own `onMounted`
     (the editor must exist before the tree load can open a note) and BEFORE `useShortcuts`'s (the `keydown`
     listener is attached after the load, exactly where `P4.8` found it). `P4.8`'s row in `docs/P4-LOG.md` §1
     names this the load-bearing decision; `useShortcuts.test.ts` pins the call order in the view. */
  onMounted(() => {
    handleRefresh();
  });

  return {
    handleRefresh,
    loadNodeNodes,
    onNodeSelect,
    onMoveNoteSelect,
    findAndSelectNode,
  };
}
