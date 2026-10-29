package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.RootNodeUndeletableException;
import com.notenode.backend.exception.StorageFailureException;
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
 */
class NoteNodeServiceTest {

    private static final UUID NODE_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID PARENT_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    /** The first page, in the shape a controller hands this service (P5.10, 2026-10-29). */
    private static final org.springframework.data.domain.Pageable PAGE =
            org.springframework.data.domain.PageRequest.of(0, 50);

    private final NoteNodeRepository nodes = mock(NoteNodeRepository.class);
    private final NoteNodeService service = new NoteNodeService(nodes);

    private static NoteNode node(UUID id, UUID parentId) {
        NoteNode noteNode = new NoteNode();
        noteNode.setId(id);
        noteNode.setName(parentId == null ? "root" : "node");
        noteNode.setParentId(parentId);
        noteNode.setActive(true);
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
        when(nodes.countActiveRoots()).thenReturn(1L);

        RootNodeUndeletableException refused = assertThrows(RootNodeUndeletableException.class,
                () -> service.deleteNodeById(NODE_ID));

        assertEquals("Node with ID " + NODE_ID + " is the last root of the tree and cannot be deleted.",
                refused.getMessage());
        verify(nodes, never()).deleteById(any(UUID.class));
        verify(nodes, never()).save(any(NoteNode.class));
    }

    /** THE RULE IS NOT "ROOTS ARE UNDELETABLE": with a second active root alive, this one is marked. */
    @Test
    void aRootIsStillMarkedInactiveWhenAnotherActiveRootRemains() {
        NoteNode root = node(NODE_ID, null);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(root));
        when(nodes.countActiveRoots()).thenReturn(2L);

        assertEquals(true, service.deleteNodeById(NODE_ID));

        assertEquals(Boolean.FALSE, root.getActive());
        verify(nodes).save(root);
        verify(nodes, never()).deleteById(NODE_ID);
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

        assertEquals(true, service.deleteNodeById(NODE_ID));

        verify(nodes).save(child);
        verify(nodes, never()).deleteById(NODE_ID);
        verify(nodes, never()).countActiveRoots();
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
            assertFalse(service.deleteNodeById(NODE_ID));
        } catch (RootNodeUndeletableException e) {
            fail("a missing node must answer false (404), not throw the root refusal");
        }

        verify(nodes, never()).deleteById(any(UUID.class));
        verify(nodes, never()).countActiveRoots();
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
                () -> service.deleteNodeById(NODE_ID));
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

        service.deleteNodeById(NODE_ID);

        verify(nodes, never()).deleteById(NODE_ID);
        verify(nodes).save(child);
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
        NoteNode parent = node(PARENT_ID, null);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(marked));
        when(nodes.findById(PARENT_ID)).thenReturn(Optional.of(parent));
        when(nodes.save(marked)).thenReturn(marked);

        RestoreOutcome<NoteNode> outcome = service.restoreNodeById(NODE_ID);
        NoteNode restored = outcome.row();

        assertTrue(outcome.written(), "ask 8 (c1): a folder this call marked active is the WRITTEN case, 200");
        assertEquals(Boolean.TRUE, restored.getActive());
        assertEquals(PARENT_ID, restored.getParentId(), "restore does not move the folder");
        verify(nodes).save(marked);
        verify(nodes, never()).deleteById(any(UUID.class));
    }

    /** A FOLDER WITH NO PARENT is a root, and a root has nothing above it to wait for. */
    @Test
    void restoreNodeByIdBringsARootBackWithoutAskingAboutAParent() {
        NoteNode markedRoot = node(NODE_ID, null);
        markedRoot.setActive(Boolean.FALSE);
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(markedRoot));
        when(nodes.save(markedRoot)).thenReturn(markedRoot);

        RestoreOutcome<NoteNode> rootOutcome = service.restoreNodeById(NODE_ID);

        assertEquals(Boolean.TRUE, rootOutcome.row().getActive());
        assertTrue(rootOutcome.written(), "a root that was marked IS a write");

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

        RestoreOutcome<NoteNode> outcome = service.restoreNodeById(NODE_ID);

        assertSame(live, outcome.row());
        assertFalse(outcome.written(), "nothing was written, so the answer must not claim it was");

        verify(nodes, never()).save(any(NoteNode.class));
    }

    /** A FOLDER THAT IS NOT THERE answers null, which the controller answers with its honest 404. Restore does not create. */
    @Test
    void restoreNodeByIdReportsNullWhenTheRowIsAbsent() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.empty());

        assertNull(service.restoreNodeById(NODE_ID));

        verify(nodes, never()).save(any(NoteNode.class));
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
                () -> service.restoreNodeById(NODE_ID));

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
        when(nodes.existsById(NODE_ID)).thenReturn(false);

        UnknownIdentifierException refused = assertThrows(UnknownIdentifierException.class,
                () -> service.insertNoteNode(node(NODE_ID, PARENT_ID)));

        assertTrue(refused.getMessage().contains(NODE_ID.toString()), "the refusal names the identifier it refused");
        verify(nodes, never()).save(any(NoteNode.class));
    }

    /** THE OTHER OUTCOME OF THE SAME CALL: an identifier the database HAS is written through, because that write is an
     * update of the row the caller named. Ruled to keep working, so it is pinned next to the refusal above. */
    @Test
    void insertNoteNodeWritesTheRowTheBodyNamesWhenTheDatabaseHasIt() {
        NoteNode given = node(NODE_ID, PARENT_ID);
        when(nodes.existsById(NODE_ID)).thenReturn(true);
        when(nodes.save(given)).thenReturn(given);

        assertEquals(NODE_ID, service.insertNoteNode(given).getId());
        verify(nodes).save(given);
    }

    /** AND THE THIRD: a body with no identifier at all is an insert, and the guard asks nothing of the database for it. */
    @Test
    void insertNoteNodeAcceptsABodyThatNamesNoIdentifierWithoutAskingFirst() {
        NoteNode given = node(null, PARENT_ID);
        when(nodes.save(given)).thenReturn(given);

        assertNull(service.insertNoteNode(given).getId());
        verify(nodes, never()).existsById(any());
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
        when(nodes.findInactiveNodesSortedByCreateDate(any())).thenReturn(rows);

        assertSame(rows, service.getInactiveNodesSortedByCreateDate(PAGE));
        verify(nodes).findInactiveNodesSortedByCreateDate(PAGE);
        verify(nodes, never()).findAllActiveNodesSortedByCreateDate(any());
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
        when(nodes.findAllActiveNodesSortedByCreateDate(any())).thenReturn(rows);

        org.springframework.data.domain.Page<NoteNode> answered =
                service.getAllActiveNodesSortedByCreateDate(oneFolderPerPage);

        assertSame(rows, answered);
        assertEquals(7, answered.getTotalElements());
        assertEquals(7, answered.getTotalPages());
        verify(nodes).findAllActiveNodesSortedByCreateDate(oneFolderPerPage);
    }
}
