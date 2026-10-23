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
 * WHAT IT PINNED at commit 1 (11b8532) and what P5.8 commit 4 re-points. Commit 1 (11b8532) committed the shipped shape of the write paths,
 * TWO OF THEM DEFECT PINS ON PURPOSE (finding F4's precedent: a green suite that pins a defect is honest only when the
 * fix names the re-point instead of discovering it as a red diff). P5.8 commit 4 re-points exactly the four it named,
 * plus the node-side blank-name rename pin - FIVE re-points in total, each by name in the commit message, measured
 * red first in logs/p5_f32_mvnx_test_validation_red.txt ("Status expected:<200> but was:<400>" five times, 21 tests
 * untouched) and measured green after in this file. The shapes that are NOT about a blank or oversized title/name -
 * the 400 "Invalid UUID format" text, the 200/404 String bodies, alphabetical keys, the ignored unknown property, the
 * client-supplied id/active, the Z-suffix offset being dropped - are UNTOUCHED and still green.
 *
 * WHAT THE HARNESS ANSWERS ON A VALIDATION FAILURE, measured not assumed (scratch probe,
 * logs/p5_f33_probe_400_shapes.txt): status 400, NO content type, a 0-byte body - standalone MockMvc resolves
 * MethodArgumentNotValidException through DefaultHandlerExceptionResolver and writes nothing. THE SHIPPED BODY OF A
 * 400 IS NOT CLAIMED HERE: the shipped app answers Boot's {timestamp,status,error,path} today (logs/p5_f0_stack.txt)
 * and, from P5.9, one RFC-9457 ProblemDetail (ruling D3 = B). The 400 asserted below is the MVC-layer status and the
 * fact that the service is never called - which is what this harness can see. And the shipped process 14844 still runs
 * the pre-fix classes until the rung's restart, so none of this is evidenced in the browser yet.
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

    /** RE-POINTED at P5.8 commit 4 (was postNotesSavesABlankTitleToday, pinned 200 and "" written through). */
    @Test
    void postNotesRefusesABlankTitle() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"title\":\"\",\"content\":\"body\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(service, never()).saveNote(any(Note.class));
    }

    /** RE-POINTED at P5.8 commit 4 (was postNotesAcceptsABodyWithNoTitleToday, pinned 200 and a null title). */
    @Test
    void postNotesRefusesAMissingTitle() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post(CREATE_URI).contentType("application/json").content("{\"content\":\"body\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(service, never()).saveNote(any(Note.class));
    }

    /** NEW at P5.8 commit 4: @NotBlank covers whitespace, not only the empty string. */
    @Test
    void postNotesRefusesAWhitespaceOnlyTitle() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"title\":\"   \",\"content\":\"body\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(service, never()).saveNote(any(Note.class));
    }

    /**
     * NEW at P5.8 commit 4: THE 255 LIMIT PIN, measured on both sides of it. 255 characters is the column's own width
     * (note.title varchar(255) NOT NULL), so 255 still saves and 256 is refused - the boundary asserted at the exact
     * edge, not somewhere near it.
     */
    @Test
    void postNotesDrawsTheTitleLineAtExactly255Characters() throws Exception {
        NoteService saving = mock(NoteService.class);
        when(saving.saveNote(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);
        String title255 = "x".repeat(255);

        mvcWith(saving).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"title\":\"" + title255 + "\",\"content\":\"body\"}"))
                .andExpect(status().isOk());

        verify(saving).saveNote(captured.capture());
        assertEquals(255, captured.getValue().getTitle().length(), "255 characters is legal: it is the column width");

        NoteService refusing = mock(NoteService.class);
        mvcWith(refusing).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"title\":\"" + title255 + "x\",\"content\":\"body\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(refusing, never()).saveNote(any(Note.class));
    }

    /**
     * NEW at P5.8 commit 4, and it pins an UNANSWERED ASK rather than a decision: content has NO maximum and
     * parentNotenodeId stays optional, because the rung's item 3 was answered for title and name only ("255 ok"). A
     * 100 000-character content is still written and a body with no parent key is still legal - today's shipped
     * behaviour, pinned so the next session can see it is an open question, not an oversight.
     */
    @Test
    void postNotesStillAcceptsUnboundedContentAndAnAbsentParentBecauseThatAskIsUnanswered() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.saveNote(any(Note.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(post(CREATE_URI).contentType("application/json")
                        .content("{\"title\":\"ok\",\"content\":\"" + "y".repeat(100000) + "\"}"))
                .andExpect(status().isOk());

        verify(service).saveNote(captured.capture());
        assertEquals(100000, captured.getValue().getContent().length(),
                "content is still unbounded - the content max is an ASK, not a ruling");
        assertNull(captured.getValue().getParentNotenodeId(),
                "an absent parent is still legal - parent_notenode_id is nullable and @NotNull parent is an ASK, not a ruling");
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

    /**
     * RE-POINTED at P5.8 commit 4 (was renameNoteWritesABlankTitleThroughToday, pinned 200 and "" written through):
     * a blank newTitle is refused and the service is NOT called at all.
     */
    @Test
    void renameNoteRefusesABlankNewTitle() throws Exception {
        UUID noteId = UUID.fromString("22222222-2222-2222-2222-222222222222");
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(patch("/notes/" + noteId + "/rename").contentType("application/json")
                        .content("{\"newTitle\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(service, never()).renameNoteTitle(any(UUID.class), anyString());
    }

    /**
     * NEW at P5.8 commit 4, and it is a SHIPPED-BEHAVIOUR INTERACTION worth writing down: validation runs BEFORE the
     * handler method, so a body that is blank AND a path variable that is not a UUID no longer reaches the controller's
     * own catch. Measured (logs/p5_f33_probe_400_shapes.txt): 400 with no content type and a 0-byte body, NOT the
     * "Invalid UUID format: not-a-uuid" text/plain body the test above still pins for a well-formed body on a bad path.
     */
    @Test
    void renameNoteAnswersTheValidationFourHundredRatherThanTheUuidTextWhenBothAreWrong() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(patch("/notes/not-a-uuid/rename").contentType("application/json")
                        .content("{\"newTitle\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(""));

        verify(service, never()).renameNoteTitle(any(UUID.class), anyString());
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
