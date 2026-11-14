import { expect, test } from '@playwright/test';

import { keycloakAuthorizePattern } from './helpers/session';

/**
 * P6 row 6 option (c) -- stage A, `docs/P6-E2E-PLAN.md` section 9. Stage A is the ONLY stage that needs no login,
 * no credential, no storage state and no database write, so it is the stage that can prove the harness, the
 * tsconfig wiring, the lint and the format fit before anything reaches the owner's data or his session.
 *
 * EVERY ASSERTION BELOW RESTS ON A READING TAKEN AT THIS STOP, NOT ON A SENTENCE FROM A PLAN:
 *   - `GET http://localhost:5173/`  -> 200. vite is up on its own pid; this harness starts nothing.
 *   - `GET http://localhost:8085/check-auth` with no session and a wildcard Accept header  -> **401, 0 redirects**.
 *   - the same address with `Accept: text/html` (what a top-level browser navigation sends) -> **302 ->
 *     `http://localhost:8085/oauth2/authorization/keycloak`**, and following that chain answers **2 redirects** and
 *     lands 200 on `http://localhost:8081/realms/notenode/protocol/openid-connect/auth?...` -- Keycloak's own
 *     authorize page. `state`, `nonce` and `code_challenge` are present in that URL and are NOT asserted on,
 *     because they change every hop of every flow.
 *
 *     TODAY THE SAME CHAIN LANDS ON THIS STACK'S OWN KEYCLOAK HOST -- `172.28.171.126:8081` measured at the 14 Nov
 *     run: WSL's own address on this box, published by this stack's own Keycloak container, because
 *     `docs/DEPLOY-PLAN.md` section 29 moved the issuer and WSL re-assigns that address. The host is therefore READ
 *     AT RUN TIME from Keycloak's own answer (below) instead of typed here; the address quoted above is what stage A
 *     measured on 10 Nov. The owner's `ASK 211` answer "A", 14 Nov 2026.
 *   - the anonymous SPA route is `src/router/index.ts`'s one guard: its `/check-auth` read fails, the failure is
 *     not a 403 permission refusal, so it calls `src/stores/session.ts`'s `redirectToLogin(window.location.href)`,
 *     which sets `window.location.href` to `${VITE_BACKEND_URL}/check-auth?redirect=...` -- the html navigation
 *     the chain above was measured on.
 *
 * WHAT THIS FILE NEVER DOES: no login typed, no cookie read, no storage state written, no credential read, no press
 * of any control, no request that writes, nothing outside `localhost`, and NOTHING that reaches the Keycloak form
 * beyond reading the URL of the page it landed on. Asserting that a browser was handed a login page is not logging in.
 *
 * THE LOCALE IS NOT A HOPE: `src/i18n/messages.ts` answers `en` for a context that stores nothing
 * (`src/i18n/locale.ts`'s named default), and Playwright hands every test a FRESH context with an empty
 * `localStorage`, so the two English words below are the words the app paints. The owner's own browser may hold a
 * stored `notenode.locale`; this harness never sees it and never clears it, because it is not his browser.
 */

test('the public Home page paints its Welcome card and its Login control', async ({ page }) => {
  await page.goto('/');

  // `home.welcome.title.label` (en 'Welcome to NoteNode'), painted by src/views/Home.vue in a `text-h5` div --
  // a styled div, not a heading element, which is why this asks for the TEXT and not a `heading` role.
  await expect(page.getByText('Welcome to NoteNode')).toBeVisible();

  // `help.button.login.label` (en 'Login') -- the same dictionary row the Help page's own button asks.
  await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
});

test('an anonymous /browse leaves the SPA for the login path the backend answers', async ({ page }) => {
  await page.goto('/browse');

  // The guard's refusal is a navigation, not a page state, so the assertion is on where the browser ENDS.
  await page.waitForURL(/protocol\/openid-connect\/auth/);

  // The whole landing address in one assertion: the HOST, read at run time from Keycloak's own discovery answer
  // (`keycloakAuthorizePattern` in `e2e/helpers/session.ts`), plus the exact authorize path stage A measured. Read
  // together they say the SPA origin is gone -- the app did not paint a tree it has no session to fill.
  await expect(page).toHaveURL(await keycloakAuthorizePattern(page.request));
  await expect(page).not.toHaveURL(/localhost:5173/);
});
