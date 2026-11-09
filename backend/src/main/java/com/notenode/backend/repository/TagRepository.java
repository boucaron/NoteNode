package com.notenode.backend.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.notenode.backend.model.Tag;

/**
 * P8 line 899 stage 1 (2026-11-09, the owner's rulings of docs/P8-PLAN.md section 40, the applied tables of section
 * 44): the rows of {@code public.tag}, read and written by {@code service/TagService} and by nothing else.
 *
 * THE FACT THAT DECIDES WHEN A MISTAKE HERE CAN BE SEEN, repeated from {@code repository/NoteRepository} and
 * {@code repository/NoteAttachmentLinkRepository} because it is the same trap: a declared query is PARSED WHEN THE
 * APPLICATION BOOTS, not when a test runs. Nothing in {@code ./mvnw -o test} reads one of the statements below - every
 * repository in {@code src/test} is a MOCK and 0 {@code @SpringBootTest} / 0 {@code @DataJpaTest} / 0 {@code jdbc:}
 * exist in this suite (re-measured 2026-11-09, the same reading docs/P8-PLAN.md section 43 records). What reads them is
 * the boot, together with {@code ddl-auto: validate} checking each mapping against the applied tables. That is why
 * section 43 put the SQL FIRST and this code second, and why this half is not visible on the running backend (pid 8104,
 * loaded before any tag class existed) until the owner restarts it.
 *
 * WHY EVERY STATEMENT HERE NAMES THE CALLER IN ITS WHERE. {@code UNIQUE (owner_id, name)} makes a tag name unique PER
 * ACCOUNT - the owner's ruling "Tag names all in uppercase unique per user" - so two accounts can each hold a
 * {@code URGENT} and must never see each other's. A read that filtered by name alone would answer the other account's
 * row, and a write that filtered by identifier alone would let a caller rename, recolour or mark a tag that is not
 * theirs. This is P5.1 row 5's ruling Q1/Q3 shape applied to a third table: the predicate goes into the declared
 * things, and the one read that is not a query ({@code findById} of a loaded row) is judged by
 * {@code service/OwnershipGuard}, which {@code TagService} asks before it writes.
 *
 * WHY THERE IS NO {@code @Modifying} STATEMENT IN THIS FILE, which is a decision and not an oversight. Every guarded
 * write of {@code NoteRepository} and {@code NoteNodeRepository} is one bulk {@code UPDATE ... WHERE ... AND revision
 * = :expected} because a note or folder row can be written by two callers at once and the row carries a counter that
 * makes the second refusal hold in the database. A TAG ROW CARRIES NO COUNTER: no ruling named one (docs/P8-PLAN.md
 * section 40 lists the columns and section 43 wrote the table without one), and inventing a write counter for a new
 * table is a ruling, not a detail. So a tag write is a save of a row the service loaded and guarded, and what a race
 * costs is named instead of hidden: two windows renaming one tag answer last-write-wins, and two windows renaming two
 * tags onto one name end with the table refusing the second through {@code UNIQUE (owner_id, name)} - which arrives as
 * SQLSTATE 23505 and is answered by the sentence {@code web/ApiProblemAdvice} already writes for a value the record
 * already holds. The same kind of named limit {@code p8_31}'s own header carries for the cap.
 *
 * WHY {@code GuardedWriteClearingTest}'s family of ELEVEN bulk statements is untouched by this file, said because that
 * test is a count: it counts {@code @Modifying} methods across the repositories it names, and a file with none adds
 * none. It is left as it stands rather than widened for a file that declares nothing to clear.
 *
 * WHAT THE TWO PARAGRAPHS ABOVE NOW SHARE WITH THE ONE BEFORE THEM, said in NEW text and not by editing them, because
 * both were written in stage 1 (2026-11-09) and both stand exactly as they were written. {@code P8} STAGE B (2026-11-10,
 * the owner's word, verbatim: "Restore yes, using the revision scheme too, uniform technique") moved four tag-row
 * writes from {@code save(...)} to four guarded bulk {@code UPDATE ... WHERE ... AND t.revision = :expected} statements,
 * so THIS FILE NOW DECLARES {@code @Modifying} - which is what the paragraph above denied and what its reasoning made
 * correct for the stage it was written in: no ruling had named a counter, so no counter existed to carry, and inventing
 * one for a new table was a ruling rather than a detail. The ruling arrived. {@code
 * setup/sql/p8_32_revisionOnTags.SQL} put {@code bigint NOT NULL DEFAULT 0} on {@code public.tag} by the owner's own
 * hand, {@code model/Tag} mapped it, and this file carries the four statements that use it - {@code renameTagName},
 * {@code recolourTagPair}, {@code markTagInactive} and {@code restoreTag}. What the paragraph above called last-write-wins
 * is no longer what a race costs: a write that raced answers ZERO rows and the caller is refused the same 409 as the
 * write the guard refused before it started. WHAT STILL COSTS WHAT THAT PARAGRAPH SAYS: the two LINK writes, because
 * {@code NoteTagRepository} declares no guarded statement and {@code public.note_tag} carries no counter - {@code p8_32}
 * added its column to {@code public.tag} and to no other table, and whether the link half joins the scheme is the
 * owner's word and not this file's (docs/P8-PLAN.md section 60).
 *
 * AND THAT LAST PARAGRAPH IS NOW TRUE OF A DIFFERENT NUMBER, which is said rather than quietly re-counted here: the
 * family {@code GuardedWriteClearingTest} guards is still ELEVEN, because its own list of seven repositories names
 * neither tag repository and has never counted a tag write. The four statements this file gained are guarded by {@code
 * repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest}, which also pins that both families stand
 * apart and what their two counts add to.
 */
@Repository
public interface TagRepository extends JpaRepository<Tag, UUID> {

    /**
     * THE ONE TAG THIS ACCOUNT HOLDS UNDER THAT NAME - ACTIVE OR MARKED, deliberately.
     *
     * WHY THE FLAG IS NOT FILTERED HERE, which is the half a reader of this file would otherwise assume, every list
     * filter in this repository being the house habit. Two rulings need the marked row to be findable by its name:
     * "open creation" (type a name and the tag exists) meets {@code UNIQUE (owner_id, name)} over a soft-deleted tag
     * that still holds its name, and the answer {@code setup/sql/p8_30_tagsAndTheirLinks.SQL} writes into its own
     * header is to BRING THAT ROW BACK to {@code active = true} rather than invent a second tag. A read that filtered
     * {@code active} would answer "no such tag" and send the application down the create path, where the table then
     * refuses with 23505 - the ruling turning into an unexplained 409. The same read serves a rename's clash check for
     * the same reason: a marked tag's NAME is spoken for, exactly as {@code NoteRepository}'s two title reads count a
     * marked note's title (the owner's answer 3 of 2026-10-31).
     *
     * WHY IT CANNOT ANSWER ANOTHER ACCOUNT'S ROW: {@code owner_id} is in the WHERE, and a name is only ever compared
     * after {@code TagService} uppercased and trimmed it - so the value arriving here is already in the spelling the
     * column stores ({@code ck_tag_name_is_uppercase}, {@code ck_tag_name_is_trimmed}).
     */
    @Query("SELECT t FROM Tag t WHERE t.ownerId = :caller AND t.name = :name")
    Optional<Tag> findTagOfCallerNamed(@Param("caller") String caller, @Param("name") String name);

    /**
     * THE PICKER'S LIST: this caller's ACTIVE tags, ONE PAGE of them.
     *
     * WHY {@code active = TRUE} here when the read above does not filter it: this is a list a screen draws, and the
     * table's own comment on the column rules what a marked tag does to a list - "false hides the tag from the picker
     * and from filtering". The marked rows are not gone and not un-findable; they are just not drawn, and the read
     * above is how one comes back.
     *
     * THE ORDER, and the fact that it is a choice this act names out loud rather than a ruling it gets to make.
     * {@code t.createDate DESC, t.id} is the order every paged list of this application already carries -
     * {@code NoteRepository}'s note list and trash, {@code NoteNodeRepository}'s tree - including the identifier as the
     * second key, which is what makes the order TOTAL: a paged read asks for rows 0-49 and then 50-99, and an order the
     * database may break between the two asks can put one tag on both pages or on neither. It is also the least novel
     * answer available, because it decides nothing about how a name sorts. WHAT IT DOES NOT SETTLE is docs/P8-PLAN.md
     * section 40's open item 2, "chip order - alphabetical or newest-first": a screen may sort its own chips and this
     * read does not decide that for it. His word opens this order; nothing here claims it is ruled.
     *
     * THE countQuery, for the reason {@code NoteRepository} spells it: a paged read needs the page AND the number
     * behind it, and an explicit count over the same filter - caller in both halves - makes the total a sentence about
     * the data instead of a side effect of a framework rewrite.
     */
    @Query(value = "SELECT t FROM Tag t WHERE t.ownerId = :caller AND t.active = TRUE "
            + "ORDER BY t.createDate DESC, t.id",
            countQuery = "SELECT count(t) FROM Tag t WHERE t.ownerId = :caller AND t.active = TRUE")
    Page<Tag> findActiveTagsOfCaller(@Param("caller") String caller, Pageable pageable);

    /**
     * THE 50-NAME CAP'S READ: how many tag NAMES this account has in play, ACTIVE rows only.
     *
     * WHY THE FLAG IS FILTERED HERE, which is the half of the cap this act had to decide and which is named instead of
     * smuggled. The ruling is "about 50 distinct tag names per user" (docs/P8-PLAN.md section 40) and section 43 records
     * that it is not in the database at all - "about" cannot become a constraint - so the application refuses at 50 and
     * this read is what it refuses on. Counting ACTIVE names is the choice, for one reason that is a consequence and
     * not a preference: soft delete never purges, so a marked tag holds its name forever, and a cap that counted
     * marked rows too could leave an account permanently unable to create a tag at all - it could only bring an old one
     * back, which is not the same ask. Counting active rows keeps the cap about the tags a user can actually see and
     * use, and keeps room that is hidden from taking room away. WHAT IT COSTS, said rather than discovered: the
     * {@code tag} table can grow past 50 rows per account through repeated create-and-mark cycles, because a marked row
     * is not removed and no ruling allows a purge. Closing that means either a purge (ruled out, house rule) or a cap
     * that counts every row (which re-opens the dead end above). It is his word, not this act's.
     *
     * WHY A COUNT AND NOT A PAGED READ: the question the cap asks is one number, and {@code
     * NoteRepository#countNotesOfCaller} and {@code NoteNodeRepository#countActiveRoots} already answer that shape with
     * a count whose comparison against zero lives in the service that asks it.
     */
    @Query("SELECT count(t) FROM Tag t WHERE t.ownerId = :caller AND t.active = TRUE")
    long countActiveTagsOfCaller(@Param("caller") String caller);

    /**
     * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): THE CALLER'S ACTIVE TAGS out of a list of ids
     * - the half the chip read joins, and the ONE place this repository filters by the caller for a tag read that is
     * *not* a name lookup and *not* the picker page.
     *
     * WHY THE CALLER AND THE FLAG ARE BOTH HERE, in the same order {@link #findActiveTagsOfCaller} spells them: the ids
     * arrive from {@code note_tag} rows, and a {@code note_tag} row names no owner. Dropping the caller here would make
     * the chip answer leak a stranger's tag word and colour pair out of a link the caller can name an id of; dropping
     * {@code active} would draw a chip for a tag this screen agreed to hide, which is the same ruling
     * {@code findNotesOfCallerCarryingTag} follows when a marked tag answers no notes.
     *
     * WHY THE ORDER IS REPEATED HERE ({@code createDate DESC, id}) rather than left unordered: it is the picker's order,
     * spelled the same way in {@link #findActiveTagsOfCaller}, so the two reads of the same tag rows cannot hand two
     * different orders to two screens. WHAT IT DOES NOT DECIDE, said rather than left to be inferred: the order of
     * {@code TagService#findTagLinksOfNotes}'s ANSWER follows the LINK list, not this ORDER BY - this order decides the
     * order the tag rows arrive in, and the link order decides the order the chips are drawn from. Which order a note's
     * chips are drawn in is docs/P8-PLAN.md section 40's open item 2 and stays unwritten.
     *
     * WHY A LIST AND NOT A PAGE, when its two neighbours are paged: the ids asked for are one table page of notes, and
     * the owner's ruled cap makes at most {@code TagService.MAX_TAGS_PER_NOTE} links per note. A page over a set bounded
     * on both ends by ruling would ask the caller to page something that cannot overflow, which is the shape
     * {@code NoteAttachmentRepository}'s per-note list already uses.
     */
    @Query("SELECT t FROM Tag t WHERE t.ownerId = :caller AND t.active = TRUE AND t.id IN :tagIds "
            + "ORDER BY t.createDate DESC, t.id")
    List<Tag> findActiveTagsOfCallerWithIds(@Param("caller") String caller, @Param("tagIds") Collection<UUID> tagIds);

    // ------------------------------------------------------------------------------------ THE MARKED TAGS, READ

    /**
     * P8 line 899 (2026-11-10, the owner's ask, verbatim: "I want to see only the active tags and have a checkbox to
     * hide/show the 'deleted' ones"): THE MARKED TAGS OF THIS CALLER, one page - the read that did not exist, which is
     * why the checkbox he asked for could not be drawn at all. A marked tag was not hidden from the screen by a filter
     * the frontend could undo; it was never sent, so nothing on any screen could list it.
     *
     * WHY IT IS A SEPARATE ADDRESS AND NOT A FLAG ON {@link #findActiveTagsOfCaller}, which is the shape {@code
     * NoteRepository#findTrashNotes} and {@code NoteNodeRepository}'s trash walk already give the other two tables:
     * the picker's read is ruled ACTIVE-ONLY by {@code p8_30}'s own comment on the flag ("false hides the tag from the
     * picker and from filtering"), and a parameter on that statement would put marked rows within arm's reach of the one
     * read the ruling exists to keep them out of. Two statements, two answers, one rule each.
     *
     * THE SAME ORDER, on purpose: {@code createDate DESC, identifier} is the order of the picker's list and of the
     * trash reads of the other two tables, so the two halves of one tag list cannot be handed two different orders by
     * two screens. The {@code countQuery} is the same rows, unfiltered by anything but the caller and the flag, with no
     * ORDER BY - a count ordered is a database asked to sort rows it is only being asked to count.
     *
     * WHY THE CALLER IS STILL IN THE WHERE, when the flag is what this read is about: {@code owner_id} is what makes a
     * tag name mean something, and a marked row of another account is not a row this screen may be told exists.
     */
    @Query(value = "SELECT t FROM Tag t WHERE t.ownerId = :caller AND t.active = FALSE "
            + "ORDER BY t.createDate DESC, t.id",
            countQuery = "SELECT count(t) FROM Tag t WHERE t.ownerId = :caller AND t.active = FALSE")
    Page<Tag> findInactiveTagsOfCaller(@Param("caller") String caller, Pageable pageable);

    // ------------------------------------------------------------------------ THE GUARDED WRITES, ONE PER TAG-ROW WRITE

    /**
     * P8 line 899 (2026-11-10, the owner's word, verbatim: "Restore yes, using the revision scheme too, uniform
     * technique"): THE RENAME, GUARDED - written as a statement whose WHERE carries the counter the caller named, the
     * way every write of {@code NoteRepository} and {@code NoteNodeRepository} has been written since P5.7.
     *
     * WHY A STATEMENT AND NOT {@code save(...)}, which is the half of this act that changes how this table has been
     * written until today: {@code service/RevisionGuard} compares the claimed number against the stored one a moment
     * before this runs, and that comparison lives inside one transaction on one read of a row another caller may still
     * be writing. Carrying {@code :expected} into the WHERE is what makes the refusal hold in the database itself -
     * Postgres re-checks the predicate after it waits for a concurrent writer's lock - so the write that raced answers
     * ZERO rows and the caller is refused the same 409 as the write that was refused before it started. {@code
     * save(...)} cannot say that, and this file's header used to name the gap as last-write-wins.
     *
     * THE SET LIST IS THE RULING: {@code name} and {@code revision}, and nothing else. The identifier, the owner, both
     * colour faces, the flag, the creation date and every {@code note_tag} link pointing at this row are untouched - a
     * rename moves the word and raises the counter, which is the fact a rename is for. {@code create_date} is out for
     * the reason {@code NoteRepository#editNoteRow} gives: the mapping marks it {@code updatable = false}, an update has
     * never moved it, and a bulk statement is not bound by that flag - leaving the column out is what keeps the shipped
     * behaviour instead of quietly adding an ability to rewrite a stored date.
     *
     * {@code clearAutomatically} is not cosmetics, and its absence here would be a live bug rather than a style miss:
     * every guarded write below LOADS the row first (ownership is judged on the loaded row, and the stored counter is
     * read from it), and after a bulk statement the instance in the persistence context is a copy of the PAST. Without
     * clearing, the {@code findById} that follows a successful write hands back the tag with the name it used to have and
     * the counter it used to have - which is the answer the screen then paints.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Tag t SET t.name = :newName, t.revision = :next WHERE t.id = :tagId AND t.revision = :expected "
            + "AND t.ownerId = :caller")
    int renameTagName(@Param("tagId") UUID tagId, @Param("newName") String newName,
            @Param("expected") long expected, @Param("next") long next, @Param("caller") String caller);

    /** THE RECOLOUR, GUARDED: both faces in one statement, because the pair is one decision and two statements could
     *  leave a row holding one face between them - the state {@code ck_tag_colour_pair_is_whole} exists to make
     *  impossible, and a pair of writes is the one way this application could still produce it. {@code colorDay} and
     *  {@code colorNight} are set from a pair already judged WHOLE and SPELLING-CORRECT by {@code
     *  TagService#requireColourPair}, so the {@code null} / {@code null} pair this statement can write is the ruled
     *  clearing of the colour and never half of a pair. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Tag t SET t.colorDay = :colorDay, t.colorNight = :colorNight, t.revision = :next "
            + "WHERE t.id = :tagId AND t.revision = :expected AND t.ownerId = :caller")
    int recolourTagPair(@Param("tagId") UUID tagId, @Param("colorDay") String colorDay,
            @Param("colorNight") String colorNight, @Param("expected") long expected, @Param("next") long next,
            @Param("caller") String caller);

    /** THE MARK (the app's own word for it is DELETE, and the address keeps that word): the flag and the counter, and
     *  nothing else. NO LINK IS REMOVED - a marked tag keeps its {@code note_tag} rows, which is {@code p8_30}'s own
     *  comment on the column and the reason a bring-back finds what was labelled where it was left - and NO ROW IS
     *  REMOVED, because this repository soft-deletes and never purges. The row keeps its NAME, which is the fact the
     *  bring-back path exists to serve. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Tag t SET t.active = FALSE, t.revision = :next WHERE t.id = :tagId AND t.revision = :expected "
            + "AND t.ownerId = :caller")
    int markTagInactive(@Param("tagId") UUID tagId, @Param("expected") long expected, @Param("next") long next,
            @Param("caller") String caller);

    /** THE RESTORE, GUARDED - the twin of {@code PATCH /notes/{noteId}/restore} and {@code PATCH
     *  /notenodes/{nodeId}/restore}, and the address the owner's word of 2026-11-10 named. It marks the row active and
     *  raises its counter; it creates nothing, and {@code TagService#restoreTag} refuses before this runs when the
     *  account has no room left for another active name, so a restore is not a back door around the 50-name cap.
     *
     *  WHY THE FLAG IS WRITTEN TRUE RATHER THAN THE ROW BEING READ AND SAVED: the same reason as its three neighbours -
     *  the raced write has to be refused by the database, not noticed afterwards. And why the no-op case never reaches
     *  this statement at all: a tag that is already active is answered by the service as "nothing written", the same
     *  third case {@code service/RestoreOutcome} was built to tell apart from a real restore. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Tag t SET t.active = TRUE, t.revision = :next WHERE t.id = :tagId AND t.revision = :expected "
            + "AND t.ownerId = :caller")
    int restoreTag(@Param("tagId") UUID tagId, @Param("expected") long expected, @Param("next") long next,
            @Param("caller") String caller);
}
