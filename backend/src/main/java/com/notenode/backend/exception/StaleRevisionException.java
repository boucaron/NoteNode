package com.notenode.backend.exception;

/**
 * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your words "Both", "use revision", "all of them"): a write named
 * the row it meant AND named a revision, but the row in the database has moved on since the caller read it - somebody
 * else saved it in between. The write is refused and nothing is changed.
 *
 * WHY IT EXISTS. Until this piece, the last writer won. Two windows open the same note, both save, and the second save
 * replaces the first one with no answer to either window. The counter this piece adds - `revision`, one column on the
 * note table and one on the folder table, `setup/sql/p5_17_revisionOnNoteAndNode.SQL` - is what makes the second writer
 * name the state it read, and this class is the name of the refusal when the state it names is no longer the state the
 * database holds.
 *
 * IT IS NOT {@link NoteAlreadyExistsException}. That one is a CREATE that names an identifier the database already has,
 * and it refuses before anything is written because the request contradicts itself. This one is a write against a row
 * both caller and database agree exists, where the disagreement is about WHEN the caller saw it. Both answer 409, and
 * they say opposite things: "you cannot take this identifier" against "someone got there first".
 *
 * IT IS NOT {@link MissingRevisionException} either. That one says "you named nothing at all", which is a request this
 * application cannot judge, and answers 400. This one says "you named something and it is out of date", which is a
 * conflict, and answers 409.
 *
 * ITS MAPPING LIVES IN web/ApiProblemAdvice, like every other error of this phase: this class carries no status, no
 * body and no framework type, and the sentence the refusing site writes is what the client sees, verbatim.
 */
public class StaleRevisionException extends RuntimeException {

    public StaleRevisionException(String message) {
        super(message);
    }
}
