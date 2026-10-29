package com.notenode.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.NoteAttachment;

public interface NoteAttachmentRepository extends JpaRepository<NoteAttachment, String> {

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the attachment list is paged, and paging forces an order to
     * be written down. The read that used to sit here - the same filter, no page - named no order at all, so the
     * database was free to answer the rows in whatever sequence its scan produced. Asking for "rows 50 to 99" of a list
     * that has no agreed sequence is how a row ends up on two pages or on neither, so this read states its sequence:
     * the signature that is also the row's identifier, ascending. It is a total order over a primary key, it costs no
     * new index, and it is the same tie-break every other paged read of this application now carries.
     *
     * THE COUNT QUERY, spelled out as it is on every other paged read here: the filter, asked for one number, so the
     * total that travels beside a page is a sentence in this file and not a rewrite of the page above it. It is written
     * as a query and not as a derived `countBy...` method for one reason - the filter is the SAME two words in both
     * statements, and a reader can compare them side by side.
     */
    @Query(value = "SELECT a FROM NoteAttachment a WHERE a.isDeleted = FALSE ORDER BY a.sha256Signature ASC",
            countQuery = "SELECT count(a) FROM NoteAttachment a WHERE a.isDeleted = FALSE")
    Page<NoteAttachment> findAllActive(Pageable pageable);
}
