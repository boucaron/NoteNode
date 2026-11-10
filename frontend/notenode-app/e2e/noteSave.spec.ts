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
