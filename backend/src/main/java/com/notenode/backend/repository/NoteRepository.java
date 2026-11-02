package com.notenode.backend.repository;


import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.Note;

@Repository
public interface NoteRepository extends JpaRepository<Note, UUID> {

    /**
     * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5) - the five guarded note writes sit under this comment, and one
     * fact about them belongs here rather than repeated five times: a declared query is PARSED WHEN THE APPLICATION
     * BOOTS, not when a test runs. The suite of this repository mocks its repositories (`service/NoteServiceTest`) and
     * its controller tests stand up the web layer alone (`@WebMvcTest`), so nothing in `./mvnw -o test` reads one of
     * these statements. What does read them is the boot: Spring Data builds and validates every declared query while the
     * repositories are created, and `spring.jpa.hibernate.ddl-auto: validate` (application.yaml) checks the mapping
     * against the database in the same pass. That is why this piece cannot be seen on the running app without the SQL
     * file applied first AND a restart: without the column the boot stops at the mapping, and without the boot the
     * statements are unread.
     */

    /**
     * THE NOTE LIST THE BROWSER'S NOTES PANEL READS (`GET /notes/parent/{id}`), one page of it.
     *
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your word "drop"): this is the only whole-table note read this file
     * answers now. `GET /notes/sorted` - the read that asked for every note of every folder, a page at a time - is
     * gone, address and service method and query together, because nothing of this application ever asked it: measured
     * 2026-10-29 by name in the three endpoint files of the browser, and it survived only as a line of the two probe
     * lists. The two rules below were written about that read first and about this one since, and they are kept here
     * because both queries carried them.
     *
     * THE SECOND ORDER BY KEY. Paging means the database is asked for rows 0-49 once and rows 50-99 next time. An ORDER BY
     * that is not a total order - here, create date alone - leaves the database free to answer rows of one folder in any
     * order it likes from one request to the next, so a note can appear on both pages or on neither. The row identifier
     * makes the order total, which is the same tie-break the folder-history read already uses and names arbitrary.
     *
     * THE countQuery. A paged read needs two statements: the page of rows, and the number of rows behind it. Left to
     * itself the framework rewrites the first into the second, and an explicit count over the same filter is what this
     * file would rather be read for - the total is then a sentence about the data, not a side effect of a rewrite.
     *
     * THE ACTIVE FILTER, and where its 2026-10-25 story lives now. That ruling - a marked row is invisible to every list
     * except the trash one - was written into this file as a filter on the sorted read and on the search read, because
     * every other note query already filtered; the sentence that named the sorted read names this one now. Measured
     * 2026-10-25 before any of those filters went in: every note and every folder in this database is active, so a
     * filter of that kind changes no answer this application gives today - only answers a delete would otherwise have
     * created. The search read further down this file still carries the same filter.
     */
    /**
     * P5.1 row 5 commit 3 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1 and Q5, your word "All recommended"): THE OWNER
     * PREDICATE, in both halves. Q1(a) is one sentence - <i>a note row is visible to its owner only</i> - and this is the
     * read the browser's notes panel asks, so it is where that sentence lands first. {@code :caller} is the login
     * {@code service/CallerLogin} read out of the credentials, passed by {@code service/NoteService} from the controller:
     * a body cannot name an owner ({@code dto/NoteWriteRequest} has no such field) and neither can a query string, so the
     * only owner a read can be judged against is the one the credentials carry.
     *
     * WHAT THIS DOES NOT FILTER, and that half is the ruling rather than an oversight: the FOLDER. Q1(a) makes a folder
     * visible to every role holder, so {@code notenodeallowed} still sees the ROOT and {@code test} and can still open
     * them - what it no longer sees is rows of another account inside them. Measured before this filter existed
     * ({@code C:/msys64/tmp/p6_r30_commit3_reads.sql} -> {@code p6_r30_out.txt}): the ROOT carries 4 active notes, 3 of
     * them {@code notenodedemo}'s and 1 {@code notenodeallowed}'s, and every other active folder of this database carries
     * only {@code notenodedemo}'s rows - so this predicate takes this application's own second account from 4 rows in the
     * ROOT panel to 1, and to 0 rows in every other folder it can still open. The tree stays navigable; the panel is
     * empty in a folder whose notes are not the caller's, which is what Q1(a) chose over hiding the tree.
     *
     * NO {@code ORDER BY} IS TOUCHED HERE, in this or in any other read below: ASK 9 (the fifteen marked-row order
     * rulings, {@code NULLS LAST} included) is still open, and an order key is a ruling waiting to be taken, not a
     * side effect of a filter.
     */
    @Query(value = "SELECT n FROM Note n WHERE n.parentNotenodeId = :parentNoteNode and n.active = true "
            + "AND n.ownerId = :caller "
            + "ORDER BY n.createDate DESC, n.id",
            countQuery = "SELECT count(n) FROM Note n WHERE n.parentNotenodeId = :parentNoteNode and n.active = true "
            + "AND n.ownerId = :caller")
    Page<Note> findAllByParentNoteNodeId(@Param("parentNoteNode") UUID parentNoteNode, Pageable pageable,
            @Param("caller") String caller);

    /**
     * NEW 2026-10-26, THE TRASH LIST OF NOTES (docs/P5-PLAN.md item 21, ruling (c)1); READ 2026-10-27 to answer ONE
     * kind of row, on the user's word "b" to ask 5 of logs/p25_record_20261027.md sec 13.2. Every list of this
     * application - the active ones and this inactive one alike - now answers rows whose OWN flag says what it is:
     * a note this delete marked (active = FALSE), newest first, and nothing else.
     *
     * WHAT CHANGED ON 2026-10-27 22:28, and what was overruled. Until today this query also answered a note that was
     * still active and still whole but hung under a folder that is marked inactive or gone - the second kind ruling
     * (d)1 named on 2026-10-26, because no active tree list could reach it. The user's ruling of 2026-10-27 taken in
     * sec 12.9 of the record had already decided the other half: those rows are NOT deleted, the row's own flag decides,
     * and the browser filter in
     * src/features/trash/useTrashPanel.ts (noteRows: !row.active && row.parentNotenodeId === key) threw every one of
     * them away before drawing. So the answer carried rows no view of this application could ever show. The filter is
     * now active = FALSE alone, which says the same thing the browser already said.
     *
     * WHAT A LIVE NOTE UNDER A MARKED FOLDER STILL GETS. It is not deleted, not restored, not hidden by this change:
     * GET /notes/parent/{id} (findAllByParentNoteNodeId, active rows only, no check on the parent's flag) answers it as
     * the live row it is when its marked folder is selected in a tree that shows deleted folders, and GET /notes/search
     * answers it too. What it no longer gets is a place on the TRASH list of some other selection
     * - a list it was reading and then discarding.
     *
     * MEASURED 2026-10-27 on the live database, read-only (C:/msys64/tmp/p24_psql.sh, no write): 11 notes, 1 marked,
     * 0 live notes under a marked or missing folder - so the OLD query answered 1 row and this one answers 1 row. No
     * answer this application gives today changes; only an answer a delete could have created. No note row and no
     * history row is written by this change, and a note with no folder of its own is still not included here (measured
     * 2026-10-26: zero notes are parentless today).
     */
    /**
     * P5.10: paged, with the identifier tie-break and the explicit count described on
     * {@link #findAllByParentNoteNodeId} above.
     */
    /**
     * P5.1 row 5 commit 3 (docs/P5.1-PLAN.md section 3.7 Q5, taken): the trash takes the same rule as the tree, because
     * "delete" in this application means mark-inactive - a trash list that showed B's marked rows to A would be the same
     * hole with a Restore button on it. The owner predicate goes in the page half AND the count half, so a page of the
     * trash and the number behind it answer the same set of rows.
     *
     * MEASURED, before and after, on this database ({@code p6_r30_out.txt}): 18 notes, 3 of them marked, and all three
     * belong to {@code notenodeallowed}. So today this address answers 3 rows to a caller who does not own any of them,
     * and after this filter it answers 3 to its owner and 0 to {@code notenodedemo}. That is an answer this application
     * gives today changing, on an address the saved {@code p5.39merged} pair carries - which is why it is written here
     * before the pair is re-taken rather than found in the diff of a snapshot comparison.
     *
     * The three marked {@code notenodeallowed} rows stay visible to their owner (with 22 of their history rows) and
     * invisible to the owners of the folders they sit in ({@code test} and {@code deletedchild}, both owned by
     * {@code notenodedemo}) - Q1(a) again, on a list of rows no panel draws until the tick is on.
     */
    @Query(value = "SELECT n FROM Note n WHERE n.active = FALSE AND n.ownerId = :caller "
            + "ORDER BY n.createDate DESC, n.id",
            countQuery = "SELECT count(n) FROM Note n WHERE n.active = FALSE AND n.ownerId = :caller")
    Page<Note> findTrashNotes(Pageable pageable, @Param("caller") String caller);


    /**
     * THE TWO READS OF THE TITLE RULE (your word "a" of 2026-10-31, and your three answers to its prerequisites; the
     * ruling and its date are on {@code exception/DuplicateNoteTitleException} and in
     * docs/P5-ITEM26-STOP-20261031-1755.md "WHAT REMAINS" item 1). Everything the rule IS is spelled HERE, because a
     * rule about data belongs in the read of the data and not in four Java `if`s:
     *
     *  - THE FOLDER, on both reads: `n.parentNotenodeId = :parentNoteNode` (your answer 1, PER FOLDER). Titles that
     *    collide across folders stay allowed - measured today, `test` hangs under `child` 563c8cf1-… and under
     *    `test2Ren` 23b05c7f-… and neither one is touched by this rule.
     *  - THE TITLE, EXACTLY AS TYPED: `n.title = :title`, no `lower(...)`, no trim (your answer 2, CASE-SENSITIVE).
     *    `rootNote` and `RootNote` live in the same folder (NoteNode Documentation, c0b38e2c-…) and stay two titles.
     *    No existing row violates this rule, so nothing needs cleaning and no index work is needed to make it hold.
     *  - NO `active` FILTER - which is the half a reader of this file would otherwise assume, since every other list
     *    here filters (your answer 3, A MARKED-DELETED ROW'S TITLE COUNTS). A row the delete marked keeps its title
     *    spoken for, so a Restore can never find its own title taken by a note created while it was hidden. What that
     *    costs - a refusal about a row the panel is hiding - is answered in the refusal's second sentence, built once
     *    in {@code service/TitleGuard}.
     *
     * WHY TWO STATEMENTS AND NOT ONE WITH A MAYBE-ARGUMENT: a create has no row of its own to exclude, a rename does -
     * and a rename that keeps the title it already has must not clash with itself. A `(:excludeId IS NULL OR …)`
     * argument would hide that difference inside one statement and make the create half unprovable on its own. Two
     * statements say which write is being made, which is also what lets a test pin the exclusion as an argument.
     *
     * THESE ARE READS, NOT WRITES: no `@Modifying`, no flags, no counter, nothing stamped, nothing written - and the
     * family {@code GuardedWriteClearingTest} counts is unchanged by them (it counts `@Modifying` statements, and this
     * file still carries six).
     */
    /**
     * P5.1 row 5 commit 3 (docs/P5.1-PLAN.md section 3.5's filter scope, which counts both title reads among the 24
     * declared things, and section 3.7 Q1): the title rule is read by a CALLER now.
     *
     * **WHAT THIS CHANGES ABOUT THE RULE ITSELF, and it is named here because section 3.7 never says it.** Q1(a) says a
     * note row is visible to its owner only, and a rule about a title is a rule about rows: filtering this read turns
     * "no two notes in one folder carry the same title" into "no two notes of one owner in one folder carry the same
     * title", which lets two accounts put identically-titled notes in the same folder. The alternative - leaving this
     * read unfiltered - refuses a caller's create with 409 about a row the caller cannot see, cannot rename, cannot move
     * and cannot delete, with no action available at all. That dead end is the reason the filter is the default taken
     * here, and the consequence (a folder that can hold two notes of the same title belonging to two accounts, and
     * {@code service/TitleGuard}'s second sentence about a marked row of ANOTHER account becoming unreachable as an
     * explanation) is recorded in docs/P5.1-PLAN.md as a consequence of Q1(a) needing your word, not as a defect in
     * this statement.
     *
     * MEASURED BEFORE THE FILTER ({@code p6_r30_out.txt}): no folder of this database holds two notes of one exact
     * title, and no marked note shares a title with a live one - 0 rows answered by both halves of that measurement. So
     * the same thing the 2026-10-25 active-flag measurement said about the lists holds about this rule: it changes no
     * answer this application gives today, only answers a second account's write would otherwise have created.
     *
     * What is NOT changed by this predicate, pinned in {@code repository/TitleUniquenessRuleTest}: still PER FOLDER, still
     * exact case (no {@code lower}, no {@code upper}, no {@code trim}), still NO {@code active} filter - a marked row's
     * title still counts - and the create half still names no identifier.
     *
     * **THE WORD THAT WAS OWED IS GIVEN** (2026-11-01 ~22:1x, docs/P5.1-PLAN.md section 10 ruling 2, your words
     * "Titles are unique per folder and per owner"). The consequence this paragraph named as needing your word is the
     * rule now: one folder may hold two notes of one exact title, one per account, and a clash is always a row the
     * caller can see, rename, move or delete - the only refusal this application writes that the refused caller can act
     * on. {@code TitleUniquenessRuleTest} now pins the predicate as the fourth part of the rule instead of leaving it a
     * default, and {@code NoteOwnershipAcceptanceTest} pins both halves as ANSWERS on the measured titles.
     */
    @Query("SELECT n FROM Note n WHERE n.parentNotenodeId = :parentNoteNode AND n.title = :title "
            + "AND n.ownerId = :caller")
    List<Note> findNotesHoldingTitle(@Param("parentNoteNode") UUID parentNoteNode, @Param("title") String title,
            @Param("caller") String caller);

    /** The rename half of the read above, with the row being renamed excluded by identifier. */
    @Query("SELECT n FROM Note n WHERE n.parentNotenodeId = :parentNoteNode AND n.title = :title "
            + "AND n.id <> :excludeNoteId AND n.ownerId = :caller")
    List<Note> findNotesHoldingTitleOtherThan(@Param("parentNoteNode") UUID parentNoteNode,
            @Param("title") String title, @Param("excludeNoteId") UUID excludeNoteId,
            @Param("caller") String caller);

    /**
     * P5.1 ASK 10 commit 2 (2026-11-02, ruling A6, the owner's word "a"): DOES THIS CALLER HAVE A NOTE WITH THAT
     * IDENTIFIER - the existence question `GET /attachments/list?noteId=` asks, answered per caller for the first time.
     *
     * WHY IT IS A COUNT AND NOT `existsById`. The inherited `existsById` of `JpaRepository` cannot be given a predicate
     * - it is the half of this schema's reach row 5 commit 5 wrote `service/OwnershipGuard` for - and ruling A6 makes
     * this existence question caller-scoped, so the question needs a statement. `SELECT count(n)` is the JPQL that is
     * never ambiguous about what it answers; the comparison against zero belongs in the service that asks the question,
     * which is the same split {@code NoteNodeRepository#countActiveRoots} and {@code
     * NoteNodeMoveService#countMovedFolderOnTheParentsAbove} use.
     *
     * MARKED NOTES COUNT, deliberately (ruling A6: "marked notes of your own account stay included so the row 7 ruling
     * survives", beside row 7's own answer 3 (a), "the link is still available because it can be reused in other
     * notes"). A marked note exists, it keeps its links and its pictures have to keep rendering for the restore that
     * may bring it back; an `active` filter here would answer "no such note" about a note the caller is looking at.
     *
     * WHAT IT ANSWERS FOR A CALLER THE CREDENTIALS NAME NOBODY: zero, and the address answers its 404. A predicate on
     * a value nothing matches is the fail-closed answer every other read of this application gives that case.
     *
     * THE CONSEQUENCE, named because it is a status answer changing: a `noteId` belonging to ANOTHER account now
     * answers the same 404 an absent `noteId` answers. Before this commit a foreign note was answered with its own
     * attachment rows (measured: 200 with five rows for `notenodedemo`'s `1f5c5d2c-…`, as `notenodeallowed`,
     * `C:/msys64/tmp/p6_r209_out.txt`); now it is refused, and the refusal does not say whether the note exists.
     */
    @Query("SELECT count(n) FROM Note n WHERE n.id = :noteId AND n.ownerId = :caller")
    long countNotesOfCaller(@Param("noteId") UUID noteId, @Param("caller") String caller);


    /**
     * EVERY GUARDED WRITE OF BOTH TABLES NAMES ITS CALLER NOW (2026-10-30, docs/P5-PLAN.md section 2 item 28, your
     * answer "C" - BOTH TABLES in one pass, and your answer 4 - EVERY WRITE CASE). The two columns
     * `p5_19_restoreVersionWhoAndWhen.SQL` gave to `note` are given to `notenode` by
     * `p5_20_everyWriteNamesItsCaller.SQL`, and every guarded statement here (the rename, the whole-row edit, the
     * version restore, the marking delete, the un-marking restore, the parent move) writes them beside the values it
     * already wrote. WHY BOTH TABLES: a folder is renamed, moved, marked inactive and brought back by the same family
     * of writes a note is, and the same words meaning two things in one schema is the mistake this schema has already
     * been caught making (`revision` on a row beside `version_id` in the history chain). `create_date` stays out of
     * every one of these lists, for the reason `editNoteRow` carries.
     *
     * **AND EVERY ONE OF THEM IS NOW JUDGED AGAINST ITS OWNER (2026-11-01, P5.1 row 5 commit 3: `AND n.ownerId = :caller`
     * in the WHERE of all six, and NOTHING added to any SET list).** A write may change a row that is the caller's; a
     * write may not take over a row that is somebody else's, and the two facts are kept apart the way `dd00a8b` kept
     * them - the SET lists name title, content, parent, flags, the who and the counter, and never `owner_id`. Judging
     * ownership inside the statement is how every refusal of these two tables already works (your word "all of them" for
     * the counter half, and section 3.7 Q6 for this one): Postgres re-checks the predicate after waiting for a concurrent
     * writer's lock, so the write that was not allowed answers ZERO rows and nothing was written - and no
     * `if (owner.equals(caller))` was added in front of the six, which is what Q3's "the predicate in the declared things"
     * asked for.
     *
     * **THE SHAPE A FOREIGN WRITE ANSWERS UNTIL THE GUARD HELPER LANDS, named rather than smoothed.** A statement that
     * answers zero rows is read by these services as the refusal it was written for - `service/RevisionGuard` and
     * `web/ApiProblemAdvice` say 409 "the row moved" - so between this commit and the guard helper of docs/P5.1-PLAN.md
     * section 0.2 item 4, a write onto a row that exists and is not the caller's answers 409 where Q2 rules 403. The
     * helper is what lands the ruled shape, because it judges the row the service already loaded, before the statement
     * runs; the SQL predicate stays as the second line, the one Postgres enforces whatever the Java does. Nothing on the
     * live stack answers either number yet - pid 27336 predates this code - and `C:/msys64/tmp/p6_r30_out.txt` measured
     * 0 NULL owners in both tables, so no row is caught between the two shapes today.
     */
    /**
     * `flushAutomatically` / `clearAutomatically` are on this statement NOW, on your word of 2026-10-31 (docs/P5-PLAN.md
     * section 5, "A successful note rename ANSWERS with the row as it was BEFORE that rename"). THE DEFECT WAS READ LIVE
     * three times in the browser that day and its consequence once: the 200 body carried the title the request had just
     * replaced, the counter from before the write and the previous write's stamps, and the application's NEXT write on
     * that row then claimed that stale counter and was refused 409 by its own earlier rename. WHY THIS STATEMENT WAS THE
     * ONE LEFT OUT: the comment under `editNoteRow` below already names both the quirk and this cure ("after a bulk
     * statement the loaded instance is a copy of the PAST … and clearing is what removes it here"), and every other
     * guarded write of both repositories - the five note statements below and the four of `NoteNodeRepository`, the
     * folder rename twin `renameNodeTitle` among them - already carried both flags. This file had the fix and did not
     * put it on the rename. `clearAutomatically` is what makes the `findById` that follows a successful write answer the
     * ROW THE STATEMENT WROTE instead of the copy of the past the persistence context still holds.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Note n SET n.title = :newTitle, n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, "
            + "n.revision = :next WHERE n.id = :noteId AND n.revision = :expected AND n.ownerId = :caller")
    int renameNoteTitle(@Param("noteId") UUID noteId, @Param("newTitle") String newTitle,
            @Param("changedBy") String changedBy, @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected, @Param("next") long next, @Param("caller") String caller);

    /**
     * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your answer "all of them"): the whole-row EDIT, the write the
     * editor's Save lands on, spelled as ONE guarded statement instead of a read-then-save pair.
     *
     * WHY A STATEMENT AND NOT `save(...)`: `service/RevisionGuard` compares the claimed counter with the stored one a
     * moment before this runs, and a comparison inside one transaction is a judgement about a row another caller can
     * still be writing. Carrying the expected number into the WHERE is what makes the refusal hold in the database
     * itself: Postgres re-checks the predicate after it waits for a concurrent writer's lock, so the write that raced
     * answers zero rows and this application answers 409. `save(...)` cannot say that, and it is why none of the five
     * guarded note writes below writes through an entity any more.
     *
     * WHY `n.revision = :next` AND NOT `n.revision = :expected + 1`: arithmetic in a SET clause parses in HQL, and both
     * spellings mean the same thing; the number is added in Java so the value written is one the caller of this method
     * can read in its own test. It is a plain statement, and this repository's statements are only parsed when the
     * application boots - see the header of this file's P5.7 block.
     *
     * WHY `create_date` IS NOT IN THE SET LIST, which is behaviour preserved rather than changed: the entity maps it
     * `updatable = false` (`model/Note.java`), and Hibernate leaves a non-updatable column out of the UPDATE its `save`
     * used to issue - so an edit has never been able to move a note's creation date, whatever the body named. A bulk
     * statement is not bound by that mapping flag, so leaving the column out here is what keeps the shipped behaviour
     * instead of silently adding a new ability to rewrite a stored date.
     *
     * `clearAutomatically` is not cosmetics. Every guarded write here loads the row first, and after a bulk statement
     * the loaded instance is a copy of the PAST: without clearing, the `findById` that follows a successful write hands
     * back that old copy - the row with the title it used to have and the revision it used to have. The rename paths
     * of both tables had that quirk before this piece (their 200 body carried the value the write had just replaced,
     * invisible only because the browser patched its own row with its own text) and clearing is what removes it here.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Note n SET n.title = :title, n.content = :content, n.parentNotenodeId = :parentNotenodeId, "
            + "n.active = :active, n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, "
            + "n.revision = :next WHERE n.id = :noteId AND n.revision = :expected AND n.ownerId = :caller")
    int editNoteRow(@Param("noteId") UUID noteId,
            @Param("title") String title,
            @Param("content") String content,
            @Param("parentNotenodeId") UUID parentNotenodeId,
            @Param("active") Boolean active,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);

    /**
     * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, your answers 1, 4 and 5 of this row's seven opening
     * questions): the write a VERSION RESTORE makes - the text of one saved version written back into the live note
     * row, guarded exactly like every other write of this table, and carrying the who and the when the row records.
     *
     * WHICH COLUMNS IT SETS, and that list IS the ruling. {@code title} and {@code content} come from the saved state
     * that was picked (your answer 1: a restore REWRITES the note row in place rather than adding a row and keeping the
     * current one). The who and the moment join the text, and the counter moves by the one the guard already computed
     * (your answer 4: no new counter, the row's own, up by one). What is NOT in the list is the whole of your answer 5:
     * NO {@code parent_notenode_id} and NO {@code active}. A version restore does not un-mark a marked row and does not
     * move a note to another folder - the mark and the folder have their own addresses and their own meanings, and one
     * write carrying one meaning is how row 7 phrased the same rule ("a note delete touches neither the link nor the
     * file"). {@code create_date} is out for the reason {@link #editNoteRow} carries: an edit has never moved a note's
     * creation date and this write does not start.
     *
     * WHY THE EXPECTED NUMBER IS IN THE WHERE, like its five neighbours: the service has already compared the claim
     * with the stored row a moment before this runs, and a comparison inside one transaction is a judgement about a row
     * another caller can still be writing. Postgres re-checks the predicate after it waits for a concurrent writer's
     * lock, so the restore that raced answers zero rows and the caller is refused with the same 409 as a save that
     * raced. {@code clearAutomatically} for the same reason as its neighbours: the row the service loaded first is a
     * copy of the PAST, and the read back after a successful write has to answer the row this statement wrote.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Note n SET n.title = :title, n.content = :content, n.lastChangedBy = :changedBy, "
            + "n.lastChangedAt = :changedAt, n.revision = :next WHERE n.id = :noteId AND n.revision = :expected "
            + "AND n.ownerId = :caller")
    int restoreVersionRow(@Param("noteId") UUID noteId,
            @Param("title") String title,
            @Param("content") String content,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);

    /** P5.7: the mark-inactive write of a delete (docs/P5-PLAN.md section 6 row 5) - the one flag, the counter, one
     *  statement, and the expected number in the WHERE. Guarded so a delete from a window looking at an old view of the
     *  row refuses instead of marking a row someone else has since changed.
     *
     *  THE WHO ARRIVES HERE TOO (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer "C" and your answer 4
     *  "every write case"): marking a row inactive IS a write on that row - it raises the counter - so it names its
     *  caller and its moment beside the flag. A delete nobody is named for is refused before this statement is reached
     *  (`service/CallerLogin`), not written with an empty name. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Note n SET n.active = FALSE, n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, "
            + "n.revision = :next WHERE n.id = :noteId AND n.revision = :expected AND n.ownerId = :caller")
    int markNoteInactive(@Param("noteId") UUID noteId,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);

    /** P5.7: the write a restore makes, guarded like its neighbours, and it carries the PARENT as well as the flag -
     *  which is what the old `save(...)` did in one flush. A marked note that carries no folder at all is filed on the
     *  oldest active root (the ruling `fileParentlessOnRoot` carries), and a note that HAS a folder is written with the
     *  folder it already has: this statement never moves a note that was not parentless. Reached only for a row this
     *  application has judged marked - a row already active is answered 204 with NOTHING written here or before this
     *  piece (ask 8 answer (c1), 2026-10-27), and a 204 does not move a counter. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Note n SET n.active = TRUE, n.parentNotenodeId = :parentNotenodeId, "
            + "n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, n.revision = :next "
            + "WHERE n.id = :noteId AND n.revision = :expected AND n.ownerId = :caller")
    int restoreNoteRow(@Param("noteId") UUID noteId,
            @Param("parentNotenodeId") UUID parentNotenodeId,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);

    /** P5.7: the parent move, guarded like its neighbours. The parent the caller names is checked for existing by the
     *  service before this runs, and that check is unchanged: this statement decides nothing about the new parent, it
     *  decides whether THIS row is still the one the caller was looking at. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Note n SET n.parentNotenodeId = :newParentNotenodeId, n.lastChangedBy = :changedBy, "
            + "n.lastChangedAt = :changedAt, n.revision = :next "
            + "WHERE n.id = :noteId AND n.revision = :expected AND n.ownerId = :caller")
    int moveNoteToParent(@Param("noteId") UUID noteId,
            @Param("newParentNotenodeId") UUID newParentNotenodeId,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);

    /**
     * FULL TEXT SEARCH (`GET /notes/search`), active rows only, for the same reason as the list above.
     *
     * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2): this query used to hand the typed text straight to the
     * Postgres query parser. That parser reads `&`, `!`, `(`, `|`, `AND`, `OR`, `<>` and `<->` as ITS OWN operators,
     * so anything typed into the search box that is not a well-formed expression of that language failed. Measured
     * read-only against this database before the change (`C:/msys64/tmp/p24_psql.sh`, no write): the four strings the
     * gate names - `&`, `!`, `(`, `a AND b` - answer `ERROR: syntax error in tsquery` / `ERROR: no operand in tsquery`,
     * and so does a plain two-word phrase like `quick tutorial`, because a space is not an operator in that language
     * either. An error inside a repository read is what the user saw as a 500.
     *
     * WHAT IT DOES NOW. `websearch_to_tsquery` is Postgres' own "this is text a human typed" parser: it never raises
     * for junk, it treats an unquoted run of words as words to find, and it keeps the quoted-phrase and the OR and NOT
     * conveniences a search box can use. Same measured set, same read-only runner: `&`, `!`, `(` answer an EMPTY query
     * (no lexeme, so no row, so a 200 with `[]` instead of a 500), `a AND b` and `a b` answer `'b'` because `a` is a
     * stop word of the english configuration, `"quick brown"` answers `'quick' <-> 'brown'`, and `quick tutorial`
     * answers the row titled "Quick Tutorial". Measured 2026-10-29, in this file's own words.
     *
     * THE TWO THINGS THAT CAME WITH IT, both named rather than slipped in.
     *  1. ORDER BY relevance. `ts_rank` puts the row that matches hardest first, then the newest first for a tie.
     *     Before this there was NO ORDER BY at all, so the answer came back in whatever order the scan produced.
     *     P5.10 (2026-10-29) added a third key, `n.id`: a paged read asks for rows 0-49 and then 50-99, and an order
     *     that is not total lets the database put the same row on both pages or on neither.
     *  2. A SNIPPET. `ts_headline` returns a short window of `title || ' ' || content` around the match with the matched
     *     words wrapped in `<b>` / `</b>`. The window is data for the caller to PRINT, never to inject: the frontend
     *     splits on those two markers and renders plain text, so a note whose own content contains markup cannot put
     *     markup into the page. One fragment only (`MaxFragments=1`), 25 words, at least 3.
     *
     * WHY THIS METHOD ANSWERS ROWS INSTEAD OF NOTES. The snippet is not a column of `note`, and an entity mapping
     * cannot carry a value that is not a column. The columns are therefore named one by one - `id`, `title`,
     * `content`, `parent_notenode_id`, `create_date`, `active`, then the snippet - in that order, and
     * `NoteService.searchNotes` is the one place that reads those seven slots and hands them to
     * `com.notenode.backend.dto.NoteSearchResult`. The first six are the six keys this address has answered since
     * before P1; the seventh is new. Nothing about the six changed.
     *
     * CORRECTED FORWARD 2026-11-01 (P5.1 row 5, docs/P5.1-PLAN.md section 3.8): the paragraph above says SEVEN slots and
     * lists six columns plus the snippet, and the statement below answers EIGHT - `n.revision` was put between the six
     * and the snippet at P5.7 (2026-10-30), which `service/NoteService#toSearchResult` names and this header did not.
     * The paragraph is left as it was written and the count is corrected here, on the rule that a stale reading is
     * answered forward. The eighth slot matters to row 5 for one reason: an owner column could travel into this read as a
     * ninth, and it does not - `:caller` appears in the WHERE of both halves and in no SELECT list, so nothing about the
     * eight slots, their order or `NoteSearchResult`'s eight members moves in this commit, and
     * `repository/NativeReadProjectionTest` keeps this statement pinned OUTSIDE its projection rule for the same reason
     * it always did (`Page<Object[]>`, no entity built out of the ResultSet).
     *
     * THE OWNER PREDICATE (section 3.7 Q1 and Q5, taken): one sentence covers every note list - the tree, the trash and
     * this search - so a search hit cannot reach a row the caller does not own. Measured on this database
     * (`C:/msys64/tmp/p6_r30_out.txt`): 15 active rows carry a non-null `search_vector`, 14 of them `notenodedemo`'s and 1
     * `notenodeallowed`'s, and the saved pair's own query (`documentation`) answers 0 rows for both accounts - so the
     * filter changes no answer this application gives today on that address, and changes every answer a second account's
     * query would otherwise have got.
     *
     * RE-POINTED AT P5.10 (2026-10-29), because P5-PLAN section 3 says a written reading that a measurement disproves is
     * corrected as you go. The sentence that used to sit at the end of the paragraph above claimed the saved shape pair
     * for `/notes/search?query=documentation` - 2 bytes, `[]` - does not move. It moved: this read is paged, so the body
     * is a page object whose `content` is `[]` and whose `totalElements` is 0, and the pair the next comparison starts
     * from is the one that piece took.
     *
     * WHAT `lang` MEANS HERE. It is a column, not a constant: every row of this database carries `english`, and the
     * same configuration is what the `notes_search_update` trigger used to build `search_vector`. A row whose `lang`
     * were NULL would answer nothing here, exactly as it did before this change.
     */
    @Query(value = "SELECT n.id, n.title, n.content, n.parent_notenode_id, n.create_date, n.active, n.revision, "
            + "ts_headline(n.lang, n.title || ' ' || n.content, websearch_to_tsquery(n.lang, :query), "
            + "'StartSel=<b>,StopSel=</b>,MaxWords=25,MinWords=3,MaxFragments=1') "
            + "FROM note n "
            + "WHERE n.search_vector @@ websearch_to_tsquery(n.lang, :query) AND n.active = TRUE "
            + "AND n.owner_id = :caller "
            + "ORDER BY ts_rank(n.search_vector, websearch_to_tsquery(n.lang, :query)) DESC, n.create_date DESC, n.id",
            countQuery = "SELECT count(*) FROM note n "
            + "WHERE n.search_vector @@ websearch_to_tsquery(n.lang, :query) AND n.active = TRUE "
            + "AND n.owner_id = :caller",
            nativeQuery = true)
    Page<Object[]> searchNote(@Param("query") String query, Pageable pageable, @Param("caller") String caller);

}
