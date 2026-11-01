import { apiClient } from '../client';

/**
 * Who this session is, as the backend answers it (2026-10-25, the identity piece docs/P5-PLAN.md section 0 names).
 *
 * WHY THESE FOUR NAMES AND NO OTHERS. `src/stores/userStore.ts` holds exactly `login`, `email`, `firstname`,
 * `lastname`, and `src/features/browse/useBrowseModel.ts` builds the About dialog's one user line out of three of
 * them. The backend half of this piece (`AuthController#userIdentity`, `UserIdentityResponse`) answers exactly the
 * same four, mapped off the claims the caller's own credentials carry - `preferred_username` (falling back to `sub`)
 * for the login, `email`, `given_name`, `family_name` - and answers an empty string for a claim that is not there.
 * Nothing is invented on either side, and no fifth name is added here.
 *
 * WHY THIS IS A READ AND NOT A DECISION. The SPA holds no credential it can look at (the session cookie is HttpOnly,
 * decision D3), so it cannot know who is signed in; this module only carries the server's answer across. Who the
 * caller is stays decided by the backend and by Keycloak.
 *
 * WHO CALLS THIS. Exactly one place today: the router guard in `src/router/index.ts`, after its `/check-auth` read
 * succeeds. It is not called from `src/features/browse/useBrowseModel.ts`, whose own test
 * (`src/features/browse/useBrowseModel.test.ts`, "the model owns no lifecycle hook and no request") pins that the
 * facade issues no request at all - that pin is why the reader lives here and the write lives in the guard.
 */
export interface UserIdentity {
  login: string;
  email: string;
  firstname: string;
  lastname: string;
}

/** A field as text, or an empty string when the answer does not name it - the same rule the backend half states. */
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

export class UserIdentityService {
  /**
   * The identity of the current session (`AuthController#userIdentity`, `GET /auth/user`).
   *
   * The path is written WITHOUT the `/api` prefix because `src/api/client.ts` carries `baseURL: '/api'` and axios
   * joins them - writing the prefix here would request `/api/api/auth/user` (decision D16, gotcha G44). The pin in
   * `src/api/client.test.ts` composes this exact request and asserts the URI the browser is handed.
   *
   * WHAT THIS METHOD DOES NOT CATCH: nothing. A 401 (no session), a 403 (the permission gate's refusal, which the
   * client's own response interceptor already recognises) and a network failure all reach the caller unchanged, so
   * the guard decides what a failed read means - and the guard's ruling is that a failed identity read never blocks
   * a navigation.
   *
   * WHY THE ANSWER IS READ FIELD BY FIELD INSTEAD OF HANDED OVER WHOLE. The store's four fields are strings, and a
   * claim Keycloak does not write must become an empty string there, not `undefined`. A name-less account is the
   * measured case for the one identity this work could read (docs/P5-PLAN.md section 0 names the machine identity and
   * what its token carries), so "the claim is not in the answer" is an expected case here and not an error.
   */
  static async getIdentity(): Promise<UserIdentity> {
    const response = await apiClient.get('/auth/user');
    const data = (response.data ?? {}) as Partial<UserIdentity>;

    return {
      login: text(data.login),
      email: text(data.email),
      firstname: text(data.firstname),
      lastname: text(data.lastname),
    };
  }
}
