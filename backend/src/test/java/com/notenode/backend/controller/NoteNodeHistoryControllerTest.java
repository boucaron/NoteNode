package com.notenode.backend.controller;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.model.NoteNodeHistory;
import com.notenode.backend.service.NoteNodeHistoryService;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * ==========================================================================================
 * GET /notenodesHistory/{nodeId} - the folder-history read address, built 2026-10-25 on the user's word ("let's do
 * the folder-history read side"). Piece B of the history line of work: Piece A fixed the chain the rows form and is
 * closed; this is the application's ability to READ those rows at all, which it did not have - there was no folder
 * history address in the application, and until now the folder side of the chain could only be read out of the
 * database by hand.
 *
 * THE HARNESS, AND ITS LIMITS SAID BEFORE ANY NUMBER IN THIS FILE IS READ. Same shape as NoteControllerTest and
 * NoteNodeControllerTest: standaloneSetup over the real controller, with ApiProblemAdvice installed through
 * setControllerAdvice - standaloneSetup does not pick the advice up by itself, which was measured in an earlier
 * piece of this phase - and the service MOCKED. Three consequences:
 *  1. NO FILTER CHAIN RUNS HERE. So the 401 an anonymous caller gets and the 403 a signed-in caller without the role
 *     gets are NOT evidenced in this file and are NOT claimed by it. They are the live readings' job.
 *  2. NO SQL RUNS HERE. So the newest-first order, the folder filter and the empty-list-for-an-unknown-folder answer
 *     are proven here only as far as a mocked service can mimic them. The order itself is proven by running the
 *     query text against the live database and then by reading the running application's answer - both readings are
 *     recorded in this piece's proof, not in this file.
 *  3. THE REAL ROWS ARE NOT READ HERE. The rows below are hand-built objects the mocked service is told to return.
 *     What the live table holds for a live folder is a different reading, taken off the stack.
 *
 * THE PRINTS follow the rule every other test file in this package follows: status, content type, byte count and the
 * raw body are printed off the response object BEFORE any assertion, so a failing pin cannot lose the measurement.
 * ==========================================================================================
 */
class NoteNodeHistoryControllerTest {

    private static final String ADDRESS = "/notenodesHistory/";
    private static final UUID FOLDER = UUID.fromString("46e2e155-c5c5-4945-9323-e2334c144ecd");
    private static final UUID ROOT = UUID.fromString("c0b38e2c-b7fb-49f9-a55d-68e876a00d2a");
    private static final UUID HISTORY_ROW_ONE = UUID.fromString("aaaaaa01-0000-0000-0000-000000000000");
    private static final UUID HISTORY_ROW_TWO = UUID.fromString("aaaaaa02-0000-0000-0000-000000000000");
    private static final UUID LINK = UUID.fromString("bbbbbb01-0000-0000-0000-000000000000");

    /**
     * P5.1 ROW 5 COMMIT 8 (2026-11-01, section 3.7 Q1/Q3/Q4): the caller every request of this file now arrives with,
     * spelled the way {@code NoteControllerTest} spells it so both halves of this harness read one caller the same way.
     * A stub that names {@code CALLER} is green only if the controller read that name off the principal this file put on
     * the request - which is the whole claim this address has to carry.
     */
    private static final String CALLER = "notenodedemo";

    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> tokenClaims = new LinkedHashMap<>();
        tokenClaims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-01T22:00:00Z"), Instant.parse("2026-11-02T22:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    /** Credentials that authenticate somebody and name nobody - {@code CallerLogin} answers null for that, and the
     *  statement the name lands in answers {@code owner_id = } a value nothing matches: an empty page, fail-closed. */
    private static TestingAuthenticationToken noNameAtAll() {
        return new TestingAuthenticationToken("no-claims-principal", "credentials-not-used", List.of());
    }

    private MockMvc mvcWith(NoteNodeHistoryService service) {
        NoteNodeHistoryController controller = new NoteNodeHistoryController();
        ReflectionTestUtils.setField(controller, "noteNodeHistoryService", service);
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                // P5.10: the `page` / `size` resolver must be put in by hand in a standalone harness - see
                // com.notenode.backend.HarnessPageable.
                .setCustomArgumentResolvers(com.notenode.backend.HarnessPageable.resolver())
                .build();
    }

    private static void measureFolderHistory(String label, MvcResult result) throws java.io.UnsupportedEncodingException {
        System.out.println("MEASURED_FOLDERHISTORY " + label
                + " | status=" + result.getResponse().getStatus()
                + " | contentType=" + result.getResponse().getContentType()
                + " | bytes=" + result.getResponse().getContentAsByteArray().length
                + " | body=" + result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    /** One history row, spelled the way the database spells a real one. */
    private static NoteNodeHistory row(UUID id, UUID folder, UUID parent, String name, String operation,
            UUID link, boolean active, LocalDateTime at) {
        NoteNodeHistory history = new NoteNodeHistory();
        history.setId(id);
        history.setNotenodeId(folder);
        history.setName(name);
        history.setParentId(parent);
        history.setOperation(operation);
        history.setVersionId(link);
        history.setActive(active);
        history.setCreateDate(at);
        return history;
    }

    /**
     * THE ANSWER THE PIECE WAS SPECIFIED WITH: the eight names, and nothing else. The link is spelled {@code versionId}
     * because that is the column's own name and the name the note history address already answers with - so the folder
     * answer and the note answer use one name for the same thing.
     */
    @Test
    void anExistingFolderAnswersItsSavedStatesWithTheEightNamesThisPieceNamed() throws Exception {
        // Three rows shaped like the three the live database really holds for the scratch folder created and removed on
        // 2026-10-25 (an insert, an update, a delete marked inactive), newest first, each older row naming the row that
        // replaced it and the newest row naming nothing. The identifiers and the dates are this test's own; the SHAPE and
        // the LINK DIRECTION are the live reading, taken with psql over the same table on the same day.
        NoteNodeHistoryService service = mock(NoteNodeHistoryService.class);
        when(service.getNoteNodeHistory(eq(FOLDER), any(), eq(CALLER))).thenReturn(new org.springframework.data.domain.PageImpl<>(
                List.of(
                        row(HISTORY_ROW_TWO, FOLDER, ROOT, "Folder renamed by the marking delete", "DELETE", null, true,
                                LocalDateTime.of(2026, 10, 25, 16, 40, 8, 446463000)),
                        row(HISTORY_ROW_ONE, FOLDER, ROOT, "Folder after a rename", "UPDATE", HISTORY_ROW_TWO, true,
                                LocalDateTime.of(2026, 10, 25, 16, 39, 49, 130526000)),
                        row(UUID.fromString("aaaaaa03-0000-0000-0000-000000000000"), FOLDER, ROOT, "Folder at creation",
                                "INSERT", HISTORY_ROW_ONE, true,
                                LocalDateTime.of(2026, 10, 25, 16, 39, 49, 34872000))),
                org.springframework.data.domain.PageRequest.of(0, 50), 3));

        mvcWith(service).perform(get(ADDRESS + FOLDER).principal(caller(CALLER)))
                .andDo((MvcResult result) -> measureFolderHistory("one folder, three states", result))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.content[0].id").value(HISTORY_ROW_TWO.toString()))
                .andExpect(jsonPath("$.content[0].notenodeId").value(FOLDER.toString()))
                .andExpect(jsonPath("$.content[0].name").value("Folder renamed by the marking delete"))
                .andExpect(jsonPath("$.content[0].parentId").value(ROOT.toString()))
                .andExpect(jsonPath("$.content[0].createDate").value("2026-10-25T16:40:08.446463"))
                .andExpect(jsonPath("$.content[0].active").value(true))
                .andExpect(jsonPath("$.content[0].operation").value("DELETE"))
                // MEASURED, not assumed: it is the NEWEST row whose link is empty, because a link names the state that
                // replaced the row it is written on. An empty link is written as null - not a guess, not a refusal.
                .andExpect(jsonPath("$.content[0].versionId").value(nullValue()))
                // ...and every older row names the row that replaced it, which is what makes the rows a chain.
                .andExpect(jsonPath("$.content[1].versionId").value(HISTORY_ROW_TWO.toString()))
                .andExpect(jsonPath("$.content[1].operation").value("UPDATE"))
                .andExpect(jsonPath("$.content[2].versionId").value(HISTORY_ROW_ONE.toString()))
                .andExpect(jsonPath("$.content[2].operation").value("INSERT"))
                // P5.10 (2026-10-29): the three states above are one PAGE of them, and the body says how many exist.
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.number").value(0));

        verify(service).getNoteNodeHistory(eq(FOLDER), any(), eq(CALLER));
    }

    /**
     * P5.1 ROW 5 COMMIT 8, THE HAND-DOWN THIS ADDRESS OWNS: the name the credentials carry reaches the service, and a
     * caller the credentials never named is handed down as {@code null} rather than as an invented name. Two accounts,
     * two names, one address - the read is asked about the same folder either way, and what differs is the name the
     * statement inherits its subject's owner through. What this file cannot prove is that the clause MATCHES: no SQL runs
     * here. That half is {@code repository/OwnerPredicateRuleTest} on the shipped statement text, and the SELECT-only run
     * of that same text against the live tables recorded in docs/P5.1-PLAN.md section 15.
     */
    @Test
    void theCredentialsNameReachTheServiceForOneFolderAndTheNamelessCallerIsHandedDownAsNull() throws Exception {
        NoteNodeHistoryService service = mock(NoteNodeHistoryService.class);
        when(service.getNoteNodeHistory(any(UUID.class), any(), any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(),
                        org.springframework.data.domain.PageRequest.of(0, 50), 0));

        mvcWith(service).perform(get(ADDRESS + FOLDER).principal(caller("notenodeallowed")))
                .andExpect(status().isOk());
        mvcWith(service).perform(get(ADDRESS + FOLDER).principal(noNameAtAll()))
                .andExpect(status().isOk());

        verify(service).getNoteNodeHistory(eq(FOLDER), any(), eq("notenodeallowed"));
        verify(service).getNoteNodeHistory(eq(FOLDER), any(), org.mockito.ArgumentMatchers.<String>eq(null));
    }

    /**
     * A FOLDER THE DATABASE KNOWS NOTHING ABOUT: 200 with an empty page - `content` with nothing in it and
     * `totalElements` 0. P5.10 (2026-10-29) re-pointed this from the empty list `[]`, 2 bytes, it answered until then;
     * the fact about the data is the one the saved shape pair records for
     * {@code GET /notesHistory/00000000-0000-0000-0000-000000000000}, said in a body that carries the totals too.
     * "Nothing written yet" is still an answer.
     */
    @Test
    void aFolderWithNoHistoryRowIsAnsweredAnEmptyPageAndNotAFailure() throws Exception {
        NoteNodeHistoryService service = mock(NoteNodeHistoryService.class);
        when(service.getNoteNodeHistory(any(UUID.class), any(), any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(),
                        org.springframework.data.domain.PageRequest.of(0, 50), 0));

        mvcWith(service).perform(get(ADDRESS + ROOT).principal(caller(CALLER)))
                .andDo((MvcResult result) -> measureFolderHistory("no rows", result))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    /**
     * AN IDENTIFIER THAT IS NOT ONE: 400, in this application's one error shape, carrying the sentence this server
     * already writes for that case. THE DELIBERATE DIFFERENCE FROM THE TWIN, PINNED HERE SO IT IS NOT AN ACCIDENT - and
     * CLOSED FORWARD on the owner's word of 2026-11-01, not quietly: {@code NoteHistoryController} used to catch the same
     * failure and re-throw an ordinary illegal-argument exception, and measured on the running stack on 2026-10-25 - and
     * again on 2026-11-01 at 16:01:10 local, 119 bytes, {@code {"timestamp":...,"status":500,"error":"Internal Server
     * Error","path":"/notesHistory/not-a-uuid"}} - that was answered 500 in the shape the phase replaced. This address
     * followed the phase ruling instead - one error body for every failure, with {@code detail}, {@code status},
     * {@code instance} and {@code title} - and its neighbours on bad identifiers, NoteController and NoteNodeController,
     * already answered it this way. **THE TWIN NOW ANSWERS IT THE SAME WAY (candidate 4 of docs/P5-PLAN.md section 5,
     * CLOSED on your word of 2026-11-01): the difference pinned below is therefore no longer a difference between the two
     * addresses, and what it pins is this address's own refusal.** Pinned in
     * {@code controller/BadIdentifierAnswersTheOneErrorShapeTest} for both halves.
     */
    @Test
    void aPathThatIsNotAnIdentifierIsRefusedWithFourHundredInTheSharedErrorShape() throws Exception {
        NoteNodeHistoryService service = mock(NoteNodeHistoryService.class);

        mvcWith(service).perform(get(ADDRESS + "not-a-uuid").principal(caller(CALLER)))
                .andDo((MvcResult result) -> measureFolderHistory("not an identifier", result))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value(ADDRESS + "not-a-uuid"))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"))
                .andExpect(jsonPath("$.type").doesNotExist());

        // Nothing is asked of the data when the identifier cannot be one: the refusal happens before the read.
        verify(service, never()).getNoteNodeHistory(any(UUID.class), any(), any());
    }

    /**
     * THE ADDRESS IS A GET AND ONLY A GET. Nothing in this piece writes a history row - the six database triggers own
     * the writing, and an application that wrote history rows too would be keeping a second account of the same
     * history. Pinned from the mapping this harness can see: the same path with a verb that changes data is not a
     * route this controller answers.
     */
    @Test
    void theAddressAnswersNoVerbThatChangesData() throws Exception {
        NoteNodeHistoryService service = mock(NoteNodeHistoryService.class);

        mvcWith(service).perform(post(ADDRESS + FOLDER).principal(caller(CALLER)))
                .andDo((MvcResult result) -> measureFolderHistory("post to the read address", result))
                .andExpect(status().isMethodNotAllowed());

        verify(service, never()).getNoteNodeHistory(any(UUID.class), any(), any());
    }
}
