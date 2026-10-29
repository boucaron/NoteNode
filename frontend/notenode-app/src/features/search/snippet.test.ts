import { describe, expect, it } from 'vitest';

import { splitSnippet, type SnippetPart } from './snippet';

/*
 * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2).
 *
 * Why this file exists: `splitSnippet` is the one place in this app that reads the `<b>` / `</b>` markers the database
 * puts around each matched word of a search result, and what it returns decides whether a note's own content can reach
 * the page as markup. `SearchBar.vue` is not rendered by any test in this harness (no DOM: `vitest.config.ts` runs in
 * a `node` environment), so the promise "the dropdown prints text, never HTML" is carried here, as data, plus the
 * source needle in `useSearch.test.ts` that pins the template renders the parts as text.
 */

describe('splitSnippet (the search window, cut into printable parts)', () => {
  it('cuts a window into plain text and matched words, in the order they appear', () => {
    const parts = splitSnippet('before <b>Quick</b> middle <b>Tutorial</b> after');

    expect(parts.map((p) => p.text)).toEqual(['before ', 'Quick', ' middle ', 'Tutorial', ' after']);
    expect(parts.map((p) => p.matched)).toEqual([false, true, false, true, false]);
  });

  it('answers one plain part for a window with no marker in it', () => {
    expect(splitSnippet('nothing matched here')).toEqual<SnippetPart[]>([
      { text: 'nothing matched here', matched: false },
    ]);
  });

  /**
   * THE SAFETY PIN. A note whose own content contains markup keeps its characters and gains no power: an unclosed
   * opening marker is printed as the three characters it is, and the text after it is not treated as a matched word.
   * Nothing here re-emits the note's markup.
   */
  it('prints a marker that is opened and never closed as the text it is', () => {
    expect(splitSnippet('a note writing <b>bold words')).toEqual<SnippetPart[]>([
      { text: 'a note writing <b>bold words', matched: false },
    ]);
  });

  it('answers no parts when there is no window at all', () => {
    expect(splitSnippet(undefined)).toEqual([]);
    expect(splitSnippet('')).toEqual([]);
  });

  /** The whole window can be one matched word, which is what a title-length search often is. */
  it('answers one matched part when the whole window matched', () => {
    expect(splitSnippet('<b>documentation</b>')).toEqual<SnippetPart[]>([{ text: 'documentation', matched: true }]);
  });
});
