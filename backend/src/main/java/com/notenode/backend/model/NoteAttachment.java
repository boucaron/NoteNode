package com.notenode.backend.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.Objects;

@Entity
@Table(name = "notenode_attachments")
public class NoteAttachment {

    @Id
    @Column(name = "sha256_signature", length = 64, nullable = false, updatable = false)
    private String sha256Signature;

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

    public NoteAttachment(String sha256Signature, String filename, Long sizeBytes, String mimeType, OffsetDateTime createdAt, Boolean isDeleted) {
        this.sha256Signature = sha256Signature;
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


     @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;

        NoteAttachment that = (NoteAttachment) o;

        return Objects.equals(sha256Signature, that.sha256Signature);
    }

    @Override
    public int hashCode() {
        return sha256Signature != null ? sha256Signature.hashCode() : 0;
    }

   
}

