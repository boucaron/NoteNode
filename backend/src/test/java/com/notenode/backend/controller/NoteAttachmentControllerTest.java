package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.service.AttachmentManagerService;
import com.notenode.backend.service.NoteAttachmentService;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * RUNG P5.12, THE PERMANENT MOCKED TEST of the two refusals commit a7f3668 wrote (ask logs/p5_f455, answered in
 * logs/p5_f486: bodies 1A + 1B, numbers 1000MB / 1100MB / 1105MB). **AND ITS OWN BODIES MOVED AT P5.9 COMMIT C3 (named
 * here, not smoothed, G40): the mechanism, the two status codes and the three numbers above are untouched by C3 - what
 * moved is the SHAPE and the WORDING of those two refusal bodies, to the user's S1 / T1 pair inside a ProblemDetail with
 * the ruled title (logs/p5_f620_answer_pair_S1_T1_verbatim.txt, logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt). The
 * pair a7f3668 shipped is HISTORY in docs/P5-LOG.md and is NOT retyped in this file.**
 *
 * WHAT THIS HARNESS IS. MockMvcBuilders.standaloneSetup over the REAL NoteAttachmentController with
 * AttachmentManagerService and NoteAttachmentService MOCKED (Mockito is declared in the pom, nothing was installed).
 * The controller injects everything through @Autowired / @Value FIELDS, so every value travels in through
 * ReflectionTestUtils.setField - the two services, minioBucket, uploadTempDir and the new uploadMaxFileSize - which
 * is the shape P5.8's NoteControllerTest already uses (adding a constructor would be a main-code refactor, and a
 * refactor never rides a test, D18). NO database, NO MinIO, NO Keycloak, NO security filter chain, NO
 * @SpringBootTest, NO live stack - and ~~no upload has ever been sent to the running backend (30112 has never
 * received one)~~.
 *
 * THAT STRUCK SENTENCE IS BEHIND THE FACTS AND IS MARKED HERE, NOT RETYPED (G40 / G50). It went false at
 * 2026-10-24 14:26: the P5.12 live checks POSTed at the RESTARTED backend (3736, CreationDate 24/10/2026 14:17:31) -
 * ten attempts, three never leaving the machine, seven answered refusals (three 415, four 413, zero 2xx) in
 * logs/p5_f554 / logs/p5_f556c / logs/p5_f557 - and the user's own browser walk then SUCCEEDED three uploads
 * (1 MB, 50 MB, ~500 MB), recorded in docs/P5-LOG.md sec 4d-8. What the sentence's harness half STILL says is true and
 * is what this file depends on: NOTHING in this file reaches a running process - every request it makes is a MockMvc
 * call inside a test JVM, which is also why the container guard at 1100MB / 1105MB cannot be pinned here.
 *
 * WHY THE CAP IN THIS FILE IS "1KB" AND NOT 1000MB. notenode.upload.max-file-size is a CONFIGURED number (default
 * 1000MB, and logs/p5_f467 measured that Spring's DataSize reads 1000MB as 1048576000 bytes). What a test can pin
 * is the MECHANISM - a refusal at the configured number, decided mid-stream on the bytes actually read - and a
 * mechanism is pinned by configuring a small number and crossing it, not by allocating a gigabyte in a test JVM. The
 * number itself is pinned where it lives: application.yaml (no test file pins a yaml default) and, on the SPA side,
 * vditorConfig.test.ts:320 against UPLOAD_MAX_BYTES. The boundary is pinned on BOTH sides: exactly at the cap is
 * accepted, one byte past it is refused.
 *
 * THE LIMIT OF THIS FILE, SAID HERE RATHER THAN DISCOVERED LATER (measured in logs/p5_f448 / logs/p5_f450):
 * StandaloneMockMvcBuilder has NO multipart-resolver hook (javap over spring-test 7.0.9: zero matches), so this
 * harness cannot reproduce the container path at all - no spring.servlet.multipart.max-file-size (1100MB), no
 * max-request-size (1105MB), no Tomcat getParts(), no MaxUploadSizeExceededException. It can pin the two refusals
 * Option 2 put INSIDE the handler and nothing above them. THE CONTAINER GUARD IS NOT PINNED HERE AND CANNOT BE;
 * the only witnesses that could pin it are a real upload against a RESTARTED backend (the user's word, the restart
 * belongs at the rung's END) or the user's browser walk (logs/p5_f405, G46). That absence is not left as a claim:
 * the last two tests prove it, each with a part the container would have had opinions about.
 */
class NoteAttachmentControllerTest {

    private static final String UPLOAD_URI = "/attachments/upload";

    /**
     * THE RULED PAIR, RE-POINTED AT P5.9 COMMIT C3 (old -> new, BY NAME: SIZE_BODY / TYPE_BODY pinned the two
     * "Upload refused: ..." String bodies this file has carried since a7f3668; they now carry the WHOLE ProblemDetail,
     * so they are renamed SIZE_PROBLEM / TYPE_PROBLEM and the sentences inside them are the user's S1 / T1 -
     * logs/p5_f620_answer_pair_S1_T1_verbatim.txt, answered "S1/T1"). The old pair is HISTORY in docs/P5-LOG.md and is
     * NOT retyped there (a committed record is not rewritten). The title KEEPS "Upload refused" (ruling 1 of the `ok`,
     * logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt) and NO `type` property is written, because the no-type
     * question is ruling 2 of the same `ok`: LATER.
     *
     * The exact strings below are this writing's PREDICTION, built from the scratch measurement of this same commit
     * (logs/p5_f677_scratch_c3_probe_measurements.txt: 118 B at 413 and 120 B at 415 with the probe's own 13-character
     * instance, this path's instance being 19 characters -> 124 B / 126 B). If a run answers something else, the string is
     * RE-POINTED to what the run PRINTED and the difference is named, not smoothed (G40) - and every refusal test below
     * PRINTS its body off the response object before any assertion, exactly as AuthControllerTest does, so the printed
     * body is the record.
     */
    private static final String SIZE_DETAIL = "The file is larger than this app allows.";
    private static final String TYPE_DETAIL = "The file type it declared is not accepted.";
    private static final String REFUSAL_TITLE = "Upload refused";
    private static final String SIZE_PROBLEM = "{\"detail\":\"" + SIZE_DETAIL + "\",\"instance\":\"" + UPLOAD_URI
            + "\",\"status\":413,\"title\":\"" + REFUSAL_TITLE + "\"}";
    private static final String TYPE_PROBLEM = "{\"detail\":\"" + TYPE_DETAIL + "\",\"instance\":\"" + UPLOAD_URI
            + "\",\"status\":415,\"title\":\"" + REFUSAL_TITLE + "\"}";

    /** The cap THIS harness configures: 1KB = 1024 bytes, because DataSize is binary-based (logs/p5_f454). */
    private static final String CAP_CONFIGURED = "1KB";
    private static final int CAP_BYTES = 1024;

    /**
     * The declared types the backend accepts, spelled out as test data so a refusal of any of them is a red test and
     * not a rumour. These are the entries of the SPA's UPLOAD_ACCEPT
     * (frontend/notenode-app/src/features/editor/vditorConfig.ts:176-177), which NoteAttachmentController.UPLOAD_ACCEPT
     * mirrors VERBATIM: the two strings are kept comparable by reading one in each source file, and the wildcards
     * (image/*, audio/*, video/*) are exercised through a concrete subtype while the five document types are
     * exercised exactly.
     */
    private static final List<String> ACCEPTED_DECLARED_TYPES = List.of(
            "image/png",
            "image/jpeg",
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "audio/mpeg",
            "video/mp4");

    private final AttachmentManagerService storage = mock(AttachmentManagerService.class);
    private final NoteAttachmentService noteAttachments = mock(NoteAttachmentService.class);

    /**
     * The real controller, mocks in through the fields, the temp area pointed at a JUnit-managed directory, and the
     * cap configured per test. THE TEMP AREA, spelled honestly: JUnit's @TempDir is created under java.io.tmpdir,
     * which on this box IS C:/msys64/tmp (measured in logs/p5_f423b) - the same directory the shipped
     * spring.servlet.multipart.location resolves to. What the tests do is write into a per-test directory that JUnit
     * removes, rather than straight into that shared area with the shipped "notenode-upload-*.part" names. Measured
     * after the run (logs/p5_f489c): 0 entries matching notenode-upload-* left in C:/msys64/tmp and 0 junit-*
     * directories, out of the 1207 entries that directory holds.
     */
    private MockMvc mvcWith(Path tempDir, String configuredCap) {
        NoteAttachmentController controller = new NoteAttachmentController();
        ReflectionTestUtils.setField(controller, "attachmentManagerService", storage);
        ReflectionTestUtils.setField(controller, "noteAttachmentService", noteAttachments);
        ReflectionTestUtils.setField(controller, "minioBucket", "notenodebucket-test");
        ReflectionTestUtils.setField(controller, "uploadTempDir", tempDir.toString());
        ReflectionTestUtils.setField(controller, "uploadMaxFileSize", configuredCap);
        // P5.9 commit C2: the advice is INSTALLED here too, for the same measured reason as on the two other controller
        // files (standaloneSetup does NOT pick a @RestControllerAdvice up by itself - logs/p5_f649_gate6_c1_red.txt).
        // Installing it must NOT change the two refusals this file exists to pin: they are RETURNED by the controller,
        // not thrown, so no advice is ever asked about them and the 13 tests that were already here stay green on the
        // shape they already pinned. What the advice changes in this file is the 500 half, which C2 turns into a throw
        // and which the test below pins byte for byte.
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    /**
     * A storage mock that READS the stream it is handed, DURING the call, and keeps the bytes.
     *
     * This is not a nicety: commit B's controller wraps the buffered file in a try-with-resources
     * (Files.newInputStream at NoteAttachmentController), so the stream is CLOSED the moment the service call
     * returns - which the test named below pins on purpose. A test that captures the stream and reads it afterwards
     * gets ClosedChannelException, which is exactly what the first run of this file did (logs/p5_f489: 2 errors,
     * java.nio.channels.ClosedChannelException at readAll). The bytes can only be witnessed where a real storage
     * layer reads them: inside the call.
     */
    private byte[][] storageThatRecordsWhatItIsGiven() throws Exception {
        final byte[][] sink = new byte[1][];
        when(storage.uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong())).thenAnswer(invocation -> {
            sink[0] = readAll(invocation.getArgument(2));
            return null;
        });
        return sink;
    }

    private static byte[] filler(int length) {
        byte[] bytes = new byte[length];
        for (int i = 0; i < length; i++) {
            bytes[i] = (byte) ('a' + (i % 26));
        }
        return bytes;
    }

    private static String sha256Of(byte[] bytes) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
    }

    /** A part that COUNTS every time its stream is handed out - the witness that a refusal read nothing. */
    private static class CountingMultipartFile extends MockMultipartFile {
        private int timesStreamWasRequested;

        CountingMultipartFile(String name, String filename, String contentType, byte[] content) {
            super(name, filename, contentType, content);
        }

        @Override
        public InputStream getInputStream() throws IOException {
            timesStreamWasRequested++;
            return super.getInputStream();
        }
    }

    /**
     * A part whose stream is a ONE-SHOT stream: the second request for it answers IllegalStateException instead of a
     * fresh read. This is the hazard the refactor commit 0d42dd4 exists to close - the shipped code read the request
     * for the hash and then handed the storage layer a SECOND read, and measured on this box (logs/p5_f416 /
     * logs/p5_f417) it answered 201 with 0 BYTES stored under the hash of the whole file, because JDK 17.0.14 reads
     * a closed ByteArrayInputStream as if it were still open (logs/p5_f418) and answers EOF rather than an exception.
     */
    private static class OneShotMultipartFile extends MockMultipartFile {
        private boolean streamAlreadyHandedOut;
        private int timesStreamWasRequested;

        OneShotMultipartFile(String name, String filename, String contentType, byte[] content) {
            super(name, filename, contentType, content);
        }

        @Override
        public InputStream getInputStream() throws IOException {
            timesStreamWasRequested++;
            if (streamAlreadyHandedOut) {
                throw new IllegalStateException("this stream is already consumed - it can be read ONCE");
            }
            streamAlreadyHandedOut = true;
            return super.getInputStream();
        }
    }

    // ---------------------------------------------------------------------------------------------
    // THE 413: the cap is enforced INSIDE the read loop, on the bytes actually read
    // ---------------------------------------------------------------------------------------------

    @Test
    void uploadRefusesAFileOneBytePastTheConfiguredCapWith413AndTheRuledBody(@TempDir Path tempDir) throws Exception {
        CountingMultipartFile oversize =
                new CountingMultipartFile("file", "oversize.bin", "image/png", filler(CAP_BYTES + 1));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(oversize))
                .andDo((MvcResult r) -> printRefusal("413 size", r))
                .andExpect(status().isContentTooLarge())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(413))
                .andExpect(jsonPath("$.title").value(REFUSAL_TITLE))
                .andExpect(jsonPath("$.instance").value(UPLOAD_URI))
                .andExpect(jsonPath("$.detail").value(SIZE_DETAIL))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andExpect(content().string(SIZE_PROBLEM));

        // The refusal is the app's own, so the storage layer is never reached...
        verify(storage, never()).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong());
        // ...and the cap was crossed by READING: the stream was asked for and read up to the first byte past the
        // limit, which is what "mid-stream" means.
        assertEquals(1, oversize.timesStreamWasRequested, "the refusal is mid-stream: the upload is read, then refused");
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void uploadAcceptsAFileExactlyAtTheCap(@TempDir Path tempDir) throws Exception {
        // The boundary, both sides: one byte more is refused by the test above, this one is stored.
        CountingMultipartFile exact = new CountingMultipartFile("file", "exact.bin", "image/png", filler(CAP_BYTES));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(exact))
                .andExpect(status().isCreated());

        verify(storage).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong());
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void theCapIsReadFromTheConfigurationAndNotHardCodedInTheController(@TempDir Path tempDir) throws Exception {
        // The SAME 1025-byte part: refused when the configured cap is 1KB, accepted when it is 2KB. The refusal
        // follows the knob, which is what "stored in the springboot configuration" (logs/p5_f425) has to mean.
        CountingMultipartFile refused =
                new CountingMultipartFile("file", "part.bin", "image/png", filler(CAP_BYTES + 1));
        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(refused))
                .andExpect(status().isContentTooLarge());

        CountingMultipartFile accepted =
                new CountingMultipartFile("file", "part.bin", "image/png", filler(CAP_BYTES + 1));
        mvcWith(tempDir, "2KB")
                .perform(multipart(UPLOAD_URI).file(accepted))
                .andExpect(status().isCreated());

        assertNoBufferedUploadLeftBehind(tempDir);
    }

    // ---------------------------------------------------------------------------------------------
    // THE 415: the DECLARED type is decided BEFORE A SINGLE BYTE IS READ
    // ---------------------------------------------------------------------------------------------

    @Test
    void uploadRefusesADeclaredTypeThatIsNotOnTheAcceptedListWith415AndTheRuledBodyAndReadsNoByteAtAll(
            @TempDir Path tempDir) throws Exception {
        // Deliberately also LARGER than the cap, so the ordering is visible: the type refusal wins because it
        // happens first, and the size refusal never gets a byte to react to.
        CountingMultipartFile refused =
                new CountingMultipartFile("file", "payload.exe", "application/x-msdownload", filler(CAP_BYTES + 512));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(refused))
                .andDo((MvcResult r) -> printRefusal("415 declared-type", r))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(415))
                .andExpect(jsonPath("$.title").value(REFUSAL_TITLE))
                .andExpect(jsonPath("$.instance").value(UPLOAD_URI))
                .andExpect(jsonPath("$.detail").value(TYPE_DETAIL))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andExpect(content().string(TYPE_PROBLEM));

        // "BEFORE a byte is read" is asserted, not claimed: the part's stream was never asked for, so nothing was
        // buffered and nothing was hashed.
        assertEquals(0, refused.timesStreamWasRequested, "the declared type is refused before the upload is read");
        verify(storage, never()).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong());
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void uploadRefusesAPartThatDeclaresNoTypeAtAll(@TempDir Path tempDir) throws Exception {
        // This backend enforces what the client DECLARES. A part with no declared type is not on the list, and
        // inferring one from bytes IS content sniffing - deferred and named as not-done (logs/p5_f387 item 3C).
        CountingMultipartFile noDeclaredType = new CountingMultipartFile("file", "silent.bin", null, filler(64));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(noDeclaredType))
                .andDo((MvcResult r) -> printRefusal("415 no-declared-type", r))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.title").value(REFUSAL_TITLE))
                .andExpect(jsonPath("$.detail").value(TYPE_DETAIL))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andExpect(content().string(TYPE_PROBLEM));

        assertEquals(0, noDeclaredType.timesStreamWasRequested, "a refusal is not allowed to read the body first");
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void everyDeclaredTypeTheAcceptedListCarriesIsAccepted(@TempDir Path tempDir) throws Exception {
        for (String declaredType : ACCEPTED_DECLARED_TYPES) {
            CountingMultipartFile part =
                    new CountingMultipartFile("file", "sample-" + declaredType, declaredType, filler(64));

            mvcWith(tempDir, CAP_CONFIGURED)
                    .perform(multipart(UPLOAD_URI).file(part))
                    .andExpect(status().isCreated());

            assertEquals(1, part.timesStreamWasRequested, "an accepted part is read exactly once: " + declaredType);
        }
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void aDeclaredTypeCarryingAMediaTypeParameterIsStillTheSameType(@TempDir Path tempDir) throws Exception {
        // "application/pdf;charset=UTF-8" IS application/pdf. Refusing it would be a parsing accident sold as a
        // security decision.
        CountingMultipartFile part =
                new CountingMultipartFile("file", "spec.pdf", "application/pdf;charset=UTF-8", filler(64));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(part))
                .andExpect(status().isCreated());

        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void anAcceptedDeclaredTypeTravelsOnToTheStorageLayerVerbatim(@TempDir Path tempDir) throws Exception {
        // What commit B changed is the GATE on the declared type, not what an accepted upload stores afterwards: the
        // accepted type is the mimeType the service is handed, and a DB row is built from it.
        CountingMultipartFile part = new CountingMultipartFile(
                "file", "sheet.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                filler(64));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(part))
                .andExpect(status().isCreated());

        ArgumentCaptor<String> mimeType = ArgumentCaptor.forClass(String.class);
        verify(storage).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), mimeType.capture(), anyLong());
        assertEquals("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", mimeType.getValue());
    }

    // ---------------------------------------------------------------------------------------------
    // THE HAZARD COMMIT A CLOSED, PINNED PERMANENTLY: the bytes stored ARE the bytes that were hashed
    // ---------------------------------------------------------------------------------------------

    @Test
    void theBytesHandedToTheStorageLayerAreTheBytesThatWereHashedEvenWhenTheRequestStreamIsOneShot(
            @TempDir Path tempDir) throws Exception {
        byte[] content = filler(4096);
        OneShotMultipartFile oneShot = new OneShotMultipartFile("file", "oneshot.bin", "image/png", content);
        byte[][] sink = storageThatRecordsWhatItIsGiven();

        mvcWith(tempDir, "1MB")
                .perform(multipart(UPLOAD_URI).file(oneShot))
                .andExpect(status().isCreated());

        ArgumentCaptor<String> signature = ArgumentCaptor.forClass(String.class);
        verify(storage).uploadAndRegisterAttachment(anyString(), signature.capture(), any(InputStream.class),
                anyString(), anyString(), anyLong());

        // 1. the request stream was asked for EXACTLY ONCE - a second request would have thrown inside the
        //    controller, the controller would have answered 500, and this test would never have reached this line.
        assertEquals(1, oneShot.timesStreamWasRequested,
                "the upload must be read ONCE: the shipped shape read it twice and stored 0 bytes (logs/p5_f416)");

        // 2. what storage was ACTUALLY given, read INSIDE the call, hashed, and compared with the signature the
        //    controller claimed. "The bytes stored are the bytes that were hashed" is a red diff from now on if it
        //    ever stops being true, on any stream shape.
        byte[] handedToStorage = sink[0];
        assertArrayEquals(content, handedToStorage, "the bytes handed to storage are not the bytes uploaded");
        assertEquals(sha256Of(content), signature.getValue(), "the signature is not the signature of what was stored");
        assertEquals(sha256Of(handedToStorage), signature.getValue(),
                "the signature does not match the body storage was given");

        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void theStreamHandedToTheStorageLayerIsClosedTheMomentTheCallReturns(@TempDir Path tempDir) throws Exception {
        // A consequence of commit A's shape, pinned rather than assumed: the controller owns the stream it hands over
        // (try-with-resources over Files.newInputStream) and closes it when the service call returns. A service that
        // STORED the reference instead of reading it during the call would be handed a closed channel. Today's MinIO
        // layer reads during the call, so nothing is broken today - the contract is written down where a later rung
        // can read it.
        ArgumentCaptor<InputStream> storedStream = ArgumentCaptor.forClass(InputStream.class);

        mvcWith(tempDir, "1MB")
                .perform(multipart(UPLOAD_URI).file(
                        new CountingMultipartFile("file", "read.bin", "image/png", filler(1024))))
                .andExpect(status().isCreated());

        verify(storage).uploadAndRegisterAttachment(anyString(), anyString(), storedStream.capture(),
                anyString(), anyString(), anyLong());

        assertThrows(IOException.class, () -> readAll(storedStream.getValue()),
                "the controller closed the stream it handed over: a service must read it INSIDE the call");
    }

    @Test
    void theSizeHandedToTheStorageLayerIsTheContainersClaimAboutThePartNotACountOfTheBufferedBytes(
            @TempDir Path tempDir) throws Exception {
        // A DEFECT PIN, named as one (finding F4's precedent: a green test may pin a defect only when it says so and
        // a later fix re-points it by name). Commit B refuses a part OVER the cap. It does NOT refuse a part whose
        // buffered byte count disagrees with file.getSize(), because a DISAGREE refusal was never ruled - named in
        // the code comment it re-points and in commit a7f3668's message. So the size that reaches the service, and
        // the size a DB row would carry, is a CLAIM about the request, while the body is what was buffered.
        byte[] content = filler(64);
        MockMultipartFile part = new MockMultipartFile("file", "small.bin", "image/png", content) {
            @Override
            public long getSize() {
                return 123456L; // a claim that disagrees with the 64 bytes this part actually carries
            }
        };
        byte[][] sink = storageThatRecordsWhatItIsGiven();

        mvcWith(tempDir, "1MB")
                .perform(multipart(UPLOAD_URI).file(part))
                .andExpect(status().isCreated());

        ArgumentCaptor<Long> sizeSent = ArgumentCaptor.forClass(Long.class);
        verify(storage).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), sizeSent.capture());

        byte[] handedOver = sink[0]; // witnessed INSIDE the call - see storageThatRecordsWhatItIsGiven
        assertEquals(64, handedOver.length, "the body actually carried is 64 bytes");
        assertEquals(123456L, sizeSent.getValue(), "the size sent on is getSize(), the container's claim");
        // The two numbers above DISAGREE on purpose and nothing refuses the disagreement: that is the hole commit B
        // deliberately did not close, and re-pointing this pair is what a ruled DISAGREE refusal will do.
    }

    // ---------------------------------------------------------------------------------------------
    // THE LIMIT, PROVED RATHER THAN ASSERTED: this harness has NO container guard to pin
    // ---------------------------------------------------------------------------------------------

    @Test
    void thisHarnessHasNoMultipartResolverSoItCannotPinTheContainerGuard(@TempDir Path tempDir) throws Exception {
        // 100 000 bytes against a configured cap of 1MB: accepted, and NOTHING in this harness applies
        // spring.servlet.multipart.max-file-size (1100MB), max-request-size (1105MB) or Tomcat's own limit - the
        // resolver layer is simply absent (logs/p5_f448). So a part that the CONTAINER would refuse cannot be tested
        // here at all: only the method's own refusal is testable, which is exactly what Option 2 was chosen for.
        CountingMultipartFile part = new CountingMultipartFile("file", "mid.bin", "image/png", filler(100_000));

        mvcWith(tempDir, "1MB")
                .perform(multipart(UPLOAD_URI).file(part))
                .andExpect(status().isCreated());

        assertEquals(1, part.timesStreamWasRequested, "only the method looked at this request, never a container");
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void theInMethodRefusalStillAnswers413ForABodyFarLargerThanTheTomcatSwallowLimit(@TempDir Path tempDir)
            throws Exception {
        // Named, not solved: Tomcat's max-swallow-size (default 2 MB) decides what a CONTAINER-level refusal does
        // with a body it has not read, and that is a container question this harness cannot reach. What this file CAN
        // pin is the in-method answer over a body far larger than 2 MB: 413, the ruled body, nothing left buffered.
        // Whether a real browser sees a clean 413 or a network failure when the container refuses mid-stream stays
        // UNKNOWN and is named as unknown (logs/p5_f455, commit a7f3668's message, ask logs/p5_f405 item A3).
        CountingMultipartFile part = new CountingMultipartFile("file", "huge.bin", "image/png",
                filler(3 * 1024 * 1024));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(part))
                .andDo((MvcResult r) -> printRefusal("413 3MB body", r))
                .andExpect(status().isContentTooLarge())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.title").value(REFUSAL_TITLE))
                .andExpect(jsonPath("$.detail").value(SIZE_DETAIL))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andExpect(content().string(SIZE_PROBLEM));

        assertNoBufferedUploadLeftBehind(tempDir);
    }

    /**
     * NEW at P5.9 commit C2 - THE 500 SHAPE OF THE UPLOAD PATH, PINNED WHOLE. The controller's own catch no longer
     * writes "Upload failed: " + e.getMessage() as a String body: it THROWS a ResponseStatusException carrying that same
     * sentence as its reason and the cause, and ApiProblemAdvice answers it. THE STRING BELOW IS THIS WRITING'S
     * PREDICTION, taken from what the C2 scratch probe measured for a ResponseStatusException at 500 under this advice
     * (C:/msys64/tmp/p5_f658b_scratch_run2.txt, SCRATCH B: title "Internal Server Error", detail = the reason, instance
     * = the path, no type property). If a run answers something else, the string is re-pointed to what the run PRINTED
     * and the difference is named, not smoothed (G40).
     *
     * THE WORDING IS NOT REWRITTEN: no ruling covers this 500 - the two sentences this rung is ruled to rewrite are the
     * two UPLOAD refusals, and they move in C3 - so the sentence in {@code detail} is the one the old body wrote.
     * THE TEMP AREA IS PINNED ON THE SAME PASS: the finally still removes the buffered file on a failure path.
     */
    @Test
    void uploadFailureAnswersTheWholeProblemDetailBodyMeasuredInC2(@TempDir Path tempDir) throws Exception {
        when(storage.uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong())).thenThrow(new IllegalStateException("boom"));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).file(new MockMultipartFile("file", "broken.png", "image/png",
                        filler(64))))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.detail").value("Upload failed: boom"))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andExpect(content().string("{\"detail\":\"Upload failed: boom\",\"instance\":\"/attachments/upload\","
                        + "\"status\":500,\"title\":\"Internal Server Error\"}"));

        assertNoBufferedUploadLeftBehind(tempDir);
    }

    // ---------------------------------------------------------------------------------------------
    // helpers, so the assertions above say what they mean
    // ---------------------------------------------------------------------------------------------

    /**
     * PRINTED off the response object BEFORE any assertion (the AuthControllerTest discipline, P5.9 commit C2): status,
     * content type, the raw byte count the response actually holds, and the body. THE BYTE COUNTS ARE THE POINT: the
     * ruled pair moved from 64 B / 46 B plain-text bodies (the HISTORY pair) to ProblemDetail bodies measured at 124 B
     * (413) and 126 B (415) on THIS path, and a number a test asserts should exist in the run's own output next to the
     * number the record quotes. Nothing here is typed by hand afterwards.
     */
    private static void printRefusal(String label, MvcResult r) throws Exception {
        System.out.println("MEASURED_UPLOAD_REFUSAL " + label
                + " | status=" + r.getResponse().getStatus()
                + " | contentType=" + r.getResponse().getContentType()
                + " | bytes=" + r.getResponse().getContentAsByteArray().length
                + " | body=" + r.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    /** The finally in uploadAttachment deletes the buffered file on EVERY path: accepted, 413, 415. */
    private static void assertNoBufferedUploadLeftBehind(Path tempDir) throws IOException {
        List<Path> leftovers;
        try (var stream = Files.list(tempDir)) {
            leftovers = stream.toList();
        }
        assertEquals(0, leftovers.size(), "buffered uploads left behind in " + tempDir + ": " + leftovers);
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int read;
        while ((read = in.read(buffer)) != -1) {
            out.write(buffer, 0, read);
        }
        return out.toByteArray();
    }

    static {
        // The two sentences and the two status codes this file pins, checked against the rulings they came from, so a
        // silent edit of either shows up as a broken class and not as a confusing diff.
        // RE-POINTED AT P5.9 COMMIT C3 (old -> new): the literals used to be the pair "Upload refused: the file is
        // larger than the maximum allowed size" / "Upload refused: this file type is not accepted", checked against
        // logs/p5_f455 / logs/p5_f486. They are now the user's OWN S1 / T1 pair, checked against the answer that chose
        // them, and the title the ruled refusal carries is checked too, because ruling 1 of the `ok` is a WORD, not a
        // vibe (logs/p5_f620_answer_pair_S1_T1_verbatim.txt = "S1/T1"; logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt
        // item 1 = the title KEEPS "Upload refused").
        if (!SIZE_DETAIL.equals("The file is larger than this app allows.")
                || !TYPE_DETAIL.equals("The file type it declared is not accepted.")
                || !REFUSAL_TITLE.equals("Upload refused")) {
            throw new IllegalStateException("the upload refusal detail / title no longer match "
                    + "logs/p5_f620_answer_pair_S1_T1_verbatim.txt and "
                    + "logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt");
        }
        if (HttpStatus.CONTENT_TOO_LARGE.value() != 413 || HttpStatus.UNSUPPORTED_MEDIA_TYPE.value() != 415) {
            throw new IllegalStateException("the status codes pinned here are not 413 / 415");
        }
    }
}
