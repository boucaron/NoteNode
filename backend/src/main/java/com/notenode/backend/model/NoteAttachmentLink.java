package com.notenode.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

/**
 * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your word "Ok great, now let's start Row 7"), the row of
 * `public.note_attachment` created by `setup/sql/p5_18_attachmentLinksOnNotes.SQL`: ONE FILE, used by ONE NOTE, once.
 *
 * WHAT THE TABLE SAYS AND WHAT IT DOES NOT. Before this piece, one uploaded file was one row of
 * `notenode_attachments` keyed by its own SHA256 and NOTHING in the database said which note used it (measured
 * read-only 2026-10-30: 10 attachment rows, 12 note rows, 3 notes whose text carries an attachment link, 7 distinct
 * links, 3 files referenced by no note). This row is the missing fact. It is many-to-many on your word of the same
 * day - "the link is still available because it can be reused in other notes" - so the same file can be paired with
 * any number of notes and the file itself is still ONE row, which is what the upload path already does when the same
 * bytes are uploaded twice (`AttachmentManagerService` answers the row it found with `isDuplicated` TRUE).
 *
 * WHY NO COUNTER AND NO DELETED FLAG, both ruled rather than assumed.
 *  - NO `revision`: your answer 6a of 2026-10-30 was "no". A link row is not something a caller edits; it is what a
 *    note save leaves behind, and that save is already judged by the note's own counter (`NoteRepository#editNoteRow`,
 *    P5.7). A counter here would be a second number describing a write the first number already refused, and it would
 *    drag `RevisionGuard` - which today guards `note` and `notenode` and nothing else - into a third table.
 *  - NO `is_deleted`: your answer 3 was (a). Marking a note marks NOTHING else (the measured fact of item 22 stands),
 *    so a link never has a deleted state to carry and a note restore has nothing to bring back. A link either is still
 *    in the note's text or it is not, and the note's next save decides which (see `NoteAttachmentLinkService`).
 *  - NO `owner_id`: nothing in these tables has an owner yet; ownership is row 10 (`P5.1`) and it arrives for every
 *    table at once there.
 *
 * WHY `created_at` EXISTS AND WHAT IT IS NOT. The pair has a moment of its own: when this note first came to use this
 * file. It is NOT the note's `create_date` and NOT the file's `created_at`, and no read of this application sorts or
 * filters by it today - it is written so that a question like "when did this note start using this picture" has an
 * answer instead of having to be inferred. Sorting a paged list by it would need the order written down in the
 * repository, the way every other paged read of this application writes its order down.
 *
 * WHY BOTH FIELDS ARE `updatable = false`. A link row is never edited: it is written when a note's text carries the
 * link and deleted when it does not. A mapping that allows an update would invite an UPDATE that changes which note or
 * which file a pair names, which is the same as deleting one pair and writing another, and that is what the sync does
 * explicitly. The insert-only rule is behaviour, so it is spelled out rather than left to the service's good intentions.
 *
 * WHAT 2026-11-11 (WP-DB-2 OF docs/DB-SECURITY-PLAN.md, THE OWNER'S WORD `T1`) ADDS, said in NEW text while every
 * sentence above it stands unmoved as the claim of the stage it was written in. The bullet "NO `is_deleted`" was true of
 * that stage: a link never had a deleted state to carry, because a link the text stopped naming was REMOVED. From
 * 2026-11-11 a link the text stops naming is MARKED and KEPT -- `setup/sql/attachmentActiveFlag.SQL` gives this table a
 * fourth column, `active boolean NOT NULL DEFAULT true`, and the owner's word `T1` rules that inactive pairs of this
 * table are ACCEPTED forever, with no purge opened and no reverse read written. So this row carries a flag, and it is the
 * ONE field a link row may change. The pair stays `updatable = false`, so WHICH note and WHICH file a pair names is still
 * not editable -- what changes is whether the note carries it. `NoteAttachmentLinkKey` is untouched and `equals` and
 * `hashCode` below still name the pair ALONE, which is the ruling this change must not blur: the flag is the fourth
 * field of the row and NOT half of its identity, pinned on the other side of the suite by
 * `model/CompositeKeyClassesMirrorTheEntitysOwnIdFieldsTest`.
 *
 * WHY THE JAVA SIDE INITIALISES IT TO `true`, which is not taste and not cosmetic -- it is the quietest failure this
 * change could have carried. The database also defaults the column, and a Postgres default is consulted only when the
 * INSERT omits the column, while Hibernate names EVERY mapped field in the INSERT it builds for a new entity. A field
 * left at Java's implicit `false` would therefore be SENT as `false`, and the application would write an INACTIVE link
 * for a note that really carries the file: a link the screen never shows and the sync believes it just wrote. The value
 * is named where a row is constructed. `@ColumnDefault("true")` is the other honest route and was NOT chosen -- it
 * informs Hibernate about the default without making the Java object answer the same question a test can read. And no
 * setter is called on the save path either: the two bulk UPDATEs of `repository/NoteAttachmentLinkRepository` own every
 * CHANGE of the flag, and two sources for one fact is exactly what `NoteAttachmentLinkService#syncNote`'s own header
 * refuses about the caller.
 */
@Entity
@Table(name = "note_attachment")
@IdClass(NoteAttachmentLinkKey.class)
public class NoteAttachmentLink {

    @Id
    @Column(name = "note_id", nullable = false, updatable = false)
    private UUID noteId;

    @Id
    @Column(name = "sha256_signature", length = 64, nullable = false, updatable = false)
    private String sha256Signature;

    @Column(name = "created_at", nullable = false, columnDefinition = "TIMESTAMPTZ")
    private OffsetDateTime createdAt;

    /**
     * THE MARKED FORM OF 2026-11-11: the fourth column of `public.note_attachment`, and the one field of this row that
     * may change. `true` means this note carries this file now; `false` means its text stopped naming it and the pairing
     * is kept instead of removed (the owner's word `T1`). It is initialised to `true` in Java for the reason the header
     * above gives, and it is NOT half of this row's identity.
     */
    @Column(name = "active", nullable = false)
    private boolean active = true;

    public NoteAttachmentLink() {
        // default constructor required by JPA
    }

    public NoteAttachmentLink(UUID noteId, String sha256Signature, OffsetDateTime createdAt) {
        this.noteId = noteId;
        this.sha256Signature = sha256Signature;
        this.createdAt = createdAt;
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

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    /** Reads the flag the JavaBean way every `active` mapping of this application reads. */
    public boolean isActive() {
        return active;
    }

    /**
     * Sets the flag. NOT called on the save path: every CHANGE of it belongs to `deactivateAllForNote` or
     * `reactivateNamedForNote` in `repository/NoteAttachmentLinkRepository`, so that one fact has one writer.
     */
    public void setActive(boolean active) {
        this.active = active;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || getClass() != o.getClass()) {
            return false;
        }

        NoteAttachmentLink that = (NoteAttachmentLink) o;

        return Objects.equals(noteId, that.noteId)
                && Objects.equals(sha256Signature, that.sha256Signature);
    }

    @Override
    public int hashCode() {
        return Objects.hash(noteId, sha256Signature);
    }
}
