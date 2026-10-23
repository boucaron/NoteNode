package com.notenode.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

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


    @PatchMapping("/{nodeId}/rename")
    public ResponseEntity<?> renameNodeTitle(@PathVariable String nodeId, @Valid @RequestBody RenameRequest body) {
        LOGGER.debug("Renaming node with ID: {} to new title: {}", nodeId, body.getNewTitle());
        try {
            UUID nodeUUID = UUID.fromString(nodeId);
            NoteNode updatedNode = noteNodeService.renameNodeTitle(nodeUUID, body.getNewTitle());

            if (updatedNode == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Node with ID " + nodeId + " not found or could not be updated.");
            }
            return ResponseEntity.ok(updatedNode);

        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            return ResponseEntity.badRequest().body("Invalid UUID format: " + nodeId);
        }
    }


    /**
     * P5.14 (THE PROTECTED ROOT): the LAST active root answers 409 with this method's own String-body shape, because
     * NoteNodeService now throws RootNodeUndeletableException instead of returning false - returning false here would
     * have answered 404 "not found" for a node the database has, which is a lie about data (see the service's header).
     * 409 and not 400: nothing about the request is malformed, the request conflicts with the state of the tree.
     * Every other error shape on this path (404, 400 Invalid UUID format) is unchanged by this method, and P5.9's one
     * ProblemDetail is what folds all of them together.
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
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("Node with ID " + nodeId + " not found.");
            }
        } catch (RootNodeUndeletableException e) {
            LOGGER.warn("Deletion refused for the last root: {}", nodeId);
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            return ResponseEntity.badRequest().body("Invalid UUID format: " + nodeId);
        }
    }
   
}
