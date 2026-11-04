package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.repository.NoteHistoryRepository;

/*
 * P6 ASK 25 "(a)" (2026-11-04, docs/P6-PLAN.md section 23): the note-history hand-off, plain Mockito over the real
 * service with the repository mocked - the same shape NoteNodeHistoryServiceTest, NoteServiceTest and NoteNodeServiceTest
 * use: no Spring context, no database, no live stack, no new dependency.
 *
 * WHY THIS FILE EXISTS AT ALL. NoteHistoryService was the one read path of the seven that had NO file of its own: the
 * address it serves (GET /notesHistory/{noteId}) is proved from the controller side and the saved-state rows are proved
 * in the repository and trigger rungs, but nothing pinned the middle piece - that the service hands the caller's login
 * to the declared statement unchanged, and hands the answer back unchanged. The folder twin has had that pinned since
 * P5.1 row 5 commit 8; the note twin did not, and the asymmetry is the hole this rung closes.
 *
 * WHAT IS PINNED.
 *  - the caller's login travels to findAllByNoteId as the THIRD argument, verbatim, because the ownership test in this
 *    application is a clause in the declared statement (ruling 3.7 Q3: no service or controller writes the ownership
 *    test) and the service's only ownership job is to carry the name that clause acts on;
 *  - a login of null is handed down too, not replaced, not defaulted and not refused here: "owner_id = a name nothing
 *    matches" answers an empty page, which is the fail-closed half of P5.1 row 5 commit 8;
 *  - the page that comes back is THE SAME OBJECT the read produced - same instance, same element order, same totals -
 *    which is how "nothing is filtered here and nothing is ordered here" is proved rather than claimed;
 *  - exactly one read per request: the service does not peek at the table twice to build a total.
 *
 * WHAT THIS FILE DOES NOT PROVE. Not the SQL, not the newest-first order, not the column list, not the EXISTS clause
 * that is the ownership test - all of those live in NoteHistoryRepository's declared text, where
 * repository/OwnerPredicateRuleTest and repository/NativeReadProjectionTest read them. Not the page a client receives
 * (that shape is pinned in controller/NoteControllerTest and controller/PagedListsWiringTest). Not the trigger chain
 * that writes note_history rows at all. A green run here says the middle piece carries, not that the query is right.
 */
class NoteHistoryServiceTest {

    private static final UUID NOTE = UUID.fromString("dba2c8c7-367e-4f2e-89e0-5cadc7988825");
    private static final UUID FOLDER = UUID.fromString("c0b38e2c-b7fb-49f9-a55d-68e876a00d2a");
    private static final String CALLER = "notenodedemo";

    private final NoteHistoryRepository history = mock(NoteHistoryRepository.class);
    private final NoteHistoryService service = new NoteHistoryService(history);

    private static NoteHistory savedState(UUID id, String title, LocalDateTime when) {
        NoteHistory row = new NoteHistory();
        row.setId(id);
        row.setNoteId(NOTE);
        row.setTitle(title);
        row.setContent("saved text of " + title);
        row.setParentNoteNodeId(FOLDER);
        row.setCreateDate(when);
        row.setActive(true);
        row.setOperation("UPDATE");
        return row;
    }

    @Test
    void theCallerLoginIsHandedToTheDeclaredReadAsTheThirdArgument() {
        Pageable page = PageRequest.of(0, 20);
        when(history.findAllByNoteId(NOTE, page, CALLER)).thenReturn(new PageImpl<>(List.of()));

        service.getNoteHistory(NOTE, page, CALLER);

        verify(history, times(1)).findAllByNoteId(eq(NOTE), eq(page), eq(CALLER));
    }

    @Test
    void aLoginOfNullIsHandedDownAndNotReplacedWithSomethingFriendly() {
        // Fail-closed by design: the statement answers an empty page for a name nothing matches. The service may not
        // turn "credentials named nobody" into a name, because that is how one account could read another's saved text.
        Pageable page = PageRequest.of(0, 20);
        when(history.findAllByNoteId(eq(NOTE), eq(page), eq((String) null)))
                .thenReturn(new PageImpl<>(List.of()));

        Page<NoteHistory> answer = service.getNoteHistory(NOTE, page, null);

        verify(history, times(1)).findAllByNoteId(eq(NOTE), eq(page), eq((String) null));
        assertEquals(0, answer.getNumberOfElements(), "a name nothing matches reads an empty page");
    }

    @Test
    void thePageThatComesBackIsTheSameObjectTheReadProduced() {
        // No filter, no re-order, no mapping, no re-page in Java: the identity check is the proof.
        Pageable page = PageRequest.of(1, 10);
        List<NoteHistory> rows = List.of(
                savedState(UUID.fromString("00000000-0000-0000-0000-000000000001"), "newest", LocalDateTime.now()),
                savedState(UUID.fromString("00000000-0000-0000-0000-000000000002"), "older",
                        LocalDateTime.now().minusDays(1)));
        Page<NoteHistory> produced = new PageImpl<>(rows, page, 42L);
        when(history.findAllByNoteId(NOTE, page, CALLER)).thenReturn(produced);

        Page<NoteHistory> answer = service.getNoteHistory(NOTE, page, CALLER);

        assertSame(produced, answer, "the hand-off must not rebuild the page on its way out");
        assertEquals(rows, answer.getContent(), "the order the query chose is the order the caller gets");
        assertEquals(2, answer.getNumberOfElements());
        assertEquals(42L, answer.getTotalElements(), "the total belongs to the read, not to this class");
        assertEquals(1, answer.getNumber());
    }

    @Test
    void thePageRequestTravelsUnchanged() {
        Pageable page = PageRequest.of(2, 25);
        when(history.findAllByNoteId(any(UUID.class), any(Pageable.class), any())).thenReturn(new PageImpl<>(List.of()));

        service.getNoteHistory(NOTE, page, CALLER);

        verify(history).findAllByNoteId(eq(NOTE), eq(page), eq(CALLER));
    }

    @Test
    void oneRequestReadsOnce() {
        Pageable page = PageRequest.of(0, 20);
        when(history.findAllByNoteId(NOTE, page, CALLER)).thenReturn(new PageImpl<>(List.of()));

        service.getNoteHistory(NOTE, page, CALLER);

        verify(history, times(1)).findAllByNoteId(any(UUID.class), any(Pageable.class), any());
        verifyNoMoreReads();
    }

    /** Every other method the mock could have been asked to answer, asked and answered zero times. */
    private void verifyNoMoreReads() {
        verify(history, never()).findAll(any(Pageable.class));
        verify(history, never()).findById(any());
    }
}
