package com.notenode.backend.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.notenode.backend.model.NoteAttachmentLink;
import com.notenode.backend.model.NoteAttachmentLinkKey;

/**
 * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the rows of `public.note_attachment`, read and written by
 * {@link com.notenode.backend.service.NoteAttachmentLinkService} and by nothing else.
 *
 * THE SAME FACT ABOUT EVERY DECLARED QUERY IN THIS BACKEND, repeated here because it decides when a mistake in this
 * file can be seen (`repository/NoteRepository.java` carries the same header): a declared query is PARSED WHEN THE
 * APPLICATION BOOTS, not when a test runs. The suite of the service mocks its repositories and the controller tests
 * stand up the web layer alone, so nothing in `./mvnw -o test` reads the statement below. What reads it is the boot,
 * together with `spring.jpa.hibernate.ddl-auto: validate` checking the mapping against the database. That is why row 7
 * cannot be seen on the running application before `setup/sql/p5_18_attachmentLinksOnNotes.SQL` has been applied AND
 * the backend has been restarted: without the table the boot stops at the mapping, and without the boot the statement
 * is never parsed.
 *
 * WHY THIS FILE HAS ONE STATEMENT AND NOT A SMALL LIBRARY OF CONVENIENT ONES. The link is DERIVED data: the note save
 * is the only thing in this application that changes it, and it changes it by rewriting the whole set of a note's links.
 * A `findByNoteId`, a `existsBy...` or a count would each be a read no caller has - and every unused method here is a
 * method the boot still parses. The reverse read a purge would need ("which files no note links any more") is NOT
 * written here, because there is no purge: your ruling of 2026-10-25 ("nothing is physically removed") and your word
 * on row 7 ("So no purge") leave it unwritten.
 */
@Repository
public interface NoteAttachmentLinkRepository extends JpaRepository<NoteAttachmentLink, NoteAttachmentLinkKey> {

    /**
     * THE FIRST HALF OF THE FULL RE-SYNC: take every link of this note away, so the service can then put back the links
     * the note's text actually carries.
     *
     * WHY A BULK STATEMENT AND NOT `deleteAll(foundRows)`. The sync runs inside the note's own write transaction, right
     * after that write. A bulk DELETE executes against the database immediately; deleting a list of loaded entities
     * queues one DELETE per row behind the flush. Same effect on a data set this size, but the statement says what it
     * does in one line, and its return value is a NUMBER THIS APPLICATION CAN TEST: "how many links did this note have"
     * is the only way to pin "a link the text dropped really went" without a database in the test.
     *
     * `flushAutomatically` and `clearAutomatically` follow the reason every guarded write of `NoteRepository` carries
     * them: this statement runs in a transaction that has just loaded or written the note row, and after a bulk
     * statement the persistence context holds copies of the past. Flushing first makes sure the note write reaches the
     * database before the links of that note are rewritten (the two foreign keys point at the note row), and clearing
     * afterwards stops a later read in the same transaction from answering a link row this statement has already
     * deleted.
     *
     * WHY NO GUARD ON THIS STATEMENT. The guarded writes of P5.7 carry `AND n.revision = :expected` in their WHERE
     * because a note row can be written by two callers at once. A link set has no such race to close: it is written by
     * the one transaction whose note write already passed its guard, and if that write refused, this method is never
     * reached. Adding a counter condition here would be a guard over a row that has no counter - answer 6a, "no".
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM NoteAttachmentLink l WHERE l.noteId = :noteId")
    int deleteAllForNote(@Param("noteId") UUID noteId);
}
