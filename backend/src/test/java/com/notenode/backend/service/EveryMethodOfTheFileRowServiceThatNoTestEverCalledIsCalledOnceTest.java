package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.model.NoteAttachmentKey;
import com.notenode.backend.repository.NoteAttachmentRepository;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): THE SIX METHODS OF `NoteAttachmentService` THAT NO TEST OF THIS
 * REPOSITORY EVER CALLED ARE CALLED, ONCE EACH, AGAINST A MOCKED REPOSITORY. Row L1's measured remainder, group D of
 * `docs/LEFTOVERS-PLAN.md` section 13.
 *
 * WHY THESE SIX LINES WERE UNCOVERED, measured and not assumed. `NoteAttachmentService` measured 20 of 27 lines at this
 * act (plan section 12), and the seven uncovered ones were 59, 72, 82, 95, 105, 239, 240 -- the six bodies of `save`,
 * `findOwnedBySignature`, `findRowOfAnyAccount`, `findAllActive`, `findAllActiveForNote` and `deleteById`. They were not
 * unreachable: `NoteAttachmentServiceTest` line 63 already mocks `NoteAttachmentRepository` and line 64 builds the REAL
 * service on it. They were uncovered for the plain reason that **no test ever asked those six methods of that service**.
 * `AttachmentManagerServiceTest` and `NoteAttachmentControllerTest` MOCK `NoteAttachmentService` itself, so a request
 * that reaches the service in a controller test never reaches this file's real one. Plan section 12 called these lines
 * "needing a persistence unit"; section 13 corrects that in new text -- a mocked repository is enough, and this file is
 * the proof of that correction.
 *
 * WHAT THIS FILE DOES NOT CLAIM. It pins that each method hands the repository the question the caller named and hands
 * the answer through unchanged -- no filter added, no re-sorting, no second read. Whether the declared statement is the
 * one the database answers is pinned elsewhere (`repository/OwnerPredicateRuleTest` pins the SQL text) and read live
 * only against the running stack, which this act does not touch. `deleteById` stays what its own header says it is:
 * NOTHING CALLS IT, it is kept because deleting an uncalled method is the purge question, and the purge question is the
 * owner's ruling.
 */
class EveryMethodOfTheFileRowServiceThatNoTestEverCalledIsCalledOnceTest {

    private static final String SHA = "b".repeat(64);
    private static final String CALLER = "notenodedemo";
    private static final String OTHER = "someone-else";
    private static final UUID NOTE_ID = UUID.fromString("3f2b8c6a-5d4e-4a1b-9c8d-7e6f5a4b3c21");

    private final NoteAttachmentRepository repository = mock(NoteAttachmentRepository.class);
    private final NoteAttachmentService service = new NoteAttachmentService(repository);

    private static NoteAttachment row(String owner, boolean marked) {
        NoteAttachment attachment = new NoteAttachment(SHA, owner, "diagram.png", 2048L, "image/png",
                java.time.OffsetDateTime.parse("2026-11-05T10:15:00+01:00"), marked);
        return attachment;
    }

    @Test
    void saveHandsTheRowToTheRepositoryAndHandsTheAnswerBackUnchanged() {
        NoteAttachment attachment = row(CALLER, false);
        when(repository.save(attachment)).thenReturn(attachment);

        NoteAttachment saved = service.save(attachment);

        assertSame(attachment, saved, "the service adds nothing between the row and the repository's answer");
        verify(repository).save(attachment);
    }

    @Test
    void findOwnedBySignatureIsTheCallersOwnRowReadAndAMarkedRowOfTheirOwnIsAnAnswer() {
        NoteAttachment marked = row(CALLER, true);
        when(repository.findBySha256SignatureAndOwnerId(SHA, CALLER)).thenReturn(Optional.of(marked));

        Optional<NoteAttachment> found = service.findOwnedBySignature(SHA, CALLER);

        assertTrue(found.isPresent(), "a row the caller owns answers, marked or not (ruling A5)");
        assertSame(marked, found.get(), "and it is the row the read answered, not a copy the service rebuilt");
        verify(repository).findBySha256SignatureAndOwnerId(SHA, CALLER);
    }

    @Test
    void findRowOfAnyAccountAnswersNobodyAndIsUsedForNothingButChoosingFourZeroThreeFromFourZeroFour() {
        when(repository.findFirstBySha256SignatureOrderByOwnerIdAsc(SHA)).thenReturn(Optional.empty());

        assertTrue(service.findRowOfAnyAccount(SHA).isEmpty(), "no account holds these bytes");
        verify(repository).findFirstBySha256SignatureOrderByOwnerIdAsc(SHA);

        // The other half: SOME account holds them, and this class hands that row to whoever asked without judging it.
        // The refusal of a foreign row belongs to OwnershipGuard, which is what ruling A3 says.
        NoteAttachment foreign = row(OTHER, false);
        when(repository.findFirstBySha256SignatureOrderByOwnerIdAsc(SHA)).thenReturn(Optional.of(foreign));
        assertSame(foreign, service.findRowOfAnyAccount(SHA).get(), "the row another account owns is handed through");
    }

    @Test
    void bothPagedReadsHandThePageThroughAndAddNoFilterAndNoOrderOfTheirOwn() {
        Pageable pageable = PageRequest.of(0, 50);

        Page<NoteAttachment> pageOfTheCallersRows = new PageImpl<>(java.util.List.of(row(CALLER, false)));
        when(repository.findAllActive(pageable, CALLER)).thenReturn(pageOfTheCallersRows);
        assertSame(pageOfTheCallersRows, service.findAllActive(pageable, CALLER),
                "the page the query built is the page the caller gets - a service that re-filtered it would put the"
                        + " owner rule in a second place");

        Page<NoteAttachment> pageForOneNote = new PageImpl<>(java.util.List.of(row(CALLER, false)));
        when(repository.findAllActiveForNote(NOTE_ID, CALLER, pageable)).thenReturn(pageForOneNote);
        assertSame(pageForOneNote, service.findAllActiveForNote(NOTE_ID, pageable, CALLER),
                "the one-note page is handed through the same way, with the caller beside it (ruling A3)");

        verify(repository).findAllActive(pageable, CALLER);
        verify(repository).findAllActiveForNote(NOTE_ID, CALLER, pageable);
    }

    @Test
    void theHardDeleteNothingCallsIsRunOnceAndItHasToNameThePairBecauseTheKeyIsAPair() {
        NoteAttachmentKey key = new NoteAttachmentKey(SHA, CALLER);

        service.deleteById(key);

        verify(repository).deleteById(key);
        // The point this method's own header makes: with the key a pair, a hard delete must name BOTH halves - which
        // is one more reason it stays uncalled. Running it here proves it does the one thing it claims and nothing more.
        assertEquals(SHA, key.getSha256Signature());
        assertEquals(CALLER, key.getOwnerId());
    }

    @Test
    void theResultANoteWhoseTextNamesNoFileProducesIsMadeOfThreeZerosAndIsBuiltByThatHelperAlone() {
        NoteAttachmentLinkService.SyncResult nothing = NoteAttachmentLinkService.SyncResult.nothing();

        assertNotNull(nothing, "the shipped 'nothing to do' answer exists");
        assertEquals(0, nothing.removed(), "nothing removed");
        assertEquals(0, nothing.written(), "nothing written");
        assertEquals(0, nothing.skipped(), "nothing skipped");
        assertEquals(new NoteAttachmentLinkService.SyncResult(0, 0, 0), nothing,
                "and it is the same value a hand-built triple of zeros is - it carries nothing else");
    }
}
