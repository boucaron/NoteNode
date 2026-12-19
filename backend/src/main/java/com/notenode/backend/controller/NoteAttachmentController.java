package com.notenode.backend.controller;

import com.notenode.backend.dto.NoteAttachmentDTO;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.service.AttachmentManagerService;
import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteAttachmentService;
import com.notenode.backend.service.NoteService;
import com.notenode.backend.service.OwnershipGuard;
import com.notenode.backend.web.Paging;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.Authentication;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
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
import java.util.Locale;
import java.util.UUID;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/attachments")
public class NoteAttachmentController {

    @Autowired
    private AttachmentManagerService attachmentManagerService;
    @Autowired
    private NoteAttachmentService noteAttachmentService;

    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): this class needs ONE fact about the note side of the new
     * table - whether the note a caller named exists - and it asks the note service for it rather than reaching into a
     * note repository from an attachment controller. Nothing else of the note half is used here, and no note write goes
     * through this class.
     */
    @Autowired
    private NoteService noteService;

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
     * Re-read 19 Dec 2026 at this stop, 0 word above rewritten: javap -p over DefaultHandlerExceptionResolver in
     * spring-webmvc-7.1.0.jar -- the spring-framework 7.1.0 that Boot 4.2.0 resolves
     * (spring-boot-dependencies-4.2.0.pom:196 names it) -- answers 0 MaxUploadSize references, and the same read
     * over spring-webmvc-7.0.10.jar answers 0 too. The 7.0.9 / 4.1.1 names above are the jars of the P5.12 day.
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

    /* CORRECTION 18 Dec 2026 - ROW 9 (stale line pointer in the block above; its prose stands as written, the
     * numbers were re-taken whole-line today against application.yaml, 180 lines):
     *  - "application.yaml:25-26" -> the multipart 1100MB / 1105MB pair is now application.yaml:74-75, and the
     *    1000MB app cap named beside it is now application.yaml:164.
     * The ordering the block describes (1000MB cap below the multipart pair) still holds at those numbers. */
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

    /** ~~The refusal bodies, as ruled (ask logs/p5_f455, parts 1A and 1B). Plain String, like every refusal this
     *  backend writes today (the 500 at the end of this method): RFC-9457 ProblemDetail arrives with rung P5.9.~~
     *  **RE-TAKEN AT P5.9 COMMIT C3, AND THE OLD WORDING IS KEPT STRUCK THROUGH AND MARKED, NOT RETYPED (G40 / G50):
     *  ProblemDetail ARRIVED (C1 built the advice, C2 threw the 401 / 404 / 400 / 409 / 500 refusals into it), and these
     *  two refusals - the only ones on this backend that are RETURNED and not thrown - now carry it too.**
     *
     *  WHAT C3 CHANGES AND WHAT IT DOES NOT. The WORDING is the user's own ruling: S1 = "The file is larger than this
     *  app allows." (40 B) and T1 = "The file type it declared is not accepted." (42 B), answered VERBATIM as
     *  "S1/T1" in logs/p5_f620_answer_pair_S1_T1_verbatim.txt, and the `title` KEEPS the words "Upload refused"
     *  (ruling 1 of the `ok` in logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt). The pair this file used to pin -
     *  "Upload refused: ..." - is HISTORY in docs/P5-LOG.md and is NOT retyped there (a committed record is not
     *  rewritten). WHAT C3 DOES NOT TOUCH: the two status codes (413 mid-stream on the bytes actually read, 415 on the
     *  DECLARED type before a byte is read), the ordering rule that Boot's 1100MB / 1105MB stay ABOVE the app's 1000MB
     *  cap, the no-type question (ruled LATER, logs/p5_f627 item 2), and the `type` property - which is still NOT
     *  written anywhere on this rung.
     *
     *  Neither detail names the limit or the received size - that is not this backend's to advertise, mid-stream it has
     *  no reliable size to quote anyway, and logs/p5_f634 sec 3a measured the stronger reason: the exception a container
     *  refusal produces is built with the long argument -1, so no container number is available to put in a sentence. */
    private static final String UPLOAD_REFUSAL_SIZE_DETAIL =
            "The file is larger than this app allows.";
    private static final String UPLOAD_REFUSAL_TYPE_DETAIL =
            "The file type it declared is not accepted.";
    /** The ruled title, kept from the front of the old sentences (logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt,
     *  ruling 1). MEASURED, not assumed: the scratch probe of this commit printed a THROWN ResponseStatusException at
     *  413 answering title "Content Too Large" - the framework's own reason phrase - and a ProblemDetail carrying this
     *  title answering "Upload refused" byte for byte (logs/p5_f677_scratch_c3_probe_measurements.txt, variants B and
     *  A / C). The title travels on the ProblemDetail, so these two refusals stay RETURNED. */
    /** The disagreement sentence. This wording is mine, offered for you to rename in one word. */
    private static final String UPLOAD_REFUSAL_MISMATCH_DETAIL =
            "The size the request declared does not match the bytes received.";

    private static final String UPLOAD_REFUSAL_TITLE = "Upload refused";
    /** The refused path, written as the ProblemDetail `instance`. It is THIS class's own mapping, spelled here rather
     *  than read off a request: WebRequest in 7.0.9 writes no getPath() (C:/msys64/tmp/p5_f657e_webrequest.txt). */
    private static final String UPLOAD_REFUSAL_PATH = "/attachments/upload";

    /**
     * THE ONE FACTORY THAT WRITES BOTH UPLOAD REFUSALS, measured into shape by this commit's scratch probe
     * (logs/p5_f677_scratch_c3_probe_measurements.txt, variants A / C / D / H / I of
     * logs/p5_f676b_gate6_c3_scratchprobe_take2.txt): a ProblemDetail RETURNED from a handler - with NO contentType set
     * anywhere on the response - answers application/problem+json with the ruled status, the ruled title and no `type`
     * property (118 B at 413 and 120 B at 415 on the probe's own paths). So no contentType line is added here: the
     * framework picks the media type on its own, measured as variant H.
     *
     * WHY A FACTORY AND NOT A SHARED CONSTANT: org.springframework.http.ProblemDetail is MUTABLE - javap over spring-web
     * 7.0.9 shows public void setTitle / setDetail / setInstance / setStatus (C:/msys64/tmp/p5_f675b_javap_problemdetail
     * .txt, javap exit 0) - and one instance shared by every refusal answer on a multi-threaded dispatcher is a hazard
     * this writing will not create to save three lines. The STRINGS are constants; the ProblemDetail is built per refusal.
     * It writes NO `type`, because the no-type question is ruled LATER.
     */
    private static ProblemDetail uploadRefusalProblem(HttpStatus status, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(UPLOAD_REFUSAL_TITLE);
        problem.setInstance(URI.create(UPLOAD_REFUSAL_PATH));
        return problem;
    }

    private static final Logger logger = LoggerFactory.getLogger(NoteAttachmentController.class);

    /**
     * Upload a file, compute its SHA256 signature,
     * and register metadata in DB + store file in MinIO.
     *
     * P5.1 ASK 10 COMMIT 4 (2026-11-02, ruling A8 / A8b, docs/P5.1-PLAN.md section 22): THE UPLOAD IS NOW MADE FOR AN
     * ACCOUNT. The caller is read ONCE here (`CallerLogin.loginOf`, the one reading this application has) and handed to
     * {@code AttachmentManagerService#uploadAndRegisterAttachment}, which writes the row's owner out of it and answers
     * the dupe question as "does THIS caller hold these bytes" - the decision lives beside the write, the same reason
     * the two mark addresses hand their caller down and decide nothing here. WHAT ARRIVES ON THIS ADDRESS: 401, which
     * it has never answered (201 / 400 / 413 / 415 / 500 are the answers it has always had) - the credentials naming no
     * one cannot own a row, and the refusal is `CallerLogin.requireName`'s, in the service, in this application's one
     * error shape. THE ORDER IS UNCHANGED for the refusals this method makes itself: a declared type (415), the size
     * (413, twice) and a claim that disagrees with the count (400) are all decided before the storage call, so before
     * the name question. THE BODIES OF THE ACCEPTED HALF ARE UNTOUCHED: the same `NoteAttachmentDTO`, the same keys,
     * `isDuplicated` in the same place with its meaning narrowed to "a file YOU already hold", and no owner key added -
     * no ruling adds one.
     *
     * AND ONE CATCH ADDED, BECAUSE THE OLD ONE ATE THE NEW REFUSAL: this method has wrapped its service call in a
     * `catch (Exception)` since P5.9 commit C2 and answers 500 "Upload failed: ..." for anything it catches. Left as it
     * was, it answered THIS commit's 401 too - measured on the run as "Status expected:<401> but was:<500" - which is the
     * same lying-status shape two rungs of this phase were spent removing. A refusal the application raised on purpose is
     * now re-raised UNTOUCHED ahead of that catch, the way this file's download re-raises its own `ResponseStatusException`
     * (C6). Only `UnauthorizedException` is named, because the upload path asks no ownership question and can throw no
     * `ForeignRowException`: the name gate is the only refusal this path raises by design.
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadAttachment(@RequestParam("file") MultipartFile file,
            Authentication authentication) {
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
            // P5.9 commit C3: the SHAPE and the WORDING both move, the MECHANISM does not - still RETURNED, still
            // decided on the DECLARED type before a byte is read. Measured: a returned ProblemDetail needs no contentType
            // line (probe variant H). 415 and the ruled title "Upload refused" are pinned by this file's type tests.
            return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                    .body(uploadRefusalProblem(HttpStatus.UNSUPPORTED_MEDIA_TYPE, UPLOAD_REFUSAL_TYPE_DETAIL));
        }

        Path tempFile = null;
        try {
            long maxUploadBytes = DataSize.parse(uploadMaxFileSize).toBytes();

            // THE EARLY GATE (ruled 2026-10-25). The size the container CLAIMS for this part is compared with this
            // app's own cap BEFORE this method creates its own buffered copy, so a file this app was always going
            // to refuse no longer costs this app a second write to disk. Measured on the live stack the same day,
            // without this gate: a refused file of 1048576001 bytes cost 1048576001 bytes spooled by the container
            // PLUS a copy of this app's own that reached 1039925248 bytes, 11.43 seconds before the 413 arrived.
            // THIS IS A GATE, NOT THE CHECK. The byte-for-byte count in the read loop below stays exactly as it
            // was, because a request that DECLARES a small size and then sends more can only be caught by counting
            // the bytes as they arrive - and the ruling of 2026-10-25 keeps that count as the real check.
            // The answer shape does not change: 413, application/problem+json, the ruled title, the ruled size
            // sentence, the same body the mid-stream refusal answers today.
            if (file.getSize() > maxUploadBytes) {
                return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
                        .body(uploadRefusalProblem(HttpStatus.CONTENT_TOO_LARGE, UPLOAD_REFUSAL_SIZE_DETAIL));
            }

            // Robust temp naming, as ruled in logs/p5_f422: Files.createTempFile is an EXCLUSIVE create
            // (O_EXCL) - the name is unpredictable, cannot clobber an existing file, and two concurrent
            // uploads cannot collide. The prefix and suffix are constants written in this source: the
            // uploaded file's OWN name is attacker-controlled text and NEVER appears in this path. The
            // directory is created if it is missing.
            Path tempDir = Path.of(uploadTempDir);
            Files.createDirectories(tempDir);
            tempFile = Files.createTempFile(tempDir, UPLOAD_TEMP_PREFIX, UPLOAD_TEMP_SUFFIX);

            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            // Counted OUTSIDE the loop block on purpose: the count is needed after the loop ends, both for the
            // disagreement check below and, from the next commit onward, as the size written into the attachment row.
            long bytesBuffered = 0;
            try (InputStream in = file.getInputStream();
                 OutputStream out = Files.newOutputStream(tempFile)) {
                byte[] buffer = new byte[8192];
                int bytesRead;
                while ((bytesRead = in.read(buffer)) != -1) {
                    // P5.12 commit B - THE SIZE REFUSAL, MID-STREAM (ask logs/p5_f455, part 1A). The cap is
                    // enforced on the BYTES ACTUALLY READ, not on file.getSize(): getSize() is the container's
                    // claim about a stream this method cannot trust, and commit A exists precisely because that
                    // claim was being handed to the storage layer unchecked. The chunk that crosses the cap is
                    // neither hashed nor written - the refusal is decided at the first byte past the limit - and
                    // the finally below still removes the buffered file.
                    bytesBuffered += bytesRead;
                    if (bytesBuffered > maxUploadBytes) {
                        // P5.9 commit C3: the same fold as the type refusal above - RETURNED, not thrown, mid-stream on
                        // the bytes ACTUALLY READ, with the ruled S1 sentence in `detail` and the ruled title on the
                        // ProblemDetail itself (a THROWN ResponseStatusException would have answered title
                        // "Content Too Large": probe variant B, 121 B against variant A's 118 B).
                        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
                                .body(uploadRefusalProblem(HttpStatus.CONTENT_TOO_LARGE, UPLOAD_REFUSAL_SIZE_DETAIL));
                    }
                    digest.update(buffer, 0, bytesRead);
                    out.write(buffer, 0, bytesRead);
                }
            }

            // THE DISAGREEMENT REFUSAL (ruled 2026-10-25: "if both does not match, return an error too"). The size
            // the container CLAIMS for this part and the bytes this method actually COUNTED must be the same number.
            // If they are not, the request is refused with 400 - the number meaning this request does not add up -
            // BEFORE a single byte reaches storage and before any row is written, and the finally block below still
            // removes the buffered file. On a live request the container counts the bytes of a part it has already
            // received, so a disagreement here means the request is not what it claimed to be.
            long claimedBytes = file.getSize();
            if (claimedBytes != bytesBuffered) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(uploadRefusalProblem(HttpStatus.BAD_REQUEST, UPLOAD_REFUSAL_MISMATCH_DETAIL));
            }

            String sha256Signature = HexFormat.of().formatHex(digest.digest());

            // Use AttachmentManagerService to handle upload + DB register - from the buffered file, so the
            // bytes stored are the bytes that were hashed, whatever the request's own stream is capable of.
            // The size passed to the service is still file.getSize(), exactly as commit A left it. What commit A
            // named here - "what happens when the buffered byte count and file.getSize() DISAGREE is a refusal, and
            // a refusal is commit B" - is RE-POINTED, not quietly dropped (G36 / G50): commit B ships the two
            // refusals the user ruled, the CAP (413) and the DECLARED TYPE (415). A DISAGREE refusal was never
            // ruled, so it is not written here, and the consequence stays open and named: the size row in the DB is
            // UPDATE, 2026-10-25, on the ruling "if both does not match, return an error too": the disagreement
            // named above is now refused with 400 before anything is stored, so an accepted upload can no longer
            // carry a claim and a count that differ. The number handed to the service, and therefore written into
            // the attachment row, is now the BYTES COUNTED IN THIS METHOD - a measurement - rather than the
            // container's claim about a stream this method cannot trust.
            NoteAttachmentDTO saved;
            try (InputStream toStore = Files.newInputStream(tempFile)) {
                // THE CALLER, read once and handed down: the storage layer writes the row's owner out of this value and
                // refuses (401) when it names nobody. `loginOf` answers null when the credentials name no one, and that
                // null is what the service refuses - this address does not decide the name question itself.
                saved = attachmentManagerService.uploadAndRegisterAttachment(
                        minioBucket,
                        sha256Signature,
                        toStore,
                        file.getOriginalFilename(),
                        file.getContentType(),
                        bytesBuffered,
                        CallerLogin.loginOf(authentication)
                );
            }

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (UnauthorizedException nameRefusal) {
            // P5.1 ASK 10 COMMIT 4, AND THE HOLE THIS CATCH IS THE FIX FOR, measured rather than predicted: the generic
            // catch underneath this one has wrapped everything this method's service call can throw as 500 "Upload
            // failed: ..." since P5.9 commit C2. Without this line the 401 this commit writes is SWALLOWED by it - the
            // run measured it, answering "Status expected:<401> but was:<500" - which is the general shape of a lying
            // status this phase has spent two rungs removing. A refusal the application raised on purpose is re-raised
            // UNTOUCHED ahead of the catch that describes a failure, exactly as this file's download re-raises its own
            // `ResponseStatusException` (C6) and as every other guarded write of this backend does. Only this one
            // exception is named here, because the upload path asks no ownership question and can throw no
            // `ForeignRowException`: the name gate is the only refusal this path raises by design.
            throw nameRefusal;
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
     *
     * P5.9 commit C6 - THE THIRD LYING 404 IS GONE (item 3 of the `ok` in
     * logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt, after C4 took the note delete and C5 took the folder delete).
     *
     * WHAT CHANGED: the blanket {@code catch (Exception e)} that answered 404 with the hand-written String body "File
     * not found or has been deleted." for EVERYTHING that went wrong is gone. The two ways this path can fail are now
     * told apart, exactly as C4 and C5 told them apart on the two delete paths:
     *  - the row is ABSENT or soft-deleted -> a 404 is THROWN with this path's own sentence, kept VERBATIM, so the
     *    advice answers it as the one RFC-9457 ProblemDetail like every other refusal of this rung (the status was
     *    already right here; what was wrong is that the answer was written by hand and could be reused for a failure);
     *  - the storage call FAILS -> {@link StorageFailureException}, which {@code ApiProblemAdvice} answers as 500.
     *
     * THE ONE NEW CLIENT SENTENCE IN THIS RUNG, SAID OUT LOUD AND NOT SNEAKED IN: {@code detail} becomes "Download
     * failed: " plus the exception's own message. No ruling covers a download failure the way the S1 / T1 ruling covers
     * the two upload refusals; this wording is THIS WRITING'S CHOICE, chosen to mirror the sentence this same file has
     * always used for its upload 500 ("Upload failed: " plus the message, kept unchanged by C2). ONE WORD FROM THE USER
     * REPLACES IT and the two pins in NoteAttachmentControllerTest move with it.
     *
     * THE CATCH ORDER IS THE SAME RULE AS EVERYWHERE ELSE IN THIS RUNG: a refusal this method raises is re-raised
     * untouched ahead of the generic catch, so a 404 about DATA is never re-described as a storage failure.
     *
     * WHAT IS NAMED AND LEFT ALONE (a standing leftover of this rung, not this commit's to fix):
     * {@code AttachmentManagerService.downloadAttachment} (:80-86) repeats the SAME row lookup this method just did and
     * raises {@code IllegalStateException("Attachment not found or has been deleted").} After C6 that second lookup is
     * answered as 500, not 404 - by then the only thing this controller can honestly say is that the server could not
     * carry the request out. A row the database does not have never reaches it: the lookup above stops it. The duplicate
     * lookup itself is untouched, and the change in ITS answer is pinned by a test rather than left as prose.
     *
     * ASK 10 COMMIT 2 (2026-11-02) re-points WHICH row that duplicate looks for - the caller's, by the pair - and
     * leaves the duplicate in place for the reason the paragraph above gives: removing a duplicated lookup is a
     * refactor, and a refactor never rides a feature (D18).
     *
     * WHAT IS NOT touched here: the 200 half - the stream and its content type - is a
     * SUCCESS body and this rung folds refusals only. (Its third part, the Content-Disposition header, was re-pointed
     * later and separately, by ask 25 on 2026-10-28; see {@code contentDispositionFor} below.)
     *
     * P5.1 ASK 10 COMMIT 2 (2026-11-02, ruling A5, the owner's word "a"): THE ANSWER NOW DEPENDS ON WHOSE FILE IT IS.
     * Before this commit this address read the row a hash named and streamed it, whoever the caller was: measured live
     * as {@code notenodeallowed} downloading 495,055 bytes of {@code notenodedemo}'s PNG and 68 bytes of a file no note
     * linked ({@code C:/msys64/tmp/p6_r209_out.txt}). Four answers, in the order ruling A5 states them:
     *  - the caller owns an ACTIVE row for those bytes: 200 and the stream, unchanged;
     *  - the caller owns no row and no account holds those bytes: 404 "File not found or has been deleted.", unchanged;
     *  - the caller owns no row and SOME account holds them: 403 through {@link OwnershipGuard#requiredAttachment},
     *    "This file belongs to another account: the download was refused.", naming the action and never the stored owner;
     *  - the caller owns a row the delete MARKED: 404 with this path's own sentence, ahead of the foreign question -
     *    "404 kept for a marked one" is ruling A5's words, and it is the answer about a file that IS the caller's.
     *
     * WHY THE CALLER'S OWN READ COMES FIRST, which is not a style choice: with the key a pair, one hash can now match
     * one row per account. Reading "a row for this hash" first could land on another account's row while the caller has
     * their own, and refuse somebody who owns the file. The scoped read first, the any-account read only when it answers
     * nothing, is what makes the four answers come out right.
     *
     * THE CONSEQUENCE ACCEPTED WITH THE RULING, SAID HERE BECAUSE RULING A5 WAS ANSWERED WITH IT NAMED OUT LOUD: the
     * status this address answers now tells a caller whether a set of bytes is stored here at all (403 stored -
     * somebody else's, 404 not stored). That is the same cross-account existence oracle the note paths already answer -
     * 403 foreign, 404 absent, measured across five addresses in {@code C:/msys64/tmp/p6_r203_out.txt} and carried as
     * open ask B2 of docs/P5.1-PLAN.md section 23 - and this commit moves it onto the file path rather than inventing
     * it. It names the existence of a hash and no column of anybody's row.
     */
    @GetMapping("/download/{sha256}")
    public ResponseEntity<?> downloadAttachment(@PathVariable("sha256") String sha256Signature,
            Authentication authentication) {
        // The one reading of who this caller is - the same reading every write of this application takes it from.
        String caller = CallerLogin.loginOf(authentication);

        // C6: an absence is stated, and it is stated with the words this path has always written, now carried in
        // `detail` by the advice instead of written here as a body of its own.
        NoteAttachment attachment = noteAttachmentService.findOwnedBySignature(sha256Signature, caller).orElse(null);
        if (attachment == null) {
            // Not the caller's. Is it ANYBODY'S - and that is the only question the next read is allowed to answer, by
            // a refusal that hands nothing back out of the row it loaded.
            noteAttachmentService.findRowOfAnyAccount(sha256Signature)
                    .ifPresent(rowOfSomebodyElses -> OwnershipGuard.requiredAttachment(rowOfSomebodyElses, caller,
                            "download"));
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, DOWNLOAD_ABSENT_SENTENCE);
        }

        if (Boolean.TRUE.equals(attachment.getIsDeleted())) {
            // The caller's OWN marked row: the same 404 and the same sentence an absence gets, because this path has
            // always answered a marked file that way and ruling A5 keeps that half unchanged.
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, DOWNLOAD_ABSENT_SENTENCE);
        }

        InputStream fileStream;
        try {
            fileStream = attachmentManagerService.downloadAttachment(minioBucket, sha256Signature, caller);
        } catch (ResponseStatusException e) {
            // Same rule as the note delete, the folder delete and the rename / move paths: a refusal raised below is
            // not a storage failure and must not fall into the catch underneath it.
            throw e;
        } catch (Exception e) {
            // C6: THE SWALLOW IS GONE. "The row is there and the storage could not hand the file over" can no longer be
            // answered as "this file does not exist". The cause travels with the failure, so nothing is lost between
            // the storage and the answer.
            logger.error("Could not download attachment {}: {}", sha256Signature, e.getMessage());
            throw new StorageFailureException("Download failed: " + e.getMessage(), e);
        }

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(attachment.getMimeType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, contentDispositionFor(attachment.getFilename()))
                .body(new InputStreamResource(fileStream));
    }

    /**
     * THE SENTENCE THIS PATH HAS ANSWERED SINCE BEFORE P5 EXISTED, kept VERBATIM through C6 (which moved its SHAPE - a
     * hand-written String body to `detail` in the one ProblemDetail) and through ASK 10 commit 2 (which added a refusal
     * beside it and not instead of it). Named as a constant because this commit needs it in two places - an absence, and
     * the caller's own marked row - and the same sentence typed twice in one file is two places that can drift apart.
     * {@code NoteAttachmentControllerTest}'s static block checks the string against the sentence read off this path at
     * commit 9fc4b12, so a silent edit of it breaks a class instead of passing quietly.
     */
    private static final String DOWNLOAD_ABSENT_SENTENCE = "File not found or has been deleted.";

    /**
     * THE NAME OF THE FILE, CARRIED OUT OF THE SERVER IN A WAY THE SERVER CAN ACTUALLY WRITE (ask 25, 2026-10-28,
     * your word "fix it and restart").
     *
     * WHAT IT USED TO DO: write the stored name straight into the header - {@code attachment; filename="<name>"} -
     * and Tomcat encodes response headers in ISO-8859-1. A name with anything ISO-8859-1 cannot hold (this database's
     * own example is {@code Capture d'écran 2023-08-29 193755.png}) made the header invalid on the way out: Tomcat
     * logged {@code The HTTP response header [Content-Disposition] ... has been removed from the response because it
     * is invalid} above a {@code java.nio.charset.UnmappableCharacterException} and SENT THE FILE WITH NO NAME AT ALL.
     * 52 such lines sit in {@code logs/backend.log} and they are the whole of open item 25.
     *
     * WHAT IT DOES INSTEAD, the way RFC 5987 / RFC 6266 say a non-ASCII name travels: two spellings of the same name
     * in one header. {@code filename="..."} carries an ASCII-only fallback (every character ISO-8859-1 could not take
     * becomes {@code _}, and a quote or a backslash is replaced so a stored name cannot write a second header), and
     * {@code filename*=UTF-8''...} carries the real name, percent-encoded from its UTF-8 bytes, which is what Firefox
     * and every other browser this app can reach uses when both spellings are present. The header itself is pure
     * ASCII either way, so the failure that started this cannot recur.
     *
     * A null or empty name becomes {@code file}: the header is required by this path and an empty name is not a name.
     */
    private static String contentDispositionFor(String filename) {
        String name = (filename == null || filename.isEmpty()) ? "file" : filename;
        String asciiFallback = name.replaceAll("[^\\x20-\\x7E]", "_").replace('"', '_').replace('\\', '_');
        String utf8Name = URLEncoder.encode(name, StandardCharsets.UTF_8).replace("+", "%20");

        return "attachment; filename=\"" + asciiFallback + "\"; filename*=UTF-8''" + utf8Name;
    }

    /**
     * List the active (not deleted) attachments - ONE PAGE OF THEM (P5.10, 2026-10-29, docs/P5-PLAN.md section 6 row 3):
     * `page` from 0, default size 50, the cap from `application.yaml`, `sort` refused for the reason written in
     * {@link Paging#orderedByTheQuery}. The answer is the page of rows plus the total number of active attachments, and
     * the order is the repository's - signature ascending, which is written out there because a paged read cannot leave
     * its sequence to whatever the scan happens to produce.
     *
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4: "No change, i would say we will had a filter
     * for the attachments used in the given note, and the user can search all his attachments too"): the SAME read,
     * filtered by ONE NOTE when the caller names one. No new address arrived, the verb is unchanged, the body is the
     * same page object with the same keys and the same order, and a request that names no `noteId` is answered by the
     * same query it has been answered by since the paging piece - which is what "the user can search all his attachments
     * too" costs on this address: nothing.
     *
     * THREE ANSWERS, all of them stated rather than implied.
     *  - no `noteId` key at all, or an empty one: {@code findAllActive}, unchanged, every active attachment of this
     *    application. An EMPTY `noteId=` answers the same as no key, because a query parameter with no value is the
     *    absence of a choice and not a choice to look at nothing - and the alternative, 400 about an empty parameter,
     *    would refuse the ordinary request a pager makes when it carries its page keys.
     *  - a `noteId` no note has: 404 with the sentence the note paths of this backend already use, "Note with ID ... not
     *    found." (your answer 5 as recommended). An empty page would be the other honest answer about a note that has
     *    no links, and the two are told apart by whether the note EXISTS: no such note is a refusal about an identifier,
     *    an existing note with no links is an empty page, and both read differently on the screen.
     *  - a `noteId` that is not a UUID at all: the framework's own 400, because Spring cannot build a UUID from the text
     *    and this class never gets the value. It is not a refusal this class wrote and it is not renamed here.
     *
     * P5.1 ASK 10 COMMIT 2 (2026-11-02, rulings A5 and A6, the owner's words "a" for both): THE LIST IS THE CALLER'S,
     * AND A NOTE THAT IS NOT THE CALLER'S IS NOT THERE.
     *  - every page this address answers is now the caller's own rows (ruling A5: "the list is filtered by owner, no 403
     *    for a list that names nothing"). The filter is the statement's predicate - `AND a.owner_id = :caller`, both
     *    halves, in `repository/NoteAttachmentRepository` - and not a filter written here, which is where row 5 commit 3
     *    put every other list of this application and why. Measured before it: 200 with all 10 rows of this database,
     *    as `notenodeallowed` (`C:/msys64/tmp/p6_r209_out.txt`).
     *  - a `noteId` naming a note of ANOTHER ACCOUNT answers 404 with the sentence an absent note already gets (ruling
     *    A6: "naming a note that is not yours answers 404 (the existence check becomes caller-scoped)"). THE STATUS CODE
     *    IS A CHOICE, not a side effect, and its price is named: a foreign note and an absent note answer the same way,
     *    so this address tells a caller nothing about which notes exist under other accounts - which is the half of the
     *    note paths' 403-versus-404 oracle (ask B2, docs/P5.1-PLAN.md section 23) that ruling A6 was answered to close.
     *  - a MARKED note of the CALLER's own account still gets its list (ruling A6: "marked notes of your own account stay
     *    included so the row 7 ruling survives") - the note-active filter that row 7 declined to add is still declined.
     *  - a caller whose credentials name no login gets no rows and no note: the predicate is `owner_id = ` a value
     *    nothing matches, which is the fail-closed answer {@code NoteController}'s reads already give.
     */
    @GetMapping("/list")
    public ResponseEntity<Page<NoteAttachment>> listActiveAttachments(
            @RequestParam(name = "noteId", required = false) UUID noteId,
            @PageableDefault(size = 50) Pageable pageable,
            Authentication authentication) {
        // Read BEFORE anything about the identifier is judged, for the same reason every other address of this
        // application reads the page first: a refusal about a page must never be reported as a refusal about an id.
        final Pageable ordered = Paging.orderedByTheQuery(pageable);

        // The one reading of who this caller is, read once here and handed to the statements that filter with it.
        final String caller = CallerLogin.loginOf(authentication);

        if (noteId == null) {
            return ResponseEntity.ok(noteAttachmentService.findAllActive(ordered, caller));
        }

        if (!noteService.noteExists(noteId, caller)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Note with ID " + noteId + " not found.");
        }

        Page<NoteAttachment> attachments = noteAttachmentService.findAllActiveForNote(noteId, ordered, caller);
        return ResponseEntity.ok(attachments);
    }


     /**
     * Soft delete an attachment by marking it as deleted (no MinIO removal).
     *
     * P5.9 commit C2: the not-found half is THROWN with the same two words this path has always answered - "Attachment
     * not found" - and the advice answers it as the ProblemDetail. The 200 half is a SUCCESS body and is untouched.
     * NO test pinned this 404 before C2 and none was added at C2; that hole was named in the commit message rather than
     * papered over, and ASK 10 commit 3 closes it (a row below pins the 404 and its sentence on both verbs).
     *
     * P5.1 ASK 10 COMMIT 3 (2026-11-02, ruling A7, the owner's word "a"): THIS ADDRESS NOW MARKS THE CALLER'S OWN FILE.
     * Your own row answers the unchanged 200 "Attachment soft deleted"; a file another account holds answers 403
     * "This file belongs to another account: the soft delete was refused." in this application's one error shape, and
     * nothing of anybody's row moves; a hash no account holds answers the unchanged 404 "Attachment not found". The
     * decision is not written here - the caller is read here (`CallerLogin.loginOf`, the one reading) and the judgement
     * lives in `service/NoteAttachmentService#softDelete(String, String)`, beside the row it marks, for the reason that
     * file writes down: a controller that judged a row it had read outside the transaction, and then asked for the mark
     * inside it, would load the same row twice.
     */
    @DeleteMapping("/softdelete/{sha256}")
    public ResponseEntity<?> softDeleteAttachment(@PathVariable("sha256") String sha256Signature,
            Authentication authentication) {
        boolean deleted = noteAttachmentService.softDelete(sha256Signature, CallerLogin.loginOf(authentication));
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
     *
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24 "one action, spelled two ways", on your word "ok patch"): the verb is
     * PATCH now, the way a note's restore (PATCH /notes/{noteId}/restore) and a folder's restore
     * (PATCH /notenodes/{nodeId}/restore) already were, so one action has one spelling in this application. Path,
     * 200 body "Attachment restored", the 404 sentence and the advice that answers it are untouched. The old verb is
     * refused because no handler answers a POST on this path any more, and that refusal is answered by the one shared
     * error shape this application uses (this class's advice base carries the framework's own handler for a method
     * that matches nothing). No test of any kind touched this address before the pair written in
     * NoteAttachmentControllerTest, so nothing is re-pointed here and one claim is added.
     *
     * P5.1 ASK 10 COMMIT 3 (2026-11-02, ruling A7): the same three answers as its soft-delete twin, in the same order,
     * with the refusal reading "This file belongs to another account: the restore was refused." - and the same reason
     * for putting the judgement in the service rather than here.
     */
    @PatchMapping("/restore/{sha256}")
    public ResponseEntity<?> restoreAttachment(@PathVariable("sha256") String sha256Signature,
            Authentication authentication) {
        boolean restored = noteAttachmentService.restore(sha256Signature, CallerLogin.loginOf(authentication));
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
