import { msg } from '../../i18n/messages';
import { useNotesStore } from '../../stores/notesStore';
import { useTreeStore } from '../../stores/treeStore';
import { useTrashPanel } from './useTrashPanel';
import type { NotesWindow } from './notesWindow';

/**
 * THE RE-READ A MARKING DELETE OWES (docs/P5-PLAN.md section 2 item 27; owner ruling 2026-10-30, option (b):
 * "b is the maintanable way to do it").
 *
 * WHY: both deletes write `SET active = FALSE, revision = :next`, so a marked row carries a counter ONE HIGHER than
 * its own delete named. With the show-deleted checkbox on, the two delete handlers keep the row on screen and patch
 * only its flag, so `./useTrashPanel.ts` reads a restore's claim off the pre-delete counter and the server answers
 * 409 - a refusal the app causes to itself, on its own happy path. Adopting the new counter into the kept row was
 * REJECTED on the owner's word. The ruled answer, here: READ THE ROW AGAIN FROM THE SERVER, the way a restore
 * already does.
 *
 * WHAT "RE-READ" MEANS: only reads the application already makes, through the file that already owns them -
 * `folderRecords()` (both folder walks) and `noteRows(key, page)` (the selected folder's live page plus, with the
 * notes checkbox on, its marked rows), destructured out of `./useTrashPanel.ts` exactly as
 * `../browse/useBrowseTreeWiring.ts` and `../browse/useBrowseRowWiring.ts` destructure them. No endpoint module, no
 * address: nothing here can drift from the panel's account. Folder: rebuild the tree, then that folder's rows.
 * Note: the notes half on its own.
 *
 * COST, MEASURED ON THIS TREE: four requests per folder marking-delete (both walks, the selected folder's note
 * page, the whole-app marked-note list) and two per note marking-delete (that page and the marked-note list). The
 * plan's cost line counted two and one; these are what the two reads actually issue.
 *
 * IT DOES NOT: patch a counter, adopt anything, or retry the delete - a row handed over is a row the server
 * described. Called ONLY from the checkbox-on half of the two delete handlers (a checkbox-off delete already leaves
 * the model, so its next read comes from the server anyway). A row in ANOTHER window is still genuinely stale and
 * still must be refused; only self-caused staleness is removed.
 *
 * FAILURE: the delete already succeeded, so a failed re-read is reported as a failed RE-READ, named by table,
 * through the browse page's own network dialog - never as a failed delete, never silently. The delete's flag patch
 * stays.
 *
 * TEST-PINNED CONSEQUENCE: `./notesWindow.ts` puts a folder's live rows FIRST and its marked rows after, so a note
 * the delete marked moves to the end of the table - the application's own paging order, the one a restore already
 * obeys; the test under this file's own name pins it. The selection carries onto the fresh rows on purpose (owner
 * 2026-10-27: "only if the user click on restore"; `../note/useNoteNewAndDeleteDialogs.test.ts` pins the state
 * that makes `Restore` one click, and the fresh counter rides the fresh row). Folder side: `treeStore.loadTree`
 * leaves the selection where it was.
 *
 * 2026-11-07 (`R8.3` GROUP E): the two failure sentences are dictionary rows
 * `trash.reread.folderDelete.copy` / `trash.reread.noteDelete.copy`, asked AT CATCH time by the two catch blocks
 * below - a literal in a catch is fixed at import time, so a language press could not move it. The MEANING (the
 * write succeeded, the re-read did not, which table) is still owned here; the `console.error` lines stay English,
 * for the developer's console.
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
