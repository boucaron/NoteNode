/**
 * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2): the search window, cut into what the dropdown can print.
 *
 * WHY ITS OWN FILE. `SearchBar.vue` needs this and `useSearch.ts` produces the rows it renders; the cutting belongs
 * to neither of them. `useSearch.ts` is already the largest file of the search feature and sits over this project's
 * 250-line budget for a source file, and a helper two files use does not belong inside one of them. So this file is
 * the one place that knows what the markers mean, `useSearch.ts` carries the window on the rows, and `SearchBar.vue`
 * prints the parts.
 *
 * WHAT THE MARKERS ARE, and why nothing here emits HTML. The database was asked to wrap each matched word of the
 * window in `<b>` and `</b>`; the options that spell them are in the search query of
 * `backend/src/main/java/com/notenode/backend/repository/NoteRepository.java`. What this file returns is plain text
 * plus a flag saying which run matched. `SearchBar.vue` renders each part as text and styles the matched ones with a
 * Quasar class.
 *
 * That split is the safety of the feature, not a style choice. The text between the markers is whatever the user typed
 * into the note editor, so a note whose content contains markup reaches the page as the words it contains, never as
 * markup the browser runs.
 */

/** One part of a snippet: a run of plain text, and whether it is a word that matched what was typed. */
export interface SnippetPart {
  text: string;
  matched: boolean;
}

/**
 * Cut the search window into its parts, in order.
 *
 * Three cases `snippet.test.ts` pins: a window with no marker in it is one plain part; a marker that is opened and
 * never closed is printed as the characters it is rather than treated as a match; and no window at all - a row that
 * never came from the search address, or one the database gave no window for - answers no parts.
 */
export function splitSnippet(snippet: string | undefined): SnippetPart[] {
  if (!snippet) {
    return [];
  }

  return snippet
    .split(/(<b>[\s\S]*?<\/b>)/g)
    .filter((part) => part !== '')
    .map((part) =>
      part.startsWith('<b>') && part.endsWith('</b>')
        ? { text: part.slice(3, -4), matched: true }
        : { text: part, matched: false },
    );
}
