package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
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

    private final NoteAttachmentService attachments = mock(NoteAttachmentService.class);
    private final NoteService notes = mock(NoteService.class);

    private static NoteAttachment attachment() {
        return attachment(SHA, "diagram.png", 42L);
    }

    private static NoteAttachment attachment(String signature, String filename, long sizeBytes) {
        NoteAttachment attachment = new NoteAttachment();
        attachment.setSha256Signature(signature);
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
        when(attachments.findAllActive(any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(attachment()), PageRequest.of(1, 1), 9));

        mvc().perform(get("/attachments/list").param("page", "1").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].filename").value("diagram.png"))
                .andExpect(jsonPath("$.totalElements").value(9));

        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        verify(attachments).findAllActive(sent.capture());
        assertEquals(PageRequest.of(1, 1), sent.getValue());
        verify(attachments, never()).findAllActiveForNote(any(), any());
        verify(notes, never()).noteExists(any());
    }

    /** THE FILTER ITSELF: a note named by identifier is answered by the filtered read with the same page the caller
     *  asked for, and the unfiltered read is not called at all. */
    @Test
    void aNoteNamedByIdentifierIsAnsweredByTheFilteredRead() throws Exception {
        when(notes.noteExists(NOTE_ID)).thenReturn(true);
        when(attachments.findAllActiveForNote(any(), any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(attachment()), PageRequest.of(0, 50), 1));

        mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].sha256Signature").value(SHA))
                .andExpect(jsonPath("$.totalElements").value(1));

        ArgumentCaptor<UUID> asked = ArgumentCaptor.forClass(UUID.class);
        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        verify(attachments).findAllActiveForNote(asked.capture(), sent.capture());
        assertEquals(NOTE_ID, asked.getValue());
        assertEquals(PageRequest.of(0, 50), sent.getValue());
        verify(attachments, never()).findAllActive(any());
    }

    /** A note that exists but links nothing is an ordinary empty page, and this is the case the 404 below has to be
     *  told apart from: the note IS there, it just has no attachment. */
    @Test
    void aNoteThatExistsAndLinksNothingAnswersAnEmptyPage() throws Exception {
        when(notes.noteExists(NOTE_ID)).thenReturn(true);
        when(attachments.findAllActiveForNote(any(), any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.<NoteAttachment>of(), PageRequest.of(0, 50), 0));

        mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    /** NO SUCH NOTE, stated (your answer 5 as recommended): 404 with the sentence the note paths of this backend have
     *  always used, and no attachment read of any kind. An empty page would have been the answer that lets a typo in a
     *  note identifier look like a note with no pictures. */
    @Test
    void aNoteIdentifierThatNamesNoNoteIsRefusedWithTheSentenceThisBackendAlreadyUses() throws Exception {
        when(notes.noteExists(NOTE_ID)).thenReturn(false);

        MvcResult refused = mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Note with ID " + NOTE_ID + " not found."))
                .andReturn();

        assertEquals("application/problem+json", refused.getResponse().getContentType());
        verify(attachments, never()).findAllActiveForNote(any(), any());
        verify(attachments, never()).findAllActive(any());
    }

    /** A `noteId` that is not a UUID never reaches this class at all: Spring cannot build a value from the text, and the
     *  framework answers. MEASURED IN THIS HARNESS, not assumed - the status and the body below are what this
     *  `standaloneSetup` answered when the row was first run, and `noteExists` is proof the handler never ran. */
    @Test
    void aNoteIdentifierThatIsNotAnIdentifierIsRefusedBeforeThisClassSeesIt() throws Exception {
        MvcResult refused = mvc().perform(get("/attachments/list").param("noteId", "banana"))
                .andExpect(status().isBadRequest())
                .andReturn();

        verify(notes, never()).noteExists(any());
        verify(attachments, never()).findAllActive(any());
        verify(attachments, never()).findAllActiveForNote(any(), any());
        org.junit.jupiter.api.Assertions.assertTrue(refused.getResponse().getContentAsString().contains("banana"),
                "the refusal names the parameter it could not read: " + refused.getResponse().getContentAsString());
    }

    /** AN EMPTY `noteId=` is the absence of a choice and not a choice to look at nothing: MEASURED in this harness -
     *  Spring binds an empty value to a null UUID and this class answers it as the unfiltered list, which is what a
     *  pager that carries its page keys and no note asks for. Pinned from the reading, not from a hope. */
    @Test
    void anEmptyNoteIdKeyIsAnsweredAsTheUnfilteredList() throws Exception {
        when(attachments.findAllActive(any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(List.of(attachment()), PageRequest.of(0, 50), 1));

        mvc().perform(get("/attachments/list").param("noteId", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].filename").value("diagram.png"));

        verify(attachments).findAllActive(any());
        verify(notes, never()).noteExists(any());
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
        when(notes.noteExists(NOTE_ID)).thenReturn(true);
        when(attachments.findAllActiveForNote(any(), any())).thenReturn(
                new org.springframework.data.domain.PageImpl<>(
                        List.of(attachment(SHA, "diagram.png", 42L), attachment(SHA_B, "photo.jpg", 7L)),
                        PageRequest.of(2, 5), 12));

        mvc().perform(get("/attachments/list").param("noteId", NOTE_ID.toString())
                .param("page", "2").param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.number").value(2))
                .andExpect(jsonPath("$.size").value(5))
                .andExpect(jsonPath("$.totalElements").value(12))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.content[0].sizeBytes").value(42))
                .andExpect(jsonPath("$.content[1].filename").value("photo.jpg"));
    }
}
