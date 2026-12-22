import { ref } from 'vue';

import { NodeService } from '../../api/endpoints/nodeService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import { isLastRootNode } from '../tree/rootRules';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import { useReReadAfterMarking } from '../trash/useReReadAfterMarking';
import { msg } from '../../i18n/messages';

/**
 * Rename node + Delete node: the two node dialogs that act on a node the tree ALREADY has. Each reads
 * `treeStore.selectedNode` and addresses it by the handle it already carries — `data.id` for the rename,
 * `key` for the delete — and neither one builds a `NoteNode`, which is why this file imports no model.
 * `./useNodeDialogs.ts` stays the one entry point `Browse.vue` calls; the split partner
 * `./useNewNodeDialog.ts` holds the New node dialog, the only node half that builds a node.
 *
 * P4.5b (D23, docs/P4-PLAN.md §B): split when `useNodeDialogs.ts` reached 262 lines, past the <= 250
 * budget for non-test source files; the bodies moved unchanged and their tests moved with them
 * (`useNodeRenameAndDeleteDialogs.test.ts`). The D-12 prefill travels with
 * `handleRenameNode` — `treeStore.test.ts` pins that line, and why a tree node has a `label`
 * and never a top-level `name` is written beside the line itself.
 *
 * Quirks pinned here, not fixed (P4 is behaviour-preserving, docs/P4-PLAN.md §C): `confirmNodeRename('')`
 * alerts and returns BEFORE the `finally` that closes it, so its dialog stays OPEN; so does
 * `confirmDeleteNode` with nothing selected, which also sends nothing.
 *
 * P5.14 (D-30, the protected root, ruling logs/p5_f112_answer_d30_ruling.txt): `handleDeleteNode` used to
 * open its dialog whatever was selected. It still opens on an empty selection — that half is untouched and
 * still pinned — but no longer opens for THE LAST ROOT: the tree cannot be left without a root, because a
 * note needs a node to hang under (the backend's own guard is the authority, backend commit 606e77e, and
 * its 409 a user would otherwise see as the generic network-error dialog). The check is one call to
 * `../tree/rootRules.ts`, which spells the rule off the tree model and not off a uuid.
 *
 * 2026-10-27 (the owner: "if 'Show deleted' is selected and you delete a note or a node, it is not shown
 * while it should be shown"). `confirmDeleteNode` answered every delete with `treeStore.removeNode(key)`,
 * right only for a tree built out of the active walk alone. While `TreePanel.vue`'s tick is on the folder
 * IS in the model (`folderRecords()` in `../trash/useTrashPanel.ts` hands the tree both walks), so removing
 * it hid a row the tick had just asked for and stranded every live folder under it. The handler now reads
 * the tick from its one owner, `src/stores/trashStore.ts`, and picks between the model answers the stores
 * own: `treeStore.markNodeInactive(key)` patches the flag the backend wrote and keeps the row; the shipped
 * `treeStore.removeNode(key)` splices it out. Neither is a second request and neither re-derives a flag:
 * the marking is the ONE field `NoteNodeService.deleteNodeById` changes, and `../trash/trashLabels.ts`
 * prints what the store holds. Reading the tick in place is what keeps this half's deps at exactly
 * `treeStore` + the error dialog.
 */

export interface NodeRenameAndDeleteDeps {
  /** The one tree (`P4.4`): `selectedNode` is what both handlers act on, `renameNodeLabel` /
   *  `removeNode` / `markNodeInactive` are the writes, and the Move-note dialog reads the same array — which
   *  is what closed **D-1**. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by `Browse.vue`: `networkErrorDialogMessage` +
   *  `networkErrorDialogVisible`, via `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
}

export function useNodeRenameAndDeleteDialogs(deps: NodeRenameAndDeleteDeps) {
  const { treeStore, showNetworkError } = deps;

  /* THE TREE PANEL'S SHOW-DELETED TICK, read from its one owner at the moment the delete lands rather than
     handed in as a dep (D26 rule 2: this file already reads the store that owns the tree; `useTrashPanel.ts`
     and `../ui/useMenu.ts` reach a store from inside a composable the same way). `useNodeDialogs.test.ts`
     pins that this half's deps stay exactly `treeStore` + `showNetworkError`. */
  const trash = useTrashStore();

  /* THE RE-READ A MARKING DELETE OWES (docs/P5-PLAN.md section 2 item 27 — the owner chose the read over
     adopting a counter here: "b is the maintanable way to do it"). The folder this handler keeps on screen
     is one the delete RAISED the counter of: the backend's own statement reads
     `SET active = FALSE, revision = :next`, and `../trash/useTrashPanel.ts` reads a restore's claim off
     this very row (`treeStore.index[key]?.data?.revision`), so a delete-then-restore in one window named
     the number from BEFORE its own delete and took a 409 from its own write. What ships is the re-read,
     through the reads `useTrashPanel.ts` already owns. One call, no new dep, nothing adopted. */
  const reRead = useReReadAfterMarking({ showNetworkError });

  const renameNodeDialogVisible = ref(false);
  const renameNodeInput = ref('');

  const deleteNodeDialogVisible = ref(false);

  /* ------------------------------------------------------------------ *
   * Rename node
   * ------------------------------------------------------------------ */

  const handleRenameNode = () => {
    // 2026-12-19 console strip (REMAINS row 3 item 3): 7 debug console.log lines removed here; 0 behavior changed.

    const node = treeStore.selectedNode;

    if (node !== null && node !== undefined) {
      /* D-12 (found by P4.4's typed tree model, closed in P4.4c): the dialog is meant to open prefilled and
         never once did — a tree node carries `label` plus `data.name` and has never carried a top-level
         `name`, so this line could read nothing but an empty string. `QTreeNode`'s index signature
         (`Record<string, any>`, quasar/dist/types/api/qtree.d.ts) is why a `.name` on it compiled its whole
         life; the prefill mechanism in `RenameNodeDialog` (watch `modelValue` -> `props.title`)
         always worked — this line fed it nothing.

         `label` is the name: `toTreeNode()` copies `NoteNode.name` into it, and
         `treeStore.renameNodeLabel` writes BOTH `label` and `data.name` on the object the index and the
         tree share, so a rename shows on the next open. `treeStore.test.ts` pins the model facts: a node
         has a `label`, no top-level `name`, and a rename reaches both halves — and that this handler
         holds exactly one prefill assignment. */
      renameNodeInput.value = node.label;
      renameNodeDialogVisible.value = true;
    }
  };

  const cancelNodeRename = () => {
    renameNodeDialogVisible.value = false;
  };

  /**
   * The two writes are `label` for the rendered tree and `data.name` for the model behind it (P4.4 moved
   * them to `treeOps.renameNodeInTree`, behind `treeStore.renameNodeLabel`); they run on the object the
   * tree is holding, because the index and the tree share node identity.
   */
  const confirmNodeRename = async (title: string) => {
    const newTitle = title?.trim();

    if (!newTitle) {
      alert(msg('alert.titleEmpty.copy'));
      return;
    }

    const node = treeStore.selectedNode;

    if (!node?.data?.id) {
      console.warn('No node selected or invalid node');
      return;
    }

    const nodeId = node.data.id;

    try {
      const answered = await NodeService.renameNode(nodeId, newTitle, node.data.revision);

      // update the one tree — the sidebar and the Move-note dialog read the same object
      treeStore.renameNodeLabel(nodeId, newTitle);

      // P5.7 (docs/P5-PLAN.md section 6 row 5, "all of them"): the rename raised the row's counter, and the
      // tree holds THE row the next folder write names (`data` is the object the index and the rendered
      // tree share, `src/models/TreeNode.ts`). A row left holding the counter this request named would be
      // refused by its own next rename, delete or restore.
      node.data.revision = carriedRevision(answered, node.data.revision);
      // Item 28 (2026-10-30, "3 (a)"): the folder twin of the note rename's rule. `data` is the very
      // `NoteNode` the tree and the index share (`src/models/TreeNode.ts`), so writing the answer's stamp
      // onto it is what makes the renamed row say who renamed it — in its hover text and in the
      // `Properties` dialog — instead of the stamp read on load, or "nobody, never".
      adoptStamp(node.data, answered);
    } catch (error) {
      console.error('Rename error:', error);

      /* P5.7, the half this file had WRONG (the owner 2026-10-30: "a network error but not the message"): a
         refusal is not a network failure, and this application says why in the body — `detail` in the one
         `application/problem+json` shape (the ruling of 2026-10-25). Read it, and show the shipped copy only
         when there is no sentence to read, so a real network failure still reads as it always did. */
      // KEYED 2026-11-07 (census #4, group G): the shipped copy named above is the row
      // `dialog.networkError.renameNodeFailedPrefix.copy`, cut at the interpolation point — it ends at
      // `(id=` and this file supplies the identifier and the closing bracket. English unchanged.
      showNetworkError(refusalSentence(error) || msg('dialog.networkError.renameNodeFailedPrefix.copy') + nodeId + ')');
    } finally {
      renameNodeDialogVisible.value = false;
    }
  };

  /* ------------------------------------------------------------------ *
   * Delete node
   * ------------------------------------------------------------------ */

  const handleDeleteNode = () => {
    // P5.14 (D-30, THE PROTECTED ROOT): refused here, at the opener, so the confirm dialog never opens for
    // what the app cannot do — the reasoning P5.8 commit 5 recorded for the 255 cap: refusing the action in
    // the control is the difference between never seeing an error and losing your work. An EMPTY selection
    // still opens (that answer is confirmDeleteNode's problem, unchanged and still pinned).
    const selected = treeStore.selectedNode;

    if (selected !== null && isLastRootNode(treeStore, selected.key)) {
      alert(msg('alert.rootNodeUndeletable.copy'));
      return;
    }

    deleteNodeDialogVisible.value = true;
  };

  const cancelDeleteNode = () => {
    deleteNodeDialogVisible.value = false;
  };

  const confirmDeleteNode = async () => {
    const node = treeStore.selectedNode;

    if (!node) return;

    // The `typeof node === 'string'` branch this line used to have was dead code: `selectedNode` is a getter
    // over the index, and the only writer of `selectedKey` puts a key in it. Nothing ever put a bare string
    // in here.
    const key = node.key;

    if (!key) return;

    if (!treeStore.selectedNode) {
      console.error('Node not found in the tree index:', key);
      return;
    }

    // P5.14 (D-30, THE PROTECTED ROOT): the opener's rule applied again at the confirm, so the refuse does
    // not depend on which door was used. The rule lives in one place (`../tree/rootRules.ts`); the backend
    // remains the authority — it answers 409 (backend commit 606e77e).
    if (isLastRootNode(treeStore, key)) {
      alert(msg('alert.rootNodeUndeletable.copy'));
      deleteNodeDialogVisible.value = false;
      return;
    }

    try {
      await NodeService.deleteNode(key, node.data.revision);

      /* WHICH OF THE TWO MODEL ANSWERS a marking delete gets is the tree panel's tick, not a rule this
         handler invents. TICK OFF — the shipped answer, unchanged: the tree is built out of the active walk
         alone, a marked folder is absent from it, and splicing is what makes the row leave.
         `treeStore.removeNode` splices the node out of its parent's children (or the root list) and out
         of the index, and clears the selection — and the move target too (D-1, the bug the Move-note
         dialog used to be able to keep).

         TICK ON — the folder stays where it hung, marked: `treeStore.markNodeInactive` patches the one
         flag the backend wrote, so the row gains the `Deleted` badge and the strike instead of
         disappearing, the live folders under it stay reachable through it
         (`NoteNodeService.deleteNodeById` marks nothing else), and the selection stays on it — which is
         what lets the `Restore` menu entry reach it without a second click. Owner's word, 2026-10-27: the
         deleted row must stay shown while the tick is on. What the kept row shows (`Deleted` badge,
         strike, `Restore` entry) is the store's reading of the flag, never this handler's opinion. */
      if (trash.showDeletedFolders) {
        treeStore.markNodeInactive(key);
        // The flag patch is the picture the screen keeps if the read fails; the re-read is what makes the kept
        // row carry the counter the database wrote, so `Restore` names a number that is not this delete's own.
        await reRead.reReadAfterFolderMarking();
      } else {
        treeStore.removeNode(key);
      }
    } catch (error) {
      console.error('Delete error:', error);

      // KEYED 2026-11-07 (the same act): the row `dialog.networkError.deleteNodeWord.copy` ends at the colon
      // and the request library's own text follows it — 'Error deleting node: Error: boom' reads the same in
      // English as before; in French or German the words before the colon follow the locale, the answer not.
      showNetworkError(refusalSentence(error) || msg('dialog.networkError.deleteNodeWord.copy') + String(error));
    } finally {
      deleteNodeDialogVisible.value = false;
    }
  };

  return {
    renameNodeDialogVisible,
    renameNodeInput,
    handleRenameNode,
    confirmNodeRename,
    cancelNodeRename,

    deleteNodeDialogVisible,
    handleDeleteNode,
    confirmDeleteNode,
    cancelDeleteNode,
  };
}
