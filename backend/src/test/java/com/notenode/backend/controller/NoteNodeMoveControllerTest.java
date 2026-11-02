package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.exception.FolderMoveLoopException;
import com.notenode.backend.exception.MarkedFolderMoveRefusalException;
import com.notenode.backend.exception.RootFolderMoveRefusalException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.MoveOutcome;
import com.notenode.backend.service.NoteNodeMoveService;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * ITEM 26 (2026-10-30, docs/P5-PLAN.md section 2): the new address itself - `PATCH /notenodes/{nodeId}/move/
 * {newParentId}`, your answer 1 - witnessed at the MVC layer over the REAL controller with its service mocked and
 * `web/ApiProblemAdvice` installed through `setControllerAdvice`, because standaloneSetup does not put the advice there
 * on its own (measured in `controller/NoteVersionRestoreControllerTest`, and it is what makes the pins below describe
 * this application rather than the harness).
 *
 * WHAT IS NOT IN THE ROOM, said the way `AuthControllerTest` and `NoteControllerTest` say it: standaloneSetup runs NO
 * filter chain, so `ExceptionTranslationFilter` and the role gate of `config/SecurityConfig` are absent - a request
 * built here is authenticated because this file hands it a principal, not because anything checked it. No database is
 * involved, so no foreign key, no trigger, no history row, no folder under the moved folder - and NOT LEAST THE LOOP:
 * the guard of your answer 3 is a database statement this layer never runs. What this file can prove is WHICH answer
 * each refusal of the service becomes at this address, and what each one says.
 *
 * WHAT IS PINNED: that the only verb at this address is PATCH; that the name handed to the service is the name the
 * CALLER'S OWN CREDENTIALS carry and never a value the body could supply; that a body naming no counter reaches the
 * service as null (where `service/RevisionGuard` refuses it, and not here); that the honest absence answers 404 naming
 * BOTH identifiers; that the move with nothing to write answers 204 with NO body at all (your word of 2026-10-30,
 * answer (b) of item 26's last open question - nothing saved, nothing stamped, no history row, and no body for this
 * client to adopt a counter from); that each of the four refusals of this piece (the loop, both marked sides, and the
 * root of your word of 2026-10-30) arrives as the one
 * `application/problem+json` shape with its own sentence in `detail` and status 409; that a path half which is not an
 * identifier is refused with the value the caller actually sent - the half that failed, not a guess - and never reaches
 * the service; and that the 401 and 500 of every other write of this application are the answers here too.
 */
class NoteNodeMoveControllerTest {

    private static final UUID FOLDER = UUID.fromString("bbbb0026-0000-0000-0000-000000000026");
    private static final UUID TARGET = UUID.fromString("cccc0026-0000-0000-0000-000000000027");
    private static final UUID NOT_A_UUID = UUID.fromString("00000000-0000-0000-0000-000000000000");

    private static final String MOVE_URI = "/notenodes/" + FOLDER + "/move/" + TARGET;

    private static final Instant NOW = Instant.parse("2026-10-30T22:00:00Z");
    private static final Instant LATER = Instant.parse("2026-10-30T23:00:00Z");

    private final NoteNodeMoveService service = mock(NoteNodeMoveService.class);

    private MockMvc mvc() {
        return MockMvcBuilders.standaloneSetup(new NoteNodeMoveController(service))
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    /** The folder as the service hands it back: same identifier, new parent, counter one higher, the who and the when. */
    private static NoteNode movedFolder() {
        NoteNode node = new NoteNode();
        node.setId(FOLDER);
        node.setName("moved folder");
        node.setParentId(TARGET);
        node.setActive(Boolean.TRUE);
        node.setRevision(4L);
        node.setLastChangedBy("notenodedemo");
        node.setLastChangedAt(OffsetDateTime.parse("2026-10-30T23:11:25+01:00"));
        return node;
    }

    /**
     * The folder as it STANDS when the move had nothing to do: the parent it already had, the counter it already had,
     * no stamp written by this call. Pinned with its own values so the 204 row below cannot be read as the 200 row with
     * the status changed - the two answers carry different numbers on purpose.
     */
    private static NoteNode unmovedFolder() {
        NoteNode node = new NoteNode();
        node.setId(FOLDER);
        node.setName("moved folder");
        node.setParentId(TARGET);
        node.setActive(Boolean.TRUE);
        node.setRevision(3L);
        return node;
    }

    /** A bearer call, the way the shape and smoke scripts make one: a Jwt principal carrying a preferred_username. */
    private static JwtAuthenticationToken bearer(String preferredUsername) {
        Map<String, Object> claims = new java.util.LinkedHashMap<>();
        claims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            claims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here", NOW, LATER,
                Map.of("alg", "RS256", "typ", "JWT"), claims), List.of());
    }

    /**
     * A principal whose credentials name NOBODY, which is one claim thinner than `bearer(null)` looks like:
     * `service/CallerLogin` reads `preferred_username` and FALLS BACK TO `sub`, and every token carries a `sub`. So the
     * name-less caller this pin needs is a principal with neither claim - which is what "the credentials name no user"
     * means in this application, measured off that file's own two-claim reading.
     */
    private static JwtAuthenticationToken bearerWithoutAName() {
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here", NOW, LATER,
                Map.of("alg", "RS256", "typ", "JWT"), Map.of("iss", "http://localhost:8081/realms/notenode")),
                List.of());
    }

    // ---------------------------------------------------------------------------------------------

    @Test
    void theOnlyVerbAtThisAddressIsPatchAndNothingElseIsMappedHere() throws Exception {
        mvc().perform(get(MOVE_URI).principal(bearer("notenodedemo")))
                .andExpect(status().isMethodNotAllowed());

        verify(service, never()).moveFolder(any(), any(), any(), any());
    }

    @Test
    void aMoveAnswersTheFolderAsItNowStandsAndTheNameStoredComesFromTheCallersOwnCredentials() throws Exception {
        when(service.moveFolder(FOLDER, TARGET, 3L, "notenodedemo")).thenReturn(MoveOutcome.moved(movedFolder()));

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        // A body that TRIES to name the who: the body of this address carries a counter and nothing
                        // else, and what the service is asked for is read out below as the principal's own name.
                        .content("{\"revision\":3,\"lastChangedBy\":\"someone-the-body-named\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(FOLDER.toString()))
                .andExpect(jsonPath("$.parentId").value(TARGET.toString()))
                .andExpect(jsonPath("$.name").value("moved folder"))
                .andExpect(jsonPath("$.revision").value(4))
                .andExpect(jsonPath("$.lastChangedBy").value("notenodedemo"))
                .andExpect(jsonPath("$.lastChangedAt").value("2026-10-30T23:11:25+01:00"));

        verify(service).moveFolder(eq(FOLDER), eq(TARGET), eq(3L), eq("notenodedemo"));
    }

    @Test
    void theWhoThatIsStoredIsReadOffThePrincipalAndNotOffAnythingTheBodyCouldCarry() throws Exception {
        when(service.moveFolder(any(), any(), any(), any())).thenReturn(MoveOutcome.moved(movedFolder()));

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("the-real-caller"))
                        .contentType("application/json")
                        .content("{\"revision\":3,\"lastChangedBy\":\"invented\",\"caller\":\"invented\"}"))
                .andExpect(status().isOk());

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        verify(service).moveFolder(eq(FOLDER), eq(TARGET), eq(3L), who.capture());
        assertEquals("the-real-caller", who.getValue());
    }

    @Test
    void aBodyNamingNoCounterReachesTheServiceAsNullWhereTheGuardRefusesItAndNotHere() throws Exception {
        when(service.moveFolder(FOLDER, TARGET, null, "notenodedemo")).thenThrow(new MissingRevisionException(
                "A folder move must name the revision it writes from: this request carries none."));

        mvc().perform(patch(MOVE_URI).principal(bearer("notenodedemo")))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value(
                        "A folder move must name the revision it writes from: this request carries none."));

        verify(service).moveFolder(eq(FOLDER), eq(TARGET), isNull(), eq("notenodedemo"));
    }

    @Test
    void anAbsentFolderOrAbsentTargetAnswersNotFoundNamingBothIdentifiersTheWayTheNoteTwinDoes() throws Exception {
        when(service.moveFolder(FOLDER, TARGET, 3L, "notenodedemo")).thenReturn(null);

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("Node with ID " + FOLDER
                        + " not found or parent folder not found " + TARGET + "."));
    }

    @Test
    void aMoveIntoItselfOrItsOwnDescendantsAnswers409WithTheLoopSentenceInTheProblemDetail() throws Exception {
        when(service.moveFolder(FOLDER, TARGET, 3L, "notenodedemo")).thenThrow(new FolderMoveLoopException(
                "A folder cannot be moved into itself or into one of its own folders: that move would close a loop the"
                        + " tree cannot be read past."));

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("A folder cannot be moved into itself or into one of its own"
                        + " folders: that move would close a loop the tree cannot be read past."))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.instance").value(MOVE_URI));
    }

    @Test
    void aMoveToTheFolderTheRowAlreadyHangsUnderAnswers204WithNoBodyAndNothingToAdopt() throws Exception {
        // Your word of 2026-10-30, answer (b) of item 26's last open question. The service answered
        // `alreadyUnderParent`, so this address answers the answer HTTP reserves for "nothing to do and nothing
        // changed": 204, and NO body - which is what keeps the browser from adopting a counter this call never wrote.
        when(service.moveFolder(FOLDER, TARGET, 3L, "notenodedemo"))
                .thenReturn(MoveOutcome.alreadyUnderParent(unmovedFolder()));

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        verify(service).moveFolder(eq(FOLDER), eq(TARGET), eq(3L), eq("notenodedemo"));
    }

    @Test
    void aMoveAskedOfADeletedFolderAndATowardsADeletedTargetBothAnswer409CarryingWhichSideItIs() throws Exception {
        when(service.moveFolder(FOLDER, TARGET, 3L, "notenodedemo")).thenThrow(new MarkedFolderMoveRefusalException(
                "This folder is deleted and cannot be moved: bring it back first (folder ID " + FOLDER + ")."));

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("This folder is deleted and cannot be moved: bring it back first"
                        + " (folder ID " + FOLDER + ")."));

        // The SECOND refusal of this pair is armed with `doThrow`, not with a second `when(...)`: the mock is already
        // stubbed to throw for these very arguments, so calling `when(service.moveFolder(...))` again to re-stub it runs
        // the throw first and the test never reaches its own assertion (measured the hard way on the first run of this
        // file, which ended in an exception escaping into the test instead of into the MVC layer).
        doThrow(new MarkedFolderMoveRefusalException("This folder cannot be moved into a deleted folder (folder ID "
                + TARGET + "): restore that folder first, or choose another one."))
                .when(service).moveFolder(FOLDER, TARGET, 3L, "notenodedemo");

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("This folder cannot be moved into a deleted folder (folder ID "
                        + TARGET + "): restore that folder first, or choose another one."));
    }

    @Test
    void aRootFolderAnswers409WithTheRootSentenceAndNothingElse() throws Exception {
        // Your word of 2026-10-30, item 26's second open question, ruled in one line: "you cannot move the root",
        // nothing more. No browser half was written to that ruling, so this address is where a person who picks a root
        // in the sidebar, opens `Move` and confirms is told about it - 409 for the same reason the loop refusal is 409:
        // the request is well-formed and it is the tree that will not take the change.
        when(service.moveFolder(FOLDER, TARGET, 3L, "notenodedemo")).thenThrow(new RootFolderMoveRefusalException(
                "This folder is a root of the tree and cannot be moved: a root stays at the top level (folder ID "
                        + FOLDER + ")."));

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("This folder is a root of the tree and cannot be moved: a root"
                        + " stays at the top level (folder ID " + FOLDER + ")."))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.instance").value(MOVE_URI));
    }

    @Test
    void aCounterOutOfDateAnswers409WithTheGuardSentenceBuiltWhereEveryOtherWriteBuildsIt() throws Exception {
        when(service.moveFolder(FOLDER, TARGET, 3L, "notenodedemo")).thenThrow(new StaleRevisionException(
                "This folder has been changed by someone else since it was last seen: the move was refused."));

        mvc().perform(patch(MOVE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(
                        "This folder has been changed by someone else since it was last seen: the move was refused."));
    }

    @Test
    void eachPathHalfThatIsNotAnIdentifierIsRefusedWithTheValueSentAndTheHalfNamedIsTheHalfThatFailed()
            throws Exception {
        mvc().perform(patch("/notenodes/not-a-uuid/move/" + TARGET)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"));

        mvc().perform(patch("/notenodes/" + FOLDER + "/move/not-a-uuid-either")
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid-either"));

        // And the identifier-shaped value that names no row is NOT the same case: it reaches the service and comes back
        // 404, which is the pair the two rows above exist to keep apart.
        when(service.moveFolder(NOT_A_UUID, TARGET, 3L, "notenodedemo")).thenReturn(null);

        mvc().perform(patch("/notenodes/" + NOT_A_UUID + "/move/" + TARGET)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Node with ID " + NOT_A_UUID
                        + " not found or parent folder not found " + TARGET + "."));

        verify(service, never()).moveFolder(eq(FOLDER), any(), any(), any());
    }

    @Test
    void aCallerWhoseCredentialsNameNobodyIsRefused401AndAStorageFailureUnderneathIsRefused500() throws Exception {
        when(service.moveFolder(FOLDER, TARGET, 3L, null)).thenThrow(new UnauthorizedException(
                "A folder move records who made it: the credentials this request arrived with name no user."));

        mvc().perform(patch(MOVE_URI).principal(bearerWithoutAName()).contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(
                        "A folder move records who made it: the credentials this request arrived with name no user."));

        doThrow(new StorageFailureException("An error occurred while moving folder " + FOLDER
                + ": the connection closed mid-write", new IllegalStateException("the cause this application keeps")))
                .when(service).moveFolder(FOLDER, TARGET, 3L, "notenodedemo");

        mvc().perform(patch(MOVE_URI).principal(bearer("notenodedemo")).contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value(
                        "An error occurred while moving folder " + FOLDER + ": the connection closed mid-write"));
    }
}
