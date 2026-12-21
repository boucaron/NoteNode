import { ref, type Ref } from 'vue';

import { NoteService } from '../../api/endpoints/noteService';
import { SUGGESTION_PAGE_SIZE } from '../../api/paging';
import type { UnsavedChangesGuard } from '../note/useUnsavedChangesGuard';
import { findNodeByKey } from '../tree/treeOps';
import type { Note } from '../../models/Note';
import type { NoteSearchResult } from '../../models/NoteSearchResult';
import type { SuggestionItem } from '../../models/SuggestionItem';
import type { AppTreeNode } from '../../models/TreeNode';

/**
 * The search feature of `/browse` (P4.3 extraction from `Browse.vue`). `SearchBar.vue` stays the renderer
 * and the five bindings it is passed are the same five names, so no template binding moved.
 *
 * Every tree handle here is the app's own `AppTreeNode`, and a node has ONE handle, `key` (decision D-7:
 * key everything by `key`, and a tree may have one lookup function, in the module that owns trees —
 * `treeOps.findNodeByKey`).
 *
 * What this file does not own arrives as `deps`, and as **thunks**: the composable is called while some of
 * those handlers are still declared further down the same `setup()`, so the indirection defers the lookup.
 * The tree and the notes list are the stores'; `loadRowContent` is the editor's; `guard` is the shared
 * unsaved-changes dialog (`src/features/note/useUnsavedChangesGuard.ts`), which is what lets a test drive
 * the whole flow with a fake `$q`.
 *
 * The FTS flow stays ONE function (docs/P4-PLAN.md §E.1): `onAutocompleteSelect` handles a picked node, an
 * already-loaded note and an FTS note that needs its owning node loaded first — one body, the original
 * order of calls, no helper split.
 *
 * The FTS read goes through `NoteService.searchNotes()` on the shared client (decision D16), so the path is
 * written **without** the `/api` prefix and axios composes `/api/notes/search`.
 */

export interface SearchDeps {
  /** The tree the search filters — `treeStore.roots`, the very array the sidebar renders. A node here has
   *  ONE handle, `key` (D-7). */
  treeData: Ref<AppTreeNode[]>;
  /** The notes of the node currently open — the "already loaded" half of the suggestion list.
   *  `notesStore.rows`. */
  notesData: Ref<Note[]>;
  /** Selection state of the notes table, written by the note branches below. `notesStore.selected`. */
  selectedNote: Ref<Note[]>;
  /** Loads a node's notes into the table (`treeStore` + `notesStore`). It is async and its tail writes
   *  `notesData` AND clears `selectedNote`, which is why the FTS branch below awaits it (D-8). */
  onNodeSelect: (key: string | null) => void | Promise<void>;
  /** Puts one key into the tree's selection: `treeStore.selectNodeKey`, the only writer of the single QTree
   *  key (D-9). */
  selectNodeKey: (key: string) => void;
  /** `useUnsavedChangesGuard()`'s `guard` — the shared unsaved-changes dialog. It stands in for the dirty
   *  check AND the dialog, so the whole flow stays testable without Quasar being installed. */
  guard: UnsavedChangesGuard;
  /** Writes a row's content into the editor (P4.6's to own). */
  loadRowContent: (row: Note) => void;
}

/* ------------------------------------------------------------------ *
 * The decision logic, as pure functions: testable without a browser or a DOM (the Vitest harness runs in a
 * `node` environment). `useSearch` below is the wiring.
 * ------------------------------------------------------------------ */

/**
 * A node whose label contains the query is a hit **and stops the descent** — its own subtree is not searched
 * further, so a match nested under a matching parent is never suggested. The query is lowercased once by the
 * caller and passed down, not re-read at every level.
 *
 * An empty query matches everything (`''` is inside every label): clearing the box lists the whole tree, and
 * that is the behaviour the walk relies on, so it is pinned rather than "fixed".
 */
export function findMatchingNodes(nodes: AppTreeNode[], query: string): AppTreeNode[] {
  const needle = query.toLowerCase();

  return nodes.flatMap((node): AppTreeNode[] => {
    const matches = (node.label ?? '').toLowerCase().includes(needle);

    // If the node itself matches, return it
    if (matches) {
      return [node];
    }

    // If the node has children, check them recursively
    if (node.children) {
      return findMatchingNodes(node.children, query);
    }

    // Return an empty array if there are no matches
    return [] as AppTreeNode[];
  });
}

/** The other half of the local filter: the notes of the open node, by title. */
export function matchNotesByTitle(notes: Note[], query: string): Note[] {
  const needle = query.toLowerCase();

  return notes.filter((note) => note.title.toLowerCase().includes(needle));
}

/**
 * The mapping the dropdown renders, in order: tree hits, then the notes already loaded (green rows,
 * `loaded: true`), then the backend FTS hits (`loaded: false`, the rows that still have to load their
 * owning node).
 *
 * Only the FTS group carries `snippet` — the window of the note's own text around the words typed. A tree
 * row and a note already on screen have no such window and are left with none rather than with an empty
 * string, so a renderer can tell "not a search hit" from "a search hit with nothing to show".
 */
export function buildSuggestions(params: {
  tree: AppTreeNode[];
  notes: Note[];
  fts: NoteSearchResult[];
}): SuggestionItem[] {
  return [
    ...params.tree.map((item) => ({ label: item.label ?? '', type: 'tree' as const, item: item, loaded: true })),
    ...params.notes.map((item) => ({ label: item.title, type: 'note' as const, item: item, loaded: true })),
    ...params.fts.map((item) => ({
      label: item.title,
      type: 'note' as const,
      item: item,
      loaded: false,
      snippet: item.snippet,
    })),
  ];
}

/**
 * The glyph of a suggestion row: Quasar / Material-Icons ligature names, the same ones the menu model uses,
 * so the PrimeIcons-ligature acceptance grep (docs/P4-PLAN.md §E.2) keeps finding none in `src`.
 *
 * No colour is encoded here: QIcon's `parseIcon()` understands only `img:`/`svguse:`/`ion-`/`sym_` and
 * font-library prefixes, and `SearchBar.vue` already colours every suggestion by state.
 *
 * `Record<string, string>` keeps the lookup by `option.type` sound (TS7053); an unknown type falls back to
 * `help_outline`.
 */
export function iconForSuggestion(option: SuggestionItem): string {
  const iconMap: Record<string, string> = {
    tree: 'folder',
    note: 'description',
    // Add more mappings as needed
  };

  return iconMap[option.type] || 'help_outline'; // Default icon if type is unknown
}

/**
 * No traversal lives here: a second copy of one was deleted under D-7 (one owner per tree), and the lookup
 * is `treeOps.findNodeByKey`, the function the tree's own tests pin.
 */

/* ------------------------------------------------------------------ *
 * The composable: the same state and handlers, wired to `ref`s and to the deps above.
 * ------------------------------------------------------------------ */

export function useSearch(deps: SearchDeps) {
  const { treeData, notesData, selectedNote, guard } = deps;

  /** `Browse.vue`'s `searchQuery` — the search box's model value. */
  const searchQuery = ref('');
  /** What the backend FTS endpoint answered last (see `fetchSearchResults` for why "last" matters). P5.5 (2026-10-29):
   *  these rows are a note plus the search window, which is why the type is `NoteSearchResult` and not `Note`. */
  const filteredNotesSearch = ref<NoteSearchResult[]>([]);
  /** Filtered suggestions for autocomplete */
  const filteredSuggestions = ref<SuggestionItem[]>([]);

  /**
   * The FTS request, on the shared client (P4.0e) instead of a raw axios call with the prefix spelled
   * out. `response.data` was checked before assigning, and that check moved unchanged — which is also
   * why the `catch` leaves the previous answer in place: a failed request keeps the last FTS rows in the
   * suggestion list instead of emptying it. Recorded as-is, not fixed (a behaviour change is not what an
   * extraction PR is for).
   *
   * P5.10 (2026-10-29): the answer is a page and this feature reads its `content`. It asks for ONE page of
   * `SUGGESTION_PAGE_SIZE` 20 and never asks for a second one — a dropdown is not a table and a pager inside one is a
   * second control nobody asked for (the recommendation this file follows while the user's answer to that question is
   * open; changing the number changes this one call). What the previous paragraph records about a failed request is
   * unchanged: the last FTS rows stay.
   */
  const fetchSearchResults = async (query: string) => {
    try {
      const data = await NoteService.searchNotes(query, 0, SUGGESTION_PAGE_SIZE);

      if (data) {
        filteredNotesSearch.value = data.content;
      }
    } catch (error) {
      console.error('Error fetching search results:', error);
    }
  };

  // Search function that will filter both tree and content data
  const searchItems = async () => {
    const query = searchQuery.value.toLowerCase();

    // Filter tree data based on the query
    const filteredTree = findMatchingNodes(treeData.value, query);

    // Filter search all current notes title
    const filteredNote = matchNotesByTitle(notesData.value, query);

    // Filter search all current notes content
    await fetchSearchResults(query);

    // Merge tree and content suggestions
    return buildSuggestions({ tree: filteredTree, notes: filteredNote, fts: filteredNotesSearch.value });
  };

  const onAutocompleteSearch = async () => {
    filteredSuggestions.value = await searchItems();
  };

  /**
   * Open a note that came from a suggestion row, with the unsaved-changes guard in front of it.
   *
   * `P4.3` moved this out of `Browse.vue` verbatim, dialog copy and all, and `P4.5` replaced the inline
   * dialog with the shared `guard()` — the same one `Browse.vue`'s `onRowClick` now runs through, so the
   * ways of opening a note raise one dialog from one place. The action is still
   * `deps.loadRowContent(row)` and nothing about the ordering changed.
   *
   * It is search's to move because the only call sites it has are the two note branches of
   * `onAutocompleteSelect` below.
   */
  const onRowClickFromSearch = (row: Note) => {
    guard(() => deps.loadRowContent(row));
  };

  /**
   * A picked suggestion row. ONE function, three branches, in the original order — including the fact
   * that a tree row calls `onNodeSelect` before writing the selected key while an FTS note row writes
   * the key first and loads the node after, and that an FTS note whose owning node is not in the tree
   * still gets opened (the tree selection is what fails, not the note).
   *
   * P4.4a (D-7): both tree calls ask for `node.key`, the one handle a tree node has. The load used to be
   * asked for the node's `id` member and only the selection fell back to `key` — and `toTreeNode()` never put
   * an `id` on a tree node, so the load got `undefined` (which empties the notes table) while the highlight
   * moved to the real node. Quasar's `QTreeNode` index signature is what let that compile; with the app's own
   * model, reading an `id` off a tree node is a type error. The ORDER of the two calls is the pre-existing
   * behaviour and did not move.
   */
  const onAutocompleteSelect = async (value: SuggestionItem | null) => {
    if (!value) {
      return;
    }

    const type = value.type;

    if (type === 'tree') {
      // `item` is read inside each branch, not once up front: `type` is the discriminant of the union,
      // and that is what narrows it to a tree node here and to a note there.
      const node = value.item;

      if (node) {
        deps.onNodeSelect(node.key);
        deps.selectNodeKey(node.key);
      }
    } else if (type === 'note') {
      const note = value.item;

      if (note) {
        if (value.loaded) {
          onRowClickFromSearch(note);
          selectedNote.value = [];
          selectedNote.value.push(note);
        } else {
          // REMAINS row 3 item 3 (2026-12-19, owner-ordered console strip): 3 debug console.log lines removed here; 0 behavior moved beyond the printing.
          // `parentNotenodeId` is optional on the model, and a real row can carry null (defect D-11: the FTS
          // index also answers notes whose parent node is not in the tree at all). `?? ''` keeps the
          // pre-existing outcome — the lookup simply finds nothing. Per decision **D21** that stays SILENT
          // for the user: no Notify, no dialog, no copy, and `onNodeSelect` is never called with a bogus key,
          // so the note is opened and the tree stays where it was. The line below is a developer-facing
          // console diagnostic, which D21 explicitly allows.
          const parentKey = note.parentNotenodeId ?? '';
          const node = findNodeByKey(treeData.value, parentKey);

          if (!node) {
            console.error('Node not found for', note);
          } else {
            deps.selectNodeKey(parentKey);
            // Awaited, and that is the P4.3b fix (D-8) rather than a style choice: `onNodeSelect` is async
            // and its tail writes the node's notes into the table **and clears `selectedNote`**. Fired
            // without waiting - which is how this flow was written before the split - the selection below
            // landed first and was wiped a tick later when the fetch answered: the note opened, the tree
            // moved, and the row's checkbox stayed empty. Awaiting puts the load first and the selection
            // last, which is the order `Browse.vue`'s own `findAndSelectNode()` (the history/attachment
            // path) already uses: `await onNodeSelect(key)`, and only then select the row.
            await deps.onNodeSelect(parentKey);
          }

          onRowClickFromSearch(note);
          selectedNote.value = [];
          selectedNote.value.push(note);
        }
      }
    } else {
      console.warn('onAutocompleteSelect unknown type =', type);
    }
  };

  return {
    searchQuery,
    filteredSuggestions,
    filteredNotesSearch,
    fetchSearchResults,
    searchItems,
    onAutocompleteSearch,
    onAutocompleteSelect,
    onRowClickFromSearch,
    /** Bound to the pure mapping above; the template's `:get-icon="getIcon"` binding is unchanged. */
    getIcon: iconForSuggestion,
  };
}
