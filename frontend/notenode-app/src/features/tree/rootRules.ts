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
 */
export function isLastRootNode(model: TreeModel, key: string | null | undefined): boolean {
  if (key === null || key === undefined) {
    return false;
  }

  if (model.roots.length !== 1) {
    return false;
  }

  const only = model.roots[0];

  return only !== undefined && only.key === key;
}
