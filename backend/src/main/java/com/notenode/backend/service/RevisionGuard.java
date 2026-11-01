package com.notenode.backend.service;

import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.StaleRevisionException;

/**
 * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your words "Both", "use revision", "all of them", "start at zero")
 * - the ONE place that says what a refused write means, for every guarded write on both tables.
 *
 * WHY A METHOD AND NOT EIGHT. This piece guards eight addresses: a note save, rename, move, delete and restore, and a
 * folder rename, delete and restore. Eight copies of one sentence is eight chances for one of them to read differently
 * from its neighbours, which is the kind of drift this phase has spent its other rungs removing. So each refusal is
 * raised here, from two words the caller supplies - the SUBJECT ("note" or "folder") and the ACTION ("save", "rename",
 * "move", "delete", "restore") - and every other refusal sentence of this application is built the same way, from its
 * own site.
 *
 * THE TWO REFUSALS, and the pair your ruling of 2026-10-30 named "all of them" needs:
 *
 *  (1) NO REVISION NAMED AT ALL -> {@link MissingRevisionException}, 400. "A folder delete must name the revision it
 *      writes from: this request carries none." A write that names nothing cannot be judged at all, so it is not
 *      allowed through; the client that forgets the counter finds out immediately rather than by losing a row later.
 *
 *  (2) A REVISION NAMED, AND THE ROW HAS MOVED ON -> {@link StaleRevisionException}, 409. "This note has been changed
 *      by someone else since it was last seen: the save was refused." This is the refusal the row 5 of section 6 was
 *      written for: two windows, one note, and the second save no longer wins.
 *
 * ONE WORD OF THAT SENTENCE IS THIS WRITING'S CHOICE AND IS NAMED FOR YOU, not hidden: the plan asked for "saved by
 * someone else", and this says CHANGED. The reason is honest - the application knows the row moved, it does not know
 * whether the other window saved it, renamed it, moved it, marked it or restored it, and a sentence that guesses which
 * one happened is a sentence this application cannot back up. Say the word and the single string below says "saved".
 *
 * WHERE EACH OF THE TWO IS ANSWERED: web/ApiProblemAdvice maps both, so both reach the client in the one
 * application/problem+json shape every other failure of this app uses, with `detail` carrying the sentence verbatim.
 */
public final class RevisionGuard {

    private RevisionGuard() {
        // Nothing to build here: this is one rule, written once, not an object.
    }

    /**
     * The revision a write claims, checked for being named at all, and handed back as the `long` the guarded queries
     * take. A body that carries no `revision` key binds to `null` (the key is absent, exactly as an absent `active`
     * key binds to the DTO's own default), and `null` is the one thing this piece may not guess a value for.
     *
     * @param claimed what the request named, or null when it named nothing
     * @param subject "note" or "folder" - the thing being written
     * @param action  "save", "rename", "move", "delete" or "restore" - the write being refused or allowed
     * @return the claimed revision
     * @throws MissingRevisionException when the request named no revision at all
     */
    public static long required(Long claimed, String subject, String action) {
        if (claimed == null) {
            throw new MissingRevisionException("A " + subject + " " + action + " must name the revision it writes from:"
                    + " this request carries none.");
        }
        return claimed;
    }

    /**
     * The comparison itself: the revision the caller named against the revision the row actually carries. Unequal is the
     * second writer, and the write never happens.
     *
     * WHAT IT PROVES AND WHAT IT DOES NOT, kept in view: this comparison is a judgement made inside one transaction, on
     * one read of the row, and between that read and the write another caller can still slip in. That is why every
     * guarded write below ALSO carries the expected number into its own UPDATE (`WHERE ... AND revision = :expected`),
     * so the database itself refuses the write that raced. `wroteNothing` is the second half of that pair.
     */
    public static void matches(long claimed, long stored, String subject, String action) {
        if (claimed != stored) {
            throw stale(subject, action);
        }
    }

    /**
     * A guarded UPDATE answered ZERO rows: the row is there (the caller loaded it a moment ago and the guard agreed
     * with it), and the write found the revision had moved between that read and this statement. Same refusal, same
     * sentence - the caller's view is out of date whichever way the application found that out.
     *
     * WHY THE CALLER STILL HAS TO SAY WHICH IT WAS: zero rows can only mean this when the row was loaded first, and
     * every guarded write in this application does load it first. "No rows" on its own, without that load, would be the
     * ambiguous answer section 2 item 7 names and this piece does not fix.
     */
    public static StaleRevisionException wroteNothing(String subject, String action) {
        return stale(subject, action);
    }

    /** The sentence, built in one place. See the note at the top of this file about the word CHANGED. */
    private static StaleRevisionException stale(String subject, String action) {
        return new StaleRevisionException("This " + subject + " has been changed by someone else since it was last seen: "
                + "the " + action + " was refused.");
    }
}
