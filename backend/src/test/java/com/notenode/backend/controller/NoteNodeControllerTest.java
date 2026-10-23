package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.NoteNodeService;

/*
 * P5.8 rung, commit 1 - the node side of the same harness (see NoteControllerTest for what standalone MockMvc can
 * and cannot see). Two DEFECT PINS on purpose, named so the validation commit re-points them rather than discovering
 * them as a red diff (docs/P5-PLAN.md finding F4).
 */
class NoteNodeControllerTest {

    private MockMvc mvcWith(NoteNodeService service) {
        NoteNodeController controller = new NoteNodeController();
        ReflectionTestUtils.setField(controller, "noteNodeService", service);
        return MockMvcBuilders.standaloneSetup(controller).build();
    }

    /** DEFECT PIN: an empty node name is saved today. */
    @Test
    void postNotenodesSavesABlankNameToday() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.insertNoteNode(any(NoteNode.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<NoteNode> captured = ArgumentCaptor.forClass(NoteNode.class);

        mvcWith(service).perform(post("/notenodes").contentType("application/json").content("{\"name\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value(""));

        verify(service).insertNoteNode(captured.capture());
        assertEquals("", captured.getValue().getName(), "the shipped reading: the empty string is written through");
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

    /** DEFECT PIN: an empty node name is written through today. */
    @Test
    void renameNodeWritesABlankNameThroughToday() throws Exception {
        UUID nodeId = UUID.fromString("77777777-7777-7777-7777-777777777777");
        NoteNode renamed = new NoteNode();
        renamed.setId(nodeId);
        renamed.setName("");
        renamed.setActive(Boolean.TRUE);
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.renameNodeTitle(eq(nodeId), anyString())).thenReturn(renamed);

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").contentType("application/json")
                        .content("{\"newTitle\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value(""));

        verify(service).renameNodeTitle(nodeId, "");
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
}
