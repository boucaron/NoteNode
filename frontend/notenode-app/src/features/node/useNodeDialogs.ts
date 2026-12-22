import { useTreeStore } from '../../stores/treeStore';
import { useNewNodeDialog } from './useNewNodeDialog';
import { useNodeRenameAndDeleteDialogs } from './useNodeRenameAndDeleteDialogs';

/**
 * Composer for the three node dialogs. Split out of this file by **D23** (P4.5b, docs/P4-PLAN.md §B) when it grew
 * to 262 lines, past the <= 250 budget for a non-test source file; the split copies **D22**'s answer for
 * `treeOps.ts` (P4.4d). The caller keeps the same import name and destructured surface, so the split changes no
 * call site. `useNodeDialogs.test.ts` pins that every name the caller destructures is a key of what this returns.
 *
 * The cut is by the one thing only one half does:
 *  - `./useNewNodeDialog.ts` — New node, the only dialog that builds a `NoteNode`, the only half that imports the
 *    model;
 *  - `./useNodeRenameAndDeleteDialogs.ts` — Rename + Delete, acting on a node the tree already has by the handle
 *    it carries (`data.id`, `key`), importing no model at all.
 *
 * Why two composables and not one: nothing here reaches into the editor — a node dialog only asks `treeStore` for
 * the selected node and the service for the write — while the note dialogs reach past their own dialog into the
 * live editor. This file holds no `NoteEditorPort`.
 *
 * Pinned behaviour: `confirmNewNode` and `confirmNodeRename` leave the dialog open on the empty-name path (alert +
 * return, before the try/finally that closes it) — the shipped behaviour of both handlers, reproduced on purpose.
 */

export interface NodeDialogDeps {
  /** The one tree (P4.4): `selectedNode` is what every node handler acts on, `insertNode` / `renameNodeLabel` /
   *  `removeNode` are the writes, and the Move-note dialog reads the same array — what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by `Browse.vue`, via its `showNetworkErrorDialog(message)` helper. */
  showNetworkError: (message: string) => void;
}

/** The composer: both halves take the same `deps` object, because `NodeDialogDeps` — the tree and the error
 *  dialog — is the whole of what they need. */
export function useNodeDialogs(deps: NodeDialogDeps) {
  const newNodeHalf = useNewNodeDialog(deps);
  const selectedHalf = useNodeRenameAndDeleteDialogs(deps);

  return {
    ...newNodeHalf,
    ...selectedHalf,
  };
}
