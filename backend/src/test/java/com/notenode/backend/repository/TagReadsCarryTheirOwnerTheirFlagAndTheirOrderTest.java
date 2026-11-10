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
 *
 * WHAT JOINED THIS FILE ON 2026-11-10 (`P8` STAGE B, the owner's words, verbatim: "I want to see only the active tags
 * and have a checkbox to hide/show the 'deleted' ones" and "Restore yes, using the revision scheme too, uniform
 * technique"): THE THIRD TAG READ, {@code TagRepository#findInactiveTagsOfCaller}, which the rows below now count as
 * one of the reads they cover - it carries the caller, the flag at FALSE, the same total order and its own {@code
 * countQuery}, which is the whole claim its own address rests on. And the four GUARDED WRITES {@code TagRepository}
 * gained in the same act, which this file COUNTS but does not guard: their counter, their owner predicate and their
 * clearing flags are pinned in {@code repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest},
 * because the rule of this file is the shape of a READ.
 *
 * THE FLAG ARRIVED ON THE LINK SIDE TOO, AND IT ARRIVED AS A RULING AND NOT AS A CLEANUP (`P8` STAGE E, 2026-11-10,
 * docs/P8-PLAN.md section 67; the owner's words, verbatim: "4. Align with notes/nodes", with
 * {@code setup/sql/p8_34_activeFlagOnTagLinks.SQL} applied by his own hand). Four link reads of {@code
 * NoteTagRepository} - {@code countLinkOfNoteAndTag}, {@code countTagsOnNote}, {@code findNotesOfCallerCarryingTag} in
 * BOTH halves of its page, and {@code findLinksOfNotes} - now carry {@code nt.active = TRUE}, so a link that was detached
 * draws no chip, hides no note from a tag filter, holds no slot of the five and does not make an attach look like a no-op.
 * ONE link read is deliberately left WITHOUT the flag, {@code revisionOfLinkOfNoteAndTag}, and that absence is pinned
 * below rather than left to look like an oversight: it is the number both link writes compare against, and a guard that
 * cannot see a marked row cannot guard one. THE ROWS THAT MOVED BECAUSE THE RULING MOVED WHAT IS COUNTED are named in new
 * text beside the old: {@code theNoteCapCountCountsActiveLinksAndFiltersNothingElse} (the row that stood here asserted the
 * ABSENCE of the flag, and that assertion was the honest record of the stage it was written in - which is the very thing
 * {@code p8_34}'s own header names as what it had to change) and
 * {@code theAlreadyCarriesReadNamesBothHalvesOfThePairAndAnActiveLink}. A third moved in this act: the count of {@code
 * @Modifying} statements on the link side, ONE -> TWO, in {@code
 * theTagRepositoryDeclaresFourGuardedWritesAndTheLinkRepositoryDeclaresTwo}.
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
                // THE MARKED LIST (2026-11-10, `P8` STAGE B) joins this rule rather than gaining a rule of its own: a
                // marked row of another account is not a row this screen may be told exists, which is the fact this row
                // has always guarded and not a new one.
                valueOf(TagRepository.class, "findInactiveTagsOfCaller"),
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

        // THE MARKED HALF (2026-11-10, the owner's ask quoted in this file's new header paragraph): the flag is read at
        // FALSE here and nowhere else. A flag on the picker's own read would have put marked rows one query-string tweak
        // away from the control the ruling exists to keep them out of, so the marked list is a statement of its own with
        // its own answer rather than a switch on the read that hides them.
        assertTrue(valueOf(TagRepository.class, "findInactiveTagsOfCaller").contains("t.active = FALSE"),
                "the marked list is the one tag read of this application that asks for marked rows and only marked rows: "
                        + valueOf(TagRepository.class, "findInactiveTagsOfCaller"));

        assertFalse(valueOf(TagRepository.class, "findTagOfCallerNamed").contains("active"),
                "the name lookup is the one tag read that must find a MARKED row too - filtering the flag here would"
                        + " send the application down the create path and let the table answer 23505 about a name the"
                        + " bring-back ruling exists to serve");

        // THE LINK SIDE OF THE SAME RULING (2026-11-10, `P8` STAGE E, the owner's word "4. Align with notes/nodes"). The
        // four reads a SCREEN drives filter the link flag; the one read a WRITE guard leans on does not. Each claim below
        // is read out of the shipped statement, and the two halves of the paged read are asked together because a page and
        // its total must be counts of the same rows.
        assertTrue(valueOf(NoteTagRepository.class, "countLinkOfNoteAndTag").contains("nt.active = TRUE"),
                "a detached link is not 'already carried': it is a pair this note took off, and an attach of it is meant"
                        + " to bring it back: " + valueOf(NoteTagRepository.class, "countLinkOfNoteAndTag"));
        assertTrue(valueOf(NoteTagRepository.class, "countTagsOnNote").contains("nt.active = TRUE"),
                "the Java half of the cap counts the tags the note carries NOW, which is the same count `p8_34` put into"
                        + " the trigger's body - one sentence, two guards: "
                        + valueOf(NoteTagRepository.class, "countTagsOnNote"));
        assertTrue(valueOf(NoteTagRepository.class, "findLinksOfNotes").contains("nt.active = TRUE"),
                "a marked link draws no chip: " + valueOf(NoteTagRepository.class, "findLinksOfNotes"));
        String taggedNotes = valueOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag");
        String taggedNotesCount = countQueryOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag");
        assertTrue(taggedNotes.contains("nt.tagId = :tagId AND nt.active = TRUE")
                        && taggedNotesCount.contains("nt.tagId = :tagId AND nt.active = TRUE"),
                "a note whose tag was taken off does not answer a tag filter, in its page AND in its total: "
                        + taggedNotes + " / " + taggedNotesCount);
        assertFalse(valueOf(NoteTagRepository.class, "revisionOfLinkOfNoteAndTag").contains("active"),
                "THE ONE LINK READ WITH NO FLAG, pinned as a decision: it answers the counter of the PAIR, marked or not,"
                        + " because it is asked by the detach AND by the revive - and a guard that answers NOTHING for a"
                        + " marked row would tell an attach there is nothing to revive and tell a detach of a marked link"
                        + " 'there is nothing to remove' when the honest answer is 'the row moved since you saw it': "
                        + valueOf(NoteTagRepository.class, "revisionOfLinkOfNoteAndTag"));
    }

    /** THE TOTAL ORDER, in the page half of both paged reads, with the identifier as the second key - the tie-break
     *  every paged read of this application carries because a page is asked for twice and an order the database may
     *  break between the two asks repeats a row or drops one. */
    @Test
    void allThreePagedTagReadsOrderOnTheirDateThenTheirIdentifier() {
        assertTrue(valueOf(TagRepository.class, "findActiveTagsOfCaller").contains("ORDER BY t.createDate DESC, t.id"),
                "the tag list's order is written down, not left to the scan - and the identifier tie-break is the one"
                        + " every list of this application uses");
        assertTrue(valueOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag")
                .contains("ORDER BY n.createDate DESC, n.id"), "the tagged-note list is newest note first, with the"
                        + " same tie-break the note list and the trash use");
        // THE MARKED LIST SPELLS THE SAME ORDER (2026-11-10), and that is a decision rather than a copy: the two halves
        // of one tag list are drawn by two controls of one dialog, and a list newest-first beside its own marked half
        // oldest-first would read as two accounts of one set of rows. It is also the order the trash reads of public.note
        // and public.notenode carry, which is the shape the owner's word asked this table to join.
        assertTrue(valueOf(TagRepository.class, "findInactiveTagsOfCaller")
                .contains("ORDER BY t.createDate DESC, t.id"),
                "the marked half carries the picker's own order: " + valueOf(TagRepository.class,
                        "findInactiveTagsOfCaller"));
    }

    /** THE COUNT HALF: the same set of rows as the page half, and no ORDER BY, because a count ordered is a database
     *  asked to sort rows it is only being asked to count. */
    @Test
    void allThreePagedTagReadsCarryACountQueryOverTheSameFilterAndWithNoOrderInIt() {
        String tagsCount = countQueryOf(TagRepository.class, "findActiveTagsOfCaller");
        assertTrue(tagsCount.contains("= :caller") && tagsCount.contains("t.active = TRUE"),
                "the total and the page must be counts of the same rows: " + tagsCount);
        assertFalse(tagsCount.contains("ORDER BY"), "a count carries no order: " + tagsCount);

        String notesCount = countQueryOf(NoteTagRepository.class, "findNotesOfCallerCarryingTag");
        assertTrue(notesCount.contains("= :caller") && notesCount.contains("n.active = TRUE")
                && notesCount.contains("nt.tagId = :tagId"), "the total of the tagged-note read is asked of the same"
                        + " three filters as its page: " + notesCount);
        assertFalse(notesCount.contains("ORDER BY"), "a count carries no order: " + notesCount);

        // THE MARKED HALF, ASKED THE SAME WAY (2026-11-10): a tick that shows marked tags is a page, and a page with no
        // total is a control that cannot say how many tags it is hiding. The total is asked of the same two filters as
        // its page - the caller, and the flag at FALSE - and of nothing else.
        String inactiveCount = countQueryOf(TagRepository.class, "findInactiveTagsOfCaller");
        assertTrue(inactiveCount.contains("= :caller") && inactiveCount.contains("t.active = FALSE"),
                "the total of the marked list is a count of the marked rows of THIS caller: " + inactiveCount);
        assertFalse(inactiveCount.contains("ORDER BY"), "a count carries no order: " + inactiveCount);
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

    /** THE LINK COUNT IS A COUNT OF LINKS - no folder, no tag filter. Pinned because the choice and its cost are written
     *  in {@code NoteTagRepository}'s header: a marked note keeps its tag rows, so a note nobody can see a tag on can
     *  already be carrying five, and a cap that read quietly is how a rule starts lying.
     *
     *  RE-POINTED 2026-11-10 BY `P8` STAGE E (docs/P8-PLAN.md section 67, the owner's word "4. Align with notes/nodes"),
     *  and the row that stood here is named rather than erased: it read
     *  {@code theNoteCapCountCountsLinksAndFiltersNothingElse}, its exact-match assertion named a statement with no flag
     *  in it, and its {@code assertFalse(...contains("active"))} pinned the ABSENCE on purpose - the honest record of the
     *  stage that wrote it, which is also the stage {@code p8_34}'s own header calls out as the thing it had to change.
     *  WHAT DID NOT MOVE is the half that made this row worth writing: it is still a count of LINKS and not of visible
     *  tags, a marked NOTE still keeps its links, and a count of links still closes nothing against two simultaneous
     *  writes of one note. WHAT MOVED is that a DETACH now frees a slot, because the trigger's body and this statement
     *  count the same ACTIVE links. */
    @Test
    void theNoteCapCountCountsActiveLinksAndFiltersNothingElse() {
        String statement = valueOf(NoteTagRepository.class, "countTagsOnNote");

        assertEquals("SELECT count(nt) FROM NoteTag nt WHERE nt.noteId = :noteId AND nt.active = TRUE", statement);
        assertTrue(statement.contains("nt.active = TRUE"), "the cap counts what the note carries and not what was ever"
                + " linked - `p8_34`'s replacement of `refuse_sixth_tag_per_note` counts the same thing in the table, so"
                        + " the Java guard and the trigger still say one sentence in two windows");
        assertFalse(statement.contains("GROUP BY") || statement.contains("tagId"), "still a count of links, with no tag"
                + " filter and no per-note sweep added by the back door: " + statement);
    }

    /** THE PAIR IS THE KEY, in the one statement that asks about one pair. Read off the statement and not from the
     *  table, for the same reason the rest of this file reads statements: the pair IS the row.
     *
     *  RE-POINTED 2026-11-10 BY `P8` STAGE E, and the row's name moved with what it now measures
     *  ({@code theAlreadyCarriesReadNamesBothHalvesOfThePairAndNotOneOfThem} stood here, and it measured the pair alone,
     *  which was the whole of the claim at that stage): the same two halves are still required - one half alone answers
     *  "does this note carry any tag", which is not the question - AND the read now asks for an ACTIVE link, because a
     *  marked pair is not "already carried" and an attach of it is the revive, not a no-op. */
    @Test
    void theAlreadyCarriesReadNamesBothHalvesOfThePairAndAnActiveLink() {
        String statement = valueOf(NoteTagRepository.class, "countLinkOfNoteAndTag");

        assertTrue(statement.contains("nt.noteId = :noteId") && statement.contains("nt.tagId = :tagId"),
                "one half alone answers 'does this note carry any tag' or 'is this tag on any note', and neither is the"
                        + " question the idempotent add asks: " + statement);
        assertTrue(statement.contains("nt.active = TRUE"),
                "and it counts a LIVE link, so `TagService#addTagToNote` reaches its revive instead of answering"
                        + " 'already carried' for a pair this note detached: " + statement);
    }

    /* RE-POINTED 2026-11-10 BY `P8` STAGE B (the owner's word, verbatim: "Restore yes, using the revision scheme too,
     * uniform technique"). THE ROW THAT STOOD HERE was `neitherTagRepositoryDeclaresABulkWriteSoTheGuardedWriteFamily
     * StandsAsItWas`, and the reason it gave stands as it was written: it named a gap on purpose - "stage 1 writes a tag
     * by saving a loaded and guarded row - the reason is TagRepository's own header (a tag row carries no write counter
     * because no ruling named one)" - and that was TRUE of the stage it was written in. The owner's word of 2026-11-10
     * named the counter, `setup/sql/p8_32_revisionOnTags.SQL` put it on the table by his own hand, and stage B moved
     * four tag-row writes from `save(...)` to guarded bulk statements. THE OLD ASSERTION CANNOT STAND AS AN ASSERTION
     * ANY MORE - it answers RED against the shipping code, which is the opposite of what a guard is for - so it is
     * re-pointed here instead of deleted: what still holds, what moved, and which file guards the moved half are named
     * below. */
    /** THE COUNT THAT OTHER TESTS DEPEND ON, taken rather than inherited. RE-POINTED 2026-11-10 (`P8` STAGE D, the row
     *  that stood here read "...and the link repository STILL DECLARES NONE" and its message named that a GAP, which was
     *  the truth of the stage it was written in and was ruled away on 2026-11-10: the owner's "Yes a counter is needed on
     *  the note_tag to align with notes/nodes", then "Follow recommendation" on the shape docs/P8-PLAN.md section 62
     *  named - carry the number on the chip read, guard the detach only. {@code p8_33} put the column on the table by the
     *  owner's hand and {@code NoteTagRepository#detachLinkOfNoteAndTag} is the statement that uses it. Two families, two
     *  counts, one fact each, each said in the file that guards it: TagRepository FOUR, NoteTagRepository ONE, and
     *  {@code repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest} pins the WHERE and the flags of
     *  all five while {@code repository/GuardedWriteClearingTest} still guards its own eleven note and folder writes.
     *  THE ATTACH IS STILL A SAVE and no statement, and that half of the asymmetry is the ruling rather than a gap: an
     *  attach creates a row, and a row that does not exist has no counter to name. */
    /** THE COUNT THAT OTHER TESTS DEPEND ON, taken rather than inherited. RE-POINTED A THIRD TIME 2026-11-10, by `P8`
     *  STAGE E (docs/P8-PLAN.md section 67, the owner's word "4. Align with notes/nodes"), and the name that stood here is
     *  named rather than erased: {@code ...AndTheLinkRepositoryDeclaresOne} measured ONE link statement, which was true
     *  of the stage {@code p8_33} was written in. {@code p8_34} gave the table a flag, and the flag made a second link
     *  write possible - the REVIVE of a pair this note detached before - so the link side answers TWO today and the tag side
     *  stands at FOUR. THE SENTENCE ABOVE ABOUT THE ATTACH STILL HOLDS OF ONE OF ITS CASES and is not moved by this row: a
     *  pair nobody has ever attached is a row that does not exist, has no counter to name, and is still written by a
     *  {@code save()}. What changed is the other case, the pair that is MARKED and therefore has a counter - and that case
     *  has a statement now. */
    @Test
    void theTagRepositoryDeclaresFourGuardedWritesAndTheLinkRepositoryDeclaresTwo() {
        List<String> tagBulkWrites = new ArrayList<>();
        for (Method method : TagRepository.class.getMethods()) {
            if (method.isAnnotationPresent(Modifying.class)) {
                tagBulkWrites.add(method.getName());
            }
        }
        List<String> linkBulkWrites = new ArrayList<>();
        for (Method method : NoteTagRepository.class.getMethods()) {
            if (method.isAnnotationPresent(Modifying.class)) {
                linkBulkWrites.add(method.getName());
            }
        }
        java.util.Collections.sort(tagBulkWrites);
        java.util.Collections.sort(linkBulkWrites);

        assertEquals(List.of("markTagInactive", "recolourTagPair", "renameTagName", "restoreTag"), tagBulkWrites,
                "FOUR bulk writes, one per tag-ROW write - the rename, the recolour, the mark and the restore. The count"
                        + " is read off the shipped annotations so that 'the tag writes are guarded now' is a measured"
                        + " fact and not a header's claim about itself: " + tagBulkWrites);
        assertEquals(List.of("detachLinkOfNoteAndTag", "reviveLinkOfNoteAndTag"), linkBulkWrites,
                "TWO bulk writes on the link side, both guarded, both counting the counter AND the flag in their own"
                        + " WHERE: the detach marks and raises, the revive marks back and raises. The attach of a pair"
                        + " nobody ever attached is still a `save()` and no statement here - `NoteTagRepository`'s own"
                        + " header says why, in the paragraph beside the two that name what a detach used to be: "
                        + linkBulkWrites);

        assertNotNull(valueOf(TagRepository.class, "findTagOfCallerNamed"));
    }

    /** THE COUNTER READ THE GUARDED DETACH DEPENDS ON, pinned as a declared statement and as a shape: it asks one field
     *  of one row, it is a `@Query` and not an inherited lookup, and its answer is an {@code Optional} - because a link
     *  the database does not have must answer NOTHING and not the 0 that a bare {@code long} answers for "no row", when 0
     *  is also the real counter of every link row this database holds today (3 rows, all at 0, in the owner's own
     *  verification of {@code p8_33}). A {@code long} here would let {@code RevisionGuard} compare a number it cannot tell
     *  apart from an absence, which is the case docs/P8-PLAN.md section 45 item 7 names as the ambiguity this application
     *  refuses. Offline reading only: 0 {@code @DataJpaTest}, 0 {@code @SpringBootTest}, no connection (docs/P8-PLAN.md
     *  section 44), so what this row can read is the text and the return type and nothing about what either answers. */
    @Test
    void theLinkCounterReadIsADeclaredQueryOverThePairAndAnswersAnOptionalAndNotAZero() {
        String read = valueOf(NoteTagRepository.class, "revisionOfLinkOfNoteAndTag");

        assertTrue(read.contains("SELECT nt.revision"),
                "one field of one row, which is all a detach needs before it writes: " + read);
        assertTrue(read.contains("nt.noteId = :noteId") && read.contains("nt.tagId = :tagId"),
                "over the pair, the identifier the table owns: " + read);
        assertFalse(read.contains(":caller"), "no owner predicate, for the standing reason this file names for"
                + " findLinksOfNotes: a note_tag row carries no owner_id and the judgement is made on the rows it joins,"
                + " in the service, before this read is asked: " + read);

        java.lang.reflect.Method method = null;
        for (java.lang.reflect.Method candidate : NoteTagRepository.class.getMethods()) {
            if (candidate.getName().equals("revisionOfLinkOfNoteAndTag")) {
                method = candidate;
            }
        }
        assertNotNull(method, "the counter read is not a declared method of NoteTagRepository");
        assertEquals(java.util.Optional.class, method.getReturnType(),
                "Optional<Long> and not long: 'no row' and 'a row at zero' are two different answers and this read has"
                        + " to be able to give both");
        assertFalse(method.isAnnotationPresent(Modifying.class),
                "it is a read, and it is not the write: the write beside it is the row above");
    }

    /* THE TWO STATEMENTS STAGE 2 ADDED (2026-11-09, the owner's word "start the job"), read the same way - as declared
     * JPQL text, no connection, no `psql`, no schema read (docs/P8-PLAN.md section 44). They get their OWN rows rather
     * than being folded into the four above, because one of them breaks the pattern those four assert and that fact has
     * to be said in its own place. */

    /** THE CHIP READ IS TWO STATEMENTS OVER TWO MAPPED ENTITIES, and the OWNER AND THE FLAG sit on the TAG side only.
     *  This is the one read of this application whose owner predicate is not on the row it walks.
     *
     *  RE-POINTED 2026-11-10 BY `P8` STAGE E (docs/P8-PLAN.md section 67, the owner's word "4. Align with notes/nodes").
     *  THE HALF OF THIS ROW'S NAME THAT SAYS NO OWNER SITS ON THE LINK SIDE still stands, for the reason this file has
     *  always given: a {@code note_tag} row carries no {@code owner_id}. WHAT JOINED THE LINK SIDE IS THE FLAG and not an
     *  owner - a pairing can be filtered by its own state without naming anybody - so the sentence a reader must not carry
     *  away from this row is: the tag side still judges ownership, and the link side now judges whether the pairing is
     *  still in force. */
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

        // THE FLAG ON THE LINK HALF (2026-11-10, `P8` STAGE E): a detached pairing draws no chip. `TagService
        // #findTagLinksOfNotes` needed no change for that and its own header says why - it already dropped every link whose
        // tag the caller does not hold ACTIVE; a link the caller cannot see is now dropped the same way at the link side.
        assertTrue(links.contains("nt.active = TRUE"),
                "the chip read walks only the links that are still in force: " + links);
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
