import { msg } from '../../i18n/messages';
import type { Note } from '../../models/Note';
import type { AppTreeNode, TreeIndex } from '../../models/TreeNode';

import { folderRowIsDeleted, noteRowIsDeleted } from './deletedSelection';

/**
 * P5.2 ROW 1 PINS 2+3 (2026-11-02, docs/P5.2-PLAN.md sec 10 item 2): the one account of whether a table's
 * selection may outlive the row it picked, and what the panel prints when it cannot, for both tables. Measured
 * defect: a selection survived its row being hidden, so a menu could act on a selection not on show. Before the
 * pin the two writes below disagreed about the CLEAR and said nothing.
 *
 * ONE FILE (D26 rule 2): the writes that end a selection (`notesStore.ts`'s `applyLoadedNotes` and `removeRow`)
 * ask the questions here; `NotesPanel.vue` prints the answer.
 *
 * NOT a rule for marked rows STILL ON SHOW: those keep their pick (`./useReReadAfterMarking.ts` - the `Restore`
 * entry reads it, and `./deletedSelection.ts`'s `noteActionIsBlocked` already makes it inert for new writes).
 * This file covers a row that LEFT the show only, and writes no second blocking account.
 *
 * WHY TWO QUESTIONS PER TABLE: a load answers only by comparing the pick with the rows about to be shown, and
 * there the deleted flag IS the question (a live row that left has been cleared in silence since D-8, `P4.3b`);
 * a marking write answers by identity - that answer REMOVES the row rather than patching it, so the client copy
 * still reads `active: true`, and reading the flag there would answer from a copy not told it was deleted.
 *
 * NO requests, `axios` imports, `/api` literals, URL strings or store reads here - `src/api/client.test.ts` reads
 * this file as text in its sweep of files outside `src/api`. State lives in `notesStore.ts` / `treeStore.ts`, the
 * only writers; the panels read it through `storeToRefs` and never copy it.
 *
 * PIN 3 added the tree half (`treeStore.ts`'s `selectedKey` - the folder the sidebar is on - and `moveTargetKey`
 * - the destination a Move dialog holds): same two leave-ways, so a second file would be D26 rule 2's failure
 * mode. NOTES: `noteSelectionIsHidden` / `markingClearsThePick` / `noteSelectionClearedSentence`, read by
 * `notesStore.ts`, printed by `NotesPanel.vue`. TREE: `folderSelectionIsHidden` / `markingClearsTheTarget` /
 * `folderSelectionClearedSentence`, read by `treeStore.ts`, printed by `TreePanel.vue`. Two non-details:
 *  - a marked folder the tree still DRAWS keeps its pick (`markNodeInactive` keeps it; the folder `Restore` entry
 *    reads it) while notes clears on every load (D-8). So the folder question is asked against an INDEX and the
 *    note question against a ROW LIST: same rule, two shapes, because the models are shaped differently.
 *  - the tree holds TWO picks, notes one, and only the sidebar's pick gets a sentence. The Move target is cleared
 *    where it is held: the Move dialogs already ship their own empty-pick words (`Please select a folder to move
 *    into !`, `Please select a node on which to move !`), so no third sentence and neither re-worded.
 *
 * THE WORDING OF ALL SIX SENTENCES IS UNRULED (`docs/P5.2-PLAN.md` sec 9 holds the two `alert()` sentences as a
 * ruling the owner has not given; no ruling for the cleared-selection sentences either): the four below are this
 * assistant's words, pinned as words so they cannot drift silently, and the owner's to re-word.
 */

/** The two ways a picked row can leave the show, in the order the pin names them. `hidden` is a load that no
 *  longer holds the row; `marked` is this application's own marking write taking the row out of the table. */
export type ClearedSelectionReason = 'hidden' | 'marked';

/** Did a load just take a MARKED picked row out of the rows the table is about to show?
 *
 *  `rowsOnShow` is the list being handed over, not the list held, so the caller asks BEFORE it writes. Match on
 *  the row KEY, never object identity: a re-read hands fresh objects for the same ids (D-2, probe case D,
 *  `./useReReadAfterMarking.ts`), and a pick whose id survives has not lost its row. The flag read is
 *  `./deletedSelection.ts`'s, so a live row leaving the list answers false and stays silent. */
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
 *  Ids only: `confirmDeleteNote` calls `removeRow` after `NoteService.deleteNote` answered, so the answer splices
 *  the row instead of patching it, and the client copy in the selection still carries the old flag. */
export function markingClearsThePick(picked: Note | undefined, removedId: string | null): boolean {
  return picked !== undefined && removedId !== null && picked.id === removedId;
}

/** THE SENTENCE THE NOTES PANEL PRINTS, in the open, for the reason handed. Empty for no reason - what keeps the
 *  line absent when nothing left the table or what left was a live row.
 *
 *  UNRULED wording, this assistant's, pinned so it cannot drift silently, the owner's to re-word. Each sentence
 *  says only what the two functions above measured - the note, and where its row went - and nothing above the row. */
export function noteSelectionClearedSentence(reason: ClearedSelectionReason | ''): string {
  /* `R8.3` group B (2026-11-07) moved the words to rows of `src/i18n/messages.ts` (`trash.cleared.noteGone.copy`,
   *  `.noteOffShow.copy`, `.folderGone.copy`, `.folderOffShow.copy`), asked here when the panel prints them; the
   *  ENGLISH is letter for letter what this file said, nothing re-worded. ASCII-only holds of the `en` side only:
   *  other locales carry accents, allowed for dictionary rows by `docs/P8-PLAN.md` sec 19. */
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
 *  Twin of `noteSelectionIsHidden`, against an index instead of a row list. `indexOnShow` is the model about to be
 *  adopted, so the caller asks BEFORE it writes: asking after cannot tell a pick that left from one that never
 *  existed. Match on the node KEY (`AppTreeNode.key` IS the backend node id, `src/mappers/nodeMapper.ts`, which
 *  closed D-7), and it has to be a key: `treeOps.buildTree` rebuilds every node object on every load, so an
 *  identity check would answer "it left" on every re-read (D-2, probe case D). The flag read is
 *  `./deletedSelection.ts`'s `folderRowIsDeleted` - the one account `folderStateLabel` prints `Deleted` from and
 *  both Move dialogs refuse a destination with - so no second spelling lives here. A LIVE folder the new model
 *  drops answers false and `treeStore.loadTree` still drops its key: what drops in silence is the sentence, not
 *  the clear. */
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
 *  Keys, for the reason `markingClearsThePick` is ids: `treeStore.markNodeInactive` runs after
 *  `NodeService.deleteNode` answered, and the node it patches still carries the old flag. This is the case
 *  `treeStore.ts`'s `removeNode` comment names as "the same class of bug as D-1" - a stale target - for the shape
 *  `removeNode` never sees, because a ticked tree marks the row rather than splicing it out. Whether a marked
 *  folder may be a DESTINATION at all is decided at the pick, by both pickers (`useBrowseTreeWiring.ts`'s
 *  `onMoveNoteSelect`, `useMoveFolderDialog.ts`'s `onMoveFolderTargetSelect`); this answers what happens to a pick
 *  that was live when made and is marked while held. */
export function markingClearsTheTarget(target: AppTreeNode | null | undefined, markedKey: string): boolean {
  return target !== null && target !== undefined && target.key === markedKey;
}

/** THE SENTENCE THE TREE PANEL PRINTS, for the reason handed. Empty for no reason - what keeps the line absent
 *  when nothing left the tree or what left was a live folder.
 *
 *  UNRULED like its note twin, same reason: this assistant's words, the owner's to re-word. Each names the folder,
 *  the moment it took and where its row went, and nothing above it - a row's own state is the only thing reasoned
 *  about. */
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
