import { describe, it, expect } from 'vitest';
import { ref } from 'vue';

import { useHistoryDiff } from './useHistoryDiff';
// RE-POINTED 2026-11-07 (`R8.3`, the history tranche): `HISTORY_DIFF_SAME_LINE` left this import list -- the const is
// GONE and the sentence it held is the row `history.diff.same.copy`, pinned in both languages in `messages.test.ts`.
import { msg } from '../../i18n/messages';
import { historyPanelColumns } from './historyPanelColumns';
import type { NoteHistory } from '../../models/NodeHistory';
// Vite `?raw` imports, the pattern every source-text pin in this feature already uses (no `node:fs`, no @types/node).
import historyDialogSource from './HistoryDialog.vue?raw';
import historyDiffPaneSource from './HistoryDiffPane.vue?raw';
import historyDiffSource from './historyDiff?raw';
import useHistoryDiffSource from './useHistoryDiff?raw';

/*
 * P8 ROW R8.1 (2026-11-06) - the ruled adjacent pair, pinned as behaviour and as source text.
 *
 * WHAT THIS FILE DRIVES: `useHistoryDiff` over a hand-built list of saved versions. It issues no request and needs no
 * service mock (it imports no endpoint module - the pins below prove that as text), because both `content` strings are
 * already in the rows the panel handed in (docs/P8-PLAN.md section 11).
 *
 * WHAT IT DOES NOT PROVE: what the pane looks like on screen - the split of the dialog's right half, and whether the
 * table's fourth column fits its narrow `col-3`. That is a BROWSER READING THE OWNER OWNS, the same standing rule that
 * rejected this dialog's tooltip family on 2026-10-22 (docs/P4-LOG.md sec 4, D-18), and nothing below claims it.
 *
 * THE RULE BEING PINNED, in the owner's own ruling of 2026-11-06: hand-roll the differ, and diff the ADJACENT pair -
 * a saved version against the one immediately below it in the list on screen. The list's order is not this file's
 * choice: the shipped native query fixes it newest-first and `backend/.../web/Paging.java` refuses a caller's sort.
 */

const row = (id: string, content: string, createDate = '2026-11-06T10:00:00.000000'): NoteHistory => ({
  id,
  noteId: 'note-1',
  title: 'a note',
  content,
  createDate,
  operation: 'UPDATE',
  active: true,
});

const harness = (rows: NoteHistory[]) => {
  const historyEntries = ref<NoteHistory[]>(rows);

  return { historyEntries, ...useHistoryDiff({ historyEntries }) };
};

describe('the adjacency rule', () => {
  it('every row has a diff except the OLDEST one on the page, which has no older neighbour in these rows', () => {
    const newest = row('r-1', 'newest text');
    const middle = row('r-2', 'middle text');
    const oldest = row('r-3', 'oldest text');
    const { canShowHistoryDiff } = harness([newest, middle, oldest]);

    expect(canShowHistoryDiff(newest)).toBe(true);
    expect(canShowHistoryDiff(middle)).toBe(true);
    // the honest dark: its older version is on the NEXT page, which these 50 rows do not hold - asking for it would be
    // a second request this row never asked for
    expect(canShowHistoryDiff(oldest)).toBe(false);
    expect(canShowHistoryDiff(row('gone', 'not on this page at all'))).toBe(false);
    expect(canShowHistoryDiff(row('only', 'the only saved version on screen'))).toBe(false);
  });

  it('a press pairs the row with the saved version BELOW it, and the pair is held (older, newer)', () => {
    const newest = row('r-1', 'a\nchanged newer');
    const middle = row('r-2', 'a\nchanged older');
    const oldest = row('r-3', 'oldest text');
    const h = harness([newest, middle, oldest]);

    h.openHistoryDiff(newest);

    const pair = h.historyDiffPair.value;

    expect(pair).not.toBeNull();
    expect(pair!.older.id).toBe('r-2');
    expect(pair!.newer.id).toBe('r-1');
    expect(h.historyDiffOpen.value).toBe(true);

    // and the same rule one row down: the pair is whatever sits under the row that was pressed, not always the newest
    h.openHistoryDiff(middle);

    expect(h.historyDiffPair.value!.older.id).toBe('r-3');
    expect(h.historyDiffPair.value!.newer.id).toBe('r-2');
  });

  it('a press on the oldest row opens NOTHING - the dark control is the whole behaviour', () => {
    const h = harness([row('r-1', 'a'), row('r-2', 'b')]);

    h.openHistoryDiff(row('r-2', 'b'));

    expect(h.historyDiffPair.value).toBeNull();
    expect(h.historyDiffOpen.value).toBe(false);
    expect(h.historyDiffLines.value).toEqual([]);
    expect(h.historyDiffNoticeLine.value).toBe('');
  });
});

describe('what the pane prints', () => {
  it('the lines are the older version against the newer one, and the counts read against the newer', () => {
    const newest = row('r-1', 'keep\nnew wording\ntail');
    const older = row('r-2', 'keep\nold wording\ntail');
    const h = harness([newest, older]);

    h.openHistoryDiff(newest);

    expect(h.historyDiffLines.value.map((line) => line.kind)).toEqual(['context', 'removed', 'added', 'context']);
    expect(h.historyDiffLines.value.map((line) => line.text)).toEqual(['keep', 'old wording', 'new wording', 'tail']);
    expect(h.historyDiffNoticeLine.value).toBe('1 line(s) only in the newer version, 1 line(s) only in the older.');
  });

  it('two saved versions holding the same text say so instead of printing an empty pane', () => {
    const h = harness([row('r-1', 'same\ntext'), row('r-2', 'same\ntext')]);

    h.openHistoryDiff(h.historyEntries.value[0]!);

    // RE-POINTED 2026-11-07 (`R8.3`, the history tranche): `HISTORY_DIFF_SAME_LINE` is gone; the pane now asks
    // `history.diff.same.copy`, and the two assertions below pin the SAME sentence -- the first against the row this
    // suite reads in its own locale (`en`), the second against the words this file has always quoted.
    expect(h.historyDiffNoticeLine.value).toBe(msg('history.diff.same.copy'));
    expect(msg('history.diff.same.copy')).toBe('Nothing differs: these two saved versions hold the same text.');
    // the lines are still there as context - the pane is not empty, it is unchanged
    expect(h.historyDiffLines.value.map((line) => line.kind)).toEqual(['context', 'context']);
  });

  it('closing the pane clears the pair, the lines and the line naming them', () => {
    const h = harness([row('r-1', 'a'), row('r-2', 'b')]);

    h.openHistoryDiff(h.historyEntries.value[0]!);
    expect(h.historyDiffOpen.value).toBe(true);

    h.closeHistoryDiff();

    expect(h.historyDiffPair.value).toBeNull();
    expect(h.historyDiffOpen.value).toBe(false);
    expect(h.historyDiffLines.value).toEqual([]);
    expect(h.historyDiffNoticeLine.value).toBe('');
  });
});

describe('a list that moved closes the pane by itself', () => {
  it('a new row written BETWEEN the pair is no longer the pair the ruling would pick', () => {
    const newest = row('r-1', 'a');
    const older = row('r-2', 'b');
    const h = harness([newest, older]);

    h.openHistoryDiff(newest);
    expect(h.historyDiffOpen.value).toBe(true);

    // any write that lands a new saved version between the two held rows closes the pane, rather than leaving it on
    // screen claiming a pair this rule would no longer have picked
    h.historyEntries.value = [newest, row('r-15', 'written between the two'), older];

    expect(h.historyDiffOpen.value).toBe(false);
    expect(h.historyDiffLines.value).toEqual([]);
    expect(h.historyDiffNoticeLine.value).toBe('');
  });

  it('a row written ON TOP of the pair does not break the pair, so the pane stays open', () => {
    const newest = row('r-1', 'a');
    const older = row('r-2', 'b');
    const h = harness([newest, older]);

    h.openHistoryDiff(newest);
    h.historyEntries.value = [row('r-0', 'fresh newest'), newest, older];

    expect(h.historyDiffOpen.value).toBe(true);
  });

  it('the same two rows on the next page are still the pair, so paging the same note back keeps it open', () => {
    const newest = row('r-1', 'a');
    const older = row('r-2', 'b');
    const h = harness([newest, older]);

    h.openHistoryDiff(newest);
    h.historyEntries.value = [newest, older, row('r-3', 'older still')];

    expect(h.historyDiffOpen.value).toBe(true);
    expect(h.historyDiffNoticeLine.value).toBe('1 line(s) only in the newer version, 1 line(s) only in the older.');
  });
});

describe('the source text the ruling depends on, pinned as text (G46)', () => {
  const diffHarnessNames = [
    'historyDiffPair',
    'historyDiffOpen',
    'historyDiffNoticeLine',
    'historyDiffLines',
    'canShowHistoryDiff',
    'openHistoryDiff',
    'closeHistoryDiff',
  ];

  it('the table gained a FOURTH column, added LAST so every older column keeps the index its pins read', () => {
    const columns = historyPanelColumns();

    expect(columns.map((column) => [column.name, column.label])).toEqual([
      ['createDate', 'Created At'],
      ['active', 'Active'],
      ['restore', 'Restore'],
      ['diff', 'Diff'],
    ]);

    const diffColumn = columns[3]!;

    expect(diffColumn.field).toBe('id');
    expect(diffColumn.align).toBe('center');
    /* ADDED 2026-11-06 (P8 row R8.1 SHAPE FIX, the owner's word "a"): this width is a MEASUREMENT, not a taste. The
       read-only browser reading answered this cell at 68 px against content needing 79 (clipped by 11) once the
       dialog's table half grew to 4/12, so the column names its own 80px now -- on `style` (the body cells) and
       `headerStyle` (the header), because Quasar 2.35.2 offers NO `width` on a column (`QTableColumn` carries style /
       classes / headerStyle / headerClasses / autoWidth). `autoWidth` was tried first and REJECTED on the same door:
       it is `width: 1px`, it SHRINKS a column to its min-content, and the reading after it answered Diff 42 px while
       Active grew to 86 and Restore to 103. WHAT THE DOOR ANSWERED AFTER THIS LINE landed: that cell reads 80 client
       / 80 content / 80 scroll, `clipped: false`, and the row reads selection 44, Created At 137, Active 49, Restore
       75, Diff 80 inside the 384 px half. */
    expect(diffColumn.style).toBe('min-width: 80px');
    expect(diffColumn.headerStyle).toBe('min-width: 80px');
    expect(diffColumn.autoWidth).toBeUndefined();
    // the same measured reason the other three have none: this table is paged by the server
    expect(diffColumn.sortable).toBeUndefined();
  });

  it('the dialog binds the two controls and returns every name its markup reads (G39)', () => {
    expect(historyDialogSource).toContain('<template v-slot:body-cell-diff="props">');
    expect(historyDialogSource).toContain(':disable="!canShowHistoryDiff(props.row)"');
    expect(historyDialogSource).toContain('@click="openHistoryDiff(props.row)"');
    // the pane is a component of this dialog now, and it is handed exactly the four things ./useHistoryDiff.ts decided
    expect(historyDialogSource).toContain('HistoryDiffPane');
    expect(historyDialogSource).toContain(':pair="historyDiffPair"');
    expect(historyDialogSource).toContain(':lines="historyDiffLines"');
    expect(historyDialogSource).toContain('@close="closeHistoryDiff"');

    for (const name of diffHarnessNames) {
      expect(historyDialogSource, name).toContain(`${name},`);
    }
  });

  it('the pane renders the four marks and prints its pair IN THE OPEN, with no tooltip and no hover attribute', () => {
    expect(historyDiffPaneSource).toContain('{{ historyDiffMarker(line.kind) }}{{ line.text }}');
    expect(historyDiffPaneSource).toContain('@click="$emit(\'close\')"');
    // the same two names the dialog's own date cell reads, so the pane cannot spell a moment differently
    expect(historyDiffPaneSource).toContain("import { formatDetailDate } from './formatHistoryDate';");
    expect(historyDiffPaneSource).toContain('formatDetailDate(pair.older.createDate)');
    expect(historyDiffPaneSource).not.toContain('<q-tooltip');
    expect(historyDiffPaneSource).not.toContain(':title=');
    // a renderer: no service module, no editor package, no timer of its own (the needles are import-shaped, G50 - this
    // file's own header prose says the same thing in words, and words are not what a count may read)
    expect(historyDiffPaneSource).not.toContain('Vditor');
    expect(historyDiffPaneSource).not.toContain('/api/');
    expect(historyDiffPaneSource).not.toContain('setTimeout(');
  });

  it('the diff pane keeps the preview container it was built beside, and adds no tooltip', () => {
    expect(historyDialogSource).toContain('<div id="vditorHistory"></div>');
    // D-18 (docs/P4-LOG.md sec 4): this dialog's popup family was rejected by the owner's own browser pass of
    // 2026-10-22 and the plain hover attribute with it, so the diff pane names its pair IN THE OPEN
    expect(historyDialogSource).not.toContain('<q-tooltip');
    expect(historyDialogSource).not.toContain(':title=');
  });

  it('neither new file issues a request or reaches the shared client (G36, the axios gate)', () => {
    for (const source of [historyDiffSource, useHistoryDiffSource, historyDiffPaneSource]) {
      expect(source).not.toContain(['from', "'axios'"].join(' '));
      expect(source).not.toContain(['from', "'../api/client'"].join(' '));
      expect(source).not.toContain(['from', "'../../api/client'"].join(' '));
      expect(source).not.toContain('setTimeout(');
    }
  });
});
