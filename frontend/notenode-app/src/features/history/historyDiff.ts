/**
 * The line diff the History window's diff pane prints, and nothing else: pure functions over two saved versions of
 * the same note's text. No Vue, no request, no store, no DOM - so it is testable as data and is pinned as data in
 * ./historyDiff.test.ts. It owns one fact (how two saved versions differ) and reads no fact another file owns (D26).
 *
 * Pinned (P8 ROW R8.1, 2026-11-06, docs/P8-PLAN.md sec 10-11): the owner's ruling chose the hand-rolled differ
 * (option A) and the ADJACENT pair of saved versions. Why hand-rolled, measured before it was written: the 7 runtime
 * deps carry no differ and `src` had no diff code; both contents are already in the browser, so this half needs no
 * dependency, no lockfile write, no network run, no new endpoint.
 *
 * Shape: a unified-style listing - unchanged lines, only-in-older as `removed`, only-in-newer as `added`. A quiet run
 * between two changes is cut to CONTEXT_LINES each side and prints one `...` notice, so a 500-line note with a
 * three-line edit prints two hunks, not 500 lines. Nothing drops silently: the cut is a printed line, the first and
 * last CONTEXT_LINES always stay, and a middle too big to walk answers `truncated` with every changed line listed.
 *
 * Size guard: an LCS table over the changed middle only (identical head and tail cut off first), so the cost is
 * `olderMiddle * newerMiddle` cells. Over MAX_LCS_CELLS it stops walking and lists the two middles whole - complete,
 * it just stops claiming the minimum edit. A History page holds at most 50 rows, so the guard bounds a pathological
 * note, not a common path.
 */

export type HistoryDiffKind = 'context' | 'added' | 'removed' | 'notice';

export interface HistoryDiffLine {
  readonly kind: HistoryDiffKind;
  /** The line's text for `context` / `added` / `removed`; the spelling of a cut or a notice for `notice`. */
  readonly text: string;
}

export interface HistoryDiff {
  /** Lines that exist only in the OLDER of the two saved versions. */
  readonly removed: number;
  /** Lines that exist only in the NEWER of the two. */
  readonly added: number;
  /** True when the changed middle was listed whole instead of walked line by line. */
  readonly truncated: boolean;
  readonly lines: HistoryDiffLine[];
}

/** Unchanged lines kept on each side of a change before the run is cut. */
const CONTEXT_LINES = 3;
/** The `olderMiddle * newerMiddle` cell budget of the longest-common-subsequence table. */
const MAX_LCS_CELLS = 1_000_000;
/** What a cut run of unchanged lines prints as. ASCII, and pinned as data by ./historyDiff.test.ts. */
const OMIT_MARK = '...';

/** The marker each kind is printed with. ASCII only, and the one place these four spellings live. */
export const HISTORY_DIFF_MARKER: Record<HistoryDiffKind, string> = {
  context: ' ',
  added: '+',
  removed: '-',
  notice: '',
};

export const historyDiffMarker = (kind: HistoryDiffKind): string => HISTORY_DIFF_MARKER[kind];

/** A note with no text has NO lines, so an empty content compares as nothing rather than as one blank line. */
const toLines = (content: string): string[] => (content === '' ? [] : content.split('\n'));

const commonHead = (older: string[], newer: string[]): number => {
  const limit = Math.min(older.length, newer.length);
  let shared = 0;
  while (shared < limit && older[shared] === newer[shared]) {
    shared += 1;
  }
  return shared;
};

const commonTail = (older: string[], newer: string[], olderLeft: number, newerLeft: number): number => {
  const limit = Math.min(olderLeft, newerLeft);
  let shared = 0;
  while (shared < limit && older[older.length - 1 - shared] === newer[newer.length - 1 - shared]) {
    shared += 1;
  }
  return shared;
};

/**
 * The changed middle, walked. The table is built backwards so the forward walk takes the greedy branch: equal lines
 * match, else the side with the bigger cell carries the change. A minimum edit for the middle it walks; the head and
 * tail cut above keep the middle small.
 */
const walkMiddle = (older: string[], newer: string[]): HistoryDiffLine[] => {
  const rows = older.length;
  const cols = newer.length;
  const cells = new Uint32Array((rows + 1) * (cols + 1));
  const at = (row: number, col: number): number => row * (cols + 1) + col;
  /* `noUncheckedIndexedAccess` is ON here, so an index read is `number | undefined` even on a typed array. Every cell
     exists by construction: the fallback 0 is written once here instead of cast at four call sites. */
  const cell = (row: number, col: number): number => cells[at(row, col)] ?? 0;

  for (let i = rows - 1; i >= 0; i -= 1) {
    for (let j = cols - 1; j >= 0; j -= 1) {
      cells[at(i, j)] = older[i] === newer[j] ? cell(i + 1, j + 1) + 1 : Math.max(cell(i + 1, j), cell(i, j + 1));
    }
  }

  const walked: HistoryDiffLine[] = [];
  let i = 0;
  let j = 0;

  while (i < rows && j < cols) {
    if (older[i] === newer[j]) {
      walked.push({ kind: 'context', text: older[i]! });
      i += 1;
      j += 1;
    } else if (cell(i + 1, j) >= cell(i, j + 1)) {
      walked.push({ kind: 'removed', text: older[i]! });
      i += 1;
    } else {
      walked.push({ kind: 'added', text: newer[j]! });
      j += 1;
    }
  }

  while (i < rows) {
    walked.push({ kind: 'removed', text: older[i]! });
    i += 1;
  }
  while (j < cols) {
    walked.push({ kind: 'added', text: newer[j]! });
    j += 1;
  }

  return walked;
};

/**
 * Long quiet runs are cut, and each cut prints one `...` line. The first and last CONTEXT_LINES of the whole listing
 * always stay, which keeps a cut in the MIDDLE of a diff and stops the pane opening or closing with a marker that
 * names nothing on one side of it.
 */
const cutQuietRuns = (lines: HistoryDiffLine[]): HistoryDiffLine[] => {
  const keep: boolean[] = lines.map((line) => line.kind !== 'context');
  /* Changed positions read from a SNAPSHOT (`changedAt`), never from `keep` itself: walking `keep` would let a kept
     context line mark its own neighbours and cascade - the bug this forbids kept every line of a 12-line quiet run and
     printed no cut at all. */
  const changedAt: boolean[] = lines.map((line) => line.kind !== 'context');

  for (let i = 0; i < Math.min(CONTEXT_LINES, lines.length); i += 1) {
    keep[i] = true;
  }
  for (let i = Math.max(0, lines.length - CONTEXT_LINES); i < lines.length; i += 1) {
    keep[i] = true;
  }

  for (let i = 0; i < lines.length; i += 1) {
    if (!changedAt[i]) continue;
    // CONTEXT_LINES of quiet on each side of every change, so a hunk has an edge the reader can read.
    for (let side = Math.max(0, i - CONTEXT_LINES); side <= Math.min(lines.length - 1, i + CONTEXT_LINES); side += 1) {
      if (lines[side]!.kind === 'context') {
        keep[side] = true;
      }
    }
  }

  const shown: HistoryDiffLine[] = [];
  let quiet = 0;

  for (let i = 0; i < lines.length; i += 1) {
    if (keep[i]) {
      if (quiet > 0) {
        shown.push({ kind: 'notice', text: OMIT_MARK });
        quiet = 0;
      }
      shown.push(lines[i]!);
    } else {
      quiet += 1;
    }
  }

  return shown;
};

/**
 * The one entry this file offers: the diff of two saved versions of the same note, OLDER first. The direction is the
 * ruled one (P8 R8.1): a History page is newest-first, so the pair is always `(older, newer)` and `added` / `removed`
 * read against the newer version - "what this saved version changed".
 */
export const diffHistoryContent = (older: string, newer: string): HistoryDiff => {
  const before = toLines(older);
  const after = toLines(newer);
  const head = commonHead(before, after);
  const tail = commonTail(before, after, before.length - head, after.length - head);
  const middleOlder = before.slice(head, before.length - tail);
  const middleNewer = after.slice(head, after.length - tail);

  const lines: HistoryDiffLine[] = [];
  for (let i = 0; i < head; i += 1) {
    lines.push({ kind: 'context', text: before[i]! });
  }

  const truncated = middleOlder.length * middleNewer.length > MAX_LCS_CELLS;

  if (truncated) {
    for (const line of middleOlder) {
      lines.push({ kind: 'removed', text: line });
    }
    for (const line of middleNewer) {
      lines.push({ kind: 'added', text: line });
    }
  } else {
    lines.push(...walkMiddle(middleOlder, middleNewer));
  }

  for (let i = before.length - tail; i < before.length; i += 1) {
    lines.push({ kind: 'context', text: before[i]! });
  }

  let added = 0;
  let removed = 0;
  for (const line of lines) {
    if (line.kind === 'added') added += 1;
    else if (line.kind === 'removed') removed += 1;
  }

  return { added, removed, truncated, lines: cutQuietRuns(lines) };
};
