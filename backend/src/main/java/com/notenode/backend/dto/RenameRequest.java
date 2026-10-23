package com.notenode.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/*
 * P5.8 commit 4 (THE FIX ALONE): newTitle is @NotBlank and @Size(max = 255) because BOTH rename paths write the very
 * column the create paths validate - renameNoteTitle hands the value straight to the note.title update and
 * renameNodeTitle to the notenode.name update, and both columns are varchar(255) NOT NULL (logs/p5_f6_p58_facts.txt,
 * the rung's item 3 answered "255 ok"). Validating create but not rename would leave the same junk writable by a
 * different verb.
 *
 * This is the body of the two rename paths - PATCH /notes/{noteId}/rename and PATCH /notenodes/{nodeId}/rename.
 * It REPLACES and DELETES the one-field rename body wrapper that lived in the
 * `model/` package next to the JPA entities: a request wrapper was parked among the entities while `dto/` already
 * holds the read-side NoteAttachmentDTO. Deliberately NOT spelled out here (gotcha G36: an acceptance grep must not
 * match the text written to explain the change - `git grep` for the old class name answers ZERO on this commit).
 * Same JSON key as before. What CHANGED is the missing-key case: a body with no newTitle key used to hand null to the
 * service, and @NotBlank makes that a 400 now - which is one of the defect pins this commit re-points.
 * An earlier revision of this header said "NO VALIDATION
 * ANNOTATION YET" - true of commit 3, re-pointed here so no comment lies about the code it describes (G36 / G50).
 */
public class RenameRequest {

    @NotBlank
    @Size(max = 255) // the column the rename writes: note.title / notenode.name, both varchar(255) NOT NULL
    private String newTitle;

    public String getNewTitle() {
        return newTitle;
    }

    public void setNewTitle(String newTitle) {
        this.newTitle = newTitle;
    }

}
