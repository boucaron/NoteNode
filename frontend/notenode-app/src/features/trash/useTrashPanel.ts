import { ref, type Ref } from 'vue';
import type { QTableColumn } from 'quasar';

import { NoteService } from '../../api/endpoints/noteService';
import { NodeService } from '../../api/endpoints/nodeService';
import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';

import { buildFolderTrashColumns, buildNoteTrashColumns } from './trashColumns';
import type { TrashTarget } from './useTrash';

/**
 * THE READING AND THE RESTORING HALF OF THE TRASH DIALOG (2026-10-26, `docs/P5-PLAN.md` item 21, rulings (c)1, (d)1 and
 * (e)1 - all the user's word). It owns the two lists, the two requests that fill them, the restore of one row, and the
 * one sentence a refused restore writes. `./useTrash.ts` owns the opening, `./TrashDialog.vue` owns the markup, and
 * `./trashColumns.ts` owns the shape of the two tables - a split this file owed rather than chose: with its columns
 * inside it it measured 277 lines against the 250-line budget for a non-test source file (decision **D20**), and the
 * answer this project has given that measurement every time is a smaller file.
 *
 * WHY BOTH LISTS ARE LOADED EVEN THOUGH ONE TABLE IS SHOWN - said plainly because it looks like a waste and is not. The
 * two rulings this file exists to draw cannot be drawn from one list. A note shown as "under a deleted folder" (ruling
 * (d)1) can only be labelled honestly by the folder list: the note's row carries an identifier and a flag, and the name
 * of the folder that hides it is on the OTHER address. And the order a restore has to happen in - the one the 409 names,
 * ruling (e)1 - is a fact about which folders are marked, which is again the folder list. Two GET requests when the
 * dialog opens, both small (the whole trash today is `[]` plus whatever has been deleted), for a table that can name
 * what it is talking about.
 *
 * WHAT `active` MEANS ON EACH LIST, because the two lists answer different questions:
 *  - every row of `GET /notenodes/inactive` carries `active = false`. A folder that is active is in the tree walk, not
 *    here, and the sidebar keeps coming from `GET /notenodes/active` exactly as it always did - this list is not a
 *    second way to draw a tree and nothing in `src/features/tree/` reads it.
 *  - `GET /notes/inactive` answers two kinds in one list and the flag is the only thing that separates them: `false` is
 *    a note the delete marked, `true` is a note that is whole and still active but hangs under a folder that is marked
 *    or gone and can therefore be reached by no list of the tree. Ruling (d)1 put the second kind there; the query that
 *    picks both is `NoteRepository.findTrashNotes` in `backend/`, and this file filters nothing of its own and adds no
 *    second account of the rule.
 *
 * WHY NO SELECTION AND NO ROW PICKING: this table's action is one button per row. Nothing here needs Quasar's
 * `selection` prop, and a restore takes one row at a time because that is what the two restore addresses do.
 *
 * WHAT IT CANNOT PROMISE: this is not everything ever deleted. The rows that exist only in history - 5 notes and 3
 * folders, item 18 of the plan, left by the hard deletes the old code did - are named by no address this application
 * has, and there is no purge and no delete-for-good path on the ruling of 2026-10-25.
 */

/** What the panel needs from the component that mounts it: which kind was asked for, read from its owner
 *  (`./useTrash.ts`) rather than copied. */
export interface TrashPanelDeps {
  target: Ref<TrashTarget>;
}

/** The `detail` of a refused answer, read out of a caught error without naming the request library. `detail` is where
 *  this application puts the sentence it means (the ruling of 2026-10-25 that folded every failure into one error
 *  shape), and reading it as plain unknown values is the same trick `src/api/permissionRefusal.ts` uses to stay out of
 *  the axios count this project gates (`src/api/client.ts` and `src/api/endpoints/` only). */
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

export function useTrashPanel(deps: TrashPanelDeps) {
  const { target } = deps;

  const trashNotes = ref<Note[]>([]);
  const trashFolders = ref<NoteNode[]>([]);

  /** The sentence the last refused restore answered with, shown by `./TrashDialog.vue`. It is cleared when a new
   *  restore is asked for and every time the lists are re-read, so a refusal cannot outlive the attempt that wrote it
   *  or the opening that showed it. */
  const restoreRefusal = ref('');

  /** The panel's own network pair, the same private pair `../history/useFolderHistoryPanel.ts` keeps for the
   *  folder-history table: a request that got no answer is this dialog's failure and it is not routed through the
   *  browse page's shared dialog. A refusal that DID get an answer never comes here - it goes to `restoreRefusal`. */
  const networkErrorDialogVisible = ref(false);
  const networkErrorDialogMessage = ref('');

  const showNetworkErrorDialog = (msg?: string) => {
    if (msg) networkErrorDialogMessage.value = msg;
    networkErrorDialogVisible.value = true;
  };

  /** A folder named by a row, said as plainly as the data allows: its own name when it is on this list, and the truth
   *  about it when it is not - which for the rows ruling (d)1 put on the note list means the folder is gone entirely,
   *  the hard delete the old code did, and no address of this application can bring that back. `null` is the other case
   *  the data genuinely carries: a row with nothing above it. */
  const trashFolderLabel = (nodeId: string | null): string => {
    if (nodeId === null) {
      return 'none';
    }

    const folder = trashFolders.value.find((candidate) => candidate.id === nodeId);
    if (folder) {
      return folder.name;
    }

    return 'a folder that is gone: no row of it exists to restore';
  };

  /** The two tables, built once by `./trashColumns.ts` and held here as the arrays `./TrashDialog.vue` renders. The
   *  panel hands its own resolver down rather than letting the columns file read the lists (D26 rule 2: one owner for
   *  the data, and the shape of a cell is not ownership of it). */
  const noteTrashColumns = ref<QTableColumn[]>(buildNoteTrashColumns(trashFolderLabel));
  const folderTrashColumns = ref<QTableColumn[]>(buildFolderTrashColumns(trashFolderLabel));

  /** BOTH LISTS, every time, newest first because that is the order both addresses answer with. A failed load leaves
   *  the previous lists in place - the same choice `useAttachments`' load makes - and raises this panel's own network
   *  pair with one short copy. */
  const loadTrash = async () => {
    restoreRefusal.value = '';

    try {
      const [notes, folders] = await Promise.all([NoteService.listTrashNotes(), NodeService.listTrashNodes()]);

      trashNotes.value = notes;
      trashFolders.value = folders;
    } catch (error) {
      console.error('Error loading the trash:', error);
      showNetworkErrorDialog('Failed to load the trash');
    }
  };

  /**
   * BRING ONE NOTE BACK, then re-read. The re-read is the point: the row leaves the list because the row is no longer
   * trash, and a list that kept showing it would be this file keeping its own account of a flag the database owns.
   *
   * RULING (e)1, and it is the whole shape of the `catch`: a refusal is not worked around. The 409 comes back and its
   * own sentence - "The folder this note hung under is gone: restore the folder with ID ... before restoring the
   * note." - is shown in the dialog as the backend wrote it, which is why it is read out of `detail` and not replaced
   * with a copy of this file's. The other thing this `catch` can meet is no answer at all, a request that never got a
   * reply, and that one goes to the panel's own network pair.
   */
  const restoreTrashNote = async (row: Note) => {
    restoreRefusal.value = '';

    try {
      await NoteService.restoreNote(row.id);
      await loadTrash();
    } catch (error) {
      console.error('Error restoring note:', error);
      const detail = readRefusalDetail(error);

      if (detail) {
        restoreRefusal.value = detail;
        return;
      }

      showNetworkErrorDialog(`Failed to restore note (id=${row.id})`);
    }
  };

  /** BRING ONE FOLDER BACK. Marking one folder active again is what lets the tree walk reach under it again, so the
   *  subtree comes back with it and this call has no subtree work of its own - and a child still waiting underneath is
   *  exactly what the same 409 says, in the folder side's own sentence, which is shown the same way. */
  const restoreTrashFolder = async (row: NoteNode) => {
    restoreRefusal.value = '';

    try {
      await NodeService.restoreNode(row.id);
      await loadTrash();
    } catch (error) {
      console.error('Error restoring folder:', error);
      const detail = readRefusalDetail(error);

      if (detail) {
        restoreRefusal.value = detail;
        return;
      }

      showNetworkErrorDialog(`Failed to restore folder (id=${row.id})`);
    }
  };

  /** Which table `./TrashDialog.vue` mounts for this opening, read off the owner's ref every time so an opening of the
   *  other kind cannot see a leftover of the one before. */
  const isNoteTrash = (): boolean => target.value === 'note';

  return {
    trashNotes,
    trashFolders,
    noteTrashColumns,
    folderTrashColumns,
    restoreRefusal,
    networkErrorDialogVisible,
    networkErrorDialogMessage,
    loadTrash,
    restoreTrashNote,
    restoreTrashFolder,
    isNoteTrash,
  };
}
