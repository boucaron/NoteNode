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
 * THE SECOND HALF OF THE SAME RULE, added 2026-10-30 on your word "3 (a)" for the piece "EVERY WRITE NAMES ITS CALLER"
 * (docs/P5-PLAN.md section 2 item 28): after a write succeeded, this client also adopts the NAME and the MOMENT the
 * answer carries, in the one place that already adopts the counter.
 *
 * WHY THE SAME FILE. The measured failure is the same shape as the counter's. Every write of both tables now stamps
 * `last_changed_by` / `last_changed_at` on the row (`backend/.../service/NoteService.java`, `NoteNodeService.java`), and
 * every one of those answers carries the two keys back. If a call site adopts the counter but drops the stamp, the row
 * on screen keeps the stamp it read WHEN THE LIST WAS LOADED and the tooltip this piece builds shows a moment that is
 * minutes to days old - on a note the user just saved, and `nobody / never` on a folder they just renamed. Copying the
 * answer's two keys at each of the ten writes in five different ways is how that happens; one function is how it does not.
 *
 * WHAT IT REFUSES TO INVENT. The who is read out of the CREDENTIALS the request arrived with
 * (`backend/.../service/CallerLogin`) and never out of a body, so a browser has no name to hand back and this function
 * has no name to guess. Two cases, both measured against what the shipped answers really carry:
 *  - the answer NAMES the key (as every note body and every folder body does since this piece): what it names becomes
 *    what the row holds, `null` included - a row this application has never written through a signed request really does
 *    have no name, and printing `nobody` for that is the truth (`src/utils/changeAttribution.ts`).
 *  - the answer does NOT name the key - an older answer, a 204 with no body, a proxy that swallowed it: the row keeps
 *    what it already held. Replacing a known name with `null` because an answer said nothing would be this function
 *    making a claim about the data instead of carrying one.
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
 * THE CALL-SITE SHAPE of the same rule: put the answer's name and moment onto the row this client is holding, in place.
 *
 * WHY A FUNCTION THAT WRITES THE TWO KEYS RATHER THAN RETURNING THEM FOR EVERY CALLER TO SPREAD. Row identity is load
 * bearing in this application: `src/stores/notesStore.ts` patches rows in place because the array elements ARE the
 * objects the table renders, and `src/models/TreeNode.ts` keeps the same `NoteNode` object in the tree and in its index
 * so a rename reaches what is drawn. A call site that built a new row to carry the stamp would be a call site that has
 * to remember to re-attach it everywhere - which is the same class of mistake `P4.4` closed as defect D-1 (the move
 * dialog offering nodes the sidebar had already deleted). `carriedRevision` above is used as an assignment for the same
 * reason; this is that line, once, for the two keys beside it.
 *
 * IT RETURNS THE ROW IT WROTE, so a caller can use it inside an expression without giving up the row it already has.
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
