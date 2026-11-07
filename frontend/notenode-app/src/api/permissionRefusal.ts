import { ref } from 'vue';

/**
 * NEW 2026-10-25 - the frontend half of the permission gate: how the SPA recognises the refusal the backend answers
 * when a signed-in caller does not hold the role the gate asks for, and the one place the dialog's open flag lives.
 *
 * WHY THIS FILE EXISTS. The backend gate answers 403 with the one error shape this app writes for every failure, and
 * `detail` carries the sentence "Not authorized" (your ruling of 2026-10-25, docs/P5-PLAN.md item 19). Until now the
 * SPA answered a failed request only with the network sentence of whichever call site caught it - "Failed to rename
 * node (id=...)", "Error deleting node: ...", "Failed to load notes for node ..." - which tells a refused caller the
 * wrong story. This module is the recognition half; `src/components/NotAuthorizedDialog.vue` is the showing half;
 * `src/api/client.ts` is the one place that feeds them, because it is the one axios instance the SPA has.
 *
 * WHY THE CHECK IS 403 AND THE SENTENCE, and not 403 alone. A status number is not a reason. This app already answers
 * 403 for nothing today, but the next 403 it learns (a finer permission split is planned for later in this phase)
 * must not be shown as this story. The pair - the number AND the sentence the gate was ruled to write - is what makes
 * this refusal identifiable. A 403 whose body says anything else is left exactly as it is today: to the call site that
 * caught it.
 *
 * WHY THE DETECTOR IS WRITTEN AGAINST `unknown` AND NOT AGAINST AXIOS. This module imports nothing from the request
 * library on purpose: the SPA's Stage-6 gate counts which files reach axios (docs/P4-PLAN.md sec E.2, pinned in
 * `src/components/BrowseDialogs.test.ts` and three others), and axios is allowed to live in `src/api/client.ts` and in
 * `src/api/endpoints/` only. Reading `status` and `data` as plain unknown values keeps this file out of that count and
 * keeps the detector testable with a plain object - which is what `permissionRefusal.test.ts` does.
 *
 * WHY THE FLAG LIVES HERE AND NOT IN A PINIA STORE. It is one flag and one sentence, read by exactly one component,
 * written by exactly one interceptor. A store would be a second owner of the same two values - the mistake P4.2's
 * `uiStore` header names for the day/night flag. The Vue `ref` pair below IS the shared state; `src/App.vue` reads it
 * and nothing else renders it.
 *
 * ADDED 2026-11-07 (`R8.3` GROUP E, `docs/P8-PLAN.md` sections 20-22 STAGE E): the sentence this file names is left in
 * ENGLISH, by MEASUREMENT and not by omission, and its number is written down rather than carried. `R8.3`'s scratch
 * census counts `PERMISSION_REFUSAL_DETAIL` as one of group E's units; this act closes that unit as STAGE E -- a
 * sentence the BACKEND writes -- instead of keying it, for a reason that is a fact of this file and not a taste: the
 * constant is the value `isPermissionRefusal` COMPARES the answer's own `detail` against, and the backend answers that
 * `detail` in its own words. Put a locale into this constant and the 403 gate answers `false` in French and in German --
 * a refused caller would get the generic network sentence instead of the refusal dialog, which is the exact wrong story
 * this file exists to prevent. What the user READS is already translated: `src/components/NotAuthorizedDialog.vue` draws
 * its heading from the dictionary row `common.refusal.notAuthorized.copy` ('Not authorized' / 'Non autorisé' / 'Nicht
 * berechtigt'), and `permissionRefusalDetail` shows the answer's own text as written. So this file keeps the RULE and
 * the COMPARISON and asks the dictionary ZERO times.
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
 * Open the dialog when an answer is the refusal, and say whether it was. A call site whose request failed for any
 * other reason is left untouched: this returns false and writes nothing, so the network sentence that call site
 * already shows stays exactly as it was.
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
 * Close it, and clear the sentence with it. Called when a refused caller chooses one of the dialog's two buttons, and
 * by the tests between cases. The sentence belongs to the refusal that is open: a closed dialog holding a stale
 * sentence is a second owner of a value this module already owns once.
 */
export function closePermissionRefusal(): void {
  permissionRefusalVisible.value = false;
  permissionRefusalDetail.value = '';
}

/**
 * The same question, asked of a CAUGHT error instead of of an answer, for the one caller that must decide before it
 * shows anything: the router guard (`src/router/index.ts`), which has to know whether this failure is the refusal
 * (stay in the app and let the dialog speak) or an ordinary auth failure (keep bouncing to the login path).
 *
 * WHY IT READS THE SHAPE INSTEAD OF THE FLAG. The interceptor already raised the flag by the time any `catch` runs,
 * and reading `permissionRefusalVisible` would be one line shorter - but it would also let an unrelated refusal from
 * a different, in-flight request answer this question for the guard. The guard is handed the error its own call
 * failed on, so this reads the answer out of THAT error. Why it is written against plain structure and not the
 * request library's error class: the axios gate (gotcha G36 / G54) counts which files under `src` reach axios, and
 * the router is not one of them - `src/api/client.test.ts` pins the router as the only file outside `src/api` that
 * reaches the shared client, and it reaches the client, not axios.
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
