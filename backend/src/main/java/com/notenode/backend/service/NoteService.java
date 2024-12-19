package main.java.com.notenode.backend.service;

import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import main.java.com.notenode.backend.model.Note;
import main.java.com.notenode.backend.repository.NoteRepository;

@Service
public class NoteService {

    @Autowired
    private NoteRepository noteRepository;

    public List<Note> getAllNotesSortedByParent() {
        // You can use either of the methods defined in the repository
        return noteRepository.findAllSortedByParentNotenodeId(); // Or use findAllByOrderByParentNotenodeIdAsc()
    }

    public List<Note> getAllNotesFromParent(UUID parentNoteNode) {
        return noteRepository.findAllByParentNoteNodeId(parentNoteNode);
    }   

    
    @Transactional
    public Note saveNote(Note toSave) {
        return noteRepository.save(toSave);
    }
    
}
