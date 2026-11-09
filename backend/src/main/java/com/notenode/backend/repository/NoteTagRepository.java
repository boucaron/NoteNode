package com.notenode.backend.repository;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteTag;
import com.notenode.backend.model.NoteTagKey;

/**
 * P8 line 899 stage 1 (2026-11-09): the rows of {@code public.note_tag}, and the one read this application was built
 * to add - EVERY NOTE OF ONE ACCOUNT THAT CARRIES ONE TAG, WHEREVER IT SITS IN THE TREE.
 *
 * WHY THIS TABLE NEEDS A REPOSITORY OF ITS OWN. {@code model/NoteTag} is mapped with {@code @IdClass} over a pair, and
 * a pair-keyed entity is reached by its key object ({@code findById(new NoteTagKey(...))}, {@code
 * deleteById(new NoteTagKey(...))}); it has no single identifier to hand to an inherited method. {@code TagRepository}
 * reads tags and cannot read which notes carry one. This file is the link side, and it is the only writer of the link
 * table in this application besides the delete a removal makes.
 *
 * THE SAME FACT ABOUT EVERY DECLARED QUERY IN THIS BACKEND, because it decides when a mistake here can be seen: a
 * declared query is PARSED WHEN THE APPLICATION BOOTS and not when a test runs (0 {@code @SpringBootTest}, 0 {@code
 * @DataJpaTest}, 0 {@code jdbc:} in {@code backend/src/test}, re-measured 2026-11-09). What this file's statements
 * cannot be proved by, offline, is their own grammar and the columns behind them - the boot and the applied tables are
 * the reading that answers that, and both are the owner's hands. What CAN be read offline is what each statement says,
 * and {@code repository/TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest} reads that out and refuses a drift.
 *
 * WHY THE BIG READ LIVES HERE AND NOT IN {@code NoteRepository}, which is the half a reader may question. The read
 * answers {@code Note} rows, so {@code NoteRepository} is the obvious home - and it is the home {@code
 * repository/OwnerPredicateRuleTest} counts: that file names five note reads and pins the owner predicate in each, and a
 * sixth added there without adding it there would sit outside its guard quietly. Putting the read here keeps it inside a
 * file whose only job is the link, and keeps the drift guard honest about which reads it covers. The subselect over
 * {@code NoteTag} is the same fact either way.
 *
 * WHY {@code @Modifying} IS NOT USED FOR THE REMOVAL, and no count moves. {@code JpaRepository#deleteById} over a
 * pair-keyed entity is an inherited method the framework builds from the key; the removal is one row by its own
 * identifier and there is no set to rewrite in bulk (unlike {@code NoteAttachmentLinkRepository}'s wipe of a whole
 * note's links, which is a set rewrite and is written as one statement). {@code
 * repository/GuardedWriteClearingTest}'s family of ELEVEN bulk statements is therefore untouched by this file, and
 * that is said here rather than left for that count to discover.
 */
@Repository
public interface NoteTagRepository extends JpaRepository<NoteTag, NoteTagKey> {

    /**
     * DOES THIS NOTE ALREADY CARRY THIS TAG. Asked before anything is written, for two reasons that are each a rule and
     * not a convenience. (1) {@code pk_note_tag (note_id, tag_id)} is the same fact in the database, and a write the
     * table would refuse is a 409 the caller cannot act on, where a read that found the pair answers "it is already
     * there" and writes nothing. (2) THE CAP MUST NOT REFUSE A WRITE THAT WRITES NOTHING: {@code
     * setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL} counts a note's OTHER links so that re-choosing a tag on a
     * note that already carries it costs nothing, and the Java-side guard of the same cap - the one section 40 item 8
     * says this row needs beside the trigger's - has to answer the same way, which it can only do by asking this
     * question first.
     *
     * WHY A COUNT AND NOT {@code existsById}: the inherited {@code existsById} of {@code JpaRepository} takes the key,
     * which works, but a count is the shape this suite can assert an argument against in a mock and the shape {@code
     * NoteRepository#countNotesOfCaller} already uses for the same question ("does this pair exist for this caller").
     * The comparison against zero lives in the service that asks it.
     */
    @Query("SELECT count(nt) FROM NoteTag nt WHERE nt.noteId = :noteId AND nt.tagId = :tagId")
    long countLinkOfNoteAndTag(@Param("noteId") UUID noteId, @Param("tagId") UUID tagId);

    /**
     * HOW MANY TAGS THIS NOTE CARRIES, the read the 5-per-note cap is judged on in Java.
     *
     * WHY THE CAP IS GUARDED TWICE, which is the owner's own item, not this act's invention: docs/P8-PLAN.md section 40
     * open item 8 - "The cap needs guarding in both the database and the screen, which is two refusals and two
     * sentences." The trigger in {@code p8_31} is the one that holds whatever any path writes; this read is the one
     * that lets the application refuse BEFORE it writes, so a note that is full does not first create a tag row and
     * then have its link refused ({@code TagService#addTagToNote} orders its checks for exactly that reason).
     *
     * WHY NO FILTER ON THE NOTE'S OWN FLAG or on the tag's, and what that means: this counts LINKS. A marked note keeps
     * its tag rows and a marked tag keeps its links - the ruling of {@code p8_30}'s own column comments - so a note that
     * is invisible can already be carrying five tags, and bringing it back finds a note with no room. That is the named
     * cost of soft delete plus a counted cap, written here because a cap that reads quietly is how a rule starts lying.
     * Ruling it away (count only the visible ones, or refuse on a marked row) is his word.
     *
     * WHY NO {@code GROUP BY} and no "which notes are over the cap": nothing of this application asks that question
     * today, and a statement no caller has is a statement the boot still parses - the reading {@code
     * NoteAttachmentLinkRepository}'s header gives for the same choice.
     */
    @Query("SELECT count(nt) FROM NoteTag nt WHERE nt.noteId = :noteId")
    long countTagsOnNote(@Param("noteId") UUID noteId);

    /**
     * EVERY NOTE THIS CALLER CARRIES THIS TAG ON, ANYWHERE IN THE TREE - the read docs/P8-PLAN.md section 40 named as
     * "the expensive half the owner named himself" ("Ok I agree it is mostly a backend job") and section 44 named as
     * the last thing stage 1 had to add.
     *
     * WHY IT DID NOT EXIST BEFORE and why no existing read can answer it: today the app can only filter what it already
     * holds - the notes of the folder opened ({@code NoteRepository#findAllByParentNoteNodeId}) or the rows a full-text
     * query returns ({@code searchNote}). A tag is not text in the note row and is not a column of it; it is a row of
     * another table pointing at this one. "Show me every note tagged URGENT" therefore needs a new read over
     * {@code note_tag}, which is what {@code idx_note_tag_tag_id} (created by {@code p8_30}, "the one the primary key
     * cannot answer") exists for.
     *
     * NO FOLDER FILTER, and that absence IS the read. No {@code parent_notenode_id} appears anywhere in this statement:
     * "anywhere in the tree" is the ask, across every folder and including a note whose folder is marked. What it does
     * filter is the caller and the row's own flag, for the two reasons every other note list of this application has.
     *
     * THE SUBSELECT AND THE RISK IT CARRIES, said before the boot rather than after it. {@code n.id IN (SELECT nt.noteId
     * FROM NoteTag nt WHERE ...)} is a subquery over an entity no association maps - which is legal JPQL, and is the
     * shape that keeps this one statement instead of two round trips (find the link rows, then fetch the notes by id,
     * which would need a second filter and a second count and would lose the ordering across the two). It is still a
     * statement nothing of this suite parses: 0 {@code @DataJpaTest}, 0 {@code @SpringBootTest}, every repository
     * mocked. If the grammar or the column behind it is wrong, the answer is a boot failure and not a red test, and the
     * boot is the owner's restart. That is the same standing limit {@code NoteRepository}'s P5.7 block names for its
     * six guarded writes, and this file does not claim past it.
     *
     * WHY BOTH HALVES CARRY THE SAME THREE FILTERS - caller, active, tag - and WHY THE ORDER IS REPEATED IN THE PAGE
     * HALF ONLY: a page and its total must be counts of the same set of rows, and an {@code ORDER BY} in a count is
     * noise the database would be asked to do for nothing. {@code n.createDate DESC, n.id} is the total order every
     * note list of this application uses, for the tie-break reason {@code NoteRepository} spells (a paged read asks
     * twice, and an order the database may break between the asks repeats a row or drops one). Note that this list is
     * newest-note-first and NOT tag-order: the notes are what is being asked for, and no ruling of section 40 says a
     * tag list and a tagged-note list must sort the same way.
     *
     * WHAT IT ANSWERS FOR A CALLER THE CREDENTIALS NAME NOBODY, and for a name no tag row carries: nothing, and
     * {@code TagService} answers an empty page without ever reaching this statement. A predicate on a value nothing
     * matches is the fail-closed answer every other read of this application gives that case ({@code
     * NoteRepository#countNotesOfCaller}'s own header spells it for the same shape).
     */
    @Query(value = "SELECT n FROM Note n WHERE n.ownerId = :caller AND n.active = TRUE "
            + "AND n.id IN (SELECT nt.noteId FROM NoteTag nt WHERE nt.tagId = :tagId) "
            + "ORDER BY n.createDate DESC, n.id",
            countQuery = "SELECT count(n) FROM Note n WHERE n.ownerId = :caller AND n.active = TRUE "
                    + "AND n.id IN (SELECT nt.noteId FROM NoteTag nt WHERE nt.tagId = :tagId)")
    Page<Note> findNotesOfCallerCarryingTag(@Param("tagId") UUID tagId, Pageable pageable,
            @Param("caller") String caller);
}
