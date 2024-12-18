package main.java.com.notenode.backend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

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
}
