package com.notenode.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;


import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;

@Service
public class NoteNodeService {


    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeService.class);


    
    private final NoteNodeRepository noteNodeRepository;

    public NoteNodeService(NoteNodeRepository noteNodeRepository) {
        this.noteNodeRepository = noteNodeRepository;
    }

    
    public NoteNode insertNoteNode(NoteNode noteNode) {
        return noteNodeRepository.save(noteNode);
    }

    public List<NoteNode> getAllActiveNodesSortedByCreateDate() {
        return noteNodeRepository.findAllActiveNodesSortedByCreateDate();
    }


    /**
     * Renames the title of a note.
     *
     * @param nodeId   the ID of the node to rename
     * @param newTitle the new title for the node
     * @return the updated NoteNode object if successful, or null if the note was not found or an error occurred
     */
    @Transactional
    public NoteNode renameNodeTitle(UUID nodeId, String newTitle) {
        try {
            // Fetch the existing note
            Optional<NoteNode> existingNode = noteNodeRepository.findById(nodeId);
            if (existingNode.isEmpty()) {
                LOGGER.warn("Node with ID {} not found. Cannot rename title.", nodeId);
                return null;
            }

            // Update the note title
            int updatedRows = noteNodeRepository.renameNodeTitle(nodeId, newTitle);
            if (updatedRows > 0) {
                LOGGER.debug("Successfully renamed note title for ID {}: {}", nodeId, newTitle);
                return noteNodeRepository.findById(nodeId).orElse(null); // Return the updated Node
            } else {
                LOGGER.warn("Failed to update node title for ID {}. No rows affected.", nodeId);
                return null;
            }
        } catch (Exception e) {
            LOGGER.error("An error occurred while renaming the node title for ID {}: {}", nodeId, e.getMessage());
            return null;
        }
    }


     /**
     * Deletes a node by its ID.
     *
     * @param nodeId the ID of the node to delete
     * @return true if the node was deleted, false if the node was not found
     */
    @Transactional
    public boolean deleteNodeById(UUID nodeId) {
        try {
            Optional<NoteNode> existingNode = noteNodeRepository.findById(nodeId);
            if (existingNode.isEmpty()) {
                LOGGER.warn("Node with ID {} not found. Deletion aborted.", nodeId);
                return false;
            }

            noteNodeRepository.deleteById(nodeId);
            LOGGER.debug("Successfully deleted node with ID {}", nodeId);
            return true;
        } catch (Exception e) {
            LOGGER.error("An error occurred while deleting node with ID {}: {}", nodeId, e.getMessage());
            return false;
        }
    }
    
}