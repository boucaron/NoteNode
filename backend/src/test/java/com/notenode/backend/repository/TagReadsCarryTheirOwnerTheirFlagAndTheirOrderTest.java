package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/*
 * P8 line 899 stage 1 (2026-11-09): THE TAG READS, READ OUT OF THE SHIPPED STATEMENTS AND PINNED - the same idiom
 * {@code repository/OwnerPredicateRuleTest} and {@code repository/GuardedWriteClearingTest} use for the note and folder
 * tables, applied to the two files this act added, because a rule written only in a commit message is a rule that
 * drifts.
 *
 * WHY A FILE OF ITS OWN AND NOT A ROW IN {@code OwnerPredicateRuleTest}. That file names FIVE note reads and pins the
 * owner predicate in each. The big tag read answers {@code Note} rows but lives in {@code NoteTagRepository}, and a
 * sixth note read slipped into {@code NoteRepository} without a row in that file would sit outside its guard quietly -
 * which is exactly the kind of quiet gap this repository has been caught once believing in (2026-10-30, the folder tree
 * walk whose column list had gone stale while the suite stayed green). This file owns the two new statements and says
 * out loud which statements are inside its rule and which are inside that one.
 *
 * WHAT THIS CAN PROVE, and it is narrow by design: that a declared statement CARRIES the caller, carries or does not
 * carry the flag, carries a TOTAL ORDER in its page half and no order in its count half, and does not name a folder -
 * all of it read off the annotation text the framework itself acts on, in a suite that never runs a statement (0
 * {@code @SpringBootTest}, 0 {@code @DataJpaTest}, 0 {@code jdbc:} in {@code backend/src/test}).
 *
 * WHAT IT CANNOT PROVE, and this is the sentence a reader must not skip: that any of these statements PARSES, that the
 * columns behind them exist, or what any of them ANSWERS. A declared query is parsed when the application boots and
 * {@code ddl-auto: validate} checks a mapping against the database in the same pass - both are the owner's restart on a
 * live stack, and no mock reaches them. What is pinned here is the SHAPE of the sentences, which is the half that can
 * be read offline at all.
 */
class TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest {

    private static String valueOf(Class<?> repository, String methodName) {
        for (Method method : repository.getMethods()) {
            if (method.getName().equals(methodName)) {
                Query query = method.getAnnotation(Query.class);
                assertTrue(query != null, methodName + " is expected to be a declared @Query");
                return query.value();
            }
        }
        throw new AssertionError(methodName + " is not a declared method of " + repository.getSimpleName());
    }

    private static String countQueryOf(Class<?> repository, String methodName) {
        for (Method method : repository.getMethods()) {
            if (method.getName().equals(methodName)) {
                Query query = method.getAnnotation(Query.class);
                assertTrue(query != null, methodName + " is expected to be a declared @Query");
                return query.countQuery();
            }
        }
        throw new AssertionError(methodName + " is not a declared method of " + repository.getSimpleName());
    }

    /** THE OWNER PREDICATE, in every tag read this act added. "Tag names all in uppercase unique per user" is a rule
     *  about one account's names, and a read that did not filter the account could not enforce it - it would find
     *  somebody else's row of the same word. */
    @Test
    void everyTagReadOfThisActFiltersOnTheCaller() {
        List<String> statements = List.of(
                valueOf(TagRepository.class, "findTagOfCallerNamed"),
                valueOf(TagRepository.class, "findActiveTagsOfCaller"),
                valueOf(TagRepository.class, "countActiveTagsOfCaller"),
                valueOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag"));

        for (String statement : statements) {
            assertTrue(statement.contains("= :caller"), "a tag read without the caller is a read of every account: "
                    + statement);
        }
    }

    /** THE FLAG, WHERE EACH READ RULES IT - and one read that rules NOT filtering it, pinned so the exception cannot
     *  be read as an oversight later. {@code p8_30}'s own comment on {@code tag.active} says false hides a tag from the
     *  picker and from filtering; the name lookup is the one read that must still SEE a marked row, because the ruling
     *  about a soft-deleted tag's name is to bring that row back and not invent a second tag. */
    @Test
    void theFlagIsFilteredWhereTheRulingHidesAMarkedTagAndLeftAloneWhereTheBringBackNeedsToSeeIt() {
        assertTrue(valueOf(TagRepository.class, "findActiveTagsOfCaller").contains("t.active = TRUE"),
                "the picker's list must not draw a marked tag");
        assertTrue(valueOf(TagRepository.class, "countActiveTagsOfCaller").contains("t.active = TRUE"),
                "the 50-name cap counts the tags an account can actually use - the choice and its cost are written in"
                        + " TagRepository's own header and pinned here so the two cannot drift");
        assertTrue(valueOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag").contains("n.active = TRUE"),
                "a marked note is invisible to every list of this application except the trash one, and this is a list");

        assertFalse(valueOf(TagRepository.class, "findTagOfCallerNamed").contains("active"),
                "the name lookup is the one tag read that must find a MARKED row too - filtering the flag here would"
                        + " send the application down the create path and let the table answer 23505 about a name the"
                        + " bring-back ruling exists to serve");
    }

    /** THE TOTAL ORDER, in the page half of both paged reads, with the identifier as the second key - the tie-break
     *  every paged read of this application carries because a page is asked for twice and an order the database may
     *  break between the two asks repeats a row or drops one. */
    @Test
    void bothPagedTagReadsOrderOnTheirDateThenTheirIdentifier() {
        assertTrue(valueOf(TagRepository.class, "findActiveTagsOfCaller").contains("ORDER BY t.createDate DESC, t.id"),
                "the tag list's order is written down, not left to the scan - and the identifier tie-break is the one"
                        + " every list of this application uses");
        assertTrue(valueOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag")
                .contains("ORDER BY n.createDate DESC, n.id"), "the tagged-note list is newest note first, with the"
                        + " same tie-break the note list and the trash use");
    }

    /** THE COUNT HALF: the same set of rows as the page half, and no ORDER BY, because a count ordered is a database
     *  asked to sort rows it is only being asked to count. */
    @Test
    void bothPagedTagReadsCarryACountQueryOverTheSameFilterAndWithNoOrderInIt() {
        String tagsCount = countQueryOf(TagRepository.class, "findActiveTagsOfCaller");
        assertTrue(tagsCount.contains("= :caller") && tagsCount.contains("t.active = TRUE"),
                "the total and the page must be counts of the same rows: " + tagsCount);
        assertFalse(tagsCount.contains("ORDER BY"), "a count carries no order: " + tagsCount);

        String notesCount = countQueryOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag");
        assertTrue(notesCount.contains("= :caller") && notesCount.contains("n.active = TRUE")
                && notesCount.contains("nt.tagId = :tagId"), "the total of the tagged-note read is asked of the same"
                        + " three filters as its page: " + notesCount);
        assertFalse(notesCount.contains("ORDER BY"), "a count carries no order: " + notesCount);
    }

    /** "ANYWHERE" IS A FILTER ON NOTHING BUT THE CALLER AND THE FLAG. No folder column appears in the tagged-note read
     *  in either half - which is the whole point of the read docs/P8-PLAN.md section 40 called the expensive half. If a
     *  later hand adds a parent filter, this row goes red and the ruling has to be said out loud before it is written. */
    @Test
    void theTaggedNoteReadNamesNoFolderBecauseAnywhereIsTheAsk() {
        String statement = valueOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag");
        String count = countQueryOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag");

        assertFalse(statement.contains("arentNotenode"), "this read is not a folder read: " + statement);
        assertFalse(count.contains("parent_notenode_id"), "nor is its count: " + count);
        assertTrue(statement.contains("nt.tagId = :tagId"), "and the tag it filters on is named through the link table,"
                + " which is the fact idx_note_tag_tag_id of p8_30 was created to make cheap: " + statement);
    }

    /** THE LINK COUNT IS A COUNT OF LINKS - no flag, no folder, no tag filter. Pinned because the choice and its cost
     *  are written in {@code NoteTagRepository}'s header: a marked note keeps its tag rows, so a note nobody can see a
     *  tag on can already be carrying five, and a cap that read quietly is how a rule starts lying. */
    @Test
    void theNoteCapCountCountsLinksAndFiltersNothingElse() {
        String statement = valueOf(NoteTagRepository.class, "countTagsOnNote");

        assertEquals("SELECT count(nt) FROM NoteTag nt WHERE nt.noteId = :noteId", statement);
        assertFalse(statement.contains("active"), "the cap counts what is LINKED and not what is drawn - named in the"
                + " repository header and pinned here so the header and the statement cannot disagree");
    }

    /** THE PAIR IS THE KEY, in the one statement that asks about one pair. Read off the statement and not from the
     *  table, for the same reason the rest of this file reads statements: the pair IS the row. */
    @Test
    void theAlreadyCarriesReadNamesBothHalvesOfThePairAndNotOneOfThem() {
        String statement = valueOf(NoteTagRepository.class, "countLinkOfNoteAndTag");

        assertTrue(statement.contains("nt.noteId = :noteId") && statement.contains("nt.tagId = :tagId"),
                "one half alone answers 'does this note carry any tag' or 'is this tag on any note', and neither is the"
                        + " question the idempotent add asks: " + statement);
    }

    /** THE COUNT THAT OTHER TESTS DEPEND ON, said here rather than left to a surprise: neither new repository declares
     *  a {@code @Modifying} statement, so {@code GuardedWriteClearingTest}'s family of ELEVEN bulk writes and the
     *  repositories it counts stand exactly as they were. A later hand that writes a tag as a bulk UPDATE moves that
     *  number on purpose, and this row is the place that fact is written down first. */
    @Test
    void neitherTagRepositoryDeclaresABulkWriteSoTheGuardedWriteFamilyStandsAsItWas() {
        List<Method> bulk = new ArrayList<>();
        for (Class<?> repository : List.of(TagRepository.class, NoteTagRepository.class)) {
            for (Method method : repository.getMethods()) {
                if (method.isAnnotationPresent(Modifying.class)) {
                    bulk.add(method);
                }
            }
        }

        assertTrue(bulk.isEmpty(), "stage 1 writes a tag by saving a loaded and guarded row - the reason is TagRepository's"
                + " own header (a tag row carries no write counter because no ruling named one) and it is not a"
                + " convenience: " + bulk);
        assertNotNull(valueOf(TagRepository.class, "findTagOfCallerNamed"));
    }

    /* THE TWO STATEMENTS STAGE 2 ADDED (2026-11-09, the owner's word "start the job"), read the same way - as declared
     * JPQL text, no connection, no `psql`, no schema read (docs/P8-PLAN.md section 44). They get their OWN rows rather
     * than being folded into the four above, because one of them breaks the pattern those four assert and that fact has
     * to be said in its own place. */

    /** THE CHIP READ IS TWO STATEMENTS OVER TWO MAPPED ENTITIES, and the OWNER AND THE FLAG sit on the TAG side only.
     *  This is the one read of this application whose owner predicate is not on the row it walks. */
    @Test
    void theChipReadFiltersOwnerAndFlagOnTheTagSideAndNamesNoOwnerOnTheLinkSide() {
        String links = valueOf(NoteTagRepository.class, "findLinksOfNotes");
        String held = valueOf(TagRepository.class, "findActiveTagsOfCallerWithIds");

        assertTrue(links.contains("nt.noteId IN :noteIds"), "the link read walks the notes the caller named: " + links);
        assertFalse(links.contains(":caller"),
                "THE ONE EXCEPTION, named rather than left to be discovered: a `note_tag` row carries no owner column -"
                        + " `p8_30` gives it `note_id` and `tag_id` and nothing else - so the ownership of a link can"
                        + " only be judged through the rows it joins, and here it is judged by the TAG side. What makes"
                        + " that enough is `p8_31`'s `refuse_note_tag_across_accounts` trigger: a link between two"
                        + " accounts was never allowed to exist, and the owner's own pasted verification of the applied"
                        + " file answered 'links across accounts 0' (docs/P8-PLAN.md section 44). A link to a stranger's"
                        + " tag therefore joins no row of this answer, because the tag side answers no such tag: " + links);

        assertTrue(held.contains("t.ownerId = :caller"), "the tag half of the chip read filters the account: " + held);
        assertTrue(held.contains("t.active = TRUE"), "a MARKED tag draws no chip, the same ruling that hides it from the"
                + " picker and from filtering: " + held);
        assertTrue(held.contains("t.id IN :tagIds"), "bounded by the distinct tag ids the links named: " + held);

        assertFalse(links.toUpperCase().contains("JOIN"), "no entity join anywhere in the pair: `NoteTag` is an"
                + " `@IdClass` row of two ids with NO mapped relation to `Tag`, and a join across an unmapped pair is a"
                + " shape this suite cannot prove offline - so the read is two statements and pays one extra round trip"
                + " per notes page for being provable");
    }

    /** THE LINK STATEMENT CARRIES AN ORDER, and the order it carries is the table's own key - which is a STABLE order,
     *  not a ruling about chip order. docs/P8-PLAN.md section 40's open item 2 (newest-first or alphabetical) is
     *  untouched by this row and stays the owner's to rule. */
    @Test
    void theChipReadsLinkStatementOrdersOnTheTwoColumnsItsKeyOwnsAndTheTagStatementKeepsThePickersOrder() {
        String links = valueOf(NoteTagRepository.class, "findLinksOfNotes");
        String held = valueOf(TagRepository.class, "findActiveTagsOfCallerWithIds");

        assertTrue(links.contains("ORDER BY nt.noteId, nt.tagId"),
                "the primary key's own order, so two loads of one note redraw its chips in the same places");
        assertTrue(held.contains("ORDER BY t.createDate DESC, t.id"),
                "the picker's order, spelled once per read of tag rows, so the same tag rows cannot arrive in two"
                        + " different orders at two screens: " + held);
    }
}
