import type { QTableColumn } from 'quasar';

import type { Note } from '../../models/Note';
import type { NoteNode } from '../../models/NoteNode';

/**
 * THE TWO TABLES A TRASH IS (2026-10-26, `docs/P5-PLAN.md` item 21, rulings (c)1 and (d)1), written in their own file
 * for one measured reason and not a stylistic one: `./useTrashPanel.ts` - the lists, the reading, the restoring and the
 * sentence a refused restore answers - came to 277 lines with its columns inside it, over this project's 250-line
 * budget for a non-test source file (decision **D20**), and the answer that rule has given every single time in this
 * repo is a smaller file rather than an exception. The columns are the half that moved: this file measured 131 lines
 * at the split and 139 today (the one label its folder table was missing, plus the lines below that record why that
 * label was asked for), and the same pair of numbers is pinned in `src/features/trash/useTrash.test.ts`. Same answer
 * `2c` / `2d` / `2e` / `2f` / `2h` gave the browse view, and the same answer that
 * split this very menu array in two the same day.
 *
 * WHY IT TAKES ONE FUNCTION AS AN ARGUMENT rather than building the labels itself: two of these columns print the NAME
 * of a folder, and the only place a name lives is the list the panel has loaded. A columns file that read the lists of
 * its own would be a second owner of that data (D26 rule 2); handed a resolver instead, it says how a row is displayed
 * and the panel keeps saying what the data is. The resolver's `string | null` argument and its `none` / `gone` answers
 * are the two cases the data genuinely carries - a row with no folder above it, and a row whose folder above it was hard
 * deleted by the old code and has no row left to name.
 *
 * WHAT EACH COLUMN MEANS, once, here, because a reader of the table should not have to open three files to know it:
 *  - `Title` / `Name` - the row's own text, as the backend stored it.
 *  - `State` - the ruling (d)1 difference, printed from the flag the answer already carries. On the note table it says
 *    `Deleted` for a note the marking delete marked and `Under a deleted folder` for a note that is whole and still
 *    active but hangs under a folder that was marked. On the folder table it prints the flag too - every row of that
 *    list is one the delete marked, and printing the flag instead of a fixed word is what makes an answer this file did
 *    not expect read as itself rather than as a label this file invented.
 *  - `Folder it hung under` - the name of the folder the row hangs from, from the trash's own folder list, or the truth
 *    about it when no such row exists to restore. For a root it says `none`, and a root is the one row of the folder
 *    table a restore can never be refused about.
 *  - `Created At` - the raw value, ordered newest first by the backend and printed by the cell in `./TrashDialog.vue`
 *    through `src/features/history/formatHistoryDate.ts`, the one dialog date formatter this application has (the
 *    ruling in `docs/P5-PLAN.md` section 3 fixes that text, and section 5 of the same file already names two date
 *    formatters disagreeing - a third written here would turn a named defect into a pair).
 *  - `Restore` - the button column. Its `field` is the row identifier because Quasar wants a value per cell; the button
 *    itself is a `restore` body-cell slot in `./TrashDialog.vue` and the request behind it is
 *    `src/features/trash/useTrashPanel.ts`'s. Markup in the dialog, request in the panel, shape here, and no name owned
 *    twice.
 */

/** Ruling (d)1 in one string: the flag is all the answer gives and all this file needs. */
export const noteStateLabel = (row: Note): string => (row.active ? 'Under a deleted folder' : 'Deleted');

/** The note table. Newest first is what `GET /notes/inactive` answers with, so the order on screen is the order the
 *  backend wrote and not one invented here. */
export function buildNoteTrashColumns(folderLabelFor: (nodeId: string | null) => string): QTableColumn[] {
  return [
    {
      name: 'title',
      label: 'Title',
      field: (row: Note) => row.title,
      align: 'left',
      sortable: true,
    },
    {
      name: 'state',
      label: 'State',
      field: (row: Note) => noteStateLabel(row),
      align: 'left',
      sortable: true,
    },
    {
      name: 'folder',
      label: 'Folder it hung under',
      // `?? null` because the model spells the parent as an OPTIONAL property (`parentNotenodeId?: string` in
      // src/models/Note.ts) while the answer spells it as a value that can be null: both mean "no folder above this
      // row", and the resolver answers that case with the words `none`.
      field: (row: Note) => folderLabelFor(row.parentNotenodeId ?? null),
      align: 'left',
      sortable: true,
    },
    {
      name: 'createDate',
      label: 'Created At',
      field: (row: Note) => row.createDate,
      align: 'left',
      sortable: true,
    },
    {
      name: 'restore',
      label: 'Restore',
      field: (row: Note) => row.id ?? '',
      align: 'center',
    },
  ];
}

/** The folder table. Newest first for the same reason, from `GET /notenodes/inactive`. */
export function buildFolderTrashColumns(folderLabelFor: (nodeId: string | null) => string): QTableColumn[] {
  return [
    {
      name: 'name',
      label: 'Name',
      field: (row: NoteNode) => row.name,
      align: 'left',
      sortable: true,
    },
    {
      name: 'state',
      label: 'State',
      field: (row: NoteNode) => (row.active ? 'Active' : 'Deleted'),
      align: 'left',
      sortable: true,
    },
    {
      name: 'folder',
      // The SAME words the note table's third column prints, and they are not a decoration: this column had no label
      // at all when the two tables moved out of the panel, and `QTableColumn` requires one - so the file the split
      // left behind failed `npm run typecheck` (TS2322, measured 2026-10-26, in the first typecheck run that happened
      // AFTER the columns moved). The fix is one line and the words are the twin's, so the two tables of one dialog
      // name the same fact the same way.
      label: 'Folder it hung under',
      // A child whose folder above it is ALSO on this table is the case the 409 is about, and it is visible here before
      // anyone clicks: the parent's own name is in this column and the parent is a row of the same table. Ruling (e)1
      // chose showing the refusal over ordering or disabling, so the table's job is to make the order readable and the
      // server's sentence does the rest.
      field: (row: NoteNode) =>
        row.parentId === null ? 'none: this folder is the top of the tree' : folderLabelFor(row.parentId),
      align: 'left',
      sortable: true,
    },
    {
      name: 'createDate',
      label: 'Created At',
      field: (row: NoteNode) => row.createDate,
      align: 'left',
      sortable: true,
    },
    {
      name: 'restore',
      label: 'Restore',
      field: (row: NoteNode) => row.id ?? '',
      align: 'center',
    },
  ];
}
