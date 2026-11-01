package com.notenode.backend.exception;

/**
 * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your answers "b" and "ii"): a CREATE named an identifier the database
 * ALREADY has.
 *
 * WHY THIS EXISTS. Until today one address, `POST /notes`, did both jobs: a body with no identifier inserted a row and a
 * body naming an identifier the database had replaced that row - which is how the browser's editor saved the note it
 * already had on screen. The ruling splits the two: POST creates, PATCH edits. The half that used to be a silent
 * overwrite therefore has to become a refusal, and a refusal needs a name of its own so that the service can raise it
 * and the one error shape of this application can answer it. This is that name.
 *
 * IT IS NOT THE SAME REFUSAL AS {@link UnknownIdentifierException}. That one says "you named an identifier this database
 * does not have" and answers 400. This one says "you named an identifier this database already has, and a create may not
 * take one" and answers 409, on your word of 2026-10-29 choosing 409 and this application's own sentence instead of the
 * 400 its neighbour carries. The two are twins in shape and opposites in meaning: one is a request the data cannot
 * answer, the other is a request that would destroy something that exists.
 *
 * WHAT THIS CLASS IS NOT. Not the refusal of a second writer editing the same note - that is section 6 row 5 (`P5.7`),
 * it needs a column this database does not have, and it is not built here. This one only stops a CREATE from taking over
 * an existing row; two windows editing the same note through the edit address is still open, and it stays open until
 * `P5.7` is built.
 *
 * ITS MAPPING LIVES IN web/ApiProblemAdvice, like every other error of this phase: this class carries no status, no body
 * and no framework type. The sentence the refusing site writes is what the client sees, verbatim.
 */
public class NoteAlreadyExistsException extends RuntimeException {

    public NoteAlreadyExistsException(String message) {
        super(message);
    }
}
