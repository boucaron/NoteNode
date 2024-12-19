package main.java.com.notenode.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

import main.java.com.notenode.backend.model.Note;
import main.java.com.notenode.backend.model.NoteNode;
import main.java.com.notenode.backend.service.NoteNodeService;

@RestController
@RequestMapping("/notenodes")
public class NoteNodeController {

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

   
}
