import type { QTableColumn } from 'quasar';

import { msg } from '../../i18n/messages';
import type { NoteHistory } from '../../models/NodeHistory';
import { featureEnabled } from '../../flags';

/**
 * P6 ROW 5 (2026-11-03, ASK 24 ruled "(b)": the tallest two frontend files get a row, and this is the first
 * one cut. ./useHistoryPanel.ts measured 370 lines against decision D20's 250-line budget for a source file, and
 * this project's rule for a file with no room is a new small file rather than growth (the same answer
 * ./useServerPage.ts records).
 *
 * WHAT MOVED, precisely: the three-column literal and the comments attached to it were sliced out of that file
 * BY LINE RANGE and written here unchanged - same wording, same indentation, nothing reworded. The only two
 * lines that differ are the ones the move forces: the `ref<QTableColumn[]>([ ... ])` wrapper became a
 * `return [ ... ]`, because the `ref` stays in the panel.
 *
 * WHY THIS HALF IS THE HALF THAT MOVES: a column list is a DESCRIPTION of a table, not state and not a
 * decision. The three rules that decide these columns - the server pages the table so no column is sortable,
 * the flag column exists because ASK 1 ruled a marked row is never called by a word that is not its own state,
 * and the Restore cell's dark rules live in ./useVersionRestore.ts - are all spelled in the comments below and
 * travel with the code they describe. What stays in the panel is the load, the rows, the refs, the pager state
 * and the selection: the parts that own state (D26: no new file invents an owner for a fact another file already
 * owns).
 */
export function historyPanelColumns(): QTableColumn[] {
  /** ASK 112 "(A)" (2026-11-06, NEW text, added above the list without touching a line of it): the list is built
   *  into `columns` and returned through ONE flag read, so `P8` row `R8.1` now has the flag `MASTER_PLAN` line 98
   *  promised it and `docs/P8-PLAN.md` section 7 requires. With `VITE_FEATURE_HISTORY_DIFF` off, the `diff` column is
   *  filtered out and this table is the three columns it held before `R8.1`: Quasar draws no `body-cell-diff` cell
   *  because a slot with no column draws nothing, so no press exists that could open the diff pane - one read, one
   *  switch, no second owner for the fact (D-26). Only two committed LINES changed in this file and both are this
   *  function's own: `return [` became `const columns: QTableColumn[] = [`, and the closing `];` gained the return.
   *  Every column object above, every comment above, and the slice record below are byte-for-byte what `git show`
   *  answers at the previous commit. The flag's default, its fallback and its reasons live in `../../flags.ts`.
   *  `HistoryDialog`'s `noteHistoryColumns`, body unchanged: one sortable `createDate` column, and the cell is
   *  rendered by the dialog's own `body-cell-createDate` slot printing the dialog's DETAILED formatter (D-29 deleted the
   *  short formatter this comment used to name; the literal name of the current one is deliberately NOT spelled here,
   *  because `useHistory.test.ts` counts that name in this file and gotcha G36 is a gate grep matching its own comment). */
  /* P8 ROW `R8.3` THE HISTORY TRANCHE (2026-11-07, NEW text added above the list without touching a line of it): the
   *  four headers below ASK the dictionary instead of spelling themselves, on the owner's report "History dialog is not
   *  fully translated". `Restore` and `Diff` are NOT new rows -- they are the two rows this dialog's own buttons already
   *  ask (`common.button.restore.label`, `common.button.diff.label`), so the header of a column and the button in that
   *  column cannot drift into two spellings of one word. A header is asked when the list is BUILT, and this file is a
   *  function for that reason: `./useHistoryPanel.ts` now holds the list in a `computed`, so a language press answers a
   *  rebuilt header -- the same shape `useMenu.ts`'s model became in STAGE B. */
  const columns: QTableColumn[] = [
    {
      name: 'createDate',
      label: msg('history.table.createdDate.label'),
      field: (row: NoteHistory) => row.createDate,
      align: 'left',
      // P5.10: `sortable: true` is GONE, and it is not a style choice. This table is paginated by the server now, so
      // Quasar is told (by `:rows-number`) that the rows it is handed are one page and it must neither slice nor sort
      // them; a sort arrow that sorts nothing is a lie, and the backend's own paging rule refuses a caller's sort
      // outright (`backend/.../web/Paging.java`). Which column a history list may be ordered by is an unmade ruling
      // this file does not invent; the order is the one the query writes - newest saved state first.
    },
    /* THE THIRD COLUMN, added 2026-11-02 by P5.2 row 1 pin 1 commit 2 (ASK 1 ruled at the ~20:3x stop, ASK 2 ruled (a)
       at the ~20:4x one, docs/P5.2-PLAN.md sections 9 and 10). It sits where the folder table's own `active` column
       sits relative to the date - the flag, then the moment - and it does what that one does: `field` hands over the RAW
       flag and only the dialog's cell says the word, the words coming from ./historyActiveWords.ts, the one file that
       holds them for both halves of this dialog. Why this column exists is a ruling and not a taste: ASK 1's sentence
       says a marked row is never called by a word that is not its own state, and this table was printing saved versions
       with no word at all while ./useVersionRestore.ts already refused a write to a marked note off that same flag.
       Not sortable, for the measured reason the other two are not: the server pages this table and
       backend/.../web/Paging.java refuses a caller's sort. */
    {
      name: 'active',
      label: msg('history.table.active.label'),
      field: (row: NoteHistory) => row.active,
      align: 'left',
    },
    // P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, your answer 6 of this row's seven opening questions -
    // "button is enough", and your word "accepted" on the three rules that darken it): the SECOND column of this table,
    // and the only cell in this dialog that writes anything. It names nothing of its own (`field: 'id'` is the row key,
    // which is what `row-key` already uses), it is not sortable for the same reason the date column is not, and the
    // button it holds is rendered by the dialog's own `body-cell-restore` slot, whose dark rules live in
    // `./useVersionRestore.ts` - this file holds the column, not the decision.
    {
      name: 'restore',
      label: msg('common.button.restore.label'),
      field: 'id',
      align: 'center',
    },
    /* P8 ROW R8.1 (2026-11-06, docs/P8-PLAN.md sections 2, 10 and 11; the owner's ruling of 2026-11-06 chose the
       hand-rolled differ, option (A), and the ADJACENT pair of saved versions): the FOURTH column of this table and the
       SECOND control this dialog holds. It names nothing of its own (`field: 'id'`, the key `row-key` already uses), it
       is not sortable for the same measured reason the other three are not - the server pages this table and
       backend/.../web/Paging.java drops a caller's sort - and the button it holds is rendered by the dialog's own
       `body-cell-diff` slot. WHICH pair of saved versions a press asks for, and when that control is dark, is decided in
       ./useHistoryDiff.ts and not here: this file holds the column, not the decision, the same shape the `restore`
       column above keeps with ./useVersionRestore.ts. It is added LAST so the three columns every pin reads keep the
       indexes those pins name. */
    /* P8 ROW R8.1 SHAPE FIX (2026-11-06, the owner's word "a", choosing a column width over an icon-only button or a
       wider half): THIS COLUMN WAS MEASURED TOO NARROW FOR ITS OWN CONTENT, in the owner's own tab through the
       read-only door (`ws://127.0.0.1:9224/session`, nothing clicked, navigated or written). After the table half grew
       to 4/12 this cell answered 68 px against content that needs 79 -- clipped by 11 px -- because a Quasar table
       SHARES the 384 px it is given and this was the column left short. WHAT `min-width` IS HERE: the measurement
       rounded up by 1, written once for the body cells (`style`) and once for the header (`headerStyle`), because
       Quasar 2.35.2 has NO `width` on a column -- `QTableColumn` offers `style`, `classes`, `headerStyle`,
       `headerClasses` and `autoWidth`, and `width` is not among them (measured against
       `node_modules/quasar/dist/types/index.d.ts`, the `columns` entry). `autoWidth` was tried first and REJECTED on
       the same door: it sets `width: 1px` (`node_modules/quasar/dist/quasar.css` 4973-4975), which SHRINKS a column to
       its min-content -- the reading after it answered Diff 42 px while Active grew to 86 and Restore to 103. It is
       given to the `diff` column ALONE; the others keep whatever the table answers for them. The readings are ledger
       blocks `p6_r776`, `p6_r777` and `p6_r778`. */
    {
      name: 'diff',
      label: msg('common.button.diff.label'),
      field: 'id',
      align: 'center',
      style: 'min-width: 80px',
      headerStyle: 'min-width: 80px',
    },
  ];

  return featureEnabled('VITE_FEATURE_HISTORY_DIFF') ? columns : columns.filter((column) => column.name !== 'diff');
}

// THE BLOCK ABOVE IS THE COLUMN LIST EXACTLY AS IT SAT IN ./useHistoryPanel.ts, at the same indentation, sliced
// out by line range. The two lines that differ are the ones the move forces: the ref wrapper became a return,
// because the ref itself stayed with the panel.
