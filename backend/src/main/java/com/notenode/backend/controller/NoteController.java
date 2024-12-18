package main.java.com.notenode.backend.controller;


import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import main.java.com.notenode.backend.model.Note;
import main.java.com.notenode.backend.service.NoteService;


@RestController
public class NoteController {

    @Autowired
    private NoteService noteService;

    @GetMapping("/notes/sorted")
    public List<Note> getSortedNotes() {
        return noteService.getAllNotesSortedByParent();
    }
}