package com.notenode.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.UUID;


import com.notenode.backend.dto.NodeWriteRequest;
import com.notenode.backend.dto.RenameRequest;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.NoteNodeService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/notenodes")
public class NoteNodeController {

    
    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeController.class);

    @Autowired
    private NoteNodeService noteNodeService;

    /**
     * P5.8 commit 3 (the refactor alone): the body binds to NodeWriteRequest, NOT to the NoteNode entity (the
     * user's answer to this rung's ask item 2 is B, entities untouched). The entity the service receives is built
     * field by field below so the values reaching it are the ones binding into the entity used to produce. No
     * validation annotation on this path yet - that is the NEXT commit, alone (D18).
     */
    @PostMapping
    public NoteNode insertNoteNode(@RequestBody NodeWriteRequest body) {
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
    public ResponseEntity<?> renameNodeTitle(@PathVariable String nodeId, @RequestBody RenameRequest body) {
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
        } catch (IllegalArgumentException e) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            return ResponseEntity.badRequest().body("Invalid UUID format: " + nodeId);
        }
    }
   
}
