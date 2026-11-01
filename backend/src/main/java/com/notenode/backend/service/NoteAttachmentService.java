package com.notenode.backend.service;

import jakarta.transaction.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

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

    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the same page, asked for ONE note. This class hands it
     * through unchanged for the reason {@link #findAllActive} already gives - the order, the filter and the count belong
     * to the query in `NoteAttachmentRepository.findAllActiveForNote`, and a service method that re-filters a page it
     * just received is a second place the same rule lives.
     */
    public Page<NoteAttachment> findAllActiveForNote(UUID noteId, Pageable pageable) {
        return repository.findAllActiveForNote(noteId, pageable);
    }

    
    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): of the hashes one note's text names, WHICH ONES this
     * database has a row for. ONE read for the whole set - `findAllById` over the collection - rather than one
     * `findById` per link, because a note that carries ten pictures should cost this application one read, not ten.
     *
     * NO FILTER ON `is_deleted`, and that is a decision rather than an omission: a link to a file that is marked
     * deleted is still a link to a file this database has. The pair is what a restore of that file needs in order to
     * show up in that note's list again; dropping it at mark time would lose a fact no ruling authorises losing.
     * The list reads filter deleted files (`findAllActive` and `findAllActiveForNote` both do); the pairing does not.
     *
     * THE EMPTY-CASE GUARD is not cosmetics. `JpaRepository.findAllById` over an empty collection asks the database
     * for rows whose identifier is in an empty set, which is the kind of statement a driver is entitled to refuse.
     * A note with no attachment link in its text is the ordinary case in this application, so the ordinary case is
     * answered here without ever reaching a query.
     */
    public Set<String> findExistingSignatures(Collection<String> sha256Signatures) {
        if (sha256Signatures == null || sha256Signatures.isEmpty()) {
            return Set.of();
        }

        Set<String> found = new LinkedHashSet<>();
        for (NoteAttachment attachment : repository.findAllById(sha256Signatures)) {
            found.add(attachment.getSha256Signature());
        }

        return found;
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

    // Hard delete - are you sure ? Still uncalled: the ruling of 2026-10-25 ("nothing is physically removed") and
    // your word on row 7 of 2026-10-30 ("So no purge") leave no path in this application that removes a file row, and
    // row 7 added no purge and no scheduled job.
    @Transactional
    public void deleteById(String sha256Signature) {
        repository.deleteById(sha256Signature);
    }

}
