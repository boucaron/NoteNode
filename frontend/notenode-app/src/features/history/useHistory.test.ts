import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ref, toRaw } from 'vue';

import { useHistory } from './useHistory';
import { HISTORY_CONTAINER_ID, historyToolbar, type HistoryPreview } from './useHistoryPreview';
// RE-POINTED 2026-11-07 (`R8.3`): `HISTORY_EMPTY_VALUE` / `HISTORY_INITIAL_VALUE` left this import list - both
// consts are GONE, `# Empty` / `# Loading` being dictionary rows now (the row below says so).
import { msg } from '../../i18n/messages';
import { useHistoryPanel } from './useHistoryPanel';
import { formatDetailDate } from './formatHistoryDate';
import { folderHistoryActiveWords, noteHistoryActiveLine, noteHistoryActiveWords } from './historyActiveWords';
import { useFolderHistoryPanel } from './useFolderHistoryPanel';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
// RE-POINTED 2026-12-22 (the third split of the feature): the bars left `vditorConfig.ts` for `editorToolbar.ts`.
import { desktopToolbar } from '../editor/editorToolbar';
import type { Note } from '../../models/Note';
import type { NoteHistory, NoteNodeHistory, NoteRestoreEvent } from '../../models/NodeHistory';
import type { AppTreeNode } from '../../models/TreeNode';
import type { useTreeStore } from '../../stores/treeStore';
// Vite `?raw` imports (the `src/api/client.test.ts` pattern, no `node:fs` — this project has no @types/node): a
// MOVE is the change every gate stays green through. `P4.7` moved the request, the preview and the dialog to new
// files with typecheck / lint / build / format:check / the backend capture pair all answering 0, so the SOURCE
// TEXT is the evidence here.
import useHistorySource from './useHistory?raw';
import historyPanelSource from './useHistoryPanel?raw';
import historyPreviewSource from './useHistoryPreview?raw';
import historyDateSource from './formatHistoryDate?raw';
import dateUtilsSource from '../../utils/dateUtils?raw';
import folderPanelSource from './useFolderHistoryPanel?raw';
import folderPaneSource from './FolderHistoryPane.vue?raw';
// RE-POINTED 2026-11-02 (P5.2 row 1 pin 1 commit 1): the two word-functions moved to ./historyActiveWords.ts, the
// one file holding them for both halves of this dialog.
import activeWordsSource from './historyActiveWords?raw';
import historyDialogSource from './HistoryDialog.vue?raw';
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
// RE-POINTED by P4.collapse-2f (docs/P4-PLAN.md sec E.1, decision D-17): the dialog's markup moved to
// src/components/BrowseOtherDialogs.vue, the one component rendering it now; counts read its `<template>` slice
// only (G50).
import otherDialogsSource from '../../components/BrowseOtherDialogs.vue?raw';
// RE-POINTED by `P4.collapse-2h` (docs/P4-PLAN.md sec E.1): the CALL moved to
// src/features/browse/useBrowseDialogViews.ts, reached through useBrowseComposition.ts. Both are read below: the
// dialog half owns the import / call / destructure now, the composition must prove it picked up neither. The view
// keeps a 0 for what left it.
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';
// Added 2026-10-27 (docs/P5-PLAN.md item 22): the last hop of the panel-button route - the row half hands the two
// `Restore` openers up from `src/features/trash/useTrashPanel.ts`.
import rowWiringSource from '../browse/useBrowseRowWiring?raw';
// Added by `D-18` (docs/P4-LOG.md sec 4, 2026-10-22): "HISTORY only" is proved by counting the notes tables' own
// date cells, popups and hover attributes as the SAME numbers they had before the step. Read here for that alone.
import desktopLayoutSource from '../../components/DesktopLayout.vue?raw';
import mobileLayoutSource from '../../components/MobileLayout.vue?raw';
// 2026-10-26: the sidebar tree left both layouts for one panel file holding the folder-history entry, so the route
// to `showFolderHistory` gained a hop and is pinned hop by hop.
import treePanelSource from '../../components/TreePanel.vue?raw';
// Added 2026-10-27 (item 22): the notes table - its two date cells and their tooltips - is `src/components/
// NotesPanel.vue` now, one component both layouts share.
import notesPanelSource from '../../components/NotesPanel.vue?raw';

/*
 * P4.7 — why this file exists, and on which rung each claim stands (gotcha **G46**).
 *
 * Driven where drivable: the four-condition rule for when the History dialog may open (`useHistory`), and the
 * panel's decisions (which array lands in the table, when the preview mounts, which entry reaches it, what a failed
 * request does) - the real composables with a FAKE preview (a `node` test must not build a Vditor: no DOM) and a
 * mocked `NoteService` (no axios in a test outside `src/api`, G36), with fake timers, because the shipped shape is
 * two `setTimeout`s (100 ms mount, 300 ms newest entry). The toolbar is pinned as data, the rung
 * `vditorConfig.test.ts` stands on.
 *
 * NOT claimed here: what Vditor renders, what a row click does on screen, the `{ deep: true }` watcher FIRING -
 * the `P4.7` browser check (owed). The watcher is pinned PRESENT, ON `selectedHistoryEntry`, deep: the half
 * `P4.fix-1` called load-bearing (QTable mutates `selected` in place and re-emits the same reference).
 */

// The request, stubbed (never axios — see the header).

const noteServiceMock = vi.hoisted(() => ({ notesHistory: vi.fn() }));
// 2026-10-25 (Piece B): the folder panel reaches its request through `src/api/endpoints/nodeService.ts` -> the
// shared client -> axios, and no axios may enter a test outside `src/api` (G36). It is stubbed through the same
// seam as the note request: a fake service module answering the real one's contract (an unwrapped array of rows).
const nodeServiceMock = vi.hoisted(() => ({ listNodeHistory: vi.fn() }));
// 2026-10-30 (docs/P5-PLAN.md section 2 item 28, ruling "4b"): the panel asks a SECOND read - who brought a saved
// version back - through `src/api/endpoints/noteRestoreHistoryService.ts`. Same rule as the mocks above (G36):
// without it the read reaches the real client, and its failure is a harness artefact, not a behaviour.
const restoreHistoryMock = vi.hoisted(() => ({ getRestoresOfNote: vi.fn() }));

vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));
vi.mock('../../api/endpoints/nodeService', () => ({ NodeService: nodeServiceMock }));
vi.mock('../../api/endpoints/noteRestoreHistoryService', () => ({ NoteRestoreHistoryService: restoreHistoryMock }));

/** Two fixtures the mock answers with, chosen by the test that runs (reset after each read). */
let historyAnswer: NoteHistory[] = [];
let historyFailure: Error | null = null;
/** The same two halves on the folder side (reset with the note ones in `beforeEach`). */
let folderAnswer: NoteNodeHistory[] = [];
let folderFailure: Error | null = null;

noteServiceMock.notesHistory.mockImplementation((noteId: string | null) => {
  if (historyFailure) {
    const error = historyFailure;
    historyFailure = null;

    return Promise.reject(error);
  }

  // Stands in for `NoteService.notesHistory`, whose contract since P5.10 (2026-10-29) is a PAGE (the eleven keys of
  // `src/models/Page.ts`). The fake answers one page holding everything (`last: true`, `totalPages: 1`), which is
  // what keeps "one request per row" meaning one request: the page walk stops at the answer's own word.
  const answer = historyAnswer.map((entry) => ({ ...entry, noteId: String(noteId) }));
  historyAnswer = [];

  return Promise.resolve(pageOf(answer));
});

/* The SECOND read's fake answers an EMPTY page: these fixture notes were never brought back, which is what the
   real address answers for such a note (and for an unknown id). NOT a claim that no restore happened - the
   events-exist and failure cases are pinned in `./useRestoreRecord.test.ts`. */
restoreHistoryMock.getRestoresOfNote.mockImplementation(() => Promise.resolve(pageOf<NoteRestoreEvent>([])));

nodeServiceMock.listNodeHistory.mockImplementation((nodeId: string) => {
  if (folderFailure) {
    const error = folderFailure;
    folderFailure = null;

    return Promise.reject(error);
  }

  // Stands in for `NodeService.listNodeHistory`, contract the same unwrapped array (`res.data ?? []`): rows, not an
  // envelope, with the asked-for id stamped into every row so "one request for the picked folder" is readable off
  // the answer.
  const answer = folderAnswer.map((entry) => ({ ...entry, notenodeId: String(nodeId) }));
  folderAnswer = [];

  return Promise.resolve(pageOf(answer));
});

/** P5.10 (2026-10-29): the page shape both fakes answer with - `content` plus the ten keys beside it, read off the
 *  running backend that day and written out in `src/models/Page.ts`. */
function pageOf<T>(rows: T[], pageNumber = 0, pageSize = TABLE_PAGE_SIZE): Page<T> {
  return {
    content: rows,
    empty: rows.length === 0,
    first: pageNumber === 0,
    last: true,
    number: pageNumber,
    numberOfElements: rows.length,
    pageable: { offset: pageNumber * pageSize, pageNumber, pageSize, paged: true, unpaged: false, sort: UNSORTED },
    size: pageSize,
    sort: UNSORTED,
    totalElements: rows.length,
    totalPages: 1,
  };
}

/** The ids the feature actually asked for — "one request for the selected row" is read off the calls. */
const requestedIds = () => noteServiceMock.notesHistory.mock.calls.map((call) => call[0]);
/** The folder ids the folder panel asked for, read the same way (one request per folder, pinned below). */
const requestedFolderIds = () => nodeServiceMock.listNodeHistory.mock.calls.map((call) => call[0]);
/** The ids the SECOND read (item 28, ruling 4b) was asked for - read off the calls the same way. */
const requestedRestoreIds = () => restoreHistoryMock.getRestoresOfNote.mock.calls.map((call) => call[0]);

// Fixtures + harness.

/* Built from pieces (gotcha **G36**): the Stage-6 axios gate greps `src` for the axios import, and an assertion
   spelling the literal out would match its own test file. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";
const CLIENT_IMPORT_TEXT = ['..', "/api/client'"].join('');
const EXPLICIT_ANY_TEXT = [': ', 'any'].join('');
const VDITOR_CSS_IMPORT_TEXT = ['import ', "'vditor/dist/index.css'"].join('');

/** G48: `?raw` text is counted with `split`, never with `new RegExp` — a literal carrying `$` `(` `)` matches
 *  nothing and every count then reads 0. */
const count = (source: string, needle: string) => source.split(needle).length - 1;

/** A file's `<template> ... </template>` block only: a binding count is markup, not the prose a header writes about
 *  the markup it moved (G50). Same helper `BrowseChrome.test.ts` and `BrowseDialogs.test.ts` use. */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

/* P8 ROW `R8.3` GROUP B (2026-11-07): the two panels' surviving `History` buttons, pinned WHOLE in the shipped
 * shape. The label became a dictionary ASK, and prettier's print width would not keep a quoted `label="History"`
 * in a long opening tag, so both tags are one attribute per line, each panel in its own order. A wrap is a MOVE:
 * the pins re-spell to the wrapped shape and the flat spelling is pinned GONE at 0, not dropped. */
const TREE_HISTORY_BUTTON = [
  '      <q-btn',
  '        flat',
  '        dense',
  '        size="xs"',
  '        icon="history"',
  `        :label="msg('common.history.label')"`,
  '        class="q-ml-xs"',
  '        @click="handleNodeHistory"',
  '      >',
].join('\n');

const NOTES_HISTORY_BUTTON = [
  '      <q-btn',
  '        flat',
  '        icon="history"',
  `        :label="msg('common.history.label')"`,
  '        class="q-ml-xs"',
  '        @click="handleHistory"',
  '        dense',
  '        size="sm"',
  '      >',
].join('\n');

const note = (id: string, overrides: Partial<Note> = {}): Note => ({
  id,
  title: `Note ${id}`,
  content: `body of ${id}`,
  parentNotenodeId: 'root-1',
  createDate: '2026-10-18T00:00:00.000Z',
  active: true,
  revision: 0,
  ...overrides,
});

const historyEntry = (id: string, content: string, overrides: Partial<NoteHistory> = {}): NoteHistory => ({
  id,
  noteId: 'note-1',
  title: `Title at ${id}`,
  content,
  parentNotenodeId: 'root-1',
  createDate: '2026-10-18T10:00:00.000Z',
  operation: 'UPDATE',
  active: true,
  ...overrides,
});

/** The two rows `/notesHistory/{id}` answers for `note-1` here, newest first - the order the shipped code
 *  receives and `useHistoryPanel` previews (`historyEntries[0]`). That the endpoint orders newest-first is a
 *  backend claim (the shapes capture); this file pins which element reaches the preview. */
const twoEntries = () => [historyEntry('h-new', 'newest body'), historyEntry('h-old', 'older body')];

// The folder fixtures and the fake tree store (2026-10-25, Piece B).

/** A tree node in the app's one shape (`src/models/TreeNode.ts`): `key` IS the backend id (defect D-7), `label` is
 *  what a parent-name lookup reads back, `data` the `NoteNode` behind it, `children` always an array.
 *  `folderNode('root-1')` is the top of the tree, `parentId: null`. */
const folderNode = (key: string, label = `Folder ${key}`, parentId: string | null = null): AppTreeNode => ({
  key,
  label,
  data: { id: key, name: label, parentId, createDate: null, active: true, revision: 0 },
  parentId,
  children: [],
});

/** A FAKE tree store - the sixth `useHistory` dep (`treeStore`), faked for the reason the preview is faked:
 *  `environment: 'node'` and the real thing is a Pinia store. Only the two members read here: `selectedNode` (the
 *  tree's own selection, `null` for nothing picked and for a picked key gone from the tree) and `index` (where a
 *  parent's name is looked up).
 *
 *  The cast is the honest answer `fakePreview()` gives too: `ReturnType<typeof useTreeStore>` is a Pinia type whose
 *  state half Vue wraps in a Proxy, not a shape a literal satisfies. Nothing is asserted beyond those two. */
const fakeTree = (picked: AppTreeNode | null, ...extraNodes: AppTreeNode[]): ReturnType<typeof useTreeStore> => {
  const index: Record<string, AppTreeNode> = {};

  for (const node of picked ? [picked, ...extraNodes] : extraNodes) {
    index[node.key] = node;
  }

  return { index, selectedNode: picked } as unknown as ReturnType<typeof useTreeStore>;
};

/** One row of `/notenodesHistory/{id}`, in the eight fields `src/models/NodeHistory.ts` names for a folder. Dates
 *  are NAIVE LOCAL with microseconds and no offset - what the history endpoints answer (D-18 measured it) - so a
 *  `Z` would be a lie. */
const folderRow = (id: string, name: string, overrides: Partial<NoteNodeHistory> = {}): NoteNodeHistory => ({
  id,
  notenodeId: 'f-1',
  name,
  parentId: 'root-1',
  createDate: '2026-10-18T10:00:00.000000',
  active: true,
  operation: 'INSERT',
  ...overrides,
});

/** The two rows `/notenodesHistory/{id}` answers for `f-1`, newest first (tie broken by the row id). The newest
 *  carries no `versionId`, the older names it - the direction the live reading of 2026-10-25 measured. */
const rowWithoutParent = (id: string, name: string, notenodeId = 'root-1'): NoteNodeHistory => {
  const row = folderRow(id, name, { notenodeId });

  // The field is `parentId?: string`, and under `exactOptionalPropertyTypes` an optional property may not be handed
  // an explicit `undefined`, so both shapes the ANSWER carries are built by assignment: the JSON `null` the backend
  // writes for the root folder, and the absent key. The panel's read is a truthiness test; both are pinned below.
  row.parentId = null as unknown as string;

  return row;
};

const rowWithNoParentKey = (id: string, name: string, notenodeId = 'root-1'): NoteNodeHistory => {
  const row = folderRow(id, name, { notenodeId });

  delete row.parentId;

  return row;
};

const twoFolderRows = () => [
  folderRow('fh-new', 'Renamed folder', { operation: 'UPDATE', createDate: '2026-10-18T11:00:00.000000' }),
  folderRow('fh-old', 'Created folder', { versionId: 'fh-new' }),
];

/** Every `console` line the moved handlers kept (a move keeps its logs) goes here instead of the harness console. */
let logs: string[];
let logSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logs = [];
  historyAnswer = twoEntries();
  historyFailure = null;
  folderAnswer = twoFolderRows();
  folderFailure = null;
  noteServiceMock.notesHistory.mockClear();
  nodeServiceMock.listNodeHistory.mockClear();
  restoreHistoryMock.getRestoresOfNote.mockClear();
  logSpy = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args.map((arg) => String(arg)).join(' '));
  });
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
  errorSpy.mockRestore();
  vi.useRealTimers();
});

// useHistory — the view's half: visibility + the four-condition rule.

describe('useHistory (the half Browse.vue kept): when the history dialog may open', () => {
  it('nothing selected — undefined, null and [] each open NOTHING and log nothing', () => {
    for (const empty of [undefined, null, []]) {
      const { historyDialogVisible, showHistory } = useHistory({
        selectedNote: ref((empty ?? undefined) as unknown as Note[]),
        treeStore: fakeTree(null),
      });

      showHistory();

      expect(historyDialogVisible.value, String(empty)).toBe(false);
      expect(logs, String(empty)).toEqual([]);
    }
  });

  it('two rows selected opens NOTHING — one note per history dialog, exactly as shipped', () => {
    const { historyDialogVisible, showHistory } = useHistory({
      selectedNote: ref([note('n-1'), note('n-2')]),
      treeStore: fakeTree(null),
    });

    showHistory();

    expect(historyDialogVisible.value).toBe(false);
    expect(logs).toEqual([]);
  });

  // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the note route logged
  // 'selectedNote = <row json>' after the visibility write; both logs left `./useHistory.ts`, and the title's order
  // is now the order of the WRITES.
  it('exactly one row opens it (old truth: the visibility write came first, then the log)', () => {
    const { historyDialogVisible, historyTarget, showHistory } = useHistory({
      selectedNote: ref([note('n-1')]),
      treeStore: fakeTree(null),
    });

    showHistory();

    expect(historyDialogVisible.value).toBe(true);
    // Piece B's name for WHICH dialog this opening is: the note route writes 'note' at the moment it opens.
    expect(historyTarget.value).toBe('note');
    expect(logs).toEqual([]);
  });

  it('closeDialogHistory closes it', () => {
    const { historyDialogVisible, showHistory, closeDialogHistory } = useHistory({
      selectedNote: ref([note('n-1')]),
      treeStore: fakeTree(null),
    });

    showHistory();
    closeDialogHistory();

    expect(historyDialogVisible.value).toBe(false);
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- closed answered ['History'],
     opened TWO lines. Both left `./useHistory.ts`; the guard behavior stands needle for needle. */
  it('handleHistory is the layouts’ @history emit: it defers to the same guard (old truth: it logged History first)', () => {
    const closed = useHistory({ selectedNote: ref([]), treeStore: fakeTree(null) });
    closed.handleHistory();
    expect(closed.historyDialogVisible.value).toBe(false);
    expect(logs).toEqual([]);

    logs = [];
    const opened = useHistory({
      selectedNote: ref([note('n-1')]),
      treeStore: fakeTree(null),
    });
    opened.handleHistory();
    expect(opened.historyDialogVisible.value).toBe(true);
    expect(logs).toEqual([]);
  });

  it('it is wired under the names the markup binds - since `2h` by the dialog half, not by the view (G39)', () => {
    /* RE-POINTED by `P4.collapse-2h`. Two spellings of the SAME import are counted so the move cannot hide behind a
       folder change: the OLD depth (`'../features/history/useHistory'`) is 0 in all three files, the NEW depth
       (`'../history/useHistory'`) 1 in the dialog half and 0 in the other two. The call keeps its one-line spelling
       and its 1 in the file that writes it, the view its 0, and the VIEW its two `@history` bindings, one per
       layout. */
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(count(source, "import { useHistory } from '../features/history/useHistory';"), 'old-depth import').toBe(0);
      expect(count(source, 'const closeDialogHistory = '), 'the dead close handler').toBe(0);
    }
    expect(count(dialogViewsSource, "import { useHistory } from '../history/useHistory';")).toBe(1);
    expect(count(browseSource, "import { useHistory } from '../history/useHistory';")).toBe(0);
    expect(count(compositionSource, "import { useHistory } from '../history/useHistory';")).toBe(0);
    /* RE-POINTED 2026-10-25 by Piece B. The call grew a SECOND DEP (`treeStore`): `useHistory` owns both ways in, and
       the folder guard reads the tree's own selection, which has one owner (D26 rule 2). The destructure gained
       `historyTarget` and `handleNodeHistory`; prettier broke the call over four lines. Same claim: the call exists
       ONCE, in the file owning the dialogs, nowhere in the view or the composition. */
    expect(count(dialogViewsSource, 'useHistory({')).toBe(1);
    expect(dialogViewsSource).toContain(
      'const { historyDialogVisible, historyTarget, handleHistory, handleNodeHistory } = useHistory({',
    );
    expect(dialogViewsSource).toContain('    selectedNote,\n    treeStore,\n  });');
    expect(dialogViewsSource).not.toContain('= useHistory({ selectedNote });');
    expect(browseSource).not.toContain('= useHistory({ selectedNote });');
    expect(count(browseSource, 'useHistory({')).toBe(0);
    expect(count(compositionSource, 'useHistory({')).toBe(0);

    /* RE-POINTED by `P4.collapse-2g`. Two of these names were entries of the setup return block and the third its dead
       half; `2g` deleted the block. Each is pinned where it lives now: the two used by the caller are ONE top-level
       destructuring read in the markup; `closeDialogHistory` (reached by no binding - the dialog has its own close
       handler) left with the block, pinned as a declaration no caller has and the feature still owns (dead code
       moved, nothing fixed: D18). */
    expect(
      count(dialogViewsSource, 'const { historyDialogVisible, handleHistory } = useHistory({ selectedNote });'),
    ).toBe(0); // the one-line spelling this counted is the shape Piece B replaced: it is 0 now, and the 1 is above
    expect(count(browseSource, 'const { historyDialogVisible, handleHistory } = useHistory({ selectedNote });')).toBe(
      0,
    );
    expect(
      count(compositionSource, 'const { historyDialogVisible, handleHistory } = useHistory({ selectedNote });'),
    ).toBe(0);
    expect(count(browseSource, '@history="handleHistory"')).toBe(2);
    /* RE-POINTED by `P4.collapse-2f`: the dialog still gets this composable's `historyDialogVisible`, but the markup
       reading it moved to BrowseOtherDialogs.vue, whose ONE fed prop re-spells it `model.historyDialogVisible`
       (D25 shape B + D-17). The two `@history` bindings stay the view's: D-17 hands no opener to a renderer. */
    expect(count(browseSource, '<HistoryDialog v-model="historyDialogVisible"')).toBe(0);
    /* RE-POINTED 2026-10-25 by Piece B: the tag grew `:historyTarget="model.historyTarget"` and prettier re-wrapped it
       at 120 columns, so the opening line and the `v-model` are no longer one line. The binding is still exactly
       once, on its own line, read off the single `model` prop. */
    expect(count(templateBlock(otherDialogsSource), '<HistoryDialog\n    v-model="model.historyDialogVisible"')).toBe(
      1,
    );
    expect(count(templateBlock(otherDialogsSource), ':historyTarget="model.historyTarget"')).toBe(1);
    expect(count(templateBlock(otherDialogsSource), 'v-model="model.historyDialogVisible"')).toBe(1);
    expect(count(browseSource, 'const closeDialogHistory = ')).toBe(0);
    expect(count(useHistorySource, 'const closeDialogHistory = ')).toBe(1);

    /* the dialog is still the feature's component; the component RENDERING it is the one importing it now (the
       import-side effect `P4.collapse-2c` recorded for MenuList / SearchBar) */
    expect(browseSource).not.toContain("import HistoryDialog from '../features/history/HistoryDialog.vue';");
    expect(count(otherDialogsSource, "import HistoryDialog from '../features/history/HistoryDialog.vue';")).toBe(1);
    expect(browseSource).not.toContain('../components/HistoryDialog');
  });

  it('History is still reachable after a row click or a checkbox tick — one @history binding per layout', () => {
    expect(count(browseSource, '@history="handleHistory"')).toBe(2);
  });
});

// Piece B (2026-10-25) - the folder way into the SAME dialog: its guard, and the name saying which way opened.
// The inherited ruling: reuse the existing dialog, open it from the folder menu, one folder per dialog, nothing
// selected opens nothing. The first two are this composable's half, driven below.

describe('the folder route (Piece B): the guard the ruling asked for, and the name that says which body to mount', () => {
  it('a tree with nothing picked opens NOTHING - no dialog, no log, no request, and the target is not written', () => {
    // The notes table HAS a selection here on purpose: this is the case the tree's own guard is asked about, and a
    // folder-only guard must not be propped up by an unrelated note row.
    const { historyDialogVisible, historyTarget, showFolderHistory } = useHistory({
      selectedNote: ref([note('n-1')]),
      treeStore: fakeTree(null),
    });

    showFolderHistory();

    expect(historyDialogVisible.value).toBe(false);
    expect(logs).toEqual([]);
    expect(requestedFolderIds()).toEqual([]);
    // `historyTarget` keeps the value the ref was declared with. The guard returns before it writes anything, so no
    // opening can be handed a leftover name from an opening that never happened.
    expect(historyTarget.value).toBe('note');
  });

  // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the folder route logged
  // 'selectedFolderNode = <node json>'; that line left with the strip.
  it('a picked folder opens the dialog and names this opening as the folder one (old truth: it also logged the folder)', () => {
    const picked = folderNode('f-1', 'My folder');
    const { historyDialogVisible, historyTarget, showFolderHistory } = useHistory({
      selectedNote: ref([]),
      treeStore: fakeTree(picked),
    });

    showFolderHistory();

    expect(historyDialogVisible.value).toBe(true);
    expect(historyTarget.value).toBe('node');
    expect(logs).toEqual([]);
  });

  it('the two routes share ONE visibility flag, and each writes its own name at the moment it opens (no leftover)', () => {
    const picked = folderNode('f-1', 'My folder');
    const { historyDialogVisible, historyTarget, showHistory, showFolderHistory, closeDialogHistory } = useHistory({
      selectedNote: ref([note('n-1')]),
      treeStore: fakeTree(picked),
    });

    showFolderHistory();
    expect(historyTarget.value).toBe('node');

    closeDialogHistory();
    showHistory();

    expect(historyDialogVisible.value).toBe(true);
    // The note route re-writes its own name on every opening: a folder opening before it changes nothing about it.
    expect(historyTarget.value).toBe('note');

    closeDialogHistory();
    showFolderHistory();
    expect(historyTarget.value).toBe('node');
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- closed answered ['Node History'],
     opened TWO lines; both left `./useHistory.ts`. */
  it("handleNodeHistory is the menu entry's command: it defers to the same guard (old truth: it logged its own name)", () => {
    const closed = useHistory({ selectedNote: ref([]), treeStore: fakeTree(null) });

    closed.handleNodeHistory();

    expect(closed.historyDialogVisible.value).toBe(false);
    expect(closed.historyTarget.value).toBe('note');
    expect(logs).toEqual([]);

    logs = [];
    const opened = useHistory({ selectedNote: ref([]), treeStore: fakeTree(folderNode('f-1')) });

    opened.handleNodeHistory();

    expect(opened.historyDialogVisible.value).toBe(true);
    expect(opened.historyTarget.value).toBe('node');
    expect(logs).toEqual([]);
  });

  it("the folder guard is the tree's own answer for 'nothing picked', spelled ONCE, on the store it is a dep of", () => {
    // `QTree` holds exactly ONE selected key (decision D-9): the folder route needs no `length > 1` arm and the note
    // route keeps its four conditions. The needle is the guard's own `if`, not prose about it (G50).
    expect(count(useHistorySource, 'if (folder === null) {')).toBe(1);
    expect(count(useHistorySource, 'treeStore.selectedNode')).toBe(1);
    expect(count(useHistorySource, 'const showFolderHistory = () => {')).toBe(1);
    expect(count(useHistorySource, 'const handleNodeHistory = () => {')).toBe(1);
    // The name is written where the dialog is opened - twice, once per route - and it is never read here.
    expect(count(useHistorySource, "historyTarget.value = 'note';")).toBe(1);
    expect(count(useHistorySource, "historyTarget.value = 'node';")).toBe(1);
    // ...the shipped order of the note route: RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip) -- the needle
    // used to read "visibility write then the log"; the log is gone, so the write stands pinned alone and the log
    // spelling ABSENT.
    expect(useHistorySource).toContain('historyDialogVisible.value = true;');
    expect(useHistorySource).not.toContain("console.log('selectedNote = '");
    // The folder route writes its name first, then opens, then logs - the order the file spells.
    expect(useHistorySource).toContain("historyTarget.value = 'node';\n    historyDialogVisible.value = true;");
  });

  it('the wiring: the menu thunk, the panel entry and the opener name exist once each, in the files that carry them (G54 shapes)', () => {
    /* RE-POINTED 2026-10-26. The folder opener used to reach this owner by one road - the `Node` group's menu entry -
       with no markup binding its name; a second road is the entry under the tree panel. Same owner, same guard, one
       more hop: the counts move, the rule does not. No renderer DECIDES anything, every surface only emits, and
       `showFolderHistory` is still the single place that opens or opens nothing. */
    // the composition supplies the caller thunk and destructures the name it defers to - and hands the name UP, which
    // is the second line its four-space spelling now answers
    expect(count(compositionSource, 'nodeHistory: () => handleNodeHistory(),')).toBe(1);
    expect(count(compositionSource, '\n    handleNodeHistory,')).toBe(2);
    // the dialog half returns it to the caller and takes it from its owner, one line each
    expect(count(dialogViewsSource, '\n    handleNodeHistory,')).toBe(1);
    expect(count(dialogViewsSource, ', handleNodeHistory } = useHistory({')).toBe(1);
    // the view destructures it once and binds it twice, once per layout surface
    expect(count(browseSource, '\n  handleNodeHistory,'), 'view destructure').toBe(1);
    expect(count(browseSource, '@node-history="handleNodeHistory"'), 'view bindings').toBe(2);
    // the panel carries the entry itself - one button labeled as the Notes panel's own, one emit, one declared event,
    // once for both surfaces (`round` gone with the label: Quasar's icon-only circle shape)
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B): the label is an ASK of `common.history.label` and the tag is one
       attribute per line now. The flat spelling is pinned GONE at 0, the ask at 1, and the button WHOLE: "one button
       still carrying the icon, the class and the click" is measured, not inherited. */
    expect(count(treePanelSource, 'flat dense size="xs" icon="history" label="History"'), 'the flat label').toBe(0);
    expect(count(treePanelSource, `:label="msg('common.history.label')"`), 'the label, asked').toBe(1);
    expect(count(treePanelSource, TREE_HISTORY_BUTTON), 'the panel button, pinned whole as it ships').toBe(1);
    expect(count(treePanelSource, 'icon="history"'), 'the panel icon button').toBe(1);
    expect(count(treePanelSource, '@click="handleNodeHistory"'), 'the panel click').toBe(1);
    expect(count(treePanelSource, "emit('node-history')"), 'the panel emit').toBe(1);
    /* RE-POINTED 2026-10-27 (item 22): `'node-history'],` no longer closed the panel's event list (the `Restore`
       button had added a fourth name), so the declaration is pinned as the whole line. RE-POINTED 2026-10-28
       (ASK 30): that fourth name is OUT, the list is back to three, whole-line spelling still pinning it. */
    expect(
      count(treePanelSource, "  emits: ['update:selected', 'update:expanded', 'node-history'],"),
      'the panel declares the event',
    ).toBe(1);
    expect(
      count(treePanelSource, "'node-history']"),
      'the event name, now the LAST entry of the list - ask 30 took the name that used to follow it',
    ).toBe(1);
    /* RE-POINTED in the same act: the hover words are rows of `src/i18n/messages.ts`, this one the REUSED
       `menu.node.history.tip` - word for word the `Node` group's tooltip. Old spelling 0, the ask 1. */
    expect(count(treePanelSource, 'Read the saved versions of a folder'), 'the tooltip, spelled here').toBe(0);
    expect(count(treePanelSource, `{{ msg('menu.node.history.tip') }}`), 'the tooltip, asked').toBe(1);
    // each layout forwards it and decides nothing
    for (const [name, source] of [
      ['DesktopLayout', desktopLayoutSource],
      ['MobileLayout', mobileLayoutSource],
    ] as const) {
      expect(count(source, '@node-history="handleNodeHistory"'), `${name} binds the panel`).toBe(1);
      expect(count(source, "emit('node-history')"), `${name} emits onward`).toBe(1);
      expect(count(source, "\n    'node-history',"), `${name} declares the event`).toBe(1);
    }
    // the dialog renderer still gets no opener (D-17): the history dialog is opened by this owner, not by a renderer
    expect(count(otherDialogsSource, 'handleNodeHistory')).toBe(0);
  });

  it('the dialog mounts the folder body and NOT the note body when the target says folder (source text, G46 rung)', () => {
    expect(
      count(historyDialogSource, '<FolderHistoryPane v-if="isFolderHistory" :visible="historyDialogVisible" />'),
    ).toBe(1);
    expect(count(historyDialogSource, '<div class="row" v-else>')).toBe(1);
    expect(count(historyDialogSource, "import FolderHistoryPane from './FolderHistoryPane.vue';")).toBe(1);
    expect(count(historyDialogSource, 'FolderHistoryPane,')).toBe(1); // the components registration, the one place
    expect(count(historyDialogSource, "props.historyTarget === 'node'")).toBe(1);
    expect(count(historyDialogSource, "type: String as PropType<'note' | 'node'>")).toBe(1);
    expect(count(historyDialogSource, "default: 'note',")).toBe(1);
    // the note request and the preview build are skipped on that path, in the watcher that used to run both
    expect(count(historyDialogSource, 'if (visible && !isFolderHistory.value) {')).toBe(1);
    expect(count(historyDialogSource, 'if (visible) {')).toBe(0);
    // the note body is still there unchanged: one preview container, one table, one Close button
    expect(count(historyDialogSource, 'id="vditorHistory"')).toBe(1);
    expect(count(historyDialogSource, '<q-table')).toBe(1);
  });
});

// ASK 30 (2026-10-28) — the two panel `Restore` BUTTONS came out; the chain is pinned as GONE, hop by hop.

describe('ask 30 (2026-10-28): the two panel Restore buttons are out - every hop pinned as gone (G54 shapes)', () => {
  /* The buttons were added 2026-10-27 (docs/P5-PLAN.md item 22) and taken out 2026-10-28 on the owner's word (ask 30:
     they "do not bring anything, the menu entries are enough"). RULING 30a (A) kept the row each button shared with
     its `History` button, and ASK 31 put the show-deleted tick in it, so it holds a tick and one button. RULING 30b
     (B1) let the two openers leave `useBrowseComposition.ts`'s return bundle with the markup that bound them - the
     bundle is pinned as "the whole of what the view's template binds and nothing else". NOTHING ELSE left: the row
     half still hands both openers up, the MENU thunks still call them, and `useTrashPanel.ts` still owns them -
     those 1-counts are the point here, not the 0-counts (needles: DECLARATION or CALL shapes, G50 / G54). */
  it('the folder panel: no glyph, no button, no handler, no emit, no declared event, no tooltip - one button left', () => {
    expect(count(treePanelSource, 'icon="restore"'), 'the glyph left with its button').toBe(0);
    expect(count(treePanelSource, 'label="Restore"'), 'so did the label').toBe(0);
    expect(count(treePanelSource, '@click="handleNodeRestore"'), 'the click').toBe(0);
    expect(count(treePanelSource, 'const handleNodeRestore = () => {'), 'the handler declaration').toBe(0);
    expect(count(treePanelSource, "emit('node-restore');"), 'the emit').toBe(0);
    expect(count(treePanelSource, "'node-restore'"), 'the declared event name').toBe(0);
    expect(count(treePanelSource, '\n      handleNodeRestore,'), 'the setup return').toBe(0);
    expect(count(treePanelSource, 'Bring back the folder you deleted'), 'the tooltip').toBe(0);
    // 30a (A): the row the two buttons shared survives, and so does the History button, whole
    expect(count(treePanelSource, 'class="q-mt-xs"'), 'the row itself, still there').toBe(1);
    expect(count(treePanelSource, '<q-btn'), 'one button tag left under the tree').toBe(1);
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B): the same whole-button claim in the wrapped markup (ask 31's row and the
       `q-ml-xs` still in it, label now `msg('common.history.label')`); the flat spelling is counted GONE, not
       dropped. */
    expect(
      count(
        treePanelSource,
        'flat dense size="xs" icon="history" label="History" class="q-ml-xs" @click="handleNodeHistory"',
      ),
      'the flat one-line spelling, gone',
    ).toBe(0);
    expect(
      count(treePanelSource, TREE_HISTORY_BUTTON),
      'the surviving button, pinned whole - ask 31 moved the tick into this row and `q-ml-xs` came with it',
    ).toBe(1);
    expect(count(treePanelSource, 'class="q-mb-xs"'), 'the row the tick used to open is gone').toBe(0);
    expect(count(treePanelSource, '<q-checkbox'), 'the tick itself, pinned once').toBe(1);
    /* RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 28, the owner's word 1): 2 -> 3 - the third is the
       who-and-when line added to every tree row's hover text (`folderChangedLine(scope.node.data)`). A `QTree` row
       has no column or cell slot, so a hover text is the only place it can carry a detail. The tick's, the History
       button's and this one are the three. */
    expect(
      count(treePanelSource, '<q-tooltip'),
      "its tooltip, the tick's, the History button's - and the who-and-when: 3",
    ).toBe(3);
    expect(count(treePanelSource, 'useTrashPanel('), 'the panel still calls no owner').toBe(0);
  });

  it('the note panel: the same eight absence, the same surviving button, one tooltip fewer', () => {
    expect(count(notesPanelSource, 'icon="restore"'), 'the glyph left with its button').toBe(0);
    expect(count(notesPanelSource, 'label="Restore"'), 'so did the label').toBe(0);
    expect(count(notesPanelSource, '@click="handleNoteRestore"'), 'the click').toBe(0);
    expect(count(notesPanelSource, 'const handleNoteRestore = () => {'), 'the handler declaration').toBe(0);
    expect(count(notesPanelSource, "emit('note-restore');"), 'the emit').toBe(0);
    expect(count(notesPanelSource, "'note-restore'"), 'the declared event name').toBe(0);
    expect(count(notesPanelSource, '\n      handleNoteRestore,'), 'the setup return').toBe(0);
    expect(count(notesPanelSource, 'Bring back the note you deleted'), 'the tooltip').toBe(0);
    expect(
      count(notesPanelSource, "  emits: ['update:selectedNote', 'row-click', 'history', 'pagination'],"),
      'the event list: the three names item 22 left, plus the pager P5.10 added',
    ).toBe(1);
    expect(count(notesPanelSource, 'class="q-mt-sm"'), '30a (A): the row itself, still there').toBe(1);
    expect(count(notesPanelSource, '<q-btn'), 'one button tag left under the table').toBe(1);
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B): the same claim in this panel's own attribute order, wrapped, with the
       flat spelling pinned GONE at 0. */
    expect(
      count(
        notesPanelSource,
        'flat icon="history" label="History" class="q-ml-xs" @click="handleHistory" dense size="sm"',
      ),
      'the flat one-line spelling, gone',
    ).toBe(0);
    expect(
      count(notesPanelSource, NOTES_HISTORY_BUTTON),
      "the surviving button, pinned whole, this panel's own attribute order - ask 31 moved the tick into this row",
    ).toBe(1);
    expect(count(notesPanelSource, 'class="q-mb-xs"'), 'the row the tick used to open is gone').toBe(0);
    expect(count(notesPanelSource, '<q-checkbox'), 'the tick itself, pinned once').toBe(1);
    // 4 -> 3 with the button's own tooltip. The D-18 test below pins the same number from the history side.
    expect(count(notesPanelSource, '<q-tooltip'), "the panel's tooltips").toBe(3);
    expect(count(notesPanelSource, 'useTrashPanel('), 'the panel still calls no owner').toBe(0);
  });

  it('the two layouts relays are gone with what they relayed: no binding, no handler, no emit, no event, no return', () => {
    for (const [name, source] of [
      ['DesktopLayout', desktopLayoutSource],
      ['MobileLayout', mobileLayoutSource],
    ] as const) {
      expect(count(source, '@node-restore="handleNodeRestore"'), `${name} binds the tree panel`).toBe(0);
      expect(count(source, '@note-restore="handleNoteRestore"'), `${name} binds the notes panel`).toBe(0);
      expect(count(source, 'const handleNodeRestore = () => {'), `${name} declares the relay`).toBe(0);
      expect(count(source, 'const handleNoteRestore = () => {'), `${name} declares the relay`).toBe(0);
      expect(count(source, "emit('node-restore');"), `${name} emits onward`).toBe(0);
      expect(count(source, "emit('note-restore');"), `${name} emits onward`).toBe(0);
      expect(count(source, "\n    'node-restore',"), `${name} declares the event`).toBe(0);
      expect(count(source, "\n    'note-restore',"), `${name} declares the event`).toBe(0);
      expect(count(source, '\n      handleNodeRestore,'), `${name} returns the relay`).toBe(0);
      expect(count(source, '\n      handleNoteRestore,'), `${name} returns the relay`).toBe(0);
      // what each layout still relays, untouched by this ask: the two panel history entries and the table's three paths
      expect(count(source, '@node-history="handleNodeHistory"'), `${name} still binds the tree panel's entry`).toBe(1);
      expect(count(source, '@history="handleHistory"'), `${name} still binds the notes panel's entry`).toBe(1);
      expect(count(source, '\n      handleNodeHistory,'), `${name} still returns that relay`).toBe(1);
      expect(count(source, 'useTrashPanel('), `${name} still calls no owner`).toBe(0);
    }
  });

  it('the view binds neither name any more, and the hop the buttons shared with the menu entries stands at 1', () => {
    expect(count(browseSource, '@node-restore="handleNodeRestore"'), 'the view, desktop + mobile').toBe(0);
    expect(count(browseSource, '@note-restore="handleNoteRestore"'), 'the view, desktop + mobile').toBe(0);
    expect(count(browseSource, '\n  handleNodeRestore,'), 'the view destructure line').toBe(0);
    expect(count(browseSource, '\n  handleNoteRestore,'), 'the view destructure line').toBe(0);
    // the hop the buttons shared with the two menu entries: ONE owner call, ONE hand-off, in the row half
    expect(count(rowWiringSource, 'const { handleNodeRestore, handleNoteRestore } = useTrashPanel({')).toBe(1);
    expect(
      count(rowWiringSource, 'return { guard, onRowClick, onTableSelection, handleNodeRestore, handleNoteRestore };'),
      'the row half hands all five names back on one line',
    ).toBe(1);
    // a BUTTON was only ever a binding: take it out and the two menu thunks are still the only callers, one line each
    expect(count(compositionSource, 'nodeRestore: () => handleNodeRestore(),'), 'the Node group entry').toBe(1);
    expect(count(compositionSource, 'noteRestore: () => handleNoteRestore(),'), 'the Note group entry').toBe(1);
    expect(count(compositionSource, 'const { handleNodeRestore, handleNoteRestore } = useTrashPanel({')).toBe(0);
  });
});

// useHistoryPreview — the bar and the constants, pinned as data.

describe('historyToolbar (the history preview’s bar, pinned as data)', () => {
  const toolbar = historyToolbar();
  const strings = toolbar.filter((entry) => typeof entry === 'string') as string[];
  const groups = toolbar.filter((entry) => typeof entry !== 'string') as { name: string; toolbar: string[] }[];

  it('6 entries, ONE separator, opening at export', () => {
    /* RE-POINTED 2026-11-06 (P8 row R8.1 follow-up, the owner's word "The markdown panel in the history is not
       read-only, fix that."): 30 -> 6 entries, FIVE separators -> ONE. What moved is the SHAPE: every entry that
       mutates content or can switch the editor into a live mode left the bar, because `setEditMode` (vditor 4.0.1,
       `node_modules/vditor/dist/index.js` line 9404) calls `enableToolbar(... Constants.EDIT_TOOLBARS)` on every
       mode switch. The bar is now Vditor's read-only half: `export, outline, code-theme, content-theme, help`. */
    expect(toolbar).toHaveLength(6);
    // measured on this bar, not carried from the note editor's bar (which still has six separators and is untouched)
    expect(strings.filter((entry) => entry === '|')).toHaveLength(1);
    expect(toolbar[0]).toBe('export');
  });

  it('the full list, in order', () => {
    /* RE-POINTED 2026-11-06 (same ruling): the 29-entry list is replaced by the six below; the old list stands in the
       header of ./useHistoryPreview.ts and in the re-point above. */
    expect(strings).toEqual(['export', '|', 'outline', 'code-theme', 'content-theme', 'help']);
  });

  it('the shipped position of upload is GONE, and so is every name that could change the text', () => {
    /* RE-POINTED 2026-11-06: this test pinned WHERE `upload` sat (`insert-after`, `|`, `upload`, `record`) as
       shipped. That position is gone - `upload` left at the read-only cut - so the ABSENCE is pinned, counted by name
       against the package's own list: `Constants.EDIT_TOOLBARS` (line 2659) plus the four mode/history entries
       `Vditor.prototype.disabled()` (line 15908) greys, plus the three `more` items that switch or mirror modes. Any
       of these in the bar would mean the preview can be edited again. */
    const mutatingEntries = [
      'emoji',
      'headings',
      'bold',
      'italic',
      'strike',
      'link',
      'list',
      'ordered-list',
      'outdent',
      'indent',
      'check',
      'line',
      'quote',
      'code',
      'inline-code',
      'insert-after',
      'insert-before',
      'upload',
      'record',
      'table',
      'undo',
      'redo',
      'fullscreen',
      'edit-mode',
      'both',
      'preview',
      'devtools',
    ];

    expect(mutatingEntries).toHaveLength(27);

    for (const name of mutatingEntries) {
      expect(strings, name).not.toContain(name);
    }
  });

  /* ASK 57 "(a)" (2026-11-05): `info` is dropped from this bar - the THIRD Vditor bar in the app (ASK 56 named only
     the two note-editor bars) and the last live click path to the `unpkg.com` logo Vditor bakes into its Info
     dialog. */
  it('there is NO group left in this bar (RE-POINTED 2026-11-06: it was ONE `more` group of eight), and `info` is still absent', () => {
    /* The eight items this pinned - `both, code-theme, content-theme, export, outline, preview, devtools, help` - are
       FLAT now: five kept, three gone (`both`, `preview`, `devtools`, the `setEditMode` reason). `info` stayed out for
       the unchanged ASK 57 reason. */
    expect(groups).toHaveLength(0);
    expect(strings).toContain('export');
    expect(strings).toContain('outline');
    expect(strings).toContain('code-theme');
    expect(strings).toContain('content-theme');
    expect(strings).toContain('help');
    expect(strings).not.toContain('info');
  });

  it('the read-only rule is ASSERTED where the content is written, not once at mount (2026-11-06)', () => {
    /* `Vditor.prototype.disabled()` makes the History preview a view: `contenteditable="false"` plus the disabled class
       on EDIT_TOOLBARS and `undo`, `redo`, `fullscreen`, `edit-mode` (package lines named in
       ./useHistoryPreview.ts). Called three times there - `after()` and after BOTH content writes - because `setValue`
       re-renders the editing DOM, and an assumed-to-survive disable is the hole the owner's word closed. */
    expect(count(historyPreviewSource, 'applyHistoryPreviewReadOnly();')).toBe(3);
    expect(count(historyPreviewSource, '.disabled();')).toBe(1);
    expect(historyPreviewSource).not.toContain('.enable();');
  });

  it('it is NOT desktopToolbar() with its two custom buttons removed — the two bars are different shapes (RE-POINTED 2026-12-19: THREE custom buttons now, the transfer button joined at `desktop[3]`)', () => {
    const desktop = desktopToolbar({
      onSave: vi.fn(),
      onShowAttachments: vi.fn(),
      onTransferToAssistant: vi.fn(), // 2026-12-19: the third handler the interface carries since the transfer act
    });

    // The note editor's bar opens with its custom buttons (inline SVG + handlers for the note save and
    // `showAttachmentDialog()`) around a plain `upload` and carries SIX separators; the history bar opens with `emoji`,
    // puts `upload` between `insert-after` and `record`, and carries FIVE. Unifying them would be a behaviour change
    // (D18), so both are pinned as shipped.
    expect((desktop[0] as { name: string }).name).toBe('save');
    expect(desktop[1]).toBe('upload');
    expect((desktop[2] as { name: string }).name).toBe('sponsor');
    // RE-POINTED 2026-12-19 (transfer toolbar-button act): THREE custom buttons now - `transfer-to-assistant` at
    // `desktop[3]`, first separator at `desktop[4]`. The history bar's shape below is UNMOVED.
    expect((desktop[3] as { name: string }).name).toBe('transfer-to-assistant');
    expect(desktop[4]).toBe('|');
    expect((desktop.filter((entry) => entry === '|') as string[]).length).toBe(6);
    expect(toolbar[0]).not.toBe(desktop[0]);

    // and no entry of the history bar carries a custom glyph or a click() handler reaching the editor (measured:
    // `upload:` appears ONCE in this file, in prose, so it is not a countable code needle - G36's family)
    expect(count(historyPreviewSource, 'click:')).toBe(0);
    expect(count(historyPreviewSource, '<svg')).toBe(0);
    expect(historyPreviewSource).not.toContain('onShowAttachments');
  });

  it('the two placeholder strings and the container id are the shipped ones', () => {
    expect(HISTORY_CONTAINER_ID).toBe('vditorHistory');
    // RE-POINTED 2026-11-07 (`R8.3`): the two consts are GONE. `# Loading` / `# Empty` are rows of
    // `src/i18n/messages.ts` (`history.preview.loading.copy`, `history.preview.empty.copy`) asked when the preview is
    // built or written - a const fixed at import time is a word a language press cannot move. The English side is
    // pinned below (`en`); the FRENCH side of all 37 rows of this tranche is in `src/i18n/messages.test.ts`.
    // `HISTORY_CONTAINER_ID` is not copy and did not move.
    expect(msg('history.preview.loading.copy')).toBe('# Loading');
    expect(msg('history.preview.empty.copy')).toBe('# Empty');
  });
});

// useHistoryPanel — the request, the two timers, the network-error pair.

/* The preview is FAKED: every claim about the panel is about what it WRITES into the preview, never what Vditor
   does with it. The cast is because `HistoryPreview` is the composable's INFERRED return type: `ref()` runs its
   type argument through `UnwrapRef` and vditor's `Vditor` class has private members, so `Ref<Vditor | null>` is
   not a type `ref()` hands back. */
const fakePreview = () => {
  const preview = {
    vditorHistoryInstance: ref<unknown>(null),
    vditorHistoryContent: ref(''),
    getVDitorHistoryContent: vi.fn(),
    setVDitorHistoryContent: vi.fn(),
    setPreviewContent: vi.fn(),
    updateDarkMode: vi.fn(),
    mountHistoryPreview: vi.fn(),
    // Re-pointed 2026-11-06: the read-only assertion is part of the preview's shape now; the fake answers it and does
    // nothing, exactly as it answers the other six names this file never lets run.
    applyHistoryPreviewReadOnly: vi.fn(),
  };

  return preview as unknown as HistoryPreview;
};

const panelHarness = (selected: Note[]) => {
  const preview = fakePreview();
  const panel = useHistoryPanel({ selectedNote: ref(selected), preview });

  return { ...panel, preview };
};

describe('useHistoryPanel (the dialog’s own state + its request): the two timers and the failure path', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('issues ONE history request, for the selected row, through NoteService (no axios in this feature)', () => {
    const { loadHistory } = panelHarness([note('note-1')]);

    loadHistory();

    expect(requestedIds()).toEqual(['note-1']);
  });

  it('and ONE version-restore request for the SAME note id, asked in the same breath (item 28, ruling 4b)', () => {
    /* The second read is a different subject on a different address (`GET /notesVersionRestores/{noteId}`), asked by
       the same `loadHistory` so the line the dialog prints is not stale by the time the table is. `void` because
       `loadHistory` has always answered nothing to its caller; a failed read raises its own sentence through the
       panel's network-error pair - the pair `./useRestoreRecord.ts` is handed rather than a copy of (D26 rule 2). The
       id is pinned off the recorded call, and no axios is in this file. */
    const { loadHistory } = panelHarness([note('note-1')]);

    loadHistory();

    expect(requestedRestoreIds()).toEqual(['note-1']);
    // Two reads, one per address, and not one read asked twice.
    expect(requestedIds()).toHaveLength(1);
    expect(requestedRestoreIds()).toHaveLength(1);
  });

  /* 2026-10-31, item 26 ask 5 (the owner's word `ok fix that`): THE REFUSAL, measured live first - the probe
   * `C:/msys64/tmp/p5_r194_historyOpeners.py` found ONE press of the notes panel's `History` entry asking FOUR
   * reads: `GET /api/notesHistory/{noteId}?page=0&size=50` TWICE and
   * `GET /api/notesVersionRestores/{noteId}?page=0&size=50` twice. The second of each pair is the pager echoing the
   * page just loaded (Quasar emits `update:pagination`, `HistoryDialog.vue` binds `onHistoryPagination`). A press
   * naming the page already on screen asks nothing - a REFUSAL, not a mute. */
  it('the pager naming the page already on screen asks NOTHING - the echo of the open is refused, and the pager still works', async () => {
    const h = panelHarness([note('note-1')]);

    h.loadHistory();
    await vi.advanceTimersByTimeAsync(0);
    noteServiceMock.notesHistory.mockClear();
    restoreHistoryMock.getRestoresOfNote.mockClear();

    // Quasar page 1 is backend page 0 - the page `loadHistory` has just answered.
    h.onHistoryPagination({ page: 1 });

    expect(requestedIds(), 'no second read of the saved-version page').toEqual([]);
    expect(requestedRestoreIds(), 'and no second read of the restore record beside it').toEqual([]);

    // A page that is NOT on screen is still asked, in the backend's counting…
    h.onHistoryPagination({ page: 2 });
    await vi.advanceTimersByTimeAsync(0);
    expect(requestedIds()).toEqual(['note-1']);
    expect(noteServiceMock.notesHistory.mock.calls[0]![1], 'the page number the pager asked for').toBe(1);

    // …and the page it left is askable again, because it is no longer the page on screen.
    h.onHistoryPagination({ page: 1 });
    await vi.advanceTimersByTimeAsync(0);
    expect(requestedIds()).toEqual(['note-1', 'note-1']);
    expect(noteServiceMock.notesHistory.mock.calls[1]![1]).toBe(0);
  });

  it('the entries land from the UNWRAPPED array — the service already unwrapped the envelope', async () => {
    const { historyEntries, loadHistory } = panelHarness([note('note-1')]);

    loadHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(historyEntries.value).toEqual(twoEntries());
  });

  it('the preview is mounted 100 ms after the request starts, once, and not before', async () => {
    const { preview, loadHistory } = panelHarness([note('note-1')]);

    loadHistory();
    await vi.advanceTimersByTimeAsync(0);
    expect(preview.mountHistoryPreview).toHaveBeenCalledTimes(0);

    await vi.advanceTimersByTimeAsync(100);
    expect(preview.mountHistoryPreview).toHaveBeenCalledTimes(1);
    expect(preview.setPreviewContent).not.toHaveBeenCalled();
  });

  it('the FIRST entry of the answer — the newest one, as the backend orders it — reaches the preview 300 ms later, with the theme re-applied in the same tick', async () => {
    const { preview, loadHistory } = panelHarness([note('note-1')]);

    loadHistory();
    await vi.advanceTimersByTimeAsync(300);

    expect(preview.setPreviewContent).toHaveBeenCalledTimes(1);
    expect(preview.setPreviewContent).toHaveBeenCalledWith('newest body');
    expect(preview.updateDarkMode).toHaveBeenCalledTimes(1);
  });

  it('the opening TICKS the row whose text it prints: the newest answer row becomes the selection (your word, 2026-10-26)', async () => {
    const { preview, historyEntries, selectedHistoryEntry, loadHistory } = panelHarness([note('note-1')]);

    loadHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(historyEntries.value).toHaveLength(2);
    expect(selectedHistoryEntry.value).toHaveLength(1);
    // the ticked row IS the answer's first row as this panel holds it (the fake service builds fresh row objects, so
    // identity is read off the panel's own array, not off the fixture that seeded the answer)
    expect(toRaw(selectedHistoryEntry.value[0])).toBe(toRaw(historyEntries.value[0]));
    expect(selectedHistoryEntry.value[0]!.id).toBe('h-new');

    // one row, not two neighbours: the row the table ticks is the row whose content reaches the preview 300 ms later
    await vi.advanceTimersByTimeAsync(300);
    expect(preview.setPreviewContent).toHaveBeenCalledWith(selectedHistoryEntry.value[0]!.content);
  });

  it('a new load drops the tick the previous load left behind, so an answer with no rows ticks nothing (same word)', async () => {
    const { historyEntries, selectedHistoryEntry, loadHistory } = panelHarness([note('note-1')]);

    loadHistory();
    await vi.advanceTimersByTimeAsync(0);
    expect(selectedHistoryEntry.value).toHaveLength(1);

    historyAnswer = [];
    loadHistory();
    await vi.advanceTimersByTimeAsync(300);

    expect(historyEntries.value).toEqual([]);
    expect(selectedHistoryEntry.value).toEqual([]);
  });

  it('an empty history writes NOTHING to the preview (but still mounts it, as shipped)', async () => {
    historyAnswer = [];
    const { historyEntries, preview, loadHistory } = panelHarness([note('note-1')]);

    loadHistory();
    await vi.advanceTimersByTimeAsync(300);

    expect(historyEntries.value).toEqual([]);
    expect(preview.setPreviewContent).not.toHaveBeenCalled();
    expect(preview.updateDarkMode).not.toHaveBeenCalled();
    expect(preview.mountHistoryPreview).toHaveBeenCalledTimes(1);
  });

  it('a failed request leaves the table empty and raises the network-error dialog with the shipped URL copy', async () => {
    historyFailure = new Error('boom');
    const { historyEntries, preview, networkErrorDialogVisible, networkErrorDialogMessage, loadHistory } = panelHarness(
      [note('note-1')],
    );

    loadHistory();
    await vi.advanceTimersByTimeAsync(300);

    expect(historyEntries.value).toEqual([]);
    expect(preview.setPreviewContent).not.toHaveBeenCalled();
    // the dialog TEXT keeps the proxy prefix because it is what the user reads, not what the browser sends
    expect(networkErrorDialogMessage.value).toBe('URL was = /api/notesHistory/note-1 error = Error: boom');
    expect(networkErrorDialogVisible.value).toBe(true);
    expect(errorSpy).toHaveBeenCalledWith('Error Error: boom');
  });

  it('the request is asked for BEFORE the 100 ms mount timer can run (the shipped order)', async () => {
    const { preview, loadHistory } = panelHarness([note('note-1')]);

    loadHistory();
    expect(requestedIds()).toEqual(['note-1']);
    expect(preview.mountHistoryPreview).toHaveBeenCalledTimes(0);
    await vi.advanceTimersByTimeAsync(100);
    expect(preview.mountHistoryPreview).toHaveBeenCalledTimes(1);
  });

  it('onRowHistorySelect writes the clicked row’s content straight into the preview (index is unused, as shipped) — and since D-13 it selects that row too', () => {
    const { preview, selectedHistoryEntry, onRowHistorySelect } = panelHarness([note('note-1')]);
    const row = historyEntry('h-3', 'clicked body');

    onRowHistorySelect(new Event('click'), row, 2);

    expect(preview.setPreviewContent).toHaveBeenCalledTimes(1);
    expect(preview.setPreviewContent).toHaveBeenCalledWith('clicked body');
    // D-13: the same click also IS the selection — one row, the row clicked. Identity is read through `toRaw` (G48's
    // reactive-proxy trap: `ref()` wraps the array, so `value[0]` is a Proxy of the row).
    expect(selectedHistoryEntry.value).toHaveLength(1);
    expect(toRaw(selectedHistoryEntry.value[0])).toBe(row);
  });

  it('the history table has FOUR columns since P8 R8.1: the date column, the Active one, the Restore one and the Diff one', () => {
    const { noteHistoryColumns } = panelHarness([note('note-1')]);
    const column = noteHistoryColumns.value[0]!;

    /* RE-POINTED 2026-11-06 (P8 row R8.1, docs/P8-PLAN.md sections 2, 10 and 11, the owner's ruling choosing the
       hand-rolled differ and the adjacent pair): 3 -> 4, the FOURTH being the `diff` column - the second control this
       dialog has held. Added LAST so the columns every pin below reads keep their index (0, 1, 2) and none moved. The
       column itself is pinned as data in ./useHistoryDiff.test.ts (name, label, `field: 'id'`, centred align, no
       `sortable`); here it is the count and the three older columns. */

    /* RE-POINTED 2026-11-02 (P5.2 row 1 pin 1, ASK 1 and ASK 2 ruled (a), docs/P5.2-PLAN.md sections 9 and 10): 2 -> 3.
       The THIRD is the note half of the word the folder half prints since ask 23 / ask 24 of 2026-10-28: ASK 1 says
       a marked row is never called by a word that is not its own state, and this table printed a saved state with no
       word (`grep -c active` answered 0 in ./useHistoryPanel.ts and 0 in ./HistoryDialog.vue). Nothing older moved:
       the date column is still index 0, the Restore column keeps every pin, only its INDEX moved (1 -> 2). */

    // RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 6 row 8, `P5.4`, answer 6 of that row's seven questions): 1 -> 2.
    // The date column is UNTOUCHED at index 0 and every pin below reads it there; the new one is the Restore cell, the
    // only control in this dialog that writes anything. Its rules live in ./useVersionRestore.ts and its test file.
    expect(noteHistoryColumns.value).toHaveLength(4);
    // RE-POINTED 2026-10-29 (P5.10): `sortable` is GONE, not renamed - the table is paginated by the server
    // (`:rows-number` tells Quasar the rows are one page) and `backend/.../web/Paging.java` drops a caller's sort.
    // QTable's column type leaves the key out, so the read is `undefined`.
    expect(column).toMatchObject({ name: 'createDate', label: 'Created At', align: 'left' });
    // RE-POINTED 2026-10-29 (P5.10), as `src/features/browse/useBrowseModel.test.ts` measures for the notes column:
    // `toMatchObject` cannot pin an ABSENT key, so the absence is asserted on its own.
    expect(column.sortable).toBeUndefined();
    // the cell is rendered by the dialog's `body-cell-createDate` slot (its DETAILED formatter - D-29 deleted the short
    // one), and the field reads `createDate` - the pair that slot depends on. QTable types `field` as
    // `string | ((row) => any)`, so the call goes through the function half.
    expect((column.field as (row: NoteHistory) => string)(historyEntry('h-1', 'x'))).toBe('2026-10-18T10:00:00.000Z');

    /* THE NEW MIDDLE COLUMN (P5.2 pin 1, 2026-11-02), pinned like the folder table's `active` column below: the `field`
       hands over the RAW flag and only the dialog's cell says the word. Not style - the flag is what
       `./useVersionRestore.ts` reads as the whole test of "marked" (`note.active === false`, 2026-10-27), so the column
       carries the fact and the words come from ./historyActiveWords.ts, shared by both halves of this dialog. */
    const activeColumn = noteHistoryColumns.value[1]!;

    expect(activeColumn).toMatchObject({ name: 'active', label: 'Active', align: 'left' });

    const activeRead = activeColumn.field as (row: NoteHistory) => unknown;

    expect(activeRead(historyEntry('h-1', 'x'))).toBe(true);
    expect(activeRead(historyEntry('h-1', 'x', { active: false }))).toBe(false);
    // the same measured reason the other two columns have it: this table is paged by the server, so nothing here sorts
    expect(activeColumn.sortable).toBeUndefined();

    // THE LAST COLUMN, pinned as at index 1: names nothing of its own (`field: 'id'` is the `row-key` already used) and
    // is not sortable for the same reason - the table is paginated by the server and `backend/.../web/Paging.java`
    // drops a caller's sort.
    const restoreColumn = noteHistoryColumns.value[2]!;

    expect(restoreColumn).toMatchObject({ name: 'restore', label: 'Restore', align: 'center' });
    expect(restoreColumn.field).toBe('id');
    expect(restoreColumn.sortable).toBeUndefined();
  });
});

/* D-13 — every click route of the history table ends with THAT row selected (single selection).
 *
 * The report (2026-10-19) was "the selection checkbox should be always enabled"; what the code said was measured
 * first: no state of this table renders a disabled control (docs/P4-PLAN.md §F.6 probe, 10 cases + a needle that
 * does catch a `disable:true` QCheckbox - `logs/p47_d13_probe.txt`), because `QTable.js:532` passes neither
 * `disable` nor `readonly` to the box and `use-field.js:118` derives `editable` from those props alone. What the
 * row route never did was SELECT: `QTable.js:553-557` emits `rowClick` and touches no selection, and the shipped
 * handler wrote the preview only. So the fix is a selection write.
 *
 * RUNG (G46): these tests prove the handlers WRITE the selection. "Writing it makes the tick render" is a props ->
 * rendered-DOM claim standing on §F.6 (case B: `selected=[row]` -> 1 `q-checkbox__inner--truthy`,
 * `aria-checked="true"`; case C: matched by ROW KEY, not object identity). That a CLICK reaches these handlers is
 * the browser check (owed). */
describe('D-13 (the history selection): a row click and a checkbox tick converge on one selected row', () => {
  it('a checkbox payload selects the row it names — and previews it, same as the row route', () => {
    const { preview, selectedHistoryEntry, onHistorySelected } = panelHarness([note('note-1')]);
    const row = historyEntry('h-2', 'ticked body');

    onHistorySelected([row]);

    expect(selectedHistoryEntry.value).toEqual([row]);
    expect(preview.setPreviewContent).toHaveBeenCalledWith('ticked body');
  });

  it('single selection: ticking a second row replaces the first, so the table never holds two ticks', () => {
    const { selectedHistoryEntry, onHistorySelected } = panelHarness([note('note-1')]);
    const first = historyEntry('h-1', 'first');
    const second = historyEntry('h-2', 'second');

    onHistorySelected([first]);
    onHistorySelected([second]);

    expect(selectedHistoryEntry.value).toHaveLength(1);
    expect(toRaw(selectedHistoryEntry.value[0])).toBe(second);
  });

  it('a row click on another row un-ticks the previously ticked one (one tick, whichever route wrote it)', () => {
    const { selectedHistoryEntry, onHistorySelected, onRowHistorySelect } = panelHarness([note('note-1')]);
    const ticked = historyEntry('h-1', 'ticked');
    const clicked = historyEntry('h-2', 'clicked');

    onHistorySelected([ticked]);
    onRowHistorySelect(new Event('click'), clicked, 1);

    expect(selectedHistoryEntry.value).toEqual([clicked]);
  });

  it('QTable’s own un-click of the ticked row (payload []) re-asserts that row instead of emptying the table', () => {
    const { preview, selectedHistoryEntry, onHistorySelected } = panelHarness([note('note-1')]);
    const row = historyEntry('h-1', 'still selected');

    onHistorySelected([row]);
    (preview.setPreviewContent as unknown as { mockClear: () => void }).mockClear();

    onHistorySelected([]);

    expect(selectedHistoryEntry.value).toEqual([row]);
    expect(preview.setPreviewContent).toHaveBeenCalledTimes(1);
    expect(preview.setPreviewContent).toHaveBeenCalledWith('still selected');
  });

  it('an empty payload with NOTHING selected before it selects nothing and previews nothing (no invented row)', () => {
    const { preview, selectedHistoryEntry, onHistorySelected } = panelHarness([note('note-1')]);

    onHistorySelected([]);

    expect(selectedHistoryEntry.value).toEqual([]);
    expect(preview.setPreviewContent).not.toHaveBeenCalled();
  });

  // RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the row route shipped TWO log
  // lines ('onRowHistorySelect row = ...' and 'onRowHistorySelect = <row json>'); both left
  // `./useHistoryTableRoutes.ts` with the strip.
  it('the row route ships no log line now (old truth: it kept its two shipped log lines, and added no third)', () => {
    const { onRowHistorySelect } = panelHarness([note('note-1')]);
    const row = historyEntry('h-1', 'body');

    logs.length = 0;
    onRowHistorySelect(new Event('click'), row, 0);

    const selectionLogs = logs.filter((line) => line.includes('onRowHistorySelect'));
    expect(selectionLogs).toHaveLength(0);
  });

  it('the notes table’s opposite rule is NOT touched: an empty payload there is an un-tick (P4.5a / D-5)', () => {
    // D-13 re-selects because this selection is a picker; the notes table keeps its un-tick, pinned by
    // `notesStore.test.ts`. The proof here is the weaker honest one: the fix stayed in the history feature, so no
    // other feature file names the new handler. Needles are import-shaped: this file's comments quote what the fix
    // removed, so a bare `notesStore` / `v-model:selected` needle would count the EXPLANATION (G36's family).
    expect(count(browseSource, 'onHistorySelected')).toBe(0);
    expect(count(compositionSource, 'onHistorySelected')).toBe(0);
    expect(count(dialogViewsSource, 'onHistorySelected')).toBe(0);
    expect(count(historyPanelSource, "from '../../stores/")).toBe(0);
  });
});

/* D-18 (2026-10-22) -- the history date cell prints the timestamp to the SECOND, on ONE line, with no popup and no
 * hover attribute.
 *
 * Asked (Stage 6's `P4.7` cell 2): the history table's date reads up to the second, for the HISTORY only. The first
 * ruling - mechanism (1) Quasar's popup, content (a) the value VERBATIM as the API sent it - plus the
 * repositioning remedy (right edge, 8 px) were built, and this step's browser pass rejected both: the dialog
 * "shrinking and growing very quickly", a scroll "shown on the right of the dialog nearly on the outside", then
 * "This is worse actually, so we will have to revert back... so the q-tooltip was fine". The plain hover attribute
 * the notes tables always used was built next and rejected too ("It does not work"). The ruling this file pins:
 * print the value, no popup at all.
 *
 * Why the popup was not worth defending (measured): it is `position: fixed`, `max-content` wide and teleported to a
 * body-level portal (quasar use-portal.js:118-127 - the render-inside-the-dialog rule is menus only - plus
 * private.config/nodes.js:10-27); restoreScroll touches only the popup's own scroll offsets (engine/core.js:347-350)
 * while applyBoundary rewrites its inline caps every measure pass and mirrors it to the roomier side
 * (engine/core.js:88-160); and the dialog's card is already a scroll container (quasar.css:1719-1724, 1731-1734).
 * Text in the cell resizes nothing outside the cell.
 *
 * What may honestly be printed was measured too: the history endpoint answers naive local timestamps with microsecond
 * precision (`2025-04-01T23:29:46.085548`, no offset) while `/attachments/list` answers UTC ones (a trailing Z, e.g.
 * `2026-10-18T20:58:41.562758Z`). The
 * short formatter this file used to keep (deleted by D-29, P5.0b) threw the time part away through a UTC round trip
 * - how a naive value lands on the PREVIOUS day on a +0200 box (`2025-04-01T00:30:00.085548` shows `2025-03-31`).
 * Reading the local parts out is the one spelling that cannot shift the clock, so a row's DAY changing is part of
 * this step, recorded not discovered later.
 *
 * RUNG (G46): SOURCE-TEXT pins - one real table cell, its visible text is the detailed formatter's output, no popup
 * and no hover attribute, the raw field never printed bare, the short formatter D-18 left DELETED by D-29 (P5.0b),
 * nothing outside this dialog gained. That the line FITS the column and moves nothing else is the browser check. */
describe('D-18 (the history date cell): one line, date plus time to the second, no popup, no hover attribute', () => {
  it("the shipped slot is ONE real cell whose visible text is the detailed formatter's output", () => {
    // QTable puts a body-cell slot's OWN nodes straight into the row (quasar QTable.js:500-513), so this is the shape
    // that makes the slot's content a real table cell -- the shape candidate D-14 measured and left unfixed
    expect(count(historyDialogSource, '<template v-slot:body-cell-createDate="props">')).toBe(1);
    // RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 6 row 8): 1 -> 2, the second being the Restore cell's wrapper -
    // the same shape this pin holds (a body-cell slot's nodes land straight in the row, so each cell needs a real
    // `q-td`), not a change to what the DATE cell prints.
    /* RE-POINTED 2026-11-02 (P5.2 row 1 pin 1 commit 2): 2 -> 3, the third being the Active cell's wrapper - same
       shape, same reason, counted apart below. The 2026-10-30 re-point above stands as written. */
    /* RE-POINTED 2026-11-06 (P8 row R8.1): 3 -> 4, the fourth being the `body-cell-diff` wrapper - same shape, same
       reason; the older three counts below are unchanged. */
    expect(count(historyDialogSource, '<q-td>')).toBe(4);
    expect(count(historyDialogSource, '<template v-slot:body-cell-restore="props">')).toBe(1);
    expect(count(historyDialogSource, '<template v-slot:body-cell-active="props">')).toBe(1);
    // what the cell prints is the formatter's output, and it is the ONLY thing the cell prints
    expect(count(historyDialogSource, '{{ formatDetailDate(props.row.createDate) }}')).toBe(1);
    /* RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 28, ruling 4b): 0 -> 1, and the ONE `<span` is NOT a date
       cell - it is `<span v-if="restoreTotal > 1">` beside the restore-record line, ABOVE the table, outside every
       body-cell slot. What this pin holds is unchanged and is held by the needles around it: the date cell prints the
       formatter's output and nothing else, with no wrapper span of its own. The new span is pinned by its own spelling
       below so a later change cannot hide behind this count. */
    expect(count(historyDialogSource, '<span')).toBe(1);
    expect(count(historyDialogSource, '<span v-if="restoreTotal > 1">')).toBe(1);
    // the two shapes this step built and its own browser pass rejected are absent as counts, not as explanations
    expect(count(historyDialogSource, '<q-tooltip')).toBe(0);
    expect(count(historyDialogSource, 'anchor=')).toBe(0);
    expect(count(historyDialogSource, ':title=')).toBe(0);
    // the raw field is never printed bare (microseconds in a cell is not the ask), and since D-29 (P5.0b) the short
    // formatter does not exist in this file at all
    expect(count(historyDialogSource, '{{ props.row.createDate }}')).toBe(0);
    expect(count(historyDialogSource, '{{ formatShortDate(props.row.createDate) }}')).toBe(0);
    /* D-29 (P5.0b, 2026-10-23): these two pins used to document the OPPOSITE - that the shipped short formatter was
       still declared and still the file's only UTC-round-trip reader, left in place by D-18 (a display change does not
       delete a shipped function). Its OWN cleanup commit deleted it, so the pins are RE-POINTED, not deleted. The
       needle below is built from pieces: spelling the reader you count is gotcha G50 (G36's family). */
    const utcReader = ['to', 'ISO', 'String'].join('');
    expect(count(historyDialogSource, 'const formatShortDate =')).toBe(0);
    /* RE-POINTED 2026-10-25 by Piece B, not softened: the formatter pinned here as DECLARED in the dialog moved, body
       and comments unchanged, to ./formatHistoryDate.ts so the folder cell and the folder row's pane read the SAME file
       (a second copy would have made the "two date formatters disagree" finding of docs/P5-PLAN.md section 5 three).
       The 0 is the move; the name reaches the cell once, through an import. */
    expect(count(historyDialogSource, 'const formatDetailDate =')).toBe(0);
    expect(count(historyDialogSource, "import { formatDetailDate } from './formatHistoryDate';")).toBe(1);
    expect(count(historyDialogSource, 'formatDetailDate')).toBe(3); // import + return + the cell
    expect(count(historyDialogSource, utcReader)).toBe(0);
    // the time half is a reading of the local clock, not a slice of the string: date AND time-to-the-second, spelled
    // once - and once now means in the file the cell imports, not in the dialog that used to own it
    expect(count(historyDialogSource, 'getHours')).toBe(0);
    expect(count(historyDialogSource, 'getMinutes')).toBe(0);
    expect(count(historyDialogSource, 'getSeconds')).toBe(0);
    expect(count(historyDateSource, 'getHours')).toBe(1);
    expect(count(historyDateSource, 'getMinutes')).toBe(1);
    expect(count(historyDateSource, 'getSeconds')).toBe(1);
    // and the shipped `deep: true` selection watcher is still the only one of its kind in this file
    expect(count(historyDialogSource, '{ deep: true }')).toBe(1);
  });

  it('history-only: the panel, the dialog host and the notes table gained nothing from this', () => {
    // the panel owns no markup at all, so it could not have gained a cell, a popup or a hover attribute
    expect(count(historyPanelSource, '<q-')).toBe(0);
    // BrowseOtherDialogs.vue is the ONE component that renders this dialog -- it renders the tag, not the cell
    expect(count(otherDialogsSource, '<q-tooltip')).toBe(0);
    expect(count(otherDialogsSource, '<q-td>')).toBe(0);
    expect(count(otherDialogsSource, ':title=')).toBe(0);
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22), same claim, new shape: the two notes tables became ONE,
       `src/components/NotesPanel.vue`, so the notes table's own date cells, popups and hover attribute are pinned
       there - 2 / 3 / 1, measured - and neither layout gained a cell, popup or hover attribute (D25: nothing is
       pushed into the layouts; asked as history-only). `formatShortDate` travelled with the table (4 in the panel, 0
       in either layout); the new formatter is the dialog's own. RE-POINTED THE SAME DAY AGAIN (item 22's `Restore`
       button): the panel's popups 3 -> 4 for the new BUTTON (MenuList's rule that every entry carries a tooltip was
       carried to the panels), date cells untouched at 2 / 3. RE-POINTED 2026-10-28 (ASK 30): back 4 -> 3 for the same
       reason - the button's tooltip is gone, leaving the tick's, the History button's and the date cell's. */
    expect(count(notesPanelSource, '<q-td>')).toBe(2);
    expect(count(notesPanelSource, '<q-tooltip')).toBe(3);
    expect(count(notesPanelSource, ':title="props.row.createDate"')).toBe(1);
    expect(count(notesPanelSource, 'formatShortDate')).toBe(4);
    expect(count(desktopLayoutSource, '<q-td>')).toBe(0);
    expect(count(mobileLayoutSource, '<q-td>')).toBe(0);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of '<q-tooltip' in `DesktopLayout.vue` (1) is OUT: its
       only match is line 163, inside the HTML comment wrapping the commented-out Save block at
       `DesktopLayout.vue:152-166` - dead text, so the assertion counted a comment. The live side is the two lines
       beside it (`<q-td>` 0 in the desktop layout, `<q-tooltip` 0 in the mobile) and the three tooltips
       `NotesPanel.vue` renders. The block stands untouched (D18: moved, not cleaned); 0 behavior changed. */
    expect(count(mobileLayoutSource, '<q-tooltip')).toBe(0);
    expect(count(desktopLayoutSource, ':title="props.row.createDate"')).toBe(0);
    expect(count(mobileLayoutSource, ':title="props.row.createDate"')).toBe(0);
    expect(count(desktopLayoutSource, 'formatShortDate')).toBe(0);
    expect(count(mobileLayoutSource, 'formatShortDate')).toBe(0);
    expect(count(desktopLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(mobileLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(notesPanelSource, 'formatDetailDate')).toBe(0);
    expect(count(historyPanelSource, 'formatDetailDate')).toBe(0);
    /* RE-POINTED 2026-10-25 (Piece B), same claim: the formatter is EXPORTED from ./formatHistoryDate.ts now (two
       files read it), and the history panel - no markup, no printed date - reads nothing of it, nor does either notes
       table. The move added one file and the folder body's two reads, counted in the last describe. */
    expect(count(historyDateSource, 'export const formatDetailDate =')).toBe(1);
  });
});

// The move, as source text.

describe('the move, as source text (G48: counted with split, never new RegExp)', () => {
  it('the P4.fix-1 { deep: true } watcher is still in the dialog, still on selectedHistoryEntry', () => {
    // exactly one `{ deep: true }` in the whole file, and it is the selection watcher (the comment above it
    // spells `deep: true` without the braces, so it is not what this counts)
    expect(count(historyDialogSource, '{ deep: true }')).toBe(1);
    expect(historyDialogSource).toContain('watch(\n      selectedHistoryEntry,');
    expect(historyDialogSource).toContain('      { deep: true },\n    );');
    // the only words that changed inside it: setValue(...) became the preview composable's own name
    expect(historyDialogSource).toContain('setPreviewContent(entry.content);');
    expect(historyDialogSource).not.toContain('vditorHistoryInstance.value?.setValue(entry');
  });

  it('the dialog composes the two halves it used to own inline', () => {
    expect(historyDialogSource).toContain('useHistoryPreview({ isDark })');
    expect(historyDialogSource).toContain('useHistoryPanel({ selectedNote, preview })');
    // the container the preview mounts into is rendered by the dialog, under the id the preview declares
    expect(count(historyDialogSource, 'id="vditorHistory"')).toBe(1);
    expect(historyPreviewSource).toContain("export const HISTORY_CONTAINER_ID = 'vditorHistory';");
    // every name the template reads is still returned (G39's TS18004) — including the four it does not read
    for (const name of [
      'vditorHistoryInstance',
      'vditorHistoryContent',
      'getVDitorHistoryContent',
      'setVDitorHistoryContent',
    ]) {
      expect(historyDialogSource, name).toContain(`${name},`);
    }
    // and the isDark direction is unchanged: the dialog reads it as a prop and hands it down, it owns no store
    expect(historyDialogSource).toContain('isDark: { type: Boolean, required: true }');
    expect(historyDialogSource).not.toContain('useUiStore');
  });

  it('the request lives in the panel, on NoteService — no axios import and no client import in the feature', () => {
    /* IMPORT-shaped claims on purpose: `useHistoryPanel.ts`'s header quotes the call it replaced
       (`axios.get('/api/notesHistory/…')`), so a bare `axios.` needle would match the explanation of the removal
       (G36's family, the trap that fired twice in `P4.3`). Text proves nothing imports axios or the client; the
       request itself is composed in `client.test.ts`. */
    // RE-POINTED at P4.9 Stage 8 (cluster 6), NOT deleted: the panel reads the selection into `const row` and returns
    // early without one, because under noUncheckedIndexedAccess `selectedNote.value[0]` is `Note | undefined`. The
    // claim is unchanged - a `NoteService.notesHistory(...)` call whose next line is `.then(` at the same indentation
    // - only the argument's spelling moved.
    expect(historyPanelSource).toContain('NoteService.notesHistory(row.id, pageNumber, TABLE_PAGE_SIZE)\n      .then(');
    expect(historyPanelSource).toContain("import { NoteService } from '../../api/endpoints/noteService';");

    for (const source of [
      useHistorySource,
      historyPanelSource,
      historyPreviewSource,
      historyDialogSource,
      // Piece B (2026-10-25): the two files the folder half added reach their request the same way every other
      // feature does - through the endpoint module - so the same two negatives apply to them.
      folderPanelSource,
      folderPaneSource,
      activeWordsSource,
    ]) {
      expect(source).not.toContain(AXIOS_IMPORT_TEXT);
      expect(source).not.toContain(CLIENT_IMPORT_TEXT);
    }

    // the dialog-text literal kept its prefix (text, not a request: G27/G44). RE-POINTED 2026-10-25 by Piece B, which
    // added a SECOND: each panel owns one network-error pair, so the two `/api` strings in this feature are those two
    // texts - counted by name in `src/api/client.test.ts`.
    expect(historyPanelSource).toContain("const url = '/api/notesHistory/' + row.id;");
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D's leftover, the owner's "Yes all of it"): both panels build this text from
    // TWO dictionary rows, so the needle is the one-line composition and the spelled sentence is pinned gone from code
    // (it survives in each panel's own committed comment, which `messages.test.ts` counts). The `const url = ...` rows
    // above are UNCHANGED.
    expect(
      historyPanelSource.split(
        "msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error",
      ).length - 1,
      'useHistoryPanel.ts',
    ).toBe(1);
    expect(historyPanelSource).not.toContain("= 'URL was = ' + url + ' error = ' + error");
    expect(folderPanelSource).toContain("const url = '/api/notenodesHistory/' + node.key;");
    expect(
      folderPanelSource.split(
        "msg('dialog.networkError.urlStart.copy') + url + msg('dialog.networkError.errorWord.copy') + error",
      ).length - 1,
      'useFolderHistoryPanel.ts',
    ).toBe(1);
    expect(folderPanelSource).not.toContain("= 'URL was = ' + url + ' error = ' + error");
    expect(count(useHistorySource, '/api/')).toBe(0);
    expect(count(historyPreviewSource, '/api/')).toBe(0);
    expect(count(historyDialogSource, '/api/')).toBe(0);
    expect(count(folderPaneSource, '/api/')).toBe(0);
    expect(count(historyDateSource, '/api/')).toBe(0);
    // (Not counted for `/api` here: each panel's header quotes the request it replaced or its address, so a bare
    // `/api` needle reads prose - G50. The honest pins are the two `const url = ...;` lines and `client.test.ts`.)
  });

  it('the preview consumes editorTheme from features/editor/vditorConfig instead of re-declaring a theme', () => {
    expect(historyPreviewSource).toContain("import { editorTheme } from '../editor/vditorConfig';");
    expect(historyPreviewSource).toContain('theme: editorTheme(false),');
    expect(historyPreviewSource).toContain('vditorHistoryInstance.value.setTheme(editorTheme(isDark.value));');
    // and it does not write the two theme spellings itself at a call site: both go through `editorTheme`, which
    // the file's own header quotes in prose (so the words are pinned by their CALLS above, not by counting them)
  });

  it('the vditor stylesheet travels with the code that builds the instance (G32, still three sites app-wide)', () => {
    expect(historyPreviewSource).toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(historyDialogSource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(browseSource).not.toContain(VDITOR_CSS_IMPORT_TEXT);
    expect(historyPreviewSource).toContain("import Vditor from 'vditor';");
    expect(count(historyPreviewSource, 'new Vditor(')).toBe(1);
    expect(historyPreviewSource).toContain('new Vditor(HISTORY_CONTAINER_ID, {');
    // the dialog builds nothing any more — and the `new Vditor(…)` its header names is prose, so the needle
    // below is the call shape, not the words (G36 again)
    expect(count(historyDialogSource, "from 'vditor'")).toBe(0);
    expect(historyDialogSource).not.toContain('new Vditor(HISTORY_CONTAINER_ID');
  });

  it('D-13’s binding: the dialog binds :selected + @update:selected (the notes tables’ shape), not v-model:selected', () => {
    expect(count(historyDialogSource, 'v-model:selected="')).toBe(0);
    expect(count(historyDialogSource, ':selected="selectedHistoryEntry"')).toBe(1);
    expect(count(historyDialogSource, '@update:selected="onHistorySelected"')).toBe(1);
    expect(count(historyDialogSource, '@row-click="onRowHistorySelect"')).toBe(1);
    // and the name the template binds is both destructured and returned (G39’s TS18004 trap), and the panel
    // really exports it
    expect(count(historyDialogSource, 'onHistorySelected,')).toBe(2); // destructure + return
    expect(useHistoryPanel({ selectedNote: ref([note('n-1')]), preview: fakePreview() })).toHaveProperty(
      'onHistorySelected',
    );
  });

  it('no explicit `any` in the new history files, and none in the dialog either (lint now answers 0/0, rule at error)', () => {
    // Piece B's two new files and its moved formatter are "new history files" too, as much as the four this test
    // has always named.
    for (const source of [
      useHistorySource,
      historyPanelSource,
      historyPreviewSource,
      historyDialogSource,
      folderPanelSource,
      folderPaneSource,
      historyDateSource,
      activeWordsSource,
    ]) {
      expect(source).not.toContain(EXPLICIT_ANY_TEXT);
    }
  });

  it('the two timers are the shipped delays (100 mount, 300 newest entry) and there is no third one', () => {
    expect(count(historyPanelSource, '}, 100);')).toBe(1);
    expect(count(historyPanelSource, '}, 300);')).toBe(1);
    expect(count(historyPanelSource, 'setTimeout(')).toBe(2);
    // RE-POINTED 2026-10-25 as a SECOND claim, not a change of these three: the folder panel owns no timer at all,
    // because the folder body loads its rows when it is mounted and has no preview to build 100 ms later.
    expect(count(folderPanelSource, 'setTimeout(')).toBe(0);
  });

  it('both panels write the newest answer row as the selection where the answer lands (2026-10-26, source text)', () => {
    // one clear and one tick per panel, each written where the answer is handled - the note twin in its `then`, the
    // folder twin in its own
    expect(count(historyPanelSource, 'selectedHistoryEntry.value = [lastEntry];')).toBe(1);
    expect(count(historyPanelSource, 'selectedHistoryEntry.value = [];')).toBe(1);
    expect(count(folderPanelSource, 'selectedFolderHistoryEntry.value = [newest];')).toBe(1);
    expect(count(folderPanelSource, 'selectedFolderHistoryEntry.value = [];')).toBe(1);
  });
});

/* Piece B (2026-10-25) - the FOLDER panel: its rows, its five columns, its own guard, its own failure copy, and the
 * plain-text pane the ruling answered for a folder (option (1): the table gains the folder's own columns and the
 * right pane prints the picked row's stored values as text - no preview editor is built or mounted here).
 *
 * RUNG (G46): the request is the stubbed `NodeService.listNodeHistory` above, so what is proved is which id the panel
 * asks for, what it writes when an answer arrives or fails, and what the pane shows for a picked row. That the table
 * renders five columns and a click ticks a row is the browser's half, as for the note table. */

describe("useFolderHistoryPanel (the dialog's folder half): its rows, its guard and its plain-text pane", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  /* The panel reaches no store (its deps are a folder ref and one name lookup), so the harness hands it those two.
     The lookup is the tree's index read through its owner as `FolderHistoryPane.vue` spells it: id in, the name the
     tree holds out, the id back when the tree does not hold it. */
  const folderPanelHarness = (picked: AppTreeNode | null) => {
    const index: Record<string, AppTreeNode> = { 'root-1': folderNode('root-1', 'The root folder') };

    if (picked !== null) {
      index[picked.key] = picked;
    }

    return useFolderHistoryPanel({
      folder: ref(picked),
      folderLabelFor: (nodeId) => (nodeId ? (index[nodeId]?.label ?? nodeId) : ''),
    });
  };

  const pickedFolder = () => folderNode('f-1', 'My folder', 'root-1');

  it('asks for ONE request, for the picked folder alone, through NodeService (no axios in this feature)', () => {
    const { loadFolderHistory } = folderPanelHarness(pickedFolder());

    loadFolderHistory();

    expect(requestedFolderIds()).toEqual(['f-1']);
  });

  /* 2026-10-31, item 26 ask 5 (the owner's word `ok fix that`): the same refusal on this table. The same probe found
   * ONE press of the tree panel's `History` entry on folder `test` asking
   * `GET /api/notenodesHistory/467e81f7-…?page=0&size=50` TWICE, byte-identical. The panel clears its page state
   * inside `loadFolderHistory`, so the refusal reads `tablePage.page` in the PAGER handler and is not pushed into
   * the load: every other route into `loadFolderHistory` still re-asks. */
  it('the folder pager naming the page already on screen asks NOTHING too - and a page that is not on screen is still asked', async () => {
    const h = folderPanelHarness(pickedFolder());

    h.loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);
    nodeServiceMock.listNodeHistory.mockClear();

    // Quasar page 1 is backend page 0 - the page the opening just loaded and ticked.
    h.onFolderHistoryPagination({ page: 1 });

    expect(requestedFolderIds(), 'no second, byte-identical read of the same page').toEqual([]);
    expect(
      h.folderHistoryEntries.value.map((row) => row.id),
      'the rows the opening put on screen stand',
    ).toEqual(['fh-new', 'fh-old']);

    h.onFolderHistoryPagination({ page: 2 });
    await vi.advanceTimersByTimeAsync(0);
    expect(requestedFolderIds()).toEqual(['f-1']);
    expect(nodeServiceMock.listNodeHistory.mock.calls[0]![1], 'the page number the pager asked for').toBe(1);

    h.onFolderHistoryPagination({ page: 1 });
    await vi.advanceTimersByTimeAsync(0);
    expect(requestedFolderIds()).toEqual(['f-1', 'f-1']);
    expect(nodeServiceMock.listNodeHistory.mock.calls[1]![1]).toBe(0);
  });

  it("with no folder picked it asks for NOTHING and raises nothing - the panel's own copy of the guard", () => {
    const { folderHistoryEntries, networkErrorDialogVisible, networkErrorDialogMessage, loadFolderHistory } =
      folderPanelHarness(null);

    loadFolderHistory();

    expect(requestedFolderIds()).toEqual([]);
    expect(folderHistoryEntries.value).toEqual([]);
    expect(networkErrorDialogVisible.value).toBe(false);
    expect(networkErrorDialogMessage.value).toBe('');
  });

  it("the rows land from the UNWRAPPED array, in the order the answer gives them (newest first, the backend's order)", async () => {
    const { folderHistoryEntries, loadFolderHistory } = folderPanelHarness(pickedFolder());

    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(folderHistoryEntries.value.map((row) => row.id)).toEqual(['fh-new', 'fh-old']);
    expect(folderHistoryEntries.value[0]!.notenodeId).toBe('f-1');
  });

  it('the opening TICKS the newest row - the very row the plain-text pane prints (your word, 2026-10-26)', async () => {
    const { folderHistoryEntries, selectedFolderHistoryEntry, selectedFolderHistoryText, loadFolderHistory } =
      folderPanelHarness(pickedFolder());

    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(folderHistoryEntries.value).toHaveLength(2);
    expect(selectedFolderHistoryEntry.value).toHaveLength(1);
    // one row, three reads: the array's first element, the table's tick and the pane's `Row:` line are the same row
    expect(toRaw(selectedFolderHistoryEntry.value[0])).toBe(toRaw(folderHistoryEntries.value[0]));
    expect(selectedFolderHistoryText.value).toContain('Row:       fh-new');
  });

  it('a new load drops the tick the previous load left behind; no saved state ticks nothing (same word)', async () => {
    const { selectedFolderHistoryText, selectedFolderHistoryEntry, loadFolderHistory } =
      folderPanelHarness(pickedFolder());

    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);
    expect(selectedFolderHistoryEntry.value).toHaveLength(1);

    folderAnswer = [];
    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(selectedFolderHistoryEntry.value).toEqual([]);
    expect(selectedFolderHistoryText.value).toBe('This folder has no saved state to read.');
  });

  it("the folder table's columns are the FIVE the ruling named, in order, pinned as data", () => {
    const { folderHistoryColumns } = folderPanelHarness(pickedFolder());
    const columns = folderHistoryColumns.value;

    expect(columns).toHaveLength(5);
    expect(columns.map((column) => [column.name, column.label])).toEqual([
      ['name', 'Name'],
      ['operation', 'Operation'],
      ['active', 'Active'],
      ['parent', 'Parent'],
      ['createDate', 'Created At'],
    ]);
    // every column reads its own field on the row (the note table's shape), and the date column keeps the note
    // table's spelling: a `field` that reads the raw value and a cell that prints the dialog's own formatter
    expect(columns.map((column) => (column.field as (row: NoteNodeHistory) => unknown)(folderRow('r', 'x')))).toEqual([
      'x',
      'INSERT',
      true,
      'The root folder',
      '2026-10-18T10:00:00.000000',
    ]);
  });

  it('the parent column names what the tree holds, and says what the data really is when it holds nothing', () => {
    const { folderHistoryColumns } = folderPanelHarness(pickedFolder());
    const parent = folderHistoryColumns.value.find((column) => column.name === 'parent')!;
    const read = parent.field as (row: NoteNodeHistory) => string;

    // the root folder's rows carry no parent at all - the answer says null - and an empty cell would read as a
    // missing value rather than as the top of the tree
    expect(read(rowWithoutParent('r', 'x'))).toBe('top of the tree');
    expect(read(rowWithNoParentKey('r', 'x'))).toBe('top of the tree');
    // a history row can name a folder the live tree no longer has (13 rows name the root, and 5 notes and 3 folders
    // exist only in history: docs/P5-PLAN.md section 5 item 18), and then the identifier IS the honest answer
    expect(read(folderRow('r', 'x', { parentId: 'gone-folder' }))).toBe('gone-folder');
    expect(read(folderRow('r', 'x', { parentId: 'root-1' }))).toBe('The root folder');
  });

  it("a failed request empties the rows and raises this panel's own dialog with the shipped URL copy", async () => {
    folderFailure = new Error('boom');
    const { folderHistoryEntries, networkErrorDialogVisible, networkErrorDialogMessage, loadFolderHistory } =
      folderPanelHarness(pickedFolder());

    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(folderHistoryEntries.value).toEqual([]);
    // the dialog TEXT keeps the proxy prefix because it is what the user reads, not what the browser sends
    expect(networkErrorDialogMessage.value).toBe('URL was = /api/notenodesHistory/f-1 error = Error: boom');
    expect(networkErrorDialogVisible.value).toBe(true);
    expect(errorSpy).toHaveBeenCalledWith('Error Error: boom');
  });

  it('the flag says a WORD, in the column and in the pane (ask 23 and ask 24, 2026-10-28)', async () => {
    // the two words are the ones the tree and the notes table already print for a live row and a deleted one
    expect(folderHistoryActiveWords(true)).toBe('Live');
    expect(folderHistoryActiveWords(false)).toBe('Deleted');

    const { folderHistoryColumns, selectedFolderHistoryText, loadFolderHistory } = folderPanelHarness(pickedFolder());
    const column = folderHistoryColumns.value.find((entry) => entry.name === 'active')!;
    const read = column.field as (row: NoteNodeHistory) => unknown;
    // the column still hands over the raw flag - only the cell says a word, so the sort stays a sort on a flag
    expect(read(folderRow('r', 'x'))).toBe(true);
    expect(read(folderRow('r', 'x', { active: false }))).toBe(false);

    // a row the trigger wrote while the folder was marked inactive (the shape your own round produced at 22:43:33 and
    // 22:44:24, and the shape `setup/sql/p5_15` makes possible): the pane has to say when it was written, not imply
    // the folder is deleted now
    folderAnswer = [folderRow('fh-deleted', 'saved while deleted', { active: false })];
    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(selectedFolderHistoryText.value).toContain('Active:    no - the folder was deleted when this row was saved');
  });

  it('the right-hand pane is PLAIN TEXT: eight labelled lines for the newest row, the row the opening ticks', async () => {
    const { selectedFolderHistoryText, loadFolderHistory } = folderPanelHarness(pickedFolder());

    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(selectedFolderHistoryText.value).toBe(
      [
        'Name:      Renamed folder',
        'Folder:    My folder',
        'Parent:    The root folder',
        'Active:    yes - the folder was live when this row was saved',
        'Operation: UPDATE',
        'Created:   2026-10-18 11:00:00',
        'Row:       fh-new',
        'Replaced:  nothing yet (this is the newest saved state)',
      ].join('\n'),
    );
  });

  it('picking a row changes the pane to THAT row, and the link reads the way the answer writes it', async () => {
    const { selectedFolderHistoryText, onRowFolderHistorySelect, loadFolderHistory } =
      folderPanelHarness(pickedFolder());
    const rows = twoFolderRows();

    folderAnswer = rows;
    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);

    onRowFolderHistorySelect(new Event('click'), toRaw(rows[1]!), 1);

    const text = selectedFolderHistoryText.value;

    expect(text).toContain('Name:      Created folder');
    expect(text).toContain('Operation: INSERT');
    expect(text).toContain('Created:   2026-10-18 10:00:00');
    // the older row names the row that replaced it; the newest one carries nothing (the direction the live reading
    // of 2026-10-25 measured)
    expect(text).toContain('Replaced:  fh-new');
  });

  it('a folder with NO saved state says so, and says it in the pane rather than failing', () => {
    folderAnswer = [];
    const { selectedFolderHistoryText, folderHistoryEntries, networkErrorDialogVisible, loadFolderHistory } =
      folderPanelHarness(pickedFolder());

    loadFolderHistory();

    expect(folderHistoryEntries.value).toEqual([]);
    expect(networkErrorDialogVisible.value).toBe(false);
    expect(selectedFolderHistoryText.value).toBe('This folder has no saved state to read.');
  });

  it("the root folder's own rows say 'no parent' instead of printing an empty line", async () => {
    const { selectedFolderHistoryText, loadFolderHistory } = folderPanelHarness(
      folderNode('root-1', 'The root folder'),
    );

    // the opening ticks the newest row of the answer (your word, 2026-10-26), so the row the answer brings back is
    // what this line has to describe - and its `parentId` is null, which is a fact about the top of the tree
    folderAnswer = [rowWithoutParent('rh-new', 'The root folder')];
    loadFolderHistory();
    await vi.advanceTimersByTimeAsync(0);

    expect(selectedFolderHistoryText.value).toContain('Parent:    none: this folder is the top of the tree');
    expect(selectedFolderHistoryText.value).toContain('Folder:    The root folder');
  });

  it('the two click routes converge on ONE selected row, the rule D-13 installed for the note table', () => {
    const { selectedFolderHistoryEntry, onRowFolderHistorySelect, onFolderHistorySelected } =
      folderPanelHarness(pickedFolder());
    const clicked = folderRow('fh-1', 'clicked');
    const ticked = folderRow('fh-2', 'ticked');

    onRowFolderHistorySelect(new Event('click'), clicked, 0);

    expect(selectedFolderHistoryEntry.value).toHaveLength(1);
    expect(toRaw(selectedFolderHistoryEntry.value[0])).toBe(clicked);

    onFolderHistorySelected([ticked]);

    expect(selectedFolderHistoryEntry.value).toHaveLength(1);
    expect(toRaw(selectedFolderHistoryEntry.value[0])).toBe(ticked);
  });

  it(
    "QTable's own un-click of the ticked row (payload []) re-asserts that row, and an empty payload with nothing" +
      ' selected before it selects nothing (no invented row, decision D21)',
    () => {
      const panel = folderPanelHarness(pickedFolder());
      const row = folderRow('fh-3', 'still selected');

      panel.onFolderHistorySelected([]);
      expect(panel.selectedFolderHistoryEntry.value).toEqual([]);

      panel.onFolderHistorySelected([row]);
      panel.onFolderHistorySelected([]);

      expect(panel.selectedFolderHistoryEntry.value).toEqual([row]);
    },
  );

  it('this path builds and mounts NO preview editor: the panel and the pane import neither the preview nor Vditor', () => {
    // import-shaped needles (G50 / G36): both files name a preview editor in prose - the panel's header explains why
    // a folder has none - and prose is not what a count may read
    for (const source of [folderPanelSource, folderPaneSource, activeWordsSource]) {
      expect(count(source, "from './useHistoryPreview'")).toBe(0);
      expect(count(source, 'new Vditor(')).toBe(0);
      expect(count(source, "from 'vditor'")).toBe(0);
      expect(count(source, 'HISTORY_CONTAINER_ID')).toBe(0);
      expect(count(source, 'setPreviewContent')).toBe(0);
    }
    // the pane's right-hand half is a `pre`, and the table is the folder panel's, and the dialog's note preview is
    // not in this file at all
    expect(count(folderPaneSource, '<pre class="folder-history-text">')).toBe(1);
    expect(count(folderPaneSource, 'id="vditorHistory"')).toBe(0);
    expect(count(folderPaneSource, 'selectedFolderHistoryText')).toBe(3); // the pre + the destructure + the return
    expect(count(folderPaneSource, 'col-6')).toBe(2); // the table half and the text half
    // RE-POINTED 2026-11-06 (P8 row R8.1 SHAPE FIX, the owner's word "Do 1", ledger block `p6_r776`): the dialog's
    // halves swapped 1/12 - table half `col-4` (384 px in the owner's 1152 px dialog), preview half `col-8` (768 px) -
    // because the reading answered a 337 px `q-table` inside a 288 px `col-3` with the `Diff` cell clipped by 31 px.
    // The folder pane's two `col-6` above are untouched.
    expect(count(historyDialogSource, 'col-9')).toBe(0);
    expect(count(historyDialogSource, 'col-8')).toBe(1); // the markup half alone: its comment spells 8/12, not this string
    expect(count(historyDialogSource, 'col-4')).toBe(1); // the table half, widened by exactly the 1/12 it needed
  });

  it('the pane asks its owner for the folder and the name lookup, and the panel reaches no store at all', () => {
    // the panel reaches no store of its own: its deps are a folder ref and one name lookup (the needle is the import
    // shape, not the prose the file's own header writes about stores - G50)
    expect(count(folderPanelSource, "from '../../stores/")).toBe(0);
    expect(count(folderPaneSource, "import { useTreeStore } from '../../stores/treeStore';")).toBe(1);
    expect(count(folderPaneSource, 'folder: selectedNode')).toBe(1);
    expect(count(folderPaneSource, 'treeStore.index[nodeId]')).toBe(1);
    expect(count(folderPaneSource, 'useFolderHistoryPanel({')).toBe(1);
  });
});

// 2026-10-25 - the dialog's detailed date formatter moved to ./formatHistoryDate.ts so the note cell, the folder
// cell and the folder row's pane read ONE formatter. 0 printed value changed: the D-18 pins below are re-pointed at
// the file the body now lives in, plus the one line the move did change - the parameter type - proved as "the same
// output for the same input".

describe('formatHistoryDate.ts (the moved formatter, pinned as data): no clock shift, one formatter, shipped empty value', () => {
  const naiveLocal = '2025-04-01T23:29:46.085548';

  it('a naive local value reads back the digits it was written with, on any machine (the D-18 measurement)', () => {
    expect(formatDetailDate(naiveLocal)).toBe('2025-04-01 23:29:46');
    // the case that made a row's DAY move when the UTC round trip was removed (candidate D-29's record): a value
    // written just after local midnight must not land on the previous day
    expect(formatDetailDate('2025-04-01T00:30:00.085548')).toBe('2025-04-01 00:30:00');
  });

  it('the widened parameter changes no printed value: a Date and a string naming the same wall clock answer alike', () => {
    // `Date` and `string` are the two things the callers really hand it (the history answers carry a string, the
    // dialog's own slot hands a loosely typed row). The body is `new Date(x)` either way.
    expect(formatDetailDate(new Date(naiveLocal))).toBe(formatDetailDate(naiveLocal));
    expect(formatDetailDate('2026-10-18T10:00:00.000000')).toBe('2026-10-18 10:00:00');
  });

  it('the empty-value behaviour is the shipped one: nothing in the field reads as the epoch, padded to the same shape', () => {
    // The shipped behaviour is `new Date(null)` - the epoch on this machine's clock, which is why the expected value is
    // read off the epoch and not hard-coded to one box's offset. D18 and docs/P5-PLAN.md section 3 keep it; a guard
    // would be a behaviour change inside a display change, and candidate 5 of docs/P5-PLAN.md section 5 (this formatter
    // versus src/utils/dateUtils.ts on an empty value) stays open.
    expect(formatDetailDate(null as unknown as Date)).toBe(formatDetailDate(new Date(0)));
    expect(formatDetailDate(new Date(0))).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('it is ONE formatter, exported once, and the two history tables and the pane read that one file', () => {
    expect(count(historyDateSource, 'export const formatDetailDate =')).toBe(1);
    expect(count(historyDateSource, 'getHours')).toBe(1);
    expect(count(historyDateSource, 'getMinutes')).toBe(1);
    expect(count(historyDateSource, 'getSeconds')).toBe(1);
    // the two cells and the pane each import it from here, and no file keeps a copy of its own
    expect(count(historyDialogSource, "import { formatDetailDate } from './formatHistoryDate';")).toBe(1);
    expect(count(folderPaneSource, "import { formatDetailDate } from './formatHistoryDate';")).toBe(1);
    expect(count(folderPanelSource, "import { formatDetailDate } from './formatHistoryDate';")).toBe(1);
    // the two notes tables and the shared util gained nothing from this move (the D-18 history-only rule)
    expect(count(desktopLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(mobileLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(dateUtilsSource, 'formatDetailDate')).toBe(0);
  });
});

/* P5.2 row 1, pin 1 (2026-11-02): THE NOTE HALF OF THE HISTORY DIALOG SAYS THE WORD THE FOLDER HALF ALREADY SAYS,
 * AND IT SAYS WHICH MOMENT THAT WORD SPEAKS ABOUT.
 *
 * ASK 1's ruling (docs/P5.2-PLAN.md section 9): a marked row says it is marked and is never called by a word that is
 * not its own state. The folder half has said that since ask 23 / ask 24 of 2026-10-28; the note half never said it,
 * MEASURED rather than remembered - `grep -c active` answers 0 in ./useHistoryPanel.ts and 0 in ./HistoryDialog.vue
 * (no `HistoryPane.vue` exists) - while the flag is in the type at src/models/NodeHistory.ts:10 and load-bearing in
 * ./useVersionRestore.ts:118-131 (`note.active === false` is its whole test of "marked"). One file refused to write
 * a marked row while the other printed nothing: pin 1 closes that asymmetry.
 *
 * THE RUNG (G46): the WORDS, the COLUMN and the LINE are proved as data, the markup as counts of the one file
 * rendering it. What the cell and line LOOK like on screen is reading C of docs/P5.2-PLAN.md section 10, claimed by
 * no row here. */
describe('P5.2 pin 1 (the note half says the flag, and says which moment)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('the note pair says the two words the folder pair says, and the tree and the notes table say', () => {
    // one account of the words, in the one file that holds them for both halves (./historyActiveWords.ts)
    expect(noteHistoryActiveWords(true)).toBe('Live');
    expect(noteHistoryActiveWords(false)).toBe('Deleted');
    expect(noteHistoryActiveLine(true)).toBe('yes - the note was live when this row was saved');
    expect(noteHistoryActiveLine(false)).toBe('no - the note was deleted when this row was saved');
  });

  it('the line the dialog prints reads the TICKED row, then the newest when nothing is ticked, and says so when there is no row', async () => {
    const { selectedHistoryActiveLine, historyEntries, onHistorySelected, loadHistory } = panelHarness([
      note('note-1'),
    ]);

    // nothing asked, nothing arrived, nothing ticked: the line names that fact instead of printing an empty cell
    expect(selectedHistoryActiveLine.value).toBe('nothing on show - this note has no saved version to read');

    // the newest saved state is what the opening ticks (your word of 2026-10-26), so that is the row the line speaks of
    loadHistory();
    await vi.advanceTimersByTimeAsync(300);

    expect(historyEntries.value).toHaveLength(2);
    expect(selectedHistoryActiveLine.value).toBe('yes - the note was live when this row was saved');

    // and a pick IS what it speaks about: the older of the two rows below is the one the trigger wrote while the note
    // was marked, and ticking it moves the line - the row on show and the row marked are one row (D-13, 2026-10-26)
    historyAnswer = [
      historyEntry('h-live', 'newest body'),
      historyEntry('h-marked', 'saved while marked', {
        active: false,
      }),
    ];
    loadHistory();
    await vi.advanceTimersByTimeAsync(300);

    expect(selectedHistoryActiveLine.value).toBe('yes - the note was live when this row was saved');

    onHistorySelected([historyEntries.value[1]!]);

    expect(selectedHistoryActiveLine.value).toBe('no - the note was deleted when this row was saved');
  });

  it('the dialog renders the word in its own slot and prints the line above its table, and returns both names it renders', () => {
    // one real cell for the new column (QTable puts a body-cell slot's own nodes straight into the row), and the word is
    // the ONLY thing that cell prints - the raw flag is never printed bare anywhere in this dialog
    expect(count(historyDialogSource, '<template v-slot:body-cell-active="props">')).toBe(1);
    expect(count(historyDialogSource, '{{ noteHistoryActiveWords(props.row.active) }}')).toBe(1);
    expect(count(historyDialogSource, '{{ props.row.active }}')).toBe(0);
    // import + setup return + the cell, the same shape the `formatDetailDate` count above pins (G39's TS18004 is what
    // makes the return entry load-bearing: a name the template reads must be returned)
    expect(count(historyDialogSource, 'noteHistoryActiveWords')).toBe(3);

    // the which-moment line, printed in the open beside the restore-record line and not in a tooltip: the two browser
    // passes of 2026-10-22 rejected the popup family for THIS dialog (D-18) and this line follows the rule they left
    // behind
    expect(count(historyDialogSource, '{{ selectedHistoryActiveLine }}')).toBe(1);
    expect(count(historyDialogSource, 'selectedHistoryActiveLine')).toBe(3); // destructure + return + the line
    expect(count(historyDialogSource, 'text-caption')).toBe(2); // the 2026-10-30 record line, then this one
    expect(count(historyDialogSource, '<q-tooltip')).toBe(0);

    // the words and the line come FROM the panel and the one words file: the dialog decides nothing and holds no copy
    expect(count(historyPanelSource, 'noteHistoryActiveLine')).toBe(2); // import + the computed's body
    expect(count(historyDialogSource, 'noteHistoryActiveLine')).toBe(0);
    expect(count(historyDialogSource, "import { noteHistoryActiveWords } from './historyActiveWords';")).toBe(1);
  });
});

describe("P8 R8.1 read-only History preview, read in the owner's own browser tab (2026-11-06): the rule stays, the fade goes", () => {
  /* The reading behind this rung came through the remote door the owner named (2026-11-06,
     `ws://127.0.0.1:9224/session`, one read-only `script.evaluate` of the first tab, nothing clicked or typed): on
     the open History panel, `pre.vditor-reset` 846 x 2,738 px with `contenteditable="false"`, computed `opacity:
     0.3` and `cursor: not-allowed`. */

  it('the read-only rule lives in the composable and nowhere in the dialog: definition + 3 re-asserts + the return', () => {
    expect(count(historyPreviewSource, 'applyHistoryPreviewReadOnly')).toBe(5);
    expect(count(historyDialogSource, 'applyHistoryPreviewReadOnly')).toBe(0);
    // the dialog never calls Vditor's `disabled()` itself, so there is no fourth, unordered call site
    expect(count(historyDialogSource, 'disabled()')).toBe(0);
  });

  /* MEASURED 2026-11-06, and the reason no rung here counts `src/style.css`: every read of that file FROM A TEST
     answers an EMPTY STRING (vitest 5.1.0, `environment: 'node'`, default `css: false` stubs CSS modules):
     `../../style.css?raw` 0, `?inline` 0, plain `import` 0, `?url` "", the glob 0 - while `?raw` on TS/Vue works
     (`./useHistoryPreview?raw` answers 10,795 chars). `node:fs` is not a way in (no `@types/node`). Prettier adds a
     third trap: it rewrites the selectors' attribute quotes to single quotes
     (`pre.vditor-reset[contenteditable='false']`). WHAT THE STYLESHEET CLAIMS - opacity 1, cursor auto over vditor's
     0.3 fade - IS PROVEN WHERE IT WAS MEASURED: in the owner's tab, through the door. */

  it('the cancel is scoped to the container this composable mounts the History Vditor into, and the read-only attribute is never cleared', () => {
    // `#vditorHistory` in `src/style.css` is `HISTORY_CONTAINER_ID` (`useHistoryPreview.ts`:34, used at :133 --
    // RE-TAKEN 2026-12-22, the cite stood at :142) - the
    // scope pin readable from source: the rule and the mount name the same one element, the History instance only, so
    // the two NOTE editors keep vditor's own disabled look.
    expect(HISTORY_CONTAINER_ID).toBe('vditorHistory');
    expect(count(historyPreviewSource, 'new Vditor(HISTORY_CONTAINER_ID')).toBe(1);
    // the read-only attribute is NOT undone: the rule READS [contenteditable=false] to find the faded node and never
    // clears it (`Vditor.prototype.disabled()`, index.js:15908, stays what makes the panel read-only - `enable()` is
    // called nowhere in this feature)
    expect(count(folderPaneSource, 'enable()')).toBe(0);
    expect(count(historyPreviewSource, '.enable(')).toBe(0);
  });
});
