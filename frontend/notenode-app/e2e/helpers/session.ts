import { type APIRequestContext, type Page, type Response } from '@playwright/test';

/**
 * P6 row 6 option (c) -- stage B of `docs/P6-E2E-PLAN.md` section 9, opened by the owner's word "Go for 2": his
 * answer to `ASK 125`, which is section 6's OPTION 2 -- "the owner logs in once, Playwright keeps the state".
 *
 * WHAT THIS FILE OWNS: the NAME of the storage-state file stage C's signed-in specs will load, the command that
 * MAKES it -- which is the owner's hand and not this harness's -- and one guard that says in words why a signed-in
 * run with no state lands on Keycloak instead of on the app.
 *
 * WHAT IT DOES NOT OWN, ON PURPOSE:
 *   - 0 LOGIN. No credential is typed here, no `E2E_USER` / `E2E_PASSWORD` is read, no Keycloak form is filled and
 *     no field is focused. Option 2 was chosen over option 3 exactly so that no password sits in this repository
 *     and no login is ever typed by this hand.
 *   - 0 STORAGE STATE WRITTEN OR READ BY THIS HAND. The file is made by the owner's own run below. Its CONTENT is
 *     never opened, printed, hashed, logged or asserted on here: it holds his session (cookies for the app origin
 *     and for Keycloak, plus the `localStorage` of both), and `docs/P6-E2E-PLAN.md` section 6 prices it that way.
 *   - 0 WIRING INTO `playwright.config.ts`. The signed-in `use` belongs to stage C's specs, on his word. Wiring a
 *     not-yet-existing state file into the shared config now would fault the two stage-A specs that need no session
 *     at all -- and stage A stands green today.
 *
 * WHY NO `node:fs`, NO `node:path` AND NO `process` APPEAR HERE, in the file rather than in a chat: this project
 * has no `@types/node` (measured at this stop: `node_modules/@types` answers `chai`, `deep-eql`, `esrecurse`,
 * `estree`, `json-schema` -- no `node` entry), and `tsconfig.node.json` -- the config whose `include` covers the
 * TypeScript files under `e2e` -- is bundler mode with `lib: ES2023` and `noEmit`. A node built-in import would be a
 * type error in a file whose whole job is to NAME a path and to read a URL.
 *
 * WHAT IS NOT HERE EITHER: no `globalSetup`, no fixture, no project. Stage A's config stands exactly as committed;
 * this file adds nothing to it until a signed-in spec exists to ask for it.
 */

/**
 * The state file, named ONCE so a helper and three specs cannot spell it three ways.
 *
 * It is relative to `frontend/notenode-app` -- the folder `npm run test:e2e` runs from, and the folder Playwright
 * already resolves this harness's own relative paths from (`testDir: './e2e'`, `outputDir: './test-results'` in
 * `playwright.config.ts`), which is why the same string works for the CLI flag below and for `test.use` later.
 *
 * It is GIT-IGNORED at `.gitignore` line 83 (`frontend/notenode-app/e2e/.auth/`, appended with stage A), it is
 * 0 bytes today because 0 login has happened in this harness, and it never becomes a committed path.
 */
export const AUTH_STATE_PATH = 'e2e/.auth/state.json';

/**
 * THE OWNER'S COMMAND -- his hand runs it, this harness never does. Read off the installed CLI (`Version 1.65.0`,
 * `npx playwright open --help` read at this stop): `--channel` accepts `chrome` (this machine owns Chrome and
 * `~/AppData/Local/ms-playwright` holds 0 entries, so 0 browser download) and `--save-storage` writes the context's
 * storage state when HE CLOSES the window.
 *
 * `open` and not `codegen`, deliberately: `codegen` prints the actions it watched, and a login typed in front of a
 * recorder would put his password on his own screen. `open` shows a plain window, records nothing and saves the
 * state on close. Run from `frontend/notenode-app`, with vite and the backend already up (`scripts/stack.sh status`
 * names both pids at every stop -- this harness starts nothing).
 */
export const CAPTURE_COMMAND =
  'npx playwright open --channel=chrome --save-storage=e2e/.auth/state.json http://localhost:5173/';

/** The same state read back, for HIM to see that the session kept is the session he made. Again his hand. */
export const RELOAD_COMMAND =
  'npx playwright open --channel=chrome --load-storage=e2e/.auth/state.json http://localhost:5173/#/browse';

/**
 * Keycloak's own authorize PATH, MEASURED in stage A and asserted there (`e2e/noLogin.spec.ts`): the backend's
 * `/check-auth` chain -- `401` on a wildcard Accept, `302 -> /oauth2/authorization/keycloak` on a browser's
 * `Accept: text/html` -- lands 2 redirects later on this path. A signed-in run must NOT end there, and
 * `state` / `nonce` / `code_challenge` are not looked at, because they change every hop of every flow.
 *
 * THE HOST IS NO LONGER TYPED HERE -- the owner's `ASK 211` answer "A" (14 Nov 2026). Stage A measured the host as
 * `localhost:8081`; since `docs/DEPLOY-PLAN.md` section 29 this stack's Keycloak calls ITSELF by its own WSL address,
 * and WSL re-assigns that address. A typed host therefore goes stale by itself, so the host of this same hop is READ
 * AT RUN TIME from Keycloak's own answer, below. 0 address of this box is written in this file.
 */
const KEYCLOAK_AUTHORIZE_PATH = '/realms/notenode/protocol/openid-connect/auth';

/**
 * WHERE THE HARNESS ASKS, and what it takes from the answer: `localhost:8081` is this stack's own published Keycloak
 * door on this machine (`scripts/preflight.sh` names the container that publishes it at every run) and Keycloak's
 * realm discovery document answers the issuer Keycloak itself uses. The ONLY thing taken from that document is the
 * HOST of the authorize hop. 0 credential, 0 cookie, 0 header, 0 token: `.well-known/openid-configuration` is a
 * public document of the realm, and it is the same read `docs/DEPLOY-PLAN.md` sections 26-30 measured from here.
 *
 * WHY THIS SHAPE AND NOT `process.env` / `deploy/.env`: `tsconfig.node.json` covers the whole `e2e` tree with
 * `lib: ES2023` and 0 `@types/node` (measured: `node_modules/@types` answers `chai`, `deep-eql`, `esrecurse`,
 * `estree`, `json-schema`), so a file-system or `process` read here is a type error, and the deploy side's env file
 * is a secret file this harness has no reason to open. Keycloak's own answer carries the same fact with 0 secret in
 * it.
 */
const KEYCLOAK_DISCOVERY = 'http://localhost:8081/realms/notenode/.well-known/openid-configuration';

let keycloakHostCache: string | null = null;

async function readKeycloakHost(request: APIRequestContext): Promise<string> {
  const response = await request.get(KEYCLOAK_DISCOVERY);

  if (!response.ok()) {
    throw new Error(
      `Keycloak answers ${response.status()} at ${KEYCLOAK_DISCOVERY}, so this harness cannot name the host it is ` +
        'allowed to see. Is the stack up? `bash scripts/deploy.sh status` names the containers.',
    );
  }

  const body = (await response.json()) as { issuer?: unknown };
  const issuer = typeof body.issuer === 'string' ? body.issuer : '';
  const host = /^[a-z+]+:\/\/([^/?#]+)/i.exec(issuer)?.[1];

  if (!host) {
    throw new Error(`Keycloak names 0 issuer at ${KEYCLOAK_DISCOVERY} -- this harness refuses to guess a host.`);
  }

  return host;
}

/**
 * The host this stack's Keycloak calls ITSELF by, measured once per worker and typed in 0 file. `workers: 1` in
 * `playwright.config.ts` is why a plain cache is enough: one writer, one read.
 */
export async function keycloakHost(request: APIRequestContext): Promise<string> {
  if (keycloakHostCache === null) {
    keycloakHostCache = await readKeycloakHost(request);
  }

  return keycloakHostCache;
}

/** A pattern for the Keycloak authorize hop, built from the measured host instead of a typed one. */
export async function keycloakAuthorizePattern(request: APIRequestContext): Promise<RegExp> {
  const host = await keycloakHost(request);
  const escaped = host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return new RegExp(`^https?://${escaped}${KEYCLOAK_AUTHORIZE_PATH}`);
}

/** What a stage-C spec passes to `test.use(...)` to be handed the owner's session. Nothing else spells the path. */
export const SIGNED_IN_USE = { storageState: AUTH_STATE_PATH };

/**
 * The two signals `requireSignedIn` now waits on, and the ceiling on that wait. MEASURED at this stop, both ways:
 * `C:/msys64/tmp/p8_r1132_session_timeline_probe.cjs` (the URL timeline) and
 * `C:/msys64/tmp/p8_r1133_chrome_paint_probe.cjs` (the app's own reads and chrome, polled every 50 ms for 4 s).
 * With NO usable session the browser stands on `localhost:5173/browse` at `domcontentloaded` (220-252 ms), the app asks
 * `GET /api/check-auth` at ~264 ms, and the hop to Keycloak lands at ~304-316 ms -- which is exactly why a single read
 * of `page.url()` at `domcontentloaded` passes a dead session. With the kept session the app answers `check-auth` at
 * ~207 ms, goes on to its own signed-in reads, and 0 hop arrives in 6 s. The menu chrome is deliberately NOT one of the
 * signals: the same probe looked for `button.q-btn` in BOTH cases and read `null` in both, so a chrome-paint race would
 * decide nothing.
 */
const SESSION_SIGNAL_WINDOW_MS = 4_000;

/**
 * The app's own folder read -- the tree read `src/api/endpoints/nodeService.ts` makes for `/browse`, which only a
 * SIGNED-IN app makes. A 200 here is the app saying it is holding a session; a refusal here is the app refusing to.
 */
function isAppFolderRead(response: Response): boolean {
  return response.url().includes('/api/notenodes/');
}

/**
 * The guard a signed-in spec runs AFTER it navigates and BEFORE it asserts anything about the app.
 *
 * WHY A GUARD AT ALL: without it, a missing or expired state answers a confusing red -- the spec asks for a tree, a
 * folder or a note the app never painted, because the browser was handed to Keycloak instead. This says the real
 * thing, in one sentence, and names the command that fixes it.
 *
 * WHAT IT READS: the URL the browser stands on, whether that browser HOPPED to Keycloak's authorize address inside the
 * window, and the STATUS CODE of the app's own folder read. 0 cookie, 0 header, 0 token, 0 storage-state content, 0
 * response body.
 *
 * THE FINDING THIS GUARD EXISTS TO ANSWER, OPEN SINCE STAGE C AND MEASURED FOUR TIMES IN TWO DAYS: the app hands the
 * browser to Keycloak a HANDFUL OF MILLISECONDS AFTER `domcontentloaded`, so reading the URL once at that instant let a
 * dead session through and the red arrived later as a 5 s `toBeVisible` or a 30 s `waitForResponse` timeout -- with the
 * cause named nowhere (`p8_r1113_run_auth.txt`, `p8_r1118_run_auth.txt`). It now waits for which of the two signals
 * answers FIRST: the app serving its own folder read (signed in), or the hop (not signed in).
 *
 * THE RESIDUAL, SAID RATHER THAN HIDDEN: a session the backend still accepts at this instant and refuses later in the
 * same run is NOT caught here -- it would fail mid-test, as it does today. What this guard closes is the case where the
 * session is dead WHEN THE PAGE OPENS, which is the case that has cost the owner four login re-runs.
 */
export async function requireSignedIn(page: Page): Promise<void> {
  await page.waitForLoadState('domcontentloaded');

  // THE HOST IS MEASURED BEFORE EITHER WATCH IS ATTACHED -- the same order this harness uses everywhere: the read
  // that names Keycloak's own address stands up before the waits that have to recognise it.
  const keycloakHop = await keycloakAuthorizePattern(page.request);

  const folderRead = page
    .waitForResponse(isAppFolderRead, { timeout: SESSION_SIGNAL_WINDOW_MS })
    .then((response) => ({
      answer: `the app served its own folder read at ${response.status()}`,
      signedIn: response.status() === 200,
    }))
    .catch(() => null);

  const hop = page
    .waitForURL(keycloakHop, { timeout: SESSION_SIGNAL_WINDOW_MS })
    .then(() => ({ answer: 'the browser hopped to Keycloak', signedIn: false }))
    .catch(() => null);

  const first = await Promise.race([folderRead, hop]);
  const landed = page.url();
  const standsOnKeycloak = keycloakHop.test(landed) || landed.includes('/oauth2/authorization/keycloak');

  if (first === null ? standsOnKeycloak || !landed.includes('localhost:5173') : !first.signedIn) {
    const why = first === null ? `neither signal answered in ${SESSION_SIGNAL_WINDOW_MS} ms` : first.answer;
    throw new Error(
      `No usable Playwright session in ${AUTH_STATE_PATH}: ${why}, and the browser stands on ${landed}. ` +
        `The owner logs it in himself, in frontend/notenode-app, with: ${CAPTURE_COMMAND}`,
    );
  }
}
