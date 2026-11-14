import { expect, test, type Page } from '@playwright/test';

import { keycloakAuthorizePattern, keycloakHost, SIGNED_IN_USE } from './helpers/session';
import { groupButton, openSignedIn } from './helpers/scratch';

/**
 * P6 row 6 option (c) -- stage D of `docs/P6-E2E-PLAN.md` section 9, opened by the owner's word, verbatim "yes, build
 * stage D" (`ASK 131`, 2026-11-10). Section 9 prices it as one path + one gate run, and section 4 names it "R8's
 * assertion: every host the page asks for". It is the machine form of what `P7` proved by hand (its 138-host reading)
 * and of the rule this application keeps by construction: `src/features/editor/useMarkdownEditor.ts` spells
 * `cdn: '/vditor'` so Vditor's own assets come from `public/vditor` served by the dev server, `src/features/editor/
 * vditorConfig.ts` ASK 56 dropped the one `Info` dialog whose `<img>` Vditor hardcodes to a CDN, and the P7 work put
 * every runtime asset behind the local copy `scripts/sync-vditor-assets.sh` maintains.
 *
 * WHY IT IS WORTH A RUN AT ALL, said plainly: nothing in `scripts/gate.sh` checks it. If a line changed `cdn` back to a
 * public CDN, or an attachment link, a font or a language file started pointing outside, every gate would still answer 0.
 * This is the one assertion in this row that guards a rule rather than a feature.
 *
 * WHAT IT READS, AND WHAT IT NEVER READS: the HOST of every request the browser makes -- a URL string, cut to
 * `scheme://host` -- nothing else. 0 header, 0 cookie, 0 token, 0 credential, 0 request body, 0 response body, 0 read of
 * the storage-state file's content. It also 0 INTERCEPTS anything: the plan's word is "refuse any host that is not
 * localhost", and this file refuses by FAILING THE TEST, not by aborting a request and quietly making the page look
 * clean -- a page that could not load because this harness blocked it would be a lie about the page.
 *
 * THE CENSUS IT WAS WRITTEN AGAINST, MEASURED BEFORE THE ASSERTION WAS, NOT PREDICTED (`p8_r1100_hosts.cjs`, three page
 * loads, hosts only): anonymous `/` -> 184 requests, ONE host `localhost:5173`; anonymous `/browse` -> 197 requests over
 * THREE hosts `localhost:5173` x183, `localhost:8081` x11, `localhost:8085` x3; signed-in `/browse` -> 192 requests, ONE
 * host `localhost:5173`. Every one of those three hosts is this machine, named from `bash scripts/stack.sh status` and a
 * `netstat` read at this stop: **5173 = vite (pid 27952), 8085 = the NoteNode backend itself (pid 35036 -- the anonymous
 * chain asks `/check-auth` and `/oauth2/authorization/keycloak` on the backend's own port), 8081 = Keycloak (pid 11784,
 * which paints its own login page and pulls its own PatternFly css / fonts / images)**. 0 host outside localhost appeared.
 *
 * TODAY THE SAME CHAIN NAMES ONE HOST THAT IS NOT LOOPBACK, and it is still this machine: the anonymous `/browse`
 * lands on this stack's OWN Keycloak host -- `172.28.171.126:8081` measured at the 14 Nov run, WSL's own address on
 * this box, published by this stack's own Keycloak container (`scripts/preflight.sh` names that container at every
 * run). The three counts above stand exactly as measured on 10 Nov. The one host this guard now accepts outside
 * loopback is named in `isThisMachine` below, and it is READ AT RUN TIME from Keycloak's own answer instead of typed
 * in this file -- the owner's `ASK 211` answer "A" (14 Nov 2026), because WSL re-assigns that address and a typed
 * host would go stale by itself.
 */

const LOOPBACK = /^(localhost|127\.0\.0\.1|::1)(:\d{1,5})?$/;

/**
 * THE ONE EXCEPTION, WRITTEN OUT LOUD -- the owner's `ASK 211` answer "A" (14 Nov 2026), the ruling this file waits
 * on. This stack's own Keycloak host counts as THIS MACHINE. It is not typed in this file: `keycloakHost`
 * (`e2e/helpers/session.ts`) reads it at run time from Keycloak's own realm discovery answer, because WSL re-assigns
 * that address (`docs/DEPLOY-PLAN.md` section 29 moved the issuer to it, and the alternative -- putting Keycloak back
 * to a loopback name -- re-opens the container sign-in wall of section 30 that `KC_PUBLIC_HOST` exists to close).
 *
 * WHAT THE GUARD THEREFORE NO LONGER SAYS, said plainly: it is not "loopback only" any more, it is "this machine",
 * and exactly one non-loopback host is accepted, named here and nowhere else. A public CDN, a font, a language file,
 * a WSL bridge address such as `10.89.0.1`, or any host this stack does not itself name still fails and is named by
 * host and count.
 */
function isThisMachine(host: string, ownKeycloakHost: string): boolean {
  return LOOPBACK.test(host) || host === ownKeycloakHost;
}

interface HostCensus {
  hosts: Map<string, number>;
  landed: string;
}

function hostOf(url: string): string {
  const match = /^[a-z+]+:\/\/([^/?#]+)/i.exec(url);
  const host = match?.[1];

  return host ?? `UNPARSED:${url.slice(0, 40)}`;
}

/** Attach the collector BEFORE the navigation, the same order this harness uses for every other read: a listener
 *  registered after the press can miss the very request it was installed to watch. */
function watchHosts(page: Page): HostCensus {
  const census: HostCensus = { hosts: new Map(), landed: '' };

  page.on('request', (request) => {
    const host = hostOf(request.url());
    census.hosts.set(host, (census.hosts.get(host) ?? 0) + 1);
  });

  return census;
}

function assertStaysOnThisMachine(census: HostCensus, ownKeycloakHost: string): void {
  const offenders = Array.from(census.hosts.entries())
    .filter(([host]) => !isThisMachine(host, ownKeycloakHost))
    .map(([host, count]) => `${host} x ${count}`);

  // The failure names what it found, hosts and counts, instead of a bare false.
  expect(offenders, `a request left this machine on ${census.landed}`).toEqual([]);
}

test('the anonymous Home page asks 0 host outside this machine', async ({ page }) => {
  // Read before the listener is attached, so this harness's own measurement 0 counts as a page request.
  const ownKeycloakHost = await keycloakHost(page.request);
  const census = watchHosts(page);

  await page.goto('/');
  await page.waitForLoadState('networkidle').catch(() => {});

  census.landed = page.url();

  // 184 requests were measured here; 50 is the floor that keeps a page which painted nothing from passing vacuously.
  expect(Array.from(census.hosts.values()).reduce((sum, count) => sum + count, 0)).toBeGreaterThan(50);

  assertStaysOnThisMachine(census, ownKeycloakHost);
});

test('the anonymous /browse hands the browser to Keycloak, and every host in that chain is still this machine', async ({
  page,
}) => {
  const ownKeycloakHost = await keycloakHost(page.request);
  const census = watchHosts(page);

  await page.goto('/browse');
  await page.waitForLoadState('networkidle').catch(() => {});

  census.landed = page.url();

  expect(Array.from(census.hosts.values()).reduce((sum, count) => sum + count, 0)).toBeGreaterThan(50);

  // Stage A already proved WHERE this lands (`e2e/noLogin.spec.ts`), so this file adds only the host half: the SPA, the
  // backend's own port and Keycloak's login page are all loopback, and a chain that ever reached an outside host would
  // fail here and name it.
  expect(census.landed).toMatch(await keycloakAuthorizePattern(page.request));

  assertStaysOnThisMachine(census, ownKeycloakHost);
});

test.describe('signed-in browse', () => {
  test.use(SIGNED_IN_USE);

  test('the browse page, the editor and every API read it makes stay on this machine', async ({ page }) => {
    // The listener is attached BEFORE `openSignedIn` navigates, for the same reason every wait in this harness is
    // registered before the press that starts it -- and `openSignedIn` is used instead of a hand-rolled navigation so
    // the Keycloak guard and the locale write are the shared ones, said once in `e2e/helpers/scratch.ts`.
    const ownKeycloakHost = await keycloakHost(page.request);
    const census = watchHosts(page);

    await openSignedIn(page);

    census.landed = page.url();

    // The editor is the point of this one: Vditor's icons, its language file, its CSS and its markdown parser are the
    // assets `P7` moved under `public/vditor`, and the tree / notes / tag calls go through the vite proxy. Both are the
    // half an outside host would most easily slip back into, so the page is read AFTER it is proven painted.
    await expect(groupButton(page, 'Node')).toBeVisible();
    await expect(page.locator('#vditor').getByRole('button', { name: 'Save' })).toBeVisible();

    expect(Array.from(census.hosts.values()).reduce((sum, count) => sum + count, 0)).toBeGreaterThan(50);

    assertStaysOnThisMachine(census, ownKeycloakHost);
  });
});
