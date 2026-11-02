package com.notenode.backend.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.Objects;

/**
 * P5.1 ASK 10 commit 2 (2026-11-02): ONE STORED FILE, HELD BY ONE ACCOUNT.
 *
 * WHAT THIS CLASS USED TO BE: a row named by a SHA-256 alone, which made one set of bytes one row for every account
 * of this application - a fact the database could not answer a question about, because a row with no owner has nobody
 * to ask. Ruling A1 ("a file is readable only if it belongs to the caller", plus "At the end an attachment is having
 * a single owner, so no null") and ruling A2 ("Option 2": one row per owner per file, the file table keyed by
 * (sha256_signature, owner_id), the bytes themselves still stored once) moved the identifier to a pair, and
 * {@code setup/sql/p5_29_attachmentOwner.SQL} - written, committed, OWED to the owner's hand - is the half that gives
 * the existing rows an owner, refuses an ownerless one, and re-keys the table. The mapping here and that file have to
 * agree exactly, and {@code spring.jpa.hibernate.ddl-auto: validate} is what refuses the boot if they do not.
 *
 * WHY {@code updatable = false} ON BOTH HALVES OF THE KEY, spelled because a key half is not an ordinary column:
 * ownership of a stored file is not an edit. Nothing in this application moves a file row from one account to another,
 * and a write path that could would be a transfer nobody ruled. The pair a row was created with is the pair it has.
 *
 * WHAT THE MAPPING DOES NOT DO: it does not mark anything deleted, it does not touch MinIO, and it adds no purge -
 * this application has none, on the owner's ruling of 2026-10-25, kept by row 7's "So no purge".
 */
@Entity
@Table(name = "notenode_attachments")
@IdClass(NoteAttachmentKey.class)
public class NoteAttachment {

    @Id
    @Column(name = "sha256_signature", length = 64, nullable = false, updatable = false)
    private String sha256Signature;

    /**
     * THE ONE ACCOUNT THIS ROW BELONGS TO (ruling A1, ruling A2). Read {@code character varying(255) NOT NULL} off
     * {@code note.owner_id} and {@code notenode.owner_id} before it was written ({@code p6_r210 half A}), so it is the
     * same login string the note and folder rows carry, written by the upload path out of the caller the credentials
     * named - never out of a body, and never out of the note that happens to link the file (ruling A3: "ownership of
     * the file row", not "a note of mine links it").
     */
    @Id
    @Column(name = "owner_id", length = 255, nullable = false, updatable = false)
    private String ownerId;

    @Column(name = "filename", nullable = false)
    private String filename;

    @Column(name = "size_bytes", nullable = false)
    private Long sizeBytes;

    @Column(name = "mime_type", nullable = false)
    private String mimeType;

    @Column(name = "created_at", nullable = false, columnDefinition = "TIMESTAMPTZ")
    private OffsetDateTime createdAt;

    @Column(name = "is_deleted", nullable = false)
    private Boolean isDeleted = false;

    // Constructors

    public NoteAttachment() {
        // default constructor required by JPA
    }

    /**
     * THE FULL ROW, both key halves first. A REVERSAL named rather than hidden: this constructor used to take six
     * arguments and had no way to name an owner, which is the shape ruling A1 refuses ("so no null"). It is not kept
     * as a seven-argument-with-null convenience - an ownerless file row is the one thing this ruling makes impossible,
     * and a constructor that could write one is a door left open because it was convenient. Every call site moved with
     * it, and each is named in the commit.
     */
    public NoteAttachment(String sha256Signature, String ownerId, String filename, Long sizeBytes, String mimeType,
            OffsetDateTime createdAt, Boolean isDeleted) {
        this.sha256Signature = sha256Signature;
        this.ownerId = ownerId;
        this.filename = filename;
        this.sizeBytes = sizeBytes;
        this.mimeType = mimeType;
        this.createdAt = createdAt;
        this.isDeleted = isDeleted;
    }

    // Getters and setters

    public String getSha256Signature() {
        return sha256Signature;
    }

    public void setSha256Signature(String sha256Signature) {
        this.sha256Signature = sha256Signature;
    }

    public String getOwnerId() {
        return ownerId;
    }

    /**
     * The setter exists because JPA builds an entity by setting its fields - the default constructor plus the column
     * setters, and a mapped field with no setter is not filled. It is NOT a transfer path: the column itself is
     * {@code updatable = false}, so this assignment is what a NEW row is created with and nothing an existing one can
     * be moved to. {@code AttachmentManagerService#uploadAndRegisterAttachment} is the only place in this application
     * that writes an owner here, out of the caller the credentials named.
     */
    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }

    public String getFilename() {
        return filename;
    }

    public void setFilename(String filename) {
        this.filename = filename;
    }

    public Long getSizeBytes() {
        return sizeBytes;
    }

    public void setSizeBytes(Long sizeBytes) {
        this.sizeBytes = sizeBytes;
    }

    public String getMimeType() {
        return mimeType;
    }

    public void setMimeType(String mimeType) {
        this.mimeType = mimeType;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Boolean getIsDeleted() {
        return isDeleted;
    }

    public void setIsDeleted(Boolean deleted) {
        isDeleted = deleted;
    }


    /**
     * EQUALITY OVER THE TWO KEY HALVES - A REVERSAL NAMED IN THE COMMIT IT REVERSES. This compared
     * {@code sha256Signature} alone, which was true while the signature WAS the row. It is no longer true: two
     * accounts hold the same bytes as two rows now, and an equals that ignores the owner calls two different rows the
     * same one - which is what a {@code Set<NoteAttachment>} or a Hibernate identity map would get wrong. Kept in
     * step with {@link NoteAttachmentKey#equals} and with the database's own {@code PRIMARY KEY (sha256_signature,
     * owner_id)}.
     */
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;

        NoteAttachment that = (NoteAttachment) o;

        return Objects.equals(sha256Signature, that.sha256Signature) && Objects.equals(ownerId, that.ownerId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(sha256Signature, ownerId);
    }

   
}

