import { describe, expect, it } from 'vitest';

import routerSource from './index?raw';

/*
 * 2026-10-25 - the router guard's two ways out of a failed auth check, pinned from source text.
 *
 * THE RULING THIS FILE EXISTS FOR (docs/P5-PLAN.md item 19, your answer "(a)"): a permission gate refusal is no
 * longer bounced to the login page. Measured live - a session signed in and holding no role answered 403 at
 * `/check-auth`, the hop that carries a completed login back into the app - so the bounce ended on the backend's own
 * JSON body outside the SPA, where the dialog ruled for that refusal could never be seen.
 *
 * WHAT THIS HARNESS CAN AND CANNOT PROVE: nothing is mounted (`vitest.config.ts` runs `environment: 'node'`, no
 * `@vue/test-utils`), so this file proves WHICH BRANCHES EXIST AND WHAT EACH ONE CALLS. That the refused caller
 * lands on the Welcome page with the dialog over it, and that an ordinary auth failure lands on Keycloak, is a
 * browser reading, not this file's claim.
 *
 * Needles are statement-shaped (`return next('/');`): the guard's own comment spells `next(false)` and `next('/')`
 * in prose (G50), so neither spelling is counted on its own here.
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

    // The order IS the ruling: asked before the bounce, a refusal cannot fall through to a login navigation.
    expect(routerSource.indexOf('isPermissionRefusalError(err)')).toBeLessThan(
      routerSource.indexOf('sessionStore.redirectToLogin('),
    );
  });

  it('reads the refusal out of the error its own call failed on, not out of a shared flag', () => {
    expect(routerSource).toContain("import { isPermissionRefusalError } from '../api/permissionRefusal';");
    // The flag is the DIALOG's read (App.vue); the guard must not depend on it - another in-flight request could
    // have raised it.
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
    // The session store was the guard's before the ruling too: the one thing the bounce hands over.
    expect(routerSource).toContain("import { useSessionStore } from '../stores/session';");
    // RE-POINTED 2026-10-25 (title too): the identity piece (docs/P5-PLAN.md section 0) gave the guard a SECOND
    // store on purpose - the one the About user line reads. Two stores, both named, still no request library.
    expect(routerSource).toContain("import { useUserStore } from '../stores/userStore';");
  });
});

/* ------------------------------------------------------------------ *
 * 2026-10-25 - the identity piece (docs/P5-PLAN.md section 0): the About dialog's user line has a writer now.
 *
 * Same harness, same limits as the block above: nothing is mounted (vitest.config.ts runs environment: 'node'),
 * so this block proves WHICH CALLS THE GUARD MAKES, IN WHICH ORDER, AND WHICH OF ITS OWN FAILURES IT KEEPS TO
 * ITSELF. That the About dialog then shows a name is a browser reading.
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
    // A failed read changes no way out and hands nothing back: no navigation, no session store, no unhandled value.
    expect(count(writer, 'next(')).toBe(0);
    expect(count(writer, 'sessionStore')).toBe(0);
    expect(count(routerSource, 'throw')).toBe(0);
  });

  it('leaves the two ways out of a failed session check exactly as the ruling of 2026-10-25 left them', () => {
    // Restated here, not trusted from the block above: the identity writer moved neither way out.
    expect(count(routerSource, 'isPermissionRefusalError(err)')).toBe(1);
    expect(count(routerSource, "return next('/');")).toBe(1);
    expect(count(routerSource, 'sessionStore.redirectToLogin(')).toBe(1);
    expect(count(routerSource, 'await apiClient.get')).toBe(1);
  });
});
