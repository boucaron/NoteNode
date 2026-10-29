package com.notenode.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;
import java.util.UUID;


import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.exception.ParentFolderMissingException;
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

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): a PAGE of the reachable folders, newest first, with the total
     * beside them. The page is what the repository's walk produces - this class adds no filter and no ordering, as before.
     *
     * THE ONE CONSUMER THAT ASKS FOR EVERY PAGE, named here because it is the reason this address is paged in the shape
     * it is: the sidebar tree builds a parent-and-child structure, and it can only do that from every reachable folder at
     * once. The browser therefore walks this address page by page until a page tells it there is no next one. That is a
     * property of the tree, not of this read: the read still answers one page at a time, and a caller that wants the whole
     * tree asks for it in pages of the cap.
     */
    public Page<NoteNode> getAllActiveNodesSortedByCreateDate(Pageable pageable) {
        return noteNodeRepository.findAllActiveNodesSortedByCreateDate(pageable);
    }

    /**
     * NEW 2026-10-26, THE TRASH LIST OF FOLDERS (docs/P5-PLAN.md item 21, ruling (c)1): the folders the marking delete
     * took out of the tree, newest first. One repository read, no filter added here.
     *
     * WHY IT NEEDS NO SUBTREE WORK: marking a folder inactive is what takes everything under it out of the sidebar -
     * the recursive walk reaches a child only through an active parent - while the rows underneath keep their own flags
     * and stay where they are. So this list names the marked folders only, and it does not try to list what each one
     * hides.
     */
    public Page<NoteNode> getInactiveNodesSortedByCreateDate(Pageable pageable) {
        return noteNodeRepository.findInactiveNodesSortedByCreateDate(pageable);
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
     * Deletes a node by its ID - and since 2026-10-25 "delete" means MARK, not REMOVE.
     *
     * THE RULING THIS CARRIES (the owner's, 2026-10-25): deleting marks the folder inactive. The row keeps its
     * identifier, its name and its parent, and only the active flag changes. That matters twice. First, the cascades
     * stop firing: note.parent_notenode_id and notenode.parent_id both carry ON DELETE CASCADE, a cascade travels
     * only on a real delete, so marking a folder no longer destroys its notes and its whole subtree. Second, the
     * hidden subtree is not lost, only hidden: the folder walk and the note list keep active rows only, so everything
     * under a marked folder drops out of the browser together and comes back together when the folder is marked
     * active again - which is why a folder restore has no subtree work to do.
     *
     * ONE HONEST CONSEQUENCE, stated rather than discovered later: the history row this write leaves behind says
     * UPDATE, not DELETE, because the six history triggers follow what happens to the row and what happens now is an
     * update of the flag. Nothing is lost from the record, but the history no longer carries a word that says "this
     * one was deleted".
     *
     * P5.14 (THE PROTECTED ROOT, logs/p5_f112_answer_d30_ruling.txt): a root - a node whose parent is NULL and whose
     * active is TRUE - cannot be deleted while it is the LAST active root left. That is the whole point of the ruling:
     * every note hangs somewhere under a root, so a dataset with no root is a dataset whose notes cannot be listed at
     * all, and a hard delete here is not gentle - note.parent_notenode_id carries ON DELETE CASCADE
     * (setup/sql/createSchema.SQL:524) and notenode.parent_id cascades too (:542), so deleting a node used to take its
     * notes and its whole subtree with it whatever the active flag said. Changing those cascades was P5.3's decision
     * (trash + restore), and P5.3's ruling is what this commit now carries: nothing here hard-deletes any more, so
     * the cascades have nothing to travel on. What this rung does AND KEEPS from P5.14 is making the top of the tree
     * undeletable: the guard below still counts ACTIVE roots, and a marked root is not an active root, so the rule
     * reads exactly as it did.
     *
     * The rule protects the LAST root, not every root: if a second active root exists, this one is deletable, so a
     * mistaken top-level node is not permanently stuck. Non-root nodes are untouched by this commit.
     *
     * @param nodeId the ID of the node to delete
     * @return true if the node was marked inactive, false ONLY when the row is absent
     * @throws RootNodeUndeletableException if the node is the last active root (NOT a false return: false already
     *         means "no such node" and the controller answers 404 with it - a refusal must not be dressed as absence)
     * @throws StorageFailureException if the row was there and the storage could not mark it (NEW at P5.9 commit C5,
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

            NoteNode marked = existingNode.get();
            if (marked.getParentId() == null && noteNodeRepository.countActiveRoots() <= 1) {
                LOGGER.warn("Node with ID {} is the last active root of the tree. Deletion refused.", nodeId);
                throw new RootNodeUndeletableException(
                        "Node with ID " + nodeId + " is the last root of the tree and cannot be deleted.");
            }

            marked.setActive(Boolean.FALSE);
            noteNodeRepository.save(marked);
            LOGGER.debug("Node with ID {} marked inactive.", nodeId);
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

    /**
     * Brings a marked folder back: the other half of the ruling that deleting marks instead of removing.
     *
     * WHAT IT DOES to a folder the database has and that is marked inactive: it sets the active flag back to true and
     * writes that one update. Nothing else is touched - the name, the parent and the identifier were never changed by
     * the delete, so there is nothing to put back - and everything under this folder becomes reachable again with it,
     * because the tree walk reaches a child only through an active parent.
     *
     * THE THREE OTHER ANSWERS, same meanings as the note side:
     *  - a folder that is not in the database at all answers null, which the controller answers with its existing
     *    honest 404. This method does not insert and does not name an identifier the database does not have.
     *  - a folder already active answers {@link RestoreOutcome#alreadyActive(Object)} - the folder itself, unchanged,
     *    with nothing written - and the controller turns that into 204 with no body (ask 8 answer (c1), 2026-10-27,
     *    the folder twin of the note side's re-shaped answer).
     *  - a marked folder whose own parent folder is absent or still marked inactive is refused with
     *    {@link ParentFolderMissingException}: bringing a child back into a hidden folder would hide it again, so the
     *    parent comes back first and the refusal names it. A folder with no parent is a root, and a root has nothing
     *    above it to wait for.
     *
     * THE LAST-ROOT GUARD IS NOT HERE, and that is deliberate: the guard protects the tree from losing its top, and a
     * restore can only ever ADD an active root, never take one away.
     *
     * @param nodeId the ID of the folder to bring back
     * @return {@link RestoreOutcome#restored(Object)} for a folder this call marked active,
     *         {@link RestoreOutcome#alreadyActive(Object)} for one that was already active and was written nothing, or
     *         null when no such row exists
     * @throws ParentFolderMissingException if the folder above it is absent or still marked inactive
     * @throws StorageFailureException if the row was there and the storage could not write the mark back
     */
    @Transactional
    public RestoreOutcome<NoteNode> restoreNodeById(UUID nodeId) {
        try {
            Optional<NoteNode> existingNode = noteNodeRepository.findById(nodeId);
            if (existingNode.isEmpty()) {
                LOGGER.warn("Node with ID {} not found. Restore aborted.", nodeId);
                return null;
            }

            NoteNode toRestore = existingNode.get();
            if (Boolean.TRUE.equals(toRestore.getActive())) {
                LOGGER.debug("Node with ID {} is already active. Nothing written.", nodeId);
                return RestoreOutcome.alreadyActive(toRestore);
            }

            UUID parentId = toRestore.getParentId();
            if (parentId != null) {
                Optional<NoteNode> parent = noteNodeRepository.findById(parentId);
                if (parent.isEmpty() || !Boolean.TRUE.equals(parent.get().getActive())) {
                    LOGGER.warn("Restore refused for node {}: the folder {} it hung under is absent or still inactive.",
                            nodeId, parentId);
                    // ASK 7 ANSWER (b), 2026-10-27: the folder side of the same re-worded sentence (see NoteService
                    // .restoreNoteById for the ruling and the proof behind it).
                    // ASK 21 (2026-10-28, your word "reword it"): the instruction came out. "Restore the folder with
                    // ID ... before restoring this one" is a command no caller of this application can carry out when
                    // the parent is gone rather than merely marked - it is not in the tree, so nothing can select it,
                    // and no address of this application brings back a row that does not exist.
                    throw new ParentFolderMissingException("This folder cannot be restored: the folder it hung under"
                            + " is deleted or missing (folder ID " + parentId + ").");
                }
            }

            toRestore.setActive(Boolean.TRUE);
            NoteNode restored = noteNodeRepository.save(toRestore);
            LOGGER.debug("Node with ID {} marked active again.", nodeId);
            return RestoreOutcome.restored(restored);
        } catch (ParentFolderMissingException | StorageFailureException e) {
            // A refusal about the state of the tree is the answer, not an error, and must not fall into the catch
            // underneath and be re-described as a storage failure. Same rule as the root refusal on the delete side.
            throw e;
        } catch (Exception e) {
            LOGGER.error("An error occurred while restoring node with ID {}: {}", nodeId, e.getMessage());
            throw new StorageFailureException("An error occurred while restoring node with ID " + nodeId
                    + ": " + e.getMessage(), e);
        }
    }
    
}