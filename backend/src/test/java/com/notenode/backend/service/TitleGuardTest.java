package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.notenode.backend.exception.DuplicateNoteTitleException;
import com.notenode.backend.model.Note;

/**
 * P6 ASK 25 "(a)" (2026-11-04, docs/P6-PLAN.md section 23): THE TITLE RULE ITSELF, IN A FILE OF ITS OWN, the way
 * {@code OwnershipGuard} and (in the same ask) {@code RevisionGuard} got one. Before this file the rule was proved only
 * where it is called - {@code NoteServiceTest}, {@code NoteControllerTest}, {@code repository/TitleUniquenessRuleTest}
 * and {@code NoteOwnershipAcceptanceTest} each read a piece of it from their own side - and no file read the sentence as
 * one sentence. {@code TitleGuard} exists because the wording is written once; nothing pinned that it stayed once.
 *
 * WHAT IS PINNED HERE, with the call-site count read off `src/main/java` at this stop and not remembered:
 *  - FIVE sites call {@code TitleGuard.refuseIfClashing}, all with the subject "note", and the five actions are
 *    "create", "save", "rename", "move" and "version restore". Every refusal row below runs over all five, so a site
 *    that changes its action word fails by name instead of drifting quietly away from its neighbours.
 *  - an empty list, and a null list, answer NOTHING at all: this class is not the judge of whether a clash exists - the
 *    repository's read is, and the three (now four) rulings about what a clash IS live in
 *    {@code repository/NoteRepository} where they can be read in one place;
 *  - one clashing row produces one refusal whose sentence names the title exactly as it was handed, the folder ID, the
 *    words "capitalisation counts", and the site's own action;
 *  - a clashing row that the delete marked adds the second sentence out loud, because the reason is hidden from the
 *    notes panel unless the Show-deleted tick is on - that sentence is the ruling's honest half and it is pinned here;
 *  - the title is quoted VERBATIM: no trim, no lower-casing, no normalisation, which is what "exact-case" means in the
 *    rulings of 2026-10-31 and 2026-11-01 ("Titles are unique per folder and per owner").
 *
 * WHAT THIS FILE DOES NOT PROVE, said before any of it is read. It does not prove WHICH rows a clash is found among -
 * the per-folder, case-sensitive, marked-counts, per-owner predicate lives in the two declared reads of
 * {@code NoteRepository} and is read there ({@code repository/TitleUniquenessRuleTest}), not here. It proves no status
 * code and no body: what a client sees for this refusal (409, the one {@code application/problem+json} shape, the
 * sentence in `detail`) is pinned in the controller files and in {@code web/ApiProblemAdvice}. And it does not make the
 * folder half exist: {@code notenode.name} carries no uniqueness rule, and the asymmetry between a note write and a
 * folder write is a recorded fact of this repository, not something this file changes.
 *
 * ONE MEASUREMENT THIS FILE MADE AND DID NOT SILENCE: the header of {@code TitleGuard} says the rule "lands on two
 * addresses - POST /notes and PATCH /notes/{noteId}/rename". Read off the tree today it lands on FIVE - "save", "move"
 * and "version restore" joined it later. The older sentence is left exactly as written (a correction here is written
 * forward, never patched in) and the five pairs below are what this file pins.
 */
class TitleGuardTest {

    /** The folder every row of this file writes into. A harness id; no request leaves this JVM. */
    private static final UUID FOLDER = UUID.fromString("c0b38e2c-b7fb-49f9-a55d-68e876a00d2a");

    /** The five (subject, action) pairs {@code TitleGuard} is actually called with, read off `src/main/java` 2026-11-04. */
    private static final String[] TITLE_GUARDED_ACTIONS = {"create", "save", "rename", "move", "version restore"};

    private static String refusalSentence(String action, String title) {
        return "A note titled \"" + title + "\" is already in this folder (folder ID " + FOLDER
                + ", capitalisation counts): the " + action + " was refused.";
    }

    private static String markedSuffix() {
        return " The note that already holds this title is marked deleted here: restore it, or rename it, before "
                + "writing another one with that title.";
    }

    /** A stored note row, built the way the guard sees one: active or marked, with the title the row carries. */
    private static Note row(String title, boolean active) {
        Note note = new Note();
        note.setId(UUID.fromString("bbbbbb08-0000-0000-0000-000000000008"));
        note.setTitle(title);
        note.setContent("carried text");
        note.setParentNotenodeId(FOLDER);
        note.setActive(active);
        note.setRevision(0L);
        note.setOwnerId("notenodedemo");
        note.setCreateDate(LocalDateTime.now());
        return note;
    }

    // ------------------------------------------------------------------ the half that answers nothing

    @Test
    void anEmptyListOfClashesIsNotAClash() {
        for (String action : TITLE_GUARDED_ACTIONS) {
            TitleGuard.refuseIfClashing(Collections.<Note>emptyList(), "note", action, "rootNote", FOLDER);
        }
    }

    @Test
    void aNullHandedListIsNotAClashEitherAndIsNeverGuessedAt() {
        // The guard may not invent a judgement about a read that returned nothing usable.
        for (String action : TITLE_GUARDED_ACTIONS) {
            TitleGuard.refuseIfClashing(null, "note", action, "rootNote", FOLDER);
        }
    }

    // ------------------------------------------------------------------ the refusal, at every site

    @Test
    void oneClashingActiveRowIsRefusedAtEverySiteWithThatSiteOwnAction() {
        List<Note> clashing = List.of(row("rootNote", true));
        for (String action : TITLE_GUARDED_ACTIONS) {
            DuplicateNoteTitleException thrown = assertThrows(DuplicateNoteTitleException.class,
                    () -> TitleGuard.refuseIfClashing(clashing, "note", action, "rootNote", FOLDER),
                    "a write onto a taken title must be refused at the " + action + " site too");
            assertEquals(refusalSentence(action, "rootNote"), thrown.getMessage(),
                    "the wording is written once, so every site's sentence differs from its neighbour only in the action");
            assertTrue(thrown.getMessage().contains("capitalisation counts"),
                    "the ruling's case-sensitivity half is part of the sentence the user is owed");
        }
    }

    @Test
    void aClashWithAMarkedDeletedRowSaysOutLoudThatTheReasonIsHidden() {
        // Ruling 3 of 2026-10-31: a marked row's title counts. The honest half is to name that the user cannot see it.
        for (String action : TITLE_GUARDED_ACTIONS) {
            DuplicateNoteTitleException thrown = assertThrows(DuplicateNoteTitleException.class,
                    () -> TitleGuard.refuseIfClashing(List.of(row("rootNote", false)), "note", action, "rootNote", FOLDER));
            assertEquals(refusalSentence(action, "rootNote") + markedSuffix(), thrown.getMessage(),
                    "the second sentence is the ruling's honest half and it is not optional at any site");
            assertTrue(thrown.getMessage().contains("marked deleted here"));
            assertTrue(thrown.getMessage().contains("restore it, or rename it"));
        }
    }

    @Test
    void anActiveClashAndAMarkedClashReadAsDifferentSentences() {
        String active = assertThrows(DuplicateNoteTitleException.class,
                () -> TitleGuard.refuseIfClashing(List.of(row("rootNote", true)), "note", "create", "rootNote", FOLDER))
                        .getMessage();
        String marked = assertThrows(DuplicateNoteTitleException.class,
                () -> TitleGuard.refuseIfClashing(List.of(row("rootNote", false)), "note", "create", "rootNote", FOLDER))
                        .getMessage();
        assertFalse(active.contains("marked deleted"));
        assertTrue(marked.contains("marked deleted"));
        assertTrue(marked.startsWith(active), "the marked-deleted refusal is the same refusal plus the honest second line");
    }

    // ------------------------------------------------------------------ exactness of what is quoted

    @Test
    void theTitleIsQuotedExactlyAsItWasTypedNotAsANormalisedVersionOfIt() {
        // "exact" means exact: no trim, no case folding. A rename is refused for the text the caller typed.
        String typed = "  RootNote  ";
        DuplicateNoteTitleException thrown = assertThrows(DuplicateNoteTitleException.class,
                () -> TitleGuard.refuseIfClashing(List.of(row(typed, true)), "note", "rename", typed, FOLDER));
        assertTrue(thrown.getMessage().contains("\"" + typed + "\""),
                "the quoted title must be the string the body carried, spaces and case and all");
        assertTrue(thrown.getMessage().contains("RootNote"));
        assertFalse(thrown.getMessage().contains("rootnote"), "the guard does not lower-case what it quotes");
        assertFalse(thrown.getMessage().contains("\"RootNote\""),
                "the guard does not trim what it quotes either - the trailing spaces are part of the title");
    }

    @Test
    void capitalisationIsPartOfTheRuleAndTheSentenceSaysSo() {
        // rootNote and RootNote are two titles today (measured in this database at P5.2); the sentence says which rule
        // the caller ran into instead of leaving them to guess.
        DuplicateNoteTitleException thrown = assertThrows(DuplicateNoteTitleException.class,
                () -> TitleGuard.refuseIfClashing(List.of(row("rootNote", true)), "note", "create", "RootNote", FOLDER));
        assertTrue(thrown.getMessage().contains("A note titled \"RootNote\""));
        assertTrue(thrown.getMessage().contains("capitalisation counts"));
    }

    @Test
    void theFolderTheWriteWouldGoIntoIsNamedInTheSentence() {
        // "the same folder" is the whole rule, so a refusal that does not say which folder is not an answer the caller
        // can act on.
        DuplicateNoteTitleException thrown = assertThrows(DuplicateNoteTitleException.class,
                () -> TitleGuard.refuseIfClashing(List.of(row("rootNote", true)), "note", "move", "rootNote", FOLDER));
        assertTrue(thrown.getMessage().contains("folder ID " + FOLDER));
    }

    // ------------------------------------------------------------------ what a longer list means

    @Test
    void aListOfTwoClashingRowsIsStillOneRefusalAndItNamesTheFirst() {
        // Documented in the guard: the read can only produce one clash today, and if data ever made two possible the
        // first is what the sentence names. Pinned so a change here is a change and not a surprise.
        List<Note> two = List.of(row("rootNote", true), row("rootNote", false));
        DuplicateNoteTitleException thrown = assertThrows(DuplicateNoteTitleException.class,
                () -> TitleGuard.refuseIfClashing(two, "note", "save", "rootNote", FOLDER));
        assertEquals(refusalSentence("save", "rootNote"), thrown.getMessage(),
                "the first row is the one named, and the second does not add a sentence");
    }

    @Test
    void nothingInThisFileDecidesWhetherAClashExists() {
        // The guard's own javadoc says it is handed the rows; this rung says it out loud in the one shape a reader
        // can check: the same list is a refusal here and nothing at all in the next line.
        try {
            TitleGuard.refuseIfClashing(Collections.<Note>emptyList(), "note", "create", "rootNote", FOLDER);
        } catch (DuplicateNoteTitleException e) {
            fail("an empty list must never reach the sentence: " + e.getMessage());
        }
        assertThrows(DuplicateNoteTitleException.class,
                () -> TitleGuard.refuseIfClashing(List.of(row("rootNote", true)), "note", "create", "rootNote", FOLDER));
    }
}
