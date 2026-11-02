package com.notenode.backend.controller;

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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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

import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.RootNodeUndeletableException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteNodeService;
import com.notenode.backend.service.RestoreOutcome;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * P5.8 rung, commit 1 - the node side of the same harness (see NoteControllerTest for what standalone MockMvc can
 * and cannot see). Commit 1 committed TWO DEFECT PINS on purpose (docs/P5-PLAN.md finding F4); P5.8 commit 4 re-points
 * both, by name, and adds the 255 boundary plus the still-unvalidated parent. Measured red first
 * (logs/p5_f32_mvnx_test_validation_red.txt: this file's two failures read "Status expected:<200> but was:<400>"),
 * measured green after.
 *
 * ~~A validation failure in THIS harness is 400 with no content type and a 0-byte body (measured,
 * logs/p5_f33_probe_400_shapes.txt).~~ **BEHIND THE FACTS at P5.9 commit C1 and MARKED here, not retyped (G40 / G50): with
 * ApiProblemAdvice installed through setControllerAdvice - which standaloneSetup does NOT do on its own, measured in
 * logs/p5_f649_gate6_c1_red.txt where the whole suite still answered 55 / 0 / 0 with the OLD bodies - a validation failure in
 * THIS harness is 400 with content type application/problem+json and a ProblemDetail body whose {@code detail} names the
 * refused field and the reason (logs/p5_f647_scratch_probe_after_override.txt). The shipped process 3736 still serves the
 * classes it loaded at 14:17:31, so NONE of this is evidenced live until the rung's restart - which is the user's word.**
 *
 * RE-POINTED 2026-10-30 by the piece "EVERY WRITE NAMES ITS CALLER" (docs/P5-PLAN.md section 2 item 28, your answers 2
 * and 4), the folder twin of what NoteControllerTest says: every write handler of `NoteNodeController` gained an
 * `Authentication` parameter and hands the name `CallerLogin` reads out of it down to the service as the LAST argument
 * (`insertNoteNode`, `renameNodeTitle`, `deleteNodeById`, `restoreNodeById`). WHAT MOVED MECHANICALLY here: 27 call
 * sites - every one of those four service calls and every mock stub of them gained that last argument (`CALLER` where
 * the call named its arguments, `any()` where it was already the matcher form, which Mockito requires) - and 24
 * requests built by this harness gained `.principal(caller(CALLER))`, because a request built without a principal
 * hands the service a name of nobody and would turn every row below into a row about a caller this application
 * refuses. WHAT EACH ROW CLAIMS did not move: not one assertion, sentence or status below was re-thought. What is NEW
 * is the five rows at the end of this file, and they are the rows this piece owns on this side.
 */
class NoteNodeControllerTest {

    /**
     * NEW 2026-10-30 (docs/P5-PLAN.md section 2 item 28, your answer 2 - the login name, your answer 4 - every write
     * case): the caller every write request of this file now arrives with, as its credentials. The name is read out of
     * them by `service/CallerLogin` in the CONTROLLER and handed down to the service as the last argument, so every
     * write stub and verify below names it - and a verify that reads {@code CALLER} is only green if the controller
     * really read the name off the principal this file put on the request.
     */
    private static final String CALLER = "notenodedemo";

    /** The folder half of row 5 commit 12's new row: `deletedchild`, the folder the delete has marked, measured at
     *  `C:/msys64/tmp/p6_r133_out.txt` (547107a4-fa28-4491-b684-06fcb7700158) and owned by `notenodedemo`. */
    private static final String MARKED_FOLDER = "547107a4-fa28-4491-b684-06fcb7700158";

    /** A bearer call, the way the shape and smoke scripts make one: a Jwt principal carrying a preferred_username. The
     *  same principal `NoteControllerTest` builds, so both halves of this harness read one caller the same way. */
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

    private MockMvc mvcWith(NoteNodeService service) {
        NoteNodeController controller = new NoteNodeController();
        ReflectionTestUtils.setField(controller, "noteNodeService", service);
        // P5.9 commit C1: the advice must be INSTALLED to be seen - see the measured note in NoteControllerTest.mvcWith.
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                // P5.10: the `page` / `size` resolver must be put in by hand in a standalone harness - see
                // com.notenode.backend.HarnessPageable.
                .setCustomArgumentResolvers(com.notenode.backend.HarnessPageable.resolver())
                .build();
    }

    /** RE-POINTED at P5.8 commit 4 (was postNotenodesSavesABlankNameToday, pinned 200 and "" written through). */
    @Test
    void postNotenodesRefusesABlankName() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);

        mvcWith(service).perform(post("/notenodes").principal(caller(CALLER)).contentType("application/json").content("{\"name\":\"\"}"))
                // RE-POINTED at P5.9 commit C1 (was 400 with no content type and a 0-byte body): the reason is in the body.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.instance").value("/notenodes"))
                .andExpect(jsonPath("$.detail").value("name: must not be blank"))
                .andExpect(jsonPath("$.errors[0].field").value("name"))
                .andExpect(jsonPath("$.errors[0].reason").value("must not be blank"));

        verify(service, never()).insertNoteNode(any(NoteNode.class), any());
    }

    /**
     * NEW at P5.8 commit 4: the 255 boundary on notenode.name, asserted at the exact edge - 255 characters is the
     * column's own width (notenode.name varchar(255) NOT NULL) and still saves; 256 is refused.
     */
    @Test
    void postNotenodesDrawsTheNameLineAtExactly255Characters() throws Exception {
        NoteNodeService saving = mock(NoteNodeService.class);
        when(saving.insertNoteNode(any(NoteNode.class), any())).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<NoteNode> captured = ArgumentCaptor.forClass(NoteNode.class);
        String name255 = "x".repeat(255);

        mvcWith(saving).perform(post("/notenodes").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"name\":\"" + name255 + "\"}"))
                .andExpect(status().isOk());

        verify(saving).insertNoteNode(captured.capture(), any());
        assertEquals(255, captured.getValue().getName().length(), "255 characters is legal: it is the column width");

        NoteNodeService refusing = mock(NoteNodeService.class);
        mvcWith(refusing).perform(post("/notenodes").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"name\":\"" + name255 + "x\"}"))
                // RE-POINTED at P5.9 commit C1: the 255 boundary now tells the client WHY it was refused.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("name: size must be between 0 and 255"));

        verify(refusing, never()).insertNoteNode(any(NoteNode.class), any());
    }

    /**
     * NEW at P5.1 row 5 commit 12 (2026-11-02, docs/P5.1-PLAN.md section 20 item 2, the owner's word "Notes should always
     * have a folder"): a folder CREATE whose PARENT the delete has marked is refused 409 on this address, in the one
     * problem shape every refusal of this application shares, carrying the service's own sentence character for character.
     * Before this commit the service had no such refusal AND this address had no catcher for it, so the shape was written
     * through - a folder filed inside a hidden folder, which is what the owner's own `setup/sql/p5_28_perOwnerRoot.SQL`
     * then had to clean up by hand. THE 403 HALF of the same rule needs no row here and none is added: a parent of
     * another account is refused by `OwnershipGuard` and `web/ApiProblemAdvice` answers that for every address of this
     * controller, pinned in `controller/ForeignRowAnswers403InTheOneErrorShapeTest`.
     */
    @Test
    void postNotenodesRefusesWithA409WhenTheParentFolderItNamesIsDeletedOrMissing() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.insertNoteNode(any(NoteNode.class), any())).thenThrow(new ParentFolderMissingException(
                "This folder cannot be created: the folder it would hang under is deleted or missing (folder ID "
                        + MARKED_FOLDER + ")."));

        mvcWith(service).perform(post("/notenodes").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"name\":\"filed under a hidden folder\",\"parentId\":\"" + MARKED_FOLDER + "\"}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notenodes"))
                .andExpect(jsonPath("$.detail").value(
                        "This folder cannot be created: the folder it would hang under is deleted or missing (folder ID "
                                + MARKED_FOLDER + ")."));

        verify(service).insertNoteNode(any(NoteNode.class), any());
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
        when(service.insertNoteNode(any(NoteNode.class), any())).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<NoteNode> captured = ArgumentCaptor.forClass(NoteNode.class);

        mvcWith(service).perform(post("/notenodes").principal(caller(CALLER)).contentType("application/json").content("{\"name\":\"Folder\"}"))
                .andExpect(status().isOk());

        verify(service).insertNoteNode(captured.capture(), any());
        assertNull(captured.getValue().getParentId(),
                "an absent parent is still legal on a NODE: parent_id NULL is what makes a node a root");
        assertEquals("Folder", captured.getValue().getName());
    }

    /**
     * Pinned, not fixed: the node create body still BINDS id and createDate from the client (the DTO is untouched).
     * **Corrected 2026-10-25, because the sentence above is now only half the story:** binding is not the same as
     * writing. What the service does with a bound identifier is now decided by the data - a row the database has is
     * updated, a body with no identifier is an insert, and a body naming an identifier the database does not have is
     * refused with 400 before anything is written, which the row below pins. The verbs themselves stay P5.6's piece.
     */
    @Test
    void postNotenodesBindsAClientSuppliedIdToday() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.insertNoteNode(any(NoteNode.class), any())).thenAnswer(invocation -> invocation.getArgument(0));
        ArgumentCaptor<NoteNode> captured = ArgumentCaptor.forClass(NoteNode.class);

        mvcWith(service).perform(post("/notenodes").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"66666666-6666-6666-6666-666666666666\",\"name\":\"Folder\"}"))
                .andExpect(status().isOk());

        verify(service).insertNoteNode(captured.capture(), any());
        assertEquals(UUID.fromString("66666666-6666-6666-6666-666666666666"), captured.getValue().getId());
        assertEquals("Folder", captured.getValue().getName());
    }

    /**
     * NEW 2026-10-25, the node side of the ruling on a create that names an identifier the database does not have: 400
     * in this application's one error shape, the refusing site's own sentence in detail, the refused path in instance,
     * and nothing written. Before it the same request reached the framework's stale-state failure and answered 500 in
     * the shape kept for failures this application does not know about. The service is mocked here, so what this row
     * pins is the ANSWER the advice draws for that throw; the decision to throw is pinned in NoteNodeServiceTest, and
     * what the running backend answers is a separate live reading, which no mock can claim.
     */
    @Test
    void postNotenodesRefusesWithA400WhenTheBodyNamesAnIdentifierTheDatabaseDoesNotHave() throws Exception {
        String refusedId = "77777777-2222-3333-4444-555555555555";
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.insertNoteNode(any(NoteNode.class), any())).thenThrow(new UnknownIdentifierException(
                "A create must not name an identifier the database does not have: no folder with ID " + refusedId
                        + "."));

        mvcWith(service).perform(post("/notenodes").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"id\":\"" + refusedId + "\",\"name\":\"named identifier\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notenodes"))
                .andExpect(jsonPath("$.detail").value(
                        "A create must not name an identifier the database does not have: no folder with ID "
                                + refusedId + "."));

        verify(service).insertNoteNode(any(NoteNode.class), any());
    }

    /**
     * RE-POINTED at P5.9 commit C2, name included (was renameNodeWithANonUuidIdAnswersFourHundredWithTheStringBody,
     * which pinned 400 with the plain String body "Invalid UUID format: not-a-uuid"). The controller THROWS this refusal
     * now and ApiProblemAdvice answers it as application/problem+json - same sentence in {@code detail}, the refused path
     * in {@code instance}, the framework's own phrase in {@code title}, no {@code type}. Same fold as the note side.
     */
    @Test
    void renameNodeWithANonUuidIdAnswersFourHundredWithTheProblemDetailDetail() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);

        mvcWith(service).perform(patch("/notenodes/not-a-uuid/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"newTitle\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status")
                        .value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notenodes/not-a-uuid/rename"))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"));

        // P5.7: the folder rename's service call gained the counter the body names, so this "never reached" pin gained
        // a third argument. A path that is not an identifier never reaches the service, claim included.
        verify(service, never()).renameNodeTitle(any(UUID.class), anyString(), anyLong(), any());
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

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"newTitle\":\"\"}"))
                // RE-POINTED at P5.9 commit C1: a ProblemDetail naming the field, the path and the reason.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId + "/rename"))
                .andExpect(jsonPath("$.detail").value("newTitle: must not be blank"))
                .andExpect(jsonPath("$.errors[0].field").value("newTitle"));

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{}"))
                // RE-POINTED at P5.9 commit C1: the missing key is refused the same way, with rejected reading as null.
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("newTitle: must not be blank"))
                .andExpect(jsonPath("$.errors[0].rejected").value(nullValue()));

        verify(service, never()).renameNodeTitle(any(UUID.class), anyString(), anyLong(), any());
    }

    /**
     * RE-POINTED at P5.9 commit C2, name included (was renameNodeOnAnUnknownIdAnswersNotFoundWithTheStringBody):
     * the folder rename's null result is THROWN now, and {@code detail} carries the sentence this path has always
     * written. WHAT THIS PIN DOES NOT DECIDE: whether null means "no such row" - C5's swallowed-false question.
     */
    @Test
    void renameNodeOnAnUnknownIdAnswersNotFoundWithTheProblemDetailDetail() throws Exception {
        UUID nodeId = UUID.fromString("88888888-8888-8888-8888-888888888888");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.renameNodeTitle(nodeId, "kept", 4L, CALLER)).thenReturn(null);

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"newTitle\":\"kept\",\"revision\":4}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status")
                        .value(404))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId + "/rename"))
                .andExpect(jsonPath("$.detail").value("Node with ID " + nodeId + " not found or could not be updated."));
    }

    /**
     * RE-POINTED at P5.9 commit C5, name included (was deleteNodeAnswersBothBranchesWithAStringBody, which pinned TWO
     * String bodies). ~~the 200 half is a SUCCESS body and this rung folds REFUSALS, and the 404 half is C5's commit~~ -
     * that sentence is now this commit's own history and it is kept struck through rather than retyped (G40 / G50). WHAT
     * STANDS of it: the 200 half is UNTOUCHED and stays a String body. WHAT MOVES: the folder 404, the second of the three
     * lying 404s the user named in logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt item 3 - thrown now, answered by the
     * advice as the one ProblemDetail, sentence kept VERBATIM.
     *
     * WHY IT IS HONEST NOW: with C5's service behind it a false from deleteNodeById means one thing only, the row is
     * absent. The third channel on this path, the 409 root refusal, is UNTOUCHED by this row and pinned below.
     */
    @Test
    void deleteNodeAnswersASuccessStringBodyAndAnHonestNotFoundAsTheProblemDetail() throws Exception {
        UUID known = UUID.fromString("99999999-9999-9999-9999-999999999999");
        UUID unknown = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
        NoteNodeService service = mock(NoteNodeService.class);
        // P5.7 (your answers "Both" and "all of them"): the folder delete used to have no body. It has one now, and the
        // counter the caller read this row at travels in it - so the pin is on the exact three-argument call.
        when(service.deleteNodeById(known, 0L, CALLER)).thenReturn(true);
        when(service.deleteNodeById(unknown, 0L, CALLER)).thenReturn(false);

        mvcWith(service).perform(delete("/notenodes/" + known).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isOk())
                .andExpect(content().string("Node with ID " + known + " deleted successfully."));

        mvcWith(service).perform(delete("/notenodes/" + unknown).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + unknown))
                .andExpect(jsonPath("$.detail").value("Node with ID " + unknown + " not found."));
    }

    /**
     * NEW at P5.9 commit C5 - the folder half of what C4 pinned note-side: a storage failure answers 500, NOT 404. The
     * mock below stands for the storage saying no about a node the database has. Nothing about the tree's root rule is
     * involved: the mock throws the failure, not RootNodeUndeletableException, and the answer is a different status from
     * both the 404 above and the 409 below. All of it is the harness - no database, no restart, nothing live.
     */
    @Test
    void deleteNodeWhereTheStorageRefusedAnswersInternalServerErrorAndNotNotFound() throws Exception {
        UUID nodeId = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.deleteNodeById(nodeId, 0L, CALLER)).thenThrow(new StorageFailureException(
                "An error occurred while deleting node with ID " + nodeId, null));

        mvcWith(service).perform(delete("/notenodes/" + nodeId).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.title").value("Internal Server Error"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId))
                .andExpect(jsonPath("$.detail").value("An error occurred while deleting node with ID " + nodeId));
    }

    /**
     * NEW at P5.14 (THE PROTECTED ROOT, the user's ruling "we force always to have a least a root ... a root node
     * that cannot be deleted"). The refusal is a THIRD channel next to the two pinned above: 409, NOT the 404 above - a
     * node the database has must not be reported as missing. The mock throws what the real service throws; the
     * service's own side of the rule is pinned in NoteNodeServiceTest.
     *
     * RE-POINTED at P5.9 commit C2 (same name, new assertions): the controller no longer writes the 409 body by hand,
     * it THROWS the service's sentence as a ResponseStatusException and ApiProblemAdvice answers it - so the body is the
     * ProblemDetail and the sentence now lives in {@code detail}, character for character. "Says why in body" is still
     * the name of this test because the WHY is still in the body; only its SHAPE moved.
     */
    @Test
    void deleteRefusesTheLastRootWithA409AndSaysWhyInBody() throws Exception {
        UUID rootId = UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.deleteNodeById(rootId, 0L, CALLER)).thenThrow(new RootNodeUndeletableException(
                "Node with ID " + rootId + " is the last root of your tree and cannot be deleted."));

        mvcWith(service).perform(delete("/notenodes/" + rootId).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.status")
                        .value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + rootId))
                .andExpect(jsonPath("$.detail").value(
                        "Node with ID " + rootId + " is the last root of your tree and cannot be deleted."));
    }

    /**
     * NEW at P5.7, folder twin of the note side's pin: the second writer's refusal, answered as this piece's own
     * sentence in the one ProblemDetail. `subject` reads "folder" here, and the sentence is built in ONE place
     * (`service/RevisionGuard`), which is the whole reason eight addresses cannot grow eight slightly different
     * sentences. A mocked service proves the answer of the path; it cannot prove the guarded statement, and no such
     * claim is made here.
     */
    @Test
    void renameFolderRefusedAsStaleAnswers409WithTheFolderSentenceInTheProblemDetail() throws Exception {
        UUID nodeId = UUID.fromString("77777777-5555-5555-5555-555555555555");
        String sentence = "This folder has been changed by someone else since it was last seen: the rename was refused.";
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.renameNodeTitle(nodeId, "Renamed", 8L, CALLER)).thenThrow(new StaleRevisionException(sentence));

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"newTitle\":\"Renamed\",\"revision\":8}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId + "/rename"))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).renameNodeTitle(nodeId, "Renamed", 8L, CALLER);
    }

    /** THE OTHER REFUSAL, folder side: no counter named, 400, this application's own sentence rather than a framework
     * complaint - which is why the five formerly bodyless addresses take `@RequestBody(required = false)`. */
    @Test
    void restoreFolderThatNamesNoCounterAnswersFourHundredWithThisApplicationsOwnSentence() throws Exception {
        UUID nodeId = UUID.fromString("77777777-6666-6666-6666-666666666666");
        String sentence = "A folder restore must name the revision it writes from: this request carries none.";
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.restoreNodeById(nodeId, null, CALLER)).thenThrow(new MissingRevisionException(sentence));

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/restore").principal(caller(CALLER)))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId + "/restore"))
                .andExpect(jsonPath("$.detail").value(sentence));

        verify(service).restoreNodeById(nodeId, null, CALLER);
    }

    /**
     * NEW 2026-10-25, the folder side of the restore address `PATCH /notenodes/{id}/restore`, and the three answers it
     * gives. Mocked service throughout: what is pinned is the shape of each answer - 200 with the folder and its active
     * flag true, 404 with this controller's own absence sentence for a row that is not there, 409 with the service's own
     * sentence for a folder whose parent is still hidden - and the last-root guard is pinned as UNTOUCHED by the rows
     * above. Which folder may be restored, and which is refused, is decided in NoteNodeServiceTest.
     */
    @Test
    void restoreNodeAnswersTheRestoredFolderAnHonestNotFoundAndTheParentRefusal() throws Exception {
        UUID restoredId = UUID.fromString("77777777-1111-1111-1111-111111111111");
        UUID unknownId = UUID.fromString("77777777-2222-2222-2222-222222222222");
        UUID blockedId = UUID.fromString("77777777-3333-3333-3333-333333333333");
        UUID hiddenParent = UUID.fromString("77777777-4444-4444-4444-444444444444");
        String sentence = "This folder cannot be restored: the folder it hung under is deleted or missing (folder ID "
                + hiddenParent + ")."; // ask 21 (2026-10-28), and before it ask 7 (b) 2026-10-27: it used to say "is gone"

        NoteNode restored = new NoteNode();
        restored.setId(restoredId);
        restored.setName("Folder");
        restored.setParentId(hiddenParent);
        restored.setActive(Boolean.TRUE);

        NoteNodeService service = mock(NoteNodeService.class);
        when(service.restoreNodeById(restoredId, 0L, CALLER)).thenReturn(RestoreOutcome.restored(restored));
        when(service.restoreNodeById(unknownId, 0L, CALLER)).thenReturn(null);
        when(service.restoreNodeById(blockedId, 0L, CALLER)).thenThrow(new ParentFolderMissingException(sentence));

        mvcWith(service).perform(patch("/notenodes/" + restoredId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(restoredId.toString()))
                .andExpect(jsonPath("$.name").value("Folder"))
                .andExpect(jsonPath("$.active").value(true));

        mvcWith(service).perform(patch("/notenodes/" + unknownId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + unknownId + "/restore"))
                .andExpect(jsonPath("$.detail").value("Node with ID " + unknownId + " not found."));

        mvcWith(service).perform(patch("/notenodes/" + blockedId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + blockedId + "/restore"))
                .andExpect(jsonPath("$.detail").value(sentence));
    }

    /**
     * ASK 8 ANSWER (c1), 2026-10-27, the folder twin of the note side's re-shaped answer: a restore of a folder that
     * was already active answers 204 with no body, where it used to answer 200 with the whole folder. Nothing is
     * written behind it - no save, no trigger, no history row - and the service half is pinned in
     * `NoteNodeServiceTest.restoreNodeByIdReportsAlreadyActiveWhenTheFolderIsAlreadyActive`.
     */
    @Test
    void restoreNodeOfAFolderThatIsAlreadyActiveAnswers204WithNoBody() throws Exception {
        UUID liveId = UUID.fromString("bbbbbb01-0000-0000-0000-000000000001");
        NoteNode live = new NoteNode();
        live.setId(liveId);
        live.setName("Already live");
        live.setParentId(null);
        live.setActive(Boolean.TRUE);

        NoteNodeService service = mock(NoteNodeService.class);
        when(service.restoreNodeById(liveId, 0L, CALLER)).thenReturn(RestoreOutcome.alreadyActive(live));

        mvcWith(service).perform(patch("/notenodes/" + liveId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        // P5.7: a 204 now has to be ASKED FOR with a counter - the claim is judged before the already-active answer -
        // and the 204 itself, and the fact that it writes nothing, are untouched.
        verify(service).restoreNodeById(liveId, 0L, CALLER);
    }

    /** A FOLDER PATH THAT IS NOT AN IDENTIFIER answers 400 with this application's own sentence and never reaches the
     * service. */
    @Test
    void restoreNodeWithANonUuidIdAnswersFourHundredAndNeverReachesTheService() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);

        mvcWith(service).perform(patch("/notenodes/not-a-uuid/restore").principal(caller(CALLER)))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notenodes/not-a-uuid/restore"))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"));

        verify(service, never()).restoreNodeById(any(UUID.class), anyLong(), any());
    }

    /*
     * ==========================================================================================
     * NEW 2026-10-26 (docs/P5-PLAN.md item 21, ruling (c)1, the user's own word): THE TRASH LIST OF FOLDERS,
     * `GET /notenodes/inactive`, the twin of `/notenodes/active` for the folders the marking delete took out of the
     * tree. Same harness, same limits: the service is MOCKED, so these rows pin the ANSWER OF THE PATH - the route, the
     * list shape, the empty list, the verb - and never the SQL that picks the rows. What the live query returns is
     * proven against the running application and the live database, and the plan names that proof.
     * ==========================================================================================
     */

    private static NoteNode markedNode(UUID id, UUID parentId, String name) {
        NoteNode noteNode = new NoteNode();
        noteNode.setId(id);
        noteNode.setName(name);
        noteNode.setParentId(parentId);
        noteNode.setActive(Boolean.FALSE);
        noteNode.setCreateDate(LocalDateTime.of(2026, 10, 26, 12, 0, 0));
        return noteNode;
    }

    /** EVERY ROW OF THIS LIST CARRIES `active = false`, including a marked ROOT, which has no parent to name and nothing
     * above it to wait for. A marked root is trash too, and restoring it is what makes its whole subtree reachable
     * again - the reason the list keeps the parent identifier of the rows that have one. */
    @Test
    void getNotenodesInactiveAnswersTheMarkedFoldersWithTheirParentAndAMarkedRootWithNone() throws Exception {
        UUID childId = UUID.fromString("ee000001-0000-0000-0000-000000000001");
        UUID parentId = UUID.fromString("ee000002-0000-0000-0000-000000000002");
        UUID rootId = UUID.fromString("ee000003-0000-0000-0000-000000000003");

        NoteNodeService service = mock(NoteNodeService.class);
        when(service.getInactiveNodesSortedByCreateDate(any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.of(
                        markedNode(childId, parentId, "A marked folder under a marked folder"),
                        markedNode(rootId, null, "A marked root")),
                org.springframework.data.domain.PageRequest.of(0, 50), 2));

        mvcWith(service).perform(get("/notenodes/inactive").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.content[0].id").value(childId.toString()))
                .andExpect(jsonPath("$.content[0].name").value("A marked folder under a marked folder"))
                .andExpect(jsonPath("$.content[0].parentId").value(parentId.toString()))
                .andExpect(jsonPath("$.content[0].active").value(false))
                .andExpect(jsonPath("$.content[1].id").value(rootId.toString()))
                .andExpect(jsonPath("$.content[1].parentId").value(nullValue()))
                .andExpect(jsonPath("$.content[1].active").value(false))
                .andExpect(jsonPath("$.totalElements").value(2));

        verify(service).getInactiveNodesSortedByCreateDate(any(), eq(CALLER));
    }

    /** NOTHING MARKED IS AN ANSWER, NOT A FAILURE: 200 with an empty page (P5.10, 2026-10-29: it used to be `[]`, which
     *  said the same thing). Measured on the live database 2026-10-26 - 6 folders, all active, 0 marked - and 2026-10-27
     *  and 2026-10-29 - 7 folders, 1 marked - so the shipped data answers one marked folder today. */
    @Test
    void getNotenodesInactiveAnswersAnEmptyPageWhenNothingIsMarked() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.getInactiveNodesSortedByCreateDate(any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.of(), org.springframework.data.domain.PageRequest.of(0, 50), 0));

        mvcWith(service).perform(get("/notenodes/inactive").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));

        verify(service).getInactiveNodesSortedByCreateDate(any(), eq(CALLER));
    }

    /** P5.1 ROW 5 COMMIT 9 (2026-11-02, docs/P5.1-PLAN.md section 17, the owner's word on their own logged-in tab as
     *  `notenodeallowed`: "it should not display at all the Tree Nodes from notenodedemo, fix that!"). THE SIDEBAR
     *  ADDRESS NOW HANDS THE CALLER'S LOGIN TO THE SERVICE, and the service hands it to the walk that filters by it.
     *  Nothing in this class decides ownership - 3.7 Q3 rules which classes judge ownership and a controller is not one
     *  of them - so what this row pins is the travel: the name leaves here through the one reading (`CallerLogin.loginOf`)
     *  and arrives at the service as the login the credentials carry, not as null and not as a value read off the body. */
    @Test
    void getNotenodesActiveHandsTheCallerLoginToTheWalkThatNowFiltersByIt() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        NoteNode mine = markedNode(UUID.fromString("ee000004-0000-0000-0000-000000000004"), null, "my own root");
        mine.setActive(Boolean.TRUE);
        mine.setOwnerId(CALLER);
        when(service.getAllActiveNodesSortedByCreateDate(any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(mine),
                        org.springframework.data.domain.PageRequest.of(0, 50), 1));

        mvcWith(service).perform(get("/notenodes/active").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("my own root"))
                .andExpect(jsonPath("$.content[0].ownerId").value(CALLER))
                .andExpect(jsonPath("$.totalElements").value(1));

        verify(service).getAllActiveNodesSortedByCreateDate(any(), eq(CALLER));
    }

    /** A CALLER THE CREDENTIALS NEVER NAMED TRAVELS AS NULL, and `owner_id = NULL` matches no row: the honest answer to
     *  an unauthenticated-by-claim request is an empty page, never somebody else's tree. Pinned against the mock, which
     *  is the half this file can prove - the answer the live statement gives is read on the running stack
     *  (`C:/msys64/tmp/p6_r118_out.txt`). */
    @Test
    void getNotenodesActiveOnARequestNamingNoLoginHandsNullToTheWalkAndNotASomebodyElse() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.getAllActiveNodesSortedByCreateDate(any(), isNull())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(),
                        org.springframework.data.domain.PageRequest.of(0, 50), 0));

        mvcWith(service).perform(get("/notenodes/active"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));

        verify(service).getAllActiveNodesSortedByCreateDate(any(), isNull());
    }

    /** THE TRASH ADDRESS IS A READ: a verb that changes data on this path is not a route this controller answers, and a
     * folder is brought back by `PATCH /notenodes/{nodeId}/restore`, which is its own address and its own 409. */
    @Test
    void getNotenodesInactiveAnswersNoVerbThatChangesData() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);

        mvcWith(service).perform(post("/notenodes/inactive").principal(caller(CALLER)))
                .andExpect(status().isMethodNotAllowed());

        verify(service, never()).getInactiveNodesSortedByCreateDate(any(), any());
    }

    /*
     * ==========================================================================================
     * P5.4 follow-up (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer 2 - THE LOGIN NAME, your answer 4 -
     * EVERY WRITE CASE): EVERY FOLDER WRITE ADDRESS READS ITS CALLER OUT OF THE CREDENTIALS AND HANDS IT DOWN.
     *
     * WHAT THESE FIVE ROWS PIN at the MVC layer, and what they cannot (the same three limits every other row of this
     * file states): the service is MOCKED, so no row, no counter, no trigger and no column is proven here. What is
     * pinned is that the name handed to the service is the name the CREDENTIALS carry and never a value the body could
     * supply; that a credential naming nobody reaches the service as null; and that the 401 `CallerLogin.requireName`
     * raises for that null is answered in this application's one error shape with CallerLogin's own sentence - built by
     * the stub CALLING `CallerLogin`, not by a copy of its wording typed into this file. The refusal itself, and the
     * order it runs in inside the service, are pinned in `NoteNodeServiceTest`; what the running backend answers is a
     * live reading no mock can claim.
     *
     * WHY EACH 401 ROW ALSO NAMES NO COUNTER: three of these four addresses are guarded writes, and a body that names
     * no counter would be refused 400 "must name the revision it writes from" one step later. Reading 401 with the WHO
     * sentence instead is the pin that the who is judged FIRST - the order the ruling names and `CallerLogin`'s position
     * as the first line of every write method carries (the create row has no counter to name, so its body names none
     * either and reads 401 for the same reason).
     * ==========================================================================================
     */

    @Test
    void everyFolderWriteAddressHandsDownTheNameItReadOffTheCallersOwnCredentials() throws Exception {
        UUID nodeId = UUID.fromString("ff000001-0000-0000-0000-000000000001");
        NoteNode folder = new NoteNode();
        folder.setId(nodeId);
        folder.setName("Folder");
        folder.setActive(Boolean.TRUE);

        NoteNodeService service = mock(NoteNodeService.class);
        when(service.insertNoteNode(any(NoteNode.class), any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(service.renameNodeTitle(any(UUID.class), anyString(), any(), any())).thenReturn(folder);
        when(service.deleteNodeById(any(UUID.class), any(), any())).thenReturn(true);
        when(service.restoreNodeById(any(UUID.class), any(), any())).thenReturn(RestoreOutcome.restored(folder));

        mvcWith(service).perform(post("/notenodes").principal(caller(CALLER)).contentType("application/json")
                        .content("{\"name\":\"Folder\",\"revision\":5}"))
                .andExpect(status().isOk());
        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").principal(caller(CALLER))
                        .contentType("application/json").content("{\"newTitle\":\"Renamed\",\"revision\":5}"))
                .andExpect(status().isOk());
        mvcWith(service).perform(delete("/notenodes/" + nodeId).principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":5}"))
                .andExpect(status().isOk());
        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":5}"))
                .andExpect(status().isOk());

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        verify(service).insertNoteNode(any(NoteNode.class), who.capture());
        verify(service).renameNodeTitle(any(UUID.class), anyString(), any(), who.capture());
        verify(service).deleteNodeById(any(UUID.class), any(), who.capture());
        verify(service).restoreNodeById(any(UUID.class), any(), who.capture());
        assertEquals(List.of(CALLER, CALLER, CALLER, CALLER), who.getAllValues(),
                "all four folder write addresses hand down the name their credentials carry, read in the one place "
                        + "(`CallerLogin`) that reads it");
    }

    @Test
    void postNotenodesWithCredentialsThatNameNoUserAnswer401WithCallerLoginsOwnSentence() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        // The refusal is BUILT by the one place that builds it, exactly as the note-side twin lets `RevisionGuard`
        // write its own sentence: no copy of the wording is typed into this file.
        when(service.insertNoteNode(any(NoteNode.class), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(1), "folder", "create"));

        mvcWith(service).perform(post("/notenodes").principal(noNameAtAll()).contentType("application/json")
                        .content("{\"name\":\"nameless\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("Unauthorized"))
                .andExpect(jsonPath("$.instance").value("/notenodes"))
                .andExpect(jsonPath("$.detail").value("A folder create records who made it: the credentials this request "
                        + "arrived with name no user."));

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        verify(service).insertNoteNode(any(NoteNode.class), who.capture());
        assertNull(who.getValue(), "the controller hands down what the credentials say, and these say nothing");
    }

    @Test
    void renameFolderWithCredentialsThatNameNoUserIsRefused401BeforeItsMissingCounterIsRefused400() throws Exception {
        UUID nodeId = UUID.fromString("ff000002-0000-0000-0000-000000000002");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.renameNodeTitle(any(UUID.class), anyString(), any(), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(3), "folder", "rename"));

        // The body names no counter either: 401 with the WHO sentence, and not 400 "A folder rename must name the
        // revision it writes from", is what pins the order.
        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").principal(noNameAtAll())
                        .contentType("application/json").content("{\"newTitle\":\"Renamed\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId + "/rename"))
                .andExpect(jsonPath("$.detail").value("A folder rename records who made it: the credentials this request "
                        + "arrived with name no user."));

        verify(service).renameNodeTitle(any(UUID.class), anyString(), any(), isNull());
    }

    @Test
    void deleteFolderWithCredentialsThatNameNoUserIsRefused401BeforeItsMissingCounterIsRefused400() throws Exception {
        UUID nodeId = UUID.fromString("ff000003-0000-0000-0000-000000000003");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.deleteNodeById(any(UUID.class), any(), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(2), "folder", "delete"));

        mvcWith(service).perform(delete("/notenodes/" + nodeId).principal(noNameAtAll())
                        .contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId))
                .andExpect(jsonPath("$.detail").value("A folder delete records who made it: the credentials this request "
                        + "arrived with name no user."));

        // The tree's last-root rule is not reached either: the who is judged before `countActiveRoots` is asked, which
        // `NoteNodeServiceTest`'s refusal row pins service-side.
        verify(service).deleteNodeById(any(UUID.class), any(), isNull());
    }

    @Test
    void restoreFolderWithCredentialsThatNameNoUserIsRefused401BeforeItsMissingCounterIsRefused400() throws Exception {
        UUID nodeId = UUID.fromString("ff000004-0000-0000-0000-000000000004");
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.restoreNodeById(any(UUID.class), any(), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(2), "folder", "restore"));

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/restore").principal(noNameAtAll())
                        .contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId + "/restore"))
                .andExpect(jsonPath("$.detail").value("A folder restore records who made it: the credentials this request "
                        + "arrived with name no user."));

        verify(service).restoreNodeById(any(UUID.class), any(), isNull());
    }

    /**
     * NEW 2026-11-01 - THE SAME MAPPING AT THE FOLDER ADDRESS, pinned because `web/ApiProblemAdvice` carries NO selectors
     * on its `@RestControllerAdvice` (its own header names the bytecode measurement that ruled an UNSCOPED advice: for a
     * refusal the handler lookup has not reached yet, a selector-bearing advice is not taken at all). "Unscoped" is only
     * a claim until something at ANOTHER controller proves it, and `notenode.active` has been NOT NULL in the schema since
     * `setup/sql/p5_22_activeBecomesNotNull.SQL` ran by hand at 13:27 today - so the same class of refusal exists here and
     * is pinned here: 400, `application/problem+json`, the sentence written once in the advice, the refused path in
     * `instance`.
     *
     * WHAT A MOCK CANNOT CARRY (G46, same as in `NoteControllerTest`): no live 23502 is produced here. The live refusal at
     * the note address is measured in docs/P5-ITEM26-STOP-20261101-1349.md DONE 4 and `logs/backend.log`; nothing has
     * been probed at a FOLDER address, and this pin says nothing more than that the advice is reached on both.
     */
    @Test
    void renameFolderWhereTheTableRefusesANullFlagAnswersFourHundredWithThisApplicationsOwnSentence() throws Exception {
        UUID nodeId = UUID.fromString("ff000009-0000-0000-0000-000000000009");
        String sentence = "This request names nothing where the record requires a value: the write was refused.";
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.renameNodeTitle(nodeId, "p5r298 folder pin", 4L, CALLER))
                .thenThrow(new DataIntegrityViolationException(
                        "could not execute statement [ERROR: null value in column \"active\" of relation \"notenode\" "
                                + "violates not-null constraint]",
                        new PSQLException("ERROR: null value in column \"active\" of relation \"notenode\" violates "
                                + "not-null constraint", PSQLState.NOT_NULL_VIOLATION)));

        mvcWith(service).perform(patch("/notenodes/" + nodeId + "/rename").principal(caller(CALLER))
                        .contentType("application/json")
                        .content("{\"newTitle\":\"p5r298 folder pin\",\"revision\":4}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + nodeId + "/rename"))
                .andExpect(jsonPath("$.detail").value(sentence))
                .andExpect(content().string(org.hamcrest.Matchers.not(
                        org.hamcrest.Matchers.containsString("null value in column"))));

        verify(service).renameNodeTitle(nodeId, "p5r298 folder pin", 4L, CALLER);
    }
}
