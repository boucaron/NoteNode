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
}

export interface NoteSuggestion {
  label: string;
  type: 'note';
  item: Note;
  loaded: boolean;
}

export type SuggestionItem = TreeSuggestion | NoteSuggestion;
