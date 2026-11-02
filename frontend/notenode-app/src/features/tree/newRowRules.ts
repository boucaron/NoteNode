import { folderRowIsDeleted } from '../trash/deletedSelection';

import type { AppTreeNode } from '../../models/TreeNode';

/**
 * **D2** (docs/P5.1-PLAN.md section 29's queue, the owner's word of 2026-11-02 "Yes it makes sense" to the ask that
 * section 23 opened as an observation: "the `New note` / `New node` menu entries are **not greyed out** (the refusal
 * sits in the confirm, which is what `Alt+N` reaches too)").
 *
 * THE ONE ACCOUNT of what a NEW row needs from the folder the tree has picked, spelled once and asked twice — once by
 * `src/features/ui/useMenu.ts`'s `MenuAvailability`, which darkens the two `New` entries, and once by the two openers
 * (`handleNewNote`, `handleNewNode`). It has to be asked at the opener as well as at the entry because a greyed entry
 * does not grey out a keyboard: `src/features/navigation/useShortcuts.ts:90` brings `Alt+N` / `Cmd+N` straight to
 * `handleNewNote`, past any menu — the same hole ask 29 (29b A) closed for `Alt+D` / `Alt+R` by refusing inside the
 * handler over `../trash/deletedSelection.ts`. This file is that file's twin for the other question.
 *
 * **THE TWO ANSWERS ARE NOT THE SAME ANSWER, and the difference is a ruling, not a preference.**
 *  - A NOTE has no home without a folder, and `noteCreateBlocked` says so in the two states the dialog refuses in
 *    today, both read live on 2026-11-02: nothing picked — `useNoteNewAndDeleteDialogs.ts:155`'s
 *    `Please select the folder this note should live in !` (`C:/msys64/tmp/p6_r285_d1_out.txt`) — and a folder the
 *    delete marked — `:163`'s `This folder is deleted and cannot hold a new note: …`
 *    (`C:/msys64/tmp/p6_r293_d1_out.txt`). Refusing them at the opener removes nothing the ruling wanted: row 5's
 *    ruling already says a note names a folder, and `NoteService#fileParentlessOnRoot` stays the only place that says
 *    WHICH folder a parentless note would land on (D26 rule 2 — a SPA that guesses a root can guess the wrong one).
 *  - A FOLDER may have no folder above it, and `folderCreateBlocked` asks about that NOT AT ALL. Nothing picked IS a
 *    root: `../node/useNewNodeDialog.ts` says it in its own words — "`null` / `undefined` is NOT refused: a root is
 *    what 'nothing picked' means on this dialog, and the ruling needs it" — and `../node/useNewNodeDialog.test.ts`
 *    pins it on a tree with NO folders in it at all, "AN ACCOUNT WITH AN EMPTY TREE MUST STILL BE ABLE TO MAKE A ROOT".
 *    Darkening `New node` over an empty selection would strand exactly that account: no folder, no root, nothing it can
 *    create. So this account asks a folder create ONE question — the marked parent, `useNewNodeDialog.ts:119`'s refusal.
 *
 * WHAT THIS DOES NOT TOUCH: the refusal sentences inside the two confirms stay where they are, as the backstop, and
 * they stay pinned (`useNoteNewAndDeleteDialogs.test.ts`'s two refusal rows, `useNewNodeDialog.test.ts`'s marked-parent
 * row). They are not dead text either — a selection can be lost while a dialog is open (a marking elsewhere takes the
 * key out of `treeStore.index`, and `selectedNode` answers `null` for a key the index no longer holds), and D2 darkens
 * the OPENER, not the confirm. The line numbers quoted above are the ones measured AFTER this file's refusal was
 * inserted into the two openers: each confirm's sentence sits a few lines lower than where D1 read it (`:138`, `:146`,
 * `:104`), and the sentences themselves are unchanged, byte for byte.
 *
 * `folderRowIsDeleted` is the one account of what a marked folder is (D26 rule 2, `../trash/deletedSelection.ts`); this
 * file adds no second spelling of that flag, and it is not a trash rule, which is why it lives here and not there.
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
