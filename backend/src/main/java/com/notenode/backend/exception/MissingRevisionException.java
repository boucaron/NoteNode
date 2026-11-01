package com.notenode.backend.exception;

/**
 * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5): a write on a row this application guards named NO revision at all.
 *
 * WHY IT IS A REFUSAL AND NOT A PASS. A write without a revision is a write this application cannot judge: it has no way
 * to know which state the caller was looking at, so letting it through is the silent overwrite this piece exists to
 * stop. Refusing it means a client that forgets the counter finds out at once, in one sentence, instead of discovering
 * it later by losing a note.
 *
 * WHY 400 AND NOT 409, the pair this piece answers with. 400 is "this request is not something I can judge" - the same
 * answer a body with no title gets. 409 ({@link StaleRevisionException}) is "I can judge it, and it lost". The two
 * sentences are different for the same reason: one tells the caller to fix the request, the other tells the caller their
 * screen is old.
 *
 * ITS MAPPING LIVES IN web/ApiProblemAdvice, like every other error of this phase: no status, no body, no framework
 * type on this class, and the refusing site's own sentence verbatim in `detail`.
 */
public class MissingRevisionException extends RuntimeException {

    public MissingRevisionException(String message) {
        super(message);
    }
}
