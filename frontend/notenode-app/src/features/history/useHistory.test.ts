import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ref, toRaw } from 'vue';

import { useHistory } from './useHistory';
import {
  HISTORY_CONTAINER_ID,
  HISTORY_EMPTY_VALUE,
  HISTORY_INITIAL_VALUE,
  historyToolbar,
  type HistoryPreview,
} from './useHistoryPreview';
import { useHistoryPanel } from './useHistoryPanel';
import { formatDetailDate } from './formatHistoryDate';
import { desktopToolbar } from '../editor/vditorConfig';
import type { Note } from '../../models/Note';
import type { NoteHistory } from '../../models/NodeHistory';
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
// Added by `D-18` (docs/P4-LOG.md sec 4, 2026-10-22): the history date is asked as HISTORY-only, and the way to prove
// "only" is to count the two notes tables' own wrapped date cells, their own popups and their own hover attributes
// and show they are the SAME numbers they had before this step. They are read here for those counts and nothing else.
import desktopLayoutSource from '../../components/DesktopLayout.vue?raw';
import mobileLayoutSource from '../../components/MobileLayout.vue?raw';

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

vi.mock('../../api/endpoints/noteService', () => ({ NoteService: noteServiceMock }));

/** Two fixtures the mock answers with, chosen by the test that runs (reset after each read). */
let historyAnswer: NoteHistory[] = [];
let historyFailure: Error | null = null;

noteServiceMock.notesHistory.mockImplementation((noteId: string | null) => {
  if (historyFailure) {
    const error = historyFailure;
    historyFailure = null;

    return Promise.reject(error);
  }

  // `NoteService.notesHistory` is the module this stands in for, and its contract is the unwrapped array
  // (`res.data || []`), so the fake answers the same shape, not an envelope.
  const answer = historyAnswer.map((entry) => ({ ...entry, noteId: String(noteId) }));
  historyAnswer = [];

  return Promise.resolve(answer);
});

/** The ids the feature actually asked for — "one request for the selected row" is read off the calls. */
const requestedIds = () => noteServiceMock.notesHistory.mock.calls.map((call) => call[0]);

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

const note = (id: string, overrides: Partial<Note> = {}): Note => ({
  id,
  title: `Note ${id}`,
  content: `body of ${id}`,
  parentNotenodeId: 'root-1',
  createDate: '2026-10-18T00:00:00.000Z',
  active: true,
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

/** Every `console` line the moved handlers kept (a move keeps its logs) goes here instead of the harness console. */
let logs: string[];
let logSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logs = [];
  historyAnswer = twoEntries();
  historyFailure = null;
  noteServiceMock.notesHistory.mockClear();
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
      });

      showHistory();

      expect(historyDialogVisible.value, String(empty)).toBe(false);
      expect(logs, String(empty)).toEqual([]);
    }
  });

  it('two rows selected opens NOTHING — one note per history dialog, exactly as shipped', () => {
    const { historyDialogVisible, showHistory } = useHistory({ selectedNote: ref([note('n-1'), note('n-2')]) });

    showHistory();

    expect(historyDialogVisible.value).toBe(false);
    expect(logs).toEqual([]);
  });

  it('exactly one row opens it, in the shipped order: the visibility write first, then the log', () => {
    const { historyDialogVisible, showHistory } = useHistory({ selectedNote: ref([note('n-1')]) });

    showHistory();

    expect(historyDialogVisible.value).toBe(true);
    expect(logs).toEqual(['selectedNote = ' + JSON.stringify(note('n-1'))]);
  });

  it('closeDialogHistory closes it', () => {
    const { historyDialogVisible, showHistory, closeDialogHistory } = useHistory({ selectedNote: ref([note('n-1')]) });

    showHistory();
    closeDialogHistory();

    expect(historyDialogVisible.value).toBe(false);
  });

  it('handleHistory is the layouts’ @history emit: it logs History, then defers to the same guard', () => {
    const closed = useHistory({ selectedNote: ref([]) });
    closed.handleHistory();
    expect(closed.historyDialogVisible.value).toBe(false);
    expect(logs).toEqual(['History']);

    logs = [];
    const opened = useHistory({ selectedNote: ref([note('n-1')]) });
    opened.handleHistory();
    expect(opened.historyDialogVisible.value).toBe(true);
    expect(logs[0]).toBe('History');
    expect(logs).toHaveLength(2);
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
    expect(dialogViewsSource).toContain('= useHistory({ selectedNote });');
    expect(browseSource).not.toContain('= useHistory({ selectedNote });');

    /* RE-POINTED by `P4.collapse-2g`, not deleted and not softened. Two of these three names were read as ENTRIES
       of the setup return block and the third was the block's dead half. `2g` deleted that block, so each name is
       pinned where it actually lives now: the two the caller really uses are ONE top-level destructuring and are read
       in the markup; the third (`closeDialogHistory`, listed by the block but reached by no binding in this template
       - the dialog carries its own close handler) left with the block. It is pinned as a DECLARATION no caller file
       has and as one the feature still owns: dead code moved, nothing fixed (D18). */
    expect(
      count(dialogViewsSource, 'const { historyDialogVisible, handleHistory } = useHistory({ selectedNote });'),
    ).toBe(1);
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
    expect(count(templateBlock(otherDialogsSource), '<HistoryDialog v-model="model.historyDialogVisible"')).toBe(1);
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
 * useHistoryPreview — the bar and the constants, pinned as data.
 * ------------------------------------------------------------------ */

describe('historyToolbar (the history preview’s bar, pinned as data)', () => {
  const toolbar = historyToolbar();
  const strings = toolbar.filter((entry) => typeof entry === 'string') as string[];
  const groups = toolbar.filter((entry) => typeof entry !== 'string') as { name: string; toolbar: string[] }[];

  it('30 entries, FIVE separators, opening at emoji', () => {
    expect(toolbar).toHaveLength(30);
    // measured on this bar, not carried over from the note editor's bar (which has six): the history bar has 5
    expect(strings.filter((entry) => entry === '|')).toHaveLength(5);
    expect(toolbar[0]).toBe('emoji');
  });

  it('the full list, in order', () => {
    expect(strings).toEqual([
      'emoji',
      'headings',
      'bold',
      'italic',
      'strike',
      'link',
      '|',
      'list',
      'ordered-list',
      'check',
      'outdent',
      'indent',
      '|',
      'quote',
      'line',
      'code',
      'inline-code',
      'insert-before',
      'insert-after',
      '|',
      'upload',
      'record',
      'table',
      '|',
      'undo',
      'redo',
      '|',
      'fullscreen',
      'edit-mode',
    ]);
  });

  it('upload sits between insert-after and record (the shipped position)', () => {
    // `strings` still carries the '|' separators, so `upload` sits one slot after the separator that closes the
    // quote/line/code/inline-code/insert-before/insert-after group
    const at = strings.indexOf('upload');

    expect(strings[at - 2]).toBe('insert-after');
    expect(strings[at - 1]).toBe('|');
    expect(strings[at + 1]).toBe('record');
  });

  it('one “more” group with its nine items', () => {
    expect(groups).toHaveLength(1);
    expect(groups[0]!.name).toBe('more');
    expect(groups[0]!.toolbar).toEqual([
      'both',
      'code-theme',
      'content-theme',
      'export',
      'outline',
      'preview',
      'devtools',
      'info',
      'help',
    ]);
  });

  it('it is NOT desktopToolbar() with its two custom buttons removed — the two bars are different shapes', () => {
    const desktop = desktopToolbar({ onSave: vi.fn(), onShowAttachments: vi.fn() });

    // The note editor's bar opens with the two custom buttons (inline SVG + click handlers bound to the note
    // editor's save and to `showAttachmentDialog()`) around a plain `upload`, and carries SIX separators; the
    // history bar opens with `emoji`, puts `upload` between `insert-after` and `record`, and carries FIVE.
    // Unifying them would be a behaviour change (D18), so both are pinned as shipped and the difference is
    // recorded instead of smoothed over.
    expect((desktop[0] as { name: string }).name).toBe('save');
    expect(desktop[1]).toBe('upload');
    expect((desktop[2] as { name: string }).name).toBe('sponsor');
    expect(desktop[3]).toBe('|');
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
    expect(HISTORY_INITIAL_VALUE).toBe('# Loading');
    expect(HISTORY_EMPTY_VALUE).toBe('# Empty');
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

  it('the history table’s column is the one shipped column, pinned as data', () => {
    const { noteHistoryColumns } = panelHarness([note('note-1')]);
    const column = noteHistoryColumns.value[0]!;

    expect(noteHistoryColumns.value).toHaveLength(1);
    expect(column).toMatchObject({ name: 'createDate', label: 'Created At', align: 'left', sortable: true });
    // the cell itself is rendered by the dialog's own `body-cell-createDate` slot (the dialog's DETAILED formatter -
    // D-29 deleted the short formatter this comment used to name), and the
    // field reads `createDate` — the pair that slot depends on. QTable types `field` as `string | ((row) => any)`
    // (both spellings are legal), so the call is made through the function half.
    expect((column.field as (row: NoteHistory) => string)(historyEntry('h-1', 'x'))).toBe('2026-10-18T10:00:00.000Z');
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

  it('the row route keeps its two shipped log lines and adds no third one', () => {
    const { onRowHistorySelect } = panelHarness([note('note-1')]);
    const row = historyEntry('h-1', 'body');

    logs.length = 0;
    onRowHistorySelect(new Event('click'), row, 0);

    const selectionLogs = logs.filter((line) => line.includes('onRowHistorySelect'));
    expect(selectionLogs).toHaveLength(2);
    expect(selectionLogs[1]).toBe('onRowHistorySelect = ' + JSON.stringify(row));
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
    expect(count(historyDialogSource, '<q-td>')).toBe(1);
    // what the cell prints is the formatter's output, and it is the ONLY thing the cell prints
    expect(count(historyDialogSource, '{{ formatDetailDate(props.row.createDate) }}')).toBe(1);
    expect(count(historyDialogSource, '<span')).toBe(0);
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
    /* RE-POINTED 2026-10-25 (Piece B), not deleted and not softened: the detailed formatter this pinned as DECLARED
       in the dialog is no longer declared there - it moved, body and every printed value unchanged, to
       ./formatHistoryDate.ts, so that the folder-history table and the folder row's plain-text pane can read the SAME
       file instead of a second copy (a copy would have turned the already-named "two date formatters disagree" finding
       of docs/P5-PLAN.md section 5 into three). The 0 below is the move; the name still reaches the cell exactly once,
       through an import, and the body now lives in the file the four counts at the end of this test read. */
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

  it('history-only: the panel, the dialog host and the two notes tables gained nothing from this', () => {
    // the panel owns no markup at all, so it could not have gained a cell, a popup or a hover attribute
    expect(count(historyPanelSource, '<q-')).toBe(0);
    // BrowseOtherDialogs.vue is the ONE component that renders this dialog -- it renders the tag, not the cell
    expect(count(otherDialogsSource, '<q-tooltip')).toBe(0);
    expect(count(otherDialogsSource, '<q-td>')).toBe(0);
    expect(count(otherDialogsSource, ':title=')).toBe(0);
    // the two notes tables keep the two wrapped date cells, the three / two popups and the ONE hover attribute each
    // they already had (D25: nothing is pushed into the layouts, and this was asked as history-only), and the new
    // formatter is the dialog's own - it is not exported and it reached neither table
    expect(count(desktopLayoutSource, '<q-td>')).toBe(2);
    expect(count(mobileLayoutSource, '<q-td>')).toBe(2);
    expect(count(desktopLayoutSource, '<q-tooltip')).toBe(3);
    expect(count(mobileLayoutSource, '<q-tooltip')).toBe(2);
    expect(count(desktopLayoutSource, ':title="props.row.createDate"')).toBe(1);
    expect(count(mobileLayoutSource, ':title="props.row.createDate"')).toBe(1);
    expect(count(desktopLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(mobileLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(historyPanelSource, 'formatDetailDate')).toBe(0);
    /* RE-POINTED 2026-10-25 (Piece B), same claim, new shape: the formatter is EXPORTED from ./formatHistoryDate.ts
       now (it has to be, the dialog reads it as an import), and the history panel - which owns no markup and prints no
       date - still reads nothing of it, and neither notes table reads it either. */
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
    expect(historyPanelSource).toContain('NoteService.notesHistory(row.id)\n      .then(');
    expect(historyPanelSource).toContain("import { NoteService } from '../../api/endpoints/noteService';");

    for (const source of [useHistorySource, historyPanelSource, historyPreviewSource, historyDialogSource]) {
      expect(source).not.toContain(AXIOS_IMPORT_TEXT);
      expect(source).not.toContain(CLIENT_IMPORT_TEXT);
    }

    // the shipped dialog-text literal kept its prefix (text, not a request: G27/G44), and it is the ONLY /api
    // string left anywhere in the history feature
    expect(historyPanelSource).toContain("const url = '/api/notesHistory/' + row.id;");
    expect(historyPanelSource).toContain("'URL was = ' + url + ' error = ' + error");
    expect(count(useHistorySource, '/api/')).toBe(0);
    expect(count(historyPreviewSource, '/api/')).toBe(0);
    expect(count(historyDialogSource, '/api/')).toBe(0);
    expect(count(historyDateSource, '/api/')).toBe(0);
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
    for (const source of [
      useHistorySource,
      historyPanelSource,
      historyPreviewSource,
      historyDialogSource,
      // 2026-10-25 (Piece B): the moved formatter is a "new history file" too, as much as the four named above.
      historyDateSource,
    ]) {
      expect(source).not.toContain(EXPLICIT_ANY_TEXT);
    }
  });

  it('the two timers are the shipped delays (100 mount, 300 newest entry) and there is no third one', () => {
    expect(count(historyPanelSource, '}, 100);')).toBe(1);
    expect(count(historyPanelSource, '}, 300);')).toBe(1);
    expect(count(historyPanelSource, 'setTimeout(')).toBe(2);
  });
});

/* ------------------------------------------------------------------ *
 * 2026-10-25 (Piece B) - the dialog's own detailed date formatter, moved out of the dialog into
 * ./formatHistoryDate.ts so that one file holds one formatter. The move changed no printed value; the pins below are
 * the shipped D-18 pins re-pointed at the file the body now lives in, plus the one line the move did change - the
 * parameter type - proved as "the same output for the same input".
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

  it('it is ONE formatter, exported once, and the one cell that reads it reads it from this file', () => {
    expect(count(historyDateSource, 'export const formatDetailDate =')).toBe(1);
    expect(count(historyDateSource, 'getHours')).toBe(1);
    expect(count(historyDateSource, 'getMinutes')).toBe(1);
    expect(count(historyDateSource, 'getSeconds')).toBe(1);
    // the dialog's cell imports it from here, and no file keeps a copy of its own
    expect(count(historyDialogSource, "import { formatDetailDate } from './formatHistoryDate';")).toBe(1);
    expect(count(historyDialogSource, 'const formatDetailDate =')).toBe(0);
    // the two notes tables and the shared util gained nothing from this move (the D-18 history-only rule)
    expect(count(desktopLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(mobileLayoutSource, 'formatDetailDate')).toBe(0);
    expect(count(dateUtilsSource, 'formatDetailDate')).toBe(0);
  });
});
