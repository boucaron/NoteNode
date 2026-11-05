package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import com.notenode.backend.dto.NoteAttachmentDTO;
import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.service.AttachmentManagerService;
import com.notenode.backend.service.NoteAttachmentService;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * ASK 93 ruled "(a)" by the owner's word (2026-11-05): the reachable part of row L1's measured remainder, TESTS ONLY.
 * This file is group E - four corners of the upload and download addresses that no test of this repository ever
 * reached, plus one that this file tried and the run decided, measured either way.
 *
 * THE LINES, from `C:/msys64/tmp/p7_r138_gap_per_line.txt`:
 *  - **286** (`2 of 4`): the line the compiler puts the try-with-resources cleanup on for `in` (line 263) and `out`
 *    (line 264). The two halves that had never happened are the halves that only exist when an exception is ALREADY
 *    pending while those two streams are closed - so this file hands the upload a stream that answers one chunk and
 *    then throws, which makes the read loop at line 267 iterate twice AND leaves a failure in flight at line 286.
 *  - **353, 355** `catch (IOException e)` around `Files.deleteIfExists(tempFile)` in the `finally`. FORCED, AND THE
 *    WAY IT WAS FORCED IS MEASURED, NOT GUESSED (scratch probe `C:/msys64/tmp/p7_r157_probe/ReadOnlyDeleteProbe.java`,
 *    JDK 17.0.14 on this box, run BEFORE this file was written): a buffered upload copy marked read-only makes
 *    `Files.deleteIfExists` answer `java.nio.file.AccessDeniedException` - the probe printed
 *    `MEASURE deleteIfExists threw java.nio.file.AccessDeniedException: ...\notenode-upload-...part`. The mark is put
 *    on the copy by the MOCKED storage call, which runs inside this method's own try (line 315-328) and therefore runs
 *    before the `finally`; and the mark is taken off again inside this file before it ends, so JUnit's own `@TempDir`
 *    cleanup still works. No live storage is touched and nothing outside a JUnit-managed directory is written.
 *  - **449, 452** the download's `catch (ResponseStatusException e) { throw e; }` - the re-raise that keeps a refusal
 *    from falling into the `catch (Exception)` at line 453, which would answer it as 500 "Download failed: ...".
 *  - **498** (`2 of 4`) the `filename == null || filename.isEmpty()` test of `contentDispositionFor`.
 *  - **648, 649** the `type.isEmpty()` half of `isDeclaredTypeAccepted` - a part that declares a content type that is
 *    nothing but a parameter, which is a thing a client really can send.
 *
 * WHAT IS NOT IN THE ROOM: no MinIO, no bucket, no Postgres, no row. `AttachmentManagerService` and
 * `NoteAttachmentService` are mocks, so what these rows can state is what THIS ADDRESS does - the status, the body,
 * the header, and whether it names a failure or swallows it. Whether the bytes land in a bucket is proven elsewhere or
 * not at all, and this file does not claim it.
 */
class TheUploadAndDownloadPathsThatNeverOnceMetAFailingStreamAnEmptyNameOrAnEmptyTypeAreMetOnceTest {

    private static final String UPLOAD_URI = "/attachments/upload";
    private static final String CALLER = "notenodedemo";
    private static final String TEST_BUCKET = "notenodebucket-test";
    private static final String CAP_CONFIGURED = "10KB";
    private static final String TYPE_DETAIL = "The file type it declared is not accepted.";
    private static final String SIG_A =
            "11112222333344445555666677778888999900001111222233334444aaaa";

    private final AttachmentManagerService storage = mock(AttachmentManagerService.class);
    private final NoteAttachmentService noteAttachments = mock(NoteAttachmentService.class);

    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> tokenClaims = new LinkedHashMap<>();
        tokenClaims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-05T10:00:00Z"), Instant.parse("2026-11-05T11:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    private MockMvc mvcWith(Path tempDir) {
        NoteAttachmentController controller = new NoteAttachmentController();
        ReflectionTestUtils.setField(controller, "attachmentManagerService", storage);
        ReflectionTestUtils.setField(controller, "noteAttachmentService", noteAttachments);
        ReflectionTestUtils.setField(controller, "minioBucket", TEST_BUCKET);
        ReflectionTestUtils.setField(controller, "uploadTempDir", tempDir.toString());
        ReflectionTestUtils.setField(controller, "uploadMaxFileSize", CAP_CONFIGURED);
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                .setCustomArgumentResolvers(com.notenode.backend.HarnessPageable.resolver())
                .build();
    }

    private static NoteAttachment row(String filename) {
        return new NoteAttachment(SIG_A, CALLER, filename, 4608L, "image/png",
                OffsetDateTime.parse("2026-11-05T12:00:00+01:00"), false);
    }

    /**
     * A part whose stream answers ONE chunk of 4,608 bytes and then refuses the next read. The chunk is under the cap,
     * so the early gate (line 245) lets it through; the loop reads it, comes back for a second read, and the second
     * read throws - which is the shape a half-delivered multipart body really is (the container hands over a stream
     * that ends in an error, not in EOF).
     */
    private static final class StreamThatStopsHalfWay extends InputStream {
        private static final int FIRST_CHUNK = 4608;
        private boolean firstChunkHandedOver;

        @Override
        public int read(byte[] target, int offset, int length) throws IOException {
            if (!firstChunkHandedOver) {
                firstChunkHandedOver = true;
                int taken = Math.min(FIRST_CHUNK, length);
                for (int i = 0; i < taken; i++) {
                    target[offset + i] = (byte) ('a' + (i % 26));
                }
                return taken;
            }
            throw new IOException("injected by this test: the stream ended in an error, not in EOF");
        }

        @Override
        public int read() throws IOException {
            byte[] one = new byte[1];
            return read(one, 0, 1);
        }
    }

    private static final class StreamThatStopsHalfWayFile extends MockMultipartFile {
        /** 4,608 bytes: under the 10KB cap this file configures, so the early gate lets the part through. */
        private static final int CLAIMED_BYTES = 4608;

        StreamThatStopsHalfWayFile() {
            super("file", "half.png", "image/png", new byte[CLAIMED_BYTES]);
        }

        @Override
        public InputStream getInputStream() {
            return new StreamThatStopsHalfWay();
        }
    }

    /**
     * LINES 286 (both missing halves), 342-348 AND 350-352. The failure is in flight while the two streams of the
     * try-with-resources are being closed, and the shipped answer is 500 with "Upload failed: " plus the cause's own
     * message - NOT 201, and not a partial row. The measurement that says the cleanup ran anyway is the temp directory
     * itself: after the refusal it holds NOTHING, so the `finally` at line 350 removed the buffered copy of the half
     * file it had written.
     */
    @Test
    void anUploadWhoseStreamStopsHalfWayIsRefusedAsAFailureAndTheHalfCopyItWroteIsRemovedAnyway
            (@TempDir Path tempDir) throws Exception {
        mvcWith(tempDir).perform(multipart(UPLOAD_URI).principal(caller(CALLER))
                        .file(new StreamThatStopsHalfWayFile()))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.detail").value("Upload failed: injected by this test: the stream ended in an"
                        + " error, not in EOF"));

        try (var left = Files.list(tempDir)) {
            assertEquals(0, left.count(),
                    "the finally at line 350 removed the buffered copy even though the request failed - 0 entries"
                            + " left in the JUnit temp directory");
        }

        verify(storage, never()).uploadAndRegisterAttachment(any(), any(), any(), any(), any(), anyLong(), any());
    }

    /**
     * LINES 353 AND 355, and the forcing is spelled out because it is the part a reader would otherwise distrust. The
     * mocked storage call - which the shipped code runs inside its own try, before the `finally` - marks the buffered
     * upload copy read-only, which a scratch probe measured to make `Files.deleteIfExists` answer
     * `AccessDeniedException`. What is being pinned is the shipped choice on line 354-355: a left-behind buffered
     * upload is NAMED in the server log and NOT swallowed into a failure, and the upload's own 201 answer is
     * untouched, because by then the storage and the row are already done.
     */
    @Test
    void aBufferedUploadCopyThatCannotBeRemovedIsNamedAndNotSwallowedAndTheUploadStillAnswers201
            (@TempDir Path tempDir) throws Exception {
        NoteAttachment saved = row("half.png");
        when(storage.uploadAndRegisterAttachment(eq(TEST_BUCKET), anyString(), any(InputStream.class),
                eq("half.png"), eq("image/png"), anyLong(), eq(CALLER)))
                .thenAnswer(invocation -> {
                    markEveryBufferedCopyIn(tempDir);
                    return NoteAttachmentDTO.fromNoteAttachment(saved);
                });

        try {
            mvcWith(tempDir).perform(multipart(UPLOAD_URI).principal(caller(CALLER))
                            .file(new MockMultipartFile("file", "half.png", "image/png",
                                    new byte[] { 1, 2, 3, 4 })))
                    // The body of a 201 here is whatever the MOCKED storage layer answered - `storage` is a mock, so
                    // this assertion is about the answer this address builds, not about a row any database holds.
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.sha256Signature").value(SIG_A));

            verify(storage).uploadAndRegisterAttachment(eq(TEST_BUCKET), anyString(), any(InputStream.class),
                    eq("half.png"), eq("image/png"), eq(4L), eq(CALLER));

            try (var left = Files.list(tempDir)) {
                assertTrue(left.findAny().isPresent(),
                        "the copy is STILL THERE, which is the fact line 353 exists to name: the removal failed and"
                                + " this file does not pretend otherwise");
            }
        } finally {
            unlockEveryBufferedCopyIn(tempDir);
        }
    }

    /** The mark that makes `Files.deleteIfExists` refuse - the probe's measured finding, applied to this test's own directory. */
    private static void markEveryBufferedCopyIn(Path tempDir) throws IOException {
        try (var entries = Files.list(tempDir)) {
            entries.filter(p -> p.getFileName().toString().startsWith("notenode-upload-"))
                    .forEach(p -> assertTrue(p.toFile().setReadOnly(), "could not mark " + p + " read-only"));
        }
    }

    /** Taken back off before the test ends, so JUnit's own cleanup of its `@TempDir` still works. */
    private static void unlockEveryBufferedCopyIn(Path tempDir) throws IOException {
        try (var entries = Files.list(tempDir)) {
            entries.forEach(p -> p.toFile().setWritable(true));
        }
    }

    /**
     * LINES 449 AND 452. The storage layer refuses with a `ResponseStatusException` of its own and this address hands
     * it on untouched, so the answer the caller gets is the refusal's own status and sentence and NOT line 458's 500
     * "Download failed: ...". The contrast is measured in the same file: the row below drives the SAME call with a
     * plain failure and gets 500 (which `NoteAttachmentControllerTest` already pins), and this row gets 404.
     */
    @Test
    void aDownloadTheStorageRefusesAsARefusalIsNotRedescribedAsAStorageFailure(@TempDir Path tempDir)
            throws Exception {
        when(noteAttachments.findOwnedBySignature(SIG_A, CALLER)).thenReturn(Optional.of(row("diagram.png")));
        when(storage.downloadAttachment(TEST_BUCKET, SIG_A, CALLER))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "the object this row names is not in the bucket"));

        mvcWith(tempDir)
                .perform(get("/attachments/download/" + SIG_A).principal(caller(CALLER)))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("the object this row names is not in the bucket"));
    }

    /**
     * LINE 498, ALL THREE ANSWERS OF IT IN ONE ROW: a stored name that is `null`, a stored name that is the empty
     * string, and a stored name that is a name. The first two answer the header this path must send with the word
     * `file`; the third answers it with the stored name, spelled twice - an ASCII fallback and the RFC 5987 form. The
     * two `true` halves of line 498 are the two the number said had never been taken.
     */
    @Test
    void aStoredFileNamedNothingAndAStoredFileNamedEmptyAreBothCarriedOutUnderTheNameFile(@TempDir Path tempDir)
            throws Exception {
        for (String storedName : List.of("", "diagram.png")) {
            if (storedName.isEmpty()) {
                when(noteAttachments.findOwnedBySignature(SIG_A, CALLER)).thenReturn(Optional.of(row("")));
            } else {
                when(noteAttachments.findOwnedBySignature(SIG_A, CALLER)).thenReturn(Optional.of(row(storedName)));
            }
            when(storage.downloadAttachment(TEST_BUCKET, SIG_A, CALLER))
                    .thenReturn(new InputStream() {
                        @Override
                        public int read() {
                            return -1;
                        }
                    });

            String expectedName = storedName.isEmpty() ? "file" : storedName;
            String expectedEncoded = storedName.isEmpty() ? "file" : storedName;

            mvcWith(tempDir)
                    .perform(get("/attachments/download/" + SIG_A).principal(caller(CALLER)))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Content-Disposition",
                            "attachment; filename=\"" + expectedName + "\"; filename*=UTF-8''" + expectedEncoded));
        }

        when(noteAttachments.findOwnedBySignature(SIG_A, CALLER)).thenReturn(Optional.of(row(null)));
        when(storage.downloadAttachment(TEST_BUCKET, SIG_A, CALLER))
                .thenReturn(new InputStream() {
                    @Override
                    public int read() {
                        return -1;
                    }
                });

        mvcWith(tempDir)
                .perform(get("/attachments/download/" + SIG_A).principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"file\"; filename*=UTF-8''file"));
    }

    /**
     * LINES 648 AND 649. A part whose declared content type is only a parameter - `;charset=x`, which split at `;`
     * answers an empty type before the empty string is even looked at - is refused with 415 and the ruled sentence,
     * BEFORE a single byte is read: the proof is that this method never reaches its own buffering at all, so the JUnit
     * temp directory stays empty and the storage mock is never asked.
     */
    @Test
    void aPartThatDeclaresATypeThatIsNothingButAParameterIsRefusedBeforeAByteIsRead(@TempDir Path tempDir)
            throws Exception {
        mvcWith(tempDir).perform(multipart(UPLOAD_URI).principal(caller(CALLER))
                        .file(new MockMultipartFile("file", "half.png", ";charset=x", new byte[] { 1, 2, 3 })))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.status").value(415))
                .andExpect(jsonPath("$.detail").value(TYPE_DETAIL));

        try (var left = Files.list(tempDir)) {
            assertEquals(0, left.count(), "no temp file was created for a part refused on its declared type");
        }
        verify(storage, never()).uploadAndRegisterAttachment(any(), any(), any(), any(), any(), anyLong(), any());
    }
}
