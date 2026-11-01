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
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.RestController;

import com.notenode.backend.model.NoteRestore;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteRestoreHistoryService;
import com.notenode.backend.web.Paging;
import org.springframework.security.core.Authentication;

/**
 * GET /notesVersionRestores/{noteId} - the read of {@code public.note_restore}, opened 2026-10-30 on your word "4b"
 * (docs/P5-PLAN.md section 2 item 28: the History window was ruled to name "the last text brought back from an old
 * version, with its name and its moment", and your answer "4b" chose the one spelling that can say that truthfully -
 * read the record, do not infer it).
 *
 * WHY THIS NAME AND NOT A SHORTER ONE. This application already uses the word "restore" for TWO verbs - un-marking a
 * soft-deleted row ({@code PATCH /notes/{id}/restore}, {@code PATCH /notenodes/{id}/restore}) and bringing a saved
 * version back ({@code PATCH /notes/{noteId}/restoreVersion/{savedVersionId}}, row 8's word "B"). Row 8's own ruling
 * named that collision and chose to spell the second verb out rather than let one path mean two things, and a read
 * named {@code /notesRestores} would sit in exactly the shadow that ruling was written to avoid: it reads like "the
 * un-marked notes". So the name carries the version half - the read of the events the {@code restoreVersion} write
 * records - and nothing here has to be guessed from context.
 *
 * THE ANSWER IS A PAGE, like every other list of this application since the paging close: {@code page} from 0, the
 * shipped default size of 50, the shipped ceiling of 200, the query's own order and nothing else
 * ({@link Paging#orderedByTheQuery} drops a caller's sort before it reaches the repository). The body is Spring Data's
 * own page shape - the eleven keys {@code controller/PagedListsWiringTest} pins - so "this note has had 3 versions
 * brought back, here is the newest page" is sayable, which is what the History window's line needs to be honest.
 *
 * WHO MAY ASK. Nothing is written here about it: {@code config/SecurityConfig} gates {@code anyRequest()} on the realm
 * role, so this address is covered by the gate the moment it exists, anonymous callers get the 401 (or the login
 * bootstrap redirect) every other read gets, and a signed-in caller without the role gets the 403 pair. That is the
 * live reading's evidence, not this file's.
 */
@RestController
public class NoteRestoreHistoryController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteRestoreHistoryController.class);

    @Autowired
    private NoteRestoreHistoryService noteRestoreHistoryService;

    /**
     * A BAD IDENTIFIER IS REFUSED BEFORE ANYTHING IS READ, in this application's one error shape (400,
     * {@code web/ApiProblemAdvice}'s body), which is the shape the folder-history read already answers and the shape
     * docs/P5-PLAN.md section 5 names as still open on the note-history read - that one re-throws the raw
     * {@link IllegalArgumentException} and answers a 500. This address follows the good half of the pair rather than the
     * open one, and says so here so nobody reads the two history reads as agreeing when they do not.
     *
     * The page is read BEFORE the identifier is parsed, for the same reason {@code NoteHistoryController} gives: a
     * refusal about a page must never be reported as a complaint about a UUID.
     *
     * P5.1 ROW 5 COMMIT 8 (2026-11-01, section 3.7 Q4): the caller's login travels to the statement that inherits this
     * note's owner, because 0.9 measured this address answering 2 restore events of ANOTHER account's note
     * (`C:/msys64/tmp/p6_r82_out.txt`). Same shape as the two history neighbours: this layer carries a name, the clause
     * in the query does the judging.
     */
    @GetMapping("/notesVersionRestores/{noteId}")
    public Page<NoteRestore> getRestoresOfNote(@PathVariable String noteId,
            @PageableDefault(size = 50) Pageable pageable, Authentication authentication) {
        final Pageable ordered = Paging.orderedByTheQuery(pageable);
        try {
            return noteRestoreHistoryService.getRestoresOfNote(UUID.fromString(noteId), ordered,
                    CallerLogin.loginOf(authentication));
        } catch (IllegalArgumentException notAnIdentifier) {
            LOGGER.error("Invalid UUID format: {}", noteId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + noteId, notAnIdentifier);
        }
    }
}
