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
import org.springframework.web.server.ResponseStatusException;
import org.springframework.util.unit.DataSize;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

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

    /**
     * P5.12 commit B - THE APP'S OWN CAP, the number the read loop below refuses at.
     *
     * It is a SEPARATE key from spring.servlet.multipart.max-file-size / max-request-size, and it sits BELOW
     * them ON PURPOSE (1000MB here, 1100MB / 1105MB there, application.yaml:25-26). The ordering is not a
     * preference, it is what the measurement in logs/p5_f448 forces: DispatcherServlet.doDispatch runs
     * checkMultipart at bytecode offset 22 and getHandler at offset 40, so a container-side size refusal happens
     * BEFORE any handler exists, and nothing in this stack maps MaxUploadSizeExceededException to 413 (zero
     * references in DefaultHandlerExceptionResolver 7.0.9 and in spring-boot / autoconfigure / webmvc 4.1.1).
     * If Boot's cap EQUALLED this one, Boot would refuse first, this check would be unreachable dead code, and
     * the client would get an unmapped error instead of the 413 this rung is for.
     *
     * THE COST OF THAT ORDERING, named: an oversize upload IS received in full and spooled to the temp volume
     * before the app says no (the ruling in logs/p5_f449 R2, accepted with Option 2 in logs/p5_f453).
     *
     * Bound as a String in the style every other @Value in this backend uses, then read with DataSize.parse:
     * Boot's relaxed DataSize binding belongs to @ConfigurationProperties, and the typed route would be a new
     * class this rung never ruled. A malformed value therefore answers the same plain-String 500 the method
     * already answers for any other failure, not an unbounded upload.
     */
    @Value("${notenode.upload.max-file-size:1000MB}")
    private String uploadMaxFileSize;

    /**
     * P5.12 commit B - THE DECLARED-TYPE ALLOW-LIST, mirrored VERBATIM from the SPA's own accept list
     * (frontend/notenode-app/src/features/editor/vditorConfig.ts:176-177) so the two ends of the app refuse the
     * same set. It is checked on the DECLARED content type only: CONTENT SNIFFING IS NOT DONE here, a file whose
     * bytes do not match the type it declares still gets through, and that is named, not implied (the deferral the
     * user ruled in logs/p5_f387, item 3C).
     */
    private static final String UPLOAD_ACCEPT =
            "image/*,application/pdf,application/msword,"
                    + "application/vnd.openxmlformats-officedocument.wordprocessingml.document,"
                    + "application/vnd.ms-excel,"
                    + "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,"
                    + "audio/*,video/*";

    /** The refusal bodies, as ruled (ask logs/p5_f455, parts 1A and 1B). Plain String, ~~like every refusal this
     *  backend writes today (the 500 at the end of this method): RFC-9457 ProblemDetail arrives with rung P5.9.~~
     *  **BEHIND THE FACTS at P5.9 commit C2 and MARKED here, not retyped (G40 / G50): ProblemDetail ARRIVED - the 500 at
     *  the end of this method is THROWN now and ApiProblemAdvice answers it, and so are the two "Attachment not found"
     *  404s further down this file. What still stands exactly as written: THESE TWO refusals are still plain String
     *  bodies, because they are RETURNED and not thrown, and C2 changes nothing on them - their WORDING moves in C3 to
     *  the ruled S1 / T1 pair (logs/p5_f620_answer_pair_S1_T1_verbatim.txt) with the title ruled in logs/p5_f627.**
     *  Neither body names the limit or the received size - that is not this backend's to advertise, and mid-stream
     *  it has no reliable size to quote anyway. */
    private static final String UPLOAD_REFUSAL_SIZE_BODY =
            "Upload refused: the file is larger than the maximum allowed size";
    private static final String UPLOAD_REFUSAL_TYPE_BODY =
            "Upload refused: this file type is not accepted";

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
        // P5.12 commit B - THE TYPE REFUSAL, on the DECLARED type, BEFORE A SINGLE BYTE IS READ: no temp file is
        // created, nothing is spooled, nothing is hashed. A part with no declared type is NOT on the allow-list
        // (this backend enforces what the client says it sent; it does not guess).
        String declaredContentType = file.getContentType();
        if (!isDeclaredTypeAccepted(declaredContentType)) {
            return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(UPLOAD_REFUSAL_TYPE_BODY);
        }

        Path tempFile = null;
        try {
            long maxUploadBytes = DataSize.parse(uploadMaxFileSize).toBytes();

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
                long bytesBuffered = 0;
                while ((bytesRead = in.read(buffer)) != -1) {
                    // P5.12 commit B - THE SIZE REFUSAL, MID-STREAM (ask logs/p5_f455, part 1A). The cap is
                    // enforced on the BYTES ACTUALLY READ, not on file.getSize(): getSize() is the container's
                    // claim about a stream this method cannot trust, and commit A exists precisely because that
                    // claim was being handed to the storage layer unchecked. The chunk that crosses the cap is
                    // neither hashed nor written - the refusal is decided at the first byte past the limit - and
                    // the finally below still removes the buffered file.
                    bytesBuffered += bytesRead;
                    if (bytesBuffered > maxUploadBytes) {
                        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE).body(UPLOAD_REFUSAL_SIZE_BODY);
                    }
                    digest.update(buffer, 0, bytesRead);
                    out.write(buffer, 0, bytesRead);
                }
            }
            String sha256Signature = HexFormat.of().formatHex(digest.digest());

            // Use AttachmentManagerService to handle upload + DB register - from the buffered file, so the
            // bytes stored are the bytes that were hashed, whatever the request's own stream is capable of.
            // The size passed to the service is still file.getSize(), exactly as commit A left it. What commit A
            // named here - "what happens when the buffered byte count and file.getSize() DISAGREE is a refusal, and
            // a refusal is commit B" - is RE-POINTED, not quietly dropped (G36 / G50): commit B ships the two
            // refusals the user ruled, the CAP (413) and the DECLARED TYPE (415). A DISAGREE refusal was never
            // ruled, so it is not written here, and the consequence stays open and named: the size row in the DB is
            // still the container's claim about the upload, not a count of the bytes that were buffered and stored.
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
            // P5.9 commit C2: the 500 half of this path stops being a hand-written String body. THE WORDING IS NOT
            // REWRITTEN - no ruling covers it (the two sentences this rung is ruled to rewrite are the two UPLOAD
            // refusals, and they move in C3 to S1 / T1), so the sentence stays "Upload failed: " plus whatever the
            // exception message is, and it moves from the body to detail unchanged. The throw keeps the cause, and the
            // finally below still removes the buffered file before anything is written to the client.
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Upload failed: " + e.getMessage(), e);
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
     *
     * P5.9 commit C2: the not-found half is THROWN with the same two words this path has always answered - "Attachment
     * not found" - and the advice answers it as the ProblemDetail. The 200 half is a SUCCESS body and is untouched.
     * NO test pinned this 404 before C2 and none is added here; that hole is named in the commit message rather than
     * papered over.
     */
    @DeleteMapping("/softdelete/{sha256}")
    public ResponseEntity<?> softDeleteAttachment(@PathVariable("sha256") String sha256Signature) {
        boolean deleted = noteAttachmentService.softDelete(sha256Signature);
        if (deleted) {
            return ResponseEntity.ok("Attachment soft deleted");
        } else {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment not found");
        }
    }

    /**
     * Restore a previously soft deleted attachment.
     *
     * P5.9 commit C2: the same fold as its soft-delete twin - the not-found half is THROWN with the sentence unchanged.
     */
    @PostMapping("/restore/{sha256}")
    public ResponseEntity<?> restoreAttachment(@PathVariable("sha256") String sha256Signature) {
        boolean restored = noteAttachmentService.restore(sha256Signature);
        if (restored) {
            return ResponseEntity.ok("Attachment restored");
        } else {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment not found");
        }
    }

    /**
     * P5.12 commit B: does the DECLARED content type appear on {@link #UPLOAD_ACCEPT}?
     *
     * The list is split from the constant itself rather than duplicated as an array, so the copy of the SPA's list
     * stays verbatim and the two ends of the app can be compared by reading one string in each source file.
     * Matching is deliberately dumb and total: media-type parameters are dropped ("application/pdf;charset=x" is
     * still application/pdf), the comparison is case-insensitive on ASCII lowercase, an entry ending in "/*" accepts
     * that major type only ("image/" matches image/png, and matches nothing else), and anything else must match the
     * entry exactly. A null or blank declared type is NOT accepted: this backend enforces what the client declared,
     * it does not infer one.
     *
     * It never reads a byte of the file, so it is a DECLARED-type rule and not content sniffing.
     */
    private static boolean isDeclaredTypeAccepted(String declaredType) {
        if (declaredType == null) {
            return false;
        }
        String type = declaredType.split(";")[0].trim().toLowerCase(Locale.ROOT);
        if (type.isEmpty()) {
            return false;
        }
        for (String entry : UPLOAD_ACCEPT.split(",")) {
            String allowed = entry.trim().toLowerCase(Locale.ROOT);
            if (allowed.endsWith("/*")) {
                if (type.startsWith(allowed.substring(0, allowed.length() - 1))) {
                    return true;
                }
            } else if (allowed.equals(type)) {
                return true;
            }
        }
        return false;
    }
}
