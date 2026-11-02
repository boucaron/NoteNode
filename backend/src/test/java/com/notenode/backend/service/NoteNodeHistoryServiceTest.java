package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.NoteNodeHistory;
import com.notenode.backend.repository.NoteNodeHistoryRepository;

/*
 * The folder-history service (Piece B, 2026-10-25), plain Mockito over the real service with the repository mocked -
 * the same shape NoteNodeServiceTest and NoteServiceTest use: no Spring context, no database, no live stack.
 *
 * WHAT THIS FILE IS FOR. The service decides almost nothing, and that is the point of pinning it: the folder filter,
 * the newest-first order, the count and the column list all live in the query text in NoteNodeHistoryRepository, so the
 * service's whole job is to hand the identifier and the page over and carry the answer back untouched. The claims worth
 * holding are therefore the ones a refactor could quietly break - the identifier is passed through unchanged, the page
 * asked for is the page requested, and an answer with no rows stays an empty page instead of becoming null or an error
 * (P5.10, 2026-10-29: it used to be an empty list, and the same claim held).
 *
 * WHAT IT CANNOT PROVE, AND SAYS SO. A mocked repository runs no SQL, so the newest-first order is NOT proven here. It
 * is proven by two readings taken outside this file: the query text run against the live database, and the running
 * application's own answer, both recorded in this piece's proof. P5.10 (2026-10-29) adds the same limit for the same
 * reason: that the count beside the page is the one the query answers, and that the database really stops at the page
 * boundary, belong to those readings and not to this file. What IS pinned here is that the page and its page request
 * travel through this class unchanged.
 *
 * WHY THE "NEVER WRITES" PIN IS HERE AT ALL. The repository this service is built on extends the framework's ordinary
 * repository, so save and delete exist on it. The history rows belong to the six database triggers that wrote them; an
 * application that wrote history rows as well would be keeping a second, competing account of the same history. This
 * piece builds a read, and the pin is the guard that keeps it one.
 */
class NoteNodeHistoryServiceTest {

    private static final UUID FOLDER = UUID.fromString("46e2e155-c5c5-4945-9323-e2334c144ecd");
    private static final UUID OTHER = UUID.fromString("c0b38e2c-b7fb-49f9-a55d-68e876a00d2a");
    /** P5.1 row 5 commit 8: the name this service carries to the one clause that judges it. */
    private static final String CALLER = "notenodedemo";

    private final NoteNodeHistoryRepository history = mock(NoteNodeHistoryRepository.class);
    private final NoteNodeHistoryService service = new NoteNodeHistoryService(history);

    private static NoteNodeHistory row(UUID id, String name) {
        NoteNodeHistory noteNodeHistory = new NoteNodeHistory();
        noteNodeHistory.setId(id);
        noteNodeHistory.setName(name);
        return noteNodeHistory;
    }

    private static final Pageable FIRST_PAGE = PageRequest.of(0, 50);

    @Test
    void theFolderIdentifierAndThePageRequestAreHandedToStraightThroughAndThePageComesBackUntouched() {
        Page<NoteNodeHistory> rows = new PageImpl<>(List.of(row(UUID.randomUUID(), "Newest"),
                row(UUID.randomUUID(), "Oldest")), FIRST_PAGE, 2);
        when(history.findAllByNoteNodeId(eq(FOLDER), any(Pageable.class), eq(CALLER))).thenReturn(rows);

        Page<NoteNodeHistory> answered = service.getNoteNodeHistory(FOLDER, FIRST_PAGE, CALLER);

        assertSame(rows, answered);
        assertEquals(2, answered.getContent().size());
        assertEquals("Newest", answered.getContent().get(0).getName());
        assertEquals(2, answered.getTotalElements());
        verify(history).findAllByNoteNodeId(FOLDER, FIRST_PAGE, CALLER);
    }

    @Test
    void aFolderWithNoHistoryRowAnswersAnEmptyPageAndNotANullAndNotAFailure() {
        when(history.findAllByNoteNodeId(eq(OTHER), any(Pageable.class), eq(CALLER)))
                .thenReturn(new PageImpl<>(List.of(), FIRST_PAGE, 0));

        Page<NoteNodeHistory> answered = service.getNoteNodeHistory(OTHER, FIRST_PAGE, CALLER);

        assertEquals(0, answered.getContent().size());
        assertEquals(0, answered.getTotalElements());
        verify(history).findAllByNoteNodeId(OTHER, FIRST_PAGE, CALLER);
    }

    /**
     * The page this class is handed is the page it asks the repository for: no re-paging, no default of its own, no
     * ordering added on the way through (P5.10, 2026-10-29).
     */
    @Test
    void thePageTheCallerAskedForIsThePageTheRepositoryIsAskedForAndItCarriesNoSortOfItsOwn() {
        Pageable thirdPageOfTwelve = PageRequest.of(2, 12);
        when(history.findAllByNoteNodeId(any(UUID.class), any(Pageable.class), any()))
                .thenReturn(new PageImpl<>(List.of(), thirdPageOfTwelve, 0));

        service.getNoteNodeHistory(FOLDER, thirdPageOfTwelve, CALLER);

        verify(history).findAllByNoteNodeId(FOLDER, thirdPageOfTwelve, CALLER);
    }

    /**
     * P5.1 ROW 5 COMMIT 8 (2026-11-01, section 3.7 Q1/Q3/Q4): the NAME reaches the statement, unchanged, and a caller
     * the credentials never named is handed down as {@code null} rather than replaced by something. What this pins is the
     * hand-off and nothing more - a mocked repository runs no SQL, so it cannot prove the clause matches the right rows
     * (that half is {@code repository/OwnerPredicateRuleTest} on the statement text, and the live reading of the same
     * statement run SELECT-only against the tables). What a refactor could break, and what this refuses, is the name
     * being dropped, swapped or invented on its way through this class.
     */
    @Test
    void theCallerNameTravelsToTheStatementUnchangedAndANullNameIsHandedDownRatherThanInvented() {
        when(history.findAllByNoteNodeId(any(UUID.class), any(Pageable.class), any()))
                .thenReturn(new PageImpl<>(List.of(), FIRST_PAGE, 0));

        service.getNoteNodeHistory(FOLDER, FIRST_PAGE, "notenodeallowed");
        service.getNoteNodeHistory(FOLDER, FIRST_PAGE, null);

        verify(history).findAllByNoteNodeId(FOLDER, FIRST_PAGE, "notenodeallowed");
        verify(history).findAllByNoteNodeId(FOLDER, FIRST_PAGE, null);
    }

    @Test
    void theReadAsksTheOneQuestionItOwnsAndUsesNoWriteMethodAtAll() {
        when(history.findAllByNoteNodeId(any(UUID.class), any(Pageable.class), any()))
                .thenReturn(new PageImpl<>(List.of(), FIRST_PAGE, 0));

        service.getNoteNodeHistory(FOLDER, FIRST_PAGE, CALLER);

        verify(history).findAllByNoteNodeId(FOLDER, FIRST_PAGE, CALLER);
        verify(history, never()).save(any(NoteNodeHistory.class));
        verify(history, never()).saveAll(any());
        verify(history, never()).delete(any(NoteNodeHistory.class));
        verify(history, never()).deleteById(any(UUID.class));
        verify(history, never()).deleteAll();
    }
}
