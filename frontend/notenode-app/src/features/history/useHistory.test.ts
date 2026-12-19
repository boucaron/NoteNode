import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ref, toRaw } from 'vue';

import { useHistory } from './useHistory';
import { HISTORY_CONTAINER_ID, historyToolbar, type HistoryPreview } from './useHistoryPreview';
// RE-POINTED 2026-11-07 (`R8.3`, the history tranche): `HISTORY_EMPTY_VALUE` and `HISTORY_INITIAL_VALUE` left this
// import list, because the two consts are GONE -- `# Empty` and `# Loading` are rows of the dictionary now, and the row
// that pinned them below says so where it stands.
import { msg } from '../../i18n/messages';
import { useHistoryPanel } from './useHistoryPanel';
import { formatDetailDate } from './formatHistoryDate';
import { folderHistoryActiveWords, noteHistoryActiveLine, noteHistoryActiveWords } from './historyActiveWords';
import { useFolderHistoryPanel } from './useFolderHistoryPanel';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import { desktopToolbar } from '../editor/vditorConfig';
import type { Note } from '../../models/Note';
import type { NoteHistory, NoteNodeHistory, NoteRestoreEvent } from '../../models/NodeHistory';
import type { AppTreeNode } from '../../models/TreeNode';
import type { useTreeStore } from '../../stores/treeStore';
// Vite `?raw` imports (the `src/api/client.test.ts` pattern, no `node:fs` — this project has no @types/node):
// `P4.7` is a MOVE, and a move is exactly the kind of change every gate stays green through — the request
// changed module, the preview changed module, the dialog changed folder, and typecheck / lint / build /
// format:check / the backend capture pair all still answer 0. So the SOURCE TEXT is the evidence here, the way
// it was for `P4.2` / `P4.5b` / `P4.6`.
import useHistorySource from './useHistory?raw';
import historyPanelSource from './useHistoryPanel?raw';
import historyPreviewSource from './useHistoryPreview?raw';
import historyDateSource from './formatHistoryDate?raw';
import dateUtilsSource from '../../utils/dateUtils?raw';
import folderPanelSource from './useFolderHistoryPanel?raw';
import folderPaneSource from './FolderHistoryPane.vue?raw';
// Re-pointed 2026-11-02 (P5.2 row 1 pin 1 commit 1): the two word-functions left the folder panel for
// ./historyActiveWords.ts, the one file that holds them for both halves of this dialog, so the moved file is read as
// text here exactly as the two files it came from are.
import activeWordsSource from './historyActiveWords?raw';
import historyDialogSource from './HistoryDialog.vue?raw';
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
// Re-pointed by P4.collapse-2f (docs/P4-PLAN.md sec E.1, decision D-17): the History dialog's markup left
// BrowseView.vue for src/components/BrowseOtherDialogs.vue, the one component that imports and renders it now. Its
// counts are taken on that file's `<template>` slice (G50: that header names the owners it reaches and the openers
// it must NOT see).
import otherDialogsSource from '../../components/BrowseOtherDialogs.vue?raw';
// Re-pointed by `P4.collapse-2h` (docs/P4-PLAN.md sec E.1): the CALL of this composable left BrowseView.vue's setup
// body for src/features/browse/useBrowseDialogViews.ts (the dialog half), which is reached through
// src/features/browse/useBrowseComposition.ts. Both are read below: the dialog half because the import / the call /
// the destructure live there now, the composition because every 0-pin must prove it picked up neither the call nor a
// lifecycle hook. RE-POINTED, never dropped, never softened - the view keeps a 0 for what left it.
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';
// Added 2026-10-27 (docs/P5-PLAN.md item 22, the `Restore` buttons): the last hop of the panel-button route - the row
// half is where the two `Restore` openers are taken from `src/features/trash/useTrashPanel.ts` and handed up.
import rowWiringSource from '../browse/useBrowseRowWiring?raw';
// Added by `D-18` (docs/P4-LOG.md sec 4, 2026-10-22): the history date is asked as HISTORY-only, and the way to prove
// "only" is to count the two notes tables' own wrapped date cells, their own popups and their own hover attributes
// and show they are the SAME numbers they had before this step. They are read here for those counts and nothing else.
import desktopLayoutSource from '../../components/DesktopLayout.vue?raw';
import mobileLayoutSource from '../../components/MobileLayout.vue?raw';
// 2026-10-26: the sidebar tree left both layouts for one panel file, and the folder-history entry lives IN that
// panel - so the route from a click to this owner's `showFolderHistory` is one hop longer and is pinned hop by hop.
import treePanelSource from '../../components/TreePanel.vue?raw';
// Added 2026-10-27 (docs/P5-PLAN.md item 22): the notes table - its two date cells and their tooltips - lives in
// `src/components/NotesPanel.vue` now, one component both layouts share, and the pins below read it there.
import notesPanelSource from '../../components/NotesPanel.vue?raw';

/*
 * P4.7 — why this file exists, and on which rung each claim stands (gotcha **G46**).
 *
 * docs/P4-PLAN.md §E.1's `P4.7` row gave this feature four new files and one `git mv`. What can be driven is
 * driven: the four-condition rule about when the History dialog may open (`useHistory`), and the panel's
 * decisions — which array lands in the table, when the preview is mounted, which entry reaches the preview, what
 * a failed request does to the dialog — are pinned by calling the real composables with a FAKE preview (a
 * `node`-environment test must not build a Vditor: there is no DOM) and a mocked `NoteService` (so no axios
 * enters a test outside `src/api`, gotcha **G36**), with fake timers, because the shipped shape is two
 * `setTimeout`s (100 ms for the preview build, 300 ms for "show the newest entry"). The toolbar is pinned **as
 * data**, the same rung `vditorConfig.test.ts` stands on.
 *
 * What this file is NOT: a proof of what Vditor renders, of what a history row click does on screen, or of the
 * `{ deep: true }` watcher FIRING. Those rungs are the `P4.7` browser check (owed before this step is committed)
 * and the source-text pins below: the watcher is asserted to be PRESENT, ON `selectedHistoryEntry`, and deep —
 * the half `P4.fix-1` recorded as load-bearing (QTable mutates `selected` in place and re-emits the same
 * reference), and no gate would notice if it were dropped.
 */

/* ------------------------------------------------------------------ *
 * The request, stubbed (never axios — see the header).
 * ------------------------------------------------------------------ */

const noteServiceMock = vi.hoisted(() => ({ notesHistory: vi.fn() }));
// 2026-10-25 (Piece B, the folder-history read side): the folder panel reaches its request through
// `src/api/endpoints/nodeService.ts`, which imports the shared client, which imports axios - and no axios may enter a
// test outside `src/api` (G36). So the folder request is stubbed through the SAME seam the note request is stubbed
// through: a fake service module standing in for the real one, answering the real one's contract (an unwrapped
// array of rows), and the folder tests below read the calls it recorded.
const nodeServiceMock = vi.hoisted(() => ({ listNodeHistory: vi.fn() }));
// 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your word "4b"): the History panel now asks a SECOND read - the record
// of who brought a saved version back - through `src/api/endpoints/noteRestoreHistoryService.ts`, which imports the same
// shared client. The rule that made the two mocks above exist is unchanged and is the reason this third one exists: no
// axios may enter a test outside `src/api` (G36). Without this mock the panel's second read reaches the REAL module, the
// real client and axios, and the failure it then answers is an artefact of the harness rather than a behaviour - which is
// exactly what it did before this line existed.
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

  // `NoteService.notesHistory` is the module this stands in for, and from P5.10 (2026-10-29) its contract is a PAGE -
  // the eleven keys `src/models/Page.ts` writes out from the live reading of that day. The fake answers the same shape,
  // one page holding everything (`last: true`, `totalPages: 1`), which is also what keeps "one request per row" meaning
  // one request: the panel's page walk stops at the answer's own word.
  const answer = historyAnswer.map((entry) => ({ ...entry, noteId: String(noteId) }));
  historyAnswer = [];

  return Promise.resolve(pageOf(answer));
});

/* The SECOND read's fake, and the default it answers with: an EMPTY page. That is the honest default for this suite - the
   fixture notes here are notes no version of was ever brought back in this harness, which is what the real address
   answers for such a note (and for an identifier the database has never heard of). It is NOT a claim that no restore has
   ever happened: what the line prints when events DO exist, and what a failure of this read does, are pinned in
   `./useRestoreRecord.test.ts`, which drives that file directly. */
restoreHistoryMock.getRestoresOfNote.mockImplementation(() => Promise.resolve(pageOf<NoteRestoreEvent>([])));

nodeServiceMock.listNodeHistory.mockImplementation((nodeId: string) => {
  if (folderFailure) {
    const error = folderFailure;
    folderFailure = null;

    return Promise.reject(error);
  }

  // `NodeService.listNodeHistory` is the module this stands in for, and its contract is the same unwrapped array
  // (`res.data ?? []`), so the fake answers rows and not an envelope - and it stamps the id it was asked for into
  // every row, the way the note fake does, so "one request for the picked folder" is readable off the answer too.
  const answer = folderAnswer.map((entry) => ({ ...entry, notenodeId: String(nodeId) }));
  folderAnswer = [];

  return Promise.resolve(pageOf(answer));
});

/** P5.10 (2026-10-29): the page shape both fakes answer with - `content` plus the ten keys beside it, read off the
 *  running backend the same day and written out in `src/models/Page.ts`. */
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

/* ------------------------------------------------------------------ *
 * Fixtures + harness.
 * ------------------------------------------------------------------ */

/* Built from pieces (gotcha **G36**): the Stage-6 axios gate greps `src` for the axios import, and an assertion
   that spelled the literal out would match its own test file. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";
const CLIENT_IMPORT_TEXT = ['..', "/api/client'"].join('');
const EXPLICIT_ANY_TEXT = [': ', 'any'].join('');
const VDITOR_CSS_IMPORT_TEXT = ['import ', "'vditor/dist/index.css'"].join('');

/** G48: `?raw` text is counted with `split`, never with `new RegExp` — a literal carrying `$` `(` `)` matches
 *  nothing and every count then reads 0. */
const count = (source: string, needle: string) => source.split(needle).length - 1;

/** A file's `<template> ... </template>` block only: a binding count is markup, not the prose a `2f` header writes
 *  about the markup it moved (G50). Same helper `BrowseChrome.test.ts` and `BrowseDialogs.test.ts` use. */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

/* P8 ROW `R8.3` GROUP B (2026-11-07, the owner's report "The buttons/checkboxes in the Tree node and list of notes are
 * not done" and his word "Do the whole thing"): the two panels' surviving `History` buttons, pinned WHOLE in the shape
 * the markup now ships. Their label became an ASK of the dictionary, and a quoted `label="History"` attribute inside a
 * long opening tag is what prettier's print width refused to keep on one line -- both tags are one attribute per line
 * now, each panel in its own shipped order. A wrap is a MOVE and not a deletion, so the pins below re-spell themselves
 * to the wrapped shape and the flat spelling they used to count is pinned GONE at 0 rather than dropped: the same lesson
 * this file's group D mount-call pin learned on 2026-11-07. */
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

/** The two rows `/notesHistory/{id}` answers for `note-1` in this harness. The order is the BACKEND's order as
 *  the shipped code receives it — newest first — because `useHistoryPanel` previews `historyEntries[0]`. Whether
 *  `/notesHistory/{id}` really answers newest-first is a claim about the backend, recorded in the shapes
 *  capture; what this file pins is which element of the answer the preview gets. */
const twoEntries = () => [historyEntry('h-new', 'newest body'), historyEntry('h-old', 'older body')];

/* ------------------------------------------------------------------ *
 * The folder fixtures and the fake tree store (2026-10-25, Piece B).
 * ------------------------------------------------------------------ */

/** A tree node in the one shape the app has (`src/models/TreeNode.ts`): `key` IS the backend id (defect D-7),
 *  `label` is the name a parent-name lookup reads back, `data` is the `NoteNode` behind it, and `children` is always
 *  an array even for a leaf. `folderNode('root-1')` stands for the top of the tree, `parentId: null`. */
const folderNode = (key: string, label = `Folder ${key}`, parentId: string | null = null): AppTreeNode => ({
  key,
  label,
  data: { id: key, name: label, parentId, createDate: null, active: true, revision: 0 },
  parentId,
  children: [],
});

/** A FAKE tree store - the sixth `useHistory` dep this piece added (`treeStore`), and the reason this harness has to
 *  answer it. It is faked for the same reason the preview below is faked: `vitest.config.ts` runs `environment:
 *  'node'`, and the real thing is a Pinia store built by `useTreeStore()`. Only the two members this feature and the
 *  folder panel actually read are here: `selectedNode` - the tree's own selection, which the store derives from
 *  `selectedKey` over its index and which answers `null` for "nothing picked" and for "the picked key is gone from
 *  the tree" - and `index`, which is what a parent's name is looked up in.
 *
 *  The cast is the same honest answer `fakePreview()` gives for `HistoryPreview`: `ReturnType<typeof useTreeStore>` is
 *  a Pinia instance type whose state half Vue wraps in a Proxy, which is not a shape an object literal written here
 *  can satisfy. Nothing is asserted about the fake beyond the two members the feature reads. */
const fakeTree = (picked: AppTreeNode | null, ...extraNodes: AppTreeNode[]): ReturnType<typeof useTreeStore> => {
  const index: Record<string, AppTreeNode> = {};

  for (const node of picked ? [picked, ...extraNodes] : extraNodes) {
    index[node.key] = node;
  }

  return { index, selectedNode: picked } as unknown as ReturnType<typeof useTreeStore>;
};

/** One row of `/notenodesHistory/{id}`, in the eight fields `src/models/NodeHistory.ts` names for a folder. The dates
 *  are NAIVE LOCAL values with microseconds and no offset, because that is what the history endpoints answer (the
 *  D-18 measurement below names it) - a `Z` here would be a lie about the answer. */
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

/** The two rows `/notenodesHistory/{id}` answers for `f-1` in this harness, in the order the backend answers them
 *  (newest first, the tie broken by the row id). The newest carries no `versionId` and the older one names it - the
 *  direction the live reading of 2026-10-25 measured, and the one an earlier sentence had backwards. */
const rowWithoutParent = (id: string, name: string, notenodeId = 'root-1'): NoteNodeHistory => {
  const row = folderRow(id, name, { notenodeId });

  // The interface spells the field `parentId?: string` - absent or a string - and under
  // `exactOptionalPropertyTypes` an optional property may not be handed an explicit `undefined`, so both shapes the
  // ANSWER can carry are built by assignment: what the backend writes for the root folder today is JSON `null`, and
  // the absent key is the other half of what `?` covers. The panel's own read is a truthiness test, so it treats the
  // two alike, and both are pinned below.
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

/* ------------------------------------------------------------------ *
 * useHistory — the view's half: visibility + the four-condition rule.
 * ------------------------------------------------------------------ */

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

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): old truth kept -- the note
     route logged 'selectedNote = <row json>' after the visibility write. Both logs of this file left with the
     strip (dated comment in `./useHistory.ts`); the order the title names is now the order of the WRITES. */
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

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the closed case answered
     ['History'] and the opened case TWO lines ('History' then the row name). Both console lines left
     `./useHistory.ts`; the guard behavior the row tests stands needle for needle. */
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
    /* RE-POINTED by `P4.collapse-2h`, not deleted and not softened. Two spellings of the SAME import are counted so
       the move cannot hide behind a folder change: the OLD depth (`'../features/history/useHistory'`, what a file in
       src/views/ needed) answers 0 in all three files now, and the NEW depth (`'../history/useHistory'`, what a file
       in src/features/browse/ needs) answers exactly 1 in the dialog half and 0 in the other two. The call keeps its
       exact one-line spelling and its 1 - in the file that writes it - and the view keeps the 0 that says it is empty
       of it. What the VIEW still owns unchanged is the markup: two `@history` bindings, one per layout. */
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(count(source, "import { useHistory } from '../features/history/useHistory';"), 'old-depth import').toBe(0);
      expect(count(source, 'const closeDialogHistory = '), 'the dead close handler').toBe(0);
    }
    expect(count(dialogViewsSource, "import { useHistory } from '../history/useHistory';")).toBe(1);
    expect(count(browseSource, "import { useHistory } from '../history/useHistory';")).toBe(0);
    expect(count(compositionSource, "import { useHistory } from '../history/useHistory';")).toBe(0);
    /* RE-POINTED 2026-10-25 by Piece B (the folder-history read side), not deleted and not softened. The one-line
       call this pinned grew a SECOND DEP - `treeStore` - because `useHistory` now owns both ways into this dialog and
       the folder route's guard reads the tree's own selection, which has exactly one owner (decision D26 rule 2); the
       destructure gained the two names the folder route hands back (`historyTarget`, `handleNodeHistory`); and
       prettier broke the call over four lines at its own 120-column width. The claim is the claim this made before:
       the call exists ONCE, in the file that owns the dialogs, and nowhere in the view or the composition. */
    expect(count(dialogViewsSource, 'useHistory({')).toBe(1);
    expect(dialogViewsSource).toContain(
      'const { historyDialogVisible, historyTarget, handleHistory, handleNodeHistory } = useHistory({',
    );
    expect(dialogViewsSource).toContain('    selectedNote,\n    treeStore,\n  });');
    expect(dialogViewsSource).not.toContain('= useHistory({ selectedNote });');
    expect(browseSource).not.toContain('= useHistory({ selectedNote });');
    expect(count(browseSource, 'useHistory({')).toBe(0);
    expect(count(compositionSource, 'useHistory({')).toBe(0);

    /* RE-POINTED by `P4.collapse-2g`, not deleted and not softened. Two of these three names were read as ENTRIES
       of the setup return block and the third was the block's dead half. `2g` deleted that block, so each name is
       pinned where it actually lives now: the two the caller really uses are ONE top-level destructuring and are read
       in the markup; the third (`closeDialogHistory`, listed by the block but reached by no binding in this template
       - the dialog carries its own close handler) left with the block. It is pinned as a DECLARATION no caller file
       has and as one the feature still owns: dead code moved, nothing fixed (D18). */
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
    /* RE-POINTED by `P4.collapse-2f`, not deleted and not softened: the History dialog is still fed this
       composable's `historyDialogVisible`, but the markup that reads it left the view for
       src/components/BrowseOtherDialogs.vue, where the ONE prop that component is fed re-spells it
       `model.historyDialogVisible` (D25 shape B + the D-17 ruling). The two `@history` bindings above stay the
       view's - `handleHistory` is wiring, and D-17 hands no opener to a renderer. */
    expect(count(browseSource, '<HistoryDialog v-model="historyDialogVisible"')).toBe(0);
    /* RE-POINTED 2026-10-25 by Piece B, not deleted and not softened: the tag grew one attribute
       (`:historyTarget="model.historyTarget"`, the only name the folder side needs that was not already there) and
       prettier re-wrapped the whole tag at its 120-column width, so the opening line and the `v-model` are no longer
       on the same line. The binding is still there exactly once, on its own line, and it is still the one the
       component reads off its single `model` prop; what changed is where prettier put the line break. */
    expect(count(templateBlock(otherDialogsSource), '<HistoryDialog\n    v-model="model.historyDialogVisible"')).toBe(
      1,
    );
    expect(count(templateBlock(otherDialogsSource), ':historyTarget="model.historyTarget"')).toBe(1);
    expect(count(templateBlock(otherDialogsSource), 'v-model="model.historyDialogVisible"')).toBe(1);
    expect(count(browseSource, 'const closeDialogHistory = ')).toBe(0);
    expect(count(useHistorySource, 'const closeDialogHistory = ')).toBe(1);

    /* the dialog is still the feature's component; the component that RENDERS it is the one that imports it now
       (the same import-side effect `P4.collapse-2c` recorded for MenuList / SearchBar) */
    expect(browseSource).not.toContain("import HistoryDialog from '../features/history/HistoryDialog.vue';");
    expect(count(otherDialogsSource, "import HistoryDialog from '../features/history/HistoryDialog.vue';")).toBe(1);
    expect(browseSource).not.toContain('../components/HistoryDialog');
  });

  it('History is still reachable after a row click or a checkbox tick — one @history binding per layout', () => {
    expect(count(browseSource, '@history="handleHistory"')).toBe(2);
  });
});

/* ------------------------------------------------------------------ *
 * Piece B (2026-10-25) - the folder way into the SAME dialog: its guard, and the one name that says which way
 * opened. The ruling this piece inherited says the existing dialog is reused, it opens from the folder menu, one
 * folder per dialog, and nothing selected means nothing opens. The first two of those are this composable's half,
 * and they are what the tests below drive.
 * ------------------------------------------------------------------ */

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

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the folder route logged
     'selectedFolderNode = <node json>'; that line left with the strip. */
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

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the closed case answered
     ['Node History'] and the opened case TWO lines. Both console lines left `./useHistory.ts`. */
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
    // `QTree` holds exactly ONE selected key (decision D-9), so the folder route needs no `length > 1` arm and the
    // note route keeps its four conditions unchanged. The needle is the guard's own `if`, not prose about it (G50):
    // this file's header quotes the same rule in words, and words are not counted.
    expect(count(useHistorySource, 'if (folder === null) {')).toBe(1);
    expect(count(useHistorySource, 'treeStore.selectedNode')).toBe(1);
    expect(count(useHistorySource, 'const showFolderHistory = () => {')).toBe(1);
    expect(count(useHistorySource, 'const handleNodeHistory = () => {')).toBe(1);
    // The name is written where the dialog is opened - twice, once per route - and it is never read here.
    expect(count(useHistorySource, "historyTarget.value = 'note';")).toBe(1);
    expect(count(useHistorySource, "historyTarget.value = 'node';")).toBe(1);
    // ...the shipped order of the note route: RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip) --
    // the needle used to read "visibility write then the log"; the log left the file, so the write stands pinned
    // alone and the log spelling is pinned ABSENT (old truth kept in this line).
    expect(useHistorySource).toContain('historyDialogVisible.value = true;');
    expect(useHistorySource).not.toContain("console.log('selectedNote = '");
    // The folder route writes its name first, then opens, then logs - the order the file spells.
    expect(useHistorySource).toContain("historyTarget.value = 'node';\n    historyDialogVisible.value = true;");
  });

  it('the wiring: the menu thunk, the panel entry and the opener name exist once each, in the files that carry them (G54 shapes)', () => {
    /* RE-POINTED 2026-10-26, nothing softened. The folder opener used to reach this owner by one road only - the
       `Node` group's menu entry - and no markup bound its name. Now a second road exists: the small entry under the
       tree panel. Same owner, same guard, one more hop, so the counts move and the rule behind them does not: no
       renderer DECIDES anything here, every surface only emits, and `showFolderHistory` is still the single place
       that opens or opens nothing. */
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
    // the panel carries the entry itself - one button, labeled as the Notes panel's own entry is, one emit, one
    // declared event, once for both surfaces (`round` is gone with the label: it is Quasar's icon-only circle shape)
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B): this label is an ASK of `common.history.label` now, and prettier wrapped
       the tag one attribute per line. The flat spelling this needle used to count is pinned GONE at 0, the ask is pinned
       at 1, and the same button is pinned WHOLE (both below and in the ask 30 tests) so the claim "one button, still
       carrying the icon, the class and the click" is measured and not inherited. */
    expect(count(treePanelSource, 'flat dense size="xs" icon="history" label="History"'), 'the flat label').toBe(0);
    expect(count(treePanelSource, `:label="msg('common.history.label')"`), 'the label, asked').toBe(1);
    expect(count(treePanelSource, TREE_HISTORY_BUTTON), 'the panel button, pinned whole as it ships').toBe(1);
    expect(count(treePanelSource, 'icon="history"'), 'the panel icon button').toBe(1);
    expect(count(treePanelSource, '@click="handleNodeHistory"'), 'the panel click').toBe(1);
    expect(count(treePanelSource, "emit('node-history')"), 'the panel emit').toBe(1);
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22), nothing softened: `'node-history'],` no longer closed the
       panel's event list - the panel's own `Restore` button had added a fourth name after it - so the declaration is
       pinned as the whole line it is. RE-POINTED 2026-10-28 (ASK 30): that fourth name is OUT, the list is back to the
       three it was before item 22, and the whole-line spelling is still what pins it. */
    expect(
      count(treePanelSource, "  emits: ['update:selected', 'update:expanded', 'node-history'],"),
      'the panel declares the event',
    ).toBe(1);
    expect(
      count(treePanelSource, "'node-history']"),
      'the event name, now the LAST entry of the list - ask 30 took the name that used to follow it',
    ).toBe(1);
    /* RE-POINTED in the same act: the hover words are rows of `src/i18n/messages.ts` now, and this one is the REUSED
       `menu.node.history.tip` -- word for word the `Node` group's own menu tooltip, so the sentence left the panel as
       markup and survives in the dictionary. The old spelling is pinned at 0 and the ask at 1. */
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

/* ------------------------------------------------------------------ *
 * ASK 30 (2026-10-28) — the two panel `Restore` BUTTONS came out; the chain is pinned as GONE, hop by hop.
 * ------------------------------------------------------------------ */

describe('ask 30 (2026-10-28): the two panel Restore buttons are out - every hop pinned as gone (G54 shapes)', () => {
  /* The two buttons were added 2026-10-27 (docs/P5-PLAN.md item 22) and taken out 2026-10-28 on your word: "I want you
     to remove the 'Restore' buttons under the Tree Nodes panel and the Notes Panels, it does not bring anything, the
     menu entries are enough." RULING 30a (A) kept the row each button shared with its `History` button, so each panel's
     row under its table survives holding ONE button - and ASK 31, the same day, put each panel's show-deleted tick in
     that row beside its `History` button, so the row now holds a tick and one button. RULING 30b (B1) let the two openers leave
     `useBrowseComposition.ts`'s return bundle with the markup that bound them - that bundle is pinned there as "the
     whole of what the view's template binds and nothing else", and a name nothing binds does not belong in it. NOTHING
     ELSE of the chain left: the row half still hands both openers up, the two MENU thunks still call them, and
     `src/features/trash/useTrashPanel.ts` still owns them - those 1-counts are the point of this test, not the 0-counts.
     Every needle is a DECLARATION or a CALL shape with its own indent and punctuation (G50 / G54); every number is
     re-taken off this tree. What a restore looks like now - the `Node` group's and the `Note` group's `Restore` menu
     entries, dark over a deleted row by ask 29 - was read live by the OWNER and is not a claim of this file. */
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
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B): the same whole-button claim, re-spelled to the wrapped markup the panel
       ships now -- the ask 31 row and the `q-ml-xs` are still in it, the label is now `msg('common.history.label')` and
       every attribute sits on its own line because prettier would not keep the tag inside its print width. The flat
       spelling this pinned before is counted GONE, not dropped. */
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
    /* RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your word 1: "On the folder list I want the detailed info
       on tooltip and properties entry in the menu"): 2 -> 3, and the third is the who-and-when line this piece added to
       the hover text of every tree row (`folderChangedLine(scope.node.data)`). A `QTree` row has no column and no cell
       slot of its own, so a hover text is the only place a tree row can carry a detail - the same file's header writes
       that measurement down. Saying the tooltip count moved, and why, is the pin; dropping it would be the softening.
       The tick's, the History button's and this one are the three. */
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
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP B): the same claim in this panel's own attribute order, re-spelled to the
       wrapped markup prettier left it in, and the flat spelling pinned GONE at 0. */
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

/* ------------------------------------------------------------------ *
 * useHistoryPreview — the bar and the constants, pinned as data.
 * ------------------------------------------------------------------ */

describe('historyToolbar (the history preview’s bar, pinned as data)', () => {
  const toolbar = historyToolbar();
  const strings = toolbar.filter((entry) => typeof entry === 'string') as string[];
  const groups = toolbar.filter((entry) => typeof entry !== 'string') as { name: string; toolbar: string[] }[];

  it('6 entries, ONE separator, opening at export', () => {
    /* RE-POINTED 2026-11-06 (P8 row R8.1 follow-up, the owner's word on the browser reading: "The markdown panel in
       the history is not read-only, fix that."): 30 -> 6 entries and FIVE separators -> ONE. The old numbers stand
       exactly as written above and in the test titles beside this one - they were the true measurement of the bar that
       was shipped, and this project re-points beside an old number, never over it. What moved is the SHAPE: every
       entry that mutates content or can switch the editor into a live editing mode left this bar, because
       `setEditMode` (vditor 4.0.1, `node_modules/vditor/dist/index.js` line 9404) calls `enableToolbar(...
       Constants.EDIT_TOOLBARS)` on every mode switch - so a bar that OFFERS `edit-mode` or `both` is one click away
       from being an editor again. The bar is now Vditor's read-only half: `export, outline, code-theme,
       content-theme, help`. */
    expect(toolbar).toHaveLength(6);
    // measured on this bar, not carried from the note editor's bar (which still has six separators and is untouched)
    expect(strings.filter((entry) => entry === '|')).toHaveLength(1);
    expect(toolbar[0]).toBe('export');
  });

  it('the full list, in order', () => {
    /* RE-POINTED 2026-11-06 (same ruling as above): the 29-entry list this test pinned is replaced by the six below.
       The old list is copied out in full in the header of ./useHistoryPreview.ts and in the re-point comment above -
       it is not deleted from the record, only from the bar. */
    expect(strings).toEqual(['export', '|', 'outline', 'code-theme', 'content-theme', 'help']);
  });

  it('the shipped position of upload is GONE, and so is every name that could change the text', () => {
    /* RE-POINTED 2026-11-06: this test used to pin WHERE `upload` sat (`insert-after`, `|`, `upload`, `record`) and
       pinned it as shipped on purpose - the button had never had this app's upload options pointed at it. The position
       no longer exists: `upload` left the bar at the read-only cut. What is pinned now is the ABSENCE, counted by
       name, against the package's own list: `Constants.EDIT_TOOLBARS` (line 2659) plus the four mode/history entries
       `Vditor.prototype.disabled()` (line 15908) also greys, plus the three `more` items that switch or mirror modes.
       A name on this list appearing in the bar would mean the History preview can be edited again. */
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

  /* ASK 57 "(a)" (2026-11-05): `info` is dropped from this bar. ASK 56 "(a)" named only the two note-editor bars in
     `vditorConfig.ts`; this is the THIRD Vditor bar in the app (the history preview's own) and it was the last live
     click path to the `unpkg.com` logo Vditor bakes into its Info dialog. Asked before touching, as ASK 57. */
  it('there is NO group left in this bar (RE-POINTED 2026-11-06: it was ONE `more` group of eight), and `info` is still absent', () => {
    /* The eight items this test pinned - `both, code-theme, content-theme, export, outline, preview, devtools, help`
       - are now FLAT in the bar, four of them kept (`export, outline, code-theme, content-theme, help` is five) and
       three of them gone (`both`, `preview`, `devtools`, for the `setEditMode` reason named above). `info` stayed out
       for the ASK 57 reason, which is unchanged: no click path to the baked logo exists in this bar either. */
    expect(groups).toHaveLength(0);
    expect(strings).toContain('export');
    expect(strings).toContain('outline');
    expect(strings).toContain('code-theme');
    expect(strings).toContain('content-theme');
    expect(strings).toContain('help');
    expect(strings).not.toContain('info');
  });

  it('the read-only rule is ASSERTED where the content is written, not once at mount (2026-11-06)', () => {
    /* `Vditor.prototype.disabled()` is what makes the History preview a view: `contenteditable="false"` plus the
       disabled class on EDIT_TOOLBARS and `undo`, `redo`, `fullscreen`, `edit-mode` (measured in the package, lines
       named in ./useHistoryPreview.ts). It is called three times in that file - in `after()`, and again after BOTH
       content writes (`setPreviewContent`, `setVDitorHistoryContent`) - because `setValue` re-renders the editing DOM
       and an assumed-to-survive disable is the exact hole the owner's word closed. */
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

    // The note editor's bar opens with the two custom buttons (inline SVG + click handlers bound to the note
    // editor's save and to `showAttachmentDialog()`) around a plain `upload`, and carries SIX separators; the
    // history bar opens with `emoji`, puts `upload` between `insert-after` and `record`, and carries FIVE.
    // Unifying them would be a behaviour change (D18), so both are pinned as shipped and the difference is
    // recorded instead of smoothed over.
    expect((desktop[0] as { name: string }).name).toBe('save');
    expect(desktop[1]).toBe('upload');
    expect((desktop[2] as { name: string }).name).toBe('sponsor');
    // RE-POINTED 2026-12-19 (the transfer toolbar-button act): the bar now opens with THREE custom buttons --
    // `transfer-to-assistant` sits at `desktop[3]` and the first separator moved to `desktop[4]`. The history bar's
    // own shape below is UNMOVED.
    expect((desktop[3] as { name: string }).name).toBe('transfer-to-assistant');
    expect(desktop[4]).toBe('|');
    expect((desktop.filter((entry) => entry === '|') as string[]).length).toBe(6);
    expect(toolbar[0]).not.toBe(desktop[0]);

    // and no entry of the history bar carries a custom glyph or a click() handler that could reach the editor
    // (measured: `upload:` appears ONCE in this file, in the header that explains the button has no upload
    // options, so it is not a countable code needle — G36's family again)
    expect(count(historyPreviewSource, 'click:')).toBe(0);
    expect(count(historyPreviewSource, '<svg')).toBe(0);
    expect(historyPreviewSource).not.toContain('onShowAttachments');
  });

  it('the two placeholder strings and the container id are the shipped ones', () => {
    expect(HISTORY_CONTAINER_ID).toBe('vditorHistory');
    // RE-POINTED 2026-11-07 (`R8.3`, the history tranche): the two consts this row pinned are GONE. `# Loading` and
    // `# Empty` are rows of `src/i18n/messages.ts` (`history.preview.loading.copy`, `history.preview.empty.copy`) asked
    // at the moment the preview is built or written -- a const fixed at import time is a word a language press cannot
    // move. The English side is pinned below exactly as the consts answered it, in the locale this suite runs in
    // (`en`, the named default); the FRENCH side of both rows is pinned in `src/i18n/messages.test.ts`, where all 37
    // rows of this tranche are pinned in BOTH languages. `HISTORY_CONTAINER_ID` is not copy and did not move.
    expect(msg('history.preview.loading.copy')).toBe('# Loading');
    expect(msg('history.preview.empty.copy')).toBe('# Empty');
  });
});

/* ------------------------------------------------------------------ *
 * useHistoryPanel — the request, the two timers, the network-error pair.
 * ------------------------------------------------------------------ */

/* The preview is FAKED: every claim this file makes about the panel is about what the panel WRITES into it,
   never about what Vditor does with it. The cast is because `HistoryPreview` is the composable's INFERRED return
   type (the `ReturnType<typeof …>` idiom `useNoteRowSelection.ts` uses for `notesStore`): Vue's `ref()` runs its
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
    /* The second read is a different subject on a different address (`GET /notesVersionRestores/{noteId}`), and it is
       asked by the same `loadHistory` that asks the saved versions - asked in the same breath so the line the dialog
       prints is not stale by the time the table is. `void` because `loadHistory` has always answered nothing to its
       caller; the read that failed raises its own sentence through this panel's own network-error pair, which is the
       pair `./useRestoreRecord.ts` is handed rather than a copy of (D26 rule 2). The id is pinned off the recorded
       call, the same way the first read's id is pinned in the row above, and - as there - no axios is in this file. */
    const { loadHistory } = panelHarness([note('note-1')]);

    loadHistory();

    expect(requestedRestoreIds()).toEqual(['note-1']);
    // Two reads, one per address, and not one read asked twice.
    expect(requestedIds()).toHaveLength(1);
    expect(requestedRestoreIds()).toHaveLength(1);
  });

  /* 2026-10-31, item 26 ask 5 (your word `ok fix that`): THE REFUSAL, measured live before it was written -
   * `C:/msys64/tmp/p5_r194_historyOpeners.py` (readings `p5_r194_historyOpeners_readings.txt`) found ONE press of the
   * notes panel's `History` entry asking FOUR reads: `GET /api/notesHistory/{noteId}?page=0&size=50` TWICE and
   * `GET /api/notesVersionRestores/{noteId}?page=0&size=50` twice. The second of each pair is the pager echoing the
   * page the open just loaded (the count the answer names reaches the table, Quasar emits `update:pagination`,
   * `HistoryDialog.vue` binds it to `onHistoryPagination`). A press that names the page already on screen now asks
   * nothing - and this row pins that it is a REFUSAL and not a mute. */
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
    // D-13: the same click also IS the selection — one row, the row that was clicked. Identity is read through
    // `toRaw` (G48's reactive-proxy trap: `ref()` wraps the array, so `value[0]` is a Proxy of the row).
    expect(selectedHistoryEntry.value).toHaveLength(1);
    expect(toRaw(selectedHistoryEntry.value[0])).toBe(row);
  });

  it('the history table has FOUR columns since P8 R8.1: the date column, the Active one, the Restore one and the Diff one', () => {
    const { noteHistoryColumns } = panelHarness([note('note-1')]);
    const column = noteHistoryColumns.value[0]!;

    /* RE-POINTED 2026-11-06 (P8 row R8.1, docs/P8-PLAN.md sections 2, 10 and 11, the owner's ruling choosing the
       hand-rolled differ and the adjacent pair): 3 -> 4, and the FOURTH is the `diff` column - the second control this
       dialog has ever held. It is added LAST on purpose, so the three columns every pin below reads keep the index each
       pin names (0, 1, 2) and none of those pins moved. This title used to read "THREE columns since P5.2 pin 1", which
       was true at the stop that wrote it, exactly as the sentence above it records the "TWO columns" title before it.
       The column itself is pinned as data in ./useHistoryDiff.test.ts (its name, label, `field: 'id'`, centred align and
       the absence of `sortable`), together with the dialog's two new bindings; what lives here is the count and the three
       older columns. */

    /* RE-POINTED 2026-11-02 (P5.2 row 1 pin 1, ASK 1 ruled at the ~20:3x stop and ASK 2 ruled (a) at the ~20:4x one,
       docs/P5.2-PLAN.md sections 9 and 10, commit 2 of this pin): 2 -> 3. The row's own title used to read "TWO columns
       since row 8" and the reason it said that was true at the time it was written - the Restore column of 2026-10-30
       was the dialog's second one and the only cell in it that writes anything. The THIRD is the note half of the word
       the folder half has printed since ask 23 / ask 24 of 2026-10-28: ASK 1's ruling says a marked row is never
       called by a word that is not its own state, and this table was printing a saved state with no word at all
       (`grep -c active` answered 0 in ./useHistoryPanel.ts and 0 in ./HistoryDialog.vue at the opening stop). Nothing
       of the two older columns moved: the date column is still at index 0 with every pin below reading it there, and
       the Restore column keeps every pin it had - only its INDEX moved, from 1 to 2, which is named here rather than
       left for a reader to discover. */

    // RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 6 row 8, `P5.4`, your answer 6 of that row's seven opening
    // questions - "button is enough I think"): 1 -> 2. The shipped date column is UNTOUCHED at index 0 and every pin
    // below still reads it there; the new one is the Restore cell, and it is the only control in this dialog that ever
    // writes anything. Its rules are not decided here - they are in ./useVersionRestore.ts and pinned in
    // ./useVersionRestore.test.ts.
    expect(noteHistoryColumns.value).toHaveLength(4);
    // RE-POINTED 2026-10-29 (P5.10): `sortable` is GONE from this column, not renamed - the history table is
    // paginated by the server (`:rows-number` tells Quasar the rows it is handed are one page, so it sorts nothing
    // itself) and the backend's paging rule drops a caller's sort (`backend/.../web/Paging.java`). QTable's column
    // type leaves the key out, so the read is `undefined`.
    expect(column).toMatchObject({ name: 'createDate', label: 'Created At', align: 'left' });
    // RE-POINTED 2026-10-29 (P5.10), the same measurement as `src/features/browse/useBrowseModel.test.ts` makes for the
    // notes column: `toMatchObject` cannot pin an ABSENT key (`sortable: undefined` matches a row that has no such
    // property either way), so the absence is asserted on its own.
    expect(column.sortable).toBeUndefined();
    // the cell itself is rendered by the dialog's own `body-cell-createDate` slot (the dialog's DETAILED formatter -
    // D-29 deleted the short formatter this comment used to name), and the
    // field reads `createDate` — the pair that slot depends on. QTable types `field` as `string | ((row) => any)`
    // (both spellings are legal), so the call is made through the function half.
    expect((column.field as (row: NoteHistory) => string)(historyEntry('h-1', 'x'))).toBe('2026-10-18T10:00:00.000Z');

    /* THE NEW MIDDLE COLUMN (P5.2 pin 1, 2026-11-02), pinned the way the folder table's own `active` column is pinned
       below at this file's folder section: the `field` hands over the RAW flag and only the dialog's cell says the word.
       That is not a style choice here - the flag is what `./useVersionRestore.ts` already reads as the whole test of
       "marked" (its `note.active === false`, the rule of 2026-10-27), so the column carries the fact and the words come
       from ./historyActiveWords.ts, the one file that holds them for both halves of this dialog. */
    const activeColumn = noteHistoryColumns.value[1]!;

    expect(activeColumn).toMatchObject({ name: 'active', label: 'Active', align: 'left' });

    const activeRead = activeColumn.field as (row: NoteHistory) => unknown;

    expect(activeRead(historyEntry('h-1', 'x'))).toBe(true);
    expect(activeRead(historyEntry('h-1', 'x', { active: false }))).toBe(false);
    // the same measured reason the other two columns have it: this table is paged by the server, so nothing here sorts
    expect(activeColumn.sortable).toBeUndefined();

    // THE LAST COLUMN, pinned exactly as it was pinned at index 1: it names nothing of its own (`field: 'id'` is the key
    // `row-key` already uses), and it is not sortable for the same measured reason the date column is not - this table
    // is paginated by the server and `backend/.../web/Paging.java` drops a caller's sort.
    const restoreColumn = noteHistoryColumns.value[2]!;

    expect(restoreColumn).toMatchObject({ name: 'restore', label: 'Restore', align: 'center' });
    expect(restoreColumn.field).toBe('id');
    expect(restoreColumn.sortable).toBeUndefined();
  });
});

/* ------------------------------------------------------------------ *
 * D-13 — every click route of the history table ends with THAT row selected (single selection).
 *
 * The user's report (2026-10-19) was "the selection checkbox should be always enabled". What the code said was
 * different, and it was measured before it was changed: no state of this table renders a disabled control
 * (docs/P4-PLAN.md §F.6 probe, 10 cases + a needle control that does catch a `disable:true` QCheckbox —
 * `logs/p47_d13_probe.txt`), because `QTable.js:532` passes neither `disable` nor `readonly` to the box it
 * renders and `use-field.js:118` derives `editable` from those props alone. What the row route never did was
 * SELECT: `QTable.js:553-557` emits `rowClick` and touches no selection, and the shipped handler wrote the
 * preview only. So the fix is a selection write.
 *
 * RUNG (G46), said out loud: these tests prove the handlers WRITE the selection. "Writing it makes the tick
 * render" is a props -> rendered-DOM claim and stands on §F.6 (case B: `selected=[row]` -> 1
 * `q-checkbox__inner--truthy`, `aria-checked="true"`, `<tr class="selected cursor-pointer">`; case C: matched by
 * ROW KEY, not object identity). That a CLICK reaches these handlers is the browser check (owed).
 * ------------------------------------------------------------------ */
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

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): old truth kept -- the row
     route shipped TWO log lines ('onRowHistorySelect row = ...' and 'onRowHistorySelect = <row json>'); both
     left `./useHistoryTableRoutes.ts` with the strip (dated comment in the file). The selection itself is
     pinned by the rows beside this one. */
  it('the row route ships no log line now (old truth: it kept its two shipped log lines, and added no third)', () => {
    const { onRowHistorySelect } = panelHarness([note('note-1')]);
    const row = historyEntry('h-1', 'body');

    logs.length = 0;
    onRowHistorySelect(new Event('click'), row, 0);

    const selectionLogs = logs.filter((line) => line.includes('onRowHistorySelect'));
    expect(selectionLogs).toHaveLength(0);
  });

  it('the notes table’s opposite rule is NOT touched: an empty payload there is an un-tick (P4.5a / D-5)', () => {
    // D-13 re-selects because this selection is a picker; the notes table must keep its un-tick, which is what
    // `notesStore.test.ts` pins. Proof here is the weaker but honest one: the fix stayed inside the history
    // feature, so no other feature file names the new handler.
    // Needles are import-shaped, not bare words: this file's own comments quote the things the fix removed, and a
    // bare `notesStore` / `v-model:selected` needle counts the EXPLANATION instead of the code (the trap that bit
    // the first version of these pins — G36's family).
    expect(count(browseSource, 'onHistorySelected')).toBe(0);
    expect(count(compositionSource, 'onHistorySelected')).toBe(0);
    expect(count(dialogViewsSource, 'onHistorySelected')).toBe(0);
    expect(count(historyPanelSource, "from '../../stores/")).toBe(0);
  });
});

/* ------------------------------------------------------------------ *
 * D-18 (2026-10-22) -- the history date cell prints the timestamp to the SECOND, on ONE line, with no popup and no
 * hover attribute.
 *
 * What was asked (Stage 6's `P4.7` cell 2, asked per cell): the history table looks fine, but its date should read
 * up to the second, and for the HISTORY only. The first ruling came before any code of this step existed: mechanism
 * (1) Quasar's own popup, content (a) the value printed VERBATIM as the API sent it. That popup was built, the
 * repositioning remedy (right edge, 8 px) was built after it, and this step's own browser pass -- asked as numbered
 * items against the working tree with NOTHING committed -- rejected both: "the dialog is shrinking and growing very
 * quickly when the tooltip is selected it is annoying", then named exactly: "there is a scroll that is shown on the
 * right of the dialog nearly on the outside, really strange, it happens when the tooltip is shown", then "This is
 * worse actually, so we will have to revert back. It seems there is an overflow that is propagated on the list and it
 * affects the whole layout after, so the q-tooltip was fine". The plain hover attribute the two notes tables have
 * always used was then built and rejected by the same pass ("It does not work"), and the ruling that landed is the
 * one this file pins: print the value, no popup at all. Measured on the way, and it is why the popup was not worth
 * defending: a popup is `position: fixed` with a `max-content` width AND is teleported to a body-level portal (quasar
 * use-portal.js:118-127 -- the render-inside-the-dialog rule is menus only -- plus private.config/nodes.js:10-27),
 * the positioning engine's restoreScroll touches only the popup's own scroll offsets (engine/core.js:347-350) while
 * applyBoundary rewrites the popup's own inline caps on every measure pass and mirrors it to the roomier side
 * (engine/core.js:88-160, whose comments cite Quasar #16443 / #18533 / #18534 / #18536), and the dialog's own card is
 * already a scroll container (quasar.css:1719-1724, plus `max-height: calc(100dvh - 48px)` at 1731-1734). Text in the
 * cell resizes nothing outside the cell. What may honestly be printed was measured first too: the history endpoint
 * answers naive local timestamps with microsecond precision (`2025-04-01T23:29:46.085548`, no offset) while
 * `/attachments/list` answers UTC ones (a trailing Z, e.g. `2026-10-18T20:58:41.562758Z`), and the short formatter
 * this file used to keep (deleted since by candidate D-29, phase P5, rung P5.0b) threw the whole time
 * part away through a UTC round trip -- which is also how a naive value read through it lands on the PREVIOUS day on
 * a +0200 box (`2025-04-01T00:30:00.085548` shows `2025-03-31`). Reading the local parts out is the one spelling that
 * cannot shift the clock, so a row's DAY changing is part of this step, recorded and not discovered later.
 *
 * RUNG (G46), said out loud: these are SOURCE-TEXT pins. They prove the shipped cell is one real table cell, that
 * its visible text is the detailed formatter's output, that the cell carries no popup and no hover attribute, that
 * the raw field is not printed bare anywhere, that the short formatter D-18 left in place was DELETED by D-29's own
 * commit (P5.0b) and is therefore not what the cell prints at all, and that nothing outside this dialog gained
 * anything. That the one line FITS the column, reads as intended
 * and moves nothing else on screen is the browser check -- the same kind of check that rejected the two earlier
 * shapes, and the one this shape now has to pass.
 * ------------------------------------------------------------------ */
describe('D-18 (the history date cell): one line, date plus time to the second, no popup, no hover attribute', () => {
  it("the shipped slot is ONE real cell whose visible text is the detailed formatter's output", () => {
    // QTable puts a body-cell slot's OWN nodes straight into the row (quasar QTable.js:500-513), so this is the shape
    // that makes the slot's content a real table cell -- the shape candidate D-14 measured and left unfixed
    expect(count(historyDialogSource, '<template v-slot:body-cell-createDate="props">')).toBe(1);
    // RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 6 row 8): 1 -> 2, and the second one is the new Restore cell's
    // wrapper - the same shape this pin exists to hold (a body-cell slot's nodes land straight in the row, so each cell
    // needs a real `q-td`), not a change to what the DATE cell prints. The two cells are counted apart below.
    /* RE-POINTED 2026-11-02 (P5.2 row 1 pin 1 commit 2): 2 -> 3, and the third one is the new Active cell's wrapper -
       the same shape this pin exists to hold (a body-cell slot's nodes land straight in the row, so each cell needs a
       real `q-td`), not a change to what the DATE cell prints. The cells are counted apart below. The 2026-10-30
       re-point above left exactly as it was written. */
    /* RE-POINTED 2026-11-06 (P8 row R8.1): 3 -> 4, and the fourth is the new `body-cell-diff` cell's wrapper - the same
       shape this pin exists to hold (a body-cell slot's nodes land straight in the row, so each cell needs a real
       `q-td`), not a change to what any older cell prints. The cells are still counted apart below, and the older three
       counts below are unchanged. */
    expect(count(historyDialogSource, '<q-td>')).toBe(4);
    expect(count(historyDialogSource, '<template v-slot:body-cell-restore="props">')).toBe(1);
    expect(count(historyDialogSource, '<template v-slot:body-cell-active="props">')).toBe(1);
    // what the cell prints is the formatter's output, and it is the ONLY thing the cell prints
    expect(count(historyDialogSource, '{{ formatDetailDate(props.row.createDate) }}')).toBe(1);
    /* RE-POINTED 2026-10-30 (docs/P5-PLAN.md section 2 item 28, ruling 4b): 0 -> 1, and the ONE `<span` is NOT a date
       cell. It is the count beside the restore-record line - `<span v-if="restoreTotal > 1">`, shown only when more than
       one event exists - which sits ABOVE the table, outside every body-cell slot. What this pin exists to hold is
       unchanged and is pinned by the two needles around it: the date cell's visible text is the formatter's output and
       the ONLY thing that cell prints, with no wrapper span of its own inside the slot. The new span is pinned by its own
       spelling below so a later change to the count cannot hide behind this count. */
    expect(count(historyDialogSource, '<span')).toBe(1);
    expect(count(historyDialogSource, '<span v-if="restoreTotal > 1">')).toBe(1);
    // the two shapes this step built and its own browser pass rejected are absent as counts, not as explanations
    expect(count(historyDialogSource, '<q-tooltip')).toBe(0);
    expect(count(historyDialogSource, 'anchor=')).toBe(0);
    expect(count(historyDialogSource, ':title=')).toBe(0);
    // the raw field is never printed bare (microseconds in a table cell is not the ask), and the short form is no
    // longer what this cell shows - and since D-29 (2026-10-23, P5.0b) the short formatter does not exist in this file
    // at all
    expect(count(historyDialogSource, '{{ props.row.createDate }}')).toBe(0);
    expect(count(historyDialogSource, '{{ formatShortDate(props.row.createDate) }}')).toBe(0);
    /* D-29 (P5.0b, 2026-10-23): these two pins used to document the OPPOSITE - that the shipped short formatter was
       still declared and was still the file's only UTC-round-trip reader, deliberately left in place by the D-18 display
       change (D18: a display change does not delete a shipped function). Its OWN cleanup commit deleted it, so the two
       pins are RE-POINTED here rather than deleted, and the re-pointing is part of the same rung that deletes the
       function. The needle below is built from pieces because a test that spells the very reader it counts is gotcha
       G50 (the G36 family). */
    const utcReader = ['to', 'ISO', 'String'].join('');
    expect(count(historyDialogSource, 'const formatShortDate =')).toBe(0);
    /* RE-POINTED 2026-10-25 by Piece B, not deleted and not softened: the detailed formatter this pinned as DECLARED
       in the dialog is no longer declared there - it moved, body and comments unchanged, to ./formatHistoryDate.ts so
       the folder table's cell and the folder row's plain-text pane read the SAME file (a second copy inside this
       dialog would have turned the already-named "two date formatters disagree" finding of docs/P5-PLAN.md section 5
       into three). The 0 below is the move; the name still reaches the cell exactly once, through an import, and the
       body now lives in the file the last four counts below read. */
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
    /* RE-POINTED 2026-10-27 (docs/P5-PLAN.md item 22), same claim, new shape: the two notes tables became ONE table,
       `src/components/NotesPanel.vue`, so the two wrapped date cells, the three popups and the ONE hover attribute
       that belong to the notes table are pinned there - 2 / 3 / 1, measured - and neither layout gained a cell, a
       popup or a hover attribute from this (D25: nothing is pushed into the layouts, and this was asked as
       history-only). The desktop layout's ONE remaining `<q-tooltip` is its own Save button's, and the mobile layout
       has none; `formatShortDate` travelled with the table (4 reads in the panel, 0 in either layout), and the new
       formatter is the dialog's own - it reached no table, in either shape of this file.
       RE-POINTED A SECOND TIME THE SAME DAY (item 22's `Restore` button): the panel's popups went 3 -> 4 because the
       panel gained a BUTTON, and `MenuList.vue`'s rule that every entry carries a tooltip was carried to the panels -
       the fourth is the new button's own, `Bring back the note you deleted`, pinned by its text below. The date cells
       and their tooltips are untouched at 2 / 3 and the hover attribute is still the one it was; saying the tooltip
       count moved, and why, is the pin - dropping it would be the softening.
       RE-POINTED 2026-10-28 (ASK 30, the two panel `Restore` BUTTONS out): it came back 4 -> 3 for the same reason it
       went up - the button's own tooltip is gone, and the tick's, the History button's and the date cell's are the
       three left. The date cells, their tooltips and the hover attribute never moved through any of it. Saying the
       number came back, and why, is the pin. */
    expect(count(notesPanelSource, '<q-td>')).toBe(2);
    expect(count(notesPanelSource, '<q-tooltip')).toBe(3);
    expect(count(notesPanelSource, ':title="props.row.createDate"')).toBe(1);
    expect(count(notesPanelSource, 'formatShortDate')).toBe(4);
    expect(count(desktopLayoutSource, '<q-td>')).toBe(0);
    expect(count(mobileLayoutSource, '<q-td>')).toBe(0);
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of '<q-tooltip' in `DesktopLayout.vue` (1) is OUT. Its
       only match is line 163, inside the HTML comment that wraps the commented-out Save block at
       `DesktopLayout.vue:152-166` -- dead text, not rendered markup -- so the assertion counted a comment. The live
       side of the claim is pinned by the two lines beside it: `count(desktopLayoutSource, '<q-td>')` answering 0 and
       `count(mobileLayoutSource, '<q-tooltip')` answering 0, and by the three tooltips `NotesPanel.vue` really renders.
       The commented-out block stands untouched (D18: moved, not cleaned); 0 behavior changed. */
    expect(count(mobileLayoutSource, '<q-tooltip')).toBe(0);
    expect(count(desktopLayoutSource, ':title="props.row.createDate"')).toBe(0);
    expect(count(mobileLayoutSource, ':title="props.row.createDate"')).toBe(0);
    expect(count(desktopLayoutSource, 'formatShortDate')).toBe(0);
    expect(count(mobileLayoutSource, 'formatShortDate')).toBe(0);
    expect(count(desktopLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(mobileLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(notesPanelSource, 'formatDetailDate')).toBe(0);
    expect(count(historyPanelSource, 'formatDetailDate')).toBe(0);
    /* RE-POINTED 2026-10-25 (Piece B), same claim, new shape: the formatter is EXPORTED from ./formatHistoryDate.ts
       now (it has to be, two files read it), and the history panel - which owns no markup and prints no date - still
       reads nothing of it, and neither notes table reads it either. What the move added to this feature is one file
       and the folder body's two reads of it, counted in the last describe of this file. */
    expect(count(historyDateSource, 'export const formatDetailDate =')).toBe(1);
  });
});

/* ------------------------------------------------------------------ *
 * The move, as source text.
 * ------------------------------------------------------------------ */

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
    /* The claims here are IMPORT-shaped on purpose. `useHistoryPanel.ts`'s header quotes the call it replaced
       (`axios.get('/api/notesHistory/…')`), so a bare `axios.` needle would match the explanation of the removal
       instead of the code — G36's family, the same trap that fired twice in `P4.3`. What is provable from text is
       that nothing imports axios or the client; what the request actually is, is composed in `client.test.ts`. */
    // RE-POINTED at P4.9 Stage 8 (cluster 6), NOT deleted: `useHistoryPanel.ts` now reads the selection once into
    // `const row` and returns early when there is none, because under noUncheckedIndexedAccess `selectedNote.value[0]`
    // is `Note | undefined`. The claim this assertion carries - the request is a `NoteService.notesHistory(...)` call
    // whose next line is `.then(` at the same indentation - is unchanged; only the argument's spelling moved.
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

    // the shipped dialog-text literal kept its prefix (text, not a request: G27/G44). RE-POINTED 2026-10-25 by
    // Piece B, which added a SECOND of the same kind: the two history panels each own one network-error pair, so
    // the two `/api` strings left in this feature are the two dialog texts - one note, one folder - and the
    // client.test.ts sweep counts them by name (`src/api/client.test.ts`, the dialog-text literal list).
    expect(historyPanelSource).toContain("const url = '/api/notesHistory/' + row.id;");
    // RE-POINTED 2026-11-07 (`R8.3` GROUP D's leftover, the owner's "Yes all of it"): both panels build this dialog text
    // from TWO dictionary rows now, so the needle is the composition each panel writes on one line, and the spelled
    // sentence is pinned as gone from code (it survives only in each panel's own committed comment, which `messages.test.ts`
    // counts). The two `const url = ...` rows above are UNCHANGED and `client.test.ts` still names both files by path.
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
    // (The two panels are NOT counted here for `/api`: each header quotes the request it replaced or the address it
    // uses, so a bare `/api` needle reads that prose too - G50. The honest pins are the two `const url = ...;` lines
    // above, one per panel, and `src/api/client.test.ts`, which counts both by file name.)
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

/* ------------------------------------------------------------------ *
 * Piece B (2026-10-25) - the FOLDER panel: its rows, its five columns, its own guard, its own failure copy, and
 * the plain-text pane the ruling answered for a folder (option (1): the table gains the folder's own columns and
 * the right pane prints the picked row's stored values as text - no preview editor is built or mounted here).
 *
 * RUNG (G46), said out loud: the request is the stubbed `NodeService.listNodeHistory` above, so what is proved here
 * is which id the panel asks for, what it writes when an answer arrives, what it writes when one fails, and what the
 * plain-text pane shows for a picked row. That the table renders five columns on screen and that a click ticks a row
 * are the browser's half, as they are for the note table.
 * ------------------------------------------------------------------ */

describe("useFolderHistoryPanel (the dialog's folder half): its rows, its guard and its plain-text pane", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  /* The panel reaches no store (its deps are a folder ref and one name lookup), so this harness hands it the two
     things it asks for. The name lookup is the tree's index read through its owner, spelled the way
     `FolderHistoryPane.vue` spells it: an identifier in, the name that tree holds out, and the identifier back when
     the tree does not hold it. */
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

  /* 2026-10-31, item 26 ask 5 (your word `ok fix that`): the same refusal on this table. Measured live in the same
   * probe run - ONE press of the tree panel's `History` entry on the folder `test` asked
   * `GET /api/notenodesHistory/467e81f7-…?page=0&size=50` TWICE, byte-identical. The folder panel clears its page state
   * inside `loadFolderHistory`, which is why the refusal reads `tablePage.page` in the PAGER handler and is not pushed
   * into the load: every other route into `loadFolderHistory` still re-asks. */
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
    // RE-POINTED 2026-11-06 (P8 row R8.1 SHAPE FIX, the owner's word "Do 1" on the measured reading, ledger block
    // `p6_r776`): the dialog's two halves swapped 1/12 -- the table half is `col-4` (384 px measured in the owner's
    // 1152 px dialog) and the preview half is `col-8` (768 px), because the reading answered a 337 px `q-table` inside
    // a 288 px `col-3` with the `Diff` cell clipped by 31 px. The folder pane's own two `col-6` above are untouched.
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

/* ------------------------------------------------------------------ *
 * 2026-10-25 - the dialog's own detailed date formatter, moved out of the dialog into ./formatHistoryDate.ts so the
 * note cell, the folder table's cell and the folder row's plain-text pane read ONE formatter. The move changed no
 * printed value; the pins below are the shipped D-18 pins re-pointed at the file the body now lives in, plus the
 * one line the move did change - the parameter type - proved as "the same output for the same input".
 * ------------------------------------------------------------------ */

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
    // The shipped behaviour is `new Date(null)` - the epoch, printed on this machine's clock, which is why the
    // expected value here is read off the epoch rather than hard-coded to one box's offset. Decision D18 and the
    // ruling in docs/P5-PLAN.md section 3 both keep it; inventing a guard would be a behaviour change riding inside
    // a display change, and candidate 5 of docs/P5-PLAN.md section 5 (this formatter versus src/utils/dateUtils.ts
    // on an empty value) stays open and unfixed by this move.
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

/* ------------------------------------------------------------------ *
 * P5.2 row 1, pin 1 (2026-11-02): THE NOTE HALF OF THE HISTORY DIALOG SAYS THE WORD THE FOLDER HALF ALREADY SAYS,
 * AND IT SAYS WHICH MOMENT THAT WORD SPEAKS ABOUT.
 *
 * The ruling behind these rows is ASK 1's, recorded in docs/P5.2-PLAN.md section 9: a marked row is a whole row that
 * says it is marked, and it is never called by a word that is not its own state. The folder half of this dialog has said
 * that since ask 23 / ask 24 of 2026-10-28 (the `Live` / `Deleted` column and the pane's which-moment line). The note
 * half has never said it at all, and that was MEASURED at the opening stop rather than remembered: `grep -c active`
 * answers 0 in ./useHistoryPanel.ts and 0 in ./HistoryDialog.vue - and there is no `HistoryPane.vue` in this feature at
 * all - while the flag travels in the type at src/models/NodeHistory.ts:10 and is already load-bearing in
 * ./useVersionRestore.ts:118-131, which treats `note.active === false` as the whole test of "marked" for its write.
 * One file already refused to write a marked row while another printed nothing about it: that is the asymmetry pin 1
 * closes, and ASK 2's split (docs/P5.2-PLAN.md section 10) puts it in MY rung.
 *
 * THE RUNG, said out loud (G46): the rows below prove the WORDS as data, the COLUMN as data, the LINE the panel
 * computes as data, and the markup as counts of the one file that renders it. What the cell and the line LOOK like on
 * screen - which of the two header spellings a browser obeys, whether the third column fits the dialog's narrow half -
 * is reading C of the four the plan hands to the owner (docs/P5.2-PLAN.md section 10) and is claimed by no row here.
 * ------------------------------------------------------------------ */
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
    // passes of 2026-10-22 rejected the popup family for THIS dialog (D-18, docs/P4-LOG.md sec 4) and this line follows
    // the rule they left behind
    expect(count(historyDialogSource, '{{ selectedHistoryActiveLine }}')).toBe(1);
    expect(count(historyDialogSource, 'selectedHistoryActiveLine')).toBe(3); // destructure + return + the line
    expect(count(historyDialogSource, 'text-caption')).toBe(2); // the 2026-10-30 record line, then this one
    expect(count(historyDialogSource, '<q-tooltip')).toBe(0);

    // the words and the line come FROM the panel and the one words file: the dialog decides nothing of its own and holds
    // no copy of either
    expect(count(historyPanelSource, 'noteHistoryActiveLine')).toBe(2); // import + the computed's body
    expect(count(historyDialogSource, 'noteHistoryActiveLine')).toBe(0);
    expect(count(historyDialogSource, "import { noteHistoryActiveWords } from './historyActiveWords';")).toBe(1);
  });
});

describe("P8 R8.1 read-only History preview, read in the owner's own browser tab (2026-11-06): the rule stays, the fade goes", () => {
  /* The reading that produced this rung was taken through the remote door the owner named (2026-11-06,
     `ws://127.0.0.1:9224/session`, one read-only `script.evaluate` of the first tab, nothing clicked, navigated,
     typed or printed). What it measured on the open History panel: `pre.vditor-reset` 846 x 2,738 px carrying
     `contenteditable="false"`, computed `opacity: 0.3` and `cursor: not-allowed`. */

  it('the read-only rule lives in the composable and nowhere in the dialog: definition + 3 re-asserts + the return', () => {
    expect(count(historyPreviewSource, 'applyHistoryPreviewReadOnly')).toBe(5);
    expect(count(historyDialogSource, 'applyHistoryPreviewReadOnly')).toBe(0);
    // the dialog never calls Vditor's `disabled()` itself, so there is no fourth, unordered call site
    expect(count(historyDialogSource, 'disabled()')).toBe(0);
  });

  /* MEASURED 2026-11-06, and this is why no rung here counts `src/style.css`: every read of that file FROM A TEST
     answers an EMPTY STRING. Measured on this harness (vitest 5.1.0, `environment: 'node'`, `vitest.config.ts` carries
     no `css` option, so Vitest's default `css: false` stubs CSS modules): `../../style.css?raw` length 0, `?inline` 0,
     the plain `import` 0, `?url` "", `import.meta.glob('../../style.css', { query: '?raw', import: 'default' })` 0 --
     while `?raw` on TS/Vue still works (`./useHistoryPreview?raw` answers 10,795 chars). `node:fs` is not a way in
     either: this project has no `@types/node` (the note at the `?raw` imports above says so, and `node_modules/@types/`
     holds no `node`). Prettier adds a third trap: it rewrites the selectors' attribute quotes to single quotes
     (`pre.vditor-reset[contenteditable='false']`), so a double-quoted count was wrong twice over. WHAT THE STYLESHEET
     CLAIMS -- opacity 1, cursor auto over vditor's 0.3 fade -- IS PROVEN WHERE IT WAS MEASURED: in the owner's own tab
     through the door, not by a text count here. */

  it('the cancel is scoped to the container this composable mounts the History Vditor into, and the read-only attribute is never cleared', () => {
    // `#vditorHistory` in `src/style.css` is `HISTORY_CONTAINER_ID` (`useHistoryPreview.ts`:34, used at :142) -- the
    // scope pin that IS readable from source: the rule and the mount name the same one element, and it is the History
    // instance only, so the two NOTE editors keep vditor's own disabled look.
    expect(HISTORY_CONTAINER_ID).toBe('vditorHistory');
    expect(count(historyPreviewSource, 'new Vditor(HISTORY_CONTAINER_ID')).toBe(1);
    // the read-only attribute itself is NOT undone: the rule READS [contenteditable=false] to find the faded node, it
    // never clears it (`Vditor.prototype.disabled()`, index.js:15908, stays the thing that makes the panel read-only
    // -- `enable()` is called nowhere in this feature)
    expect(count(folderPaneSource, 'enable()')).toBe(0);
    expect(count(historyPreviewSource, '.enable(')).toBe(0);
  });
});
