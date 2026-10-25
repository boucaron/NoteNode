import { createRouter, createWebHistory } from 'vue-router';
import { apiClient } from '../api/client';
import { isPermissionRefusalError } from '../api/permissionRefusal';

import Home from '../views/Home.vue';
import BrowseView from '../views/BrowseView.vue';
import HelpPage from '../views/HelpPage.vue';
import NotFoundPage from '../views/NotFoundPage.vue';

import { useSessionStore } from '../stores/session';

// `noPropertyAccessFromIndexSignature` (P4.9 Stage 8, cluster 14) is what forced this declaration to be
// written down. `RouteMeta` is `Record<PropertyKey, unknown>` (vue-router 5.4.0, node_modules/vue-router/
// dist/index-u4XkZVDG.d.ts:2411), so `to.meta.requiresAuth` never read a declared property - it read an
// `unknown` out of an index signature, and this flag is the refusal to pretend otherwise. vue-router's own
// documented answer is to augment `RouteMeta` with the fields an app actually uses, and this app has exactly
// ONE: `meta: { requiresAuth: true }` on `/browse`, spelled in the record below.
// Naming it makes the guard read as what it is - a boolean no route other than `/browse` ever sets - instead
// of an untyped lookup that happens to work.
declare module 'vue-router' {
  interface RouteMeta {
    /** The app's only meta field. Set on `/browse` only; the guard below is its only reader. */
    requiresAuth?: boolean;
  }
}

// P3 exit gate (docs/MASTER_PLAN.md 7, restated in docs/HANDOFF.md 0.7): every path the app
// references must resolve. There is no /login route and never was one - src/views/Login.vue was
// orphaned dead code and is deleted in P3.1 (decision D14); the only real login path is the
// backend session bootstrap in src/stores/session.ts.
const routes = [
  { path: '/', name: 'default', component: Home },
  { path: '/home', name: 'home', component: Home },
  // /help is a real page now (src/views/HelpPage.vue, P3.2). Before this commit Home.vue pushed
  // /help and the catch-all answered it with NotFoundPage, and the Browse menu item
  // "Help -> Documentation" had a label, an icon and a tooltip but no command.
  // Public on purpose: reading the help must not need a session.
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
// (decision D3), so the SPA cannot and must not inspect it.
//
// The 28 lines of commented-out cookie/JWT experiment that used to sit inside this guard are
// gone (it was the last reference to the `jwt-decode` dependency anywhere in src, which is why
// that dependency is now unused - see the P3 note in docs/HANDOFF.md 0.3/R4). The code itself
// is preserved in git history at 87fdffa^ (same note as in backend AuthController.java).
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
    return next();
  } catch (err) {
    // RULING OF 2026-10-25, your answer to the open question in docs/P5-PLAN.md item 19, your word "(a)": the guard
    // does NOT bounce the permission gate's refusal any more. The refusal was measured live on this stack - a browser
    // navigation to `${BACKEND_URL}/check-auth?redirect=...` for a session that is signed in and holds no role is
    // answered 403 by `NotAuthorizedAccessDeniedHandler`, and the backend's own log read it as "Permission gate refused
    // /check-auth with 403" - so the bounce ended on the backend's JSON body, one hop short of the app, and the dialog
    // ruled for that refusal could never be seen. Staying inside the app is what makes the dialog the answer.
    //
    // Why '/' and not `next(false)`: '/' is a public route (no `requiresAuth`, so this guard is never asked about it
    // again and nothing loops), it renders the Welcome page, and the refusal dialog renders over it. `next(false)`
    // aborts the navigation, which on a first navigation renders no page at all - a blank screen is not an answer
    // either. Sending the refused caller somewhere else inside the app is this writing's choice INSIDE your ruling
    // and one word from you moves it.
    //
    // Everything else keeps the behaviour it has always had: an anonymous caller, an expired session, a 401, a network
    // failure - all of those still go to the login path below, because for them a login is the sensible next step.
    if (isPermissionRefusalError(err)) {
      console.warn('Permission gate refusal - staying in the app and showing the refusal dialog', err);
      return next('/');
    }

    console.error('Auth error — redirect to login', err);
    sessionStore.redirectToLogin(window.location.href);
  }
});

export default router;
