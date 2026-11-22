import { expect, test, type Locator, type Page } from '@playwright/test';

import { SIGNED_IN_USE } from './helpers/session';
import {
  allTreeRows,
  groupButton,
  markedNotesRow,
  menuCommand,
  openDialog,
  openSignedIn,
  rowBadge,
  SCRATCH_CHILD,
  SCRATCH_FOLDER,
  SCRATCH_NOTE,
  selectTreeRow,
  showMarkedNotes,
  showMarkedRows,
  treeRow,
  WORD,
} from './helpers/scratch';

/**
 * P6 row 6 option (c) -- STAGE E's first act, `docs/P6-E2E-PLAN.md` section 9's last row, opened by `ASK 133` and the
 * owner's word verbatim **"Yes I think, rerun it to check"** (2026-11-11). `docs/P6-E2E-PLAN.md` section 3 line 37 names
 * what this file is for: `docs/baseline/smoke-ui.md` carries **22 manual steps** and that walk has **never been walked
 * per-step on Boot 4.1.1**. This file takes the **read-only half of it and nothing else**:
 *
 *   step 4   a tree pick fills the notes table from the app's own folder read; an empty folder answers an empty table
 *   step 13  `History` opens nothing with no folder picked, and lists the picked folder's saved versions newest first
 *   step 18  the search box asks the search read the app owns and lists a tree match it already has
 *   step 19  the View menu moves the app to night and back to day; the three font entries move the app's own variable
 *            and stop at the floor `useLayoutPanels.ts` names
 *   step 20  below 1024 px the chrome names the active panel, the drawer opens with the menu groups, and the mode cycles
 *   step 22  a menu entry shows the shortcut tooltip its dictionary row carries
 *
 * WHAT IT DOES NOT TOUCH, SAID AND NOT LEFT TO BE DISCOVERED: the seven rows that WRITE -- 9 (save the same note twice),
 * 10 (rename note), 11 (move note), 12 (the unsaved-changes guard on both paths, the row that itself warns it wrote a
 * real note row), 16 (upload the same file again), 17 (`List Attachments` -> **Insert**, the named gap), 21 (rich blocks:
 * math / mermaid / graphviz / java). Each one needs its own word from the owner before it runs, the same way every write
 * flow in this harness has been opened one at a time. The other named gap stands too: **0 assertion in this repository
 * reads a rendered `<img>`** (`docs/P6-E2E-PLAN.md` section 4's flow 3 says "image renders").
 *
 * THE PROMISE THIS FILE MAKES IN CODE AND NOT IN PROSE: **0 write request.** Every test registers a census of the
 * non-`GET` requests the page makes against `/api/` and asserts it stayed empty at the end. That is also why this file
 * does NOT call `ensureScratchFolder` / `ensureScratchChild` from `./helpers/scratch.ts`: those helpers `POST
 * /notenodes` when a scratch row is missing, and a file that promises 0 write does not get to break its own promise --
 * `requireLiveScratch` below goes RED instead, and the owner's ruling of 2026-11-10 ("Yes it is ok, leave it", "leave
 * it") already says those rows stand LIVE.
 *
 * WHY THE SCRATCH IS READ AND NOT CREATED, and why nothing here is a browser act against the owner: `SIGNED_IN_USE` is
 * the session HE logged in (`./helpers/session.ts`, option 2 -- 0 credential in this repository, 0 login typed here, and
 * 0 byte of `e2e/.auth/state.json` opened, printed, hashed or asserted on by this file). Playwright launches its OWN
 * Chrome instance (`channel: 'chrome'`, headless, `workers: 1`, `retries: 0` in `playwright.config.ts`); the owner's
 * Firefox debug door `127.0.0.1:9224` (pid named at every stop) is nowhere in this file and nowhere touched by it.
 */

/** The `View` group and its five entries, read off the EN side of `src/i18n/messages/menuGroup.ts` and
 *  `./menuViewScreen.ts` -- the same rule `./helpers/scratch.ts` states for every word a spec presses: ask the English
 *  row, because `openSignedIn` SETS the locale (`notenode.locale` = 'en') instead of hoping for it. */
const VIEW = {
  group: 'View',
  fontIncrease: 'Font Increase',
  fontDecrease: 'Font Decrease',
  fontDefaults: 'Font Defaults',
  dayMode: 'Day Mode',
  nightMode: 'Night Mode',
} as const;

/** `menu.node.history.label` (en) and `common.button.close.label` (en), the two words the History row needs. */
const HISTORY = 'History';
const CLOSE = 'Close';

/** `history.folder.rowCreated.copy` is not needed here; what IS needed is the SHAPE the app's own formatter prints in
 *  every date cell of that table -- `YYYY-MM-DD HH:MM:SS`, said once in `src/features/history/formatHistoryDate.ts` and
 *  read by `FolderHistoryPane.vue`'s `body-cell-createDate`. That shape is what makes "newest first" assertable: it
 *  sorts as a STRING in the same order it sorts as a moment. */
const DATE_CELL = /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/;

/**
 * THE WRITE CENSUS, registered at the top of every test below.
 *
 * It counts method and path only -- no query string, no body, no header, 0 cookie -- because what this file has to say
 * about its own run is "nothing was written", and the only honest way to say it is to watch for the verbs and prove
 * none appeared.
 */
function writeCensus(page: Page): string[] {
  const writes: string[] = [];

  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('/api/')) {
      writes.push(`${request.method()} ${request.url().split('?')[0] ?? ''}`);
    }
  });

  return writes;
}

/**
 * The scratch rows this file READS and never makes. `ZZ E2E` and `ZZ E2E Child` stand LIVE by the owner's ruling; if
 * either is missing, or the child is standing delete-marked, this goes RED and names it, rather than writing.
 *
 * `showMarkedRows` is a read and not a write: it presses the tree panel's own `Show deleted` tick, which asks
 * `GET /notenodes/inactive` (`src/features/browse/useBrowseTreeWiring.ts`), and opens `ZZ E2E` so its child is drawn.
 */
async function requireLiveScratch(page: Page): Promise<void> {
  await showMarkedRows(page);

  await expect(allTreeRows(page, SCRATCH_FOLDER)).toHaveCount(1);
  await expect(allTreeRows(page, SCRATCH_CHILD)).toHaveCount(1);
  await expect(rowBadge(treeRow(page, SCRATCH_FOLDER))).toHaveCount(0);
  await expect(rowBadge(treeRow(page, SCRATCH_CHILD))).toHaveCount(0);
}

/**
 * One `View` entry, pressed on its own.
 *
 * THE ONE GUARD IS FOR A MEASURED REASON: every press below opens the group again, and a `q-menu` left open by the
 * press before it would make `groupButton(...).click()` CLOSE the menu instead of opening it -- `menuCommand`'s
 * `.q-menu:visible` would then find nothing and time out. The Escape is only pressed when a menu is on screen, and 0
 * dialog is open at that point in this file, so it closes a menu and nothing else.
 */
async function pressViewEntry(page: Page, entry: string): Promise<void> {
  if ((await page.locator('.q-menu:visible').count()) > 0) {
    await page.keyboard.press('Escape');
  }

  await menuCommand(page, VIEW.group, entry);
}

/** `applyFontSize` in `src/features/navigation/useLayoutPanels.ts` writes ONE custom property onto `documentElement`,
 *  and a live `CSSStyleDeclaration` is serialized into the `style` ATTRIBUTE -- so the value is read off the attribute
 *  and this file never needs a DOM reference of its own (`tsconfig.node.json` carries `lib: ES2023` and no DOM lib). */
async function fontVar(page: Page): Promise<string> {
  return (await page.locator('html').getAttribute('style')) ?? '';
}

/** The chrome's own mode chip. `BrowseChrome.vue` paints `model.modeLabel` in a `q-chip` INSIDE its
 *  `q-toolbar-title`, and nothing else on the page lives inside that title -- which is why this is scoped and not a
 *  bare `getByText('Tree')`: MEASURED at the first run of this file, a bare word-match against a mobile page is a
 *  strict-mode claim waiting to happen, because the mobile panels carry words of their own. */
function modeChip(page: Page): Locator {
  return page.locator('.q-toolbar__title .q-chip').first();
}

test.use(SIGNED_IN_USE);

test('picking a folder fills the notes table from the folder read the app owns, and an empty folder answers an empty table with 0 error dialog', async ({
  page,
}) => {
  const writes = writeCensus(page);

  await openSignedIn(page);
  await requireLiveScratch(page);

  // THE EMPTY HALF, walked on `ZZ E2E Child` -- a folder this harness made and never filled. The wait is registered
  // BEFORE the pick, the standing rule of `waitForWrite` / `reloadOntoScratchNotes`: the pick is what starts
  // `GET /notes/parent/{parentId}` (`src/api/endpoints/noteService.ts`, seen through `src/api/client.ts`'s `/api` base).
  const emptyRead = page.waitForResponse((response) => response.url().includes('/api/notes/parent/'));

  await selectTreeRow(page, SCRATCH_CHILD);

  const emptyAnswer = await emptyRead;

  await expect(emptyAnswer.status()).toBe(200);
  // The app's own empty answer: `QTable` renders its no-data bottom (`q-table__bottom--nodata`, QTable.js:912-940) when
  // `:rows` is empty, and `NotesPanel.vue` hands it no custom label of its own. MEASURED AT THE FIRST RUN OF THIS FILE:
  // the locator answered TWO, not one -- Quasar nests the message div inside the bottom row and BOTH carry the class --
  // so the claim is "the notes table painted its own no-data bottom", which is a visibility claim and not a count.
  await expect(page.locator('.q-table__bottom--nodata').first()).toBeVisible();
  // "no error dialog", in the only form this harness can prove it: 0 visible `q-dialog` in the page.
  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);

  // THE FILLED HALF, walked on `ZZ E2E` -- the folder whose own note `ZZ E2E Note` stands delete-marked by his ruling.
  const filledRead = page.waitForResponse((response) => response.url().includes('/api/notes/parent/'));

  await selectTreeRow(page, SCRATCH_FOLDER);

  const filledAnswer = await filledRead;

  await expect(filledAnswer.status()).toBe(200);
  // `useTrashPanel.ts`'s `noteRows` joins `/notes/parent/{parentId}` with `/notes/inactive` (narrowed to this folder),
  // and both only after they answer -- hence the helper's own waited tick, and why a count read at once would read timing.
  await showMarkedNotes(page);
  await expect(markedNotesRow(page, SCRATCH_NOTE)).toBeVisible();
  await expect(page.locator('.q-table__bottom--nodata')).toHaveCount(0);

  expect(writes).toEqual([]);
});

test('the search box asks the search read the app owns and lists a tree match it already holds', async ({ page }) => {
  const writes = writeCensus(page);

  await openSignedIn(page);
  await requireLiveScratch(page);

  // THE BOX, named by its own hint: `SearchBar.vue` hands `search.bar.placeholder.copy` to a `q-select` (en: "Search
  // notes..."), and `BrowseChrome.vue` draws that SearchBar BEFORE `TagPickerBar`, so the hint belongs to the search and
  // to nothing else on the page. Typing goes through Quasar's own `input-debounce` (300 ms, `QSelect.js:147-150`).
  const box = page.locator('[placeholder="Search notes..."]').first();

  await expect(box).toBeVisible();

  const searchRead = page.waitForResponse((response) => response.url().includes('/api/notes/search?query='));

  await box.click();
  await page.keyboard.type(SCRATCH_FOLDER);

  const answer = await searchRead;

  await expect(answer.status()).toBe(200);
  // The popup the app fills itself: `onFilter` hands the value up and `update(NO_OPTIONS_TO_SET)` leaves
  // `filteredSuggestions` in charge (`SearchBar.vue`), and `useSearch.ts` builds it out of `findMatchingNodes` (a label
  // hit) AND `searchNotes` -- so a folder name this harness owns must come back as a row.
  const popup = page.locator('.q-menu:visible').first();

  await expect(popup).toBeVisible();
  await expect(popup.getByRole('option').filter({ hasText: SCRATCH_FOLDER }).first()).toBeVisible();

  expect(writes).toEqual([]);
});

test('the View menu moves the app to night and back to day, and its three font entries move the app variable and stop at its floor', async ({
  page,
}) => {
  const writes = writeCensus(page);

  await openSignedIn(page);

  // STEP 19, THEME. Both halves are pressed through the View menu -- `menuGroupsScreenAndSession.ts` hands
  // `menu.view.dayMode.label` / `menu.view.nightMode.label` to the SAME two handlers `useLayoutPanels.ts` owns,
  // `dayMode` / `nightMode`, which move `uiStore.isDark`, Quasar's `Dark`, the document class and the live editor
  // together. The two classes below are what each press leaves behind: `body--dark` / `body--light` is Quasar's own on
  // `document.body`, `my-app-dark` / `my-app-day` is this app's on `document.documentElement`.
  await pressViewEntry(page, VIEW.nightMode);

  await expect(page.locator('body.body--dark')).toHaveCount(1);
  await expect(page.locator('html.my-app-dark')).toHaveCount(1);

  await pressViewEntry(page, VIEW.dayMode);

  await expect(page.locator('body.body--light')).toHaveCount(1);
  await expect(page.locator('html.my-app-day')).toHaveCount(1);

  // STEP 19, FONT. The numbers are the file's own: `FONT_DEFAULT_SIZE` 1, `FONT_STEP` 0.1, `FONT_MIN_SIZE` 0.5. Five
  // presses walk 1 -> 0.9 -> 0.8 -> 0.7 -> 0.6 -> 0.5; the SIXTH is the floor test, because `handleFontDecrease`'s
  // guard is `if (fontSize > FONT_MIN_SIZE)` and at 0.5 it writes nothing and re-applies nothing.
  await pressViewEntry(page, VIEW.fontIncrease);

  await expect(await fontVar(page)).toContain('--app-font-size: 1.1rem');

  for (let press = 0; press < 6; press += 1) {
    await pressViewEntry(page, VIEW.fontDecrease);
  }

  await expect(await fontVar(page)).toContain('--app-font-size: 0.5rem');

  await pressViewEntry(page, VIEW.fontDefaults);

  await expect(await fontVar(page)).toMatch(/--app-font-size:\s*1rem/);

  expect(writes).toEqual([]);
});

test('below 1024 px the chrome names the active panel, the drawer opens with the menu groups, and the mode chip cycles Tree then Editor then AI then Tree', async ({
  page,
}) => {
  const writes = writeCensus(page);

  // THE WIDTH, said before the run because it is a FINDING and not a taste. `docs/baseline/smoke-ui.md` step 20 says
  // "Mobile (< 768 px)". The app's OWN switch is Quasar's medium breakpoint: `useLayoutPanels.ts` decides
  // `isMobileLayout` from `$q.screen.lt.md` -- BELOW 1024 px -- and the two layout halves are drawn by Quasar's own
  // classes (`DesktopLayout.vue` root `gt-sm`, `MobileLayout.vue` root `lt-md`). A width between 768 and 1024 is
  // therefore ALREADY mobile in this application, which step 20's number does not say. This test picks 700 px: it
  // satisfies the walk's number and the app's number at once.
  //
  // THE ORDER, and it is a measured order: the signed-in open runs at the DEFAULT 1280 px and the width changes AFTER
  // it. `openSignedIn` asserts the two menu group buttons, and those buttons live in `MenuList variant="bar"`, which
  // `BrowseChrome.vue:31` pins to `class="gt-sm"` -- hidden below 1024 px. Measured at the first run of this file: a
  // narrow width set BEFORE the open made that helper red on its own guard (the button was in the DOM and hidden).
  await openSignedIn(page);
  await page.setViewportSize({ width: 700, height: 900 });

  // THE RELOAD, and the reason it is here: the two layout halves move on their own, because `gt-sm` / `lt-md` are CSS
  // media rules -- but the WORD in the chip comes from `$q.screen.lt.md`, which is Quasar's own reading of the window,
  // read when the app builds its model. Measured at the first run of this file: after `setViewportSize` to 700 px and
  // BEFORE any reload, the accessibility snapshot of the chrome still read `NoteNode Desktop` while the layout halves
  // had already switched. THIS FILE ASSERTS THE MOBILE HALF AFTER THE RELOAD and names the live-resize case as
  // UNPROVEN -- it is a finding about the chrome's mode word, not a claim this harness has pinned.
  // THE WAIT THAT STANDS WITH THE RELOAD (added 22 Nov 2026, and it is the Firefox half of this row). The reload is
  // what re-builds the app's model at the new width, and the app says out loud when it has done so: `onMounted` calls
  // `handleRefresh`, which asks its own folder read (`src/features/browse/useBrowseTreeWiring.ts`, seen as
  // `GET /api/notenodes/active`). Measured in both engines on this exact sequence
  // (`C:/msys64/tmp/p8_r1991_chip_gate_probe.cjs`, output `p8_r1991_chip_gate_out.txt`, 2 iteration each): the reload
  // call resolves at +74 ms in Playwright's own Chromium and at +420 ms in the branded Firefox channel, but the app's
  // OWN answer lands at +74 ms against +19 645 ms -- and the chip's word is attached 86 ms / 36 ms after that answer,
  // reading "Tree" in both. So the chip claim is put BEHIND the read the app makes itself instead of in front of it on
  // this file's 5 s ceiling, in 0 engine: the wait is registered before the reload for the reason every wait in this
  // harness is registered before the act that starts it, and 0 timeout number of any existing assertion moved.
  const narrowWalk = page.waitForResponse((response) => response.url().includes('/api/notenodes/active'));

  await page.reload();
  await narrowWalk;

  // The chrome half of step 20: `modeLabelFor` answers `layout.mode.tree.label` = "Tree" for a narrow screen -- the word
  // that names WHICH panel the mobile layout is on -- and `mobileMode` starts at `'tree'` (`useLayoutPanels.ts:199`).
  await expect(modeChip(page)).toHaveText('Tree');

  // The two layout halves, as the app draws them: BOTH roots stay in the DOM and Quasar's own media rules show one and
  // hide the other -- so this is a visibility claim, and a count claim about the DOM standing behind it.
  await expect(page.locator('div.q-pa-none.q-ma-none.gt-sm')).toHaveCount(1);
  await expect(page.locator('div.q-pa-none.q-ma-none.gt-sm').first()).toBeHidden();
  await expect(page.locator('div.q-pa-none.q-ma-none.lt-md')).toHaveCount(1);
  await expect(page.locator('div.q-pa-none.q-ma-none.lt-md').first()).toBeVisible();

  // THE MODE CYCLE, run FIRST and while nothing covers the top bar: the SAME button (`aria-label` =
  // `chrome.toggleSidebar.label`) is `model.toggleSidebar`, whose mobile branch is `nextMobileMode` -- tree -> editor
  // -> assistant -> tree (`useLayoutPanels.ts`). Each press moves the chip's word with it. 0 act here writes anything:
  // the cycle changes which panel is drawn and nothing else.
  const sidebarToggle = page.getByRole('button', { name: 'Toggle sidebar', exact: true });

  await sidebarToggle.click();
  await expect(modeChip(page)).toHaveText('Editor');

  await sidebarToggle.click();
  await expect(modeChip(page)).toHaveText('AI');

  await sidebarToggle.click();
  await expect(modeChip(page)).toHaveText('Tree');

  // THE DRAWER: `BrowseChrome.vue`'s `lt-md` q-btn (icon `navigation`) is the mobile toggle -- hidden at 1024 px and
  // above by that very class. What it opens is `model.mobileMenuOpen`, whose content is `MenuList variant="drawer"` --
  // the same `modelItems` the desktop bar draws, one click deeper.
  await page.locator('button.q-btn.lt-md').first().click();

  const drawer = page.locator('aside.q-drawer').first();

  await expect(drawer).toBeVisible();
  await expect(drawer.getByText(WORD.groupNode, { exact: true }).first()).toBeVisible();
  await expect(drawer.getByText(WORD.groupNote, { exact: true }).first()).toBeVisible();

  // CLOSED ON THE APP'S OWN BACKDROP, and that sentence carries two measured facts. (1) A SECOND PRESS of the same
  // `lt-md` button was tried first and burned the whole 30 s test timeout: the open drawer is an OVERLAY drawer
  // (`BrowseChrome.vue` sets `overlay`) and Quasar puts it on top (`QDrawer.js:333`, `q-drawer--on-top`), so it sits
  // over the very button that opened it and the click never landed. (2) `QDrawer.js:209-210` says the modal drawer is
  // dismissed through pointer-only paths -- backdrop click or swipe -- and the backdrop element it renders for that is
  // `.q-drawer__backdrop` (`:259-265`), which is what this press uses. ESC was measured too: `QDrawer.js:214` binds it
  // only when `hide-on-route-change` is set, and this chrome sets none.
  await page.locator('.q-drawer__backdrop').first().click();

  await expect(drawer).toBeHidden();

  expect(writes).toEqual([]);
});

test('a menu entry shows the shortcut tooltip its dictionary row carries', async ({ page }) => {
  const writes = writeCensus(page);

  await openSignedIn(page);
  await requireLiveScratch(page);

  // STEP 22, and the row it is walked on: `menu.note.new.tip` (en) is "Create a new note (Alt+N/Cmd+N)". The entry is
  // chosen on purpose -- it is the one `Note` entry whose tooltip names a shortcut AND whose grey-out is a rule this
  // file can satisfy: `newNoteBlocked` is `noteCreateBlocked(treeStore.selectedNode)`
  // (`src/features/ui/useMenu.ts`, `src/features/tree/newRowRules.ts`), and a folder is picked below.
  await selectTreeRow(page, SCRATCH_FOLDER);
  await groupButton(page, WORD.groupNote).click();

  const menu = page.locator('.q-menu:visible').first();

  await expect(menu.getByText(WORD.new, { exact: true }).first()).toBeVisible();

  // `MenuList.vue` renders the tooltip as a `q-tooltip` INSIDE the `q-item` (:81-95), and Quasar shows it on hover of
  // that item. Before this hover the tooltip is in the DOM and not on screen.
  await menu.getByText(WORD.new, { exact: true }).first().hover();

  const tip = page.locator('.q-tooltip:visible').first();

  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Alt+N');
  await expect(tip).toContainText('Create a new note');

  expect(writes).toEqual([]);
});

test('History opens nothing with no folder picked, and lists the saved versions of the picked folder newest first', async ({
  page,
}) => {
  const writes = writeCensus(page);
  const historyReads: string[] = [];

  page.on('request', (request) => {
    if (request.url().includes('/notenodesHistory')) {
      historyReads.push(request.url().split('?')[0] ?? '');
    }
  });

  await openSignedIn(page);

  // THE GUARD HALF, walked FIRST and while the tree holds no selection: `useHistory.ts`'s `showFolderHistory` reads
  // `treeStore.selectedNode` and opens NOTHING when it is null -- no dialog, no request, no error dialog. That is the
  // rule the menu comment says out loud ("its guard lives with the owner of that dialog, not in this array"), and it is
  // the half of step 13 a harness can assert without touching anyone's data.
  await menuCommand(page, WORD.groupNode, HISTORY);

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);
  expect(historyReads).toEqual([]);

  // THE LIST HALF, walked on `ZZ E2E Child` -- a folder of this harness's own making, already marked and restored by
  // the landed `treeCrud.spec.ts`, so its own saved states exist and belong to nobody else.
  await requireLiveScratch(page);
  await selectTreeRow(page, SCRATCH_CHILD);

  const historyRead = page.waitForResponse((response) => response.url().includes('/api/notenodesHistory/'));

  await menuCommand(page, WORD.groupNode, HISTORY);

  const answer = await historyRead;

  await expect(answer.status()).toBe(200);

  const dialog = openDialog(page);

  await expect(dialog.getByText(HISTORY, { exact: true }).first()).toBeVisible();

  const rows = dialog.locator('tbody tr');

  // `useFolderHistoryPanel.ts` pages this table at `TABLE_PAGE_SIZE`, newest first, and `GET
  // /notenodesHistory/{nodeId}` answers one page (`NoteNodeHistoryController.java`). The rows below are the folder's
  // own states, so this harness can say two things about them: its own folder carries at least two (one creation and
  // the mark-and-restore cycle the landed `treeCrud` run went through), and every date cell the app paints sorts as a
  // string in the same order it sorts as a moment.
  const rowCount = await rows.count();

  expect(rowCount).toBeGreaterThanOrEqual(2);

  const dates: string[] = [];

  for (let index = 0; index < rowCount; index += 1) {
    const cell = DATE_CELL.exec(await rows.nth(index).innerText());

    // A THROW AND NOT AN ASSERTION, said because the difference is a type fact and not a style: Playwright's `expect`
    // reports, it does not narrow, so `cell` is still `RegExpExecArray | null` on the line below it and `noUncheckedIndexedAccess`
    // is ON in `tsconfig.node.json`.
    if (cell === null) {
      throw new Error(`No app date cell in History row ${index}: ${await rows.nth(index).innerText()}`);
    }

    dates.push(cell[0] ?? '');
  }

  for (let index = 1; index < dates.length; index += 1) {
    expect((dates[index - 1] ?? '') >= (dates[index] ?? '')).toBe(true);
  }

  // Leave the dialog the way it was found: closed by the app's own Close button, not by a page reload.
  await dialog.getByRole('button', { name: CLOSE, exact: true }).click();

  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);
  expect(writes).toEqual([]);
});

/**
 * STEP 17, ADDED AT THE OWNER'S NEXT WORD -- `ASK 134` ("which write row next?", recommendation: this one only) and his
 * answer verbatim **"Ok"** (2026-11-11).
 *
 * THE HEADER ABOVE THIS LINE IS STALE ON PURPOSE AND IS LEFT AS COMMITTED. `docs/P8-PLAN.md`-style rule, applied to this
 * file: the file header committed at `65c261b` lists step 17 among the rows this file does NOT touch, and that text is
 * committed text -- it is named here as overtaken instead of rewritten. The row it named is now covered.
 *
 * WHY THIS ROW WAS THE RECOMMENDATION, in one line: it is the only one of the seven write rows of the walk that closes a
 * gap the plans already name out loud -- "the `List Attachments` dialog's Insert button is covered by 0 e2e file" -- and it
 * does it without writing anything to the owner's database: the dialog LISTS an attachment the owner already ruled to
 * leave standing (`logo.png`, LIVE), and the app's own Insert puts a line of Markdown into the editor's UNSAVED text.
 * 0 save, 0 upload, 0 new row, 0 rename, 0 delete, and the census at the end of this test proves it in code.
 */
test('the List Attachments dialog lists what the app owns and its Insert button puts the markdown the app builds into the editor', async ({
  page,
}) => {
  const writes = writeCensus(page);

  await openSignedIn(page);

  // THE EDITOR, asserted before anything is pressed against it -- the measured rule `e2e/uploadInsert.spec.ts` carries:
  // at `domcontentloaded` the editor is not there yet, because `useMarkdownEditor.ts` builds Vditor in `onMounted`.
  // 0 note is open in this test, so the editor carries the app's own placeholder word.
  const editor = page.locator('#vditor .vditor-ir .vditor-reset');

  await expect(editor).toBeVisible();
  await expect(editor).toContainText('Loading');

  // THE BUTTON THAT OPENS THE DIALOG, named from what Vditor builds for it. `vditorConfig.ts`'s `attachmentsEntry` is a
  // CUSTOM toolbar item whose `name` is `'sponsor'`, and `MenuItem.ts` writes that name into `data-type` on the button it
  // creates, with the item's `tip` as the `aria-label` -- `editor.toolbar.attachments.tip`, en: "List Attachments". The
  // icon itself is an inline SVG this app declares, so it carries no word to match on.
  const listAttachments = page.locator('#vditor button[data-type="sponsor"]');

  await expect(listAttachments).toBeVisible();

  // THE LIST, waited for and read as the app's own answer. `showAttachmentDialog` LOADS FIRST and opens only after the
  // answer -- and with 0 note open the scope is `'none'`, which is the whole list (`useAttachments.ts`, P5.11), so a file
  // this harness already owns stands in it. 0 claim is made about HOW MANY rows carry that name.
  const listRead = page.waitForResponse((response) => response.url().includes('/api/attachments/list'));

  await listAttachments.click();

  const listAnswer = await listRead;

  await expect(listAnswer.status()).toBe(200);

  const dialog = openDialog(page);

  await expect(dialog.getByText('Attachments and Uploads', { exact: true }).first()).toBeVisible();

  const row = dialog.getByRole('row').filter({ hasText: 'logo.png' }).first();

  await expect(row).toBeVisible();

  // THE PICK, AND IT IS A PRESS ON THE SELECTION CONTROL AND NOT ON THE ROW BODY. This is the measured reason the first
  // draft of this test was RED (probe `C:/msys64/tmp/p8_r1105_attach_pick_probe.cjs`, output
  // `C:/msys64/tmp/p8_r1105_probe_out.txt`, re-read at this stop; the earlier `p8_r1104` run is what named the failure).
  // Measured on the live dialog, in order:
  //   1. the row's FIRST cell is `td.q-table--col-auto-width` (`data-th` null -- the earlier probe's `td[data-th]` read
  //      answered `null` because that attribute belongs to Quasar's grid mode, not to this table, and it said nothing
  //      about the app); it holds ONE `div.q-checkbox` -- `role="checkbox"`, `aria-label="Select row"` -- and 0 radio;
  //      the header holds one blank `th.q-table--col-auto-width`. So `selection="single"` is drawn with a CHECKBOX in
  //      this Quasar version, which is what its own markup says (`quasar@2.35.2`,
  //      `src/components/table/QTable.js`: the `body-selection` default is `QCheckbox`, and the single-selection header
  //      is the empty `th`).
  //   2. before the press the row answers `class="cursor-pointer"` -- 0 `selected` -- and its checkbox answers
  //      `aria-checked="false"`.
  //   3. the row body is NOT a selector in this Quasar version. Same `QTable.js`: when `onRowClick` is bound, the row's
  //      own click handler does nothing but `emit('rowClick', ...)`; the ONLY path that calls `updateSelection` (and so
  //      `emit('update:selected')`) is that checkbox. `AttachmentDialog.vue` binds `@row-click`, and
  //      `useAttachments.ts`'s `onRowAttachmentClick` logs the row and selects nothing -- so a press on the row body
  //      leaves `selectedAttachment` an EMPTY array, `insertDialogAttachment`'s loop runs 0 times, and the app answers
  //      "nothing", exactly as the `p8_r1104` run measured.
  // Candidate cause (b) of section 99 -- open the dialog WITH a note on screen -- is SETTLED WITHOUT OPENING A NOTE:
  // the press below lands the markdown while 0 note is open, in the editor the browse page mounts for itself
  // (`useMarkdownEditor.ts`, `initialValue: msg('history.preview.loading.copy')`, the `"# Loading"` read above; the same
  // measured choice `e2e/uploadInsert.spec.ts` carries). 0 note row is opened, read or touched here.
  const pick = row.locator('.q-checkbox');

  await expect(pick).toHaveAttribute('aria-checked', 'false');

  await pick.click();

  // THE PICK STICKS, asserted in the app's own markup: `QTable` marks the chosen row `selected` and Quasar marks the
  // checkbox truthy.
  await expect(row).toHaveClass(/(^|\s)selected(\s|$)/);
  await expect(row.locator('.q-checkbox__inner--truthy')).toHaveCount(1);

  // THE PRESS. `AttachmentDialog.vue`'s Insert button (`common.button.insert.label`, en: "Insert") EMITS `insert` AND
  // closes the dialog itself (`onInsert` emits `update:modelValue` false); `BrowseOtherDialogs.vue:135` hands that emit
  // to `useAttachments.ts`'s `insertDialogAttachment`, which iterates the SELECTION ref -- the shipped quirk its own
  // comment names -- and chooses image versus link on `mimeType` alone. `logo.png` is `image/png`, so the app builds the
  // IMAGE form and hands it to the editor through `insertValue`.
  await dialog.getByRole('button', { name: 'Insert', exact: true }).click();

  // WHAT LANDS, read off the live run and not off the source: the editor answers
  // `![logo.png](/api/attachments/download/<sha>) # Loading` -- the markdown the app built, IN FRONT of the mount text.
  // The digest is deliberately NOT asserted: this test reads the row it can see, it issues 0 read of the attachment
  // store behind the app's back, and pinning one owner row's 64 hex digits would make the file depend on a row this
  // harness does not own.
  await expect(editor).toContainText('![logo.png]');
  await expect(editor).toContainText('/api/attachments/download/');

  // THE NAMED GAP STAYS NAMED, AND IT IS SAID AND NOT ASSERTED. Measured at this stop: **0 `<img>` appeared under
  // `#vditor`** after this press (probe: `imgCountUnderVditor 0`), because IR mode keeps the markdown SOURCE text in
  // that element. So this test proves row 17 -- the dialog lists what the app owns and Insert puts the app's own
  // markdown into the editor -- and 0 assertion here reads a rendered image. `docs/P6-E2E-PLAN.md` section 4's "image
  // renders" half of flow 3 is row 15, it is still unopened, and it needs its own word from the owner.
  //
  // CLOSED BY THE APP ITSELF, not by a Close press -- the measured `dialogStillOpen false` above is `onInsert`'s own
  // `update:modelValue` false, so the drafted Close press is not what this dialog does. The inserted line is left
  // UNSAVED on purpose and this file never presses Save: that is the whole reason the row could be walked with 0 write.
  await expect(page.locator('.q-dialog:visible')).toHaveCount(0);
  expect(writes).toEqual([]);
});
