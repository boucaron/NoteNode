package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.StaleRevisionException;

/**
 * P6 ASK 25 "(a)" (2026-11-04, docs/P6-PLAN.md section 23): THE REVISION RULE ITSELF, IN A FILE OF ITS OWN, the way
 * {@code OwnershipGuard} got one in P5.1 row 5 commit 5. Until this file the guard was proved only WHERE IT IS CALLED -
 * eight service and controller test files reach a revision refusal through a request or a service call, and not one of
 * them read the rule as one rule. That is the shape this file exists to close: if the sentence for a folder restore
 * and the sentence for a note save ever drifted, the per-site tests would each still pass, because each pins its own
 * site and none of them compares the two.
 *
 * WHAT IS PINNED HERE, and the count is measured off `src/main/java` at this stop rather than remembered:
 *  - {@code RevisionGuard.required} is called at TEN sites, {@code RevisionGuard.matches} at TEN, {@code
 *    RevisionGuard.wroteNothing} at TEN, and the (subject, action) pairs those calls name are the TEN pairs listed in
 *    {@link #GUARDED_PAIRS} below. Every refusal row of this file runs over all ten, so a change of one site's words
 *    shows up as a failure naming that pair instead of as a silent difference between neighbours.
 *  - a revision named is handed back unchanged, including ZERO, because P5.7's ruling of 2026-10-30 said "start at
 *    zero" and a guard that rejected 0 would refuse the first write to every row;
 *  - a revision NOT named is refused, at all ten sites, as {@link MissingRevisionException}, and the sentence names
 *    the subject, the action and nothing else;
 *  - a revision named and out of date is refused, at all ten sites, as {@link StaleRevisionException}, and the sentence
 *    says CHANGED and not SAVED - the word the guard's own header names as this writing's choice, pinned here so that
 *    changing it is a change and not a typo;
 *  - {@code wroteNothing} answers the SAME refusal as a failed {@code matches}, sentence for sentence, so the two ways
 *    this application finds out the caller is looking at an old view cannot drift apart in wording;
 *  - the two refusals are two different exception types, which is why they can answer 400 and 409 (the mapping itself
 *    lives in {@code web/ApiProblemAdvice} and is read there, not here).
 *
 * WHAT THIS FILE DOES NOT PROVE, said before any of it is read. No status code, no body shape, no HTTP: a client's view
 * of these two refusals is pinned in {@code controller/NoteControllerTest},
 * {@code controller/NoteNodeControllerTest}, {@code controller/NoteNodeMoveControllerTest} and
 * {@code controller/ForeignRowAnswers403InTheOneErrorShapeTest}, and the error card item is read there too. Nor does
 * this file prove the SECOND half of the guard - the `AND revision = :expected` carried into each UPDATE so the database
 * refuses the write that raced - which is what {@code RevisionGuard.matches}'s own javadoc says a judgement inside one
 * transaction cannot be on its own; that half is proved by the guarded statements and, live, by the running stack.
 *
 * ONE MEASUREMENT THIS FILE MADE AND DID NOT SILENCE: the header of {@code RevisionGuard} says the guard "lands on
 * eight addresses" and lists eight actions. Read off the tree today the pairs are TEN - the two "version restore" pairs
 * joined when the version-restore write became a guarded write. The old sentence is left as it was written (the rule
 * this repository runs by: a correction is written forward, not patched in) and the ten pairs below are what this file
 * pins.
 */
class RevisionGuardTest {

    /** The ten (subject, action) pairs the guard is actually called with, read off `src/main/java` on 2026-11-04. */
    private static final String[][] GUARDED_PAIRS = {
        {"note", "save"},
        {"note", "rename"},
        {"note", "move"},
        {"note", "delete"},
        {"note", "restore"},
        {"note", "version restore"},
        {"folder", "rename"},
        {"folder", "move"},
        {"folder", "delete"},
        {"folder", "restore"},
    };

    private static String missingSentence(String subject, String action) {
        return "A " + subject + " " + action + " must name the revision it writes from: this request carries none.";
    }

    private static String staleSentence(String subject, String action) {
        return "This " + subject + " has been changed by someone else since it was last seen: the " + action
                + " was refused.";
    }

    // ------------------------------------------------------------------ the pair the guard allows

    @Test
    void aRevisionThatIsNamedIsHandedBackUnchanged() {
        for (String[] pair : GUARDED_PAIRS) {
            assertEquals(7L, RevisionGuard.required(7L, pair[0], pair[1]),
                    "the guard must not rewrite the number it was given: " + pair[0] + " " + pair[1]);
        }
    }

    @Test
    void zeroIsARevisionBecauseThatIsWhereTheCounterStarts() {
        // P5.7's ruling of 2026-10-30: "use revision", "all of them", "start at zero". A brand new row carries 0, so a
        // guard that treated 0 as "nothing named" would refuse the first write to every note and folder.
        for (String[] pair : GUARDED_PAIRS) {
            assertEquals(0L, RevisionGuard.required(0L, pair[0], pair[1]),
                    "0 is a named revision, not an absent one: " + pair[0] + " " + pair[1]);
        }
    }

    @Test
    void aMatchIsNotARefusal() {
        // The allowed half of the comparison: equal is not a refusal, and it answers nothing at all.
        RevisionGuard.matches(4L, 4L, "note", "save");
        RevisionGuard.matches(0L, 0L, "folder", "delete");
    }

    // ------------------------------------------------------------------ refusal one: nothing named

    @Test
    void aWriteThatNamedNoRevisionIsRefusedAtEveryGuardedSite() {
        for (String[] pair : GUARDED_PAIRS) {
            MissingRevisionException thrown = assertThrows(MissingRevisionException.class,
                    () -> RevisionGuard.required(null, pair[0], pair[1]),
                    "a null revision must never pass the guard: " + pair[0] + " " + pair[1]);
            assertEquals(missingSentence(pair[0], pair[1]), thrown.getMessage(),
                    "the sentence is built in one place and must say the site's own subject and action");
        }
    }

    @Test
    void theMissingRevisionSentenceCarriesNoNumberAndNoBlame() {
        // Nothing was named, so the sentence cannot name a number; and "this request carries none" is the whole point.
        MissingRevisionException thrown = assertThrows(MissingRevisionException.class,
                () -> RevisionGuard.required(null, "note", "save"));
        String sentence = thrown.getMessage();
        assertEquals(missingSentence("note", "save"), sentence);
        assertFalse(sentence.contains("revision 0"), "an absent revision must not be reported as revision 0");
        assertTrue(sentence.contains("this request carries none"));
    }

    // ------------------------------------------------------------------ refusal two: named, and out of date

    @Test
    void aRevisionThatTheRowHasMovedPastIsRefusedAtEveryGuardedSite() {
        for (String[] pair : GUARDED_PAIRS) {
            StaleRevisionException thrown = assertThrows(StaleRevisionException.class,
                    () -> RevisionGuard.matches(3L, 4L, pair[0], pair[1]),
                    "the second writer must lose the write, not win it: " + pair[0] + " " + pair[1]);
            assertEquals(staleSentence(pair[0], pair[1]), thrown.getMessage(),
                    "the sentence is built in one place and must say the site's own subject and action");
        }
    }

    @Test
    void aGuardThatRacesBetweenItsReadAndItsUpdateAnswersTheSameRefusal() {
        // wroteNothing is the half that fires when matches() agreed a moment earlier and the UPDATE found zero rows.
        for (String[] pair : GUARDED_PAIRS) {
            StaleRevisionException fromUpdate = RevisionGuard.wroteNothing(pair[0], pair[1]);
            StaleRevisionException fromComparison = assertThrows(StaleRevisionException.class,
                    () -> RevisionGuard.matches(3L, 4L, pair[0], pair[1]));
            assertEquals(fromComparison.getMessage(), fromUpdate.getMessage(),
                    "the two ways this app finds an old view must not read differently: " + pair[0] + " " + pair[1]);
            assertNotSame(fromComparison, fromUpdate, "each refusal is its own exception instance");
        }
    }

    @Test
    void theStaleSentenceSaysChangedAndNotSavedBecauseTheApplicationCannotKnowMore() {
        // Named in the guard's own header as this writing's choice: the app knows the row moved, not what the other
        // caller did to it. Pinned here so the word cannot be quietly changed.
        StaleRevisionException thrown = assertThrows(StaleRevisionException.class,
                () -> RevisionGuard.matches(1L, 2L, "note", "save"));
        String sentence = thrown.getMessage();
        assertTrue(sentence.contains("has been changed by someone else"),
                "the pinned word is CHANGED - the plan asked for 'saved' and this writing refused to guess");
        assertFalse(sentence.contains("saved by someone else"));
        assertTrue(sentence.contains("the save was refused"));
    }

    // ------------------------------------------------------------------ the two refusals stay two things

    @Test
    void nothingNamedAndOutOfDateAreTwoDifferentRefusals() {
        MissingRevisionException nothingNamed = assertThrows(MissingRevisionException.class,
                () -> RevisionGuard.required(null, "folder", "restore"));
        StaleRevisionException outOfDate = assertThrows(StaleRevisionException.class,
                () -> RevisionGuard.matches(2L, 5L, "folder", "restore"));
        assertInstanceOf(MissingRevisionException.class, nothingNamed);
        assertInstanceOf(StaleRevisionException.class, outOfDate);
        assertFalse(outOfDate.getMessage().equals(nothingNamed.getMessage()),
                "one sentence tells the caller to fix the request, the other tells the caller their screen is old");
    }
}
