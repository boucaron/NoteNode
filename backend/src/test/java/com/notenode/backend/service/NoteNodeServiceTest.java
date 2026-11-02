package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.RootNodeUndeletableException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;

/*
 * P5.14 (THE PROTECTED ROOT) - the node service slice of the harness. Plain Mockito over the real NoteNodeService
 * with NoteNodeRepository mocked, the same shape NoteServiceTest uses: no Spring context, no database, no live stack,
 * nothing installed.
 *
 * WHY A NEW FILE AND NOT MORE ROWS IN NoteNodeControllerTest: the rule lives in the service, and the controller test
 * can only pin the shape of an answer it is told to give. The distinction this file exists to hold is which node the
 * rule applies to, which only the service can decide.
 *
 * THE RULE, spelled: a ROOT is a node whose parentId is null (data, not a constant - no uuid appears in this file),
 * and the LAST ACTIVE ROOT cannot be deleted. It is not "roots are undeletable": a second active root makes this one
 * deletable, so a top-level node created by mistake is not permanently stuck.
 *
 * RE-POINTED 2026-10-30 by the piece "EVERY WRITE NAMES ITS CALLER" (docs/P5-PLAN.md section 2 item 28, your answer
 * "C" - both tables in one pass, your answer 4 - every write case): every write method of this service gained the
 * caller's login name as its LAST parameter, and every guarded statement of `repository/NoteNodeRepository` gained
 * `:changedBy` and `:changedAt` between the row it names and the counter pair it guards. Every stub and verify of those
 * statements in this file moved with them, from the exact-argument form to the matcher form - the moment is the
 * service's own `OffsetDateTime.now()` and no fixture can predict it. WHAT EACH PIN CLAIMS did not move. The eight rows
 * at the end are the ones this piece owns: the name and the moment on all four folder writes, and the 401 refusal of
 * each of them.
 */
class NoteNodeServiceTest {

    private static final UUID NODE_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID PARENT_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    /**
     * The caller every row of this file hands the service - the login name `service/CallerLogin` reads out of a token,
     * the folder twin of the same constant in `NoteServiceTest`. Spelled once because the rows at the end of this file
     * pin the name that LANDS on the row.
     */
    private static final String CALLER = "notenodedemo";

    /**
     * THE OTHER REAL ACCOUNT of this deployment (docs/P5.1-PLAN.md ASK 1). Measured at 2026-11-01 (section 0.3, read as
     * the `notenode` role): `notenodeallowed` owns 1 active note and 3 marked ones and NO folder, and all 7 folders of
     * this database are `notenodedemo`'s. So the foreign-folder fixtures below stand on the RULE Q1(a) rules (a folder
     * is visible to every role holder and writable only by its owner) and not on a row this database contains today -
     * named here rather than left for a reader to assume.
     */
    private static final String FOREIGNER = "notenodeallowed";

    /** The first page, in the shape a controller hands this service (P5.10, 2026-10-29). */
    private static final org.springframework.data.domain.Pageable PAGE =
            org.springframework.data.domain.PageRequest.of(0, 50);

    private final NoteNodeRepository nodes = mock(NoteNodeRepository.class);
    private final NoteNodeService service = new NoteNodeService(nodes);

    /**
     * A FOLDER AS THIS DATABASE READS IT (2026-11-01, P5.1 row 5 commit 5): the owner is the caller's, because
     * `service/OwnershipGuard` refuses a folder a guarded write reaches whose owner is not the caller - rename, delete,
     * restore and move are the four writes Q1 rules "writable only by its owner", and every one of them loads the row
     * through the inherited `findById` the guard stands in front of. Measured fixture: all 7 folders of this database
     * belong to `notenodedemo`, which is the CALLER of this file. Rows that must be somebody else's name the other
     * login on the fixture after the helper, and the create rows below do exactly that.
     */
    private static NoteNode node(UUID id, UUID parentId) {
        NoteNode noteNode = new NoteNode();
        noteNode.setId(id);
        noteNode.setName(parentId == null ? "root" : "node");
        noteNode.setParentId(parentId);
        noteNode.setActive(true);
        noteNode.setOwnerId(CALLER);
        return noteNode;
    }

    /**
     * THE GUARD ITSELF. A root with no other active root beside it is refused, the refusal travels as an exception
     * (not as false: false already means "no such node" and the controller answers 404 with it), and deleteById is
     * never reached. This is the row that protects the tree's top, and with it every note hanging under it -
     * note.parent_notenode_id carries ON DELETE CASCADE (setup/sql/createSchema.SQL:524).
     */
    @Test
    void theLastActiveRootIsRefusedAndNeverDeleted() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node(NODE_ID, null)));
        when(nodes.countActiveRoots(CALLER)).thenReturn(1L);

        RootNodeUndeletableException refused = assertThrows(RootNodeUndeletableException.class,
                () -> service.deleteNodeById(NODE_ID, 0L, CALLER));

        assertEquals("Node with ID " + NODE_ID + " is the last root of your tree and cannot be deleted.",
                refused.getMessage());
        verify(nodes, never()).deleteById(any(UUID.class));
        verify(nodes, never()).save(any(NoteNode.class));
        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** THE RULE IS NOT "ROOTS ARE UNDELETABLE": with a second active root alive, this one is marked. */
    @Test
    void aRootIsStillMarkedInactiveWhenAnotherActiveRootRemains() {
        NoteNode root = node(NODE_ID, null);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(root));
        when(nodes.countActiveRoots(CALLER)).thenReturn(2L);
        when(nodes.markNodeInactive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        assertEquals(true, service.deleteNodeById(NODE_ID, 0L, CALLER));

        // RE-POINTED at P5.7 (2026-10-29/30): what the mark IS has moved. It is no longer `save(the row this method
        // loaded)` with its flag flipped in memory - it is one guarded statement naming the flag, the counter one higher,
        // and the counter the caller named in its WHERE. `never()).save` pins that the old shape is gone.
        verify(nodes).markNodeInactive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(nodes, never()).save(any(NoteNode.class));
        verify(nodes, never()).deleteById(NODE_ID);
    }

    /**
     * P5.1 ROW 5 COMMIT 10 (2026-11-02, docs/P5.1-PLAN.md section 20, the owner's word "Notes should always have a
     * folder", then "Fix the data, and check the schema to enforce that, and also we need to update the backend and the
     * frontend to prevent it. So everything is aligned"). THE ROOT COUNT IS ASKED ABOUT THE CALLER, pinned as an
     * argument and not as a sentence: `countActiveRoots(CALLER)`, and never the other account's count. WHAT MADE THIS
     * NECESSARY is measured, not argued - `C:/msys64/tmp/p6_r134_out.txt` and its re-run `p6_r137_out.txt` read TWO
     * active roots in this database, one owned by each account - so the global count this method used to ask was 2,
     * `<= 1` answered false for both, and either account could mark its own root and leave its own tree with no root at
     * all while the other account's folder kept the number looking safe. WHAT A MOCK CAN SAY is the name a method is
     * asked with; what the count answers against live rows is read off the running stack after the restart.
     */
    @Test
    void theRootCountIsAskedForTheCallerAndForNoOtherLogin() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node(NODE_ID, null)));
        when(nodes.countActiveRoots(CALLER)).thenReturn(1L);
        when(nodes.countActiveRoots(FOREIGNER)).thenReturn(4L);

        assertThrows(RootNodeUndeletableException.class, () -> service.deleteNodeById(NODE_ID, 0L, CALLER));

        verify(nodes).countActiveRoots(CALLER);
        verify(nodes, never()).countActiveRoots(FOREIGNER);
        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
    }

    /**
     * NO-REGRESSION, MEASURED NOT ARGUED: a non-root node is unaffected by the rule, and the proof is stronger than a
     * green return - countActiveRoots is never even called, so the guard cannot be silently deciding ordinary deletes.
     * RE-POINTED 2026-10-25 like its neighbours: the ordinary delete it pins is a mark now.
     */
    @Test
    void aChildNodeIsMarkedInactiveWithTheRootCountNeverConsulted() {
        NoteNode child = node(NODE_ID, PARENT_ID);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(child));
        when(nodes.markNodeInactive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        assertEquals(true, service.deleteNodeById(NODE_ID, 0L, CALLER));

        verify(nodes).markNodeInactive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(nodes, never()).save(any(NoteNode.class));
        verify(nodes, never()).deleteById(NODE_ID);
        verify(nodes, never()).countActiveRoots(CALLER);
    }

    /**
     * THE 404 CHANNEL IS UNTOUCHED. A node that does not exist still answers false - which the controller maps to
     * 404 - and still never reaches the root count. This row exists so the guard cannot quietly become the answer to
     * every failed delete.
     */
    @Test
    void aMissingNodeStillAnswersFalseAndNotARefusal() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());

        try {
            assertFalse(service.deleteNodeById(NODE_ID, 0L, CALLER));
        } catch (RootNodeUndeletableException e) {
            fail("a missing node must answer false (404), not throw the root refusal");
        }

        verify(nodes, never()).deleteById(any(UUID.class));
        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(nodes, never()).countActiveRoots(CALLER);
    }

    /**
     * NEW at P5.9 commit C5 - THE NODE SIDE OF THE SAME MEASUREMENT C4 made note-side, and this file had no pin for it
     * because P5.14 wrote this file for the root guard, not for the swallow. Before C5 the shipped shape was: the
     * controller mock answers false for BOTH "the row is absent" and "the storage said no" (the catch at :118-121 of the
     * shipped file re-wraps nothing and returns false), and this file's aMissingNodeStillAnswersFalseAndNotARefusal pins
     * the honest half, which C5 leaves untouched.
     *
     * WHAT THIS ROW PINS: a failure is a THROWN StorageFailureException with the cause kept, NOT a false. THE ROOT REFUSAL
     * IS NOT MOVED BY THIS ROW and is pinned separately by theLastActiveRootIsRefusedAndNeverDeleted - a refusal about the
     * state of the tree and a failure of the storage are different answers, and the service's own
     * "catch (RootNodeUndeletableException) { throw e; }" is what keeps them apart.
     */
    @Test
    void deleteNodeByIdLetsARepositoryFailureEscapeInsteadOfReportingFalse() {
        when(nodes.findById(NODE_ID)).thenThrow(new IllegalStateException("repository said no"));

        StorageFailureException thrown = assertThrows(StorageFailureException.class,
                () -> service.deleteNodeById(NODE_ID, 0L, CALLER));
        assertTrue(thrown.getMessage().contains("repository said no"));
    }

    /**
     * THE PIN THAT USED TO SAY "a delete is a HARD delete today, and this rung does not change that" - RE-POINTED
     * 2026-10-25, because the owner's ruling answered the question that pin was waiting on. Deleting now marks the row
     * inactive on both sides of the application: the row keeps its identifier, its name and its parent, and the two
     * ON DELETE CASCADE foreign keys - note.parent_notenode_id and notenode.parent_id - have nothing left to travel
     * on, because the application no longer issues a real delete. What is PINNED here is the absence: deleteById is
     * never called, and the flag write is what happens instead.
     */
    @Test
    void deleteMarksInactiveAndNeverIssuesTheHardDelete() {
        NoteNode child = node(NODE_ID, PARENT_ID);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(child));
        when(nodes.markNodeInactive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        service.deleteNodeById(NODE_ID, 0L, CALLER);

        verify(nodes, never()).deleteById(NODE_ID);
        verify(nodes).markNodeInactive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(nodes, never()).save(any(NoteNode.class));
    }

    /*
     * NEW at P5.7 (docs/P5-PLAN.md section 6 row 5, your answers "Both" and "all of them"). THE FOLDER RENAME HAD NO
     * PIN IN THIS FILE BEFORE THIS PIECE - the rule it now carries was pinned only on the note side, which is how a
     * guarded write on one table and an unguarded one on its twin could sit side by side unnoticed. Five rows: the
     * guarded write, a counter that does not match, a request that names no counter at all, a guarded statement that
     * answered zero rows, and the absence that is still an answer and not a refusal. This harness mocks the repository,
     * so what `AND revision = :expected` really does to a racing write is a live reading and not a claim of this file.
     */
    @Test
    void renameNodeTitleWritesTheNewNameWithTheCounterItNamedRaisedByOne() {
        NoteNode stored = node(NODE_ID, PARENT_ID);
        stored.setRevision(4L);
        NoteNode readBack = node(NODE_ID, PARENT_ID);
        readBack.setName("Renamed");
        readBack.setRevision(5L);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(stored), Optional.of(readBack));
        when(nodes.renameNodeTitle(eq(NODE_ID), eq("Renamed"), eq(CALLER), any(OffsetDateTime.class), eq(4L), eq(5L), eq(CALLER))).thenReturn(1);

        NoteNode renamed = service.renameNodeTitle(NODE_ID, "Renamed", 4L, CALLER);

        assertSame(readBack, renamed,
                "the answer is the row read back after the guarded write, not the copy loaded before it");
        assertEquals("Renamed", renamed.getName(), "the 200 body carries the name the rename wrote");
        verify(nodes).renameNodeTitle(eq(NODE_ID), eq("Renamed"), eq(CALLER), any(OffsetDateTime.class), eq(4L), eq(5L), eq(CALLER));
        verify(nodes, times(2)).findById(NODE_ID);
    }

    @Test
    void renameNodeTitleIsRefusedWhenTheRowCarriesADifferentCounter() {
        NoteNode stored = node(NODE_ID, PARENT_ID);
        stored.setRevision(9L);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(stored));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.renameNodeTitle(NODE_ID, "Renamed", 8L, CALLER));

        assertEquals("This folder has been changed by someone else since it was last seen: the rename was refused.",
                refused.getMessage());
        verify(nodes, never()).renameNodeTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** The refusal is raised BEFORE the row is read: a folder rename that names no counter cannot be judged at all. */
    @Test
    void renameNodeTitleIsRefusedWhenTheBodyNamesNoCounter() {
        assertThrows(MissingRevisionException.class, () -> service.renameNodeTitle(NODE_ID, "Renamed", null, CALLER));

        verify(nodes, never()).findById(any(UUID.class));
        verify(nodes, never()).renameNodeTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** Zero rows on a row this method loaded with its counter matching means the row moved, and it is a 409, not a 404. */
    @Test
    void renameNodeTitleRefusesWhenTheGuardedStatementWroteNothing() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node(NODE_ID, PARENT_ID)));
        when(nodes.renameNodeTitle(eq(NODE_ID), eq("Renamed"), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.renameNodeTitle(NODE_ID, "Renamed", 0L, CALLER));

        assertEquals("This folder has been changed by someone else since it was last seen: the rename was refused.",
                refused.getMessage());
    }

    /** ABSENCE IS STILL AN ANSWER on this path, claim or no claim: no row, no write, the controller's 404 behind the null. */
    @Test
    void renameNodeTitleStillAnswersNullForARowThatIsNotThere() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());

        assertNull(service.renameNodeTitle(NODE_ID, "Renamed", 0L, CALLER));
        verify(nodes, never()).renameNodeTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** P5.7 on the folder delete: an old view of the row is refused, and the mark never happens. */
    @Test
    void deleteNodeByIdIsRefusedWhenTheRowCarriesADifferentCounter() {
        NoteNode child = node(NODE_ID, PARENT_ID);
        child.setRevision(2L);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(child));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.deleteNodeById(NODE_ID, 1L, CALLER));

        assertEquals("This folder has been changed by someone else since it was last seen: the delete was refused.",
                refused.getMessage());
        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
        verify(nodes, never()).save(any(NoteNode.class));
    }

    @Test
    void deleteNodeByIdIsRefusedWhenTheRequestNamesNoCounter() {
        assertThrows(MissingRevisionException.class, () -> service.deleteNodeById(NODE_ID, null, CALLER));

        verify(nodes, never()).findById(any(UUID.class));
        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** THE ORDER OF THE TWO FOLDER REFUSALS on a delete, pinned because the order is the built rule: the tree's root
     * rule is judged first, and a caller whose counter is out of date is refused a moment later. Both refuse; neither
     * marks anything. */
    @Test
    void aStaleDeleteOfTheLastRootTakesTheRootRefusalRatherThanTheCounterRefusal() {
        NoteNode root = node(NODE_ID, null);
        root.setRevision(6L);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(root));
        when(nodes.countActiveRoots(CALLER)).thenReturn(1L);

        assertThrows(RootNodeUndeletableException.class, () -> service.deleteNodeById(NODE_ID, 5L, CALLER));

        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** NEW at P5.7, the folder twin of `createNoteIgnoresAnyRevisionTheBodyNames`: a create ANSWERS a claim with 0,
     * it does not judge one - there is no earlier state of this row to be out of date against. */
    @Test
    void insertNoteNodeWritesZeroWhateverCounterTheBodyNames() {
        NoteNode given = node(null, PARENT_ID);
        given.setRevision(11L);
        when(nodes.save(given)).thenReturn(given);

        assertEquals(Long.valueOf(0L), service.insertNoteNode(given, CALLER).getRevision());
        assertEquals(Long.valueOf(0L), given.getRevision(),
                "the row that reaches the repository already carries the 0 the ruling names");
    }

    /**
     * NEW 2026-10-25, the folder half of the restore. Marking a folder active again is the whole restore, and it is
     * what makes the subtree reachable again: the tree walk reaches a child only through an active parent. The guard
     * that protects the last root is deliberately absent here - a restore can only add an active root, never remove one.
     */
    @Test
    void restoreNodeByIdMarksAMarkedFolderActiveAgain() {
        NoteNode marked = node(NODE_ID, PARENT_ID);
        marked.setActive(Boolean.FALSE);
        NoteNode readBack = node(NODE_ID, PARENT_ID);
        readBack.setRevision(1L);
        NoteNode parent = node(PARENT_ID, null);
        // RE-POINTED at P5.7: two reads (one to judge the claim, one to answer the caller) and one guarded statement in
        // between, instead of a loaded entity written back with `save`.
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(marked), Optional.of(readBack));
        when(nodes.findById(PARENT_ID)).thenReturn(Optional.of(parent));
        when(nodes.markNodeActive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        RestoreOutcome<NoteNode> outcome = service.restoreNodeById(NODE_ID, 0L, CALLER);
        NoteNode restored = outcome.row();

        assertTrue(outcome.written(), "ask 8 (c1): a folder this call marked active is the WRITTEN case, 200");
        assertEquals(Boolean.TRUE, restored.getActive());
        assertEquals(PARENT_ID, restored.getParentId(), "restore does not move the folder");
        verify(nodes).markNodeActive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(nodes, never()).save(any(NoteNode.class));
        verify(nodes, never()).deleteById(any(UUID.class));
    }

    /** A FOLDER WITH NO PARENT is a root, and a root has nothing above it to wait for. */
    @Test
    void restoreNodeByIdBringsARootBackWithoutAskingAboutAParent() {
        NoteNode markedRoot = node(NODE_ID, null);
        markedRoot.setActive(Boolean.FALSE);
        NoteNode readBackRoot = node(NODE_ID, null);
        readBackRoot.setRevision(1L);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(markedRoot), Optional.of(readBackRoot));
        when(nodes.markNodeActive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(1);

        RestoreOutcome<NoteNode> rootOutcome = service.restoreNodeById(NODE_ID, 0L, CALLER);

        assertEquals(Boolean.TRUE, rootOutcome.row().getActive());
        assertTrue(rootOutcome.written(), "a root that was marked IS a write");

        verify(nodes).markNodeActive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER));
        verify(nodes, never()).save(any(NoteNode.class));
        verify(nodes, never()).findById(PARENT_ID);
    }

    /**
     * TWICE IN A ROW writes nothing, and since ask 8 answer (c1), 2026-10-27, it says so: the folder is handed back
     * unchanged AND the outcome is `alreadyActive`, the case the controller answers 204. Folder twin of the note side.
     */
    @Test
    void restoreNodeByIdReportsAlreadyActiveWhenTheFolderIsAlreadyActive() {
        NoteNode live = node(NODE_ID, PARENT_ID);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(live));

        RestoreOutcome<NoteNode> outcome = service.restoreNodeById(NODE_ID, 0L, CALLER);

        assertSame(live, outcome.row());
        assertFalse(outcome.written(), "nothing was written, so the answer must not claim it was");

        verify(nodes, never()).save(any(NoteNode.class));
        verify(nodes, never()).markNodeActive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /**
     * P5.7, THE ORDER THE GUARD JUDGES IN, folder twin of the note side's pin and pinned for the same reason: staleness
     * is judged BEFORE the "already active, nothing to do" answer, because telling a caller their view is out of date is
     * truer than answering 204 about a state they never saw.
     */
    @Test
    void restoreNodeByIdRefusesAFolderThatIsAlreadyActiveButHasMoved() {
        NoteNode liveButMoved = node(NODE_ID, PARENT_ID);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(liveButMoved));

        assertThrows(StaleRevisionException.class, () -> service.restoreNodeById(NODE_ID, 1L, CALLER));

        verify(nodes, never()).markNodeActive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** P5.7 on the folder restore: an old view of the row is refused, and the mark never happens. */
    @Test
    void restoreNodeByIdIsRefusedWhenTheRowCarriesADifferentCounter() {
        NoteNode marked = node(NODE_ID, PARENT_ID);
        marked.setActive(Boolean.FALSE);
        marked.setRevision(7L);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(marked));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.restoreNodeById(NODE_ID, 6L, CALLER));

        assertEquals("This folder has been changed by someone else since it was last seen: the restore was refused.",
                refused.getMessage());
        verify(nodes, never()).markNodeActive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    @Test
    void restoreNodeByIdIsRefusedWhenTheRequestNamesNoCounter() {
        assertThrows(MissingRevisionException.class, () -> service.restoreNodeById(NODE_ID, null, CALLER));

        verify(nodes, never()).findById(any(UUID.class));
        verify(nodes, never()).markNodeActive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /** P5.7, the guard inside the statement: the comparison agreed and the UPDATE found the folder had moved. */
    @Test
    void restoreNodeByIdIsRefusedWhenTheGuardedWriteFoundNoRowToWrite() {
        NoteNode marked = node(NODE_ID, null);
        marked.setActive(Boolean.FALSE);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(marked));
        when(nodes.markNodeActive(eq(NODE_ID), eq(CALLER), any(OffsetDateTime.class), eq(0L), eq(1L), eq(CALLER))).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.restoreNodeById(NODE_ID, 0L, CALLER));

        assertTrue(refused.getMessage().contains("the restore was refused"));
        verify(nodes, times(1)).findById(NODE_ID);
    }

    /** A FOLDER THAT IS NOT THERE answers null, which the controller answers with its honest 404. Restore does not create. */
    @Test
    void restoreNodeByIdReportsNullWhenTheRowIsAbsent() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());

        assertNull(service.restoreNodeById(NODE_ID, 0L, CALLER));

        verify(nodes, never()).save(any(NoteNode.class));
        verify(nodes, never()).markNodeActive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), any());
    }

    /**
     * THE ORDER IS TOP DOWN, folder side: a folder whose own parent is absent or still hidden is refused, naming the
     * parent. Reviving a child into a hidden folder would hide it again.
     */
    @Test
    void restoreNodeByIdRefusesWhileItsParentFolderIsStillHidden() {
        NoteNode marked = node(NODE_ID, PARENT_ID);
        marked.setActive(Boolean.FALSE);
        NoteNode hiddenParent = node(PARENT_ID, null);
        hiddenParent.setActive(Boolean.FALSE);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findById(PARENT_ID)).thenReturn(Optional.of(hiddenParent));

        ParentFolderMissingException refused = assertThrows(ParentFolderMissingException.class,
                () -> service.restoreNodeById(NODE_ID, 0L, CALLER));

        assertTrue(refused.getMessage().contains(PARENT_ID.toString()), "the refusal names the folder it waits on");
        verify(nodes, never()).save(any(NoteNode.class));
    }

    /**
     * NEW 2026-10-25, the folder side of the ruling on a create that names an identifier the database does not have.
     * The body carries an identifier, no row holds it, so the write is refused BEFORE anything is written and the
     * refusal names the identifier it refused. Before this row the same call reached the framework's own "Row was
     * already updated or deleted by another transaction" failure - unmapped here, so the request answered 500 in the
     * shape kept for failures this application does not know about - and nothing was written.
     */
    @Test
    void insertNoteNodeRefusesABodyThatNamesAnIdentifierTheDatabaseDoesNotHave() {
        // RE-POINTED 2026-11-01 by P5.1 row 5's first commit: the guard used to ask `existsById` and then write blind. It
        // asks `findById` now, because a write that lands on a stored row also has to know WHO OWNS that row - one read,
        // two answers. The refusal, its sentence and the point of this row (nothing is written) are unchanged.
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());

        UnknownIdentifierException refused = assertThrows(UnknownIdentifierException.class,
                () -> service.insertNoteNode(node(NODE_ID, PARENT_ID), CALLER));

        assertTrue(refused.getMessage().contains(NODE_ID.toString()), "the refusal names the identifier it refused");
        verify(nodes, never()).save(any(NoteNode.class));
    }

    /** THE OTHER OUTCOME OF THE SAME CALL: an identifier the database HAS is written through, because that write is an
     * update of the row the caller named. Ruled to keep working, so it is pinned next to the refusal above.
     *
     * RE-POINTED 2026-11-01 ~22:1x by ruling 1 of docs/P5.1-PLAN.md section 10 (the owner's word "Refuse"). This row
     * used to name `"another-login"` as the stored owner and assert the write went through anyway. That premise is
     * dead: a stored folder of ANOTHER account is refused, and the row that pins the refusal is the one below. What
     * survives of this row is the half that the ruling leaves standing - the caller's own stored folder is still
     * written through - and it is now pinned in the stronger form: the body carries NO owner at all (`
     * NodeWriteRequest` has no such field, so `toNoteNodeEntity` hands the service a row owning nobody), and the owner
     * that reaches the repository is the one the stored row carried. */
    @Test
    void insertNoteNodeWritesTheRowTheBodyNamesWhenTheDatabaseHasIt() {
        NoteNode given = node(NODE_ID, PARENT_ID);
        given.setOwnerId(null); // what a real body arrives carrying: no owner, because a body cannot name one
        NoteNode stored = node(NODE_ID, PARENT_ID);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(stored)); // stored: owned by CALLER, the caller's own row
        when(nodes.save(given)).thenReturn(given);

        assertEquals(NODE_ID, service.insertNoteNode(given, CALLER).getId());
        verify(nodes).save(given);
        assertEquals(CALLER, given.getOwnerId(),
                "a write that only edits a stored folder does not take it over and does not invent an owner either: the "
                        + "value that reaches the repository is the stored row's own (docs/P5.1-PLAN.md 3.7 Q1, and the "
                        + "refusal half is the owner's word of section 10 ruling 1)");
    }

    /** THE REFUSAL RULING 1 ADDED (docs/P5.1-PLAN.md section 10, your word "Refuse"): a body naming an identifier this
     *  database HAS, owned by another account, is refused 403 and NOTHING is written - no save, no counter reset, no
     *  stamp. The row that pins the OLD answer ("written through, the foreign owner carried forward") is the row above,
     *  re-pointed; the premise could not survive the ruling and that is named rather than smoothed. */
    @Test
    void aCreateNamingAFolderAnotherAccountOwnsIsRefusedAndWritesNothing() {
        NoteNode given = node(NODE_ID, PARENT_ID);
        given.setRevision(11L); // the counter a body names, which a create answers with 0 - if the create ever runs
        given.setOwnerId(null);
        NoteNode stored = node(NODE_ID, PARENT_ID);
        stored.setOwnerId(FOREIGNER); // the measured shape inverted: here the folder belongs to the other account
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(stored));

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.insertNoteNode(given, CALLER));

        assertEquals("This folder belongs to another account: the create was refused.", refusal.getMessage(),
                "the sentence names the ACTION this caller attempted, and it names no owner - a refusal cannot read "
                        + "somebody's login out of a row");
        verify(nodes, never()).save(any(NoteNode.class));
        assertEquals(11L, given.getRevision().longValue(),
                "the create's counter rule never ran, because the create never ran: a refused write leaves the body "
                        + "exactly as it arrived");
        assertNull(given.getOwnerId(), "and no owner was stamped on anything");
    }

    /** RULING 3 OF THE SAME ANSWER SET (your word "Fix the backend it should be refused"): the ownerless refusal this
     *  class pinned as a fail-closed DEFAULT is now the ruling, and a folder create is where it shows up - a stored
     *  folder that names no owner is refused, not claimed by whoever posted at it. */
    @Test
    void aCreateNamingAFolderThatNamesNoOwnerIsRefusedRatherThanClaimed() {
        NoteNode given = node(NODE_ID, PARENT_ID);
        given.setOwnerId(null);
        NoteNode ownerless = node(NODE_ID, PARENT_ID);
        ownerless.setOwnerId(null); // the shape the interim gap made, before this code stamped an owner
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(ownerless));

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.insertNoteNode(given, CALLER));

        assertEquals("This folder belongs to another account: the create was refused.", refusal.getMessage(),
                "refused with the SAME sentence - a refusal does not advertise that the row is unprotected, which would "
                        + "be an invitation to be the first to claim it");
        verify(nodes, never()).save(any(NoteNode.class));
    }

    /** THE ORDER of the create path, pinned as three answers that do not trade places: the credentials name nobody ->
     *  401 (pinned in the file's own refusal block); the identifier is not in the database -> its own refusal, which
     *  item 26 made distinguishable and which has no owner to ask about; the identifier is there and is not yours ->
     *  403. A stranger is never told which of the two a named identifier is. */
    @Test
    void aForeignFolderRefusalNeverReplacesTheNoSuchIdentifierAnswer() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());

        assertThrows(UnknownIdentifierException.class,
                () -> service.insertNoteNode(node(NODE_ID, PARENT_ID), CALLER),
                "a row the database does not have keeps the answer it has always had");

        NoteNode foreign = node(NODE_ID, PARENT_ID);
        foreign.setOwnerId(FOREIGNER);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(foreign));

        assertThrows(ForeignRowException.class,
                () -> service.insertNoteNode(node(NODE_ID, PARENT_ID), CALLER),
                "and a row it does have, owned by another account, answers the ownership refusal - two different "
                        + "answers for two different facts, at one address");
        verify(nodes, never()).save(any(NoteNode.class));
    }

    /** AND THE THIRD: a body with no identifier at all is an insert, and the guard asks nothing of the database for it.
     *
     * RE-POINTED at P5.1 row 5 commit 12 (2026-11-02, docs/P5.1-PLAN.md section 20 item 2, the owner's word "Notes should
     * always have a folder"), and the reason is named rather than smoothed: the claim IN THE NAME still holds - a body
     * naming no identifier is an insert and the identifier guard asks nothing of the database for it. What is no longer
     * true is the `never().findById(any())` that used to stand for it. A create now reads one folder for a different
     * reason: the PARENT the body named, judged by commit 12. So the claim is pinned on the identifier itself - the only
     * read this write makes is the parent it named, and nothing is ever asked about an identifier this body never named.
     * `times(1)` plus the captured value is the stronger form of the same sentence: not "no read at all", but exactly
     * this one, for this reason. */
    @Test
    void insertNoteNodeAcceptsABodyThatNamesNoIdentifierWithoutAskingAboutAnIdentifier() {
        NoteNode given = node(null, PARENT_ID);
        when(nodes.save(given)).thenReturn(given);

        assertNull(service.insertNoteNode(given, CALLER).getId());

        ArgumentCaptor<UUID> asked = ArgumentCaptor.forClass(UUID.class);
        verify(nodes, times(1)).findById(asked.capture());
        assertEquals(PARENT_ID, asked.getValue(),
                "one read, and it is the parent the body named (commit 12); no read is made for an identifier the body "
                        + "never named, which is what this row has always claimed");
        verify(nodes).save(given);
    }

    /*
     * ==========================================================================================
     * THE PARENT A FOLDER CREATE FILES ITS FOLDER UNDER (2026-11-02, P5.1 row 5 COMMIT 12, the last
     * ruled half of docs/P5.1-PLAN.md section 20 item 2 - the owner's word "Notes should always have a folder", and then
     * "Fix the data, and check the schema to enforce that, and also we need to update the backend and the frontend to
     * prevent it. So everything is aligned"). Up to this commit the only folder this method judged was the STORED ROW the
     * body named, when it named one. The PARENT the body named was never judged at all: the save went out blind, and
     * `setup/sql/p5_28_perOwnerRoot.SQL` is the file the owner had to run by hand to move the rows that produced. These
     * four rows are that half, and the fourth is the non-refusal, pinned on purpose so it is not read as an oversight.
     * What this harness cannot prove is what every row of this file cannot prove: the key behind it, the 400 the absent
     * parent gets, and what a live create answers - all three are readings off the running stack.
     * ==========================================================================================
     */

    /** THE REFUSAL, on the parent half: the caller's own new folder, filed under a folder of the other account. */
    @Test
    void aFolderCreatedInsideAFolderOfAnotherAccountIsRefusedAndWritesNothing() {
        NoteNode given = node(null, PARENT_ID); // a real body: no identifier, no owner, a parent it names
        given.setOwnerId(null);
        given.setRevision(11L); // not the 0 a create writes, so the refusal below can be proved to have run no create
        NoteNode foreignParent = node(PARENT_ID, null);
        foreignParent.setOwnerId(FOREIGNER);
        when(nodes.findById(PARENT_ID)).thenReturn(Optional.of(foreignParent));

        ForeignRowException refused = assertThrows(ForeignRowException.class,
                () -> service.insertNoteNode(given, CALLER));

        assertEquals("This folder belongs to another account: the create was refused.", refused.getMessage(),
                "the sentence `OwnershipGuard` builds, naming the action and naming no owner");
        verify(nodes, never()).save(any(NoteNode.class));
        assertEquals(11L, given.getRevision().longValue(),
                "the create's counter rule never ran, because the create never ran: a refused write leaves the body "
                        + "exactly as it arrived, and 11 is not the 0 a create would have written");
        assertNull(given.getOwnerId(), "and no owner was stamped on anything");
    }

    /** THE OTHER REFUSAL: the parent is the caller's own, and the delete has hidden it. The refusal is the folder's
     *  state, in the type and the sentence this class's own restore path already uses for the same fact - and it is
     *  asked AFTER the ownership question, so a caller who does not own the parent is never told it is marked. */
    @Test
    void aFolderCreatedInsideAFolderTheDeleteHasMarkedIsRefusedWithTheSentenceThisClassAlreadyWrites() {
        NoteNode given = node(null, PARENT_ID);
        given.setOwnerId(null);
        NoteNode markedParent = node(PARENT_ID, null);
        markedParent.setActive(Boolean.FALSE);
        when(nodes.findById(PARENT_ID)).thenReturn(Optional.of(markedParent));

        ParentFolderMissingException refused = assertThrows(ParentFolderMissingException.class,
                () -> service.insertNoteNode(given, CALLER));

        assertEquals("This folder cannot be created: the folder it would hang under is deleted or missing (folder ID "
                + PARENT_ID + ").", refused.getMessage());
        verify(nodes, never()).save(any(NoteNode.class));
    }

    /** THE POSITIVE HALF, pinned because a rule that judged every parent would also judge the tree's top. A body naming
     *  NO parent makes a ROOT, and making one is the shape this whole ruling depends on: `notenodeallowed`'s own `yesy`
     *  is a root the owner made from the browser (02/11/2026 00:41:34, `C:/msys64/tmp/p6_r133_out.txt`), and an account
     *  with no folder must be able to make one or "you own no root to file a note under" has no way through it. */
    @Test
    void aFolderCreatedWithNoParentIsARootAndIsNeverAskedOfTheParentRule() {
        NoteNode given = node(null, null);
        given.setOwnerId(null);
        when(nodes.save(given)).thenReturn(given);

        service.insertNoteNode(given, CALLER);

        verify(nodes, never()).findById(any());
        verify(nodes).save(given);
        assertEquals(CALLER, given.getOwnerId(), "the root this write makes belongs to the caller who made it");
    }

    /** THE DELIBERATE NON-REFUSAL, pinned so it cannot be mistaken for the oversight it looks like: a parent the
     *  database does not HAVE is not refused here. `findById` answers nothing for it, the write reaches the foreign key
     *  `notenode_parent_id_fkey` - composite and RESTRICT since the owner applied `setup/sql/p5_28_perOwnerRoot.SQL` -
     *  and `web/ApiProblemAdvice` answers that 400 with its own folder-shaped sentence. What this row pins is that this
     *  class asks the question, gets the honest "not there", and steps aside. */
    @Test
    void aFolderCreatedInsideAFolderTheDatabaseDoesNotHaveIsLeftToTheAnswerThisAddressAlreadyWrites() {
        NoteNode given = node(null, PARENT_ID);
        given.setOwnerId(null);
        when(nodes.save(given)).thenReturn(given);
        // `findById(PARENT_ID)` is deliberately NOT stubbed: this is the case where the parent is not in the table.

        service.insertNoteNode(given, CALLER);

        verify(nodes).findById(PARENT_ID);
        verify(nodes).save(given);
    }

    /*
     * ==========================================================================================
     * THE OWNERSHIP HALF OF THE SAME THREE OUTCOMES (2026-11-01, P5.1 row 5's first commit, your word "Go !" on
     * docs/P5.1-PLAN.md section 3.7 Q7). A row this write MAKES belongs to the caller who made it; a row this write only
     * EDITS keeps the owner it already had. `setup/sql/p5_23_ownerIsTheLogin.SQL` put `owner_id` on the table with NO
     * DEFAULT - so a row can only be owned if a write path says so, and this method is one of the two places in this
     * application where a row is made (the other is `NoteService.createNote`). What this harness cannot prove: that the
     * column is there, that the INSERT carries it, or what a live create answers - all three are a reading off the
     * running stack, which waits on your word for the restart.
     * ==========================================================================================
     */

    @Test
    void aFolderThisWriteMakesIsOwnedByTheCallerWhoMadeIt() {
        NoteNode given = node(null, PARENT_ID);
        when(nodes.save(given)).thenReturn(given);

        NoteNode out = service.insertNoteNode(given, CALLER);

        ArgumentCaptor<NoteNode> saved = ArgumentCaptor.forClass(NoteNode.class);
        verify(nodes).save(saved.capture());
        assertEquals(CALLER, saved.getValue().getOwnerId(),
                "a create is where a row gets its owner, and it gets the login the credentials named");
        assertEquals(CALLER, saved.getValue().getLastChangedBy(),
                "who wrote and who owns are different columns answering different questions - a create answers both, "
                        + "with the same reading of the same caller");
        assertSame(out, saved.getValue());
    }

    @Test
    void aFolderThisWriteOnlyEditsKeepsTheOwnerItAlreadyHad() {
        // RE-POINTED 2026-11-01 ~22:1x by ruling 1 (docs/P5.1-PLAN.md section 10). The row used to stand on a stored
        // folder owned by `notenodeallowed` while the caller was `notenodedemo`, and its claim was "written, with the
        // foreign owner left alone". Under the ruling that caller is refused before any write, so the claim now stands
        // on the case the ruling leaves alive: a caller editing its OWN stored folder. Two things follow, and both are
        // asserted here rather than argued: the owner the row carried is the owner it keeps, and - since every guarded
        // write of this application is refused unless the caller IS the owner - `owner_id` and `last_changed_by` can no
        // longer name different people on a row this application writes. They still answer different questions, and the
        // rows `p5_23` made (owned by one login, stamped by another) stay exactly as that file made them, unreachable
        // to the account that never owned them.
        NoteNode given = node(NODE_ID, PARENT_ID);
        given.setOwnerId(null);
        NoteNode stored = node(NODE_ID, PARENT_ID);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(stored));
        when(nodes.save(given)).thenReturn(given);

        service.insertNoteNode(given, CALLER);

        ArgumentCaptor<NoteNode> saved = ArgumentCaptor.forClass(NoteNode.class);
        verify(nodes).save(saved.capture());
        assertEquals(CALLER, saved.getValue().getOwnerId(),
                "the write stamps WHO WROTE the row and leaves WHO OWNS it alone - a post at a stored identifier is not "
                        + "a way to take a folder over, and since ruling 1 it is not a way to touch one either");
        assertEquals(CALLER, saved.getValue().getLastChangedBy(),
                "and the two columns still answer different questions, even though a write that is allowed now always "
                        + "answers the same name to both");
    }

    /**
     * NEW 2026-10-26 (docs/P5-PLAN.md item 21, ruling (c)1): the trash list of folders hands through exactly what the
     * marked-folders query answers, and it asks the ACTIVE walk for nothing. That second half is the point of the row:
     * the recursive walk in NoteNodeRepository is the thing a marked folder drops out of, so a service that built a
     * trash out of it could never see one. What the query returns from the live database is proven on the running stack
     * and read with psql, not here - this harness mocks the repository, so no SQL runs in this file.
     */
    @Test
    void getInactiveNodesSortedByCreateDateHandsThroughTheMarkedFoldersQueryAndNeverTheActiveWalk() {
        NoteNode marked = node(NODE_ID, PARENT_ID);
        marked.setActive(Boolean.FALSE);
        org.springframework.data.domain.Page<NoteNode> rows = new org.springframework.data.domain.PageImpl<>(
                List.of(marked), org.springframework.data.domain.PageRequest.of(0, 50), 1);
        when(nodes.findInactiveNodesSortedByCreateDate(any(), eq(CALLER))).thenReturn(rows);

        assertSame(rows, service.getInactiveNodesSortedByCreateDate(PAGE, CALLER));
        verify(nodes).findInactiveNodesSortedByCreateDate(PAGE, CALLER);
        verify(nodes, never()).findAllActiveNodesSortedByCreateDate(any(), any());
        verify(nodes, never()).findAll();
    }

    /**
     * P5.10 (2026-10-29): the active walk is a page too, and this service adds nothing to it - no re-paging, no default
     * size of its own, no order. What a page of the recursive walk really contains is proven on the running stack and
     * read with psql, not here: this harness mocks the repository, so no SQL runs in this file.
     */
    @Test
    void getAllActiveNodesSortedByCreateDateHandsThePageItWasGivenStraightToTheTreeWalk() {
        // A FULL page - one row asked for, one row answered, seven folders behind it. See the note on the same shape in
        // NoteServiceTest: Spring Data 4.1.1 reads a page's own content before it reads any number handed to it.
        org.springframework.data.domain.Pageable oneFolderPerPage =
                org.springframework.data.domain.PageRequest.of(0, 1);
        org.springframework.data.domain.Page<NoteNode> rows = new org.springframework.data.domain.PageImpl<>(
                List.of(node(NODE_ID, PARENT_ID)), oneFolderPerPage, 7);
        when(nodes.findAllActiveNodesSortedByCreateDate(any(), eq(CALLER))).thenReturn(rows);

        org.springframework.data.domain.Page<NoteNode> answered =
                service.getAllActiveNodesSortedByCreateDate(oneFolderPerPage, CALLER);

        assertSame(rows, answered);
        assertEquals(7, answered.getTotalElements());
        assertEquals(7, answered.getTotalPages());
        verify(nodes).findAllActiveNodesSortedByCreateDate(oneFolderPerPage, CALLER);
    }

    /*
     * ==========================================================================================
     * P5.4 follow-up (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer "C" - BOTH TABLES in one pass, your
     * answer 4 - EVERY WRITE CASE): EVERY WRITE OF THE FOLDER TABLE NAMES ITS CALLER. The folder twin of the twelve
     * rows at the end of `NoteServiceTest`, on the same terms and with the same honest limit: `NoteNodeRepository` is
     * MOCKED here, so no SQL runs in this file. These rows pin WHICH values this service hands WHICH statement - the
     * name it was given and the moment it stamped - and that a request whose credentials name no user is refused. They
     * do NOT pin that `notenode.last_changed_by` and `notenode.last_changed_at` exist (that is
     * `setup/sql/p5_20_everyWriteNamesItsCaller.SQL`, applied by your hand), nor what the running backend answers.
     *
     * THE ORDER again, because it is the ruling: `CallerLogin.requireName` is the first line of every write method of
     * this class, so it runs before `RevisionGuard.required` and - on the delete - before the tree's own root rule.
     * Every refusal row below therefore names NO counter either, and the sentence must be the WHO sentence. Two
     * neighbours this does NOT move: the last-root refusal (`theLastActiveRootIsRefusedAndNeverDeleted`) and the root
     * rule's order against the counter (`aStaleDeleteOfTheLastRootTakesTheRootRefusalRatherThanTheCounterRefusal`) - a
     * write that cannot name its caller is refused before either of them is reached, which `verifyNoInteractions` is
     * what pins here: the repository is never even asked how many roots the tree has.
     * ==========================================================================================
     */

    /** "The server's own moment", pinned as a window and not as a date a fixture invented - same helper,
     *  same reason, as the one in `NoteServiceTest`. */
    private static void assertStampedNow(OffsetDateTime stamped, OffsetDateTime notBefore, OffsetDateTime notAfter) {
        assertNotNull(stamped, "no moment on the statement means nothing was stamped");
        assertFalse(stamped.isBefore(notBefore), "a moment taken from before the write: " + stamped);
        assertFalse(stamped.isAfter(notAfter), "a moment taken from after the write: " + stamped);
    }

    // ---- 1. THE NAME AND THE MOMENT, on the four writes of the folder table. -----------------

    @Test
    void insertNoteNodeStampsTheCallerAndTheServersOwnMomentOnTheRowItWrites() {
        NoteNode given = node(null, PARENT_ID);
        given.setCreateDate(java.time.LocalDateTime.of(2026, 10, 30, 12, 0, 0));
        when(nodes.save(given)).thenReturn(given);

        OffsetDateTime before = OffsetDateTime.now();
        service.insertNoteNode(given, CALLER);
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<NoteNode> saved = ArgumentCaptor.forClass(NoteNode.class);
        verify(nodes).save(saved.capture());
        assertEquals(CALLER, saved.getValue().getLastChangedBy(),
                "a folder create is a write, so the row that reaches the repository already names its caller");
        assertStampedNow(saved.getValue().getLastChangedAt(), before, after);
        assertEquals(java.time.LocalDateTime.of(2026, 10, 30, 12, 0, 0), saved.getValue().getCreateDate(),
                "the who-stamp is not the creation date: item 28's creation-date half stays open");
    }

    @Test
    void renameStampsTheCallerAndTheServersOwnMomentInsideItsGuardedStatement() {
        NoteNode stored = node(NODE_ID, PARENT_ID);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(stored), Optional.of(stored));
        when(nodes.renameNodeTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        OffsetDateTime before = OffsetDateTime.now();
        service.renameNodeTitle(NODE_ID, "Renamed", 0L, CALLER);
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(nodes).renameNodeTitle(eq(NODE_ID), eq("Renamed"), who.capture(), stamped.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals(CALLER, who.getValue(), "the name travels IN the statement that writes the folder, not beside it");
        assertStampedNow(stamped.getValue(), before, after);
    }

    @Test
    void markingDeleteStampsTheCallerAndTheServersOwnMomentInsideItsGuardedStatement() {
        NoteNode child = node(NODE_ID, PARENT_ID);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(child));
        when(nodes.markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        OffsetDateTime before = OffsetDateTime.now();
        assertEquals(true, service.deleteNodeById(NODE_ID, 0L, CALLER));
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(nodes).markNodeInactive(eq(NODE_ID), who.capture(), stamped.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals(CALLER, who.getValue(), "hiding a folder is a write on it, so it names who hid it");
        assertStampedNow(stamped.getValue(), before, after);
    }

    @Test
    void unMarkingRestoreStampsTheCallerAndTheServersOwnMomentInsideItsGuardedStatement() {
        NoteNode marked = node(NODE_ID, null);
        marked.setActive(Boolean.FALSE);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(marked), Optional.of(node(NODE_ID, null)));
        when(nodes.markNodeActive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);

        OffsetDateTime before = OffsetDateTime.now();
        service.restoreNodeById(NODE_ID, 0L, CALLER);
        OffsetDateTime after = OffsetDateTime.now();

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(nodes).markNodeActive(eq(NODE_ID), who.capture(), stamped.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals(CALLER, who.getValue(), "bringing a folder back is a write on it, so it names who brought it back");
        assertStampedNow(stamped.getValue(), before, after);
    }

    // ---- 2. THE REFUSAL OF A FOLDER WRITE THAT CANNOT NAME ITS CALLER, one per write. --------

    @Test
    void folderCreateWithNoNameToRecordIsRefusedWithItsOwnSentenceBeforeAnythingAboutTheBodyIsJudged() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.insertNoteNode(node(null, PARENT_ID), null));

        assertEquals("A folder create records who made it: the credentials this request arrived with name no user.",
                refusal.getMessage());
        verifyNoInteractions(nodes);
    }

    @Test
    void folderRenameWithNoNameToRecordIsRefusedWithItsOwnSentenceNotWithTheMissingCounterSentence() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.renameNodeTitle(NODE_ID, "Renamed", null, null));

        assertEquals("A folder rename records who made it: the credentials this request arrived with name no user.",
                refusal.getMessage());
        verifyNoInteractions(nodes);
    }

    @Test
    void folderMarkingDeleteWithNoNameToRecordIsRefusedBeforeTheRootRuleAndBeforeTheCounter() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.deleteNodeById(NODE_ID, null, null));

        assertEquals("A folder delete records who made it: the credentials this request arrived with name no user.",
                refusal.getMessage());
        // `verifyNoInteractions` is the whole point of this row: the tree's own root rule asks the repository how many
        // active roots there are, and a write that cannot name its caller never gets that far.
        verifyNoInteractions(nodes);
    }

    @Test
    void folderRestoreWithNoNameToRecordIsRefusedWithItsOwnSentenceNotWithTheMissingCounterSentence() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.restoreNodeById(NODE_ID, null, null));

        assertEquals("A folder restore records who made it: the credentials this request arrived with name no user.",
                refusal.getMessage());
        verifyNoInteractions(nodes);
    }

    /*
     * ==============================================================================================
     * THE FOLDER HALF OF THE SAME RULE (2026-11-01, P5.1 row 5 commit 5, docs/P5.1-PLAN.md section 3.7
     * Q1, Q2, Q3 and Q6): a folder is VISIBLE to every role holder and WRITABLE only by its owner.
     * Three guarded folder writes - rename, delete, restore - each loaded through the inherited
     * `findById`, each judged by `service/OwnershipGuard` before its counter, before the last-active-root
     * rule, before the already-active answer. The READS of this file carry no owner predicate at all and
     * gained none at commit 4, which is the half the last two rows below pin as an answer and not only as
     * the text of a statement.
     * ==============================================================================================
     */

    private NoteNode foreignFolder(UUID id, UUID parentId, long revision) {
        NoteNode foreign = node(id, parentId);
        foreign.setOwnerId(FOREIGNER);
        foreign.setRevision(revision);
        return foreign;
    }

    @Test
    void aRenameOfAnotherAccountFolderIsRefusedBeforeItsCounterAndWritesNothing() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(foreignFolder(NODE_ID, PARENT_ID, 4L)));

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.renameNodeTitle(NODE_ID, "Somebody Else's Folder", 4L, CALLER));

        assertEquals("This folder belongs to another account: the rename was refused.", refusal.getMessage());
        verify(nodes, never()).renameNodeTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
    }

    /**
     * THE SHARPEST FORM OF THE ORDER on this table: the row is the LAST ACTIVE ROOT of the tree - the one row Q6 rules
     * a GLOBAL rule about - and a caller who does not own it is refused before the global count is even asked. Without
     * the ownership half this caller would be told the tree has one root and that this is it.
     */
    @Test
    void anotherAccountLastActiveRootIsRefusedByOwnershipBeforeTheGlobalRootRuleIsAsked() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(foreignFolder(NODE_ID, null, 0L)));
        when(nodes.countActiveRoots(CALLER)).thenReturn(1L);

        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.deleteNodeById(NODE_ID, 0L, CALLER));

        assertEquals("This folder belongs to another account: the delete was refused.", refusal.getMessage());
        verify(nodes, never()).countActiveRoots(CALLER);
        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
    }

    @Test
    void aRestoreOfAnotherAccountFolderIsRefusedBeforeTheAlreadyActiveAnswerAndWritesNothing() {
        NoteNode foreignActive = foreignFolder(NODE_ID, PARENT_ID, 1L);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(foreignActive));

        // The already-active 204 half is the answer a caller of this folder would get for a row that is active and
        // unchanged; a stranger is refused before it, and is never told the folder is already live.
        ForeignRowException refusal = assertThrows(ForeignRowException.class,
                () -> service.restoreNodeById(NODE_ID, 1L, CALLER));

        assertEquals("This folder belongs to another account: the restore was refused.", refusal.getMessage());
        verify(nodes, never()).markNodeActive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(),
                any());
    }

    /** All three writes, all with the counter the row really carries - the same claim as the note file pins: a foreign
     *  caller is never told whether its number matched. */
    @Test
    void everyFolderWriteRefusesAForeignCallerEvenWhenTheCounterTheyNamedIsTheOneTheRowCarries() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(foreignFolder(NODE_ID, PARENT_ID, 6L)));

        assertThrows(ForeignRowException.class, () -> service.renameNodeTitle(NODE_ID, "Any Name", 6L, CALLER));
        assertThrows(ForeignRowException.class, () -> service.deleteNodeById(NODE_ID, 6L, CALLER));
        assertThrows(ForeignRowException.class, () -> service.restoreNodeById(NODE_ID, 6L, CALLER));

        verify(nodes, never()).renameNodeTitle(any(UUID.class), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
        verify(nodes, never()).markNodeActive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(), anyLong(),
                any());
    }

    /** 404 keeps its own answer and an ownerless row keeps this one, on the folder table exactly as on the note one. */
    @Test
    void aFolderTheDatabaseDoesNotHaveKeepsItsAnswerAndAFolderItHasWithNoOwnerKeepsTheRefusal() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());
        assertNull(service.renameNodeTitle(NODE_ID, "Any Name", 0L, CALLER), "no such folder is still no such folder");
        assertFalse(service.deleteNodeById(NODE_ID, 0L, CALLER), "and the delete half answers its own absence");

        NoteNode ownerless = node(NODE_ID, PARENT_ID);
        ownerless.setOwnerId(null);
        ownerless.setRevision(0L);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(ownerless));

        assertThrows(ForeignRowException.class, () -> service.deleteNodeById(NODE_ID, 0L, CALLER));
        verify(nodes, never()).markNodeInactive(any(UUID.class), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
    }

    /**
     * P5.1 ROW 5 COMMIT 9 (2026-11-02, docs/P5.1-PLAN.md section 17, the owner's word on their own logged-in tab as
     * `notenodeallowed`: "it should not display at all the Tree Nodes from notenodedemo, fix that!"). THE CLAIM THIS ROW
     * USED TO PIN IS REVERSED, and the reversal is named rather than quietly re-pointed. The row used to read
     * `theFolderWalkAnswersBothAccountsFoldersToEitherCallerAndAsksNoNameOfIt` and pinned Q1(a) - both accounts' folders
     * travel the walk together and no caller name is asked of it, because `notenodeallowed` owns no folder and hiding
     * them was the shape Q1 rejected. The owner has now ruled the opposite, on a live measurement of what Q1 answered:
     * `C:/msys64/tmp/p6_r117_out.txt` reads `GET /notenodes/active` answering EIGHT folders to `notenodeallowed`, every
     * one `owner=notenodedemo`. What this class can pin is the half it owns - that the caller's name REACHES both reads,
     * in both of them, and that this class adds no filter of its own - and the cost of the ruling is written where the
     * clause lives, in the repository, and asked back to the owner in section 17: an account that owns no folder now has
     * no tree at all until it has a root of its own.
     */
    @Test
    void theFolderWalkAndTheFolderTrashBothHandTheCallerNameDownToTheStatementThatFiltersThem() {
        NoteNode mine = node(NODE_ID, null);
        NoteNode theirs = foreignFolder(PARENT_ID, null, 0L);
        org.springframework.data.domain.Page<NoteNode> rows = new org.springframework.data.domain.PageImpl<>(
                List.of(mine, theirs), org.springframework.data.domain.PageRequest.of(0, 50), 2);
        when(nodes.findAllActiveNodesSortedByCreateDate(any(), eq(CALLER))).thenReturn(rows);
        when(nodes.findInactiveNodesSortedByCreateDate(any(), eq(CALLER))).thenReturn(rows);

        assertSame(rows, service.getAllActiveNodesSortedByCreateDate(PAGE, CALLER));
        assertSame(rows, service.getInactiveNodesSortedByCreateDate(PAGE, CALLER));

        verify(nodes).findAllActiveNodesSortedByCreateDate(PAGE, CALLER);
        verify(nodes).findInactiveNodesSortedByCreateDate(PAGE, CALLER);
        verifyNoMoreInteractions(nodes);
    }

    /** A MOCK ANSWERS WHAT IT IS TOLD, so the honest limit of the row above is stated here rather than left to the
     *  reader: the two fixtures it hands back - one of them `notenodeallowed`'s folder - are NOT what the live stack
     *  answers after this ruling. No SQL runs in this file (the header of this class says so, and there is still no
     *  `@DataJpaTest` in this suite). What the clause answers against the live tables is read off the running stack:
     *  `C:/msys64/tmp/p6_r118_out.txt`, `notenodeallowed` reading 0 folders where `p6_r117` measured 8. */
    @Test
    void thisFileCannotSayWhatTheClauseAnswersAndSaysSoInsteadOfPretending() {
        NoteNode theirs = foreignFolder(PARENT_ID, null, 0L);
        org.springframework.data.domain.Page<NoteNode> told = new org.springframework.data.domain.PageImpl<>(
                List.of(theirs), org.springframework.data.domain.PageRequest.of(0, 50), 1);
        when(nodes.findAllActiveNodesSortedByCreateDate(any(), eq(CALLER))).thenReturn(told);

        org.springframework.data.domain.Page<NoteNode> answered =
                service.getAllActiveNodesSortedByCreateDate(PAGE, CALLER);

        assertEquals(1, answered.getContent().size(),
                "the mock was told to answer one foreign folder and the service handed it back untouched - which is "
                        + "what a mocked repository does, not what the filtered walk does. The filter lives in the "
                        + "statement, pinned for its TEXT in repository/OwnerPredicateRuleTest and for its ANSWER on the "
                        + "running stack");
        assertTrue(theirs.getOwnerId().equals(FOREIGNER),
                "and the row it answers is still the other account's, because nothing in this class filtered it");
    }
}
