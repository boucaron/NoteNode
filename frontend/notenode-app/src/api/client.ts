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
