import axios from 'axios';

import { openPermissionRefusalFor } from './permissionRefusal';
import { raiseFailureFrame } from './revisionAdoption';

/**
 * The one axios instance of the SPA (decision D16, executed in P4.0e).
 *
 * - `baseURL: '/api'` is **relative on purpose**: `/api` is Vite's dev proxy path
 *   (`vite.config.ts`) and, in a production build, the path the SPA and the backend share an origin on.
 *   An absolute `VITE_BACKEND_URL` base would break the dev proxy and belongs to P6 / P7.6.
 * - `withCredentials: true` is the session transport the backend's OAuth2 login sets — on by default,
 *   so no endpoint has to remember it.
 * - **No 401 interceptor here.** A 401 handler is a behaviour change and P4 must stay
 *   behaviour-preserving; P6 / P7.6 own it.
 *   **BEHIND THE FACTS as of 2026-10-25, and corrected here rather than left standing:** there IS one response
 *   interceptor now, and it is not a 401 handler. It recognises the permission gate's 403 - the refusal this app
 *   started answering on 2026-10-25 on every address except `/login/**` - and opens the dialog you ruled for it.
 *   A 401, a 500 and every other failed answer pass through it untouched, so the 401 half really is still unowned.
 *   The pin in `src/api/client.test.ts` that used to read "has NO interceptors" was re-pointed in the same commit
 *   that added this one, because the behaviour it pinned is the behaviour this ruling changed.
 *
 * - **The interceptor recognises one refusal and nothing else.** It asks one question - is this the permission gate
 *   refusing a signed-in caller, which is 403 carrying the sentence "Not authorized" - and when the answer is no it
 *   writes nothing and re-throws, byte-identical to the case where no interceptor existed at all. Every call site
 *   still gets its own error, so no `catch` in a feature file changes behaviour. `src/api/permissionRefusal.ts`
 *   holds the recognition and the two flags; `src/App.vue` renders the dialog and owns the two actions.
 *
 * Consequence every endpoint module must respect: request paths are written **without** the `/api`
 * prefix, because axios joins `baseURL` + relative path. A path written as `/api/...` here would be
 * requested as `/api/api/...`. `src/api/client.test.ts` pins this down.
 */
export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  // NEW 24 Nov 2026, at the owner's word "C": ask for JSON, and get a refusal that reads as a refusal.
  //
  // WHAT WAS MEASURED ON THIS STACK THE DAY THIS LINE LANDED. An anonymous read of `/api/check-auth` answered:
  //   `Accept: application/json`                  -> 401
  //   `Accept: application/json, text/plain, */*` -> 302, `Location: /oauth2/authorization/keycloak` (RELATIVE)
  // -- the same on 5173 (vite), 8086 (the front host) and 8085 (the native backend). 0 value was typed or read to
  // measure it; 0 login was involved. axios sends the second form when 0 Accept is named, which is what this
  // instance did until now.
  //
  // WHY A RELATIVE HOP IS THE WHOLE DEFECT. A relative Location is resolved by the browser against the origin the
  // request came from. From the dev server that origin is 5173, and `vite.config.ts:55-58` proxies `'/api'` alone,
  // so `5173/oauth2/authorization/keycloak` is answered by vite's own index page -- a 200 carrying HTML. The guard
  // in `src/router/index.ts` reads a 2xx at `/check-auth` as "the backend session is valid" (its own comment at
  // `:110`), so a logged-out visitor was let into `/browse` with 0 login path and 0 hop. On the deployed door the
  // same chain still reaches Keycloak, which is why only the two dev-server rows noticed.
  //
  // WHAT THIS LINE CHANGES, AND WHAT IT DOES NOT. Named JSON makes the backend answer 401, so the guard's own
  // `catch` runs and `src/stores/session.ts`'s `redirectToLogin` does what it has always done, in every shape.
  // A signed-in read is untouched: it answers 200 with a JSON body either way. 0 backend line moved, 0 backend
  // gate is owed by a frontend edit, and 0 interceptor is added here -- this is a header on the request, not a
  // handler on the answer, so the 401 half stays unowned exactly as the block above this one says it is.
  headers: { common: { Accept: 'application/json' } },
});

// NEW 2026-10-25 - the one response interceptor, and what it does to nothing but the permission gate's refusal.
// Order matters here and it is the order axios defines: the fulfilment half passes every successful answer straight
// through, and the rejection half reads the answer, opens the refusal dialog when the answer IS the refusal, and then
// re-throws the SAME error object. Re-throwing is what keeps every existing call site working exactly as it works
// today - a `catch` that shows "Failed to load notes for node ..." still catches the same error - which is why this
// half can exist without editing a single feature file.
//
// ADDED 2026-10-31 (item 26, your word "Allowed to do variant B") - the same half now also records WHICH FRAME the
// failure deserves, for every failure, before it re-throws. It is asked here and not in a feature file because this is
// the one axios instance the SPA has (`src/api/permissionRefusal.ts` already writes its two flags here for the same
// reason), so no `catch` and no `showNetworkErrorDialog` signature had to change for the dialog to know whether an
// answer arrived. It changes no behaviour a call site can see: the value it writes is read by
// `src/components/NetworkErrorDialog.vue` alone, the error re-thrown is the same object, and a failure with no answer
// writes the value the dialog has always drawn. `src/api/revisionAdoption.ts` owns the question.
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    raiseFailureFrame(error);
    if (axios.isAxiosError(error)) {
      openPermissionRefusalFor(error.response?.status, error.response?.data);
    }
    return Promise.reject(error);
  },
);
