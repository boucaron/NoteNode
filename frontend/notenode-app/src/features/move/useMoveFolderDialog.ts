import { ref } from 'vue';

import { NodeService } from '../../api/endpoints/nodeService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import { useTreeStore } from '../../stores/treeStore';
import { folderStateLabel } from '../trash/trashLabels';
import { msg } from '../../i18n/messages';

/**
 * ITEM 26 (2026-10-30, docs/P5-PLAN.md section 2): the browser half of the FOLDER move, in a file of its own per the
 * owner's answer 4 -- the two band files stay inside the 250-line aim; the note move keeps its own owner (`note` and
 * `folder` moves are two writes on two tables).
 *
 * ONE call the server: `PATCH /notenodes/{id}/move/{newParentId}` with the counter this window read the folder at
 * (ruling 1, answer 7). The rules are the backend's: no move into itself or a descendant (ruling 3), deleted folders
 * neither move nor receive (answers 5-6), stale counter refused, a ROOT never moves ("you cannot move the root",
 * 2026-10-30). This file SHOWS the refusal it gets and predicts none: the guard belongs to the owner of the rule,
 * and here that owner is the service (2026-10-27, on the note move's marked folders).
 *
 * A delete-marked folder is not pickable as a DESTINATION (item 26's third open question, ruled 2026-10-30): enforced
 * where the pick lives (`onMoveFolderTargetSelect`), nowhere in the write; the marked row still RENDERS (struck
 * through, `Deleted` badge, from the same array, D-1). The backend's own marked-target refusal stays for the case
 * this half cannot see: a target deleted between the pick and the write.
 *
 * A move RE-READS the tree rather than patching it -- the one thing no other write of this table does. A move changes
 * WHERE the row belongs, and the tree is one build from the parent links (`src/features/tree/treeOps.ts`, D-1); a
 * second build inside the model would be a second set of chances to be wrong. The re-read is `useBrowseTreeWiring.ts`'s
 * `handleRefresh` (the `Refresh` menu's call); the rebuild clears the selection with it -- the same consequence
 * `Refresh` already has, not widened here. The moved folder stays in its new place, counter and stamp from the answer,
 * no longer selected.
 *
 * A move to the folder the folder ALREADY hangs under answers 204 with no body (answer (b), 2026-10-30): a no-op
 * success -- no counter adopted, no stamp adopted, NO re-read (the screen already agrees with the server). The same
 * call site, `../features/history/useVersionRestore.ts`, has answered its own 204 that way since 2026-10-30.
 *
 * Quirk kept from the shipped note twin: a confirm with nothing picked alerts and the dialog closes at the handler's
 * tail all the same.
 */
export interface MoveFolderDialogDeps {
  /** The one tree (`P4.4`): `selectedNode` is the folder being moved and `index` is where the picked target is looked
   *  up. Read from inside, the way `../node/useNodeRenameAndDeleteDialogs.ts` and `../ui/useMenu.ts` read it. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by the chrome half: `showNetworkError(message)`. */
  showNetworkError: (message: string) => void;
  /** The tree's own re-read - `useBrowseTreeWiring.ts`'s `handleRefresh`, handed as a THUNK because this composable is
   *  called before that file's names are initialised (the same idiom `useBrowseComposition.ts` uses everywhere else in
   *  the chain, and the reason it exists: handing the value itself is TS2448). */
  reloadTree: () => void | Promise<void>;
}

export function useMoveFolderDialog(deps: MoveFolderDialogDeps) {
  const { treeStore, showNetworkError, reloadTree } = deps;

  const moveFolderDialogVisible = ref(false);

  /** The target this dialog's tree picked. Its OWN key, deliberately not `treeStore.moveTargetKey` (the note move's
   *  pick): sharing one ref between two dialogs would let a stale pick survive into the other - the class of bug D-1
   *  was. */
  const moveFolderTargetKey = ref<string | null>(null);

  const handleMoveFolder = () => {
    // Console strip (REMAINS row 3 item 3, 2026-12-19): debug logs removed here; the one refusal log below re-classified
    // log -> warn so a refusal the path leaves silent keeps a record.

    // The opener opens for a picked folder and for nothing else: the menu greys this entry over a marked folder
    // (`../ui/menuGroups.ts`, `folderActionBlocked`), and the null check below is the same refusal for nothing picked.
    // Reached from the menu thunk only - no keyboard shortcut walks past it.
    const node = treeStore.selectedNode;

    if (node !== null && node !== undefined) {
      moveFolderDialogVisible.value = true;
    }
  };

  const onMoveFolderTargetSelect = (key: string | null) => {
    // A marked folder is NOT a destination (ruling of 2026-10-30, item 26's third open question). The row stays on
    // screen struck through with its `Deleted` badge - `../trash/trashLabels.ts`'s one reading of `active`, no second
    // account written here - and the click lands as NO pick: `q-tree` is driven by `moveFolderTargetKey`, so refusing
    // the pick un-marks the row instead of leaving a highlight the confirm would ignore. Confirming with nothing
    // picked alerts, as it always did.
    const picked = key === null ? null : (treeStore.index[key]?.data ?? null);

    if (picked !== null && folderStateLabel(picked) !== null) {
      // log -> warn (REMAINS row 3 item 3, 2026-12-19): reports a refusal the path otherwise leaves silent.
      console.warn('Target refused: this folder is deleted and cannot receive a move. key:', key);
      moveFolderTargetKey.value = null;
      return;
    }

    moveFolderTargetKey.value = key ?? null;
  };

  const cancelMoveFolder = () => {
    moveFolderDialogVisible.value = false;
    moveFolderTargetKey.value = null;
  };

  /**
   * Did this answer describe a folder that moved? The 200 half carries the row; the 204 half carries no body, and a
   * body that is not an object is not a row. "Nothing was written" is read off the ANSWER, the same reading
   * `../features/history/useVersionRestore.ts` gives `restoreVersion`'s 204.
   */
  const movedRowWasWritten = (answered: unknown): boolean =>
    answered !== null && answered !== undefined && typeof answered === 'object' && !Array.isArray(answered);

  const confirmMoveFolder = async () => {
    const node = treeStore.selectedNode;

    if (!node?.data?.id) {
      console.warn('No folder selected for the move');
      return;
    }

    const targetKey = moveFolderTargetKey.value;
    const newParentId = targetKey ? treeStore.index[targetKey]?.data?.id : undefined;

    if (!newParentId) {
      alert(msg('alert.moveFolderTargetMissing.copy'));
      return;
    }

    const folderId = node.data.id;
    const claimedRevision = node.data.revision;

    try {
      const answered = await NodeService.moveFolder(folderId, newParentId, claimedRevision);

      if (!movedRowWasWritten(answered)) {
        // 204: this folder is already under the one that was picked. Nothing was saved, so nothing is patched and the
        // tree is NOT re-read - the row keeps the counter it holds (still right: nobody moved it) and the stamp it
        // holds (nobody stamped it), and the screen already says where the folder hangs.
        return;
      }

      // P5.7's rule, the folder twin of the rename's: the move raised this row's counter, and the tree holds THE row
      // the next folder write names (`src/models/TreeNode.ts`). A row left holding the number this request named would
      // be refused by its own next rename, delete, restore or move.
      node.data.revision = carriedRevision(answered, claimedRevision);
      // Item 28's rule (owner's "3 (a)"), the folder twin: the answer's who-and-when lands on the row the tree keeps,
      // so the hover text and the `Properties` dialog say who moved it.
      adoptStamp(node.data, answered);

      // The re-read, and only after the write succeeded: the tree is one build from one answer, and a move changes
      // which parent that build must hang this folder under.
      await reloadTree();
    } catch (error) {
      console.error('Move error:', error);

      /* A refusal is not a network failure ("a network error but not the message", 2026-10-30): read the sentence the
         backend wrote into the one `application/problem+json` body - the loop refusal, either marked refusal, the
         stale counter - and fall back to the shipped copy only when there is no sentence to read. KEYED 2026-11-07
         (census #4's group G): the fallback is a dictionary row cut at the interpolation point, the way
         `history.folder.noneIsRootStart.copy` is cut - the row ends at `(id=` and this file supplies the folder
         identifier and the closing bracket. The ENGLISH THE USER READS IS UNCHANGED. */
      showNetworkError(
        refusalSentence(error) || msg('dialog.networkError.moveFolderFailedPrefix.copy') + folderId + ')',
      );
    } finally {
      moveFolderDialogVisible.value = false;
      moveFolderTargetKey.value = null;
    }
  };

  return {
    moveFolderDialogVisible,
    moveFolderTargetKey,
    handleMoveFolder,
    onMoveFolderTargetSelect,
    confirmMoveFolder,
    cancelMoveFolder,
  };
}
