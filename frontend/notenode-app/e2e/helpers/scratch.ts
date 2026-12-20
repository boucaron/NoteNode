import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { requireSignedIn } from './session';

/**
 * P6 row 6 option (c) -- stage C's shared half, `docs/P6-E2E-PLAN.md` section 9. Three signed-in specs share these
 * moves, so they are said ONCE here rather than three times in three files.
 *
 * THE SCRATCH NAMES ARE THE OWNER'S, NOT INVENTED HERE. `docs/P6-E2E-PLAN.md` section 12 door 5 (the scratch node name,
 * and the word that a write flow may run at all) was put as `ASK 126` on 2026-11-10 and answered by him, verbatim: "Yes
 * for sure". Section 7's suggestion `ZZ E2E` is therefore the name, and every node and note these specs create lives
 * under it. Cleanup is the app's own soft delete -- the P5.3 shape, reached through the app's own `Delete` menu entry --
 * and never a purge, never a `DELETE FROM`, never `git rm`, never a disk delete. A run that dies halfway leaves its
 * scratch behind on purpose, and the next run finds it by name instead of making a second mess.
 *
 * WHY THE LOCALE IS SET AND NOT HOPED FOR. Section 10's risk 6: a test that asserts on words asserts on nine languages.
 * These specs ask the ENGLISH rows of `src/i18n/messages.ts` ('Node', 'Note', 'New', 'Confirm', 'Show deleted',
 * 'Deleted'), so each run writes ONE key -- `notenode.locale` = 'en' (`src/i18n/locale.ts`'s own `APP_LOCALE_STORAGE_KEY`)
 * -- into the localStorage of the browser it launches. It is an `addInitScript` content string, so it lands in the page
 * AFTER the storage state has been loaded into that context and it changes nothing else in it. `frontend/notenode-app/e2e/.auth/state.json`
 * is never opened, printed, hashed or edited by this file: the owner made it with his own login and this harness only
 * ever hands it to Playwright. The init script is typed as a string and not as a function for a second, measured
 * reason: `tsconfig.node.json` (the config whose `include` covers `e2e`) carries `lib: ES2023` and no DOM lib and the
 * project has no `@types/node`, so a `window.localStorage` reference written in TypeScript here would be a type error.
 */

/** Door 5, his word: the folder every write flow lives under. */
export const SCRATCH_FOLDER = 'ZZ E2E';

/** The throwaway folder `treeCrud.spec.ts` creates, delete-marks and restores UNDER the scratch folder. */
export const SCRATCH_CHILD = 'ZZ E2E Child';

/** The note `noteSave.spec.ts` creates, saves into and then soft deletes. */
export const SCRATCH_NOTE = 'ZZ E2E Note';

/** The words the specs press, read from `src/i18n/messages.ts` (en side) and named here so a drift shows as one line. */
export const WORD = {
  groupNode: 'Node',
  groupNote: 'Note',
  new: 'New',
  del: 'Delete',
  restore: 'Restore',
  save: 'Save',
  confirm: 'Confirm',
  title: 'Title',
  showDeleted: 'Show deleted',
  deletedBadge: 'Deleted',
  treePanel: 'Tree Nodes',
  notesPanel: 'Notes',
} as const;

const SET_LOCALE = { content: 'window.localStorage.setItem("notenode.locale", "en");' };

/**
 * THE SECOND INIT SCRIPT, ADDED 14 Nov 2026 AT THE OWNER'S WORD VERBATIM **"fix it"**, HARNESS SIDE.
 *
 * WHAT IT CLEARS, AND WHY IT EXISTS. The editor is Vditor, and Vditor CACHES THE EDITOR TEXT IN localStorage BY DEFAULT:
 * `frontend/notenode-app/public/vditor/dist/index.js` carries `cache = { id: "vditor".concat(id) }` next to
 * `localStorage.setItem(vditor.options.cache.id, text)`, and the read side `getItem(vditor.options.cache.id)`; the shipped type file
 * `public/vditor/dist/types/index.d.ts` says of that cache "use localStorage ... default value: true". The application passes 0 `cache:`
 * option anywhere (`grep -c "cache:" src/features/editor/useMarkdownEditor.ts` answers 0), so the default is live, and the id Vditor
 * appends is its mount element -- `src/features/editor/vditorConfig.ts:27` names them `desktop: 'vditor'` and `mobile: 'vditorMobile'`, so
 * the two key names this application writes are `vditorvditor` and `vditorvditorMobile`.
 *
 * WHY THAT BREAKS FOUR ROWS. Playwright's storage state SAVES and RESTORES localStorage. So a draft the owner left in the editor inside
 * the login window (his `--save-storage` window, `./session.ts`'s `CAPTURE_COMMAND`) rides into `e2e/.auth/state.json` and lands back in the
 * editor of EVERY later test, before that test does anything -- which replaces the mount copy `# Loading` (`useMarkdownEditor.ts:200`,
 * `initialValue: msg('history.preview.loading.copy')`) that `richBlocks.spec.ts:121`, `uiRead.spec.ts:476` and `uploadInsert.spec.ts:72` read,
 * and it puts FIVE rendered images into a `toHaveCount(1)` assertion at `uploadInsert.spec.ts:335`. Measured on the live stack 14 Nov 2026:
 * the text those four rows received was the markdown of the owner's own note `test` (658 B, under the folder `child`, last changed 2026-11-02,
 * carrying the attachment link `1c77eaa7...`) -- read out of the container's own copy database in SELECTs only at his word, and 0 test in this
 * harness ever clicks a note named `test` or a folder named `child`.
 *
 * WHY THE PREFIX IS ENOUGH AND IS SAFE. This application's own localStorage use is TWO calls in one file -- `src/i18n/locale.ts` reads and
 * writes `notenode.locale`, and 0 other `localStorage` call exists in `src` -- and that key starts with `notenode`, not `vditor`. So clearing
 * every key that starts with `vditor` clears Vditor's two cache names and 0 key this application owns. It is 0 change to the app: the owner's
 * own draft protection (a refresh does not lose what he was typing) stands untouched, because this line runs only in the browser this
 * harness launches. It follows `SET_LOCALE`'s own shape and its own precedent -- a plain content string, so 0 DOM reference is written in
 * TypeScript here (see this file's header for why a typed reference would be a type error), and localStorage is reached the same unguarded
 * way `SET_LOCALE` already reaches it in every frame these specs run in.
 *
 * RE-TAKEN 2026-12-20 (review row 7, the stale-prose sweep -- comments only; 0 needle of the clearing line below moved,
 * 0 spec touched). The TWO-calls-in-one-file count two paragraphs above is the reading of the day it was written and is
 * no longer the reading of this tree. A re-take of `src` (`.ts` / `.vue`, test files excluded, `getItem` / `setItem` /
 * `removeItem` / `clear` counted one by one) answers 42 call sites in 6 files: `src/i18n/locale.ts` 2 (`notenode.locale`),
 * `src/features/assistant/i18n/app.ts` 3 (`notenode.locale` plus its `scopechat_locale` read), `src/features/assistant/store.ts`
 * 4 (`notenode.sessions`, `notenode.activeSession`), `src/features/navigation/useLayoutPanels.ts` 4 (the two width keys and
 * the three layout-flag keys of the 2026-12-20 storage act), `src/stores/assistantRequestStore.ts` 21 (`notenode.endpoint`,
 * `notenode.apiKey`, `notenode.model` and the `notenode.*` request settings its reset clears) and
 * `src/stores/legacyStorageMigration.ts` 8 (the one-time `fcp_*` / `scopechat_locale` copy). WHAT THE SENTENCE ABOVE WAS
 * PROTECTING is what the re-take confirms rather than contradicts: every key this application reads or writes is
 * `notenode.*`, `fcp_*` or `scopechat_*`, and 0 storage key spelled `vditor*` exists in `src` -- the only `vditor`
 * spellings there are DOM ids, editor mount classes and the package import. So the prefix line below still clears
 * Vditor's own cache names and 0 key this application owns.
 */
const CLEAR_VDITOR_CACHE =
  'Object.keys(window.localStorage).filter((k) => k.indexOf("vditor") === 0).forEach((k) => window.localStorage.removeItem(k));';

/** The dialog that is actually open. Several dialogs are mounted and hidden, so every dialog act is scoped here. */
export function openDialog(page: Page): Locator {
  return page.locator('.q-dialog:visible');
}

/**
 * The row's label as a pattern: anchored on the label itself, allowing exactly ONE thing beside it -- the
 * `common.state.deleted.label` badge a soft deleted row is badged with. A bare substring match would let the parent
 * answer for the child, since `ZZ E2E Child` contains `ZZ E2E`.
 */
function wholeLabel(name: string): RegExp {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return new RegExp(`^${escaped}( ${WORD.deletedBadge})?$`);
}

/**
 * One tree row, by the role QTree gives it. MEASURED THE HARD WAY: this file first matched rows with
 * `.q-tree__node-header` + an anchored text filter, and the run answered 0 elements while its OWN accessibility snapshot
 * showed the row as `treeitem "ZZ E2E"`. The named cause, read off `src/components/TreePanel.vue`'s markup: its
 * `default-header` slot puts a `QTooltip` INSIDE every row (item 28's who-and-when line), and a text filter reads a
 * hidden descendant too -- so the row's text is never only its label. The role and its accessible name are the app's own
 * contract, and they carry the label plus the delete badge and nothing else. The English badge word stands because this
 * harness SETS the locale (see this file's header) instead of hoping -- section 10's risk 6 answered, not assumed.
 *
 * NO PANEL SCOPE, said plainly because it is the other half of the same lesson: the snapshot shows ONE browse chrome at
 * this viewport and the panel-scoped chain answered nothing. The price is a rule the specs follow: the dialog pickers
 * (`NewNodeDialog.vue`, `NewNoteDialog.vue`, the two move dialogs) render a SECOND tree, so every row act happens while
 * no dialog is open.
 */
export function treeRow(page: Page, name: string): Locator {
  return allTreeRows(page, name).first();
}

/** EVERY row of that name, un-counted. `treeCrud.spec.ts` pins this to ONE, because a scratch name the harness reuses
 *  must not quietly become two rows -- the same reason section 7 names the scratch instead of letting each run invent one. */
export function allTreeRows(page: Page, name: string): Locator {
  return page.getByRole('treeitem', { name: wholeLabel(name) });
}

/** The deleted badge of one row, or nothing when the row carries none. */
export function rowBadge(row: Locator): Locator {
  return row.locator('.q-badge');
}

/**
 * Register the wait for one write the app is ABOUT to make, BEFORE the press that makes it -- the order is the point.
 * The reading is the backend's own answer, named by method and path (`src/api/client.ts` carries `baseURL: '/api'`,
 * decision D16 / gotcha G44, so `src/api/endpoints/*.ts`'s prefix-free paths reach the browser as `/api/...`). This is
 * what replaced a reload in these specs: reloading straight after a Confirm can interrupt the write the Confirm started,
 * and a reload also resets `src/stores/trashStore.ts`, which puts the show-deleted tick back OFF.
 */
export function waitForWrite(page: Page, method: string, pathPart: string): Promise<Response> {
  return page.waitForResponse(
    (response) => response.request().method() === method && response.url().includes(pathPart),
  );
}

/**
 * Re-read the tree from a fresh answer, with the marked walk included.
 *
 * WHY THE TICK IS PART OF THE RELOAD AND NOT A SEPARATE FAVOUR: `src/stores/trashStore.ts` is Pinia state, and a page
 * reload resets it to its own default -- which means the tick is OFF again and a marked folder is nowhere in the tree.
 * Measured the hard way at this stop: a run that reloaded after a delete answered the live tree, then red, then answered
 * the deleted tree, because the reload also interrupted the write the Confirm had just started. So every reload here
 * re-presses the tick, waits for `/notenodes/inactive`, and opens the scratch row -- and no spec reloads behind this
 * helper's back.
 */
export async function reloadTree(page: Page): Promise<void> {
  const activeWalk = page.waitForResponse((response) => response.url().includes('/api/notenodes/active'));

  await page.reload();
  await activeWalk;
  await requireSignedIn(page);
  await showMarkedRows(page);
}

/** One notes-table row -- `QTable` renders it as a `row` role, and the title is one cell among several (the tick cell,
 *  the date cells, the tags), so this one IS a substring match: there is exactly one such note in this harness's scratch
 *  and it is named where it is used. */
export function notesRow(page: Page, title: string): Locator {
  return page.getByRole('row').filter({ hasText: title }).first();
}

/**
 * One group's button in the browse chrome. MEASURED, not guessed: the first run of these specs failed on
 * `getByRole('button', { name: 'Node' })` and its own accessibility snapshot showed why -- Quasar's `q-btn-dropdown`
 * (`src/components/MenuList.vue`, variant `bar`) gives that button the accessible name `Expand "Node"`, and the model's
 * WORD sits inside it as a label span alongside a Material-Icons ligature (`folder`), so the button's own text is
 * `folder Node`. The match below therefore asks for the dictionary word (`menu.group.<group>.label`, en side) as an
 * exact-text element INSIDE a Quasar button, which ignores both Quasar's own sentence and the icon's ligature.
 */
export function groupButton(page: Page, group: string): Locator {
  return page
    .locator('button.q-btn')
    .filter({ has: page.getByText(group, { exact: true }) })
    .first();
}

/**
 * Open the app at `/browse` with the owner's kept session and prove the two facts every later act rests on: the
 * browser was NOT handed to Keycloak (`requireSignedIn`, `./session.ts`), and the browse page painted its two menu
 * groups. `workers: 1` in `playwright.config.ts` is what keeps one writer against one live stack.
 */
export async function openSignedIn(page: Page): Promise<void> {
  await page.addInitScript(SET_LOCALE);
  await page.addInitScript(CLEAR_VDITOR_CACHE);
  await page.goto('/browse');
  await requireSignedIn(page);

  await expect(groupButton(page, WORD.groupNode)).toBeVisible();
  await expect(groupButton(page, WORD.groupNote)).toBeVisible();
}

/**
 * Press one entry of one menu group. The group is a `q-btn-dropdown` labelled by `menu.group.<group>.label`
 * (`src/components/MenuList.vue`, variant `bar`), and its entries are the `q-item` rows of the `q-menu` that opens --
 * so the press is scoped to the menu that is VISIBLE, because every group's menu exists in the DOM hidden.
 */
export async function menuCommand(page: Page, group: string, entry: string): Promise<void> {
  await groupButton(page, group).click();
  const menu = page.locator('.q-menu:visible').first();
  await menu.getByText(entry, { exact: true }).first().click();
}

/** The Confirm button of the dialog that is open (`common.button.confirm.label`). */
export async function confirmDialog(page: Page): Promise<void> {
  await confirmDialogButton(page).click();
}

function confirmDialogButton(page: Page): Locator {
  return openDialog(page).getByRole('button', { name: WORD.confirm, exact: true });
}

/** Fill the dialog's one title input (`common.title.label`) and Confirm. Used by both the folder and the note create. */
export async function fillTitleAndConfirm(page: Page, title: string): Promise<void> {
  const input = openDialog(page).getByLabel(WORD.title, { exact: true });
  await input.fill(title);
  await confirmDialog(page);
}

/** Click a tree row so the menu acts on it (QTree's own `update:selected`, `src/components/TreePanel.vue`). */
export async function selectTreeRow(page: Page, name: string): Promise<void> {
  await treeRow(page, name).click();
}

/** Open a row's children. Quasar draws `.q-tree__arrow` and rotates it when the row is open (QTree.js:1305-1306). */
export async function expandTreeRow(page: Page, name: string): Promise<void> {
  const arrow = treeRow(page, name).locator('.q-tree__arrow');

  if ((await arrow.count()) === 0) {
    return;
  }

  const klass = (await arrow.getAttribute('class')) ?? '';

  if (!klass.includes('q-tree__arrow--rotate')) {
    await arrow.click();
  }
}

/** The tree panel's own show-deleted tick (`common.tick.showDeleted.label`). MEASURED: the accessibility snapshot
 *  renders it as `checkbox "Show deleted"`, and the notes panel carries its OWN twin, so the tree's is the first of the
 *  two in the page's own order. Pressed only when it is not already on -- the wait below is owed only then.
 *
 *  HOW IT IS PRESSED SINCE 22 Nov 2026, and the measurement that changed it: a mouse `click()` on this control is the
 *  one act in this helper that the two engines do not answer the same way. Caught in the act in the branded Firefox
 *  channel (`C:/msys64/tmp/p8_r1985_tick_dom_probe.cjs`, output `p8_r1985_tick_dom_out.txt`, iteration 2): the click
 *  RETURNED, the control's own `aria-checked` stayed `false`, the app's `loadNodeNodes called` never ran, 0 request left
 *  the page and the marked-walk wait below then sat until the test timeout -- while the same iteration in Chromium
 *  answered `aria-checked=true`, the watch ran and `/notenodes/inactive` came back 200. It is rare and it is not the
 *  network: 80 presses of the same control on a quiet page moved 80 times in both engines
 *  (`p8_r1990_press_flake_rate_probe.cjs`), and every request of the marked walk is reported in both engines
 *  (`p8_r1988_walk_events_probe.cjs`: REQ 2 / RESP 2 / FINISHED 2 / FAILED 0 in each). What the Firefox half of the
 *  real runs costs is a click that lands 0 place -- this control carries a `q-tooltip` of its own
 *  (`src/components/TreePanel.vue:144`, the word `tree.panel.showDeleted.tip`, the one still on screen in the snapshot
 *  of a hung run) over the very point a coordinate press aims at, and the branded channel boots for ~20 s instead of
 *  ~0.4 s. So the press goes through the control's OWN keyboard act -- focus, then Space, which is how a person moves a
 *  Quasar checkbox without pointing at it (`src/components/TreePanel.vue` is 0 part of this: 0 line of `src/` moved).
 *  Measured on the same quiet page in both engines: 24 of 24 Space presses moved the tick (`p8_r1986`, `p8_r1990`). A
 *  keyboard act has no coordinate to miss and 0 tooltip standing over it. */
async function pressShowDeletedTick(page: Page): Promise<void> {
  const tick = page.getByRole('checkbox', { name: WORD.showDeleted, exact: true }).first();

  if (await tick.isChecked()) {
    return;
  }

  await tick.focus();
  await page.keyboard.press('Space');
}

/**
 * Put the MARKED rows on the screen and wait for the walk that carries them.
 *
 * `src/features/browse/useBrowseTreeWiring.ts` re-loads the tree out of BOTH walks -- `/notenodes/active` and
 * `/notenodes/inactive` (ruling (c)1) -- when the tick is on, and only then, so the wait is registered BEFORE the press
 * and is not owed when the tick is already on (its walk has already been answered). Without this, a folder this harness
 * delete-marked simply is not in the tree to be read.
 */
export async function showMarkedRows(page: Page): Promise<void> {
  const tick = page.getByRole('checkbox', { name: WORD.showDeleted, exact: true }).first();

  if (await tick.isChecked()) {
    await expandTreeRow(page, SCRATCH_FOLDER);

    return;
  }

  const inactiveWalk = page.waitForResponse((response) => response.url().includes('/api/notenodes/inactive'));

  await pressShowDeletedTick(page);

  // THE TICK, READ BACK BEFORE THE WALK IS WAITED FOR (added 22 Nov 2026, the other half of the Firefox fix named in
  // `pressShowDeletedTick`). `src/features/browse/useBrowseTreeWiring.ts:334-340` watches the two tick values and re-asks
  // BOTH walks when one of them moves, so the tick's own state is the app saying it took the press. Reading it here is
  // 0 weakened claim and 1 added claim: if a press ever lands 0 place again, this names it in 5 s as "the tick did not
  // move" instead of spending the run's whole wall-clock on a network answer that no longer has a reason to arrive.
  await expect(tick, `${WORD.showDeleted} did not move when it was pressed`).toBeChecked();

  await inactiveWalk;
  await expandTreeRow(page, SCRATCH_FOLDER);
}

/**
 * PROOF THAT THE APP FILES THE NEW ROW WHERE IT IS TOLD. Both create dialogs
 * (`src/features/node/NewNodeDialog.vue`, `src/features/note/NewNoteDialog.vue`) carry a parent picker whose picked key
 * is pre-filled by their own owner off the current selection, and QTree marks that row `aria-selected="true"`. Reading it
 * back before Confirm is what keeps the promise of section 7 real -- every scratch row lives UNDER `ZZ E2E` -- instead of
 * trusting that the pick travelled.
 */
export async function expectDialogParent(page: Page, parent: string): Promise<void> {
  const picked = openDialog(page).locator('[aria-selected="true"]');

  await expect(picked.first()).toContainText(parent);
}

/**
 * The scratch folder, made ONCE and reused (section 7). `Node -> New` with NO tree row picked means a ROOT
 * (`NewNodeDialog.vue`'s own rule: an empty picker is a root, and `menuGroups.ts`'s D2 keeps the entry LIVE on an empty
 * selection so an account with no folder can still make one), which is where `ZZ E2E` stands -- last in every listing,
 * so test junk never hides among the owner's own folders.
 *
 * WHY EVERY ACT HERE STARTS FROM A FRESH TREE ANSWER. A missing row is only evidence of a missing folder once the walk
 * has been answered -- reading the DOM the instant `/browse` paints could read "not there" while the request is still in
 * flight and make a second `ZZ E2E`. And a created child is only DRAWN once its parent is open, because QTree renders a
 * row's children inside the parent's own `.q-tree__children` and a fresh page starts with nothing expanded. The wait is
 * registered BEFORE the reload for the same reason: `src/api/client.ts` carries `baseURL: '/api'` (decision D16, gotcha
 * G44) and `src/api/endpoints/nodeService.ts` asks `/notenodes/active`, so the address the browser answers is
 * `/api/notenodes/active`.
 */
export async function ensureScratchFolder(page: Page): Promise<void> {
  await reloadTree(page);

  if ((await treeRow(page, SCRATCH_FOLDER).count()) > 0) {
    return;
  }

  await menuCommand(page, WORD.groupNode, WORD.new);
  await fillTitleAndConfirm(page, SCRATCH_FOLDER);
  await reloadTree(page);
  await expect(treeRow(page, SCRATCH_FOLDER)).toBeVisible();
}

/**
 * The throwaway folder UNDER the scratch one -- the row `treeCrud.spec.ts` can safely delete-mark and restore, because
 * it is a folder of this harness's own making and never one the owner made.
 *
 * THE THREE STATES IT MEETS, all read from the app and none assumed, because `docs/P6-E2E-PLAN.md` section 7 says a
 * crashed run leaves its scratch behind ON PURPOSE and the next run finds it by name:
 *   1. no such row yet -- make it, and prove the dialog is filing it UNDER `ZZ E2E` before it is confirmed;
 *   2. the row, LIVE -- use it;
 *   3. the row, standing DELETE-MARKED from a run that died halfway -- bring it back with the app's own `Restore` entry
 *      before this harness starts its own mark-and-restore cycle, so a leftover is never a mystery and never a purge.
 * State 3 can only be seen with the marked walk on the screen, which is why the count is read AFTER `reloadTree` has put
 * the tick on and waited for `/notenodes/inactive`.
 */
export async function ensureScratchChild(page: Page): Promise<void> {
  if ((await treeRow(page, SCRATCH_CHILD).count()) === 0) {
    await selectTreeRow(page, SCRATCH_FOLDER);
    await menuCommand(page, WORD.groupNode, WORD.new);
    await expectDialogParent(page, SCRATCH_FOLDER);

    const created = waitForWrite(page, 'POST', '/api/notenodes');

    await fillTitleAndConfirm(page, SCRATCH_CHILD);
    await created;
    await reloadTree(page);
    await expect(treeRow(page, SCRATCH_CHILD)).toBeVisible();

    return;
  }

  if ((await rowBadge(treeRow(page, SCRATCH_CHILD)).count()) > 0) {
    await selectTreeRow(page, SCRATCH_CHILD);

    const restored = waitForWrite(page, 'PATCH', '/restore');

    await menuCommand(page, WORD.groupNode, WORD.restore);
    await restored;
  }

  await expect(rowBadge(treeRow(page, SCRATCH_CHILD))).toHaveCount(0);
}

/** The notes panel's OWN show-deleted tick -- the twin of the tree's, and the switch that puts a marked NOTE row back
 *  in the table. MEASURED at this stop: the browse page's own accessibility snapshot answers exactly two
 *  `checkbox "Show deleted"` rows in one order, the tree panel's first and the notes panel's second.
 *
 *  WHICH ANSWER IS WAITED FOR, and why it moved. `src/features/trash/useTrashPanel.ts`'s `noteRows` builds the table out
 *  of TWO reads -- `GET /notes/parent/{parentId}` for the folder's live page and `GET /notes/inactive` for the whole
 *  application's trash, narrowed to that folder -- and it joins them only after BOTH have answered. This helper waited
 *  on any `/api/notes/...` response, which the live parent read answers FIRST, so the tick could be pressed and the
 *  helper return while the marked half was still in flight: `e2e/noteSave.spec.ts` then read "no such row", asked for a
 *  second note of the same title, and met the backend's refusal (measured at the next stop, in that file's own words).
 *  The wait is therefore on the trash address itself. */
export async function showMarkedNotes(page: Page): Promise<void> {
  const tick = page.getByRole('checkbox', { name: WORD.showDeleted, exact: true }).nth(1);

  if (await tick.isChecked()) {
    return;
  }

  const trashWalk = page.waitForResponse((response) => response.url().includes('/api/notes/inactive'));

  await tick.click();
  await trashWalk;
}

/**
 * Is a row of that name on the notes table at all -- WAITED for, with a ceiling, instead of read once.
 *
 * WHY A WAIT AND NOT A COUNT: the joined list above is applied after two reads answer, so a count read in the instant
 * after the tick is not an answer about the database, it is an answer about timing. A bounded wait turns "not yet" into
 * "no such row", which is the only distinction this harness is allowed to make.
 */
export async function notesRowPresent(page: Page, title: string): Promise<boolean> {
  return notesRow(page, title)
    .waitFor({ state: 'attached', timeout: 4_000 })
    .then(() => true)
    .catch(() => false);
}

/** Is the row of that name the one carrying the app's own delete marking -- the same bounded wait, asked of the marking. */
export async function notesRowIsMarked(page: Page, title: string): Promise<boolean> {
  return markedNotesRows(page, title)
    .first()
    .waitFor({ state: 'attached', timeout: 4_000 })
    .then(() => true)
    .catch(() => false);
}

/**
 * Come back to the browse page and land on the scratch folder's notes, with every answer waited for. A reload resets
 * `src/stores/treeStore.ts` too, so the folder has to be picked again before the notes table holds anything -- and the
 * note list is a FOLDER read (`src/api/endpoints/noteService.ts`'s `/notes/parent/{parentId}`), which is why picking the
 * folder is not a courtesy but the thing that makes the table answer.
 */
export async function reloadOntoScratchNotes(page: Page): Promise<void> {
  const activeWalk = page.waitForResponse((response) => response.url().includes('/api/notenodes/active'));

  await page.reload();
  await activeWalk;
  await requireSignedIn(page);
  await showMarkedRows(page);

  // MEASURED FIX AT THE NEXT STOP (2026-11-10): the wait for the folder read is registered HERE and not after the pick.
  // It stood below `selectTreeRow` until this hand ran the file that uses it live, and the rule this helper's own header
  // states -- the wait BEFORE the press -- is the reason: the pick is what starts `/notes/parent/{parentId}`, and a
  // `waitForResponse` registered after it can miss the answer it is waiting for. Same rule as `waitForWrite`.
  const notesWalk = page.waitForResponse((response) => response.url().includes('/api/notes/parent/'));

  await selectTreeRow(page, SCRATCH_FOLDER);
  await notesWalk;
}

/**
 * A notes-table row that carries the app's OWN delete marking. NOT a badge: `src/components/NotesPanel.vue` marks a
 * soft deleted note row with the row class `note-deleted` (its `noteRowClass`, fed by `../features/trash/trashLabels.ts`'s
 * `noteStateLabel`), while `src/components/TreePanel.vue` badges a marked folder -- two surfaces, two markings, one
 * meaning. This is the notes half.
 */
export function markedNotesRows(page: Page, title: string): Locator {
  return page.locator('tr.note-deleted').filter({ hasText: title });
}

export function markedNotesRow(page: Page, title: string): Locator {
  return markedNotesRows(page, title).first();
}
