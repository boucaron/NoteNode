package com.notenode.backend.service;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.exception.TreeHasNoRootException;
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

    
    /**
     * Saves a note.
     *
     * P5.14 commit 2 (THE NOTE HALF OF THE PROTECTED ROOT, logs/p5_f112_answer_d30_ruling.txt, the user's own ruling
     * "we force always to have a least a root" ... "Ok let's do this then right now"). A note whose body carried no
     * parent is FILED ON THE TREE'S ROOT instead of being written with a NULL parent. That is the whole candidate:
     * D-30 was found because a live note with parent_notenode_id NULL could not be listed by any request the shipped
     * app makes - GET /notes/parent/{uuid} takes a uuid, so a NULL parent is unreachable - and the fix that does not
     * rot is the one that makes the unreachable row impossible to create.
     *
     * WHY HERE AND NOT IN THE CONTROLLER: this is the one method every note write goes through (the editor save and
     * the new-note dialog both land here), so the rule is written once. The request shape is NOT changed by it - a
     * body with no parent key is still accepted with 200, which is what NoteControllerTest pins - so nothing the SPA
     * sends today starts failing.
     *
     * WHICH ROOT, spelled so it is not a guess: the ACTIVE root with the EARLIEST create_date
     * (NoteNodeRepository.findActiveRootsByCreateDate). Deterministic when several roots exist, and data-driven like
     * the node guard - when P5.1 adds owner_id, "the owner's oldest root" is the same query with one more predicate.
     *
     * THE ONE CASE THIS CANNOT FILE: a tree with NO active root. It is the state the delete guard at commit 1 exists
     * to prevent, it is not reachable through the shipped endpoints today, and it is answered as a refusal rather
     * than a silent orphan - writing parent NULL again is exactly the defect this rung closes.
     *
     * WHAT THIS METHOD STILL DOES NOT DO, recorded rather than assumed: it does not check that a parent the caller
     * DID name exists. A body carrying parentNotenodeId of a node that is not in the database still writes a dangling
     * row (measured today: ZERO dangling notes and ZERO dangling nodes, logs/p5_f123_data_before_notes.tsv and
     * logs/p5_f122_data_before_nodes.tsv). Closing that is a second behaviour and its own commit, not a passenger on
     * this one (D18).
     *
     * @param toSave the note to save
     * @return the saved note, its parent filled if the body did not carry one
     * @throws TreeHasNoRootException if a parentless note cannot be filed because no active root exists
     */
    @Transactional
    public Note saveNote(Note toSave) {
        if (toSave.getParentNotenodeId() == null) {
            List<NoteNode> roots = noteNodeRepository.findActiveRootsByCreateDate();
            if (roots.isEmpty()) {
                LOGGER.warn("Note has no parent and the tree has no active root. Refusing to write an orphan.");
                throw new TreeHasNoRootException(
                        "No active root node exists to file this note under, so it cannot be created.");
            }
            NoteNode root = roots.get(0);
            LOGGER.debug("Note has no parent: filing it on root node {}", root.getId());
            toSave.setParentNotenodeId(root.getId());
        }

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
