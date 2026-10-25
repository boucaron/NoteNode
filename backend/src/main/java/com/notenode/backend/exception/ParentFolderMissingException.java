package com.notenode.backend.exception;

/**
 * A restore was refused because the folder the row hung under is not there to hang under.
 *
 * WHY THIS EXISTS. A delete now marks a row inactive instead of removing it, and a restore marks it active again. A
 * folder marked inactive hides everything under it, because the folder tree is walked from the top and every step of
 * that walk keeps only active rows: a note under a hidden folder, and a folder under a hidden folder, are unreadable
 * until the folder above them comes back. Marking the lower row active on its own would put data back into a place
 * that is still hidden, so the restore refuses and names the folder that has to come back first. The order is top
 * down, and the refusal says so.
 *
 * WHAT IT IS NOT. Not an absence report about the row being restored - a row that is not in the database at all is
 * answered 404 by the controllers, and that answer stays theirs. Not a storage failure. Not the last-root refusal,
 * which is about deleting and lives in RootNodeUndeletableException.
 *
 * ITS MAPPING. The controllers catch this and re-raise it as their own 409, carrying this sentence as the reason, in
 * the same way the last-root refusal is carried today. No new handler is written for it: the error shape is the one
 * every refusal of this application already shares.
 */
public class ParentFolderMissingException extends RuntimeException {

    public ParentFolderMissingException(String message) {
        super(message);
    }
}
