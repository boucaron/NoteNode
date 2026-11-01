package com.notenode.backend.exception;

/**
 * A NOTE move was refused because the note being moved is a note the delete has hidden.
 *
 * YOUR WORD OF 2026-10-31 (docs/P5-ITEM26-STOP-20261031-0015.md item 2, the sentence you gave when asked whether the gap
 * should be closed): "A deleted note should not be movable, you should restore it first just like for the node." The
 * folder move has refused its own marked row since your answer 5 of 2026-10-30; the note move never had either marked
 * refusal, and this is the second of the two it now carries.
 *
 * WHY A TYPE OF ITS OWN AND NOT {@link MarkedFolderMoveRefusalException}, although the HTTP answer and the shape of the
 * sentence are the same: the two types name WHICH ROW carries the mark. That one is about a folder - the folder being
 * moved, or the folder either move is being moved INTO - and it is read from {@code notenode.active}. This one is about
 * a NOTE row and is read from {@code notes.active}, which is a different table with its own delete, its own restore and
 * its own trash. One type per fact is the rule this application keeps (`MoveOutcome` is not `RestoreOutcome` for the
 * same reason), and a caller that had to sort one exception out by reading its message is a caller doing the sorting the
 * type is for.
 *
 * WHY IT IS NOT {@link RootNodeUndeletableException} or {@link ParentFolderMissingException}: the first belongs to a
 * DELETE and says a tree must keep a top, and the second belongs to a RESTORE and says a note cannot come back while
 * the folder it hung under is hidden. This is a MOVE and it says a hidden note stays where the delete left it.
 *
 * WHERE IT IS ASKED, because the order is a choice: after the note row has been read and BEFORE the counter claim is
 * judged, the way `NoteNodeMoveService` puts its own marked refusals above the counter claim and says why - the refusal
 * about the shape of a row is older than the refusal about a caller's out-of-date number, and neither order writes
 * anything the application is not allowed to write. It is asked before the marked-DESTINATION refusal too: a caller
 * holding a hidden note is told to restore the note it is holding before it is told anything about where it wanted to
 * put it.
 *
 * ITS MAPPING: `NoteController` catches this and re-raises it as a 409 carrying this sentence, 409 and not 400 because
 * nothing about the request is malformed - the note is in the database, the folder is in the database, and the move
 * conflicts with the state of the row. No new handler, no new error shape.
 */
public class MarkedNoteMoveRefusalException extends RuntimeException {

    public MarkedNoteMoveRefusalException(String message) {
        super(message);
    }
}
