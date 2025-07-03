package com.notenode.backend.service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.repository.NoteHistoryRepository;
import com.notenode.backend.repository.NoteRepository;

@Service
public class NoteHistoryService {
    
    private static final Logger LOGGER = LoggerFactory.getLogger(NoteHistoryService.class);

    @Autowired
    private  NoteHistoryRepository noteHistoryRepository;

    public List<NoteHistory> getNoteHistory(UUID noteId) {
        return noteHistoryRepository.findAllByNoteId(noteId);
    }
}
