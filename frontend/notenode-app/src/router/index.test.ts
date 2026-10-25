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

  it('reaches the client and the refusal module, and reaches neither axios nor a store import it did not have', () => {
    const axiosFrom = ['from', "'axios'"].join(' ');
    expect(routerSource.includes(axiosFrom)).toBe(false);
    expect(routerSource).toContain("import { apiClient } from '../api/client';");
    // The session store was already the guard's, before this ruling; it stays the one thing the bounce hands over.
    expect(routerSource).toContain("import { useSessionStore } from '../stores/session';");
  });
});
