package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.Note;
import com.notenode.backend.service.NoteVersionRestoreService;
import com.notenode.backend.service.RestoreOutcome;
import com.notenode.backend.service.RevisionGuard;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8): the NEW address this row was ruled to have -
 * `PATCH /notes/{noteId}/restoreVersion/{savedVersionId}` - witnessed at the MVC layer, over the REAL controller with
 * its service mocked and `web/ApiProblemAdvice` installed through `setControllerAdvice` (standaloneSetup does not put
 * the advice there on its own; that is measured, and it is what makes the pins below describe this application rather
 * than the harness).
 *
 * WHAT IS NOT IN THE ROOM, said before any of it is read, the way `controller/AuthControllerTest` and
 * `controller/NoteControllerTest` say it: standaloneSetup runs NO filter chain, so `ExceptionTranslationFilter` and the
 * role gate of row 9 (`config/SecurityConfig`) are absent - a request built here is authenticated because this file
 * hands it a principal, not because anything checked it. No database is involved, so no foreign key, no trigger, no
 * history row and no attachment row is proven here either.
 *
 * WHAT IS PINNED: the one address and its verb; that the name stored is the name the CALLER'S OWN CREDENTIALS carry
 * (your answer 2 of this row's seven opening questions, read through `service/CallerLogin` and handed to the service -
 * never a value the body could supply); the three success shapes (200 with the row, 204 with nothing, and the 404 about
 * a note that is not there); that every refusal of this address reaches the one `application/problem+json` shape with
 * the refusing site's own sentence in `detail`; that a refusal of a body that named no counter and of a row that moved
 * are built by `service/RevisionGuard` and not written afresh here; and that a path half which is not an identifier is
 * refused with the value the caller actually sent, without the service being called at all.
 */
class NoteVersionRestoreControllerTest {

    private static final String RESTORE_URI = "/notes/aaaaaa08-0000-0000-0000-000000000008/restoreVersion/"
            + "eeeeeeee-0000-0000-0000-000000000001";

    private static final java.util.UUID NOTE_ID =
            java.util.UUID.fromString("aaaaaa08-0000-0000-0000-000000000008");
    private static final java.util.UUID VERSION_ID =
            java.util.UUID.fromString("eeeeeeee-0000-0000-0000-000000000001");

    private static final Instant NOW = Instant.parse("2026-10-30T13:00:00Z");
    private static final Instant LATER = Instant.parse("2026-10-30T14:00:00Z");

    private NoteVersionRestoreService service = mock(NoteVersionRestoreService.class);

    private MockMvc mvc() {
        return MockMvcBuilders.standaloneSetup(new NoteVersionRestoreController(service))
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    /** The restored row, as the service hands it back: the saved text, the counter the row now carries, the who. */
    private static Note restoredNote() {
        Note note = new Note();
        note.setId(NOTE_ID);
        note.setTitle("Old title");
        note.setContent("text from the saved version");
        note.setParentNotenodeId(java.util.UUID.fromString("88888888-8888-8888-8888-888888888888"));
        note.setActive(Boolean.TRUE);
        note.setRevision(4L);
        note.setLastChangedBy("notenodedemo");
        note.setLastChangedAt(OffsetDateTime.parse("2026-10-30T14:20:00+01:00"));
        return note;
    }

    /** A bearer call, the way the shape and smoke scripts make one: a Jwt principal carrying a preferred_username. */
    private static JwtAuthenticationToken bearer(String preferredUsername) {
        Map<String, Object> tokenClaims = new java.util.LinkedHashMap<>();
        tokenClaims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here", NOW, LATER,
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    // ---------------------------------------------------------------------------------------------

    @Test
    void aVersionRestoreWritesTheRowAndAnswersTheNoteTheRowHasBecome() throws Exception {
        when(service.restoreVersion(NOTE_ID, VERSION_ID, 3L, "notenodedemo"))
                .thenReturn(RestoreOutcome.restored(restoredNote()));

        mvc().perform(patch(RESTORE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(NOTE_ID.toString()))
                .andExpect(jsonPath("$.title").value("Old title"))
                .andExpect(jsonPath("$.content").value("text from the saved version"))
                // The counter the ROW now carries, which is the number the browser adopts for its next write.
                .andExpect(jsonPath("$.revision").value(4))
                .andExpect(jsonPath("$.lastChangedBy").value("notenodedemo"))
                .andExpect(jsonPath("$.active").value(true));

        verify(service).restoreVersion(NOTE_ID, VERSION_ID, 3L, "notenodedemo");
    }

    @Test
    void theWhoIsReadOffTheCallersOwnCredentialsAndIsNeverSomethingTheBodyCanSupply() throws Exception {
        when(service.restoreVersion(any(), any(), any(), any())).thenReturn(RestoreOutcome.restored(restoredNote()));

        // The body below names a name of its own. It changes nothing: the name this address stores comes from the
        // credentials, and `RevisionRequest` has no key for a name at all - so the caller cannot stamp its own choice.
        mvc().perform(patch(RESTORE_URI)
                        .principal(bearer("real-caller"))
                        .contentType("application/json")
                        .content("{\"revision\":3,\"restoredBy\":\"whoever-the-body-wants\"}"))
                .andExpect(status().isOk());

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        verify(service).restoreVersion(eq(NOTE_ID), eq(VERSION_ID), eq(3L), who.capture());
        assertEquals("real-caller", who.getValue());
    }

    @Test
    void aBearerTokenNamingNoPreferredUsernameStillNamesItsCallerByItsSubject() throws Exception {
        when(service.restoreVersion(any(), any(), any(), any())).thenReturn(RestoreOutcome.restored(restoredNote()));

        mvc().perform(patch(RESTORE_URI)
                        .principal(bearer(null))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isOk());

        ArgumentCaptor<String> who = ArgumentCaptor.forClass(String.class);
        verify(service).restoreVersion(eq(NOTE_ID), eq(VERSION_ID), eq(3L), who.capture());
        assertEquals("11111111-1111-1111-1111-111111111111", who.getValue());
    }

    @Test
    void aRequestWhoseCredentialsNameNobodyAtAllIsHandedOnAsNoNameAndTheServiceRefusesItWith401() throws Exception {
        // The principal here carries no claims at all, which is what `service/CallerLogin` answers null for. The 401 is
        // then the service's refusal, mapped by the advice - pinned rather than assumed, because this application may
        // not store a restore record with no name on it.
        when(service.restoreVersion(eq(NOTE_ID), eq(VERSION_ID), eq(3L), isNull()))
                .thenThrow(new UnauthorizedException("A version restore records who made it: the credentials this "
                        + "request arrived with name no user."));

        mvc().perform(patch(RESTORE_URI)
                        .principal(new TestingAuthenticationToken("no-claims-principal", "credentials-not-used",
                                List.of()))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(
                        "A version restore records who made it: the credentials this request arrived with name no user."));
    }

    @Test
    void aVersionThatIsAlreadyTheTextTheRowCarriesAnswers204WithNoBody() throws Exception {
        when(service.restoreVersion(NOTE_ID, VERSION_ID, 3L, "notenodedemo"))
                .thenReturn(RestoreOutcome.alreadyCurrent(restoredNote()));

        mvc().perform(patch(RESTORE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));
    }

    @Test
    void aNoteTheDatabaseDoesNotHaveIsAnsweredWithTheSentenceThisControllersNeighboursUse() throws Exception {
        when(service.restoreVersion(NOTE_ID, VERSION_ID, 3L, "notenodedemo")).thenReturn(null);

        mvc().perform(patch(RESTORE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Note with ID " + NOTE_ID + " not found."));
    }

    @Test
    void aSavedVersionTheDataCannotSupplyIsRefusedInThisApplicationsOneErrorShape() throws Exception {
        when(service.restoreVersion(NOTE_ID, VERSION_ID, 3L, "notenodedemo"))
                .thenThrow(new UnknownIdentifierException("A version restore must name a saved version of the note it "
                        + "writes: no saved version with ID " + VERSION_ID + " for note with ID " + NOTE_ID + "."));

        mvc().perform(patch(RESTORE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("A version restore must name a saved version of the note it "
                        + "writes: no saved version with ID " + VERSION_ID + " for note with ID " + NOTE_ID + "."))
                .andExpect(jsonPath("$.instance").value(RESTORE_URI));
    }

    @Test
    void aBodyNamingNoCounterIsRefusedByTheGuardsOwnSentenceNotByACopyOfIt() throws Exception {
        // The refusal is BUILT by RevisionGuard inside the stub, so what this pin reads is the sentence the one
        // place that writes refusals writes - the same string every other guarded write of both tables answers with,
        // with this address's own action word in it.
        when(service.restoreVersion(eq(NOTE_ID), eq(VERSION_ID), isNull(), eq("notenodedemo")))
                .thenAnswer(invocation -> RevisionGuard.required(null, "note", "version restore"));

        mvc().perform(patch(RESTORE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("A note version restore must name the revision it writes from: "
                        + "this request carries none."));
    }

    @Test
    void aRowThatMovedSinceTheCallerReadItIsRefused409WithTheGuardsSentence() throws Exception {
        when(service.restoreVersion(eq(NOTE_ID), eq(VERSION_ID), eq(3L), eq("notenodedemo")))
                .thenThrow(RevisionGuard.wroteNothing("note", "version restore"));

        mvc().perform(patch(RESTORE_URI)
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("This note has been changed by someone else since it was last "
                        + "seen: the version restore was refused."));
    }

    @Test
    void aPathHalfThatIsNotAnIdentifierIsRefusedWithTheValueTheCallerSentAndTheServiceIsNotCalled() throws Exception {
        mvc().perform(patch("/notes/aaaaaa08-0000-0000-0000-000000000008/restoreVersion/not-an-identifier")
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-an-identifier"));

        mvc().perform(patch("/notes/not-a-note/restoreVersion/eeeeeeee-0000-0000-0000-000000000001")
                        .principal(bearer("notenodedemo"))
                        .contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-note"));

        verify(service, never()).restoreVersion(any(), any(), any(), any());
    }
}
