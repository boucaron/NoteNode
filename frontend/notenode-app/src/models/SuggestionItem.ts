import type { Note } from './Note';
import type { AppTreeNode } from './TreeNode';

/**
 * One row of the search dropdown (`SearchBar.vue`'s `q-menu`).
 *
 * `P4.3` (docs/P4-PLAN.md §E.1) replaced the two `any` members this model used to carry
 * (`[key: string]: any` and `item: any`) with what the search feature actually puts in those slots:
 * a node row or a note row, told apart by `type`. Nothing else in `src` ever read an extra key off a
 * suggestion, so the index signature had no consumer to keep.
 *
 * `type` doubles as the discriminant (`type: 'tree' | 'note'`) — `useSearch.ts` and `SearchBar.vue`
 * narrow on it, and `iconForSuggestion()` maps it to the glyph.
 *
 * `loaded` is the flag that colours a row green vs neutral in `SearchBar.vue` and that decides which
 * branch `onAutocompleteSelect` takes: `true` = the row already carries its note body (it came from
 * the tree, or from the currently open node's notes list), `false` = it came from the backend FTS
 * endpoint and its owning node still has to be loaded before the note can be opened.
 */
export interface TreeSuggestion {
  label: string;
  type: 'tree';
  /** A node of the app's own tree model (`models/TreeNode.ts`): `key` is its only handle, which is what
   *  made defect D-7 representable — the search pick used to read an `id` this type never had. */
  item: AppTreeNode;
  loaded: boolean;
  /** A tree row is never a search hit, so this is never set on one. It sits here, and on `NoteSuggestion`, so a
   *  renderer that takes any row of the dropdown can ask the question once instead of splitting the union first.
   *  P5.5 (2026-10-29) added it for the same reason `loaded` is on both: one dropdown, one row shape to render. */
  snippet?: string;
}

export interface NoteSuggestion {
  label: string;
  type: 'note';
  item: Note;
  loaded: boolean;
  /** P5.5 (2026-10-29): the window of the note's own text around the words that were typed, and only on a row that
   *  came from the search address (`loaded: false`, the FTS half of the dropdown). A note already on screen is a
   *  row the app already has, so it arrives with no snippet. Plain data with `<b>` / `</b>` markers inside it,
   *  printed as text and never as HTML: see `models/NoteSearchResult.ts`. */
  snippet?: string;
}

export type SuggestionItem = TreeSuggestion | NoteSuggestion;
