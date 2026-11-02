package com.notenode.backend.controller;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.notenode.backend.model.NoteNodeHistory;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteNodeHistoryService;
import com.notenode.backend.web.Paging;
import org.springframework.security.core.Authentication;

/**
 * The folder-history read address (Piece B, opened 2026-10-25 by the user's word: "let's do the folder-history read
 * side"). What it answers: {@code GET /notenodesHistory/{nodeId}} - every saved state of one folder, newest first, each
 * one carrying its identifier, the folder it belongs to, its name, its parent, its date, its active flag, the operation
 * that wrote it and the link to the row it follows.
 *
 * WHY THE PATH IS SPOOLED THIS WAY. It is the twin of {@code GET /notesHistory/{noteId}}, which is the address the note
 * side already answers and the browser already calls. The two addresses sit side by side and differ by one word, so a
 * reader and a test can line them up. It is a NEW address: nothing that exists today changed, no saved reading moved,
 * and the browser half that will call it is the rest of this same piece.
 *
 * THE GATE IT INHERITS, UNCHANGED. {@code SecurityConfig} asks for a signed-in caller holding the realm role on every
 * address except the sign-in paths, so this one needs nothing: an anonymous request is answered 401 before the handler
 * is reached, exactly as every other address on this server answers, and a signed-in caller without the role is refused
 * by the shared access-denied handler. Neither half of that is claimed by the tests in this file, which run the MVC
 * layer with no filter chain - the live readings of this piece are the ones that evidence it.
 *
 * THE REFUSAL FOR AN IDENTIFIER THAT IS NOT ONE, AND THE DIFFERENCE FROM THE TWIN IT DELIBERATES FROM. The twin in this
 * class family catches a bad identifier and re-throws an ordinary {@code IllegalArgumentException}, and MEASURED on the
 * running stack on 2026-10-25 that is answered 500 with the old shape the phase replaced - {@code {"timestamp":...,
 * "status":500,"error":"Internal Server Error","path":"/notesHistory/not-a-uuid"}}, 119 bytes. This address does not
 * copy that. The phase's ruling is that every failure of this application answers in the ONE error shape - the RFC-9457
 * body with {@code detail}, {@code status}, {@code instance} and {@code title} - and the two neighbours that already
 * handle a bad identifier ({@code NoteController} and {@code NoteNodeController}) do it by raising
 * {@code ResponseStatusException} with 400 and the sentence this server already writes, "Invalid UUID format: " plus the
 * value the caller sent. That is what this method does, so the new address is consistent with the phase ruling and with
 * its two neighbours, and the twin's 500 is left standing and NAMED in docs/P5-PLAN.md instead of being silently
 * carried forward or silently fixed here - a fix of an existing address is its own change, on the user's word.
 *
 * WHAT AN UNKNOWN FOLDER ANSWERS: an empty page, 200 - `content` empty, `totalElements` 0, since P5.10 (2026-10-29);
 * before that piece it was an empty list, `[]`, and both say the same thing. The database has rows for some folders and
 * none for others, and a folder with no history row is a folder nobody has changed since the triggers existed - that is
 * a fact about the data, not a failure of the request.
 */
@RestController
public class NoteNodeHistoryController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeHistoryController.class);

    @Autowired
    private NoteNodeHistoryService noteNodeHistoryService;

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the read is paged. `page` counts from 0, the default size is
     * 50, the cap is the configuration number in `application.yaml`, and `sort` is refused for the reason written in
     * {@link Paging#orderedByTheQuery}. A request for a page past the last one is answered the way Spring Data answers
     * it: 200, an empty `content`, and the totals saying how many rows really exist.
     *
     * P5.1 ROW 5 COMMIT 8 (2026-11-01, section 3.7 Q1/Q3/Q4): the caller's login is carried down the same way the note
     * history address carries it, for the clause in
     * {@link NoteNodeHistoryService#getNoteNodeHistory}'s statement. This address is the one of the three whose leak was
     * never measurable - no folder of this database is owned by the second account - so it is filtered because a read
     * filtered by luck is not a filtered read, and the reason is written here rather than left to the reader.
     */
    @GetMapping("/notenodesHistory/{nodeId}")
    public Page<NoteNodeHistory> getNoteNodeHistory(@PathVariable String nodeId,
            @PageableDefault(size = 50) Pageable pageable, Authentication authentication) {
        // Read BEFORE the identifier is parsed, so a refusal about a page can never be reported as "Invalid UUID format".
        final Pageable ordered = Paging.orderedByTheQuery(pageable);
        try {
            return noteNodeHistoryService.getNoteNodeHistory(UUID.fromString(nodeId), ordered,
                    CallerLogin.loginOf(authentication));
        } catch (IllegalArgumentException notAnIdentifier) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + nodeId, notAnIdentifier);
        }
    }
}
