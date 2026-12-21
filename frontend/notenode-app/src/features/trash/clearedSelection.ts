import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { AppTreeNode, TreeIndex } from '../../models/TreeNode';

import { folderRowIsDeleted, noteRowIsDeleted } from './deletedSelection';

/**
 * P5.2 ROW 1 PIN 2 AND PIN 3: the one account of "may this table's selection outlive the row it picked, and what does
 * the panel say when it cannot", for both tables. The defect was measured, not imagined: a selection survived its row
 * being hidden, so a menu could act on a selection that was not on show.
 *
 * ONE FILE (decision D26 rule 2): two writes end a table's selection - `src/stores/notesStore.ts`'s
 * `applyLoadedNotes` (a load replaced the rows) and its `removeRow` (this application marked a row out of the table) -
 * and a third file prints the result (`src/components/NotesPanel.vue`). The questions and the wording live here; the
 * store asks them at the two moments it owns and the panel prints the answer it is handed. Before this pin the two
 * writes disagreed about the CLEAR and neither of them said anything.
 *
 * WHAT THE RULE IS NOT: a marked row that is STILL ON SHOW keeps its pick (`./useReReadAfterMarking.ts`), because that
 * pick is what the `Restore` entry reads and `./deletedSelection.ts`'s `noteActionIsBlocked` already makes a marked row
 * inert for new writes. This file covers a row that LEFT the show only, and writes no second blocking account.
 *
 * WHY TWO QUESTIONS PER TABLE AND NOT ONE FLAG: different moments, different evidence. A load answers only by
 * comparing the pick with the rows about to be shown, and there the deleted flag IS the question - a live row that
 * left with the list has been cleared in silence since D-8 (`P4.3b`), and the ruling is about a MARKED row saying what
 * it is. A marking write answers by identity instead: the client copy of the row being spliced out still reads
 * `active: true`, because that answer removes the row rather than patching it, so reading the flag there would answer
 * "was this row deleted" from a copy that has not been told it was.
 *
 * DISPLAY PLUS ONE STORE READ: nothing here issues a request, imports `axios` or the shared client, holds an `/api`
 * literal or a URL string, or reads a store - `src/api/client.test.ts` reads this file as text in its sweep of files
 * outside `src/api`. The state these functions decide for lives in `src/stores/notesStore.ts`, which is the only
 * writer of it; the panel reads it through `storeToRefs` and never copies it.
 *
 * PIN 3 ADDED THE OTHER TABLE TO THIS SAME FILE: `treeStore.ts`'s two keys are the same pick problem (`selectedKey` is
 * the folder the sidebar is on, `moveTargetKey` the destination a Move dialog is holding), the two ways a row can
 * leave are the same two names, and a second file spelling them again is D26 rule 2's failure mode. NOTES half
 * (`noteSelectionIsHidden`, `markingClearsThePick`, `noteSelectionClearedSentence`): read by `src/stores/notesStore.ts`,
 * printed by `src/components/NotesPanel.vue`. TREE half (`folderSelectionIsHidden`, `markingClearsTheTarget`,
 * `folderSelectionClearedSentence`): read by `src/stores/treeStore.ts`, printed by `src/components/TreePanel.vue`. Two
 * differences that are not details:
 *  - a marked folder the tree is still DRAWING keeps its pick (`treeStore.ts`'s `markNodeInactive` keeps the selection
 *    that was on it, and that state is what the folder `Restore` entry reads) while the notes table clears its pick on
 *    every load (D-8). So the folder question is asked against an INDEX (is this key in the model being adopted?) and
 *    the note question against a ROW LIST (is this id in the rows being shown): same rule, two shapes, because the two
 *    models are shaped differently.
 *  - the tree holds TWO picks and the notes table one, and only the sidebar's own pick gets a sentence. The Move
 *    target is cleared where it is held: a Move dialog with nothing picked already says so in its own shipped words
 *    (`Please select a folder to move into !`, `Please select a node on which to move !`), so this file adds no third
 *    sentence about it and re-words neither of those two.
 *
 * THE WORDING OF ALL SIX SENTENCES IS UNRULED (`docs/P5.2-PLAN.md` section 9 still holds the two `alert()` sentences
 * as a ruling the owner has not given, and no ruling has been given for either cleared-selection sentence either):
 * the four below are this assistant's words, pinned as words so they cannot drift silently, and the owner's to re-word.
 */

/** The two ways a picked row can leave the show, named once, in the order the pin names them. `hidden` is a load that
 *  no longer holds the row (the notes tick went off, the page moved, another folder was picked); `marked` is this
 *  application's own marking write taking the row out of the table. */
export type ClearedSelectionReason = 'hidden' | 'marked';

/** Did a load just take a MARKED picked row out of the rows the table is about to show?
 *
 *  `rowsOnShow` is the list the table is being handed, not the list it is holding, so the caller asks BEFORE it writes.
 *  The match is on the row KEY and never on object identity: a re-read hands the table fresh objects for the same ids
 *  (D-2, probe case D, `./useReReadAfterMarking.ts`), and a pick whose id survives in the new list has not lost its
 *  row. The flag read is `./deletedSelection.ts`'s, so a live row leaving the list answers false and stays silent. */
export function noteSelectionIsHidden(picked: Note | undefined, rowsOnShow: readonly Note[]): boolean {
  if (picked === undefined) {
    return false;
  }

  if (rowsOnShow.some((row) => row.id === picked.id)) {
    return false;
  }

  return noteRowIsDeleted(picked);
}

/** Is the row this store is marking out of the table the very row the pick names?
 *
 *  Ids only: `confirmDeleteNote` calls `removeRow` after `NoteService.deleteNote` answered, so this answer splices
 *  the row instead of patching it, and the client copy in the selection still carries the flag the request made old. */
export function markingClearsThePick(picked: Note | undefined, removedId: string | null): boolean {
  return picked !== undefined && removedId !== null && picked.id === removedId;
}

/** THE SENTENCE THE NOTES PANEL PRINTS, in the open, for the reason it is handed. Empty for no reason, which is what
 *  keeps the line absent when nothing left the table or when what left was a live row.
 *
 *  THE WORDING IS UNRULED, this assistant's, pinned as words so they cannot drift silently and the owner's to re-word.
 *  Each sentence says only what the two functions above measured - the note, and where its row went - and nothing
 *  above the row. */
export function noteSelectionClearedSentence(reason: ClearedSelectionReason | ''): string {
  /* `R8.3` group B moved the words of this pair to rows of `src/i18n/messages.ts` (`trash.cleared.noteGone.copy`,
   *  `.noteOffShow.copy`, `.folderGone.copy`, `.folderOffShow.copy`), asked here at the moment the panel prints them;
   *  the ENGLISH is letter for letter what this file's wording said, so nothing was re-worded, only moved. The
   *  ASCII-only rule holds of the `en` side only: the other locales carry accents, allowed for dictionary rows by
   *  `docs/P8-PLAN.md` section 19. */
  switch (reason) {
    case 'marked':
      return msg('trash.cleared.noteGone.copy');

    case 'hidden':
      return msg('trash.cleared.noteOffShow.copy');

    default:
      return '';
  }
}

/** Did the model the tree is adopting drop the MARKED folder this sidebar was picking?
 *
 *  The twin of `noteSelectionIsHidden`, asked against an index instead of a row list. `indexOnShow` is the model about
 *  to be adopted, so the caller asks BEFORE it writes: asking after can only see the new model and cannot tell a pick
 *  that left from a pick that never existed. The match is on the node KEY (`AppTreeNode.key` IS the backend node id,
 *  `src/mappers/nodeMapper.ts`, which is what closed D-7), and it has to be a key: `treeOps.buildTree` rebuilds every
 *  node object on every load, so a check on object identity would answer "it left" on every single re-read (D-2, probe
 *  case D). The flag read is `./deletedSelection.ts`'s `folderRowIsDeleted`, the one account of a marked folder that
 *  `folderStateLabel` prints `Deleted` from and both Move dialogs refuse a destination with, so no second spelling of
 *  it lives here. A LIVE folder the new model does not hold answers false, and `treeStore.loadTree` still drops its
 *  key: what it drops in silence is the sentence, not the clear. */
export function folderSelectionIsHidden(picked: AppTreeNode | null | undefined, indexOnShow: TreeIndex): boolean {
  if (picked === null || picked === undefined) {
    return false;
  }

  if (indexOnShow[picked.key] !== undefined) {
    return false;
  }

  return folderRowIsDeleted(picked);
}

/** Is the folder this application is marking the very folder a Move dialog is holding as its destination?
 *
 *  Keys, for the same reason `markingClearsThePick` is ids: `treeStore.markNodeInactive` is called after
 *  `NodeService.deleteNode` answered, and the node it patches still carries the flag the request made old. This is the
 *  case `treeStore.ts`'s own `removeNode` comment names as "the same class of bug as D-1" - a stale target - for the
 *  shape `removeNode` never sees, because a ticked tree marks the row rather than splicing it out. Whether a marked
 *  folder may be a DESTINATION at all is decided at the pick, by both pickers (`../browse/useBrowseTreeWiring.ts`'s
 *  `onMoveNoteSelect`, `../move/useMoveFolderDialog.ts`'s `onMoveFolderTargetSelect`); this answers what happens to a
 *  pick that was live when it was made and is marked while it is held. */
export function markingClearsTheTarget(target: AppTreeNode | null | undefined, markedKey: string): boolean {
  return target !== null && target !== undefined && target.key === markedKey;
}

/** THE SENTENCE THE TREE PANEL PRINTS, for the reason it is handed. Empty for no reason, which is what keeps the line
 *  absent when nothing left the tree or when what left was a live folder.
 *
 *  UNRULED, like its note twin above and for the same reason: this assistant's words, the owner's to re-word. Each
 *  names the folder, the moment it took and where its row went, and nothing above it - a row's own state is the only
 *  thing reasoned about. */
export function folderSelectionClearedSentence(reason: ClearedSelectionReason | ''): string {
  // `R8.3` group B, the same way as the note twin above: the words are rows of `src/i18n/messages.ts` now.
  switch (reason) {
    case 'marked':
      return msg('trash.cleared.folderGone.copy');

    case 'hidden':
      return msg('trash.cleared.folderOffShow.copy');

    default:
      return '';
  }
}
