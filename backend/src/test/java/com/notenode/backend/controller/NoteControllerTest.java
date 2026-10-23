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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.model.Note;
import com.notenode.backend.service.NoteService;

/*
 * P5.8 rung, commit 1 - the backend's FIRST test file (docs/P5-PLAN.md sec B finding F7: backend/src/test did not
 * exist and the backend had ZERO tests while spring-boot-starter-test was already declared).
 *
 * WHAT THIS HARNESS IS. MockMvcBuilders.standaloneSetup over the REAL NoteController with the service mocked
 * (Mockito, declared, nothing installed). The controller injects its service through an @Autowired FIELD, so the
 * mock travels in through ReflectionTestUtils.setField - adding a constructor to NoteController would be a
 * main-code refactor, and a refactor never rides a test harness (D18).
 *
 * WHAT IT CAN SEE and what it cannot (the G46 rung statement, said here rather than discovered later):
 *  - it sees the MVC layer: routing, JSON binding into the model object, the status codes and bodies the controller
 *    itself writes, and the exact values that reach the service - which is precisely where a @Valid lands;
 *  - it runs NO security filter chain (config/SecurityConfig.java makes every request authenticated, so every one
 *    of these paths needs a token in the shipped app), NO database, NO Keycloak, and NO Boot error page: the
 *    shipped {timestamp,status,error,path} body of an UNHANDLED exception (docs/P5-PLAN logs/p5_f0_stack.txt)
 *    is not reproducible here and is not claimed here.
 *
 * WHAT IT PINS. Today's shipped shape of the write paths, TWO OF THEM DEFECT PINS ON PURPOSE: a blank title and a
 * missing title are accepted today. The plan's own finding F4 is the precedent - a green suite that pins the defect
 * is honest only when the fix names the re-point instead of discovering it as a red diff. The P5.8 validation
 * commit re-points exactly those, by name.
 */
class NoteControllerTest {

    private static final String CREATE_URI = "/notes";

    private NoteService serviceSavingWhatItIsGiven(Note saved) {
        NoteService service = mock(NoteService.class);
        when(service.saveNote(any(Note.class))).thenReturn(saved);
        return service;
    }

    private MockMvc mvcWith(NoteService service) {
        NoteController controller = new NoteController();
        ReflectionTestUtils.setField(controller, "noteService", service);
        return MockMvcBuilders.standaloneSetup(controller).build();
    }

    /** DEFECT PIN, re-pointed by the P5.8 validation commit: an empty title is saved today. */
    @Test
    void postNotesSavesABlankTitleToday() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.saveNote(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"title\":\"\",\"content\":\"body\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value(""));

        verify(service).saveNote(captured.capture());
        assertEquals("", captured.getValue().getTitle(), "the shipped reading: the empty string is written through");
    }

    /** DEFECT PIN, re-pointed by the P5.8 validation commit: a MISSING title is accepted today too. */
    @Test
    void postNotesAcceptsABodyWithNoTitleToday() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.saveNote(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(post(CREATE_URI).contentType("application/json").content("{\"content\":\"body\"}"))
                .andExpect(status().isOk());

        verify(service).saveNote(captured.capture());
        assertNull(captured.getValue().getTitle(), "no title in the body means a null title at the service today");
    }

    /** The response the create path writes: the saved entity, keys alphabetical (Jackson 3, gotcha G21). */
    @Test
    void postNotesAnswersTheSavedNoteWithAlphabeticalKeys() throws Exception {
        Note saved = new Note();
        saved.setId(UUID.fromString("11111111-1111-1111-1111-111111111111"));
        saved.setTitle("Kept");
        saved.setContent("body");
        saved.setActive(Boolean.TRUE);

        mvcWith(serviceSavingWhatItIsGiven(saved)).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"title\":\"Sent\",\"content\":\"body\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Kept"))
                .andExpect(content().contentTypeCompatibleWith("application/json"));
    }

    /**
     * The shipped date reading on this path: a createDate carrying a Z offset arrives as the wall clock read out of
     * the string, with the offset DROPPED and no shift (measured, logs/p5_f9_probe_shapes_run.txt). Pinned because
     * the same naive field is what D-28 (docs/P5-PLAN.md "WHAT P5 OWNS") prints in the SPA.
     */
    @Test
    void postNotesReadsAZSuffixedCreateDateWithoutShiftingIt() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.saveNote(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"title\":\"t\",\"content\":\"c\",\"createDate\":\"2026-10-17T23:30:00.000Z\"}"))
                .andExpect(status().isOk());

        verify(service).saveNote(captured.capture());
        assertEquals(LocalDateTime.parse("2026-10-17T23:30"), captured.getValue().getCreateDate(),
                "the offset is dropped, not converted: the shipped reading on this box");
    }

    /**
     * Pinned, NOT fixed (D18, and it belongs to P5.6's verbs): today the create body carries id, createDate and
     * active from the client and they are bound into the entity that goes straight to the repository.
     */
    @Test
    void postNotesBindsAClientSuppliedIdAndActiveToday() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.saveNote(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"title\":\"t\",\"content\":\"c\","
                                + "\"active\":false,\"bogus\":1}"))
                .andExpect(status().isOk());

        verify(service).saveNote(captured.capture());
        assertEquals(UUID.fromString("11111111-1111-1111-1111-111111111111"), captured.getValue().getId());
        assertEquals(Boolean.FALSE, captured.getValue().getActive());
        // A property the model does not have is ignored rather than rejected - measured, not assumed.
    }

    /** The shipped shape of an invalid path variable on the rename path: 400 and a plain String body. */
    @Test
    void renameNoteWithANonUuidIdAnswersFourHundredWithTheStringBody() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(patch("/notes/not-a-uuid/rename").contentType("application/json")
                        .content("{\"newTitle\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string("Invalid UUID format: not-a-uuid"));

        verify(service, never()).renameNoteTitle(any(UUID.class), anyString());
    }

    /** DEFECT PIN, re-pointed by the P5.8 validation commit: an empty newTitle is written through today. */
    @Test
    void renameNoteWritesABlankTitleThroughToday() throws Exception {
        UUID noteId = UUID.fromString("22222222-2222-2222-2222-222222222222");
        Note renamed = new Note();
        renamed.setId(noteId);
        renamed.setTitle("");
        renamed.setContent("body");
        renamed.setActive(Boolean.TRUE);
        NoteService service = mock(NoteService.class);
        when(service.renameNoteTitle(eq(noteId), anyString())).thenReturn(renamed);

        mvcWith(service).perform(patch("/notes/" + noteId + "/rename").contentType("application/json")
                        .content("{\"newTitle\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value(""));

        verify(service).renameNoteTitle(noteId, "");
    }

    /** The shipped not-found shape of the rename path: 404 and a plain String body, not a ProblemDetail. */
    @Test
    void renameNoteOnAnUnknownIdAnswersNotFoundWithTheStringBody() throws Exception {
        UUID noteId = UUID.fromString("33333333-3333-3333-3333-333333333333");
        NoteService service = mock(NoteService.class);
        when(service.renameNoteTitle(eq(noteId), anyString())).thenReturn(null);

        mvcWith(service).perform(patch("/notes/" + noteId + "/rename").contentType("application/json")
                        .content("{\"newTitle\":\"kept\"}"))
                .andExpect(status().isNotFound())
                .andExpect(content().string("Note with ID " + noteId + " not found or could not be updated."));
    }

    /** The shipped delete shapes: two String bodies, one per branch. */
    @Test
    void deleteNoteAnswersBothBranchesWithAStringBody() throws Exception {
        UUID known = UUID.fromString("44444444-4444-4444-4444-444444444444");
        UUID unknown = UUID.fromString("55555555-5555-5555-5555-555555555555");
        NoteService service = mock(NoteService.class);
        when(service.deleteNoteById(known)).thenReturn(true);
        when(service.deleteNoteById(unknown)).thenReturn(false);

        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + known))
                .andExpect(status().isOk())
                .andExpect(content().string("Note with ID " + known + " deleted successfully."));

        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + unknown))
                .andExpect(status().isNotFound())
                .andExpect(content().string("Note with ID " + unknown + " not found."));
    }
}
