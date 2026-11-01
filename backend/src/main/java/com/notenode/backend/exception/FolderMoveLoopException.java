package com.notenode.backend.exception;

/**
 * A folder move was refused because it would close a loop the folder tree cannot be read past.
 *
 * WHY THIS EXISTS. A folder hangs under one other folder (`notenode.parent_id`), and the tree is walked by following
 * that link downward from a root: `NoteNodeRepository.findAllActiveNodesSortedByCreateDate` walks it, and the browser
 * walks it too. If a folder is placed under one of its own descendants, the walk has no bottom to stop at - the same
 * rows come back for ever. The same happens, in its smallest form, when a folder is placed under itself. The move is
 * refused before it is written, so no such pair of rows can exist.
 *
 * WHAT IT IS NOT. Not an absence report - a folder, or a target, that is not in the database is answered 404 by the
 * controller and that answer stays its. Not a storage failure. Not the counter refusal, which
 * `service/RevisionGuard` answers. Not the marked-folder refusal, which is
 * {@link MarkedFolderMoveRefusalException}: that one is about a folder the delete has hidden, this one is about a
 * shape the tree must never be allowed to take.
 *
 * ITS MAPPING (docs/P5-PLAN.md item 26, the owner's ruling of 2026-10-30): the controller catches this and re-raises
 * it as a 409 carrying this sentence, in the same way the last-root refusal and the missing-parent refusal are carried
 * today. 409 and not 400: nothing about the request is malformed, it conflicts with the state of the tree. No new
 * handler is written: the error shape is the one every refusal of this application already shares.
 */
public class FolderMoveLoopException extends RuntimeException {

    public FolderMoveLoopException(String message) {
        super(message);
    }
}
