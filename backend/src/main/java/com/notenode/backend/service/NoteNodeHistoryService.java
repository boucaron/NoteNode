package com.notenode.backend.service;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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
 * RE-POINTED AT P5.10 (2026-10-29), on the section 3 rule that a written reading a measurement disproves is corrected as
 * you go. The shape named above is no longer the shape this application answers: an unknown folder and a folder with no
 * saved state are both answered an EMPTY PAGE - 200, `content` empty and `totalElements` 0 - which is the same fact about
 * the data said in a body that also carries the totals. The two-bytes-`[]` reading is kept here as what was true until
 * that piece, and the pair the next comparison starts from is the one P5.10 took.
 *
 * WHAT THIS CLASS DOES NOT DECIDE. Not who may ask (the security rules decide, and this address inherits the one gate
 * every other address except the sign-in paths already goes through), not what a bad identifier means (the controller
 * says), not what the rows mean (the six database triggers that wrote them do), and - since P5.10 - not how big a page
 * is or where it starts: the request says, the configuration caps it, and the query orders it.
 *
 * WHAT ITS TEST CAN AND CANNOT PROVE. A mocked test proves the hand-off - the identifier reaches the repository, the
 * rows come back, an empty result stays empty. It cannot prove an ORDER BY: a mock runs no SQL. The ordering is proven
 * twice another way, and both readings are named where they were taken: the SQL text itself read against the live
 * database, and the running application's own answer, both recorded in this piece's proof. The same limit applies to
 * P5.10: a mocked test proves a page travels through this class unchanged, and only the live answers prove the count and
 * the limit are the ones the query says.
 */
@Service
public class NoteNodeHistoryService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeHistoryService.class);

    private final NoteNodeHistoryRepository noteNodeHistoryRepository;

    public NoteNodeHistoryService(NoteNodeHistoryRepository noteNodeHistoryRepository) {
        this.noteNodeHistoryRepository = noteNodeHistoryRepository;
    }

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): a PAGE of the saved states of one folder, and the number of
     * them, instead of the whole table in one answer. The page travels through this class untouched - it is added, read
     * and passed on by {@link NoteNodeHistoryRepository#findAllByNoteNodeId}, which owns the filter, the order and the
     * count.
     *
     * P5.1 ROW 5 COMMIT 8 (2026-11-01): a NAME travels with it now, for the same reason and in the same shape as
     * {@link NoteHistoryService#getNoteHistory} - this class carries the caller's login down to the clause that judges
     * it and decides nothing itself.
     */
    public Page<NoteNodeHistory> getNoteNodeHistory(UUID notenodeId, Pageable pageable, String callerLogin) {
        Page<NoteNodeHistory> page = noteNodeHistoryRepository.findAllByNoteNodeId(notenodeId, pageable, callerLogin);
        LOGGER.debug("NoteNodeHistoryService.getNoteNodeHistory: {} row(s) of {} for folder {} (caller {})",
                page.getNumberOfElements(), page.getTotalElements(), notenodeId, callerLogin);
        return page;
    }
}
