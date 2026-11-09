package com.notenode.backend.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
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
}
