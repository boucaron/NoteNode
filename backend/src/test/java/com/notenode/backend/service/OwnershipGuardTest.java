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
import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.model.NoteNode;

/**
 * P5.1 row 5 commit 5 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1, Q2, Q3 and Q7): THE GUARD ITSELF, read as one rule
 * with two halves - a row that exists and is not the caller's, and a row that names no owner at all. Both are refused,
 * both by {@link ForeignRowException}, which {@code web/ApiProblemAdvice} answers 403.
 *
 * WHY A FILE OF ITS OWN. The refusal lives in ONE place - {@code service/OwnershipGuard} - and SIXTEEN call sites lean
 * on it (read off the tree on 2026-11-02, not remembered: 19 lines of {@code src/main/java} match
 * {@code OwnershipGuard.required} and three of those are comments - eight in {@code NoteService}, five in {@code
 * NoteNodeService}, two in {@code NoteNodeMoveService}, one in {@code NoteVersionRestoreService}), each of which pins
 * its own order and its own "nothing was written" half at its own address instead of writing its own copy of one
 * sentence, which is the reason {@code RevisionGuard} exists too.
 *
 * THREE TABLES SINCE 2026-11-02 (ASK 10 commit 2, ruling A1 "a file is readable only if it belongs to the caller", and
 * the owner's word on this phase's ask: the file-row judgement belongs in this guard and not as a fourth sentence
 * written inline in a controller). The header of {@code service/OwnershipGuard} carries what that did to the paragraph
 * this file used to describe as two tables, and the rows below pin the file half beside the note and folder halves
 * rather than in a file of its own - one rule, one place, the reason this class exists.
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

    /**
     * A stored FILE row, built the way ASK 10 commit 2 (2026-11-02) makes it possible to build one: the pair first,
     * owner included, because the constructor that could not name an owner is gone (ruling A1, "At the end an
     * attachment is having a single owner, so no null"). The hash is a harness hash - 64 hex characters, the width
     * `HexFormat.of().formatHex` produces and the width `sha256_signature` holds - and no request leaves this JVM.
     */
    private static NoteAttachment file(String owner) {
        return new NoteAttachment(
                "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", owner, "diagram.png", 42L,
                "image/png", java.time.OffsetDateTime.parse("2026-11-02T12:00:00+01:00"), false);
    }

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
    // 1. THE REFUSAL, ON ALL THREE TABLES, AND THE SENTENCE IT IS BUILT FROM.
    // ---------------------------------------------------------------------------------------------

    /**
     * THE SENTENCE, built once for every subject and every action of all three tables. Pinned verbatim because the call
     * sites lean on it and none of them writes its own copy: the sentence names the SUBJECT the guard was asked about
     * and the ACTION the caller attempted, in the same idiom {@code RevisionGuard} uses for its two refusals.
     *
     * RE-POINTED 2026-11-02 by ASK 10 commit 2 (ruling A1, "a file is readable only if it belongs to the caller", and
     * the owner's word on this phase's ask before the commit was written): the row this file used to pin TWO tables and
     * its old name said "BothTables" - the third is {@code notenode_attachments} and the subject word the guard builds
     * for it is "file", chosen because it is the noun this address has always used ("File not found or has been
     * deleted."), so a stranger and an absent file are told about the same thing in the same noun.
     */
    @Test
    void everyRefusalReadsTheSameWayAcrossAllThreeTablesAndEveryAction() {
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

        for (String action : new String[] { "download", "soft delete", "restore", "upload" }) {
            ForeignRowException file = assertThrows(ForeignRowException.class,
                    () -> OwnershipGuard.requiredAttachment(file(FOREIGNER), OWNER, action));
            assertEquals("This file belongs to another account: the " + action + " was refused.", file.getMessage(),
                    "the file half, action " + action);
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

        // ASK 10 commit 2, the file half (2026-11-02). The 403 this refusal writes is answered on the download address,
        // where a body travels to a caller who does not own the file - `NoteAttachmentControllerTest` pins the same rule
        // on the response itself.
        ForeignRowException fileAsking = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredAttachment(file(OWNER), FOREIGNER, "download"));
        assertFalse(fileAsking.getMessage().contains(OWNER),
                "a file refusal cannot be used to read a login out of a row either: " + fileAsking.getMessage());
    }

    // ---------------------------------------------------------------------------------------------
    // 2. THE PAIR OF REFUSALS. A ROW THAT IS NOT YOURS, AND A ROW THAT NAMES NOBODY.
    // ---------------------------------------------------------------------------------------------

    /** The first half: the row exists, and it belongs to the other real account of this deployment. */
    @Test
    void aRowOfTheOtherAccountIsRefusedOnAllThreeTables() {
        ForeignRowException note = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredNote(note(FOREIGNER), OWNER, "save"));
        assertEquals("This note belongs to another account: the save was refused.", note.getMessage());

        ForeignRowException folder = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredFolder(folder(FOREIGNER), OWNER, "rename"));
        assertEquals("This folder belongs to another account: the rename was refused.", folder.getMessage());

        // ASK 10 commit 2 (2026-11-02, ruling A5): the file half, and the action word is the one the download address
        // passes - which is also the half the live reading C:/msys64/tmp/p6_r209_out.txt measured being streamed.
        ForeignRowException file = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredAttachment(file(FOREIGNER), OWNER, "download"));
        assertEquals("This file belongs to another account: the download was refused.", file.getMessage());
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

        // ASK 10 commit 2 (2026-11-02): the file half is the case the ruling closes in the DATA as well as in the code -
        // `setup/sql/p5_29_attachmentOwner.SQL` writes an owner into every stored file row and then sets NOT NULL, so a
        // row that could answer "nobody owns me" cannot be created any more. The guard's answer is unchanged and stays
        // the fail-closed one, pinned here for the third table too.
        ForeignRowException fileWithoutOwner = assertThrows(ForeignRowException.class,
                () -> OwnershipGuard.requiredAttachment(file(null), OWNER, "download"));
        assertEquals("This file belongs to another account: the download was refused.", fileWithoutOwner.getMessage());
    }

    /** A caller the credentials do not name is refused by this guard too - and that refusal is not new here. */
    @Test
    void aCallerWithNoNameIsRefusedRatherThanLetThrough() {
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredNote(note(OWNER), null, "rename"));
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredFolder(folder(OWNER), null, "restore"));
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredNote(note(OWNER), "  ", "move"));
        // ASK 10 commit 2: the same half on the file table - a caller the credentials do not name is refused a file too,
        // which is what `NoteAttachmentControllerTest` pins as a 404 at the address (the scoped read answers nothing
        // before this guard is ever reached).
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredAttachment(file(OWNER), null, "download"));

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

        // ASK 10 commit 2 (2026-11-02): the file half, and it is the half ruling A3 is about - the row the caller owns is
        // handed back, whatever any note does or does not link it to.
        NoteAttachment myFile = file(OWNER);
        assertSame(myFile, OwnershipGuard.requiredAttachment(myFile, OWNER, "download"));
        assertSame(myFile, OwnershipGuard.requiredAttachment(myFile, OWNER, "soft delete"));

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
        // ASK 10 commit 2: the file half pinned the same way. The 404 for a hash no account holds is written by the
        // download address itself (`NoteAttachmentControllerTest`), and this guard is reached only for a row that IS
        // there and is not the caller's.
        assertThrows(ForeignRowException.class, () -> OwnershipGuard.requiredAttachment(null, OWNER, "download"));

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
