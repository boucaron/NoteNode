import { describe, expect, it } from 'vitest';

import routerSource from './index?raw';

/*
 * 2026-10-25 - the router guard's two ways out of a failed auth check, pinned from source text. This line read
 * 2026-10-26 when the file was committed on 2026-10-25; the label is corrected against this machine's clock, which
 * reads 2026-10-25, and every commit of that working day is stamped 2026-10-25.
 *
 * YOUR RULING THIS FILE EXISTS FOR (docs/P5-PLAN.md item 19, your answer "(a)" on 2026-10-25): the permission gate's
 * refusal is no longer bounced to the login page. The ruling came out of a live reading you took and a log line this
 * backend wrote - a session that is signed in and holds no role was answered 403 at `/check-auth`, which is the hop
 * that carries a completed login back into the app - so the bounce ended on the backend's own JSON body, outside the
 * SPA, and the dialog ruled for that refusal could not exist in the same breath as the bounce.
 *
 * WHAT THIS HARNESS CAN AND CANNOT PROVE, said the way every other component pin in this project says it: nothing is
 * mounted (`vitest.config.ts` runs `environment: 'node'`, no `@vue/test-utils`), so this file proves WHICH BRANCHES
 * EXIST AND WHAT EACH ONE CALLS. That the refused caller really lands on the Welcome page with the dialog over it, and
 * that an ordinary auth failure still lands on Keycloak, is your browser reading, not this file's claim.
 *
 * Needles are statement-shaped (`return next('/');`), so a comment in the guard that DISCUSSES the branch cannot feed
 * the count it describes (gotcha G50 - the guard's own comment spells `next(false)` and `next('/')` in prose and this
 * file deliberately does not count either spelling on its own).
 */

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** The writer's own body only - its header names the same members the pins below count (G50), so it is sliced off. */
const writerSlice = (source: string) => {
  const start = source.indexOf('async function writeIdentityIntoUserStore');
  return source.slice(start, source.indexOf('router.beforeEach', start));
};

describe('the guard: a permission refusal stays in the app', () => {
  it('asks the refusal question FIRST, before the bounce, and stays inside the app when the answer is yes', () => {
    expect(count(routerSource, 'isPermissionRefusalError(err)')).toBe(1);
    expect(count(routerSource, "return next('/');")).toBe(1);

    // The order is the ruling: the refusal branch is asked before the bounce, so a refusal can never fall through to
    // a login navigation.
    expect(routerSource.indexOf('isPermissionRefusalError(err)')).toBeLessThan(
      routerSource.indexOf('sessionStore.redirectToLogin('),
    );
  });

  it('reads the refusal out of the error its own call failed on, not out of a shared flag', () => {
    expect(routerSource).toContain("import { isPermissionRefusalError } from '../api/permissionRefusal';");
    // The flag is what the DIALOG reads (App.vue); the guard is not allowed to depend on it, because another
    // in-flight request could have raised it.
    expect(routerSource.includes('permissionRefusalVisible')).toBe(false);
  });

  it('keeps every other failure on the path it has always taken', () => {
    expect(count(routerSource, 'sessionStore.redirectToLogin(')).toBe(1);
    expect(count(routerSource, 'await apiClient.get')).toBe(1);
  });

  it('reaches the client, the refusal module and the two stores it reaches, and reaches no axios', () => {
    const axiosFrom = ['from', "'axios'"].join(' ');
    expect(routerSource.includes(axiosFrom)).toBe(false);
    expect(routerSource).toContain("import { apiClient } from '../api/client';");
    // The session store was already the guard's, before this ruling; it stays the one thing the bounce hands over.
    expect(routerSource).toContain("import { useSessionStore } from '../stores/session';");
    // RE-POINTED 2026-10-25 (title too): this pin used to read "nor a store import it did not have". The identity
    // piece (docs/P5-PLAN.md section 0) gave the guard a SECOND store on purpose - the one the About user line reads
    // - so the claim is now the honest one: two stores, both named here, and still no request library.
    expect(routerSource).toContain("import { useUserStore } from '../stores/userStore';");
  });
});

/* ------------------------------------------------------------------ *
 * 2026-10-25 - the identity piece (docs/P5-PLAN.md section 0): the About dialog's user line has a writer now.
 *
 * Same harness, same limits as the block above: nothing is mounted (vitest.config.ts runs environment: 'node'), so
 * what this file proves is WHICH CALLS THE GUARD MAKES, IN WHICH ORDER, AND WHICH OF ITS OWN FAILURES IT KEEPS TO
 * ITSELF. That the About dialog then shows a name is a browser reading, and it belongs to the user.
 * ------------------------------------------------------------------ */
describe('the guard writes the user store the About line reads (identity piece, 2026-10-25)', () => {
  it('issues the identity request through the endpoint module, never by spelling the address here', () => {
    expect(routerSource).toContain("import { UserIdentityService } from '../api/endpoints/userIdentityService';");
    expect(count(routerSource, 'UserIdentityService.getIdentity()')).toBe(1);
    // The path belongs to src/api/endpoints/ like every other request in this app (decision D16).
    expect(count(routerSource, '/auth/user')).toBe(0);
  });

  it('writes the store through the store action, once, in one function that exists for that purpose', () => {
    expect(count(routerSource, 'writeIdentityIntoUserStore')).toBe(2); // the declaration, and the one awaited call
    expect(count(routerSource, 'useUserStore()')).toBe(1);
    expect(count(routerSource, '.setUserMetadata(')).toBe(1);
  });

  it('writes it only AFTER the session read answers, so a navigation that fails the check writes nothing', () => {
    const checkAt = routerSource.indexOf("await apiClient.get('/check-auth')");
    const writeAt = routerSource.indexOf('await writeIdentityIntoUserStore()');
    expect(checkAt).toBeGreaterThan(-1);
    expect(writeAt).toBeGreaterThan(checkAt);
    // Both sit inside the try whose catch is the guard's own - the write is not a third way out of a failed check.
    expect(routerSource.indexOf('} catch (err) {')).toBeGreaterThan(writeAt);
  });

  it('swallows a failed identity read where it happens, and decides no navigation of its own', () => {
    expect(routerSource.indexOf('async function writeIdentityIntoUserStore')).toBeGreaterThan(-1);
    const writer = writerSlice(routerSource);
    expect(count(writer, 'catch (identityErr)')).toBe(1);
    expect(count(writer, 'console.warn')).toBe(1);
    // It calls no navigation, reads no session store and hands nothing back out: a failed read changes neither the
    // refusal branch nor the login bounce nor the pass-through, and nothing here can travel out unhandled.
    expect(count(writer, 'next(')).toBe(0);
    expect(count(writer, 'sessionStore')).toBe(0);
    expect(count(routerSource, 'throw')).toBe(0);
  });

  it('leaves the two ways out of a failed session check exactly as the ruling of 2026-10-25 left them', () => {
    // Restated here, not trusted from the block above: the identity writer must not have moved either of them.
    expect(count(routerSource, 'isPermissionRefusalError(err)')).toBe(1);
    expect(count(routerSource, "return next('/');")).toBe(1);
    expect(count(routerSource, 'sessionStore.redirectToLogin(')).toBe(1);
    expect(count(routerSource, 'await apiClient.get')).toBe(1);
  });
});
