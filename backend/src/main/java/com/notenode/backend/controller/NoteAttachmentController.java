package com.notenode.backend.controller;

import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.service.AttachmentManagerService;
import com.notenode.backend.service.NoteAttachmentService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;

@RestController
@RequestMapping("/api/attachments")
public class NoteAttachmentController {

    private final AttachmentManagerService attachmentManagerService;
    private final NoteAttachmentService noteAttachmentService;

    @Value("${minio.bucket.name}")
    private String minioBucket;

    public NoteAttachmentController(AttachmentManagerService attachmentManagerService,
                                    NoteAttachmentService noteAttachmentService) {
        this.attachmentManagerService = attachmentManagerService;
        this.noteAttachmentService = noteAttachmentService;
    }

    /**
     * Compute SHA-256 hash of the InputStream.
     * Note: This method reads the entire stream and closes it.
     */
    private String sha256(InputStream input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[8192];
        int bytesRead;
        while ((bytesRead = input.read(buffer)) != -1) {
            digest.update(buffer, 0, bytesRead);
        }
        input.close();
        return HexFormat.of().formatHex(digest.digest());
    }

    /**
     * Upload a file, compute its SHA256 signature,
     * and register metadata in DB + store file in MinIO.
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadAttachment(@RequestParam("file") MultipartFile file) {
        try (InputStream inputStream = file.getInputStream()) {
            // Calculate SHA256 hash
            String sha256Signature = sha256(file.getInputStream());

            // Use AttachmentManagerService to handle upload + DB register
            NoteAttachment saved = attachmentManagerService.uploadAndRegisterAttachment(
                    minioBucket,
                    sha256Signature,
                    inputStream,
                    file.getOriginalFilename(),
                    file.getContentType(),
                    file.getSize()
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Upload failed: " + e.getMessage());
        }
    }

    /**
     * Download a file by SHA256 signature.
     */
    @GetMapping("/download/{sha256}")
    public ResponseEntity<?> downloadAttachment(@PathVariable("sha256") String sha256Signature) {
        try {
            NoteAttachment attachment = noteAttachmentService.findById(sha256Signature)
                    .filter(a -> !a.getIsDeleted())
                    .orElseThrow(() -> new IllegalStateException("Attachment not found or deleted"));

            InputStream fileStream = attachmentManagerService.downloadAttachment(minioBucket, sha256Signature);

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(attachment.getMimeType()))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + attachment.getFilename() + "\"")
                    .body(new InputStreamResource(fileStream));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("File not found or has been deleted.");
        }
    }

    /**
     * List all active (not deleted) attachments.
     */
    @GetMapping("/list")
    public ResponseEntity<List<NoteAttachment>> listActiveAttachments() {
        List<NoteAttachment> attachments = noteAttachmentService.findAllActive();
        return ResponseEntity.ok(attachments);
    }


     /**
     * Soft delete an attachment by marking it as deleted (no MinIO removal).
     */
    @DeleteMapping("/softdelete/{sha256}")
    public ResponseEntity<?> softDeleteAttachment(@PathVariable("sha256") String sha256Signature) {
        boolean deleted = noteAttachmentService.softDelete(sha256Signature);
        if (deleted) {
            return ResponseEntity.ok("Attachment soft deleted");
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Attachment not found");
        }
    }

    /**
     * Restore a previously soft deleted attachment.
     */
    @PostMapping("/restore/{sha256}")
    public ResponseEntity<?> restoreAttachment(@PathVariable("sha256") String sha256Signature) {
        boolean restored = noteAttachmentService.restore(sha256Signature);
        if (restored) {
            return ResponseEntity.ok("Attachment restored");
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Attachment not found");
        }
    }
}
