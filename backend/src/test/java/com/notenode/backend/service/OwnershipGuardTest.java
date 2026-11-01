package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;

/**
 * P5.1 row 5 commit 5 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1, Q2, Q3 and Q7): THE GUARD ITSELF, read as one rule
 * with two halves - a row that exists and is not the caller's, and a row that names no owner at all. Both are refused,
 * both by {@link ForeignRowException}, which {@code web/ApiProblemAdvice} answers 403.
 *
 * WHY A FILE OF ITS OWN. The refusal lives in ONE place - {@code service/OwnershipGuard} - and TEN call sites lean on it
 * (five in {@code NoteService}, three in {@code NoteNodeService}, one in {@code NoteNodeMoveService}, one in
 * {@code NoteVersionRestoreService}, each of which pins its own order and its own "nothing was written" half). Pinning
 * the rule here means those files pin the RULEMENT they depend on at their own addresses and not eight copies of one
 * sentence, which is the reason {@code RevisionGuard} exists too.
 *
 * WHAT THIS SUITE CANNOT PROVE, said before any of it is read: no database test exists in this suite (no
 * {@code @SpringBootTest}, no {@code @DataJpaTest}), so this file proves the half the SQL cannot reach - the judgement
 * made on a row a service already loaded through an inherited {@code findById}. The other half, the
 * {@code AND n.ownerId = :caller} of the 24 declared statements, is pinned as TEXT in {@code
 * repository/OwnerPredicateRuleTest} and is proved as an ANSWER only on the running stack. And the shape a client sees
 * - 403, {@code application/problem+json}, the sentence in {@code detail} - is pinned in {@code
 * controller/ForeignRowAnswers403InTheOneErrorShapeTest}, not here.
 *
 * WHAT IS RULED and what is not: Q2's 403, Q1(a)'s "a folder is visible to every role holder and writable only by its
 * owner" and Q3's "the predicate in the declared statements AND one guard per table" are the owner's words of
 * 2026-11-01 ("All recommended"). Whether an OWNERLESS row is refused (the fail-closed default these rows pin) or is
 * claimable by the first caller to write it is an OPEN RULING, named in docs/P5.1-PLAN.md section 0.3; these rows pin
 * the behaviour that exists today so a change of ruling is seen as a change, and they do not argue for it.
 */
class OwnershipGuardTest {

    /** The account every allowed row of this file belongs to - the real login of this deployment. */
    private static final String OWNER = "notenodedemo";

    /** The other real account of this deployment (docs/P5.1-PLAN.md ASK 1), the one that owns ONE active note. */
    private static final String FOREIGNER = "notenodeallowed";

    private static final UUID NOTE_ID = UUID.fromString("aaaaaa08-0000-0000-0000-000000000008");
    private static final UUID FOLDER_ID = UUID.fromString("88888888-8888-8888-8888-888888888888");

    private static Note note(String owner) {
        Note note = new Note();
        note.setId(NOTE_ID);
        note.setTitle("Title");
        note.setContent("body");
        note.setActive(Boolean.TRUE);
        note.setOwnerId(owner);
        return note;
    }

    private static NoteNode folder(String owner) {
        NoteNode folder = new NoteNode();
        folder.setId(FOLDER_ID);
        folder.setName("Folder");
        folder.setActive(Boolean.TRUE);
        folder.setOwnerId(owner);
        return folder;
    }

    // ---------------------------------------------------------------------------------------------
    // 1. THE REFUSAL, ON BOTH TABLES, AND THE SENTENCE IT IS BUILT FROM.
    // ---------------------------------------------------------------------------------------------

    /**
     * THE SENTENCE, built once for every subject and every action of both tables. Pinned verbatim because eleven call
     * sites lean on it and none of them writes its own copy: the sentence names the SUBJECT the guard was asked about
     * and the ACTION the caller attempted, in the same idiom {@code RevisionGuard} uses for its two refusals.
     */
    @Test
    void everyRefusalReadsTheSameWayAcrossBothTablesAndEveryAction() {
        String[] actions = { "save", "rename", "move", "delete", "restore", "version restore" };

        for (String action : actions) {
            ForeignRowException note = assertThrows(ForeignRowException.class,
                    () -> OwnershipGuard.requiredNote(note(FOREIGNER), OWNER, action));
            assertEquals("This note belongs to another account: the " + action + " was refused.", note.getMessage(),
                    "the note half, action " + action);
        }

        for (String action : new String[] { "rename", "delete", "restore", "move", "create" }) {
            ForeignRowException folder = assertThrows(ForeignRowException.class,
                    () -> OwnershipGuard.requiredFolder(folder(FOREIGNER), OWNER, action));
            assertEquals("This folder belongs to another account: the " + action + " was refused.",
                    folder.getMessage(), "the folder half, action " + action);
        }
    }

    /**
     * A REFUSAL THAT CANNOT READ A NAME OUT OF A ROW. The sentence names the caller's own action and never the stored
     * owner, so a 403 body cannot be used to ask a database who owns a row. Pinned both ways round, because the two
     * accounts of this deployment are both real names and either could be the one leaked.
     */
    @Test
    void theRefusalNamesWhatTheCallerTriedAndNeverWhoOwnsTheRow() {
        ForeignRowException mineAsking = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredNote(note(FOREIGNER), OWNER, "delete"));
        assertFalse(mineAsking.getMessage().contains(FOREIGNER),
                "the stored owner is not in the sentence: " + mineAsking.getMessage());
        assertFalse(mineAsking.getMessage().contains(OWNER),
                "and neither is the caller's own name, which the sentence has no reason to say: "
                        + mineAsking.getMessage());

        ForeignRowException theirsAsking = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredFolder(folder(OWNER), FOREIGNER, "rename"));
        assertFalse(theirsAsking.getMessage().contains(OWNER),
                "read the other way round it is the same rule: " + theirsAsking.getMessage());
    }

    // ---------------------------------------------------------------------------------------------
    // 2. THE PAIR OF REFUSALS. A ROW THAT IS NOT YOURS, AND A ROW THAT NAMES NOBODY.
    // ---------------------------------------------------------------------------------------------

    /** The first half: the row exists, and it belongs to the other real account of this deployment. */
    @Test
    void aRowOfTheOtherAccountIsRefusedOnBothTables() {
        ForeignRowException note = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredNote(note(FOREIGNER), OWNER, "save"));
        assertEquals("This note belongs to another account: the save was refused.", note.getMessage());

        ForeignRowException folder = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredFolder(folder(FOREIGNER), OWNER, "rename"));
        assertEquals("This folder belongs to another account: the rename was refused.", folder.getMessage());
    }

    /**
     * The second half, and it is a DEFAULT and not a ruling: a row that names no owner is refused too. Measured at this
     * stop this case answers nothing on the live data - {@code p5_23} backfilled every row and
     * C:/msys64/tmp/p6_r30_out.txt re-reads 0 NULL owners in {@code note} and 0 in {@code notenode} - and the only
     * thing still writing ownerless rows is the running backend (pid 27336), which is older than this code. Refusing is
     * the fail-closed choice: it cannot be read as a ruling that an ownerless row may be claimed, because the ruling is
     * OPEN (docs/P5.1-PLAN.md section 0.3, "whether an ownerless row is refused ... or claimable by the first caller to
     * write it"). These two rows pin the behaviour that exists so that changing it is a change and not a drift.
     */
    @Test
    void aRowThatNamesNoOwnerIsRefusedRatherThanClaimed_nullOwner() {
        ForeignRowException nullOwner = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredNote(note(null), OWNER, "save"));
        assertEquals("This note belongs to another account: the save was refused.", nullOwner.getMessage(),
                "the sentence is the same one a foreign row gets - the interim gap is closed in code, and the ownerless"
                        + " row is refused rather than quietly taken over by the first name that writes at it");

        ForeignRowException blankOwner = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredFolder(folder("   "), OWNER, "delete"));
        assertEquals("This folder belongs to another account: the delete was refused.", blankOwner.getMessage(),
                "and a blank owner is the same case wearing spaces");
    }

    /** A caller the credentials do not name is refused by this guard too - and that refusal is not new here. */
    @Test
    void aCallerWithNoNameIsRefusedRatherThanLetThrough() {
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredNote(note(OWNER), null, "rename"));
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredFolder(folder(OWNER), null, "restore"));
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredNote(note(OWNER), "  ", "move"));

        // Named so the pair is not mistaken for one rule: every write path of both services already refused a nameless
        // caller earlier, at `CallerLogin.requireName` (docs/P5-PLAN.md section 2 item 28), and that refusal (401) is
        // what a client of this application meets on those paths today. What this guard adds is the row half.
        assertThrows(com.notenode.backend.exception.UnauthorizedException.class,
                () -> CallerLogin.requireName(null, "note", "save"));
    }

    // ---------------------------------------------------------------------------------------------
    // 3. THE ALLOW, which is the same judgement and not a second one.
    // ---------------------------------------------------------------------------------------------

    /**
     * The allowed case is one comparison, and the row travels unchanged - the guard answers the SAME object it was
     * handed, so no copy, no new instance and no field moved. Pinned because a guard that returned a copy would be a
     * second row in the middle of a transaction, and every read-back after a guarded write of both services compares
     * against the row the database holds.
     */
    @Test
    void theOwnerOfTheRowIsHandedTheSameRowBackUnchanged() {
        Note mine = note(OWNER);
        NoteNode myFolder = folder(OWNER);

        assertSame(mine, OwnershipGuard.requiredNote(mine, OWNER, "save"));
        assertSame(myFolder, OwnershipGuard.requiredFolder(myFolder, OWNER, "rename"));
        assertSame(mine, OwnershipGuard.requiredNote(mine, OWNER, "version restore"));
        assertSame(myFolder, OwnershipGuard.requiredFolder(myFolder, OWNER, "move"));

        // The measured mixed-ownership fact Q1(a) keeps ALLOWED (docs/P5.1-PLAN.md 3.5 and 3.7 Q1): the ONE active note
        // of `notenodeallowed` (`b84e27e5-5270-4020-ac8a-4c7673d631c9` "p5row8scratch") sits inside a folder of
        // `notenodedemo`'s. The note guard passes for its owner; nothing in this guard looks at who owns the folder.
        Note theirs = note(FOREIGNER);
        assertSame(theirs, OwnershipGuard.requiredNote(theirs, FOREIGNER, "rename"));
        assertNotNull(theirs.getId());
    }

    /**
     * THE GUARD IS NOT A READ FILTER and this file says so: it judges a row the service ALREADY HAS. A row the database
     * does not have is not this guard's answer at all - every guarded path of both services answers its own "no such
     * row" (null for a 404, or the empty page) BEFORE the guard is reached, and Q2 rules 404 stays no-such-row. Pinned
     * here as the boundary this class does not cross.
     */
    @Test
    void theGuardIsAskedOnlyOfRowsThatExistAndItIsNotASecondWayOfAnsweringNotFound() {
        // The refusal this guard exists for.
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredNote(note(FOREIGNER), OWNER, "delete"));

        // And the shape of what it is NOT: no null ever reaches this decision from a call site, because each of the ten
        // sites stands behind an absence check. Pinned as behaviour of the guard's own signature instead of pretending
        // a database read happened here: a null row is refused as the ownerless case, never answered as "not found".
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredNote(null, OWNER, "delete"));
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredFolder(null, OWNER, "move"));

        // 404 and 409 keep their own answers, untouched by this class - the two refusals Q2 refused to fold. Pinned as
        // three separate types, so a later folding of one into another cannot pass unnoticed here.
        assertFalse(ForeignRowException.class.isAssignableFrom(com.notenode.backend.exception.StaleRevisionException.class),
                "a wrong counter is not an ownership refusal and does not become one");
        assertFalse(ForeignRowException.class.isAssignableFrom(
                com.notenode.backend.exception.MissingRevisionException.class),
                "and a write that named no counter is neither");
        assertFalse(com.notenode.backend.exception.StaleRevisionException.class
                .isAssignableFrom(ForeignRowException.class),
                "nor the other way round: 409 stays 409 and 403 stays 403 (docs/P5.1-PLAN.md 3.7 Q2)");
    }
}
