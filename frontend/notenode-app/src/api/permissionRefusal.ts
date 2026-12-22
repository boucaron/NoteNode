import { ref } from 'vue';

/**
 * The frontend half of the permission gate: how the SPA recognises the 403 the backend answers when a signed-in
 * caller lacks the gate's role, and the one place the dialog's open flag lives. `NotAuthorizedDialog.vue` is the
 * showing half; `client.ts` is the one place that feeds them (the SPA's one axios instance).
 *
 * Pinned (2026-10-25, fcebdad): the check is the PAIR - status 403 AND the sentence the gate was ruled to write,
 * "Not authorized" (docs/P5-PLAN.md item 19). A status number is not a reason: the next 403 this app learns must
 * not be shown as this story, so a 403 with any other body is left to the call site that caught it.
 *
 * Pinned: the detector reads `status`/`data` as plain `unknown`, not against axios - the Stage-6 gate counts which
 * files reach axios (docs/P4-PLAN.md sec E.2; allowed in `src/api/client.ts` and `src/api/endpoints/` only), and
 * this stays out of that count. Same reason keeps the detector testable with a plain object.
 *
 * Pinned: the flag is the Vue `ref` pair below, not a Pinia store - one flag, one sentence, one writer (the
 * interceptor in `client.ts`), one reader (`App.vue`). A store would be a second owner of the same two values -
 * the mistake P4.2's `uiStore` header names for the day/night flag.
 *
 * Pinned (2026-11-07, 945844d, R8.3 Stage E): `PERMISSION_REFUSAL_DETAIL` stays English, closed rather than keyed.
 * It is the value `isPermissionRefusal` COMPARES the answer's own `detail` against, and the backend writes that
 * detail in its own words: put a locale into it and the gate answers false in French and German. What the user
 * READS is translated in `NotAuthorizedDialog.vue` (dictionary row `common.refusal.notAuthorized.copy`); this
 * file keeps the RULE and the COMPARISON and asks the dictionary nothing.
 */
/** The sentence the gate was ruled to write. Kept here so the check and the naming of it are one value. */
export const PERMISSION_REFUSAL_DETAIL = 'Not authorized';

/** Whether the refusal dialog is open. Written by the interceptor in `src/api/client.ts`, read by `src/App.vue`. */
export const permissionRefusalVisible = ref(false);

/** The `detail` the refused request actually carried. Shown as written, not rewritten here. */
export const permissionRefusalDetail = ref('');

function readDetail(data: unknown): string | undefined {
  if (typeof data !== 'object' || data === null) {
    return undefined;
  }
  const detail = (data as { detail?: unknown }).detail;
  return typeof detail === 'string' ? detail : undefined;
}

/**
 * The one question this module answers: is this answer the permission gate refusing a signed-in caller?
 * Both halves are required - the ruled number and the ruled sentence - for the reason named in the header.
 */
export function isPermissionRefusal(status: unknown, data: unknown): boolean {
  return status === 403 && readDetail(data) === PERMISSION_REFUSAL_DETAIL;
}

/**
 * Open the dialog when an answer is the refusal, and say whether it was. Any other failure is left untouched:
 * false and nothing written, so the call site's own network sentence stays exactly as it was.
 */
export function openPermissionRefusalFor(status: unknown, data: unknown): boolean {
  if (!isPermissionRefusal(status, data)) {
    return false;
  }
  permissionRefusalDetail.value = readDetail(data) ?? PERMISSION_REFUSAL_DETAIL;
  permissionRefusalVisible.value = true;
  return true;
}

/**
 * Close it, and clear the sentence with it (called by the dialog's two buttons and by the tests between cases).
 * A closed dialog holding a stale sentence is a second owner of a value this module already owns once.
 */
export function closePermissionRefusal(): void {
  permissionRefusalVisible.value = false;
  permissionRefusalDetail.value = '';
}

/**
 * The same question, asked of a CAUGHT error, for the one caller that must decide before it shows anything: the
 * router guard (`src/router/index.ts`) - refusal means stay and let the dialog speak, an ordinary auth failure
 * means keep bouncing to the login path (4543d6b, 2026-10-25).
 *
 * Pinned: it reads the error's SHAPE, not the flag - by the time any `catch` runs the interceptor may already
 * have raised the flag for an unrelated, in-flight request. Plain structure, not the request library's error
 * class, because the axios gate counts files under `src` that reach axios and the router is not one of them.
 */
export function isPermissionRefusalError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const response = (error as { response?: unknown }).response;
  if (typeof response !== 'object' || response === null) {
    return false;
  }

  const { status, data } = response as { status?: unknown; data?: unknown };
  return isPermissionRefusal(status, data);
}
