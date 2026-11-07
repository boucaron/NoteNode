import { msg } from '../../i18n/messages';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import { useTrashPanel } from './useTrashPanel';
import type { NotesWindow } from './notesWindow';

/**
 * THE RE-READ A MARKING DELETE OWES (docs/P5-PLAN.md section 2 item 27, your word of 2026-10-30: "b is the maintanable
 * way to do it").
 *
 * WHY THIS FILE EXISTS AT ALL. A delete is a WRITE on the row it marks: the backend statements behind both deletes read
 * `SET active = FALSE, revision = :next`, so a marked note or folder carries a counter ONE HIGHER than the one its own
 * delete named. While a show-deleted checkbox is on, the two delete handlers keep the row on the screen and patch only
 * its flag, so the row on screen keeps the counter it had BEFORE that delete - and `./useTrashPanel.ts` reads a
 * restore's claim off that very row. The user's own `Restore` therefore names a number their own delete made old, and
 * the server answers 409: a refusal the app causes to itself, on its own happy path. Two ways to pay it back were put to
 * you. Adopting the new counter into the kept row was REJECTED on your word. The ruled answer is the one here: READ THE
 * ROW AGAIN FROM THE SERVER, the way a restore already does.
 *
 * WHAT "RE-READ" MEANS HERE, in the words that plan item names. Only the reads the application already makes, through
 * the file that already owns them: `folderRecords()` (both folder walks) and `noteRows(key, page)` (the selected
 * folder's live page plus, while the notes checkbox is on, its marked rows), both destructured out of `./useTrashPanel.ts`
 * exactly as `../browse/useBrowseTreeWiring.ts` and `../browse/useBrowseRowWiring.ts` destructure them. This file makes
 * no request of its own and copies no read: it imports no endpoint module and no address, and there is nothing here that
 * could drift from the panel's own account. For a folder the re-read is the two halves a restore already does - rebuild
 * the tree, then re-read that folder's rows; for a note it is the notes half on its own.
 *
 * WHAT IT COSTS, MEASURED ON THIS TREE AND NOT ESTIMATED. Four requests per folder marking-delete: the active folder
 * walk, the marked-folder walk, the selected folder's note page, and the whole-application marked-note list the note
 * window has to read to its end before it can count this folder's share. Two per note marking-delete: that note page
 * and that same marked-note list. The plan's cost line counted two and one; the numbers here are what the two reads
 * actually issue, and they are written in both places. Nothing else about this job is a guess.
 *
 * WHAT IT DELIBERATELY DOES NOT DO. It does not patch a counter, it does not adopt anything, and it does not retry the
 * delete - a row this file hands over is a row the server described. It is called ONLY from the checkbox-on half of the
 * two delete handlers, because a checkbox-off delete is already safe: the row leaves the model and the next read of it
 * comes from the server anyway. And a row in ANOTHER window is still genuinely stale and still must be refused: this
 * file removes only the staleness a session causes to itself.
 *
 * WHAT A FAILURE LOOKS LIKE. The delete already succeeded, so a re-read that fails is reported as what it is -
 * `Failed to re-read after deleting a folder` - through the browse page's own network dialog, never as a failed delete
 * and never silently. The flag patch the delete handler already made stays, so the screen keeps the honest-enough
 * picture it had before the read.
 *
 * THE ONE CONSEQUENCE A TEST PINS RATHER THAN HIDES. A re-read hands the notes table what the server says, and
 * `./notesWindow.ts` puts a folder's live rows FIRST and its marked rows after them. So a note the delete marked moves
 * to the end of the table instead of keeping the place it had - that is the application's own paging order, the one a
 * restore already obeys, and the test under this file's own name says so in the open. The table's selection is carried
 * over onto the fresh row on purpose: your word of 2026-10-27 ("only if the user click on restore") and the test in
 * `../note/useNoteNewAndDeleteDialogs.test.ts` both fix the state that makes `Restore` one click and not a reload and a
 * hunt, and the row that has to be one click away is the one carrying the fresh counter. On the folder side there is
 * nothing to carry: `treeStore.loadTree` leaves the selection where it was.
 *
 * ADDED 2026-11-07 (`R8.3`, GROUP E -- the owner's word naming the last whole group of this row's string job). The two
 * sentences named above are no longer spelled here: they are the rows `trash.reread.folderDelete.copy` and
 * `trash.reread.noteDelete.copy` of `src/i18n/messages.ts`, asked at CALL time by the two catch blocks below. WHY THE
 * SPELLING LEFT AND THE RULE DID NOT: a literal in a catch is a word fixed at import time, so a language press could
 * not move it, while the sentence's MEANING -- the write succeeded, the re-read did not, say which table -- is still
 * owned here exactly as the paragraph above describes it. The `console.error` lines stay as they are: they are what a
 * developer reads in a console, not what a user sees on a screen.
 */

export interface MarkingReReadDeps {
  /** The browse page's own network-error opener, handed in the shape the two delete handlers already carry it in
   *  (`(message: string) => void`): a re-read that gets no answer lands there, with its own sentence. */
  showNetworkError: (message: string) => void;
}

/** The two re-reads, one per table. Each answers a promise, never throws, and never writes a counter of its own. */
export function useReReadAfterMarking(deps: MarkingReReadDeps) {
  const { showNetworkError } = deps;

  /* The two stores are REACHED, not handed in - the same reach `./useTrashPanel.ts` uses for `useTreeStore()` and
     `useTrashStore()` and `../ui/useMenu.ts` uses for the session store. Pinia gives every caller of one store the same
     instance, so this file is a second CALLER of the tree and the rows and never a second OWNER of them, and the two
     delete handlers' dependency lists - which their own tests fix - gain nothing. */
  const treeStore = useTreeStore();
  const notesStore = useNotesStore();

  /** The two reads, asked for and not re-made. Only the two the panel already hands its other two hosts is taken; the
   *  panel's restore half and its flag guards are left where they are and are not reached from here. The one adapter is
   *  the two shapes of this same opener meeting: the panel's own dep (`TrashPanelDeps`) lets its caller hand no argument
   *  at all, and this file's dep is the shape the two delete handlers already carry, which always names a message. */
  const { folderRecords, noteRows } = useTrashPanel({
    notesStore,
    showNetworkError: (message) => showNetworkError(message ?? ''),
  });

  /** One hand-off of a note window into the store that draws the table's pager, spelled ONCE so the two re-reads below
   *  cannot hand the same four names in two different orders. */
  const applyWindow = (window: NotesWindow): void => {
    notesStore.applyLoadedNotes(window.rows, window.total, window.pageNumber);
  };

  /** A folder the delete marked, re-read the way a restore re-reads it: both folder walks back into the one tree model,
   *  then that folder's note rows. The marked folder is in the tree only because the checkbox is on, which is the only
   *  case a caller of this is in. */
  const reReadAfterFolderMarking = async (): Promise<void> => {
    try {
      treeStore.loadTree(await folderRecords());
      applyWindow(await noteRows(treeStore.selectedKey, notesStore.pageNumber));
    } catch (error) {
      console.error('Error re-reading after deleting a folder:', error);

      showNetworkError(msg('trash.reread.folderDelete.copy'));
    }
  };

  /** A note the delete marked, re-read the way a restore re-reads the rows: the page the table is on, asked again.
   *  The selection is moved onto the fresh rows that hold the same ids, because the table's selection is what the
   *  `Restore` menu entry reads and the row it must point at is now the one the server described. */
  const reReadAfterNoteMarking = async (): Promise<void> => {
    try {
      const selectedIds = notesStore.selected.map((row) => row.id);
      const window = await noteRows(treeStore.selectedKey, notesStore.pageNumber);

      applyWindow(window);

      if (selectedIds.length > 0) {
        notesStore.setSelected(window.rows.filter((row) => selectedIds.includes(row.id)));
      }
    } catch (error) {
      console.error('Error re-reading after deleting a note:', error);

      showNetworkError(msg('trash.reread.noteDelete.copy'));
    }
  };

  return { reReadAfterFolderMarking, reReadAfterNoteMarking };
}
