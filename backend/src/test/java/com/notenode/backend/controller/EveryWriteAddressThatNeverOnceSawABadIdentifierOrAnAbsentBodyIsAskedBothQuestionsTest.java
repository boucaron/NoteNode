package com.notenode.backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.HarnessPageable;
import com.notenode.backend.exception.TreeHasNoRootException;
import com.notenode.backend.model.Note;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.MoveOutcome;
import com.notenode.backend.service.NoteNodeService;
import com.notenode.backend.service.NoteService;
import com.notenode.backend.service.NoteVersionRestoreService;
import com.notenode.backend.service.RestoreOutcome;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group D - the three write addresses that had never been asked the two questions every neighbour of
 * theirs had been asked: "what if the path half is not an identifier" and "what if the body is not there at all".
 *
 * THE LINES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt`:
 *  - `controller/NoteController.java` **379-382** (the DELETE path's `catch (IllegalArgumentException)`, which its own
 *    `UUID.fromString` at line 361 raises because that path variable IS a String).
 *  - **416** and **457** (the `body == null` half of the restore's and the move's counter claim - `@RequestBody
 *      (required = false)` means the handler really can be reached with no body at all).
 *  - **431-433** (`TreeHasNoRootException` -> 409 with the service's sentence).
 *  - **458**, **461**, **475**, **477** (a move the service answered `null` -> 404 naming BOTH ids, and the
 *    `catch (ResponseStatusException e) { throw e; }` that refusal then travels through).
 *  - **486-488** (the move's `catch (IllegalArgumentException)`).
 *  - `controller/NoteNodeController.java` **215** (the `body == null` half of the folder delete) and **238-240** (its
 *    bad-identifier refusal).
 *  - `controller/NoteVersionRestoreController.java` **99** (the same `body == null` half) and **118-120**.
 *
 * ONE PLANNING CLAIM IN `docs/LEFTOVERS-PLAN.md` section 13 AND IN THE LEDGER BLOCK THAT PUT ASK 93 WAS WRONG, and it
 * is measured here rather than inherited (G19): that plan names lines **118-120** of `NoteVersionRestoreController` as
 * reached "via `parseOrRefuse`". It cannot be. The shipped helper at line 131-137 catches the
 * `IllegalArgumentException` itself and re-raises it as a `ResponseStatusException` at line 135, so a bad path half
 * reaches the controller's line 114 (`catch (ResponseStatusException e) { throw e; }`) and never line 118 - which is
 * what `NoteVersionRestoreControllerTest` line 251 already proves, green, for both path halves. The only way line 118
 * is reached at all is an `IllegalArgumentException` that comes from INSIDE the try - from the service - and that is
 * the row this file writes for it, with the injection named where it happens. If the coverage reading after the run
 * still leaves 118-120 uncovered, that is recorded as a remainder, not papered over.
 *
 * WHAT IS NOT IN THE ROOM, said before any of it is read (the same three sentences `NoteControllerTest` lines 44-48
 * and `NoteVersionRestoreControllerTest` lines 44-48 state): `standaloneSetup` runs NO filter chain, so the role gate of
 * row 9 is absent and a request here is authenticated because this file hands it a principal; no database is involved,
 * so no foreign key, no trigger, no history row and no attachment row is proven here.
 */
class EveryWriteAddressThatNeverOnceSawABadIdentifierOrAnAbsentBodyIsAskedBothQuestionsTest {

    private static final String CALLER = "notenodedemo";
    private static final String NOTE_ID = "b0c1d2e3-4f50-4a1b-9c8d-1e2f3a4b5c6d";
    private static final String PARENT_ID = "c1d2e3f4-5a61-4b2c-8d9e-2f3a4b5c6d7e";
    private static final String VERSION_ID = "d2e3f4a5-6b71-4c3d-9e0f-3a4b5c6d7e8f";
    private static final String NODE_ID = "e3f4a5b6-7c81-4d4e-8f0a-4b5c6d7e8f90";

    /** A bearer call, the way the shape and smoke scripts make one: a Jwt principal carrying a preferred_username. */
    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> tokenClaims = new LinkedHashMap<>();
        tokenClaims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-05T10:00:00Z"), Instant.parse("2026-11-05T11:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    private static Note note() {
        Note note = new Note();
        note.setId(UUID.fromString(NOTE_ID));
        note.setTitle("Title");
        note.setContent("body");
        note.setParentNotenodeId(UUID.fromString(PARENT_ID));
        note.setActive(Boolean.TRUE);
        note.setOwnerId(CALLER);
        note.setRevision(0L);
        note.setCreateDate(LocalDateTime.of(2026, 11, 5, 10, 15, 0));
        return note;
    }

    private static MockMvc versionRestoreMvc(NoteVersionRestoreService service) {
        return MockMvcBuilders.standaloneSetup(new NoteVersionRestoreController(service))
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    /**
     * LINES 379-382. This address takes its path half AS A STRING (line 356 `@PathVariable String noteId`) and turns it
     * by hand at line 361, so a malformed identifier is this method's own `IllegalArgumentException` and its own 400 -
     * unlike `moveNote` below, whose path halves are typed `UUID` and are converted by Spring before the method body
     * runs. The service is never asked.
     */
    @Test
    void aNoteDeleteOnABadIdentifierIsRefusedByTheAddressThatParsesItAndTheServiceIsNeverAsked() throws Exception {
        NoteService service = mock(NoteService.class);

        HarnessPageable.noteMvc(service).perform(delete("/notes/not-a-uuid").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"))
                .andExpect(jsonPath("$.instance").value("/notes/not-a-uuid"));

        verify(service, never()).deleteNoteById(any(), any(), any());
    }

    /**
     * LINES 238-240, the folder twin of the row above: `@PathVariable String nodeId` (line 205) and the hand parse at
     * line 210. Same sentence, same 400, service never asked.
     */
    @Test
    void aFolderDeleteOnABadIdentifierIsRefusedByTheAddressThatParsesItAndTheServiceIsNeverAsked() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);

        HarnessPageable.nodeMvc(service).perform(delete("/notenodes/not-a-uuid").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"));

        verify(service, never()).deleteNodeById(any(), any(), any());
    }

    /**
     * LINE 416, the `body == null` half: a restore asked with NO body at all. The ternary hands the service a null
     * counter (and the service's `RevisionGuard.required` answers that with its own 400 sentence, which
     * `NoteControllerTest` already pins) - what this row pins is that the ADDRESS passes null rather than a 0 it made
     * up, and that a body-less PATCH reaches the handler instead of a framework complaint.
     */
    @Test
    void aRestoreAskedWithNoBodyHandsTheServiceANullCounterAndNotAZeroItInvented() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.restoreNoteById(eq(UUID.fromString(NOTE_ID)), eq(null), eq(CALLER)))
                .thenReturn(RestoreOutcome.alreadyActive(note()));

        HarnessPageable.noteMvc(service).perform(patch("/notes/" + NOTE_ID + "/restore").principal(caller(CALLER)))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        verify(service).restoreNoteById(UUID.fromString(NOTE_ID), null, CALLER);
    }

    /**
     * LINE 457, the same half on the move. The path halves here ARE typed `UUID` (lines 442-443), so Spring converts
     * them - which is why the bad-identifier row below is driven from the service and not from the path.
     */
    @Test
    void aMoveAskedWithNoBodyHandsTheServiceANullCounterAndNotAZeroItInvented() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.moveNote(UUID.fromString(NOTE_ID), UUID.fromString(PARENT_ID), null, CALLER))
                .thenReturn(MoveOutcome.moved(note()));

        HarnessPageable.noteMvc(service)
                .perform(patch("/notes/" + NOTE_ID + "/move/" + PARENT_ID).principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(NOTE_ID));

        verify(service).moveNote(UUID.fromString(NOTE_ID), UUID.fromString(PARENT_ID), null, CALLER);
    }

    /**
     * LINE 215, the folder twin of both rows above: `DELETE /notenodes/{nodeId}` with no body at all. 200 with the
     * String body this address has always answered, and the counter the service was handed is null.
     */
    @Test
    void aFolderDeleteAskedWithNoBodyHandsTheServiceANullCounterAndStillAnswersItsStringBody() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.deleteNodeById(UUID.fromString(NODE_ID), null, CALLER)).thenReturn(true);

        HarnessPageable.nodeMvc(service).perform(delete("/notenodes/" + NODE_ID).principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(content().string("Node with ID " + NODE_ID + " deleted successfully."));

        verify(service).deleteNodeById(UUID.fromString(NODE_ID), null, CALLER);
    }

    /**
     * LINE 99, the same half on the saved-version restore. This controller's own test file
     * (`NoteVersionRestoreControllerTest`) sends a `{"revision":3}` body in EVERY one of its rows, which is why the
     * number said this half had never been taken.
     */
    @Test
    void aVersionRestoreAskedWithNoBodyHandsTheServiceANullCounterAndIsAnsweredTheWayItIsAnsweredWithOne()
            throws Exception {
        NoteVersionRestoreService service = mock(NoteVersionRestoreService.class);
        when(service.restoreVersion(UUID.fromString(NOTE_ID), UUID.fromString(VERSION_ID), null, CALLER))
                .thenReturn(RestoreOutcome.alreadyCurrent(note()));

        versionRestoreMvc(service)
                .perform(patch("/notes/" + NOTE_ID + "/restoreVersion/" + VERSION_ID).principal(caller(CALLER)))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));

        verify(service).restoreVersion(UUID.fromString(NOTE_ID), UUID.fromString(VERSION_ID), null, CALLER);
    }

    /**
     * LINES 431-433: a restore the service refused because the caller owns no active root to file a parentless note
     * under. 409, the service's own sentence in `detail`, cause kept - the controller invents nothing.
     */
    @Test
    void aRestoreRefusedForNoRootOfItsOwnIs409CarryingTheServiceSentenceCharacterForCharacter() throws Exception {
        NoteService service = mock(NoteService.class);
        String sentence = "You own no root folder to bring this note back under, so it cannot be restored: create a "
                + "folder first.";
        when(service.restoreNoteById(UUID.fromString(NOTE_ID), 0L, CALLER))
                .thenThrow(new TreeHasNoRootException(sentence));

        HarnessPageable.noteMvc(service).perform(patch("/notes/" + NOTE_ID + "/restore").principal(caller(CALLER))
                        .contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.detail").value(sentence));
    }

    /**
     * LINES 458, 461, 475 AND 477 IN ONE ROW. A move the service answered `null` for - no note row, or no parent row -
     * is this address's own 404, and the sentence names BOTH identifiers because "which half was missing" is a fact the
     * caller cannot recover from anything else. Then it travels out through the `catch (ResponseStatusException e)` at
     * line 475, which hands it on untouched (line 477) so the `IllegalArgumentException` catch underneath cannot
     * re-describe a refusal about data as a UUID failure.
     */
    @Test
    void aMoveTheServiceAnswersWithNothingIsTheFourOhFourThatNamesBothIdsAndLeavesThroughItsOwnCatch()
            throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.moveNote(UUID.fromString(NOTE_ID), UUID.fromString(PARENT_ID), 0L, CALLER)).thenReturn(null);

        HarnessPageable.noteMvc(service).perform(patch("/notes/" + NOTE_ID + "/move/" + PARENT_ID)
                        .principal(caller(CALLER)).contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Note with ID " + NOTE_ID
                        + " not found or parent not found " + PARENT_ID + "."));
    }

    /**
     * LINES 486-488, DRIVEN FROM THE MOCKED SERVICE, and the reason is measured, not stylistic: this address's path
     * halves are typed `UUID` (lines 442-443), so a malformed path never reaches this catch at all - Spring refuses it
     * during argument conversion. What CAN reach it is an `IllegalArgumentException` raised inside the try, and the only
     * inside the try a test can drive is the service call. The 400 it answers names both identifiers, which is the fact
     * line 487 logs server-side and line 488-489 carries client-side.
     */
    @Test
    void aMoveWhoseServiceRaisesAnIllegalArgumentExceptionIsRefusedWithBothIdsAndIsNotCalledAFourOhFour()
            throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.moveNote(UUID.fromString(NOTE_ID), UUID.fromString(PARENT_ID), 0L, CALLER))
                .thenThrow(new IllegalArgumentException("injected by this test: a value inside the write was not an id"));

        HarnessPageable.noteMvc(service).perform(patch("/notes/" + NOTE_ID + "/move/" + PARENT_ID)
                        .principal(caller(CALLER)).contentType("application/json").content("{\"revision\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Invalid noteId UUID format: " + NOTE_ID
                        + " newParentUUID format: " + PARENT_ID));
    }

    /**
     * LINES 118-120, and this row exists because the plan's own route to them does not work (see the header): the
     * helper refuses a bad path half as a `ResponseStatusException`, so the only way into this catch is an
     * `IllegalArgumentException` from inside the try. It is injected into the mocked service here. What the shipped
     * code then does is worth stating on its own: an unchecked failure of the write is answered 400 with the NOTE
     * identifier named - not the value that caused it, and not 500 - which is what line 120 says and what this row
     * measures rather than endorses.
     */
    @Test
    void aVersionRestoreWhoseServiceRaisesAnIllegalArgumentExceptionIsRefused400NamingTheNoteHalfOnly()
            throws Exception {
        NoteVersionRestoreService service = mock(NoteVersionRestoreService.class);
        when(service.restoreVersion(UUID.fromString(NOTE_ID), UUID.fromString(VERSION_ID), 3L, CALLER))
                .thenThrow(new IllegalArgumentException("injected by this test, not by the database"));

        versionRestoreMvc(service).perform(patch("/notes/" + NOTE_ID + "/restoreVersion/" + VERSION_ID)
                        .principal(caller(CALLER)).contentType("application/json").content("{\"revision\":3}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: " + NOTE_ID));
    }

    /**
     * THE NAME THAT MUST TRAVEL, pinned once so the rows above are known to be reading the credentials and not a
     * constant: every service call above is verified with `CALLER`, the `preferred_username` of the principal
     * `caller(...)` put on the request, read out by `service/CallerLogin#loginOf`.
     *
     * MEASURED, NOT ASSUMED (the first run of this file refused what I had written here): a bearer principal that
     * carries `sub` and NO `preferred_username` does NOT read as nobody. `CallerLogin#loginOf` falls back to the
     * subject claim at line 96, so it answers the `sub`. The name nobody is a principal whose claims name nothing at
     * all - which is what the third line below hands it, and what the shipped `requireName` then refuses as a 401.
     */
    @Test
    void theCallerEveryOneOfTheseRowsVerifiesIsTheNameTheCredentialsCarryAndNotAStringTheTestWrote() {
        org.junit.jupiter.api.Assertions.assertEquals(CALLER,
                CallerLogin.loginOf(caller(CALLER)),
                "the same read the shipped addresses do, run once here so `eq(CALLER)` in the rows above means the"
                        + " principal and not a coincidence");

        org.junit.jupiter.api.Assertions.assertEquals("11111111-1111-1111-1111-111111111111",
                CallerLogin.loginOf(caller(null)),
                "MEASURED FALLBACK, line 96: when the claims name no `preferred_username`, the `sub` claim IS the"
                        + " name a write of this application would record - stated here because the rows above read"
                        + " like a name coming from a login and it can also come from a token's subject");

        org.junit.jupiter.api.Assertions.assertNull(
                CallerLogin.loginOf(new org.springframework.security.authentication
                        .TestingAuthenticationToken("no-claims-principal", "credentials-not-used", List.of())),
                "a principal that is not an OidcUser and not a Jwt carries no claims at all, and that is the case"
                        + " `CallerLogin.requireName` refuses as a 401 with its own sentence");
    }
}
