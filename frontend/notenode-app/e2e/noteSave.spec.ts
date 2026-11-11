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
  await editor.click();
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

/** The text this test types into the note, stamped per run for the same reason `MARKER` above is: only a save made in
 *  THIS run can answer an assertion of THIS run. */
const SECOND_MARKER = `zz-e2e-twice-${Date.now()}`;

/**
 * Open the note's own saved-version table and hand back its TOTAL, read off the pager line, then close the dialog the
 * way the app closes it. THE NOTE MUST BE PICKED FIRST (`useHistory.ts`'s guard: no note picked, nothing opens), so the
 * row is clicked here rather than assumed still picked from the save before it.
 */
async function savedVersionTotal(page: Page): Promise<number> {
  await notesRow(page, SCRATCH_NOTE).click();

  const read = page.waitForResponse((response) => response.url().includes('/api/notesHistory/'));

  await menuCommand(page, WORD.groupNote, HISTORY);

  const answer = await read;
  const dialog = openDialog(page);
  const line = (await dialog.locator('.q-table__bottom').innerText()).replace(/\s+/g, ' ');

  expect(answer.status()).toBe(200);

  await dialog.getByRole('button', { name: CLOSE, exact: true }).click();
  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  const total = VERSION_TOTAL.exec(line);

  if (total === null) {
    throw new Error(`The saved-version table answered no pager line -- line was "${line}"`);
  }

  const totalNumber = Number(total[2] ?? '');

  if (Number.isNaN(totalNumber)) {
    throw new Error(`The saved-version table pager line carried no total -- line was "${line}"`);
  }

  return totalNumber;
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
  const versionsAfterFirstSave = await savedVersionTotal(page);

  expect(versionsAfterFirstSave).toBeGreaterThan(0);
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
  const versionsAfterSecondSave = await savedVersionTotal(page);
  const writesSinceSetup = writes.slice(writesAtSetup);

  expect(contentSaves).toHaveLength(1);
  expect(versionsAfterSecondSave).toBe(versionsAfterFirstSave);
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
