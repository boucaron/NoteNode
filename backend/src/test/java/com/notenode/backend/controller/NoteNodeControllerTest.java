package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.exception.RootNodeUndeletableException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.NoteNodeService;

/*
 * P5.8 rung, commit 1 - the node side of the same harness (see NoteControllerTest for what standalone MockMvc can
 * and cannot see). Commit 1 committed TWO DEFECT PINS on purpose (docs/P5-PLAN.md finding F4); P5.8 commit 4 re-points
 * both, by name, and adds the 255 boundary plus the still-unvalidated parent. Measured red first
 * (logs/p5_f32_mvnx_test_validation_red.txt: this file's two failures read "Status expected:<200> but was:<400>"),
 * measured green after.
 *
 * A validation failure in THIS harness is 400 with no content type and a 0-byte body (measured,
 * logs/p5_f33_probe_400_shapes.txt). The shipped 400 body is Boot's today and one RFC-9457 ProblemDetail from P5.9;
 * neither is reproduced nor claimed here, and none of this reaches backend 14844 until the rung's restart.
 */
class NoteNodeControllerTest {

    private MockMvc mvcWith(NoteNodeService service) {
        NoteNodeController controller = new NoteNodeController();
        ReflectionTestUtils.setField(controller, "noteNodeService", service);
        return MockMvcBuilders.standaloneSetup(controller).build();
    }

    /** RE-POINTED at P5.8 commit 4 (was postNotenodesSavesABlankNameToday, pinned 200 and "" written through). */
    @Test
    void postNotenodesRefusesABlankName() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);

        mvcWith(service).perform(post("/notenodes").contentType("application/json").content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(service, never()).insertNoteNode(any(NoteNode.class));
    }

    /**
     * NEW at P5.8 commit 4: the 255 boundary on notenode.name, asserted at the exact edge - 255 characters is the
     * column's own width (notenode.name varchar(255) NOT NULL) and still saves; 256 is refused.
     */
    @Test
    void postNotenodesDrawsTheNameLineAtExactly255Characters() throws Exception {
        NoteNodeService saving = mock(NoteNodeService.class);
        when(saving.insertNoteNode(any(NoteNode.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<NoteNode> captured = ArgumentCaptor.forClass(NoteNode.class);
        String name255 = "x".repeat(255);

        mvcWith(saving).perform(post("/notenodes").contentType("application/json")
                        .content("{\"name\":\"" + name255 + "\"}"))
                .andExpect(status().isOk());

        verify(saving).insertNoteNode(captured.capture());
        assertEquals(255, captured.getValue().getName().length(), "255 characters is legal: it is the column width");

        NoteNodeService refusing = mock(NoteNodeService.class);
        mvcWith(refusing).perform(post("/notenodes").contentType("application/json")
                        .content("{\"name\":\"" + name255 + "x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(refusing, never()).insertNoteNode(any(NoteNode.class));
    }

    /**
     * NEW at P5.8 commit 4, RE-POINTED at P5.14 (the protected-root ruling, logs/p5_f112_answer_d30_ruling.txt) while
     * KEEPING THE ASSERTION EXACT: a node body with no parentId key is still legal, and under the new model that is no
     * longer an unanswered ask - it is REQUIRED, because a node whose parent is NULL IS the root, and the tree must
     * always have one (the delete guard at NoteNodeService keeps the last active root alive for exactly that reason).
     * The note side is the half the ruling changed: a NOTE with no parent is filed on a root, see NoteServiceTest.
     */
    @Test
    void postNotenodesStillAcceptsAnAbsentParentIdBecauseANullParentIsARoot() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.insertNoteNode(any(NoteNode.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<NoteNode> captured = ArgumentCaptor.forClass(NoteNode.class);

        mvcWith(service).perform(post("/notenodes").contentType("application/json").content("{\"name\":\"Folder\"}"))
                .andExpect(status().isOk());

        verify(service).insertNoteNode(captured.capture());
        assertNull(captured.getValue().getParentId(),
                "an absent parent is still legal on a NODE: parent_id NULL is what makes a node a root");
        assertEquals("Folder", captured.getValue().getName());
    }

    /** Pinned, not fixed: the node create body carries id and createDate from the client today (P5.6 territory). */
    @Test
    void postNotenodesBindsAClientSuppliedIdToday() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.insertNoteNode(any(NoteNode.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<NoteNode> captured = ArgumentCaptor.forClass(NoteNode.class);

        mvcWith(service).perform(post("/notenodes").contentType("application/json")
                        .content("{\"id\":\"66666666-6666-6666-6666-666666666666\",\"name\":\"Folder\"}"))
                .andExpect(status().isOk());

        verify(service).insertNoteNode(captured.capture());
        assertEquals(UUID.fromString("66666666-6666-6666-6666-666666666666"), captured.getValue().getId());
        assertEquals("Folder", captured.getValue().getName());
    }

    @Test
    void renameNodeWithANonUuidIdAnswersFourHundredWithTheStringBody() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);

        mvcWith(service).perform(patch("/notenodes/not-a-uuid/rename").contentType("application/json")
                        .content("{\"newTitle\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content()
                        .string("Invalid UUID format: not-a-uuid"));

        verify(service, never()).renameNodeTitle(any(UUID.class), anyString());
    }

    /**
     * RE-POINTED at P5.8 commit 4 (was renameNodeWritesABlankNameThroughToday, pinned 200 and "" written through).
     * The missing-key case is pinned in the same test: a body with no newTitle key used to hand null to the service
     * and is a 400 now. Both are refused and the service is called for neither.
     */
    @Test
    void renameNodeRefusesABlankOrMissingNewTitle() throws Exception {
        UUID nodeId = UUID.fromString("77777777-7777-7777-7777-777777777777");
        NoteNodeService service = mock(NoteNodeService.class);

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").contentType("application/json")
                        .content("{\"newTitle\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(service, never()).renameNodeTitle(any(UUID.class), anyString());
    }

    @Test
    void renameNodeOnAnUnknownIdAnswersNotFoundWithTheStringBody() throws Exception {
        UUID nodeId = UUID.fromString("88888888-8888-8888-8888-888888888888");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.renameNodeTitle(eq(nodeId), anyString())).thenReturn(null);

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").contentType("application/json")
                        .content("{\"newTitle\":\"kept\"}"))
                .andExpect(status().isNotFound())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content()
                        .string("Node with ID " + nodeId + " not found or could not be updated."));
    }

    @Test
    void deleteNodeAnswersBothBranchesWithAStringBody() throws Exception {
        UUID known = UUID.fromString("99999999-9999-9999-9999-999999999999");
        UUID unknown = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.deleteNodeById(known)).thenReturn(true);
        when(service.deleteNodeById(unknown)).thenReturn(false);

        mvcWith(service).perform(delete("/notenodes/" + known))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content()
                        .string("Node with ID " + known + " deleted successfully."));

        mvcWith(service).perform(delete("/notenodes/" + unknown))
                .andExpect(status().isNotFound())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content()
                        .string("Node with ID " + unknown + " not found."));
    }

    /**
     * NEW at P5.14 (THE PROTECTED ROOT, the user's ruling "we force always to have a least a root ... a root node
     * that cannot be deleted"). The refusal is a THIRD channel next to the two pinned above: 409 with this path's own
     * String-body shape, NOT the 404 above - a node the database has must not be reported as missing. The mock throws
     * what the real service throws; the service's own side of the rule is pinned in NoteNodeServiceTest.
     */
    @Test
    void deleteRefusesTheLastRootWithA409AndSaysWhyInBody() throws Exception {
        UUID rootId = UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.deleteNodeById(rootId)).thenThrow(new RootNodeUndeletableException(
                "Node with ID " + rootId + " is the last root of the tree and cannot be deleted."));

        mvcWith(service).perform(delete("/notenodes/" + rootId))
                .andExpect(status().isConflict())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content()
                        .string("Node with ID " + rootId + " is the last root of the tree and cannot be deleted."));
    }
}
