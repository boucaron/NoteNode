package com.notenode.backend.service;

import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.notenode.backend.model.NoteNodeHistory;
import com.notenode.backend.repository.NoteNodeHistoryRepository;

/**
 * The one read of the folder history table (Piece B, 2026-10-25): the saved states of one folder, newest first.
 *
 * WHY THIS CLASS IS SO SMALL. It mirrors {@link NoteHistoryService}, the note side of the same job, on purpose: the
 * ordering, the column list and the filter all live in the query in
 * {@link NoteNodeHistoryRepository#findAllByNoteNodeId}, and there is nothing else to decide. An id the database does
 * not know simply selects no rows, so an unknown folder answers an EMPTY LIST - the same shape the note history address
 * answers, and the same shape the saved shape pair already records for {@code GET /notesHistory/00000000-0000-0000-0000-000000000000}:
 * 200, two bytes, {@code []}. "No history yet" is an answer and not an error, which is what Piece B was specified with.
 *
 * WHAT THIS CLASS DOES NOT DECIDE. Not who may ask (the security rules decide, and this address inherits the one gate
 * every other address except the sign-in paths already goes through), not what a bad identifier means (the controller
 * says), not what the rows mean (the six database triggers that wrote them do).
 *
 * WHAT ITS TEST CAN AND CANNOT PROVE. A mocked test proves the hand-off - the identifier reaches the repository, the
 * rows come back, an empty result stays empty. It cannot prove an ORDER BY: a mock runs no SQL. The ordering is proven
 * twice another way, and both readings are named where they were taken: the SQL text itself read against the live
 * database, and the running application's own answer, both recorded in this piece's proof.
 */
@Service
public class NoteNodeHistoryService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeHistoryService.class);

    private final NoteNodeHistoryRepository noteNodeHistoryRepository;

    public NoteNodeHistoryService(NoteNodeHistoryRepository noteNodeHistoryRepository) {
        this.noteNodeHistoryRepository = noteNodeHistoryRepository;
    }

    public List<NoteNodeHistory> getNoteNodeHistory(UUID notenodeId) {
        List<NoteNodeHistory> rows = noteNodeHistoryRepository.findAllByNoteNodeId(notenodeId);
        LOGGER.debug("NoteNodeHistoryService.getNoteNodeHistory: {} row(s) for folder {}", rows.size(), notenodeId);
        return rows;
    }
}
