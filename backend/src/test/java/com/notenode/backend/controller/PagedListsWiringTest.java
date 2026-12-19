package com.notenode.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;
import java.util.TreeSet;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;

import com.notenode.backend.HarnessPageable;
import com.notenode.backend.dto.NoteSearchResult;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.model.NoteNodeHistory;
import com.notenode.backend.service.NoteAttachmentService;
import com.notenode.backend.service.NoteHistoryService;
import com.notenode.backend.service.NoteNodeHistoryService;
import com.notenode.backend.service.NoteNodeService;
import com.notenode.backend.service.NoteService;

/*
 * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3, on the user's answers of the same day: every list address paged,
 * the framework's own page shape, default 50, ceiling 200, paging wired everywhere).
 *
 * WHAT THIS FILE IS FOR. Nine addresses used to answer a whole list in one body. Each one now answers a PAGE, and hands
 * the page it was asked for to its service. This file pins the two things the MVC layer is answerable for, on all eight
 * that are still answered: `GET /notes/sorted` was the ninth and it is gone (P5.6, 2026-10-29,
 * docs/P5-PLAN.md item 24, your word "drop"), and the six tests that were written on it are written on
 * `GET /notes/parent/{id}` now - the claim each one makes is about what the MVC layer hands to the service and what the
 * body looks like, not about which list carries it, so deleting those six along with the address would have quietly
 * un-pinned paging on the note list the browser really reads. One file rather than many edits, because the lists are
 * the same claim repeated, and a claim written in one place is a claim one reader can check.
 *
 * WHAT IT DOES NOT PROVE, said before any number in it is read (G46). No SQL runs in a mocked harness, so the count a
 * count-query answers, the `limit` / `offset` the framework adds to a statement, and the ORDER BY with the row-identifier
 * tie-break are NOT evidenced here - only against the running stack, which is this piece's live reading. The resolver here
 * is installed by hand for the same reason: in the shipped application it comes from Boot's own auto-configuration, which
 * a standalone harness does not run (see com.notenode.backend.HarnessPageable, where 50 and 200 are read out of the
 * shipped application.yaml rather than written down a second time).
 *
 * EVERY PAGE IN THIS FILE IS BUILT BY HarnessPageable.measuredPage, and that is not decoration. Two things were measured
 * on 2026-10-29 with scratch probes over this stack's own Spring Data 4.1.1, both recorded in this piece's record file,
 * both surprising enough that they are written out rather than assumed: a page handed a total its own content contradicts
 * keeps the CONTENT's number and not the handed one, and a page built with the one-argument PageImpl constructor - no
 * page request at all - cannot be written out by this application at all (500, "Failed to write request"). So each fixture
 * below is shaped like a page that could really arrive: a full page carries its count, a short page is its own proof that
 * there is nothing behind it.
 */
class PagedListsWiringTest {

    private static final int DEFAULT_SIZE = HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE;
    private static final int CEILING = HarnessPageable.SHIPPED_MAX_PAGE_SIZE;

    private static final UUID NOTE_ID = UUID.fromString("eeee0001-0000-0000-0000-000000000001");
    private static final UUID FOLDER_ID = UUID.fromString("eeee0002-0000-0000-0000-000000000002");

    /** The two numbers the whole piece is built on, read out of the file the running application reads. */
    @Test
    void theShippedDefaultPageSizeIsFiftyAndTheShippedCeilingIsTwoHundred() {
        assertThat(DEFAULT_SIZE).isEqualTo(50);
        assertThat(CEILING).isEqualTo(200);
    }

    /**
     * THE KEYS A PAGE ANSWERS, kept as measured and not as anybody remembers them. Spring Boot 4.2.0 here carries Spring
     * Data 4.2.0 (labels corrected 19 Dec 2026 -- Boot reads 4.2.0 at `backend/pom.xml:32` and Boot 4.2.0's
     * `spring-data-bom` 2026.1.0 names `spring-data-commons` 4.2.0, both read off `C:/Users/admin/.m2` at this stop; the
     * 4.1.1 pair is the tree of the probe day, and the eleven names below are that 2026-10-29 reading -- this test
     * re-ran green against 4.2.0 at the 19 Dec 2026 gate run); a scratch probe over a bare page printed these eleven names
     * on 2026-10-29 - including `pageable` and
     * `sort`, which a reader carrying the memory of an older Spring Data would expect to have gone. Pinned so that the
     * next change to a list answer is seen as a change. The live reading of the same list belongs to this piece's probe of
     * the running stack: what a harness prints is what Jackson writes here, and only the live answer says what the shipped
     * process writes.
     */
    @Test
    void aPageAnswerCarriesTheseElevenKeysAndNoOthers() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getAllNotesFromParent(any(), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(note("one note")), 0, 1, 7));

        String body = HarnessPageable.noteMvc(service).perform(get("/notes/parent/" + FOLDER_ID).param("size", "1"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        TreeSet<String> keys = new TreeSet<>();
        new com.fasterxml.jackson.databind.ObjectMapper().readTree(body).fieldNames().forEachRemaining(keys::add);

        assertThat(keys).isEqualTo(new TreeSet<>(List.of(
                "content", "empty", "first", "last", "number", "numberOfElements",
                "pageable", "size", "sort", "totalElements", "totalPages")));
    }

    /** A full first page carries the count behind it: two rows of a list of seven, four pages in all. */
    @Test
    void notesUnderAFolderAnswerAPageWithTheirTotalsInsteadOfABareList() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getAllNotesFromParent(any(), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(note("first note"), note("second note")), 0, 2, 7));

        HarnessPageable.noteMvc(service).perform(get("/notes/parent/" + FOLDER_ID).param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].title").value("first note"))
                .andExpect(jsonPath("$.totalElements").value(7))
                .andExpect(jsonPath("$.totalPages").value(4))
                .andExpect(jsonPath("$.number").value(0))
                .andExpect(jsonPath("$.size").value(2));
    }

    @Test
    void aNoteListAsksTheServiceForTheFirstPageOfTheShippedSizeAndForNoOrderOfItsOwn() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getAllNotesFromParent(any(), any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, DEFAULT_SIZE, 0));

        HarnessPageable.noteMvc(service).perform(get("/notes/parent/" + FOLDER_ID)).andExpect(status().isOk());

        assertThat(notePageSentToTheService(service, "folder")).isEqualTo(PageRequest.of(0, DEFAULT_SIZE));
    }

    @Test
    void aNoteListHandsOnThePageAndTheSizeTheCallerNamed() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getAllNotesFromParent(any(), any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(2, 10, 0));

        HarnessPageable.noteMvc(service).perform(get("/notes/parent/" + FOLDER_ID).param("page", "2").param("size", "10"))
                .andExpect(status().isOk());

        assertThat(notePageSentToTheService(service, "folder")).isEqualTo(PageRequest.of(2, 10));
    }

    /** A caller asking for more than one response may carry is answered at the ceiling - not more, and not a refusal. */
    @Test
    void aSizePastTheCeilingIsAnsweredAtTheCeiling() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getAllNotesFromParent(any(), any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, CEILING, 0));

        HarnessPageable.noteMvc(service).perform(get("/notes/parent/" + FOLDER_ID).param("size", "100000"))
                .andExpect(status().isOk());

        assertThat(notePageSentToTheService(service, "folder").getPageSize()).isEqualTo(CEILING);
    }

    /**
     * The framework's `sort=` parameter is refused on purpose: every one of these queries carries its own ORDER BY, and an
     * ordering written on top of the one a query already has is a contradiction the database has to resolve. The decision
     * is written once, in com.notenode.backend.web.Paging, and this is where it is pinned.
     */
    @Test
    void aCallerSuppliedSortReachesTheServiceAsNoSortAtAll() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getAllNotesFromParent(any(), any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, DEFAULT_SIZE, 0));

        HarnessPageable.noteMvc(service).perform(get("/notes/parent/" + FOLDER_ID).param("sort", "title,asc"))
                .andExpect(status().isOk());

        assertThat(notePageSentToTheService(service, "folder").getSort().isSorted()).isFalse();
    }

    @Test
    void notesUnderAFolderAnswerAPageAndCarryTheFolderTheyBelongTo() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getAllNotesFromParent(any(), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(note("a note under that folder")), 1, 1, 34));

        HarnessPageable.noteMvc(service).perform(get("/notes/parent/" + FOLDER_ID)
                        .param("page", "1").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("a note under that folder"))
                .andExpect(jsonPath("$.content[0].parentNotenodeId").value(FOLDER_ID.toString()))
                .andExpect(jsonPath("$.totalElements").value(34))
                .andExpect(jsonPath("$.totalPages").value(34))
                .andExpect(jsonPath("$.number").value(1));

        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        verify(service).getAllNotesFromParent(eq(FOLDER_ID), sent.capture(), any());
        assertThat(sent.getValue()).isEqualTo(PageRequest.of(1, 1));
    }

    /** The query text and the page travel together: paging a search does not screen or rewrite what was typed. */
    @Test
    void searchCarriesTheTypedTextAndThePageTogether() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.searchNotes(anyString(), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(searchHit()), 0, 1, 61));

        HarnessPageable.noteMvc(service).perform(get("/notes/search").param("query", "quick tutorial")
                        .param("page", "0").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].snippet").value("<b>Quick</b>"))
                .andExpect(jsonPath("$.totalElements").value(61))
                .andExpect(jsonPath("$.totalPages").value(61))
                .andExpect(jsonPath("$.number").value(0));

        verify(service).searchNotes(eq("quick tutorial"), eq(PageRequest.of(0, 1)), any());
    }

    /** Nothing in the trash is still an answer and not a failure - it is an EMPTY PAGE, which says the same thing `[]` said. */
    @Test
    void notesTrashAnswersAnEmptyPageWithAZeroTotalWhenNothingIsMarked() throws Exception {
        NoteService service = mock(NoteService.class);
        when(service.getTrashNotes(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(0, DEFAULT_SIZE, 0));

        HarnessPageable.noteMvc(service).perform(get("/notes/inactive"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.totalPages").value(0));

        assertThat(notePageSentToTheService(service, "trash")).isEqualTo(PageRequest.of(0, DEFAULT_SIZE));
    }

    @Test
    void activeFoldersAnswerAPageAndSayHowManyFoldersThereAre() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.getAllActiveNodesSortedByCreateDate(any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(folder("folder one"), folder("folder two"), folder("folder three")), 0, 3, 6));

        HarnessPageable.nodeMvc(service).perform(get("/notenodes/active").param("size", "3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("folder one"))
                .andExpect(jsonPath("$.content.length()").value(3))
                .andExpect(jsonPath("$.totalElements").value(6))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    @Test
    void trashFoldersHandOnThePageTheCallerNamed() throws Exception {
        NoteNodeService service = mock(NoteNodeService.class);
        when(service.getInactiveNodesSortedByCreateDate(any(), any())).thenReturn(HarnessPageable.measuredEmptyPage(1, 5, 0));

        HarnessPageable.nodeMvc(service).perform(get("/notenodes/inactive").param("page", "1").param("size", "5"))
                .andExpect(status().isOk());

        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        verify(service).getInactiveNodesSortedByCreateDate(sent.capture(), any());
        assertThat(sent.getValue()).isEqualTo(PageRequest.of(1, 5));
    }

    @Test
    void noteHistoryHandsOnThePageTheCallerNamed() throws Exception {
        NoteHistoryService service = mock(NoteHistoryService.class);
        when(service.getNoteHistory(any(), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(historyRow()), 1, 1, 63));

        HarnessPageable.noteHistoryMvc(service).perform(get("/notesHistory/" + NOTE_ID)
                        .param("page", "1").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("a saved state"))
                .andExpect(jsonPath("$.totalElements").value(63))
                .andExpect(jsonPath("$.totalPages").value(63))
                .andExpect(jsonPath("$.number").value(1));

        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        // P5.1 row 5 commit 8: this harness puts no principal on the request, so the caller name handed down is null -
        // the fail-closed case, which the paging claim below is indifferent to. The named-caller hand-down is pinned in
        // controller/NoteNodeHistoryControllerTest, where a principal is put on the request on purpose.
        verify(service).getNoteHistory(eq(NOTE_ID), sent.capture(), org.mockito.ArgumentMatchers.<String>eq(null));
        assertThat(sent.getValue()).isEqualTo(PageRequest.of(1, 1));
    }

    /** A folder's saved states arrive a page at a time, newest first, with the number of saved states beside the page. */
    @Test
    void folderHistoryHandsOnTheNamedPageAndCarriesTheNumberOfSavedStates() throws Exception {
        NoteNodeHistoryService service = mock(NoteNodeHistoryService.class);
        when(service.getNoteNodeHistory(any(), any(), any())).thenReturn(HarnessPageable.measuredPage(
                List.of(folderHistoryRow()), 0, 1, 3));

        HarnessPageable.nodeHistoryMvc(service).perform(get("/notenodesHistory/" + FOLDER_ID).param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("a saved folder"))
                .andExpect(jsonPath("$.content[0].active").value(true))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(3))
                .andExpect(jsonPath("$.number").value(0));

        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        verify(service).getNoteNodeHistory(eq(FOLDER_ID), sent.capture(), org.mockito.ArgumentMatchers.<String>eq(null));
        assertThat(sent.getValue()).isEqualTo(PageRequest.of(0, 1));
    }

    /** The attachment list is paged too; its order (signature ascending, then the owner half of the new key) is written
     *  in its query, not asked for here. ASK 10 commit 2 (2026-11-02) gave the read its caller, and this harness sends
     *  no principal - so the caller this row pins is null, the same fail-closed reading the two history rows above pin
     *  with `eq(null)`: a list asked by credentials that name nobody is asked of the statements with a value no
     *  `owner_id` matches. */
    @Test
    void attachmentsListHandsOnThePageTheCallerNamed() throws Exception {
        NoteAttachmentService service = mock(NoteAttachmentService.class);
        when(service.findAllActive(any(), org.mockito.ArgumentMatchers.<String>eq(null))).thenReturn(
                HarnessPageable.measuredPage(List.of(attachment()), 1, 1, 9));

        HarnessPageable.attachmentMvc(service).perform(get("/attachments/list").param("page", "1").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].filename").value("diagram.png"))
                .andExpect(jsonPath("$.totalElements").value(9))
                .andExpect(jsonPath("$.totalPages").value(9))
                .andExpect(jsonPath("$.number").value(1));

        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        verify(service).findAllActive(sent.capture(), org.mockito.ArgumentMatchers.<String>eq(null));
        assertThat(sent.getValue()).isEqualTo(PageRequest.of(1, 1));
    }

    /**
     * The hand-off every note-side path makes: whatever the caller sent, the Pageable the service receives is the one
     * {@code com.notenode.backend.web.Paging} produced - a page number, a size, and no sort.
     */
    private static Pageable notePageSentToTheService(NoteService service, String whichList) {
        ArgumentCaptor<Pageable> sent = ArgumentCaptor.forClass(Pageable.class);
        if ("trash".equals(whichList)) {
            verify(service).getTrashNotes(sent.capture(), any());
        } else {
            verify(service).getAllNotesFromParent(eq(FOLDER_ID), sent.capture(), any());
        }
        return sent.getValue();
    }

    private static Note note(String title) {
        Note note = new Note();
        note.setId(NOTE_ID);
        note.setTitle(title);
        note.setContent("body");
        note.setParentNotenodeId(FOLDER_ID);
        note.setActive(true);
        note.setCreateDate(LocalDateTime.of(2026, 10, 29, 9, 0, 0));
        return note;
    }

    private static NoteNode folder(String name) {
        NoteNode node = new NoteNode();
        node.setId(FOLDER_ID);
        node.setName(name);
        node.setParentId(null);
        node.setActive(true);
        node.setCreateDate(LocalDateTime.of(2026, 10, 29, 9, 0, 0));
        return node;
    }

    private static NoteHistory historyRow() {
        NoteHistory row = new NoteHistory();
        row.setId(UUID.fromString("eeee0003-0000-0000-0000-000000000003"));
        row.setNoteId(NOTE_ID);
        row.setTitle("a saved state");
        row.setContent("body");
        row.setParentNoteNodeId(FOLDER_ID);
        row.setCreateDate(LocalDateTime.of(2026, 10, 29, 9, 0, 0));
        row.setActive(false);
        row.setOperation("UPDATE");
        return row;
    }

    private static NoteSearchResult searchHit() {
        // P5.7: the eighth member, `revision`, sits before `snippet` - the search answer carries the counter so a hit can
        // be opened AND saved. The history shapes do not carry one (your answer 2_7).
        return new NoteSearchResult(NOTE_ID, "Quick Tutorial", "body", FOLDER_ID,
                LocalDateTime.of(2026, 10, 29, 9, 0, 0), true, 0L, "<b>Quick</b>");
    }

    private static NoteNodeHistory folderHistoryRow() {
        NoteNodeHistory row = new NoteNodeHistory();
        row.setId(UUID.fromString("eeee0004-0000-0000-0000-000000000004"));
        row.setNotenodeId(FOLDER_ID);
        row.setName("a saved folder");
        row.setParentId(null);
        row.setCreateDate(LocalDateTime.of(2026, 10, 29, 9, 0, 0));
        row.setActive(true);
        row.setOperation("INSERT");
        return row;
    }

    private static NoteAttachment attachment() {
        NoteAttachment attachment = new NoteAttachment();
        attachment.setSha256Signature("aaaabbbbccccddddeeeeffff0000111122223333444455556666777788889999");
        // ASK 10 commit 2 (2026-11-02, ruling A1 "so no null"): the owner half of the key is named here too, because a
        // fixture that leaves it out describes a row the database can no longer hold.
        attachment.setOwnerId("notenodedemo");
        attachment.setFilename("diagram.png");
        attachment.setSizeBytes(1024L);
        attachment.setMimeType("image/png");
        attachment.setCreatedAt(java.time.OffsetDateTime.parse("2026-10-29T09:00:00+01:00"));
        attachment.setIsDeleted(false);
        return attachment;
    }
}
