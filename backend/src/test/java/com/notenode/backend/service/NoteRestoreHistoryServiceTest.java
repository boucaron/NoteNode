package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import com.notenode.backend.HarnessPageable;
import com.notenode.backend.model.NoteRestore;
import com.notenode.backend.repository.NoteRestoreRepository;

/*
 * THE READ SIDE OF `note_restore`, pinned as the hand-off it is. Opened 2026-10-30 on your word "4b"
 * (docs/P5-PLAN.md section 2 item 28): the History window was ruled to name the last text brought back from an old
 * version WITH ITS NAME AND ITS MOMENT, and the only place that pair is kept is `note_restore` - the saved copies
 * themselves are written by postgres triggers, which never see an HTTP caller and therefore carry no author.
 *
 * WHAT THIS FILE CLAIMS, and it is narrow on purpose. `NoteRestoreHistoryService` writes no filter, no order, no limit
 * and builds no row: every one of those lives in `repository/NoteRestoreRepository#findRestoresOfNote`, whose own
 * projection is pinned against `model/NoteRestore` by `repository/NativeReadProjectionTest`. So the claim worth a test
 * is that the service does NOT add a second opinion about which rows, in what order or how many - a service that
 * re-sorts or re-filters a paged read is a service whose page boundaries stop agreeing with the count its own answer
 * prints. The page that comes back is the page the read built, the same object and not a copy reshaped here.
 *
 * WHAT IS NOT PROVEN HERE, said before it is read (G46): no SQL runs in this file. The newest-first order with its
 * identifier tie-break, the `note_id` filter and the total the count-query answers belong to the statement
 * (`repository/NoteRestoreRepository`) and to this piece's live reading of the running stack.
 */
class NoteRestoreHistoryServiceTest {

    private static final UUID NOTE = UUID.fromString("b84e27e5-0000-0000-0000-000000000008");
    private static final UUID EVENT = UUID.fromString("bbbbbb01-0000-0000-0000-000000000000");
    private static final UUID SAVED = UUID.fromString("aaaaaa01-0000-0000-0000-000000000000");
    /** P5.1 row 5 commit 8: the caller whose login this service hands to the clause that inherits the note's owner. */
    private static final String CALLER = "notenodedemo";

    private static NoteRestore event() {
        NoteRestore restore = new NoteRestore();
        restore.setId(EVENT);
        restore.setNoteId(NOTE);
        restore.setNoteHistoryId(SAVED);
        restore.setRestoredBy("notenodedemo");
        restore.setRestoredAt(OffsetDateTime.parse("2026-10-30T14:11:25.000086+02:00"));
        return restore;
    }

    /** The identifier and the page travel to the read unchanged, and the page the read built comes back untouched. */
    @Test
    void theIdentifierAndThePageAskedForAreExactlyWhatTheReadIsAskedForAndItsAnswerPassesThrough() {
        NoteRestoreRepository restores = mock(NoteRestoreRepository.class);
        // A fixture a real read could produce: a page 0 that carries one row under a count of one. Page 2 carrying a
        // single row would not be - Spring Data corrects a total its own content contradicts (HarnessPageable records
        // the measurement: page 2 of size 7 with one row answers 15, offset plus rows), and a test that hands a number
        // the content contradicts measures the correction instead of the hand-off.
        Page<NoteRestore> built = HarnessPageable.measuredPage(List.of(event()), 0, HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE, 1);
        when(restores.findRestoresOfNote(eq(NOTE), any(), eq(CALLER))).thenReturn(built);

        NoteRestoreHistoryService service = new NoteRestoreHistoryService(restores);
        Pageable asked = PageRequest.of(0, HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE);

        Page<NoteRestore> answered = service.getRestoresOfNote(NOTE, asked, CALLER);

        ArgumentCaptor<UUID> note = ArgumentCaptor.forClass(UUID.class);
        ArgumentCaptor<Pageable> page = ArgumentCaptor.forClass(Pageable.class);
        ArgumentCaptor<String> caller = ArgumentCaptor.forClass(String.class);
        verify(restores).findRestoresOfNote(note.capture(), page.capture(), caller.capture());
        verifyNoMoreInteractions(restores);

        assertEquals(NOTE, note.getValue(), "the note the caller named is the note the read is asked about");
        assertEquals(CALLER, caller.getValue(),
                "P5.1 row 5 commit 8: the caller's login reaches the statement, which is where Q4 says the subject's"
                        + " owner is inherited from - this class may not judge ownership and may not name a caller itself");
        assertSame(asked, page.getValue(),
                "the page is handed to the read as it arrived - a service that rebuilt it would be a second place that "
                        + "decides page size, and this application decided that once, in application.yaml and web/Paging");
        assertSame(built, answered,
                "the answer is the page the read built: its rows, its count and its page numbers are not reshaped here");
        assertEquals(1, answered.getTotalElements());
        assertEquals(1, answered.getContent().size());
    }

    /**
     * NO OPINION OF ITS OWN IS ADDED: no sort, no extra filter, no second read, no row built here. The order of this
     * list is the statement's (`restored_at DESC, id`), and the empty answer for an identifier with nothing under it is
     * the read's, not a refusal written in this class.
     */
    @Test
    void thisServiceAddsNoSortNoFilterAndNoSecondReadToWhatTheStatementAlreadyAnswers() {
        NoteRestoreRepository restores = mock(NoteRestoreRepository.class);
        Page<NoteRestore> empty = HarnessPageable.measuredEmptyPage(0, HarnessPageable.SHIPPED_DEFAULT_PAGE_SIZE, 0);
        when(restores.findRestoresOfNote(any(UUID.class), any(), any())).thenReturn(empty);

        NoteRestoreHistoryService service = new NoteRestoreHistoryService(restores);
        Page<NoteRestore> answered = service.getRestoresOfNote(NOTE, PageRequest.of(0, 50), CALLER);

        assertSame(empty, answered, "an identifier with no events answers the read's own empty page, not a refusal");
        assertTrue(answered.getContent().isEmpty());

        ArgumentCaptor<Pageable> page = ArgumentCaptor.forClass(Pageable.class);
        verify(restores).findRestoresOfNote(eq(NOTE), page.capture(), eq(CALLER));
        verifyNoMoreInteractions(restores);
        assertTrue(page.getValue().getSort().equals(Sort.unsorted()),
                "no ordering is attached here - a second ordering would be written after the ORDER BY the statement "
                        + "already carries, which is what web/Paging refuses for every list of this application");
    }
}
