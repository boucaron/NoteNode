package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;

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
    }

    /** THE RULE IS NOT "ROOTS ARE UNDELETABLE": with a second active root alive, this one goes. */
    @Test
    void aRootIsStillDeletedWhenAnotherActiveRootRemains() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node(NODE_ID, null)));
        when(nodes.countActiveRoots()).thenReturn(2L);

        assertEquals(true, service.deleteNodeById(NODE_ID));

        verify(nodes).deleteById(NODE_ID);
    }

    /**
     * NO-REGRESSION, MEASURED NOT ARGUED: a non-root node is unaffected by the rule, and the proof is stronger than a
     * green return - countActiveRoots is never even called, so the guard cannot be silently deciding ordinary deletes.
     */
    @Test
    void aChildNodeIsDeletedWithTheRootCountNeverConsulted() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node(NODE_ID, PARENT_ID)));

        assertEquals(true, service.deleteNodeById(NODE_ID));

        verify(nodes).deleteById(NODE_ID);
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
     * PINNED, NOT FIXED (docs/P5-PLAN.md D18: a rung does not smuggle a shipped-behaviour change it was not given):
     * a delete is a HARD delete today. Nothing here trashes, nothing here restores, and the cascades that take a
     * node's notes and subtree with it are P5.3's decision (trash + restore), recorded in this phase and not touched
     * by it. The pin is that deleteById is the call the shipped code makes.
     */
    @Test
    void deleteIsStillAHardDeleteAndThisRungDoesNotChangeThat() {
        when(nodes.findById(NODE_ID)).thenReturn(Optional.of(node(NODE_ID, PARENT_ID)));

        service.deleteNodeById(NODE_ID);

        verify(nodes).deleteById(NODE_ID);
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
}
