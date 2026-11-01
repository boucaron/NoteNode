package com.notenode.backend.exception;

/**
 * NEW at P5.9 commit C4 - THE CLASS THAT STOPS A REAL FAILURE BEING REPORTED AS ABSENCE.
 *
 * WHY A CLASS AND NOT A STATUS CODE IN THE CONTROLLER (measured, not preferred): the defect this rung is for is not a
 * body, it is a loss of information. NoteService.deleteNoteById caught EVERY exception it could see and answered it with
 * {@code false} (the catch at :152-155), and NoteController answered that {@code false} with 404 "Note with ID ... not
 * found." - so a row the database HAS was reported to the client as a row that does not EXIST. Once the boolean has been
 * returned, the difference between "no such row" and "the storage said no" is gone and no controller can recover it. The
 * fix therefore has to live at the point where the two facts are still distinguishable: the service stops converting a
 * failure into a boolean.
 *
 * WHAT IT IS NOT: it is not a wrapper for user errors, not a refusal, and not a not-found. A refusal about the STATE of
 * the data has its own classes already ({@link RootNodeUndeletableException}, {@link TreeHasNoRootException}, both 409)
 * and an honest absence answers 404 with the sentence its path always wrote. This class names the one remaining case -
 * the operation was legal, the row was there, and the storage could not do it.
 *
 * THE STATUS IS THIS WRITING'S CHOICE INSIDE THE RULED SHAPE AND IT IS NAMED AS THAT. Ruling A
 * (logs/p5_f614_answer_item1_A_verbatim.txt) ruled ONE RFC-9457 ProblemDetail for every error with {@code detail}
 * user-visible; no ruling named a status for a storage failure. 500 is the choice made here because nothing about the
 * request was wrong - the request was fine and the server could not carry it out - which is the same reasoning that put
 * 409 rather than 400 on the root guard in P5.14. One word from the user overrules it and the mapping moves.
 *
 * ITS MAPPING LIVES IN web/ApiProblemAdvice (C1's class), not here: this class carries no status, no body and no
 * framework type, exactly like the two exception classes this codebase already had before P5.9.
 */
public class StorageFailureException extends RuntimeException {

    public StorageFailureException(String message, Throwable cause) {
        super(message, cause);
    }
}
