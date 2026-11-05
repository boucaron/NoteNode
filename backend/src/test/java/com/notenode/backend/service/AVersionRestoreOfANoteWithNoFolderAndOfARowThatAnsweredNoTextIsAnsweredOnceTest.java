package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.repository.NoteHistoryRepository;
import com.notenode.backend.repository.NoteRepository;
import com.notenode.backend.repository.NoteRestoreRepository;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group G's fourth slice - three branch halves of `service/NoteVersionRestoreService`, the address behind
 * `PATCH /notes/{noteId}/restoreVersion/{savedVersionId}`.
 *
 * THE HALVES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt`:
 *  - **178** `1 of 2` - `stored.getParentNotenodeId() != null`, the FALSE half: a note row with NO folder of its own,
 *    for which the title rule is not judged at all ("A row with no folder of its own has no folder to be unique inside;
 *    the rule is per folder", the comment at line 184-185).
 *  - **212** and **213** `1 of 2` each - `row.getTitle() == null ? 0 : row.getTitle().length()` and the same for the
 *    content, on the log line the write ends with. The false halves are the null halves: a read back that answers a row
 *    with no title and no text.
 *
 * WHAT IS ALREADY COVERED, measured before writing (G40): `NoteVersionRestoreServiceTest` runs the success path with a
 * row that HAS a folder (`PARENT`, its line 149) and with a read-back row that carries both a title and a body, which
 * is why the number lists 212/213's null halves and 178's no-folder half and not their other sides. This file adds the
 * missing halves only and does not re-run what is already green.
 *
 * WHY A ROW WITH NO TITLE AND NO TEXT IS WORTH RUNNING EVEN THOUGH THE DATABASE FORBIDS IT. The columns are NOT NULL in
 * `setup/sql` and in the mapping, so a read back answering null in either is a storage contradiction, not a case a
 * caller can cause - the header of `isTheTextTheRowAlreadyCarries` (line 220-222) says as much. What this row pins is
 * the shipped answer to that contradiction: the log line counts it as ZERO characters and the write still returns the
 * row. The alternative - a `NullPointerException` inside a logger call after a guarded write already reported one row
 * written - is a 500 for a fact about a log line, and this file measures that it does not happen. It is a defensive
 * shape and it is named as one, not a claim that Postgres answers nulls.
 */
class AVersionRestoreOfANoteWithNoFolderAndOfARowThatAnsweredNoTextIsAnsweredOnceTest {

    private static final UUID NOTE_ID = UUID.fromString("5f6a7b8c-9d01-4e12-9f30-6a7b8c9d0e12");
    private static final UUID VERSION_ID = UUID.fromString("6a7b8c9d-0e12-4f23-8a41-7b8c9d0e1f23");
    private static final String CALLER = "notenodedemo";

    private final NoteRepository notes = mock(NoteRepository.class);
    private final NoteHistoryRepository history = mock(NoteHistoryRepository.class);
    private final NoteRestoreRepository restores = mock(NoteRestoreRepository.class);
    private final NoteAttachmentLinkService links = mock(NoteAttachmentLinkService.class);
    private final NoteVersionRestoreService service =
            new NoteVersionRestoreService(notes, history, restores, links);

    /** The row BEFORE the write: the caller's own, at counter 0, with a text different from the saved version's. */
    private static Note row(UUID id, UUID parentId, String title, String content) {
        Note note = new Note();
        note.setId(id);
        note.setTitle(title);
        note.setContent(content);
        note.setParentNotenodeId(parentId);
        note.setActive(Boolean.TRUE);
        note.setOwnerId(CALLER);
        note.setRevision(0L);
        return note;
    }

    private static NoteHistory savedState(String title, String content) {
        NoteHistory saved = new NoteHistory();
        saved.setId(VERSION_ID);
        saved.setNoteId(NOTE_ID);
        saved.setTitle(title);
        saved.setContent(content);
        saved.setActive(Boolean.TRUE);
        saved.setOperation("UPDATE");
        return saved;
    }

    /**
     * LINE 178, THE FALSE HALF. A note whose `parent_notenode_id` is null - the shape the protected-root ruling made
     * unreachable through the shipped addresses but which the row of a legacy import can still carry - and a saved
     * version whose text differs from the row's, so the write runs. The title rule is not consulted at all, which this
     * row measures on the mock: `findNotesHoldingTitleOtherThan`, the read the title rule is built on, was NEVER asked.
     */
    @Test
    void aVersionRestoreIntoANoteWithNoFolderOfItsOwnSkipsTheTitleRuleAndWritesTheRow() {
        Note noFolder = row(NOTE_ID, null, "Current title", "the text the row carries now");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(noFolder),
                Optional.of(row(NOTE_ID, null, "Old title", "text from the saved version")));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState("Old title", "text from the saved version")));
        when(notes.restoreVersionRow(eq(NOTE_ID), eq("Old title"), eq("text from the saved version"), eq(CALLER),
                any(), anyLong(), anyLong(), eq(CALLER))).thenReturn(1);

        RestoreOutcome<Note> outcome = service.restoreVersion(NOTE_ID, VERSION_ID, 0L, CALLER);

        assertTrue(outcome.written(), "the write ran, and nothing about the folder rule stopped it");
        verify(notes, never()).findNotesHoldingTitleOtherThan(any(), anyString(), any(), anyString());
        verify(notes).restoreVersionRow(eq(NOTE_ID), eq("Old title"), eq("text from the saved version"), eq(CALLER),
                any(), eq(0L), eq(1L), eq(CALLER));
    }

    /**
     * LINES 212 AND 213, THE NULL HALVES. The guarded statement answered one row written and the read back answered a
     * row with no title and no text. The shipped answer counts both as ZERO characters on the log line and returns the
     * row - no `NullPointerException` from inside the logger, and no rewrite of a completed write into a failure.
     */
    @Test
    void aRowReadBackWithNoTitleAndNoTextIsCountedAsZeroCharactersAndTheWriteStillAnswersTheRow() {
        Note stored = row(NOTE_ID, NOTE_ID, "Current title", "the text the row carries now");
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState("Old title", "old text")));
        when(notes.restoreVersionRow(eq(NOTE_ID), any(), any(), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored), Optional.of(row(NOTE_ID, NOTE_ID, null, null)));

        RestoreOutcome<Note> outcome = service.restoreVersion(NOTE_ID, VERSION_ID, 0L, CALLER);

        assertTrue(outcome.written());
        assertNull(outcome.row().getTitle(), "the row the read back answered really did carry no title - that is the"
                + " shape lines 212-213 are about, and it is counted as 0 rather than throwing");
        assertNull(outcome.row().getContent());
    }

    /**
     * THE CONTRAST, run in the same file so the row above cannot be read as "the counts are always zero": a read-back
     * row carrying a title and a text is counted by length, which is what the log line was written to say.
     */
    @Test
    void aRowReadBackWithATitleAndATextIsCountedByTheirLengths() {
        Note stored = row(NOTE_ID, NOTE_ID, "Current title", "the text the row carries now");
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState("Old title", "old text")));
        when(notes.restoreVersionRow(eq(NOTE_ID), any(), any(), eq(CALLER), any(), anyLong(), anyLong(), eq(CALLER)))
                .thenReturn(1);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(stored),
                Optional.of(row(NOTE_ID, NOTE_ID, "Old title", "old text")));

        RestoreOutcome<Note> outcome = service.restoreVersion(NOTE_ID, VERSION_ID, 0L, CALLER);

        assertEquals("Old title", outcome.row().getTitle());
        assertEquals("old text", outcome.row().getContent());
        assertEquals(9, outcome.row().getTitle().length(), "the lengths the log line counts, spelled out so the"
                + " difference from the row above is a number and not a description");
        assertEquals(8, outcome.row().getContent().length());
    }
}
