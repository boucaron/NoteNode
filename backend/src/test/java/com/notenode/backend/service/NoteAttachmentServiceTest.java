package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.repository.NoteAttachmentRepository;

/*
 * P5.1 ASK 10 COMMIT 3 (2026-11-02, docs/P5.1-PLAN.md section 22 ASK 10 ruling A7, the owner's word "a"): THE MARK
 * HALF OF THE FILE TABLE, pinned at the layer that decides it.
 *
 * THE RULING, in the plan's own words: "DELETE /attachments/softdelete/{sha256} and PATCH /attachments/restore/{sha256}
 * act on YOUR OWN ROW only: yours -> the usual 200; someone else's -> 403 '…the soft delete was refused.' / '…the
 * restore was refused.'; nobody's -> 404 with today's sentence 'Attachment not found' unchanged."
 *
 * WHY A FILE OF ITS OWN AND NOT MORE ROWS IN `NoteAttachmentControllerTest`. The refusal is decided in
 * {@code NoteAttachmentService}, beside the row it marks, and `NoteAttachmentControllerTest` MOCKS that service - so a
 * controller row can pin which method the address calls and what it does with the answer, and cannot pin the judgement
 * itself. Pinning a refusal only where it is answered is how a rule ends up living in a mock: the address test stays
 * green when the service stops refusing, because the mock keeps answering what the test tells it to. This file is the
 * half the controller harness structurally cannot hold, and it is the reason `NoteServiceTest` and
 * `NoteNodeServiceTest` exist beside their own controller tests.
 *
 * WHAT IT CANNOT PROVE, said before any of it is read: no SQL runs here (no `@DataJpaTest`, no `@SpringBootTest`
 * anywhere in this suite), so "the caller's own row" is pinned as WHICH READ the service asks and what it does with the
 * answer - not as rows a database picked. `repository/OwnerPredicateRuleTest` pins the text of the statements, and the
 * live half is owed to the after-reading on the restarted stack. And no file row of this database is marked deleted
 * today (`C:/msys64/tmp/p6_r209_out.txt`: 10 rows, 10 active, 0 marked), which is why the marked-row rows below are
 * mocked fixtures and why the plan names a file this phase uploads itself as the only honest way to read the marked half
 * live.
 *
 * THE FIXTURES ARE THE TWO REAL ACCOUNTS of this deployment again - `notenodedemo` and `notenodeallowed` - for the same
 * reason `NoteOwnershipAcceptanceTest` gives: `notenodeallowed` owns 0 links and reaches 0 files today
 * (`C:/msys64/tmp/p6_r208_att_buckets_out.txt`), so the pair that rules were written against is exactly the pair these
 * rows ask.
 */
class NoteAttachmentServiceTest {

    private static final String OWNER = "notenodedemo";
    private static final String FOREIGNER = "notenodeallowed";

    /** A harness hash: 64 hex characters, the width `HexFormat.of().formatHex` produces and `sha256_signature` holds. */
    private static final String SHA =
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    private final NoteAttachmentRepository repository = mock(NoteAttachmentRepository.class);
    private final NoteAttachmentService service = new NoteAttachmentService(repository);

    private static NoteAttachment row(String owner, boolean marked) {
        return new NoteAttachment(SHA, owner, "diagram.png", 42L, "image/png",
                java.time.OffsetDateTime.parse("2026-11-02T12:00:00+01:00"), marked);
    }

    // ---------------------------------------------------------------------------------------------
    // 1. YOUR OWN ROW: THE ANSWER THIS APPLICATION HAS ALWAYS GIVEN, KEPT.
    // ---------------------------------------------------------------------------------------------

    /** Your own active row is marked, the mark is written back, and the method answers true - which is the 200
     *  "Attachment soft deleted" the address has always answered. */
    @Test
    void theCallersOwnRowIsMarkedAndTheMarkIsWrittenBack() {
        NoteAttachment mine = row(OWNER, false);
        when(repository.findBySha256SignatureAndOwnerId(SHA, OWNER)).thenReturn(Optional.of(mine));
        when(repository.save(any(NoteAttachment.class))).thenAnswer(call -> call.getArgument(0));

        assertTrue(service.softDelete(SHA, OWNER));

        assertTrue(mine.getIsDeleted(), "the row the caller owns is the row that was marked");
        verify(repository).save(mine);
        // The mark is written back rather than relied on from a dirty-check: this service is handed a repository, not a
        // persistence context of its own, and `@Transactional` here joins the caller's transaction.
        // The any-account read was never asked: a case the caller owns is not answered by asking who else has it.
        verify(repository, never()).findFirstBySha256SignatureOrderByOwnerIdAsc(anyString());
    }

    /**
     * RESTORING YOUR OWN ROW answers true and un-marks it, and the row handed back is the SAME instance - no copy, no
     * new row in the middle of a transaction, the same claim `OwnershipGuardTest` pins for the guard.
     */
    @Test
    void theCallersOwnMarkedRowIsUnmarkedAndTheSameRowIsWrittenBack() {
        NoteAttachment mine = row(OWNER, true);
        when(repository.findBySha256SignatureAndOwnerId(SHA, OWNER)).thenReturn(Optional.of(mine));
        when(repository.save(any(NoteAttachment.class))).thenAnswer(call -> call.getArgument(0));

        assertTrue(service.restore(SHA, OWNER));

        assertFalse(mine.getIsDeleted());
        verify(repository).save(mine);
        verify(repository, never()).findFirstBySha256SignatureOrderByOwnerIdAsc(anyString());
    }

    /**
     * A ROW YOU ALREADY MARKED, MARKED AGAIN, still answers true and stays marked - the fact ruling A8b ("a row you own
     * that you already marked deleted STAYS marked when you re-upload those bytes") stands on, pinned here because the
     * upload rule is the next commit and this half is not that commit's to invent. Re-marking the same row is the same
     * fact written twice, not a refusal.
     */
    @Test
    void markingAMarkedRowOfYourOwnAnswersTheSameAnswerAndChangesNothing() {
        NoteAttachment mine = row(OWNER, true);
        when(repository.findBySha256SignatureAndOwnerId(SHA, OWNER)).thenReturn(Optional.of(mine));
        when(repository.save(any(NoteAttachment.class))).thenAnswer(call -> call.getArgument(0));

        assertTrue(service.softDelete(SHA, OWNER));
        assertTrue(mine.getIsDeleted(), "the row stays marked");

        NoteAttachment unmarked = row(OWNER, false);
        when(repository.findBySha256SignatureAndOwnerId(SHA, OWNER)).thenReturn(Optional.of(unmarked));
        assertTrue(service.restore(SHA, OWNER));
        assertFalse(unmarked.getIsDeleted(), "and restoring an unmarked row is the same kind of no-op");
    }

    /** THE PAIRING READ CARRIES ITS CALLER (ASK 10 COMMIT 5, your words of 2026-11-02 "It should be I have this file").
     *  This is the read that decides which LINK rows a note SAVE writes, and it is the last read of the file table that
     *  answered "some account has this file". Pinned here as WHICH QUESTION the service asks the repository - a mocked
     *  repository answers what a test tells it to, so the scoped WHERE clause itself is pinned in
     *  `repository/OwnerPredicateRuleTest` and its matching is owed to the after-reading. THE EMPTY SET IS ANSWERED WITH
     *  NO QUERY AT ALL, the half row 7 wrote and this commit keeps: a note with no picture in its text is the ordinary
     *  case of this application, and `SELECT ... IN :signatures` over an empty collection is the kind of statement a
     *  driver is entitled to refuse. */
    @Test
    void thePairingReadCarriesTheCallerAndAnEmptySetReachesNoQuery() {
        when(repository.findStoredSignatures(List.of(SHA), OWNER)).thenReturn(List.of(SHA));

        assertEquals(Set.of(SHA), service.findExistingSignatures(List.of(SHA), OWNER));

        verify(repository).findStoredSignatures(List.of(SHA), OWNER);

        assertEquals(Set.of(), service.findExistingSignatures(List.of(), OWNER));
        assertEquals(Set.of(), service.findExistingSignatures(null, OWNER));
        // The empty case asked NOTHING of the repository, and the one case that did ask named the caller beside the
        // hashes: two calls on this mock, one of them a pair.
        verify(repository, times(1)).findStoredSignatures(any(), anyString());
    }

    // ---------------------------------------------------------------------------------------------
    // 2. SOMEBODY ELSE'S ROW: REFUSED, AND NOTHING WRITTEN.
    // ---------------------------------------------------------------------------------------------

    /**
     * THE REFUSAL RULING A7 RULES, both directions, with both sentences pinned as the plan quotes them - "the soft
     * delete was refused." and "the restore was refused." - because the action word is what a caller reads and what
     * tells them the mark did not happen.
     *
     * THE ORDER IS THE ONE `service/OwnershipGuard` STATES and is pinned here on the file table: the caller's own read
     * is asked FIRST, and the any-account read is asked only on its empty answer. A caller who owns their own row is
     * never refused on the strength of another account's row of the same bytes - which is the case ASK 10's ruling A2
     * (one row per owner per file) makes possible and this pair of rows is written to make impossible.
     */
    @Test
    void aFileAnotherAccountHoldsIsRefusedOnBothMarksAndNothingIsWritten() {
        when(repository.findBySha256SignatureAndOwnerId(SHA, FOREIGNER)).thenReturn(Optional.empty());
        when(repository.findFirstBySha256SignatureOrderByOwnerIdAsc(SHA)).thenReturn(Optional.of(row(OWNER, false)));

        ForeignRowException softDelete = assertThrows(ForeignRowException.class, () -> service.softDelete(SHA,
                FOREIGNER));
        assertEquals("This file belongs to another account: the soft delete was refused.", softDelete.getMessage());

        ForeignRowException restore = assertThrows(ForeignRowException.class, () -> service.restore(SHA, FOREIGNER));
        assertEquals("This file belongs to another account: the restore was refused.", restore.getMessage());

        // The refusal wrote nothing: no save, and the foreign row that was loaded to answer "is it anybody's" was never
        // the row a mark was asked to write.
        verify(repository, never()).save(any(NoteAttachment.class));
    }

    /** THE REFUSAL CANNOT READ A NAME OUT OF A ROW, pinned at the layer that raises it: the sentence names the action
     *  and never the stored owner, so a 403 body is not a way to ask a database who owns a hash. */
    @Test
    void theFileRefusalNamesTheActionAndNeverTheStoredOwner() {
        when(repository.findBySha256SignatureAndOwnerId(SHA, FOREIGNER)).thenReturn(Optional.empty());
        when(repository.findFirstBySha256SignatureOrderByOwnerIdAsc(SHA)).thenReturn(Optional.of(row(OWNER, false)));

        ForeignRowException refused = assertThrows(ForeignRowException.class, () -> service.softDelete(SHA, FOREIGNER));
        assertFalse(refused.getMessage().contains(OWNER),
                "the stored owner is not in the sentence: " + refused.getMessage());
        assertFalse(refused.getMessage().contains(FOREIGNER),
                "and neither is the caller's own name: " + refused.getMessage());
    }

    /** A caller the credentials do not name is not handed a file that belongs to somebody who is named. */
    @Test
    void aCallerWithNoNameIsRefusedRatherThanGivenAnotherAccountFile() {
        when(repository.findBySha256SignatureAndOwnerId(SHA, null)).thenReturn(Optional.empty());
        when(repository.findFirstBySha256SignatureOrderByOwnerIdAsc(SHA)).thenReturn(Optional.of(row(OWNER, false)));

        assertThrows(ForeignRowException.class, () -> service.softDelete(SHA, null));
        verify(repository, never()).save(any(NoteAttachment.class));
    }

    // ---------------------------------------------------------------------------------------------
    // 3. NOBODY'S ROW: THE 404 SENTENCE THIS APPLICATION HAS ALWAYS WRITTEN, UNCHANGED.
    // ---------------------------------------------------------------------------------------------

    /** Two reads asked, nothing found, `false` - which is the answer the two addresses turn into their unchanged 404
     *  "Attachment not found" (ruling A7: "nobody's -> 404 with today's sentence 'Attachment not found' unchanged").
     *
     *  WHY THE ANY-ACCOUNT READ IS PINED TWICE AND NOT ONCE: the row asks both marks, and each mark asks its own pair
     *  of questions - its own row first, then "is it anybody's?" on the empty answer. Two marks, so two any-account
     *  answers and no more; pinning it as a single call would pin a counting accident rather than the rule. */
    @Test
    void aHashNoAccountHoldsIsAnsweredFalseByBothMarksAfterAskingBothQuestions() {
        assertFalse(service.softDelete(SHA, OWNER));
        assertFalse(service.restore(SHA, FOREIGNER));

        verify(repository).findBySha256SignatureAndOwnerId(SHA, OWNER);
        verify(repository).findBySha256SignatureAndOwnerId(SHA, FOREIGNER);
        verify(repository, times(2)).findFirstBySha256SignatureOrderByOwnerIdAsc(SHA);
        verify(repository, never()).save(any(NoteAttachment.class));
    }

    /**
     * THE ONE READ THAT IS ASKED ONLY ON THE EMPTY ANSWER, pinned so it stays that way: the any-account read exists to
     * choose 403 from 404 and nothing else, and asking it when the caller's own row is already in hand is how a caller
     * ends up refused on the strength of somebody else's row.
     */
    @Test
    void theAnyAccountReadIsAskedOnlyWhenTheCallersOwnReadComesBackEmpty() {
        when(repository.findBySha256SignatureAndOwnerId(SHA, OWNER)).thenReturn(Optional.of(row(OWNER, false)));
        when(repository.save(any(NoteAttachment.class))).thenAnswer(call -> call.getArgument(0));

        service.softDelete(SHA, OWNER);

        verify(repository).findBySha256SignatureAndOwnerId(SHA, OWNER);
        verify(repository, never()).findFirstBySha256SignatureOrderByOwnerIdAsc(anyString());
    }

    /** THE SCOPED READ IS THE ONLY LOOKUP THIS CLASS ASKS FOR A MARK, pinned by name: `findById` is gone with the
     *  one-column key (commit 2), and a mark asked through anything other than the (hash, owner) pair is the hole
     *  ruling A1 closed. */
    @Test
    void theOnlyRowReadAMarkAsksForIsTheHashAndTheCallerPair() {
        service.softDelete(SHA, OWNER);

        verify(repository).findBySha256SignatureAndOwnerId(SHA, OWNER);
        // Nothing else on the repository was asked for, whatever the answer: the inherited one-column reads this class
        // used to lean on are gone, and the row below pins that the whole-table list reads are not a mark's read either.
        verify(repository, never()).findAllActive(any(org.springframework.data.domain.Pageable.class), anyString());
        verify(repository, never()).findAllActiveForNote(any(java.util.UUID.class), anyString(),
                any(org.springframework.data.domain.Pageable.class));
        verify(repository, never()).deleteById(any(com.notenode.backend.model.NoteAttachmentKey.class));
    }
}
