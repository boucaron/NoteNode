package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.notenode.backend.model.NoteNodeHistory;
import com.notenode.backend.repository.NoteNodeHistoryRepository;

/*
 * The folder-history service (Piece B, 2026-10-25), plain Mockito over the real service with the repository mocked -
 * the same shape NoteNodeServiceTest and NoteServiceTest use: no Spring context, no database, no live stack.
 *
 * WHAT THIS FILE IS FOR. The service decides almost nothing, and that is the point of pinning it: the folder filter,
 * the newest-first order and the column list all live in the query text in NoteNodeHistoryRepository, so the service's
 * whole job is to hand the identifier over and carry the rows back untouched. The two claims worth holding are
 * therefore the two a refactor could quietly break - the identifier is passed through unchanged, and an answer with no
 * rows stays an empty list instead of becoming null or an error.
 *
 * WHAT IT CANNOT PROVE, AND SAYS SO. A mocked repository runs no SQL, so the newest-first order is NOT proven here. It
 * is proven by two readings taken outside this file: the query text run against the live database, and the running
 * application's own answer, both recorded in this piece's proof.
 *
 * WHY THE "NEVER WRITES" PIN IS HERE AT ALL. The repository this service is built on extends the framework's ordinary
 * repository, so save and delete exist on it. The history rows belong to the six database triggers that wrote them; an
 * application that wrote history rows as well would be keeping a second, competing account of the same history. This
 * piece builds a read, and the pin is the guard that keeps it one.
 */
class NoteNodeHistoryServiceTest {

    private static final UUID FOLDER = UUID.fromString("46e2e155-c5c5-4945-9323-e2334c144ecd");
    private static final UUID OTHER = UUID.fromString("c0b38e2c-b7fb-49f9-a55d-68e876a00d2a");

    private final NoteNodeHistoryRepository history = mock(NoteNodeHistoryRepository.class);
    private final NoteNodeHistoryService service = new NoteNodeHistoryService(history);

    private static NoteNodeHistory row(UUID id, String name) {
        NoteNodeHistory noteNodeHistory = new NoteNodeHistory();
        noteNodeHistory.setId(id);
        noteNodeHistory.setName(name);
        return noteNodeHistory;
    }

    @Test
    void theFolderIdentifierIsHandedToStraightThroughAndTheRowsComeBackUntouched() {
        List<NoteNodeHistory> rows = List.of(row(UUID.randomUUID(), "Newest"), row(UUID.randomUUID(), "Oldest"));
        when(history.findAllByNoteNodeId(FOLDER)).thenReturn(rows);

        List<NoteNodeHistory> answered = service.getNoteNodeHistory(FOLDER);

        assertSame(rows, answered);
        assertEquals(2, answered.size());
        assertEquals("Newest", answered.get(0).getName());
        verify(history).findAllByNoteNodeId(FOLDER);
    }

    @Test
    void aFolderWithNoHistoryRowAnswersAnEmptyListAndNotANullAndNotAFailure() {
        when(history.findAllByNoteNodeId(OTHER)).thenReturn(List.of());

        List<NoteNodeHistory> answered = service.getNoteNodeHistory(OTHER);

        assertEquals(0, answered.size());
        verify(history).findAllByNoteNodeId(OTHER);
    }

    @Test
    void theReadAsksTheOneQuestionItOwnsAndUsesNoWriteMethodAtAll() {
        when(history.findAllByNoteNodeId(any(UUID.class))).thenReturn(List.of());

        service.getNoteNodeHistory(FOLDER);

        verify(history).findAllByNoteNodeId(FOLDER);
        verify(history, never()).save(any(NoteNodeHistory.class));
        verify(history, never()).saveAll(any());
        verify(history, never()).delete(any(NoteNodeHistory.class));
        verify(history, never()).deleteById(any(UUID.class));
        verify(history, never()).deleteAll();
    }
}
