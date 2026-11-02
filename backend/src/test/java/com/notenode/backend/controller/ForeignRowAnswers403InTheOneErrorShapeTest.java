package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteNodeService;
import com.notenode.backend.service.NoteService;

/**
 * P5.1 row 5 commit 5 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q2, your word "All recommended"): THE 403 A CLIENT
 * ACTUALLY SEES. The refusal itself is built in {@code service/OwnershipGuard}, the mapping lives in
 * {@code web/ApiProblemAdvice#handleForeignRow}, and this file is the pin that joins them at an address: 403,
 * {@code application/problem+json}, the refusing sentence VERBATIM in {@code detail}, and {@code title} / {@code status}
 * / {@code instance} left to the framework - the shape every other failure of this application already answers in.
 *
 * WHY THIS IS ITS OWN FILE AND ITS OWN ROW. The service tests of this commit
 * ({@code NoteServiceTest}, {@code NoteNodeServiceTest}, {@code NoteNodeMoveServiceTest},
 * {@code NoteVersionRestoreServiceTest}) pin WHICH row is refused and WHEN, and {@code OwnershipGuardTest} pins the
 * sentence. None of them can pin what a bearer call gets back, and Q2 was decided with a STATUS on it - 403 for a row
 * that exists and is not yours, 404 staying no-such-row, 409 staying wrong-counter. A status decision with no shape
 * attached to it is a status decision nobody can check, so it is checked here.
 *
 * THE HARNESS, and what it can and cannot prove. {@code MockMvcBuilders.standaloneSetup} over the real controller with
 * {@code ApiProblemAdvice} installed by hand (standaloneSetup does not pick up a {@code @RestControllerAdvice} on its
 * own - measured in P5.9 commit C1, and named in {@code NoteControllerTest}), the paged resolver in by hand, and the
 * service MOCKED to throw the refusal the guard throws. It proves what the controller and the advice answer together for
 * a thrown {@link ForeignRowException}. What it does NOT prove: that a live request reaches that throw - the guard
 * judging a live row, the SQL half of the filter, and the 403 as the running process answers it all wait on the restart
 * docs/P5.1-PLAN.md section 0.2 item 1 names as the owner's, and on the snapshot pair that cannot be read before it.
 * The role gate's own 403 ({@code web/NotAuthorizedAccessDeniedHandler}, filter-chain half) is a DIFFERENT 403 and never
 * reaches this class; {@code NotAuthorizedAccessDeniedHandlerTest} pins that one.
 *
 * WHAT Q2 REFUSED TO FOLD, pinned as three answers side by side at the same address: 403 (not yours), 409 (the counter
 * moved), 404 (no such row). Item 26 spent a phase making "bad identifier" and "no such row" distinguishable enough to
 * pin in {@code p5.38badidshape}, and the last two rows below are the half that says this handler did not disturb them.
 */
class ForeignRowAnswers403InTheOneErrorShapeTest {

    private static final UUID NOTE_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID NODE_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    /** The caller the credentials of every request below carry - the account that owns 14 notes and all 7 folders. */
    private static final String CALLER = "notenodedemo";

    /** The other real account (docs/P5.1-PLAN.md ASK 1), whose name must NEVER reach a caller in a refusal. */
    private static final String FOREIGNER = "notenodeallowed";

    private static final String NOTE_DELETE_URI = "/notes/" + NOTE_ID;
    private static final String NODE_DELETE_URI = "/notenodes/" + NODE_ID;

    /** The sentences `service/OwnershipGuard` builds, pinned here as the strings a client is meant to read. */
    private static final String NOTE_SENTENCE = "This note belongs to another account: the delete was refused.";
    private static final String FOLDER_SENTENCE = "This folder belongs to another account: the delete was refused.";

    private static Authentication caller(String preferredUsername) {
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", "11111111-1111-1111-1111-111111111111");
        claims.put("preferred_username", preferredUsername);
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-01T20:00:00Z"), Instant.parse("2026-11-01T20:05:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), claims), List.of());
    }

    private static MockMvc noteMvc(NoteService service) {
        // The same harness every other controller test of this suite uses: the REAL controller, its service mocked and
        // injected through the field the shipped class declares, ApiProblemAdvice installed (standaloneSetup does not do
        // that on its own) and the paged resolver in by hand. See com.notenode.backend.HarnessPageable.
        return com.notenode.backend.HarnessPageable.noteMvc(service);
    }

    private static MockMvc nodeMvc(NoteNodeService service) {
        return com.notenode.backend.HarnessPageable.nodeMvc(service);
    }

    /** A note service whose every write answers the ownership refusal, whatever it is asked. */
    private static NoteService noteServiceRefusingWith(String sentence) {
        NoteService service = mock(NoteService.class);
        when(service.deleteNoteById(any(UUID.class), anyLong(), anyString())).thenThrow(new ForeignRowException(sentence));
        when(service.renameNoteTitle(any(UUID.class), anyString(), anyLong(), anyString()))
                .thenThrow(new ForeignRowException(sentence));
        return service;
    }

    private static NoteNodeService nodeServiceRefusingWith(String sentence) {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.deleteNodeById(any(UUID.class), anyLong(), anyString()))
                .thenThrow(new ForeignRowException(sentence));
        return service;
    }

    // ---------------------------------------------------------------------------------------------

    /**
     * THE 403, ON THE NOTE SIDE. Four fields and no more: the sentence verbatim in {@code detail}, {@code status} 403,
     * {@code title} the framework's own word for 403, {@code instance} the address the caller was standing on - and no
     * {@code type}, which none of this application's refusals carries.
     */
    @Test
    void aNoteThatIsNotYoursAnswers403WithTheRefusingSentenceInTheSharedShape() throws Exception {
        MvcResult result = noteMvc(noteServiceRefusingWith(NOTE_SENTENCE))
                .perform(delete(NOTE_DELETE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.title").value("Forbidden"))
                .andExpect(jsonPath("$.instance").value(NOTE_DELETE_URI))
                .andExpect(jsonPath("$.detail").value(NOTE_SENTENCE))
                .andExpect(jsonPath("$.type").doesNotExist())
                // Nothing else travels: no owner name, no identifier list, no stack, no timestamp.
                .andExpect(jsonPath("$.ownerId").doesNotExist())
                .andExpect(jsonPath("$.error").doesNotExist())
                .andExpect(jsonPath("$.path").doesNotExist())
                .andExpect(jsonPath("$.timestamp").doesNotExist())
                .andReturn();

        String body = result.getResponse().getContentAsString();
        assertFalse(body.contains(FOREIGNER), "the body must not read a name out of the row: " + body);
        assertFalse(body.contains(CALLER), "nor repeat the caller's own name back at them: " + body);
    }

    /**
     * THE 403, ON THE FOLDER SIDE - the same handler answering the other table's subject, in the other table's word.
     * Pinned because {@code OwnershipGuard} is one rule with two methods and a shape that only half the addresses wear
     * is the same defect {@code p5.38badidshape} was closed for.
     */
    @Test
    void aFolderThatIsNotYoursAnswersTheSame403ShapeWithItsOwnSubjectNamed() throws Exception {
        nodeMvc(nodeServiceRefusingWith(FOLDER_SENTENCE))
                .perform(delete(NODE_DELETE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"revision\":0}"))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.title").value("Forbidden"))
                .andExpect(jsonPath("$.instance").value(NODE_DELETE_URI))
                .andExpect(jsonPath("$.detail").value(FOLDER_SENTENCE))
                .andExpect(jsonPath("$.type").doesNotExist());
    }

    /**
     * THE FIFTH WRITE, PINNED IN THE SAME SHAPE (2026-11-01 ~22:1x, docs/P5.1-PLAN.md section 10 ruling 1, the owner's
     * word "Refuse"): {@code POST /notenodes} naming an identifier the database HAS and another account OWNS answers 403
     * like every other guarded write, with its own ACTION in the sentence. What this row also pins is what it is NOT:
     * the same address naming an identifier the database does NOT have keeps its 400 ({@code
     * NoteNodeControllerTest#postNotenodesRefusesWithA400WhenTheBodyNamesAnIdentifierTheDatabaseDoesNotHave}), so "no
     * such row" and "not your row" stay two answers at one address.
     */
    @Test
    void aFolderCreateNamingAnotherAccountsIdentifierAnswersTheSame403WithTheCreateNamed() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.insertNoteNode(any(NoteNode.class), anyString()))
                .thenThrow(new ForeignRowException("This folder belongs to another account: the create was refused."));

        MvcResult result = nodeMvc(service).perform(post("/notenodes").principal(caller(CALLER))
                        .contentType("application/json")
                        .content("{\"id\":\"" + NODE_ID + "\",\"name\":\"Mine Now\"}"))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.title").value("Forbidden"))
                .andExpect(jsonPath("$.instance").value("/notenodes"))
                .andExpect(jsonPath("$.detail").value("This folder belongs to another account: the create was refused."))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andReturn();

        String body = result.getResponse().getContentAsString();
        assertFalse(body.contains(FOREIGNER), "the create's refusal names no stored owner either: " + body);
    }

    /** The rename half, so the sentence a client reads is the ACTION they attempted and not a generic "write". */
    @Test
    void aRenameOfAnotherAccountNoteNamesItsOwnActionInTheSame403Shape() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.renameNoteTitle(any(UUID.class), anyString(), anyLong(), anyString()))
                .thenThrow(new ForeignRowException("This note belongs to another account: the rename was refused."));

        noteMvc(service).perform(patch("/notes/" + NOTE_ID + "/rename").principal(caller(CALLER))
                        // The body names the key `dto/RenameRequest` actually declares (newTitle, @NotBlank): a body sent
                        // under another key is refused 400 by @Valid before the service is ever called, so this row would
                        // pin the framework's answer instead of the guard's.
                        .contentType("application/json").content("{\"newTitle\":\"Mine Now\",\"revision\":5}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("This note belongs to another account: the rename was refused."))
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.instance").value("/notes/" + NOTE_ID + "/rename"));
    }

    /**
     * THE THREE ANSWERS KEPT APART, at one address and in one body shape (Q2's "404 stays no-such-row, 409 stays
     * wrong-counter"). Same URI, same credentials, same four fields - and three different statuses, so a caller can tell
     * a row they may not write from a row that moved from a row that is not there. Pinned because the folding Q2
     * REJECTED is exactly the folding this handler could have caused.
     */
    @Test
    void theRefusalOfAForeignRowIsNotTheRefusalOfAStaleCounterAndNotTheAnswerOfAnAbsentRow() throws Exception {
        NoteService foreign = noteServiceRefusingWith(NOTE_SENTENCE);
        NoteService stale = mock(NoteService.class);
        when(stale.deleteNoteById(any(UUID.class), anyLong(), anyString())).thenThrow(new StaleRevisionException(
                "This note has been changed by someone else since it was last seen: the delete was refused."));
        NoteService absent = mock(NoteService.class);
        when(absent.deleteNoteById(any(UUID.class), anyLong(), anyString())).thenReturn(false);

        noteMvc(foreign).perform(delete(NOTE_DELETE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value(NOTE_SENTENCE))
                .andExpect(jsonPath("$.title").value("Forbidden"));

        noteMvc(stale).perform(delete(NOTE_DELETE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title").value("Conflict"))
                .andExpect(jsonPath("$.detail").value(
                        "This note has been changed by someone else since it was last seen: the delete was refused."));

        noteMvc(absent).perform(delete(NOTE_DELETE_URI).principal(caller(CALLER)).contentType("application/json")
                        .content("{\"revision\":3}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Note with ID " + NOTE_ID + " not found."));
    }

    /**
     * THE ROLE GATE AND THE ROW GUARD ARE DIFFERENT REFUSALS, and this file says which one an address of this class
     * answers: credentials that name nobody never reach a row. {@code CallerLogin.loginOf} answers null, the service
     * answers its own 401 ("records who made it"), and {@code ForeignRowException} is never asked - the guard's own
     * refusal of a nameless caller is the last thing on a path that gets that far.
     */
    @Test
    void credentialsThatNameNobodyAreRefusedByTheNameRuleBeforeAnyOwnershipQuestionIsAsked() throws Exception {
        // The shipped service's own first line, run by the mock the way `NoteControllerTest` runs it for every write of
        // this API: the name is judged before the row is, so a caller the credentials do not name never reaches a row.
        NoteService service = mock(NoteService.class);
        when(service.deleteNoteById(any(UUID.class), any(), any()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(2), "note", "delete"));

        noteMvc(service).perform(delete(NOTE_DELETE_URI).principal(new TestingAuthenticationToken("no-claims-principal",
                        "credentials-not-used", List.of())).contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("Unauthorized"))
                .andExpect(jsonPath("$.instance").value(NOTE_DELETE_URI))
                .andExpect(jsonPath("$.detail").value(
                        "A note delete records who made it: the credentials this request arrived with name no user."));
    }
}
