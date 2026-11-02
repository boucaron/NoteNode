package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.service.NoteAttachmentService;
import com.notenode.backend.service.NoteService;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): the `noteId` filter `GET /attachments/list`
 * grew, and the whole point of this file is that NOTHING ELSE about that address moved. No new address, no new verb,
 * no new body key, no changed order, no changed page shape - one optional query parameter and the two answers a filter
 * owes: a note that does not exist, and a note identifier that is not one.
 *
 * THE HARNESS is the one this backend's list paths already use: `MockMvcBuilders.standaloneSetup` over the REAL
 * `NoteAttachmentController` with `NoteAttachmentService` and - new in this piece - `NoteService` mocked, the advice
 * installed by hand (standaloneSetup does not pick a `@RestControllerAdvice` up on its own, measured at P5.9 commit C1)
 * and the page/size argument resolver put in by hand the way `HarnessPageable` puts it in. NO database, no MinIO, no
 * Keycloak, no security filter chain, no `@SpringBootTest`, no live stack. `HarnessPageable.attachmentMvc` leaves the
 * note service unfilled and that stays true, because the unfiltered path never reaches it - which is itself the proof
 * that the ordinary request of the ordinary table is untouched by this piece.
 *
 * WHAT IS NOT PROVEN HERE and is not claimed: that the filtered query answers real rows. That is a live reading, and
 * row 7 cannot be seen live before `setup/sql/p5_18_attachmentLinksOnNotes.SQL` is applied by your hand and the backend
 * is restarted. What this file pins is which service method the address calls, with what, and what the address answers
 * when the note a caller names is not there.
 */
class NoteAttachmentListFilterTest {

    private static final UUID NOTE_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String SHA =
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    private static final String SHA_B =
            "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

    /**
     * THE CALLER every request below is made as, and the value the two attachment reads are now pinned being handed
     * (ASK 10 commit 2, 2026-11-02, rulings A5 and A6). A REAL account of this deployment - the one
     * `C:/msys64/tmp/p6_r209_out.txt` measured asking this address and being answered ALL 10 file rows of this database
     * and another account's note rows, and the account `NoteOwnershipAcceptanceTest` and `NoteAttachmentControllerTest`
     * name - because these rows are about WHICH ACCOUNT a list answers, and a name invented here would pin a shape the
     * shipping code never meets.
     */
    private static final String CALLER = "notenodeallowed";

    /** A bearer principal, the same shape `NoteControllerTest` and `NoteNodeControllerTest` build. */
    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> tokenClaims = new LinkedHashMap<>();
        tokenClaims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-02T13:00:00Z"), Instant.parse("2026-11-02T14:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    /** Credentials that authenticate somebody and name nobody - what `CallerLogin` answers null for, and what every
     *  read of this application answers with no rows. */
    private static TestingAuthenticationToken noNameAtAll() {
        return new TestingAuthenticationToken("no-claims-principal", "credentials-not-used", List.of());
    }

    private final NoteAttachmentService attachments = mock(NoteAttachmentService.class);
    private final NoteService notes = mock(NoteService.class);

    private static NoteAttachment attachment() {
        return attachment(SHA, "diagram.png", 42L);
    }

    private static NoteAttachment attachment(String signature, String filename, long sizeBytes) {
        NoteAttachment attachment = new NoteAttachment();
        attachment.setSha256Signature(signature);
        // ASK 10 commit 2 (2026-11-02, ruling A1 "so no null"): the fixture names its owner, because a file row without
        // one is the thing the ruling makes impossible and the constructor that could not name one is gone from the
        // model. One consequence travels out of this file and is named in the commit rather than inferred: the list
        // body this fixture is written out to now carries an `ownerId` key, because the answer is the entity itself.
        attachment.setOwnerId(CALLER);
        attachment.setFilename(filename);
        attachment.setMimeType("image/png");
        attachment.setSizeBytes(sizeBytes);
        attachment.setIsDeleted(Boolean.FALSE);
        return attachment;
    }

    private MockMvc mvc() {
        NoteAttachmentController controller = new NoteAttachmentController();
        ReflectionTestUtils.setField(controller, "noteAttachmentService", attachments);
        ReflectionTestUtils.setField(controller, "noteService", notes);

        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                .setCustomArgumentResolvers(com.notenode.backend.HarnessPageable.resolver())
                .build();
    }

    /** UNCHANGED BEHAVIOUR, pinned because row 7 promised it: a request that names no note is answered by the query it
     *  has been answered by since P5.10, the note service is never reached, and the filtered read is never called. */
    @Test
    void theAttachmentListWithoutANoteIsAnsweredExactlyAsItWas() throws Exception {
        when(attachments.findAllActive(any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(attachment()), PageRequest.of(1, 1), 9));

        mvc().perform(get("/attachments/list").param("page", "1").param("size", "1").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].filename").value("diagram.png"))
                .andExpect(jsonPath("$.totalElements").value(9));

        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        verify(attachments).findAllActive(sent.capture(), eq(CALLER));
        assertEquals(PageRequest.of(1, 1), sent.getValue());
        verify(attachments, never()).findAllActiveForNote(any(), any(), any());
        verify(notes, never()).noteExists(any(), any());
    }

    /** THE FILTER ITSELF: a note named by identifier is answered by the filtered read with the same page the caller
     *  asked for, and the unfiltered read is not called at all. */
    @Test
    void aNoteNamedByIdentifierIsAnsweredByTheFilteredRead() throws Exception {
        when(notes.noteExists(NOTE_ID, CALLER)).thenReturn(true);
        when(attachments.findAllActiveForNote(any(), any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(attachment()), PageRequest.of(0, 50), 1));

        mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString()).principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].sha256Signature").value(SHA))
                .andExpect(jsonPath("$.totalElements").value(1));

        ArgumentCaptor<UUID> asked = ArgumentCaptor.forClass(UUID.class);
        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        ArgumentCaptor<String> onBehalfOf = ArgumentCaptor.forClass(String.class);
        verify(attachments).findAllActiveForNote(asked.capture(), sent.capture(), onBehalfOf.capture());
        assertEquals(NOTE_ID, asked.getValue());
        assertEquals(PageRequest.of(0, 50), sent.getValue());
        // ASK 10 commit 2, ruling A3 ("Reading 1"): the filter that decides permission is the FILE ROW's owner, and the
        // read has to be told whose rows to answer. The note identifier alone is no longer the whole question.
        assertEquals(CALLER, onBehalfOf.getValue());
        verify(attachments, never()).findAllActive(any(), any());
    }

    /** A note that exists but links nothing is an ordinary empty page, and this is the case the 404 below has to be
     *  told apart from: the note IS there, it just has no attachment. */
    @Test
    void aNoteThatExistsAndLinksNothingAnswersAnEmptyPage() throws Exception {
        when(notes.noteExists(NOTE_ID, CALLER)).thenReturn(true);
        when(attachments.findAllActiveForNote(any(), any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.<NoteAttachment>of(), PageRequest.of(0, 50), 0));

        mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString()).principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    /** NO SUCH NOTE, stated (your answer 5 as recommended): 404 with the sentence the note paths of this backend have
     *  always used, and no attachment read of any kind. An empty page would have been the answer that lets a typo in a
     *  note identifier look like a note with no pictures. */
    @Test
    void aNoteIdentifierThatNamesNoNoteIsRefusedWithTheSentenceThisBackendAlreadyUses() throws Exception {
        when(notes.noteExists(NOTE_ID, CALLER)).thenReturn(false);

        MvcResult refused = mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString())
                .principal(caller(CALLER)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Note with ID " + NOTE_ID + " not found."))
                .andReturn();

        assertEquals("application/problem+json", refused.getResponse().getContentType());
        verify(attachments, never()).findAllActiveForNote(any(), any(), any());
        verify(attachments, never()).findAllActive(any(), any());
    }

    /** A `noteId` that is not a UUID never reaches this class at all: Spring cannot build a value from the text, and the
     *  framework answers. MEASURED IN THIS HARNESS, not assumed - the status and the body below are what this
     *  `standaloneSetup` answered when the row was first run, and `noteExists` is proof the handler never ran. */
    @Test
    void aNoteIdentifierThatIsNotAnIdentifierIsRefusedBeforeThisClassSeesIt() throws Exception {
        MvcResult refused = mvc().perform(get("/attachments/list").param("noteId", "banana"))
                .andExpect(status().isBadRequest())
                .andReturn();

        verify(notes, never()).noteExists(any(), any());
        verify(attachments, never()).findAllActive(any(), any());
        verify(attachments, never()).findAllActiveForNote(any(), any(), any());
        org.junit.jupiter.api.Assertions.assertTrue(refused.getResponse().getContentAsString().contains("banana"),
                "the refusal names the parameter it could not read: " + refused.getResponse().getContentAsString());
    }

    /**
     * ASK 10 COMMIT 2, RULING A6 IN THE OWNER'S WORD "a": "?noteId= naming a note that is not yours answers 404 (the
     * existence check becomes caller-scoped); marked notes of your own account stay included so the row 7 ruling
     * survives".
     *
     * WHAT THIS REPLACES, measured live and not argued: as `notenodeallowed`, `GET /attachments/list?noteId=1f5c5d2c-…`
     * - a note of `notenodedemo`'s - answered 200 with that note's FIVE file rows, and `?noteId=473a0270-…` answered 200
     * with one (`C:/msys64/tmp/p6_r209_out.txt`). The mocked half this row can pin is which question the controller asks
     * and with whom: the existence read is asked FOR THE CALLER, and a foreign note answers it `false`, which lands on
     * the same 404 and the same sentence an absent note gets.
     *
     * THE PRICE, said here because ruling A6 was taken with it named out loud: an absent `noteId` and another account's
     * `noteId` now sound identical to the caller. That closes half of the 403-versus-404 existence oracle open ask B2 of
     * docs/P5.1-PLAN.md section 23 carries, and this row is what stops the half from drifting back.
     */
    @Test
    void aNoteOfAnotherAccountIsAnsweredExactlyLikeAnAbsentNote() throws Exception {
        when(notes.noteExists(NOTE_ID, CALLER)).thenReturn(false);

        MvcResult refused = mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString())
                .principal(caller(CALLER)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Note with ID " + NOTE_ID + " not found."))
                .andReturn();

        assertEquals("application/problem+json", refused.getResponse().getContentType());

        // The caller travelled into the existence question - which is the whole ruling, since an existence read that
        // names no caller cannot answer `false` about a row that exists.
        verify(notes).noteExists(NOTE_ID, CALLER);
        verify(attachments, never()).findAllActiveForNote(any(), any(), any());
        verify(attachments, never()).findAllActive(any(), any());
    }

    /**
     * ASK 10 COMMIT 2, the fail-closed half every list read of this application already gives: credentials that name
     * nobody are handed NO rows, and the read is asked with a null caller - a value no `owner_id` matches. THE HARNESS
     * HAS NO FILTER CHAIN and this row does not pretend otherwise; what it pins is that the controller reads the caller
     * from the credentials it is given rather than from anything the request carries.
     */
    @Test
    void credentialsThatNameNoLoginAreAskedForNoonesRows() throws Exception {
        when(attachments.findAllActive(any(), eq(null))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.<NoteAttachment>of(), PageRequest.of(0, 50), 0));

        mvc().perform(get("/attachments/list").principal(noNameAtAll()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(0));

        verify(attachments).findAllActive(any(), eq(null));
    }

    /** AN EMPTY `noteId=` is the absence of a choice and not a choice to look at nothing: MEASURED in this harness -
     *  Spring binds an empty value to a null UUID and this class answers it as the unfiltered list, which is what a
     *  pager that carries its page keys and no note asks for. Pinned from the reading, not from a hope. */
    @Test
    void anEmptyNoteIdKeyIsAnsweredAsTheUnfilteredList() throws Exception {
        when(attachments.findAllActive(any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(attachment()), PageRequest.of(0, 50), 1));

        mvc().perform(get("/attachments/list").param("noteId", "").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].filename").value("diagram.png"));

        verify(attachments).findAllActive(any(), eq(CALLER));
        verify(notes, never()).noteExists(any(), any());
    }

    /** THE FILTER IS NOT A SECOND LIST: the same page keys, the same shape, the same size default. This row reads the
     *  answer of the filtered case with the keys a paged answer of this application has always carried.
     *
     *  THE FIXTURE IS MADE SELF-CONSISTENT for the reason `PagedListsWiringTest` writes down on its own note-side
     *  helper: Spring Data reads the content before it reads the number, and a fixture that hands a page fewer rows than
     *  its own total implies gets CORRECTED - the first take of this row asked for page 2 of size 5 with 12 total and
     *  one row, and `$.totalElements` answered **11** rather than the 12 the fixture claimed. Twelve rows at five a page
     *  put five on page 0, five on page 1 and TWO on page 2, which is what this fixture now hands. */
    @Test
    void theFilteredAnswerCarriesTheSamePageShapeTheUnfilteredOneCarries() throws Exception {
        when(notes.noteExists(NOTE_ID, CALLER)).thenReturn(true);
        when(attachments.findAllActiveForNote(any(), any(), eq(CALLER))).thenReturn(
                new org.springframework.data.domain.PageImpl<>(
                        List.of(attachment(SHA, "diagram.png", 42L), attachment(SHA_B, "photo.jpg", 7L)),
                        PageRequest.of(2, 5), 12));

        mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString())
                .param("page", "2").param("size", "5").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.number").value(2))
                .andExpect(jsonPath("$.size").value(5))
                .andExpect(jsonPath("$.totalElements").value(12))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.content[0].sizeBytes").value(42))
                .andExpect(jsonPath("$.content[1].filename").value("photo.jpg"));
    }
}
