package com.notenode.backend.repository;

import java.util.List;
import java.util.Set;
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
 *
 * WHAT THE MARKED FORM OF 2026-11-11 SUPERSEDES IN THAT PARAGRAPH, said in NEW text and not by rewriting it. The owner's
 * word `T1` (inactive rows of `note_attachment` are ACCEPTED, forever, with no purge opened) and the `active` column of
 * `setup/sql/attachmentActiveFlag.SQL` make a link row something this application MARKS instead of removes, and a marked
 * set cannot be rebuilt by guessing: "insert only the pairs that are new" requires knowing which pairs the note's own row
 * set already holds. So ONE read arrives, `findByNoteId`, and the sentence "a `findByNoteId` ... would be a read no caller
 * has" stopped being true of it on 2026-11-11 -- a caller has it, once per note save, reading the note's OWN rows by the
 * note's own key. WHAT THAT PARAGRAPH STILL HOLDS, and this act does not touch: THE REVERSE READ A PURGE WOULD NEED
 * ("which files no note links any more") IS STILL NOT WRITTEN, because `T1` rules 0 purge and 0 read built for one.
 *
 * WHY TWO MARKING STATEMENTS AND NOT ONE, which is a ruling about the FAMILY and not a detail of this file (the owner's
 * count ruling of 2026-11-11, TWELVE). Taking every link of a note off, and putting back the pairs its text still names,
 * are two facts about two different sets; one statement cannot say both without a sub-select this schema's style does not
 * use. The arithmetic is written where a later hand cannot miss it: the family of `repository/GuardedWriteClearingTest`
 * stood at ELEVEN (`NoteRepository` 6 + `NoteNodeRepository` 4 + this file's 1) and becomes TWELVE -- the one bulk DELETE
 * leaves, two bulk UPDATEs arrive, and the insert stays `saveAll` over a computed remainder, which adds no `@Modifying`
 * statement. The second file that pins that number, `repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest`,
 * pins it AS TEXT and moves in the same act, or the suite goes red for a reason that has nothing to do with tags.
 *
 * WHAT REMAINS UNPROVEN HERE, said rather than promised: every repository in `src/test` is a mock, so no test of this
 * suite can show that Hibernate issues an UPDATE for a pair that already exists instead of an INSERT that the PRIMARY KEY
 * refuses. That needs a real database under test -- DOOR A of docs/DB-SECURITY-PLAN.md section 6, deferred by the owner's
 * word "4 after" behind this workstream. Until it opens, the live net for that fact is the Playwright harness.
 */
@Repository
public interface NoteAttachmentLinkRepository extends JpaRepository<NoteAttachmentLink, NoteAttachmentLinkKey> {

    /**
     * THE READ THE MARKED FORM NEEDS: every link row this note holds, ACTIVE or MARKED. It is not a convenience read --
     * it is how `syncNote` learns which pairs the PRIMARY KEY `(note_id, sha256_signature)` has ALREADY taken, which is
     * the only way a pair the note carried before can be REVIVED instead of inserted a second time and refused by the key.
     *
     * IT IS DELIBERATELY UNFILTERED. Filtering it on `active` here would hide exactly the pairs that exist and are marked,
     * and those are the ones that must not be inserted again. The filtering belongs to the statements that CHANGE the flag,
     * not to the read that reports what is there.
     */
    List<NoteAttachmentLink> findByNoteId(@Param("noteId") UUID noteId);

    /**
     * THE FIRST MARKING STATEMENT, the marked twin of the `deleteAllForNote` it replaces: take this note's links off,
     * all of them, in one statement, and KEEP every row.
     *
     * WHY A BULK STATEMENT AND NOT A LOOP over loaded entities -- the reason the statement it replaces gave at length
     * survives the change of verb: this runs inside the note's own write transaction, right after that write; a bulk
     * UPDATE executes against the database immediately instead of queueing one statement per loaded row, and its return
     * value is a NUMBER THIS APPLICATION CAN TEST. `flushAutomatically` and `clearAutomatically` carry over for the same
     * reason every guarded write of `NoteRepository` carries them: flush so the note write reaches the database before
     * the rows that point at it are marked, clear so a later read in the same transaction cannot answer a copy of the past.
     *
     * WHY NO GUARD ON THIS STATEMENT still holds, quoted rather than re-invented: the guarded writes of P5.7 carry
     * `AND n.revision = :expected` because a note row can be written by two callers at once, while a link set has no such
     * race -- it is written by the one transaction whose note write already passed its guard, and a link row has no
     * counter to guard (answer 6a, "no").
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteAttachmentLink l SET l.active = FALSE WHERE l.noteId = :noteId")
    int deactivateAllForNote(@Param("noteId") UUID noteId);

    /**
     * THE SECOND MARKING STATEMENT: put back the pairs this note's text still names. A pair the note carried before is
     * REVIVED in place -- the same row, the same `created_at` (WHEN THE PAIR WAS FIRST WRITTEN, `p5_18:112-116`), not a new
     * row, because the pair key is already taken and the same pair cannot be written twice.
     *
     * The caller names the set it wants active. The return value is how many rows this statement made active, which is the
     * number the service reports as revived and a test can pin without a database.
     *
     * ORDER MATTERS AND THE SERVICE HOLDS IT: this statement runs AFTER `deactivateAllForNote`, never as a replacement for
     * it. Run alone against a fresh save it marks nothing; run before it, it re-activates what the note has just stopped
     * naming.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteAttachmentLink l SET l.active = TRUE WHERE l.noteId = :noteId"
            + " AND l.sha256Signature IN :names")
    int reactivateNamedForNote(@Param("noteId") UUID noteId, @Param("names") Set<String> names);
}
