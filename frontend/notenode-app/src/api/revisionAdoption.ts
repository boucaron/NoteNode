/**
 * P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5) — the ONE place that says what counter this client keeps after
 * a write succeeded.
 *
 * WHY IT IS A FILE OF ITS OWN AND NOT A LINE IN EACH CALL SITE. A guarded write on either table raises the row's counter
 * by one (`backend/.../repository/NoteRepository.java`, `.../NoteNodeRepository.java`: every guarded statement writes
 * `revision = :next WHERE ... AND revision = :expected`). The next write has to name the number the row NOW carries.
 * So every call site that writes - the editor's Save, the note rename, the note move, and the folder rename - has to
 * adopt the answer's counter, and a rule that exists in five copies drifts: one of them keeps the old number, and the
 * client that saved successfully starts refusing its OWN next save with a 409 about a race that never happened. That
 * is this piece's failure mode, named in the plan as the load-bearing part of it.
 *
 * WHY IT READS `unknown`. The endpoint modules hand their callers `res.data`, which is whatever the backend answered,
 * and three of the four write sites treat that value as opaque today. Reading the key out of it here is the one place
 * allowed to ask the question; a call site that guessed would be a second account of the rule.
 *
 * WHAT IT DOES WHEN THE ANSWER CARRIES NO NUMBER: the guarded write's own rule - one higher than the claim - and the
 * caller logs it. An answer with no `revision` key is not an answer this application gives: every note body and every
 * folder body it answers carries the key since this piece, so a missing key means something is wrong, and the number
 * this returns is the number that keeps the client's next save working rather than the number that would let it
 * overwrite a row it has not seen.
 */
export function carriedRevision(answered: unknown, claimed: number): number {
  const value = (answered as { revision?: unknown } | null | undefined)?.revision;

  return typeof value === 'number' && Number.isFinite(value) ? value : claimed + 1;
}

/**
 * The other half of the same piece: the SENTENCE a refused write answers with, read off a failed response.
 *
 * WHY THE CLIENT HAS TO READ IT AT ALL. This application says why in the body - the ruling of 2026-10-25 that folded
 * every failure into one `application/problem+json` shape, with the reason in `detail`. The request library's own
 * message is no such thing: a refused second save reaches a caller as "Request failed with status code 409", which
 * tells the user nothing about the note they were editing. The sentence that does tell them - "This note has been
 * changed by someone else since it was last seen: the save was refused." - is in the body the backend wrote, and
 * reading `detail` is the only way to show it.
 *
 * `src/features/trash/useTrashPanel.ts` has done exactly this since 2026-10-26 for the restore refusal (its own
 * private `readRefusalDetail`), and `src/api/permissionRefusal.ts` reads the same key for the 403 gate. This is the
 * same reading, in the one place this piece owns, so the refusal the editor shows is the refusal the server wrote -
 * not a paraphrase of it.
 *
 * WHAT IT ANSWERS when there is no sentence to read: an empty string, which its caller reads as "fall back to what you
 * were going to say". A network failure with no body at all therefore behaves exactly as it behaved before this piece.
 */
export function refusalSentence(error: unknown): string {
  const response = (error as { response?: { data?: unknown } } | null | undefined)?.response;
  const detail = (response?.data as { detail?: unknown } | null | undefined)?.detail;

  return typeof detail === 'string' ? detail : '';
}
