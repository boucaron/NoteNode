package com.notenode.backend.exception;

/**
 * A folder move was refused because the folder being moved is a ROOT of the tree - a folder with no parent,
 * {@code parent_id IS NULL}.
 *
 * THE RULING THIS IS THE ANSWER TO, your word of 2026-10-30 (docs/P5-PLAN.md item 26, its second open question), and
 * the word is the whole of the ruling: "you cannot move the root", nothing more. Two things that paragraph does NOT
 * say, and deliberately carries nothing of:
 *  - it does not say "the LAST ACTIVE root", which is the shape the DELETE side of this application chose in P5.14
 *    ({@link RootNodeUndeletableException}, kept there so a mistaken second top-level folder stays deletable). A root's
 *    MOVE refusal needs no such carve-out: refusing to move a root never leaves a mistaken root stuck, because the
 *    delete of it is a different rule and still answers;
 *  - it does not say anything about the browser, so nothing is written about the browser here. The `Move` menu entry
 *    stays live over a picked root - the same treatment a marked folder's loop rule and a stale counter already get -
 *    and the sentence below is what the person clicking Confirm reads.
 *
 * WHAT IT IS NOT. Not the delete refusal above it, which is about a root being the tree's only top and is raised by
 * {@code NoteNodeService#deleteNodeById}. Not the loop refusal ({@link FolderMoveLoopException}): a root moved under
 * one of its own folders would be a loop as well, and the loop walk is never reached for a root, because this refusal
 * is asked first and needs no database statement to answer. Not the marked refusal
 * ({@link MarkedFolderMoveRefusalException}), which is about a flag on a row and is asked before this one, so a folder
 * that is both deleted and a root is told it is deleted first - the older ruling answers first.
 *
 * ITS MAPPING (the ruling the two move refusals already follow): {@code NoteNodeMoveController} catches this and
 * re-raises it as a 409 carrying this sentence. 409 and not 400 because nothing about the request is malformed - the
 * counter is well-formed, both identifiers name real folders - and it conflicts with the state of the tree.
 */
public class RootFolderMoveRefusalException extends RuntimeException {

    public RootFolderMoveRefusalException(String message) {
        super(message);
    }
}
