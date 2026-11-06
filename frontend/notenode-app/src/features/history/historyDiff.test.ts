import { describe, it, expect } from 'vitest';

import { diffHistoryContent, historyDiffMarker, type HistoryDiffLine } from './historyDiff';

/*
 * P8 ROW R8.1 (2026-11-06) - ./historyDiff.ts pinned as DATA, which is the rung that file stands on: it is pure
 * functions over two strings, so every claim below is a call and an answer, not a rendering. The rung it does NOT
 * reach is what the pane looks like on screen - that is the browser reading the owner owns (docs/P4-LOG.md sec 4's
 * standing rejection of this dialog's popup family, 2026-10-22).
 *
 * The direction is the ruled one and every case reads OLDER FIRST: the History list is newest-first by the shipped
 * query (`backend/.../repository/NoteHistoryRepository.java` line 90, `ORDER BY h.create_date DESC, h.id`), so
 * `added` always means "only in the newer saved version" and `removed` always means "only in the older one".
 */

const kinds = (lines: HistoryDiffLine[]) => lines.map((line) => line.kind);
const texts = (lines: HistoryDiffLine[]) => lines.map((line) => line.text);

describe('two saved versions of the same text', () => {
  it('identical text answers no change, every line as context, and no cut', () => {
    const diff = diffHistoryContent('a\nb\nc', 'a\nb\nc');

    expect(diff.added).toBe(0);
    expect(diff.removed).toBe(0);
    expect(diff.truncated).toBe(false);
    expect(kinds(diff.lines)).toEqual(['context', 'context', 'context']);
    expect(texts(diff.lines)).toEqual(['a', 'b', 'c']);
  });

  it('an empty content is NO line, so two empty versions match on nothing rather than on one blank line', () => {
    const diff = diffHistoryContent('', '');

    expect(diff.lines).toEqual([]);
    expect(diff.added).toBe(0);
    expect(diff.removed).toBe(0);
  });

  it('a version with text beside an empty one: the whole text is only in the newer half', () => {
    const emptyFirst = diffHistoryContent('', 'a\nb');

    expect(emptyFirst.added).toBe(2);
    expect(emptyFirst.removed).toBe(0);
    expect(kinds(emptyFirst.lines)).toEqual(['added', 'added']);

    const emptySecond = diffHistoryContent('a\nb', '');

    expect(emptySecond.added).toBe(0);
    expect(emptySecond.removed).toBe(2);
    expect(kinds(emptySecond.lines)).toEqual(['removed', 'removed']);
  });
});

describe('one changed line, the shape a History pair really is', () => {
  it('the changed line prints as one removed and one added, with the quiet lines beside it kept', () => {
    const diff = diffHistoryContent(
      'title line\nkeep me\nold wording\nkeep me too',
      'title line\nkeep me\nnew wording\nkeep me too',
    );

    expect(diff.added).toBe(1);
    expect(diff.removed).toBe(1);
    // the identical head and tail are cut off BEFORE the walk, so the walked middle is one line against one line - and
    // the tail is one line, because the walk already covers up to the shared tail
    expect(kinds(diff.lines)).toEqual(['context', 'context', 'removed', 'added', 'context']);
    expect(texts(diff.lines)).toEqual(['title line', 'keep me', 'old wording', 'new wording', 'keep me too']);
  });

  it('a line only in the newer version is an addition, not a change', () => {
    const diff = diffHistoryContent('one\ntwo', 'one\ntwo\nthree');

    expect(diff.added).toBe(1);
    expect(diff.removed).toBe(0);
    expect(kinds(diff.lines)).toEqual(['context', 'context', 'added']);
    expect(texts(diff.lines)[2]).toBe('three');
  });

  it('a line only in the older version is a removal, and it is read against the older half', () => {
    const diff = diffHistoryContent('one\ntwo\nthree', 'one\ntwo');

    expect(diff.added).toBe(0);
    expect(diff.removed).toBe(1);
    expect(kinds(diff.lines)).toEqual(['context', 'context', 'removed']);
    expect(texts(diff.lines)[2]).toBe('three');
  });
});

describe('the cut of a long quiet run, shown and not hidden', () => {
  const quiet = (count: number, where: string) =>
    Array.from({ length: count }, (_unused, index) => `${where} ${index}`).join('\n');

  it('unchanged lines between two changes are cut to three on each side and the cut prints one "..." line', () => {
    const older = ['head change OLD', quiet(12, 'quiet')].join('\n');
    const newer = ['head change NEW', quiet(12, 'quiet')].join('\n');
    const diff = diffHistoryContent(older, newer);

    expect(diff.added).toBe(1);
    expect(diff.removed).toBe(1);
    // one hunk, then the cut, then the tail of the quiet run - and every quiet line is the same in both versions
    expect(kinds(diff.lines)).toEqual([
      'removed',
      'added',
      'context',
      'context',
      'context',
      'notice',
      'context',
      'context',
      'context',
    ]);
    expect(texts(diff.lines)[5]).toBe('...');
    expect(texts(diff.lines).slice(2, 5)).toEqual(['quiet 0', 'quiet 1', 'quiet 2']);
    expect(texts(diff.lines).slice(6)).toEqual(['quiet 9', 'quiet 10', 'quiet 11']);
  });

  it('a short quiet run is NOT cut: the marker appears only where lines were really dropped', () => {
    const diff = diffHistoryContent('a\nb\nx\nc\nd', 'a\nb\ny\nc\nd');

    expect(texts(diff.lines).includes('...')).toBe(false);
    expect(kinds(diff.lines)).toEqual(['context', 'context', 'removed', 'added', 'context', 'context']);
  });

  it('two changes far apart produce two hunks and one cut between them', () => {
    const middle = quiet(20, 'same');
    const diff = diffHistoryContent(`first OLD\n${middle}\nlast OLD`, `first NEW\n${middle}\nlast NEW`);

    expect(diff.added).toBe(2);
    expect(diff.removed).toBe(2);
    expect(texts(diff.lines).filter((text) => text === '...')).toHaveLength(1);
    expect(kinds(diff.lines)).toEqual([
      'removed',
      'added',
      'context',
      'context',
      'context',
      'notice',
      'context',
      'context',
      'context',
      'removed',
      'added',
    ]);
  });
});

describe('the size guard, named rather than hidden', () => {
  it('a changed middle too big to walk is listed whole, and says so', () => {
    // 1_100 lines against 1_100 lines is 1_210_000 cells, over MAX_LCS_CELLS; the head and tail are cut to nothing by
    // making every line different, which is the pathological note this guard exists for and not a common History row
    const older = Array.from({ length: 1100 }, (_unused, index) => `older ${index}`).join('\n');
    const newer = Array.from({ length: 1100 }, (_unused, index) => `newer ${index}`).join('\n');
    const diff = diffHistoryContent(older, newer);

    expect(diff.truncated).toBe(true);
    expect(diff.added).toBe(1100);
    expect(diff.removed).toBe(1100);
    // the answer is still complete: every changed line is listed, it simply stops claiming the minimum edit
    expect(diff.lines.filter((line) => line.kind === 'removed')).toHaveLength(1100);
    expect(diff.lines.filter((line) => line.kind === 'added')).toHaveLength(1100);
  });

  it('a changed middle inside the guard is walked, and the walk is what prints a smaller pair', () => {
    const older = Array.from({ length: 400 }, (_unused, index) => `same ${index}`).join('\n');
    const newer = older.replace('same 200', 'changed 200');
    const diff = diffHistoryContent(older, newer);

    expect(diff.truncated).toBe(false);
    expect(diff.added).toBe(1);
    expect(diff.removed).toBe(1);
  });
});

describe('the four markers, spelled once', () => {
  it('the four spellings live in ./historyDiff.ts and nowhere else', () => {
    expect(historyDiffMarker('context')).toBe(' ');
    expect(historyDiffMarker('added')).toBe('+');
    expect(historyDiffMarker('removed')).toBe('-');
    expect(historyDiffMarker('notice')).toBe('');
  });
});
