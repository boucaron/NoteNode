import { expect, test, type Page } from '@playwright/test';

import { SIGNED_IN_USE } from './helpers/session';
import {
  SCRATCH_FOLDER,
  SCRATCH_NOTE,
  confirmDialog,
  ensureScratchFolder,
  expectDialogParent,
  fillTitleAndConfirm,
  markedNotesRow,
  markedNotesRows,
  menuCommand,
  notesRow,
  notesRowIsMarked,
  notesRowPresent,
  openDialog,
  openSignedIn,
  reloadOntoScratchNotes,
  selectTreeRow,
  showMarkedNotes,
  waitForWrite,
  WORD,
} from './helpers/scratch';

/**
 * P6 row 6 option (c) -- stage C, file 3 of 3, and it is the HALF of `MASTER_PLAN` sec 10 `P6.5`'s third golden path
 * that needs no upload: **browse -> write into the app's own editor -> save -> read the saved answer back**.
 *
 * WHY THE UPLOAD HALF IS NOT HERE, said plainly rather than hidden behind a name. `P6.5`'s third path is "upload+insert",
 * and `docs/P6-E2E-PLAN.md` section 7 prices a cheaper first cut for exactly this case: "assert the insert and the
 * markdown link against a file the app already owns, and add a real upload only on his word". No such word has been
 * given, so this file makes 0 upload request, opens 0 attachment dialog and touches no silo / MinIO surface at all. The
 * path `docs/P6-E2E-PLAN.md` section 9 named `e2e/uploadInsert.spec.ts` is NOT written at this stop; `e2e/noteSave.spec.ts`
 * is what his word ("Yes for sure" to `ASK 126`, door 5) opened, and the gap is recorded instead of papered over.
 *
 * THE WRITE, AND WHERE IT LANDS: one note named `ZZ E2E Note`, made UNDER the scratch folder `ZZ E2E` -- the name is his
 * too, and `expectDialogParent` proves the app files it there before the dialog is confirmed. The note is deleted at the
 * end by the app's own `Note -> Delete` and its Confirm (the P5.3 soft delete), so the scratch keeps no LIVE note row
 * behind. 0 `DELETE FROM`, 0 purge, 0 `psql`, 0 SQL, 0 disk delete, 0 `git rm`.
 *
 * WHY THE MARKER IS STAMPED PER RUN: section 7 leaves a crashed run's scratch behind on purpose, and a fixed marker would
 * let an old run's saved text answer a new run's assertion. A per-run stamp can only be answered by a save that happened
 * in THIS run -- and the read-back after a reload is what makes that so, because the reload asks the backend for the note
 * again (`src/api/endpoints/noteService.ts`'s `/notes/parent/{parentId}`, seen through `src/api/client.ts`'s `/api` base,
 * decision D16 / gotcha G44).
 *
 * THE EDITOR IS THE APP'S OWN: `src/components/DesktopLayout.vue` renders `<div id="vditor">` and
 * `src/features/editor/useMarkdownEditor.ts` mounts Vditor into it with `cdn: '/vditor'` -- the copy under
 * `public/vditor` that `scripts/sync-vditor-assets.sh` maintains. 0 external host is asked for; that reading is what
 * stage D asserts on its own.
 *
 * NO RE-CUT, AND NO RULING TAKEN HERE, said plainly: the open problem `docs/P8-PLAN.md` section 97 left was reached
 * through the app's own editor after all, so `Note -> Rename` was never used, 0 rename act is in this file, and the
 * ruling that a re-cut would have needed was not asked for and not taken. The measurement that closed it is written
 * where the act is, at the `editor` locator below.
 */

/**
 * THE ONE GLOBAL THIS FILE DECLARES, AND WHY IT IS DECLARED INSTEAD OF INHERITED (21 Nov 2026, `ASK 249` answered
 * VERBATIM "B, then A"). Option B asks this row to REPORT a measured number instead of asserting it, and this project
 * has 0 way to inherit a printing global: `tsconfig.node.json` -- the config whose `include` covers the whole `e2e`
 * tree -- carries `lib: ["ES2023"]` and this project installs no `@types/node` (`node_modules/@types` answers `chai`,
 * `deep-eql`, `esrecurse`, `estree`, `json-schema`). The first attempt at a plain `console.info` here therefore
 * answered `error TS2584: Cannot find name 'console'. Do you need to change the 'lib' compiler option to include
 * 'dom'` at `e2e/noteSave.spec.ts(454,3)`, which is what made the gate of 21 Nov 22:49 answer `frontend:typecheck=2`
 * and `frontend:build=2` (`logs/gate/20261121-224920`). `e2e/helpers/session.ts:82-84` already records the same wall
 * for `process` and `node:fs`, and the wall is the house's own reason: 0 file system, 0 environment and 0 secret file
 * reachable from a spec.
 *
 * SO THE DECLARATION IS NARROW AND IT NAMES ONE WORD: one function, one string argument, 0 return value, reaching 0
 * path and 0 env -- only this harness's own stdout. Read off the installed runner (1.65.1) rather than assumed:
 * `node_modules/playwright/lib/worker/workerProcessEntry.js:1382` replaces `process.stdout.write` for the duration of
 * the test and hands the chunk to the driver, and `ListReporter.onStdOut` -> `_dumpToStdio`
 * (`node_modules/playwright/lib/runner/index.js:4987` / `:4879`) writes that chunk to the run's own console whatever
 * the verdict is -- the printing does not wait for a failure. So a number printed through this one word is readable in
 * the run's own output, and the annotation at the delta below carries the same sentence into
 * `playwright-report/index.html` for a reader of the report. 0 other global is declared here and 0 `@types/node` is
 * installed by this act.
 */
declare const console: { info: (message: string) => void };

const MARKER = `zz-e2e-saved-${Date.now()}`;

/** The words the app itself wrote into the dialog that is open, for a write this harness is not entitled to. Read from
 *  the page, printed as the failure says them, and never smoothed into a status code. */
async function refusalWords(page: Page): Promise<string> {
  const dialog = openDialog(page).first();

  if ((await dialog.count()) === 0) {
    return 'no refusal dialog was painted';
  }

  return (await dialog.innerText()).replace(/\s+/g, ' ').trim();
}

test.use(SIGNED_IN_USE);

test('a note is made under the scratch folder, saved through the editor, read back after a reload, then soft deleted', async ({
  page,
}) => {
  await openSignedIn(page);
  await ensureScratchFolder(page);

  await selectTreeRow(page, SCRATCH_FOLDER);

  // THE THREE STATES OF THE NOTE ROW, the same machine `ensureScratchChild` runs for the folder half, because
  // `docs/P6-E2E-PLAN.md` section 7 says a crashed run leaves its scratch behind ON PURPOSE and the next run finds it by
  // name instead of making a second mess: 1. no row -- make one; 2. the row, LIVE -- use it; 3. the row, standing
  // DELETE-MARKED from the last run's own cleanup (which is what a green run leaves today, the soft delete at the end of
  // this file) -- bring it back with the app's own `Restore` entry before anything is written into it.
  //
  // WHY THE TWO READS BELOW ARE WAITED FOR AND NOT COUNTED, MEASURED AT THE NEXT STOP AND NOT PREDICTED: the notes table
  // is built by `src/features/trash/useTrashPanel.ts`'s `noteRows` out of TWO reads joined after both answer -- the
  // folder's live page (`GET /notes/parent/{parentId}`) and the whole-application trash (`GET /notes/inactive`) narrowed
  // to that folder. A count taken before the join lands said "no such row" while the marked row was still in flight, and
  // the create that followed was refused by the backend with its own sentence, read out of the live page: `A note titled
  // "ZZ E2E Note" is already in this folder ... The note that already holds this title is marked deleted here: restore
  // it, or rename it, before writing another one with that title.` A title claim survives the soft delete, so the order
  // restore-before-create is not a preference here -- it is the rule the application itself states.
  await showMarkedNotes(page);

  const rowIsThere = await notesRowPresent(page, SCRATCH_NOTE);
  const rowIsMarked = rowIsThere && (await notesRowIsMarked(page, SCRATCH_NOTE));

  if (rowIsMarked) {
    await markedNotesRow(page, SCRATCH_NOTE).click();

    const restored = waitForWrite(page, 'PATCH', '/api/notes/');

    await menuCommand(page, WORD.groupNote, WORD.restore);

    const restoredAnswer = await restored;

    if (!restoredAnswer.ok()) {
      throw new Error(
        `Note -> Restore answered ${restoredAnswer.status()} for ${SCRATCH_NOTE}: ` + `${await refusalWords(page)}`,
      );
    }

    // The row stops being trash in the app's own list, not in this harness's memory: `restoreNoteAndReload`
    // (`useTrashPanel.ts`) re-reads `noteRows` and re-applies it, and the marking is what this assertion reads.
    await expect(markedNotesRows(page, SCRATCH_NOTE)).toHaveCount(0);
  }

  // `Note -> New` is DARK when nothing is picked -- `src/features/ui/menuGroups.ts`'s own D2 ruling, "a note has no home
  // without a folder" -- so the scratch folder is picked first, and the dialog's parent picker arrives holding it.
  if (!rowIsThere) {
    await selectTreeRow(page, SCRATCH_FOLDER);
    await menuCommand(page, WORD.groupNote, WORD.new);
    await expectDialogParent(page, SCRATCH_FOLDER);

    const created = waitForWrite(page, 'POST', '/api/notes');

    await fillTitleAndConfirm(page, SCRATCH_NOTE);

    const createdAnswer = await created;

    // A create this harness is not entitled to makes noise HERE and not a 30-second timeout later: a refusal opens a
    // modal whose backdrop intercepts every later click, which is how the measured failure above burned its whole
    // timeout on `note.click()` while a `Refused` dialog stood open on the page.
    if (!createdAnswer.ok()) {
      throw new Error(
        `Note -> New answered ${createdAnswer.status()} for ${SCRATCH_NOTE}: ${await refusalWords(page)}`,
      );
    }

    await expect(notesRow(page, SCRATCH_NOTE)).toBeVisible();
  }

  const note = notesRow(page, SCRATCH_NOTE);

  await expect(note).toBeVisible();

  // Open the note in the app's own editor and write one line into it.
  await note.click();

  // THE NOTE IS OPENED, SAID BY THE APP, AND IT IS ASKED BEFORE ANY CARET IS TOUCHED (added 22 Nov 2026, the Firefox
  // half of the row section 72 names as its residual -- `ASK 299` answered `"may be it is just a test to change"`).
  // What the red run showed: the editor held ~3 KB of this harness's own markers from runs since 10 Nov on all 14
  // polls of the failed assertion, and 0 of those polls carried the marker that run typed. `loadRowContent`
  // (`src/features/editor/useMarkdownEditor.ts:251-260`) is what writes a row's content into the editor and it is the
  // only thing that could have put those words there, and the element answered `contenteditable="true"` on every poll,
  // so the note stood OPEN and EDITABLE (not the read-only half `readOnlyNote.applyFor` draws over a marked row) --
  // what never landed was the caret. So the two claims the app itself makes about this state are asked first, in the
  // words the app uses, in 0 engine: the editor panel's own expansion header names the note (`DesktopLayout.vue`'s
  // `:label="currentNote?.title"`, the same read `editorHolds` already answers for row 10), and the `Note -> Save`
  // entry stands LIVE, which `menuGroups.ts`'s `noteActionBlocked` greys over 0 open note and over a marked one --
  // `noteEntryIsDark` is the read row 10 and row 12 already use for exactly that question.
  await expect(editorHolds(page, SCRATCH_NOTE)).toHaveCount(1);

  expect(await noteEntryIsDark(page, WORD.save)).toBe(false);

  // THE EDITOR ELEMENT, MEASURED -- and this measurement SUPERSEDES section 97's diagnosis, said plainly rather than
  // smoothed. `#vditor .vditor-reset` matches FOUR elements, because Vditor 4.0.1 builds all three of its editors plus
  // its preview into the same container and CSS hides the modes the app does not use (`node_modules/vditor/dist/index.js`,
  // read at this stop; the chains read off the live page). In DOM order they are:
  //   1. `div.vditor-wysiwyg > pre.vditor-reset[contenteditable]` -- 0 x 0, its `.vditor-wysiwyg` parent is not shown;
  //   2. `div.vditor-content > textarea.vditor-sv.vditor-reset` -- 0 x 0, computed `display: none`;
  //   3. `div.vditor-ir > pre.vditor-reset[contenteditable]` -- 935 x 60 at a 1280 x 720 viewport, and 60 tall WITH THE
  //      NOTE EMPTY (the app's own `loadRowContent` writes `''` into it and the element still measures 935 x 60);
  //   4. `div.vditor-preview > div.vditor-reset` -- 0 x 0.
  // `.first()` on the bare class therefore resolved to number 1 -- Vditor's unused wysiwyg editor -- and Playwright
  // called it `hidden`, which is exactly what the red run reported (`14 x locator resolved to <pre class="vditor-reset"
  // contenteditable="true"> ... unexpected value "hidden"`). An empty note was never the obstacle: THE LOCATOR WAS, and
  // section 97 recorded the symptom and not the cause. `#vditor .vditor-ir .vditor-reset` counts 1 and answers visible.
  const editor = page.locator('#vditor .vditor-ir .vditor-reset');

  await expect(editor).toBeVisible();

  // A PLAIN CLICK, no `force`, no `focus()`, no injected script, no toolbar trick: measured at this stop, the click lands
  // and `document.activeElement` becomes `pre.vditor-reset[contenteditable]` at 935 x 60, and what is typed after it is
  // what the element holds. `page.keyboard.type` and not `insertText`: the caret came from a real press, so the harness
  // types the way the app's own user does (`insertValue` / Vditor's `input` path, `useMarkdownEditor.ts`).
  //
  // THE CARET IS TAKEN FROM THE ELEMENT ITSELF SINCE 22 Nov 2026, and 0 part of the measurement above is retracted --
  // it is about the LOCATOR and it stands. What moved is the route to the caret, and the reason is the red row above:
  // a coordinate press is the one act in this file the branded Firefox channel is known to return 0 effect from
  // (`p8_r1985_tick_dom_probe.cjs` caught exactly that on the tree tick, and `p8_r1998_caret_probe.cjs` output
  // `p8_r1998_caret_out.txt` shows both routes working 8 of 8 times on a QUIET page, where the editor holds its 9-char
  // mount copy `"# Loading"` -- the failure only ever appears over the 3 KB of carried content). `element.focus()` asks
  // the DOM for the caret instead of asking a mouse position to find it, `p8_r1998` measured the focus route landing on
  // `PRE.vditor-reset` in 2 of 2 Chromium and 4 of 4 Firefox iterations, and the read-back below is 1 added claim and
  // 0 weakened: if the caret is not on the element, this names it in 5 s as itself instead of leaving it to show up as
  // text that never appears.
  await editor.focus();
  await expect(editor).toBeFocused();
  await page.keyboard.type(MARKER);

  await expect(editor).toContainText(MARKER);

  // The save is the app's own `Note -> Save` entry (`menu.note.save.label`), and it lands on
  // `src/features/editor/useMarkdownEditor.ts`'s `handleSaveNote` through `src/features/editor/vditorConfig.ts`'s
  // `onSave`. The wait is registered before the press: `PATCH /notes/{id}` (`noteService.ts`).
  const saved = waitForWrite(page, 'PATCH', '/api/notes/');

  await menuCommand(page, WORD.groupNote, WORD.save);
  await saved;

  // Read it back from the backend and not from what is on screen: reload, pick the folder again, open the note again.
  await reloadOntoScratchNotes(page);
  await notesRow(page, SCRATCH_NOTE).click();

  await expect(page.locator('#vditor .vditor-ir .vditor-reset')).toContainText(MARKER);

  // Cleanup, by the app's own soft delete, on the row this file made: `DELETE /notes/{id}` (`noteService.ts`).
  await notesRow(page, SCRATCH_NOTE).click();

  const removed = waitForWrite(page, 'DELETE', '/api/notes/');

  await menuCommand(page, WORD.groupNote, WORD.del);
  await confirmDialog(page);
  await removed;

  await expect(notesRow(page, SCRATCH_NOTE)).toBeHidden();
});

/**
 * ROW 9 -- ADDED AT THE OWNER'S NEXT WORD. `ASK 140` ("what do I open next: write row 9, or door 3 (shape A / B / C)?",
 * recommendation: row 9) and his answer, verbatim: **"row 9"** (2026-11-11). The row it walks is
 * `docs/baseline/smoke-ui.md` line 34: "Save the **same** note twice | second save logs 'still the same content -
 * skipping' and creates no extra `note_history` row".
 *
 * WHAT WAS MEASURED BEFORE ANY LINE OF THIS BLOCK WAS WRITTEN -- four measure-only probes in scratch
 * (`C:/msys64/tmp/p8_r1112_row9_probe.cjs`, `..._probe2.cjs`, `..._probe3.cjs`, `..._probe4.cjs`; outputs
 * `p8_r1112_probe_out.txt`, `..._out2.txt`, `..._out3.txt`, `..._out4.txt`). **Probe 1 is recorded as no answer at all**:
 * `groupButton` was declared `async` and
 * then used as a Locator (its `.click()` threw), and it counted the notes table before the two joined reads landed, so
 * its "0 rows" line was an answer about timing and not about the database. Probe 2 walked the two saves and answered:
 * save 1 `PATCH /api/notes/<id>` at **200**; save 2, nothing typed in between, **0 new request**, the app's own console
 * line **`warning handleSave() - still the same content - skipping`**, and **0 notify painted**. Probe 3 asked the harder
 * question -- does a content save write a saved version here at all, and does the skipped one write a second? -- and read
 * the app's own saved-version table three times off its own pager line (`GET /api/notesHistory/{id}` answered 200, the
 * dialog's `.q-table__bottom`): **34 before the first save, 35 after it, 35 after the skipped one**. So the row's claim
 * is measured, both halves of it: the content save writes a version, the skipped save writes none and asks 0 request.
 * `src/api/paging.ts`'s `TABLE_PAGE_SIZE` is **50** and this note already carries 35, which is why this test reads the
 * pager's TOTAL and not a row count: a row count caps at 50 and stops being an answer. **Probe 4 was written AFTER this
 * block's own first red run** (its tail assertion) and is what closed that red; it is described where that assertion
 * stands, below.
 *
 * WHERE THE GUARD LIVES, read and not assumed: `src/features/editor/useMarkdownEditor.ts`'s `handleSaveNote` logs `Save
 * action triggered!`, then asks `isEditorDirty(contentBaseline.value, liveValue)` and, when it is not dirty, logs
 * `handleSave() - still the same content - skipping` and RETURNS -- before `savePayloadFor` is called and before
 * `NoteService.updateNote` is reached. Both presses of this test print the first line; only one reaches the network. The
 * line is a `console.warn`, so the app says this to its own log and paints **nothing** on the screen -- stated here as
 * measured, because `docs/baseline/smoke-ui.md`'s word is "logs" and a reader could otherwise look for a dialog.
 *
 * THE NOTE IS THE ONE HE ALREADY RULED, and this block creates 0 new note row of its own. It takes `ZZ E2E Note` -- the
 * scratch note `docs/P6-E2E-PLAN.md` section 7 names and `ASK 126` ("Yes for sure") opened -- meets it in whatever state
 * the test above left it (DELETE-MARKED by that test's own cleanup, or LIVE from a run that died halfway), brings it back
 * with the app's own `Restore` when it is marked, and puts it back DELETE-MARKED at the end through the app's own
 * `Delete`. The header committed above still stands and is still true of this file: one scratch note, 0 upload, 0
 * attachment dialog, no silo / MinIO surface touched -- and it is left as committed rather than reworded to mention this
 * block.
 */

const HISTORY = 'History';
const CLOSE = 'Close';

/** `QTable`'s own bottom line, measured as `1-35 of 35` (the dash between the two numbers is Quasar's own and is
 *  deliberately not matched on): the number after `of` is the total the backend answered. */
const VERSION_TOTAL = /(\d+)\s+of\s+(\d+)/;

/** The app's own empty-table sentence, added 21 Nov 2026 at the owner's word VERBATIM "A fix it" (ASK 248 option A). It
 *  is Quasar's own `QTable` no-data text -- `grep -rn "No data available" src` answers 0 line, so 0 string of this
 *  repository writes it -- and it is what the saved-version table answers when the note carries no saved state yet. The
 *  red of 19 Nov read as "answered no pager line" because this file had no shape for it (`docs/PUBLISH-PLAN.md:830`). */
const NO_DATA_ANSWER = /no data available/i;

/** The text this test types into the note, stamped per run for the same reason `MARKER` above is: only a save made in
 *  THIS run can answer an assertion of THIS run. */
const SECOND_MARKER = `zz-e2e-twice-${Date.now()}`;

/**
 * Open the note's own saved-version table and hand back its TOTAL, read off the pager line, then close the dialog the
 * way the app closes it. THE NOTE MUST BE PICKED FIRST (`useHistory.ts`'s guard: no note picked, nothing opens), so the
 * row is clicked here rather than assumed still picked from the save before it.
 */
/**
 * WHAT ONE OPENING OF THE SAVED-VERSION TABLE ANSWERS, in the numbers it carries and the shapes it prints (added 21
 * Nov 2026 at the owner's word VERBATIM "Ok do it", `ASK 253` option A). The helper used to hand back one number --
 * the total read off Quasar's own pager line -- and that single number is what row 9 asserted with, what made 19 Nov
 * red, and what three runs tonight read as `50` over a note the database says holds 490 saved states
 * (`SELECT count(*) FROM note_history` answered 490 at 23:20 the same evening). So the helper now hands back the two
 * NUMBERS side by side and the two SHAPES that decide whether they are the same number: the pager's own bottom line
 * verbatim, and how many `.q-table__bottom` elements the open dialog carries. 0 row, 0 cell, 0 cookie, 0 header and 0
 * token is carried by this shape -- `totalElements` is a count, and it is the one field of the response this probe is
 * entitled to name.
 */
interface SavedVersionReading {
  /** The total read off Quasar's bottom line -- `N of M`'s `M`. */
  pagerTotal: number;
  /** That bottom line, verbatim after whitespace folding. */
  pagerLine: string;
  /** How many `.q-table__bottom` elements the open dialog carries; this reading takes the first of them. */
  bottomsInDialog: number;
  /** What the backend itself answered for this read (`totalElements`), or `NaN` if the answer names none. */
  apiTotalElements: number;
}

async function savedVersionTotal(page: Page): Promise<SavedVersionReading> {
  await notesRow(page, SCRATCH_NOTE).click();

  const read = page.waitForResponse((response) => response.url().includes('/api/notesHistory/'));

  await menuCommand(page, WORD.groupNote, HISTORY);

  const answer = await read;
  const dialog = openDialog(page);
  // HOW MANY pager bottoms the dialog carries is part of the measurement, not decoration (`ASK 253` option A): the
  // helper reads ONE of them, and a bottom belonging to another table would answer a page length while a reader
  // believed it was the saved-versions count. The committed shape called `innerText()` on the unqualified locator,
  // which Playwright's strict mode only answers when exactly one element matches -- measured true in every run so far.
  const bottoms = dialog.locator('.q-table__bottom');
  const bottomsInDialog = await bottoms.count();
  const line = (await bottoms.first().innerText()).replace(/\s+/g, ' ');

  expect(answer.status()).toBe(200);

  // THE COUNT THE BACKEND ANSWERED, taken from the response this helper already waited for and naming ONE field of it
  // (`ASK 253` option A, 21 Nov 2026): `totalElements` is the number `src/features/history/useHistoryPanel.ts:161`
  // stores as `tablePage.total` and `HistoryDialog.vue:66` hands to the table as `historyTotal`. 0 row, 0 cell, 0
  // cookie, 0 header and 0 token is read out of the answer -- a count, 0 content.
  const answerBody = (await answer.json()) as { totalElements?: unknown };
  const apiTotalElements = typeof answerBody.totalElements === 'number' ? answerBody.totalElements : Number.NaN;

  await dialog.getByRole('button', { name: CLOSE, exact: true }).click();
  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  const total = VERSION_TOTAL.exec(line);

  if (total === null) {
    // AN EMPTY TABLE IS AN ANSWER AND NOT A FAILURE (21 Nov 2026, ASK 248 option A, his word VERBATIM "A fix it"). When
    // the note holds no saved state yet the dialog answers Quasar's own no-data sentence and writes 0 "N of M" pager,
    // and this helper threw on exactly that shape -- which is how 19 Nov's red arrived as "no pager line" over a row
    // that was really being told "this note has none yet". 0 other shape is accepted: a line that is neither the pager
    // nor the app's own empty sentence still throws, carrying the line it saw.
    if (NO_DATA_ANSWER.test(line)) {
      return { pagerTotal: 0, pagerLine: line, bottomsInDialog, apiTotalElements };
    }

    throw new Error(`The saved-version table answered no pager line -- line was "${line}"`);
  }

  const totalNumber = Number(total[2] ?? '');

  if (Number.isNaN(totalNumber)) {
    throw new Error(`The saved-version table pager line carried no total -- line was "${line}"`);
  }

  return { pagerTotal: totalNumber, pagerLine: line, bottomsInDialog, apiTotalElements };
}

test('row 9: the same note saved twice -- the second save is stopped inside the browser and writes no second saved version', async ({
  page,
}) => {
  const writes: string[] = [];
  const contentSaves: string[] = [];
  const logs: string[] = [];

  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) {
      const path = (request.url().split('?')[0] ?? '').replace(/^[a-z]+:\/\/[^/]+/, '');

      writes.push(`${request.method()} ${path}`);

      // A CONTENT save is `PATCH /api/notes/{id}`. The restore this file may have to do first is
      // `PATCH /api/notes/{id}/restore` (`noteService.ts`) and is 0 content save, so it is named out here rather than
      // counted in and subtracted later.
      if (request.method() === 'PATCH' && path.includes('/api/notes/') && !path.endsWith('/restore')) {
        contentSaves.push(path);
      }
    }
  });

  page.on('console', (message) => {
    logs.push(`${message.type()} ${message.text()}`);
  });

  await openSignedIn(page);
  await ensureScratchFolder(page);
  await selectTreeRow(page, SCRATCH_FOLDER);

  await showMarkedNotes(page);

  const rowIsThere = await notesRowPresent(page, SCRATCH_NOTE);
  const rowIsMarked = rowIsThere && (await notesRowIsMarked(page, SCRATCH_NOTE));

  if (rowIsMarked) {
    await markedNotesRow(page, SCRATCH_NOTE).click();

    const restored = waitForWrite(page, 'PATCH', '/restore');

    await menuCommand(page, WORD.groupNote, WORD.restore);

    const restoredAnswer = await restored;

    if (!restoredAnswer.ok()) {
      throw new Error(
        `Note -> Restore answered ${restoredAnswer.status()} for ${SCRATCH_NOTE}: ` + `${await refusalWords(page)}`,
      );
    }

    await expect(markedNotesRows(page, SCRATCH_NOTE)).toHaveCount(0);
  }

  if (!rowIsThere) {
    // A THROW AND NOT A CREATE, said because it is a fact about this file and not a preference: the test ABOVE is the one
    // that makes `ZZ E2E Note`, and `workers: 1` in `playwright.config.ts` runs it first. Row 9 is about saving a note a
    // SECOND time, so it has no subject when the note is nowhere -- and the honest failure names that instead of quietly
    // making a second scratch note under a name the owner never named.
    throw new Error(`Row 9 has no subject: no ${SCRATCH_NOTE} row was found on the notes table of ${SCRATCH_FOLDER}.`);
  }

  const note = notesRow(page, SCRATCH_NOTE);

  await expect(note).toBeVisible();

  // THE SETUP ENDS HERE, and every claim below is made against what happens AFTER it: the writes the setup itself may
  // have needed (a restore, or the one time this harness has no note yet) are outside the window this test measures.
  const writesAtSetup = writes.length;

  await note.click();

  const editor = page.locator('#vditor .vditor-ir .vditor-reset');

  await expect(editor).toBeVisible();

  // THE NUMBER BEFORE THE SAVE, added 21 Nov 2026 at his word VERBATIM "A fix it" (ASK 248 option A), because it is
  // the half that makes this row its own. What the row asserted until this line was `> 0` AFTER its own save, and a
  // note of a FIXED name can borrow that number from any run before it: `SCRATCH_NOTE` is `ZZ E2E Note`, the same row
  // every run finds by name instead of making a second mess (`docs/P6-E2E-PLAN.md` section 7 leaves a crashed run's
  // scratch on purpose), and `note_history` keeps what the earlier runs wrote. The sentence this row tells is about
  // the save THIS run performs, so the number it needs is the one read BEFORE that save.
  //
  // WHY "PLUS ONE" IS THE APP'S OWN MECHANISM AND NOT THIS HARNESS'S WISH: `setup/sql/createSchema.SQL:539` puts
  // `after_note_update` on `insert_note_history_on_update()`, and that function (`:166-192`) writes ONE `note_history`
  // row per accepted UPDATE of `public.note` and nothing else this read can see; the read the dialog answers from is
  // `NoteHistoryRepository.findAllByNoteId` (`:84-88`), which filters by the note identifier and by the caller's name
  // and by NOTHING else -- no `active`, no `operation`, no `version_id`. A save the app accepts therefore moves that
  // table's own total by exactly one, and a save the app refuses moves it by none.
  //
  // WHY THE READ SITS HERE AND NOT EARLIER, MEASURED ON ITS FIRST PLACEMENT THE SAME EVENING: put between the setup
  // and the note's own click it answered `0` over a note the very next read of the same dialog said held 49 saved
  // states -- the History dialog had been opened on a page that did not yet have the note picked, and
  // `savedVersionTotal`'s own header says the app opens that table on nothing. Read from a page standing on a picked
  // note with its editor open, and before any character of this run's text is typed, it reads the table the save moves.
  const readingBeforeFirstSave = await savedVersionTotal(page);

  await editor.click();
  await page.keyboard.type(SECOND_MARKER);

  await expect(editor).toContainText(SECOND_MARKER);

  // SAVE 1 -- the app's own `Note -> Save`, waited for BEFORE the press, as every write in these specs is waited for.
  const firstSave = waitForWrite(page, 'PATCH', '/api/notes/');

  await menuCommand(page, WORD.groupNote, WORD.save);

  const firstSaveAnswer = await firstSave;

  if (!firstSaveAnswer.ok()) {
    throw new Error(
      `Note -> Save answered ${firstSaveAnswer.status()} for ${SCRATCH_NOTE}: ${await refusalWords(page)}`,
    );
  }

  // THE SAVED-VERSION TOTAL, as the app's own table answers it, AFTER the first save and BEFORE the second press.
  const readingAfterFirstSave = await savedVersionTotal(page);

  // THE DELTA, REPORTED AND NOT ASSERTED (21 Nov 2026, `ASK 249` answered VERBATIM "B, then A"). Both hands of the
  // 21 Nov fix stand exactly as they were put: `NO_DATA_ANSWER` answering 0 over an empty table, and this row's number
  // read BEFORE its own save. Only the claim moves. What this line asserted in its committed shape --
  // `expect(versionsAfterFirstSave).toBeGreaterThan(0)` -- keeps its wording quoted here, 0 line of the dated comment
  // above it moved, and the `+ 1` assertion that `ASK 248` option A put in its place threw twice on 21 Nov with the
  // same numbers -- `before 50, after 50` over a save the app accepted, logged, and moved the note's own `revision`
  // 472 -> 473 through (`docs/PUBLISH-PLAN.md` sec 56 carries the 4 runs and that output verbatim).
  //
  // WHY A REPORT AND NOT AN ASSERTION TODAY: the `+ 1` is the shipped mechanism's own sentence and not this harness's
  // wish -- `setup/sql/createSchema.SQL:539` puts `after_note_update` on `insert_note_history_on_update()`
  // (`:166-192`), and `NoteHistoryRepository.findAllByNoteId` (`:84-88`) filters that table by the note identifier
  // and by the caller's name and NOTHING else. That mechanism is exactly what F44 measured as not holding on the
  // live table, and a harness row cannot close a backend mechanism by throwing inside it: the cause waits for the
  // read-only `psql` over `note_history` and `pg_trigger` that `ASK 249` option A names, and that read is the owner's
  // hand alone. So the number is PRINTED, with its evidence -- 0 cookie, 0 header, 0 token, 0 response body, only the
  // request paths this harness already counts and the app's own console sentences -- and the row goes on asserting
  // everything THIS run can answer by itself: `contentSaves`, the two `Save action triggered!` lines, the app's own
  // refusal sentence, 0 notification, and 0 write beyond the first save. 0 leftover buys this row a green: the number
  // it prints is this run's own before / after pair, taken over its own save.
  // AND THE OLD SENTENCE OF THIS BLOCK, kept standing and quoted rather than quietly reworded: it said "the cause
  // waits for the read-only `psql` over `note_history` and `pg_trigger` that `ASK 249` option A names, and that read
  // is the owner's hand alone". His word "Run those, you are allowed" opened that read to this hand for two
  // statements, and those statements answered: `count(*)` over `note_history` for this very note = **490**, and
  // `after_note_update` present with `tgenabled = O` (`docs/PUBLISH-PLAN.md` sec 58 writes both). So the shipped
  // trigger is NOT missing on the live database, and the number this row reads as `50` is not that note's count of
  // saved states. The probe added by `ASK 253` option A prints both halves below so the fork is measured and not
  // argued: what Quasar's bottom line says, and what the backend answered in the very same read.
  const deltaOfThisSave = readingAfterFirstSave.pagerTotal - readingBeforeFirstSave.pagerTotal;
  const apiDeltaOfThisSave = readingAfterFirstSave.apiTotalElements - readingBeforeFirstSave.apiTotalElements;
  const shippedMechanismAnswer =
    deltaOfThisSave === 1 ? 'the shipped plus one holds' : 'NOT the shipped plus one of createSchema.SQL:539';
  const measuredSavedVersionDelta =
    `MEASURED, NOT ASSERTED (ASK 249 option B + ASK 253 option A probe -- F44 stays open): this run's save moved the ` +
    `pager total by ${deltaOfThisSave} ${shippedMechanismAnswer} and moved the backend's own totalElements by ` +
    `${apiDeltaOfThisSave}. BEFORE this save -- pager line "${readingBeforeFirstSave.pagerLine}", pager total ` +
    `${readingBeforeFirstSave.pagerTotal}, backend totalElements ${readingBeforeFirstSave.apiTotalElements}, ` +
    `.q-table__bottom elements in the dialog ${readingBeforeFirstSave.bottomsInDialog}. AFTER this save -- pager ` +
    `line "${readingAfterFirstSave.pagerLine}", pager total ${readingAfterFirstSave.pagerTotal}, backend ` +
    `totalElements ${readingAfterFirstSave.apiTotalElements}, .q-table__bottom elements ` +
    `${readingAfterFirstSave.bottomsInDialog}. contentSaves of this run: ${JSON.stringify(contentSaves)}. Writes ` +
    `since setup: ${JSON.stringify(writes.slice(writesAtSetup))}. App sentences naming the save: ` +
    `${JSON.stringify(logs.filter((logLine) => logLine.includes('Save action') || logLine.includes('handleSave')))}. ` +
    `This run typed the marker ${SECOND_MARKER} into the note's own editor.`;

  console.info(measuredSavedVersionDelta);
  test.info().annotations.push({
    type: 'measured-not-asserted (F44 open): saved-version delta of this run',
    description: measuredSavedVersionDelta,
  });
  expect(contentSaves).toHaveLength(1);

  // SAVE 2 -- the same note, the same text, 0 character typed in between. Nothing is pressed twice in a row here on
  // purpose: the row is about the SECOND save, so the second press is what is measured and not the first.
  await menuCommand(page, WORD.groupNote, WORD.save);

  // THE SKIP, asserted three ways and not inferred from 0 timeout. 1) Both presses reached the app's own handler --
  // `handleSaveNote` logs `Save action triggered!` before it asks anything. 2) The app logged its own refusal sentence.
  // 3) The app painted 0 notification, which is what the measurement says it does and is worth an assertion because a
  // reader of the baseline row would otherwise expect a message on the screen.
  expect(logs.filter((line) => line === 'log Save action triggered!')).toHaveLength(2);
  expect(logs).toContain('warning handleSave() - still the same content - skipping');
  await expect(page.locator('.q-notification')).toHaveCount(0);

  // AND THE TWO THINGS THE SKIPPED SAVE DID NOT MAKE: no request of any kind, and no second saved version.
  const readingAfterSecondSave = await savedVersionTotal(page);
  const writesSinceSetup = writes.slice(writesAtSetup);

  expect(contentSaves).toHaveLength(1);
  expect(readingAfterSecondSave.pagerTotal).toBe(readingAfterFirstSave.pagerTotal);
  expect(writesSinceSetup).toHaveLength(1);

  // The note is put back DELETE-MARKED -- the state the test above leaves it in and the state this harness's own scratch
  // rule keeps it in -- by the app's own delete and its own Confirm.
  await note.click();

  const removed = waitForWrite(page, 'DELETE', '/api/notes/');

  await menuCommand(page, WORD.groupNote, WORD.del);
  await confirmDialog(page);
  await removed;

  // THE MARKED ROW AND NOT AN ABSENT ONE, because this test is not the test above and the difference is the tick, not
  // the delete. The test above reloads before its delete (`reloadOntoScratchNotes`), and a reload resets
  // `src/stores/trashStore.ts` -- so its notes panel has its show-deleted tick OFF and its deleted row simply leaves the
  // table, which is why `toBeHidden()` is the right claim THERE. This test never reloads after it presses its own
  // `showMarkedNotes`, so its notes panel still has the tick ON and the row it just deleted STAYS ON SCREEN wearing the
  // app's own marking. Measured the hard way: the first live run of this block was red on exactly this line, and the
  // probe that followed it (`C:/msys64/tmp/p8_r1112_row9_probe4.cjs`, output `p8_r1112_probe_out4.txt`) says why the
  // count is not simply 1 -- the browse page carries TWO notes tables, and after a delete with the tick on it answers
  // `all_marked=2 filtered=2 visible_marked=1`: ROW 0 `286 x 29` and ROW 1 `0 x 0`, both `tr.cursor-pointer.note-deleted`
  // of the same note in a `table.q-table`. So the assertion asks for the VISIBLE one, which is the row a user sees, and
  // names the marking it must wear.
  await expect(page.locator('tr.note-deleted:visible').filter({ hasText: SCRATCH_NOTE })).toHaveCount(1);
});

/**
 * ROW 10 -- ADDED AT THE OWNER'S NEXT WORD. `ASK 141` ("what do I open next: row 10 (rename a note), row 11 (move a
 * note), row 12 (the unsaved guard on both paths), or door 3 (shape A / B / C)?", recommendation: **row 10, walked as a
 * rename-and-rename-back on `ZZ E2E Note` so it costs 0 new row and 0 new title**) and his answer, verbatim: **"Ok do it"**
 * (2026-11-11). The row it walks is `docs/baseline/smoke-ui.md` line 35: "**Rename note** (Alt+R or F2) | title updates in
 * table and editor expansion header".
 *
 * WHY THE WINDOW HAD TO BE OPENED FIRST, said plainly because it is the honest order of this hand. The first probe written
 * at this stop died before it touched a control (`C:/msys64/tmp/p8_r1113_rename_probe.cjs`, `p8_r1113_probe_out.txt` --
 * `Timeout 30000ms` waiting for the `Note` menu button), and `e2e/auth.spec.ts` answered **2 FAILED** with the browser
 * (TODAY THE SAME HOP NAMES THIS STACK'S OWN KEYCLOAK HOST -- its WSL address, read at run time by `keycloakHost`
 * in `e2e/helpers/session.ts`, on the owner's `ASK 211` answer "A" (14 Nov 2026). The host written on the next line
 * is what that 11 Nov run measured, and it stands here as the record of it rather than being rewritten.)
 * navigated to `localhost:8081/realms/notenode/protocol/openid-connect/auth`: the kept session was dead, the stack was not
 * (vite answered 200, `GET /check-auth` anonymous answered 401, Keycloak pid 11784 was up). That is HIS act, so it was put
 * as `ASK 142`, he logged in and closed the window himself, and `e2e/.auth/state.json` moved from `Nov 11 08:14` to
 * **`Nov 11 10:03`** (its NAME and TIMESTAMP read by `ls -l` only -- 0 byte of its content opened, printed, hashed or
 * rewritten here) and `auth.spec.ts` then answered **2 PASSED in 1.9 s**. Only then was the measurement taken.
 *
 * WHAT THE MEASUREMENT ANSWERED (the same probe re-run against the live session: `C:/msys64/tmp/p8_r1113_rename_probe.cjs`,
 * output `p8_r1113_probe_out2.txt`, stderr `p8_r1113_probe_err2.txt` EMPTY). `Note -> Rename` opens
 * `src/features/note/RenameNoteDialog.vue` headed **"Rename Note"** with its `New Title` input **prefilled with the title
 * the app is holding** (the first press prefilled `ZZ E2E Note`; after the rename, the second press prefilled the stamped
 * name -- so the input reads the row, not a copy). Confirm answers **`PATCH /api/notes/<id>/rename` at 200**, both times.
 * The two surfaces row 10 names both follow: the notes-table row's text went ` ZZ E2E Note` -> ` ZZ E2E Note renamed
 * 1794387834089` -> ` ZZ E2E Note` (286 px -> 309 px -> 286 px wide), and the editor's expansion header --
 * `src/components/DesktopLayout.vue` line 71, `<q-expansion-item ... :label="currentNote?.title">` -- answered the title at
 * **815 x 17** and followed the same three steps, with its 0 x 0 twin (the layout copy this page also mounts) carrying the
 * same text. 0 notification was painted; the app logged `Rename action triggered!` twice, `Rename confirmed: <title>`
 * twice and `Success` twice. The whole census was 4 writes on the ONE note he already ruled -- `.../restore` 200,
 * `.../rename` 200, `.../rename` 200, `DELETE` 200 -- **0 content save, 0 create, and the row was left DELETE-MARKED with
 * its ruled title**, which is the state he named.
 *
 * THE STAMPED NAME IS DELIBERATE, and so is its wording: `ZZ E2E Renamed <stamp>` CONTAINS `ZZ E2E` but NOT `ZZ E2E Note`,
 * so "the old title is gone from both surfaces" and "the new title is on both surfaces" are two different questions with
 * two different answers, instead of a substring matching itself. It is also a name this harness renames BACK before it
 * ends; if the run dies between the two renames, the scratch note is left under a name the owner never named, and that is
 * written here rather than left as a surprise.
 */

const RENAME = 'Rename';
const RENAME_HEADING = 'Rename Note';
const NEW_TITLE_INPUT = 'New Title';
const RENAMED_PREFIX = 'ZZ E2E Renamed';
const RENAMED_TITLE = `${RENAMED_PREFIX} ${Date.now()}`;

/**
 * THE TWO SURFACES ROW 10 NAMES, asked only of what is VISIBLE, for the reason row 9 already learned the hard way: this
 * page mounts a SECOND copy of the notes table and a second copy of the editor chrome, and a count that ignores visibility
 * answered `2` for a row that a user sees once (`C:/msys64/tmp/p8_r1112_row9_probe4.cjs`: `all_marked=2 filtered=2
 * visible_marked=1`, ROW 0 `286 x 29`, ROW 1 `0 x 0`). Here the editor's label is the same shape: `815 x 17` and a `0 x 0`
 * twin. `absentTitle` is asked in the same breath because a title that is supposed to be GONE is half of the claim.
 */
async function expectTitleOnScreen(page: Page, title: string, absentTitle: string): Promise<void> {
  const header = (name: string) => page.locator('.q-expansion-item .q-item__label:visible').filter({ hasText: name });

  await expect(page.locator('tr:visible').filter({ hasText: title })).toHaveCount(1);
  await expect(header(title)).toHaveCount(1);
  await expect(page.locator('tr:visible').filter({ hasText: absentTitle })).toHaveCount(0);
  await expect(header(absentTitle)).toHaveCount(0);
}

/** Open the app's own Rename dialog, prove what it says when it opens, and press its Confirm. THE WAIT FOR THE WRITE IS
 *  REGISTERED BEFORE THE PRESS, as every write in these specs is waited for. */
async function renameThroughTheApp(page: Page, newTitle: string): Promise<{ prefill: string; status: number }> {
  await menuCommand(page, WORD.groupNote, RENAME);

  const dialog = openDialog(page);

  await expect(dialog.locator('.text-h6')).toHaveText(RENAME_HEADING);

  const input = dialog.getByLabel(NEW_TITLE_INPUT, { exact: true });
  const prefill = await input.inputValue();
  const write = waitForWrite(page, 'PATCH', '/rename');

  await input.fill(newTitle);
  await confirmDialog(page);

  const answer = await write;

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  return { prefill, status: answer.status() };
}

test('row 10: a note is renamed through the app and renamed back, and the table cell and the editor header both follow the title', async ({
  page,
}) => {
  const renameWrites: string[] = [];
  const contentSaves: string[] = [];
  const creates: string[] = [];
  const logs: string[] = [];

  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) {
      const path = (request.url().split('?')[0] ?? '').replace(/^[a-z]+:\/\/[^/]+/, '');
      const entry = `${request.method()} ${path}`;

      if (request.method() === 'PATCH' && path.endsWith('/rename')) {
        renameWrites.push(entry);
      } else if (request.method() === 'POST') {
        creates.push(entry);
      } else if (request.method() === 'PATCH' && path.includes('/api/notes/') && !path.endsWith('/restore')) {
        // A CONTENT save is `PATCH /api/notes/{id}` with nothing after the identifier. Both writes this row makes
        // (`/rename`) and the write the setup may need (`/restore`, `noteService.ts`) name themselves, so neither is
        // counted here and 0 subtraction happens later.
        contentSaves.push(entry);
      }
    }
  });

  page.on('console', (message) => {
    logs.push(`${message.type()} ${message.text()}`);
  });

  await openSignedIn(page);
  await ensureScratchFolder(page);
  await selectTreeRow(page, SCRATCH_FOLDER);

  await showMarkedNotes(page);

  const rowIsThere = await notesRowPresent(page, SCRATCH_NOTE);
  const rowIsMarked = rowIsThere && (await notesRowIsMarked(page, SCRATCH_NOTE));

  if (rowIsMarked) {
    await markedNotesRow(page, SCRATCH_NOTE).click();

    const restored = waitForWrite(page, 'PATCH', '/restore');

    await menuCommand(page, WORD.groupNote, WORD.restore);

    const restoredAnswer = await restored;

    if (!restoredAnswer.ok()) {
      throw new Error(
        `Note -> Restore answered ${restoredAnswer.status()} for ${SCRATCH_NOTE}: ` + `${await refusalWords(page)}`,
      );
    }
  }

  if (!rowIsThere) {
    throw new Error(
      `Row 10 has no subject: no ${SCRATCH_NOTE} row was found on the notes table of ${SCRATCH_FOLDER}. ` +
        'The tests above are the ones that make that note; this file was run against an empty scratch.',
    );
  }

  const note = notesRow(page, SCRATCH_NOTE);

  await expect(note).toBeVisible();

  // THE NOTE IS OPENED, not merely picked: `handleRenameNote` asks `editor.openNote()` and opens 0 dialog when nothing is
  // open, and the expansion header this row asserts is the EDITOR panel's header.
  await note.click();

  await expect(page.locator('#vditor .vditor-ir .vditor-reset')).toBeVisible();

  // BOTH SURFACES, BEFORE ANYTHING IS WRITTEN.
  await expectTitleOnScreen(page, SCRATCH_NOTE, RENAMED_PREFIX);

  // RENAME 1 -- the dialog must arrive holding the title the app already has.
  const firstRename = await renameThroughTheApp(page, RENAMED_TITLE);

  expect(firstRename.prefill).toBe(SCRATCH_NOTE);
  expect(firstRename.status).toBe(200);
  expect(renameWrites).toHaveLength(1);

  await expectTitleOnScreen(page, RENAMED_TITLE, SCRATCH_NOTE);

  // RENAME 2 -- back to the name he named. The prefill of THIS dialog is the proof the app reads the row it is holding:
  // it must arrive holding the stamped name, not the one it started with.
  const secondRename = await renameThroughTheApp(page, SCRATCH_NOTE);

  expect(secondRename.prefill).toBe(RENAMED_TITLE);
  expect(secondRename.status).toBe(200);
  expect(renameWrites).toHaveLength(2);
  expect(creates).toEqual([]);
  expect(contentSaves).toEqual([]);
  expect(logs.filter((line) => line === 'log Rename action triggered!')).toHaveLength(2);
  expect(logs.filter((line) => line === 'log Success')).toHaveLength(2);
  await expect(page.locator('.q-notification')).toHaveCount(0);

  await expectTitleOnScreen(page, SCRATCH_NOTE, RENAMED_PREFIX);

  // BACK TO THE STATE HE RULED: delete-marked, by the app's own `Delete` and its own Confirm, wearing its ruled title.
  await note.click();

  const removed = waitForWrite(page, 'DELETE', '/api/notes/');

  await menuCommand(page, WORD.groupNote, WORD.del);
  await confirmDialog(page);
  await removed;

  await expect(page.locator('tr.note-deleted:visible').filter({ hasText: SCRATCH_NOTE })).toHaveCount(1);
  await expect(page.locator('tr.note-deleted:visible').filter({ hasText: RENAMED_PREFIX })).toHaveCount(0);
  expect(renameWrites).toHaveLength(2);
  expect(contentSaves).toEqual([]);
});

/* ------------------------------------------------------------------ *
 * ROW 11 -- ADDED AT THE OWNER'S NEXT WORD. `ASK 143` ("which one do I open next: row 11 (move a note) or row 12 (the
 * unsaved-changes guard on both paths)?", recommendation: ROW 11, because it is next in the walk order and because it can
 * be walked as one move out and one move back on rows he already ruled scratch) and his answer, verbatim: "ok do it"
 * (2026-11-11). The row it walks is `docs/baseline/smoke-ui.md` line 36: "**Move note** (menu Note -> Move) | second tree
 * opens; picking a node moves the note, selection follows (`findAndSelectNode`). **Known defect D-1: that tree is a second
 * copy the node CRUD never patches -- use `Node -> Refresh` first (fixed for real by P4.4's `treeStore`)**".
 *
 * `ASK 144` HAD TO BE PUT FIRST, AND IT IS THE HONEST ORDER OF THIS HAND. The first `e2e/auth.spec.ts` run of this stop
 * (THE SAME NOTE AS THE ONE ABOVE THIS FILE'S OTHER HISTORICAL READING: the hop names this stack's own Keycloak host
 * today, read at run time -- the host on the next line is what 11 Nov measured and it is kept as that record.)
 * answered 2 FAILED with the browser navigated to `localhost:8081/realms/notenode/protocol/openid-connect/auth` while the
 * stack was alive (vite 200, `GET /check-auth` anonymous 401, keycloak 11784 up): the kept session had died a SECOND time
 * today (`Nov 11 08:14` -> made at 10:03 -> dead by 12:34). Only HE can re-run it, so it was put as `ASK 144` ("will you
 * run the login again?"), he answered "yes I can login again", this hand launched the window his own harness names
 * (`CAPTURE_COMMAND`, backgrounded, launcher pid left alive on purpose so HIS window close is what writes the file), he
 * logged in, closed it, and `e2e/.auth/state.json` moved **`Nov 11 10:03` -> `Nov 11 13:03`** (1,839 -> 1,838 bytes; NAME
 * and TIMESTAMP read by `ls -l` only, 0 byte of content opened / printed / hashed / rewritten). `auth.spec.ts` then
 * answered **2 PASSED in 2.2 s**. **`requireSignedIn` is still the open harness finding -- fourth stop running, 0 line
 * changed.**
 *
 * THE MEASUREMENT, FOUR PROBES AND 0 ASSERTION IN ANY OF THEM (`C:/msys64/tmp/p8_r1116_move_probe.cjs` ->
 * `p8_r1116_probe_out.txt`, `move_probe2.cjs` -> `probe_out2.txt`, `move_probe3.cjs` -> `probe_out3.txt`,
 * `move_probe4.cjs` -> `probe_out4.txt`; the last three each carry their own `_err` capture and 1 of them carries its own
 * death). 1. `Note -> Move` opens `src/features/note/MoveNoteDialog.vue` headed "Move Note" with the copy "Please select
 * the Node where you want to move this note." and its Cancel / Confirm pair. Over a LIVE note the `Move` entry is NOT
 * greyed -- the only dark entry of the `Note` group then is `Restore`; over a DELETE-MARKED note `Rename` / `Move` /
 * `Save` / `Delete` are all dark and `New` / `History` / `Restore` / `Properties` are live. That is `menuGroups.ts`'s claim
 * about the dark entry read off the running app, not inherited from its prose. 2. THE DIALOG'S TREE IS THE SIDEBAR'S OWN
 * TREE, AND IT ARRIVES COLLAPSED (D-1 read as the app now is, not as this baseline row's warning says it was): at open the
 * dialog answers TWO rows -- the sidebar's two roots `ZZ E2E` and `NoteNode Documentation`, both `aria-expanded="false"`,
 * 180 px wide -- and the harness's own `ZZ E2E Child` is NOT in that dialog at all, because `MoveNoteDialog.vue` binds
 * `:nodes`, `node-key` and `:selected` and NO `:expanded`, and QTree renders a row's children only under a parent that is
 * open THERE. Expanding the parent inside the dialog adds `ZZ E2E Child` (147 px) and nothing else; the pick then marks
 * that row `aria-selected="true"` and logs `onMoveNoteSelect key: <uuid>`. 0 `Node -> Refresh` was pressed anywhere in
 * this walk, and a folder this harness made itself was offered -- which is the half D-1 used to need the workaround for.
 * 3. THE MOVE ITSELF: Confirm answers `PATCH /api/notes/<id>/move/<newParentId>` at 200 carrying the row back, then the
 * app logs `Moving currentNote id = ... --> to moveNoteNodeSelected = <uuid>`, `Move success:`, `findAndSelectNode node:
 * <uuid> note: <id>` and `onNodeSelect key: <uuid>`. The SIDEBAR's own marking then sits on `ZZ E2E Child`
 * (`aria-selected="true"` on its header, the `ZZ E2E` header answering `false`) and the notes table holds the moved note as
 * its own selected row (`tr.selected`, 286 px, 1 visible copy). 4. THE ANSWER WITH NOTHING TO WRITE: picking the folder the
 * note is ALREADY under answers 204, the app logs "Nothing written: this note is already under the folder that was
 * picked.", `findAndSelectNode` runs 0 times, the selection does not move, and the request address is the SAME one the
 * previous 200 used. Picking NOTHING and pressing Confirm answers a native alert "Please select a node on which to move
 * !" with 0 request and the dialog closed, and pressing `Move` when NO note is open answers NOTHING at all -- 0 dialog, 0
 * request, 0 alert, because `handleMoveNote` asks `editor.openNote()` before it opens anything (that last one learned the
 * hard way: this test first put its no-pick step below its own reload and answered 0 dialog there). Census of the
 * measurement run: `move/<child>` 200, `move/<parent>` 200, the same
 * address 204, `move/<child>` 200, `move/<parent>` 200, `DELETE /api/notes/<id>` 200 -- 0 content save, 0 create, and the
 * note left DELETE-MARKED under `ZZ E2E` with its ruled title.
 *
 * WHAT THIS TEST WRITES, AND WHAT IT LEAVES. 3 `move/` requests on ONE note he already ruled (`ZZ E2E Note`, the note
 * `docs/P6-E2E-PLAN.md` section 7 names and he ruled DELETE-MARKED -- "Yes it is ok, leave it"), 1 of them answering 204
 * with nothing behind it; 0 new note row, 0 new title, 0 new folder, 0 new attachment row. The destination is the harness's
 * own `ZZ E2E Child` (the row `e2e/treeCrud.spec.ts` makes, marks and restores), never one of the owner's folders -- the
 * app's other root `NoteNode Documentation` is READ by this walk and written by nothing in it. The note is put back
 * DELETE-MARKED by the app's own `Delete` and its own Confirm, as the two tests above it do. 0 `psql`, 0 SQL, 0 purge, 0
 * `git rm`, 0 disk delete, 0 response body read -- method, path and STATUS only.
 * ------------------------------------------------------------------ */

/** The words the app itself uses for this act, read from `src/i18n/messages.ts` (en side): `menu.note.move.label`,
 *  `dialog.note.move.label`, `dialog.note.moveTarget.copy`. */
const MOVE = 'Move';
const MOVE_HEADING = 'Move Note';
const MOVE_COPY = 'Please select the Node where you want to move this note.';
const MOVE_NO_TARGET_ALERT = 'alert Please select a node on which to move !';
const MOVE_NOTHING_WRITTEN = 'log Nothing written: this note is already under the folder that was picked.';

/** The anchored row-name pattern `helpers/scratch.ts` uses for its own tree rows. Its `wholeLabel` is PRIVATE to that
 *  file, so the pattern is restated here rather than opened up: a tree row's accessible name is its label plus, when the
 *  delete has marked it, one `Deleted` badge -- and nothing else. A bare substring match would let `ZZ E2E` answer for
 *  `ZZ E2E Child`, which is the same trap `wholeLabel` was written to close. */
function treeName(name: string): RegExp {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return new RegExp(`^${escaped}( ${WORD.deletedBadge})?$`);
}

/** One row of the Move dialog's OWN tree. The dialog renders a second tree WHILE the sidebar's is still on the page -- the
 *  same array, a second `q-tree` over it -- so every dialog act is scoped to the dialog that is visible. Measured: with the
 *  dialog open the page answers 5 tree rows, the sidebar's 3 and the dialog's 2. Typed off `openDialog` rather than by
 *  importing `Locator` into this file, because this block is APPENDED and 0 committed line of this file's import list is
 *  moved by it. */
function dialogTreeRow(dialog: ReturnType<typeof openDialog>, name: string) {
  return dialog.getByRole('treeitem', { name: treeName(name) }).first();
}

/** Open a row's children INSIDE the dialog. Idempotent, the same way `helpers/scratch.ts`'s own `expandTreeRow` is,
 *  because a QTree keeps its expansion while it stays mounted and a second open in the same page load may already hold it
 *  -- which is why the "it was collapsed" assertion below is asked ONCE, on the first open of a fresh page, where it was
 *  measured, and not on every open. */
async function expandDialogRow(dialog: ReturnType<typeof openDialog>, name: string): Promise<void> {
  const arrow = dialogTreeRow(dialog, name).locator('.q-tree__arrow');

  if ((await arrow.count()) === 0) {
    return;
  }

  const klass = (await arrow.getAttribute('class')) ?? '';

  if (!klass.includes('q-tree__arrow--rotate')) {
    await arrow.click();
  }
}

/**
 * Is one entry of the `Note` group greyed out RIGHT NOW? Asked of the running app, because this row's whole act depends on
 * the answer and because it differs between a live note and a delete-marked one: `menuGroups.ts` says `Move` has no other
 * opener -- no keystroke, no second route -- so the dark entry IS the whole refusal for it. Quasar marks a dark entry with
 * `q-item--disabled` on the `q-item`, measured in `p8_r1116_move_probe4.cjs`. THE GROUP IS `Note` AND NOT `Node`: the
 * `Node` group carries its own `Move` entry (item 26's folder move), and reading the wrong one is this hand's own second
 * red.
 */
async function noteEntryIsDark(page: Page, entry: string): Promise<boolean> {
  await groupButton(page, WORD.groupNote).click();

  const item = page.locator('.q-menu:visible .q-item').filter({ hasText: entry }).first();
  const klass = (await item.getAttribute('class')) ?? '';

  await page.keyboard.press('Escape');

  return klass.includes('disabled');
}

/**
 * THE ACT THIS ROW NAMES, opened and confirmed through the app. THE WAIT FOR THE WRITE IS REGISTERED BEFORE THE PRESS, as
 * every write in these specs is waited for. It hands back the ANSWER's status and its path, because this walk has to show
 * that its two writes went to TWO DIFFERENT folders and that the "already there" answer carries the SAME address as the
 * write that put the note there -- and 0 uuid is read from anywhere but the request the app itself made.
 */
async function moveNoteTo(
  page: Page,
  expandUnder: string | null,
  target: string,
  startsCollapsed = false,
): Promise<{ status: number; path: string }> {
  const dialog = openDialog(page);

  await menuCommand(page, WORD.groupNote, MOVE);

  await expect(dialog.locator('.text-h6')).toHaveText(MOVE_HEADING);
  await expect(dialog.locator('p').first()).toHaveText(MOVE_COPY);

  if (expandUnder !== null) {
    if (startsCollapsed) {
      await expect(dialogTreeRow(dialog, target)).toHaveCount(0);
    }

    await expandDialogRow(dialog, expandUnder);
  }

  const targetRow = dialogTreeRow(dialog, target);

  await expect(targetRow).toHaveCount(1);

  const write = waitForWrite(page, 'PATCH', '/move/');

  await targetRow.click();
  await confirmDialog(page);

  const answer = await write;

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  return {
    status: answer.status(),
    path: (answer.url().split('?')[0] ?? '').replace(/^[a-z]+:\/\/[^/]+/, ''),
  };
}

test("row 11: a note is moved into the harness's own child folder and back, the Move dialog reads the sidebar's own tree, and the selection follows the write with 0 Refresh press", async ({
  page,
}) => {
  const moveRequests: string[] = [];
  const moveStatuses: number[] = [];
  const contentSaves: string[] = [];
  const creates: string[] = [];
  const logs: string[] = [];
  const alerts: string[] = [];

  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) {
      const path = (request.url().split('?')[0] ?? '').replace(/^[a-z]+:\/\/[^/]+/, '');
      const entry = `${request.method()} ${path}`;

      if (request.method() === 'PATCH' && path.includes('/move/')) {
        moveRequests.push(entry);
      } else if (request.method() === 'POST') {
        creates.push(entry);
      } else if (
        request.method() === 'PATCH' &&
        path.includes('/api/notes/') &&
        !path.endsWith('/restore') &&
        !path.endsWith('/rename') &&
        !path.includes('/move/')
      ) {
        // The classifier row 10 grew after its own red, and it keeps learning the same lesson: a CONTENT save is
        // `PATCH /api/notes/{id}` with nothing after the identifier, so the setup's `/restore` and this row's
        // `/move/<uuid>` name themselves out instead of being subtracted later.
        contentSaves.push(entry);
      }
    }
  });

  page.on('response', (response) => {
    if (response.request().method() === 'PATCH' && response.url().includes('/move/')) {
      moveStatuses.push(response.status());
    }
  });

  page.on('console', (message) => {
    logs.push(`${message.type()} ${message.text()}`);
  });

  page.on('dialog', async (dialog) => {
    alerts.push(`${dialog.type()} ${dialog.message()}`);
    await dialog.dismiss();
  });

  await openSignedIn(page);
  await ensureScratchFolder(page);

  // THE DESTINATION, READ AND NOT ASSUMED. `ensureScratchChild` makes the row when it is missing and RESTORES it when a run
  // that died halfway left it delete-marked; against the state he ruled (`ZZ E2E Child` LIVE) it writes nothing. It is the
  // folder this harness made in `e2e/treeCrud.spec.ts`, and it is the only destination this walk is entitled to use.
  await ensureScratchChild(page);

  await selectTreeRow(page, SCRATCH_FOLDER);
  await showMarkedNotes(page);

  const rowIsThere = await notesRowPresent(page, SCRATCH_NOTE);
  const rowIsMarked = rowIsThere && (await notesRowIsMarked(page, SCRATCH_NOTE));

  if (rowIsMarked) {
    await markedNotesRow(page, SCRATCH_NOTE).click();

    const restored = waitForWrite(page, 'PATCH', '/restore');

    await menuCommand(page, WORD.groupNote, WORD.restore);

    const restoredAnswer = await restored;

    if (!restoredAnswer.ok()) {
      throw new Error(
        `Note -> Restore answered ${restoredAnswer.status()} for ${SCRATCH_NOTE}: ` + `${await refusalWords(page)}`,
      );
    }
  }

  if (!rowIsThere) {
    throw new Error(
      `Row 11 has no subject: no ${SCRATCH_NOTE} row was found on the notes table of ${SCRATCH_FOLDER}. ` +
        'The tests above are the ones that make that note; this file was run against an empty scratch.',
    );
  }

  const note = notesRow(page, SCRATCH_NOTE);

  await expect(note).toBeVisible();

  // THE NOTE IS OPENED, not merely picked: `handleMoveNote` runs inside the shared unsaved-changes guard and opens 0 dialog
  // unless `editor.openNote()` answers a note.
  await note.click();

  await expect(page.locator('#vditor .vditor-ir .vditor-reset')).toBeVisible();

  // THE DOOR OF THIS ROW IS OPEN OVER A LIVE NOTE -- measured, not inherited from `menuGroups.ts`'s prose.
  expect(await noteEntryIsDark(page, MOVE)).toBe(false);

  // MOVE 1 -- OUT TO THE CHILD, and with it the shape of the dialog's tree asked where it was measured: a fresh page, two
  // roots, the child ABSENT until its parent is opened inside the dialog.
  const movedOut = await moveNoteTo(page, SCRATCH_FOLDER, SCRATCH_CHILD, true);

  expect(movedOut.status).toBe(200);
  expect(moveStatuses).toEqual([200]);

  // SELECTION FOLLOWS THE WRITE, and it follows it through the app's own jump: `findAndSelectNode` ran, and the SIDEBAR's
  // own row marking moved -- 0 `Node -> Refresh` press, which is what D-1's workaround used to demand.
  expect(logs.filter((line) => line.startsWith('log findAndSelectNode node:'))).toHaveLength(1);
  await expect(treeRow(page, SCRATCH_CHILD)).toHaveAttribute('aria-selected', 'true');
  await expect(treeRow(page, SCRATCH_FOLDER)).toHaveAttribute('aria-selected', 'false');
  await expect(page.locator('tr:visible').filter({ hasText: SCRATCH_NOTE })).toHaveCount(1);
  await expect(page.locator('tr:visible').filter({ hasText: SCRATCH_NOTE })).toHaveClass(/selected/);

  // THE SAME PICK, ONE MORE TIME -- the answer with NOTHING to write: the same address, 204, 0 jump, the selection not
  // moving, and the app's own sentence about why nothing happened.
  const alreadyThere = await moveNoteTo(page, SCRATCH_FOLDER, SCRATCH_CHILD);

  expect(alreadyThere.status).toBe(204);
  expect(alreadyThere.path).toBe(movedOut.path);
  expect(moveStatuses).toEqual([200, 204]);
  expect(logs.filter((line) => line === MOVE_NOTHING_WRITTEN)).toHaveLength(1);
  expect(logs.filter((line) => line.startsWith('log findAndSelectNode node:'))).toHaveLength(1);
  await expect(treeRow(page, SCRATCH_CHILD)).toHaveAttribute('aria-selected', 'true');

  // AND BACK -- a DIFFERENT `move/` address, the same 200, and the selection returning the way it left.
  const movedBack = await moveNoteTo(page, null, SCRATCH_FOLDER);

  expect(movedBack.status).toBe(200);
  expect(movedBack.path).not.toBe(movedOut.path);
  expect(moveRequests).toHaveLength(3);
  expect(moveRequests.every((entry) => entry.startsWith('PATCH '))).toBe(true);
  expect(moveStatuses).toEqual([200, 204, 200]);
  expect(logs.filter((line) => line.startsWith('log findAndSelectNode node:'))).toHaveLength(2);
  await expect(treeRow(page, SCRATCH_FOLDER)).toHaveAttribute('aria-selected', 'true');
  await expect(treeRow(page, SCRATCH_CHILD)).toHaveAttribute('aria-selected', 'false');

  // NO PICK, NO WRITE: the dialog opens holding nothing (`handleMoveNote` clears the target before it opens anything), and
  // Confirm answers the app's own alert and 0 request. Asked HERE, while a note is still open -- this step sat below the
  // reload read at its first writing and answered 0 dialog painted, which is the app's own refusal in `handleMoveNote`:
  // 0 note open means 0 Move dialog and 0 request, and that is now asserted below instead of being tripped over.
  const movesBeforeRefusal = moveRequests.length;

  await menuCommand(page, WORD.groupNote, MOVE);

  const emptyMoveDialog = openDialog(page);

  await expect(emptyMoveDialog.locator('.text-h6')).toHaveText(MOVE_HEADING);
  await confirmDialog(page);

  expect(alerts).toEqual([MOVE_NO_TARGET_ALERT]);
  expect(moveRequests).toHaveLength(movesBeforeRefusal);
  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  // THE NOTE IS IN THE FOLDER THE SERVER SAYS IT IS IN: the harness's own reload helper asks a fresh folder read, the note
  // row answers LIVE under `ZZ E2E`, and it carries no delete marking -- so the folder it is filed under is the backend's
  // answer and not this client's copy.
  await reloadOntoScratchNotes(page);

  expect(await notesRowPresent(page, SCRATCH_NOTE)).toBe(true);

  await showMarkedNotes(page);

  await expect(markedNotesRows(page, SCRATCH_NOTE)).toHaveCount(0);

  // AND THE OTHER HALF OF THAT REFUSAL, measured the hard way at this stop: a reload ends the editor's note, and
  // `handleMoveNote` opens NOTHING when `editor.openNote()` answers nothing -- no dialog, no request, no alert.
  const movesBeforeReloadRefusal = moveRequests.length;

  await menuCommand(page, WORD.groupNote, MOVE);

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);
  expect(moveRequests).toHaveLength(movesBeforeReloadRefusal);
  expect(alerts).toEqual([MOVE_NO_TARGET_ALERT]);

  // BACK TO THE STATE HE RULED: DELETE-MARKED, by the app's own `Delete` and its own Confirm, under `ZZ E2E`, wearing its
  // ruled title -- and the `Move` entry then DARK over it, which is the whole refusal this app has for a marked note.
  await notesRow(page, SCRATCH_NOTE).click();

  const removed = waitForWrite(page, 'DELETE', '/api/notes/');

  await menuCommand(page, WORD.groupNote, WORD.del);
  await confirmDialog(page);
  await removed;

  await expect(page.locator('tr.note-deleted:visible').filter({ hasText: SCRATCH_NOTE })).toHaveCount(1);

  // AND THE MARKED ROW IS PICKED AGAIN BEFORE THE ENTRY IS READ -- the way it was measured. Asked at this hand's own red:
  // straight after the app's own Delete the row still DRESSES as deleted (`tr.note-deleted`, its `Deleted` status cell,
  // the table's own tick) but the app's own account of the pick -- `notesStore.selected[0]` paired with
  // `editorStore.currentNote` in `src/features/trash/deletedSelection.ts`'s `noteActionIsBlocked` -- no longer names it,
  // and the entry stays live. Clicking the marked row is what puts it back in that account, and `Move` then answers dark.
  await markedNotesRow(page, SCRATCH_NOTE).click();

  expect(await noteEntryIsDark(page, MOVE)).toBe(true);

  // THE CENSUS: 3 `move/` requests on ONE note he already ruled, answering 200 / 204 / 200; 0 content save, 0 create, 0
  // notification; the app's own opener logged five times (3 writes, 1 no-pick Confirm, 1 open that opened nothing) and its
  // own jump exactly twice -- once per write that wrote something.
  expect(contentSaves).toEqual([]);
  expect(creates).toEqual([]);
  expect(logs.filter((line) => line === 'log Move action triggered!')).toHaveLength(5);
  expect(logs.filter((line) => line === 'log ConfirmMoveNote triggered !')).toHaveLength(4);
  expect(logs.filter((line) => line.startsWith('log onMoveNoteSelect key:'))).toHaveLength(3);
  await expect(page.locator('.q-notification')).toHaveCount(0);
});

// THE TWO NAMES THIS BLOCK ASKS `helpers/scratch.ts` FOR THAT ITS OWN IMPORT LIST DOES NOT CARRY -- `SCRATCH_CHILD` and
// `ensureScratchChild` (the destination, and the read that proves it is there and live) and `treeRow` / `groupButton` (the
// sidebar row whose marking this row asserts, and the menu button the grey-out is read from). They are added HERE, as an
// APPEND, because this file's rule at this stop is APPEND ONLY and 0 committed line of it is moved: an import declaration
// is legal at module top level anywhere in the module, and prettier / eslint / vue-tsc were all run against this shape
// before it was committed.
import { SCRATCH_CHILD, ensureScratchChild, groupButton, treeRow } from './helpers/scratch';

/* ------------------------------------------------------------------ *
 * ROW 12 -- ADDED AT THE OWNER'S NEXT WORD, AND IT IS THE LAST WRITE ROW OF THE 22-STEP WALK. `ASK 145` ("do I open row 12
 * (the unsaved-changes guard on both paths) or door 3 (shape A / B / C)?") was answered by him "Do both", which this hand
 * read as an ORDER and not a licence: row 12 first, because it needs a ruling before a line of it can be walked, and door
 * 3 after it, because its shape (A / B / C) is his to name. `ASK 146` ("what is the name of the second note row that row 12
 * needs?", recommendation `ZZ E2E Note B` under `ZZ E2E`, delete-marked at the end) was answered by him, verbatim: "yes".
 * `ASK 148` THEN HAD TO BE PUT, AND HIS WORD IS "Yes": the name `ZZ E2E Note B` STARTS WITH `ZZ E2E Note`, and every
 * committed notes-table locator in this harness is a bare substring match -- `helpers/scratch.ts` says it of its own
 * `notesRow`: "there is exactly one such note in this harness's scratch" -- so the second row answered for the first at
 * `noteSave.spec.ts` 119 / 203 / 488 and at `uiRead.spec.ts` 184, whether it stood LIVE or DELETE-MARKED. The name is
 * therefore `ZZ E2E Guard` from `ASK 148` on, and the row that already stood LIVE under the old title was put under the
 * new one through the app's OWN Rename (`PATCH /api/notes/33bea291-5adf-4dd6-a52b-e54a87fbfaf0/rename` 200,
 * `C:/msys64/tmp/p8_r1125_rename_repair_probe.cjs`) -- 0 committed line of any test was rewritten for it.
 * The row it walks is `docs/baseline/smoke-ui.md` line 37 -- the guard walked on BOTH paths, row click AND checkbox tick,
 * Discard and Cancel on each, with one un-tick -- and the baseline's own warning that walking it wrote a real note row
 * before (`afdef08b-...`, `empty`, kept) is the reason the second note was ASKED for and not invented.
 *
 * THE MEASUREMENT, TWO PROBES, 0 ASSERTION IN EITHER (`C:/msys64/tmp/p8_r1117_guard_probe.cjs` -> `p8_r1117_probe_out.txt`,
 * `p8_r1117_guard_probe2.cjs` -> `p8_r1117_probe_out2.txt`). The guard is ONE dialog for every route that can throw away
 * work in progress (`src/features/note/useUnsavedChangesGuard.ts`): heading "Unsaved Changes", message "You have unsaved
 * changes. Do you want to discard them?", buttons Discard and Cancel, `persistent: true` so neither ESC nor a click
 * outside closes it, and on Cancel it logs "User rejected action due to unsaved changes.". It FIRES ON BOTH PATHS. The
 * four answers, read as the running app paints them:
 *   ROW + Cancel  -- 0 tick appears, the editor keeps the dirty note, the expansion header stays on it, 0 request.
 *   ROW + Discard -- the dirty note is dropped WITHOUT a save, the other note loads, its row carries the `selected` class
 *                    and its own tick.
 *   TICK + Cancel -- the tick the table was about to draw NEVER appears, and nothing loads. `QTable` draws its ticks from
 *                    the selection the store already has, so refusing to write the proposed selection IS the un-tick
 *                    (`GuardOptions.onDiscardRejected`, `quasar .../table-row-selection.js`).
 *   TICK + Discard-- the tick appears, the note loads, still 0 write.
 * And the two clean-editor answers the baseline leans on (`P4.5a`, which closed D-5 and retired the old "click the row, not
 * the checkbox" workaround): a ROW click and a CHECKBOX tick with nothing dirty both LOAD the note and raise 0 dialog; an
 * UN-TICK is not an action at all -- 0 dialog, the selection clears, and the note already open on screen stays open.
 * THE WRITE CENSUS OF THE MEASUREMENT RUN WAS EMPTY: a dirty note was thrown away FOUR times and the app was asked 0 save.
 *
 * THE ONE READING THAT HAD TO BE DONE TWICE, AND IT IS A FINDING WORTH KEEPING. The first probe asked the row tick through
 * the raw DOM -- `input[type=checkbox].checked` -- and it answered `false` on a row the app itself had just selected
 * (`cls "selected cursor-pointer"`, `tick false`). Quasar's `QCheckbox` draws its tick with its own SVG and keeps the
 * native input unchecked; the state lives in the accessibility tree. Every tick reading below is therefore the
 * accessibility one -- `getByRole('checkbox').isChecked()`, backed by `aria-checked` -- and it answers `true` on a selected
 * row and `false` on an unselected one, at every step of both paths.
 *
 * WHAT THIS TEST WRITES, AND WHAT IT LEAVES. 1 new note row -- `ZZ E2E Guard`, named by him at `ASK 146` as
 * `ZZ E2E Note B` and renamed by him at `ASK 148`, made
 * through the app's own `Note -> New` under `ZZ E2E` with `expectDialogParent` proving where it is filed, and put
 * DELETE-MARKED at the end by the app's own `Delete`, beside `ZZ E2E Note`, which this test also restores if it stands
 * marked and delete-marks again. 0 new title beyond those two names, 0 new folder, 0 new attachment row, 0 save of the
 * dirty text (that is the row's whole point: the guard is what keeps it out of the database), 0 `psql`, 0 SQL, 0 purge, 0
 * `git rm`, 0 disk delete. The dirty marker is stamped per run and NEVER saved -- if the run dies halfway, the marker is
 * sitting in a browser and not in a row.
 * ------------------------------------------------------------------ */

/** The guard's own words, read from `src/i18n/messages.ts` (en side): `dialog.unsaved.title.label`,
 *  `dialog.unsaved.ask.copy`, `dialog.unsaved.discard.label`, `common.button.cancel.label`. */
const GUARD_HEADING = 'Unsaved Changes';
const GUARD_ASK = 'You have unsaved changes. Do you want to discard them?';
const GUARD_REJECTED = 'log User rejected action due to unsaved changes.';
const DISCARD = 'Discard';
const CANCEL = 'Cancel';

/** The second note. `ASK 146` named it `ZZ E2E Note B`; `ASK 148` renamed it to `ZZ E2E Guard`, for the reason its header
 *  states -- a second row whose title STARTS with the first row's title cannot be told apart by a substring locator.
 *  `helpers/scratch.ts` carries no export for it because this block is an APPEND and 0 committed line of that helper file
 *  is moved by it; the name is said ONCE here and never re-typed inline. */
const SCRATCH_GUARD_NOTE = 'ZZ E2E Guard';

/** The text typed to make the editor dirty. It is NEVER saved -- the guard's job is to keep it out of the database. */
const DIRTY_MARK = `zz-e2e-dirty-${Date.now()}`;

/** A notes-table row read by its TITLE CELL, anchored, with the delete badge allowed for: `getByRole` matches the cell's
 *  ACCESSIBLE name, so `ZZ E2E Note` cannot answer for `ZZ E2E Guard` the way a substring filter does -- and after
 *  `ASK 148` the second title no longer needs that protection, because its own prefix is gone. The same anchored
 *  shape `helpers/scratch.ts`'s private `wholeLabel` uses for tree rows, applied to the table. */
function noteCellName(title: string): RegExp {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return new RegExp(`^${escaped}( ${WORD.deletedBadge})?$`);
}

function noteRowByTitle(page: Page, title: string): Locator {
  return page
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name: noteCellName(title) }) })
    .first();
}

/** The row's OWN selection tick -- the accessibility one, for the reason written in the header comment above: the native
 *  `input.checked` stays `false` on a row Quasar has selected. */
function noteTick(page: Page, title: string): Locator {
  return noteRowByTitle(page, title).getByRole('checkbox');
}

/** Which note the EDITOR panel is holding: `src/components/DesktopLayout.vue`'s expansion header, visible copy only (the
 *  page mounts a `0 x 0` twin carrying the same words, measured at row 10). */
function editorHolds(page: Page, title: string): Locator {
  return page.locator('.q-expansion-item .q-item__label:visible').filter({ hasText: noteCellName(title) });
}

async function expectGuardDialog(page: Page): Promise<void> {
  const dialog = openDialog(page);

  await expect(dialog.locator('.q-dialog__title')).toHaveText(GUARD_HEADING);
  await expect(dialog.locator('.q-dialog__message')).toHaveText(GUARD_ASK);
  await expect(dialog.getByRole('button', { name: DISCARD, exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: CANCEL, exact: true })).toBeVisible();
}

async function pressGuardButton(page: Page, button: string): Promise<void> {
  await openDialog(page).getByRole('button', { name: button, exact: true }).click();

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);
}

/** Open a note through its own row, and prove the editor followed. Asked with 0 dialog expected, because this is the
 *  CLEAN-editor route: the guard does not raise when there is nothing to throw away. */
async function openNoteThroughItsRow(page: Page, title: string): Promise<void> {
  await noteRowByTitle(page, title).click();

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);
  await expect(editorHolds(page, title)).toHaveCount(1);
}

/** Make the open note dirty by typing into the app's own editor. 0 assertion on the typed text and 0 save: the proof that
 *  the editor is dirty is the guard itself arriving, which is what this row is about. */
async function dirtyTheOpenNote(page: Page): Promise<void> {
  const editor = page.locator('#vditor .vditor-ir .vditor-reset');

  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.type(DIRTY_MARK);
}

/** The state machine `docs/P6-E2E-PLAN.md` section 7 already describes for the scratch rows, applied to the SECOND note:
 *  no row -- make it under `ZZ E2E` and prove the dialog is filing it there; the row, LIVE -- use it; the row, standing
 *  DELETE-MARKED from a run that died halfway -- bring it back with the app's own `Restore` before anything is asked of
 *  it. THE ONE WRITE IT MAY MAKE IS ITS OWN `Restore` of a row a previous run left DELETE-MARKED, and the test's own
 *  census counts it THERE -- in `restores`, beside the note it had to create -- and never in the guard's ledger. */
async function ensureScratchGuardNote(
  page: Page,
): Promise<{ made: boolean; restored: boolean; refused: string | null }> {
  if ((await noteRowByTitle(page, SCRATCH_GUARD_NOTE).count()) > 0) {
    if ((await page.locator('tr.note-deleted:visible').filter({ hasText: SCRATCH_GUARD_NOTE }).count()) > 0) {
      await noteRowByTitle(page, SCRATCH_GUARD_NOTE).click();

      const restored = waitForWrite(page, 'PATCH', '/restore');

      await menuCommand(page, WORD.groupNote, WORD.restore);

      const answer = await restored;

      return {
        made: false,
        restored: answer.ok(),
        refused: answer.ok() ? null : `Restore answered ${answer.status()}`,
      };
    }

    return { made: false, restored: false, refused: null };
  }

  await menuCommand(page, WORD.groupNote, WORD.new);
  await expectDialogParent(page, SCRATCH_FOLDER);

  const created = waitForWrite(page, 'POST', '/api/notes');

  await fillTitleAndConfirm(page, SCRATCH_GUARD_NOTE);

  const answer = await created;

  if (!answer.ok()) {
    return {
      made: false,
      restored: false,
      refused: `Note -> New answered ${answer.status()}: ${await refusalWords(page)}`,
    };
  }

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  return { made: true, restored: false, refused: null };
}

test('row 12: the unsaved-changes guard is walked on BOTH paths -- the other note ROW and its own CHECKBOX -- with Discard and Cancel on each and one un-tick, and 0 content save anywhere in it', async ({
  page,
}) => {
  const contentSaves: string[] = [];
  const creates: string[] = [];
  const restores: string[] = [];
  const otherWrites: string[] = [];
  const logs: string[] = [];

  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) {
      const path = (request.url().split('?')[0] ?? '').replace(/^[a-z]+:\/\/[^/]+/, '');
      const entry = `${request.method()} ${path}`;

      if (request.method() === 'POST') {
        creates.push(entry);
      } else if (
        request.method() === 'PATCH' &&
        path.includes('/api/notes/') &&
        !path.endsWith('/restore') &&
        !path.endsWith('/rename') &&
        !path.includes('/move/')
      ) {
        contentSaves.push(entry);
      } else if (path.endsWith('/restore')) {
        restores.push(entry);
      } else if (request.method() !== 'DELETE') {
        otherWrites.push(entry);
      }
    }
  });

  page.on('console', (message) => {
    logs.push(`${message.type()} ${message.text()}`);
  });

  await openSignedIn(page);
  await ensureScratchFolder(page);
  await selectTreeRow(page, SCRATCH_FOLDER);
  await showMarkedNotes(page);

  // NOTE A, the one already ruled, brought back LIVE if the run above left it delete-marked.
  const aIsThere = await notesRowPresent(page, SCRATCH_NOTE);
  const aIsMarked = aIsThere && (await notesRowIsMarked(page, SCRATCH_NOTE));

  if (aIsMarked) {
    await markedNotesRow(page, SCRATCH_NOTE).click();

    const restored = waitForWrite(page, 'PATCH', '/restore');

    await menuCommand(page, WORD.groupNote, WORD.restore);

    const restoredAnswer = await restored;

    if (!restoredAnswer.ok()) {
      throw new Error(
        `Note -> Restore answered ${restoredAnswer.status()} for ${SCRATCH_NOTE}: ` + `${await refusalWords(page)}`,
      );
    }
  }

  if (!aIsThere) {
    throw new Error(
      `Row 12 has no first note: no ${SCRATCH_NOTE} row on the notes table of ${SCRATCH_FOLDER}. ` +
        'The tests above are the ones that make it; this file was run against an empty scratch.',
    );
  }

  // THE SECOND NOTE, the title he ruled for this row (`ASK 146`, renamed at `ASK 148`). Made through the app's own dialog,
  // filed under `ZZ E2E` with that proved.
  const guardNote = await ensureScratchGuardNote(page);

  if (guardNote.refused !== null) {
    throw new Error(`Row 12 could not put its second note in place: ${guardNote.refused}`);
  }

  await reloadOntoScratchNotes(page);
  await showMarkedNotes(page);

  expect(await notesRowPresent(page, SCRATCH_NOTE)).toBe(true);
  expect(await notesRowPresent(page, SCRATCH_GUARD_NOTE)).toBe(true);

  // THE NOTE THAT GETS DIRTY, opened through its own row with 0 dialog.
  await openNoteThroughItsRow(page, SCRATCH_NOTE);

  await dirtyTheOpenNote(page);

  // PATH (a) THE ROW, CANCEL. The guard arrives with its own words; Cancel loads nothing and ticks nothing.
  await noteRowByTitle(page, SCRATCH_GUARD_NOTE).click();

  await expectGuardDialog(page);

  await pressGuardButton(page, CANCEL);

  expect(logs.filter((line) => line === GUARD_REJECTED)).toHaveLength(1);
  await expect(editorHolds(page, SCRATCH_NOTE)).toHaveCount(1);
  await expect(editorHolds(page, SCRATCH_GUARD_NOTE)).toHaveCount(0);
  await expect(noteTick(page, SCRATCH_GUARD_NOTE)).not.toBeChecked();

  // PATH (a) THE ROW, DISCARD. The dirty note is dropped WITHOUT a save and the other one loads.
  await noteRowByTitle(page, SCRATCH_GUARD_NOTE).click();

  await expectGuardDialog(page);

  await pressGuardButton(page, DISCARD);

  await expect(editorHolds(page, SCRATCH_GUARD_NOTE)).toHaveCount(1);
  await expect(editorHolds(page, SCRATCH_NOTE)).toHaveCount(0);
  await expect(noteTick(page, SCRATCH_GUARD_NOTE)).toBeChecked();

  // THE OTHER NOTE, opened again the clean way (0 dialog), and dirty again for the second path.
  await openNoteThroughItsRow(page, SCRATCH_NOTE);

  await dirtyTheOpenNote(page);

  // PATH (b) THE CHECKBOX, CANCEL. THE TICK MUST NOT APPEAR: the table draws its ticks from the selection the store
  // already has, and the guard refused to write the proposed one.
  await noteTick(page, SCRATCH_GUARD_NOTE).click();

  await expectGuardDialog(page);

  await pressGuardButton(page, CANCEL);

  expect(logs.filter((line) => line === GUARD_REJECTED)).toHaveLength(2);
  await expect(noteTick(page, SCRATCH_GUARD_NOTE)).not.toBeChecked();
  await expect(editorHolds(page, SCRATCH_NOTE)).toHaveCount(1);
  await expect(editorHolds(page, SCRATCH_GUARD_NOTE)).toHaveCount(0);

  // PATH (b) THE CHECKBOX, DISCARD. The tick appears, the note loads, and 0 write happens on the way.
  await noteTick(page, SCRATCH_GUARD_NOTE).click();

  await expectGuardDialog(page);

  await pressGuardButton(page, DISCARD);

  await expect(noteTick(page, SCRATCH_GUARD_NOTE)).toBeChecked();
  await expect(editorHolds(page, SCRATCH_GUARD_NOTE)).toHaveCount(1);

  // THE UN-TICK, WITH NOTHING DIRTY: not an action, 0 dialog, the selection clears, and the note on screen stays open.
  await noteTick(page, SCRATCH_GUARD_NOTE).click();

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);
  await expect(noteTick(page, SCRATCH_GUARD_NOTE)).not.toBeChecked();
  await expect(editorHolds(page, SCRATCH_GUARD_NOTE)).toHaveCount(1);

  // THE GUARD'S OWN LEDGER, READ FROM FOUR BUCKETS AND NOT ONE. It was raised FOUR times, it logged its two rejections,
  // and IT WROTE NOTHING: 0 content save, 0 rename, 0 move, 0 create, and 0 entry in `otherWrites`. The setup's own writes
  // are named WHERE THEY ARE -- `creates` for the note this test had to make, `restores` for the note or notes a previous
  // run left DELETE-MARKED and this test had to bring back -- for the reason row 9's block already recorded
  // (`C:/msys64/tmp/p8_r1113_run_live_file.txt`): a census that folds a setup write into "the guard wrote nothing" asserts
  // the wrong thing, and the exact count below is what keeps it honest.
  expect(contentSaves).toEqual([]);
  expect(otherWrites).toEqual([]);
  expect(creates).toHaveLength(guardNote.made ? 1 : 0);
  expect(restores).toHaveLength((aIsMarked ? 1 : 0) + (guardNote.restored ? 1 : 0));
  expect(logs.filter((line) => line === GUARD_REJECTED)).toHaveLength(2);
  await expect(page.locator('.q-notification')).toHaveCount(0);

  // BOTH NOTES BACK TO THE STATE HE RULED: DELETE-MARKED, by the app's own `Delete` and its own Confirm.
  for (const title of [SCRATCH_NOTE, SCRATCH_GUARD_NOTE]) {
    await noteRowByTitle(page, title).click();

    const removed = waitForWrite(page, 'DELETE', '/api/notes/');

    await menuCommand(page, WORD.groupNote, WORD.del);
    await confirmDialog(page);
    await removed;

    await expect(page.locator('tr.note-deleted:visible').filter({ hasText: title })).toHaveCount(1);
  }

  expect(contentSaves).toEqual([]);
});

// THE ONE NAME THIS BLOCK ASKS `@playwright/test` FOR THAT ITS OWN FIRST LINE DOES NOT CARRY: `Locator`, the type every
// helper above hands back. It joins as an APPEND, beside the import the row-11 block added, because this file's rule at
// this stop is APPEND ONLY and 0 committed line of it is moved -- an import declaration is legal at module top level
// anywhere in the module, and prettier / eslint / vue-tsc were all run against this shape before it was committed.
import { type Locator } from '@playwright/test';

/**
 * ROW 13, ADDED AT THE OWNER'S WORD VERBATIM "A" (`ASK 260` option A, 21 Nov 2026): the measurement `F51` was left as
 * a reading instead of a fact.
 *
 * WHAT F51 ASKED (written in `docs/PUBLISH-PLAN.md` sec 59): `node_modules/quasar/src/components/table/QTable.js
 * :327-343` returns the handed rows untouched when `isServerSide` is true and otherwise slices them with
 * `rows.slice(firstRowIndex, lastRowIndex)`. Before the `F49` repair every server-paged dialog of this app sat on the
 * false half -- so the reading said that the SECOND page of the History dialog would have sliced the single 50-row
 * page it was handed down to NOTHING. 0 row of this harness, and of any earlier harness, has ever pressed a second
 * page, so it was a vendor reading and not a measurement of this stack.
 *
 * WHAT THIS ROW SETTLES, AND WHAT IT DELIBERATELY DOES NOT LOOK AT: three numbers and a row count -- how many rows the
 * table paints on page 1 and on page 2, which range the pager names on each, and whether the total the pager prints
 * stays the number the backend answered. 0 cell of any saved version is read, printed or asserted on: the saved states
 * of this note are the harness's own writes (F45) and their CONTENT is nobody's business in a log or a failure message
 * (the rule F46 names). The row presses 0 save, types 0 character, and its own window asserts 0 write between its
 * setup and its cleanup -- so the only writes this row makes are the `Restore` its setup may need and the `Delete`
 * that puts the note back DELETE-MARKED, exactly as row 9 leaves it.
 *
 * WHY IT SITS AT THE END OF THE FILE, AFTER THE IMPORT ABOVE: this file's own committed rule at the last stop was
 * APPEND ONLY -- 0 committed line moved -- and an import declaration is legal anywhere at module top level. The row
 * runs last for the same reason it can reuse row 9's setup shape: `workers: 1` runs this file in order, and the row
 * that makes `ZZ E2E Note` (row 1) has already run by now.
 */

/** Quasar's bottom line for a paged table: `<from>-<to> of <total>`. The dash itself is deliberately NOT spelled here
 *  -- it is Quasar's own glyph (an en dash, outside `0x20-0x7E`) and 0 non-ASCII byte enters this file, exactly as
 *  `VERSION_TOTAL` above refuses to match on it. `\D{1,2}` spans whatever dash the vendor uses. */
const PAGER_RANGE = /\b(\d+)\D{1,2}(\d+)\s+of\s+(\d+)/;

/** The row count one page of this table answers, named as a MEASURED SHAPE and not as an import: it is
 *  `src/api/paging.ts`'s `TABLE_PAGE_SIZE`, and `e2e/**` is type-checked by `tsconfig.node.json`, which imports 0 file
 *  of `src/` (the same reason `e2e/helpers/session.ts` names a path instead of resolving one). */
const ONE_PAGE_OF_ROWS = 50;

/** The four nav buttons the pager paints, by the ACCESSIBLE NAME Quasar gives them. Read off the DOM snapshot this
 *  row's own first run left behind (`test-results/.../error-context.md` at 23:26): the bottom bar of the saved-version
 *  table carried `1 record selected.` then the range `1-50 of 555` (the vendor's own dash written as a hyphen) and four
 *  BUTTONS named `First page` (disabled on page 1), `Previous page` (disabled on page 1), `Next page` and `Last page`. The first shape of this row asked
 *  `.q-pagination button` and the table answered **0** -- Quasar 2.35.5 paints these as `q-btn` buttons carrying a
 *  label, and 0 element of the History dialog's bottom bar matched that class chain. A name this row read from the
 *  app's own answer, not a guess. */
const PAGER_BUTTON_NAMES = ['First page', 'Previous page', 'Next page', 'Last page'];

/** The page-2 press: index 2 of the names above. */
const PAGER_NEXT_BUTTON = 2;

function pagerRange(line: string): { from: number; to: number; total: number } {
  const range = PAGER_RANGE.exec(line);

  if (range === null) {
    throw new Error(`No pager range in the saved-version bottom line -- line was "${line}"`);
  }

  return {
    from: Number(range[1] ?? ''),
    to: Number(range[2] ?? ''),
    total: Number(range[3] ?? ''),
  };
}

async function openSavedVersionPageOne(page: Page): Promise<{
  dialog: Locator;
  line: string;
  range: { from: number; to: number; total: number };
  rows: number;
  apiTotal: number;
}> {
  const read = page.waitForResponse((response) => response.url().includes('/api/notesHistory/'));

  await menuCommand(page, WORD.groupNote, HISTORY);

  const answer = await read;

  expect(answer.status()).toBe(200);

  const body = (await answer.json()) as { totalElements?: unknown };
  const apiTotal = typeof body.totalElements === 'number' ? body.totalElements : Number.NaN;
  const dialog = openDialog(page);
  const line = (await dialog.locator('.q-table__bottom').first().innerText()).replace(/\s+/g, ' ');
  const rows = await dialog.locator('tbody tr').count();

  return { dialog, line, range: pagerRange(line), rows, apiTotal };
}

test('row 13: the saved-version table answers its SECOND page with rows, and the total it prints stays the backend count', async ({
  page,
}) => {
  const writes: string[] = [];
  const contentSaves: string[] = [];
  const historyReads: string[] = [];

  page.on('request', (request) => {
    const path = (request.url().split('?')[0] ?? '').replace(/^[a-z]+:\/\/[^/]+/, '');

    if (request.method() === 'GET' && path.includes('/api/notesHistory/')) {
      historyReads.push(`${request.url().split('?')[1] ?? '0 query params'}`);
      return;
    }

    if (request.method() !== 'GET' && request.url().includes('/api/')) {
      writes.push(`${request.method()} ${path}`);

      if (request.method() === 'PATCH' && path.includes('/api/notes/') && !path.endsWith('/restore')) {
        contentSaves.push(path);
      }
    }
  });

  await openSignedIn(page);
  await ensureScratchFolder(page);
  await selectTreeRow(page, SCRATCH_FOLDER);
  await showMarkedNotes(page);

  // THE SAME SETUP ROW 9 USES, because this row needs the SAME SUBJECT: the harness's own note, LIVE on the notes table.
  const rowIsThere = await notesRowPresent(page, SCRATCH_NOTE);
  const rowIsMarked = rowIsThere && (await notesRowIsMarked(page, SCRATCH_NOTE));

  if (rowIsMarked) {
    await markedNotesRow(page, SCRATCH_NOTE).click();

    const restored = waitForWrite(page, 'PATCH', '/restore');

    await menuCommand(page, WORD.groupNote, WORD.restore);

    const restoredAnswer = await restored;

    if (!restoredAnswer.ok()) {
      throw new Error(
        `Note -> Restore answered ${restoredAnswer.status()} for ${SCRATCH_NOTE}: ${await refusalWords(page)}`,
      );
    }

    await expect(markedNotesRows(page, SCRATCH_NOTE)).toHaveCount(0);
  }

  if (!rowIsThere) {
    throw new Error(`Row 13 has no subject: no ${SCRATCH_NOTE} row was found on the notes table of ${SCRATCH_FOLDER}.`);
  }

  const note = notesRow(page, SCRATCH_NOTE);

  await expect(note).toBeVisible();

  // THE WINDOW THIS ROW MEASURES starts after that setup and ends before its own cleanup delete: inside it this row
  // presses 0 save and 0 write, and the census below says so.
  const writesAtWindow = writes.length;

  await note.click();

  const pageOne = await openSavedVersionPageOne(page);

  // THE NAV THE PAGER PAINTS IS COUNTED BEFORE IT IS PRESSED, by the name each button carries, because "press the next
  // page" is meaningless if the bottom bar painted no next page -- and how many it paints is a fact about the total it
  // was given.
  const nav = PAGER_BUTTON_NAMES.map((name) => pageOne.dialog.getByRole('button', { name, exact: true }));
  const navCount = await Promise.all(nav.map((button) => button.count()));

  expect(navCount).toEqual([1, 1, 1, 1]);

  const pageTwoRead = page.waitForResponse((response) => response.url().includes('/api/notesHistory/'));

  await nav[PAGER_NEXT_BUTTON]!.click();

  const pageTwoAnswer = await pageTwoRead;

  expect(pageTwoAnswer.status()).toBe(200);

  // THE ASK THE PRESS MADE, read off its own URL: the backend counts pages from 0, so the SECOND page is `page=1`, at
  // the same size. 0 body of that answer is read here beyond its `totalElements`.
  const asked = pageTwoAnswer.url().split('?')[1] ?? '0 query params';

  expect(asked).toContain('page=1');
  expect(asked).toContain('size=50');

  const pageTwoBody = (await pageTwoAnswer.json()) as { totalElements?: unknown };
  const pageTwoApiTotal = typeof pageTwoBody.totalElements === 'number' ? pageTwoBody.totalElements : Number.NaN;
  const pageTwoLine = (await pageOne.dialog.locator('.q-table__bottom').first().innerText()).replace(/\s+/g, ' ');
  const pageTwoRange = pagerRange(pageTwoLine);
  const pageTwoRows = await pageOne.dialog.locator('tbody tr').count();

  // THE CLAIM OF F51, ASSERTED: BOTH pages paint a full page of rows -- 0 slice-to-nothing -- and the pager names the
  // SECOND range it is supposed to name, over the SAME total the first page printed.
  expect(pageOne.rows).toBe(ONE_PAGE_OF_ROWS);
  expect(pageTwoRows).toBe(ONE_PAGE_OF_ROWS);
  expect(pageOne.range.from).toBe(1);
  expect(pageOne.range.to).toBe(ONE_PAGE_OF_ROWS);
  expect(pageTwoRange.from).toBe(ONE_PAGE_OF_ROWS + 1);
  expect(pageTwoRange.to).toBe(ONE_PAGE_OF_ROWS * 2);
  expect(pageTwoRange.total).toBe(pageOne.range.total);

  // AND THE TOTAL IS THE BACKEND'S OWN NUMBER ON BOTH READS, which is what the `F49` repair put there (sec 59): the
  // pager is not printing the length of what it was handed.
  expect(pageOne.range.total).toBe(pageOne.apiTotal);
  expect(pageTwoRange.total).toBe(pageTwoApiTotal);
  expect(pageTwoApiTotal).toBe(pageOne.apiTotal);

  // THE WINDOW ANSWERED 0 WRITE: this row typed nothing, saved nothing and moved nothing.
  expect(writes.slice(writesAtWindow)).toEqual([]);
  expect(contentSaves).toEqual([]);
  expect(historyReads).toHaveLength(2);

  const measuredSecondPage =
    `MEASURED (ASK 260 option A, F51): the saved-version table answers its SECOND page. Page 1 painted ` +
    `${pageOne.rows} rows and printed "${pageOne.line}" (backend totalElements ${pageOne.apiTotal}); after pressing ` +
    `the pager's next button (nav buttons counted ${JSON.stringify(navCount)}) page 2 painted ${pageTwoRows} rows and ` +
    `printed "${pageTwoLine}" (backend totalElements ${pageTwoApiTotal}); the second ask carried "${asked}". Writes ` +
    `in the measured window: ${JSON.stringify(writes.slice(writesAtWindow))}. 0 cell of any saved version was read, ` +
    `printed or asserted on.`;

  console.info(measuredSecondPage);
  test.info().annotations.push({
    type: 'measured: the second page of the saved-version table answers rows (F51)',
    description: measuredSecondPage,
  });

  // THE DIALOG CLOSED THE WAY THE APP CLOSES IT, then the note put back DELETE-MARKED by its own `Delete` and its own
  // Confirm -- the state row 9 leaves it in and the state this harness's scratch rule keeps it in.
  await pageOne.dialog.getByRole('button', { name: CLOSE, exact: true }).click();

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  await note.click();

  const removed = waitForWrite(page, 'DELETE', '/api/notes/');

  await menuCommand(page, WORD.groupNote, WORD.del);
  await confirmDialog(page);
  await removed;

  await expect(page.locator('tr.note-deleted:visible').filter({ hasText: SCRATCH_NOTE })).toHaveCount(1);
});
