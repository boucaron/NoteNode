package com.notenode.backend.service;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;
import com.notenode.backend.repository.NoteRepository;

@Service
public class NoteService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteService.class);


    private final NoteRepository noteRepository;
    private final NoteNodeRepository noteNodeRepository;

    public NoteService(NoteRepository noteRepository,
        NoteNodeRepository noteNodeRepository
    ) {
        this.noteRepository = noteRepository;
        this.noteNodeRepository = noteNodeRepository;
    }

    public List<Note> getAllNotesSortedByParent() {
        // You can use either of the methods defined in the repository
        return noteRepository.findAllSortedByParentNotenodeId(); // Or use findAllByOrderByParentNotenodeIdAsc()
    }

    public List<Note> getAllNotesFromParent(UUID parentNoteNode) {
        return noteRepository.findAllByParentNoteNodeId(parentNoteNode);
    }   

    public List<Note> searchNotes(String query) {
        return noteRepository.searchNote(query);
    }

    
    @Transactional
    public Note saveNote(Note toSave) {
        return noteRepository.save(toSave);
    }

    /**
     * Renames the title of a note.
     *
     * @param noteId   the ID of the note to rename
     * @param newTitle the new title for the note
     * @return the updated Note object if successful, or null if the note was not found or an error occurred
     */
    @Transactional
    public Note renameNoteTitle(UUID noteId, String newTitle) {
        try {
            // Fetch the existing note
            Optional<Note> existingNote = noteRepository.findById(noteId);
            if (existingNote.isEmpty()) {
                LOGGER.warn("Note with ID {} not found. Cannot rename title.", noteId);
                return null;
            }

            // Update the note title
            int updatedRows = noteRepository.renameNoteTitle(noteId, newTitle);
            if (updatedRows > 0) {
                LOGGER.debug("Successfully renamed note title for ID {}: {}", noteId, newTitle);
                return noteRepository.findById(noteId).orElse(null); // Return the updated Note
            } else {
                LOGGER.warn("Failed to update note title for ID {}. No rows affected.", noteId);
                return null;
            }
        } catch (Exception e) {
            LOGGER.error("An error occurred while renaming the note title for ID {}: {}", noteId, e.getMessage());
            return null;
        }
    }


     /**
     * Deletes a note by its ID.
     *
     * @param noteId the ID of the note to delete
     * @return true if the note was deleted, false if the note was not found
     */
    @Transactional
    public boolean deleteNoteById(UUID noteId) {
        try {
            Optional<Note> existingNote = noteRepository.findById(noteId);
            if (existingNote.isEmpty()) {
                LOGGER.warn("Note with ID {} not found. Deletion aborted.", noteId);
                return false;
            }

            noteRepository.deleteById(noteId);
            LOGGER.debug("Successfully deleted note with ID {}", noteId);
            return true;
        } catch (Exception e) {
            LOGGER.error("An error occurred while deleting note with ID {}: {}", noteId, e.getMessage());
            return false;
        }
    }

    /**
     * 
     * @param noteUUID the ID of the note to be moved
     * @param newParentUUID the ID of the notenode where the note is moved
     * @return updated Node or null in case of failure
     */
    @Transactional
    public Note moveNote(UUID noteUUID, UUID newParentUUID ) {

        Objects.requireNonNull(noteUUID);
        Objects.requireNonNull(newParentUUID);

        Optional<Note> existingNote = noteRepository.findById(noteUUID);
        if (existingNote.isEmpty()) {
            LOGGER.warn("Note with ID {} not found. Cannot move it.", noteUUID);
            return null;
        }
        Optional<NoteNode> newParent = noteNodeRepository.findById(newParentUUID);
        if (newParent.isEmpty()) {
            LOGGER.warn("Node with ID {} not found. Cannot move it.", newParentUUID);
            return null;
        } 

        Note toUpdate = existingNote.get();
        NoteNode newP = newParent.get();

        toUpdate.setParentNotenodeId(newP.getId());
        Note updated = this.noteRepository.saveAndFlush(toUpdate);
        LOGGER.debug("Successfully moved note with ID {} to Node with ID = {}", noteUUID, newParentUUID);
        return updated;
    }


    
}
