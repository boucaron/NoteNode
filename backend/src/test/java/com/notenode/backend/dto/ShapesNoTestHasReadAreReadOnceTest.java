package com.notenode.backend.dto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.model.NoteAttachmentLink;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): THE ACCESSORS AND THE ONE RECORD FACTORY THAT NO TEST OF THIS
 * REPOSITORY READS ARE READ, AND NOTHING ELSE ABOUT THESE SHAPES MOVES. Row L1's measured remainder, group D of
 * `docs/LEFTOVERS-PLAN.md` section 13.
 *
 * THE LINES, measured from jacoco.xml at this act and quoted here so a later hand does not have to re-derive them:
 *  - `dto/NodeWriteRequest.java` **74, 75** (`setCreateDate`) and **82, 83** (`setActive`).
 *  - `dto/NoteAttachmentDTO.java` **50** (`getSizeBytes`), **58** (`getMimeType`), **66** (`getCreatedAt`).
 *  - `model/NoteAttachmentLink.java` **93, 94** (`setCreatedAt` - the one setter of that row that no path of this
 *    application calls, because a link's stamp is written once, at the moment the pair is made).
 *
 * TWO MEASURED CORRECTIONS TO THIS FILE, MADE IN THIS FILE BEFORE ANY COMMIT, BOTH FROM A RUN AND NOT FROM A GUESS.
 *  - `new NoteAttachmentLink(UUID, String, String, OffsetDateTime)` does not exist. The first `test-compile` said so
 *    in one error (`no suitable constructor found`, line 78): the shipped factories are the no-arg JPA one and
 *    `NoteAttachmentLink(UUID noteId, String sha256Signature, OffsetDateTime createdAt)` - a link carries NO owner
 *    (`NoteAttachmentLink` header: ownership arrives for every table at row 10), so the fourth argument was mine.
 *  - `new NodeWriteRequest().getActive()` is `Boolean.TRUE`, not `null`. The first `test` run refused the assertion
 *    (`expected: <null> but was: <true>`): the field is initialised to `true` on line 35, mirroring
 *    `NoteNode.active`'s own initializer. What this file states now is what the shipped shape does.
 *
 * WHY THIS IS WORTH A TEST AND NOT A SHRUG. An accessor nobody reads is an accessor nobody knows the shape of: its
 * null-handling, its type and whether it returns the field or a copy are all decisions that no test has ever had to
 * state. Running them once states them. It does not change one line of shipped behaviour, and it does not make a
 * setter "used": `setCreatedAt` stays uncalled by main code after this file, which is a fact the number now agrees
 * with rather than a claim this file has to make.
 */
class ShapesNoTestHasReadAreReadOnceTest {

    private static final UUID NOTE_ID = UUID.fromString("6a5b4c3d-2e1f-4a0b-8c9d-0e1f2a3b4c5d");
    private static final String SHA = "c".repeat(64);
    private static final String CALLER = "notenodedemo";

    @Test
    void theFolderWriteShapeCarriesACreateDateAndAnActiveFlagAndNothingDecidesThemForTheCaller() {
        NodeWriteRequest request = new NodeWriteRequest();
        assertNull(request.getCreateDate(), "a request that names no create date carries none - the database writes it");
        assertEquals(Boolean.TRUE, request.getActive(),
                "MEASURED, NOT ASSUMED: the first run of this file expected null here and the run refused it - the field"
                        + " is initialised to true on line 35, mirroring NoteNode.active's own initializer, so a body"
                        + " that says nothing about the flag still says active");

        LocalDateTime stamp = LocalDateTime.of(2026, 11, 5, 10, 15, 0, 0);
        request.setCreateDate(stamp);
        request.setActive(Boolean.FALSE);

        assertEquals(stamp, request.getCreateDate(), "the value written is the value read back");
        assertEquals(Boolean.FALSE, request.getActive(), "a false is a false and not a null");

        request.setCreateDate(null);
        request.setActive(Boolean.TRUE);
        assertNull(request.getCreateDate(), "the setter accepts a null, which is why the read is what it is");
        assertEquals(Boolean.TRUE, request.getActive(), "and it accepts a true");

        request.setActive(null);
        assertNull(request.getActive(), "and the setter will hold a null if a body writes active as null - the shape"
                + " refuses nothing, which is the fact this line exists to state");
    }

    @Test
    void theFileAnswerShapeCarriesItsSizeItsTypeAndItsStampBecauseEveryOneOfThemIsAPartOfWhatACallerSees() {
        OffsetDateTime createdAt = OffsetDateTime.of(2026, 11, 5, 10, 15, 0, 0, ZoneOffset.ofHours(1));
        NoteAttachment row = new NoteAttachment(SHA, CALLER, "diagram.png", 2048L, "image/png", createdAt, false);

        NoteAttachmentDTO answer = NoteAttachmentDTO.fromNoteAttachment(row);

        assertEquals(2048L, answer.getSizeBytes(), "the size the row carries is the size the caller is told");
        assertEquals("image/png", answer.getMimeType(), "and so is the declared type");
        assertEquals(createdAt, answer.getCreatedAt(), "and so is the stamp the row was written with");
        assertEquals(SHA, answer.getSha256Signature());
        assertEquals(Boolean.FALSE, answer.getIsDuplicated(),
                "the shape built from a row is not an upload answer, so it says nothing was duplicated");
    }

    @Test
    void theLinkRowCarriesASetterNoPathOfThisApplicationCallsAndThisFileNamesThatByRunningItOnce() {
        OffsetDateTime made = OffsetDateTime.of(2026, 11, 5, 10, 15, 0, 0, ZoneOffset.ofHours(1));
        NoteAttachmentLink link = new NoteAttachmentLink(NOTE_ID, SHA, made);
        assertSame(made, link.getCreatedAt(), "the pair is made with its stamp, in the constructor");

        OffsetDateTime moved = OffsetDateTime.of(2026, 12, 1, 8, 0, 0, 0, ZoneOffset.ofHours(1));
        link.setCreatedAt(moved);

        assertEquals(moved, link.getCreatedAt(),
                "the setter exists because the mapping needs it, and NO path of this application calls it - this file"
                        + " runs it once so the shape is measured rather than assumed, and it changes nothing shipped");
        assertTrue(link.getNoteId().equals(NOTE_ID) && link.getSha256Signature().equals(SHA),
                "the two halves of the key are still the pair they were made from");
    }
}
