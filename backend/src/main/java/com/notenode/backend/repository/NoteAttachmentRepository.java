package com.notenode.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.notenode.backend.model.NoteAttachment;
import java.util.List;

public interface NoteAttachmentRepository extends JpaRepository<NoteAttachment, String> {
    
    List<NoteAttachment> findByIsDeletedFalse();
}
