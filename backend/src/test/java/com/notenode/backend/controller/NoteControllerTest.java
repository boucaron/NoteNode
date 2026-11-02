package com.notenode.backend.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.postgresql.util.PSQLState;
import org.postgresql.util.PSQLException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.dto.NoteSearchResult;
import com.notenode.backend.exception.DuplicateNoteTitleException;
import com.notenode.backend.exception.MarkedFolderMoveRefusalException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.NoteAlreadyExistsException;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.MarkedNoteMoveRefusalException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.TreeHasNoRootException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.Note;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.MoveOutcome;
import com.notenode.backend.service.NoteService;
import com.notenode.backend.service.RestoreOutcome;
import com.notenode.backend.web.ApiProblemAdvice;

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
 * WHAT THE HARNESS ANSWERED ON A VALIDATION FAILURE at P5.8 (scratch probe,
 * logs/p5_f33_probe_400_shapes.txt): status 400, NO content type, a 0-byte body - standalone MockMvc resolves
 * MethodArgumentNotValidException through DefaultHandlerExceptionResolver and writes nothing.
 * **BEHIND THE FACTS at P5.9 commit C1 and MARKED here, not retyped (G40 / G50): that reading stands exactly as it was
 * measured, and it is what a harness with NO advice installed still answers - measured again in C1, because
 * standaloneSetup does NOT pick a @RestControllerAdvice up by itself (logs/p5_f649_gate6_c1_red.txt: the whole suite
 * answered 55 / 0 / 0 with the OLD 0-byte bodies while the advice class already existed). Once ApiProblemAdvice is put in
 * with setControllerAdvice the same request answers 400 / application/problem+json / a ProblemDetail whose {@code detail}
 * names the field and the reason (logs/p5_f647_scratch_probe_after_override.txt), and the pins below read that shape.**
 * THE SHIPPED BODY OF A 400 is still NOT claimed live: the shipped process (3736, booted 24/10/2026 14:17:31) serves the
 * classes it loaded BEFORE this advice existed, and a restart is the user's word alone. What is pinned here is the MVC layer
 * plus the service never being called - which is what this harness can see.
 *
 * RE-POINTED 2026-10-30 by the piece "EVERY WRITE NAMES ITS CALLER" (docs/P5-PLAN.md section 2 item 28, your answers 2
 * and 4): every write handler of `NoteController` gained an `Authentication` parameter and hands the name
 * `CallerLogin` reads out of it down to the service as the LAST argument. Every write request built below therefore
 * carries a principal - without one the harness would hand the service a name of nobody and every row would be a row
 * about a caller this application refuses. The seven rows at the end are the ones this piece owns here: one hand-down
 * over all six note write addresses, and one refusal per address.
 */
class NoteControllerTest {

    private static final String CREATE_URI = "/notes";

    /** The folder half of row 5 commit 11's tests: `deletedchild`, measured marked at
     * `C:/msys64/tmp/p6_r133_out.txt` (547107a4-fa28-4491-b684-06fcb7700158). */
    private static final String MARKED_FOLDER = "547107a4-fa28-4491-b684-06fcb7700158";

    /**
     * NEW 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your answer 2 - the login name, your answer 4 - every write
     * case): the caller every write request of this file now arrives with, as its credentials. The name is read out of
     * them by `service/CallerLogin` in the CONTROLLER and handed down to the service as the last argument, so every
     * write stub and verify below names it - and a verify that reads {@code CALLER} is only green if the controller
     * really read the name off the principal this file put on the request.
     */
    private static final String CALLER = "notenodedemo";

    /** A bearer call, the way the shape and smoke scripts make one: a Jwt principal carrying a preferred_username. The
     *  same principal `NoteVersionRestoreControllerTest` builds, so both halves of this harness read one caller the
     *  same way. */
    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> tokenClaims = new LinkedHashMap<>();
        tokenClaims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-10-30T13:00:00Z"), Instant.parse("2026-10-30T14:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    /** Credentials that authenticate somebody and name nobody - what `CallerLogin` answers null for, and what every
     *  write of this application answers as a 401 with its own sentence. */
    private static TestingAuthenticationToken noNameAtAll() {
        return new TestingAuthenticationToken("no-claims-principal", "credentials-not-used", List.of());
    }

    private NoteService serviceSavingWhatItIsGiven(Note saved) {
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), any())).thenReturn(saved);
        return service;
    }

    private MockMvc mvcWith(NoteService service) {
        NoteController controller = new NoteController();
        ReflectionTestUtils.setField(controller, "noteService", service);
        // P5.9 commit C1: standaloneSetup does NOT pick up a @RestControllerAdvice on its own. Measured, not assumed: with
        // this line ABSENT, the whole suite still answered 55 / 0 / 0 with the OLD 0-byte 400 bodies (logs/p5_f649_gate6_c1_red.txt)
        // even though the advice class was already on the compile path - so a harness that never installs the advice proves
        // nothing about the advice. setControllerAdvice is the measured hook (javap over spring-test 7.0.9,
        // C:/msys64/tmp/p5_f622b_standalone.txt), and it is what makes the pins below describe the app and not the harness.
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                // P5.10: the `page` / `size` resolver is NOT in a standalone harness by itself - it comes from Boot's
                // auto-configuration in the shipped app. See com.notenode.backend.HarnessPageable for why it is put in
                // by hand here and where its two numbers come from.
                .setCustomArgumentResolvers(com.notenode.backend.HarnessPageable.resolver())
                .build();
    }

    /** RE-POINTED at P5.8 commit 4 (was postNotesSavesABlankTitleToday, pinned 200 and "" written through). */
    @Test
    void postNotesRefusesABlankTitle() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"\",\"content\":\"body\"}"))
                // RE-POINTED at P5.9 commit C1 (was 400 with no content type and a 0-byte body, logs/p5_f33_probe_400_shapes.txt):
                // the reason is now IN the body, which is what ruling 1b asked for.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notes"))
                .andExpect(jsonPath("$.detail").value("title: must not be blank"))
                .andExpect(jsonPath("$.errors[0].field").value("title"))
                .andExpect(jsonPath("$.errors[0].reason").value("must not be blank"));

        verify(service, never()).createNote(any(Note.class), any());
    }

    /** RE-POINTED at P5.8 commit 4 (was postNotesAcceptsABodyWithNoTitleToday, pinned 200 and a null title). */
    @Test
    void postNotesRefusesAMissingTitle() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json").content("{\"content\":\"body\"}"))
                // RE-POINTED at P5.9 commit C1: a missing key is refused with the reason in the body (rejected reads as null).
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("title: must not be blank"))
                .andExpect(jsonPath("$.errors[0].field").value("title"))
                .andExpect(jsonPath("$.errors[0].rejected").value(nullValue()));

        verify(service, never()).createNote(any(Note.class), any());
    }

    /** NEW at P5.8 commit 4: @NotBlank covers whitespace, not only the empty string. */
    @Test
    void postNotesRefusesAWhitespaceOnlyTitle() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"   \",\"content\":\"body\"}"))
                // RE-POINTED at P5.9 commit C1: whitespace is refused WITH the reason, and the rejected value is the blank
                // string the client actually sent - the body tells the client WHICH field and WHY.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("title: must not be blank"))
                .andExpect(jsonPath("$.errors[0].rejected").value("   "));

        verify(service, never()).createNote(any(Note.class), any());
    }

    /**
     * NEW at P5.8 commit 4: THE 255 LIMIT PIN, measured on both sides of it. 255 characters is the column's own width
     * (note.title varchar(255) NOT NULL), so 255 still saves and 256 is refused - the boundary asserted at the exact
     * edge, not somewhere near it.
     */
    @Test
    void postNotesDrawsTheTitleLineAtExactly255Characters() throws Exception {
        NoteService saving = mock(NoteService.class);
        when(saving.createNote(any(Note.class), any())).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);
        String title255 = "x".repeat(255);

        mvcWith(saving).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"" + title255 + "\",\"content\":\"body\"}"))
                .andExpect(status().isOk());

        verify(saving).createNote(captured.capture(), any());
        assertEquals(255, captured.getValue().getTitle().length(), "255 characters is legal: it is the column width");

        NoteService refusing = mock(NoteService.class);
        mvcWith(refusing).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"" + title255 + "x\",\"content\":\"body\"}"))
                // RE-POINTED at P5.9 commit C1: the 255 boundary is refused with the constraint sentence the client can read.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("title: size must be between 0 and 255"))
                .andExpect(jsonPath("$.errors[0].field").value("title"));

        verify(refusing, never()).createNote(any(Note.class), any());
    }

    /**
     * NEW at P5.8 commit 4, RE-POINTED at P5.14 commit 2. The CONTENT half is still an unanswered ask and still
     * pinned: content has no maximum and a 100 000-character body is still written through (measured on this file's
     * own tree in logs/p5_f135_c2_gate6.txt). The PARENT half changed meaning: the ask was ANSWERED by the user's protected-root
     * ruling (logs/p5_f112_answer_d30_ruling.txt), and what is pinned here is the part the ruling did NOT change -
     * the REQUEST SHAPE. A body with no parent key is still accepted with 200 and the controller still hands a null
     * parent to the service; filing that note on the tree's root is NoteService's job, pinned in NoteServiceTest, and
     * nothing about what the shipped SPA posts today starts failing.
     */
    @Test
    void postNotesStillAcceptsUnboundedContentAndABodyWithNoParentKey() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), any())).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"ok\",\"content\":\"" + "y".repeat(100000) + "\"}"))
                .andExpect(status().isOk());

        verify(service).createNote(captured.capture(), any());
        assertEquals(100000, captured.getValue().getContent().length(),
                "content is still unbounded - the content max is an ASK, not a ruling");
        assertNull(captured.getValue().getParentNotenodeId(),
                "the body may still omit a parent: the request shape is untouched, the re-homing happens in the service");
    }

    /**
     * NEW at P5.14 commit 2: a tree with no active root refuses a parentless note with 409, and nothing is saved.
     * RE-POINTED at P5.9 commit C2 (same name, new assertions): the 409 is THROWN now and the advice answers it, so the
     * body is the ProblemDetail and not this path's String body - while the SENTENCE in detail is character for
     * character the one the service threw, which is what "a refusal that says why" means on this path. In THIS harness
     * the body is the exception's own text carried through the throw; what Boot writes for a real request is a browser
     * fact and only the user can answer it (G46), same rule as the 400 body this phase already carries.
     */
    @Test
    void createNoteRefusesWithA409WhenTheTreeHasNoRootToFillAParentWith() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), any())).thenThrow(new TreeHasNoRootException(
                "You own no root folder to file this note under, so it cannot be created: create a folder first."));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"orphan at heart\"}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value(
                        "You own no root folder to file this note under, so it cannot be created: create a folder first."));

        verify(service).createNote(any(Note.class), any());
    }

    /**
     * NEW at P5.1 row 5 commit 11 (2026-11-02, docs/P5.1-PLAN.md section 20, the owner's word "Notes should always have a
     * folder"): a create naming a folder the delete has marked is refused 409 through the create path of this controller,
     * in the one problem shape every refusal of this application shares, carrying the service's sentence character for
     * character. MEASURED BEFORE IT WAS WRITTEN, on the stack that predates the change: `C:/msys64/tmp/p6_r141_out.txt`
     * answers 200 and a written row for the same request (`id 67401239-b298-4cc8-9e4f-ebdb47d77e3f`, its parent
     * `547107a4-...` = the marked folder `deletedchild`).
     */
    @Test
    void createNoteRefusesWithA409WhenTheFolderTheBodyNamesIsDeletedOrMissing() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), any())).thenThrow(new ParentFolderMissingException(
                "This note cannot be written: the folder it would hang under is deleted or missing (folder ID "
                        + MARKED_FOLDER + ")."));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"filed into a hidden folder\",\"parentNotenodeId\":\"" + MARKED_FOLDER
                                + "\"}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value(
                        "This note cannot be written: the folder it would hang under is deleted or missing (folder ID "
                                + MARKED_FOLDER + ")."));

        verify(service).createNote(any(Note.class), any());
    }

    /** THE EDIT HALF OF THE SAME REFUSAL, pinned separately because the editor's Save is the address a browser actually
     *  walks and it is the one that writes a FOLDER as a side effect of saving a note. */
    @Test
    void updateNoteRefusesWithA409WhenTheFolderTheBodyNamesIsDeletedOrMissing() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any())).thenThrow(new ParentFolderMissingException(
                "This note cannot be written: the folder it would hang under is deleted or missing (folder ID "
                        + MARKED_FOLDER + ")."));

        mvcWith(service).perform(patch("/notes/" + editPathId()).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"saved into a hidden folder\",\"parentNotenodeId\":\"" + MARKED_FOLDER
                                + "\",\"revision\":0}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.instance").value("/notes/" + editPathId()))
                .andExpect(jsonPath("$.detail").value(
                        "This note cannot be written: the folder it would hang under is deleted or missing (folder ID "
                                + MARKED_FOLDER + ")."));

        verify(service).updateNote(any(UUID.class), any(Note.class), any());
    }

    /** The response the create path writes: the saved entity, keys alphabetical (Jackson 3, gotcha G21). */
    @Test
    void postNotesAnswersTheSavedNoteWithAlphabeticalKeys() throws Exception {
        Note saved = new Note();
        saved.setId(UUID.fromString("11111111-1111-1111-1111-111111111111"));
        saved.setTitle("Kept");
        saved.setContent("body");
        saved.setActive(Boolean.TRUE);

        mvcWith(serviceSavingWhatItIsGiven(saved)).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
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
        when(service.createNote(any(Note.class), any())).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"t\",\"content\":\"c\",\"createDate\":\"2026-10-17T23:30:00.000Z\"}"))
                .andExpect(status().isOk());

        verify(service).createNote(captured.capture(), any());
        assertEquals(LocalDateTime.parse("2026-10-17T23:30"), captured.getValue().getCreateDate(),
                "the offset is dropped, not converted: the shipped reading on this box");
    }

    /**
     * Pinned, NOT fixed as to the request shape (it belongs to P5.6's verbs): the create body still BINDS id,
     * createDate and active from the client into the entity handed to the service.
     * **Corrected 2026-10-25, because the sentence this row used to carry is now only half the story:** it said those
     * values "go straight to the repository". Binding is not the same as writing. What the service does with a bound
     * identifier is now decided by the data - a row the database has is updated, a body with no identifier is an
     * insert, and a body naming an identifier the database does not have is refused with 400 before anything is
     * written, which the row below pins. The verbs themselves stay P5.6's piece.
     */
    @Test
    void postNotesBindsAClientSuppliedIdAndActiveToday() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), any())).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<Note> captured = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"title\":\"t\",\"content\":\"c\","
                                + "\"active\":false,\"bogus\":1}"))
                .andExpect(status().isOk());

        verify(service).createNote(captured.capture(), any());
        assertEquals(UUID.fromString("11111111-1111-1111-1111-111111111111"), captured.getValue().getId());
        assertEquals(Boolean.FALSE, captured.getValue().getActive());
        // A property the model does not have is ignored rather than rejected - measured, not assumed.
    }

    /**
     * NEW 2026-10-25, the note side of the ruling on a create that names an identifier the database does not have:
     * 400 in this application's one error shape, the refusing site's own sentence in detail, the refused path in
     * instance, and nothing written. Before it the same request reached the framework's own "Row was already updated
     * or deleted by another transaction" failure - unmapped here, so the answer fell through to the shape kept for
     * failures this application does not know about, 500 with timestamp, status, error and path, no title and no
     * detail - which is what the live backend answered for a made-up identifier before any of this code existed.
     * The service is mocked here, so what this row pins is the ANSWER the advice draws for that throw; the decision
     * to throw is pinned in NoteServiceTest, and what the running backend answers is a separate live reading that no
     * mock can claim.
     */
    @Test
    void postNotesRefusesWithA400WhenTheBodyNamesAnIdentifierTheDatabaseDoesNotHave() throws Exception {
        String refusedId = "66666666-2222-3333-4444-555555555555";
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), any())).thenThrow(new UnknownIdentifierException(
                "A create must not name an identifier the database does not have: no note with ID " + refusedId + "."));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"" + refusedId + "\",\"title\":\"named identifier\",\"content\":\"body\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value(
                        "A create must not name an identifier the database does not have: no note with ID " + refusedId
                                + "."));

        verify(service).createNote(any(Note.class), any());
    }

    /**
     * NEW at P5.6 (2026-10-29, docs/P5-PLAN.md item 24, your words "b" and "ii"): THE CREATE NO LONGER OVERWRITES.
     * A body naming an identifier the database already has used to be an update of that row, answered 200, in silence.
     * It is refused now, 409, in this application's one error shape, with the sentence this writing chose under your
     * ruling and the status your word chose.
     *
     * WHAT THIS HARNESS CAN SEE and what it cannot: the service is MOCKED, so the row being there is a stub, not a
     * database reading. The refusal's SHAPE - status, media type, the four properties, the instance naming the path -
     * and the service being asked and then refused on the way out are what is pinned. The real row being found is
     * pinned in NoteServiceTest (`createNoteRefusesABodyThatNamesAnIdentifierTheDatabaseAlreadyHas`), and what the
     * running process answers is a live reading this mock cannot claim - the shipped backend (pid 9244) still serves
     * the classes it loaded at 11:51 today until you give the word to restart.
     */
    @Test
    void postNotesRefusesWithA409WhenTheBodyNamesAnIdentifierTheDatabaseAlreadyHas() throws Exception {
        String takenId = "77777777-2222-3333-4444-555555555555";
        String sentence = "A create must not name an identifier the database already has: a note with ID "
                + takenId + " already exists.";
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), any())).thenThrow(new NoteAlreadyExistsException(sentence));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"" + takenId + "\",\"title\":\"taken identifier\",\"content\":\"body\"}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).createNote(any(Note.class), any());
    }

    /**
     * NEW at P5.6 - THE EDIT ADDRESS, `PATCH /notes/{noteId}`, the half your word "b" split out of the create. Pinned
     * here: the path decides which note, the body is what travels to the service, and the answer is the saved note.
     * The body's own `id` key is NOT what this path edits - the fixture below puts a different identifier in the body
     * than the one in the path, and the path is what the service is asked for. `NoteService.updateNote` writes that
     * choice down; this row is where it is pinned.
     */
    @Test
    void patchNotesEditsTheNoteThePathNamesAndHandsTheBodyToTheService() throws Exception {
        Note edited = new Note();
        edited.setId(editPathId());
        edited.setTitle("Edited title");
        edited.setContent("edited body");
        edited.setParentNotenodeId(editPathId());
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any())).thenReturn(edited);
        ArgumentCaptor<UUID> pathId = ArgumentCaptor.forClass(UUID.class);
        ArgumentCaptor<Note> body = ArgumentCaptor.forClass(Note.class);

        mvcWith(service).perform(patch("/notes/" + editPathId()).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"88888888-2222-3333-4444-555555555555\","
                                + "\"title\":\"Edited title\",\"content\":\"edited body\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(editPathId().toString()))
                .andExpect(jsonPath("$.title").value("Edited title"))
                .andExpect(jsonPath("$.content").value("edited body"));

        verify(service).updateNote(pathId.capture(), body.capture(), any());
        assertEquals(editPathId(), pathId.getValue(), "the note in the path is the note this address edits");
        assertEquals("88888888-2222-3333-4444-555555555555", body.getValue().getId().toString(),
                "the body travels as it arrived; the service is the place that decides not to read it");
    }

    /** THE ABSENCE ANSWER OF THE EDIT PATH, pinned whole: the sentence the move and restore paths write, in the one
     * error shape, with the refused path named as its instance. */
    @Test
    void patchNotesAnswers404WithTheSentenceItWritesWhenNoNoteCarriesThatIdentifier() throws Exception {
        String missing = "99999999-2222-3333-4444-555555555555";
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any())).thenReturn(null);

        mvcWith(service).perform(patch("/notes/" + missing).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"nobody home\",\"content\":\"body\"}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.instance").value("/notes/" + missing))
                .andExpect(jsonPath("$.detail").value("Note with ID " + missing + " not found."));

        verify(service).updateNote(any(UUID.class), any(Note.class), any());
    }

    /** A PATH THAT IS NOT AN IDENTIFIER never reaches the edit: 400, the same sentence the rename path writes. */
    @Test
    void patchNotesRefusesAMalformedIdentifierBeforeAskingTheService() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(patch("/notes/not-a-uuid").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"x\",\"content\":\"body\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"))
                .andExpect(jsonPath("$.instance").value("/notes/not-a-uuid"));

        verify(service, never()).updateNote(any(UUID.class), any(Note.class), any());
    }

    /** THE SAME TITLE RULE ON THE EDIT PATH as on the create: 255 is legal, 256 is refused, in one error shape. */
    @Test
    void patchNotesDrawsTheSameTitleLineAtExactly255Characters() throws Exception {
        NoteService saving = mock(NoteService.class);
        when(saving.updateNote(any(UUID.class), any(Note.class), any()))
                .thenAnswer(invocation -> invocation.getArgument(1));
        ArgumentCaptor<Note> body = ArgumentCaptor.forClass(Note.class);
        String title255 = "x".repeat(255);

        mvcWith(saving).perform(patch("/notes/" + editPathId()).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"" + title255 + "\",\"content\":\"body\"}"))
                .andExpect(status().isOk());

        verify(saving).updateNote(any(UUID.class), body.capture(), any());
        assertEquals(255, body.getValue().getTitle().length());

        NoteService refusing = mock(NoteService.class);
        mvcWith(refusing).perform(patch("/notes/" + editPathId()).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"" + title255 + "x\",\"content\":\"body\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("title: size must be between 0 and 255"));

        verify(refusing, never()).updateNote(any(UUID.class), any(Note.class), any());
    }

    private static UUID editPathId() {
        return UUID.fromString("11111111-1111-1111-1111-111111111111");
    }

    /**
     * RE-POINTED at P5.9 commit C2, name included (was renameNoteWithANonUuidIdAnswersFourHundredWithTheStringBody,
     * which pinned 400 with the plain String body "Invalid UUID format: not-a-uuid"). THE CODE NOW THROWS this refusal
     * and the advice answers it: 400, application/problem+json, detail carrying the SAME sentence the controller used to
     * write by hand, instance naming the refused path, title the framework's own reason phrase, and no type property.
     * The sentence is unchanged - C2 folds SHAPE and rewrites nothing (ruling A,
     * logs/p5_f614_answer_item1_A_verbatim.txt).
     */
    @Test
    void renameNoteWithANonUuidIdAnswersFourHundredWithTheProblemDetailDetail() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(patch("/notes/not-a-uuid/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"newTitle\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notes/not-a-uuid/rename"))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"))
                .andExpect(jsonPath("$.type").doesNotExist());

        // P5.7: the rename's service call gained the counter the body names, so the "never reached" pin gained a third
        // argument. Refused here for a bad path, the service is called with NOTHING, claim included.
        verify(service, never()).renameNoteTitle(any(UUID.class), anyString(), anyLong(), any());
    }

    /**
     * RE-POINTED at P5.8 commit 4 (was renameNoteWritesABlankTitleThroughToday, pinned 200 and "" written through):
     * a blank newTitle is refused and the service is NOT called at all.
     */
    @Test
    void renameNoteRefusesABlankNewTitle() throws Exception {
        UUID noteId = UUID.fromString("22222222-2222-2222-2222-222222222222");
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(patch("/notes/" + noteId + "/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"newTitle\":\"\"}"))
                // RE-POINTED at P5.9 commit C1: the instance names the path that was refused, the detail names the field.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId + "/rename"))
                .andExpect(jsonPath("$.detail").value("newTitle: must not be blank"));

        verify(service, never()).renameNoteTitle(any(UUID.class), anyString(), anyLong(), any());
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

        mvcWith(service).perform(patch("/notes/not-a-uuid/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"newTitle\":\"\"}"))
                // RE-POINTED at P5.9 commit C1: validation still runs BEFORE the handler, so this is STILL not the
                // "Invalid UUID format: not-a-uuid" text/plain body - but it is now a ProblemDetail instead of nothing.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notes/not-a-uuid/rename"))
                .andExpect(jsonPath("$.detail").value("newTitle: must not be blank"));

        verify(service, never()).renameNoteTitle(any(UUID.class), anyString(), anyLong(), any());
    }

    /**
     * RE-POINTED at P5.9 commit C2, name included (was renameNoteOnAnUnknownIdAnswersNotFoundWithTheStringBody, which
     * pinned 404 with a plain String body, "not a ProblemDetail"). That phrase is now the other way round: this 404 IS
     * a ProblemDetail, thrown by the controller and answered by the advice, and the sentence in detail is the one this
     * path has always written. WHAT THIS PIN DOES NOT DECIDE: whether a null from the service means "no such row" -
     * that is C4's swallowed-false question, and this commit changes SHAPE only.
     */
    @Test
    void renameNoteOnAnUnknownIdAnswersNotFoundWithTheProblemDetailDetail() throws Exception {
        UUID noteId = UUID.fromString("33333333-3333-3333-3333-333333333333");
        NoteService service = mock(NoteService.class);
        // P5.7: the rename's claim travels in the body this address already had (`RenameRequest`), and the pin is now on
        // the exact call the controller makes with it - the counter the body named, handed straight to the service.
        when(service.renameNoteTitle(noteId, "kept", 4L, CALLER)).thenReturn(null);

        mvcWith(service).perform(patch("/notes/" + noteId + "/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"newTitle\":\"kept\",\"revision\":4}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId + "/rename"))
                .andExpect(jsonPath("$.detail").value("Note with ID " + noteId + " not found or could not be updated."));
    }

    /**
     * RE-POINTED at P5.9 commit C4, name included (was deleteNoteAnswersBothBranchesWithAStringBody, which pinned TWO
     * String bodies, one per branch). The 200 half is UNTOUCHED and stays a String body: "... deleted successfully." is a
     * SUCCESS body and this rung folds REFUSALS only (the same rule C2 stated for this path). The 404 half moves: it is
     * thrown now and answered by the advice as the one ProblemDetail, carrying the sentence this path has always written.
     *
     * WHY THAT 404 IS STILL HONEST AND WHY IT MOVED ANYWAY: with C4's service behind it, a false from
     * NoteService.deleteNoteById now means exactly one thing - the row is absent - so the sentence matches the fact. The
     * shape moved because ruling A (logs/p5_f614_answer_item1_A_verbatim.txt) rules ONE shape for every error on every
     * moved path, and this path is moved by this commit.
     */
    @Test
    void deleteNoteAnswersASuccessStringBodyAndAnHonestNotFoundAsTheProblemDetail() throws Exception {
        UUID known = UUID.fromString("44444444-4444-4444-4444-444444444444");
        UUID unknown = UUID.fromString("55555555-5555-5555-5555-555555555555");
        NoteService service = mock(NoteService.class);
        // P5.7 (your answer "all of them"): this address used to have no body at all. It has one now, and what it
        // carries is the counter the caller read this row at - which is what a guard needs to compare against.
        when(service.deleteNoteById(known, 0L, CALLER)).thenReturn(true);
        when(service.deleteNoteById(unknown, 0L, CALLER)).thenReturn(false);

        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + known).principal(caller(CALLER)).contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isOk())
                .andExpect(content().string("Note with ID " + known + " deleted successfully."));

        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + unknown).principal(caller(CALLER)).contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.instance").value("/notes/" + unknown))
                .andExpect(jsonPath("$.detail").value("Note with ID " + unknown + " not found."));
    }

    /**
     * NEW at P5.9 commit C4 - THE POINT OF THE COMMIT, pinned. The shipped behaviour was: the service caught the failure,
     * returned false, and the client was told 404 "Note with ID ... not found." about a row the database has. The mock below
     * is the failure itself (the same shape as the service test's pin: a storage layer saying no), and the answer this
     * commit owes is 500 with the service's own sentence in detail - NOT a 404.
     *
     * WHAT IS MOCKED AND WHAT IS LIVE (the P5.12 lesson, applied): everything here is the harness. No database is
     * involved, no process is restarted, and the shipped backend 3736 still serves the classes it loaded at 14:17:31, so
     * nothing in this pin is a live measurement.
     */
    @Test
    void deleteNoteWhereTheStorageRefusedAnswersInternalServerErrorAndNotNotFound() throws Exception {
        UUID noteId = UUID.fromString("66666666-6666-6666-6666-666666666666");
        NoteService service = mock(NoteService.class);
        when(service.deleteNoteById(noteId, 0L, CALLER))
                .thenThrow(new StorageFailureException("An error occurred while deleting note with ID " + noteId, null));

        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.title").value("Internal Server Error"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value("An error occurred while deleting note with ID " + noteId));
    }

    /**
     * NEW at P5.7 - THE REFUSAL ROW 5 OF SECTION 6 WAS WRITTEN FOR, pinned at its web half. Two windows, one note, and
     * the second window's write arrives carrying a counter that is no longer the row's. The service refuses it and the
     * advice answers it in the ONE `application/problem+json` shape every other failure of this application uses: 409,
     * this piece's own sentence in `detail`, the refused path in `instance`, the framework's own phrase in `title`.
     * Pinned on the delete because that is one of the addresses that used to have no body at all - the counter now
     * travels in a `RevisionRequest`, so the hand-off and the refusal are pinned in the same row.
     *
     * WHAT A MOCK CANNOT CARRY, said out loud: nothing here proves that `WHERE ... AND revision = :expected` refuses a
     * racing write in Postgres. No mocked repository can. That half is a live reading.
     */
    @Test
    void deleteNoteRefusedAsStaleAnswers409WithThisPieceOwnSentenceInTheProblemDetail() throws Exception {
        UUID noteId = UUID.fromString("66666666-7777-7777-7777-777777777777");
        String sentence = "This note has been changed by someone else since it was last seen: the delete was refused.";
        NoteService service = mock(NoteService.class);
        when(service.deleteNoteById(noteId, 3L, CALLER)).thenThrow(new StaleRevisionException(sentence));

        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json").content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).deleteNoteById(noteId, 3L, CALLER);
    }

    /** THE OTHER REFUSAL OF THE SAME PIECE at the same address, and the other status: a caller that sends no body gets
     * this application's own sentence about the counter it did not name, not a framework complaint about a body. */
    @Test
    void deleteNoteThatNamesNoCounterAnswersFourHundredWithThisApplicationsOwnSentence() throws Exception {
        UUID noteId = UUID.fromString("66666666-8888-8888-8888-888888888888");
        String sentence = "A note delete must name the revision it writes from: this request carries none.";
        NoteService service = mock(NoteService.class);
        when(service.deleteNoteById(noteId, null, CALLER)).thenThrow(new MissingRevisionException(sentence));

        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + noteId).principal(caller(CALLER)))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).deleteNoteById(noteId, null, CALLER);
    }

    /**
     * P5.7, THE HAND-OFF ON THE EDIT ADDRESS, pinned with a captor because the claim does not travel as its own
     * parameter there: `NoteController#toNoteEntity` copies `revision` onto the row the body makes, exactly like every
     * other key of that body, and `NoteService#updateNote` reads the claim off it. A body that names 5 must reach the
     * service naming 5 - if it were dropped on the way, every edit would answer 400 and nothing would say why.
     */
    @Test
    void patchNoteHandsTheRevisionTheBodyNamedToTheRowItGivesTheService() throws Exception {
        UUID noteId = UUID.fromString("77777777-9999-9999-9999-999999999999");
        Note edited = new Note();
        edited.setId(noteId);
        edited.setTitle("Saved");
        edited.setContent("body");
        edited.setActive(Boolean.TRUE);
        edited.setRevision(6L);
        NoteService service = mock(NoteService.class);
        when(service.updateNote(eq(noteId), any(Note.class), any())).thenReturn(edited);

        mvcWith(service).perform(patch("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"Saved\",\"content\":\"body\",\"revision\":5}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(noteId.toString()))
                .andExpect(jsonPath("$.revision").value(6));

        ArgumentCaptor<Note> handed = ArgumentCaptor.forClass(Note.class);
        verify(service).updateNote(eq(noteId), handed.capture(), any());
        assertEquals(Long.valueOf(5L), handed.getValue().getRevision());
    }

    /**
     * NEW 2026-10-25, RE-POINTED 2026-10-27 (ask 8 answer (c1)): the 200 of the restore address
     * `PATCH /notes/{id}/restore` is now ONLY the case this call actually wrote - 200 with the note, its active flag
     * back to true, in the same JSON shape this controller writes for every other successful note body. The half that
     * used to share this answer (a note that was already active) is answered 204 and pinned in the row below it. The
     * service is mocked, so these rows pin the ANSWER the path gives; whether a row is restored at all, and which
     * outcome a call is, is decided in NoteServiceTest, and what the running backend answers is a separate live
     * reading that no mock can claim.
     */
    @Test
    void restoreNoteAnswersTheRestoredNoteWithTheActiveFlagBackToTrue() throws Exception {
        UUID noteId = UUID.fromString("77777777-7777-7777-7777-777777777777");
        Note restored = new Note();
        restored.setId(noteId);
        restored.setTitle("Kept");
        restored.setContent("body");
        restored.setParentNotenodeId(UUID.fromString("88888888-8888-8888-8888-888888888888"));
        restored.setActive(Boolean.TRUE);
        NoteService service = mock(NoteService.class);
        // P5.7: the restore is a write, so it names the state it writes from, and this address gained an optional body
        // for it. The pin is on the exact call the controller makes with that claim.
        when(service.restoreNoteById(noteId, 0L, CALLER)).thenReturn(RestoreOutcome.restored(restored));

        mvcWith(service).perform(patch("/notes/" + noteId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(noteId.toString()))
                .andExpect(jsonPath("$.title").value("Kept"))
                .andExpect(jsonPath("$.active").value(true));

        verify(service).restoreNoteById(noteId, 0L, CALLER);
    }

    /**
     * ASK 8 ANSWER (c1), 2026-10-27, Finding 3 closed by re-shaping the answer: a restore of a note that was already
     * active answers 204 with NO body at all. It used to answer 200 with the whole row, which made "this call changed
     * something" and "this call wrote nothing" the SAME answer - and `active = true` is the value both cases carry, so
     * no reader of the body could tell them apart. Nothing is written behind a 204: no save, no trigger, no history
     * row, and the service half is pinned in `NoteServiceTest.restoreNoteByIdReportsAlreadyActiveWhenTheNoteIsAlreadyActive`.
     */
    @Test
    void restoreNoteOfANoteThatIsAlreadyActiveAnswers204WithNoBody() throws Exception {
        UUID liveId = UUID.fromString("aaaaaa01-0000-0000-0000-000000000001");
        Note live = new Note();
        live.setId(liveId);
        live.setTitle("Already live");
        live.setContent("body");
        live.setParentNotenodeId(UUID.fromString("88888888-8888-8888-8888-888888888888"));
        live.setActive(Boolean.TRUE);

        NoteService service = mock(NoteService.class);
        when(service.restoreNoteById(liveId, 0L, CALLER)).thenReturn(RestoreOutcome.alreadyActive(live));

        mvcWith(service).perform(patch("/notes/" + liveId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        // P5.7: reaching the 204 "already active, nothing written" now REQUIRES a named counter - the claim is judged
        // before the already-active answer, so a caller holding an old view of the row is refused instead of told 204.
        // The 204 itself, and the fact that it writes nothing, are untouched.
        verify(service).restoreNoteById(liveId, 0L, CALLER);
    }

    /**
     * A ROW THAT IS NOT THERE is answered this path's own honest 404 - the same sentence the delete path writes for
     * absence, in the one error shape. Restore does not create: a row that is physically absent cannot be brought back
     * here, and it is not pretended otherwise.
     */
    @Test
    void restoreNoteAnswersAnHonestNotFoundWhenNoRowIsThere() throws Exception {
        UUID unknown = UUID.fromString("99999999-9999-9999-9999-999999999999");
        NoteService service = mock(NoteService.class);
        when(service.restoreNoteById(unknown, 0L, CALLER)).thenReturn(null);

        mvcWith(service).perform(patch("/notes/" + unknown + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.instance").value("/notes/" + unknown + "/restore"))
                .andExpect(jsonPath("$.detail").value("Note with ID " + unknown + " not found."));
    }

    /**
     * THE TOP-DOWN RULE, pinned as an answer: while the folder the note hung under is absent or still marked inactive,
     * the restore is refused with 409 and the service's own sentence in detail, naming the folder that blocks it.
     * Nothing is written and the note stays hidden. RE-POINTED 2026-10-28 (ask 21, your word "reword it"): the
     * sentence names the blocker and no longer orders a restore no caller of this application could carry out.
     */
    @Test
    void restoreNoteRefusesWith409WhileTheFolderItHungUnderIsStillHidden() throws Exception {
        UUID noteId = UUID.fromString("aaaaaaaa-1111-1111-1111-111111111111");
        UUID parentId = UUID.fromString("bbbbbbbb-2222-2222-2222-222222222222");
        String sentence = "This note cannot be restored: the folder it hung under is deleted or missing (folder ID "
                + parentId + ")."; // ask 21 (2026-10-28), and before it ask 7 (b) 2026-10-27: it used to say "is gone"
        NoteService service = mock(NoteService.class);
        when(service.restoreNoteById(noteId, 0L, CALLER)).thenThrow(new ParentFolderMissingException(sentence));

        mvcWith(service).perform(patch("/notes/" + noteId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId + "/restore"))
                .andExpect(jsonPath("$.detail").value(sentence));
    }

    /** A PATH THAT IS NOT AN IDENTIFIER answers 400 with the sentence this application uses everywhere, and the
     * service is never reached. */
    @Test
    void restoreNoteWithANonUuidIdAnswersFourHundredAndNeverReachesTheService() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(patch("/notes/not-a-uuid/restore").principal(caller(CALLER)))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.instance").value("/notes/not-a-uuid/restore"))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"));

        verify(service, never()).restoreNoteById(any(UUID.class), anyLong(), any());
    }

    /**
     * NEW at P5.9 commit C1 - THE WHOLE BODY, PINNED BYTE FOR BYTE, because "the reason is in the body" is a claim this
     * writing must be able to show. The string below is NOT written by hand: it is the body a scratch probe printed against
     * the REAL NoteController with this advice installed through setControllerAdvice
     * (logs/p5_f647_scratch_probe_after_override.txt, the SCRATCH blank-title line; the probe file was then DELETED and its
     * .class removed, the P5.8 / P5.12 technique). Before C1 the same request answered 400 with no content type and 0 bytes
     * and the reason never left the server log.
     *
     * WHAT THE SHAPE IS, measured: no {@code type} field is written at all (the framework leaves it at "about:blank" and
     * ProblemDetail does not serialise that), {@code instance} is the refused path, {@code title} is the framework's own
     * "Bad Request" - NOT invented here, because no ruling was given about it - and {@code errors} is the RFC-9457 open
     * content property carrying field / rejected / reason in the order the fields were refused.
     */
    @Test
    void postNotesRefusingABlankTitleAnswersTheWholeProblemDetailBodyMeasuredInC1() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"\",\"content\":\"body\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(content().string("{\"detail\":\"title: must not be blank\",\"instance\":\"/notes\",\"status\":400,"
                        + "\"title\":\"Bad Request\",\"errors\":[{\"field\":\"title\",\"rejected\":\"\","
                        + "\"reason\":\"must not be blank\"}]}"));

        verify(service, never()).createNote(any(Note.class), any());
    }

    /**
     * NEW at P5.9 commit C1 - THE CONTRAST THAT KEEPS THIS COMMIT HONEST about its own scope: an UNREADABLE body is not a
     * validation failure, and it answers the framework's own sentence with NO errors property (measured in the same scratch
     * run: {"detail":"Failed to read request","instance":"/notes","status":400,"title":"Bad Request"}). Named so nobody reads
     * {@code errors} as a guarantee that every 400 lists fields.
     */
    @Test
    void postNotesWithAnUnreadableBodyAnswersAProblemDetailWithoutTheErrorsProperty() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json").content("{\"title\":"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("Failed to read request"))
                .andExpect(jsonPath("$.instance").value("/notes"))
                .andExpect(jsonPath("$.errors").doesNotExist());

        verify(service, never()).createNote(any(Note.class), any());
    }

    /*
     * ==========================================================================================
     * NEW 2026-10-26 (docs/P5-PLAN.md item 21, rulings (c)1 and (d)1, both the user's own word): THE TRASH LIST OF
     * NOTES, `GET /notes/inactive`.
     *
     * WHAT THESE ROWS PIN and what they cannot, said before any of them is read. The service is MOCKED, exactly as in
     * every row above, so these are pins about the ANSWER OF THE PATH - that the route exists, that it answers a list
     * of whole note rows, that an empty trash is an empty list and not a failure, and that no verb that changes data is
     * answered here. WHICH ROWS a trash is - since 2026-10-27, only a note the marking delete marked itself; the row a
     * still-active note under a marked folder used to get here was dropped on ask 5 answer (b) - is decided by one
     * query in NoteRepository and no SQL runs in this harness. That half is proven against the running application and
     * the live database (logs/p25_record_20261027.md sec 13.1 item 8 and the read-only count of 2026-10-27); nothing
     * here claims it.
     * ==========================================================================================
     */

    private static Note trashNote(UUID id, String title, Boolean active, UUID parentId) {
        Note note = new Note();
        note.setId(id);
        note.setTitle(title);
        note.setContent("body");
        note.setParentNotenodeId(parentId);
        note.setActive(active);
        note.setCreateDate(LocalDateTime.of(2026, 10, 26, 12, 0, 0));
        return note;
    }

    /**
     * THE TRASH ANSWERS ROWS THE DELETE MARKED, each carrying its own `active` flag. Since 2026-10-27 (ask 5 answer
     * (b)) a row whose own flag is TRUE is no longer answered by this path at all, so what is pinned here is the shape
     * the path promises: whole note rows, newest first, id / title / parentNotenodeId / active each a key of the body,
     * and no invented field. RE-POINTED AT P5.10 (2026-10-29): those rows are now one PAGE of rows, so the keys above
     * sit under `content` and the totals beside them are pinned too. The harness mocks the service, so the flag of a REAL
     * answer is proven against the running stack, not here.
     */
    @Test
    void getNotesInactiveAnswersTheRowsTheDeleteMarkedAndCarriesTheirOwnFlag() throws Exception {
        UUID firstMarkedId = UUID.fromString("dd000001-0000-0000-0000-000000000001");
        UUID secondMarkedId = UUID.fromString("dd000002-0000-0000-0000-000000000002");
        UUID folderId = UUID.fromString("dd000003-0000-0000-0000-000000000003");

        NoteService service = mock(NoteService.class);
        when(service.getTrashNotes(any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(
                trashNote(firstMarkedId, "A note the delete marked", Boolean.FALSE, folderId),
                trashNote(secondMarkedId, "Another note the delete marked", Boolean.FALSE, folderId)),
                org.springframework.data.domain.PageRequest.of(0, 50), 2));

        mvcWith(service).perform(get("/notes/inactive").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.content[0].id").value(firstMarkedId.toString()))
                .andExpect(jsonPath("$.content[0].title").value("A note the delete marked"))
                .andExpect(jsonPath("$.content[0].parentNotenodeId").value(folderId.toString()))
                .andExpect(jsonPath("$.content[0].active").value(false))
                .andExpect(jsonPath("$.content[1].id").value(secondMarkedId.toString()))
                .andExpect(jsonPath("$.content[1].active").value(false))
                .andExpect(jsonPath("$.content[1].parentNotenodeId").value(folderId.toString()))
                .andExpect(jsonPath("$.totalElements").value(2));

        verify(service).getTrashNotes(any(), eq(CALLER));
    }

    /** NOTHING IN THE TRASH IS AN ANSWER, NOT A FAILURE: 200 with an empty page. This is the answer a database with no
     *  marked note gives - the harness mocks the service, so it pins the ANSWER OF THE PATH, not the live data. Measured
     *  read-only on the live database 2026-10-27: 11 notes, 1 marked, so the live answer of the day was a one-row list;
     *  since P5.10 the same data answers a one-row PAGE (that half is this piece's live reading, not this test's). */
    @Test
    void getNotesInactiveAnswersAnEmptyPageWhenNothingIsMarked() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getTrashNotes(any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(),
                org.springframework.data.domain.PageRequest.of(0, 50), 0));

        mvcWith(service).perform(get("/notes/inactive").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));

        verify(service).getTrashNotes(any(), eq(CALLER));
    }

    /** THE TRASH ADDRESS IS A READ. It writes nothing and marks nothing: the restore is a different address, and a verb
     * that changes data on this path is not a route this controller answers. */
    @Test
    void getNotesInactiveAnswersNoVerbThatChangesData() throws Exception {
        NoteService service = mock(NoteService.class);

        mvcWith(service).perform(post("/notes/inactive").principal(caller(CALLER)))
                .andExpect(status().isMethodNotAllowed());

        verify(service, never()).getTrashNotes(any(), any());
    }

    /*
     * P5.5 (2026-10-29, docs/P5-PLAN.md section 6 row 2): the shape of GET /notes/search. The harness mocks the
     * service, so what these three carry is what this layer writes and what it passes on. They are NOT the proof that
     * Postgres stopped reading the typed text as its own query language - no SQL runs here, and the old 500 came from
     * the database. That half is proven against the running database and, once the running backend carries this code,
     * against the live address.
     */

    /** The answer keeps the six keys it has answered since before P1 and adds one: the snippet. Since P5.10 (2026-10-29)
     *  they sit under `content`, because a search answer is a page of hits. */
    @Test
    void searchNotesAnswersTheNoteKeysItAlwaysAnsweredPlusTheSnippet() throws Exception {
        UUID noteId = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
        UUID folderId = UUID.fromString("cccccccc-cccc-cccc-cccc-cccccccccccc");
        // P5.7 (your answer "the search shape carries the counter"): eight members now, `revision` before `snippet`, so
        // a hit read out of the search box can be opened AND saved - a hit that could not name its row's counter would
        // be a note this application refuses to edit.
        NoteSearchResult row = new NoteSearchResult(
                noteId, "Quick Tutorial", "# NoteNode Tutorial", folderId,
                java.time.LocalDateTime.of(2026, 10, 28, 22, 44, 24), Boolean.TRUE, 3L,
                "<b>Quick</b> <b>Tutorial</b> # NoteNode <b>Tutorial</b>");
        NoteService service = mock(NoteService.class);
        when(service.searchNotes(eq("tutorial"), any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(row),
                        org.springframework.data.domain.PageRequest.of(0, 50), 1));

        mvcWith(service).perform(get("/notes/search").principal(caller(CALLER)).param("query", "tutorial"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.content[0].id").value(noteId.toString()))
                .andExpect(jsonPath("$.content[0].title").value("Quick Tutorial"))
                .andExpect(jsonPath("$.content[0].content").value("# NoteNode Tutorial"))
                .andExpect(jsonPath("$.content[0].parentNotenodeId").value(folderId.toString()))
                .andExpect(jsonPath("$.content[0].active").value(true))
                .andExpect(jsonPath("$.content[0].createDate").exists())
                .andExpect(jsonPath("$.content[0].revision").value(3))
                .andExpect(jsonPath("$.content[0].snippet").value("<b>Quick</b> <b>Tutorial</b> # NoteNode <b>Tutorial</b>"))
                .andExpect(jsonPath("$.totalElements").value(1));

        verify(service).searchNotes(eq("tutorial"), any(), eq(CALLER));
    }

    /**
     * The five strings the P5.5 gate names, plus a plain two-word phrase, each reaching the service exactly as typed.
     * Each answer is 200 with an empty page of hits, which is what a search with no match in it is. What this test rules
     * out is this layer rewriting, splitting or refusing any of them - and it says so out loud, because the failure it is
     * about was never this layer's.
     */
    @Test
    void searchNotesPassesTheTypedTextToStraightToTheService() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.searchNotes(anyString(), any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.of(), org.springframework.data.domain.PageRequest.of(0, 50), 0));

        for (String typed : List.of("&", "!", "(", "a AND b", "quick tutorial")) {
            mvcWith(service).perform(get("/notes/search").principal(caller(CALLER)).param("query", typed))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content.length()").value(0))
                    .andExpect(jsonPath("$.totalElements").value(0));
        }

        verify(service).searchNotes(eq("&"), any(), eq(CALLER));
        verify(service).searchNotes(eq("!"), any(), eq(CALLER));
        verify(service).searchNotes(eq("("), any(), eq(CALLER));
        verify(service).searchNotes(eq("a AND b"), any(), eq(CALLER));
        verify(service).searchNotes(eq("quick tutorial"), any(), eq(CALLER));
    }

    /** A search with nothing in it is a search with no word in it: 200 with an empty page of hits, not a failure. */
    @Test
    void searchNotesAnswersAnEmptyPageForAnEmptyQuery() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.searchNotes(eq(""), any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.of(), org.springframework.data.domain.PageRequest.of(0, 50), 0));

        mvcWith(service).perform(get("/notes/search").principal(caller(CALLER)).param("query", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));

        verify(service).searchNotes(eq(""), any(), eq(CALLER));
    }

    /*
     * ==========================================================================================
     * P5.4 follow-up (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer 2 - THE LOGIN NAME, your answer 4 -
     * EVERY WRITE CASE): EVERY NOTE WRITE ADDRESS READS ITS CALLER OUT OF THE CREDENTIALS AND HANDS IT DOWN.
     *
     * WHAT THESE SEVEN ROWS PIN at the MVC layer, and what they cannot (the same three limits every other row of this
     * file states): the service is MOCKED, so no row, no counter, no trigger and no column is proven here. What is
     * pinned is that the name handed to the service is the name the CREDENTIALS carry and never a value the body could
     * supply; that a credential naming nobody reaches the service as null; and that the 401 `CallerLogin.requireName`
     * raises for that null is answered in this application's one error shape with CallerLogin's own sentence - built by
     * the stub CALLING `CallerLogin`, not by a copy of its wording typed into this file. The refusal itself, and the
     * order it runs in inside the service, are pinned in `NoteServiceTest`; what the running backend answers is a live
     * reading no mock can claim.
     *
     * WHY EACH 401 ROW ALSO NAMES NO COUNTER: the six addresses below are all guarded writes, and a body that names no
     * counter would be refused 400 "must name the revision it writes from" one step later. Reading 401 with the WHO
     * sentence instead is the pin that the who is judged FIRST - the order the ruling names and `CallerLogin`'s position
     * as the first line of every write method carries.
     * ==========================================================================================
     */

    @Test
    void everyNoteWriteAddressHandsDownTheNameItReadOffTheCallersOwnCredentials() throws Exception {
        UUID noteId = UUID.fromString("f0000001-0000-0000-0000-000000000001");
        UUID folderId = UUID.fromString("f0000002-0000-0000-0000-000000000002");
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), any())).thenReturn(new Note());
        when(service.updateNote(any(UUID.class), any(Note.class), any())).thenReturn(new Note());
        when(service.renameNoteTitle(any(UUID.class), anyString(), any(), any())).thenReturn(new Note());
        when(service.deleteNoteById(any(UUID.class), any(), any())).thenReturn(true);
        when(service.restoreNoteById(any(UUID.class), any(), any())).thenReturn(RestoreOutcome.restored(new Note()));
        when(service.moveNote(any(UUID.class), any(UUID.class), any(), any())).thenReturn(MoveOutcome.moved(new Note()));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"t\",\"content\":\"c\",\"revision\":5}"))
                .andExpect(status().isOk());
        mvcWith(service).perform(patch("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"t\",\"content\":\"c\",\"revision\":5}"))
                .andExpect(status().isOk());
        mvcWith(service).perform(patch("/notes/" + noteId + "/rename").principal(caller(CALLER))
                        .contentType("application/json").content("{\"newTitle\":\"t\",\"revision\":5}"))
                .andExpect(status().isOk());
        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"revision\":5}"))
                .andExpect(status().isOk());
        mvcWith(service).perform(patch("/notes/" + noteId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":5}"))
                .andExpect(status().isOk());
        mvcWith(service).perform(patch("/notes/" + noteId + "/move/" + folderId).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":5}"))
                .andExpect(status().isOk());

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        verify(service).createNote(any(Note.class), who.capture());
        verify(service).updateNote(any(UUID.class), any(Note.class), who.capture());
        verify(service).renameNoteTitle(any(UUID.class), anyString(), any(), who.capture());
        verify(service).deleteNoteById(any(UUID.class), any(), who.capture());
        verify(service).restoreNoteById(any(UUID.class), any(), who.capture());
        verify(service).moveNote(any(UUID.class), any(UUID.class), any(), who.capture());
        assertEquals(List.of(CALLER, CALLER, CALLER, CALLER, CALLER, CALLER), who.getAllValues(),
                "all six note write addresses hand down the name their credentials carry, read in the one place "
                        + "(`CallerLogin`) that reads it");
    }

    @Test
    void postNotesWithCredentialsThatNameNoUserAnswer401WithCallerLoginsOwnSentence() throws Exception {
        NoteService service = mock(NoteService.class);
        // The refusal is BUILT by the one place that builds it, exactly as the missing-counter rows above let
        // `RevisionGuard` write its own sentence: no copy of the wording is typed into this file.
        when(service.createNote(any(Note.class), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(1), "note", "create"));

        mvcWith(service).perform(post(CREATE_URI).principal(noNameAtAll()).contentType("application/json")
                        .content("{\"title\":\"nameless\",\"content\":\"body\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("Unauthorized"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value("A note create records who made it: the credentials this request "
                        + "arrived with name no user."));

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        verify(service).createNote(any(Note.class), who.capture());
        assertNull(who.getValue(), "the controller hands down what the credentials say, and these say nothing");
    }

    @Test
    void patchNoteWithCredentialsThatNameNoUserIsRefused401BeforeItsMissingCounterIsRefused400() throws Exception {
        UUID noteId = UUID.fromString("f0000003-0000-0000-0000-000000000003");
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(2), "note", "save"));

        // The body names no counter either: 401 with the WHO sentence, and not 400 "A note save must name the revision
        // it writes from", is what pins the order.
        mvcWith(service).perform(patch("/notes/" + noteId).principal(noNameAtAll()).contentType("application/json")
                        .content("{\"title\":\"t\",\"content\":\"c\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value("A note save records who made it: the credentials this request "
                        + "arrived with name no user."));

        verify(service).updateNote(any(UUID.class), any(Note.class), isNull());
    }

    @Test
    void renameNoteWithCredentialsThatNameNoUserIsRefused401BeforeItsMissingCounterIsRefused400() throws Exception {
        UUID noteId = UUID.fromString("f0000004-0000-0000-0000-000000000004");
        NoteService service = mock(NoteService.class);
        when(service.renameNoteTitle(any(UUID.class), anyString(), any(), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(3), "note", "rename"));

        mvcWith(service).perform(patch("/notes/" + noteId + "/rename").principal(noNameAtAll())
                        .contentType("application/json").content("{\"newTitle\":\"t\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId + "/rename"))
                .andExpect(jsonPath("$.detail").value("A note rename records who made it: the credentials this request "
                        + "arrived with name no user."));

        verify(service).renameNoteTitle(any(UUID.class), anyString(), any(), isNull());
    }

    @Test
    void deleteNoteWithCredentialsThatNameNoUserIsRefused401BeforeItsMissingCounterIsRefused400() throws Exception {
        UUID noteId = UUID.fromString("f0000005-0000-0000-0000-000000000005");
        NoteService service = mock(NoteService.class);
        when(service.deleteNoteById(any(UUID.class), any(), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(2), "note", "delete"));

        mvcWith(service).perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .delete("/notes/" + noteId).principal(noNameAtAll()).contentType("application/json")
                        .content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value("A note delete records who made it: the credentials this request "
                        + "arrived with name no user."));

        verify(service).deleteNoteById(any(UUID.class), any(), isNull());
    }

    @Test
    void restoreNoteWithCredentialsThatNameNoUserIsRefused401BeforeItsMissingCounterIsRefused400() throws Exception {
        UUID noteId = UUID.fromString("f0000006-0000-0000-0000-000000000006");
        NoteService service = mock(NoteService.class);
        when(service.restoreNoteById(any(UUID.class), any(), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(2), "note", "restore"));

        mvcWith(service).perform(patch("/notes/" + noteId + "/restore").principal(noNameAtAll())
                        .contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId + "/restore"))
                .andExpect(jsonPath("$.detail").value("A note restore records who made it: the credentials this request "
                        + "arrived with name no user."));

        verify(service).restoreNoteById(any(UUID.class), any(), isNull());
    }

    @Test
    void moveNoteWithCredentialsThatNameNoUserIsRefused401BeforeItsMissingCounterIsRefused400() throws Exception {
        UUID noteId = UUID.fromString("f0000007-0000-0000-0000-000000000007");
        UUID folderId = UUID.fromString("f0000008-0000-0000-0000-000000000008");
        NoteService service = mock(NoteService.class);
        when(service.moveNote(any(UUID.class), any(UUID.class), any(), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(3), "note", "move"));

        mvcWith(service).perform(patch("/notes/" + noteId + "/move/" + folderId).principal(noNameAtAll())
                        .contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId + "/move/" + folderId))
                .andExpect(jsonPath("$.detail").value("A note move records who made it: the credentials this request "
                        + "arrived with name no user."));

        verify(service).moveNote(any(UUID.class), any(UUID.class), any(), isNull());
    }

    /**
     * THE NOTHING-WRITTEN ANSWER ON THE NOTE MOVE (your word of 2026-10-31, "Yes same job": item 26's answer (b), which
     * this application first gave to the folder move on 2026-10-30 at `NoteNodeMoveController`). The service answered
     * `alreadyUnderParent`, so this address answers 204 with NO body - nothing saved, no counter moved, nobody stamped,
     * no history row - and the absence of a body is what keeps the browser from adopting a counter this call never wrote.
     * The claim is judged first on this path as it is on the other three, which is why a stale window is refused 409
     * (`moveNoteWithAStaleCounterAnswers409…`, above) rather than answered 204 here.
     */
    @Test
    void moveNoteToTheFolderItAlreadyHangsUnderAnswers204WithNoBodyAndNothingToAdopt() throws Exception {
        UUID noteId = UUID.fromString("f0000009-0000-0000-0000-000000000009");
        UUID folderId = UUID.fromString("f0000010-0000-0000-0000-000000000010");
        NoteService service = mock(NoteService.class);
        Note asItStands = new Note();
        asItStands.setId(noteId);
        asItStands.setParentNotenodeId(folderId);
        asItStands.setRevision(3L);
        when(service.moveNote(noteId, folderId, 3L, CALLER)).thenReturn(MoveOutcome.alreadyUnderParent(asItStands));

        mvcWith(service).perform(patch("/notes/" + noteId + "/move/" + folderId).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":3}"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        verify(service).moveNote(noteId, folderId, 3L, CALLER);
    }

    /**
     * THE MARKED DESTINATION ON THE NOTE MOVE (your word of 2026-10-31, "same story, the node is deleted you cannot move
     * the note", and the last asymmetry docs/P5-ITEM26-STOP-20261031-0015.md item 2 named: the folder move refused a
     * hidden destination all along and this address did not). The service refused; this answer is 409 carrying that
     * refusal's OWN sentence, for the reason `NoteNodeMoveController` gives for the same refusal: the request is well
     * formed, it names two rows the database has, and it conflicts with the state of the tree. Nothing is invented here,
     * and nothing is written - which is what a refusal is for.
     */
    @Test
    void moveNoteIntoAFolderTheDeleteHasMarkedAnswers409WithTheServicesOwnSentence() throws Exception {
        UUID noteId = UUID.fromString("f0000011-0000-0000-0000-000000000011");
        UUID hiddenFolderId = UUID.fromString("f0000012-0000-0000-0000-000000000012");
        String sentence = "This note cannot be moved into a deleted folder (folder ID " + hiddenFolderId
                + "): restore that folder first, or choose another one.";
        NoteService service = mock(NoteService.class);
        when(service.moveNote(noteId, hiddenFolderId, 3L, CALLER))
                .thenThrow(new MarkedFolderMoveRefusalException(sentence));

        mvcWith(service).perform(patch("/notes/" + noteId + "/move/" + hiddenFolderId).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId + "/move/" + hiddenFolderId))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).moveNote(noteId, hiddenFolderId, 3L, CALLER);
    }

    /** THE OTHER SIDE OF THE SAME RULING (your word of 2026-10-31: "A deleted note should not be movable, you should
     *  restore it first just like for the node"). The service refused the note it was asked to move; this answer is 409
     *  with that refusal's own sentence, in the shape the folder move's marked-row refusal has had since your answer 5 of
     *  2026-10-30. No new error shape, no invented text, nothing written.
     */
    @Test
    void moveNoteThatIsItselfDeletedAnswers409WithTheRestoreSentence() throws Exception {
        UUID hiddenNoteId = UUID.fromString("f0000013-0000-0000-0000-000000000013");
        UUID folderId = UUID.fromString("f0000014-0000-0000-0000-000000000014");
        String sentence = "This note is deleted and cannot be moved: restore it first (note ID " + hiddenNoteId + ").";
        NoteService service = mock(NoteService.class);
        when(service.moveNote(hiddenNoteId, folderId, 3L, CALLER))
                .thenThrow(new MarkedNoteMoveRefusalException(sentence));

        mvcWith(service).perform(patch("/notes/" + hiddenNoteId + "/move/" + folderId).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notes/" + hiddenNoteId + "/move/" + folderId))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).moveNote(hiddenNoteId, folderId, 3L, CALLER);
    }

    /**
     * NEW 2026-10-31, THE TITLE RULE AT THE ADDRESS THAT CREATED THE DUPLICATE (your word "a" on the duplicate-title
     * ruling, docs/P5-ITEM26-STOP-20261031-1755.md "WHAT REMAINS" item 1). On 2026-10-31 this address answered 200 to a
     * body whose title the target folder already had, and the row it wrote - `p5r110 dup 20261031` /
     * `cf40ce8f-2261-4a0e-a5b3-c40ee30e0c50` - is still in the database as the proof. It is a 409 now, in the one
     * problem+json shape every other refusal of this app uses, with `detail` carrying the refusing site's own sentence
     * verbatim (the same one {@code service/TitleGuard} builds for the rename half below). Nothing about the request
     * shape changed: the body a create already takes is the body it still takes.
     */
    @Test
    void postNotesRefusingADuplicateTitleAnswers409WithTheServicesOwnSentence() throws Exception {
        UUID folderId = UUID.fromString("f0000020-0000-0000-0000-000000000020");
        String sentence = "A note titled \"Quarterly Report\" is already in this folder (folder ID " + folderId
                + ", capitalisation counts): the create was refused.";
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), eq(CALLER))).thenThrow(new DuplicateNoteTitleException(sentence));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                .content("{\"title\":\"Quarterly Report\",\"content\":\"body\",\"parentNotenodeId\":\"" + folderId
                        + "\"}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).createNote(any(Note.class), eq(CALLER));
    }

    /**
     * THE OTHER HALF OF THE SAME RULING, at the address that used to walk around it: `PATCH /notes/{noteId}/rename`
     * answered 200 onto a title the folder already had (measured 2026-10-31, the rename that made a second row titled
     * `empty`). Your ruling named both paths because a rule on one of them is a rule the other one is a hole in. The
     * status, the shape and the sentence are the create's, which is the point of building the sentence once.
     */
    @Test
    void renameNoteOntoATitleTheFolderAlreadyHasAnswers409WithTheServicesOwnSentence() throws Exception {
        UUID noteId = UUID.fromString("f0000021-0000-0000-0000-000000000021");
        UUID folderId = UUID.fromString("f0000022-0000-0000-0000-000000000022");
        String sentence = "A note titled \"empty\" is already in this folder (folder ID " + folderId
                + ", capitalisation counts): the rename was refused.";
        NoteService service = mock(NoteService.class);
        when(service.renameNoteTitle(noteId, "empty", 4L, CALLER))
                .thenThrow(new DuplicateNoteTitleException(sentence));

        mvcWith(service).perform(patch("/notes/" + noteId + "/rename").principal(caller(CALLER))
                .contentType("application/json").content("{\"newTitle\":\"empty\",\"revision\":4}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId + "/rename"))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).renameNoteTitle(noteId, "empty", 4L, CALLER);
    }

    /**
     * THE SENTENCE these four pins read, written ONCE in `web/ApiProblemAdvice` (2026-11-01, item 26's stop series,
     * docs/P5-ITEM26-STOP-20261101-1349.md "WHAT REMAINS" item 2, your word `both` of 2026-11-01 - probe first, then the
     * error-shape fix). It is the ONE sentence of this file that is NOT carried from a throwing site: every other refusal
     * this class maps hands over a sentence its own site built (`RevisionGuard`, `TitleGuard`, the storage wrapper), and
     * here the refusing site is PostgreSQL, whose own words name a table, a column and an SQL statement - text this
     * application does not put in front of a caller. So the sentence is this writing's, in the voice of the refusals above
     * it (a statement about the data, then the action that was refused), and the database's own words stay in
     * `logs/backend.log` with the cause they arrived in.
     */
    private static final String MISSING_VALUE_SENTENCE =
            "This request names nothing where the record requires a value: the write was refused.";

    /** THE SENTENCE of the half no probe measured, and the reason its status is today's: a data-integrity failure this
     * writing has never seen cannot be named with a refusal invented for it, so it keeps the status it answers today
     * (500 - the server could not carry the write out, the reasoning {@code StorageFailureException} already gives) and
     * only its SHAPE changes. The 400 belongs to the measured half above: a body that names a value the record cannot
     * hold is the request's own defect. A status change is a CHANGE and not a relabelling, which is why it is said here
     * rather than slipped into a status line. */
    private static final String RECORD_REFUSED_SENTENCE = "The record refused this write: nothing was changed.";

    /**
     * NEW 2026-11-01 - THE REFUSAL MEASURED LIVE AT 13:48 TODAY, pinned at its web half (create address). A body naming
     * `"active": null` reaches PostgreSQL, which refuses it: `SQLState 23502`, `ERROR: null value in column "active" of
     * relation "note" violates not-null constraint`, `org.postgresql.util.PSQLException`, translated by Spring to
     * {@link DataIntegrityViolationException} - and then mapped by NOTHING, so today it answers 500 with Boot's own
     * {@code {timestamp,status,error,path}} body and NOT with this application's RFC-9457 shape (the reading is in
     * docs/P5-ITEM26-STOP-20261101-1349.md DONE 4, with the exception text copied out of `logs/backend.log`).
     *
     * WHAT A MOCK CANNOT CARRY, said out loud (the G46 statement, same as the stale-revision pin above): nothing here
     * proves the table refused anything. A mocked service runs no statement, so the 23502 itself is proven only by the
     * live probe and the log. What THIS pin proves is the half the harness can see - that when this exception reaches the
     * web layer, the answer wears this application's own shape: 400, `application/problem+json`, `detail` / `instance` /
     * `status` / `title`, and NOT Boot's body.
     *
     * WHAT IS ALSO PINNED: the database's own words do not travel. The body carries the sentence above and not the column
     * name, the table name or the statement - `detail` is ruled user-visible (logs/p5_f616 item 1b), and a user-visible
     * SQL fragment is not this application's to show.
     */
    @Test
    void postNotesWhereTheTableRefusesANullFlagAnswersFourHundredWithThisApplicationsOwnSentence() throws Exception {
        UUID folderId = UUID.fromString("f0000040-0000-0000-0000-000000000040");
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), eq(CALLER)))
                .thenThrow(new DataIntegrityViolationException(
                        "could not execute statement [ERROR: null value in column \"active\" of relation \"note\" violates "
                                + "not-null constraint] [insert into note (content, create_date, active, parent_notenode_id, "
                                + "revision, title) values (?, ?, ?, ?, ?, ?)]",
                        new PSQLException("ERROR: null value in column \"active\" of relation \"note\" violates not-null "
                                + "constraint", PSQLState.NOT_NULL_VIOLATION)));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"p5r298 pin 20261101\",\"content\":\"body\",\"parentNotenodeId\":\""
                                + folderId + "\",\"active\":null,\"revision\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value(MISSING_VALUE_SENTENCE))
                .andExpect(content().string(not(containsString("null value in column"))));

        verify(service).createNote(any(Note.class), eq(CALLER));
    }

    /** THE SAME FAILURE at the SAVE address - the path `NoteRepository.editNoteRow` writes `n.active = :active` through
     * (NoteRepository.java:198), the one PROBE B of the 13:48 probe hit with the same 23502 and the same unmapped 500. */
    @Test
    void patchNotesWhereTheTableRefusesANullFlagAnswersFourHundredWithThisApplicationsOwnSentence() throws Exception {
        UUID noteId = UUID.fromString("f0000041-0000-0000-0000-000000000041");
        UUID folderId = UUID.fromString("f0000042-0000-0000-0000-000000000042");
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any()))
                .thenThrow(new DataIntegrityViolationException(
                        "JDBC exception executing SQL [update note set title=?, content=?, parent_notenode_id=?, active=?, "
                                + "last_changed_by=?, last_changed_at=?, revision=? where id=? and revision=?] [ERROR: null "
                                + "value in column \"active\" of relation \"note\" violates not-null constraint]",
                        new PSQLException("ERROR: null value in column \"active\" of relation \"note\" violates not-null "
                                + "constraint", PSQLState.NOT_NULL_VIOLATION)));

        mvcWith(service).perform(patch("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"" + noteId + "\",\"title\":\"p5r298 pin 20261101\",\"content\":\"body\","
                                + "\"parentNotenodeId\":\"" + folderId + "\",\"active\":null,\"revision\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value(MISSING_VALUE_SENTENCE))
                .andExpect(content().string(not(containsString("null value in column"))));

        verify(service).updateNote(any(UUID.class), any(Note.class), any());
    }

    /**
     * THE HALF THE 13:48 PROBE DID NOT MEASURE, pinned so the mapping does not pretend it did. A
     * {@link DataIntegrityViolationException} is not only the not-null rule: 23505 (a value the table already has),
     * 23503 (a parent the table does not have) and a wrapper that carries no SQLState at all all arrive as this same
     * class, and NO sentence has been ruled for any of them. This writing does not name a refusal it never saw - so
     * those keep TODAY's status (500: the server could not carry the write out, the same reasoning
     * {@code StorageFailureException} gives) and only their SHAPE changes, from Boot's body to this application's.
     * Naming each one with its own sentence and its own status is a standing open ask, not a finding.
     */
    @Test
    void dataIntegrityFailureThatNamesNoNotNullRuleKeepsFiveHundredButWearsThisApplicationsOwnSentence() throws Exception {
        UUID noteId = UUID.fromString("f0000043-0000-0000-0000-000000000043");
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any())).thenThrow(
                new DataIntegrityViolationException("could not execute statement [ERROR: insert or update on table \"note\" "
                        + "violates foreign key constraint \"note_parent_fkey\"]"));

        mvcWith(service).perform(patch("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"" + noteId + "\",\"title\":\"p5r298 pin 20261101\",\"content\":\"body\","
                                + "\"revision\":0}"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.title").value("Internal Server Error"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value(RECORD_REFUSED_SENTENCE))
                .andExpect(content().string(not(containsString("foreign key"))));
    }

    /**
     * THE BOUNDARY OF THIS MAPPING, pinned rather than assumed - and RE-POINTED 2026-11-01 on your word `c2`, which is why
     * this row moved instead of a new one quietly appearing beside it. What the measurement said BEFORE the re-point:
     * `ConcurrencyFailureException` is NOT covered by a handler for {@link DataIntegrityViolationException} - javap over the
     * spring-tx 7.0.9 jar already in the local repo answers `ConcurrencyFailureException extends
     * org.springframework.dao.TransientDataAccessException` while `DataIntegrityViolationException extends
     * org.springframework.dao.NonTransientDataAccessException`, SIBLINGS under `DataAccessException` - and an earlier draft
     * of THIS pin claimed the opposite on taste and that measurement killed it, the killing staying in this file.
     * `c2` rules the hole closed before anything ever falls into it, so the row now pins the refusal this application writes
     * instead of the crash the framework left behind (`jakarta.servlet.ServletException: Request processing failed: ...` and
     * NO body at all, the shape C2 measured for an unmapped `UnauthorizedException` and C4 for an unmapped
     * `StorageFailureException`).
     *
     * WHY 409 AND NOT 500: nothing about the request's shape is wrong, nothing about the server failed, and what happened is
     * that the DATA moved under the write - the judgement {@link StaleRevisionException} already makes at 409 at this same
     * address whenever this application detects the race itself (`NoteRepository`'s guarded
     * `WHERE ... AND revision = :expected`, answered by `RevisionGuard.wroteNothing`). A lock failure Spring detected instead
     * of this application is the same fact about the same row and it now wears the same shape. WHAT IS NOT CLAIMED: nothing
     * in this application throws one today - `model/Note` carries NO `@Version` by decision (its own header: "WHY THERE IS NO
     * @Version ON IT") - so this half is a closed hole and a harness reading, NOT a measured refusal. No probe produced it
     * live and none was attempted.
     */
    @Test
    void aConcurrencyFailureIsRefusedFortyNineWithThisApplicationsOwnSentenceRatherThanEscapingUnmapped() throws Exception {
        UUID noteId = UUID.fromString("f0000044-0000-0000-0000-000000000044");
        String sentence = "This row changed under this write: the write was refused.";
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any())).thenThrow(
                new org.springframework.dao.ConcurrencyFailureException("optimistic lock failure - not thrown by this app"));

        mvcWith(service).perform(patch("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"" + noteId + "\",\"title\":\"p5r322 pin 20261101\",\"content\":\"body\","
                                + "\"revision\":0}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value(sentence));
    }

    /**
     * THE WHOLE BRANCH, not only the class a handler names. javap over the same spring-tx 7.0.9 jar answers
     * `OptimisticLockingFailureException extends org.springframework.dao.ConcurrencyFailureException` and
     * `PessimisticLockingFailureException extends org.springframework.dao.ConcurrencyFailureException` - BOTH direct
     * children, which is NOT what this writing assumed: the draft reached for an `OptimisticLockException` sitting in the
     * middle and `javap` answers `Error: class not found: org.springframework.dao.OptimisticLockException` on its own exit 1
     * for 7.0.9. A resolver reaching for a child takes the handler declared for the parent, and this row pins that the child
     * is refused in the same shape at the CREATE address as well as the save one.
     */
    @Test
    void anOptimisticLockFailureUnderThatSameBranchIsRefusedFortyNineWithTheSameSentence() throws Exception {
        UUID folderId = UUID.fromString("f0000048-0000-0000-0000-000000000048");
        String sentence = "This row changed under this write: the write was refused.";
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), eq(CALLER))).thenThrow(
                new org.springframework.dao.OptimisticLockingFailureException(
                        "the row this create wrote moved under it - not thrown by this app"));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"p5r322 pin 20261101\",\"content\":\"body\",\"parentNotenodeId\":\""
                                + folderId + "\",\"revision\":0}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value(sentence));
    }

    /**
     * NEW 2026-11-01 AT YOUR WORD `b2` - THE FOREIGN-KEY HALF, MEASURED LIVE BEFORE ITS SENTENCE WAS WRITTEN
     * (`C:/msys64/tmp/p5_r316_fk_probe.py` -> `p5_r316_fk_probe_readings.txt`, 14:46:14, against the RESTARTED backend):
     * a save naming a `parentNotenodeId` the tree does not have answers 500 / "The record refused this write: nothing was
     * changed." while `logs/backend.log` line 90-91 names `HHH000247: ErrorCode: 0, SQLState: 23503` and
     * `ERROR: insert or update on table "note" violates foreign key constraint "note_parent_notenode_id_fkey"`, and the
     * row is UNCHANGED afterwards (snapshot `diff p5_r317 p5_r318` answers **exit 0** - not one row moved). It became a
     * 400 because the REQUEST named a folder that does not exist: the same judgement this application already makes in its
     * own words, through `UnknownIdentifierException` and `ParentFolderMissingException`, whenever it checks a parent
     * itself. "folder" is the accurate word, not a softening: every foreign key a body can name in this schema points at
     * `public.notenode` (`C:/msys64/tmp/p5_r315_constraints_out.txt`, all sixteen public constraints).
     */
    @Test
    void patchNotesWhereTheFolderTheBodyNamesIsNotInTheTreeAnswersFourHundredWithTheFolderSentence() throws Exception {
        UUID noteId = UUID.fromString("f0000045-0000-0000-0000-000000000045");
        String sentence = "This request names a folder the tree does not have: the write was refused.";
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any())).thenThrow(
                new DataIntegrityViolationException(
                        "could not execute statement [ERROR: insert or update on table \"note\" violates foreign key "
                                + "constraint \"note_parent_notenode_id_fkey\"]",
                        new PSQLException("ERROR: insert or update on table \"note\" violates foreign key constraint "
                                + "\"note_parent_notenode_id_fkey\"", PSQLState.FOREIGN_KEY_VIOLATION)));

        mvcWith(service).perform(patch("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"" + noteId + "\",\"title\":\"p5r316 pin 20261101\",\"content\":\"body\","
                                + "\"parentNotenodeId\":\"00000000-0000-0000-0000-0000000000ff\",\"revision\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value(sentence))
                .andExpect(content().string(not(containsString("foreign key"))));
    }

    /**
     * THE UNIQUE-VALUE HALF at your `b2`, pinned at 409 with the status this application already uses when the DATA is
     * what conflicts (the identifier a create steals, the title a folder already has, the save that raced) rather than the
     * request's own shape. THE LIMIT OF IT IS SAID HERE, not discovered later: `p5_r315_constraints_out.txt` reads the live
     * schema and the four tables carry PRIMARY KEYS and FOREIGN KEYS and **no UNIQUE constraint of their own**, so the one
     * value a 23505 can mean here is an identifier the table already has - and both Java-side paths that could collide are
     * pre-checked before any statement runs (`NoteAlreadyExistsException` on a create, `DuplicateNoteTitleException` on a
     * title). NO probe has made one happen live; this is the only 23505 this schema can answer, described by what the table
     * means and nothing about who was in the way.
     */
    @Test
    void postNotesWhereTheTableAlreadyHoldsTheIdentifierAnswersFortyNineWithTheTakenValueSentence() throws Exception {
        UUID folderId = UUID.fromString("f0000046-0000-0000-0000-000000000046");
        String sentence = "The value this write names is one the record already holds: the write was refused.";
        NoteService service = mock(NoteService.class);
        when(service.createNote(any(Note.class), eq(CALLER))).thenThrow(
                new DataIntegrityViolationException(
                        "could not execute statement [ERROR: duplicate key value violates unique constraint \"note_pkey\"]",
                        new PSQLException("ERROR: duplicate key value violates unique constraint \"note_pkey\"",
                                PSQLState.UNIQUE_VIOLATION)));

        mvcWith(service).perform(post(CREATE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"title\":\"p5r316 pin 20261101\",\"content\":\"body\",\"parentNotenodeId\":\""
                                + folderId + "\",\"revision\":0}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value(CREATE_URI))
                .andExpect(jsonPath("$.detail").value(sentence))
                .andExpect(content().string(not(containsString("duplicate key"))));
    }

    /**
     * THE GUARD ON THE HALF `b2` DOES NOT NAME. A state this writing has no sentence for - here the CHECK-constraint
     * state, which this schema declares NONE of (`p5_r315_constraints_out.txt` answers primary keys and foreign keys, and
     * nothing else) - keeps today's status and the plain sentence. The pin exists so a later reader can tell "not named
     * yet" from "named once and forgotten", and so the fallback is a measured row rather than an `else` nobody looked at.
     */
    @Test
    void anIntegrityStateThisWritingHasNoSentenceForKeepsFiveHundredAndThePlainSentence() throws Exception {
        UUID noteId = UUID.fromString("f0000047-0000-0000-0000-000000000047");
        NoteService service = mock(NoteService.class);
        when(service.updateNote(any(UUID.class), any(Note.class), any())).thenThrow(
                new DataIntegrityViolationException(
                        "could not execute statement [ERROR: new row violates check constraint \"note_check\"]",
                        new PSQLException("ERROR: new row violates check constraint \"note_check\"",
                                PSQLState.CHECK_VIOLATION)));

        mvcWith(service).perform(patch("/notes/" + noteId).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"" + noteId + "\",\"title\":\"p5r316 pin 20261101\",\"content\":\"body\","
                                + "\"revision\":0}"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.title").value("Internal Server Error"))
                .andExpect(jsonPath("$.instance").value("/notes/" + noteId))
                .andExpect(jsonPath("$.detail").value(RECORD_REFUSED_SENTENCE));
    }
}
