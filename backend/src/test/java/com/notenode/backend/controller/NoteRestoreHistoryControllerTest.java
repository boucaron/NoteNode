package com.notenode.backend.controller;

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
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.HarnessPageable;
import com.notenode.backend.model.NoteRestore;
import com.notenode.backend.service.NoteRestoreHistoryService;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * ==========================================================================================
 * GET /notesVersionRestores/{noteId} - the read of `public.note_restore`, opened 2026-10-30 on your word "4b"
 * (docs/P5-PLAN.md section 2 item 28). The write side of this table is pinned in
 * `service/NoteVersionRestoreServiceTest` and `controller/NoteVersionRestoreControllerTest`; this file is the read.
 *
 * WHY THIS TABLE HAS TO BE READ AT ALL, in one measured fact. The saved copies of a note are written by six postgres
 * triggers, and a trigger never sees an HTTP caller - so a saved version has a moment and NO author. The name of the
 * person who brought one back lives only here, in `note_restore.restored_by`. Reading this address is the only way the
 * screen can say "brought back from an old version by X at Y" truthfully; the note row's own `lastChangedBy` says
 * "last written by" and every write of both tables overwrites it.
 *
 * THE HARNESS, AND ITS LIMITS SAID BEFORE ANY NUMBER IN THIS FILE IS READ. Same shape as every other controller file in
 * this package: `standaloneSetup` over the real controller, `ApiProblemAdvice` installed through `setControllerAdvice`
 * (standaloneSetup does not pick the advice up by itself), the service MOCKED, and the paged-request resolver put in by
 * hand (`com.notenode.backend.HarnessPageable`, whose 50 and 200 are read out of the shipped `application.yaml`).
 *  1. NO FILTER CHAIN RUNS HERE. The 401 an anonymous caller gets and the 403 a roleless caller gets are NOT evidenced
 *     in this file and are NOT claimed by it - `config/SecurityConfig` gates `anyRequest()`, and those two answers are
 *     live readings (this piece's probe of the running stack, and the fresh anonymous smoke pair).
 *  2. NO SQL RUNS HERE. The newest-first order with its identifier tie-break, the `note_id` filter and the row count
 *     the count-query answers are mimicked by a mocked read, not run. The statement itself is `@Query(nativeQuery =
 *     true)` and its projection is pinned against the model by `repository/NativeReadProjectionTest`; what the live
 *     table holds for a live note is a reading off the stack, not a reading of this file.
 *  3. THE ROWS BELOW ARE HAND-BUILT. The identifiers and the moments are this test's own; the SHAPE - the five names -
 *     is `model/NoteRestore`'s mapping of `setup/sql/p5_19_restoreVersionWhoAndWhen.SQL`.
 *
 * THE PRINTS follow the rule every other file in this package follows: status, content type, byte count and the raw body
 * are printed off the response object BEFORE any assertion, so a failing pin cannot lose the measurement.
 * ==========================================================================================
 */
class NoteRestoreHistoryControllerTest {

    private static final String ADDRESS = "/notesVersionRestores/";
    private static final UUID NOTE = UUID.fromString("b84e27e5-0000-0000-0000-000000000008");
    private static final UUID UNKNOWN_NOTE = UUID.fromString("00000000-0000-0000-0000-000000000000");
    private static final UUID SAVED_ONE = UUID.fromString("aaaaaa01-0000-0000-0000-000000000000");
    private static final UUID SAVED_TWO = UUID.fromString("aaaaaa02-0000-0000-0000-000000000000");
    private static final UUID EVENT_ONE = UUID.fromString("bbbbbb01-0000-0000-0000-000000000000");
    private static final UUID EVENT_TWO = UUID.fromString("bbbbbb02-0000-0000-0000-000000000000");

    /** P5.1 row 5 commit 8: the caller 0.9 measured reading this address - and the account whose note it read. */
    private static final String CALLER = "notenodedemo";
    private static final String SUB_OF_THIS_TEST = "11111111-1111-1111-1111-111111111111";

    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> tokenClaims = new LinkedHashMap<>();
        tokenClaims.put("sub", SUB_OF_THIS_TEST);
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-01T22:00:00Z"), Instant.parse("2026-11-02T22:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    /** Credentials that authenticate somebody and carry no claim to read a name out of - what {@code CallerLogin}
     *  answers {@code null} for. A token that carries a {@code sub} and no {@code preferred_username} is NOT this case:
     *  it answers its {@code sub}, and the first run of the test below proved that to me by failing. */
    private static TestingAuthenticationToken noNameAtAll() {
        return new TestingAuthenticationToken("no-claims-principal", "credentials-not-used", List.of());
    }

    private MockMvc mvcWith(NoteRestoreHistoryService service) {
        NoteRestoreHistoryController controller = new NoteRestoreHistoryController();
        ReflectionTestUtils.setField(controller, "noteRestoreHistoryService", service);
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                .setCustomArgumentResolvers(HarnessPageable.resolver())
                .build();
    }

    private static void measureRestores(String label, MvcResult result) throws java.io.UnsupportedEncodingException {
        System.out.println("MEASURED_VERSIONRESTORES " + label
                + " | status=" + result.getResponse().getStatus()
                + " | contentType=" + result.getResponse().getContentType()
                + " | bytes=" + result.getResponse().getContentAsByteArray().length
                + " | body=" + result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    /** One restore event, spelled the way the record spells a real one: who, when, which saved state, which note. */
    private static NoteRestore event(UUID id, UUID note, UUID savedVersion, String by, OffsetDateTime at) {
        NoteRestore restore = new NoteRestore();
        restore.setId(id);
        restore.setNoteId(note);
        restore.setNoteHistoryId(savedVersion);
        restore.setRestoredBy(by);
        restore.setRestoredAt(at);
        return restore;
    }

    /**
     * THE ANSWER THE HISTORY WINDOW NEEDS, and the reason this address exists rather than a shorter name: the record
     * names the person and the moment, and no other read of this application carries that pair for a saved version.
     * The five names are `model/NoteRestore`'s own columns; the page keys are the eleven the paging close pinned.
     */
    @Test
    void theRestoresOfANoteAnswerTheWhoTheWhenAndTheSavedStateTheyChoseNewestFirst() throws Exception {
        NoteRestoreHistoryService service = mock(NoteRestoreHistoryService.class);
        when(service.getRestoresOfNote(eq(NOTE), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(
                        event(EVENT_TWO, NOTE, SAVED_TWO, "notenodedemo",
                                OffsetDateTime.parse("2026-10-30T14:11:25.000086+02:00")),
                        event(EVENT_ONE, NOTE, SAVED_ONE, "anotherlogin",
                                OffsetDateTime.parse("2026-10-30T14:04:57.382676+02:00"))),
                0, HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE, 2));

        mvcWith(service).perform(get(ADDRESS + NOTE).principal(caller(CALLER)))
                .andDo((MvcResult result) -> measureRestores("two events of one note", result))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].restoredBy").value("notenodedemo"))
                // MEASURED, not assumed (2026-10-30, the body printed above): the moment is written out WITH THE OFFSET
                // the value carries - `+02:00` here, because this fixture hands an OffsetDateTime in that offset. The
                // live answer of this address prints whatever offset the database hands the driver for a
                // `timestamptz` column, which is how the note row's own `lastChangedAt` came back as
                // `2026-10-30T13:11:25.00086Z` on the same day. Which of the two spellings arrives is therefore a fact
                // about the reader's value and not about this address, and the browser's formatter has to be right on
                // both - `features/history/formatHistoryDate.ts` and `utils/dateUtils.ts` are read with that in mind.
                .andExpect(jsonPath("$.content[0].restoredAt").value("2026-10-30T14:11:25.000086+02:00"))
                .andExpect(jsonPath("$.content[0].noteHistoryId").value(SAVED_TWO.toString()))
                .andExpect(jsonPath("$.content[0].noteId").value(NOTE.toString()))
                .andExpect(jsonPath("$.content[0].id").value(EVENT_TWO.toString()))
                .andExpect(jsonPath("$.content[1].restoredBy").value("anotherlogin"))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(1))
                .andExpect(jsonPath("$.number").value(0))
                .andExpect(jsonPath("$.size").value(HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE))
                .andExpect(jsonPath("$.last").value(true));

        // The note asked for is the note asked for: the identifier reaches the read, and nothing else is filtered here.
        ArgumentCaptor<UUID> note = ArgumentCaptor.forClass(UUID.class);
        ArgumentCaptor<String> callerName = ArgumentCaptor.forClass(String.class);
        verify(service).getRestoresOfNote(note.capture(), any(), callerName.capture());
        org.junit.jupiter.api.Assertions.assertEquals(NOTE, note.getValue());
        org.junit.jupiter.api.Assertions.assertEquals(CALLER, callerName.getValue(),
                "P5.1 row 5 commit 8 (section 3.7 Q4): the caller's login reaches the read, which is the only way this"
                        + " table - carrying no owner column of its own - can inherit the owner of the note its events"
                        + " describe. 0.9 measured this address answering 2 events of ANOTHER account's note"
                        + " (C:/msys64/tmp/p6_r82_out.txt); the clause that refuses that lives in the statement, and"
                        + " repository/OwnerPredicateRuleTest is where its presence is pinned");
    }

    /**
     * THE THREE KINDS OF CALLER THIS ADDRESS CAN MEET, each travelling under its own name (P5.1 row 5 commit 8).
     * Measured on the first run of this test rather than assumed: a bearer token carrying a {@code sub} and NO
     * {@code preferred_username} answers that {@code sub} - {@code CallerLogin}'s fallback, stated in its own header and
     * proved here by a failing expectation, not by a passing one. Only credentials with no claim at all - the
     * {@code TestingAuthenticationToken} below, and a harness that runs no filter chain at all - answer {@code null},
     * which the statement reads as "matches nobody": an empty page, never another account's events.
     */
    @Test
    void eachCallerTravelsUnderItsOwnNameTheSubFallbackTravelsUnderTheSubAndAClaimlessCallerUnderNull() throws Exception {
        NoteRestoreHistoryService service = mock(NoteRestoreHistoryService.class);
        when(service.getRestoresOfNote(any(UUID.class), any(), any()))
                .thenReturn(HarnessPageable.measuredEmptyPage(0, HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE, 0));

        mvcWith(service).perform(get(ADDRESS + NOTE).principal(caller("notenodeallowed")))
                .andExpect(status().isOk());
        mvcWith(service).perform(get(ADDRESS + NOTE).principal(caller(null)))
                .andExpect(status().isOk());
        mvcWith(service).perform(get(ADDRESS + NOTE).principal(noNameAtAll()))
                .andExpect(status().isOk());

        verify(service).getRestoresOfNote(eq(NOTE), any(), org.mockito.ArgumentMatchers.eq("notenodeallowed"));
        verify(service).getRestoresOfNote(eq(NOTE), any(), org.mockito.ArgumentMatchers.eq(SUB_OF_THIS_TEST));
        verify(service).getRestoresOfNote(eq(NOTE), any(), org.mockito.ArgumentMatchers.<String>eq(null));
    }

    /**
     * "NO VERSION WAS EVER BROUGHT BACK" IS ONE ANSWER AND NOT TWO. A note with no events and an identifier the
     * database has never heard of both answer an empty page - the same rule both history addresses hold, pinned here
     * so a new read cannot become the first one to answer 404 for an id with nothing under it. The 2 rows / 0 rows
     * split is `note_restore` as the live database holds it today (two restore events, both for the scratch note of
     * the version-restore piece); which note they belong to is a live reading, not this file's claim.
     */
    @Test
    void aNoteWithNoRestoreEventAndAnUnknownNoteBothAnswerAnEmptyPageAndNotAFourHundredFour() throws Exception {
        NoteRestoreHistoryService service = mock(NoteRestoreHistoryService.class);
        when(service.getRestoresOfNote(eq(NOTE), any(), any()))
                .thenReturn(HarnessPageable.measuredEmptyPage(0, HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE, 0));
        when(service.getRestoresOfNote(eq(UNKNOWN_NOTE), any(), any()))
                .thenReturn(HarnessPageable.measuredEmptyPage(0, HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE, 0));

        mvcWith(service).perform(get(ADDRESS + NOTE))
                .andDo((MvcResult result) -> measureRestores("a note with no events", result))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.totalPages").value(0))
                .andExpect(jsonPath("$.last").value(true));

        mvcWith(service).perform(get(ADDRESS + UNKNOWN_NOTE))
                .andDo((MvcResult result) -> measureRestores("an identifier with no rows", result))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    /**
     * A BAD IDENTIFIER IS REFUSED BEFORE ANYTHING IS READ, in this application's one error shape - the same body the
     * folder-history read, NoteController and NoteNodeController answer with. `NoteHistoryController` is the twin that
     * still answers a raw 500 for this case; docs/P5-PLAN.md section 5 names it as still open, and this file pins what
     * this address does (the good half of the pair) without pretending the open half is fixed.
     */
    @Test
    void aPathThatIsNotAnIdentifierIsRefusedWithFourHundredInTheSharedErrorShapeAndAsksNothing() throws Exception {
        NoteRestoreHistoryService service = mock(NoteRestoreHistoryService.class);

        mvcWith(service).perform(get(ADDRESS + "not-a-uuid"))
                .andDo((MvcResult result) -> measureRestores("not an identifier", result))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value(ADDRESS + "not-a-uuid"))
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: not-a-uuid"))
                .andExpect(jsonPath("$.type").doesNotExist());

        verify(service, never()).getRestoresOfNote(any(UUID.class), any(), any());
    }

    /**
     * THE PAGE THE CALLER ASKED FOR REACHES THE READ, WITH NO SORT ATTACHED - the paging rule of 2026-10-29 held on a
     * tenth address. `page=2&size=7` arrives as page 2 of size 7; a `sort=` the caller tried to smuggle in is dropped
     * by `web/Paging` before the repository sees it, so the order stays the statement's own (newest event first, ties
     * broken by the row identifier).
     */
    @Test
    void thePageAskedForReachesTheReadUnsortedEvenWhenTheCallerTriesToNameAnOrder() throws Exception {
        NoteRestoreHistoryService service = mock(NoteRestoreHistoryService.class);
        when(service.getRestoresOfNote(eq(NOTE), any(), any()))
                .thenReturn(HarnessPageable.measuredEmptyPage(2, 7, 0));

        mvcWith(service).perform(get(ADDRESS + NOTE + "?page=2&size=7&sort=restoredAt,desc"))
                .andDo((MvcResult result) -> measureRestores("page 2 of size 7, with a sort offered", result))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.number").value(2))
                .andExpect(jsonPath("$.size").value(7));

        ArgumentCaptor<Pageable> asked = ArgumentCaptor.forClass(Pageable.class);
        verify(service).getRestoresOfNote(eq(NOTE), asked.capture(), any());
        Pageable handed = asked.getValue();
        org.junit.jupiter.api.Assertions.assertEquals(2, handed.getPageNumber());
        org.junit.jupiter.api.Assertions.assertEquals(7, handed.getPageSize());
        org.junit.jupiter.api.Assertions.assertTrue(handed.getSort().isEmpty(),
                "web/Paging is this application's one refusal of a caller's sort, and a read that honours one would be "
                        + "a second ordering written after the ORDER BY the statement already carries");
    }

    /**
     * THE ADDRESS IS A GET AND ONLY A GET. What writes `note_restore` is one guarded statement behind the version
     * restore's own address (`PATCH /notes/{noteId}/restoreVersion/{savedVersionId}`), and a read that could also
     * write would be a second door into a table whose rows are facts of the past with no update and no delete path.
     */
    @Test
    void theAddressAnswersNoVerbThatChangesData() throws Exception {
        NoteRestoreHistoryService service = mock(NoteRestoreHistoryService.class);

        mvcWith(service).perform(post(ADDRESS + NOTE).principal(caller(CALLER)))
                .andDo((MvcResult result) -> measureRestores("post to the read address", result))
                .andExpect(status().isMethodNotAllowed());

        verify(service, never()).getRestoresOfNote(any(UUID.class), any(), any());
    }
}
