package com.notenode.backend.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.repository.NoteHistoryRepository;

@Service
public class NoteHistoryService {
    
    private static final Logger LOGGER = LoggerFactory.getLogger(NoteHistoryService.class);

    private final NoteHistoryRepository noteHistoryRepository;

    public NoteHistoryService(NoteHistoryRepository noteHistoryRepository) {
        this.noteHistoryRepository = noteHistoryRepository;
    }

    public List<NoteHistory> getNoteHistory(UUID noteId) {
        return noteHistoryRepository.findAllByNoteId(noteId);
    }
}
