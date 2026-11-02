package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.TreeSet;

import org.junit.jupiter.api.Test;

import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.model.NoteNodeHistory;
import com.notenode.backend.model.NoteRestore;

import jakarta.persistence.Column;
import jakarta.persistence.Id;
import jakarta.persistence.Transient;
import org.springframework.data.jpa.repository.Query;

/*
 * THE LIVE FAILURE THIS FILE EXISTS FOR (2026-10-30, docs/P5-PLAN.md section 2 item 28, the piece "EVERY WRITE NAMES
 * ITS CALLER"). The piece gave `NoteNode` two mapped columns, `last_changed_by` and `last_changed_at`. The folder-tree
 * read - `NoteNodeRepository#findAllActiveNodesSortedByCreateDate` - is the one read in this application that lists its
 * columns BY HAND inside a `WITH RECURSIVE` walk and then has the framework build an ENTITY out of the answer. The hand-
 * written list still carried six columns while the model mapped eight, and the live stack answered
 * `org.postgresql.util.PSQLException: The column name last_changed_at was not found in this ResultSet` for
 * `GET /notenodes/active` - three times in `logs/backend.log` at 18:36:33, found by the owner's browser, NOT by the
 * suite: the suite was green at 308 rows and stayed green through the whole broken hour, because every repository in
 * it is a MOCK and a mock never runs a statement, and there is no `@SpringBootTest` or `@DataJpaTest` anywhere in
 * `src/test` (measured by grep). A mocked suite cannot catch a projection that no longer matches a model, so this file
 * catches it another way: it reads each hand-written statement's OWN text and each model's OWN annotations and refuses
 * a mismatch between them.
 *
 * WHAT THIS CAN PROVE, and it is worth saying because it is narrow: that the column list a statement writes out covers
 * every column the entity it answers maps. That is a fact about two texts in this repository, checked without a
 * database. WHAT IT CANNOT PROVE: that the statement runs, that the database has those columns, that the walk reaches
 * the rows the tree shows, or what any address answers - all of that is a live reading, which this piece reads against
 * the running stack. It is a guard against drift, not a substitute for the live reading that found this.
 *
 * WHICH READS ARE INSIDE THE RULE, read out rather than assumed. SEVEN `@Query(nativeQuery = true)` statements exist in
 * this application's repositories (re-counted 2026-10-30 when the folder move of docs/P5-PLAN.md item 26 added one). FIVE
 * of them answer entities and are covered below. The SIXTH, `NoteRepository#searchNote`, answers `Page<Object[]>` - no
 * entity is built from its ResultSet, which is why its hand-written column list (it carries `ts_headline(...)`, which no
 * entity could map) needs no `last_changed_*` and is pinned as OUTSIDE the rule in its own row. The SEVENTH,
 * `NoteNodeRepository#countMovedFolderOnTheParentsAbove`, added the same day by your ruling 3 (option b) on the folder
 * move, answers `long` - one `count(*)` over a `WITH RECURSIVE` walk of the parents above a target - and is pinned as
 * OUTSIDE the rule in its own test below for the same reason: nothing here builds an entity out of its ResultSet, so
 * there is no column list of `NoteNode` for it to drift from. So nobody reads this file as a wider guarantee than it
 * gives: the rule reaches a hand-written projection that builds a row, and it is checked statement by statement.
 */
class NativeReadProjectionTest {

    /** The columns a model maps, read off its own annotations. Never typed by hand here: a list typed by hand is the
     *  same kind of drift this file exists to catch. */
    private static Set<String> mappedColumns(Class<?> model) {
        Set<String> columns = new LinkedHashSet<>();

        for (Field field : model.getDeclaredFields()) {
            if (field.isSynthetic() || Modifier.isStatic(field.getModifiers()) || Modifier.isTransient(field.getModifiers())) {
                continue;
            }
            if (field.isAnnotationPresent(Transient.class)) {
                continue;
            }

            Column column = field.getAnnotation(Column.class);
            if (column != null && !column.name().isEmpty()) {
                columns.add(column.name());
            } else if (column != null || field.isAnnotationPresent(Id.class)) {
                // No explicit name: JPA names the column after the field. `NoteNode.id` and `NoteNode.name` are both
                // spelled this way in the model, and the tree walk spells them the same way in SQL.
                columns.add(field.getName());
            }
        }

        return columns;
    }

    /** The column names one projection of one statement names, `n.` prefixes removed. */
    private static Set<String> projection(String chunk, String statementName) {
        String text = chunk.trim();
        int select = text.indexOf("SELECT ");
        if (select < 0) {
            throw new AssertionError(statementName + ": no SELECT found in this leg - the claim being made is about a "
                    + "hand-written projection and it cannot be read out of this text");
        }

        int from = text.indexOf(" FROM ", select);
        if (from < 0) {
            throw new AssertionError(statementName + ": no FROM after the SELECT in this leg");
        }

        Set<String> names = new LinkedHashSet<>();
        for (String column : text.substring(select + "SELECT ".length(), from).split(",")) {
            String name = column.trim().replaceFirst("^\\w+\\.", "");
            if (!name.isEmpty()) {
                names.add(name);
            }
        }

        return names;
    }

    /** The three projections of the folder walk: the anchor rows, the recursive rows, and the read of the walk itself. */
    private static String[] splitWalk(String value) {
        int union = value.indexOf(" UNION ALL ");
        int readOfWalk = value.indexOf(") SELECT * FROM tree");
        assertTrue(union > 0 && readOfWalk > union,
                "this claim is written over an anchor leg, a recursive leg and `SELECT * FROM tree`, and it cannot be "
                        + "read out of a statement shaped differently - re-read this file if the walk changes shape");

        return new String[] {
                value.substring(0, union),
                value.substring(union + " UNION ALL ".length(), readOfWalk),
                value.substring(readOfWalk + 1),
        };
    }

    private static String valueOf(Method statement) {
        Query query = statement.getAnnotation(Query.class);
        assertTrue(query != null && !query.value().isEmpty(),
                statement.getName() + " carries no @Query value to read - this row is about a hand-written statement");
        assertTrue(query.nativeQuery(),
                statement.getName() + " is not a native statement: the framework writes its own column list for a "
                        + "JPQL read, so the projection rule does not apply to it and this row must not pretend it does");
        return query.value();
    }

    /**
     * THE ONE THAT BROKE. Both legs of the folder walk, each checked against the model's own mapped columns, plus the
     * last projection of the statement (`SELECT * FROM tree`) - which is the mechanism: the entity is built from the
     * walk's own columns, so a column missing from a leg is a column missing from the ResultSet.
     */
    @Test
    void theFolderTreeWalkProjectsEveryColumnTheFolderModelMapsInBothOfItsLegs() throws Exception {
        Method statement = NoteNodeRepository.class.getMethod("findAllActiveNodesSortedByCreateDate",
                org.springframework.data.domain.Pageable.class, String.class);
        String value = valueOf(statement);
        Set<String> mapped = mappedColumns(NoteNode.class);

        assertEquals(9, mapped.size(),
                "NoteNode maps NINE columns now (id, name, parent_id, create_date, active, revision, the who and the "
                        + "when that piece added, and the `owner_id` column `setup/sql/p5_23_ownerIsTheLogin.SQL` put on "
                        + "the table on 2026-11-01, which `model/NoteNode` maps since P5.1 row 5) - this file says out "
                        + "loud that the number is a claim about the model and has to be re-read rather than nudged, so "
                        + "the re-reading is recorded here: the claim that broke was true, and both legs of the walk "
                        + "were carried to nine columns to make it green again.");

        String[] legs = splitWalk(value);
        assertEquals(3, legs.length, "the walk is an anchor leg, a recursive leg and the read of the walk itself");

        Set<String> anchor = projection(legs[0], "the anchor leg");
        Set<String> recursive = projection(legs[1], "the recursive leg");
        Set<String> walkRead = projection(legs[2], "the read of the walk");

        assertEquals(new TreeSet<>(mapped), new TreeSet<>(anchor),
                "the anchor leg of the folder walk does not carry every column NoteNode maps - and a column missing "
                        + "here is the live failure this file was written for");
        assertEquals(new TreeSet<>(mapped), new TreeSet<>(recursive),
                "the recursive leg carries the same list or the rows UNDER a folder answer with the same missing column");
        assertEquals(Set.of("*"), walkRead,
                "the walk is read with `SELECT *`, which is what makes the two legs above the whole story");

        // The count half of the same @Query is NOT entity-mapped: it asks the walk for one number. Pinned so a reader
        // knows the two statements are deliberately different, and so nobody "fixes" the count by copying columns into
        // a statement that never builds a row out of them.
        String countQuery = statement.getAnnotation(Query.class).countQuery();
        assertTrue(countQuery.contains("SELECT count(*) FROM tree"),
                "the count of this paged walk is written out over the same walk and asks for a number only");
        assertFalse(countQuery.contains("last_changed"),
                "the count needs no column of the row it counts");
    }

    /**
     * THE OTHER FOUR HAND-WRITTEN READS THAT ANSWER AN ENTITY, each read the same way. The rule is one rule, and a rule
     * checked on the one statement that happened to break is a rule that will break again somewhere else.
     */
    @Test
    void everyOtherHandWrittenReadThatAnswersAnEntityCoversEveryColumnThatEntityMaps() throws Exception {
        checkCovers(NoteHistoryRepository.class.getMethod("findAllByNoteId", java.util.UUID.class,
                org.springframework.data.domain.Pageable.class, String.class), NoteHistory.class);
        checkCovers(NoteNodeHistoryRepository.class.getMethod("findAllByNoteNodeId", java.util.UUID.class,
                org.springframework.data.domain.Pageable.class, String.class), NoteNodeHistory.class);
        checkCovers(NoteRestoreRepository.class.getMethod("findRestoresOfNote", java.util.UUID.class,
                org.springframework.data.domain.Pageable.class, String.class), NoteRestore.class);
        // The attachment read spells its projection `a.*`, so it cannot drift at all - which is the other half of the
        // same ruling: either write `*`, or write every column the model maps. ASK 10 commit 2 (2026-11-02) moved this
        // row's METHOD LOOKUP as well as the read it pins: the statement gained its caller (`:caller` beside
        // `:noteId`, ruling A5), and a `getMethod` that names the old parameter list does not find the read at all - it
        // fails this class, which is the point of naming a signature here rather than looking it up by name alone.
        // `mappedColumns(NoteAttachment.class)` now carries `owner_id`, and `a.*` covers it without a column list.
        checkCovers(NoteAttachmentRepository.class.getMethod("findAllActiveForNote", java.util.UUID.class,
                String.class, org.springframework.data.domain.Pageable.class), NoteAttachment.class);
    }

    private static void checkCovers(Method statement, Class<?> model) {
        Set<String> mapped = mappedColumns(model);
        Set<String> written = projection(valueOf(statement), statement.getName());

        if (written.contains("*")) {
            assertEquals(Set.of("*"), written,
                    statement.getName() + " projects the whole row with `*`, which is the other way this rule is kept "
                            + "- and a projection that mixes `*` with named columns is the drift this file refuses");
            return;
        }

        assertEquals(new TreeSet<>(mapped), new TreeSet<>(written),
                statement.getName() + " answers a " + model.getSimpleName() + " built from its ResultSet, so its "
                        + "hand-written column list must carry every column that model maps");
    }

    @Test
    void everyOtherHandWrittenReadByNameAndModelIsCheckedAboveAndTheSearchReadIsOutsideTheRule() throws Exception {
        // The boundary of the claim, pinned rather than left to a reader's guess: `searchNote` is the sixth native
        // statement and it answers Page<Object[]>, which is why it carries a ts_headline expression no entity maps and
        // why `note.last_changed_by` / `note.last_changed_at` are NOT required in its column list.
        Method search = NoteRepository.class.getMethod("searchNote", String.class,
                org.springframework.data.domain.Pageable.class, String.class);
        String returnType = search.getGenericReturnType().toString();
        assertTrue(returnType.contains("Object[]"),
                "searchNote answers " + returnType + ", not an entity - the projection rule above does not reach it, "
                        + "and this file does not claim it does");

        String value = valueOf(search);
        assertFalse(value.contains("last_changed"),
                "and nothing about this piece's two new note columns travels into that read");

        // `Note` really does map the two columns, so the note-side reads that DO build entities from a ResultSet
        // (every one of them JPQL, which is what the two rows above prove statement by statement) carry them without a
        // hand-written list. Pinned here because the failure this file guards is a model/read mismatch, and the model
        // half of it must stay visible.
        Set<String> noteMapped = mappedColumns(Note.class);
        assertTrue(noteMapped.contains("last_changed_by") && noteMapped.contains("last_changed_at"),
                "Note maps the who and the when - measured from its own annotations, not from this file");
    }

    /**
     * THE SEVENTH NATIVE STATEMENT, pinned the way `searchNote` is pinned: OUTSIDE the projection rule, and named as
     * outside rather than left to a reader to work out. It is the loop guard of the folder move (docs/P5-PLAN.md item
     * 26, your ruling 3, answer b - "one native `WITH RECURSIVE` statement walking the target's ancestors"), and this
     * file can read its TEXT and nothing else: that it is native, that it walks parents rather than a subtree, that it
     * bounds its own depth, and that what it answers is one number.
     *
     * WHAT THIS ROW CANNOT PROVE, said in the same words `service/NoteNodeMoveServiceTest` says it: no statement runs
     * here and no database is in the room. What the direction is ANSWERED by is a reading of the running stack, and on
     * 2026-10-31 it was read that way - and it is what found the direction wrong (see the paragraph this row pins, and
     * `repository/NoteNodeRepository`'s own account of it): the same `WITH RECURSIVE` body read as a pure
     * `SELECT count(*)` against the live `notenode` table, target and moved named in both orders, gave 1-and-0 with the
     * join this file used to pin and 0-and-1 with the join it pins now; and the shipped shape was read through the live
     * address too, where a move of `child` into the folder it already hangs under answered 409 with the LOOP sentence.
     * What is STILL unread anywhere in this suite: a cycle already in the data reaching the depth bound (no cycle exists
     * in the dev tree - read 2026-10-31: 7 folder rows, a rooted walk reaches 7 of 7, no move ever stamped), and the
     * true-loop case sent through the address as a WRITE, which would put a ring in the dev tree to prove a guard - the
     * count readings above show which side the statement answers without writing one.
     */
    @Test
    void theFolderMoveGuardIsTheSeventhNativeStatementAnswersANumberAndIsOutsideTheProjectionRule() throws Exception {
        Method guard = NoteNodeRepository.class.getMethod("countMovedFolderOnTheParentsAbove",
                java.util.UUID.class, java.util.UUID.class, int.class);

        String value = valueOf(guard);

        assertTrue(guard.getGenericReturnType().toString().contains("long"),
                "the guard answers " + guard.getGenericReturnType() + ", not an entity - which is why the column list "
                        + "above does not reach it and why this row exists instead of a `checkCovers` call");
        assertTrue(value.contains("WITH RECURSIVE"),
                "your ruling 3 chose ONE native recursive statement for this guard; a JPQL read could not walk a parent "
                        + "chain at all, and the statement below is the ruling");
        // THE DIRECTION, pinned as the ruling's own word - and RE-TAKEN 2026-10-31 because the text this row used to pin
        // contradicted the sentence attached to it. It pinned `ON n.parent_id = g.id`, which adds rows whose PARENT is the
        // current row: a walk DOWN into the target's subtree, the mirror-image question, while its own message claimed
        // the walk goes up. The join below adds the row whose IDENTIFIER is the current row's PARENT, which is the chain
        // upward the ruling names. Both directions were then read against the live table (1-and-0 shipped, 0-and-1
        // corrected); see `repository/NoteNodeRepository` for what the shipped shape cost and for why no mocked row of
        // this suite could have seen it.
        assertTrue(value.contains("INNER JOIN move_guard g ON n.id = g.parent_id"),
                "the walk goes UP from the target - if it ever changes to walking down, this row fails and the cost is "
                        + "re-read, not assumed (which is exactly what happened on 2026-10-31)");
        assertTrue(value.contains("WHERE id = :targetId"),
                "the walk starts ON the folder the move would land in, which is why 'move a folder into itself' needs no "
                        + "statement of its own: it is the first row of this walk");
        assertTrue(value.contains("g.depth < :maxDepth"),
                "the walk is bounded: PostgreSQL 16 gives a recursive walk no cycle detection of its own, so an existing "
                        + "cycle would send this guard round the same rows for ever without this clause");
        assertTrue(value.endsWith("SELECT count(*) FROM move_guard WHERE id = :movedId"),
                "what comes back is one number - the moved folder, found or not found on the chain above the target");
        assertFalse(value.contains("last_changed"),
                "and nothing of the who-and-the-when travels into a statement that never maps a row");
        // No `active` filter, on the owner's rulings 5 and 6 being decided in the service rather than here: whether a
        // loop EXISTS is a fact about the rows, hidden or not. Pinned so a later edit does not 'helpfully' filter.
        assertFalse(value.contains("active"),
                "the guard is not a tree read and does not keep active rows: a marked folder still carries its "
                        + "parent_id, and a loop that only exists through marked rows is a loop the day one is restored");
    }
}
