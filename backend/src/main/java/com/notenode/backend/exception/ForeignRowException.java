package com.notenode.backend.exception;

/**
 * P5.1 row 5 commit 5 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q2, your word "All recommended"): a caller reached a
 * row that <b>exists</b> and is <b>not theirs</b> - by reading it, changing it or deleting it. 403.
 *
 * WHY 403 AND NOT 404, which is the half of Q2 that was decided with a number attached: item 26 spent a phase making
 * "bad identifier" and "no such row" answers distinguishable enough to pin in `p5.38badidshape`, and turning an
 * ownership refusal into a 404 would erase that - a caller would lose the ability to tell a typo from an absent row from
 * a row that is not theirs, for a benefit (not confirming that a row exists) that this schema does not need. The
 * identifiers are uuidv4: "403 confirms the row exists" is only walkable by someone who already holds a
 * 122-bit identifier, and this application already answers 403 at the role gate
 * ({@code web/NotAuthorizedAccessDeniedHandler}), so 403 is not a new shape to this API either. What stays exactly as it
 * was: 404 for no-such-row, 409 for a counter that does not match, 409 for a title already spoken for, 409 for a create
 * that names an identifier the database has.
 *
 * WHAT THIS CLASS IS NOT:
 *  - Not a role rule. {@code config/SecurityConfig} and {@code NotAuthorizedAccessDeniedHandler} answer a caller who is
 *    signed in and does not hold the role; that refusal happens in the filter chain and never reaches this class. This
 *    one is about WHICH ROW the caller reached.
 *  - Not a "no such row" rule. An identifier the database does not have keeps its own answer, everywhere it already had
 *    one; this refusal is only for a row that is there.
 *  - Not a sentence about WHO owns the row. The refusal names the caller's own action and never the stored owner, so a
 *    refusal cannot be used to read somebody else's account name out of a row.
 *
 * ITS MAPPING LIVES IN web/ApiProblemAdvice, like every other error of this phase: no status, no body and no framework
 * type here.
 */
public class ForeignRowException extends RuntimeException {

    public ForeignRowException(String message) {
        super(message);
    }
}
