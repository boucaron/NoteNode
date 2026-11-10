package com.notenode.backend.repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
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
 *
 * THE PARAGRAPH ABOVE STANDS AS IT WAS WRITTEN, AND IT DESCRIBES THE REMOVAL THIS FILE USED TO MAKE (2026-11-10, `P8`
 * STAGE D, docs/P8-PLAN.md section 63; the owner's words, verbatim: "Yes a counter is needed on the note_tag to align
 * with notes/nodes" of section 61, then "Follow recommendation" on the shape section 62 named). That removal is no
 * longer a {@code deleteById} of a whole row: a detach is now the ONE guarded write this file declares,
 * {@code detachLinkOfNoteAndTag}, because a detach is the one link write that has a row in front of it and therefore a
 * counter to name. WHY IT IS A STATEMENT AND NOT A {@code deleteById} this time: {@code deleteById} reaches a row by its
 * identifier and can carry no condition, so it cannot answer "this link moved between the read and the write" - it
 * answers "gone", which is the same answer whether the link was there or someone else removed it first. The shipped
 * {@code deleteById} of {@code JpaRepository} is still inherited and still unused by this application's code, which is
 * what the count rows in {@code repository/TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest} and
 * {@code repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest} now read as FIVE tag-side bulk
 * statements instead of four.
 *
 * WHY THE ATTACH STAYS a {@code save} and gains NO statement, which is the half of "uniform technique" this act does
 * not pretend to finish: an attach CREATES the row, and a row that does not exist has no counter to name. Its answer is
 * the new row's own 0, read back on the chip read afterwards - the same shape {@code TagService#createOrBringBack} and
 * {@code POST /tags} already hold on the tag table, and the shape section 62 named and the owner's "Follow
 * recommendation" accepted.
 *
 * THE ATTACH GAINED ITS HALF, AND THE PARAGRAPH ABOVE STANDS AS IT WAS WRITTEN FOR THE STAGE IT DESCRIBED (2026-11-10,
 * `P8` STAGE E; the owner's words of docs/P8-PLAN.md section 67, verbatim "4. Align with notes/nodes", with {@code
 * setup/sql/p8_34_activeFlagOnTagLinks.SQL} applied by his own hand). "A row that does not exist has no counter to name"
 * is still true of the pair nobody has ever attached, and that case still answers a {@code save} of a new row at 0. WHAT
 * MOVED is the other case, the one the finding was about: a pair this note detached before is NOT a row that does not
 * exist - it is a row that is MARKED, and it has a counter. {@code reviveLinkOfNoteAndTag} is the statement for it, and
 * it is a counter-guarded UPDATE and not an INSERT, so the re-attached pair keeps the counter it had and the hole
 * {@code model/NoteTag}'s paragraph "WHAT THIS COUNTER CANNOT DO" named - a stale chip naming 0 answering "written" for
 * a link that was hidden and restored in between - is closed. TWO bulk statements now live in this file, and
 * {@code repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest} and
 * {@code repository/TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest} count them.
 *
 * THE FLAG, ON EVERY LINK READ OF THIS FILE, WHICH IS THE OTHER HALF OF THE SAME RULING. A row is no longer the answer to
 * "is this tag on this note"; an ACTIVE row is. {@code countLinkOfNoteAndTag}, {@code countTagsOnNote}, {@code
 * findNotesOfCallerCarryingTag} (in BOTH halves of its page) and {@code findLinksOfNotes} each carry {@code nt.active =
 * TRUE}: a marked link draws no chip, hides no note from a tag filter, holds no slot of the five, and does not make an
 * attach look like a no-op. {@code revisionOfLinkOfNoteAndTag} is the ONE link read that still sees a marked row, because
 * it is not a screen read - it is the number the detach and the revive compare against, and a write guard that cannot see
 * the state it is guarding is a guard that answers "written" for a row nobody is looking at. WHAT THE FLAG DOES NOT CHANGE
 * is said in {@code countTagsOnNote}'s own paragraph below it and is still open: the cap counts, and never has closed two
 * simultaneous writes of one note.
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
     *
     * THE FLAG JOINED THE PREDICATE, AND THE TWO REASONS ABOVE STAND EXACTLY AS THEY WERE WRITTEN (2026-11-10, `P8` STAGE
     * E, docs/P8-PLAN.md section 67 item 4, "Align with notes/nodes"). {@code AND nt.active = TRUE} was added because a
     * MARKED link is no longer "this note already carries this tag": it is "this note took that tag off". Without the
     * filter, an attach of a detached pair would be answered {@code alreadyCarried} and would write nothing, which is the
     * opposite of the ruling -- the pair is meant to come back, at its own counter. The cap reason above is untouched by
     * it: this read is still asked FIRST, before the room and before any write, so an attach of a pair the note is
     * carrying NOW still costs no cap read and still writes nothing.
     */
    @Query("SELECT count(nt) FROM NoteTag nt WHERE nt.noteId = :noteId AND nt.tagId = :tagId AND nt.active = TRUE")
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
     *
     * THE FLAG JOINED THE COUNT, WHICH IS A CHANGE TO WHAT THE CAP COUNTS AND NOT TO WHAT IT REFUSES (2026-11-10, `P8`
     * STAGE E; the owner's word "4. Align with notes/nodes", landed at the database by {@code p8_34}'s own rewrite of
     * {@code refuse_sixth_tag_per_note}, which counts the same ACTIVE links this statement now counts). A marked link
     * holds no slot, so a note whose links are all marked has room for five again -- which is the answer a reader of the
     * five-per-note ruling expects and which keeps the Java guard and the trigger saying one sentence instead of two. THE
     * COST OF THE FLAG ON A CAP, said rather than left to be discovered: a note that was marked inactive kept its links,
     * and those links are STILL ACTIVE rows, so a restored note can still come back carrying five tags and no room; what
     * changed is that a DETACH now opens a slot, which is exactly what the owner's ruling asked it to do. What this count
     * still cannot do is unchanged and still carried: it does not close two simultaneous writes of one note.
     */
    @Query("SELECT count(nt) FROM NoteTag nt WHERE nt.noteId = :noteId AND nt.active = TRUE")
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
     *
     * THE SUBSELECT NOW FILTERS THE LINK FLAG, IN BOTH HALVES (2026-11-10, `P8` STAGE E, the owner's word "4. Align with
     * notes/nodes"). A note whose tag was taken off is not a note carrying that tag, so it must not answer a tag filter -
     * and a page and its total must still be counts of the SAME rows, which is why the word appears twice here and not
     * once. THE NOTE'S OWN FLAG STAYS THE HALF IT ALWAYS WAS: a marked NOTE keeps its links, marked or detached, for the
     * restore that may bring it back; what this filter changes is which LINKS count, not which notes are hidden.
     */
    @Query(value = "SELECT n FROM Note n WHERE n.ownerId = :caller AND n.active = TRUE "
            + "AND n.id IN (SELECT nt.noteId FROM NoteTag nt WHERE nt.tagId = :tagId AND nt.active = TRUE) "
            + "ORDER BY n.createDate DESC, n.id",
            countQuery = "SELECT count(n) FROM Note n WHERE n.ownerId = :caller AND n.active = TRUE "
                    + "AND n.id IN (SELECT nt.noteId FROM NoteTag nt WHERE nt.tagId = :tagId AND nt.active = TRUE)")
    Page<Note> findNotesOfCallerCarryingTag(@Param("tagId") UUID tagId, Pageable pageable,
            @Param("caller") String caller);

    /**
     * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): THE LINKS of the note rows a caller named, NO
     * caller filter on this statement, and that absence is a decision with a reason rather than a gap.
     *
     * WHY THE CALLER IS NOT IN THIS PREDICATE, which is the one thing a reader of this file should not have to guess at:
     * a {@code note_tag} row carries no owner column - {@code p8_30} gives it {@code note_id} and {@code tag_id} and
     * nothing else - so the only ownership a link can be judged by is the ownership of the two rows it joins, and that
     * judgement is made TWICE over this read: once here, where {@code TagService} refuses a note list it will not ask
     * about, and once in {@code TagRepository#findActiveTagsOfCallerWithIds}, which draws only the caller's own ACTIVE
     * tags. A link whose tag belongs to another account can therefore reach no row of the answer, because
     * {@code p8_31}'s {@code refuse_note_tag_across_accounts} trigger never let such a link exist in the first place:
     * the trigger's own ruled fact (docs/P8-PLAN.md section 44, the owner's pasted verification answering "links across
     * accounts 0") is what makes filtering on the TAG side enough. The pair is pinned offline by
     * {@code repository/TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest}.
     *
     * WHY AN {@code IN} OVER A caller-filtered JOIN: the ids in the list are the note rows ONE page of ONE table holds,
     * which {@code TagService} caps before this statement is ever reached - so the list is bounded by ruling and not by
     * hope, and no join to {@code Note} is needed to bound it. A join would also be a second place the note's own owner
     * and flag are spelled, and {@code findNotesOfCallerCarryingTag} above already spells them.
     *
     * WHAT THIS ANSWERS FOR A LIST THAT IS EMPTY: nothing - and {@code TagService#findTagLinksOfNotes} returns before
     * asking it, for the reason its own header gives. Hibernate's rendering of {@code IN} over an empty collection has
     * changed more than once across major versions, and a read that never asks the question cannot be broken by it.
     *
     * WHY THE STATEMENT CARRIES AN ORDER ({@code noteId, tagId}) when nothing about a CHIP's order is ruled: a list a
     * test cannot see through to a database has to answer a STABLE order or it answers whatever the heap produced, and
     * two loads of the same note would redraw its chips in different places. The ORDER written here is the primary key's
     * own order, which is the one order this table truly owns. WHICH ORDER A NOTE'S CHIPS ARE DRAWN IN - newest first,
     * alphabetical - remains docs/P8-PLAN.md section 40's open item 2, unwritten and the owner's to rule; nothing here
     * rules it by the back door, and {@code TagService}'s header says so in its own words.
     *
     * THE FLAG JOINED THIS READ LAST, AND IT IS THE HALF THE SCREEN MEETS (2026-11-10, `P8` STAGE E, the owner's word "4.
     * Align with notes/nodes"). A MARKED link draws no chip. That is the whole of what a detach looks like from the
     * notes table: the word goes off the row, the row of {@code public.note_tag} stays, and the counter it carries is the
     * number a later attach has to name to bring it back. {@code TagService#findTagLinksOfNotes} needed no change for it
     * and its header says why: it already drops every link whose tag the caller does not hold ACTIVE, and a link the
     * caller cannot see is dropped the same way at the link side.
     */
    @Query("SELECT nt FROM NoteTag nt WHERE nt.noteId IN :noteIds AND nt.active = TRUE ORDER BY nt.noteId, nt.tagId")
    List<NoteTag> findLinksOfNotes(@Param("noteIds") Collection<UUID> noteIds);

    /**
     * P8 line 899 STAGE D (2026-11-10, docs/P8-PLAN.md section 63): THE COUNTER THIS ONE ROW CARRIES, asked on its own
     * instead of loading the row, for the reason a detach is a removal. The removal needs exactly one number from the
     * link - what it must find in its own WHERE - and loading a whole {@code NoteTag} entity to read one field of it
     * would put a managed row into the persistence unit that the bulk DELETE below then has to be flushed past.
     *
     * WHY THE ANSWER IS AN {@code Optional} AND NOT A {@code long}: a link the database does not have must answer
     * NOTHING and not a 0. A bare {@code long} answers 0 for "no row", and 0 is also a real counter of a real link - the
     * counter of every link row this database holds today - so a 0 from "no row" would let a caller named the right
     * number for a row that is not there and would hand {@code RevisionGuard} a comparison it cannot tell the difference
     * between. {@code TagService#removeTagFromNote} answers "nothing happened" on an empty answer, which is the
     * fail-closed shape {@code countLinkOfNoteAndTag} answers today.
     *
     * NO CALLER PREDICATE HERE, and the reason is the one {@code findLinksOfNotes} above spells: a {@code note_tag} row
     * carries no {@code owner_id}, so the ownership of a link is judged from the rows it joins - and for a WRITE that
     * judgement is made before this statement is ever asked, in {@code TagService}'s own order (the note through
     * {@code OwnershipGuard}, the tag through {@code findTagOfCallerNamed}). The counter alone is not an ownership claim
     * and this file does not make one.
     */
    @Query("SELECT nt.revision FROM NoteTag nt WHERE nt.noteId = :noteId AND nt.tagId = :tagId")
    java.util.Optional<Long> revisionOfLinkOfNoteAndTag(@Param("noteId") UUID noteId, @Param("tagId") UUID tagId);

    /**
     * THE COUNTER OF A MARKED LINK TOO, and the reason this ONE link read carries NO flag (2026-11-10, `P8` STAGE E, the
     * owner's word "4. Align with notes/nodes"). It is asked by BOTH link writes now: the detach, for the number the
     * caller's chip names a live link against, and the attach, for the number a MARKED link carries before it is revived.
     * Filtering {@code active} here would make the revive blind to the only row it exists to find, and would answer the
     * detach of a marked link "there is nothing to remove" when the honest answer is "the row you are looking at has moved
     * since you saw it" - which is what {@code RevisionGuard#matches} against a marked row's higher counter says, and what
     * the shipped {@code ... AND nt.active = TRUE} of the detach below then refuses as stale rather than writes.
     */

    /**
     * THE GUARDED DETACH (2026-11-10, `P8` STAGE D): take the pair off, ONLY IF it still carries the counter the caller
     * named. The twin of {@code NoteRepository#markNoteInactive} and of {@code TagRepository#markTagInactive}, with one
     * deliberate difference: a soft delete SETs a next counter on the row it keeps, and a removal has no row left to
     * stamp - the counter of a link guards that link's removal and dies with it. That difference is what
     * {@code model/NoteTag}'s header paragraph "WHAT THIS COUNTER CANNOT DO" names as the honest limit of this statement.
     *
     * WHY BOTH HALVES OF THE PAIR ARE IN THE WHERE AND NOT JUST THE COUNTER: the pair IS the primary key, so the
     * statement names one row by the identity the table owns, and the counter is the condition that decides whether the
     * row it found is the row the caller saw. Dropping either half changes the write: the counter alone would match
     * every link of every note at the same number, and the pair alone is the unguarded removal this act replaces.
     *
     * WHY THE TWO FLAGS, which are this application's standing ruling on every {@code @Modifying} statement since
     * 2026-10-31 ({@code repository/GuardedWriteClearingTest} pins them one by one, and
     * {@code repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest} now pins them on this statement
     * too): {@code flushAutomatically} so nothing queued in the persistence unit is still pending when this DELETE runs,
     * and {@code clearAutomatically} so no stale managed copy of a removed link survives the write. The second one is
     * the reason an attach can hand back a freshly built {@code NoteTag} afterwards without reading an evicted row.
     *
     * WHAT A ZERO-ROW ANSWER MEANS and what it does not: the service loaded the row a moment ago (through
     * {@link #revisionOfLinkOfNoteAndTag}) and {@code RevisionGuard} agreed with the number the caller named, so zero
     * rows can only mean the link moved between that read and this statement. It is refused as STALE and not as missing
     * ({@code RevisionGuard#wroteNothing}), the same ruling every guarded write of this application carries.
     *
     * THE STATEMENT IS AN UPDATE NOW, AND THE PARAGRAPH ABOVE STANDS FOR THE STAGE IT DESCRIBED (2026-11-10, `P8` STAGE
     * E; the owner's word, verbatim: "4. Align with notes/nodes", with {@code p8_34} giving the table the flag this
     * statement SETs). "A soft delete SETs a next counter on the row it keeps, and a removal has no row left to stamp" was
     * the difference this file named, and it is the difference his ruling closed: a detach IS a soft delete of a link now,
     * the fifth guarded write of this application and the shape {@code NoteRepository#markNoteInactive} and {@code
     * TagRepository#markTagInactive} already have - flag to FALSE, counter raised, pair and claimed counter in the WHERE,
     * {@code AND nt.active = TRUE} so a link already marked cannot be marked twice and cannot be answered "written".
     * {@code model/NoteTag}'s paragraph "WHAT THIS COUNTER CANNOT DO" named the hole this closes, and {@code
     * repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest} pins the SET list it needed.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteTag nt SET nt.active = FALSE, nt.revision = :next"
            + " WHERE nt.noteId = :noteId AND nt.tagId = :tagId AND nt.revision = :expected AND nt.active = TRUE")
    int detachLinkOfNoteAndTag(@Param("noteId") UUID noteId, @Param("tagId") UUID tagId,
            @Param("expected") long expected, @Param("next") long next);

    /**
     * THE GUARDED REVIVE (2026-11-10, `P8` STAGE E): put the pair back on, ONLY IF the marked row is still at the counter
     * the service read a moment ago - the twin of {@code TagRepository#restoreTag} and of {@code
     * NoteRepository#restoreNoteRow}, and the half that closes the finding docs/P8-PLAN.md section 66 named. A pair this
     * note detached before is a MARKED row and not an absent one, so an attach of it is a RESTORE and not an INSERT: the
     * pair keeps its identifier, keeps the counter it raised when it was detached, and moves that counter by one on the
     * way back. A window holding an old chip therefore cannot be answered "written" for a link it never saw - the number
     * it names belongs to a state the row is no longer in.
     *
     * WHY THE COUNTER IT NAMES IS THE ONE THE SERVICE JUST READ, and not one the caller supplied. An attach is a create
     * ask: {@code dto/TagNameRequest} carries a name, the screen holds no link row it is attaching, and the asymmetry the
     * header of this file named is still true of a pair nobody has ever attached - a row that does not exist has no
     * counter for anybody to name. So the guard here is a COMPARE-AND-SET against the stored number, which is the half
     * that makes two simultaneous attaches answer one write and one zero-row answer instead of two rows a primary key
     * cannot hold. {@code TagService#addTagToNote} reads the number, hands both halves to this statement, and reads a
     * zero-row answer as the row having moved.
     *
     * WHY {@code AND nt.active = FALSE} IS IN THE WHERE, so that this statement and the detach above cannot be made to
     * do each other's work: an attach of a pair the note is carrying NOW never reaches this statement at all (it is
     * answered {@code alreadyCarried} before any write, by {@code countLinkOfNoteAndTag}), and a revive asked of a link
     * that is already live answers ZERO rows rather than stamping a second counter onto a row nobody hid.
     *
     * WHY BOTH FLAGS TRAVEL IN THE SET LIST: a revive is not a revive if it moves only the counter. {@code active = TRUE}
     * is what makes the chip drawn again, and {@code revision = :next} is what makes the next detach name a number that
     * this write produced - the same pairing {@code restoreTag} spells for a tag row.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteTag nt SET nt.active = TRUE, nt.revision = :next"
            + " WHERE nt.noteId = :noteId AND nt.tagId = :tagId AND nt.revision = :expected AND nt.active = FALSE")
    int reviveLinkOfNoteAndTag(@Param("noteId") UUID noteId, @Param("tagId") UUID tagId,
            @Param("expected") long expected, @Param("next") long next);
}
