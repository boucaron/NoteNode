import { ref } from 'vue';

/**
 * P5.7 (docs/P5-PLAN.md section 6 row 5) - the ONE place that says what counter this client keeps after a
 * write succeeded.
 *
 * WHY IT IS A FILE OF ITS OWN AND NOT A LINE IN EACH CALL SITE. A guarded write on either table raises the
 * row's counter by one (the backend repositories write `revision = :next WHERE ... AND revision = :expected`).
 * The next write has to name the number the row NOW carries, so every call site that writes - the editor's
 * Save, the note rename, the note move, the folder rename - has to adopt the answer's counter. A rule that
 * exists in several copies drifts: one of them keeps the old number, and the client that saved successfully
 * starts refusing its OWN next save with a 409 about a race that never happened. That is this piece's
 * failure mode.
 *
 * WHY IT READS `unknown`. The endpoint modules hand their callers `res.data`, which is whatever the backend
 * answered, and most write sites treat that value as opaque today. Reading the key out of it here is the one
 * place allowed to ask the question; a call site that guessed would be a second account of the rule.
 *
 * WHEN AN ANSWER MOVES THE COUNTER (P5.2 row 1 pin 4, ruling "(a)": a refusal changes nothing, so a counter
 * must not move either). A refusal keeps the counter the client already held: a counter may move to a number
 * an ANSWER NAMES, and to nothing else - that is the rule, so it lives in the file that owns the counter
 * rather than in seven copies of it. What is STILL answered one higher, unchanged and still pinned where it
 * is pinned: a write that HAPPENED and answered no number - the ruled rule of the guarded statement itself
 * (P5.7); this piece does not reopen it. Several writes (the two restores, the two moves, the version
 * restore) answer 204 with no body and are guarded at their own call sites rather than here.
 */
/** Is this value an answer this application REFUSED - the same key `refusalSentence` below reads? A row body of either
 *  table never carries a `response` key and a failure of either table always does, so the two cases are told apart by
 *  what the answer carries and not by a flag the request library hands: no library is named here, and `refusalSentence`
 *  stays the one reading of `detail`. */
const answerWasRefused = (answered: unknown): boolean => {
  const response = (answered as { response?: unknown } | null | undefined)?.response;

  return typeof response === 'object' && response !== null;
};

export function carriedRevision(answered: unknown, claimed: number): number {
  // A refusal wrote nothing, so the counter this client keeps is the one it already held - the number the next write
  // has to name again. Handing this file a caught failure cannot move a counter, whatever the call site does next.
  if (answerWasRefused(answered)) {
    return claimed;
  }

  const value = (answered as { revision?: unknown } | null | undefined)?.revision;

  return typeof value === 'number' && Number.isFinite(value) ? value : claimed + 1;
}

/**
 * The second half of the same rule (docs/P5-PLAN.md section 2 item 28, ruling "3 (a)" for "EVERY WRITE NAMES
 * ITS CALLER"): after a write succeeded, this client also adopts the NAME and the MOMENT the answer carries,
 * in the one place that already adopts the counter.
 *
 * WHY THE SAME FILE. Every write of both tables now stamps `last_changed_by` / `last_changed_at` on the row,
 * and every one of those answers carries the two keys back. A call site that adopts the counter but drops the
 * stamp leaves the row showing the stamp it read WHEN THE LIST WAS LOADED - minutes to days old on a note the
 * user just saved, `nobody / never` on a folder they just renamed. Copying the answer's two keys at each of
 * the writes in five different ways is how that happens; one function is how it does not.
 *
 * WHAT IT REFUSES TO INVENT. The who is read out of the CREDENTIALS the request arrived with and never out of
 * a body, so this function has no name to guess. Two cases, both measured against what the shipped answers
 * really carry:
 *  - the answer NAMES the key: what it names becomes what the row holds, `null` included - a row this
 *    application has never written through a signed request really does have no name, and printing `nobody`
 *    for that is the truth (`src/utils/changeAttribution.ts`).
 *  - the answer does NOT name the key - an older answer, a 204 with no body, a proxy that swallowed it: the
 *    row keeps what it already held. Replacing a known name with `null` because an answer said nothing would
 *    be this function making a claim about the data instead of carrying one.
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
 * The CALL-SITE SHAPE of the same rule: put the answer's name and moment onto the row this client is holding,
 * in place.
 *
 * WHY A FUNCTION THAT WRITES THE TWO KEYS RATHER THAN RETURNING THEM FOR EVERY CALLER TO SPREAD. Row identity
 * is load bearing in this application: `src/stores/notesStore.ts` patches rows in place because the array
 * elements ARE the objects the table renders, and `src/models/TreeNode.ts` keeps the same `NoteNode` object
 * in the tree and in its index so a rename reaches what is drawn. A call site that built a new row to carry
 * the stamp would be a call site that has to remember to re-attach it everywhere - the same class of mistake
 * `P4.4` closed as defect D-1. `carriedRevision` above is used as an assignment for the same reason; this is
 * that line, once, for the two keys beside it.
 *
 * IT RETURNS THE ROW IT WROTE, so a caller can use it inside an expression without giving up the row it already
 * has.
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
 * WHY THE CLIENT HAS TO READ IT AT ALL. This application says why in the body - the ruling that folded every
 * failure into one `application/problem+json` shape, with the reason in `detail`. The request library's own
 * message ("Request failed with status code 409") tells the user nothing about the note they were editing; the
 * sentence that does tell them is in the body the backend wrote, and reading `detail` is the only way to show
 * it. `src/features/trash/useTrashPanel.ts` and `src/api/permissionRefusal.ts` already read the same key; this
 * is the same reading in the one place this piece owns, so the refusal the editor shows is the refusal the
 * server wrote - not a paraphrase of it.
 *
 * WHAT IT ANSWERS when there is no sentence to read: an empty string, which its caller reads as "fall back to
 * what you were going to say". A network failure with no body at all therefore behaves exactly as it behaved
 * before this piece.
 */

export function refusalSentence(error: unknown): string {
  const response = (error as { response?: { data?: unknown } } | null | undefined)?.response;
  const detail = (response?.data as { detail?: unknown } | null | undefined)?.detail;

  return typeof detail === 'string' ? detail : '';
}

/**
 * THE THIRD HALF OF THE SAME RULE (docs/P5-PLAN.md section 2 item 26, ruling "Allowed to do variant B"):
 * WHICH FRAME a failed request deserves - the words drawn AROUND the sentence, not the sentence itself.
 *
 * WHY IT IS ASKED HERE AND NOT AT EACH CALL SITE. `refusalSentence` above already reads the one question this
 * decision needs - did the answer carry a sentence - and every one of the write sites already calls it and
 * hands the result to the host's failure dialog. That dialog used to draw ONE headline for both cases ("A
 * network error occurred" under `Network Error`), so refusals reached a user under a frame asserting a
 * transport failure that did not happen. A refusal IS an answer, and `src/features/trash/useTrashPanel.ts`
 * has said since 2026-10-26 that this dialog "is for a request that got no answer" - the claim was written
 * down, named in docs/P5-PLAN.md as "not moved", and this is the move.
 *
 * WHY THE ANSWER IS A KIND AND NOT A SENTENCE. This file names two kinds and no copy: `refusal` means an
 * answer arrived and said why not, `noAnswer` means nothing arrived. Which WORDS each kind draws is the
 * dialog's (`src/components/NetworkErrorDialog.vue`), and the sentence a refusal carries stays the backend's,
 * character for character. A frontend that invented refusal sentences is a second account of a rule the
 * service owns, which is what this whole file exists to avoid.
 *
 * WHY THE KIND IS A SHARED REF AND NOT A NAME THREADED THROUGH THE COMPOSITION. `showNetworkErrorDialog` is
 * handed to nine composables and its shape is pinned in five test files; growing its signature to carry a
 * frame would re-point all of them to carry a value that is decided from the answer, not chosen by the
 * caller. `src/api/permissionRefusal.ts` already solved the same problem the same way: one module owns the
 * pair of refs, the ONE axios instance writes them in its response interceptor, and one component reads them.
 * Every request of this application already passes through `src/api/client.ts`, so the interceptor sees every
 * failure before any `catch` does, and the kind is read out of the very error the call site is about to
 * catch. `noAnswer` is the initial value AND the value a failure with no answer gets, so the shipped wording
 * of every genuine network failure is untouched.
 *
 * WHAT IT DOES NOT DECIDE: whether the call site shows anything at all, or which fallback copy a call site
 * shows when there is no sentence to read. Every `catch` keeps its own fallback line, so a failure with no
 * body behaves exactly as it behaved before this section.
 */

export type FailureFrame = 'refusal' | 'noAnswer';

/** The kind of the LAST failure this application's axios instance saw. Written by `src/api/client.ts`, read by the
 *  dialog. Initialised to `noAnswer`, which is what the shipped dialog has always drawn. */
export const failureFrameKind = ref<FailureFrame>('noAnswer');

/** The question, asked of an error and answered without writing anything: did this answer carry a sentence? The reading
 *  is `refusalSentence` itself, so the key path `detail` is read in ONE place and not twice in two ways. */
export function failureFrameFor(error: unknown): FailureFrame {
  return refusalSentence(error) === '' ? 'noAnswer' : 'refusal';
}

/** Write the kind and answer it, for the interceptor that sees every failure first. Returns what it wrote so a caller
 *  (or a test) can read the same value the dialog is about to read. */
export function raiseFailureFrame(error: unknown): FailureFrame {
  failureFrameKind.value = failureFrameFor(error);

  return failureFrameKind.value;
}

/** Back to the shipped default. Called between test cases, for the same reason `closePermissionRefusal` clears its own
 *  two flags: a closed dialog holding a stale value is a second owner of a value this file owns once. */
export function resetFailureFrame(): void {
  failureFrameKind.value = 'noAnswer';
}
