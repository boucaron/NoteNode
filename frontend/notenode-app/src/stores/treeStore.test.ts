import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia, storeToRefs } from 'pinia';

import { useTreeStore } from './treeStore';
import type { NoteNode } from '../models/NoteNode';
import type { AppTreeNode } from '../models/TreeNode';
// Vite `?raw` imports (the pattern src/api/client.test.ts and useSearch.test.ts established): for D-1 the
// question is which array each view is handed, and the source text is what answers it. No `node:fs`.
import browseSource from '../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
// P4.5: the Move-note dialog and the Rename-node dialog moved with the handlers that drive them
// (src/features/note/ and src/features/node/), and the prefill line this file pins for **D-12** moved with
// its handler into src/features/node/useNodeDialogs.ts. Only the import paths follow the move; the assertions
// are the ones P4.4/P4.4c wrote, on their new home.
//
// P4.5b (decision D23) moved it once more, and this file follows it a second time for the same reason: the
// Rename-node handler now lives in the half of that folder that acts on a node the tree already has. The
// variable keeps its name, because the assertions below are the ones P4.4c wrote - only the file they read is
// the new one. The composer (useNodeDialogs.ts) declares no handler at all, so the two lines this file slices
// - the prefill assignment and the opener - are found in the half that owns the Rename-node dialog.
import moveNoteDialogSource from '../features/note/MoveNoteDialog.vue?raw';
import renameNodeDialogSource from '../features/node/RenameNodeDialog.vue?raw';
import nodeDialogsSource from '../features/node/useNodeRenameAndDeleteDialogs?raw';
import desktopLayoutSource from '../components/DesktopLayout.vue?raw';
import mobileLayoutSource from '../components/MobileLayout.vue?raw';
// 2026-10-26: the sidebar `q-tree` left both layouts for one panel file both layouts render, so D-10's two-way
// binding is read one hop further down - the panel binds QTree, the layouts bind the panel and still emit the
// store-shaped pair onward. Re-pointed, not dropped: every needle still answers, in the file that now carries it.
import treePanelSource from '../components/TreePanel.vue?raw';
// P4.collapse-2a (docs/P4-PLAN.md §E.1 "final, parts 2+"): the tree/notes join - `onNodeSelect` first of all -
// left the view for src/features/browse/useBrowseTreeWiring.ts, so the `revealNode` call this file pins for
// D-10 is read from that file now. Re-pointed, not dropped: the view keeps only the two layout bindings.
import browseWiringSource from '../features/browse/useBrowseTreeWiring?raw';
// P4.collapse-2d / 2e (docs/P4-PLAN.md sec E.1, decision D-17): the Move-note dialog's tree bindings and the
// Rename-node dialog's title binding left BrowseView.vue for the two components that now render them. Re-pointed
// pins read THOSE files, and every binding count below is taken on a `<template>` SLICE: both component headers
// QUOTE the spelling they replaced (G50), so a whole-file count of the old `:title="renameNodeInput"` in
// BrowseNodeDialogs.vue reads 2 - one markup, one comment about that markup.
import browseNoteDialogsSource from '../components/BrowseNoteDialogs.vue?raw';
import browseNodeDialogsSource from '../components/BrowseNodeDialogs.vue?raw';
// P5.2 row 1 pin 3 (2026-11-02): the same reading `src/stores/notesStore.test.ts` uses for its own store - the claim
// that ONE line of this file writes the cleared-selection name is a claim about this file's text, so this file reads it.
import treeStoreSource from './treeStore?raw';

/*
 * P4.4 (docs/P4-PLAN.md §E.1) — the store that replaced `Browse.vue`'s four hand-kept declarations
 * (`treeData` / `nodeMap` / `nodeSelected` / `selectedKey`) plus the fifth nobody kept in step
 * (`moveNoteTreeData` / `moveNoteNodeMap`), which is defect **D-1**.
 *
 * `treeOps.test.ts` proves the pure operations. This file proves the WIRING around them, which is what the
 * view actually depends on:
 *  - `storeToRefs` refs write THROUGH to the store. `Browse.vue`'s template writes
 *    `@update:selectedKey="selectedKey = $event"` straight onto one of these refs and `useSearch` reads the
 *    same refs — if a state ref had no setter, every gate would stay green while the sidebar stopped
 *    highlighting. Pinia 4 hands state keys `toRef(store, key)` (writable) and getters a computed, so the pin
 *    is written per kind rather than "all refs are writable".
 *  - `selectedNode` / `moveTargetNode` are getters over the index, so they cannot be the stale objects
 *    `nodeSelected` used to be after a `Node → Refresh`;
 *  - a delete takes the selection with it — a `moveTargetKey` left pointing at a node the tree no longer has
 *    is the same class of bug as D-1. Since 2026-10-27 a delete has TWO answers and only one of them is a splice:
 *    `removeNode` for an unticked tree, `markNodeInactive` (the flag a marking-delete writes, patched in place) for
 *    the tree the show-deleted tick keeps — which keeps the selection, the children and the row itself;
 *  - `loadTree` does NOT clear the selection, because `Node → Refresh` never used to clear what the user had
 *    open. That is a pinned decision, not an accident: it is what lets a refresh followed by a delete still
 *    find the node the user had open.
 *
 * `createPinia()` + `setActivePinia()` per test: `vitest.config.ts` runs in a `node` environment, so there is
 * no app and no `app.use(pinia)` here. A fresh pinia per test also stops one test's tree leaking into the
 * next one (a store is a singleton per pinia).
 */

const records = (): NoteNode[] => [
  { id: 'root-1', name: 'NoteNode Documentation', parentId: null, createDate: null, active: true, revision: 0 },
  { id: 'child-1', name: 'Reports', parentId: 'root-1', createDate: null, active: true, revision: 0 },
  { id: 'grandchild-1', name: 'Deep reports', parentId: 'child-1', createDate: null, active: true, revision: 0 },
  { id: 'root-2', name: 'Recipes', parentId: null, createDate: null, active: true, revision: 0 },
];

let store: ReturnType<typeof useTreeStore>;

beforeEach(() => {
  setActivePinia(createPinia());
  store = useTreeStore();
  store.loadTree(records());
});

const childrenOfRoot1 = (): AppTreeNode[] => store.roots.filter((node) => node.key === 'root-1')[0]!.children;

/** A file's `<template> ... </template>` block only: a binding count is markup, not the prose a `2d` / `2e` /
 *  `2f` header writes about the markup it moved (G50). Same helper `BrowseChrome.test.ts` and
 *  `BrowseDialogs.test.ts` use. */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

/** `templateBlock` with its HTML comments removed. A comment can NAME an attribute - `TreePanel.vue` writes
 *  `expand-separator` to explain why it is GONE - without drawing anything, and G50's rule is that a markup pin
 *  reads the markup, not the prose about it. */
const templateMarkup = (source: string) => templateBlock(source).replace(/<!--[\s\S]*?-->/g, '');

/** G48: plain `split` counting, never `new RegExp` - the needles here carry `$` `(` `)`. */
const count = (source: string, needle: string) => source.split(needle).length - 1;

/* ------------------------------------------------------------------ *
 * The state, and the refs the view actually binds
 * ------------------------------------------------------------------ */

describe('treeStore state', () => {
  it('holds the tree and its index, built together, sharing node identity', () => {
    expect(store.roots.map((node) => node.key)).toEqual(['root-1', 'root-2']);
    expect(store.index['grandchild-1']!.label).toBe('Deep reports');
    expect(childrenOfRoot1()[0]).toBe(store.index['child-1']);
    expect(store.index['child-1']!.children[0]).toBe(store.index['grandchild-1']);
  });

  it('starts with nothing selected, on either selection', () => {
    const { selectedKey, selectedNode, moveTargetKey, moveTargetNode } = storeToRefs(store);

    expect(selectedKey.value).toBe(null);
    expect(selectedNode.value).toBe(null);
    expect(moveTargetKey.value).toBe(null);
    expect(moveTargetNode.value).toBe(null);
  });

  it('loadTree replaces the tree but keeps the selection (Node → Refresh never cleared what was open)', () => {
    const { selectedKey } = storeToRefs(store);

    store.selectNodeKey('child-1');
    store.loadTree(records());

    expect(selectedKey.value).toBe('child-1');
    // and the getter reads the NEW index, so the selected node is a live node of the new tree rather than
    // the old tree's object — the thing `nodeSelected` used to be
    expect(store.selectedNode).toBe(store.index['child-1']);
  });

  it('a selection whose node is gone from the tree loses the KEY too, and a getter cannot be stale', () => {
    /* RE-POINTED 2026-11-02 by P5.2 row 1 pin 3, not deleted and not softened. What this row used to pin was the pair
       "the key stays / the getter answers null", and that pair is exactly the shape
       `docs/P5-ITEM26-STOP-20261031-1640.md` finding 3 watched in the owner's tab: a key that names nothing survived the
       load that made it meaningless, so the next load that brought the folder back found a pick already waiting. The
       getter half is unchanged and still pinned here. The key half changed: `loadTree` now drops it. And because the
       folder that left was LIVE, the drop is SILENT - the sentence is for a folder the delete marked, which is the half
       the pin is about. */
    store.selectNodeKey('child-1');
    store.loadTree([
      { id: 'only-root', name: 'Only root', parentId: null, createDate: null, active: true, revision: 0 },
    ]);

    expect(store.selectedKey).toBe(null);
    expect(store.selectedNode).toBe(null);
    expect(store.selectionClearedReason).toBe('');
  });
});

/* ------------------------------------------------------------------ *
 * storeToRefs write-through — the template relies on it
 * ------------------------------------------------------------------ */

describe('the refs Browse.vue binds write through to the store', () => {
  it('assigning selectedKey lands on the store (the template does exactly this: @update:selectedKey=…)', () => {
    const { roots, selectedKey } = storeToRefs(store);

    expect(browseSource).toContain('@update:selectedKey="selectedKey = $event"');

    selectedKey.value = 'grandchild-1';

    expect(store.selectedKey).toBe('grandchild-1');
    expect(store.selectedNode!.key).toBe('grandchild-1');
    expect(roots.value).toBe(store.roots);
  });

  it('an action writes through to the same ref the template reads', () => {
    const { selectedKey, moveTargetKey } = storeToRefs(store);

    store.selectNodeKey('root-2');
    store.selectMoveTarget('child-1');

    expect(selectedKey.value).toBe('root-2');
    expect(moveTargetKey.value).toBe('child-1');
  });

  it('assigning the tree array through its ref reaches the store (loadTree is not the only writer)', () => {
    const { roots, index } = storeToRefs(store);

    roots.value = [];
    index.value = {};

    expect(store.roots).toEqual([]);
    expect(store.index).toEqual({});
  });

  it('the getters read the index live, so a rename or a delete is visible through them', () => {
    const { selectedNode, moveTargetNode } = storeToRefs(store);

    store.selectNodeKey('root-1');
    store.selectMoveTarget('grandchild-1');

    expect(selectedNode.value).toBe(store.index['root-1']);
    expect(moveTargetNode.value!.key).toBe('grandchild-1');

    store.renameNodeLabel('grandchild-1', 'Renamed deep');

    expect(moveTargetNode.value!.label).toBe('Renamed deep');
  });
});

/* ------------------------------------------------------------------ *
 * Selection
 * ------------------------------------------------------------------ */

describe('selection: ONE key each (the P4.fix-4 / D-9 shape QTree reads)', () => {
  it('selectNodeKey writes a key; selectNodeKey(null) clears it', () => {
    store.selectNodeKey('child-1');
    expect(store.selectedKey).toBe('child-1');

    store.selectNodeKey(null);
    expect(store.selectedKey).toBe(null);
    expect(store.selectedNode).toBe(null);
  });

  it('selectedNode is the node the index holds, identity included', () => {
    store.selectNodeKey('grandchild-1');

    expect(store.selectedNode).toBe(store.index['grandchild-1']);
    expect(store.selectedNode!.data.name).toBe('Deep reports');
  });

  it('the move target is a second selection on the SAME model (D-1: one tree, two views)', () => {
    store.selectNodeKey('root-1');
    store.selectMoveTarget('grandchild-1');

    expect(store.selectedNode!.key).toBe('root-1');
    expect(store.moveTargetNode).toBe(store.index['grandchild-1']);
  });
});

/* ------------------------------------------------------------------ *
 * The node CRUD the view drives
 * ------------------------------------------------------------------ */

describe('node CRUD, on the one model', () => {
  it('insertNode maps a created NoteNode and puts it at the front of its parent', () => {
    const created: NoteNode = {
      id: 'new-1',
      name: 'Created',
      parentId: 'root-1',
      createDate: null,
      active: true,
      revision: 0,
    };

    const node = store.insertNode(created, 'root-1');

    expect(node).toBe(store.index['new-1']);
    expect(childrenOfRoot1()[0]).toBe(node);
    expect(childrenOfRoot1().map((candidate) => candidate.key)).toEqual(['new-1', 'child-1']);
    expect(store.roots.filter((candidate) => candidate.key === 'root-2')).toHaveLength(1);
  });

  it('insertNode with no parent makes a new root, at the front of the root list', () => {
    const node = store.insertNode(
      { id: 'new-root', name: 'New root', parentId: null, createDate: null, active: true, revision: 0 },
      null,
    );

    expect(store.roots.map((candidate) => candidate.key)).toEqual(['new-root', 'root-1', 'root-2']);
    expect(store.index['new-root']).toBe(node);
    expect(node.parentId).toBe(null);
  });

  it('renameNodeLabel reaches the rendered node (label) AND the model behind it (data.name)', () => {
    expect(store.renameNodeLabel('child-1', 'Renamed reports')).toBe(true);

    const rendered = childrenOfRoot1()[0]!;

    expect(rendered.label).toBe('Renamed reports');
    expect(rendered.data.name).toBe('Renamed reports');
    expect(store.index['child-1']).toBe(rendered);
  });

  it('renameNodeLabel answers false for a key the index does not have', () => {
    expect(store.renameNodeLabel('nope', 'Nothing')).toBe(false);
  });

  it('removeNode takes the node out of the tree AND out of the index', () => {
    expect(store.removeNode('child-1')).toBe(true);

    expect(store.index['child-1']).toBeUndefined();
    expect(childrenOfRoot1()).toEqual([]);
    // its subtree is unreachable but still keyed — the quirk treeOps.test.ts pins, store side
    expect(store.index['grandchild-1']).toBeDefined();
  });

  it('removeNode clears selectedKey when the node that disappears IS the selected one (confirmDeleteNode)', () => {
    store.selectNodeKey('child-1');
    store.removeNode('child-1');

    expect(store.selectedKey).toBe(null);
    expect(store.selectedNode).toBe(null);
  });

  it('removeNode clears moveTargetKey too — the dialog cannot keep a deleted node as its target (D-1)', () => {
    store.selectMoveTarget('child-1');
    store.removeNode('child-1');

    expect(store.moveTargetKey).toBe(null);
    expect(store.moveTargetNode).toBe(null);
  });

  it('removeNode leaves a selection it is not about alone', () => {
    store.selectNodeKey('root-2');
    store.selectMoveTarget('root-1');

    store.removeNode('child-1');

    expect(store.selectedKey).toBe('root-2');
    expect(store.moveTargetKey).toBe('root-1');
  });

  it('removeNode answers false — and changes no key — for a node that is not in the index', () => {
    store.selectNodeKey('root-1');

    expect(store.removeNode('nope')).toBe(false);
    expect(store.selectedKey).toBe('root-1');
    expect(store.roots).toHaveLength(2);
  });

  /** NEW 2026-10-27, your word: "if 'Show deleted' is selected and you delete a note or a node, it is not shown while
   *  it should be shown". `markNodeInactive` is the marking-twin of `removeNode` — the write `confirmDeleteNode` uses
   *  while `src/components/TreePanel.vue`'s tick is on, because a ticked tree HAS the marked folder in it. */
  it('markNodeInactive patches the flag on the node the rendered tree holds, and patches nothing else', () => {
    expect(store.markNodeInactive('child-1')).toBe(true);

    const rendered = childrenOfRoot1()[0]!;

    expect(rendered.data.active).toBe(false);
    expect(store.index['child-1']).toBe(rendered);
    expect(rendered.label).toBe('Reports');
    // a flag, not a splice: the node keeps its place under its parent and its subtree stays reachable through it
    // (compare the `removeNode` pins above, which strand `grandchild-1` keyed-but-unreachable)
    expect(store.roots.map((candidate) => candidate.key)).toEqual(['root-1', 'root-2']);
    expect(store.index['child-1']!.children.map((candidate) => candidate.key)).toEqual(['grandchild-1']);
    expect(store.index['grandchild-1']!.data.active).toBe(true);
  });

  it('markNodeInactive keeps the SELECTION and the open list (your word of 2026-10-27) and clears the MOVE TARGET (P5.2 pin 3)', () => {
    store.selectNodeKey('child-1');
    store.selectMoveTarget('child-1');
    store.setExpandedKeys(['root-1']);

    store.markNodeInactive('child-1');

    /* RE-POINTED 2026-11-02 by P5.2 row 1 pin 3 (docs/P5.2-PLAN.md section 10 item 3), not deleted and not softened.
       This row was always two questions wearing one title. The SELECTION stays on a folder the tick keeps on screen -
       your ruling of 2026-10-27, and it is exactly that pick the `Restore` menu entry reads, so clearing it would cost
       a click and a hunt. The MOVE TARGET cannot stay: a folder the delete marked is not a destination either move
       dialog takes (`useBrowseTreeWiring.ts`'s `onMoveNoteSelect` and `useMoveFolderDialog.ts`'s
       `onMoveFolderTargetSelect` both refuse it AT THE PICK), so holding it while the row is marked is the stale target
       this file's own `removeNode` comment calls "the same class of bug as D-1". Clearing it names NO sentence about
       the tree's own pick - the notice answers "why is nothing selected", and something still is. */
    expect(store.selectedKey).toBe('child-1');
    expect(store.selectedNode).toBe(store.index['child-1']);
    expect(store.moveTargetKey).toBe(null);
    expect(store.moveTargetNode).toBe(null);
    expect(store.expandedKeys).toEqual(['root-1']);
    expect(store.selectionClearedReason).toBe('');
  });

  it('markNodeInactive answers false for a key the index does not have, and removes nothing', () => {
    store.selectNodeKey('root-1');

    expect(store.markNodeInactive('nope')).toBe(false);
    expect(store.roots).toHaveLength(2);
    expect(store.index['root-1']!.data.active).toBe(true);
  });

  it('and the two answers are genuinely different operations: marking keeps the index entry, splicing drops it', () => {
    store.markNodeInactive('child-1');

    expect(store.index['child-1']).toBeDefined();

    store.removeNode('child-1');

    expect(store.index['child-1']).toBeUndefined();
    expect(childrenOfRoot1()).toEqual([]);
  });
});

/* ------------------------------------------------------------------ *
 * P5.2 ROW 1 PIN 3 (2026-11-02): the FOLDER half of "a selection may not survive its own row being hidden or
 * marked - it clears, and the panel says so" (docs/P5.2-PLAN.md section 10 item 2, carried by item 3's pin).
 *
 * The shape was read live, not invented: docs/P5-ITEM26-STOP-20261031-1640.md finding 3 watched a marked folder come
 * back ALREADY SELECTED after a tick-off / tick-on, and `docs/P5-PLAN.md` section 5 carried it as a candidate defect.
 * Pin 2 (`ad3959f`) closed it for the notes table; this is the tree's half, and `loadTree`'s own header is the line it
 * changes: "Selection, expansion and notes are left alone" was true of BOTH selections and of a key that names nothing.
 * ------------------------------------------------------------------ */

describe('P5.2 pin 3: the tree pick that its own folder left (the 2026-10-31 tab finding, folder half)', () => {
  /** The tree the FOLDERS tick answers: the live walk plus a marked folder hung under a live root. */
  const tickedRecords = (): NoteNode[] => [
    ...records(),
    { id: 'child-marked', name: 'Marked child', parentId: 'root-1', createDate: null, active: false, revision: 0 },
  ];

  /** The tick-OFF answer of `../trash/useTrashPanel.ts`'s `folderRecords()`: the active walk only. A folder the delete
   *  marked is not in it - which is the whole point: the model this store is handed has no row for it at all. */
  const activeWalkOnly = (...goneIds: string[]): NoteNode[] =>
    records().filter((record) => record.id !== null && !goneIds.includes(record.id));

  it('starts with nothing to say, which is what keeps the panel line absent', () => {
    expect(store.selectionClearedReason).toBe('');
  });

  it('loadTree ends a pick whose folder is MARKED and absent from the model it adopts, and names it hidden', () => {
    store.selectNodeKey('child-1');
    store.markNodeInactive('child-1');

    store.loadTree(activeWalkOnly('child-1'));

    expect(store.selectedKey).toBe(null);
    expect(store.selectedNode).toBe(null);
    expect(store.selectionClearedReason).toBe('hidden');
  });

  it('loadTree ends a pick whose folder is LIVE and absent, and says NOTHING - the silent half pin 2 wrote for the rows', () => {
    store.selectNodeKey('child-1');

    store.loadTree(activeWalkOnly('child-1'));

    expect(store.selectedKey).toBe(null);
    expect(store.selectionClearedReason).toBe('');
  });

  it('the tab shape, walked: pick a marked folder, hide it, bring it back - it comes back UNselected', () => {
    store.loadTree(tickedRecords());
    store.selectNodeKey('child-marked');

    expect(store.selectedKey).toBe('child-marked');

    store.loadTree(records()); // the tick goes off: the row leaves the model
    expect(store.selectedKey).toBe(null);
    expect(store.selectionClearedReason).toBe('hidden');

    // ...and the finding: the very same key re-appearing must not arrive pre-picked. The KEY is gone, so the pick that
    // would have resurrected is not there to resurrect, and the notice retires because the folder is back on show.
    store.loadTree(tickedRecords());
    expect(store.selectedKey).toBe(null);
    expect(store.selectedNode).toBe(null);
    expect(store.selectionClearedReason).toBe('');
  });

  it('loadTree KEEPS a marked pick the new model holds - the ruling of 2026-10-27 the Restore entry reads', () => {
    store.loadTree(tickedRecords());
    store.selectNodeKey('child-marked');

    store.loadTree(tickedRecords());

    expect(store.selectedKey).toBe('child-marked');
    expect(store.selectedNode?.data.active).toBe(false);
    expect(store.selectionClearedReason).toBe('');
  });

  it('removeNode of the picked folder names marked; a folder leaving BESIDE the pick says nothing', () => {
    store.selectNodeKey('child-1');

    store.removeNode('root-2');
    expect(store.selectedKey).toBe('child-1');
    expect(store.selectionClearedReason).toBe('');

    store.removeNode('child-1');
    expect(store.selectedKey).toBe(null);
    expect(store.selectionClearedReason).toBe('marked');
  });

  it('loadTree drops a MOVE TARGET the new model does not hold, and one it holds MARKED - the rot named at D-1', () => {
    store.selectMoveTarget('child-1');
    store.loadTree(activeWalkOnly('child-1'));
    expect(store.moveTargetKey).toBe(null);
    expect(store.moveTargetNode).toBe(null);

    store.selectMoveTarget('child-marked');
    store.loadTree(tickedRecords());
    expect(store.moveTargetKey).toBe(null);
  });

  it('a tree pick made or un-made retires the notice; a MOVE-target pick retires nothing, because it is another pick', () => {
    store.loadTree(tickedRecords());
    store.selectNodeKey('child-marked');
    store.loadTree(records()); // the folders tick goes off: the marked folder is not in the active walk at all
    expect(store.selectionClearedReason).toBe('hidden');

    store.selectNodeKey('root-2');
    expect(store.selectionClearedReason).toBe('');

    store.loadTree(tickedRecords());
    store.selectNodeKey('child-marked');
    store.loadTree(records());
    expect(store.selectionClearedReason).toBe('hidden');

    // A different pick, on the same store: the notice answers "why does this tree hold no folder", and it still holds
    // none for the same reason - the Move target neither explains it nor retires it.
    store.selectMoveTarget('root-1');
    expect(store.selectionClearedReason).toBe('hidden');

    // An un-pick the user asked for names no row and announces nothing of its own (`clearSelected`'s shape, pin 2).
    store.selectNodeKey(null);
    expect(store.selectionClearedReason).toBe('');
  });

  it('ONE line of this store writes the name, so no second owner can wipe it (decision D26 rule 2)', () => {
    // Measured off this store's own source on 2026-11-02, not counted from the design: three call sites - the two
    // writes that can end a pick (`loadTree`, `removeNode`) and the one that makes or un-makes it (`selectNodeKey`) -
    // and one assignment. `markNodeInactive` and `selectMoveTarget` are deliberately NOT among them: they answer the
    // MOVE target, and the notice answers the tree's own pick.
    expect(count(treeStoreSource, 'this.selectionClearedReason =')).toBe(1);
    expect(count(treeStoreSource, 'this.setSelectionClearedReason(')).toBe(3);
  });
});

/* ------------------------------------------------------------------ *
 * expandedKeys / revealNode — the other half of D-10 that a store CAN prove
 * ------------------------------------------------------------------ */

describe('expandedKeys + revealNode (D-10, added by P4.4b)', () => {
  it('starts open at nothing, and stays an array: QTree builds a Set out of this prop (QTree.js:253-255)', () => {
    const { expandedKeys } = storeToRefs(store);

    expect(store.expandedKeys).toEqual([]);
    expect(expandedKeys.value).toEqual([]);
  });

  it('setExpandedKeys replaces the list with what QTree computed, and null is not a legal `expanded`', () => {
    store.setExpandedKeys(['root-1', 'root-2']);
    expect(store.expandedKeys).toEqual(['root-1', 'root-2']);

    store.setExpandedKeys([]);
    expect(store.expandedKeys).toEqual([]);

    store.setExpandedKeys(null);
    expect(store.expandedKeys).toEqual([]);
  });

  it('revealNode opens the ANCESTORS only — a reveal must not silently open the picked node’s own subtree', () => {
    store.revealNode('grandchild-1');

    expect(store.expandedKeys).toEqual(['root-1', 'child-1']);
    expect(store.expandedKeys).not.toContain('grandchild-1');
  });

  it('revealNode merges, so what the user opened by hand survives', () => {
    store.setExpandedKeys(['root-2']);
    store.revealNode('child-1');

    expect(store.expandedKeys).toEqual(['root-2', 'root-1']);

    store.revealNode('grandchild-1');

    expect(store.expandedKeys).toEqual(['root-2', 'root-1', 'child-1']);
  });

  it('revealing the same node twice changes nothing (no duplicate keys, no growth)', () => {
    store.revealNode('grandchild-1');
    const once = [...store.expandedKeys];

    store.revealNode('grandchild-1');

    expect(store.expandedKeys).toEqual(once);
  });

  it('a root, an unknown key and the empty key reveal nothing', () => {
    store.revealNode('root-1');
    store.revealNode('nope');
    store.revealNode('');

    expect(store.expandedKeys).toEqual([]);
  });

  it('loadTree keeps the open keys (Node → Refresh never closed what the user had open)', () => {
    store.revealNode('grandchild-1');
    store.loadTree(records());

    expect(store.expandedKeys).toEqual(['root-1', 'child-1']);
  });

  it('removeNode drops the deleted key from the open list and leaves the rest alone', () => {
    store.setExpandedKeys(['root-1', 'child-1']);
    store.removeNode('child-1');

    expect(store.expandedKeys).toEqual(['root-1']);
  });

  it('assigning the ref writes through (Browse.vue does exactly this on @update:expandedKeys)', () => {
    const { expandedKeys } = storeToRefs(store);

    expandedKeys.value = ['root-1'];

    expect(store.expandedKeys).toEqual(['root-1']);

    store.revealNode('grandchild-1');

    expect(expandedKeys.value).toEqual(['root-1', 'child-1']);
  });
});

/* ------------------------------------------------------------------ *
 * D-10's wiring: the binding is TWO-WAY, in both layouts, and Browse is the half that remembers
 * ------------------------------------------------------------------ */

describe('the expansion binding is two-way (a one-way :expanded freezes the arrows)', () => {
  /* Why the emit matters as much as the prop: `localSetExpanded` (QTree.js:1046-1086) computes the new list,
     then `if (shouldEmit) emit('update:expanded', target) else innerExpanded.value = target` where
     `shouldEmit = props.expanded !== void 0`. Passing `:expanded` therefore REMOVES QTree's own memory: the
     click emits, and if nobody stores it the arrows do nothing at all. The store is the memory. */
  for (const [name, source] of [
    ['DesktopLayout', () => desktopLayoutSource],
    ['MobileLayout', () => mobileLayoutSource],
  ] as const) {
    it(`${name} binds both halves`, () => {
      const layoutSource = source();

      // The layout's own half, unchanged by the move: the panel pair it binds, and the store-shaped pair it emits.
      expect(layoutSource).toContain(':expanded-keys="expandedKeys"');
      expect(layoutSource).toContain('@update:expanded="onTreeExpanded"');
      expect(layoutSource).toContain("emit('update:expandedKeys', [...expanded])");
      expect(layoutSource).toContain('type: Array as PropType<string[]>');
      expect(layoutSource).toContain("'update:expandedKeys'");
      // an array prop needs a factory default, or Vue warns on every render and the tree starts undefined
      expect(layoutSource).toContain('default: () => []');
      // ...and each layout renders the ONE panel that carries the QTree half of the pair
      expect(count(layoutSource, '<TreePanel'), `${name} renders TreePanel once`).toBe(1);
      expect(count(treePanelSource, ':expanded="expandedKeys"'), 'the panel prop').toBe(1);
      expect(count(treePanelSource, '@update:expanded="onTreeExpanded"'), 'the panel binding').toBe(1);
      expect(count(treePanelSource, "emit('update:expanded', [...expanded])"), 'the panel emit').toBe(1);
      expect(count(treePanelSource, 'type: Array as PropType<string[]>'), 'the panel prop type').toBe(1);
      expect(count(treePanelSource, 'default: () => []'), 'the panel factory default').toBe(1);
      // 2026-10-26, your word: the sidebar draws NO rule between the two panels. Quasar hides those borders only by
      // position (QExpansionItem.sass 66-73) and draws the one between the panels from the item BEFORE it, so both
      // items had to stop asking for one - a pin on one file alone would let the line come back on the other.
      expect(count(templateMarkup(treePanelSource), 'expand-separator'), 'the tree panel asks for no separator').toBe(
        0,
      );
      expect(count(templateMarkup(layoutSource), 'expand-separator'), `${name} asks for no separator`).toBe(0);
    });
  }

  it('Browse.vue passes the store list to BOTH layouts and stores what either one emits', () => {
    expect([...browseSource.matchAll(/:expanded-keys="expandedKeys"/g)]).toHaveLength(2);
    expect([...browseSource.matchAll(/@update:expandedKeys="expandedKeys = \$event"/g)]).toHaveLength(2);
    // Re-pointed by P4.collapse-2a (never softened): the reveal itself now sits in the composable that owns the
    // join. The view's half of D-10 is the binding pair only - it hands both layouts the store's array and
    // stores what either one emits, and the reveal happens when a key is selected, wherever that came from.
    expect(browseSource).not.toContain('treeStore.revealNode(key)');
    expect(browseWiringSource).toContain('treeStore.revealNode(key)');
  });

  it('and the tree inside the Move-note dialog is deliberately NOT bound: it keeps its own expansion state', () => {
    // D-10 is about the sidebar revealing a selection the user did not click. The dialog is a second QTree
    // instance over the same array; giving it the SAME expandedKeys would make a click in one tree move the
    // other, which is a behaviour change no defect asked for.
    expect(moveNoteDialogSource).not.toContain(':expanded=');
    expect(moveNoteDialogSource).not.toContain('update:expanded');
  });
});

/* ------------------------------------------------------------------ *
 * D-1, at the level a unit test can see: one array, two views
 * ------------------------------------------------------------------ */

describe('D-1: the Move-note dialog renders the sidebar tree, not a copy of it', () => {
  /* Both files name the deleted props in their comments (the P4 record says what moved), so these
     assertions are written on BINDING text and on the props/emits lists, never on a bare old prop name —
     gotcha G36: an acceptance grep must not match the comment written to explain it, and that applies to a
     test assertion just as much as to a shell grep. */
  it('the dialog props are exactly the three it now has', () => {
    const propNames = [...moveNoteDialogSource.matchAll(/^ {4}([A-Za-z]+): \{$/gm)].map((match) => match[1]);

    expect(propNames).toEqual(['modelValue', 'treeData', 'moveTargetKey']);
  });

  it('its emits list no longer carries the collection-shaped model', () => {
    expect(moveNoteDialogSource).toContain("emits: ['update:modelValue', 'confirm', 'cancel', 'selected']");
    expect(moveNoteDialogSource).not.toContain('update:moveNoteSelectedKeys');
    expect(moveNoteDialogSource).not.toContain('PropType<any>');
  });

  it('its tree is the sidebar array and its selection is one key', () => {
    expect(moveNoteDialogSource).toContain(':nodes="treeData"');
    expect(moveNoteDialogSource).toContain(':selected="moveTargetKey"');
    expect(moveNoteDialogSource).toContain('type: Array as PropType<AppTreeNode[]>');
    expect(moveNoteDialogSource).toContain('type: String as PropType<string | null>');
  });

  it('Browse.vue hands the dialog the very ref the two layouts render - six renderers, one array, no copy (re-pointed by D3 both halves)', () => {
    /* RE-POINTED by `P4.collapse-2d`, not deleted and not softened. One name, one array, THREE renderers at that stop
       (D-1 stays closed) - but only TWO of them were still `BrowseView.vue`'s own markup: the Move dialog's binding moved
       to src/components/BrowseNoteDialogs.vue, where the ONE prop that component is fed re-spells it
       `model.treeData` (D25 shape B + the D-17 ruling). Counted on `<template>` slices: both component headers name
       the array they were handed (G50). */
    const bindings = [...templateBlock(browseSource).matchAll(/:tree-data="treeData"/g)];

    expect(bindings).toHaveLength(2);
    /* RE-POINTED 2026-11-02 by D3 (docs/P5.1-PLAN.md section 29's queue, your word "YES"): 1 -> 2 in the NOTE dialog
       component. The New note dialog renders a folder picker now, and it renders THE VERY SAME REF the note move's picker
       renders - `model.treeData`, one array, `treeStore.roots` (D-1).
       RE-POINTED THE SAME DAY BY D3'S SECOND HALF, which is why the title now says SIX and not FOUR: 17 -> 19 members in
       the NODE group, and its `:tree-data` read twice too. SIX renderers now read the ONE array - the two layouts' trees,
       the note move's picker, the new note's picker, the folder move's picker and the new node's picker - and NO copy of it
       is built anywhere, which is the whole point of a pick made inside a dialog being the pick the create is filed under.
       `BrowseDialogs.test.ts` pins the same fact as 18 / 20 / 20 `model.` reads against 17 / 19 / 20 members. */
    expect(count(templateBlock(browseNoteDialogsSource), ':tree-data="model.treeData"')).toBe(2);
    expect(count(templateBlock(browseNodeDialogsSource), ':tree-data="model.treeData"')).toBe(2);
    // the picked key crossed the same boundary in the same commit: it is the dialog component's binding now
    expect(count(browseSource, ':move-target-key="moveTargetKey"')).toBe(0);
    expect(count(templateBlock(browseNoteDialogsSource), ':move-target-key="model.moveTargetKey"')).toBe(1);
    expect(browseSource).not.toContain(':moveNoteTreeData');
    expect(browseSource).not.toContain('v-model:moveNoteSelectedKeys');
  });

  it('a delete from the store is therefore a delete in every view at once', () => {
    store.removeNode('child-1');

    const theArrayEveryViewReads = storeToRefs(store).roots.value;

    expect(theArrayEveryViewReads).toBe(store.roots);
    expect(theArrayEveryViewReads.map((node) => node.key)).toEqual(['root-1', 'root-2']);
    expect(childrenOfRoot1()).toEqual([]);
    expect(store.index['child-1']).toBeUndefined();
  });

  it('a rename reaches every view for the same reason', () => {
    store.renameNodeLabel('child-1', 'Renamed');

    const nested: AppTreeNode = childrenOfRoot1()[0]!;

    expect(nested.label).toBe('Renamed');
    expect(store.index['child-1']!.label).toBe('Renamed');
  });

  /* 2026-10-27 (docs/P5-PLAN.md item 22, the bullet written "MEASURED AND NOT FIXED"): one array means one kind of row
     on BOTH trees. The sidebar struck a soft deleted folder and badged it `Deleted`; this dialog printed the plain
     label, so the very same row looked LIVE where it could be picked and MARKED where it could only be looked at.
     Pinned as markup, in both files, because QTree has no row hook but its header slot
     (`getNodeMedia` + `h('div', node[props.labelKey])` when no slot is given, quasar QTree.js:1350-1355), and pinned
     as the SAME reader, so neither tree can invent its own words for the flag. */
  it('both trees mark a soft deleted folder: the same slot, the same words, the same flag', () => {
    for (const [name, source] of [
      ['the sidebar', treePanelSource],
      ['the Move dialog', moveNoteDialogSource],
    ] as [string, string][]) {
      expect(count(source, 'v-slot:default-header'), `${name}: one header slot, the only way to mark a row`).toBe(1);
      expect(count(source, "trashLabels';"), `${name}: one import of the shared words`).toBe(1);
      expect(count(source, 'folderStateLabel(node)'), `${name}: the one-line reader`).toBe(1);
      expect(count(source, 'folderLabel(scope.node.data)'), `${name}: strike + v-if + badge body`).toBe(3);
      expect(count(source, 'text-strike'), `${name}: struck, once`).toBe(1);
      expect(count(source, '<q-badge'), `${name}: badged, once`).toBe(1);
      expect(count(source, 'color="grey-7"'), `${name}: the badge colour the sidebar uses`).toBe(1);
      expect(count(source, '\n      folderLabel,'), `${name}: handed to the template`).toBe(1);
    }
    /* What the fix does NOT do: the dialog neither reads the flag itself nor refuses a marked target. Marking what is
       already offered is one half; your word of 2026-10-27 (ask 2, answer (a)) closes the other half - the marking is
       enough, a marked folder stays offered and pickable - and these two zeroes are that ruling pinned as markup. */
    expect(count(moveNoteDialogSource, '.active'), 'the dialog reasons about no flag of its own').toBe(0);
    expect(count(moveNoteDialogSource, 'disable'), 'no guard was added to the pick').toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * D-12 (closed by P4.4c): the Rename-node dialog is fed the label the model actually has
 * ------------------------------------------------------------------ */

describe('D-12: the Rename-node dialog preffills from the one tree model', () => {
  /* Found by the typed model, not by the walk: `AppTreeNode` has no top-level `name`, so the line this fix
     replaced could only ever feed the dialog an empty string. `treeOps.test.ts` pins WHY the type is the
     finding (a `QTreeNode` ends in `Record<string, any>`, which is what let it compile); this file pins what
     the view now does with it. */
  it('a tree node carries a label and a data.name, and has no top-level name to read', () => {
    const node = store.index['child-1']!;

    expect(node.label).toBe('Reports');
    expect(node.data.name).toBe('Reports');
    expect('name' in node).toBe(false);
    // The bracket spelling is the flag's own demand (`noPropertyAccessFromIndexSignature`, P4.9 Stage 8, cluster 16):
    // the cast target IS a `Record<string, unknown>`, so the only legal way to ask it for a key is to index it. That
    // is the honest shape of this assertion regardless - it asks the map whether it holds a "name" entry, of an
    // object the model says has none, and the answer it expects is still `undefined`.
    expect((node as unknown as Record<string, unknown>)['name']).toBeUndefined();
  });

  it('the handler has exactly one prefill assignment and it reads the label', () => {
    const assignments = [...nodeDialogsSource.matchAll(/^\s*renameNodeInput\.value = .*$/gm)].map((match) =>
      match[0].trim(),
    );

    // The text changed only because the `nodeSelected` alias died with Browse.vue's local refs (P4.4 put the
    // selection on the store, P4.5 moved the handler): the expression is still "the selected node's label".
    expect(assignments).toEqual(['renameNodeInput.value = node.label;']);
    // the defect was reading a top-level `name` off a tree node: no handler in this file does
    expect(nodeDialogsSource).not.toContain('node.name');
    // and the value still reaches the dialog through the title binding - RE-POINTED by `P4.collapse-2e`: the
    // binding is no longer the view's, the Rename-node markup sits in src/components/BrowseNodeDialogs.vue and
    // reads the one prop it is fed (`model.renameNodeInput`, D25 shape B + D-17). Counted on that file's
    // `<template>` slice because its own header QUOTES the old spelling it replaced, where a whole-file count
    // would read 2 (G50). The name is unchanged; only which file spells it moved.
    expect(count(browseSource, ':title="renameNodeInput"')).toBe(0);
    expect(count(templateBlock(browseNodeDialogsSource), ':title="model.renameNodeInput"')).toBe(1);
    expect(browseSource).not.toContain('nodeSelected.value.name');
  });

  it('the dialog half was already right, and this fix did not touch it: it prefills from the title prop, on open', () => {
    expect(renameNodeDialogSource).toContain('renameNodeInput.value = props.title ??');
    expect(renameNodeDialogSource).toContain('() => props.modelValue,');
  });

  it('so the value handed to it is the node name — and after a rename, the NEW node name', () => {
    store.selectNodeKey('grandchild-1');

    // the exact expression Browse.vue evaluates now, applied to the store's own selection getter
    const fedToTheDialog = (): string => store.selectedNode!.label;

    expect(fedToTheDialog()).toBe('Deep reports');

    expect(store.renameNodeLabel('grandchild-1', 'Deep reports v2')).toBe(true);

    expect(fedToTheDialog()).toBe('Deep reports v2');
    expect(store.index['grandchild-1']!.data.name).toBe('Deep reports v2');
    // the defect was an empty string every single time; a prefilled dialog is the whole point of the fix
    expect(fedToTheDialog()).not.toBe('');
  });

  it('the prefill sits inside the "a node is selected" guard, so it can never read a missing selection', () => {
    // sliced from the handler, so the pins are about THIS handler and not about a similar line elsewhere
    const handler = nodeDialogsSource.slice(nodeDialogsSource.indexOf('const handleRenameNode = () => {'));
    const guard = handler.indexOf('if (node !== null && node !== undefined)');
    const prefill = handler.indexOf('renameNodeInput.value = node.label;');
    const openDialog = handler.indexOf('renameNodeDialogVisible.value = true;', prefill);

    expect(guard).toBeGreaterThan(-1);
    expect(prefill).toBeGreaterThan(guard);
    expect(openDialog).toBeGreaterThan(prefill);

    store.selectNodeKey(null);
    expect(store.selectedNode).toBeNull();
  });
});
