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
