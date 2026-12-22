import { folderRowIsDeleted } from '../trash/deletedSelection';

import type { AppTreeNode } from '../../models/TreeNode';

/**
 * THE ONE ACCOUNT of what a NEW row needs from the picked folder (decision D2, 2026-11-02, docs/P5.1-PLAN.md section
 * 29's queue; before it the two `New` entries were not greyed out, the refusal sat in the confirm). Spelled once, asked
 * twice: `../ui/useMenu.ts`'s `MenuAvailability` darkens the two `New` entries, and the two openers
 * (`handleNewNote`, `handleNewNode`) ask as well -- a greyed entry does not grey out a keyboard:
 * `../navigation/useShortcuts.ts` brings `Alt+N` / `Cmd+N` straight to `handleNewNote`, past any menu; the same hole
 * ask 29 (29b A) closed for `Alt+D` / `Alt+R` by refusing inside the handler over `../trash/deletedSelection.ts`.
 *
 * THE TWO ANSWERS ARE NOT THE SAME ANSWER, and the difference is a ruling, not a preference.
 *  - A NOTE has no home without a folder: `noteCreateBlocked` refuses the two states the dialog refuses in today
 *    (both read live 2026-11-02) -- nothing picked, and a folder the delete marked. Refusing at the opener removes
 *    nothing: row 5's ruling already says a note names a folder, and `NoteService#fileParentlessOnRoot` stays the only
 *    place that says WHICH folder a parentless note would land on (D26 rule 2 -- a SPA that guesses a root can guess
 *    the wrong one).
 *  - A FOLDER may have no folder above it, and `folderCreateBlocked` asks about that NOT AT ALL: nothing picked IS a
 *    root (`../node/useNewNodeDialog.ts`; pinned on an EMPTY tree by `../node/useNewNodeDialog.test.ts`). Darkening
 *    `New node` over an empty selection would strand exactly that account: no folder, no root, nothing it can create.
 *    So a folder create is asked ONE question -- the marked parent.
 *
 * The refusal sentences inside the two confirms stay where they are, as the backstop, still pinned
 * (`useNoteNewAndDeleteDialogs.test.ts`'s two refusal rows, `useNewNodeDialog.test.ts`'s marked-parent row). They are
 * not dead text: a selection can be lost while a dialog is open (a marking elsewhere takes the key out of
 * `treeStore.index`, and `selectedNode` answers `null` for a key the index no longer holds), and D2 darkens the
 * OPENER, not the confirm.
 *
 * `folderRowIsDeleted` is the one account of what a marked folder is (D26 rule 2, `../trash/deletedSelection.ts`);
 * this file adds no second spelling of that flag, and it is not a trash rule, which is why it lives here and not there.
 */

/** A new NOTE cannot be filed anywhere: nothing is picked, or the picked folder is one the delete marked. */
export function noteCreateBlocked(picked: AppTreeNode | null | undefined): boolean {
  if (picked === null || picked === undefined) {
    return true;
  }

  return folderRowIsDeleted(picked);
}

/** A new FOLDER cannot be filed under the picked folder — which is the marked one, and ONLY the marked one. */
export function folderCreateBlocked(picked: AppTreeNode | null | undefined): boolean {
  return folderRowIsDeleted(picked);
}
