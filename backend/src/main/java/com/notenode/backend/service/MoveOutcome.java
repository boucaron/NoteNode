package com.notenode.backend.service;

/**
 * ITEM 26, ANSWER (b) OF ITS LAST OPEN QUESTION (your word of 2026-10-30, on the case the seven answers of 2026-10-30
 * left undecided): THE ANSWER OF ONE MOVE CALL, said ONCE, so no caller has to re-derive it from a row that
 * looks the same either way. It answers the FOLDER move (`NoteNodeMoveService`, the piece that opened the question) and,
 * since your word of 2026-10-31 "Yes same job" (the folder answer itself is 2026-10-30), the NOTE move
 * (`NoteService#moveNote`) too: one record for one fact - a
 * move either wrote the parent link or it had nothing to write - on both tables, rather than one record per table.
 *
 * The case is a move to the folder the row ALREADY hangs under. Nothing about the tree changes - the parent link is
 * the link it already has - so the question was whether to run the guarded UPDATE anyway (counter up, who-and-when
 * moved, and a history row written by the `after_notenode_update` trigger for a change that did not happen) or to say
 * there is nothing to do. Your word chose the second, which is the ruling this application has given since 2026-10-27
 * for every other write that has nothing to write: 204 with no body, nothing saved, no trigger, no history row.
 *
 * THE TWO CASES, and the HTTP each one gets:
 *  - {@link #moved(Object)} - the guarded statement wrote the row into a NEW parent: 200 with the row as it now
 *    stands, its counter one higher, its who-and-when stamped.
 *  - {@link #alreadyUnderParent(Object)} - the folder was already under the folder that was named, and NOTHING was
 *    written: no guarded statement, no counter moved, no stamp, no trigger, no history row. The controller answers 204
 *    with no body, which is the answer HTTP reserves for "nothing to do and nothing changed".
 *  - and the third thing this service still answers is plain `null` - one of the two identifiers names no row - which
 *    stays plain `null` and stays the controller's honest 404 naming BOTH identifiers.
 *
 * WHY A TYPE AND NOT A SECOND LOOK AT THE ROW: a controller that re-reads the row, or re-asks the repository whether
 * the parent matched, is a second account of the one rule the service owns - the reason `RestoreOutcome` exists and
 * the reason {@code getTrashNotes} adds no filter of its own. The service is the only place that ever compares the
 * parent link; this record is how it hands the comparison over.
 *
 * WHY IT IS NOT {@link RestoreOutcome}, although the shape is the same one and the HTTP answer is the same one: the
 * three factories of that record name three facts about RESTORING - a row marked active again, a row already active, a
 * saved version already current - and a move is none of them. Same answer, different fact, one record each, so no
 * caller reads a flag it is not about.
 *
 * WHY IT IS NOT {@link RestoreOutcome}, although the shape is the same one and the HTTP answer is the same one: the
 * three factories of that record name three facts about RESTORING - a row marked active again, a row already active, a
 * saved version already current - and a move is none of them. Same answer, different fact, one record each, so no
 * caller reads a flag it is not about.
 *
 * WHAT THIS RECORD DOES NOT COVER, and now for three reasons instead of one: a FOLDER with NO parent - a root,
 * `parent_id IS NULL` - never matches a named target here, because a root's parent is nothing and a target is always a
 * folder the database has; since your word of 2026-10-30 ("you cannot move the root", the whole of the ruling) a root is
 * refused by {@code NoteNodeMoveService} BEFORE it could reach any answer of this record; and since your word of
 * 2026-10-31 ("same story, the node is deleted you cannot move the note") a move that names a folder the delete has
 * marked is refused by {@code MarkedFolderMoveRefusalException} on BOTH tables before it could reach one. So
 * {@link #alreadyUnderParent(Object)} is a case only a live row that already hangs UNDER a live folder can reach - which
 * a note always does, every note row names a parent folder.
 */
public record MoveOutcome<T>(T row, boolean written) {

    /** The guarded statement moved this row into a new parent: 200 with the row. */
    public static <T> MoveOutcome<T> moved(T row) {
        return new MoveOutcome<>(row, true);
    }

    /**
     * The row already hung under the folder that was named: nothing written, 204 with no body. The row is handed back
     * unchanged - the same identifier, the same parent, the SAME COUNTER it held before this call - because the honest
     * statement about a row nothing touched is the row itself. The folder twin and the note twin answer it the same way.
     */
    public static <T> MoveOutcome<T> alreadyUnderParent(T row) {
        return new MoveOutcome<>(row, false);
    }
}
