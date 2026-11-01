package com.notenode.backend.service;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.repository.NoteHistoryRepository;

@Service
public class NoteHistoryService {
    
    private static final Logger LOGGER = LoggerFactory.getLogger(NoteHistoryService.class);

    private final NoteHistoryRepository noteHistoryRepository;

    public NoteHistoryService(NoteHistoryRepository noteHistoryRepository) {
        this.noteHistoryRepository = noteHistoryRepository;
    }

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): one PAGE of a note's saved states, not the whole table of
     * them. The page carries the rows and the totals beside them, so a reader can say how many saved states exist
     * without being sent all of them. Nothing is filtered here and nothing is ordered here: the filter, the order and
     * the count of rows all live in the query in {@link NoteHistoryRepository#findAllByNoteId}, and this class is the
     * hand-off and nothing more - which is what it always was.
     *
     * P5.1 ROW 5 COMMIT 8 (2026-11-01): the hand-off now carries a NAME, because the filter it hands off needs one.
     * This class decides nothing about ownership - 3.7 Q3 rules that no service or controller writes the ownership test,
     * the declared statement does - it carries the caller's login the same one reading the write paths use
     * ({@link CallerLogin#loginOf}) down to the one clause that acts on it. A name of {@code null} is handed down too,
     * on purpose: {@code owner_id = } a name nothing matches answers an empty page, which is fail-closed, and "the
     * credentials named nobody" is never answered another account's saved text.
     */
    public Page<NoteHistory> getNoteHistory(UUID noteId, Pageable pageable, String callerLogin) {
        Page<NoteHistory> page = noteHistoryRepository.findAllByNoteId(noteId, pageable, callerLogin);
        LOGGER.debug("NoteHistoryService.getNoteHistory: {} row(s) of {} for note {} (caller {})",
                page.getNumberOfElements(), page.getTotalElements(), noteId, callerLogin);
        return page;
    }
}
