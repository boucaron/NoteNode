package com.notenode.backend.model;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

/**
 * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the PRIMARY KEY CLASS of {@link NoteAttachmentLink}, which is
 * the pair (note, file) and nothing else.
 *
 * WHY A KEY CLASS AT ALL. JPA needs one object to name one row when the row's identifier is more than one column. The
 * pair IS the fact - "this note uses this file", once - so there is no surrogate id to reach for, and {@code
 * @IdClass} is how a two-column identifier is mapped. Hibernate also requires it to be a public class with a
 * no-argument constructor, to be serializable, and to carry equals/hashCode over EXACTLY the @Id fields.
 *
 * WHY THE FIELDS MIRROR THE ENTITY'S TWO @Id FIELDS NAME FOR NAME. The names have to match the entity's field names,
 * not the column names - `noteId` and `sha256Signature`, not `note_id` and `sha256_signature`. A key class whose field
 * names do not line up fails when the persistence unit is built, which is at boot, not in a test.
 */
public class NoteAttachmentLinkKey implements Serializable {

    private static final long serialVersionUID = 1L;

    private UUID noteId;
    private String sha256Signature;

    public NoteAttachmentLinkKey() {
        // required, no-argument, by JPA
    }

    public NoteAttachmentLinkKey(UUID noteId, String sha256Signature) {
        this.noteId = noteId;
        this.sha256Signature = sha256Signature;
    }

    public UUID getNoteId() {
        return noteId;
    }

    public void setNoteId(UUID noteId) {
        this.noteId = noteId;
    }

    public String getSha256Signature() {
        return sha256Signature;
    }

    public void setSha256Signature(String sha256Signature) {
        this.sha256Signature = sha256Signature;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || getClass() != o.getClass()) {
            return false;
        }

        NoteAttachmentLinkKey that = (NoteAttachmentLinkKey) o;

        return Objects.equals(noteId, that.noteId) && Objects.equals(sha256Signature, that.sha256Signature);
    }

    @Override
    public int hashCode() {
        return Objects.hash(noteId, sha256Signature);
    }
}
