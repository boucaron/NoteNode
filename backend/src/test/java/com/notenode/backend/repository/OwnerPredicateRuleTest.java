package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.model.NoteNodeHistory;
import com.notenode.backend.model.NoteRestore;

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

    /** ALL TEN GUARDED ROW WRITES OF BOTH TABLES ARE JUDGED AGAINST THEIR CALLER - the six note twins at commit 3 and
     *  the four folder writes at commit 4 (docs/P5.1-PLAN.md section 0.2 item 3, section 3.7 Q6: the predicate in the
     *  WHERE and not as a pre-check). THE NUMBER MOVED ON PURPOSE: this row was written at 6 with the four folder
     *  writes pinned as NOT yet carrying it, so that the commit changing them had to say so out loud - commit 4 re-read
     *  it to 10 and added the folder-read half below rather than deleting the row that was crossed out. */
    @Test
    void allTenGuardedRowWritesCarryTheOwnerInTheWhereAndNoFolderReadCarriesItAtAll() {
        int carrying = 0;

        for (Class<?> table : List.of(NoteRepository.class, NoteNodeRepository.class)) {
            for (Method method : table.getMethods()) {
                if (!method.isAnnotationPresent(Modifying.class)) {
                    continue;
                }
                String value = valueOf(method);
                assertTrue(value.substring(value.indexOf(" WHERE ")).contains(PREDICATE_JPQL),
                        method.getDeclaringClass().getSimpleName() + "#" + method.getName()
                                + " guards its row by counter and not by owner, so a caller holding the right counter"
                                + " could overwrite a row that is not theirs: " + value);
                carrying++;
            }
        }

        assertEquals(10, carrying,
                "the guarded writes that name an owner in their WHERE moved - re-read which statements they are (the six"
                        + " note twins and Q6's four folder writes) and why, before moving a number");

        int folderReadsCarryingIt = 0;
        for (Method method : NoteNodeRepository.class.getMethods()) {
            Query query = method.getAnnotation(Query.class);
            if (query == null || method.isAnnotationPresent(Modifying.class)) {
                continue;
            }
            String text = query.value() + " " + query.countQuery();
            if (text.contains(PREDICATE_SQL) || text.contains(PREDICATE_JPQL)) {
                folderReadsCarryingIt++;
            }
        }

        // RE-POINTED 2026-11-02 by ROW 5 COMMIT 9 (docs/P5.1-PLAN.md section 17). The number this row pinned was 0, and
        // the sentence pinned with it was Q1(a)'s and Q6's: "a folder is visible to every role holder", because the
        // shape a folder filter produces is an owner clause at every level of the recursive walk and an account that
        // owns no folder left with an empty sidebar and nowhere to create. That is still exactly what the shape costs -
        // and the owner took it, on a live reading of what the unfiltered read answers: `C:/msys64/tmp/p6_r117_out.txt`,
        // logged in as `notenodeallowed`, `GET /notenodes/active` answering 8 folders, every one `owner=notenodedemo`,
        // the word being "it should not display at all the Tree Nodes from notenodedemo, fix that!". TWO folder reads
        // carried it after that commit - the tree walk and the trash list - and the two that did not were pinned as the
        // un-carried half in the row below, because moving them is the per-owner root ruling and that is the owner's to
        // make.
        //
        // RE-POINTED A THIRD TIME, 2026-11-02, ROW 5 COMMIT 10: the ruling was made (docs/P5.1-PLAN.md section 20, the
        // owner's words "Notes should always have a folder" and then "Fix the data, and check the schema to enforce
        // that, and also we need to update the backend and the frontend to prevent it. So everything is aligned"), and
        // the two root reads are now the third and fourth folder reads carrying it. FOUR of the five folder reads judge
        // their caller and ONE does not; the number that is not this row's to keep is pinned by name below, which is
        // how this file has always handled the exception rather than leaving a reader to count and hope.
        assertEquals(4, folderReadsCarryingIt,
                "the folder reads that judge their caller moved - re-read which four they are (`findAllActiveNodesSortedBy"
                        + "CreateDate` in both legs and both halves, `findInactiveNodesSortedByCreateDate` in page and "
                        + "count, `countActiveRoots`, `findActiveRootsByCreateDate`) and which one deliberately does NOT "
                        + "(`countMovedFolderOnTheParentsAbove`, pinned by name in the row below) before moving a number");
    }

    /** THE FOLDER TREE AND THE FOLDER TRASH CARRY THEIR CALLER IN EVERY HALF A READER WOULD OTHERWISE FORGET: the anchor
     *  leg of the walk, the recursive leg, the page and the count - and the trash's count beside its page. THE HALF THIS
     *  CANNOT PROVE is what the clause answers; that half is read off the running stack (`C:/msys64/tmp/p6_r118_out.txt`).
     *  NO ORDER KEY MOVED beside it: ASK 9 is open and an order is the owner's to rule, not a side effect of a predicate.
     */
    @Test
    void theFolderTreeWalkAndTheFolderTrashCarryTheirCallerInEveryLegAndBothHalvesAndKeepTheirOrder() throws Exception {
        Query walk = NoteNodeRepository.class
                .getMethod("findAllActiveNodesSortedByCreateDate", org.springframework.data.domain.Pageable.class,
                        String.class)
                .getAnnotation(Query.class);
        String legs = walk.value();
        String count = walk.countQuery();
        String anchor = legs.substring(0, legs.indexOf("UNION ALL"));
        String recursive = legs.substring(legs.indexOf("UNION ALL"), legs.indexOf(") SELECT * FROM tree"));

        assertTrue(anchor.contains("AND owner_id = :caller"),
                "the anchor leg - the roots the walk starts from - filters by no caller, so the caller's own root and "
                        + "every folder under it come back from somebody else's tree: " + anchor);
        assertTrue(recursive.contains("AND n.owner_id = :caller"),
                "the recursive leg filters by no caller, so a folder the caller owns hanging under a folder they do not "
                        + "is still reachable through the foreign parent above it: " + recursive);
        assertTrue(count.contains("owner_id = :caller"),
                "the count of this paged walk counts folders the caller does not own while its page names the ones they "
                        + "do - a total beside a page that belongs to a different tree: " + count);
        assertTrue(legs.contains("ORDER BY create_date DESC, id"),
                "the walk's order moved beside the filter, and no order key is mine to rule: " + legs);

        Query trash = NoteNodeRepository.class
                .getMethod("findInactiveNodesSortedByCreateDate", org.springframework.data.domain.Pageable.class,
                        String.class)
                .getAnnotation(Query.class);
        assertTrue(trash.value().contains(PREDICATE_JPQL) && trash.countQuery().contains(PREDICATE_JPQL),
                "the folder trash list carries its caller in one half and not the other: " + trash.value() + " / "
                        + trash.countQuery());
        assertTrue(trash.value().contains("ORDER BY n.createDate DESC, n.id"),
                "the trash's order moved beside the filter: " + trash.value());
    }

    /** THE TWO ROOT READS CARRY THEIR CALLER, IN THE HALF A READER WOULD FORGET AND IN THE ORDER A READER WOULD NOT
     *  EXPECT TO BE TOUCHED. NEW at row 5 commit 10 (2026-11-02, docs/P5.1-PLAN.md section 20, the owner's word "Notes
     *  should always have a folder"), on the same idiom the two rows above use - read the shipped text and refuse a
     *  drift. WHAT THIS CAN PROVE is presence: that the count of roots a deletion is judged by is the caller's count, and
     *  that the list a parentless note is filed onto is the caller's list. WHAT IT CANNOT PROVE is what either answers a
     *  live account - `C:/msys64/tmp/p6_r134_out.txt` and `p6_r137_out.txt` are the SELECT-only half (1 active root for
     *  `notenodeallowed` and 1 for `notenodedemo`, which is the measurement that made the global count protect nobody),
     *  and the HTTP half is read off the restarted stack after this commit.
     */
    @Test
    void theTwoRootReadsCarryTheirCallerAndKeepTheirOrder() throws Exception {
        Query count = NoteNodeRepository.class.getMethod("countActiveRoots", String.class).getAnnotation(Query.class);
        assertTrue(count.value().contains(PREDICATE_JPQL),
                "countActiveRoots counts every account's roots, so with one root per account the global number is 2 and "
                        + "the rule 'the last root cannot be deleted' answers false for both of them: " + count.value());
        assertFalse(count.value().contains("ORDER BY"),
                "a count grew an order key, which is a ruling arriving as a side effect: " + count.value());

        Query list = NoteNodeRepository.class
                .getMethod("findActiveRootsByCreateDate", String.class).getAnnotation(Query.class);
        assertTrue(list.value().contains(PREDICATE_JPQL),
                "findActiveRootsByCreateDate is the list `NoteService#fileParentlessOnRoot` files a parentless note onto, "
                        + "and unfiltered it hands a note of one account to a folder of another one "
                        + "(C:/msys64/tmp/p6_r133_out.txt, five of them): " + list.value());
        assertTrue(list.value().contains("ORDER BY n.createDate ASC"),
                "the root list's order moved beside the filter - oldest-first is the ruling P5.14 commit 2 made and an "
                        + "order is not this commit's to re-decide: " + list.value());
    }

    /** THE FOLDER READS THAT DO NOT CARRY A CALLER, named instead of left to a reader to count and hope. THE NAME OF
     *  THIS ROW MOVED at row 5 commit 10 because the number it names moved: it was written pinning THREE (`countActiveRoots`
     *  and `findActiveRootsByCreateDate` as the open half of the per-owner root ruling, plus the loop guard), commit 9
     *  left all three true, and this commit closes the first two. THE HALF THAT REMAINS is a different kind of read, and
     *  the reason it is left alone is written here rather than discovered later: `countMovedFolderOnTheParentsAbove` asks
     *  a fact about rows (`is the folder being moved somewhere on the chain above this target?`) - it shows nobody
     *  anything - and a loop that exists through somebody else's rows is still a loop the day one of them is restored.
     *  Renaming the row, not deleting it: what it was written to pin is still the reason it exists.
     */
    @Test
    void theFolderReadsThatJudgeNoCallerAreNamedAndNotLeftToBeGuessedAt() throws Exception {
        for (String name : List.of("countMovedFolderOnTheParentsAbove")) {
            for (Method method : NoteNodeRepository.class.getMethods()) {
                if (!method.getName().equals(name)) {
                    continue;
                }
                Query query = method.getAnnotation(Query.class);
                assertTrue(query != null, name + " is expected to be a declared @Query");
                String text = query.value() + " " + query.countQuery();
                assertFalse(text.contains(PREDICATE_SQL) || text.contains(PREDICATE_JPQL),
                        name + " gained an owner clause without its ruling being made - and the ruling it waits for is "
                                + "the per-owner root, which was made at row 5 commit 10 for the two root reads and is NOT "
                                + "made for this one, the loop guard over a folder move: " + text);
            }
        }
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

    /* ----------------------------------------------------------------------------------------
     * P5.1 ROW 5 COMMIT 8 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q4 and section 14's four asks, your words
     * "1. Keep it / 2. Yes / 3. Yes"): THE THREE HISTORY-SHAPED READS, pinned the same way - out of the shipped text.
     *
     * WHY THESE THREE AND WHY HERE. They are the third of ASK 6's five in-scope repositories and the last ruled half of
     * row 5. 0.9 measured what their absence cost, on the owner's own logged-in tab: {@code GET
     * /api/notesHistory/b84e27e5-…} answered 10 saved states of ANOTHER account's note carrying 175 characters of body
     * text, and {@code GET /api/notesVersionRestores/b84e27e5-…} answered 2 restore events of that same note
     * ({@code C:/msys64/tmp/p6_r82_out.txt}, {@code p6_r84_out.txt}). {@code /notenodesHistory} leaked nothing only because
     * no folder of this database belongs to the other account - a read filtered by luck.
     *
     * THE RULING THIS PINS, and the half of it that is easy to lose: **inherit, not carry**. {@code note_history},
     * {@code notenode_history} and {@code note_restore} gain no {@code owner_id} column - not in this commit, not in a later
     * one while this ruling stands. Each read borrows the owner of the row it describes, through the subject table, in the
     * WHERE of both its halves. The two consequences are pinned below rather than left as prose: a saved state whose
     * subject is gone answers nobody (34 of the 179 copies in this database: 22 note-side, 12 folder-side), and no
     * projection of any of the three reads a caller's eye to an owner column that is not there.
     *
     * WHAT A MOCKED SUITE STILL CANNOT PROVE, said where the number is read: no SQL runs in this file, so the clause's
     * MATCHING is proven by the SELECT-only run of these same three statements against the live tables
     * ({@code C:/msys64/tmp/p6_r101_out.txt}, carried in docs/P5.1-PLAN.md section 15) and by the live reading after the
     * restart - not here. What IS proven here is presence, in both halves, on all three, and that the ruling did not
     * quietly turn into a schema change.
     */
    private static final Map<String, String> HISTORY_READS_AND_THEIR_SUBJECT_TABLE = new LinkedHashMap<>();

    static {
        HISTORY_READS_AND_THEIR_SUBJECT_TABLE.put("findAllByNoteId", "note");
        HISTORY_READS_AND_THEIR_SUBJECT_TABLE.put("findAllByNoteNodeId", "notenode");
        HISTORY_READS_AND_THEIR_SUBJECT_TABLE.put("findRestoresOfNote", "note");
    }

    private static Method historyRead(String name) {
        for (Class<?> repository : List.of(NoteHistoryRepository.class, NoteNodeHistoryRepository.class,
                NoteRestoreRepository.class)) {
            for (Method method : repository.getMethods()) {
                if (method.getName().equals(name)) {
                    return method;
                }
            }
        }
        throw new AssertionError("no history repository declares " + name
                + " - the read this rule is written about is gone from the file that owns it");
    }

    /** EVERY HISTORY READ BORROWS ITS SUBJECT'S OWNER, in the page half AND the count half, through the subject table. */
    @Test
    void everyHistoryReadInheritsItsSubjectsOwnerInBothOfItsHalves() {
        for (Map.Entry<String, String> entry : HISTORY_READS_AND_THEIR_SUBJECT_TABLE.entrySet()) {
            Method statement = historyRead(entry.getKey());
            String value = valueOf(statement);
            String count = countOf(statement);
            String through = "EXISTS (SELECT 1 FROM " + entry.getValue() + " n WHERE";

            assertTrue(value.contains(through) && value.contains(PREDICATE_SQL),
                    entry.getKey() + " answers a saved state without naming the owner of the row it describes - Q4 lets"
                            + " a history read INHERIT its subject's owner and this file is where that is code: " + value);
            assertFalse(count.isEmpty(),
                    entry.getKey() + " is a paged read and has no count half to check: a page filtered by owner beside a"
                            + " total that is not would be a number about every account's saved states");
            assertTrue(count.contains(through) && count.contains(PREDICATE_SQL),
                    entry.getKey() + " filters its rows by inherited owner and counts them unfiltered: " + count);
        }
    }

    /** INHERIT, NOT CARRY, READ OUT OF THE MODELS AND OUT OF THE PROJECTIONS: no history table is given an owner column,
     *  and no read of one projects one. A column that does not exist cannot be filtered on, which is the whole point of
     *  borrowing the subject instead. */
    @Test
    void noHistoryTableIsGivenAnOwnerColumnAndNoHistoryReadProjectsOne() throws Exception {
        Class<?>[] historyModels = {NoteHistory.class, NoteNodeHistory.class, NoteRestore.class};

        for (Class<?> model : historyModels) {
            for (java.lang.reflect.Field field : model.getDeclaredFields()) {
                assertFalse("ownerId".equals(field.getName()) || "owner_id".equals(field.getName()),
                        model.getSimpleName() + " maps an owner column, which is `carry` arriving as a side effect of a"
                                + " filter commit. p5_25 is ruled NOT written while inherit stands: " + field.getName());
            }
        }

        for (String name : HISTORY_READS_AND_THEIR_SUBJECT_TABLE.keySet()) {
            Method statement = historyRead(name);
            String value = valueOf(statement);
            String projection = value.substring(0, value.indexOf(" FROM "));
            assertFalse(projection.contains("owner"),
                    name + " projects an owner column none of these tables has: " + projection);
            assertFalse(value.contains("UPDATE") || value.contains("INSERT"),
                    name + " is a read. The history rows belong to the six database triggers and the one writer of"
                            + " note_restore is the version restore: " + value);
        }
    }

    /** THE ORPHANS ANSWER NOBODY, and that is the price of inherit written as a shape rather than a promise: the filter
     *  is an {@code EXISTS} over the subject row, so a saved state whose subject row is gone cannot be reached by ANY
     *  caller - not by its old owner, not by an administrator, not by the passage of time. Named here because the number
     *  is real in this database (22 + 12 copies, 20 of them carrying content) and because the alternative answer would be
     *  a purge, which the standing rule refuses. */
    @Test
    void aSavedStateWhoseSubjectRowIsGoneIsUnreachableByEveryoneWhichIsTheRuledPriceOfInherit() {
        for (Map.Entry<String, String> entry : HISTORY_READS_AND_THEIR_SUBJECT_TABLE.entrySet()) {
            String value = valueOf(historyRead(entry.getKey()));
            assertTrue(value.contains("EXISTS (SELECT 1 FROM " + entry.getValue()),
                    entry.getKey() + " filters by JOINING rather than by EXISTS-over-the-subject: both answers the same"
                            + " rows today, and the EXISTS is the one that says out loud that a copy with no subject row"
                            + " under it belongs to nobody: " + value);
        }
    }

    /** NO ORDER KEY OF THE THREE HISTORY READS MOVED, on the same grounds as ASK 9 above: an order is a ruling, not a
     *  side effect of a predicate. The alias travelled (`create_date DESC, id` became `h.create_date DESC, h.id`) and the
     *  keys did not - which is the difference between renaming a column and re-deciding a sort. */
    @Test
    void theThreeHistoryReadsKeepTheOrderKeysTheyCarriedAndOnlyGainedTheirAlias() {
        Map<String, String> orders = Map.of(
                "findAllByNoteId", "ORDER BY h.create_date DESC, h.id",
                "findAllByNoteNodeId", "ORDER BY h.create_date DESC, h.id",
                "findRestoresOfNote", "ORDER BY r.restored_at DESC, r.id");

        for (Map.Entry<String, String> entry : orders.entrySet()) {
            String value = valueOf(historyRead(entry.getKey()));
            assertTrue(value.contains(entry.getValue()),
                    entry.getKey() + " changed its order while gaining a filter: " + value);
        }
    }

    /* ----------------------------------------------------------------------------------------
     * P5.1 ASK 10 COMMIT 2 (2026-11-02, docs/P5.1-PLAN.md section 22 ASK 10, rulings A2, A3, A5, A6 - the owner's words
     * "Option 2", "Reading 1", "a", "a"): THE FILE TABLE AND THE NOTE-EXISTENCE READ JOIN THE LIST OF STATEMENTS THIS
     * FILE PINS, and they join it with their own exception named by name.
     *
     * WHY THEY COME HERE AND NOT SOMEWHERE ELSE. This file is the only place in this suite that reads a WHERE clause out
     * of a shipped statement, and its own header records why that matters: a declared query is PARSED AT BOOT, not in a
     * test, so an ownership predicate that is missing here is missing at boot too - and a mocked repository answers what
     * a test tells it to. Row 5's note and folder filters are pinned here for that reason; the file table's filters are
     * the same kind of fact and belong in the same place, not in a controller test that can only pin what a mock hands
     * back.
     *
     * WHAT MOVES IN THIS FILE: the count in `allTenGuardedRowWritesCarryTheOwnerInTheWhereAndNoFolderReadCarriesItAtAll`
     * is untouched (no `@Modifying` statement is in this commit) and `NOTE_READS_IN_SCOPE` is untouched (it is the note
     * list reads, and no note list read moved here). The new rows below are the file table and the existence read.
     * ---------------------------------------------------------------------------------------- */

    /** THE TWO FILE LIST READS CARRY THEIR CALLER, in both halves - ruling A5, "the list is filtered by owner (no 403 for
     *  a list that names nothing)", measured before it as 200 with all 10 rows of this database
     *  (C:/msys64/tmp/p6_r209_out.txt). The JPQL half names the field, the native half names the column, and the count
     *  beside each page carries the same two words as the page above it - the pair is what a reader compares. */
    @Test
    void theTwoAttachmentListReadsCarryTheirCallerInBothOfTheirHalves() throws Exception {
        Method list = NoteAttachmentRepository.class.getMethod("findAllActive",
                org.springframework.data.domain.Pageable.class, String.class);
        assertTrue(valueOf(list).contains("a.ownerId = :caller"),
                "findAllActive answers every account's file rows: " + valueOf(list));
        assertTrue(countOf(list).contains("a.ownerId = :caller"),
                "its count answers a total over every account while its page answers one: " + countOf(list));

        Method forNote = NoteAttachmentRepository.class.getMethod("findAllActiveForNote", java.util.UUID.class,
                String.class, org.springframework.data.domain.Pageable.class);
        Query statement = forNote.getAnnotation(Query.class);
        assertTrue(statement.nativeQuery(),
                "the note-filtered file read is the native one - the pair joins two entity types with no mapped"
                        + " association, which is why this file has carried that note since row 7");
        assertTrue(statement.value().contains("a.owner_id = :caller"),
                "findAllActiveForNote hands a caller another account's files: " + statement.value());
        assertTrue(statement.countQuery().contains("a.owner_id = :caller"),
                "and its count half does the same: " + statement.countQuery());

        // THE LINK HALF OF THE STATEMENT IS UNTOUCHED, which is ruling A3 read the right way round: the link table keeps
        // deciding WHICH NOTE SHOWS WHICH FILE and stops deciding PERMISSION - the permission test is the owner column
        // on the file row, added beside the link subquery rather than in place of it.
        assertTrue(statement.value().contains("SELECT l.sha256_signature FROM public.note_attachment l"),
                "the link half went missing instead of gaining its caller beside it: " + statement.value());
    }

    /** THE LINK FLAG DECIDES WHAT A NOTE SHOWS (24 Nov 2026, the owner's word VERBATIM "Fix it" on the ASK that read
     *  `docs/DB-SECURITY-PLAN.md` section 4 item 4). Both halves of the note-filtered file read now carry
     *  `l.active = TRUE`, so a pair `NoteAttachmentLinkService.syncNote` marked off and never revived stops listing
     *  its file under that note. PINNED IN BOTH HALVES on purpose: the page and its count are the pair a reader
     *  compares, and a page that hides marked pairs while its count counts them would move the pager's total against
     *  its own rows. 0 assertion of the test above this one moved. What stays deliberately UNFILTERED is
     *  `NoteAttachmentLinkRepository.findByNoteId`, which has to see the marked pairs to revive them - its own comment
     *  says so, and 0 word of that comment moved with this ruling. */
    @Test
    void theNoteFileListFiltersItsLinkHalfOnTheFlagTheSyncMarksInBothOfItsHalves() throws Exception {
        Method marked = NoteAttachmentRepository.class.getMethod("findAllActiveForNote", java.util.UUID.class,
                String.class, org.springframework.data.domain.Pageable.class);
        Query statement = marked.getAnnotation(Query.class);

        assertTrue(statement.value().contains("WHERE l.note_id = CAST(:noteId AS uuid) AND l.active = TRUE)"),
                "the page half stopped filtering its link subquery on the flag, so a marked pair still shows its"
                        + " file under the note that no longer names it: " + statement.value());
        assertTrue(statement.countQuery().contains("WHERE l.note_id = CAST(:noteId AS uuid) AND l.active = TRUE)"),
                "and its count half counts the marked pairs a page above it hides: " + statement.countQuery());
    }

    /** THE ONE READ ON THE FILE TABLE THAT DELIBERATELY NAMES NO CALLER, pinned BY NAME for the same reason this file
     *  pins `countMovedFolderOnTheParentsAbove`: an unfiltered read of a table that now has an owner column is either a
     *  ruling or an accident, and a reader is entitled to be told which. It answers "do ANY accounts hold these bytes"
     *  and nothing else (ruling A5: 403 when the file exists and is not yours, 404 when it is not there), and the row
     *  below pins that it is a single row and not a list, because a list of other people's file rows in a service's
     *  hands is the leak this ruling is written to close. */
    @Test
    void theReadThatAnswersThe403OrThe404IsTheOneFileReadAllowedToNameNoCallerAndItIsPinnedAsASingleRow()
            throws Exception {
        Method any = NoteAttachmentRepository.class.getMethod("findFirstBySha256SignatureOrderByOwnerIdAsc",
                String.class);
        assertTrue(any.getReturnType() == java.util.Optional.class,
                "the any-account read answers " + any.getReturnType() + " and not an Optional: a method that can answer"
                        + " several accounts' rows for one hash hands those rows to a service: " + any);
        Query declared = any.getAnnotation(Query.class);
        assertTrue(any.getName().startsWith("findFirst"),
                "the read is derived, so its limit is written in its name: " + any.getName());
        String text = any.getName() + " " + (declared == null ? "" : declared.value() + " " + declared.countQuery());
        assertFalse(text.contains("ownerId = :caller") || text.contains("owner_id = :caller"),
                "the 403-versus-404 question gained a caller and became a second copy of the scoped read - the scoped"
                        + " read is the OTHER method, and the pair is the ruling: " + text);
        // THE NAME CARRIES THE DETERMINISM: one signature can now match one row per account, and the tie-break is the
        // only remaining difference between them.
        assertTrue(any.getName().contains("OrderByOwnerIdAsc"),
                "the any-account read stopped naming an order, so which account's row it picks became a function of the"
                        + " scan: " + any.getName());
    }

    /** THE SCOPED LOOKUP NAMES BOTH HALVES OF THE NEW KEY (ruling A2, "Option 2": one row per owner per file), and the
     *  existence read `GET /attachments/list?noteId=` asks now carries the caller (ruling A6, "a": "naming a note that
     *  is not yours answers 404 - the existence check becomes caller-scoped"). THE MARKED HALF is pinned too: ruling A6
     *  keeps a marked note of your own account in the answer, and no `active` filter appears. */
    @Test
    void theFileLookupNamesBothKeyHalvesAndTheNoteExistenceReadIsAskedForOneCaller() throws Exception {
        Method owned = NoteAttachmentRepository.class.getMethod("findBySha256SignatureAndOwnerId", String.class,
                String.class);
        assertTrue(owned.getParameterCount() == 2,
                "a lookup that names only the hash cannot say whose row it wants now the key is a pair: " + owned);
        assertTrue(owned.getName().contains("OwnerId"),
                "the scoped lookup lost the owner half of its name, and the name is the whole claim: "
                        + owned.getName());

        Method exists = NoteRepository.class.getMethod("countNotesOfCaller", java.util.UUID.class, String.class);
        assertTrue(valueOf(exists).contains("n.ownerId = :caller"),
                "countNotesOfCaller counts every account's notes, so a noteId of another account still answers a list"
                        + " of its files: " + valueOf(exists));
        assertTrue(exists.getGenericReturnType().toString().contains("long"),
                "the existence read answers " + exists.getGenericReturnType() + ", not a count: this file pins counts as"
                        + " numbers and lets the asking service compare against zero");
        String text = valueOf(exists);
        assertFalse(text.contains("n.active"),
                "the existence read gained an active filter, which is the half ruling A6 names as staying open - a marked"
                        + " note of your own account keeps its list: " + text);
    }

    /** THE LAST FILE READ THAT NAMED NO CALLER CARRIES ONE (P5.1 ASK 10 COMMIT 5, 2026-11-02, your words "It should be I
     *  have this file", docs/P5.1-PLAN.md section 24 item 3). `findStoredSignatures` is the read that decides WHICH LINK
     *  ROWS a note save writes, which is why it was left un-carried by the read rule (ruling A12's cut, and D18: a change
     *  to what a save WRITES is a write rule and does not ride a read rule) and why your ruling of the same day put it in
     *  the commit that carries the caller into the link write. IT IS PINNED IN THE SAME IDIOM as the two list reads above -
     *  out of the shipped text, because a declared statement is PARSED WHEN THE APPLICATION BOOTS and not here - and the
     *  field name is pinned for the measured reason this file states in its own header: a JPQL spelling `a.owner` or
     *  `a.ownerid` is green in every mocked suite and stops the boot. THE SHAPE ROW 7 WROTE IS KEPT AND IS PINNED beside
     *  the clause: ONE `SELECT DISTINCT` over the whole collection rather than a lookup per link, and NO filter on
     *  `is_deleted`, because a link to a file this account marked deleted is still a link to a file this account has - the
     *  list reads filter deleted files and the pairing does not, which is the pair a restore needs. */
    @Test
    void theLinkPairingReadCarriesItsCallerAndKeepsItsOneReadShapeAndItsNoDeletedFilter() throws Exception {
        Method pairing = NoteAttachmentRepository.class.getMethod("findStoredSignatures",
                java.util.Collection.class, String.class);
        String value = valueOf(pairing);

        assertTrue(value.contains("a.ownerId = :caller"),
                "findStoredSignatures answers which hashes ANY account holds, so a note of one account can pair itself"
                        + " with a file row of another - a link whose owner cannot see its own file: " + value);
        assertTrue(value.contains("SELECT DISTINCT a.sha256Signature"),
                "the pairing read stopped being one read of hashes, which is the shape that keeps a ten-picture note"
                        + " costing one read and not ten: " + value);
        assertTrue(value.contains("a.sha256Signature IN :signatures"),
                "the pairing read lost its collection half and went back to a lookup per link: " + value);
        assertFalse(value.contains("is_deleted") || value.contains("isDeleted"),
                "the pairing gained a deleted filter, which is no ruling this commit has: a link to a file marked"
                        + " deleted is still a link to a file this account has, and dropping it at mark time loses a"
                        + " fact no ruling authorises losing: " + value);
    }
}
