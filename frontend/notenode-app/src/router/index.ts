import { createRouter, createWebHistory } from 'vue-router';
import { apiClient } from '../api/client';
import { isPermissionRefusalError } from '../api/permissionRefusal';
import { UserIdentityService } from '../api/endpoints/userIdentityService';

import Home from '../views/Home.vue';
import BrowseView from '../views/BrowseView.vue';
import HelpPage from '../views/HelpPage.vue';
import NotFoundPage from '../views/NotFoundPage.vue';

import { useSessionStore } from '../stores/session';
import { useUserStore } from '../stores/userStore';

// P4.9 Stage 8: vue-router 5.4.0's `RouteMeta` is `Record<PropertyKey, unknown>`, so meta reads come back
// `unknown` under `noPropertyAccessFromIndexSignature`; vue-router's documented answer is augmenting the
// interface with the fields an app uses. This app has exactly ONE, spelled below.
declare module 'vue-router' {
  interface RouteMeta {
    /** The app's only meta field. Set on `/browse` only; the guard below is its only reader. */
    requiresAuth?: boolean;
  }
}

// P3 exit gate (docs/MASTER_PLAN.md 7): every path the app references must resolve. There is no /login route
// and never was one -- Login.vue was orphaned dead code, deleted in P3.1 (decision D14); the only real login
// path is the backend session bootstrap in src/stores/session.ts.
const routes = [
  { path: '/', name: 'default', component: Home },
  { path: '/home', name: 'home', component: Home },
  // Real page since P3.2 (src/views/HelpPage.vue); public on purpose -- reading the help must not need a session.
  { path: '/help', name: 'help', component: HelpPage },
  {
    path: '/browse',
    name: 'browse',
    component: BrowseView,
    meta: { requiresAuth: true },
  },
  { path: '/:catchAll(.*)', name: 'NotFound', component: NotFoundPage },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// The one and only guard (P3.2): a requiresAuth route is validated by the BACKEND, never by reading a cookie
// or decoding a JWT in the browser -- the session cookie is http-only by design (decision D3), so the SPA
// cannot and must not inspect it.
/** Writes the user store that the About dialog's user line reads (identity piece, docs/P5-PLAN.md section 0).
 *  It rides the guard because the guard is the one place the SPA already asks the backend whether a session
 *  is live, and the identity address answers only a caller the gate lets through. It runs only AFTER the
 *  session read answers, so a navigation about to go elsewhere never leaves a half-written identity. Its own
 *  catch swallows only the identity read: a name is a decoration of the About dialog, and a failed read must
 *  not change the refusal branch, the login bounce, or the pass-through. Deliberately NOT here: no clearing
 *  of the store -- on a logout the fields keep the last signed-in navigation's values until the next writes. */
async function writeIdentityIntoUserStore(): Promise<void> {
  try {
    const identity = await UserIdentityService.getIdentity();
    useUserStore().setUserMetadata(identity);
  } catch (identityErr) {
    console.warn('Identity read failed - the About user line keeps whatever the store already holds', identityErr);
  }
}

router.beforeEach(async (to, _from, next) => {
  // Shortcut: if no auth required, go through
  if (!to.meta.requiresAuth) {
    return next();
  }

  const sessionStore = useSessionStore();

  try {
    // Backend validation: a 2xx means the backend session is valid; the body is not used. `/api` (the
    // client's baseURL) is Vite's dev proxy to the backend (vite.config.ts); a production build is expected
    // to share an origin with it. withCredentials is the client's default, so the guard passes nothing extra.
    await apiClient.get('/check-auth');
    // The session read is good, so the same hop asks who that session belongs to (see the writer above).
    await writeIdentityIntoUserStore();
    return next();
  } catch (err) {
    // RULING (docs/P5-PLAN.md item 19, answer "(a)", 2026-10-25): a permission-gate refusal is NOT bounced
    // to the login page. Measured live: a signed-in session holding no role is answered 403 at
    // `/check-auth` (`NotAuthorizedAccessDeniedHandler`), so a bounce would end on the backend's JSON body
    // one hop outside the app and the refusal dialog could never be seen; staying inside the app is what
    // makes the dialog the answer.
    //
    // Why '/' and not `next(false)`: '/' is a public route (this guard is never asked about it again, so
    // nothing loops), it renders the Welcome page, and the refusal dialog renders over it. `next(false)`
    // aborts the navigation, which on a first navigation renders no page at all.
    //
    // Everything else -- an anonymous caller, an expired session, a 401, a network failure -- keeps the
    // login path below: for those a login is the sensible next step.
    if (isPermissionRefusalError(err)) {
      console.warn('Permission gate refusal - staying in the app and showing the refusal dialog', err);
      return next('/');
    }

    console.error('Auth error — redirect to login', err);
    sessionStore.redirectToLogin(window.location.href);
  }
});

export default router;
