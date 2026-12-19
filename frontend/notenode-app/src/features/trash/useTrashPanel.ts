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
 * THE READING AND THE RESTORING HALF OF THE TRASH, re-hosted 2026-10-26 on your word ("I want to make a drastic
 * change, I want to add a checkbox for both the node panel and the note panel to show deleted item, and you can click
 * on it and restore (also in the menu) and you remove me the dialog for the trash, I don't like that at all"). What the
 * re-hosting changed is its host - the two wiring files that own the two panels it feeds call it - and that it owns NO
 * STATE AT ALL: every name it used to hold (the two lists, the refusal sentence, its own network pair) moved to the
 * owner that already had it (`src/stores/notesStore.ts`, `src/stores/treeStore.ts`, `src/stores/trashStore.ts`) or went
 * away with the dialog, that network pair included: a trash living inside the browse page fails into the browse page's
 * own network dialog exactly as `../node/useNodeDialogs.ts` and `../note/useNoteDialogs.ts` do.
 *
 * WHY THAT IS NOT A SECOND OWNER OF ANYTHING (decision D26 rule 2): this file declares no `ref`, no `computed`, no
 * state. It reaches the stores its actions belong to (`useTreeStore()`, `useTrashStore()`) the way `../ui/useMenu.ts`
 * reaches `useSessionStore()`, which is already the shape of this tree. Two hosts call it and each takes only what it
 * asks - `./useBrowseTreeWiring.ts` the two READS, `./useBrowseRowWiring.ts` the two MENU openers - and two uses of one
 * set of functions is not two copies of a name, because there is nothing here that could be copied.
 *
 * WHICH ADDRESSES, unchanged (item 21, ruling (c)1): `GET /notenodes/inactive`, `GET /notes/inactive`,
 * `PATCH /notenodes/{id}/restore`, `PATCH /notes/{id}/restore` - no shipped address changed, no new backend code.
 *
 * WHAT `active` MEANS ON A ROW, re-ruled 2026-10-27 by your word (item 22): "it is not a problem active = true, the
 * note or the node is not deleted, if active = false it is soft deleted and that's it". The flag is the row's own state
 * and the only thing this file reads about a row. It replaces item 21's ruling (d)1, so `Under a deleted folder` left
 * `./trashLabels.ts`, and since 2026-10-27 the backend agrees: `NoteRepository.findTrashNotes` reads
 * `WHERE n.active = FALSE`, so `GET /notes/inactive` answers soft deleted rows only.
 *
 * WHAT DELETING A FOLDER DOES TO ITS NOTES, measured not assumed: marking a folder marks NOTHING ELSE
 * (`NoteNodeService.deleteNodeById` keeps the row's identifier, name and parent), so a note under a marked folder keeps
 * `active = true` - not deleted on this ruling - reached by selecting that folder, no subtree work on a restore.
 *
 * WHAT IT CANNOT PROMISE, unchanged: this is not everything ever deleted. The rows that exist only in history - 5
 * notes and 3 folders, item 18, left by the hard deletes the old code did - are named by no address this application
 * has, there is no purge and no delete-for-good path on your ruling of 2026-10-25, and a restore marks a row active.
 *
 * ADDED 2026-11-07 (`R8.3`, GROUP E -- the owner's word naming the last whole group of this row's string job): the two
 * sentences both reloads speak when the restore succeeded and the re-read after it did not are no longer spelled here.
 * They are the rows `trash.reread.folderRestore.copy` and `trash.reread.noteRestore.copy` of `src/i18n/messages.ts`,
 * asked at CALL time in the two catch blocks below -- a literal in a catch is a word a language press cannot move, and
 * this file's own claim (a failed re-read is REPORTED and not swallowed) stands exactly as it was written. NO STATE
 * JOINED THIS FILE over that move: it still declares no `ref`, no `computed` and no `Notify`, and the one import this
 * act adds asks the dictionary rather than holding a copy.
 */

/** What this half needs from its host, both names of which both hosts already have: the notes model (written after a
 *  restore, so the row that stopped being trash leaves the screen) and the browse page's own network-error opener,
 *  handed exactly as the two dialog composers are handed it - optional argument on purpose, because the shipped
 *  `onNodeSelect` catch writes its own copy first and then calls this with nothing. */
export interface TrashPanelDeps {
  notesStore: ReturnType<typeof useNotesStore>;
  showNetworkError: (msg?: string) => void;
}

/** The `detail` of a refused answer, read out of a caught error without naming the request library. `detail` is where
 *  this application puts the sentence it means (the ruling of 2026-10-25 that folded every failure into one shape), and
 *  reading it as plain unknown values is how `src/api/permissionRefusal.ts` stays out of the axios count. */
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

/** A `NotesWindow` handed to `notesStore.applyLoadedNotes` in the order that action wants them (rows, total, page).
 *  A three-dot call rather than three names repeated in the two reloads below, so the two reads cannot drift. */
function toStoreArgs(window: NotesWindow): [Note[], number, number] {
  return [window.rows, window.total, window.pageNumber];
}

export function useTrashPanel(deps: TrashPanelDeps) {
  const { notesStore, showNetworkError } = deps;
  const treeStore = useTreeStore();
  const trash = useTrashStore();

  /** THE TREE'S RECORDS: BOTH walks, every time, EVERY PAGE of both (your word 2026-10-27: "you retrieve all and you
   *  just show or hide"; P5.10 adds "and every page of both"). `GET /notenodes/active` and `GET /notenodes/inactive`
   *  answer pages now, so each walk is read page by page with `collectAllPages` until the answer says it has ended -
   *  the sidebar tree is ONE model built from every folder (`src/stores/treeStore.ts`) and cannot be drawn a page of
   *  folders at a time. The tick decides what is SHOWN, and it decides BEFORE the records reach the store: a hidden soft
   *  deleted folder is absent from the ONE tree model rather than merely un-rendered - which keeps it out of the
   *  Move-note dialog that renders that same array (D-1). `buildTree` needs no change: it still takes an array, and
   *  `collectAllPages` is what hands it one. */
  const folderRecords = async (): Promise<NoteNode[]> => {
    const active = await collectAllPages((pageNumber) => NodeService.listActiveNodes(pageNumber, MAX_PAGE_SIZE));
    const deleted = await collectAllPages((pageNumber) => NodeService.listTrashNodes(pageNumber, MAX_PAGE_SIZE));

    return trash.showDeletedFolders ? [...active, ...deleted] : active;
  };

  /** THE NOTES TABLE'S ROWS: ONE PAGE of the selected folder's live rows, plus - only while the notes tick is on -
   *  that SAME folder's deleted rows, in one continuous list (`joinNotesPage` says the arithmetic and the ruling it
   *  implements). `pageNumber` is the page the table is on and the answer is a `NotesWindow`: the rows of that page and
   *  the size of the whole list, which is what the table's pager is drawn from.
   *
   *  Narrowing the whole-application trash answer to this folder is ONE test, on `parentNotenodeId`: ASK 19 (2026-10-28,
   *  your word) took the flag term out of the filter, because the query behind `GET /notes/inactive` reads
   *  `WHERE n.active = FALSE` since 2026-10-27 and a whole row is therefore a row this address cannot answer. The two
   *  halves still cannot overlap: `getNotesByParent` answers active rows, this half inactive ones. THE COST P5.10
   *  ADDED, named rather than smoothed: to know how many deleted rows this folder has, the trash answer is read to its
   *  end - that address answers for the whole application and nothing about a row names its folder until the rows are
   *  read. The cost of scoping per node, unchanged from before: a soft deleted note whose folder is out of the tree is
   *  reachable from no selection, while the tree shows every soft deleted folder. */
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

  /** Is this tree key a folder the delete marked? Read off the row the backend answered (`AppTreeNode.data`): a marked
   *  folder is in the tree only while the tick is on, and the store answers `null` for a key the tree does not have.
   *  ASK 29 (2026-10-28) moved the flag read itself to `./deletedSelection.ts`, which is now the ONE account both this
   *  guard and the `Node` group's grey-outs ask. */
  const isDeletedFolder = (key: string): boolean => folderRowIsDeleted(treeStore.index[key]);

  /** THE REFUSAL, ruling (e)1 (your option 1), unchanged in substance, moved in place since: the 409 is allowed to
   *  come back and its own sentence reaches the user as a dialog (`src/components/RestoreRefusalDialog.vue`, mounted
   *  once in `src/components/BrowseOtherDialogs.vue` - ask 27, 2026-10-28) where it used to print as a caption line
   *  under the panel. Not worked around, not reordered here, not answered by a disabled button, and NOT a network
   *  failure: since 2026-10-31 `src/components/NetworkErrorDialog.vue` draws `Refused` when an answer carried a sentence
   *  and the network wording when none arrived (`src/api/revisionAdoption.ts` decides, `src/api/client.ts` records),
   *  and `src/components/NotAuthorizedDialog.vue` is still the 403 pair only - a restore refusal is neither. */
  const restoreFolder = async (key: string): Promise<boolean> => {
    trash.setFolderRestoreRefusal('');

    // P5.7 (docs/P5-PLAN.md section 6 row 5, your words "Both" and "all of them"): the restore names the counter this
    // client read the folder at, and the folder the tree holds IS the row it read - `treeStore.index[key].data` is the
    // same `NoteNode` the sidebar renders and the trash list was built from. A key the tree no longer has has no
    // counter to name, and the number sent then can only ever REFUSE something: a wrong claim is a 409 or a 404 on this
    // application, never an overwrite. That is the whole safety of this piece, and it is why guessing a counter is the
    // one mistake this design cannot make.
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

      // KEYED 2026-11-07 (the owner's "Finish all the sentences remaining", census #4's group G): the row
      // `dialog.networkError.restoreFolderFailedPrefix.copy` ends at `(id=` and the folder key follows here. It sits beside
      // the `trash.reread.*` rows this file already asks; the refusal above it is the BACKEND's sentence and stays its own.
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

      // KEYED 2026-11-07 (the same act): the note twin of the row above, `dialog.networkError.restoreNoteFailedPrefix.copy`.
      showNetworkError(msg('dialog.networkError.restoreNoteFailedPrefix.copy') + row.id + ')');

      return false;
    }
  };

  /** Bring one folder back, then re-read. The re-read is the point: the row stops being marked, so the tree has to be
   *  walked again and the row that was clicked has to be reached - which is also what makes its children reachable,
   *  because the walk only goes through a folder that is active. A failed re-read is reported and NOT swallowed: the
   *  restore happened, and a tree that still shows the folder as deleted would be a lie either way. */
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

  /** Bring one note back, then re-read the rows. The row leaves the table because the row is no longer trash, and a
   *  list that kept showing it would be this file keeping its own account of a flag the database owns. */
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

  /** THE `Node` MENU ENTRY (your words "and you can click on it and restore (also in the menu)", read together with
   *  your word of 2026-10-27 that selecting a soft deleted folder is a SELECTION that writes nothing, so this entry is
   *  the one place a folder comes back). Guarded the way the two `History` entries are, which is what the checkbox
   *  bought: a soft deleted folder used to be unreachable from a selection, which is why the committed `Trash` entries
   *  carried no guard. With the tick on it IS selectable; nothing picked, or a live one picked, answers nothing. */
  const handleNodeRestore = () => {
    // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 2 debug console.log lines removed here; 0 behavior moved beyond the printing.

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
