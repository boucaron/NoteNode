package com.notenode.backend.service;

import jakarta.transaction.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

import com.notenode.backend.repository.NoteAttachmentRepository;
import com.notenode.backend.model.NoteAttachment;

@Service
public class NoteAttachmentService {

    private final NoteAttachmentRepository repository;

    public NoteAttachmentService(NoteAttachmentRepository repository) {
        this.repository = repository;
    }


    // Create or update (needs transaction)
    @Transactional
    public NoteAttachment save(NoteAttachment attachment) {
        return repository.save(attachment);
    }

   
    public Optional<NoteAttachment> findById(String sha256Signature) {
        return repository.findById(sha256Signature);
    }

  
    public List<NoteAttachment> findAll() {
        return repository.findAll();
    }
    
     // New method: get only active (not deleted) attachments, ONE PAGE OF THEM (P5.10, 2026-10-29). The order and the
     // count belong to the query in NoteAttachmentRepository.findAllActive; this class hands the page through unchanged.
    public Page<NoteAttachment> findAllActive(Pageable pageable) {
        return repository.findAllActive(pageable);
    }

    
    @Transactional
    public boolean softDelete(String sha256Signature) {
        return repository.findById(sha256Signature).map(attachment -> {
            attachment.setIsDeleted(true);
            repository.save(attachment);
            return true;
        }).orElse(false);
    }

    @Transactional
    public boolean restore(String sha256Signature) {
        return repository.findById(sha256Signature).map(attachment -> {
            attachment.setIsDeleted(false);
            repository.save(attachment);
            return true;
        }).orElse(false);
    }

    // Hard delete - are you sure ?
    @Transactional
    public void deleteById(String sha256Signature) {
        repository.deleteById(sha256Signature);
    }

}
