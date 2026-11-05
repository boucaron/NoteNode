package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;
import com.notenode.backend.repository.NoteRepository;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group C's second slice - the four corners of `NoteService`'s guarded note writes that no test of this
 * repository ever reached.
 *
 * THE LINES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt`:
 *  - **513-515** the `written == null` half of `readBackAfterGuardedWrite` (a guarded write said one row, the read back
 *    of that same id answered nothing -> `StorageFailureException`). Reached here through `restoreNoteById`, which is
 *    the only caller of that private method that a test can drive to a second `findById` (line 905 -> line 511).
 *  - **759-760** the `written == 0` half of `deleteNoteById` -> `RevisionGuard.wroteNothing("note", "delete")`.
 *  - **767, 770** `deleteNoteById`'s `catch (StorageFailureException e) { throw e; }` - the re-raise that stops a
 *    failure being described a second time by the catch under it (ruling C4).
 *  - **912-915** `restoreNoteById`'s catch of anything unchecked -> the "An error occurred while restoring note with
 *    ID" sentence, carried to the caller as `StorageFailureException`.
 *
 * WHAT EACH OF THESE IS DRIVEN WITH, stated because the honesty of a mocked failure is the whole point of the file.
 * Every row here hands the MOCKED `NoteRepository` the answer a real Postgres would have answered in that case: a
 * `@Modifying` UPDATE answering 0 rows, a statement blowing up, a `findById` answering nothing after a statement that
 * just claimed one row. Nothing here changes main code, and nothing here pretends the failure was produced by the
 * database - the failure is injected, and what is measured is what the shipped service DOES with it.
 *
 * THE FIXTURES CARRY `setOwnerId(CALLER)` AND `setRevision(0L)` for a reason that is measured, not decorative
 * (`NoteServiceTest` 105-145 is the pattern this file copies): `OwnershipGuard.requiredNote` judges the loaded row
 * against the caller and `RevisionGuard.matches` judges the claimed counter against the row's own, and either refusal
 * would end the call before the line under test is reached.
 */
class EveryGuardedNoteWriteThatWroteNothingOrFoundNoRowBehindItIsAnsweredByItsOwnRefusalTest {

    private static final UUID NOTE_ID = UUID.fromString("f1a2b3c4-0d1e-4f2a-9b3c-4d5e6f7a8b9c");
    private static final UUID NODE_ID = UUID.fromString("a2b3c4d5-1e2f-4a3b-8c4d-5e6f7a8b9c0d");
    private static final String CALLER = "notenodedemo";

    private final NoteRepository notes = mock(NoteRepository.class);
    private final NoteNodeRepository nodes = mock(NoteNodeRepository.class);
    private final NoteAttachmentLinkService links = mock(NoteAttachmentLinkService.class);
    private final NoteService service = new NoteService(notes, nodes, links);

    /** A note of the caller's own, at counter 0, active - the row a delete is legal on. */
    private static Note note() {
        Note note = new Note();
        note.setId(NOTE_ID);
        note.setTitle("Title");
        note.setContent("body");
        note.setParentNotenodeId(NODE_ID);
        note.setActive(Boolean.TRUE);
        note.setOwnerId(CALLER);
        note.setRevision(0L);
        return note;
    }

    /** The same row MARKED, which is the only shape a restore has any work to do on. */
    private static Note markedNote() {
        Note note = note();
        note.setActive(Boolean.FALSE);
        return note;
    }

    /** The folder that note hangs under, active and the caller's own (a restore guards it: line 878). */
    private static NoteNode folder() {
        NoteNode node = new NoteNode();
        node.setId(NODE_ID);
        node.setName("Folder");
        node.setParentId(null);
        node.setActive(Boolean.TRUE);
        node.setOwnerId(CALLER);
        node.setRevision(0L);
        return node;
    }

    /**
     * LINES 513-515, through `restoreNoteById`. The guarded statement answered one row written (line 898-899), so the
     * read back at line 905 answering nothing is the contradiction the method header names, and the shipped answer is
     * 500-and-a-sentence and NOT a `null` the controller would print as a 404 about a row the database has.
     */
    @Test
    void aNoteTheRestoreGuardWroteAndCannotReadBackIsAStorageFailureAndNotALyingFourOhFour() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(markedNote()), Optional.empty());
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder()));
        when(notes.restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        StorageFailureException failure = assertThrows(StorageFailureException.class,
                () -> service.restoreNoteById(NOTE_ID, 0L, CALLER));

        assertEquals("Note with ID " + NOTE_ID + " was written and could not be read back.", failure.getMessage(),
                "the sentence line 515 builds, spelled here so a change to it is a change someone has to notice");
        assertInstanceOf(IllegalStateException.class, failure.getCause(),
                "the cause names the contradiction (line 516-517), which is why 513 is a failure and not an absence");
        assertTrue(failure.getCause().getMessage().contains("restore"),
                "and it says WHICH guard raised it - the action travels into the cause");

        verify(notes).restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(), eq(0L), eq(1L), eq(CALLER));
    }

    /**
     * LINES 759-760: the `@Modifying` mark answered ZERO rows on a row this method loaded a moment ago with its counter
     * matching - the row moved between the read and the statement. The shipped answer is the staleness refusal itself,
     * re-raised as itself by the catch at line 764, and never dressed as a storage failure.
     */
    @Test
    void aNoteMarkThatWroteNothingIsTheStalenessRefusalAndNotAStorageFailure() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(notes.markNoteInactive(eq(NOTE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.deleteNoteById(NOTE_ID, 0L, CALLER));

        assertEquals("This note has been changed by someone else since it was last seen: the delete was refused.",
                refused.getMessage(), "RevisionGuard's own sentence, spelled once in the guard and read here");
    }

    /**
     * LINES 767, 770: a `StorageFailureException` that came out of the try is handed on UNTOUCHED. The proof is object
     * identity, not the message: the same instance the caller threw comes back, so nothing under it re-described it.
     */
    @Test
    void aStorageFailureRaisedInsideTheDeleteIsHandedOnAsTheSameExceptionItArrivedAs() {
        StorageFailureException injected = new StorageFailureException("the connection pool went away mid-statement",
                new IllegalStateException("injected by this test, not by the database"));
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note()));
        when(notes.markNoteInactive(eq(NOTE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenThrow(injected);

        StorageFailureException thrown = assertThrows(StorageFailureException.class,
                () -> service.deleteNoteById(NOTE_ID, 0L, CALLER));

        assertSame(injected, thrown, "line 770 re-raises the instance; the catch under it never sees it");
        assertSame(injected.getCause(), thrown.getCause());
    }

    /**
     * LINES 912-915: anything unchecked that is not one of the six refusals line 907-908 hands on becomes the service's
     * own failure, with the sentence this method has always written to the server log now carried to the caller.
     */
    @Test
    void anUncheckedFailureInsideTheRestoreBecomesTheRestoreSFailureSentence() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(markedNote()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder()));
        when(notes.restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenThrow(new IllegalStateException("the statement was refused by the driver"));

        StorageFailureException failure = assertThrows(StorageFailureException.class,
                () -> service.restoreNoteById(NOTE_ID, 0L, CALLER));

        assertEquals("An error occurred while restoring note with ID " + NOTE_ID
                + ": the statement was refused by the driver", failure.getMessage(),
                "lines 914-915, spelled out: the method adds no new word, it carries the one it already logged");
        assertInstanceOf(IllegalStateException.class, failure.getCause());
    }

    /**
     * THE SAME METHOD'S OTHER SIDE, kept so the four rows above cannot be read as "every restore fails": a restore that
     * writes one row and reads it back answers `RestoreOutcome.restored` with the row the read back carried. This is
     * the path line 513 refuses when the read back answers nothing, so the file states both.
     */
    @Test
    void aRestoreThatWritesOneRowAndReadsItBackAnswersTheRowItReadBack() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(markedNote()), Optional.of(note()));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder()));
        when(notes.restoreNoteRow(eq(NOTE_ID), eq(NODE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        RestoreOutcome<Note> outcome = service.restoreNoteById(NOTE_ID, 0L, CALLER);

        assertTrue(outcome.written(), "RestoreOutcome.restored is the written-true half of the record");
        assertEquals(NOTE_ID, outcome.row().getId(),
                "and the row it carries is the one the read back answered (line 905-906), not the one the method "
                        + "loaded before its own bulk statement");
        verify(notes, never()).save(any());
    }
}
