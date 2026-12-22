import type { QTableColumn } from 'quasar';

import { msg } from '../../i18n/messages';
import type { NoteHistory } from '../../models/NodeHistory';
import { featureEnabled } from '../../flags';

/**
 * The history table's column list, sliced out of ./useHistoryPanel.ts (P6 row 5, 2026-11-03, ASK 24 "(b)":
 * the two tallest frontend files get a row). WHY THIS HALF MOVES: a column list is a DESCRIPTION of a table,
 * not state and not a decision; what owns state (load, rows, refs, pager, selection) stays in the panel
 * (D26: a new file never invents an owner for a fact another file already owns).
 */
export function historyPanelColumns(): QTableColumn[] {
  /** The list is built into `columns` and returned through ONE flag read (R8.1, 2026-11-06, ASK 112 "(A)"):
   *  with `VITE_FEATURE_HISTORY_DIFF` off, `diff` is filtered out and the table is the three columns it held
   *  before R8.1. Quasar draws no `body-cell-diff` cell when the column is absent, so no press exists that
   *  could open the diff pane - one read, one switch, no second owner for the fact (D26). The flag's default
   *  and fallback live in ../../flags.ts. `HistoryDialog`'s `noteHistoryColumns` is separate and unchanged:
   *  one sortable `createDate` column whose cell the dialog's own `body-cell-createDate` slot prints with the
   *  DETAILED formatter (D-29 deleted the short one). The current formatter's literal name is deliberately
   *  NOT spelled here: useHistory.test.ts counts that name in src and a gate grep would match its own comment
   *  (gotcha G36). */
  /* R8.3 (2026-11-07): the four headers below ASK the dictionary instead of spelling themselves. `Restore` and
   *  `Diff` reuse the dialog buttons' own keys (`common.button.restore.label`, `common.button.diff.label`), so
   *  header and button cannot drift into two spellings of one word. Headers are asked when the list is BUILT,
   *  and this file is a function for that reason: ./useHistoryPanel.ts holds the list in a `computed`, so a
   *  language press answers a rebuilt header. */
  const columns: QTableColumn[] = [
    {
      name: 'createDate',
      label: msg('history.table.createdDate.label'),
      field: (row: NoteHistory) => row.createDate,
      align: 'left',
      // P5.10: no `sortable: true`, and it is not a style choice. The server pages this table (`:rows-number`
      // tells Quasar the rows handed over are one page, to neither slice nor sort), and backend/.../web/Paging.java
      // refuses a caller's sort outright; a sort arrow that sorts nothing is a lie. Which column may order the
      // list is an unmade ruling this file does not invent; the order is the query's - newest saved state first.
    },
    /* `active` (added 2026-11-02, P5.2 row 1: ASK 1 ruled, ASK 2 "(a)"): sits where the folder table's `active`
       column sits relative to the date. `field` hands over the RAW flag and only the dialog's cell says the
       word, the words from ./historyActiveWords.ts. Why it exists is a ruling, not taste: ASK 1 says a marked
       row is never called by a word that is not its own state, and this table printed saved versions with no
       word at all while ./useVersionRestore.ts already refused a write to a marked note off that same flag.
       Not sortable, for the measured reason the date column is not: the server pages this table. */
    {
      name: 'active',
      label: msg('history.table.active.label'),
      field: (row: NoteHistory) => row.active,
      align: 'left',
    },
    // P5.4 row 8 (2026-10-30, owner: "button is enough"): the SECOND column, and the only cell in this dialog
    // that writes anything. It names nothing of its own (`field: 'id'` is the row key `row-key` already uses),
    // it is not sortable for the same reason the date column is not, and the button it holds is rendered by the
    // dialog's own `body-cell-restore` slot, whose dark rules live in ./useVersionRestore.ts - this file holds
    // the column, not the decision.
    {
      name: 'restore',
      label: msg('common.button.restore.label'),
      field: 'id',
      align: 'center',
    },
    /* `diff` (R8.1, 2026-11-06: the owner ruled the hand-rolled differ, option (A), and the ADJACENT pair of
       saved versions): the FOURTH column and the SECOND control this dialog holds. It names nothing of its own
       (`field: 'id'`), is not sortable for the same measured reason the others are not, and its button is
       rendered by the dialog's own `body-cell-diff` slot. WHICH pair of saved versions a press asks for, and
       when the control is dark, is decided in ./useHistoryDiff.ts - same shape the `restore` column keeps with
       ./useVersionRestore.ts. Added LAST so the columns every older pin reads keep the indexes those pins name. */
    /* The 80px below is a MEASURED value, not taste (R8.1 shape fix, 2026-11-06, ledger blocks p6_r776-p6_r778):
       with the table half at 4/12 this cell answered 68 px against content needing 79 - clipped by 11 px,
       because a Quasar table SHARES the width it is given. Written once for the body cells (`style`) and once
       for the header (`headerStyle`) because Quasar 2.35.2 has NO `width` on a QTableColumn. `autoWidth` was
       tried and REJECTED on the same measurement: it sets `width: 1px` (quasar.css) and SHRINKS a column to its
       min-content. Given to the `diff` column ALONE; the others keep whatever the table answers for them. */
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
