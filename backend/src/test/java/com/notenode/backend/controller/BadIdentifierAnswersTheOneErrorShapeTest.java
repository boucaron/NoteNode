package com.notenode.backend.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.notenode.backend.HarnessPageable;
import com.notenode.backend.service.NoteHistoryService;
import com.notenode.backend.service.NoteService;

/**
 * CANDIDATE 4 OF {@code docs/P5-PLAN.md} SECTION 5 - "the note history address answers a bad identifier in the shape this
 * phase replaced" - CLOSED ON THE OWNER'S WORD OF 2026-11-01 (the ask list of {@code docs/P5-ITEM26-STOP-20261101-1550.md},
 * ask 3, answered "go" on the recommendation to close it). This file is the pin that piece left behind.
 *
 * WHAT WAS MEASURED BEFORE A LINE WAS CHANGED, live on the running backend (pid 9556, the 15:37:18 boot), read-only, no
 * restart, credentials read from the git-ignored {@code application-dev.yaml} and never printed, the readings saved to
 * C:/msys64/tmp/p5_r343_badid_before.txt:
 *
 * <pre>
 *   /notesHistory/not-a-uuid      -> HTTP 500   119 bytes
 *     {"timestamp":...,"status":500,"error":"Internal Server Error","path":"/notesHistory/not-a-uuid"}
 *   /notes/parent/not-a-uuid      -> HTTP 500   119 bytes
 *     {"timestamp":...,"status":500,"error":"Internal Server Error","path":"/notes/parent/not-a-uuid"}
 *   /notenodesHistory/not-a-uuid  -> HTTP 400   121 bytes
 *     {"detail":"Invalid UUID format: not-a-uuid","instance":"/notenodesHistory/not-a-uuid","status":400,"title":"Bad Request"}
 * </pre>
 *
 * THE SECOND READING IS A FINDING THE SECTION-5 ENTRY DID NOT NAME. The entry named the note-history address, and only
 * that one. Re-probing the reads of this server rather than trusting the entry's own list found the same half of the same
 * problem at {@code GET /notes/parent/{id}} - the address the browser asks for every folder it opens. Both were folded;
 * neither was folded quietly into the other, and the pair that proves them travels as two tests here.
 *
 * WHY THE 500 WAS A 500 AT ALL, read out of the only place a refusing layer is named ({@code logs/backend.log}, lines 542
 * and 655 of 2026-11-01, stamped 16:01:10 local): {@code dispatcherServlet ... threw exception [Request processing failed:
 * java.lang.IllegalArgumentException: Invalid UUID format: not-a-uuid]}. Both controllers caught the parse failure and
 * re-threw an ordinary {@link IllegalArgumentException}, which nothing in {@code web/ApiProblemAdvice} maps and which
 * {@code ResponseEntityExceptionHandler} does not map either, so the throw left this application's resolver chain and the
 * container answered with Boot's own error body - {@code timestamp} / {@code status} / {@code error} / {@code path}, and
 * not one of {@code detail} / {@code instance} / {@code title}. That body was the only refusal of this application that
 * did not wear the shape this phase exists to make the only shape.
 *
 * WHAT THE FOLD IS, and it is not a new refusal invented here: it is the one every other read and write of this server
 * already makes - {@code NoteNodeHistoryController:76}, {@code NoteRestoreHistoryController:72},
 * {@code NoteVersionRestoreController:133} and six sites in {@code NoteController} itself. 400, the sentence this server
 * already writes for the case ("Invalid UUID format: " plus what the caller actually typed), the cause carried into the
 * refusal so the parse failure still reaches the log. {@code 500 before / 400 now} is a status change and it is written
 * in both javadocs it belongs to rather than being left for a reader to notice in a status line.
 *
 * WHAT THESE TWO TESTS DO NOT PROVE, named rather than implied: they run {@code MockMvcBuilders.standaloneSetup} over the
 * real controllers with {@code ApiProblemAdvice} installed, so they prove what the controller and the advice answer
 * together, not what the running process answers. The live half of this piece is the probe taken after the restart this
 * piece needs, recorded in {@code docs/P5-PLAN.md} section 0 and in the stop note, against the same three addresses.
 */
class BadIdentifierAnswersTheOneErrorShapeTest {

    /** The identifier every malformed-identifier probe of this repository uses, and the text it must answer with. */
    private static final String NOT_AN_IDENTIFIER = "not-a-uuid";

    private static final String EXPECTED_SENTENCE = "Invalid UUID format: not-a-uuid";

    /**
     * {@code GET /notesHistory/{id}} - the address the History window asks, and the one the section-5 entry named. 400 in
     * the shared shape, four fields, no {@code type}, the refusing sentence in {@code detail} - and nothing asked of the
     * data, because an identifier that cannot be one never reaches the read behind it.
     */
    @Test
    void theNoteHistoryAddressRefusesAnIdentifierThatIsNotOneInTheSharedErrorShape() throws Exception {
        NoteHistoryService service = mock(NoteHistoryService.class);

        HarnessPageable.noteHistoryMvc(service).perform(get("/notesHistory/" + NOT_AN_IDENTIFIER))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notesHistory/" + NOT_AN_IDENTIFIER))
                .andExpect(jsonPath("$.detail").value(EXPECTED_SENTENCE))
                .andExpect(jsonPath("$.type").doesNotExist());

        verify(service, never()).getNoteHistory(any(java.util.UUID.class), any(), any());
    }

    /**
     * {@code GET /notes/parent/{id}} - the finding the entry did not name, measured on the same probe run. Same refusal,
     * same shape, same sentence, same nothing-asked-of-the-data. It is the address the browser asks for every folder it
     * opens, so the 500 this folds was the reachable half of the pair.
     */
    @Test
    void theNotesOfAFolderAddressRefusesAnIdentifierThatIsNotOneInTheSharedErrorShape() throws Exception {
        NoteService service = mock(NoteService.class);

        HarnessPageable.noteMvc(service).perform(get("/notes/parent/" + NOT_AN_IDENTIFIER))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Bad Request"))
                .andExpect(jsonPath("$.instance").value("/notes/parent/" + NOT_AN_IDENTIFIER))
                .andExpect(jsonPath("$.detail").value(EXPECTED_SENTENCE))
                .andExpect(jsonPath("$.type").doesNotExist());

        verify(service, never()).getAllNotesFromParent(any(java.util.UUID.class), any(), any());
    }

    /**
     * THE TWO ANSWERS AGREE ON EVERYTHING BUT THE ADDRESS. Pinned because the point of the fold is one shape, and a shape
     * two addresses wear slightly differently is the same defect wearing a different hat: same status, same title, same
     * sentence, same four fields - and none of the fields the framework's old body carried. {@code instance} is the one
     * value allowed to differ, because it names where the caller was standing.
     */
    @Test
    void bothRefusalsWearTheSameFieldsAndTheSameSentence() throws Exception {
        NoteHistoryService historyService = mock(NoteHistoryService.class);
        NoteService noteService = mock(NoteService.class);

        List<org.springframework.test.web.servlet.ResultActions> refusals = List.of(
                HarnessPageable.noteHistoryMvc(historyService).perform(get("/notesHistory/" + NOT_AN_IDENTIFIER)),
                HarnessPageable.noteMvc(noteService).perform(get("/notes/parent/" + NOT_AN_IDENTIFIER)));

        for (org.springframework.test.web.servlet.ResultActions refusal : refusals) {
            refusal.andExpect(status().isBadRequest())
                    .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                    .andExpect(jsonPath("$.status").value(400))
                    .andExpect(jsonPath("$.title").value("Bad Request"))
                    .andExpect(jsonPath("$.detail").value(EXPECTED_SENTENCE))
                    .andExpect(jsonPath("$.instance").exists());

            // The five keys the framework's own 500 body carried, pinned absent on BOTH halves.
            for (String oldShapeKey : List.of("type", "errors", "timestamp", "error", "path")) {
                refusal.andExpect(jsonPath("$." + oldShapeKey).doesNotExist());
            }
        }

        verify(historyService, never()).getNoteHistory(any(java.util.UUID.class), any(), any());
        verify(noteService, never()).getAllNotesFromParent(any(java.util.UUID.class), any(), any());
    }
}
