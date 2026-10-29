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
     */
    public Page<NoteHistory> getNoteHistory(UUID noteId, Pageable pageable) {
        return noteHistoryRepository.findAllByNoteId(noteId, pageable);
    }
}
