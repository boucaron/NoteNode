import { expect, test, type Download, type Locator, type Page } from '@playwright/test';

import { SIGNED_IN_USE } from './helpers/session';
import { groupButton, openSignedIn, SCRATCH_FOLDER, selectTreeRow, treeRow, WORD } from './helpers/scratch';

/**
 * P8 ROW `R8.2` GETS ITS BROWSER HALF WALKED (2026-11-11). `docs/LEFTOVERS-PLAN.md` section 34's open row named it:
 * **export had 0 assertion in `e2e/`** while `src/features/export/` carried 28 unit tests (`treeZipExport.test.ts` 13,
 * `markdownExport.test.ts` 15). The unit half pins the SHAPE of the link -- one `href`, no `fetch`, no `axios`, the two
 * refusals, the empty `download` attribute that lets the SERVER keep the name (`src/api/client.test.ts` lines 1089-1093
 * asks for exactly that and gets it). What nothing pinned is the thing only a browser can answer: **does pressing the
 * app's own entry over the live stack actually hand the user a file the backend built.** This file asks that, twice, and
 * it is the only place in this repository that reaches `/api/notenodes/{id}/export` from a real page.
 *
 * WHICH HALF THIS WALKS, and which it does not. Half 1 (`markdownExport.ts`, one NOTE written to a `.md` by the browser)
 * needs no backend and no request, and its 15 unit tests already pin its bytes. Half 3 (the attachments inside the ZIP)
 * IS NOT BUILT and carries no flag -- `src/flags.ts` says so in words: "what `R8.2` has still NOT built (half 3's
 * attachments, a ceiling) carries no key because there is nothing there to switch". THIS file walks **half 2's browser
 * side**: the entry, the browser's OWN download event, and the file the browser saves -- and also what the browser
 * does NOT report, which is the whole lesson of this file's first live run.
 *
 * WHAT A BROWSER ACTUALLY REPORTS FOR THIS CLICK, MEASURED AND NOT ASSUMED -- and it is why this file has NO
 * `waitForResponse` in it. The first draft of test 1 waited on a response for `/api/notenodes/{id}/export` and read
 * `content-type` / `content-disposition` / `content-length` off it; the live run went RED in 30.1 s on that wait alone
 * (`/c/msys64/tmp/p8_r1146_run_export_live_first.txt`), and a 0-write / 0-assertion probe named the cause
 * (`/c/msys64/tmp/p8_r1146_export_download_probe.cjs` -> `p8_r1146_probe_out2.txt`, 395 lines, exit 0): the press fires
 * `page.on('download')` 2,376 ms later and names the file with the SERVER's own name, while `page.on('request')` and
 * `page.on('response')` NEVER report that fetch -- a link-click download is answered through the browser's DOWNLOAD
 * MANAGER, not through the page's event bus. So the address, the name and the saved-file claims below are asserted on
 * the `Download` object (`suggestedFilename` / `url` / `failure` / `path`), and NOT on a response this harness cannot
 * see. The probe's own loose filter counted 10 "export" URLs and every one of them was a vite module path
 * (`/src/features/export/treeZipExport.ts?t=`, `/src/features/export/markdownExport.ts?t=`,
 * `/src/i18n/messages/exportChromeAttachment.ts?t=`, `/node_modules/@quasar/extras/exports/...`) -- which is why every
 * address match in this file stays anchored on `/api/`.
 *
 * THE FLAG IT DEPENDS ON, MEASURED AT THIS STOP AND NOT ASSUMED. The entry exists only while
 * `featureEnabled('VITE_FEATURE_TREE_ZIP_EXPORT')` answers true (`src/features/ui/menuGroups.ts` line 301 filters the
 * entry out of the `Node` group when it is OFF -- "OFF and the entry is not in the group at all"). It answers true here
 * because `src/flags.ts` names the default ON (`FEATURE_FLAG_DEFAULTS`, line 97) and `frontend/notenode-app/.env.local`
 * carries **no `VITE_FEATURE` line at all** (`grep -n VITE_FEATURE .env.local` answered nothing), so the named default is
 * what the running app reads. If the entry is ever missing, THIS file goes RED on its own first assertion and says which
 * word to look at, instead of timing out on a locator that never existed.
 *
 * 0 WRITE, AND IT IS PROVED IN THE TEST AND NOT PROMISED IN THE COMMENT. Both tests below register a census of every
 * request that is NOT a `GET` against `/api/` and assert at the end that the census stayed EMPTY. Nothing here creates a
 * note, a folder, an attachment or a save, and nothing here calls `ensureScratchFolder` / `ensureScratchChild` -- those
 * helpers `POST /notenodes` when a row is missing, and a file that promises 0 write does not get to break its own
 * promise. `requireLiveScratch` below goes RED instead, exactly as `e2e/uiRead.spec.ts` does, because the owner's ruling
 * of 2026-11-10 ("Yes it is ok, leave it", "leave it") says those rows already stand LIVE.
 *
 * THE SESSION IS HIS, AND THE DOOR HE OWNS IS NOT TOUCHED. `SIGNED_IN_USE` hands this file the storage state HE logged
 * in (`e2e/.auth/state.json`), which this file never opens, prints, hashes or asserts on; `requireSignedIn` refuses a
 * dead one by name in about 335 ms (`ca203bf`). Playwright launches its OWN Chrome (`channel: 'chrome'`, headless,
 * `workers: 1`, `retries: 0` in `playwright.config.ts`). The owner's Firefox debug door `127.0.0.1:9224` is nowhere in
 * this file. **No remote connection, no CDP session, no cookie or header read is used here -- the download below is the
 * browser's own, taken through the page it was told to open.**
 */

/** `menu.node.exportFolder.label`, en side, read from `src/i18n/messages/menuNode.ts` line 195. The same rule
 *  `./helpers/scratch.ts` states for every word this harness presses: ask the English row, because `openSignedIn` SETS
 *  `notenode.locale` = 'en' instead of hoping for it. */
const EXPORT_FOLDER = 'Export Folder';

/** `export.folder.none.copy`, en side, `src/i18n/messages/exportChromeAttachment.ts` line 120. The refusal is asserted
 *  with the app's own sentence, because "nothing was exported" said in silence is the wall ask 29 exists to remove. */
const NO_FOLDER_COPY = 'No folder is picked in the tree - nothing was exported.';

/** The address half 2 answers, and the only address this file lets itself name -- on the `Download`, not on a response. */
const EXPORT_PATH_PART = '/export';

/** The first half of that address, and the strict half the censuses below match on. */
const NOTENODES_PATH_PART = '/api/notenodes/';

/**
 * THE NAME THE USER IS HANDED, asserted EXACT and not as a `.zip` suffix. `SCRATCH_FOLDER` is `e2e/helpers/scratch.ts`
 * line 28's `ZZ E2E`; `NoteExportService.zipFileNameFor` names the file from the folder it walked, so the folder's own
 * title IS the file name (`ZZ E2E.zip`, which is what the probe saw the download event carry). The name is asserted
 * exact because the empty `anchor.download` in `src/features/export/treeZipExport.ts` exists for this one fact (D-26: one
 * owner of a name, not two) and a suffix match could not tell the server's name from a browser's guess.
 */
const EXPORT_ZIP_NAME = `${SCRATCH_FOLDER}.zip`;

/**
 * THE WRITE CENSUS, registered before any press, exactly as `e2e/uiRead.spec.ts` registers it.
 * `URL` is deliberately not used: the config whose `include` covers `e2e` (`tsconfig.node.json`) carries `lib: ES2023`
 * and no DOM lib, so `new URL(...)` is a type error here. `request.url()` is already a full string and it is enough.
 */
function writeCensus(page: Page): string[] {
  const writes: string[] = [];

  page.on('request', (request) => {
    const url = request.url();

    if (request.method() !== 'GET' && url.includes('/api/')) {
      writes.push(`${request.method()} ${url}`);
    }
  });

  return writes;
}

/** Every request this page made to half 2's address, whatever its method. */
function exportRequests(page: Page): string[] {
  const seen: string[] = [];

  page.on('request', (request) => {
    if (request.url().includes(NOTENODES_PATH_PART) && request.url().endsWith(EXPORT_PATH_PART)) {
      seen.push(`${request.method()} ${request.url()}`);
    }
  });

  return seen;
}

/** Every file this page was handed by a download, by the name it was given. */
function downloadNames(page: Page): string[] {
  const names: string[] = [];

  page.on('download', (download: Download) => {
    names.push(download.suggestedFilename());
  });

  return names;
}

/**
 * Open the `Node` group and return its `Export Folder` entry, WITHOUT clicking it.
 * `./helpers/scratch.ts`'s `menuCommand` clicks in the same breath, which is the right shape for a write flow and the
 * wrong shape here: this file has to be able to say whether the entry EXISTS before it decides what pressing it means,
 * because the flag can remove it from the group entirely and a missing entry is a fact worth naming.
 */
async function nodeExportEntry(page: Page): Promise<Locator> {
  await groupButton(page, WORD.groupNode).click();

  return page.locator('.q-menu:visible').first().getByText(EXPORT_FOLDER, { exact: true }).first();
}

/** The scratch folder this file READS and never makes. Its children and notes go into the ZIP; it is not edited. */
async function requireLiveScratch(page: Page): Promise<void> {
  await expect(treeRow(page, SCRATCH_FOLDER)).toBeVisible();
}

test.use(SIGNED_IN_USE);

test("the app's own Node -> Export Folder hands the browser a real ZIP the backend built", async ({ page }) => {
  await openSignedIn(page);

  const writes = writeCensus(page);
  const downloads = downloadNames(page);

  await requireLiveScratch(page);
  await selectTreeRow(page, SCRATCH_FOLDER);

  // THE APP'S OWN ENTRY, ON THE FOLDER THE TREE HAS PICKED -- and the only wait armed here is the DOWNLOAD EVENT, armed
  // BEFORE the press. `src/features/export/treeZipExport.ts` composes no request and imports neither `axios` nor
  // `../../api/client`: it mounts an anchor (`href` = `/api/notenodes/{id}/export`, `download` empty) and clicks it, so
  // the browser fetches the link itself and answers it through its download manager. A `waitForResponse` here can only
  // ever time out, because no page event reports that fetch (measured above); this wait is the one the page does fire.
  const saved: Promise<Download> = page.waitForEvent('download');

  const entry = await nodeExportEntry(page);
  await expect(entry).toBeVisible();
  await entry.click();

  const download = await saved;

  // WHAT THE USER ACTUALLY GETS: ONE file, named by the SERVER, on the address this app composed, that did not fail.
  expect(download.suggestedFilename()).toBe(EXPORT_ZIP_NAME);
  // THE ADDRESS MOVES HERE, off the response that was never observable. `download.url()` is the address the browser was
  // asked to fetch -- the app's own path, resolved against the page origin and carried to the backend by
  // `vite.config.ts`'s `/api` rewrite. It stays on the app's own origin and it stays one GET path; `treeZipExportUrl`
  // composes no query string, so the path ends at `/export`.
  expect(download.url()).toContain(NOTENODES_PATH_PART);
  expect(download.url().endsWith(EXPORT_PATH_PART)).toBe(true);
  expect(await download.failure()).toBeNull();
  // `path()` waits for the download to finish and answers the file the browser saved -- non-null is the claim that a real
  // file exists on disk, which is the thing only a browser can answer and no unit test can reach.
  expect(await download.path()).not.toBeNull();
  // ONE download, and it is the one above. A second entry would mean the press reached something else as well.
  expect(downloads).toEqual([EXPORT_ZIP_NAME]);

  // NO BYTE COUNT, ON PURPOSE AND NOT BY OMISSION. `Download` in the installed Playwright (1.65.0) has `cancel` /
  // `createReadStream` / `delete` / `failure` / `page` / `path` / `saveAs` / `suggestedFilename` / `url` and NO `size()`,
  // and the response whose `body()` could have carried a count is not observable for a download (measured above). The
  // bytes of both halves are already pinned without a browser -- `src/features/export/treeZipExport.test.ts` 13 tests
  // and `markdownExport.test.ts` 15 -- so a byte claim here would be a second, weaker owner of a fact that is already
  // owned, bought with a file handle on Playwright's own temp directory.

  // 0 WRITE. An export is a READ (the owner's answer (a) of 2026-10-30 is what keeps the entry out of the grey-outs for
  // exactly this reason), so a single non-GET against `/api/` here would mean the export path wrote to his database.
  // THE CENSUS STAYS STRICT -- `method !== 'GET'` AND `/api/` -- because a bare `/export` match lands on vite's own
  // module paths (`/src/features/export/...`, `/src/i18n/messages/exportChromeAttachment.ts`), which is a false positive
  // this hand measured and is not willing to inherit.
  expect(writes).toEqual([]);
});

test('nothing picked: the entry answers a named refusal, asks the backend for nothing, and downloads nothing', async ({
  page,
}) => {
  await openSignedIn(page);

  const writes = writeCensus(page);
  const exports = exportRequests(page);
  const downloads = downloadNames(page);

  // NO row is picked, on purpose. A fresh `/browse` answers "nothing picked" -- the same state `e2e/noteSave.spec.ts`
  // leans on when it asserts `Note -> New` is DARK -- and `src/features/ui/useMenu.ts` reads `treeStore.selectedNode`
  // AT THE PRESS, so the refusal is decided by the app at the click and not by this harness.
  const entry = await nodeExportEntry(page);

  // NOT dark. The grey-outs of ask 29 reach eleven entries of the `Node` and `Note` groups, and this entry is not one
  // of them: the marked folder is exactly the state the show-deleted tick can put under a click, and "a dark entry would
  // answer with a silence". The refusal instead happens at the press and says its own sentence.
  await expect(entry).toBeVisible();
  await expect(entry).toBeEnabled();
  await entry.click();

  await expect(page.locator('.q-notification:visible')).toContainText(NO_FOLDER_COPY);

  // A short, named wait -- not a test's full timeout. If a request or a download were coming, it would come in this
  // window; 1,000 ms is longer than the whole live walk of the test above took, so silence here is a real silence.
  await page.waitForTimeout(1000);

  expect(exports).toEqual([]);
  expect(downloads).toEqual([]);
  expect(writes).toEqual([]);
});
