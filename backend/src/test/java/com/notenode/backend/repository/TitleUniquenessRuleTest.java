package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.web.bind.annotation.ExceptionHandler;

import com.notenode.backend.exception.DuplicateNoteTitleException;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * WHY THIS FILE EXISTS (2026-10-31, your word "a" on the duplicate-title ruling and your three answers to its
 * prerequisites - docs/P5-ITEM26-STOP-20261031-1755.md "WHAT REMAINS" item 1). The ruling has three parts, and every
 * one of them is a fact about a STATEMENT, not about Java:
 *
 *   (1) PER FOLDER     -> `n.parentNotenodeId = :parentNoteNode` decides which notes are compared.
 *   (2) CASE-SENSITIVE -> `n.title = :title`, with no `lower(...)` and no trim anywhere in it.
 *   (3) A MARKED ROW'S TITLE COUNTS -> the statement carries NO `active` filter, unlike every other list of this file.
 *
 *   THE FOURTH PART, added by a later ruling and deliberately not folded into the three above: (4) ONE OWNER'S ROWS ->
 *   `n.ownerId = :caller`, put into both reads by P5.1 row 5 commit 3 (2026-11-01) as a DEFAULT awaiting your word and
 *   RULED the same day by docs/P5.1-PLAN.md section 10 ruling 2, your words "Titles are unique per folder and per
 *   owner". It is the part that changes what the rule MEANS: a folder may now hold two notes of one exact title, one
 *   per account, and the clash a refusal is built from is always a row the caller can see and act on. The alternative
 *   was the unfiltered read, which refuses a create 409 about a row the caller cannot see, rename, move or delete - a
 *   refusal with no action in it. Measured before and after (`C:/msys64/tmp/p6_r30_out.txt`, `p6_r47_out.txt`): this
 *   database holds no such pair today, so the ruling changes no answer this application gives, only answers a second
 *   account's write would otherwise have created.
 *
 * A mocked row cannot see any of the three. Every repository in `src/test` is a MOCK and a mock never runs a statement
 * (the header of `NativeReadProjectionTest` says so, and there is no `@SpringBootTest` or `@DataJpaTest` in this suite),
 * and a declared query is PARSED when the application boots, not when the suite runs (the header of
 * `repository/NoteRepository` says so). So the only way to pin these three rulings without a database is the idiom this
 * package already uses for a projection that can drift: read the statement's OWN text out of the shipped interface and
 * refuse a drift.
 *
 * WHAT THIS CAN PROVE: that the two reads of the title rule ask the question the ruling says they ask, and that the
 * refusal they produce has a mapping into the one error shape of this application. WHAT IT CANNOT PROVE: that the
 * statements PARSE - a JPQL typo is answered by the boot, not here - that the database enforces nothing (it does not:
 * there is no unique constraint added, and none is needed for a rule the service applies), and what any address
 * actually answers on the wire. The boot and the live proof are named as owed for those, exactly as
 * `GuardedWriteClearingTest` names its own limit.
 *
 * IT WAS WATCHED FAILING, as the file above it was: `lower(:title)` put into the create read for one run answered
 * `titleUniquenessIsCaseSensitive` red (C:/msys64/tmp/p5_r136_guard_bites.txt), and the text back to its shipped shape
 * made the suite green again. A guard nobody has seen fail is a guess about the future.
 */
class TitleUniquenessRuleTest {

    /** The two reads of the rule, named rather than discovered by reflection over every method. */
    private static final Method CREATE_READ;
    private static final Method RENAME_READ;

    static {
        try {
            CREATE_READ = NoteRepository.class.getMethod("findNotesHoldingTitle",
                    java.util.UUID.class, String.class, String.class);
            RENAME_READ = NoteRepository.class.getMethod("findNotesHoldingTitleOtherThan",
                    java.util.UUID.class, String.class, java.util.UUID.class, String.class);
        } catch (NoSuchMethodException e) {
            throw new AssertionError(
                    "the title rule's two reads are gone from NoteRepository - the guard cannot read a rule that is not there",
                    e);
        }
    }

    private static String textOf(Method method) {
        Query query = method.getAnnotation(Query.class);
        assertTrue(query != null, method.getName() + " is expected to be a declared @Query");
        return query.value();
    }

    /** THE FAMILY, pinned so it cannot grow sideways: TWO reads, because the rule needs to know whether the write has a
     *  row of its own to exclude. FIVE write paths consult them today - create, rename, save (`editNoteRow` writes a
     *  title AND a folder), move (which carries a title across a folder boundary without typing one) and the version
     *  restore (which writes the title a saved version carried). Which service method asks which read is pinned in
     *  `NoteServiceTest` and `NoteVersionRestoreServiceTest`, not here, because reflection cannot see a call site. A
     *  THIRD read here must move this number on purpose. */
    @Test
    void theTitleRuleIsReadTwoWaysAndNoMore() {
        List<Method> titleReads = new ArrayList<>();
        for (Method method : NoteRepository.class.getMethods()) {
            if (method.isAnnotationPresent(Query.class) && !method.isAnnotationPresent(Modifying.class)
                    && method.getName().startsWith("findNotesHoldingTitle")) {
                titleReads.add(method);
            }
        }

        assertEquals(2, titleReads.size(),
                "the title rule grew a read - re-read which write path the new one answers before adding it");
    }

    /** ANSWER 1, PER FOLDER: both reads name a folder, and neither is a whole-table read. A rule that compares titles
     *  without naming the folder is the GLOBAL rule that was NOT chosen, and it would already be breaking rows this
     *  database holds today (`test` under `child` and `test` under `test2Ren`). */
    @Test
    void theTitleRuleJudgesAFolderAndNotTheWholeTable() {
        for (Method read : List.of(CREATE_READ, RENAME_READ)) {
            assertTrue(textOf(read).contains("n.parentNotenodeId = :parentNoteNode"),
                    read.getName() + " must compare titles inside one folder: " + textOf(read));
        }
    }

    /** ANSWER 2, CASE-SENSITIVE: the comparison is the typed title against the stored title, with no folding of case
     *  and no trimming hiding in the statement. `rootNote` and `RootNote` live in the same folder (NoteNode
     *  Documentation) and are two titles; a `lower(...)` here would make them one and would outlaw a row that was
     *  written before any such rule existed. */
    @Test
    void titleUniquenessIsCaseSensitive() {
        for (Method read : List.of(CREATE_READ, RENAME_READ)) {
            String text = textOf(read);
            assertTrue(text.contains("n.title = :title"),
                    read.getName() + " must compare the title exactly: " + text);
            assertFalse(text.toLowerCase().contains("lower("),
                    read.getName() + " folds case, which answers 2 of the ruling did not choose: " + text);
            assertFalse(text.toLowerCase().contains("upper("),
                    read.getName() + " folds case, which answers 2 of the ruling did not choose: " + text);
            assertFalse(text.contains("trim("),
                    read.getName() + " trims the title, which is a fourth rule nobody ruled: " + text);
        }
    }

    /** ANSWER 3, A MARKED-DELETED ROW'S TITLE COUNTS. Every other list of this file filters on `active`, and this one
     *  must NOT: a note the delete marked keeps its title spoken for, so a Restore can never find its own title taken
     *  by a note created while it was hidden. Read as the absence of a filter, because the absence IS the ruling. */
    @Test
    void aMarkedDeletedRowsTitleStillCounts() {
        for (Method read : List.of(CREATE_READ, RENAME_READ)) {
            String text = textOf(read);
            assertFalse(text.contains("n.active"),
                    read.getName() + " filters marked rows out, which answers 3 of the ruling said it must not: "
                            + text);
        }
    }

    /** ANSWER 4, ONE OWNER'S ROWS (docs/P5.1-PLAN.md section 10 ruling 2, your words "Titles are unique per folder and
     *  per owner"): the comparison runs inside one account's rows. Read the same way the other three are read - the
     *  shipped text of both statements - because the whole ruling is a fact about two WHERE clauses. What it allows is
     *  the half a mocked row cannot show and the acceptance file pins as an ANSWER (`
     *  NoteOwnershipAcceptanceTest#aTitleOfAnotherAccountInTheSameFolderIsNotAClashForTheAccountWriting`): the same
     *  title, in the same folder, held by two accounts is two legal rows. What it keeps is the half this file can pin:
     *  a caller still clashes with its OWN row in its OWN folder. */
    @Test
    void theTitleRuleJudgesOneOwnersRowsAndNotTheWholeFolder() {
        for (Method read : List.of(CREATE_READ, RENAME_READ)) {
            String text = textOf(read);
            assertTrue(text.contains("n.ownerId = :caller"),
                    read.getName() + " compares titles across accounts, which ruling 2 of docs/P5.1-PLAN.md section 10"
                            + " refused - a refusal must be about a row the caller can see and act on: " + text);
        }
    }

    /** THE RENAME READ EXCLUDES ITS OWN ROW, and the create read has nothing to exclude. The first half is what keeps a
     *  rename onto the title a row already has allowed; the second half is why there are two statements and not one
     *  with a maybe-argument. */
    @Test
    void theRenameExcludesItsOwnRowAndTheCreateExcludesNothing() {
        assertTrue(textOf(RENAME_READ).contains("n.id <> :excludeNoteId"),
                "a rename that keeps its own title must not clash with itself: " + textOf(RENAME_READ));
        assertFalse(textOf(CREATE_READ).contains("n.id"),
                "the create half has no row to exclude; if it grows one, it is answering a different write: "
                        + textOf(CREATE_READ));
    }

    /** THE REFUSAL HAS A MAPPING, or the rule would end as a 500. Read off the advice's own annotation, the same way
     *  this package reads everything else: the shipped text, not a wish about it. */
    @Test
    void theRefusalIsMappedIntoTheOneErrorShapeOfThisApplication() {
        boolean mapped = false;
        for (Method handler : ApiProblemAdvice.class.getDeclaredMethods()) {
            ExceptionHandler onHandler = handler.getAnnotation(ExceptionHandler.class);
            if (onHandler != null && List.of(onHandler.value()).contains(DuplicateNoteTitleException.class)) {
                mapped = true;
            }
        }

        assertTrue(mapped,
                "DuplicateNoteTitleException has no handler in ApiProblemAdvice, so a refused title would answer as an "
                        + "unmapped failure and the browser would show a network error instead of the refusal's sentence");
    }
}
