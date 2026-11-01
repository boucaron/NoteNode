package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.util.LinkedHashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;

/*
 * P5.1 row 5 commit 3 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1, Q2, Q5, Q6 and Q7, your word "All recommended") -
 * THE OWNERSHIP PREDICATE, READ OUT OF THE SHIPPED STATEMENTS AND PINNED, in the same idiom
 * {@code repository/NativeReadProjectionTest} and {@code repository/GuardedWriteClearingTest} use: read a fact out of the
 * text the framework itself acts on, and refuse a drift.
 *
 * WHY A FILE OF ITS OWN AND NOT A ROW IN ANOTHER. The rule this pins is not a projection rule and not a counter rule;
 * it is the sentence "a note row is visible to its owner only, and a write may not take over a row". Nothing else in
 * this suite reads a WHERE clause. A rule with no guard is a rule that lives in a commit message, and this phase has
 * already been caught once - 2026-10-30, the folder tree walk - believing a rule travelled with a statement that had
 * left it behind.
 *
 * WHAT THIS CAN PROVE: that a declared statement carries the predicate, in the half it must carry it in, and that no SET
 * list of any guarded write names an owner column, which is the half that keeps "a write that only edits a row does not
 * take it over" from being a sentence in prose. WHAT IT CANNOT PROVE: that the predicate matches anything, that it
 * matches the RIGHT rows, or what any address answers with it. A mocked repository never runs a statement (the header of
 * {@code NativeReadProjectionTest} says so, and there is still no `@DataJpaTest` or `@SpringBootTest` in this suite), and
 * the live half of this phase waits on the restart docs/P5.1-PLAN.md section 0.2 item 1 asks for.
 */
class OwnerPredicateRuleTest {

    private static final String PREDICATE_JPQL = "n.ownerId = :caller";
    private static final String PREDICATE_SQL = "n.owner_id = :caller";

    /** THE FIVE NOTE READS that answer a list, plus the search read: every one of them carries the predicate. */
    private static final Map<String, String> NOTE_READS_IN_SCOPE = new LinkedHashMap<>();

    static {
        NOTE_READS_IN_SCOPE.put("findAllByParentNoteNodeId", PREDICATE_JPQL);
        NOTE_READS_IN_SCOPE.put("findTrashNotes", PREDICATE_JPQL);
        NOTE_READS_IN_SCOPE.put("findNotesHoldingTitle", PREDICATE_JPQL);
        NOTE_READS_IN_SCOPE.put("findNotesHoldingTitleOtherThan", PREDICATE_JPQL);
        NOTE_READS_IN_SCOPE.put("searchNote", PREDICATE_SQL);
    }

    private static String valueOf(Method statement) {
        Query query = statement.getAnnotation(Query.class);
        assertTrue(query != null, statement.getName() + " is expected to be a declared @Query");
        return query.value();
    }

    private static String countOf(Method statement) {
        Query query = statement.getAnnotation(Query.class);
        return query == null ? "" : query.countQuery();
    }

    private static Method read(String name) {
        for (Method method : NoteRepository.class.getMethods()) {
            if (method.getName().equals(name)) {
                return method;
            }
        }
        throw new AssertionError("NoteRepository declares no " + name
                + " - the read this rule is written about is gone from the file that owns it");
    }

    /** EVERY NOTE LIST CARRIES ITS OWNER PREDICATE, in the half a reader would otherwise forget: the count. */
    @Test
    void everyNoteListReadCarriesTheOwnerPredicateInBothOfItsHalves() {
        for (Map.Entry<String, String> entry : NOTE_READS_IN_SCOPE.entrySet()) {
            Method statement = read(entry.getKey());
            String predicate = entry.getValue();

            assertTrue(valueOf(statement).contains(predicate),
                    entry.getKey() + " answers rows of a note list without naming their owner - Q1(a) says a note row is"
                            + " visible to its owner only, and this file is the only place that sentence is code: "
                            + valueOf(statement));

            String count = countOf(statement);
            if (!count.isEmpty()) {
                assertTrue(count.contains(predicate),
                        entry.getKey() + " counts a set its page half filters by owner: the total beside a page would be"
                                + " a number about every owner's rows while the page names one owner's: " + count);
            }
        }
    }

    /** THE SEARCH READ ANSWERS EIGHT SLOTS AND NO MORE: the owner travels in the WHERE, never into the projection. */
    @Test
    void theSearchReadCarriesTheCallerInItsFilterAndNotInItsColumnList() throws Exception {
        Method search = NoteRepository.class.getMethod("searchNote", String.class,
                org.springframework.data.domain.Pageable.class, String.class);
        String value = valueOf(search);

        assertTrue(search.getAnnotation(Query.class).nativeQuery(),
                "the search read is the native one, so its column is spelled `owner_id` and not `ownerId`");
        assertFalse(value.substring(0, value.indexOf(" FROM ")).contains("owner"),
                "the search read's column list gained no owner slot - eight slots, in the order"
                        + " service/NoteService#toSearchResult names them, and a ninth would be a new member of"
                        + " dto/NoteSearchResult nobody ruled: " + value);
    }

    /** EVERY ATTRIBUTE THE OWNERSHIP PREDICATE NAMES EXISTS ON THE MODEL the statement answers. THE REASON THIS ROW
     *  EXISTS IS THE SHAPE OF THE FAILURE: a declared query is PARSED WHEN THE APPLICATION BOOTS, not when this suite
     *  runs (the header of {@code repository/NoteRepository} says so, and every repository in this suite is a mock), so
     *  a JPQL that names `n.owner` or `n.ownerid` instead of `n.ownerId` is green here and stops the boot there - and
     *  the boot of this phase is the restart section 0.2 item 1 will not take without your word. This is the same
     *  mismatch {@code NativeReadProjectionTest} guards for a hand-written native projection, read on the JPQL side.
     */
    @Test
    void everyAttributeTheOwnerPredicateNamesIsAFieldOfTheModelTheStatementAnswers() throws Exception {
        for (Map.Entry<String, String> entry : NOTE_READS_IN_SCOPE.entrySet()) {
            if (entry.getValue().equals(PREDICATE_SQL)) {
                continue; // the search read is native: it names the COLUMN, and `p5_23` is what proves the column exists
            }
            assertAttributesExist(read(entry.getKey()), Note.class, entry.getKey());
        }
        for (Method method : NoteRepository.class.getMethods()) {
            if (method.isAnnotationPresent(Modifying.class)) {
                assertAttributesExist(method, Note.class, method.getName());
            }
        }
        // The four folder writes, on the same grounds: their attributes are read at the boot and not here, and commit 4
        // is about to put a caller into the WHERE of all four.
        for (Method method : NoteNodeRepository.class.getMethods()) {
            if (method.isAnnotationPresent(Modifying.class)) {
                assertAttributesExist(method, NoteNode.class, method.getName());
            }
        }
    }

    private static void assertAttributesExist(Method statement, Class<?> model, String name) throws Exception {
        String value = valueOf(statement) + " " + countOf(statement);
        java.util.regex.Matcher names = java.util.regex.Pattern.compile("n\\.([A-Za-z][A-Za-z0-9]*)").matcher(value);

        while (names.find()) {
            String attribute = names.group(1);
            try {
                model.getDeclaredField(attribute);
            } catch (NoSuchFieldException missing) {
                throw new AssertionError(name + " names `n." + attribute + "` in a statement and "
                        + model.getSimpleName() + " maps no such attribute - the suite stays green because no query is"
                        + " ever run here, and the application stops booting: " + value);
            }
        }
    }

    /** NO GUARDED WRITE OF EITHER TABLE SETS AN OWNER: a write that only edits a row leaves it owned by its owner. */
    @Test
    void noGuardedWriteOfEitherTableWritesAnOwner() {
        Class<?>[] tables = {NoteRepository.class, NoteNodeRepository.class};
        int guardedWrites = 0;

        for (Class<?> table : tables) {
            for (Method method : table.getMethods()) {
                if (!method.isAnnotationPresent(Modifying.class)) {
                    continue;
                }
                guardedWrites++;
                String value = valueOf(method);
                int setStart = value.indexOf(" SET ");
                int whereStart = value.indexOf(" WHERE ");
                if (setStart < 0 || whereStart < 0) {
                    continue; // the link wipe is a DELETE over a note's own links: no SET, no row to take over
                }
                String set = value.substring(setStart + 5, whereStart);
                assertFalse(set.contains("owner"),
                        method.getDeclaringClass().getSimpleName() + "#" + method.getName()
                                + " writes an owner in its SET list, which is a rename becoming a takeover: " + set);
            }
        }

        assertEquals(10, guardedWrites,
                "the guarded writes of the two row tables moved - re-read which of them names an owner in its WHERE");
    }

    /** THE SIX NOTE WRITES ARE JUDGED AGAINST THEIR CALLER; the four folder writes are commit 4's row, pinned as not
     *  yet carrying it so that the commit that changes it has to say so out loud. */
    @Test
    void theSixNoteWritesCarryTheOwnerInTheWhereAndTheFourFolderWritesArePinnedAsWaitingForIt() {
        int carrying = 0;

        for (Method method : NoteRepository.class.getMethods()) {
            if (!method.isAnnotationPresent(Modifying.class)) {
                continue;
            }
            String value = valueOf(method);
            assertTrue(value.substring(value.indexOf(" WHERE ")).contains(PREDICATE_JPQL),
                    "the note write " + method.getName() + " guards its row by counter and not by owner, so a caller"
                            + " holding the right counter could overwrite a row that is not theirs: " + value);
            carrying++;
        }

        assertEquals(6, carrying, "the six guarded note writes of Q6's family moved");

        int folderCarrying = 0;
        for (Method method : NoteNodeRepository.class.getMethods()) {
            if (method.isAnnotationPresent(Modifying.class)
                    && valueOf(method).contains(PREDICATE_JPQL)) {
                folderCarrying++;
            }
        }

        assertEquals(0, folderCarrying,
                "the folder writes now carry the owner predicate - which is P5.1 commit 4 (docs/P5.1-PLAN.md section 0.2"
                        + " item 3) landing: re-read this row, name the commit that moved it, and read Q1(a)'s other half"
                        + " (a folder is readable by every role holder and writable only by its owner) back against it");
    }

    /** NO ORDER KEY MOVED, because ASK 9 is still open. Pinned against the exact strings the reads carried before this
     *  commit: a filter that quietly changes an order is a ruling taken by accident. */
    @Test
    void noOrderByOfAnyFilteredReadWasTouchedByTheOwnerPredicate() {
        Map<String, String> orders = Map.of(
                "findAllByParentNoteNodeId", "ORDER BY n.createDate DESC, n.id",
                "findTrashNotes", "ORDER BY n.createDate DESC, n.id",
                "searchNote", "ORDER BY ts_rank(n.search_vector, websearch_to_tsquery(n.lang, :query)) DESC,"
                        + " n.create_date DESC, n.id");

        for (Map.Entry<String, String> entry : orders.entrySet()) {
            String value = valueOf(read(entry.getKey()));
            assertTrue(value.contains(entry.getValue()),
                    entry.getKey() + " changed its order alongside the owner filter - ASK 9 (the fifteen marked-row"
                            + " rulings, NULLS LAST included) is open, and an order key is yours to rule, not a side"
                            + " effect of a predicate: " + value);
        }
    }
}
