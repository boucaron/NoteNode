import type { TreeModel } from '../../models/TreeNode';

/**
 * P5.14 (candidate D-30, THE PROTECTED ROOT, logs/p5_f112_answer_d30_ruling.txt) — the one place the frontend says
 * what "the root the tree cannot lose" means.
 *
 * THE RULE, and it is spelled off the model, never off a constant: the tree's roots are `TreeModel.roots`, the array
 * `buildTree` fills from the nodes whose own `parentId` is null (plus the orphan quirk `fetchNodeTrees` had and this
 * keeps, treeOps.ts). A key is THE LAST ROOT when there is exactly one root and it is that key. Two roots and neither
 * is protected, which is deliberate: the ruling protects the tree's ability to hold notes, not any particular node,
 * so a top-level node created by mistake is not stuck - and it matches the backend's own guard exactly
 * (NoteNodeService.deleteNodeById refuses when countActiveRoots() <= 1, backend commit 606e77e). No uuid appears in
 * this file, and none is needed: when P5.1 adds owner_id, "the owner's last root" is the same predicate over the
 * owner's tree.
 *
 * WHY A SEPARATE FILE AND NOT A LINE INSIDE THE DELETE HANDLER: the backend's authority is a 409, and a 409 reaches a
 * user as the app's generic network-error dialog - the same lesson P5.8 commit 5 recorded for the 255 cap, where
 * refusing the 256th character in the input is the difference between never seeing an error and losing your work.
 * Refusing the delete at the menu is the same courtesy, and any surface that wants to grey the action out (the desktop
 * toolbar and the mobile drawer both render the same 19-entry menu, `src/features/ui/useMenu.ts`) asks this one
 * function rather than re-deriving it from `roots.length` in two places.
 *
 * **THE COUNT IS OF ACTIVE ROOTS, re-pointed 2026-10-27 (docs/P5-PLAN.md item 22) so the sentence above about
 * matching the backend is true again on a ticked tree.** The guard is `WHERE n.parent_id IS NULL AND n.active = TRUE`,
 * and since `src/stores/trashStore.ts`'s tree tick can be on, `model.roots` now holds the soft deleted roots too -
 * `folderRecords()` in `src/features/trash/useTrashPanel.ts` hands `treeStore.loadTree` both walks, and a delete of a
 * root that happens while the tick is on LEAVES the marked root in the list (your word: "if 'Show deleted' is selected
 * and you delete a note or a node, it is not shown while it should be shown"). Counting the whole list would then say
 * "two roots" and let the handler ask for the last live root, which is the 409 this file exists to prevent the user
 * from ever seeing. What the predicate reads is now the backend's own two halves: the key names a root of this model,
 * and no more than one root of it is still active. With the tick off nothing in the list is marked, so the two
 * spellings answer the same thing and every pin below is unchanged.
 */
export function isLastRootNode(model: TreeModel, key: string | null | undefined): boolean {
  if (key === null || key === undefined) {
    return false;
  }

  // The backend's `countActiveRoots()`: a root the delete marked is not a root the tree can hold notes on.
  const liveRoots = model.roots.filter((root) => root.data.active);

  if (liveRoots.length > 1) {
    return false;
  }

  // …and the key is one of the roots of this model, marked or not - which is `marked.getParentId() == null`, the
  // other half of the same backend guard: the last live root cannot go, and neither can a marked one while a single
  // live root is all the tree has left.
  return model.roots.some((root) => root.key === key);
}
