import { computed, ref, toRaw, type ComputedRef, type Ref } from 'vue';

import { msg } from '../../i18n/messages';
import type { NoteHistory } from '../../models/NodeHistory';
import { diffHistoryContent, historyDiffMarker, type HistoryDiffLine } from './historyDiff';

/**
 * P8 ROW `R8.1` (2026-11-06): the ONE owner of "which two saved versions is the History window diffing right now", and
 * of the words printed above the diff. It owns no rows, no selection, no page and no request - the rows are handed in
 * from `./useHistoryPanel.ts` (D26: a new file does not become a second account of a fact an existing file owns), and
 * `./HistoryDialog.vue` renders what this returns and decides nothing of its own.
 *
 * THE RULE IT HOLDS, RULED BY THE OWNER ON 2026-11-06 (docs/P8-PLAN.md sections 2, 10 and 11 name the two open
 * questions of this row; the rulings are "hand-roll the differ" and "the ADJACENT pair"): a row is diffed against the
 * saved version IMMEDIATELY BELOW IT in the list on screen. The list's order is not a choice made here - the shipped
 * native query fixes it (`backend/.../repository/NoteHistoryRepository.java` line 90, `ORDER BY h.create_date DESC,
 * h.id`, newest first) and `backend/.../web/Paging.java` refuses a caller's sort - so "the row below" is the next OLDER
 * saved version, and the pair is always read `(older, newer)`.
 *
 * WHY THE OLDEST ROW ON A PAGE HAS NO DIFF BUTTON, said out loud instead of left to be discovered: adjacency is read
 * off the rows this page holds (50 of them, `TABLE_PAGE_SIZE` at `src/api/paging.ts` and `@PageableDefault(size = 50)`
 * at `backend/.../controller/NoteHistoryController.java`), and the row older than the last one of a page is on the NEXT
 * page, which this page does not hold. Asking for it would be a second request this row never asked for; disabling the
 * control is the honest half. `./useHistoryPanel.ts` is NOT touched by this file and stays at its pinned 250 lines, and
 * the table's single selection (`selection="single"`, D-13, docs/P4-LOG.md sec 4) is untouched too: the diff is not a
 * selection, it is a per-row action, which is what the adjacent-pair ruling needs and a free two-row selection cannot
 * express (a user given two free slots can pick a pair this ruling excludes).
 *
 * THE ONE STATE IT KEEPS is the pair itself, held as the two rows read out of the list (`toRaw`, G48's reactive-proxy
 * trap) rather than as ids: a diff of two texts already in the browser stays printable while the list around it moves,
 * and the pair's own `createDate` values are what the pane prints beside it.
 */
export interface HistoryDiffPair {
  /** The OLDER of the two saved versions - the row the clicked row sits on top of. */
  readonly older: NoteHistory;
  /** The NEWER one - the row whose `Diff` control was pressed. */
  readonly newer: NoteHistory;
}

export interface HistoryDiffDeps {
  /** `./useHistoryPanel.ts`'s `historyEntries`: the rows of the page currently on screen, newest first. */
  historyEntries: Ref<NoteHistory[]>;
}

/** What the pane prints when the two saved versions really do hold the same text - which a saved version can do,
 *  because the six postgres triggers that write these rows also fire for a change that moved no text at all. */
/* P8 ROW `R8.3` THE HISTORY TRANCHE (2026-11-07, NEW text beside the comment above, which stands as committed): the
 *  `HISTORY_DIFF_SAME_LINE` const that comment documented is GONE. The sentence is a row of `src/i18n/messages.ts`
 *  (`history.diff.same.copy`) asked at the moment the pane answers, because a const read at import time is a word a
 *  language press cannot move. The English side is byte-for-byte what the const answered, and
 *  `./useHistoryDiff.test.ts` pins the row in its place. */

export function useHistoryDiff(deps: HistoryDiffDeps) {
  const { historyEntries } = deps;

  const historyDiffPair = ref<HistoryDiffPair | null>(null);

  const positionOf = (row: NoteHistory): number => historyEntries.value.findIndex((entry) => entry.id === row.id);

  /** THE ADJACENCY RULE, in one line: the saved version below this row on this page, or nothing. */
  const adjacentOlderOf = (row: NoteHistory): NoteHistory | undefined => {
    const position = positionOf(row);

    if (position < 0) {
      // A row that is not in the list on screen any more has no neighbour here to diff against.
      return undefined;
    }

    return historyEntries.value[position + 1];
  };

  /** Whether this row's `Diff` control is live: it needs an older neighbour inside these rows. */
  const canShowHistoryDiff = (row: NoteHistory): boolean => adjacentOlderOf(row) !== undefined;

  /** The press. `row` is the row whose control was pressed, so it is the NEWER half of the pair. */
  const openHistoryDiff = (row: NoteHistory): void => {
    const older = adjacentOlderOf(row);

    if (older === undefined) {
      return;
    }

    historyDiffPair.value = { older: toRaw(older), newer: toRaw(row) };
  };

  const closeHistoryDiff = (): void => {
    historyDiffPair.value = null;
  };

  /** Whether the pair still IS the adjacent pair this rule promises - re-read against the rows on screen, so a list
   *  that moved (a page change, a restore writing a new newest row) closes the pane by itself instead of leaving a
   *  pair on screen that the ruling would no longer have picked. */
  const historyDiffPairIsAdjacent = (): boolean => {
    const pair = historyDiffPair.value;

    if (pair === null) {
      return false;
    }

    const position = positionOf(pair.newer);
    const neighbour = position >= 0 ? historyEntries.value[position + 1] : undefined;

    return neighbour !== undefined && neighbour.id === pair.older.id;
  };

  const historyDiffOpen: ComputedRef<boolean> = computed(() => historyDiffPairIsAdjacent());

  const historyDiffLines: ComputedRef<HistoryDiffLine[]> = computed(() => {
    const pair = historyDiffPair.value;

    if (pair === null || !historyDiffPairIsAdjacent()) {
      return [];
    }

    return diffHistoryContent(pair.older.content, pair.newer.content).lines;
  });

  /** The one line printed above the diff: the counts, or the two honest answers (same text / too big to walk). */
  const historyDiffNoticeLine: ComputedRef<string> = computed(() => {
    const pair = historyDiffPair.value;

    if (pair === null || !historyDiffPairIsAdjacent()) {
      return '';
    }

    const diff = diffHistoryContent(pair.older.content, pair.newer.content);

    if (diff.added === 0 && diff.removed === 0) {
      return msg('history.diff.same.copy');
    }

    /* THE FRAGMENT SHAPE (2026-11-07, the same shape `views/HelpPage.vue` needed for the `<code>` tokens inside its
       sentences): both lines below name TWO NUMBERS, so each is keyed as the words BETWEEN the numbers and the numbers
       stay here, where they are arithmetic and not copy. Read end to end in either language the sentence is the
       sentence it always was -- `useHistoryDiff.test.ts` still pins the whole composed line. */
    if (diff.truncated) {
      return (
        msg('history.diff.tooManyStart.copy') +
        `${diff.removed}` +
        msg('history.diff.tooManyOlder.copy') +
        `${diff.added}` +
        msg('history.diff.tooManyNewer.copy')
      );
    }

    return (
      `${diff.added}` + msg('history.diff.countNewer.copy') + `${diff.removed}` + msg('history.diff.countOlder.copy')
    );
  });

  return {
    historyDiffPair,
    historyDiffOpen,
    historyDiffLines,
    historyDiffNoticeLine,
    canShowHistoryDiff,
    openHistoryDiff,
    closeHistoryDiff,
    // The marker each kind prints with, read out of ./historyDiff.ts - the one file that holds those four spellings.
    historyDiffMarker,
  };
}
