import { NodeService } from '../../api/endpoints/nodeService';
import { NoteService } from '../../api/endpoints/noteService';
import { collectAllPages, MAX_PAGE_SIZE, TABLE_PAGE_SIZE } from '../../api/paging';
import { msg } from '../../i18n/messages';
import { useTrashStore } from '../../stores/trashStore';
import { useTreeStore } from '../../stores/treeStore';
import type { useNotesStore } from '../../stores/notesStore';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';
import { folderRowIsDeleted, noteRowIsDeleted } from './deletedSelection';
import { joinNotesPage, type NotesWindow } from './notesWindow';

/**
 * THE READING AND THE RESTORING HALF OF THE TRASH: the two feeds the trash panels draw (both walks of the
 * folder tree, the selected folder's note rows) and the two menu restore openers. A trash inside the browse
 * page fails into that page's own network dialog, as `../node/useNodeDialogs.ts` and
 * `../note/useNoteDialogs.ts` do. NO STATE OF ITS OWN (decision D26 rule 2): the two lists, the refusal
 * sentence and the network pair this file used to hold live in the store that owns them
 * (`src/stores/notesStore.ts`, `src/stores/treeStore.ts`, `src/stores/trashStore.ts`); the rest left with the
 * deleted dialog. Three hosts call it and each takes only what it asks - `./useBrowseTreeWiring.ts` and
 * `./useReReadAfterMarking.ts` the two READS, `./useBrowseRowWiring.ts` the two MENU openers - and using one
 * set of functions is not copying a name.
 *
 * WHICH ADDRESSES (item 21, ruling (c)1), unchanged: `GET /notenodes/inactive`, `GET /notes/inactive`,
 * `PATCH /notenodes/{id}/restore`, `PATCH /notes/{id}/restore` - no address changed, no new backend code.
 *
 * WHAT `active` MEANS ON A ROW (item 22): `active = false` is soft deleted, `active = true` is not, and the
 * flag is the only thing read off a row here; that retired item 21's ruling (d)1. The backend agrees -
 * `NoteRepository.findTrashNotes` reads `WHERE n.active = FALSE` - so the inactive answer is soft deletes
 * only. THE MARKED-FOLDER ASYMMETRY, measured not assumed: marking a folder marks NOTHING ELSE
 * (`NoteNodeService.deleteNodeById` keeps the row's identifier, name and parent), so a note under a marked
 * folder keeps `active = true`, is reached by selecting that folder, and needs no subtree work on a restore.
 * Rows that live only in history (item 18, the hard deletes the old code did) are named by no address this
 * application has, there is no purge, and a restore marks a row active.
 *
 * A FAILED RE-READ IS REPORTED, NOT SWALLOWED (`R8.3` GROUP E): the two reloads speak the dictionary rows
 * `trash.reread.folderRestore.copy` and `trash.reread.noteRestore.copy`, asked at call time in the two catch
 * blocks below - a literal in a catch is a word no language press can move. The `console.error` copies stay
 * English on purpose: developer copy, not what a user sees.
 */

/** What this half needs from its host, both names the hosts already have: the notes model (written after a
 *  restore, so the row that stopped being trash leaves the screen) and the browse page's own network-error
 *  opener, optional on purpose - the shipped `onNodeSelect` catch writes its copy first, then calls with none. */
export interface TrashPanelDeps {
  notesStore: ReturnType<typeof useNotesStore>;
  showNetworkError: (msg?: string) => void;
}

/** THE REFUSAL IDIOM, ruling (e)1, option 1: a refusal is allowed to come back and its own sentence reaches
 *  the user as a dialog (`src/components/RestoreRefusalDialog.vue`, mounted once in
 *  `src/components/BrowseOtherDialogs.vue` - ask 27). Not worked around, not reordered, not answered by a
 *  disabled button, and NOT a network failure: `src/components/NetworkErrorDialog.vue` draws `Refused` when an
 *  answer carried a sentence and the network wording when none arrived (`src/api/revisionAdoption.ts` decides,
 *  `src/api/client.ts` records), and `src/components/NotAuthorizedDialog.vue` is still the 403 pair only. The
 *  sentence is read out of a caught error as plain unknown values, without naming the request library - how
 *  `src/api/permissionRefusal.ts` stays out of the axios count. */
function readRefusalDetail(error: unknown): string {
  if (typeof error !== 'object' || error === null) {
    return '';
  }

  const response = (error as { response?: unknown }).response;

  if (typeof response !== 'object' || response === null) {
    return '';
  }

  const data = (response as { data?: unknown }).data;

  if (typeof data !== 'object' || data === null) {
    return '';
  }

  const detail = (data as { detail?: unknown }).detail;

  return typeof detail === 'string' ? detail : '';
}

/** A `NotesWindow` in the order `notesStore.applyLoadedNotes` wants them (rows, total, page): one three-dot
 *  call rather than three names repeated in the two reloads below, so the two reads cannot drift. */
function toStoreArgs(window: NotesWindow): [Note[], number, number] {
  return [window.rows, window.total, window.pageNumber];
}

export function useTrashPanel(deps: TrashPanelDeps) {
  const { notesStore, showNetworkError } = deps;
  const treeStore = useTreeStore();
  const trash = useTrashStore();

  /** THE TREE'S RECORDS: BOTH walks, every time, EVERY PAGE of both (P5.10) - each read page by page with
   *  `collectAllPages` until the answer says it has ended, because the sidebar tree is ONE model built from
   *  every folder (`src/stores/treeStore.ts`) and cannot be drawn a page of folders at a time. The tick decides
   *  what is SHOWN before the records reach the store: a hidden soft deleted folder is absent from the ONE tree
   *  model rather than merely un-rendered, which keeps it out of the Move-note dialog that renders that same
   *  array (D-1). `buildTree` needs no change; no answer is kept here. */
  const folderRecords = async (): Promise<NoteNode[]> => {
    const active = await collectAllPages((pageNumber) => NodeService.listActiveNodes(pageNumber, MAX_PAGE_SIZE));
    const deleted = await collectAllPages((pageNumber) => NodeService.listTrashNodes(pageNumber, MAX_PAGE_SIZE));

    return trash.showDeletedFolders ? [...active, ...deleted] : active;
  };

  /** THE NOTES TABLE'S ROWS: ONE PAGE of the selected folder's live rows, plus - only while the notes tick is
   *  on - that SAME folder's deleted rows in one continuous list (`joinNotesPage` owns the arithmetic).
   *  `pageNumber` is the page the table is on and the answer is a `NotesWindow`: the rows of that page and the
   *  size of the whole list, which is what the table's pager is drawn from. Narrowing the whole-application
   *  answer to this folder is ONE test, on `parentNotenodeId` (ask 19): the flag term left that test because the
   *  query behind `GET /notes/inactive` answers soft deletes only (item 22), so a whole row is a row that
   *  address cannot answer. THE COST P5.10 ADDED, named rather than smoothed: to know how many deleted rows
   *  this folder has, the trash answer is read to its end - it answers for the whole application, and nothing
   *  about a row names its folder until the rows are read. */
  const noteRows = async (key: string | null, pageNumber = 0): Promise<NotesWindow> => {
    if (key === null) {
      return { rows: [], total: 0, pageNumber };
    }

    const live = await NoteService.getNotesByParent(key, pageNumber, TABLE_PAGE_SIZE);
    const trashRows = await collectAllPages((trashPage) => NoteService.listTrashNotes(trashPage, MAX_PAGE_SIZE));
    const marked = trashRows.filter((row) => row.parentNotenodeId === key);

    return trash.showDeletedNotes
      ? joinNotesPage(live, marked, pageNumber, TABLE_PAGE_SIZE)
      : { rows: live.content, total: live.totalElements, pageNumber };
  };

  /** Is this tree key a folder the delete marked? Read off the row the backend answered (`AppTreeNode.data`),
   *  which the tree holds only while the tick is on: the store answers `null` for a key it lacks. The flag read
   *  itself lives in `./deletedSelection.ts` (ask 29), the ONE account shared with the `Node` group's grey-outs. */
  const isDeletedFolder = (key: string): boolean => folderRowIsDeleted(treeStore.index[key]);

  // Both restores share the refusal idiom documented on `readRefusalDetail`: the store is cleared first, a
  // `detail` from the answer wins, and only an answer with no sentence at all reaches the network dialog.
  const restoreFolder = async (key: string): Promise<boolean> => {
    trash.setFolderRestoreRefusal('');

    // P5.7 (docs/P5-PLAN.md section 6 row 5): the restore names the counter this client read the row at, and
    // the folder the tree holds IS the row it read - `treeStore.index[key].data` is the `NoteNode` the sidebar
    // renders (its note twin reads the claim off the picked row). A key the tree lacks has no counter to name,
    // and a wrong claim is a 409 or a 404 here, never an overwrite: guessing one is the mistake to avoid.
    const claimed = treeStore.index[key]?.data?.revision ?? 0;

    try {
      await NodeService.restoreNode(key, claimed);

      return true;
    } catch (error) {
      console.error('Error restoring folder:', error);

      const detail = readRefusalDetail(error);

      if (detail) {
        trash.setFolderRestoreRefusal(detail);

        return false;
      }

      // `R8.3` group G: the row `dialog.networkError.restoreFolderFailedPrefix.copy` ends at `(id=` and the
      // key follows here (its note twin below). The refusal above is the BACKEND's sentence, not this one.
      showNetworkError(msg('dialog.networkError.restoreFolderFailedPrefix.copy') + key + ')');

      return false;
    }
  };

  const restoreNote = async (row: Note): Promise<boolean> => {
    trash.setNoteRestoreRefusal('');

    try {
      await NoteService.restoreNote(row.id, row.revision);

      return true;
    } catch (error) {
      console.error('Error restoring note:', error);

      const detail = readRefusalDetail(error);

      if (detail) {
        trash.setNoteRestoreRefusal(detail);

        return false;
      }

      // `R8.3` group G: the note twin of the row above, `dialog.networkError.restoreNoteFailedPrefix.copy`.
      showNetworkError(msg('dialog.networkError.restoreNoteFailedPrefix.copy') + row.id + ')');

      return false;
    }
  };

  /** Bring one folder back, then re-read - the re-read is the point: the row stops being marked, so the tree
   *  has to be walked again to reach it, which is also what makes its children reachable (the walk goes only
   *  through a folder that is active). A failed re-read speaks the header's rule, in `trash.reread.*`. */
  const restoreFolderAndReload = async (key: string): Promise<void> => {
    if (!(await restoreFolder(key))) {
      return;
    }

    try {
      treeStore.loadTree(await folderRecords());

      notesStore.applyLoadedNotes(...toStoreArgs(await noteRows(key, notesStore.pageNumber)));
    } catch (error) {
      console.error('Error re-reading after restoring a folder:', error);

      showNetworkError(msg('trash.reread.folderRestore.copy'));
    }
  };

  /** Bring one note back, then re-read its rows: it leaves the table because it is no longer trash, and this
   *  file keeps no private account of a flag the database owns. */
  const restoreNoteAndReload = async (row: Note): Promise<void> => {
    if (!(await restoreNote(row))) {
      return;
    }

    try {
      notesStore.applyLoadedNotes(...toStoreArgs(await noteRows(treeStore.selectedKey, notesStore.pageNumber)));
    } catch (error) {
      console.error('Error re-reading after restoring a note:', error);

      showNetworkError(msg('trash.reread.noteRestore.copy'));
    }
  };

  /** THE `Node` MENU ENTRY: selecting a soft deleted folder is a SELECTION that writes nothing, so this entry
   *  is the one place a folder comes back. Guarded the way the two `History` entries are, which is what the
   *  tick bought: with it on a marked folder IS selectable, and nothing picked or a live folder picked answers
   *  nothing. */
  const handleNodeRestore = () => {
    // REMAINS row 3 item 3 (console strip): 2 debug console.log lines left here; 0 behavior moved beyond printing.
    const key = treeStore.selectedKey;

    if (key === null || !isDeletedFolder(key)) {
      return;
    }

    void restoreFolderAndReload(key);
  };

  /** THE `Note` MENU ENTRY, its twin: the notes table's own selection, deleted row or nothing. */
  const handleNoteRestore = () => {
    const row = notesStore.selected[0];

    if (!noteRowIsDeleted(row)) {
      return;
    }

    void restoreNoteAndReload(row);
  };

  return { folderRecords, noteRows, handleNodeRestore, handleNoteRestore };
}
