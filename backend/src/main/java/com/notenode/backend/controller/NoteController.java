package com.notenode.backend.controller;


import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import com.notenode.backend.dto.NoteWriteRequest;
import com.notenode.backend.dto.RenameRequest;
import com.notenode.backend.exception.TreeHasNoRootException;
import com.notenode.backend.model.Note;
import com.notenode.backend.service.NoteService;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
public class NoteController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteController.class);


    @Autowired
    private NoteService noteService;

    @GetMapping("/notes/sorted")
    public List<Note> getSortedNotes() {
        // Hot path: called on every tree load - DEBUG, not INFO (docs/MASTER_PLAN.md 5.3)
        LOGGER.debug("getSortedNotes called");
        return noteService.getAllNotesSortedByParent();
    }

      /**
     * Fetch all notes associated with a given parent node.
     *
     * @param parentNoteNodeId the parent node ID as a string
     * @return list of notes associated with the parent node
     */
    @GetMapping("/notes/parent/{parentNoteNodeId}")
    public List<Note> getAllNotesFromParent(@PathVariable String parentNoteNodeId) {
        try {
            UUID parentNoteNodeUUID = UUID.fromString(parentNoteNodeId); // Convert String to UUID
            return noteService.getAllNotesFromParent(parentNoteNodeUUID);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid UUID format: " + parentNoteNodeId);
        }
    }

    @GetMapping("/notes/search")
    public List<Note> searchNotes(@RequestParam String query) {
        return noteService.searchNotes(query);
    }

     /**
     * Save a new note in the system.
     *
     * P5.8 commit 4 (THE FIX ALONE): this path now carries @Valid, and the @NotBlank @Size(max = 255) written on
     * NoteWriteRequest.title is why a blank or oversized title answers 400 instead of being saved. Commit 3 moved the
     * body off the Note entity and left it unannotated ON PURPOSE; the annotations and this @Valid are this commit,
     * alone (D18). Earlier revisions of this comment said the annotation was "the NEXT commit" - re-pointed here so no
     * comment lies about the code it describes (G36 / G50). The shipped process no longer runs the pre-fix classes:
     * backend 14844 was stopped and 31612 started on the user's word at the end of rung P5.8 (docs/P5-LOG.md sec 1's
     * restart row), and javap over the compiled DTO plus the running process' own classpath proved the annotations are
     * carried (logs/p5_f91_javap_notewriterequest.txt, logs/p5_f85_start_backend.txt). What is STILL not witnessed in
     * the browser is the BODY a real rejected request answers - items 10 and 11 of logs/p5_f38_browser_ask_p58.txt,
     * walkable since that restart and answerable only by the user (G46).
     *
     * @param body the note body to be saved
     * @return 200 with the saved note (its parent filled by NoteService if the body carried none), or 409 with this
     *         path's String body when the tree has no active root to file a parentless note under
     */
    @PostMapping("/notes")
    public ResponseEntity<?> createNote(@Valid @RequestBody NoteWriteRequest body) {
        LOGGER.info("Creating a new note with title: {}", body.getTitle());
        try {
            return ResponseEntity.ok(noteService.saveNote(toNoteEntity(body)));
        } catch (TreeHasNoRootException e) {
            // P5.14 commit 2: the tree has no active root to file a parentless note on, so the note is refused with
            // 409 and this path's own String-body shape - the same shape its 404 answers use - rather than written
            // with parent NULL. The request body itself is still valid: a body with no parent key is accepted today
            // and stays accepted, which NoteControllerTest pins. An explicit body is written here instead of a
            // ResponseStatusException because Boot's default error rendering does not carry the reason at all, and a
            // refusal that says nothing is not a refusal. P5.9 (ruling D3 = B) replaces this with the one
            // ProblemDetail every error answer shares.
            LOGGER.warn("Refusing to create a note: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }

    /**
     * The one place the request shape becomes an entity, spelled out rather than hidden: every field is copied,
     * including the ones that are null because the body did not carry them. Copying active unconditionally is what
     * keeps the three shipped cases (key absent -> true, false -> false, explicit null -> null) identical to
     * binding into the entity directly - see NoteWriteRequest's header.
     */
    private static Note toNoteEntity(NoteWriteRequest body) {
        Note note = new Note();
        note.setId(body.getId());
        note.setTitle(body.getTitle());
        note.setContent(body.getContent());
        note.setParentNotenodeId(body.getParentNotenodeId());
        note.setCreateDate(body.getCreateDate());
        note.setActive(body.getActive());
        return note;
    }

    @PatchMapping("/notes/{noteId}/rename")
    public ResponseEntity<?> renameNoteTitle(@PathVariable String noteId, @Valid @RequestBody RenameRequest body) {
        LOGGER.debug("Renaming note with ID: {} to new title: {}", noteId, body.getNewTitle());
        try {
            UUID noteUUID = UUID.fromString(noteId);
            Note updatedNote = noteService.renameNoteTitle(noteUUID, body.getNewTitle());

            if (updatedNote == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Note with ID " + noteId + " not found or could not be updated.");
            }
            return ResponseEntity.ok(updatedNote);

        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", noteId);
            return ResponseEntity.badRequest().body("Invalid UUID format: " + noteId);
        }
    }


    @DeleteMapping("/notes/{noteId}")
    public ResponseEntity<?> deleteNoteById(@PathVariable String noteId) {
        LOGGER.info("Request received to delete note with ID: {}", noteId);
        try {
            UUID noteUUID = UUID.fromString(noteId);
            boolean isDeleted = noteService.deleteNoteById(noteUUID);

            if (isDeleted) {
                return ResponseEntity.ok("Note with ID " + noteId + " deleted successfully.");
            } else {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Note with ID " + noteId + " not found.");
            }
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", noteId);
            return ResponseEntity.badRequest().body("Invalid UUID format: " + noteId);
        }
    }

    @PatchMapping("/notes/{noteId}/move/{newParentUUID}")
     public ResponseEntity<?> moveNote( 
        @PathVariable("noteId") UUID noteId,
        @PathVariable("newParentUUID") UUID newParentUUID) {
        LOGGER.debug("Move note with ID: {} to new parent: {}", noteId, newParentUUID);
        try {

            Note movedNote = noteService.moveNote(noteId, newParentUUID);
            if (movedNote == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Note with ID " + noteId + " not found or parent not found " + newParentUUID);
            }
            return ResponseEntity.ok(movedNote);

        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: noteId = {}, newParentUUID = {}", noteId, newParentUUID);
            return ResponseEntity.badRequest().body("Invalid noteId UUID format: " + noteId + " newParentUUID format: " + newParentUUID );
        }
    }
}