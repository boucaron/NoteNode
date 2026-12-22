import axios from 'axios';

import { openPermissionRefusalFor } from './permissionRefusal';
import { raiseFailureFrame } from './revisionAdoption';

/**
 * The one axios instance of the SPA (decision D16, P4.0e).
 *
 * - `baseURL: '/api'` is relative on purpose: `/api` is Vite's dev proxy path (vite.config.ts) and,
 *   in production, the path where SPA and backend share an origin; an absolute VITE_BACKEND_URL
 *   base would break the dev proxy (P6 / P7.6 own that).
 * - `withCredentials: true` is the session transport the backend's OAuth2 login sets, so no
 *   endpoint has to remember it.
 * - No 401 handler here: a 401 handler is a behaviour change and P4 stayed behaviour-preserving
 *   (P6 / P7.6 own it). The one response interceptor below recognises ONLY the permission gate's
 *   403 ("Not authorized") and lets 401, 500 and everything else pass through untouched.
 *
 * Consequence every endpoint module must respect: request paths are written WITHOUT the `/api`
 * prefix — axios joins `baseURL` + relative path, so `/api/...` here would be requested as
 * `/api/api/...`. `src/api/client.test.ts` pins this down.
 */
export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  // Owner ruling "C": ask for JSON, and get a refusal that reads as a refusal. Measured on this
  // stack when the line landed: without a named Accept, an anonymous `/api/check-auth` answers 302
  // with a RELATIVE Location, which the dev server resolves to itself and answers 200 + HTML; the
  // router guard then reads that 2xx as a valid session. Named JSON makes the backend answer 401.
  // A request header, not a handler: the 401 half stays unowned as above.
  headers: { common: { Accept: 'application/json' } },
});

// The one response interceptor, and what it does to nothing but the permission gate's refusal: the
// fulfilment half passes every success straight through, and the rejection half opens the refusal
// dialog when the answer IS the refusal, then re-raises the SAME error object — which is why no
// feature-file `catch` changes behaviour.
// Item 26, ruling "Allowed to do variant B": the same half also records WHICH FRAME the failure
// deserves, for every failure, before re-raising — asked here because this is the one axios
// instance, so no call site or dialog signature changed. The value is read by
// `src/components/NetworkErrorDialog.vue` alone; `src/api/revisionAdoption.ts` owns the question.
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
