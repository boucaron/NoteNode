import type { Note } from '../../models/Note';
import type { AppTreeNode } from '../../models/TreeNode';

/**
 * THE ONE ACCOUNT OF "is the row this action would act on one the delete marked?" (ask 29, given 2026-10-28, in your
 * words: "If a note is deleted, click on delete should not raise the confirmation dialog ... just disable the menu
 * entry, and same job for the node delete menu entry").
 *
 * WHY THIS IS A FILE. Four things now have to answer the same question: the two `Delete` menu entries, the other
 * entries that act on the same row (your answer 29d), the two `Restore` entries which are the mirror (your answer
 * 29e), and the `Alt+D` / `Alt+R` / `F2` hotkeys - which reach the very handlers the menu entries call
 * (`src/features/navigation/useShortcuts.ts` calls `handleDeleteNote` and `handleRenameNote` directly), so greying a
 * menu out cannot settle them. Before this file the rule was spelled twice and nowhere else, in
 * `src/features/trash/useTrashPanel.ts` (`node.data.active === false` for a folder, `!row || row.active` for a note);
 * those two spellings now call these functions. Decision D26 rule 2 - one account of a rule, never a second copy - is
 * the whole reason this is a file and not a third comparison written inline.
 *
 * WHAT "DELETED" MEANS, unchanged since your word of 2026-10-27: "it is not a problem active = true, the note or the
 * node is not deleted, if active = false it is soft deleted and that's it". The row's own flag, read once, no
 * reasoning about the folder above the row - the same ruling `./trashLabels.ts` prints the word `Deleted` from.
 *
 * THE ONE RULE HERE THAT IS NOT JUST A FLAG - your answer 29a, choice (C). A note action has TWO handles in this app
 * and they can disagree: the row picked in the notes table (`src/stores/notesStore.ts`'s `selected`) and the note on
 * screen in the editor (`src/stores/editorStore.ts`'s `currentNote`, which is what `handleDeleteNote` and
 * `handleRenameNote` actually act on). Your ruling is that a note action is blocked when EITHER handle is a deleted
 * row, so `noteActionIsBlocked` is the only place that pair is spelled. What feeds the `Restore` entries is NOT this
 * pair: a `Restore` acts on the picked row and on nothing else, so its grey-out asks about that row alone - a
 * `Restore` entry drawn live over a live picked row would be the silent nothing this ask exists to remove.
 */

/** One note row, read once. `null` / `undefined` means "no row", which is not a deleted row: an action with nothing
 *  to act on is a different case, and it is the case today's handlers already answer. It is written as a TYPE PREDICATE
 *  (`row is Note`) for that reason: a caller that asks it and returns on the answer is left holding a `Note`, which is
 *  what `src/features/trash/useTrashPanel.ts` needs before it hands the row to its own restore - and the narrowing is
 *  read by `npm run typecheck`, not by a test. */
export function noteRowIsDeleted(row: Note | null | undefined): row is Note {
  return row !== null && row !== undefined && row.active === false;
}

/** One tree node, read once. A tree node carries the backend row as `data`; `undefined` means the key is not in the
 *  tree at all, which is not a deleted folder either. */
export function folderRowIsDeleted(node: AppTreeNode | null | undefined): boolean {
  return node !== null && node !== undefined && node.data.active === false;
}

/** THE 29a (C) RULE: the note-side entries that act ON a note - `Rename`, `Move`, `Save`, `Delete` - are blocked when
 *  the picked row OR the note on screen is one the delete marked. The on-screen half is what those handlers act on;
 *  the picked-row half is what a user can plainly see marked `Deleted`. */
export function noteActionIsBlocked(pickedRow: Note | undefined, onScreenNote: Note | null): boolean {
  return noteRowIsDeleted(pickedRow) || noteRowIsDeleted(onScreenNote);
}
