import { ref } from 'vue';

import { NodeService } from '../../api/endpoints/nodeService';
import { adoptStamp, carriedRevision, refusalSentence } from '../../api/revisionAdoption';
import { useTreeStore } from '../../stores/treeStore';
import { folderStateLabel } from '../trash/trashLabels';
import { msg } from '../../i18n/messages';

/**
 * ITEM 26 (2026-10-30, docs/P5-PLAN.md section 2, opened on your word "Start the folder move" and ruled the same day):
 * the browser half of the FOLDER move, in a file of its own.
 *
 * WHY A NEW FILE AND NOT MORE LINES IN THE TWO IT COULD HAVE GONE INTO. `src/features/browse/useBrowseComposition.ts`
 * stands at 270 lines and `src/features/browse/useBrowseTreeWiring.ts` at 283, both inside the band your ruling of
 * 2026-10-30 measures (AIM under 250, ALLOWED to 500, REDESIGN at 500), and your answer 4 to item 26 chose exactly this:
 * a `src/features/move/` file owning the folder move so the two band files do not grow to carry it. The note move's own
 * owner (`src/features/note/useNoteRenameAndMoveDialogs.ts`, 274 lines) stays where it is and nothing here imports it:
 * a note move and a folder move are two writes on two tables and they keep two owners.
 *
 * WHAT THIS HALF ASKS THE SERVER FOR, one call: `PATCH /notenodes/{id}/move/{newParentId}` (your ruling 1), with the
 * counter this window read the folder at in the body (your answer 7). Everything else about the rules - a folder may
 * not move into itself or into its own descendants (ruling 3), a deleted folder neither moves nor receives (answers 5
 * and 6), a stale counter is refused, a ROOT is not moved at all (your word of 2026-10-30, "you cannot move the root",
 * the whole of it) - is decided by the backend, and this file SHOWS the refusal it gets instead of trying to predict it:
 * no loop check is written here, no marked-folder check is written over the folder being MOVED, no root check is written
 * here at all, for the same measured reason the note move's dialog carries none (your word of 2026-10-27 on the marked
 * folders in `MoveNoteDialog.vue`: the guard belongs to the owner of the rule, and the owner of this one is the service).
 *
 * THE ONE PICK THIS HALF REFUSES ITSELF, your word of 2026-10-30 on item 26's third open question: a folder the delete
 * has marked is not pickable as a DESTINATION. That is a ruling about the pick and not about the write, so it is written
 * where the pick lives (`onMoveFolderTargetSelect` below) and nowhere else: the dialog still RENDS the marked row - the
 * same struck-through row with its `Deleted` badge the sidebar renders, from the same array (D-1) - it simply will not
 * accept it as the folder to move into. The backend's own marked-target refusal stays exactly where it was, and it is not
 * a second account of this rule: it answers the case this half cannot see, a target that was live when it was picked and
 * was deleted by somebody else before the write arrived.
 *
 * WHY THE TREE IS RE-READ RATHER THAN PATCHED, which is the one thing a folder move does that no other write of this
 * table does. A rename patches one field on a node the tree already holds in the right place; a delete patches the flag
 * or splices the row out; a move changes WHERE the row belongs, and the tree is built from the parent links
 * (`src/features/tree/treeOps.ts`, one build, one model - defect D-1 closed it that way). Moving a node between two
 * parents inside the built model would be a second build with a second set of chances to be wrong. So the successful
 * move hands the re-read to its owner - `useBrowseTreeWiring.ts`'s `handleRefresh`, the same call the `Refresh` menu
 * entry makes, the same `folderRecords()` both walks come from - and the model is built once from the answer, the way
 * every other load builds it.
 *
 * WHAT A SUCCESS LEAVES ON THE SCREEN, named because a move is the first folder write that can move the selection out
 * from under the user: the re-read rebuilds the tree, and `treeStore.loadTree` clears the selection with it. The moved
 * folder is still there, in its new place, with the counter and the stamp the answer carried - it is not selected any
 * more. That is the same consequence a `Refresh` already has today and it is not widened here.
 *
 * THE ANSWER THAT WRITES NOTHING, added 2026-10-30 on your answer (b) to the last open question of item 26: a move to
 * the folder this folder ALREADY hangs under is answered 204 with no body. This half treats that as SUCCESS of a
 * different kind - no counter adopted (nothing moved it), no stamp adopted (nobody stamped it), and NO re-read of the
 * tree, because the tree on screen already agrees with the server about where this folder hangs. The alternative -
 * asking for the whole tree again to redraw what did not change - is a request that proves nothing, and the same call
 * site (`../features/history/useVersionRestore.ts`'s version restore) has answered its own 204 that way since 2026-10-30.
 *
 * THE QUIRK KEPT, because it is the shipped behaviour of the note twin and this file is its mirror, not its redesign: a
 * confirm with nothing picked alerts and returns, and the dialog closes at the tail of the handler all the same.
 */
export interface MoveFolderDialogDeps {
  /** The one tree (`P4.4`): `selectedNode` is the folder being moved and `index` is where the picked target is looked
   *  up. Read from inside, the way `../node/useNodeRenameAndDeleteDialogs.ts` and `../ui/useMenu.ts` read it. */
  treeStore: ReturnType<typeof useTreeStore>;
  /** The "a request failed" dialog, still owned by the chrome half: `showNetworkErrorDialog(message)`. */
  showNetworkError: (message: string) => void;
  /** The tree's own re-read - `useBrowseTreeWiring.ts`'s `handleRefresh`, handed as a THUNK because this composable is
   *  called before that file's names are initialised (the same idiom `useBrowseComposition.ts` uses everywhere else in
   *  the chain, and the reason it exists: handing the value itself is TS2448). */
  reloadTree: () => void | Promise<void>;
}

export function useMoveFolderDialog(deps: MoveFolderDialogDeps) {
  const { treeStore, showNetworkError, reloadTree } = deps;

  const moveFolderDialogVisible = ref(false);

  /** The target this dialog's tree picked. Its OWN key, and deliberately not `treeStore.moveTargetKey`: that one is the
   *  note move's pick (`../note/useNoteRenameAndMoveDialogs.ts` asks `treeStore.moveTargetNode`), and sharing one ref
   *  between two dialogs would let a stale pick from one survive into the other - the class of bug D-1 was. */
  const moveFolderTargetKey = ref<string | null>(null);

  const handleMoveFolder = () => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 6 debug console.log lines removed here and 1 re-classified log -> warn. Both re-classifications report a problem the path otherwise leaves silent; 0 other behavior moved.

    // The opener opens for a picked folder and for nothing else. The menu greys this entry over a folder the delete
    // marked (`../ui/menuGroups.ts`, `folderActionBlocked`), and this line is the same refusal for a tree with nothing
    // picked - the folder half has no keyboard shortcut that could walk past it, measured: `handleMoveFolder` is
    // reached from the menu thunk only.
    const node = treeStore.selectedNode;

    if (node !== null && node !== undefined) {
      moveFolderDialogVisible.value = true;
    }
  };

  const onMoveFolderTargetSelect = (key: string | null) => {
    // Your word of 2026-10-30 (item 26's third open question): a folder the delete has marked is NOT a destination this
    // dialog will take. The row stays on screen struck through with its `Deleted` badge - `../trash/trashLabels.ts`'s one
    // reading of the row's own `active`, the same one the sidebar and the badges of both move dialogs already read, so no
    // second account of "is this row deleted" is written here - and the click lands as NO pick, which is what keeps the
    // dialog honest: `q-tree` is driven by `moveFolderTargetKey`, so refusing the pick un-marks the row on screen instead
    // of leaving a highlight the confirm would then ignore. Confirming with nothing picked alerts, as it always did.
    const picked = key === null ? null : (treeStore.index[key]?.data ?? null);

    if (picked !== null && folderStateLabel(picked) !== null) {
      // log -> warn (REMAINS row 3 item 3, 2026-12-19): this reports a refusal or an invalid attempt the path
      // otherwise leaves silent; re-classified so the record survives the strip. 0 other behavior moved.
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
   * Did this answer describe a folder that moved? The 200 half carries the row; the 204 half carries no body at all,
   * and a body that is not an object is not a folder (`undefined`, an empty string, an array - none of them a row).
   * "Nothing was written" is read off the ANSWER rather than guessed from a missing field, the same reading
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
        // 204: this folder is already under the one that was picked. Nothing was saved, so nothing here is patched and
        // the tree is NOT re-read - the row keeps the counter it holds (still the right one, because nobody moved it)
        // and the stamp it holds (because nobody stamped it), and the screen already says where the folder hangs.
        return;
      }

      // P5.7's rule, the folder twin of the rename's (your word "all of them"): the move raised this row's counter, and
      // the tree holds THE row the next folder write names - `data` is the same object the index and the rendered tree
      // share (`src/models/TreeNode.ts`). A tree row left holding the number this request named would be refused by its
      // own next rename, delete, restore or move.
      node.data.revision = carriedRevision(answered, claimedRevision);
      // Item 28's rule (your word "3 (a)"), the folder twin again: the answer's who-and-when lands on the row the tree
      // keeps, so the hover text and the `Properties` dialog say who moved it instead of repeating what the tree read
      // when it was loaded.
      adoptStamp(node.data, answered);

      // The re-read, and only after the write succeeded: the tree is one build from one answer, and a move changes
      // which parent that build must hang this folder under.
      await reloadTree();
    } catch (error) {
      console.error('Move error:', error);

      /* A refusal is not a network failure (your word of 2026-10-30, "a network error but not the message"): read the
         sentence the backend wrote into the one `application/problem+json` body - the loop refusal, either marked
         refusal, the stale counter - and fall back to the shipped copy only when there is no sentence to read, so a
         real network failure still reads as it always did. */
      /* KEYED 2026-11-07 (the owner's "Finish all the sentences remaining", census #4's group G): the fallback the
         comment above names is a dictionary row now, cut at the interpolation point the way `history.folder.noneIsRootStart.copy`
         is cut -- the row ends at `(id=` and this file supplies the folder identifier and the closing bracket. The
         ENGLISH THE USER READS IS UNCHANGED, character for character. */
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
