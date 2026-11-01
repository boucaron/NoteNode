import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ref } from 'vue';

import {
  buildSuggestions,
  findMatchingNodes,
  iconForSuggestion,
  matchNotesByTitle,
  useSearch,
  type SearchDeps,
} from './useSearch';
// P4.5: the unsaved-changes dialog is no longer written inside `useSearch.ts` - the feature takes the
// shared `guard`. The fake `$q` below therefore feeds a REAL `useUnsavedChangesGuard`, so this file drives
// the real guard inside the real search flow instead of a copy of it.
import { useUnsavedChangesGuard, type QuasarApi } from '../note/useUnsavedChangesGuard';
import { SUGGESTION_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import type { NoteSearchResult } from '../../models/NoteSearchResult';
// Vite `?raw` imports (the pattern `src/api/client.test.ts` and `useLayoutPanels.test.ts` established):
// the source text of the file P4.3 emptied IS the evidence. No `node:fs` - no @types/node in this project.
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
import searchBarSource from '../../components/SearchBar.vue?raw';
// Re-pointed by P4.collapse-2c: the SearchBar itself did not move (its props and emits are pinned below), but the
// markup that BINDS it left BrowseView.vue for src/components/BrowseChrome.vue, so the five bindings are read
// there now, in the `model.x` spelling decision D26 option 1 gave them.
import chromeSource from '../../components/BrowseChrome.vue?raw';
// Re-pointed by `P4.collapse-2h` (docs/P4-PLAN.md sec E.1): the CALL of this composable left BrowseView.vue's setup
// body for src/features/browse/useBrowseComposition.ts. The declarations this file pins absent from the view are
// therefore pinned absent from BOTH files the setup moved into - otherwise "the view is empty of it" would survive a
// move - and the one member the caller supplies as a thunk (`selectNodeKey`, D-9's single key writer) is read where
// it is written now.
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';
import useSearchSource from './useSearch?raw';
import noteServiceSource from '../../api/endpoints/noteService?raw';
import type { Note } from '../../models/Note';
import type { SuggestionItem } from '../../models/SuggestionItem';
import type { AppTreeNode } from '../../models/TreeNode';

/*
 * P4.3 - why this test exists.
 *
 * `useSearch.ts` is an extraction: the search box's value, the local tree/title filter, the backend FTS
 * request, the merged suggestion list, its glyphs and the pick handler moved out of `Browse.vue`. A move
 * like this is invisible to every gate - typecheck, lint, build, format and the backend capture pair all
 * stay green while the dropdown stops listing anything, lists it in the wrong order, colours the wrong
 * rows or opens the wrong note. So the decisions the moved code makes are pinned here as DATA, and the
 * shape of the move is pinned from the source text.
 *
 * The pure functions are exported for exactly that reason (the harness has no DOM: `vitest.config.ts`
 * runs in a `node` environment). The composable itself is testable too, because it takes its tree, notes,
 * editor and Quasar handles as `deps` - the fakes below drive the whole "load the parent node, then open
 * the note" flow with no browser and no network.
 *
 * Two quirks were pinned as they are, not as they should be. Both were pre-existing in `Browse.vue`, and P4
 * is a behaviour-preserving phase (docs/P4-PLAN.md §C):
 *  - a node row is matched by `label`, and a match STOPS the descent, so a match nested under a matching
 *    ancestor is never suggested — still pinned below, still not fixed;
 *  - `toTreeNode()` (src/mappers/nodeMapper.ts) gives a tree node `key`, `label`, `data`, `parentId`,
 *    `children` and no top-level `id`, while the tree branch of `onAutocompleteSelect` asked for
 *    `item.id` — defect **D-7**. That one is CLOSED by P4.4a: a tree handle is `key` and nothing else, so the
 *    pick now calls the load with the real key and `onNodeSelect(undefined)` is unrepresentable. The test
 *    below is the post-fix shape, and `src/models/TreeNode.ts` + `treeOps.test.ts` are where the model
 *    decision itself is pinned.
 */

/* ------------------------------------------------------------------ *
 * Fixtures
 * ------------------------------------------------------------------ */

/** A tree node of the app's own model (`src/models/TreeNode.ts`): `data` is the full backend row it came
 *  from, because `AppTreeNode.data` is a `NoteNode` and `data.name` is the second half of a rename. */
const treeNode = (key: string, label: string, parentId: string | null, children: AppTreeNode[] = []): AppTreeNode => ({
  key,
  label,
  data: { id: key, name: label, parentId, createDate: null, active: true, revision: 0 },
  parentId,
  children,
});

const treeFixture = (): AppTreeNode[] => [
  treeNode('root-1', 'Documentation', null, [
    treeNode('child-1', 'Deep reports', 'root-1', [treeNode('grandchild-1', 'documentation nested', 'child-1')]),
  ]),
  treeNode('root-2', 'Recipes', null),
];

const loadedNote: Note = {
  id: 'note-loaded',
  title: 'documentation helpers',
  content: 'already open in the notes table',
  parentNotenodeId: 'root-1',
  createDate: null,
  active: true,
  revision: 0,
};

const ftsNote: Note = {
  id: 'note-fts',
  title: 'Deep documentation',
  content: 'found by the backend FTS index only',
  parentNotenodeId: 'child-1',
  createDate: null,
  active: true,
  revision: 0,
};

/** The same note as the table row of its owning node - a different object, the same id, which is all
 *  QTable's selection needs (`row-key="id"`, and `props.selected` is mapped through the row key). */
const tableRowOfFtsNote: Note = { ...ftsNote, id: 'note-fts-table-row' };

const rootRow: AppTreeNode = treeFixture()[0]!;
const treeRow: SuggestionItem = { label: 'Documentation', type: 'tree', item: rootRow, loaded: true };
const loadedRow: SuggestionItem = { label: loadedNote.title, type: 'note', item: loadedNote, loaded: true };
const ftsRow: SuggestionItem = { label: ftsNote.title, type: 'note', item: ftsNote, loaded: false };

/* ------------------------------------------------------------------ *
 * The fake deps the composable is driven with.
 * ------------------------------------------------------------------ */

interface DialogOptions {
  title?: string;
  message?: string;
  persistent?: boolean;
  ok?: { label: string };
  cancel?: { label: string };
}

interface DepsSpy {
  deps: SearchDeps;
  calls: string[];
  dialogs: DialogOptions[];
  /** 'ok' = the Discard button, 'cancel' = Cancel. Chosen per test, before the pick happens. */
  answer: (choice: 'ok' | 'cancel') => void;
}

const makeDeps = (
  options: {
    dirty?: boolean;
    tree?: AppTreeNode[];
    notes?: Note[];
    /** Reproduce what Browse.vue's real `onNodeSelect` actually is: async, and its tail writes the node's
     *  notes into `notesData` AND clears `selectedNote`. With this on, the load lands a microtask LATE -
     *  which is the race D-8 was. */
    lateNodeLoad?: boolean;
    nodeNotes?: Note[];
  } = {},
): DepsSpy => {
  const calls: string[] = [];
  const dialogs: DialogOptions[] = [];
  let dialogAnswer: 'ok' | 'cancel' = 'ok';

  const treeData = ref<AppTreeNode[]>(options.tree ?? treeFixture());
  const notesData = ref<Note[]>(options.notes ?? [loadedNote]);
  const selectedNote = ref<Note[]>([]);

  // Quasar's `$q` is used by the moved code for exactly one thing: the unsaved-changes dialog. The fake
  // reproduces the shape the guard depends on - `$q.dialog(options).onOk(fn).onCancel(fn)`, one chained
  // statement in which Discard is registered first and Cancel second - and dispatches the recorded choice
  // once both handlers exist, i.e. at the `onCancel` registration. The real dialog dispatches on a click;
  // this one has no user, and the moved code awaits nothing either way.
  const $q = {
    dialog: (dialogOptions: DialogOptions) => {
      dialogs.push(dialogOptions);

      let onDiscard: (() => void) | null = null;
      let onCancel: (() => void) | null = null;

      const handle = {
        onOk: (cb: () => void) => {
          onDiscard = cb;
          return handle;
        },
        onCancel: (cb: () => void) => {
          onCancel = cb;

          if (dialogAnswer === 'ok') {
            onDiscard?.();
          } else {
            onCancel?.();
          }

          return handle;
        },
      };

      return handle;
    },
  } as unknown as QuasarApi;

  const { guard } = useUnsavedChangesGuard({
    $q,
    hasContentChanged: () => options.dirty === true,
  });

  const deps: SearchDeps = {
    treeData,
    notesData,
    selectedNote,
    onNodeSelect:
      options.lateNodeLoad === true
        ? async (key) => {
            calls.push(`onNodeSelect:start:${String(key)}`);

            // stands for the notes fetch the real handler awaits
            await Promise.resolve();

            // ...and the tail that wiped the selection when nobody waited for it
            notesData.value = options.nodeNotes ?? [tableRowOfFtsNote];
            selectedNote.value = [];
            calls.push('onNodeSelect:tail:notesData written, selectedNote cleared');
          }
        : (key) => {
            calls.push(`onNodeSelect:${String(key)}`);
          },
    selectNodeKey: (key) => {
      calls.push(`selectNodeKey:${String(key)}`);
    },
    guard,
    loadRowContent: (row) => {
      calls.push(`loadRowContent:${String(row.id)}`);
    },
  };

  return {
    deps,
    calls,
    dialogs,
    answer: (choice) => {
      dialogAnswer = choice;
    },
  };
};

/* ------------------------------------------------------------------ *
 * The FTS endpoint, stubbed.
 *
 * `vi.mock` here rather than the recording-adapter trick `src/api/client.test.ts` uses: the Stage-6 axios
 * gate greps `src` for the axios import and has to find it in `src/api/**` only, so this file must not
 * import axios at all - not even for types. What the request looks like on the wire is proven there (the
 * client composes `/api/notes/search?query=documentation` from a prefix-free path); what this file proves
 * is what the feature does with the answer.
 * ------------------------------------------------------------------ */

const ftsCalls: string[] = [];
/** P5.10 (2026-10-29): which page and which size the dropdown asked for, on every call. */
const ftsPages: [number, number][] = [];
let ftsPayload: Note[] = [];

/** The page shape the stub answers with - the eleven keys of `src/models/Page.ts`, one page holding everything. */
function ftsPage(rows: Note[]): Page<NoteSearchResult> {
  return {
    content: rows as NoteSearchResult[],
    empty: rows.length === 0,
    first: true,
    last: true,
    number: 0,
    numberOfElements: rows.length,
    pageable: { offset: 0, pageNumber: 0, pageSize: SUGGESTION_PAGE_SIZE, paged: true, unpaged: false, sort: UNSORTED },
    size: SUGGESTION_PAGE_SIZE,
    sort: UNSORTED,
    totalElements: rows.length,
    totalPages: 1,
  };
}

/** Built from pieces on purpose (G36): the Stage-6 axios gate greps `src` for the axios import statement
 *  and has to find it in `src/api/**` only. An assertion that spells the whole literal out matches its own
 *  test file, which sits outside `src/api`, and would make that gate lie in both directions. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";

vi.mock('../../api/endpoints/noteService', () => ({
  NoteService: class NoteServiceStub {
    static async searchNotes(query: string, page = 0, size = SUGGESTION_PAGE_SIZE) {
      ftsCalls.push(query);
      ftsPages.push([page, size]);

      return ftsPage(ftsPayload);
    }
  },
}));

beforeEach(() => {
  ftsCalls.length = 0;
  ftsPages.length = 0;
  ftsPayload = [];
});

/* ------------------------------------------------------------------ *
 * The pure decision logic.
 * ------------------------------------------------------------------ */

describe('findMatchingNodes (the tree half of the filter, moved unchanged)', () => {
  it('matches a node whose label contains the query, case-insensitively', () => {
    const tree = treeFixture();

    expect(findMatchingNodes(tree, 'documentation').map((node) => node.key)).toEqual(['root-1']);
    expect(findMatchingNodes(tree, 'DOCUMENTATION').map((node) => node.key)).toEqual(['root-1']);
    expect(findMatchingNodes(tree, 'recipes').map((node) => node.key)).toEqual(['root-2']);
  });

  it('reaches a match deeper in the tree, when nothing above it matches', () => {
    expect(findMatchingNodes(treeFixture(), 'nested').map((node) => node.key)).toEqual(['grandchild-1']);
    expect(findMatchingNodes(treeFixture(), 'reports').map((node) => node.key)).toEqual(['child-1']);
  });

  it('stops the descent at a matching node: a match nested under a match is never suggested', () => {
    // `documentation` matches root-1 AND its grandchild, but the root short-circuits its own subtree.
    expect(findMatchingNodes(treeFixture(), 'documentation').map((node) => node.key)).toEqual(['root-1']);
  });

  it('answers [] when nothing matches, and every root when the query is empty', () => {
    const tree = treeFixture();

    expect(findMatchingNodes(tree, 'zzz')).toEqual([]);
    // `''` is contained in every label, and a label-less node falls back to `''` too, so clearing the
    // search box lists the whole tree. Pinned because no gate would see that being changed by accident.
    expect(findMatchingNodes(tree, '').map((node) => node.key)).toEqual(['root-1', 'root-2']);
    expect(findMatchingNodes([{} as AppTreeNode], '').length).toBe(1);
  });
});

describe('the tree lookup has ONE owner now (the D-7 wiring, closed by P4.4a)', () => {
  it('this file no longer carries a traversal of its own - it asks the tree module for one', () => {
    expect(useSearchSource).not.toContain('function findNodeById(');
    expect(useSearchSource).toContain("import { findNodeByKey } from '../tree/treeOps';");
    expect(useSearchSource).toContain('findNodeByKey(treeData.value, parentKey)');
  });

  it('and the feature never reaches into a tree node for anything but its key', () => {
    // The `id` member is what D-7 was: a field no tree node ever had, readable only because Quasar's
    // QTreeNode ends in Record<string, any>. The literal below is built from pieces so this assertion cannot
    // match its own file, and so a comment elsewhere in useSearch.ts that NAMES the old shape in prose does
    // not make this pin fail (gotcha G36: an acceptance grep must not match the text written to explain it).
    expect(useSearchSource).not.toContain('node' + '.' + 'id');
    expect(useSearchSource).toContain('deps.onNodeSelect(node.key)');
    expect(useSearchSource).toContain('deps.selectNodeKey(node.key)');
  });
});

describe('matchNotesByTitle (the notes-table half of the filter)', () => {
  it('filters the notes of the open node by title, case-insensitively', () => {
    const notes = [loadedNote, ftsNote, { ...ftsNote, id: 'unrelated', title: 'Unrelated note' }];

    expect(matchNotesByTitle(notes, 'DOCUMENTATION').map((note) => note.id)).toEqual(['note-loaded', 'note-fts']);
    expect(matchNotesByTitle(notes, 'deep').map((note) => note.id)).toEqual(['note-fts']);
    expect(matchNotesByTitle(notes, 'zzz')).toEqual([]);
  });
});

describe('buildSuggestions (the mapping the dropdown renders)', () => {
  it('puts tree rows first, then the already-loaded notes, then the FTS answers', () => {
    const tree = treeFixture();
    const suggestions = buildSuggestions({ tree: [tree[0]!], notes: [loadedNote], fts: [ftsNote] });

    expect(suggestions.map((s) => s.type)).toEqual(['tree', 'note', 'note']);
    expect(suggestions.map((s) => s.loaded)).toEqual([true, true, false]);
    expect(suggestions.map((s) => s.label)).toEqual(['Documentation', 'documentation helpers', 'Deep documentation']);
    // the two `any` members the model used to carry are now the real thing: a tree node, or a Note
    expect(suggestions[0]!.item).toBe(tree[0]);
    expect((suggestions[0]!.item as AppTreeNode).key).toBe('root-1');
    expect((suggestions[2]!.item as Note).id).toBe('note-fts');
  });

  it('leaves an empty group empty instead of shifting rows between groups', () => {
    const tree = treeFixture();

    expect(buildSuggestions({ tree: [], notes: [loadedNote], fts: [] })).toHaveLength(1);
    expect(buildSuggestions({ tree: [tree[0]!], notes: [], fts: [] })).toHaveLength(1);
    expect(buildSuggestions({ tree: [], notes: [], fts: [] })).toEqual([]);
  });

  /**
   * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2): the search window travels with the rows the search endpoint
   * answered, and with no other row. `snippet` is left UNSET - not an empty string - on a tree row and on a note that
   * is already on screen, so the renderer can tell "not a search hit" from "a search hit with nothing to show".
   */
  it('carries the search window on the FTS rows and on no other row', () => {
    const withWindow = { ...ftsNote, snippet: '<b>Deep</b> documentation' };
    const noWindow = { ...ftsNote, id: 'note-fts-no-window', snippet: '' };
    const suggestions = buildSuggestions({
      tree: [treeFixture()[0]!],
      notes: [loadedNote],
      fts: [withWindow, noWindow],
    });

    expect(suggestions[0]!.snippet).toBeUndefined();
    expect(suggestions[1]!.snippet).toBeUndefined();
    expect(suggestions[2]!.snippet).toBe('<b>Deep</b> documentation');
    expect(suggestions[3]!.snippet).toBe('');
  });

  it('labels a tree row with the node label, and a note row with the note title', () => {
    // The cast is the finding: `AppTreeNode.label` is a required string, so a label-less node is not
    // representable in the app model any more - which is exactly what the typed model is for (D-7/D-12 are
    // both members Quasar's Record<string, any> used to allow). The `label ?? ''` fallback is the moved
    // behaviour and stays, so the pin stays too, via `unknown`.
    const labelless = { key: 'no-label', children: [] } as unknown as AppTreeNode;
    const suggestions = buildSuggestions({ tree: [labelless], notes: [], fts: [] });

    // `label ?? ''` is the original expression, moved unchanged
    expect(suggestions[0]!.label).toBe('');
  });
});

describe('iconForSuggestion (getIcon): the glyphs the dropdown shows', () => {
  it('names a folder for a node row and a document for a note row', () => {
    // Quasar / Material-Icons ligature names - the same ones the menu model uses (P3.1 replaced the old
    // PrimeVue ligature names with them). The PrimeIcons-ligature acceptance grep of P4-PLAN.md §E.2 finds
    // none of them in `src`, here included.
    expect(iconForSuggestion(treeRow)).toBe('folder');
    expect(iconForSuggestion(loadedRow)).toBe('description');
    expect(iconForSuggestion(ftsRow)).toBe('description');
  });

  it('falls back to help_outline for a type the map does not know', () => {
    const unknown = { label: 'x', type: 'other', item: null, loaded: false } as unknown as SuggestionItem;

    expect(iconForSuggestion(unknown)).toBe('help_outline');
  });
});

/* ------------------------------------------------------------------ *
 * The composable, driven end to end.
 * ------------------------------------------------------------------ */

describe('useSearch: the search that filters the tree and the notes table live', () => {
  it('asks the endpoint service for the query and merges its answer last', async () => {
    ftsPayload = [ftsNote];
    const { deps } = makeDeps();
    const search = useSearch(deps);

    search.searchQuery.value = 'documentation';
    await search.onAutocompleteSearch();

    // the query reaches the api layer lowercased, exactly as `searchItems` passed it to the raw axios call;
    // the URI itself (prefix-free path + the client's /api base) is pinned in src/api/client.test.ts
    expect(ftsCalls).toEqual(['documentation']);
    // P5.10: the dropdown asks for ONE page, of 20 rows, and never for a second one.
    expect(ftsPages).toEqual([[0, SUGGESTION_PAGE_SIZE]]);

    expect(search.filteredSuggestions.value.map((s) => s.label)).toEqual([
      'Documentation',
      'documentation helpers',
      'Deep documentation',
    ]);
    expect(search.filteredSuggestions.value.map((s) => s.loaded)).toEqual([true, true, false]);
    expect(search.filteredNotesSearch.value.map((note) => note.id)).toEqual(['note-fts']);
  });

  it('passes the lowercased query to the endpoint, not the mixed-case text the user typed', async () => {
    const { deps } = makeDeps();
    const search = useSearch(deps);

    search.searchQuery.value = 'DOCUMENTATION';
    await search.onAutocompleteSearch();

    expect(ftsCalls).toEqual(['documentation']);
  });

  it('lists the tree hits and the open node notes even when the FTS endpoint answers nothing', async () => {
    ftsPayload = [];
    const { deps } = makeDeps();
    const search = useSearch(deps);

    search.searchQuery.value = 'documentation';
    await search.onAutocompleteSearch();

    expect(search.filteredSuggestions.value.map((s) => s.type)).toEqual(['tree', 'note']);
  });

  it('hands the renderer one bound getIcon, so the template binding did not move', () => {
    const { deps } = makeDeps();
    const search = useSearch(deps);

    expect(search.getIcon(treeRow)).toBe('folder');
    expect(search.getIcon(ftsRow)).toBe('description');
  });
});

describe('useSearch: onAutocompleteSelect - ONE function, three branches', () => {
  it('a tree row loads the node first, then writes the selected key (the original order, the real key)', async () => {
    const {
      deps,
      calls,
      deps: { selectedNote },
    } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(treeRow);

    // D-7 CLOSED by P4.4a. The pin used to read ['onNodeSelect:undefined', 'selectNodeKey:root-1'] because
    // the tree branch asked for `item.id`, which no tree node has: the load emptied the notes table and only
    // the selection got the real key. Both calls now get `key`, and the ORDER - load first, select second -
    // is the pre-existing behaviour this step was not allowed to change.
    expect(calls).toEqual(['onNodeSelect:root-1', 'selectNodeKey:root-1']);
    expect(selectedNote.value).toEqual([]);
  });

  it('a note row that is already loaded opens the note and selects it, without touching the tree', async () => {
    const {
      deps,
      calls,
      deps: { selectedNote },
    } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(loadedRow);

    expect(calls).toEqual(['loadRowContent:note-loaded']);
    expect(selectedNote.value.map((note) => note.id)).toEqual(['note-loaded']);
  });

  it('an FTS hit loads the OWNING NODE, then opens the note - in one call, in that order', async () => {
    const {
      deps,
      calls,
      deps: { selectedNote },
    } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(ftsRow);

    // The reverse of the tree branch: here the key is written first and the node loaded after it.
    expect(calls).toEqual(['selectNodeKey:child-1', 'onNodeSelect:child-1', 'loadRowContent:note-fts']);
    expect(selectedNote.value.map((note) => note.id)).toEqual(['note-fts']);
  });

  it('awaits the owning-node load, so that load cannot wipe the selection (the D-8 fix)', async () => {
    // Browse.vue's real `onNodeSelect` is async and ENDS with `notesData.value = notes;` and
    // `selectedNote.value = []`. Fired without waiting - the way this flow was written before the split -
    // the selection below landed first and was cleared a microtask later: the note opened, the tree moved,
    // and the notes-table checkbox stayed empty. This fake reproduces that late tail.
    const {
      deps,
      calls,
      deps: { selectedNote, notesData },
    } = makeDeps({ lateNodeLoad: true });
    const search = useSearch(deps);

    await search.onAutocompleteSelect(ftsRow);

    expect(calls).toEqual([
      'selectNodeKey:child-1',
      'onNodeSelect:start:child-1',
      'onNodeSelect:tail:notesData written, selectedNote cleared',
      'loadRowContent:note-fts',
    ]);

    // the node's own notes are in the table (that is what makes a checkbox exist to tick), and the note
    // picked from the dropdown is still the selected row AFTER the load cleared the selection
    expect(notesData.value.map((note) => note.id)).toEqual(['note-fts-table-row']);
    expect(selectedNote.value.map((note) => note.id)).toEqual(['note-fts']);
  });

  it('an FTS hit whose owning node is NOT in the tree still opens the note', async () => {
    const orphan: SuggestionItem = {
      label: 'Orphan',
      type: 'note',
      item: { ...ftsNote, id: 'note-orphan', parentNotenodeId: 'not-in-the-tree' },
      loaded: false,
    };
    const { deps, calls } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(orphan);

    expect(calls).toEqual(['loadRowContent:note-orphan']);
  });

  it('a note row with no parent id at all behaves the same way (the lookup simply finds nothing)', async () => {
    // The fixture is built by DROPPING the key, not by writing `undefined`: `ftsNote` HAS a parent ('child-1'), so a
    // spread alone would carry it, and exactOptionalPropertyTypes leaves `Note.parentNotenodeId?: string` no room for
    // an explicit undefined. The rest-destructure names the drop; `_noParent` is this repo's own "intentionally
    // unused" spelling (eslint.config.mjs varsIgnorePattern, and tsconfig's noUnusedLocals accepting TS6133 ^_).
    const { parentNotenodeId: _noParent, ...ftsNoteWithoutParent } = ftsNote;

    const noParent: SuggestionItem = {
      label: 'No parent',
      type: 'note',
      item: { ...ftsNoteWithoutParent, id: 'note-noparent' },
      loaded: false,
    };
    const { deps, calls } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(noParent);

    expect(calls).toEqual(['loadRowContent:note-noparent']);
  });

  it('an empty parent id marks NOTHING on the tree, and the note still opens (D-11, decided D21: silent)', async () => {
    // The real row this models is `RootNote`, which /notes/search answers with parentNotenodeId null while
    // the tree holds only active nodes. D-21 decided there is no Notify, no dialog and no copy; what P4.4 had
    // to make coherent is the path: the note is opened, the tree is untouched, and no handler is called with
    // the empty key. So this pins an EMPTY call list for the tree half - not a `selectNodeKey:` entry.
    const emptyParent: SuggestionItem = {
      label: 'Empty parent',
      type: 'note',
      item: { ...ftsNote, id: 'note-emptyparent', parentNotenodeId: '' },
      loaded: false,
    };
    const {
      deps,
      calls,
      deps: { selectedNote },
    } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(emptyParent);

    expect(calls).toEqual(['loadRowContent:note-emptyparent']);
    expect(calls.some((call) => call.includes('selectNodeKey'))).toBe(false);
    expect(calls.some((call) => call.includes('onNodeSelect'))).toBe(false);
    // the note itself is still selected in the table and opened in the editor
    expect(selectedNote.value.map((note) => note.id)).toEqual(['note-emptyparent']);
  });

  it('replaces the notes selection instead of adding to it', async () => {
    const {
      deps,
      deps: { selectedNote },
    } = makeDeps();
    const search = useSearch(deps);

    selectedNote.value = [{ id: 'stale', title: 'stale', content: '', createDate: null, active: true, revision: 0 }];
    await search.onAutocompleteSelect(loadedRow);

    expect(selectedNote.value.map((note) => note.id)).toEqual(['note-loaded']);
  });

  it('does nothing for a null pick, and warns (without throwing) for an unknown type', async () => {
    const { deps, calls } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(null);
    await search.onAutocompleteSelect({
      label: 'x',
      type: 'other',
      item: null,
      loaded: false,
    } as unknown as SuggestionItem);

    expect(calls).toEqual([]);
  });
});

describe('useSearch: the unsaved-changes guard in front of opening a note', () => {
  it('opens straight away when the editor is clean', () => {
    const { deps, calls, dialogs } = makeDeps({ dirty: false });
    const search = useSearch(deps);

    search.onRowClickFromSearch(ftsNote);

    expect(calls).toEqual(['loadRowContent:note-fts']);
    expect(dialogs).toEqual([]);
  });

  it('asks first when the editor is dirty, and loads the note only on Discard', async () => {
    const { deps, calls, dialogs, answer } = makeDeps({ dirty: true });
    const search = useSearch(deps);

    answer('ok');
    await search.onAutocompleteSelect(ftsRow);

    expect(dialogs).toHaveLength(1);
    // the dialog copy is the same one Browse.vue's onRowClick raises, moved verbatim
    expect(dialogs[0]!.title).toBe('Unsaved Changes');
    expect(dialogs[0]!.message).toBe('You have unsaved changes. Do you want to discard them?');
    expect(dialogs[0]!.ok).toEqual({ label: 'Discard' });
    expect(dialogs[0]!.cancel).toEqual({ label: 'Cancel' });
    expect(calls).toEqual(['selectNodeKey:child-1', 'onNodeSelect:child-1', 'loadRowContent:note-fts']);
  });

  it('on Cancel nothing is loaded, but the notes highlight still moves (the D-5 shape)', async () => {
    const {
      deps,
      calls,
      deps: { selectedNote },
      answer,
    } = makeDeps({ dirty: true });
    const search = useSearch(deps);

    answer('cancel');
    await search.onAutocompleteSelect(loadedRow);

    expect(calls).toEqual([]);
    expect(selectedNote.value.map((note) => note.id)).toEqual(['note-loaded']);
  });
});

/* ------------------------------------------------------------------ *
 * A count helper for the two source-text blocks below. G50, learned on `P4.7a` and biting again here: every
 * needle is TAG-, IMPORT- or CALL-shaped. A bare `q-menu`, `q-input`, `no-focus` or `searchInput` would count
 * the header comment in `SearchBar.vue` that names what `P4.search-1` removed — and `SearchBar.vue` does carry
 * such a comment on purpose.
 * ------------------------------------------------------------------ */
const countIn = (source: string, needle: string) => source.split(needle).length - 1;

/* ------------------------------------------------------------------ *
 * D-6, found by the user during the P4.3 browser check: the dropdown stayed open after a pick.
 * Source-text proof only (the pattern useLayoutPanels.test.ts uses for template bindings): what actually
 * closes the dropdown is the browser check, this only pins the shape of the thing that does it.
 *
 * RE-POINTED by `P4.search-1` (2026-10-20), the FACT unchanged. The pin used to read "our q-menu has a model,
 * so a pick can close it". `P4.search-1` replaced the `q-input` + `q-menu` pair with `q-select`, so this
 * component owns no popup at all and the fact splits in two, both halves named rather than assumed:
 *   (a) the parent still owns the OPTIONS and the FILTER — pinned below, from this component's source;
 *   (b) a pick closes the dropdown — that is Quasar's own now, measured on quasar 2.35.1
 *       `QSelect.js:627-634` (`toggleOption`: `updateInputValue(props.fillInput ? label : '', true, true)` then
 *       `hidePopup()`) and it is a CITATION, not a pin: no Vitest test of ours drives a click, and component
 *       tests are P6.5's (Playwright). The rung this fact now closes on is the browser pass.
 * `suggestionsOpen` is retired with a record in docs/P4-LOG.md §4 — not deleted.
 * ------------------------------------------------------------------ */
describe('D-6: SearchBar owns no popup, and the parent still owns the options', () => {
  it('the q-input + q-menu pair D-6 fixed is gone, and with it the model that made the menu controlled', () => {
    expect(countIn(searchBarSource, '<q-input')).toBe(0);
    expect(countIn(searchBarSource, '<q-menu')).toBe(0);
    expect(countIn(searchBarSource, 'suggestionsOpen')).toBe(0);
  });

  it('the list the dropdown renders is still the parent array, filtered by the parent and not by Quasar', () => {
    // `on-filter` present is what makes Quasar render `options` verbatim (QSelect.js:1275-1279, :1724-1726),
    // and it is attached in the EVENT form, which is measured, not stylistic: Vue's emit() looks handlers up
    // in the RAW vnode props (@vue/runtime-core :4570-4572), so the kebab prop form compiles to a key that
    // QSelect's own emit('filter', value, done, abort) would never find (QSelect.js:1295-1343) -- seen in
    // the browser on 2026-10-20: no request, no popup, this handler never called.
    expect(countIn(searchBarSource, ':options="filteredSuggestions"')).toBe(1);
    expect(countIn(searchBarSource, '@filter="onFilter"')).toBe(1);
  });

  it('the three events the view wires are still emitted, and in the order useSearch needs them', () => {
    // `onAutocompleteSearch()` takes NO argument (useSearch.ts:216) and reads searchQuery.value itself
    expect(countIn(searchBarSource, "emit('update:modelValue', val)")).toBe(1);
    expect(countIn(searchBarSource, "emit('search', val)")).toBe(1);
    expect(countIn(searchBarSource, "emit('select', item)")).toBe(1);
    expect(searchBarSource.indexOf("emit('update:modelValue', val)")).toBeLessThan(
      searchBarSource.indexOf("emit('search', val)"),
    );
  });

  it('and the parent is asked for a search only when the text really changed (a click opens the popup too)', () => {
    // showPopup() calls filter() as well (QSelect.js:1724-1726) and a click in the control opens it
    // (:1926-1955); without this guard a click in an empty box would issue a FTS request the q-input never made.
    expect(countIn(searchBarSource, 'if (val !== props.modelValue) {')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * D-15, found by the user during the P4.collapse-2 pre-check (2026-10-20): typing in the search field lost the
 * caret as soon as the suggestion list appeared, without Enter being pressed. `P4.fix-5` (0d0ddf8) fixed it on
 * the `q-menu` and on this file's own refocus call; `P4.search-1` removed the `q-menu` the fix was written for.
 *
 * RETIRED, with the record in docs/P4-LOG.md §4 (the repo rule is re-point or retire-with-a-record, never
 * delete). The guarantee is NOT dropped — it moved into Quasar, and the two lines that hold it are measured
 * rather than assumed, on quasar 2.35.1 `QSelect.js`: the menu QSelect builds for itself carries
 * `noRefocus: true` + `noFocus: true` (:1399-1400), and a pick puts the caret back on the field at :641
 * (`if (!closesDialog) targetRef.value?.focus()`). The option rows carry `tabindex: -1` (:413), so the
 * focusable-row half of the defect cannot reappear either.
 * ------------------------------------------------------------------ */
describe('D-15: the two halves of the fix are retired with the popup they guarded', () => {
  it('no q-menu tag, no no-focus attribute, no searchInput ref, no manual focus — all four answer 0', () => {
    expect(countIn(searchBarSource, '<q-menu')).toBe(0);
    expect(countIn(searchBarSource, 'no-focus>')).toBe(0);
    expect(countIn(searchBarSource, 'ref="searchInput"')).toBe(0);
    expect(countIn(searchBarSource, 'searchInput')).toBe(0);
  });

  it('what this file still has to do itself is put the display text back (Quasar clears it on a pick and on a blur)', () => {
    // :627-631 clears the text on the pick, :1921-1925 + :1742-1751 clear it on focusout. The `true` second
    // argument is load-bearing: `if (!noFiltering) filter(val)` (:1271) would re-fire the filter, fire a second
    // search and re-open the popup the pick has just closed (:1317-1338).
    expect(countIn(searchBarSource, 'updateInputValue(props.modelValue, true)')).toBe(1);
    expect(countIn(searchBarSource, '@blur="onBlur"')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * D-8, found by the user during the same pass: the notes-table checkbox was not ticked after a pick.
 * Pinned as behaviour, not as source text - see the lateNodeLoad fake above.
 * ------------------------------------------------------------------ */

describe('what D-8 was: the node load an FTS pick starts really does clear the selection', () => {
  it("onNodeSelect's tail empties selectedNote - which is why the pick has to wait for it", async () => {
    const {
      deps,
      deps: { selectedNote },
    } = makeDeps({ lateNodeLoad: true });

    // The same handler the pick calls, fired on its own: the guard in the ordering test above is a real
    // guard, not a tautology - a late load does wipe a selection that was made before it finished.
    selectedNote.value = [ftsNote];
    const load = deps.onNodeSelect('child-1');

    expect(selectedNote.value.map((note) => note.id)).toEqual(['note-fts']);

    await load;

    expect(selectedNote.value).toEqual([]);
  });
});

describe('what P4.3 moved is gone from the caller files, and what the template binds did not move', () => {
  it('no caller file declares any moved member - view, composition, dialog half', () => {
    for (const declaration of [
      'const searchQuery = ref(',
      'const filteredNotesSearch = ref(',
      'const fetchSearchResults =',
      'const searchItems =',
      'const filteredSuggestions = ref(',
      'const onAutocompleteSearch =',
      'const getIcon =',
      'const onAutocompleteSelect =',
      'const onRowClickFromSearch =',
      'const findMatchingNodes =',
      'function findNodeById(',
      "import { SuggestionItem } from '../models/SuggestionItem';",
      "const searchUrl = '/api/notes/search';",
      'axios.get(searchUrl',
    ]) {
      /* `P4.collapse-2h` extended the set to the two files the view's setup body moved into: a negative that only
         reads the old folder cannot tell an empty file from a declaration that moved one file down. */
      for (const source of [browseSource, compositionSource, dialogViewsSource]) {
        expect(source, declaration).not.toContain(declaration);
      }
    }

    // P4.4 changed the tree half of this wiring: `Browse.vue`'s local `selectNodeByKey` is gone and the key
    // lands on the tree store (`treeStore.selectNodeKey`), the one writer of the single QTree key (D-9).
    /* Re-pointed by `P4.7` (never softened): the comment used to say the raw-axios sites P4.4-P4.7 own are
       still here. `P4.4` / `P4.5` / `P4.6` each removed the ones they owned and `P4.7` removed the last one
       (`HistoryDialog`'s history read, now `NoteService.notesHistory`), so the same pin reads the other way -
       the axios import is GONE from the view, and `client.test.ts` counts what is left outside `src/api`: 0.
       Re-pointed a third time by `P4.collapse-2h`: the store-key write the caller supplies is now the composition's
       thunk (`selectNodeKey: (nodeKey) => treeStore.selectNodeKey(nodeKey),`), exactly 1 there, 0 in the view and 0
       in the dialog half - the call-shaped spelling `treeStore.selectNodeKey(` is what answers, not a bare name. */
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(source).not.toContain('const selectNodeByKey = (nodeKey: string) => {');
      expect(source).not.toContain(AXIOS_IMPORT_TEXT);
    }
    expect(compositionSource).toContain('treeStore.selectNodeKey(nodeKey)');
    expect(browseSource).not.toContain('treeStore.selectNodeKey(nodeKey)');
    expect(dialogViewsSource).not.toContain('treeStore.selectNodeKey(nodeKey)');
  });

  it('the five SearchBar bindings in the template are the same five', () => {
    // P4.collapse-2c re-pointed WHERE these five are read, not WHAT they are: the box moved into the chrome
    // component with its five bindings intact, each one now spelled through the single model prop. Still FIVE,
    // still the same five names, and `SearchBar.vue`'s own props/emits (pinned in the next test) are untouched.
    // G50, said out loud: `BrowseChrome.vue`'s own script comment QUOTES these bindings, so they are counted in
    // its template block only - markup, not prose about the markup.
    const chromeTemplate = chromeSource.slice(chromeSource.indexOf('<template>'), chromeSource.indexOf('</template>'));

    for (const binding of [
      'v-model="model.searchQuery"',
      ':filtered-suggestions="model.filteredSuggestions"',
      ':get-icon="model.getIcon"',
      '@search="model.onAutocompleteSearch"',
      '@select="model.onAutocompleteSelect"',
    ]) {
      expect(chromeTemplate, binding).toContain(binding);
    }
    // ...and none of the five survived in the view (a binding that moves must move, or the chrome has a second
    // copy of it and D26's "one source of truth" is false).
    for (const binding of [
      'v-model="searchQuery"',
      ':filtered-suggestions="filteredSuggestions"',
      ':get-icon="getIcon"',
      '@search="onAutocompleteSearch"',
      '@select="onAutocompleteSelect"',
    ]) {
      expect(browseSource, binding).not.toContain(binding);
    }
  });

  it('the renderer keeps its SHAPE, not its markup (re-pointed by P4.search-1); only the two prop types stopped being any', () => {
    // The `any` half of this pin is P4.3's and untouched: the two props are still typed.
    expect(searchBarSource).toContain('PropType<SuggestionItem[]>');
    expect(searchBarSource).toContain('PropType<(item: SuggestionItem) => string>');
    expect(searchBarSource).not.toContain('PropType<any[]>');
    expect(searchBarSource).not.toContain('(item: any)');

    /* The third needle this file owned — the q-menu row markup — is the one P4-PLAN §B's "still open" row did
       NOT list, and `P4.search-1` broke it: the dropdown is q-select's, so Quasar renders the rows and there is
       no v-for left here. RETIRED with the record in docs/P4-LOG.md §4 (re-point or retire, never delete). What
       the pin is really for survives, re-pointed: the row keeps Quasar's own row contract (QSelect.js:406-439:
       clickable / active / focused / role="option" / tabindex -1 / the onClick that reaches toggleOption), the
       same glyph function and the same colour-by-state. */
    expect(countIn(searchBarSource, '<q-item v-for=')).toBe(0);
    expect(countIn(searchBarSource, '<q-item v-bind="scope.itemProps">')).toBe(1);
    expect(countIn(searchBarSource, ':name="getIcon(asSuggestion(scope.opt))"')).toBe(1);
    expect(countIn(searchBarSource, ":color=\"asSuggestion(scope.opt).loaded ? 'positive' : ''\"")).toBe(1);
  });

  it('the feature file reaches the backend only through src/api', () => {
    expect(useSearchSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(useSearchSource).toContain('NoteService.searchNotes(query, 0, SUGGESTION_PAGE_SIZE)');
    // prefix-free on the shared client, so axios composes /api/notes/search - client.test.ts proves it
    expect(noteServiceSource).toContain("apiClient.get('/notes/search'");
  });
});
