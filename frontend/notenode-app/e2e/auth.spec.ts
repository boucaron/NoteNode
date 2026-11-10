import { expect, test } from '@playwright/test';

import { SIGNED_IN_USE } from './helpers/session';
import { openSignedIn, groupButton, WORD } from './helpers/scratch';

/**
 * P6 row 6 option (c) -- stage C, file 1 of 3: `MASTER_PLAN` sec 10 `P6.5`'s first golden path, the
 * **login -> browse** half of "login -> browse -> save" (`docs/P6-E2E-PLAN.md` section 9 stage C).
 *
 * WHAT IT PROVES, IN ONE SENTENCE: the session the owner kept with his own headful login
 * (`docs/P6-E2E-PLAN.md` section 6 option 2, his word "Go for 2") is enough to reach the app, and the app answers the
 * browse page instead of handing the browser to Keycloak -- which is the exact opposite of what stage A's second test
 * proves about an anonymous `/browse` (`e2e/noLogin.spec.ts`, same harness, no storage state).
 *
 * WHAT THIS FILE DOES NOT DO: 0 login typed, 0 credential read, 0 cookie / header / token read, 0 act on
 * `e2e/.auth/state.json` beyond handing it to Playwright through `SIGNED_IN_USE`, no request that writes, 0 act against
 * the owner's Firefox door (`127.0.0.1:9224`), and nothing outside `localhost`.
 */

test.use(SIGNED_IN_USE);

test('the kept session lands on the app and the browse page paints', async ({ page }) => {
  await openSignedIn(page);

  // The guard in `./helpers/session.ts` already refused a landing on Keycloak's authorize address. This is the other
  // half of the same reading: the app origin, on the route the router itself declares (`src/router/index.ts`,
  // createWebHistory, `/browse`).
  await expect(page).toHaveURL(/localhost:5173\/browse/);

  // The browse chrome: the two groups the golden paths press (`menu.group.node.label` / `menu.group.note.label`) and
  // the two panels they act on (`tree.panel.title.label` / `notes.panel.title.label`). Words, from the en side of
  // `src/i18n/messages.ts`, because the run SETS the locale instead of hoping (section 10's risk 6).
  await expect(page.getByText(WORD.treePanel, { exact: true }).first()).toBeVisible();
  await expect(page.getByText(WORD.notesPanel, { exact: true }).first()).toBeVisible();
  await expect(groupButton(page, WORD.groupNode)).toBeVisible();
});

test('the same session answers a second visit with no login typed', async ({ page }) => {
  await openSignedIn(page);

  // A storage state that works is one that survives the page leaving and coming back -- the same thing the owner's
  // `--load-storage` read-back command shows him by hand. `workers: 1` and `retries: 0` in `playwright.config.ts` keep
  // this one writer against one stack.
  await page.reload();

  await expect(page).toHaveURL(/localhost:5173\/browse/);
  await expect(groupButton(page, WORD.groupNode)).toBeVisible();
  await expect(groupButton(page, WORD.groupNote)).toBeVisible();
});
