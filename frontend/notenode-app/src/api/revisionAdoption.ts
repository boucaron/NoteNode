import { ref } from 'vue';

/**
 * P5.7 (docs/P5-PLAN.md section 6 row 5, 2026-10-29/30, "no silent overwrites") - the ONE place that says what
 * counter this client keeps after a write succeeded.
 *
 * WHY A FILE OF ITS OWN: every guarded write raises the row's counter (the backend repositories write
 * `revision = :next WHERE ... AND revision = :expected`), so every write site - the editor's Save, the note rename,
 * the note move, the folder rename, the restores - has to adopt the answer's counter. A rule in several copies
 * drifts: one keeps the old number, and the client that saved successfully starts refusing its OWN next save with a
 * 409 about a race that never happened.
 *
 * WHY `unknown`: endpoint modules hand callers `res.data` and most write sites treat it as opaque; this is the one
 * place allowed to read the key out of it.
 *
 * WHAT IS PINNED (P5.2 row 1 pin 4, 2026-11-02, the owner's `(a)`: "a refusal changes nothing, so a counter must not
 * move either"): a counter may move to a number an ANSWER NAMES, and to nothing else. A refusal keeps the claim. A
 * write that HAPPENED and answered no number still answers one higher, unchanged - the ruled rule of the guarded
 * statement itself (P5.7). Several writes (the two restores, the two moves, the version restore) answer 204 with no
 * body and are guarded at their own call sites rather than here.
 */
/** Is this value an answer this application REFUSED - the same `response` key `refusalSentence` below reads? A row
 *  body never carries `response` and a failure always does, so no request library is named and `refusalSentence`
 *  stays the one reading of `detail`. */
const answerWasRefused = (answered: unknown): boolean => {
  const response = (answered as { response?: unknown } | null | undefined)?.response;

  return typeof response === 'object' && response !== null;
};

export function carriedRevision(answered: unknown, claimed: number): number {
  // A refusal wrote nothing: the counter stays the one held, whatever the call site does next.
  if (answerWasRefused(answered)) {
    return claimed;
  }

  const value = (answered as { revision?: unknown } | null | undefined)?.revision;

  return typeof value === 'number' && Number.isFinite(value) ? value : claimed + 1;
}

/**
 * The second half of the same rule (docs/P5-PLAN.md section 2 item 28, ruling "3 (a)" for "EVERY WRITE NAMES ITS
 * CALLER"): after a write succeeded, adopt the NAME and the MOMENT the answer carries, in the one place that already
 * adopts the counter.
 *
 * WHY THE SAME FILE: every write of both tables stamps `last_changed_by` / `last_changed_at` and every answer carries
 * the two keys back. A call site that adopts the counter but drops the stamp leaves the row showing the stamp it read
 * WHEN THE LIST WAS LOADED; copying the two keys at each write in five different ways is how that happens.
 *
 * WHAT IT REFUSES TO INVENT: the who is read out of the CREDENTIALS the request arrived with, never out of a body.
 *  - the answer NAMES the key: what it names becomes what the row holds, `null` included - a row never written
 *    through a signed request really has no name, and `nobody` for that is the truth (`src/utils/changeAttribution.ts`).
 *  - the answer does NOT name the key (older answer, 204, a proxy that swallowed it): the row keeps what it held.
 *    Replacing a known name with `null` because an answer said nothing would be a claim about the data, not a carry.
 */

export interface ChangeStamp {
  lastChangedBy: string | null;
  lastChangedAt: string | null;
}

export function carriedStamp(
  answered: unknown,
  held: { lastChangedBy?: string | null; lastChangedAt?: string | null },
): ChangeStamp {
  const source = (answered as { lastChangedBy?: unknown; lastChangedAt?: unknown } | null | undefined) ?? null;

  const by =
    source && Object.prototype.hasOwnProperty.call(source, 'lastChangedBy')
      ? typeof source.lastChangedBy === 'string'
        ? source.lastChangedBy
        : null
      : (held.lastChangedBy ?? null);

  const at =
    source && Object.prototype.hasOwnProperty.call(source, 'lastChangedAt')
      ? typeof source.lastChangedAt === 'string'
        ? source.lastChangedAt
        : null
      : (held.lastChangedAt ?? null);

  return { lastChangedBy: by, lastChangedAt: at };
}

/**
 * The CALL-SITE SHAPE of the same rule: put the answer's name and moment onto the held row, in place.
 *
 * WHY IN PLACE RATHER THAN RETURNING A NEW ROW: row identity is load bearing - `src/stores/notesStore.ts` patches
 * rows in place because the array elements ARE the rendered objects, and `src/models/TreeNode.ts` keeps the same
 * object in the tree and its index - so a new row would have to be re-attached everywhere, the same mistake `P4.4`
 * closed as defect D-1. It RETURNS the row it wrote so a caller can use it inside an expression.
 */

export function adoptStamp<T extends { lastChangedBy?: string | null; lastChangedAt?: string | null }>(
  row: T,
  answered: unknown,
): T {
  const stamp = carriedStamp(answered, row);

  row.lastChangedBy = stamp.lastChangedBy;
  row.lastChangedAt = stamp.lastChangedAt;

  return row;
}

/**
 * The other half of the same piece: the SENTENCE a refused write answers with, read off a failed response.
 *
 * WHY THE CLIENT READS IT: the application says why in the body - the ruling that folded every failure into one
 * `application/problem+json` shape, reason in `detail` - and the request library's own message ("Request failed with
 * status code 409") tells the user nothing about the note they were editing. Same reading
 * `src/features/trash/useTrashPanel.ts` and `src/api/permissionRefusal.ts` already make, in the one place this piece
 * owns. No sentence to read: an empty string, which the caller reads as "fall back to what you were going to say",
 * so a network failure with no body behaves exactly as before.
 */

export function refusalSentence(error: unknown): string {
  const response = (error as { response?: { data?: unknown } } | null | undefined)?.response;
  const detail = (response?.data as { detail?: unknown } | null | undefined)?.detail;

  return typeof detail === 'string' ? detail : '';
}

/**
 * THE THIRD HALF OF THE SAME RULE (docs/P5-PLAN.md section 2 item 26, 2026-10-31, ruling "Allowed to do variant B"):
 * WHICH FRAME a failed request deserves - the words drawn AROUND the sentence, not the sentence itself.
 *
 * WHY IT IS ASKED HERE: `refusalSentence` already answers the one question this decision needs - did the answer
 * carry a sentence - and every write site already calls it. The host dialog used to draw ONE headline for both
 * cases ("A network error occurred" under `Network Error`), so refusals reached a user under a frame asserting a
 * transport failure that did not happen; `src/features/trash/useTrashPanel.ts` has said since 2026-10-26 that this
 * dialog "is for a request that got no answer", named in docs/P5-PLAN.md as "not moved", and this is the move.
 *
 * WHY A KIND AND NOT A SENTENCE: this file names two kinds and no copy - `refusal` means an answer arrived and said
 * why not, `noAnswer` means nothing arrived. Which WORDS each kind draws is the dialog's
 * (`src/components/NetworkErrorDialog.vue`); the refusal sentence stays the backend's, character for character.
 *
 * WHY A SHARED REF AND NOT A THREADED ARGUMENT: `showNetworkErrorDialog` is handed to nine composables and its shape
 * is pinned in five test files; growing its signature would re-point all of them to carry a value decided from the
 * answer, not chosen by the caller. `src/api/permissionRefusal.ts` solved the same problem the same way: one module
 * owns the pair of refs, the ONE axios instance writes them in its response interceptor, one component reads them.
 * Every request passes through `src/api/client.ts`, so the interceptor sees every failure before any `catch`.
 * `noAnswer` is the initial value AND the value a failure with no answer gets, so the shipped wording of every
 * genuine network failure is untouched. WHAT IT DOES NOT DECIDE: whether a call site shows anything, or which
 * fallback copy it shows - every `catch` keeps its own.
 */

export type FailureFrame = 'refusal' | 'noAnswer';

/** The kind of the LAST failure this application's axios instance saw. Written by `src/api/client.ts`, read by the
 *  dialog. Initialised to `noAnswer`, which is what the shipped dialog has always drawn. */
export const failureFrameKind = ref<FailureFrame>('noAnswer');

/** The question, asked of an error without writing anything: did this answer carry a sentence? The reading is
 *  `refusalSentence` itself, so `detail` is read in ONE place and not twice in two ways. */
export function failureFrameFor(error: unknown): FailureFrame {
  return refusalSentence(error) === '' ? 'noAnswer' : 'refusal';
}

/** Write the kind and answer it, for the interceptor that sees every failure first. Returns what it wrote so a caller
 *  (or a test) can read the same value the dialog is about to read. */
export function raiseFailureFrame(error: unknown): FailureFrame {
  failureFrameKind.value = failureFrameFor(error);

  return failureFrameKind.value;
}

/** Back to the shipped default. Called between test cases, for the same reason `closePermissionRefusal` clears its
 *  own two flags: a stale value here is a second owner of a value this file owns once. */
export function resetFailureFrame(): void {
  failureFrameKind.value = 'noAnswer';
}
