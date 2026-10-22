import { useTreeStore } from '../../stores/treeStore';
import { useNewNodeDialog } from './useNewNodeDialog';
import { useNodeRenameAndDeleteDialogs } from './useNodeRenameAndDeleteDialogs';

/**
 * P4.5b (decision **D23**, docs/P4-PLAN.md §B) — this file is the COMPOSER: it still owns the deps `Browse.vue`
 * supplies and it is still the one name `Browse.vue` imports and destructures, so the split below it changes no
 * call site, no binding and no name (gotcha **G39**'s `TS18004`). What it no longer owns is dialog state:
 * `useNodeDialogs.ts` had grown to 262 lines, past the <= 250 budget for a non-test source file, and **D23**
 * answered with SPLIT — the same answer **D22** gave for `treeOps.ts` (executed as `P4.4d`, the shape this cut
 * copies). The three dialogs now live in two halves of this same folder, cut by the one thing only one of them
 * does:
 *
 *  - `./useNewNodeDialog.ts` — New node, the only node dialog that builds a `NoteNode` (so the only half that
 *    imports the model);
 *  - `./useNodeRenameAndDeleteDialogs.ts` — Rename node + Delete node, the dialogs that act on a node the tree
 *    already has, by the handle it already carries (`data.id`, `key`), importing no model at all.
 *
 * Both halves keep `P4.5`'s bodies verbatim, with their inline comments; the tests moved with them
 * (`useNewNodeDialog.test.ts`, `useNodeRenameAndDeleteDialogs.test.ts`), unchanged. What follows is `P4.5`'s own
 * header, verbatim, describing the move those halves carry out — including the reason the node half is a second
 * composable at all, and the `G38` note about the helpers `P4.4` deleted while it owned this area.
 *
 * P4.5 — the three NODE dialogs and their confirm/cancel handlers, out of `Browse.vue`
 * (`docs/P4-PLAN.md` §E.1, `P4.5` row: "the 8 dialogs + their confirm handlers … → the two feature folders",
 * + store actions). The plan's glob for that new home is quoted in `Browse.vue`'s import comment instead of in
 * this block comment: an asterisk-slash run inside a block comment closes it, which is a parse error in a file
 * that reads fine at a glance.
 *
 * | dialog | open | confirm | cancel |
 * |---|---|---|---|
 * | New node | `handleNewNode` | `confirmNewNode` | `cancelNewNode` |
 * | Rename node | `handleRenameNode` | `confirmNodeRename` | `cancelNodeRename` |
 * | Delete node | `handleDeleteNode` | `confirmDeleteNode` | `cancelDeleteNode` |
 *
 * Nothing here reaches into the editor: a node dialog only ever asks `treeStore` for the selected node and
 * `NodeService` for the write, so this file has exactly two deps and no `NoteEditorPort`. That is the whole
 * reason the note half and the node half are two composables and not one — the note dialogs are the ones
 * that reach past their own dialog into the live editor.
 *
 * The bodies moved as they were (same `alert()` copy, same `console` lines, same order of `treeStore` calls,
 * same `finally` that closes the dialog). The one cosmetic change is that the two lines
 * `networkErrorDialogMessage.value = …` + `showNetworkErrorDialog()` — and, in `confirmDeleteNode`, the pair
 * `networkErrorDialogMessage.value = …` + `networkErrorDialogVisible.value = true` — are now the single
 * `showNetworkError(message)` call `Browse.vue` supplies: setting the message and opening the dialog is what
 * that helper always did.
 *
 * **`confirmNewNode`'s empty-name path still leaves the dialog open** (`alert` + `return`, before the
 * `try`/`finally` that closes it) while `confirmNodeRename`'s does too. That is the shipped behaviour of
 * both handlers, reproduced on purpose, not an oversight of the move.
 *
 * Historical note that moved here with the code it describes (`P4.4` deleted these while it owned this area;
 * the grep was the evidence — gotcha **G38**'s rule):
 *  - `rebuildNodeMap` was already a commented-out helper referencing `nodeMap`;
 *  - `computeBreadcrumb()` / `breadcrumbItems` had no consumer: grepping `breadcrumb` in `Browse.vue` found
 *    the definition and the `return { … }` entry only, never the template — a PrimeVue-era breadcrumb model
 *    Quasar never rendered, and the last reader of `nodeMap`'s `parentId` walk.
 * Deleting them is also what made the `any` on their labels disappear.
 */

export interface NodeDialogDeps {
  /** The one tree (`P4.4`): `selectedNode` is what every node handler acts on, `insertNode` /
   *  `renameNodeLabel` / `removeNode` are the writes, and the Move-note dialog reads the same array — which
   *  is what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

/**
 * The composer. `Browse.vue` calls this once and destructures 14 names from it; those names now come from two
 * halves, and `useNodeDialogs.test.ts` pins that every name `Browse.vue` destructures really is a key of what
 * this returns. `NodeDialogDeps` is the whole of what both halves need — the tree and the error dialog, nothing
 * else — which is why each half can take the same `deps` object unchanged.
 */
export function useNodeDialogs(deps: NodeDialogDeps) {
  const newNodeHalf = useNewNodeDialog(deps);
  const selectedHalf = useNodeRenameAndDeleteDialogs(deps);

  return {
    ...newNodeHalf,
    ...selectedHalf,
  };
}
