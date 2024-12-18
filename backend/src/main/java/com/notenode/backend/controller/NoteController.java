package main.java.com.notenode.backend.controller;


import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import main.java.com.notenode.backend.model.Note;
import main.java.com.notenode.backend.service.NoteService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
public class NoteController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteController.class);


    @Autowired
    private NoteService noteService;

    @GetMapping("/notes/sorted")
    public List<Note> getSortedNotes() {
        LOGGER.info("getSortedNotes called");
        return noteService.getAllNotesSortedByParent();
    }
}