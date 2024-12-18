package main.java.com.notenode.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import main.java.com.notenode.backend.model.NoteNode;
import main.java.com.notenode.backend.service.NoteNodeService;

@RestController
public class NoteNodeController {

    @Autowired
    private NoteNodeService noteNodeService;

    @GetMapping("/notenodes/active")
    public List<NoteNode> getActiveNoteNodes() {
        return noteNodeService.getAllActiveNodesSortedByCreateDate();
    }
}
