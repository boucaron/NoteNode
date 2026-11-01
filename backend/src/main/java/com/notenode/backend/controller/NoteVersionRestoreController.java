package com.notenode.backend.controller;

import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.notenode.backend.dto.RevisionRequest;
import com.notenode.backend.model.Note;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteVersionRestoreService;
import com.notenode.backend.service.RestoreOutcome;

/**
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, "restore an old version of a note and record who changed
 * it"): the NEW address your answer 3 of this row's seven opening questions asked for, and the whole of it -
 * {@code PATCH /notes/{noteId}/restoreVersion/{savedVersionId}}.
 *
 * WHY IT IS A FILE OF ITS OWN BESIDE {@code NoteController}. Your answer 3 of the five asks this row then needed -
 * your word "B" - was the choice of a DIFFERENT WORD over re-using `restore`: this application already uses
 * "restore" for un-marking a row ({@code PATCH /notes/{id}/restore}, on both tables), and `src/models/Note.ts` and
 * `setup/sql/p5_17_revisionOnNoteAndNode.SQL` both carry this schema's warning about one word meaning two things in
 * two tables. So this address has its own word - `restoreVersion` - its own class, and its javadoc, rather than a
 * second meaning hanging off a neighbour's name. The alternative that was rejected is spelled out in
 * docs/P5-PLAN.md section 6 row 8.
 *
 * WHY PATCH, WHICH IS NOT A QUESTION: your ruling of 2026-10-29 says writes are PATCH, and every write of both tables
 * already answers PATCH. This is an update of a row the database has, which is exactly what a PATCH is for here; it
 * creates nothing and it names nothing the database is not free to give out.
 *
 * ITS SIX ANSWERS, in the one error shape this application shares for every failure except the three success shapes:
 *  - <b>200 with the restored note</b> - keys as every other body of this controller answers them - for a version this
 *    call actually wrote back. The body carries the counter the row now carries, which is what the browser adopts for
 *    its next write.
 *  - <b>204 with NO body</b> for a saved state that IS the text the row already carries - the answer
 *    {@code NoteController#restoreNoteById} has given since 2026-10-27 for a row that was already active, and for the
 *    same reason: "something changed" and "nothing was written" must not be the same answer. Nothing is written behind
 *    it: no guarded statement, no counter moved, no trigger, no history row, no {@code note_restore} row, no re-pair.
 *  - <b>404</b> "Note with ID ... not found." when no note carries that identifier. A restore does not create, on the
 *    ruling of 2026-10-25 that the recycle-bin restore carries: a row that is physically gone cannot be brought back,
 *    and this application has no hard delete that could make one gone.
 *  - <b>400</b> "A version restore must name a saved version of the note it writes: no saved version with ID ... for
 *    note with ID ..." when the version identifier is absent from the database OR belongs to another note - one
 *    sentence for both, for the reason {@link NoteVersionRestoreService} states. 400 rather than 404 because it is the
 *    same refusal {@code exception/UnknownIdentifierException} already answers for a create that names an identifier
 *    the data cannot supply, and this writes nothing.
 *  - <b>400</b> "A note version restore must name the revision it writes from: this request carries none." for a body
 *    that names no counter, and <b>409</b> "This note has been changed by someone else since it was last seen: the
 *    version restore was refused." for a counter that is not the one the row carries - both built in one place by
 *    {@code service/RevisionGuard}, with the action word this address supplies.
 *  - <b>401</b> "A version restore records who made it: the credentials this request arrived with name no user." when
 *    the credentials name no name to record ({@code service/CallerLogin}), and <b>400</b> "Invalid UUID format: ..."
 *    with the offending value for a path half that is not an identifier.
 *
 * THE BODY IS THE ONE EVERY GUARDED DELETE AND RESTORE ALREADY TAKES - {@code RevisionRequest}, and
 * {@code required = false} for the same reason those two spell it: a caller that sends no body at all lands on this
 * application's own sentence about the counter it did not name, rather than on a framework complaint about a body it
 * never asked for. Nothing else is in the body, because nothing else is up for decision: the text comes from the saved
 * state named in the path, the folder the note hangs under is not moved, and the mark is not touched.
 *
 * WHO THE CALLER IS, and it is read here rather than deep in the service: {@link CallerLogin#loginOf(Authentication)}
 * reads the name out of the credentials the request arrived with, and the service refuses when there is none. Every
 * address of this application except {@code /login/**} already stands behind the gate of row 9
 * ({@code config/SecurityConfig}), so reaching this method at all means the caller was authenticated; what this says is
 * that being authenticated is not the same as being NAMED.
 */
@RestController
public class NoteVersionRestoreController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteVersionRestoreController.class);

    private final NoteVersionRestoreService versionRestoreService;

    public NoteVersionRestoreController(NoteVersionRestoreService versionRestoreService) {
        this.versionRestoreService = versionRestoreService;
    }

    @PatchMapping("/notes/{noteId}/restoreVersion/{savedVersionId}")
    public ResponseEntity<?> restoreVersion(@PathVariable String noteId,
            @PathVariable String savedVersionId,
            @RequestBody(required = false) RevisionRequest body,
            Authentication authentication) {
        LOGGER.info("Request received to restore saved version {} into note {}, from credentials naming {}.",
                savedVersionId, noteId, CallerLogin.loginOf(authentication));

        try {
            UUID noteUUID = parseOrRefuse(noteId);
            UUID savedUUID = parseOrRefuse(savedVersionId);

            RestoreOutcome<Note> outcome = versionRestoreService.restoreVersion(noteUUID, savedUUID,
                    body == null ? null : body.getRevision(), CallerLogin.loginOf(authentication));

            if (outcome == null) {
                // The service's own value for "no such note", answered with the sentence this controller's neighbours
                // use for it - honest because the service loaded the row and the row is not there.
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Note with ID " + noteId + " not found.");
            }

            if (!outcome.written()) {
                LOGGER.info("Note {}: the saved version named is the text the row already carries. Nothing written, "
                        + "answered 204.", noteId);
                return ResponseEntity.noContent().build();
            }

            return ResponseEntity.ok(outcome.row());
        } catch (ResponseStatusException e) {
            // The rule every write path of this controller already holds: a refusal this method raised is not a UUID
            // failure, and must not be re-described as one.
            throw e;
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format on a version restore: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + noteId, e);
        }
    }

    /**
     * Both halves of this path are identifiers, and each one is refused with THIS application's own sentence and the
     * value the caller actually sent - the same refusal {@code NoteController} gives for its own path variables. Read
     * as a helper rather than as two copies of a try/catch: a malformed VERSION identifier reaching the service would
     * land on the "no saved version with ID" 400 about a value that is not an identifier at all, which is a different
     * fact about a different thing.
     */
    private static UUID parseOrRefuse(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + value, e);
        }
    }
}
