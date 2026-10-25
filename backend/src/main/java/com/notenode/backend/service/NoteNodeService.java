package com.notenode.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;


import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.exception.RootNodeUndeletableException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnknownIdentifierException;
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
        // The same rule the note write carries, spelled once per side. A body naming no identifier is an insert and the
        // write path supplies the identifier. A body naming an identifier this database already has is an update of that
        // row. A body naming an identifier the database does not have is neither, and asking first is what turns the
        // framework's own stale-state failure - which nothing here maps, so it used to answer 500 - into a refusal that
        // says what it means, before anything is written.
        if (noteNode.getId() != null && !noteNodeRepository.existsById(noteNode.getId())) {
            LOGGER.warn("Refusing to create a folder: the body names identifier {} and no folder with that identifier exists.",
                    noteNode.getId());
            throw new UnknownIdentifierException(
                    "A create must not name an identifier the database does not have: no folder with ID " + noteNode.getId());
        }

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
     * P5.14 (THE PROTECTED ROOT, logs/p5_f112_answer_d30_ruling.txt): a root - a node whose parent is NULL and whose
     * active is TRUE - cannot be deleted while it is the LAST active root left. That is the whole point of the ruling:
     * every note hangs somewhere under a root, so a dataset with no root is a dataset whose notes cannot be listed at
     * all, and a hard delete here is not gentle - note.parent_notenode_id carries ON DELETE CASCADE
     * (setup/sql/createSchema.SQL:524) and notenode.parent_id cascades too (:542), so deleting a node today takes its
     * notes and its whole subtree with it whatever the active flag said. Changing those cascades is P5.3's decision
     * (trash + restore), not this rung's; what this rung does is make the top of the tree undeletable.
     *
     * The rule protects the LAST root, not every root: if a second active root exists, this one is deletable, so a
     * mistaken top-level node is not permanently stuck. Non-root nodes are untouched by this commit.
     *
     * @param nodeId the ID of the node to delete
     * @return true if the node was deleted, false ONLY when the row is absent
     * @throws RootNodeUndeletableException if the node is the last active root (NOT a false return: false already
     *         means "no such node" and the controller answers 404 with it - a refusal must not be dressed as absence)
     * @throws StorageFailureException if the row was there and the storage could not delete it (NEW at P5.9 commit C5,
     *         the node half of the same fix C4 made note-side: the catch below used to answer a failure with false, which
     *         reached NoteNodeController as a 404 "Node with ID ... not found." about a node the database HAD - the second
     *         of the three lying 404s named in logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt item 3)
     */
    @Transactional
    public boolean deleteNodeById(UUID nodeId) {
        try {
            Optional<NoteNode> existingNode = noteNodeRepository.findById(nodeId);
            if (existingNode.isEmpty()) {
                LOGGER.warn("Node with ID {} not found. Deletion aborted.", nodeId);
                return false;
            }

            NoteNode node = existingNode.get();
            if (node.getParentId() == null && noteNodeRepository.countActiveRoots() <= 1) {
                LOGGER.warn("Node with ID {} is the last active root of the tree. Deletion refused.", nodeId);
                throw new RootNodeUndeletableException(
                        "Node with ID " + nodeId + " is the last root of the tree and cannot be deleted.");
            }

            noteNodeRepository.deleteById(nodeId);
            LOGGER.debug("Successfully deleted node with ID {}", nodeId);
            return true;
        } catch (RootNodeUndeletableException e) {
            // Deliberately re-thrown, not swallowed: the catch below answers "something went wrong" with false, which
            // would reach the controller as a 404 for a node that exists. The refusal is the answer, not an error.
            throw e;
        } catch (StorageFailureException e) {
            // C5, same rule as C4: a failure this method raised itself must not be described a second time by the catch
            // underneath it.
            throw e;
        } catch (Exception e) {
            LOGGER.error("An error occurred while deleting node with ID {}: {}", nodeId, e.getMessage());
            // C5: the sentence this method has always written to the server log is now ALSO the client's, carried by
            // ApiProblemAdvice as the one ProblemDetail at 500. WHO is told changes, WHAT is said does not.
            throw new StorageFailureException("An error occurred while deleting node with ID " + nodeId
                    + ": " + e.getMessage(), e);
        }
    }
    
}