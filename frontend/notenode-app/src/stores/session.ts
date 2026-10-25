import { defineStore } from 'pinia';

export const useSessionStore = defineStore('session', () => {
  // Bracket access, not a dot: `noPropertyAccessFromIndexSignature` (P4.9 Stage 8, cluster 13) refuses a name that
  // only exists in ImportMetaEnv's index signature. Nothing in this app declares a VITE_ name - `src/vite-env.d.ts`
  // is vite/client's reference and nothing more - so every `import.meta.env.VITE_*` read in this repo has always
  // been an index-signature read wearing a property name. Same value, same runtime lookup.
  // (The signature is NOT spelled out here on purpose: the colon-any form of it spells the very literal the Stage-6
  // any-sweep counts, and a comment that spells a needle moves the count it is measured by - G36.)
  const BACKEND_URL = import.meta.env['VITE_BACKEND_URL'];

  // P3.2 (docs/HANDOFF.md 0.7): the redirect used to be wrapped in a fixed
  // setTimeout(..., 3000). The delay is now configurable and defaults to 0, so a failed auth
  // check - or an explicit Login click - goes straight to the backend instead of leaving the
  // user staring at a page that already told them they are not logged in. Set
  // VITE_LOGIN_REDIRECT_DELAY_MS in .env.local to get the old grace period back (it was only
  // ever useful while debugging, to keep the console error visible across the navigation).
  // Same flag, same fix: the delay name comes from the index signature too. The `?? 0` half is untouched - an unset
  // VITE_LOGIN_REDIRECT_DELAY_MS still means "go straight to the backend", which is what P3.2 shipped.
  const REDIRECT_DELAY_MS = Number(import.meta.env['VITE_LOGIN_REDIRECT_DELAY_MS'] ?? 0);

  // Redirect to the backend session bootstrap / OAuth2 login.
  // GET ${BACKEND_URL}/check-auth?redirect=<url> as a browser navigation:
  //   anonymous + Accept: text/html -> 302 /oauth2/authorization/keycloak (gotcha G18),
  //   and after the OIDC round trip AuthController 302s to the 'redirect' target.
  // The old "no url given" branch used to hardcode http://localhost:8085/check-auth; that is
  // removed - an unauthenticated /check-auth with no redirect answers 401, which is not a
  // login path, so there is nothing sensible to navigate to.
  const redirectToLogin = (redirectUrl?: string, delayMs: number = REDIRECT_DELAY_MS) => {
    console.log('Redirect to Login');

    if (redirectUrl === null || redirectUrl === undefined) {
      console.error('redirectToLogin not expected no url given');
      return;
    }

    const go = () => {
      console.log('Redirecting to the URL = ' + redirectUrl);
      window.location.href = `${BACKEND_URL}/check-auth?redirect=${encodeURIComponent(redirectUrl)}`;
    };

    if (delayMs > 0) {
      setTimeout(go, delayMs);
    } else {
      go();
    }
  };

  // NEW 2026-10-25 - end the session: the second of the two buttons the refusal dialog was ruled to carry.
  //
  // A browser navigation to ${BACKEND_URL}/logout - the same base and the same kind of navigation redirectToLogin
  // already uses. The session cookie is http-only (decision D3), so the SPA cannot clear it itself and cannot call
  // logout with axios either: clearing it is the backend's own doing.
  //
  // Measured live on 2026-10-25 before and after the gate went in, with no login and no session cookie:
  //   GET  /logout -> 302, no body, Location: http://localhost:8085/
  //   POST /logout -> 302
  // identical on both sides of the change. That is the reading which shows the logout address is answered before the
  // authorization rule is reached - the rule that used to refuse every anonymous caller and now refuses every signed-in
  // caller without the role is never asked about /logout. A caller refused everywhere else can therefore still log out
  // here, which is what this button is for.
  //
  // Where the browser lands afterwards is the backend's own configured post-logout address (the OIDC-initiated logout
  // ends the Keycloak session too), and today that is the backend root, not the SPA. Naming and moving that target is
  // a configuration question for you, not a decision this file makes.
  const logout = () => {
    console.log('Logout: navigating to the backend logout address');
    window.location.href = `${BACKEND_URL}/logout`;
  };

  return {
    redirectToLogin,
    logout,
  };
});
