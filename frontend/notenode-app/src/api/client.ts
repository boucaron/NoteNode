import axios from 'axios';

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
 *
 * Consequence every endpoint module must respect: request paths are written **without** the `/api`
 * prefix, because axios joins `baseURL` + relative path. A path written as `/api/...` here would be
 * requested as `/api/api/...`. `src/api/client.test.ts` pins this down.
 */
export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
});
