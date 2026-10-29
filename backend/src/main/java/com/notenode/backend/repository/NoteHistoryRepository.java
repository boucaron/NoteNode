package com.notenode.backend.repository;


import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;



import com.notenode.backend.model.NoteHistory;

@Repository
public interface NoteHistoryRepository extends JpaRepository<NoteHistory, UUID> {

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): this read is a PAGE of a note's saved states, newest first,
     * with the number of saved states carried beside the page instead of in front of it. Three things travel with that,
     * and each is written here rather than left to the framework.
     *
     * 1. THE COUNT QUERY, spelled out. A paged read needs two statements: the rows of one page, and how many rows exist
     * behind it. The count below repeats the same filter and asks it for one number, so "how many saved states does this
     * note have" is a sentence in this file and not a rewrite of the row query above it.
     *
     * 2. THE SECOND ORDER BY KEY, `id`. The order used to be `create_date DESC` alone. History rows written by the six
     * database triggers can share one timestamp - one statement writes more than one row, in the same instant - and an
     * order that is not total then allows the same row to answer on page 0 and on page 1, or on neither. The row
     * identifier closes that, which is the tie-break the folder-history twin already carried and named arbitrary.
     *
     * 3. THE TRAILING SEMICOLON IS GONE. The statement used to end in `;`. A paged read has `limit` and `offset` added to
     * the END of the statement it pages, and a semicolon in front of them is a statement the database cannot parse. The
     * line breaks in the string were retyped at the same time for the same reason: they used to carry Windows line
     * endings inside the SQL text, which is noise a reader has no use for.
     *
     * WHAT DID NOT CHANGE: the columns named, the filter (`note_id = :note_id`), the direction (newest first), and what
     * an identifier the database does not know answers - no rows, which is an empty page and not a failure.
     */
    @Query(value = "SELECT "
            + "    id, "
            + "    note_id, "
            + "    title, "
            + "    content, "
            + "    parent_notenode_id, "
            + "    create_date, "
            + "    operation, "
            + "    version_id, "
            + "    active "
            + "FROM note_history "
            + "WHERE note_id = :note_id "
            + "ORDER BY create_date DESC, id",
            countQuery = "SELECT count(*) FROM note_history WHERE note_id = :note_id",
            nativeQuery = true)
    Page<NoteHistory> findAllByNoteId(@Param("note_id") UUID noteId, Pageable pageable);
}
