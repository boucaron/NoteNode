package com.notenode.backend.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): the SAME LIST, asked for ONE NOTE - the
     * `noteId` filter `GET /attachments/list` grew, and the reason no new address arrived. Your words: "No change, i
     * would say we will had a filter for the attachments used in the given note, and the user can search all his
     * attachments too."
     *
     * WHY THIS ONE IS A NATIVE STATEMENT AND ITS NEIGHBOUR IS NOT. The pair table joins two entity types that have no
     * mapped association between them - `NoteAttachment` is keyed by a file hash, `NoteAttachmentLink` by a note
     * identifier and that same hash - and a JPQL join across an unmapped pair is a thing this file refuses to be unsure
     * about. A `WHERE ... IN (SELECT ... FROM NoteAttachmentLink ...)` over a subquery needs no association and means
     * exactly one thing: the file rows whose signature is paired with this note. And a native statement can be READ
     * AGAINST THE LIVE DATABASE as plain SQL, which a JPQL statement cannot: this text was run through
     * `C:/msys64/tmp/p24_psql.sh` on 2026-10-30 (read-only, a WITH clause standing in for the table that
     * `p5_18_attachmentLinksOnNotes.SQL` creates, so the read wrote nothing) and answered the rows the pairing says it
     * should answer. JPQL would have had to wait for a boot to be believed.
     *
     * WHY `CAST(:noteId AS uuid)`. In a native statement the parameter's type is whatever the driver sends, and this
     * application's role has read the note identifier as a `uuid` column through JPQL until now - never through raw
     * SQL. Casting the PARAMETER and not the column makes the comparison `uuid = uuid` whatever the driver decides to
     * send, and it leaves the index on `note_attachment.note_id` (the primary key's leading column) usable, because
     * nothing was cast on the column side.
     *
     * THE ORDER AND THE COUNT, both spelled the way {@link #findAllActive} spells them and for the same reasons: a
     * paged read has to name a total order, the signature is that order, and the total is a sentence of its own over
     * the same filter rather than a rewrite of the page. A reader comparing the two statements should find the note
     * filter as the ONLY difference between them.
     *
     * WHAT A MARKED NOTE STILL GETS (your answer 3 (a): "the link is still available because it can be reused in other
     * notes"): there is NO note-active filter here, deliberately. A marked note keeps its link rows, it opens read-only
     * in the browser, and its pictures have to keep rendering - a filter on `n.active` would answer an empty list for
     * exactly the note whose attachments a restore is about to need. The file's own `is_deleted` filter stays, because
     * that is what the unfiltered list filters on too.
     */
    @Query(value = "SELECT a.* FROM public.notenode_attachments a "
            + "WHERE a.is_deleted = FALSE "
            + "AND a.sha256_signature IN (SELECT l.sha256_signature FROM public.note_attachment l "
            + "WHERE l.note_id = CAST(:noteId AS uuid)) "
            + "ORDER BY a.sha256_signature ASC",
            countQuery = "SELECT count(*) FROM public.notenode_attachments a "
            + "WHERE a.is_deleted = FALSE "
            + "AND a.sha256_signature IN (SELECT l.sha256_signature FROM public.note_attachment l "
            + "WHERE l.note_id = CAST(:noteId AS uuid))",
            nativeQuery = true)
    Page<NoteAttachment> findAllActiveForNote(@Param("noteId") UUID noteId, Pageable pageable);
}
