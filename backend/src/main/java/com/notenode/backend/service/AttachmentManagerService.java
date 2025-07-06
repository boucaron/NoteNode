package com.notenode.backend.service;

import com.notenode.backend.dto.NoteAttachmentDTO;
import com.notenode.backend.model.NoteAttachment;
import io.minio.RemoveObjectArgs;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.time.OffsetDateTime;
import java.util.Optional;

@Service
public class AttachmentManagerService {

    private static final Logger logger = LoggerFactory.getLogger(AttachmentManagerService.class);

    private final MinioService minioService;
    private final NoteAttachmentService attachmentService;

    public AttachmentManagerService(MinioService minioService,
                                    NoteAttachmentService attachmentService) {
        this.minioService = minioService;
        this.attachmentService = attachmentService;
    }

    public NoteAttachmentDTO uploadAndRegisterAttachment(String bucket,
                                                      String sha256Signature,
                                                      InputStream fileStream,
                                                      String originalFilename,
                                                      String mimeType,
                                                      long size) throws Exception {

        logger.info("Uploading and registering file: {}", sha256Signature);

       // Check if the sha256Signature already exists
        Optional<NoteAttachment> exists = attachmentService.findById(sha256Signature);
        if ( exists.isPresent() ) {
            logger.info("User tries to upload the same file returns the existing one for SHA256 + {}", sha256Signature);
            NoteAttachmentDTO ret = NoteAttachmentDTO.fromNoteAttachment(exists.get());
            ret.setIsDuplicated(true);
            return ret;
        }

        // File does not exist, let's add it
        minioService.uploadFile(bucket, sha256Signature, fileStream, mimeType);

        NoteAttachment attachment = new NoteAttachment();
        attachment.setSha256Signature(sha256Signature);
        attachment.setFilename(originalFilename);
        attachment.setMimeType(mimeType);
        attachment.setSizeBytes(size);
        attachment.setCreatedAt(OffsetDateTime.now());
        attachment.setIsDeleted(false);

        try {
            NoteAttachment saved = attachmentService.save(attachment);
            logger.info("Attachment metadata saved: {}", sha256Signature);
            NoteAttachmentDTO ret = NoteAttachmentDTO.fromNoteAttachment(saved);
            ret.setIsDuplicated(false);
            return ret;
        } catch (Exception dbException) {
            logger.error("Database save failed for file: {}, attempting to rollback MinIO upload", sha256Signature, dbException);
            try {
                minioService.getMinioClient().removeObject(
                    RemoveObjectArgs.builder()
                        .bucket(bucket)
                        .object(sha256Signature)
                        .build()
                );
                logger.info("Rolled back MinIO object for: {}", sha256Signature);
            } catch (Exception cleanupEx) {
                logger.warn("Failed to remove orphaned MinIO object: {}", sha256Signature, cleanupEx);
            }
            throw dbException;
        }
    }

    public InputStream downloadAttachment(String bucket, String sha256Signature) throws Exception {
        logger.debug("Download requested for: {}", sha256Signature);
        NoteAttachment attachment = attachmentService.findById(sha256Signature)
            .filter(a -> !a.getIsDeleted())
            .orElseThrow(() -> new IllegalStateException("Attachment not found or has been deleted"));
        return minioService.downloadFile(bucket, sha256Signature);
    }

    public boolean softDeleteAttachment(String sha256Signature) {
        logger.info("Soft delete requested for: {}", sha256Signature);
        return attachmentService.softDelete(sha256Signature);
    }

    public boolean restoreAttachment(String sha256Signature) {
        logger.info("Restore requested for: {}", sha256Signature);
        return attachmentService.restore(sha256Signature);
    }
}
