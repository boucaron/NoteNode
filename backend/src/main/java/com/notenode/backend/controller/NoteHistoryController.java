package com.notenode.backend.controller;


import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.service.NoteHistoryService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
public class NoteHistoryController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteHistoryController.class);

    @Autowired
    private NoteHistoryService noteHistoryService;

    @GetMapping("/notesHistory/{noteId}")
    public List<NoteHistory> getAllNotesFromParent(@PathVariable String noteId) {
        try {
            UUID uuid = UUID.fromString(noteId); // Convert String to UUID
            return noteHistoryService.getNoteHistory(uuid);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid UUID format: " + noteId);
        }
    }
    
}
