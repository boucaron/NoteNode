package com.notenode.backend.exception;

/**
 * A move of EITHER table was refused because one side of it is a folder the delete has hidden.
 *
 * WHY ONE TYPE COVERS THREE SENTENCES. The ruling of 2026-10-30 (docs/P5-PLAN.md item 26, asks 5 and 6) names two cases
 * and this is the one refusal they are both answers to; your word of 2026-10-31 ("same story, the node is deleted you
 * cannot move the note") adds the third, which is the same fact arriving on the NOTE move the folder move never had:
 *  - the folder being MOVED is marked inactive - "this folder is deleted and cannot be moved: bring it back first";
 *  - the folder it is being moved INTO is marked inactive - "a deleted folder cannot receive a move: restore it, or
 *    choose another folder";
 *  - and the folder a NOTE is being moved INTO is marked inactive - "this note cannot be moved into a deleted folder:
 *    restore that folder first, or choose another one", which `NoteService#moveNote` answers and `NoteController` turns
 *    into 409. It is asked BEFORE that path's nothing-written answer, so a no-op move onto a hidden folder is a refusal
 *    and not a 204 about a change nobody could keep.
 * All three are the same fact about the same flag on the same table, and the sentences name which side each one is
 * about. A move would otherwise put a live row under a hidden one: the folder walk keeps only active rows, so the moved
 * row and everything under it would drop out of every read of the tree while still carrying
 * {@code active = TRUE} - the state this application calls a lie.
 *
 * WHAT IT IS NOT. Not an absence report - a folder that is not in the database at all is answered 404 by the
 * controller. Not the loop refusal, which is {@link FolderMoveLoopException} and is about a shape the tree must not
 * take. Not the counter refusal, which {@code service/RevisionGuard} answers. Not {@link
 * ParentFolderMissingException}, which belongs to a restore and says a row has to come back before its child can - the
 * two name the same fact about a hidden folder for different jobs, and a move is not a restore.
 *
 * WHAT THE TWO TYPES TOGETHER COVER, said rather than left to be discovered: your word of 2026-10-31 gave the note path
 * BOTH marked refusals - the destination here, and the note being moved in {@link MarkedNoteMoveRefusalException} - so a
 * move on neither table can now put a hidden row anywhere or hang a live row under one.
 *
 * ITS MAPPING (the same ruling): both controllers catch this and re-raise it as a 409 carrying this sentence, 409 and
 * not 400 because nothing about the request is malformed - it conflicts with the state of the tree. The one shared
 * error shape carries it; no new handler is written.
 */
public class MarkedFolderMoveRefusalException extends RuntimeException {

    public MarkedFolderMoveRefusalException(String message) {
        super(message);
    }
}
