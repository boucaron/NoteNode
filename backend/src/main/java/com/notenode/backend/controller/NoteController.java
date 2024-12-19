package main.java.com.notenode.backend.controller;


import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import main.java.com.notenode.backend.model.Note;
import main.java.com.notenode.backend.service.NoteService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
public class NoteController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteController.class);


    @Autowired
    private NoteService noteService;

    @GetMapping("/notes/sorted")
    public List<Note> getSortedNotes() {
        LOGGER.info("getSortedNotes called");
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

        /**
     * Save a new note in the system.
     *
     * @param note the note to be saved
     * @return the saved note
     */
    @PostMapping("/notes")
    public Note createNote(@RequestBody Note note) {
        LOGGER.info("Creating a new note with title: {}", note.getTitle());
        return noteService.saveNote(note);
    }
}