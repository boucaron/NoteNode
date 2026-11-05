package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.mockito.Mockito;

import com.notenode.backend.dto.NoteSearchResult;
import com.notenode.backend.repository.NoteNodeRepository;
import com.notenode.backend.repository.NoteRepository;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group C's first slice: the two corners of `NoteService` that no test of this repository ever walked.
 *
 * THE LINES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt` (the 99-entry reading of `jacoco.xml` written 20:10):
 *  - `service/NoteService.java` **149** (the FALSE half of `value instanceof java.time.OffsetDateTime`) and **153**
 *    (`return null` - the one answer `asLocalDateTime` gives for a value that is none of the three spellings).
 *  - `service/NoteService.java` **203** (line and BOTH halves of `countNotesOfCaller(...) > 0` in `noteExists`).
 *
 * WHAT WAS ALREADY COVERED, measured before writing rather than assumed: `NoteServiceTest` line 1301
 * `searchNotesAcceptsAnyTimestampShapeTheReadHandsBack` already hands back `java.sql.Timestamp`, `LocalDateTime` and
 * `OffsetDateTime` in slot 4, so lines 141-142, 145-146, 149-150 WERE walked. What no test ever handed the mapping was
 * a slot 4 that is NONE of those three - which is the half the number says is missing, and the only honest way to reach
 * line 153 is to hand the mapping something a driver could plausibly answer for a `timestamp without time zone` column
 * and this method cannot read. `noteExists` (line 202) had never been called at all in a test: every controller test of
 * this repository mocks `NoteService`, so the real method body had never run.
 *
 * WHY THE UNREADABLE VALUE IS A STRING AND NOT A WILD CARD. The header of `asLocalDateTime` says what a native read of
 * `note.create_date` can actually be - it "depends on the driver and the Hibernate version, not on this file" - so a
 * `String` (or an `Integer`) in that slot is the shape of a wrong answer a driver could give, not a made-up type. The
 * shipped answer is `null` and this file states that; it does not ask the shipped code to be different.
 */
class ANoteSearchRowWithAStampThisCodeCannotReadIsAnsweredAsNullTest {

    private static final UUID NOTE_ID = UUID.fromString("d7a1c2e3-4f50-4a1b-9c8d-1e2f3a4b5c6d");
    private static final UUID NODE_ID = UUID.fromString("e8b2d3f4-5a61-4b2c-8d9e-2f3a4b5c6d7e");
    private static final String CALLER = "notenodedemo";

    private static final Pageable PAGE = org.springframework.data.domain.PageRequest.of(0, 50);

    private final NoteRepository notes = Mockito.mock(NoteRepository.class);
    private final NoteService service = new NoteService(
            notes,
            Mockito.mock(NoteNodeRepository.class),
            Mockito.mock(NoteAttachmentLinkService.class));

    /**
     * Slot 4 in three shapes: the `OffsetDateTime` the stack can answer (already covered, kept here so this file
     * stands on its own), a `String`, and `null`. The shipped mapping answers the last two with `null` and the answer
     * body carries a null create date rather than failing the whole search.
     */
    @Test
    void theSearchMappingHandsBackNullForASlot4ItCannotReadAndDoesNotFailTheRowItCannotRead() {
        LocalDateTime when = LocalDateTime.of(2026, 11, 5, 9, 30, 0, 0);
        OffsetDateTime asOffset = when.atOffset(ZoneOffset.UTC);

        Mockito.when(notes.searchNote(Mockito.any(), Mockito.any(), Mockito.eq(CALLER)))
                .thenReturn(new PageImpl<>(List.<Object[]>of(
                        new Object[] { NOTE_ID, "Readable", "body", NODE_ID, asOffset, Boolean.TRUE, 0L, "hit" },
                        new Object[] { NOTE_ID, "Unreadable", "body", NODE_ID, "2026-11-05T09:30", Boolean.TRUE, 1L,
                                "hit" },
                        new Object[] { NOTE_ID, "Absent", "body", NODE_ID, null, Boolean.TRUE, 2L, null }),
                        PAGE, 3));

        Page<NoteSearchResult> answer = service.searchNotes("hit", PAGE, CALLER);

        List<NoteSearchResult> rows = answer.getContent();
        assertEquals(3, rows.size());

        assertEquals(when, rows.get(0).getCreateDate(),
                "an OffsetDateTime in slot 4 is read - this half was already walked, it is repeated so this file is "
                        + "self-contained");

        assertNull(rows.get(1).getCreateDate(),
                "LINE 153 AND THE FALSE HALF OF LINE 149: a slot 4 that is none of the three spellings this method "
                        + "names is answered as no date, and the row still travels - id, title and the counter are all "
                        + "read back below");
        assertEquals("Unreadable", rows.get(1).getTitle());
        assertEquals(Long.valueOf(1L), rows.get(1).getRevision(),
                "the rest of the row is not lost because one slot could not be read");

        assertNull(rows.get(2).getCreateDate(), "and a slot 4 that is nothing at all is answered the same way");
        assertEquals("", rows.get(2).getSnippet(), "a snippet the database did not build is still an empty string");
    }

    /**
     * `noteExists` (line 202) had never been executed by a test of this repository: the 404 of
     * `GET /attachments/list?noteId=...` is decided in a controller test that mocks this service. Both halves of the
     * `> 0` on line 203 are run here - a count of 0 answers false and a count of 1 answers true.
     */
    @Test
    void noteExistsAnswersTrueForOneRowOfTheCallerAndFalseForNoneAndAsksForThatCallerOnly() {
        Mockito.when(notes.countNotesOfCaller(NOTE_ID, CALLER)).thenReturn(1L);
        assertTrue(service.noteExists(NOTE_ID, CALLER),
                "one row of this caller is a note that exists - the list address answers its 200");

        Mockito.when(notes.countNotesOfCaller(NOTE_ID, CALLER)).thenReturn(0L);
        assertFalse(service.noteExists(NOTE_ID, CALLER),
                "zero rows is the answer a note of another account gets too (ruling A6: the existence read is "
                        + "caller-scoped), and the address answers its 404 with this");

        Mockito.verify(notes, Mockito.times(2)).countNotesOfCaller(NOTE_ID, CALLER);
    }

    /**
     * The half ruling A6 names: a caller with no name matches no row. `CallerLogin` may hand `null` here (this method
     * guards nothing), and the repository predicate `AND n.ownerId = :caller` answers nothing for it - so the service
     * answers false on a null count, which is the shipped behaviour stated rather than a wish.
     */
    @Test
    void aCallerWithNoNameIsAnsweredNoNoteAndTheNameIsHandedToTheReadAsItWasGiven() {
        Mockito.when(notes.countNotesOfCaller(NOTE_ID, null)).thenReturn(0L);

        assertFalse(service.noteExists(NOTE_ID, null), "no name, no row, no note - the honest 404, not a 403");

        Mockito.verify(notes).countNotesOfCaller(NOTE_ID, null);
    }
}
