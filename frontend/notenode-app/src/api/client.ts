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
 * - **No 401 handler here.** A 401 handler is a behaviour change and P4 must stay
 *   behaviour-preserving; P6 / P7.6 own it. There IS one response interceptor (see the one below): it
 *   recognises the permission gate's 403 and opens the ruled dialog, and lets a 401, a 500 and every
 *   other failed answer pass through untouched - so the 401 half really is still unowned.
 * - **The interceptor recognises one refusal and nothing else.** It asks one question - is this the
 *   permission gate refusing a signed-in caller, which is 403 carrying the sentence "Not authorized" -
 *   and when the answer is no it writes nothing and re-raises, byte-identical to the case where no
 *   interceptor existed at all. Every call site still gets its own error, so no `catch` in a feature
 *   file changes behaviour. `src/api/permissionRefusal.ts` holds the recognition and the two flags;
 *   `src/App.vue` renders the dialog and owns the two actions.
 *
 * Consequence every endpoint module must respect: request paths are written **without** the `/api`
 * prefix, because axios joins `baseURL` + relative path. A path written as `/api/...` here would be
 * requested as `/api/api/...`. `src/api/client.test.ts` pins this down.
 */
export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  // The owner's ruling "C": ask for JSON, and get a refusal that reads as a refusal.
  //
  // Measured on this stack the day this line landed: an anonymous read of `/api/check-auth` answered 401 with
  // `Accept: application/json` but 302 + RELATIVE `Location: /oauth2/authorization/keycloak` with the Accept
  // header axios sends when none is named - the same on 5173 (vite), 8086 (the front host) and 8085 (the
  // native backend).
  //
  // Why the relative hop is the defect: a relative Location resolves against the origin the request came from,
  // so from the dev server it lands on vite (which proxies `/api` alone) and answers 200 + HTML; the guard in
  // `src/router/index.ts` reads that 2xx at `/check-auth` as "the backend session is valid", letting a
  // logged-out visitor into `/browse` with no login path and no hop. On the deployed door the same chain
  // reaches Keycloak, which is why only the dev-server rows noticed.
  //
  // Named JSON makes the backend answer 401, so the guard's own `catch` runs and `redirectToLogin` does what it
  // has always done. A signed-in read is untouched: 200 with a JSON body either way. No backend line moved and
  // no interceptor is added here - this is a header on the request, not a handler on the answer, so the 401
  // half stays unowned exactly as the block above says.
  headers: { common: { Accept: 'application/json' } },
});

// The one response interceptor, and what it does to nothing but the permission gate's refusal. Order is the
// order axios defines: the fulfilment half passes every successful answer straight through, and the rejection
// half reads the answer, opens the refusal dialog when the answer IS the refusal, and then re-raises the SAME
// error object. Re-raising is what keeps every existing call site working exactly as it works today - a
// `catch` that shows "Failed to load notes for node ..." still catches the same error - which is why this half
// can exist without editing a single feature file.
//
// Item 26, ruling "Allowed to do variant B": the same half also records WHICH FRAME the failure deserves,
// for every failure, before it re-raises. It is asked here and not in a feature file because this is the one
// axios instance the SPA has, so no `catch` and no `showNetworkErrorDialog` signature had to change for the
// dialog to know whether an answer arrived. It changes no behaviour a call site can see: the value it writes
// is read by `src/components/NetworkErrorDialog.vue` alone, the error re-raised is the same object, and a
// failure with no answer writes the value the dialog has always drawn. `src/api/revisionAdoption.ts` owns the
// question.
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
