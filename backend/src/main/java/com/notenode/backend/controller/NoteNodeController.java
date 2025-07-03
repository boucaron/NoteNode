package com.notenode.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.UUID;


import com.notenode.backend.model.NoteNode;
import com.notenode.backend.model.RenameObject;
import com.notenode.backend.service.NoteNodeService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/notenodes")
public class NoteNodeController {

    
    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeController.class);

    @Autowired
    private NoteNodeService noteNodeService;

    @PostMapping
    public NoteNode insertNoteNode(@RequestBody NoteNode noteNode) {
        return noteNodeService.insertNoteNode(noteNode);
    }

    @GetMapping("/active")
    public List<NoteNode> getActiveNoteNodes() {
        return noteNodeService.getAllActiveNodesSortedByCreateDate();
    }


    @PatchMapping("/{nodeId}/rename")
    public ResponseEntity<?> renameNodeTitle(@PathVariable String nodeId, @RequestBody RenameObject body) {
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
