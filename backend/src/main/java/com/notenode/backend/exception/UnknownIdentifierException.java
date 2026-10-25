package com.notenode.backend.exception;

/**
 * A create request named an identifier the database does not have.
 *
 * WHY THIS EXISTS. A create body may carry an identifier or may leave it null, and the write path today copies whatever
 * the body carries onto the entity and calls the framework's save. For a body with no identifier that is an insert, and
 * the row gets the identifier the write path supplies. For a body naming an identifier the database ALREADY has, the
 * same call is an update of that row - which is how the browser's editor saves a note it has on screen, and it is ruled
 * to keep working. For a body naming an identifier the database does NOT have, the same call is neither: the framework
 * looks for a row with that identifier, finds none, and raises its own "Row was already updated or deleted by another
 * transaction" failure, which nothing in this application maps, so the request answered 500 in the error shape kept for
 * failures this app does not know about, and nothing was written.
 *
 * WHAT THIS CHANGES. The service now asks whether the named identifier exists BEFORE calling save, and when it does not,
 * it raises this exception instead of letting the framework fail. 400 is this writing's choice inside the ruled error
 * shape and it is named as that choice, for the same reason the root guard carries 409: the request asked for something
 * the data cannot support - a new row under an identifier the database is not free to give out - so the refusal belongs
 * to the request, not to the storage. One word from the owner moves the status.
 *
 * WHAT IT IS NOT. Not a bad-identifier-format refusal (a malformed identifier never reaches a service: the path
 * variables and the body binding answer those), not an absence report about an existing row, and not a storage failure.
 *
 * ITS MAPPING LIVES IN web/ApiProblemAdvice, like every other error of this phase: this class carries no status, no
 * body and no framework type. The sentence the refusing site writes is what the client sees, verbatim.
 */
public class UnknownIdentifierException extends RuntimeException {

    public UnknownIdentifierException(String message) {
        super(message);
    }
}
