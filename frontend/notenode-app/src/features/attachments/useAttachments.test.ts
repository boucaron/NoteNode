import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { watch } from 'vue';

import { useAttachments } from './useAttachments';
import { TABLE_PAGE_SIZE } from '../../api/paging';
import { UNSORTED, type Page } from '../../models/Page';
import type { NoteAttachment } from '../../models/NoteAttachment';
// Vite `?raw` imports (the `src/api/client.test.ts` pattern, no `node:fs` — this project has no @types/node):
// `P4.7` moved the whole attachment half out of `Browse.vue`, and a move like that is invisible to typecheck,
// lint, build, format:check and the backend capture pair alike. The SOURCE TEXT is the evidence, plus the
// decisions below, which are driven through the real composable.
import attachmentsSource from './useAttachments?raw';
import attachmentDialogSource from './AttachmentDialog.vue?raw';
// THE CENSUS: every pinned line count this tree asserts reads the one table at `test/census.ts`.
import { EXPECTED_LINES } from '../../../test/census';
import browseSource from '../../views/BrowseView.vue?raw'; // P4 collapse (D24): the view is BrowseView.vue now
/* P4.collapse-2h (docs/P4-PLAN.md sec E.1): the `useAttachments` CALL and its eight-name destructuring left the view
   with the rest of its setup body - the call is in src/features/browse/useBrowseDialogViews.ts now and the one
   `showAttachments` thunk that points at it is in src/features/browse/useBrowseComposition.ts. RE-POINTED, never
   dropped, never softened; the view keeps its 0-pins, now joined by the composition's. */
import compositionSource from '../browse/useBrowseComposition?raw';
import dialogViewsSource from '../browse/useBrowseDialogViews?raw';
// Re-pointed by P4.collapse-2f (docs/P4-PLAN.md sec E.1, decision D-17): the AttachmentDialog markup left
// BrowseView.vue for src/components/BrowseOtherDialogs.vue, the one component that imports and renders it now. Its
// counts are taken on that file's `<template>` slice - its header NAMES the openers the moved markup does not bind,
// which is exactly gotcha G50.
import otherDialogsSource from '../../components/BrowseOtherDialogs.vue?raw';

/*
 * P4.7 — why this file exists, and on which rung each claim stands (gotcha **G46**).
 *
 * `docs/P4-PLAN.md` §E.1's `P4.7` row moved `attachments` / `selectedAttachment` / `attachmentsColumns` /
 * `attachmentDialogVisible` and the four handlers (`showAttachmentDialog`, `closeDialogAttachment`,
 * `onRowAttachmentClick`, `insertDialogAttachment`) out of `Browse.vue` into this folder, and cleared the app's
 * LAST explicit `any` on the way (decision **D9**: the PR that owns the code clears its own `any`, and this one
 * flipped `@typescript-eslint/no-explicit-any` from `warn` to `error`).
 *
 * Rung 1 (driven): the decisions the handlers make — load-then-clear-then-open, in that order; a failed list
 * that opens NO dialog; the fixed error copy; image link vs plain link; and the shipped quirk that Insert reads
 * the SELECTION ref rather than the payload the dialog passed. `AttachmentService` is mocked, so no axios enters
 * a test outside `src/api` (gotcha **G36**), and the URI itself is composed in `src/api/client.test.ts`.
 * Rung 2 (data): the three columns, pinned from the composable's own array.
 * Rung 3 (source text): the shape of the move, counted with `split` (gotcha **G48**).
 * What no rung here reaches: what the dialog renders, what a row click marks on screen, and what an Insert
 * actually lands in the editor — that is the `P4.7` browser check, owed before this step is committed.
 */

/* ------------------------------------------------------------------ *
 * The request, stubbed (never axios — see the header).
 * ------------------------------------------------------------------ */

const attachmentServiceMock = vi.hoisted(() => ({ listAttachments: vi.fn() }));

vi.mock('../../api/endpoints/attachmentService', () => ({ AttachmentService: attachmentServiceMock }));

/* ------------------------------------------------------------------ *
 * Fixtures + harness.
 * ------------------------------------------------------------------ */

/* Built from pieces (gotcha **G36**): the Stage-6 axios gate greps `src` for the axios import, and an assertion
   that spelled the literal out would match its own test file. The `: any` needle is built the same way, and its
   ONE occurrence in `useAttachments.ts` is the header that explains the removal — pinned as such below. */
const AXIOS_IMPORT_TEXT = 'import axios from ' + "'axios';";
const CLIENT_IMPORT_TEXT = ['..', "/api/client'"].join('');
const EXPLICIT_ANY_TEXT = [': ', 'any'].join('');
const OLD_ANY_CATCH_TEXT = ['catch (error', EXPLICIT_ANY_TEXT, ')'].join('');

/** G48: `?raw` text is counted with `split`, never with `new RegExp` — a literal carrying `$` `(` `)` matches
 *  nothing and every count then reads 0. */
const count = (source: string, needle: string) => source.split(needle).length - 1;

/** A file's `<template> ... </template>` block only: a binding count is markup, not the prose a `2f` header writes
 *  about the markup it moved (G50). Same helper `BrowseChrome.test.ts` and `BrowseDialogs.test.ts` use. */
const templateBlock = (source: string) => source.slice(source.indexOf('<template>'), source.indexOf('</template>'));

const attachment = (overrides: Partial<NoteAttachment> = {}): NoteAttachment => ({
  sha256Signature: 'sig-1',
  filename: 'CC3D_Toolpath.png',
  sizeBytes: 626503,
  mimeType: 'image/png',
  createdAt: '2026-10-18T20:58:41.000Z',
  isDeleted: false,
  ...overrides,
});

const pdf = attachment({ sha256Signature: 'sig-2', filename: 'manual.pdf', mimeType: 'application/pdf' });

/** P5.10 (2026-10-29): the stubbed list read answers a PAGE now - the eleven keys `src/models/Page.ts` writes out from
 *  the live reading of 2026-10-29 - and `last: true` / `totalPages: 1` is what keeps "asks once" meaning one call: the
 *  feature's page walk stops at the answer's own word. */
function pageOf(rows: NoteAttachment[], pageNumber = 0, pageSize = TABLE_PAGE_SIZE): Page<NoteAttachment> {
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

let logs: string[];
let logSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logs = [];
  attachmentServiceMock.listAttachments.mockReset();
  attachmentServiceMock.listAttachments.mockResolvedValue(pageOf([attachment(), pdf]));
  logSpy = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args.map((arg) => String(arg)).join(' '));
  });
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
  errorSpy.mockRestore();
});

const harness = (noteId: string | null = null) => {
  const showNetworkError = vi.fn();
  const insertValue = vi.fn();
  /* P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the note the dialog is opened FOR, handed as the thunk
   * `useAttachments` takes. The default `null` - no note open - is what every row written before this piece describes,
   * and it is kept as the default so not one of those rows had to be rewritten to stay true. A row that wants a note
   * open passes its identifier. */
  const attachments = useAttachments({ showNetworkError, insertValue, attachmentNoteId: () => noteId });

  return { ...attachments, showNetworkError, insertValue };
};

/** Records the ORDER of the three writes `showAttachmentDialog` performs, by watching the feature's own refs.
 *  `flush: 'sync'` so a write is recorded the instant it happens, not on the next scheduler tick. */
const orderRecorder = (h: ReturnType<typeof harness>) => {
  const order: string[] = [];

  watch(h.attachments, () => order.push('list'), { flush: 'sync', deep: true });
  watch(h.selectedAttachment, () => order.push('pick-cleared'), { flush: 'sync', deep: true });
  watch(h.attachmentDialogVisible, () => order.push('opened'), { flush: 'sync' });

  return order;
};

/* ------------------------------------------------------------------ *
 * showAttachmentDialog — the load, the order, the failure.
 * ------------------------------------------------------------------ */

describe('showAttachmentDialog (the one request this feature makes)', () => {
  it('asks AttachmentService once and stores what it answers', async () => {
    const h = harness();

    await h.showAttachmentDialog();

    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledTimes(1);
    /* RE-POINTED 2026-10-30 (P5.11, docs/P5-PLAN.md section 6 row 7): the read gained a THIRD argument and this harness
     * opens with no note, so the third argument is an explicit `null` - the whole list, exactly the list this row always
     * pinned. The arity is spelled out rather than left out because "what did it ask for when it asked for everything"
     * is the question row 7 turns on. */
    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledWith(0, TABLE_PAGE_SIZE, null);
    expect(h.attachments.value).toEqual([attachment(), pdf]);
    // P5.10: the count of the whole list travels with the page, because the table's pager is drawn from it.
    expect(h.attachmentsTotal.value).toBe(2);
    /* `rowsNumber` JOINS THE OBJECT 21 Nov 2026 at `ASK 255` answered "A" (F49): Quasar 2.35.5 reads the pager's total
     * from `pagination.rowsNumber` and not from a `rowsNumber` prop, so a table served by `useServerPage` without this
     * field drew its total from the page length instead of the count above it. The line that stood here --
     * `toEqual({ page: 1, rowsPerPage: TABLE_PAGE_SIZE })` -- is quoted rather than dropped, and the count it sits
     * beside on the line above is the number this field now carries. `docs/PUBLISH-PLAN.md` sec 58 holds the
     * measurement; `src/features/table/useServerPage.test.ts` pins the helper itself. */
    expect(h.attachmentsPagination.value).toEqual({ page: 1, rowsPerPage: TABLE_PAGE_SIZE, rowsNumber: 2 });
  });

  it('writes in the shipped order: list first, previous pick cleared, dialog opened last', async () => {
    const h = harness();
    const order = orderRecorder(h);

    await h.showAttachmentDialog();

    expect(order).toEqual(['list', 'pick-cleared', 'opened']);
    expect(h.attachmentDialogVisible.value).toBe(true);
    expect(h.selectedAttachment.value).toEqual([]);
  });

  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): old truth kept -- this row
     pinned `logs[0] === 'showAttachmentDialog'`, the shipped console line. The strip removed that debug line from
     `./useAttachments.ts` (dated comment in the file names the act); the pin reads the absence now, and the dialog
     opening itself stays pinned by the visible-state lines beside it. */
  it('logs nothing about itself any more (old truth: it logged its own name first)', async () => {
    const h = harness();

    await h.showAttachmentDialog();

    expect(logs).toEqual([]);
  });

  it('a FAILED list opens NO dialog and raises the network-error dialog with the fixed copy', async () => {
    attachmentServiceMock.listAttachments.mockRejectedValueOnce(new Error('boom'));
    const h = harness();

    await h.showAttachmentDialog();

    expect(h.attachmentDialogVisible.value).toBe(false);
    expect(h.showNetworkError).toHaveBeenCalledTimes(1);
    expect(h.showNetworkError).toHaveBeenCalledWith('Failed to load attachments');
  });

  it('...a failed list also leaves the OLD list in place, and writes no selection', async () => {
    const h = harness();
    h.attachments.value = [attachment({ filename: 'old.png' })];
    h.selectedAttachment.value = [attachment({ filename: 'old.png' })];
    attachmentServiceMock.listAttachments.mockRejectedValueOnce(new Error('boom'));

    await h.showAttachmentDialog();

    expect(h.attachments.value).toEqual([attachment({ filename: 'old.png' })]);
    expect(h.selectedAttachment.value).toHaveLength(1);
  });

  it('the failure path logs the error it caught (the shipped console line)', async () => {
    attachmentServiceMock.listAttachments.mockRejectedValueOnce(new Error('boom'));
    const h = harness();

    await h.showAttachmentDialog();

    expect(errorSpy).toHaveBeenCalledWith('Error loading attachments:', new Error('boom'));
  });

  it('closeDialogAttachment closes it', () => {
    const h = harness();

    h.attachmentDialogVisible.value = true;
    h.closeDialogAttachment();

    expect(h.attachmentDialogVisible.value).toBe(false);
  });
});

/* ------------------------------------------------------------------ *
 * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4) — WHICH attachments the table is showing:
 * the note on screen's, or every attachment this application holds. Your words: "No change, i would say we will had a
 * filter for the attachments used in the given note, and the user can search all his attachments too" — one address,
 * an optional filter, and (4b (a)) the unfiltered list exactly as it was, no filename search box anywhere.
 * ------------------------------------------------------------------ */

describe('the attachments scope (a note open, no note open, and the switch between the two lists)', () => {
  it('a note open opens the dialog on THAT note: the read names the note identifier', async () => {
    const h = harness('note-1');

    await h.showAttachmentDialog();

    expect(h.attachmentsScope.value).toBe('note');
    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledWith(0, TABLE_PAGE_SIZE, 'note-1');
  });

  it('no note open opens it on the whole list, exactly as it always did, and the scope says there is nothing to switch', async () => {
    const h = harness();

    await h.showAttachmentDialog();

    expect(h.attachmentsScope.value).toBe('none');
    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledWith(0, TABLE_PAGE_SIZE, null);
  });

  it('the switch is ONE more read, on page nought, with no note filter', async () => {
    const h = harness('note-1');

    await h.showAttachmentDialog();
    attachmentServiceMock.listAttachments.mockClear();

    await h.onAttachmentScopeToggle();

    expect(h.attachmentsScope.value).toBe('all');
    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledTimes(1);
    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledWith(0, TABLE_PAGE_SIZE, null);
  });

  it('switching back asks the filtered read again - the switch is a choice, not a one-way door', async () => {
    const h = harness('note-1');

    await h.showAttachmentDialog();
    await h.onAttachmentScopeToggle();
    await h.onAttachmentScopeToggle();

    expect(h.attachmentsScope.value).toBe('note');
    expect(attachmentServiceMock.listAttachments).toHaveBeenLastCalledWith(0, TABLE_PAGE_SIZE, 'note-1');
    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledTimes(3);
  });

  it('a page of the list the user is looking at keeps the scope: the second page of THIS note still names this note', async () => {
    const h = harness('note-1');

    await h.showAttachmentDialog();
    // Quasar counts its pages from 1 and this application counts them from 0 - `useServerPage.requestedPage` is the one
    // conversion, so a payload naming page 2 asks the backend for page 1. The scope is what this row is about: the note
    // filter survives the page change.
    await h.onAttachmentPagination({ page: 2 });

    expect(attachmentServiceMock.listAttachments).toHaveBeenLastCalledWith(1, TABLE_PAGE_SIZE, 'note-1');
  });

  /* 2026-10-31, item 26 ask 5 (your word `a`, THE FIX): what this row pins is the REFUSAL. Measured live twice -
   * `C:/msys64/tmp/p5_r176_census.py` counted TWO byte-identical `GET /api/attachments/list?page=0&size=50&noteId=…`
   * for ONE press of the editor's `List Attachments` entry, and `C:/msys64/tmp/p5_r183_stack_probe.py` named the second
   * one as THIS route, reached from Quasar's `update:pagination` (the dialog shows the count the answer names as
   * `:rows-number`, Quasar answers a pagination change by emitting it, the dialog re-emits it as `pagination`). The
   * echo names the page the load that just happened answered, so it is now refused. */
  it('the pager naming the page already on screen asks NOTHING - the echo of the load that just happened is refused', async () => {
    const h = harness('note-1');

    await h.showAttachmentDialog();
    // so the count below is this step's alone, not the open's
    attachmentServiceMock.listAttachments.mockClear();

    // Quasar page 1 is backend page 0 - the page `showAttachmentDialog` has just loaded and put on screen.
    await h.onAttachmentPagination({ page: 1 });

    expect(
      attachmentServiceMock.listAttachments,
      'no second, byte-identical read of the same page',
    ).not.toHaveBeenCalled();
    expect(h.attachments.value, 'the list the first load put on screen stands').toEqual([attachment(), pdf]);
    expect(h.showNetworkError).not.toHaveBeenCalled();

    // THE GUARD REFUSES A PAGE, IT DOES NOT MUTE THE PAGER: the page not on screen is still asked…
    await h.onAttachmentPagination({ page: 2 });
    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledTimes(1);
    expect(attachmentServiceMock.listAttachments).toHaveBeenLastCalledWith(1, TABLE_PAGE_SIZE, 'note-1');
    // …and the page left behind is askable again, because it is no longer the page on screen.
    await h.onAttachmentPagination({ page: 1 });
    expect(attachmentServiceMock.listAttachments).toHaveBeenCalledTimes(2);
    expect(attachmentServiceMock.listAttachments).toHaveBeenLastCalledWith(0, TABLE_PAGE_SIZE, 'note-1');
  });

  it('with no note open the switch asks NOTHING - no request, no scope change, no dialog copy', async () => {
    const h = harness();

    await h.showAttachmentDialog();
    attachmentServiceMock.listAttachments.mockClear();

    await h.onAttachmentScopeToggle();

    expect(attachmentServiceMock.listAttachments).not.toHaveBeenCalled();
    expect(h.attachmentsScope.value).toBe('none');
    expect(h.showNetworkError).not.toHaveBeenCalled();
  });

  it(
    'a switch that cannot be answered raises the SAME copy the dialog already uses, keeps the choice the user made, ' +
      'and leaves the old list on screen',
    async () => {
      const h = harness('note-1');

      await h.showAttachmentDialog();
      attachmentServiceMock.listAttachments.mockRejectedValueOnce(new Error('boom'));

      await h.onAttachmentScopeToggle();

      expect(h.attachmentsScope.value, 'the choice stands even when the answer did not arrive').toBe('all');
      expect(h.attachments.value, 'the table keeps what it was showing').toEqual([attachment(), pdf]);
      expect(h.showNetworkError).toHaveBeenCalledTimes(1);
      expect(h.showNetworkError).toHaveBeenCalledWith('Failed to load attachments');
    },
  );

  /* THE ONE THING A HARNESS WITH A CONSTANT NOTE CANNOT PROVE, so this row does not use the harness: the note the dialog
   * was opened for is FIXED at the opening, and a note the user clicks into while the dialog is open does not silently
   * re-filter the table they are reading. The thunk below changes its answer between the two reads on purpose. */
  it('the note the dialog was opened for is fixed at the opening, not re-read on every page', async () => {
    let noteOnScreen = 'note-1';
    const attachments = useAttachments({
      showNetworkError: vi.fn(),
      insertValue: vi.fn(),
      attachmentNoteId: () => noteOnScreen,
    });

    await attachments.showAttachmentDialog();
    noteOnScreen = 'note-2';
    /* RE-POINTED 2026-10-31 (item 26 ask 5, your word `a`): this row used to press Quasar page 1 - backend page 0 -
     * which IS the page the open has just loaded, and that press now answers NOTHING (`onAttachmentPagination` refuses a
     * page the table already holds; the row above pins the refusal). A press that is refused proves nothing about the
     * note the press would have named, so it moved to page 2: the ask is real, and the note it names is still the one
     * the dialog was opened for, not the one now on screen. */
    await attachments.onAttachmentPagination({ page: 2 });

    expect(attachmentServiceMock.listAttachments).toHaveBeenLastCalledWith(1, TABLE_PAGE_SIZE, 'note-1');
  });

  it('the two names the dialog is fed are the owner’s own, and the dialog declares no scope of its own (D26 rule 2)', () => {
    expect(attachmentsSource).toContain('attachmentsScope,\n    onAttachmentScopeToggle,');
    // the dialog READS the scope and EMITS a request to change it - it never decides one
    expect(attachmentDialogSource).toContain('const scope = computed(() => props.attachmentsScope);');
    expect(attachmentDialogSource).toContain("emit('scope-toggle');");
    expect(attachmentDialogSource).toContain('v-if="scope !== \'none\'"');
    // RE-POINTED 2026-11-07 (`R8.3`, the owner's word "The dialogs are not done, do it"): the button's two WORDS moved
    // into the dictionary (`dialog.attachments.scopeAll.label` / `.scopeNote.label`), which pushed the attribute past
    // prettier's 120-column rule -- it is now THREE lines (`:label="`, the expression, the closing quote), so the
    // expression is pinned whole and the split is pinned beside it. The ternary, the `v-if` and the emit are unchanged,
    // which is the claim this row is about: the dialog still READS the scope and never decides one.
    expect(attachmentDialogSource).toContain(':label="\n');
    expect(attachmentDialogSource).toContain(
      `scope === 'note' ? msg('dialog.attachments.scopeAll.label') : msg('dialog.attachments.scopeNote.label')`,
    );
  });
});

/* ------------------------------------------------------------------ *
 * insertDialogAttachment — image vs link, and the shipped quirk.
 * ------------------------------------------------------------------ */

describe('insertDialogAttachment (the dialog’s Insert button, writing through useMarkdownEditor’s insertValue)', () => {
  it('an IMAGE becomes a Markdown image link, with render = true', () => {
    const h = harness();
    h.selectedAttachment.value = [attachment()];

    h.insertDialogAttachment([attachment()]);

    expect(h.insertValue).toHaveBeenCalledTimes(1);
    expect(h.insertValue).toHaveBeenCalledWith('![CC3D_Toolpath.png](/api/attachments/download/sig-1)', true);
  });

  it('a NON-image becomes a plain Markdown link, with render = false', () => {
    const h = harness();
    h.selectedAttachment.value = [pdf];

    h.insertDialogAttachment([pdf]);

    expect(h.insertValue).toHaveBeenCalledTimes(1);
    expect(h.insertValue).toHaveBeenCalledWith('[manual.pdf](/api/attachments/download/sig-2)', false);
  });

  it('image vs link is decided on mimeType alone (no extension, no size)', () => {
    const h = harness();
    h.selectedAttachment.value = [attachment({ filename: 'diagram.pdf', mimeType: 'image/svg+xml' })];

    h.insertDialogAttachment([]);

    expect(h.insertValue).toHaveBeenCalledWith('![diagram.pdf](/api/attachments/download/sig-1)', true);
  });

  it('a missing mimeType is not an image (the shipped `response.mimeType &&` short-circuit)', () => {
    const h = harness();
    h.selectedAttachment.value = [attachment({ mimeType: '' })];

    h.insertDialogAttachment([]);

    expect(h.insertValue).toHaveBeenCalledWith('[CC3D_Toolpath.png](/api/attachments/download/sig-1)', false);
  });

  it('the shipped QUIRK: the loop reads the SELECTION ref, not the payload the dialog passed', () => {
    const h = harness();
    h.selectedAttachment.value = [attachment({ sha256Signature: 'from-selection', filename: 'selection.png' })];

    // a payload that disagrees with the selection is simply ignored — pinned as shipped, not fixed (docs/P4-PLAN
    // .md §C: P4 is behaviour-preserving; the same rule that pinned `confirmNewNote`'s open dialog in P4.5)
    h.insertDialogAttachment([pdf]);

    expect(h.insertValue).toHaveBeenCalledTimes(1);
    expect(h.insertValue).toHaveBeenCalledWith('![selection.png](/api/attachments/download/from-selection)', true);
  });

  it('an empty selection inserts NOTHING (the loop never runs, no error, no dialog)', () => {
    const h = harness();
    h.selectedAttachment.value = [];

    h.insertDialogAttachment([attachment(), pdf]);

    expect(h.insertValue).not.toHaveBeenCalled();
    expect(h.showNetworkError).not.toHaveBeenCalled();
  });

  it('several selected rows are inserted in selection order, one insertValue call each', () => {
    const h = harness();
    h.selectedAttachment.value = [attachment(), pdf];

    h.insertDialogAttachment(h.selectedAttachment.value);

    expect(h.insertValue.mock.calls.map((call) => call[1])).toEqual([true, false]);
    expect(h.insertValue.mock.calls.map((call) => call[0])).toEqual([
      '![CC3D_Toolpath.png](/api/attachments/download/sig-1)',
      '[manual.pdf](/api/attachments/download/sig-2)',
    ]);
  });

  it('the download path in the inserted Markdown keeps the proxy prefix: it is text a browser will later request', () => {
    const h = harness();
    h.selectedAttachment.value = [attachment()];

    h.insertDialogAttachment(h.selectedAttachment.value);

    // G44: the Vite proxy prefix belongs to the text the browser sends later, not to a path this module asks
    // axios to build — which is why this feature imports no client at all (pinned in the source block below).
    expect(h.insertValue.mock.calls[0]![0]).toContain('/' + 'api/attachments/download/');
  });
});

/* ------------------------------------------------------------------ *
 * onRowAttachmentClick + the columns.
 * ------------------------------------------------------------------ */

describe('onRowAttachmentClick and the three columns (pinned as data)', () => {
  /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, console strip): old truth kept -- the click logged
     'onRowAttachmentClick = <row json>'. The log left the file; the no-select / no-insert half stands. */
  it('a row click selects nothing and inserts nothing by itself (old truth: it also logged the row)', () => {
    const h = harness();

    h.onRowAttachmentClick(new Event('click'), attachment(), 0);

    expect(logs).toEqual([]);
    expect(h.insertValue).not.toHaveBeenCalled();
    expect(h.selectedAttachment.value).toEqual([]);
  });

  it('THREE columns, in the shipped order, left-aligned, and NONE sortable any more (P5.10)', () => {
    const h = harness();

    expect(h.attachmentsColumns.value.map((column) => column.name)).toEqual(['filename', 'mimeType', 'createDate']);
    /* RE-POINTED 2026-11-07 (`R8.3` GROUP D -- the owner's word "Run the group D"), the CLAIM unchanged and the SOURCE of
       the words moved: these three headers are asked from `src/i18n/messages.ts` now, and the array became a `computed`
       rather than a `ref` so a language press can rebuild them at all (the measured reason `./useHistoryPanel.ts` and
       `./useFolderHistoryPanel.ts` already give: a header built once at creation time is a header no press can move).
       `Created At` is NOT a new row -- it is `history.table.createdDate.label`, the row the two history tables already
       ask, because 'Created At' is one word and one row wherever a table prints it. This assertion still reads ENGLISH
       for a measured reason: the suite runs in the locale the application names as its default (`en`), and the FRENCH
       side of all three rows is pinned in `src/i18n/messages.test.ts`, not here. */
    expect(h.attachmentsColumns.value.map((column) => column.label)).toEqual(['Filename', 'Type', 'Created At']);
    // RE-POINTED 2026-10-29 (P5.10): the three `sortable: true` are gone, not renamed. A server-driven table hands
    // Quasar a `rows-number`, which is what stops Quasar sorting those rows itself, and the backend's own paging rule
    // drops a caller's sort (`backend/.../web/Paging.java`). QTable's column type leaves the key out, so the read is
    // `undefined` for all three.
    expect(h.attachmentsColumns.value.map((column) => column.sortable)).toEqual([undefined, undefined, undefined]);
    expect(h.attachmentsColumns.value.map((column) => column.align)).toEqual(['left', 'left', 'left']);
  });

  it('the sha256Signature column is in the source and NOT in the rendered columns (as shipped)', () => {
    const h = harness();

    expect(h.attachmentsColumns.value.map((column) => column.name)).not.toContain('sha256Signature');
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of `name: 'sha256Signature'` (1) is OUT. Its only match
       is inside the block comment at `useAttachments.ts:83-89` -- commented-out code that renders nothing -- so the
       assertion tested text, not behavior. The behavior half stands on the line above it:
       `h.attachmentsColumns.value.map((column) => column.name)` does NOT contain 'sha256Signature' while the array
       itself is driven and read. The two counts that followed -- the block comment's own opening delimiter and its own
       closing delimiter, one match each -- are OUT for the same reason: they count punctuation the comment needs, which
       carries 0 runtime meaning. The commented-out column stands untouched in the source file; 0 behavior changed. */
    // it lives inside a block comment — one `/* {` and one `}, */` in the whole file, with the shipped column
    // between them — which is why the DATA has three entries while the TEXT names four
    expect(attachmentsSource).toContain("name: 'sha256Signature',\n          label: 'SHA256',");
    expect(attachmentsSource).toContain('field: (row: NoteAttachment) => row.sha256Signature,\n          align');
  });

  it('the createDate column reads createdAt (the field name the backend answer really carries)', () => {
    const h = harness();
    const createDateColumn = h.attachmentsColumns.value.find((column) => column.name === 'createDate')!;

    expect((createDateColumn.field as (row: NoteAttachment) => string)(attachment())).toBe('2026-10-18T20:58:41.000Z');
  });
});

/* ------------------------------------------------------------------ *
 * The move, as source text.
 * ------------------------------------------------------------------ */

describe('the move, as source text (G48: counted with split, never new RegExp)', () => {
  it('GROUP D of `R8.3` moved here (2026-11-07): this file ASKS the dictionary 6 times and spells NONE of the words it used to', () => {
    /* A count over source text (G48: `split`, never a constructed RegExp), the proof `src/i18n/messages.test.ts` uses for
       every other move of this row. `msg('` is the ask: THREE table headers plus the ONE sentence the file's THREE
       failure paths speak, each asked at the place that shows it. TWO claims this file did NOT carry before this act --
       named as a gap closed and not as a re-point, because grep at this stop found no source-text pin of
       `ref<QTableColumn[]>`, of `label: 'Filename'`, or of `showNetworkError('Failed to load attachments')` anywhere in
       it; the assertions reading `toHaveBeenCalledWith('Failed to load attachments')` (two of them, one per failure
       path) and the one reading `toEqual(['Filename', 'Type', 'Created At'])` are VALUE assertions, and they answer
       GREEN because the suite runs in `en`. */
    expect(count(attachmentsSource, "msg('")).toBe(6);
    expect(count(attachmentsSource, "import { msg } from '../../i18n/messages';")).toBe(1);
    // The three headers and the failure sentence, counted GONE as source text.
    for (const old of [
      "label: 'Filename'",
      "label: 'Type'",
      "label: 'Created At'",
      "showNetworkError('Failed to load attachments')",
    ]) {
      expect(count(attachmentsSource, old), old).toBe(0);
    }
    /* ONE needle is deliberately CODE-SHAPED and not the bare sentence, the way `useHistoryPanel.ts`'s 'This folder has no
       saved state to read.' is handled in `src/i18n/messages.test.ts`: the sentence `Failed to load attachments` still
       stands TWICE in this file, both times inside committed comments -- once quoted in single quotes in the comment above
       `loadAttachments` naming the fixed copy the dialog gets, once inside backticks in the comment above the first
       failure path recording how the shipped two statements collapsed into the `P4.5` one-call idiom -- and committed text
       is not rewritten here. Counting the CALL shape is what proves the code no longer spells it, and the count of TWO
       below is the comment side of the same claim. */
    /* 2026-12-18 (review row 6, the prose-pin sweep): the count of the bare sentence 'Failed to load attachments' (2)
       is OUT. Both matches sit in committed comments of `useAttachments.ts` (`:114` and `:132`), so the number measured
       wording. The code-side claim is pinned by the loop above this line, which counts the CALL shape
       `showNetworkError('Failed to load attachments')` at 0, and the copy itself is pinned as a dictionary row
       (`attachment.load.failed.copy`) in `src/i18n/messages.test.ts`. The comments stand untouched; 0 behavior
       changed. */
    // The `ref` -> `computed` of the column list, counted both ways: the old shape answers 0 in this file (the
    // `not.toContain('const attachmentsColumns = ref(')` pin in the move row above belongs to the OTHER files this
    // feature travelled through, and it is untouched by this act).
    expect(count(attachmentsSource, 'const attachmentsColumns = ref<')).toBe(0);
    expect(count(attachmentsSource, 'const attachmentsColumns = computed<QTableColumn[]>(() => [')).toBe(1);
  });

  it('the app’s last explicit `any` is gone from the code — the one spelling left is the one explaining it (D9)', () => {
    // RE-POINTED 2026-10-29 (P5.10): 1 -> 2, because the page a user changes is a second load, and a load that fails
    // needs the same copy. The explicit-`any` claim below is untouched: neither catch carries one.
    // RE-POINTED AGAIN 2026-10-30 (P5.11): 2 -> 3. The third is the dialog's own scope switch failing its re-read - the
    // same copy, the same shape, a third load this feature can fail on. Neither of the three carries an `any`.
    expect(count(attachmentsSource, '} catch (error) {')).toBe(3);
    // `catch (error: any)` still appears in this file — exactly once, and it is the header comment that records
    // the removal (G36: an acceptance assertion must not be defeated by the text written to explain itself). The
    // code half is the line above; the gate half is `npm run lint` answering 0 errors / 0 warnings with the rule
    // at `error`.
    expect(count(attachmentsSource, OLD_ANY_CATCH_TEXT)).toBe(1);
    expect(attachmentsSource.indexOf(OLD_ANY_CATCH_TEXT)).toBeLessThan(attachmentsSource.indexOf('export interface'));
  });

  it('the feature imports no axios and no client: the list goes through AttachmentService', () => {
    expect(attachmentsSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(attachmentsSource).not.toContain(CLIENT_IMPORT_TEXT);
    expect(attachmentsSource).toContain('AttachmentService.listAttachments(pageNumber, TABLE_PAGE_SIZE, noteId)');
    expect(attachmentsSource).toContain("import { AttachmentService } from '../../api/endpoints/attachmentService';");
  });

  it('the dialog stays a pure renderer: no request, no state, no axios of its own', () => {
    expect(attachmentDialogSource).not.toContain(AXIOS_IMPORT_TEXT);
    expect(attachmentDialogSource).not.toContain(CLIENT_IMPORT_TEXT);
    expect(attachmentDialogSource).not.toContain('AttachmentService');
    expect(attachmentDialogSource).not.toContain('ref(');
    expect(attachmentDialogSource).not.toContain(EXPLICIT_ANY_TEXT);
  });

  it('the two Markdown literals travelled verbatim with the handler (text the browser will request, G44)', () => {
    for (const literal of [
      'insertValue(`![${response.filename}]' + '(/api/attachments/download/${response.sha256Signature})`, true);',
      'insertValue(`[${response.filename}]' + '(/api/attachments/download/${response.sha256Signature})`, false);',
    ]) {
      expect(attachmentsSource).toContain(literal);
      expect(browseSource).not.toContain(literal);
    }
  });

  it('the attachment half left the view entirely - the call sits in the dialog half now (G39 TS18004 avoided)', () => {
    const ATTACHMENT_IMPORT = "import AttachmentDialog from '../features/attachments/AttachmentDialog.vue';";
    const browseTemplate = templateBlock(browseSource);
    const otherTemplate = templateBlock(otherDialogsSource);

    /* RE-POINTED by `P4.collapse-2h`, not deleted and not softened: the feature import moved one level DOWN with the
       call (the dialog half lives in `features/browse/`), so the import-shaped needle re-spells itself to the new
       relative path - the claim is unchanged (exactly one import of this feature app-wide) and the OLD spelling now
       answers 0 everywhere, which is what keeps it from reading as a second import site. */
    expect(count(dialogViewsSource, "import { useAttachments } from '../attachments/useAttachments';")).toBe(1);
    for (const source of [browseSource, compositionSource, otherDialogsSource]) {
      expect(
        count(source, "import { useAttachments } from '../features/attachments/useAttachments';"),
        'old spelling',
      ).toBe(0);
      expect(count(source, "import { useAttachments } from '../attachments/useAttachments';"), 'new spelling').toBe(0);
    }
    /* RE-POINTED by `P4.collapse-2f`, not deleted and not softened: the dialog's import travelled with the markup it
       typed. The view imports no dialog component any more and BrowseOtherDialogs.vue is the one file that imports
       and renders AttachmentDialog - the same import-side effect `P4.collapse-2c` recorded for MenuList / SearchBar
       moving into BrowseChrome.vue. The feature folder is unchanged: the markup moved one level up, the file did not
       move at all. `2h` adds the two new browse files to the same claim: neither imports a dialog component. */
    for (const source of [browseSource, compositionSource, dialogViewsSource]) {
      expect(count(source, ATTACHMENT_IMPORT), 'no dialog import here').toBe(0);
      expect(source).not.toContain('../components/AttachmentDialog');
      expect(source).not.toContain('const attachments = ref(');
      expect(source).not.toContain('const attachmentsColumns = ref(');
      expect(source).not.toContain('const selectedAttachment = ref(');
      expect(source).not.toContain('import { AttachmentService ');
      expect(source).not.toContain('models/NoteAttachment');
    }
    // three `showAttachmentDialog` strings used to sit in the view and only one of them was code: the `showAttachments`
    // thunk, the destructure, and the comment that explains the thunk (the P4.1 idiom) - so the needle is the
    // call shape, not the name (G36). `2h` splits those two code sites across the two new files: the THUNK is the
    // composition's (it is a `useMarkdownEditor` dep), the DESTRUCTURE is the dialog half's.
    expect(count(compositionSource, 'showAttachments: () => showAttachmentDialog(),')).toBe(1);
    for (const source of [browseSource, dialogViewsSource]) {
      expect(count(source, 'showAttachments: () => showAttachmentDialog(),'), 'no thunk here').toBe(0);
    }
    expect(count(compositionSource, 'showAttachmentDialog,')).toBe(1); // the composition's destructure of the half
    expect(count(dialogViewsSource, 'showAttachmentDialog,')).toBe(2); // its own destructure + its return bundle
    expect(browseSource).not.toContain('showAttachmentDialog,');

    /* every name the feature hands out is still destructured, IN FULL, by the file that calls it - seven `name,`
       needles, each now counting BOTH hand-offs the dialog half makes (the destructure, and the member line that
       hands the name to the 14-member view `2d`-`2f` built). The composition and the view answer 0: openers and
       wiring stay above the renderers (D-17: this component is fed 14 members and `showAttachmentDialog` is NOT one
       of them), and `2h` moved the destructure without dropping a single name - which is exactly what G39 traps. */
    for (const returned of [
      'attachmentDialogVisible,',
      'closeDialogAttachment,',
      'attachments,',
      'attachmentsColumns,',
      'selectedAttachment,',
      'onRowAttachmentClick,',
      'insertDialogAttachment,',
    ]) {
      expect(dialogViewsSource, returned).toContain(returned);
      expect(count(dialogViewsSource, returned), returned).toBe(2);
      for (const source of [browseSource, compositionSource]) {
        expect(count(source, returned), returned).toBe(0);
      }
    }

    /* The dialog's bindings are unchanged - same props, same emits, same v-model on the selection - and RE-POINTED
       by `P4.collapse-2f` to the component that renders them, spelled `model.x` because that component is fed ONE
       prop (D25 shape B + the D-17 ruling). The left spelling is asserted GONE from the view's markup and the right
       PRESENT in the component's, which is the only way a MOVE is told apart from a rewrite. Both counts are on
       `<template>` slices (G50). */
    for (const [oldSpelling, newSpelling] of [
      ['v-model="attachmentDialogVisible"', 'v-model="model.attachmentDialogVisible"'],
      [':attachments="attachments"', ':attachments="model.attachments"'],
      [':attachments-columns="attachmentsColumns"', ':attachments-columns="model.attachmentsColumns"'],
      ['v-model:selectedAttachment="selectedAttachment"', 'v-model:selectedAttachment="model.selectedAttachment"'],
      ['@row-click="onRowAttachmentClick"', '@row-click="model.onRowAttachmentClick"'],
      ['@insert="insertDialogAttachment"', '@insert="model.insertDialogAttachment"'],
      ['@close="closeDialogAttachment"', '@close="model.closeDialogAttachment"'],
    ] as [string, string][]) {
      expect(count(browseTemplate, oldSpelling), oldSpelling).toBe(0);
      expect(count(otherTemplate, newSpelling), newSpelling).toBe(1);
    }
  });

  it('the line budget as ruled 2026-10-30 - aim under 250, allowed up to 500, redesigned at 500: this file 279, its dialog 158', () => {
    const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

    // 153 -> 161: RE-POINTED, not deleted, at P4.9 Stage 8's noUncheckedIndexedAccess fix of `insertDialogAttachment`
    // (the guard that replaced the `const response: NoteAttachment` annotation). The budget this pin protects is the
    // one below it; the number moved because the fix wrote down WHY the arm is unreachable instead of asserting it.
    // RE-POINTED AGAIN 2026-10-29 (P5.10), as a measurement rather than a remembered pair of numbers: both files are
    // inside 250 and the headroom is written here. The growth is the paging piece's own lines - the page load, the
    // pager's route, its second `catch`, and the two props the renderer is now fed.
    // RE-POINTED A THIRD TIME 2026-10-30 (P5.11, docs/P5-PLAN.md section 6 row 7), and this time the claim CHANGED
    // rather than the number: 187 -> 252 here and 117 -> 158 in the dialog. THE FEATURE FILE IS 2 LINES OVER the
    // 250-line AIM and inside the 500-line ALLOWANCE the ruling of 2026-10-30 sets (docs/P5-PLAN.md section 3), and
    // the pin says so instead of the file being shaved to pass it. What the growth is: the scope
    // type and its three states, the two refs (the note the dialog was opened for, and the user's choice), the toggle
    // handler with its own failure half, the note filter on the one read, and the comments that say which ruling each
    // of those comes from. The dialog's 41 lines are one button (10 lines of markup once prettier put its attributes
    // one per line), one prop, one computed read, one emit and a route. A split - the move `../table/useServerPage.ts`
    // made for the same problem - is what this ruling pays a file AT 500 lines, not one at 252; at 252 the file stays
    // as measured and the overshoot stays named.
    // RE-POINTED A FOURTH TIME 2026-10-31 (item 26 ask 5, your word `a` - the pager echo refusal): 252 -> 271, all 19
    // lines of it in the one handler this fix touched (12 lines of comment naming the two measured calls and the stacks
    // that named them, 5 lines of guard, 2 of prettier's spacing). THE FILE IS NOW 21 LINES OVER the 250-line AIM and
    // still 229 short of the 500-line redesign line, and the pin carries the measurement instead of the file being
    // shaved to pass it.
    /* THE OLD PIN STANDS IN THE COMMENT ABOVE AS THE RECORD; the live assertion follows. */
    /* RE-POINTED 2026-12-19 (REMAINS row 3 item 3, the owner-ordered console strip): 279 -> 273 -- eight debug
       console.log lines left `useAttachments.ts` (the emptied row-click handler keeps a 3-line dated note naming
       the act; prettier joined the blank lines left at the removal sites). The file stands 23 lines OVER the 250
       aim and 227 short of the 500 redesign line; 0 code line was shaved for this pin -- only logs and their
       dated record moved. The 279 / 221 above stand as the measurement of the tree they were written on. */
    expect(lines(attachmentsSource)).toBe(EXPECTED_LINES['features/attachments/useAttachments.ts']);
    // the same two files measured against the 500-line redesign line the ruling of 2026-10-30 names: 229 lines of room
    // here, 342 in the dialog. Both numbers read off this tree, neither remembered.
    // RE-POINTED A FIFTH TIME 2026-11-07 (`R8.3`, the dialog tranche): the dialog 158 -> 164 lines, so the room is 336
    // and the headroom under the 250-line aim is 86. The six lines are its heading, its chip's two words and the three
    // buttons now asked from `src/i18n/messages.ts`, plus prettier's split of the scope attribute into three lines;
    // `useAttachments.ts` itself is NOT part of this act and its 271 / 229 above are untouched.
    /* RE-POINTED A SIXTH TIME, later the same day 2026-11-07 (`R8.3` GROUP D -- the owner's report "recheck the attachment
       dialogs too", then his word "Run the group D"): 271 -> 279 in this file, `git diff --numstat` 16 / 8, and not one of
       the eight removed lines is code shaved to pass this pin. What the sixteen added lines are, read off that diff: the
       `vue` import line re-spelled (`computed` joined `ref`, because a `ref` list cannot be re-built), the `import { msg }`
       line, the five-line comment naming why the column list stopped being a `ref`, the `computed<QTableColumn[]>(() => [`
       line that takes the `ref<QTableColumn[]>([` line's place, the THREE header asks (two new rows, and one row this
       dictionary already held), the two comment lines naming the row at the first failure path, and the THREE
       `showNetworkError(...)` asks -- 16 lines written against 8 removed, every one of them carrying a WORD instead of
       spelling one. THE FILE NOW STANDS 29 LINES OVER the 250-line AIM
       and 221 short of the 500-line redesign line, and the pin carries the measurement. The `158` in this row's title and
       the `229 / 342` and `271 / 229` above stand exactly as those two earlier acts recorded them -- a number is corrected
       in NEW text beside the record, never by rewriting the record. */
    // RE-POINTED with the pin above, 2026-12-19 (console strip): 221 -> 227.
    // The redesign line the ruling of 2026-10-30 names, read off the census value rather than off the file.
    expect(EXPECTED_LINES['features/attachments/useAttachments.ts']).toBeLessThan(500);
    /* RE-POINTED 21 Nov 2026 (`ASK 261` answered VERBATIM "A", F53 -- the pager's own `request` event wired): the dialog
       went 164 -> 182 lines, `git diff --numstat` 18 / 0 -- APPEND ONLY, 0 line of it removed or re-wrapped. What the 18
       are, read off that diff: ONE template line (`@request="onRequest"`), the 13-line comment naming the vendor lines
       it answers (`node_modules/quasar/src/components/table/table-pagination.js:92-95` and `:66-77`), the 4 lines of
       `onRequest` and the blank prettier puts after it, and the ONE name added to what this component returns. The
       dialog stands INSIDE the 250-line aim still (68 lines of headroom) and 318 short of the 500-line redesign line.
       `useAttachments.ts` is NOT part of this act and its 279 / 221 above stand untouched, as do the `158` and the
       `229 / 342` and `271 / 229` the earlier acts recorded -- a number is corrected in NEW text beside the record. */
    expect(lines(attachmentDialogSource)).toBe(EXPECTED_LINES['features/attachments/AttachmentDialog.vue']);
    // The dialog stands INSIDE the 250-line aim and short of the 500-line redesign line; both rules now
    // read the census value.
    expect(EXPECTED_LINES['features/attachments/AttachmentDialog.vue']).toBeLessThanOrEqual(250);
    expect(EXPECTED_LINES['features/attachments/AttachmentDialog.vue']).toBeLessThan(500);
  });
});
