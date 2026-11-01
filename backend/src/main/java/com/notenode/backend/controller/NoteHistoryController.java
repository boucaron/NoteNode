package com.notenode.backend.controller;


import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteHistoryService;
import com.notenode.backend.web.Paging;
import org.springframework.security.core.Authentication;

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
     * cannot say. The order is the repository's.
     *
     * A BAD IDENTIFIER IS NOW REFUSED THE WAY EVERY OTHER ADDRESS OF THIS SERVER REFUSES ONE, and it was not always so.
     * This address used to re-throw an ordinary {@link IllegalArgumentException}, which nothing in
     * {@code web/ApiProblemAdvice} maps, so the caller got the framework's own body - measured again live on the running
     * backend on 2026-11-01 at 16:01:10 local (C:/msys64/tmp/p5_r343_badid_before.txt): 500, 119 bytes, the only failure of this application that answered without
     * {@code detail} / {@code instance} / {@code title}. {@code logs/backend.log} line 542 names the layer that refused:
     * {@code dispatcherServlet ... Request processing failed: java.lang.IllegalArgumentException: Invalid UUID format:
     * not-a-uuid} - the throw left this application's own resolver and reached the container's error page, which is where
     * the {@code timestamp} / {@code error} / {@code path} body comes from. That refusal was named as an open problem in {@code docs/P5-PLAN.md}
     * section 5 (candidate 4) and CLOSED on the owner's word of 2026-11-01; the fold is to the shape its three neighbours
     * already answer ({@code NoteNodeHistoryController:76}, {@code NoteRestoreHistoryController:72},
     * {@code NoteVersionRestoreController:133}) - 400 with the sentence this server already writes, carried in
     * {@code detail}. **It is a status change and it is said here rather than buried in a status line: the same call
     * answered 500 before this and answers 400 now.** Pinned in {@code controller/BadIdentifierAnswersTheOneErrorShapeTest}.
     *
     * P5.1 ROW 5 COMMIT 8 (2026-11-01, section 3.7 Q1/Q3/Q4): an {@link Authentication} arrives as a third parameter and
     * the ONE reading of it ({@link CallerLogin#loginOf}) is handed to the service, exactly as {@code NoteController}
     * does for the five note lists since `1950e0f`. This layer decides nothing about ownership - Q3 puts the test in the
     * declared statement - it carries the name. {@code authentication} is {@code null} in a harness that runs no filter
     * chain, and {@code loginOf} answers {@code null} for that, which the statement reads as "matches nobody".
     */
    @GetMapping("/notesHistory/{noteId}")
    public Page<NoteHistory> getAllNotesFromParent(@PathVariable String noteId,
            @PageableDefault(size = 50) Pageable pageable, Authentication authentication) {
        // Read BEFORE the identifier is parsed, so a refusal about a page can never be reported as "Invalid UUID format".
        final Pageable ordered = Paging.orderedByTheQuery(pageable);
        try {
            UUID uuid = UUID.fromString(noteId); // Convert String to UUID
            return noteHistoryService.getNoteHistory(uuid, ordered, CallerLogin.loginOf(authentication));
        } catch (IllegalArgumentException notAnIdentifier) {
            // The fold of candidate 4: the same 400 and the same sentence the folder-history neighbour already answers,
            // in this application's one error shape. The cause travels into the refusal so the parse failure still reaches
            // the log, which is the only place a refusing layer is named.
            LOGGER.error("Invalid UUID format: {}", noteId, notAnIdentifier);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + noteId, notAnIdentifier);
        }
    }
    
}
