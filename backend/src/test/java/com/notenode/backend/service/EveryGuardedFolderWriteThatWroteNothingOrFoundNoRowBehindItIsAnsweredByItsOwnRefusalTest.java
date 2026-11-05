package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNull;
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

import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group C's third slice - `NoteNodeService`'s folder writes, the folder twins of the note rows written in
 * `EveryGuardedNoteWriteThatWroteNothingOrFoundNoRowBehindItIsAnsweredByItsOwnRefusalTest`.
 *
 * THE LINES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt`:
 *  - **273-275** `renameNodeTitle`'s catch of anything unchecked -> the log sentence and `return null`. This is the one
 *    write of the two services that still SWALLOWS: a delete failure became `StorageFailureException` under ruling C4
 *    and a folder delete under C5, but a rename failure still answers "no node", which the controller reads as a 404.
 *    That is what the shipped code does today and this file states it; docs/MASTER_PLAN.md sec 9 item P5.9 ("delete the
 *    swallow-and-return-false services") is where that shape is re-pointed, and stating it here is what the note at the
 *    top of `NoteServiceTest` lines 58-60 does for the note side.
 *  - **368-369** `deleteNodeById`'s `written == 0` -> `RevisionGuard.wroteNothing("folder", "delete")`.
 *  - **381, 384** `deleteNodeById`'s `catch (StorageFailureException e) { throw e; }` (ruling C5).
 *  - **458** `restoreNodeById`'s parent test, `1 of 4` branch outcomes missing - driven here BOTH ways round: the
 *    parent absent, and the parent present but still marked inactive.
 *  - **478-483** a folder the restore guard wrote and could not read back -> `StorageFailureException` (line 477's
 *    `restored == null` half).
 *  - **495-498** `restoreNodeById`'s catch of anything unchecked -> the "An error occurred while restoring node with
 *    ID" sentence.
 *
 * THE FIXTURES, and why they look the way they do (pattern measured at `NoteNodeServiceTest` 88-107): every folder here
 * carries `setOwnerId(CALLER)` because `OwnershipGuard.requiredFolder` refuses a folder a guarded write reaches whose
 * owner is not the caller, and `setRevision(0L)` because `RevisionGuard.matches` compares the claimed counter against
 * the row's own - a fixture with no counter is refused before the line under test is reached. The folder used for the
 * DELETE rows carries a PARENT on purpose: line 355's guard is `getParentId() == null AND countActiveRoots <= 1`, so a
 * folder with a parent never asks for the count and the write under test is what runs.
 *
 * Every failure here is INJECTED INTO THE MOCKED REPOSITORY - the answer a real Postgres would have given in that case,
 * handed to the service by a test. No main code moves, and nothing claims the database produced it.
 */
class EveryGuardedFolderWriteThatWroteNothingOrFoundNoRowBehindItIsAnsweredByItsOwnRefusalTest {

    private static final UUID NODE_ID = UUID.fromString("0b1c2d3e-4f50-4a1b-9c8d-1e2f3a4b5c6d");
    private static final UUID PARENT_ID = UUID.fromString("1c2d3e4f-5a61-4b2c-8d9e-2f3a4b5c6d7e");
    private static final String CALLER = "notenodedemo";

    private final NoteNodeRepository nodes = mock(NoteNodeRepository.class);
    private final NoteNodeService service = new NoteNodeService(nodes);

    /** A folder of the caller's own, active, at counter 0, hanging under PARENT_ID. */
    private static NoteNode folder(UUID id, UUID parentId, boolean active) {
        NoteNode noteNode = new NoteNode();
        noteNode.setId(id);
        noteNode.setName(parentId == null ? "root" : "node");
        noteNode.setParentId(parentId);
        noteNode.setActive(active);
        noteNode.setOwnerId(CALLER);
        noteNode.setRevision(0L);
        return noteNode;
    }

    /**
     * LINES 273-275. The statement refused for a reason that is not one of the three refusals line 270 hands on, so the
     * catch underneath logs "An error occurred while renaming the node title for ID ..." and answers `null`. The
     * shipped controller turns that `null` into a 404 about a folder the database has - which is the shape ruling C4
     * and C5 removed from the two delete paths and did NOT remove here. Stated as measured, not as wished.
     */
    @Test
    void aFolderRenameTheStorageRefusedIsStillSwallowedToNullWhichTheControllerReadsAsAFourOhFour() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder(NODE_ID, PARENT_ID, true)));
        when(nodes.renameNodeTitle(eq(NODE_ID), eq("Renamed"), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenThrow(new IllegalStateException("the statement was refused by the driver"));

        assertNull(service.renameNodeTitle(NODE_ID, "Renamed", 0L, CALLER),
                "lines 273-275 as shipped: an unchecked failure becomes no node, and the caller is told 404 about a"
                        + " folder the database has");
    }

    /**
     * LINES 368-369: the mark answered ZERO rows on a folder loaded a moment ago whose counter matched. The refusal is
     * `RevisionGuard`'s own, re-raised as itself by the catch at line 374, and the folder keeps its name, its parent
     * and its identifier because nothing was written.
     */
    @Test
    void aFolderMarkThatWroteNothingIsTheStalenessRefusalAndNotAStorageFailure() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder(NODE_ID, PARENT_ID, true)));
        when(nodes.markNodeInactive(eq(NODE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.deleteNodeById(NODE_ID, 0L, CALLER));

        assertEquals("This folder has been changed by someone else since it was last seen: the delete was refused.",
                refused.getMessage(), "the folder twin of the note sentence, spelled once in the guard");
    }

    /**
     * LINES 381, 384 (ruling C5): a `StorageFailureException` that came out of the try is handed on as the same
     * instance, so the catch at line 385 - which would have answered it with the delete sentence and a fresh wrapper -
     * never sees it. Identity is the proof.
     */
    @Test
    void aStorageFailureRaisedInsideTheFolderMarkIsHandedOnAsTheSameExceptionItArrivedAs() {
        StorageFailureException injected = new StorageFailureException("the connection pool went away mid-statement",
                new IllegalStateException("injected by this test, not by the database"));
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder(NODE_ID, PARENT_ID, true)));
        when(nodes.markNodeInactive(eq(NODE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenThrow(injected);

        StorageFailureException thrown = assertThrows(StorageFailureException.class,
                () -> service.deleteNodeById(NODE_ID, 0L, CALLER));

        assertSame(injected, thrown, "line 384 re-raises the instance itself");
        assertSame(injected.getCause(), thrown.getCause());
    }

    /**
     * LINE 458, FIRST HALF: the folder above is not in the database at all. The refusal is `ParentFolderMissingException`
     * and NOTHING is written - the mark never runs, so a restore refused here leaves the folder marked exactly as it
     * was. The measured proof of "nothing written" is the mock: `markNodeActive` was never asked.
     */
    @Test
    void aFolderWhoseParentIsGoneIsRefusedBeforeItsMarkIsWritten() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder(NODE_ID, PARENT_ID, false)));
        when(nodes.findById(PARENT_ID)).thenReturn(Optional.empty());

        ParentFolderMissingException refused = assertThrows(ParentFolderMissingException.class,
                () -> service.restoreNodeById(NODE_ID, 0L, CALLER));

        assertEquals("This folder cannot be restored: the folder it hung under is deleted or missing (folder ID "
                + PARENT_ID + ").", refused.getMessage(), "lines 467-468, spelled out - the ASK 21 re-wording, which"
                + " says what was refused and names the folder that blocks it, and stops there");
        verify(nodes, never()).markNodeActive(any(), any(), any(), anyLong(), anyLong(), any());
    }

    /**
     * LINE 458, SECOND HALF - the one the number said was missing: the parent IS there and is still marked inactive.
     * `OwnershipGuard.requiredFolder` judges the row being restored (line 444) and this fixture is the caller's own, so
     * the refusal that answers is the inactive-parent one.
     */
    @Test
    void aFolderWhoseParentIsStillMarkedIsRefusedInTheSameWordsAndJustAsBeforeItsMarkIsWritten() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder(NODE_ID, PARENT_ID, false)));
        when(nodes.findById(PARENT_ID)).thenReturn(Optional.of(folder(PARENT_ID, null, false)));

        ParentFolderMissingException refused = assertThrows(ParentFolderMissingException.class,
                () -> service.restoreNodeById(NODE_ID, 0L, CALLER));

        assertTrue(refused.getMessage().contains("deleted or missing"),
                "ASK 7 answer (b): the two branches this check covers are stated as one sentence, because a marked"
                        + " parent can be restored and a gone one cannot");
        verify(nodes, never()).markNodeActive(any(), any(), any(), anyLong(), anyLong(), any());
    }

    /**
     * LINES 478-483: `markNodeActive` answered one row and the read back at line 477 answered nothing. The folder is a
     * ROOT here (parentId null), so line 456's parent test is not what ends the call and line 477 is reached. The
     * answer is the storage failure, not a 404 about a folder this application just wrote.
     */
    @Test
    void aFolderTheRestoreGuardWroteAndCannotReadBackIsAStorageFailureAndNotALyingFourOhFour() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder(NODE_ID, null, false)), Optional.empty());
        when(nodes.markNodeActive(eq(NODE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER))).thenReturn(1);

        StorageFailureException failure = assertThrows(StorageFailureException.class,
                () -> service.restoreNodeById(NODE_ID, 0L, CALLER));

        assertEquals("Node with ID " + NODE_ID + " was written and could not be read back.", failure.getMessage(),
                "line 483, spelled out - the folder twin of `NoteService#readBackAfterGuardedWrite`'s sentence");
        assertInstanceOf(IllegalStateException.class, failure.getCause(),
                "the cause names the contradiction, which is why 478 is a failure and not an absence");
        assertTrue(failure.getCause().getMessage().contains("restore"));
    }

    /**
     * LINES 495-498: anything unchecked that is not one of the five refusals line 490-491 hands on becomes this
     * service's own failure, carrying the sentence the method has always written to the server log.
     */
    @Test
    void anUncheckedFailureInsideTheFolderRestoreBecomesTheRestoreSFailureSentence() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(folder(NODE_ID, null, false)));
        when(nodes.markNodeActive(eq(NODE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenThrow(new IllegalStateException("the driver refused the mark"));

        StorageFailureException failure = assertThrows(StorageFailureException.class,
                () -> service.restoreNodeById(NODE_ID, 0L, CALLER));

        assertEquals("An error occurred while restoring node with ID " + NODE_ID
                + ": the driver refused the mark", failure.getMessage(),
                "lines 497-498: no new wording, the one the method already logged");
        assertInstanceOf(IllegalStateException.class, failure.getCause());
    }

    /**
     * THE OTHER SIDE OF LINES 477-489, kept so the failure rows above cannot be read as "every folder restore fails":
     * a restore that writes one row and reads it back answers `RestoreOutcome.restored` with the row the read back
     * carried, and the counter pair the guarded statement was given is the pair the caller named.
     */
    @Test
    void aFolderRestoreThatWritesOneRowAndReadsItBackAnswersTheRowItReadBack() {
        NoteNode marked = folder(NODE_ID, null, false);
        NoteNode active = folder(NODE_ID, null, true);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(marked), Optional.of(active));
        when(nodes.markNodeActive(eq(NODE_ID), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER))).thenReturn(1);

        RestoreOutcome<NoteNode> outcome = service.restoreNodeById(NODE_ID, 0L, CALLER);

        assertTrue(outcome.written(), "RestoreOutcome.restored is the written-true half of the record");
        assertTrue(outcome.row().getActive(), "and the folder it carries is the one the read back answered (line 477)");
        verify(nodes).markNodeActive(eq(NODE_ID), eq(CALLER), any(), eq(0L), eq(1L), eq(CALLER));
    }
}
