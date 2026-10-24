package com.notenode.backend.controller;

import com.notenode.backend.dto.NoteAttachmentDTO;
import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.service.AttachmentManagerService;
import com.notenode.backend.service.NoteAttachmentService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;

@RestController
@RequestMapping("/attachments")
public class NoteAttachmentController {

    @Autowired
    private AttachmentManagerService attachmentManagerService;
    @Autowired
    private NoteAttachmentService noteAttachmentService;

    @Value("${minio.bucket}")
    private String minioBucket;

    /**
     * The directory an upload is buffered in before it is stored. It is CONFIGURED in the Spring Boot
     * configuration (backend/src/main/resources/application.yaml, spring.servlet.multipart.location), not
     * hard-coded here: the same directory is the one Spring's multipart layer spools a large upload into,
     * so the server holds ONE temp area and not two. The fallback below is only for a configuration that
     * does not set the key at all - the running backend started before this key existed falls back to the
     * JVM's own tmp until it is restarted.
     */
    @Value("${spring.servlet.multipart.location:#{systemProperties['java.io.tmpdir']}}")
    private String uploadTempDir;

    private static final String UPLOAD_TEMP_PREFIX = "notenode-upload-";
    private static final String UPLOAD_TEMP_SUFFIX = ".part";

    private static final Logger logger = LoggerFactory.getLogger(NoteAttachmentController.class);

    /**
     * Upload a file, compute its SHA256 signature,
     * and register metadata in DB + store file in MinIO.
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadAttachment(@RequestParam("file") MultipartFile file) {
        // P5.12 commit A - THE REFACTOR ALONE (shape A, ruling logs/p5_f422; it OVERRULES the earlier
        // "C" in logs/p5_f414, which OVERRULED docs/MASTER_PLAN.md:604's "no double file.getInputStream()").
        // NO size cap, NO MIME rule, NO new status code, NO service or schema change in this commit - a fix
        // never rides a refactor (rule D18). Those belong to commit B.
        //
        // WHAT THIS SHAPE CHANGES: the upload is read ONCE, into a temp file, and the SHA-256 is computed on
        // the way through that same loop. The storage layer is then handed a fresh stream OVER THAT FILE.
        // The shape this replaces read the bytes for the hash and handed the storage layer a SECOND read of
        // the same request - measured in logs/p5_f416 / logs/p5_f417: when a getInputStream() is not a fresh
        // stream the shipped code answers 201 and stores 0 bytes under the hash of the whole file, and the
        // shape "C" measured in logs/p5_f417 did NOT close that hole (201 / 0 bytes / hash-of-EMPTY, byte for
        // byte the same as before). A copy is the price and the user accepted it (logs/p5_f422).
        Path tempFile = null;
        try {
            // Robust temp naming, as ruled in logs/p5_f422: Files.createTempFile is an EXCLUSIVE create
            // (O_EXCL) - the name is unpredictable, cannot clobber an existing file, and two concurrent
            // uploads cannot collide. The prefix and suffix are constants written in this source: the
            // uploaded file's OWN name is attacker-controlled text and NEVER appears in this path. The
            // directory is created if it is missing.
            Path tempDir = Path.of(uploadTempDir);
            Files.createDirectories(tempDir);
            tempFile = Files.createTempFile(tempDir, UPLOAD_TEMP_PREFIX, UPLOAD_TEMP_SUFFIX);

            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (InputStream in = file.getInputStream();
                 OutputStream out = Files.newOutputStream(tempFile)) {
                byte[] buffer = new byte[8192];
                int bytesRead;
                while ((bytesRead = in.read(buffer)) != -1) {
                    digest.update(buffer, 0, bytesRead);
                    out.write(buffer, 0, bytesRead);
                }
            }
            String sha256Signature = HexFormat.of().formatHex(digest.digest());

            // Use AttachmentManagerService to handle upload + DB register - from the buffered file, so the
            // bytes stored are the bytes that were hashed, whatever the request's own stream is capable of.
            // The size passed to the service is still file.getSize() exactly as today: what happens when the
            // buffered byte count and file.getSize() DISAGREE is a refusal, and a refusal is commit B.
            NoteAttachmentDTO saved;
            try (InputStream toStore = Files.newInputStream(tempFile)) {
                saved = attachmentManagerService.uploadAndRegisterAttachment(
                        minioBucket,
                        sha256Signature,
                        toStore,
                        file.getOriginalFilename(),
                        file.getContentType(),
                        file.getSize()
                );
            }

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Upload failed: " + e.getMessage());
        } finally {
            if (tempFile != null) {
                try {
                    Files.deleteIfExists(tempFile);
                } catch (IOException e) {
                    // A left-behind buffered upload is named, not swallowed.
                    logger.warn("Could not remove buffered upload temp file: {}", tempFile, e);
                }
            }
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
