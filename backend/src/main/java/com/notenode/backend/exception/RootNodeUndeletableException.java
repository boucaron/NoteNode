package com.notenode.backend.exception;

/**
 * NEW at P5.14 (the protected-root ruling, logs/p5_f112_answer_d30_ruling.txt: "we force always to have a least a
 * root ... a root node that cannot be deleted").
 *
 * WHY AN EXCEPTION AND NOT A BOOLEAN: NoteNodeService.deleteNodeById already returns boolean and the controller maps
 * false to 404 "not found". A refused root deletion is NOT a missing node, and returning false would make the app
 * lie about a node it has. Three outcomes need three channels, so this class carries the third one.
 *
 * WHY IT IS NOT MAPPED BY AN ADVICE YET: there is no @RestControllerAdvice in this application (measured: the only
 * hits for ControllerAdvice / ExceptionHandler / ResponseStatus outside src/test are this package's own
 * UnauthorizedException header text). The controller catches this type explicitly and answers 409 with a String body,
 * which is the shape every other error on this path already has (404 and 400 both write a String body, pinned in
 * NoteNodeControllerTest). P5.9 - the one RFC-9457 ProblemDetail, ruling D3 = B - is what moves all of them, and it
 * now has one more error to fold in.
 *
 * A ROOT IS DEFINED BY DATA, NOT BY A CONSTANT: a notenode whose parent_id is NULL and whose active is TRUE. No uuid
 * is written into this code, so the rule survives the day ownership arrives (P5.1 adds owner_id; the root becomes
 * "the owner's root", the same rule with one more column) and it does not depend on the protected fixture node named
 * in docs/P5-PLAN.md sec D, which is never written by this writing at all.
 */
public class RootNodeUndeletableException extends RuntimeException {

    public RootNodeUndeletableException(String message) {
        super(message);
    }
}
