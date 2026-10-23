package com.notenode.backend.dto;

/*
 * P5.8 commit 3 (THE REFACTOR ALONE): the body of the two rename paths - PATCH /notes/{noteId}/rename and
 * PATCH /notenodes/{nodeId}/rename. It REPLACES and DELETES the one-field rename body wrapper that lived in the
 * `model/` package next to the JPA entities: a request wrapper was parked among the entities while `dto/` already
 * holds the read-side NoteAttachmentDTO. Deliberately NOT spelled out here (gotcha G36: an acceptance grep must not
 * match the text written to explain the change - `git grep` for the old class name answers ZERO on this commit).
 * Same JSON key, same null default - a body with no newTitle key still hands null to the service, which is what
 * NoteControllerTest and NoteNodeControllerTest pin today. NO VALIDATION ANNOTATION YET (D18: the annotations and
 * @Valid are the next commit, alone).
 */
public class RenameRequest {

    private String newTitle;

    public String getNewTitle() {
        return newTitle;
    }

    public void setNewTitle(String newTitle) {
        this.newTitle = newTitle;
    }

}
