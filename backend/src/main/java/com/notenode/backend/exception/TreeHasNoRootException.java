package com.notenode.backend.exception;

/**
 * NEW at P5.14 commit 2 (THE NOTE HALF OF THE PROTECTED ROOT).
 *
 * It names the one state the tree is not allowed to be in: no ACTIVE root node, so a note that carries no parent has
 * nowhere to be filed. NoteNodeService's delete guard (commit 1 of the same rung) exists to keep this state from ever
 * being reached - the last active root cannot be deleted - so this exception is a refusal for a broken dataset, not a
 * path a normal user walks. It answers 409 for the same reason the root delete guard does: nothing about the request
 * is malformed, the request conflicts with the state of the data, and writing parent NULL to "make it work" is the
 * exact defect rung P5.14 exists to close (logs/p5_f112_answer_d30_ruling.txt).
 *
 * Like RootNodeUndeletableException, it has no @RestControllerAdvice mapping yet: this application has none (measured
 * at commit 1), so each controller catches what it uses and answers 409 with the String body its other errors already
 * write. P5.9's one RFC-9457 ProblemDetail is what folds them.
 */
public class TreeHasNoRootException extends RuntimeException {

    public TreeHasNoRootException(String message) {
        super(message);
    }
}
