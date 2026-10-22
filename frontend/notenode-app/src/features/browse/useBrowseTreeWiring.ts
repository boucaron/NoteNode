import { onMounted, type Ref } from 'vue';

import { Notify } from 'quasar';

import { NodeService } from '../../api/endpoints/nodeService';
import { NoteService } from '../../api/endpoints/noteService';
import type { AppTreeNode } from '../../models/TreeNode';
import type { Note } from '../../models/Note';
import type { useNotesStore } from '../../stores/notesStore';
import type { useTreeStore } from '../../stores/treeStore';

/**
 * P4.collapse-2a (docs/P4-PLAN.md §E.1 "final, parts 2+") - the tree/notes JOIN leaves `BrowseView.vue`.
 *
 * Five handlers and the one mount hook that started them are this file now, moved VERBATIM: same `console`
 * lines, same order of writes, same dialog copy, same `catch` shape. They are the last of the view's own
 * wiring that is not a composable call or a dialog ref, and they are the wiring risk `R5` in the plan is
 * about: one place where a node key becomes a tree selection, a reveal and a notes request.
 *
 *  - `loadNodeNodes` - ONE request (`NodeService.listActiveNodes`) feeding ONE model (`treeStore.loadTree` ->
 *    `treeOps.buildTree`), which is what closed D-1 (`P4.4`). Its `catch` is the only place in this whole
 *    feature that writes the network-error dialog's two refs, and the `'/api/notenodes/active'` literal inside
 *    it is NOT a request - it is the text of the "tree could not load" message (`src/api/client.test.ts` counts
 *    exactly that distinction, G44: the proxy prefix belongs to `src/api/client.ts`).
 *  - `onNodeSelect` - the join itself: `selectNodeKey` (one key, the shape `P4.fix-4` proved QTree reads, D-9),
 *    then `revealNode` (D-10, `P4.4b`: a selection the user did not click is invisible unless its ancestors are
 *    open), then `NoteService.getNotesByParent`, then `notesStore.applyLoadedNotes` - whose tail CLEARS the row
 *    selection, which is why `useSearch` had to await it in `P4.3b` (D-8).
 *  - `onMoveNoteSelect` - the Move-note dialog's pick, now a key on the same index the sidebar uses (D-1).
 *  - `findAndSelectNode` - the "open this note that belongs to that node" jump the note dialogs use after a
 *    move: load first, look the row up in the store, then hand it to the row path with a synthetic event.
 *  - `handleRefresh` - the menu's `Refresh` command, which is only `loadNodeNodes` behind a log line.
 *
 * The mount hook travelled with the thing it calls, the way `P4.8` moved the `keydown` pair into
 * `src/features/navigation/useShortcuts.ts`: `onMounted(() => { handleRefresh(); })` is registered HERE, and the
 * mount ORDER is unchanged because this composable is CALLED after `useMarkdownEditor` (whose own `onMounted`
 * builds Vditor first - see its header note) and before `useShortcuts` (whose `onMounted` attaches the `keydown`
 * listener last). Vue runs mounted hooks in registration order, so the shipped order - editor mount, tree load,
 * keyboard mount - is the same order, and `useShortcuts.test.ts` pins that order from the view's call sites.
 *
 * What this file does NOT own: the network-error dialog itself (its two refs are passed in - since
 * `P4.collapse-2b` they belong to src/features/browse/useBrowseModel.ts, which the view destructures and hands
 * straight back here) and the row path (`findAndSelectNode` calls the `onRowClick` `useNoteRowSelection` owns -
 * D-5's row half, `P4.5a`). Passing refs in rather than making its own is deliberate: the collapse must not create
 * a second source of truth (decision D26).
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

  const handleRefresh = () => {
    console.log('RefreshNodeNotes');
    loadNodeNodes();
  };

  const loadNodeNodes = async () => {
    console.log('loadNodeNodes called');

    try {
      // P4.4: one request, one build. `fetchNodeTrees()` (src/api/endpoints/nodeTreeService.ts, now
      // deleted) built TWO trees out of this one response - `mainTree`/`mainMap` for the sidebar and a
      // never-patched copy for the Move-note dialog, which is defect D-1. `NodeService.listActiveNodes`
      // is the request; `treeStore.loadTree` -> `treeOps.buildTree` is the shaping, and both the sidebar
      // and the dialog read the array the store ends up with.
      const records = await NodeService.listActiveNodes();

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

  /**
   * The wiring `R5` in the plan is about, kept as ONE function: pick a node key, mark it selected on the
   * tree store, load its notes into the notes store. `key` is the node id (`toTreeNode` copies `id` into
   * `key`), which is why the request needs no second lookup - and why a key of `null` is the only way
   * this can be asked to clear the table (defect **D-7**, the search feature's `item.id`, is fixed in the
   * next commit of this step).
   *
   * Its tail is `notesStore.applyLoadedNotes`: replace the rows AND clear the selection. That clearing is
   * what `useSearch` had to await in `P4.3b` (D-8), and `findAndSelectNode` below already relied on it.
   */
  const onNodeSelect = async (key: string | null) => {
    console.log('onNodeSelect key:', key);

    if (!key) {
      treeStore.selectNodeKey(null);
      notesStore.applyLoadedNotes([]);
      return;
    }

    treeStore.selectNodeKey(key);

    if (!treeStore.selectedNode) {
      console.warn('Node not found for key:', key);
      treeStore.selectNodeKey(null);
      return;
    }

    // D-10 (P4.4b): open the ancestors of what was just selected. Without this a node reached from the
    // search dropdown, from a history/attachment jump (findAndSelectNode below) or from a refresh is
    // selected INVISIBLY - QTree renders a node's body only while an ancestor is expanded, measured with
    // the docs/P4-PLAN.md §F.6 render probe (selected='child-1' with nothing expanded: the node is not in
    // the DOM at all; expanded=['root-1'] renders it, marked selected). No scroll-into-view exists for a
    // non-virtual-scroll tree (QTree.js:1579), so expansion is the only thing that makes it visible.
    treeStore.revealNode(key);

    try {
      console.log('Fetching notes for node:', key);

      const notes = await NoteService.getNotesByParent(key);

      notesStore.applyLoadedNotes(notes);
    } catch (error) {
      console.error(error);

      networkErrorDialogMessage.value = `Failed to load notes for node ${key}`;

      showNetworkErrorDialog();
    }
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
