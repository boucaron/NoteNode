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
     *
     * WHAT THIS COMMIT ADDS, AND WHY IT IS THE LAST COMMIT OF THE ROW. Until 2026-11-01 23:1x this read filtered by
     * {@code note_id} and nothing else, while {@code NoteRepository}'s five list reads and six writes had carried an owner
     * since `1950e0f`. The consequence was measured, not argued, on the owner's own logged-in tab
     * (`C:/msys64/tmp/p6_r82_out.txt`, `p6_r84_out.txt`): {@code GET /api/notesHistory/b84e27e5-…} answered
     * **10 saved states of another account's note carrying 175 characters of body text**, while the caller's own note
     * answered 15 copies and 410 chars in a shape identical to the leak. The table agreed with the answer exactly. That is
     * the side door 3.7 Q4 named in the abstract - "an unfiltered history read would let A read every word B ever typed
     * while the note read itself is filtered" - and it was the only ruled half of row 5 left unshut.
     *
     * THE RULING THIS STATEMENT IS WRITTEN FROM, your words of 2026-11-01 ~23:5x following section 14's four asks:
     * **inherit, not carry**. {@code note_history} gets no {@code owner_id} column - it already carries the identifier of
     * the note it describes, and a second owner column would be a second copy of a fact that can drift from the row it is
     * a copy of. What this statement does is borrow the subject's owner at read time, in the WHERE, through the subject
     * table.
     *
     * WHY `EXISTS` AND NOT A JOIN. One sentence, two jobs. It refuses a row whose note belongs to somebody else, and it
     * refuses a row whose note is GONE - the 34 orphan history copies (22 note-side, 12 folder-side) left by
     * {@code note_parent_notenode_id_fkey ON DELETE CASCADE}, a hard delete this application never issued. Under inherit
     * those copies answer nobody, which is the price of the ruling and was named as such when Q4 was taken. A JOIN over a
     * primary key would answer the same rows today; {@code EXISTS} says the dependence out loud and cannot multiply a row
     * if the 1:1 ever stops being true.
     *
     * WHAT TRAVELS UNMOVED: the nine projected columns and their order, the newest-first direction, the `id` tie-break,
     * the count half carrying the same filter as the page half, and what an identifier the database does not know answers
     * - no rows, an empty page, not a failure. {@code NativeReadProjectionTest} keeps the nine columns pinned through the
     * alias it now has to read (`h.`), which {@code projection} already strips.
     *
     * THE NAME IS FAIL-CLOSED HERE TOO, the same way {@code NoteController} states it for the note lists: no credentials
     * means no name, {@code owner_id = } a name nothing matches answers an empty page, and a caller with no name is never
     * answered another account's saved text.
     */
    @Query(value = "SELECT "
            + "    h.id, "
            + "    h.note_id, "
            + "    h.title, "
            + "    h.content, "
            + "    h.parent_notenode_id, "
            + "    h.create_date, "
            + "    h.operation, "
            + "    h.version_id, "
            + "    h.active "
            + "FROM note_history h "
            + "WHERE h.note_id = :note_id "
            + "AND EXISTS (SELECT 1 FROM note n WHERE n.id = h.note_id AND n.owner_id = :caller) "
            + "ORDER BY h.create_date DESC, h.id",
            countQuery = "SELECT count(*) FROM note_history h WHERE h.note_id = :note_id "
            + "AND EXISTS (SELECT 1 FROM note n WHERE n.id = h.note_id AND n.owner_id = :caller)",
            nativeQuery = true)
    Page<NoteHistory> findAllByNoteId(@Param("note_id") UUID noteId, Pageable pageable, @Param("caller") String callerLogin);
}
