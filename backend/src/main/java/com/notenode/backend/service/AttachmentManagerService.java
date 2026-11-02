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

/**
 * P5.1 ASK 10 commits 2 and 4 (2026-11-02, docs/P5.1-PLAN.md section 22 ASK 10, rulings A1, A2, A5, A8, A8b): the one
 * class of this backend that stands between a request and the storage, and the one that writes a file row - so it is
 * where "whose file is this" is either written or lost.
 *
 * WHAT MOVED IN COMMIT 2 and what waits for commit 4, both named here rather than discovered from a diff:
 *  - {@link #downloadAttachment} now takes the caller and looks up THE CALLER'S row (ruling A5). It always looked the
 *    row up again after the controller had already done it - a duplicate the same file has named as a leftover of
 *    commit C6 since 2026-10-26 - and that duplicate is not removed here, because removing a duplicate lookup is a
 *    refactor with its own consequences (D18: a refactor never rides a feature). What moved is WHICH row it looks for:
 *    unscoped, it could refuse a caller whose own row was active on the strength of another account's marked row of
 *    the same bytes - the new possibility ruling A2 opens, one signature now matching one row per owner.
 *  - {@link #uploadAndRegisterAttachment} still reads "does ANY account hold these bytes" and still hands back that
 *    row, its filename and its `isDuplicated` true (ruling A8's "never hands out another account's row or another
 *    account's filename" is commit 4's half, and so is writing the new row's owner). It is re-pointed here only
 *    because `findById(String)` no longer exists; the behaviour is unchanged and the sentence is here so the change of
 *    lookup is not read as a change of rule.
 *
 * WHY THE Bytes are still stored ONCE, and why that is not in tension with one row per owner: the storage key is the
 * hash, the database row is the pair. Two accounts uploading the same bytes get two rows and one object (ruling A2,
 * "the bytes stored once, each account holding its own row"), and no code here copies an object to make that true.
 */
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
       //
       // ASK 10 COMMIT 4'S HALF, OPEN HERE (ruling A8): this is "some account already holds these bytes", and it hands
       // back THAT row - including a filename that belongs to another account and an `isDuplicated` true about somebody
       // else's upload. The read it reuses is `findRowOfAnyAccount`, named in NoteAttachmentService as the read that
       // answers a refusal question and nothing else; it is used here only to keep this commit compiling with the
       // two-column key, and commit 4 replaces it with the caller's own row plus the caller as the new row's owner.
       // Ruling A8b is the other half of that commit: a row you own that you already marked deleted STAYS marked.
        Optional<NoteAttachment> exists = attachmentService.findRowOfAnyAccount(sha256Signature);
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
        // ASK 10 COMMIT 4 WRITES THE OWNER HERE, and this commit does not: ruling A8 ("upload always writes a row owned
        // by the caller") belongs to the upload rule of the cut shape, and writing the owner without the dedupe half
        // that goes with it is the half-refusal D18 refuses to ship. The consequence of leaving it unwritten is stated
        // rather than hidden: against a table that `p5_29` has made `owner_id NOT NULL`, this path writes a row the
        // database refuses, and the rollback below removes the object it stored - which is THE WINDOW
        // `setup/sql/p5_29_attachmentOwner.SQL` names, and the reason no backend is restarted on this tree until commit
        // 4 is in. No upload of brand-new bytes is planned in that interval.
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

    public InputStream downloadAttachment(String bucket, String sha256Signature, String caller) throws Exception {
        logger.debug("Download requested for: {}", sha256Signature);
        // ASK 10 commit 2 (ruling A5): THE CALLER'S OWN ROW, and the sentence this duplicate lookup has always raised
        // is kept unchanged - `NoteAttachmentControllerTest` pins that it reaches the client as a 500 and not a 404, for
        // the reason commit C6 wrote (nothing about the REQUEST was wrong by then: the controller answered the absence
        // and the foreign case first, so a refusal this far down says the server could not carry the request out).
        // The duplicate lookup itself is still a named leftover, not removed by this commit.
        NoteAttachment attachment = attachmentService.findOwnedBySignature(sha256Signature, caller)
            .filter(a -> !a.getIsDeleted())
            .orElseThrow(() -> new IllegalStateException("Attachment not found or has been deleted"));
        return minioService.downloadFile(bucket, sha256Signature);
    }

    /**
     * ASK 10 COMMIT 3 (2026-11-02, ruling A7) closed the mark half of this path by giving it the caller: the refusal
     * (403 for a file another account owns), the unchanged 200 (the caller's own row) and the unchanged 404 (nobody's
     * row) are decided in {@code NoteAttachmentService#softDelete(String, String)}, where the row that is judged is the
     * row that is written.
     *
     * THE HALF WORTH SAYING: NOTHING CALLS THIS METHOD. `NoteAttachmentController` has always asked the service
     * directly for the two marks, and this class keeps them only as the storage-facing pair it has always been; they
     * are uncalled, they are not deleted (deleting an uncalled path of this application says something about what is
     * allowed, and the ruling that decides that - "So no purge" - is the owner's), and both now carry the caller so
     * that if a path ever starts using them it cannot do it without one.
     */
    public boolean softDeleteAttachment(String sha256Signature, String caller) {
        logger.info("Soft delete requested for: {} by caller {}", sha256Signature, caller);
        return attachmentService.softDelete(sha256Signature, caller);
    }

    /** The twin of {@link #softDeleteAttachment}, uncalled for the same reason and carrying the caller for the same
     *  reason. */
    public boolean restoreAttachment(String sha256Signature, String caller) {
        logger.info("Restore requested for: {} by caller {}", sha256Signature, caller);
        return attachmentService.restore(sha256Signature, caller);
    }
}
