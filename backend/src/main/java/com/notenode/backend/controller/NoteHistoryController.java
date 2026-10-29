package com.notenode.backend.controller;


import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.service.NoteHistoryService;
import com.notenode.backend.web.Paging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
public class NoteHistoryController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteHistoryController.class);

    @Autowired
    private NoteHistoryService noteHistoryService;

    /**
     * P5.10 (2026-10-29, P5-PLAN section 6 row 3): this read is paged. `page` (from 0) and `size` are read from the
     * request, the default size and the cap live in `application.yaml`, and the answer is one page of saved states plus
     * the totals beside it - so "this note has 63 saved states, here are the first 50" is sayable, which a bare list
     * cannot say. The order is the repository's. A bad identifier is still refused the way this address has always
     * refused it, and that refusal is named as an open problem in P5-PLAN section 5 rather than changed here.
     */
    @GetMapping("/notesHistory/{noteId}")
    public Page<NoteHistory> getAllNotesFromParent(@PathVariable String noteId, @PageableDefault(size = 50) Pageable pageable) {
        // Read BEFORE the identifier is parsed, so a refusal about a page can never be reported as "Invalid UUID format".
        final Pageable ordered = Paging.orderedByTheQuery(pageable);
        try {
            UUID uuid = UUID.fromString(noteId); // Convert String to UUID
            return noteHistoryService.getNoteHistory(uuid, ordered);
        } catch (IllegalArgumentException e) {
            LOGGER.error("NoteHistoryController.getAllNotesFromParent exception", e);
            throw new IllegalArgumentException("Invalid UUID format: " + noteId);
        }
    }
    
}
