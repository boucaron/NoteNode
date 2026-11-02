package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import static org.mockito.Mockito.inOrder;

import com.notenode.backend.exception.FolderMoveLoopException;
import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.MarkedFolderMoveRefusalException;
import com.notenode.backend.exception.RootFolderMoveRefusalException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;

/*
 * ITEM 26 (2026-10-30, docs/P5-PLAN.md section 2, opened on your word "Start the folder move" and ruled the same day by
 * your answers 1 to 7): the rules of the folder move, pinned where they are written. Plain Mockito over the real service
 * with its one collaborator mocked - the harness `service/NoteServiceTest`, `service/NoteNodeServiceTest` and
 * `service/NoteVersionRestoreServiceTest` run: no Spring context, no database, no live stack, nothing installed.
 *
 * WHAT A MOCK CANNOT CARRY, said before any of it is read, and it is the same three facts rows 7 and 8 named:
 *  - that `notenode.parent_id` is a real column with a real foreign key, or what that key does on delete;
 *  - that the `after_note_update`-family trigger on `notenode` answers a history row for a move (the trigger chain is
 *    `setup/sql/p5_13_historyChainOneTarget.SQL`, no mock runs it);
 *  - and above all the loop guard itself: `countMovedFolderOnTheParentsAbove` is a `WITH RECURSIVE` STATEMENT, and a
 *    mock answers whatever this file tells it to answer. This file can pin THAT THE SERVICE ASKS THE GUARD, WITH WHICH
 *    VALUES, IN WHICH ORDER, and that the guard's refusal stops the write. Whether the statement finds a real loop in a
 *    real database is a live reading, and the suite holds no database test at all (no `@SpringBootTest`, no
 *    `@DataJpaTest` - grep over src/test reads none), so that reading is the running stack and not this file.
 *
 * WHAT IS PINNED, each one a ruling of item 26 rather than a preference of this file:
 *  1. the caller's own name before anything is read (your word of 2026-10-30, item 28), and a refusal instead of a
 *     write with an empty name;
 *  2. the row's OWN counter, claimed and judged by the same guard as every other write (your answer 7);
 *  3. an absent folder or an absent target answers null - and the second read is not even asked when the first fails;
 *  4. a deleted folder does not move (your answer 6), and a deleted folder does not receive a move (your answer 5);
 *  5. the loop guard is ONE upward walk asked with the target, the moved folder and the depth cap (your answer 3,
 *     option b), and its refusal writes nothing;
 *  6. the order: both marked refusals, the root refusal and the loop refusal are answered BEFORE the counter
 *     comparison, and in that order, the way `NoteNodeService.deleteNodeById` puts the tree rule before the counter rule;
 *  7. the write itself: new parent, the caller's name, the moment, and the counter up by one, in one statement whose
 *     WHERE carries the number the caller named - and NOTHING under the moved folder rewritten;
 *  8. zero rows written is the staleness refusal, and a read back answering nothing after a write that reported one
 *     row is a storage failure and not an absence;
 *  9. THE NOTHING-WRITTEN ANSWER (your word of 2026-10-30, answer (b) of the last open question of item 26): a move to
 *     the folder the row ALREADY hangs under runs no statement, moves no counter, stamps nobody, and answers
 *     `MoveOutcome.alreadyUnderParent`, while a stale claim on that very move is refused FIRST - the order the two
 *     restore twins already pin.
 * 10. THE ROOT RULING (your word of 2026-10-30, item 26's second open question, the whole of it in one line: "you
 *     cannot move the root", nothing more): every root - `parent_id IS NULL`, active or marked - is refused before the
 *     loop walk is asked and before its own counter is judged, no statement runs, and a root that is ALSO marked is
 *     told it is deleted first, because the older ruling answers first.
 * 11. WHAT THE TEN ABOVE PREDATE, added forward by P5.1 row 5 commit 5 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1
 *     and Q2): THE OWNERSHIP OF THE MOVED FOLDER, asked before all of it. The moved folder belongs to WHO of this file
 *     on every row below, because `service/OwnershipGuard` refuses a folder a guarded write reaches that the caller does
 *     not own (403), and it is asked BEFORE the marked refusals, the root refusal, the loop walk and the counter - so a
 *     foreign caller is refused without being told the folder is deleted, is a root, or what its counter reads. THE
 *     TARGET is never owned by anybody in this harness's refusals and that is the ruling, not a gap: Q1(a) makes a
 *     folder VISIBLE to every role holder, so item 3's two reads, item 4's marked check on the target and item 9's
 *     "already hangs under" comparison stay unguarded.
 * 12. **THE HALF OF ITEM 11 THAT IS NO LONGER THE RULED SHAPE, named as a reversal rather than re-pointed quietly**
 *     (2026-11-02, P5.1 row 5 commit 12, docs/P5.1-PLAN.md section 20 item 2 - the owner's word "Notes should always
 *     have a folder", and the ruling that goes with it, "Fix the data, and check the schema to enforce that, and also we
 *     need to update the backend and the frontend to prevent it. So everything is aligned"). THE TARGET IS GUARDED, and
 *     the row that pinned the old answer -
 *     `ownFolderMovedIntoAnotherAccountTargetIsWrittenBecauseTheTargetIsReadNotGuarded` - is re-pointed into the
 *     refusal. What did NOT move is the visibility Q1(a) rules: item 3's two reads,
 *     item 4's marked check on the target and item 9's "already hangs under" comparison are still folder READS and stay
 *     un-guarded, and the marked refusal of a hidden target keeps its own sentence and its own place, now answered after
 *     the two ownership questions. Why it moved: a folder filed under a folder of another account is a subtree the
 *     account that owns it can no longer reach once commit 9 hid that other tree from it - which is the state the data
 *     half and the schema half the owner applied (`setup/sql/p5_28_perOwnerRoot.SQL`) exist to make impossible.
 */
class NoteNodeMoveServiceTest {

    private static final UUID FOLDER = UUID.fromString("bbbb0026-0000-0000-0000-000000000026");
    private static final UUID TARGET = UUID.fromString("cccc0026-0000-0000-0000-000000000027");
    private static final UUID DEEPER = UUID.fromString("dddd0026-0000-0000-0000-000000000028");

    private static final String WHO = "notenodedemo";

    private final NoteNodeRepository folders = mock(NoteNodeRepository.class);
    private final NoteNodeMoveService service = new NoteNodeMoveService(folders);

    /**
     * A live folder at the counter this suite names, hanging where this suite names it - and OWNED by WHO since
     * P5.1 row 5 commit 5 (2026-11-01), because the moved folder of every row below is judged against its owner before
     * anything else about it is judged. A folder of ANOTHER account is built by naming the other login on the fixture;
     * the measured fact behind the default is that all 7 folders of this database belong to `notenodedemo`.
     */
    private static NoteNode folder(UUID id, UUID parentId, long revision, boolean active) {
        NoteNode node = new NoteNode();
        node.setId(id);
        node.setName("folder-" + id.toString().substring(0, 4));
        node.setParentId(parentId);
        node.setActive(active);
        node.setRevision(revision);
        node.setOwnerId(WHO);
        return node;
    }

    // ---------------------------------------------------------------------------------------------

    @Test
    void aMoveThatNamesNoCallerIsRefusedBeforeAnythingIsReadOrWritten() {
        UnauthorizedException refused = assertThrows(UnauthorizedException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, null));

        assertEquals("A folder move records who made it: the credentials this request arrived with name no user.",
                refused.getMessage());
        verifyNoInteractions(folders);
    }

    @Test
    void aMoveThatNamesNoCounterIsRefusedBeforeAnythingIsReadOrWritten() {
        MissingRevisionException refused = assertThrows(MissingRevisionException.class,
                () -> service.moveFolder(FOLDER, TARGET, null, WHO));

        assertEquals("A folder move must name the revision it writes from: this request carries none.",
                refused.getMessage());
        verifyNoInteractions(folders);
    }

    @Test
    void anAbsentFolderAnswersNullAndTheTargetIsNeverAskedFor() {
        when(folders.findById(FOLDER)).thenReturn(Optional.empty());

        assertNull(service.moveFolder(FOLDER, TARGET, 3L, WHO));

        verify(folders).findById(FOLDER);
        verify(folders, never()).findById(TARGET);
        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    @Test
    void anAbsentTargetAnswersNullAndNeitherTheGuardNorTheWriteRuns() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.empty());

        assertNull(service.moveFolder(FOLDER, TARGET, 3L, WHO));

        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    @Test
    void aDeletedFolderIsNotMovedAndTheSentenceNamesWhichSideIsDeleted() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, TARGET, 3L, false)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, null, 1L, true)));

        MarkedFolderMoveRefusalException refused = assertThrows(MarkedFolderMoveRefusalException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder is deleted and cannot be moved: bring it back first (folder ID " + FOLDER + ").",
                refused.getMessage());
        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    @Test
    void aLiveFolderIsNotMovedIntoADeletedFolderAndTheSentenceNamesTheTarget() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, null, 1L, false)));

        MarkedFolderMoveRefusalException refused = assertThrows(MarkedFolderMoveRefusalException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder cannot be moved into a deleted folder (folder ID " + TARGET
                + "): restore that folder first, or choose another one.", refused.getMessage());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    @Test
    void aMoveIntoItselfOrIntoOwnDescendantsIsRefusedByTheUpwardWalkAndWritesNothing() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, FOLDER, 1L, true)));
        // The guard's answer: the moved folder IS on the chain of parents above the target. Whether that is a TRUE
        // answer about real rows is exactly what a mock cannot say - see the header.
        when(folders.countMovedFolderOnTheParentsAbove(TARGET, FOLDER, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH))
                .thenReturn(1L);

        FolderMoveLoopException refused = assertThrows(FolderMoveLoopException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("A folder cannot be moved into itself or into one of its own folders: that move would close a loop"
                + " the tree cannot be read past.", refused.getMessage());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    @Test
    void theGuardIsOneUpwardWalkAskedWithTheTargetFirstTheMovedFolderSecondAndTheDepthCapThird() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));
        when(folders.countMovedFolderOnTheParentsAbove(TARGET, FOLDER, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH))
                .thenReturn(0L);
        when(folders.moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), eq(WHO))).thenReturn(1);
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)),
                Optional.of(folder(FOLDER, TARGET, 4L, true)));

        NoteNode moved = service.moveFolder(FOLDER, TARGET, 3L, WHO).row();

        assertNotNull(moved);
        // The cap is not a magic number in the middle of a statement: it is read off the service's own constant, so a
        // change to it moves this row and cannot hide.
        verify(folders).countMovedFolderOnTheParentsAbove(eq(TARGET), eq(FOLDER),
                eq(NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH));
        assertEquals(1000, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH);
    }

    @Test
    void theTreeRefusalsAreAnsweredBeforeTheCounterIsJudgedAndTheWriteThatFollowsCarriesEveryPartOfTheRuling() {
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));
        when(folders.countMovedFolderOnTheParentsAbove(TARGET, FOLDER, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH))
                .thenReturn(0L);
        when(folders.moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), eq(WHO))).thenReturn(1);
        // The row the read back answers is the row the STATEMENT produced: the new parent, the counter one higher, the
        // name and the moment. A mock cannot show a statement setting columns - it can only show that this service ASKED
        // with those values, which is what the `order.verify` below does - so the stamp on the row below is the shape a
        // real database would answer, read back off it, and the live proof of the stamping is the running stack.
        NoteNode stamped = folder(FOLDER, TARGET, 4L, true);
        stamped.setLastChangedBy(WHO);
        stamped.setLastChangedAt(OffsetDateTime.parse("2026-10-30T22:11:25+01:00"));
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)), Optional.of(stamped));

        MoveOutcome<NoteNode> outcome = service.moveFolder(FOLDER, TARGET, 3L, WHO);
        NoteNode moved = outcome.row();

        // The one answer this write may report as "written": 200 with the row is the controller's half of the pair.
        assertTrue(outcome.written());

        assertEquals(TARGET, moved.getParentId());
        assertEquals(4L, moved.getRevision());
        assertEquals(WHO, moved.getLastChangedBy());
        assertNotNull(moved.getLastChangedAt());

        InOrder order = inOrder(folders);
        order.verify(folders).findById(FOLDER);
        order.verify(folders).findById(TARGET);
        order.verify(folders).countMovedFolderOnTheParentsAbove(TARGET, FOLDER,
                NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH);
        order.verify(folders).moveFolderToParent(eq(FOLDER), eq(TARGET), eq(WHO), any(OffsetDateTime.class),
                eq(3L), eq(4L), eq(WHO));
        // The read back, after the guarded write and not before it.
        order.verify(folders).findById(FOLDER);

        // The counter the caller named is in the WHERE and the next one is in the SET - one statement, no second write
        // anywhere under the moved folder, which is what the two argument pairs above and this file's `never()` rows
        // below add up to.
        verify(folders, never()).renameNodeTitle(any(), any(), any(), any(), anyLong(), anyLong(), any());
        // The two marking writes of the trash take five arguments, not the six the rename and the move take.
        verify(folders, never()).markNodeInactive(any(), any(), any(), anyLong(), anyLong(), any());
        verify(folders, never()).markNodeActive(any(), any(), any(), anyLong(), anyLong(), any());
        // No save, no delete, no second statement of any kind: `moveFolderToParent` is the only write this service may
        // issue, counted off the mock rather than promised in the sentence above.
        verify(folders, never()).save(any(NoteNode.class));
        verify(folders, never()).deleteById(any(UUID.class));
    }

    @Test
    void aGuardedWriteThatReportsZeroRowsIsTheStalenessRefusalWithTheMoveSentence() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));
        when(folders.countMovedFolderOnTheParentsAbove(TARGET, FOLDER, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH))
                .thenReturn(0L);
        when(folders.moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), eq(WHO))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder has been changed by someone else since it was last seen: the move was refused.",
                refused.getMessage());
        // The write WAS asked for - it is the write that answered zero rows. What is refused is the read back: with zero
        // rows there is no moved folder this application would be willing to describe, and it does not invent one.
        verify(folders, times(1)).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), eq(WHO));
    }

    @Test
    void aRowTheGuardWroteAndTheReadBackCannotFindIsAStorageFailureAndNotAnAbsence() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));
        when(folders.countMovedFolderOnTheParentsAbove(TARGET, FOLDER, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH))
                .thenReturn(0L);
        when(folders.moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), eq(WHO))).thenReturn(1);
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)), Optional.empty());

        StorageFailureException failure = assertThrows(StorageFailureException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("Node with ID " + FOLDER + " was written and could not be read back.", failure.getMessage());
    }

    @Test
    void aCounterOutOfDateOnArrivalIsRefusedBeforeAnyStatementRunsAndTheRefusalIsTheGuardsOwnSentence() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 5L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));
        when(folders.countMovedFolderOnTheParentsAbove(TARGET, FOLDER, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH))
                .thenReturn(0L);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder has been changed by someone else since it was last seen: the move was refused.",
                refused.getMessage());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    @Test
    void aFailureUnderneathIsReportedAsAStorageFailureCarryingItsOwnSentenceAndNotAsAnAbsence() {
        when(folders.findById(FOLDER)).thenThrow(new IllegalStateException("the connection closed mid-read"));

        StorageFailureException failure = assertThrows(StorageFailureException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertTrue(failure.getMessage().startsWith("An error occurred while moving folder " + FOLDER));
        assertTrue(failure.getMessage().contains("the connection closed mid-read"));
    }

    // ---------------------------------------------------------------------------------------------
    // THE NOTHING-WRITTEN ANSWER (your word of 2026-10-30, answer (b) of item 26's last open question). The case is a
    // move that names the folder the row already hangs under: nothing about the tree changes, so this service runs no
    // statement at all. The alternative this file first shipped - writing anyway - moved the counter, moved the
    // who-and-when and left a history row from the `after_notenode_update` trigger for a change that never happened,
    // and a counter spent by a no-op is a counter that then refuses somebody else's REAL write.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aMoveToTheFolderTheRowAlreadyHangsUnderWritesNothingAndAnswersTheNothingWrittenOutcome() {
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, TARGET, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));
        when(folders.countMovedFolderOnTheParentsAbove(TARGET, FOLDER, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH))
                .thenReturn(0L);

        MoveOutcome<NoteNode> outcome = service.moveFolder(FOLDER, TARGET, 3L, WHO);

        assertNotNull(outcome);
        assertFalse(outcome.written());
        // The row as it already stands: same parent, and the counter IT held - not one higher - because nothing was
        // written. A caller that adopts this row's number is still able to write it again, which is the point.
        assertEquals(TARGET, outcome.row().getParentId());
        assertEquals(3L, outcome.row().getRevision());
        // Nobody's stamp moved: an answer that says "someone changed this folder" would be a lie, and the trigger that
        // would have written a history row was never asked to run.
        assertNull(outcome.row().getLastChangedBy());

        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
        verify(folders, never()).save(any(NoteNode.class));
        // No write means no read back after a write: the row was read ONCE, on the way in.
        verify(folders, times(1)).findById(FOLDER);
        // The tree rule is still asked first - the order of the seven answers is not re-cut for the no-op case, it is
        // only stopped before the write instead of after the claim.
        verify(folders).countMovedFolderOnTheParentsAbove(eq(TARGET), eq(FOLDER),
                eq(NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH));
    }

    @Test
    void aNoOpMoveFromACallerWhoseCounterHasMovedOnIsRefusedBeforeTheNothingWrittenAnswer() {
        // The order your word of 2026-10-30 keeps, spelled here because it is a choice and not a side-effect: the CLAIM
        // is judged before the nothing-written answer, so a caller looking at an old screen is refused rather than
        // comforted. `restoreNoteByIdRefusesAnAlreadyActiveRowThatHasMovedInsteadOfAnswering204` pins the same order on
        // both restore twins.
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, TARGET, 5L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));
        when(folders.countMovedFolderOnTheParentsAbove(TARGET, FOLDER, NoteNodeMoveService.MAX_ANCESTOR_WALK_DEPTH))
                .thenReturn(0L);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder has been changed by someone else since it was last seen: the move was refused.",
                refused.getMessage());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    // ---------------------------------------------------------------------------------------------
    // THE ROOT RULING (your word of 2026-10-30, item 26's second open question, ruled in one line: "you cannot move the
    // root", nothing more). EVERY root, active or marked, and no second half to the ruling: the refusal is written here
    // because this service owns the rule, the `Move` menu entry stays live over a picked root, and the sentence below is
    // what the person who confirms is told. It is asked before the loop walk because a root's parent is on the row this
    // service already read, and a refusal that needs no database statement asks for none.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aRootIsRefusedBeforeTheLoopWalkIsAskedAndBeforeItsOwnCounterIsJudgedAndNoStatementRuns() {
        // The row carries 5 and the caller named 3, so this single row pins the ORDER as well as the refusal: a root whose
        // screen is out of date is told it is a root, not that its number is stale - the tree rule first, the counter
        // rule after it, the same order the marked pair and the loop keep.
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, null, 5L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));

        RootFolderMoveRefusalException refused = assertThrows(RootFolderMoveRefusalException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder is a root of the tree and cannot be moved: a root stays at the top level (folder ID "
                + FOLDER + ").", refused.getMessage());
        // Nothing ran: not the upward walk, not the guarded write, not a save. The alternative - asking the guard first -
        // would spend a database statement on a refusal the row alone already answers.
        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
        verify(folders, never()).save(any(NoteNode.class));
    }

    @Test
    void aRootThatIsAlsoMarkedInactiveIsToldItIsDeletedFirstBecauseTheOlderRulingAnswersFirst() {
        // The two refusals this file carries can both be true of one row, and the order the service was ruled to keep says
        // which sentence that row gets: your answers 5 and 6 of 2026-10-30 came before the root ruling of the same day,
        // and "bring it back first" is the one a person can act on.
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, null, 3L, false)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));

        MarkedFolderMoveRefusalException refused = assertThrows(MarkedFolderMoveRefusalException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder is deleted and cannot be moved: bring it back first (folder ID " + FOLDER + ").",
                refused.getMessage());
        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
    }

    /*
     * ==============================================================================================
     * WHO MAY MOVE WHICH FOLDER (2026-11-01, P5.1 row 5 commit 5, docs/P5.1-PLAN.md section 3.7 Q1,
     * Q2, Q3 and Q6). THE MOVED FOLDER is guarded, THE TARGET IS NOT, and the two halves are one ruling
     * read two ways: a folder is VISIBLE to every role holder - which is what keeps the tree walkable for
     * `notenodeallowed`, who owns no folder at all - and WRITABLE only by its owner, which is what the
     * moved row is judged against. The guard sits after BOTH rows are in hand and before every fact this
     * method could answer about the moved one: its marked state, its being a root, the loop walk, its
     * counter, the nothing-written answer. The pair of 404s this service has answered since item 26 - an
     * identifier either half does not have - is unchanged, and pinned below as unchanged.
     * ==============================================================================================
     */

    @Test
    void theMovedFolderOfAnotherAccountIsRefusedAboveItsOwnMarkedAndRootRefusalsAndBeforeTheWalk() {
        // One row on which ALL THREE of this service's own refusals would be true: marked, a root, and a counter the
        // caller named correctly. Without the ownership half it answers "bring it back first"; with it, a stranger is
        // refused 403 and is told none of the three.
        NoteNode foreign = folder(FOLDER, null, 3L, false);
        foreign.setOwnerId("notenodeallowed");
        when(folders.findById(FOLDER)).thenReturn(Optional.of(foreign));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));

        ForeignRowException refused = assertThrows(ForeignRowException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder belongs to another account: the move was refused.", refused.getMessage());
        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
        verify(folders, never()).save(any(NoteNode.class));
    }

    /**
     * THE ORDER, in the form that leaves no room for a doubt: a moved folder that is live, has a parent, is not on any
     * loop and carries EXACTLY the counter the caller names. Every refusal this service could answer is unavailable, so
     * the only answer left is the ownership one - and a foreign caller is never told the number matched.
     */
    @Test
    void aForeignCallerNamingTheCounterTheMovedFolderReallyCarriesIsRefusedAnywayAndTheWalkNeverRuns() {
        NoteNode foreign = folder(FOLDER, TARGET, 3L, true);
        foreign.setOwnerId("notenodeallowed");
        when(folders.findById(FOLDER)).thenReturn(Optional.of(foreign));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));

        assertThrows(ForeignRowException.class, () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));
        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    /**
     * THE TARGET HALF, RE-POINTED IN THE OPEN at row 5 commit 12 (2026-11-02, docs/P5.1-PLAN.md section 20 item 2). It
     * used to read `ownFolderMovedIntoAnotherAccountTargetIsWrittenBecauseTheTargetIsReadNotGuarded` and it pinned the
     * ruling commit 5 shipped: Q1(a) makes a folder visible to every role holder, this method guarded only the row it
     * wrote, and a folder of WHO's own moved under a folder of `notenodeallowed`'s was written and answered 200 with the
     * new parent. That claim could not survive "notes should always have a folder": since commit 9 hid a foreign tree
     * from the account that owns nothing in it, the account that owns the moved row is the one that loses sight of it -
     * a whole subtree answering no read of the tree and no read of the trash. The refusal is `OwnershipGuard`'s own, at
     * the SAME place in the order the moved half has always kept. And the note this row used to carry is still worth
     * carrying: today this database holds one folder set per account (`notenodeallowed` owns `yesy` and `xcv`, measured
     * 02/11/2026 at `C:/msys64/tmp/p6_r168_out.txt`), so the live version of this refusal is read off the running stack
     * and not off this harness.
     */
    @Test
    void ownFolderCanNoLongerBeMovedIntoAnotherAccountsTargetAndNothingIsWritten() {
        NoteNode foreignTarget = folder(TARGET, DEEPER, 1L, true);
        foreignTarget.setOwnerId("notenodeallowed");
        NoteNode moved = folder(FOLDER, DEEPER, 3L, true);
        when(folders.findById(TARGET)).thenReturn(Optional.of(foreignTarget));
        when(folders.findById(FOLDER)).thenReturn(Optional.of(moved));

        ForeignRowException refused = assertThrows(ForeignRowException.class,
                () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));

        assertEquals("This folder belongs to another account: the move was refused.", refused.getMessage(),
                "the same sentence the moved half builds, and it names no owner");
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
        verify(folders, never()).save(any(NoteNode.class));
        assertEquals(3L, moved.getRevision().longValue(),
                "the row that was refused keeps its counter: a refusal that never ran the write spends nothing");
        assertEquals(DEEPER, moved.getParentId(), "and it stays where its own account left it");
    }

    /** THE ORDER on the target half, pinned the way the moved half pins its own: on one fixture on which BOTH this
     *  method's refusals about a target are true - the target is another account's AND the delete has marked it - with
     *  a counter the caller named WRONG on purpose. A caller refused for the target's owner is told nothing else: not
     *  that it is deleted, and not that their number was out of date. */
    @Test
    void aTargetOfAnotherAccountIsRefusedAboveItsOwnMarkedFactAndTheCounterClaimIsNeverJudged() {
        NoteNode foreignMarkedTarget = folder(TARGET, DEEPER, 1L, false);
        foreignMarkedTarget.setOwnerId("notenodeallowed");
        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, DEEPER, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.of(foreignMarkedTarget));

        ForeignRowException refused = assertThrows(ForeignRowException.class,
                () -> service.moveFolder(FOLDER, TARGET, 99L, WHO), "a 99 nobody carries: the stale answer is not this one");

        assertEquals("This folder belongs to another account: the move was refused.", refused.getMessage());
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
        verify(folders, never()).countMovedFolderOnTheParentsAbove(any(), any(), anyInt());
    }

    /**
     * THE TWO 404S OF ITEM 26 ARE UNTOUCHED by this commit, and the row says so: an identifier either half of a move
     * does not have still answers null, which `NoteNodeMoveController` answers as its twin-identifier 404 - before and
     * without needing the ownership question. A caller who owns nothing here is refused exactly as they always were.
     */
    @Test
    void anAbsentIdentifierOnEitherHalfOfAMoveKeepsItsOwnAnswerAndIsNotTurnedIntoA403() {
        when(folders.findById(FOLDER)).thenReturn(Optional.empty());
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));
        assertNull(service.moveFolder(FOLDER, TARGET, 3L, WHO), "no such moved folder is still no such folder");

        when(folders.findById(FOLDER)).thenReturn(Optional.of(folder(FOLDER, TARGET, 3L, true)));
        when(folders.findById(TARGET)).thenReturn(Optional.empty());
        assertNull(service.moveFolder(FOLDER, TARGET, 3L, WHO), "and no such target is still no such target");

        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }

    /** A moved folder that names no owner is refused too - the fail-closed default, the ruling open (docs/P5.1-PLAN.md
     *  section 0.3), pinned so a change of ruling is a change. */
    @Test
    void aMovedFolderThatNamesNoOwnerIsRefusedRatherThanClaimed() {
        NoteNode ownerless = folder(FOLDER, TARGET, 3L, true);
        ownerless.setOwnerId(null);
        when(folders.findById(FOLDER)).thenReturn(Optional.of(ownerless));
        when(folders.findById(TARGET)).thenReturn(Optional.of(folder(TARGET, DEEPER, 1L, true)));

        assertThrows(ForeignRowException.class, () -> service.moveFolder(FOLDER, TARGET, 3L, WHO));
        verify(folders, never()).moveFolderToParent(any(), any(), any(), any(), anyLong(), anyLong(), any());
    }
}
