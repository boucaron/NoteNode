package com.notenode.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;


import com.notenode.backend.dto.NodeWriteRequest;
import com.notenode.backend.dto.RenameRequest;
import com.notenode.backend.exception.RootNodeUndeletableException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.NoteNodeService;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/notenodes")
public class NoteNodeController {

    
    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeController.class);

    @Autowired
    private NoteNodeService noteNodeService;

    /**
     * P5.8 commit 4 (THE FIX ALONE): @Valid on this body, and NodeWriteRequest.name carries @NotBlank
     * @Size(max = 255), so a blank or oversized node name answers 400 instead of being written through. Commit 3 did
     * the entity-to-DTO move and left this path unannotated ON PURPOSE; the annotation is this commit, alone (D18).
     * Earlier revisions of this comment said the annotation was "the NEXT commit" - re-pointed here so no comment lies
     * about the code it describes (G36 / G50). Not evidenced in the browser until the rung's restart at its END.
     */
    @PostMapping
    public NoteNode insertNoteNode(@Valid @RequestBody NodeWriteRequest body) {
        return noteNodeService.insertNoteNode(toNoteNodeEntity(body));
    }

    /**
     * The one place the request shape becomes an entity. active is copied unconditionally to keep the three
     * shipped cases identical (key absent -> true, false -> false, explicit null -> null) - see
     * NodeWriteRequest's header.
     */
    private static NoteNode toNoteNodeEntity(NodeWriteRequest body) {
        NoteNode noteNode = new NoteNode();
        noteNode.setId(body.getId());
        noteNode.setName(body.getName());
        noteNode.setParentId(body.getParentId());
        noteNode.setCreateDate(body.getCreateDate());
        noteNode.setActive(body.getActive());
        return noteNode;
    }

    @GetMapping("/active")
    public List<NoteNode> getActiveNoteNodes() {
        return noteNodeService.getAllActiveNodesSortedByCreateDate();
    }


    /**
     * P5.9 commit C2: both refusals of this path are now THROWN instead of hand-written, exactly as the note-side
     * rename does - the null-result 404 keeps "Node with ID ... not found or could not be updated." and the bad-UUID 400
     * keeps "Invalid UUID format: " plus the value the client sent, and {@code ApiProblemAdvice} answers each as the one
     * RFC-9457 ProblemDetail (detail = that sentence verbatim, instance = the refused path, title = the framework's own
     * reason phrase, no type property written). Both pins are RE-POINTED in NoteNodeControllerTest, neither deleted.
     * The catch ORDER carries the same weight as it does note-side: a refusal this method raises about DATA must not
     * fall into the UUID catch, so the ResponseStatusException is re-raised untouched first.
     */
    @PatchMapping("/{nodeId}/rename")
    public ResponseEntity<?> renameNodeTitle(@PathVariable String nodeId, @Valid @RequestBody RenameRequest body) {
        LOGGER.debug("Renaming node with ID: {} to new title: {}", nodeId, body.getNewTitle());
        try {
            UUID nodeUUID = UUID.fromString(nodeId);
            NoteNode updatedNode = noteNodeService.renameNodeTitle(nodeUUID, body.getNewTitle());

            if (updatedNode == null) {
                // C2: thrown, not returned, same sentence. Whether a null here means "no such row" is the swallow
                // question C5 owns (ruling 5, "several"); this commit folds SHAPE only.
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Node with ID " + nodeId + " not found or could not be updated.");
            }
            return ResponseEntity.ok(updatedNode);

        } catch (ResponseStatusException e) {
            // A refusal this method raised itself is not a UUID failure: re-raised exactly as raised.
            throw e;
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + nodeId, e);
        }
    }


    /**
     * P5.14 (THE PROTECTED ROOT): the LAST active root answers 409 with this method's own String-body shape, because
     * NoteNodeService now throws RootNodeUndeletableException instead of returning false - returning false here would
     * have answered 404 "not found" for a node the database has, which is a lie about data (see the service's header).
     * 409 and not 400: nothing about the request is malformed, the request conflicts with the state of the tree.
     * ~~Every other error shape on this path (404, 400 Invalid UUID format) is unchanged by this method, and P5.9's one
     * ProblemDetail is what folds all of them together.~~
     *
     * **BEHIND THE FACTS at P5.9 commit C2 and MARKED here, not retyped (G40 / G50): the fold is no longer a promise,
     * it is installed code, and the two clauses above are now HALF false in a way this comment must not smooth over -
     * the 400 half moved in C2 to the ProblemDetail shape, and the 404 half of THIS method is LEFT a String body on
     * purpose because it is C5's commit to move (the swallowed false at NoteNodeService.deleteNodeById :101 and :120).
     * What stands as written: 409 and not 400, and the reason the 409 exists at all - a node the database has must not
     * be reported as missing. The 409 itself now rides the advice too: thrown as a ResponseStatusException with
     * e.getMessage() as its reason, the LOGGER.warn kept server-side, the sentence kept verbatim in detail.**
     */
    @DeleteMapping("/{nodeId}")
    public ResponseEntity<?> deleteNodeById(@PathVariable String nodeId) {
        LOGGER.info("Request received to delete node with ID: {}", nodeId);
        try {
            UUID nodeUUID = UUID.fromString(nodeId);
            boolean isDeleted = noteNodeService.deleteNodeById(nodeUUID);

            if (isDeleted) {
                return ResponseEntity.ok("Node with ID " + nodeId + " deleted successfully.");
            } else {
                // LEFT EXACTLY AS IT IS by C2, on purpose and named: this is the lying folder 404 C5 fixes in its own
                // commit (NoteNodeService.deleteNodeById swallowing the false at :101 and :120).
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Node with ID " + nodeId + " not found.");
            }
        } catch (RootNodeUndeletableException e) {
            LOGGER.warn("Deletion refused for the last root: {}", nodeId);
            // C2: the refusal is THROWN now, carrying the service's own sentence as the reason and keeping the cause.
            // The warn stays - it names the node server-side, detail names the reason client-side.
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + nodeId, e);
        }
    }
   
}
