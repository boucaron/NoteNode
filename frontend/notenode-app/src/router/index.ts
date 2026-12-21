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

// `noPropertyAccessFromIndexSignature` (P4.9 Stage 8) is what forced this declaration to be written down:
// `RouteMeta` is `Record<PropertyKey, unknown>` (vue-router 5.4.0), so `to.meta.requiresAuth` would read an
// `unknown` out of an index signature. vue-router's documented answer is to augment `RouteMeta` with the
// fields an app uses; this app has exactly ONE, spelled in the record below.
// Naming it makes the guard read as what it is - a boolean no route other than `/browse` ever sets.
declare module 'vue-router' {
  interface RouteMeta {
    /** The app's only meta field. Set on `/browse` only; the guard below is its only reader. */
    requiresAuth?: boolean;
  }
}

// P3 exit gate (docs/MASTER_PLAN.md 7): every path the app references must resolve. There is no /login
// route and never was one - src/views/Login.vue was orphaned dead code, deleted in P3.1 (decision D14);
// the only real login path is the backend session bootstrap in src/stores/session.ts.
const routes = [
  { path: '/', name: 'default', component: Home },
  { path: '/home', name: 'home', component: Home },
  // /help is a real page now (src/views/HelpPage.vue, P3.2); before it the catch-all answered /help with
  // NotFoundPage. Public on purpose: reading the help must not need a session.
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

// The one and only guard (P3.2): a requiresAuth route is validated by the BACKEND, never by
// reading a cookie or decoding a JWT in the browser. The session cookie is http-only by design
// (decision D3), so the SPA cannot and must not inspect it. The commented-out cookie/JWT experiment
// that used to sit inside this guard is gone; it was the last reference to `jwt-decode` in src, and
// the code is preserved in git history.
/**
 * Writes the user store that the About dialog's user line reads (identity piece, docs/P5-PLAN.md section 0).
 * It sits here because the guard is the one place this SPA already asks the backend whether a session is live,
 * so the "who" question rides the same hop: the facade may not own a request (its own test pins that), the
 * composition file is at its pinned 250-line budget, and no new page, store or dialog is added. It runs only
 * AFTER the session read answers - the identity address answers a caller the gate lets through and refuses
 * every other caller - so a navigation about to go elsewhere never leaves a half-written identity. Its own
 * catch swallows only the identity read: a name is a decoration of the About dialog, and a failed read must
 * not change the refusal branch, the login bounce, or the pass-through for a good session. What is
 * deliberately NOT here: no clearing of the store - on a logout the fields keep the values the last signed-in
 * navigation wrote until the next one writes them again.
 */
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
    // Backend validation - the body is not used: a 2xx means the backend session is valid.
    // /api (the client's baseURL) is Vite's dev proxy to the backend (vite.config.ts); in a production
    // build the SPA and the backend are expected to share an origin. withCredentials is the client's
    // default, so the guard no longer passes it per call.
    await apiClient.get('/check-auth');
    // The session read is good, so the same hop asks who that session belongs to (identity piece, see above).
    await writeIdentityIntoUserStore();
    return next();
  } catch (err) {
    // RULING (docs/P5-PLAN.md item 19, answer "(a)"): the permission gate's refusal is NOT bounced to the
    // login page. Measured live: a session that is signed in and holds no role is answered 403 at
    // `/check-auth` by `NotAuthorizedAccessDeniedHandler`, so the bounce ended on the backend's JSON body,
    // one hop outside the app, and the dialog ruled for that refusal could never be seen. Staying inside
    // the app is what makes the dialog the answer.
    //
    // Why '/' and not `next(false)`: '/' is a public route (no `requiresAuth`, so this guard is never asked
    // about it again and nothing loops), it renders the Welcome page, and the refusal dialog renders over
    // it. `next(false)` aborts the navigation, which on a first navigation renders no page at all. Sending
    // the refused caller somewhere else inside the app is a writing choice inside the ruling.
    //
    // Everything else keeps the behaviour it has always had: an anonymous caller, an expired session, a 401,
    // a network failure - all of those still go to the login path below, because for them a login is the
    // sensible next step.
    if (isPermissionRefusalError(err)) {
      console.warn('Permission gate refusal - staying in the app and showing the refusal dialog', err);
      return next('/');
    }

    console.error('Auth error — redirect to login', err);
    sessionStore.redirectToLogin(window.location.href);
  }
});

export default router;
