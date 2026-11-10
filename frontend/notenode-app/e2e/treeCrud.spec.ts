import { expect, test } from '@playwright/test';

import { SIGNED_IN_USE } from './helpers/session';
import {
  allTreeRows,
  confirmDialog,
  ensureScratchChild,
  ensureScratchFolder,
  menuCommand,
  openSignedIn,
  rowBadge,
  SCRATCH_CHILD,
  SCRATCH_FOLDER,
  selectTreeRow,
  showMarkedRows,
  treeRow,
  waitForWrite,
  WORD,
} from './helpers/scratch';

/**
 * P6 row 6 option (c) -- stage C, file 2 of 3: `MASTER_PLAN` sec 10 `P6.5`'s second golden path, **tree CRUD**.
 *
 * THE WRITE, AND WHERE IT LANDS. Door 5 of `docs/P6-E2E-PLAN.md` section 12 was put as `ASK 126` and answered by the
 * owner on 2026-11-10, his word verbatim "Yes for sure", and the name is his too: every folder this file makes lives
 * under **`ZZ E2E`** (`docs/P6-E2E-PLAN.md` section 7's suggestion). `ZZ E2E` is made once and reused; only
 * `ZZ E2E Child` -- a folder of this harness's own making, never one the owner made -- is delete-marked, and the last
 * act restores it, so the scratch this file leaves standing is a LIVE one.
 *
 * WHAT "DELETE" MEANS HERE, plainly: the app's own soft delete (the P5.3 shape), driven through the app's own
 * `Node -> Delete` entry and its Confirm dialog. 0 `DELETE FROM`, 0 purge, 0 `git rm`, 0 disk delete, 0 `psql`, 0 SQL.
 *
 * EVERY ACT WAITS FOR THE APP'S OWN ANSWER, AND THAT IS THE WHOLE POINT OF `waitForWrite`. The first three runs of this
 * file red-handed a race it had to learn the hard way: reloading the page straight after the Confirm can interrupt the
 * write the Confirm just started (one run answered a hidden row, the next answered the same live row), and a page reload
 * also resets `src/stores/trashStore.ts` to its own default -- so the show-deleted tick is OFF again and a marked folder
 * is not in the tree at all. A marked folder is therefore READ from the panel it is already standing in
 * (`src/features/browse/useBrowseTreeWiring.ts` runs both walks -- `/notenodes/active` and `/notenodes/inactive`, ruling
 * (c)1 -- while the tick is on, and the P5 ruling of 2026-10-27 left the marked folder SELECTED and visible in
 * `src/components/TreePanel.vue`), and each write is confirmed by the response the backend itself answers:
 * `DELETE /notenodes/{id}` and `PATCH /notenodes/{id}/restore` in `src/api/endpoints/nodeService.ts`, seen through
 * `src/api/client.ts`'s `/api` base (decision D16, gotcha G44).
 */

test.use(SIGNED_IN_USE);

test('a scratch folder is created, delete-marked through the app, and restored', async ({ page }) => {
  await openSignedIn(page);
  await ensureScratchFolder(page);
  await ensureScratchChild(page);

  await expect(allTreeRows(page, SCRATCH_FOLDER)).toHaveCount(1);
  await expect(allTreeRows(page, SCRATCH_CHILD)).toHaveCount(1);
  await expect(treeRow(page, SCRATCH_FOLDER)).toBeVisible();
  await expect(treeRow(page, SCRATCH_CHILD)).toBeVisible();
  await expect(rowBadge(treeRow(page, SCRATCH_CHILD))).toHaveCount(0);

  // The tick is already on and the marked walk already answered -- `reloadTree` inside `ensureScratchFolder` and
  // `ensureScratchChild` presses it and waits, and no act below reloads. Said again here because it is the reading the
  // marked row depends on.
  await showMarkedRows(page);

  await selectTreeRow(page, SCRATCH_CHILD);

  const marked = waitForWrite(page, 'DELETE', '/api/notenodes/');
  await menuCommand(page, WORD.groupNode, WORD.del);
  await confirmDialog(page);
  await marked;

  await expect(treeRow(page, SCRATCH_CHILD)).toBeVisible();
  await expect(rowBadge(treeRow(page, SCRATCH_CHILD))).toHaveText(WORD.deletedBadge);

  // The way back is the app's own entry, and it acts on the picked row (`src/features/trash/useTrashPanel.ts`'s
  // `handleNodeRestore`) -- which is why the row is picked again after being marked, and why the `Restore` entry is the
  // one the menu drew DARK before this press (measured in this stop's own menu read: `restore :: ... disabled :: true`).
  await selectTreeRow(page, SCRATCH_CHILD);

  const restored = waitForWrite(page, 'PATCH', '/restore');
  await menuCommand(page, WORD.groupNode, WORD.restore);
  await restored;

  await expect(treeRow(page, SCRATCH_CHILD)).toBeVisible();
  await expect(rowBadge(treeRow(page, SCRATCH_CHILD))).toHaveCount(0);
});
