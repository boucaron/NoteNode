import type { Note } from './Note';

/**
 * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2): one row of what `GET /notes/search` answers.
 *
 * WHY IT IS ITS OWN MODEL. Until today this address answered a note, and this model is a note plus ONE member. The
 * search answer now carries one thing a note does not have: a short window of the note's own title and content around
 * the words that were typed, built by the database (the backend's own `dto/NoteSearchResult` says how it is made). A
 * note model that grew that member would put a search-only value on every note the app holds - the tree rows, the
 * table rows, the editor's row - none of which is a search result.
 *
 * WHAT IS IDENTICAL TO A NOTE: the other six members, same names, same types. A `NoteSearchResult` is therefore
 * assignable wherever a `Note` is asked for, which is what lets a row picked out of the search dropdown still be
 * opened, selected and loaded like any other note. Nothing was renamed or reshaped to make that work.
 *
 * `snippet` is OPTIONAL on purpose, twice over. The backend always answers a string (an empty one when the database
 * built no window), but rows that never came from the search address - the notes already on screen, the tree rows -
 * have none, and the tests that build note fixtures for other paths stay untouched.
 *
 * THE MARKERS INSIDE IT ARE DATA, NOT MARKUP. The window arrives with `<b>` and `</b>` around each matched word.
 * Nothing in `src` puts this string into the page as HTML: `useSearch.splitSnippet` cuts it into plain parts and
 * `SearchBar.vue` renders each part as text, styled by Quasar classes. That is not decoration - the text between the
 * markers is whatever the user typed into a note, so rendering it as HTML would let a note's own content reach the
 * page as markup.
 */
export interface NoteSearchResult extends Note {
  snippet?: string;
}
