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
 *  - {@link #uploadAndRegisterAttachment} CLOSED ITS COMMIT-2 INTERIM IN COMMIT 4 (ruling A8, plus A8b): the dedupe
 *    question is now "DO I HAVE THIS FILE" - the caller's own row, never another account's row and never another
 *    account's filename - a brand-new row writes its owner out of the credentials and nowhere else, a row the caller
 *    already marked STAYS marked, and a caller the credentials do not name is refused before anything is written.
 *    What that means for the bytes is spelled in the method's own header, because "the bytes are stored once" and
 *    "one row per owner" have to be made true by code and not by a sentence.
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

    /**
     * P5.1 ASK 10 COMMIT 4 (2026-11-02, docs/P5.1-PLAN.md section 22 ASK 10, rulings A8 "upload always writes a row
     * owned by the caller, reuses the stored object when the bytes already exist, never hands out another account's row
     * or another account's filename; `isDuplicated` keeps its meaning and its place in the body" and A8b "a row you own
     * that you already marked deleted STAYS marked when you re-upload those bytes", the owner's word "i").
     *
     * THE DUPE QUESTION IS NOW "DO I HAVE THIS FILE". It used to be "does ANY account hold these bytes", and the answer
     * to that question was handed straight back to the caller - another account's row, another account's filename, and
     * an `isDuplicated` true about somebody else's upload. Ruling A1 ("a file is readable only if it belongs to the
     * caller", "At the end an attachment is having a single owner, so no null") refuses that answer, and the read that
     * answered it - `NoteAttachmentService#findRowOfAnyAccount` - is not asked on this path at all any more: it stays
     * what commit 2 named it, the read that answers the 403-versus-404 question of a download and a mark, and nothing
     * else. The read this path asks is the caller's own row, marked ones included.
     *
     * RULING A8b, THE SHARP EDGE, WRITTEN AND NAMED: a row you own that you already marked deleted STAYS MARKED when
     * you upload those bytes again. This path answers your marked row back with `isDuplicated` true and writes NOTHING
     * - no new row, no re-store, and above all no un-mark. A mark is a deliberate act and un-marking is a deliberate
     * act; the two addresses that do it are `DELETE /attachments/softdelete/{sha256}` and `PATCH
     * /attachments/restore/{sha256}` (commit 3). Silently un-marking a file because somebody happened to send its bytes
     * again is the kind of write this phase refuses: the upload half of the SPA cannot be read as a restore request, and
     * the row you marked is a fact you recorded.
     *
     * "REUSES THE STORED OBJECT", SAYING WHICH HALF OF IT THE CODE DOES, because a ruling read two ways is two rules:
     * the storage key IS the hash, so one set of bytes is one object no matter how many accounts hold a row for them,
     * and nothing on this path copies an object to give a second account its own copy - that is the reuse ruling A2 and
     * ruling A8 mean, and it is what the code does. What this commit does NOT do is skip the storage write on the
     * strength of ANOTHER account's row: an upload that writes a new row stores the bytes that row names, because a row
     * whose object was assumed rather than written is a 500 waiting at the next download, and proving the object is
     * there would mean asking the any-account question ruling A3 moved out of this path. Two accounts of the same bytes
     * therefore get two rows, one object, and - at most - one redundant write of identical bytes to the same key. If the
     * redundant write is to be avoided, that is a ruling to make with its own commit, not a shortcut to take here.
     *
     * THE NAME FIRST, AND A STATUS THIS ADDRESS HAS NEVER ANSWERED (decided and named here because NO ruling settles
     * it, and the plan says so out loud): a row with `owner_id NOT NULL` cannot be written for a caller nobody can
     * name, so `CallerLogin.requireName(caller, "file", "upload")` stands as this method's first act - the same gate
     * every other write of this application runs before it writes its who-column, the same refusal ({@link
     * com.notenode.backend.exception.UnauthorizedException}, which {@code web/ApiProblemAdvice} answers as 401 in this
     * application's one error shape) and the same sentence shape. `/attachments/upload` has answered 201, 400, 413,
     * 415 and 500 and it now answers <b>401</b>: that number is NEW to this address and it is read live in the
     * after-reading the plan owes. THE ORDER IT SITS IN is named too - this method is asked after the controller has
     * already refused on a declared type (415), on the size (413) and on a claim that does not match the count (400),
     * so a nameless caller whose file is too big is refused for being too big first. A refusal before the spooling of
     * the bytes is a different decision (it belongs in the controller) and is not this commit's to make. THE ONE THING
     * THE GATE NEEDED FROM THE CONTROLLER TO BE A 401 AT ALL, measured and not predicted: `NoteAttachmentController
     * #uploadAttachment` has wrapped its service call in a `catch (Exception)` answering 500 "Upload failed: ..." since
     * P5.9 commit C2, and that catch SWALLOWED this refusal until the commit re-raised it untouched - the run answered
     * "Status expected:<401> but was:<500" before the catch was changed.
     *
     * WHAT IS UNTOUCHED: the `isDuplicated` KEY and its place in the body (ruling A8), the shape of the DTO (no owner
     * key is added - no ruling adds one), the rollback that removes the stored object when the row cannot be written,
     * and the 500 half that rollback travels in.
     */
    public NoteAttachmentDTO uploadAndRegisterAttachment(String bucket,
                                                      String sha256Signature,
                                                      InputStream fileStream,
                                                      String originalFilename,
                                                      String mimeType,
                                                      long size,
                                                      String caller) throws Exception {

        // THE NAME FIRST, before a byte is stored and before a row is written. See the header: 401 is new to this
        // address, and it is the only answer a row with no owner could ever stand for.
        String owner = CallerLogin.requireName(caller, "file", "upload");

        logger.info("Uploading and registering file: {} for caller {}", sha256Signature, owner);

       // Check if THIS CALLER already holds these bytes - "I have this file", your words of 2026-11-02 for the same
       // half of the same ruling.
       //
       // The answer is the caller's OWN row and the caller's OWN filename. A marked row of theirs answers back as it
       // stands (ruling A8b), and nothing is written: no row, no object, no un-mark.
        Optional<NoteAttachment> exists = attachmentService.findOwnedBySignature(sha256Signature, owner);
        if ( exists.isPresent() ) {
            logger.info("Caller {} already holds these bytes, returning their own row for SHA256 + {} (is_deleted {})",
                    owner, sha256Signature, exists.get().getIsDeleted());
            NoteAttachmentDTO ret = NoteAttachmentDTO.fromNoteAttachment(exists.get());
            ret.setIsDuplicated(true);
            return ret;
        }

        // File does not exist, let's add it
        minioService.uploadFile(bucket, sha256Signature, fileStream, mimeType);

        NoteAttachment attachment = new NoteAttachment();
        attachment.setSha256Signature(sha256Signature);
        // THE OWNER, written out of the credentials and nowhere else (ruling A1 "so no null", ruling A8 "a row owned by
        // the caller", ruling A3 "ownership of the file row", not "a note of mine links it"). Not out of a request
        // body, not out of the note that happens to link the file, and nowhere else in this application: this is the
        // only write of `owner_id` on a NEW row anywhere in the code, and the column itself is `updatable = false`, so
        // the pair a row is created with is the pair it keeps - no path here moves a file from one account to another.
        //
        // THE COMMIT-2 INTERIM THIS LINE CLOSES, said rather than buried: until this commit this path wrote no owner at
        // all, which is why the plan says no backend is restarted on this tree before commit 4 - against a table
        // `p5_29` has made `owner_id NOT NULL` that write was refused by the database and the rollback below removed
        // the object it had stored. That hole is closed here; `p5_29` is still unapplied, so the window it names is
        // still open until your hand runs it.
        attachment.setOwnerId(owner);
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
