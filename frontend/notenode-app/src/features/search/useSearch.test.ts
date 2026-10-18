import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { QTreeNode } from 'quasar';
import { ref } from 'vue';

import {
  buildSuggestions,
  findMatchingNodes,
  findNodeById,
  iconForSuggestion,
  matchNotesByTitle,
  useSearch,
  type QuasarApi,
  type SearchDeps,
} from './useSearch';
// Vite `?raw` imports (the pattern `src/api/client.test.ts` and `useLayoutPanels.test.ts` established):
// the source text of the file P4.3 emptied IS the evidence. No `node:fs` - no @types/node in this project.
import browseSource from '../../views/Browse.vue?raw';
import searchBarSource from '../../components/SearchBar.vue?raw';
import useSearchSource from './useSearch?raw';
import noteServiceSource from '../../api/endpoints/noteService?raw';
import type { Note } from '../../models/Note';
import type { SuggestionItem } from '../../models/SuggestionItem';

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
 * Two quirks are pinned as they are, not as they should be. Both are pre-existing in `Browse.vue`, and P4
 * is a behaviour-preserving phase (docs/P4-PLAN.md §C):
 *  - a node row is matched by `label`, and a match STOPS the descent, so a match nested under a matching
 *    ancestor is never suggested;
 *  - `toTreeNode()` (src/mappers/nodeMapper.ts) gives a tree node `key`, `label`, `data`, `parentId`,
 *    `children` - no top-level `id`. The tree branch of `onAutocompleteSelect` asks for `item.id` first
 *    and falls back to `item.key` only for the selection, so picking a tree row calls `onNodeSelect` with
 *    `undefined` (which empties the notes list) and then selects the real key. Recorded for P4.4, which
 *    owns that wiring; not fixed here.
 */

/* ------------------------------------------------------------------ *
 * Fixtures
 * ------------------------------------------------------------------ */

const treeFixture = (): QTreeNode[] => [
  {
    key: 'root-1',
    label: 'Documentation',
    data: { id: 'root-1', name: 'Documentation' },
    parentId: null,
    children: [
      {
        key: 'child-1',
        label: 'Deep reports',
        data: { id: 'child-1', name: 'Deep reports' },
        parentId: 'root-1',
        children: [
          {
            key: 'grandchild-1',
            label: 'documentation nested',
            data: { id: 'grandchild-1', name: 'documentation nested' },
            parentId: 'child-1',
            children: [],
          },
        ],
      },
    ],
  },
  {
    key: 'root-2',
    label: 'Recipes',
    data: { id: 'root-2', name: 'Recipes' },
    parentId: null,
    children: [],
  },
];

const loadedNote: Note = {
  id: 'note-loaded',
  title: 'documentation helpers',
  content: 'already open in the notes table',
  parentNotenodeId: 'root-1',
  createDate: null,
  active: true,
};

const ftsNote: Note = {
  id: 'note-fts',
  title: 'Deep documentation',
  content: 'found by the backend FTS index only',
  parentNotenodeId: 'child-1',
  createDate: null,
  active: true,
};

/** The same note as the table row of its owning node - a different object, the same id, which is all
 *  QTable's selection needs (`row-key="id"`, and `props.selected` is mapped through the row key). */
const tableRowOfFtsNote: Note = { ...ftsNote, id: 'note-fts-table-row' };

const rootRow: QTreeNode = treeFixture()[0]!;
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
    tree?: QTreeNode[];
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

  const treeData = ref<QTreeNode[]>(options.tree ?? treeFixture());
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

  const deps: SearchDeps = {
    treeData,
    notesData,
    selectedNote,
    $q,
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
    hasContentChanged: () => options.dirty === true,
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
let ftsPayload: Note[] = [];

/** Built from pieces on purpose (G36): the Stage-6 axios gate greps `src` for the axios import statement
 *  and has to find it in `src/api/**` only. An assertion that spells the whole literal out matches its own
 *  test file, which sits outside `src/api`, and would make that gate lie in both directions. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";

vi.mock('../../api/endpoints/noteService', () => ({
  NoteService: class NoteServiceStub {
    static async searchNotes(query: string) {
      ftsCalls.push(query);

      return ftsPayload;
    }
  },
}));

beforeEach(() => {
  ftsCalls.length = 0;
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
    expect(findMatchingNodes([{} as QTreeNode], '').length).toBe(1);
  });
});

describe('findNodeById (moved unchanged): a depth-first search by node KEY', () => {
  it('finds a node at any depth', () => {
    const tree = treeFixture();

    expect(findNodeById(tree, 'root-2')?.label).toBe('Recipes');
    expect(findNodeById(tree, 'grandchild-1')?.label).toBe('documentation nested');
  });

  it('answers null for a key the tree does not have', () => {
    expect(findNodeById(treeFixture(), 'nope')).toBeNull();
    expect(findNodeById(treeFixture(), '')).toBeNull();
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
    expect((suggestions[0]!.item as QTreeNode).key).toBe('root-1');
    expect((suggestions[2]!.item as Note).id).toBe('note-fts');
  });

  it('leaves an empty group empty instead of shifting rows between groups', () => {
    const tree = treeFixture();

    expect(buildSuggestions({ tree: [], notes: [loadedNote], fts: [] })).toHaveLength(1);
    expect(buildSuggestions({ tree: [tree[0]!], notes: [], fts: [] })).toHaveLength(1);
    expect(buildSuggestions({ tree: [], notes: [], fts: [] })).toEqual([]);
  });

  it('labels a tree row with the node label, and a note row with the note title', () => {
    const labelless = { key: 'no-label', children: [] } as QTreeNode;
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
  it('a tree row loads the node first, then writes the selected key (the original order)', async () => {
    const {
      deps,
      calls,
      deps: { selectedNote },
    } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(treeRow);

    // Pinned as-is, quirk included (D-7, owned by P4.4): a tree node built by toTreeNode() has no
    // top-level `id`, so the load is asked for `undefined` and only the selection gets the real key.
    expect(calls).toEqual(['onNodeSelect:undefined', 'selectNodeKey:root-1']);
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
    const noParent: SuggestionItem = {
      label: 'No parent',
      type: 'note',
      item: { ...ftsNote, id: 'note-noparent', parentNotenodeId: undefined },
      loaded: false,
    };
    const { deps, calls } = makeDeps();
    const search = useSearch(deps);

    await search.onAutocompleteSelect(noParent);

    expect(calls).toEqual(['loadRowContent:note-noparent']);
  });

  it('replaces the notes selection instead of adding to it', async () => {
    const {
      deps,
      deps: { selectedNote },
    } = makeDeps();
    const search = useSearch(deps);

    selectedNote.value = [{ id: 'stale', title: 'stale', content: '', createDate: null, active: true }];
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
 * D-6, found by the user during the P4.3 browser check: the dropdown stayed open after a pick.
 * Source-text proof only (the pattern useLayoutPanels.test.ts uses for template bindings): what actually
 * closes the menu is the browser check, this only pins that the menu is a controlled one.
 * ------------------------------------------------------------------ */

describe("D-6: SearchBar's q-menu is a controlled menu", () => {
  it('it has a model at all (it used to have none, which is why nothing ever closed it)', () => {
    expect(searchBarSource).toContain('<q-menu v-if="filteredSuggestions.length > 0" v-model="suggestionsOpen">');
    expect(searchBarSource).toContain('const suggestionsOpen = ref(false);');
  });

  it('typing opens it and picking a row closes it', () => {
    // the two assignments, in the two handlers the component exposes to the template
    expect(searchBarSource).toContain('suggestionsOpen.value = true');
    expect(searchBarSource).toContain('suggestionsOpen.value = false');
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

describe('what P4.3 moved is gone from Browse.vue, and what the template binds did not move', () => {
  it('the view no longer declares any moved member', () => {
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
      expect(browseSource).not.toContain(declaration);
    }

    // P4.4 changed the tree half of this wiring: `Browse.vue`'s local `selectNodeByKey` is gone and the key
    // lands on the tree store (`treeStore.selectNodeKey`), the one writer of the single QTree key (D-9).
    // The four raw-axios sites P4.4-P4.7 own are still here (client.test.ts counts them).
    expect(browseSource).not.toContain('const selectNodeByKey = (nodeKey: string) => {');
    expect(browseSource).toContain('treeStore.selectNodeKey(nodeKey)');
    expect(browseSource).toContain(AXIOS_IMPORT_TEXT);
  });

  it('the five SearchBar bindings in the template are the same five', () => {
    for (const binding of [
      'v-model="searchQuery"',
      ':filtered-suggestions="filteredSuggestions"',
      ':get-icon="getIcon"',
      '@search="onAutocompleteSearch"',
      '@select="onAutocompleteSelect"',
    ]) {
      expect(browseSource).toContain(binding);
    }
  });

  it('the renderer keeps its shape; only the two prop types stopped being any', () => {
    expect(searchBarSource).toContain('PropType<SuggestionItem[]>');
    expect(searchBarSource).toContain('PropType<(item: SuggestionItem) => string>');
    expect(searchBarSource).toContain(
      '<q-item v-for="o in filteredSuggestions" :key="o.label" clickable @click="selectItem(o)">',
    );
    expect(searchBarSource).toContain(':name="getIcon(o)"');
    expect(searchBarSource).toContain(":color=\"o.loaded ? 'positive' : ''\"");
    expect(searchBarSource).not.toContain('PropType<any[]>');
    expect(searchBarSource).not.toContain('(item: any)');
  });

  it('the feature file reaches the backend only through src/api', () => {
    expect(useSearchSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(useSearchSource).toContain('NoteService.searchNotes(query)');
    // prefix-free on the shared client, so axios composes /api/notes/search - client.test.ts proves it
    expect(noteServiceSource).toContain("apiClient.get('/notes/search'");
  });
});
