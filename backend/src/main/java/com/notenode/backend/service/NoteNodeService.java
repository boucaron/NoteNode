package main.java.com.notenode.backend.service;


import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

import main.java.com.notenode.backend.model.NoteNode;
import main.java.com.notenode.backend.repository.NoteNodeRepository;

@Service
public class NoteNodeService {

    @Autowired
    private NoteNodeRepository noteNodeRepository;

    
    public NoteNode insertNoteNode(NoteNode noteNode) {
        return noteNodeRepository.save(noteNode);
    }

    public List<NoteNode> getAllActiveNodesSortedByCreateDate() {
        return noteNodeRepository.findAllActiveNodesSortedByCreateDate();
    }
    
}