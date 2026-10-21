import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import { useNodeDialogs, type NodeDialogDeps } from './useNodeDialogs';
import { useTreeStore } from '../../stores/treeStore';
// Vite `?raw` (the `src/api/client.test.ts` pattern): the shape of the composable — what it owns, what it is
// handed — is a source-text claim. P4.5b moved that shape into three files, so each claim is read out of all
// three and the union is checked against the set `P4.5` recorded.
import nodeDialogsSource from './useNodeDialogs?raw';
import newNodeHalfSource from './useNewNodeDialog?raw';
import selectedHalfSource from './useNodeRenameAndDeleteDialogs?raw';
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
// P4.collapse-2b: the network-error dialog's state moved to the model facade, so the pin below that used to read
// it out of the view reads it out of the file that owns it now. The claim is unchanged, only its source.
import browseModelSource from '../browse/useBrowseModel?raw';
// Re-pointed by P4.collapse-2f (docs/P4-PLAN.md sec E.1): the network-error dialog's MARKUP left BrowseView.vue for
// src/components/BrowseOtherDialogs.vue, so the dialog import this pin read out of the view is read out of that
// component now - a sibling in src/components/, which is why the path is `./`. The file that OWNS the dialog and the
// opener both halves are handed are unchanged.
import otherDialogsSource from '../../components/BrowseOtherDialogs.vue?raw';

/*
 * P4.5b — what this file pins now that the node dialogs live in two halves.
 *
 * `P4.5` created `useNodeDialogs.ts` as a SECOND composable on purpose (a node dialog never reaches into the
 * live editor, so it needs no editor port and no guard) and pinned that shape from source text. `D23` (docs/
 * P4-PLAN.md §B) answered the file's line budget — 262 lines, past the D20 <= 250 non-test budget — with
 * SPLIT, so the three dialogs now sit in `./useNewNodeDialog.ts` (New node, the only one that builds a
 * `NoteNode`) and `./useNodeRenameAndDeleteDialogs.ts` (Rename + Delete, the two that act on a node the tree
 * already has), and `P4.5`'s `describe` blocks moved with them verbatim into `useNewNodeDialog.test.ts` and
 * `useNodeRenameAndDeleteDialogs.test.ts`. Nothing was renamed, softened or dropped: the same 20 node-dialog
 * tests run against the same real `treeStore`, only driven through the half that owns the handler.
 *
 * What stays here is the proof the split kept the shape: the refs, the deps, the absence of any editor port,
 * the axios/client rule over THREE feature files instead of one, and a new pin — a composer that merges two
 * halves is exactly where a name can vanish, and `Browse.vue` destructuring a name that is gone is
 * `TS18004` (gotcha **G39**). It is pinned against `Browse.vue`'s own destructure block, not against a wish.
 * The five source-text `it` titles are kept exactly as `P4.5` wrote them; only what their bodies read changed,
 * and each body gained the assertions the split needs (the composer declares none of the refs and makes no
 * request; each half's deps are exactly the two; each half calls only the service its own handlers make).
 *
 * The rung (gotcha **G46**): these are source-text claims, so the source text is the evidence. The behavioural
 * claims — including the **D-12** prefill, composed through the real model and the real expression — are pinned
 * in `./useNodeRenameAndDeleteDialogs.test.ts`, with `P4.4`'s browser check standing behind them.
 */

/* ------------------------------------------------------------------ *
 * The request, stubbed (never axios — gotcha G36).
 * ------------------------------------------------------------------ */

const nodeServiceMock = vi.hoisted(() => ({
  createNode: vi.fn(),
  renameNode: vi.fn(),
  deleteNode: vi.fn(),
}));

vi.mock('../../api/endpoints/nodeService', () => ({ NodeService: nodeServiceMock }));

/* ------------------------------------------------------------------ *
 * Helpers for source-text claims.
 * ------------------------------------------------------------------ */

/** Built from pieces (G36): the Stage-6 axios gate greps `src` for the axios import and must find it in
 *  `src/api/**` only. An assertion spelling the literal out would match its own test file. */
const AXIOS_FROM = ['from', "'axios'"].join(' ');
const NODE_SERVICE_IMPORT = ['import { NodeService }', " from '../../api/endpoints/nodeService';"].join('');

/** The names `Browse.vue` lists in the `const { … } = useNodeDialogs({ … })` it still writes — read out of the
 *  consumer, because that is the side a dropped name would break. */
const destructuresFrom = (source: string, composableCall: string) => {
  const closing = source.indexOf(`} = ${composableCall}({`);
  const opening = source.lastIndexOf('const {', closing);

  if (closing < 0 || opening < 0) {
    throw new Error(`no \`const { … } = ${composableCall}({ … })\` block in the source`);
  }

  return source
    .slice(opening + 'const {'.length, closing)
    .split('\n')
    .map((line) => line.trim().replace(/,$/, ''))
    .filter((line) => line.length > 0);
};

const propsOf = (source: string, marker: string) => {
  const start = source.indexOf(marker);
  const block = source.slice(start, source.indexOf('\n}', start));

  return [...block.matchAll(/^ {2}(\w+):/gm)].map((match) => match[1]);
};

const refsDeclaredIn = (source: string) => ({
  visible: [...source.matchAll(/^ *const (\w+DialogVisible) = ref\(false\);$/gm)].map((match) => match[1]),
  inputs: [...source.matchAll(/^ *const (\w+Input) = ref\(''\);$/gm)].map((match) => match[1]),
});

const nodeServiceCallsIn = (source: string) =>
  ['NodeService.createNode(', 'NodeService.renameNode(', 'NodeService.deleteNode(']
    .filter((call) => source.includes(call))
    .map((call) => call.replace('NodeService.', '').replace('(', ''));

const namesExportedBy = (source: string) => [...source.matchAll(/^ {4}(\w+),$/gm)].map((match) => match[1]!);

const makeComposerHarness = () => {
  const treeStore = useTreeStore();

  const deps: NodeDialogDeps = {
    treeStore,
    showNetworkError: () => {},
  };

  return { deps, dialogs: useNodeDialogs(deps) };
};

beforeEach(() => {
  setActivePinia(createPinia());
});

/* ------------------------------------------------------------------ *
 * The shape of the node area, pinned from source text
 * ------------------------------------------------------------------ */

describe('the node half is the half that never touches the editor (why it is a second composable)', () => {
  it('it declares its three dialogs and its two inputs, and nothing else', () => {
    const composer = refsDeclaredIn(nodeDialogsSource);
    const newHalf = refsDeclaredIn(newNodeHalfSource);
    const selectedHalf = refsDeclaredIn(selectedHalfSource);

    expect(composer).toEqual({ visible: [], inputs: [] });
    expect(newHalf).toEqual({ visible: ['newNodeDialogVisible'], inputs: ['newNodeInput'] });
    expect(selectedHalf.visible).toEqual(['renameNodeDialogVisible', 'deleteNodeDialogVisible']);
    expect(selectedHalf.inputs).toEqual(['renameNodeInput']);

    // The union is still exactly what `P4.5` recorded: three dialogs, two inputs, nothing else.
    expect([...newHalf.visible, ...selectedHalf.visible].sort()).toEqual([
      'deleteNodeDialogVisible',
      'newNodeDialogVisible',
      'renameNodeDialogVisible',
    ]);
    expect([...newHalf.inputs, ...selectedHalf.inputs].sort()).toEqual(['newNodeInput', 'renameNodeInput']);
  });

  it('its deps are EXACTLY the tree and the error dialog — no editor port, no guard', () => {
    const exactlyTreeAndError = ['treeStore', 'showNetworkError'];

    expect(propsOf(nodeDialogsSource, 'export interface NodeDialogDeps {')).toEqual(exactlyTreeAndError);
    expect(propsOf(newNodeHalfSource, 'export interface NewNodeDialogDeps {')).toEqual(exactlyTreeAndError);
    expect(propsOf(selectedHalfSource, 'export interface NodeRenameAndDeleteDeps {')).toEqual(exactlyTreeAndError);

    // …and no node half reaches past its own dialog into the live editor, which is the whole reason the node
    // dialogs are a second composable and not part of the note one.
    for (const [name, source] of [
      ['./useNewNodeDialog.ts', newNodeHalfSource],
      ['./useNodeRenameAndDeleteDialogs.ts', selectedHalfSource],
    ] as const) {
      expect(source, name).not.toContain('../note/noteEditorPort');
      expect(source, name).not.toContain('useUnsavedChangesGuard');
    }
  });

  it('Browse.vue supplies the network-error opener to BOTH halves; since P4.collapse-2b the model facade owns it', () => {
    expect([...browseSource.matchAll(/showNetworkError: showNetworkErrorDialog/g)]).toHaveLength(2);
    // The declaration left the view for src/features/browse/useBrowseModel.ts; the name the view hands to both
    // halves is the one it destructures from the model call. Re-pointed, not dropped: the claim is the same.
    expect(browseSource).not.toContain('const showNetworkErrorDialog = (msg?: string) => {');
    expect(browseSource).toContain('showNetworkErrorDialog,');
    expect(browseModelSource).toContain('const showNetworkErrorDialog = (msg?: string) => {');
    /* the dialog itself is not one of the seven that moved - and since `P4.collapse-2f` the view imports NO dialog
       component at all: NetworkErrorDialog is imported by the one component that renders it. Re-pointed, not
       dropped: the owner is still src/components/NetworkErrorDialog.vue, only which file imports it changed (the
       same import-side effect `P4.collapse-2c` recorded for MenuList / SearchBar). */
    expect(browseSource).not.toContain("import NetworkErrorDialog from '../components/NetworkErrorDialog.vue';");
    expect(browseSource).not.toContain("import NetworkErrorDialog from './NetworkErrorDialog.vue';");
    expect(otherDialogsSource).toContain("import NetworkErrorDialog from './NetworkErrorDialog.vue';");
  });

  it('the requests are NodeService calls; this file imports neither axios nor the client', () => {
    for (const [name, source] of [
      ['useNodeDialogs.ts', nodeDialogsSource],
      ['./useNewNodeDialog.ts', newNodeHalfSource],
      ['./useNodeRenameAndDeleteDialogs.ts', selectedHalfSource],
    ] as const) {
      expect(source, name).not.toContain('../api/client');
      expect(source, name).not.toContain(AXIOS_FROM);
    }

    // The composer holds no request: it only merges. Each half calls exactly the service its handlers make.
    expect(nodeDialogsSource).not.toContain(NODE_SERVICE_IMPORT);
    expect(newNodeHalfSource).toContain(NODE_SERVICE_IMPORT);
    expect(selectedHalfSource).toContain(NODE_SERVICE_IMPORT);

    expect(nodeServiceCallsIn(newNodeHalfSource)).toEqual(['createNode']);
    expect(nodeServiceCallsIn(selectedHalfSource)).toEqual(['renameNode', 'deleteNode']);
    expect(nodeServiceCallsIn(nodeDialogsSource)).toEqual([]);
  });

  it('and Browse.vue no longer declares any of the three node dialog refs', () => {
    for (const name of [
      'newNodeDialogVisible',
      'newNodeInput',
      'deleteNodeDialogVisible',
      'renameNodeDialogVisible',
      'renameNodeInput',
    ]) {
      expect(browseSource, name).not.toContain(`const ${name} = ref(`);
    }
  });
});

/* ------------------------------------------------------------------ *
 * The composer survives the cut (G39 / TS18004)
 * ------------------------------------------------------------------ */

describe('the composer still hands Browse.vue every name it destructures', () => {
  it('Browse.vue destructures 14 names from useNodeDialogs, and the composer answers all 14', () => {
    const names = destructuresFrom(browseSource, 'useNodeDialogs');
    const { dialogs } = makeComposerHarness();

    expect(names).toHaveLength(14);
    expect(names).toEqual([
      'newNodeDialogVisible',
      'newNodeInput',
      'handleNewNode',
      'confirmNewNode',
      'cancelNewNode',
      'renameNodeDialogVisible',
      'renameNodeInput',
      'handleRenameNode',
      'confirmNodeRename',
      'cancelNodeRename',
      'deleteNodeDialogVisible',
      'handleDeleteNode',
      'confirmDeleteNode',
      'cancelDeleteNode',
    ]);

    for (const name of names) {
      expect(dialogs, name).toHaveProperty(name);
    }

    // Nothing extra either: the merge adds no name `Browse.vue` did not already ask for.
    expect(Object.keys(dialogs).sort()).toEqual([...names].sort());
  });

  it('the two halves between them export exactly the 14 names the composer merges', () => {
    expect([...namesExportedBy(newNodeHalfSource), ...namesExportedBy(selectedHalfSource)].sort()).toEqual(
      Object.keys(makeComposerHarness().dialogs).sort(),
    );
  });
});
