package com.notenode.backend.dto;

import java.time.OffsetDateTime;

import com.notenode.backend.model.NoteAttachment;

public class NoteAttachmentDTO {
    

    public static NoteAttachmentDTO fromNoteAttachment(NoteAttachment t) {
        NoteAttachmentDTO ret = new NoteAttachmentDTO();

        ret.setSha256Signature(t.getSha256Signature());
        ret.setFilename(t.getFilename());
        ret.setSizeBytes(t.getSizeBytes());
        ret.setMimeType(t.getMimeType());
        ret.setCreatedAt(t.getCreatedAt());
        ret.setIsDeleted(t.getIsDeleted());
        ret.setIsDuplicated(false); // Be careful with this one

        return ret;        
    }

    private String sha256Signature;
    private String filename;
    private Long sizeBytes;
    private String mimeType;
    private OffsetDateTime createdAt;
    private Boolean isDeleted;
    private Boolean isDuplicated; // Set during upload detection

    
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

    public void setIsDuplicated(Boolean isDuplicated) {
        this.isDuplicated = isDuplicated;
    }

    public Boolean getIsDuplicated() {
        return this.isDuplicated;
    }

    
}
