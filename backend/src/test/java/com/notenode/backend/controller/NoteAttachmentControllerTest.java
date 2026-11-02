package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.service.AttachmentManagerService;
import com.notenode.backend.service.CallerLogin;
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
     * The bucket name the harness injects (P5.9 commit C6: pulled out of the {@code mvcWith} literal into a named
     * constant, because the download pins below have to stub the storage call BY its arguments, and a stub that names
     * the bucket is only honest if it names the bucket the harness actually injects. TEST-ONLY constant: the shipped
     * bucket comes from {@code minio.bucket} in the configuration and is never written here.
     */
    private static final String TEST_BUCKET = "notenodebucket-test";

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

    // ---------------------------------------------------------------------------------------------
    // P5.1 ASK 10 COMMIT 2 (2026-11-02, docs/P5.1-PLAN.md section 22 rulings A1, A5): THE DOWNLOAD PINS BELOW ARE ASKED
    // OF AN ACCOUNT, and a harness with no principal on the request could not ask them.
    //
    // THE HARNESS ALREADY HAD NO SECURITY FILTER CHAIN and that is unchanged - what is new is the principal put on the
    // download requests, the same shape `NoteControllerTest` and `NoteNodeControllerTest` build (a bearer Jwt carrying a
    // preferred_username, which is the one claim reading `service/CallerLogin` reads). THE TWO ACCOUNTS ARE THE TWO REAL
    // ACCOUNTS OF THIS DEPLOYMENT, the ones `NoteOwnershipAcceptanceTest` names: the file being downloaded belongs to
    // `notenodedemo` and the request is made as `notenodeallowed`, because that is the exact pair
    // `C:/msys64/tmp/p6_r209_out.txt` measured live on the owner's tab - 495,055 bytes of a PNG streamed to an account
    // that owns nothing - and a mocked pin that invented a third name would prove less than the reading it follows.
    //
    // WHAT THE UPLOAD PINS DID NOT DO IN COMMIT 2, KEPT MARKED RATHER THAN RETYPED, and what commit 4 changed (G40):
    // commit 2 said "the upload pins keep their requests as they were, because the upload rule is ASK 10 commit 4 and
    // this commit does not write it. A test that handed the upload a caller this commit does not read would be a pin of
    // code that does not exist." That was true then. COMMIT 4 WRITES THAT CODE, so every upload request in this file now
    // carries `caller(CALLER)` and every stub and verify names the caller as the seventh argument - 18 requests and 12
    // call sites, re-pointed rather than rewritten, each row keeping the claim it already made (the cap, the declared
    // type, the disagreement, the counted size, the closed stream, the 500 body, the container limit). ONE NEW ROW
    // BELOW is commit 4's own: the 401 a nameless caller gets, which this address has never answered.
    // ---------------------------------------------------------------------------------------------

    /** The account the download fixtures below own their rows with. */
    private static final String OWNER_OF_THE_FILE = "notenodedemo";

    /** The account the download requests below are made as. */
    private static final String CALLER = "notenodeallowed";

    /** A bearer call, the way the shape and smoke scripts make one: a Jwt principal carrying a preferred_username. */
    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> tokenClaims = new LinkedHashMap<>();
        tokenClaims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-02T13:00:00Z"), Instant.parse("2026-11-02T14:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    /**
     * Credentials that authenticate somebody and name nobody - what `CallerLogin` answers null for. THE RULING THIS ROW
     * OF THE HARNESS EXISTS FOR is the fail-closed half ruling A5 shares with every note read of this application: a
     * caller with no name is answered the ABSENCE of a file, never somebody else's file.
     */
    private static TestingAuthenticationToken noNameAtAll() {
        return new TestingAuthenticationToken("no-claims-principal", "credentials-not-used", List.of());
    }

    /** A stored file row, owned by {@link #OWNER_OF_THE_FILE} - the owner half of the key is no longer optional
     *  (ruling A1: "At the end an attachment is having a single owner, so no null"), and the constructor this fixture
     *  used to call took six arguments and could not name one. */
    private static NoteAttachment rowOfTheFile(String sha256, String owner, String filename, long sizeBytes,
            boolean marked) {
        return new NoteAttachment(sha256, owner, filename, sizeBytes, "image/png",
                OffsetDateTime.parse("2026-11-02T12:00:00+01:00"), marked);
    }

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
        ReflectionTestUtils.setField(controller, "minioBucket", TEST_BUCKET);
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
                // P5.10: the `page` / `size` resolver must be put in by hand in a standalone harness - see
                // com.notenode.backend.HarnessPageable.
                .setCustomArgumentResolvers(com.notenode.backend.HarnessPageable.resolver())
                .build();
    }

    /**
     * P5.6 (2026-10-29, docs/P5-PLAN.md item 24 "one action, spelled two ways", on your word "ok patch"): bringing an
     * attachment back is PATCH now, the way a note's restore (PATCH /notes/{noteId}/restore) and a folder's restore
     * (PATCH /notenodes/{nodeId}/restore) already were, so this application spells one action one way.
     *
     * NOTHING WAS RE-POINTED HERE, and that is a fact worth keeping: before this pair no test of any kind named this
     * address (grep for "attachments/restore" across backend/src/test/java answered nothing), so the verb had never
     * been pinned by anything. Both halves below were MEASURED before they were asserted, on the run that wrote them:
     * PATCH answers 200, text/plain, 19 bytes, "Attachment restored" - the same answer this path gave as a POST, body
     * and status untouched by the change. A POST to the same path answers 405, application/problem+json, 185 bytes,
     * {"detail":"Method 'POST' is not supported.","instance":"<this path>","status":405,"title":"Method Not
     * Allowed"} - the one shared error shape every other refusal of this application uses, reached here because
     * ApiProblemAdvice's own base class carries the framework's handler for a method no handler answers. The detail
     * sentence is the framework's wording, not one this application wrote and not one you ruled; it is pinned as
     * measured so a change of framework shows up as a broken class rather than as a silent new body.
     */
    @Test
    void restoringAnAttachmentIsPatchAndTheOldPostIsRefusedInOneErrorShape(@TempDir Path tempDir) throws Exception {
        String sig = "aaaabbbbccccddddeeeeffff0000111122223333444455556666777788889999";
        String path = "/attachments/restore/" + sig;
        // ASK 10 commit 3 (2026-11-02, ruling A7) re-pointed the stub and the verify below: the restore is asked FOR A
        // CALLER now, which is the whole ruling - your own row or nothing. The 200 body, its 19 bytes, the 405 refusal,
        // its 185 bytes and its framework sentence are unchanged, and they are the reason this row is kept rather than
        // replaced: the verb ruling (P5.6, "one action, spelled two ways") and the mark ruling (ASK 10) are different
        // rulings and this row pins the first while carrying the second.
        when(noteAttachments.restore(sig, CALLER)).thenReturn(true);
        MockMvc mvc = mvcWith(tempDir, CAP_CONFIGURED);

        MvcResult restored = mvc.perform(patch(path).principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(content().string("Attachment restored"))
                .andReturn();
        assertEquals(19, restored.getResponse().getContentAsByteArray().length);

        MvcResult refused = mvc.perform(post(path)).andExpect(status().isMethodNotAllowed()).andReturn();
        assertTrue(String.valueOf(refused.getResponse().getContentType()).contains("application/problem+json"),
                "the refusal must travel in this application's one error media type, got "
                        + refused.getResponse().getContentType());
        assertEquals("{\"detail\":\"Method 'POST' is not supported.\",\"instance\":\"" + path
                + "\",\"status\":405,\"title\":\"Method Not Allowed\"}", refused.getResponse().getContentAsString());
        assertEquals(185, refused.getResponse().getContentAsByteArray().length);

        verify(noteAttachments).restore(sig, CALLER);
        verify(noteAttachments, never()).softDelete(anyString(), anyString());
    }

    // ---------------------------------------------------------------------------------------------
    // THE TWO MARK ADDRESSES - P5.1 ASK 10 COMMIT 3, ruling A7 (2026-11-02, the owner's word "a"): "act on YOUR OWN ROW
    // only: yours -> the usual 200; someone else's -> 403 '…the soft delete was refused.' / '…the restore was refused.';
    // nobody's -> 404 with today's sentence 'Attachment not found' unchanged."
    //
    // WHAT THESE ROWS CAN PIN AND WHAT THEY CANNOT: `AttachmentManagerService` and `NoteAttachmentService` are MOCKED
    // here, so a controller row pins which method the address calls, with whose login, and what each answer becomes in
    // status and body - and it cannot pin the judgement itself. The judgement is pinned at the layer that makes it, in
    // `NoteAttachmentServiceTest` (a file of its own, written beside this commit for that reason) and the sentences are
    // pinned in `OwnershipGuardTest`. A refusal pinned only in a mock is a rule that lives in the mock.
    // ---------------------------------------------------------------------------------------------

    /** THE 403, both verbs, in this application's one error shape - and the address wrote nothing itself: the refusal is
     *  the guard's, reached through the service, and the two sentences below are quoted from ruling A7 rather than
     *  paraphrased. */
    @Test
    void aMarkOfAFileAnotherAccountHoldsIsRefused403OnBothVerbs(@TempDir Path tempDir) throws Exception {
        String sig = "0000000000000000000000000000000000000000000000000000000000000007";
        when(noteAttachments.softDelete(sig, CALLER)).thenThrow(new com.notenode.backend.exception.ForeignRowException(
                "This file belongs to another account: the soft delete was refused."));
        when(noteAttachments.restore(sig, CALLER)).thenThrow(new com.notenode.backend.exception.ForeignRowException(
                "This file belongs to another account: the restore was refused."));

        MockMvc mvc = mvcWith(tempDir, CAP_CONFIGURED);

        mvc.perform(delete("/attachments/softdelete/" + sig).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("softdelete-foreign-file", r))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.title").value("Forbidden"))
                .andExpect(jsonPath("$.detail").value(
                        "This file belongs to another account: the soft delete was refused."));

        mvc.perform(patch("/attachments/restore/" + sig).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("restore-foreign-file", r))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.detail").value(
                        "This file belongs to another account: the restore was refused."));

        verify(noteAttachments).softDelete(sig, CALLER);
        verify(noteAttachments).restore(sig, CALLER);
    }

    /** YOUR OWN ROW, both verbs, answered the answers these paths have always given - 200 "Attachment soft deleted"
     *  (23 B) and 200 "Attachment restored" (19 B), plain text, unchanged bodies on a success half ruling A7 did not
     *  touch. THE LOGIN TRAVELS: each service is asked for the CALLER's row, which is what the ruling is.
     *
     *  A MEASUREMENT CORRECTED IN THE RUN THAT WROTE IT, said rather than buried: this row first asserted 30 bytes for
     *  the soft-delete body, following the figure docs/P5.1-PLAN.md section 24 carried, and the run answered
     *  "expected: <30> but was: <23>". 23 is what the address writes ("Attachment soft deleted" is 23 characters);
     *  the plan's 30 is a figure that was written, not measured, and the plan's own rule - count by reading, not by
     *  assuming - is what re-pointed the assertion rather than the body. The body itself was not touched. */
    @Test
    void yourOwnRowIsMarkedAndUnmarkedWithTheAnswersThesePathsHaveAlwaysGiven(@TempDir Path tempDir) throws Exception {
        String sig = "0000000000000000000000000000000000000000000000000000000000000008";
        when(noteAttachments.softDelete(sig, CALLER)).thenReturn(true);
        when(noteAttachments.restore(sig, CALLER)).thenReturn(true);

        MockMvc mvc = mvcWith(tempDir, CAP_CONFIGURED);

        MvcResult marked = mvc.perform(delete("/attachments/softdelete/" + sig).principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(content().string("Attachment soft deleted"))
                .andReturn();
        assertEquals(23, marked.getResponse().getContentAsByteArray().length);

        MvcResult restored = mvc.perform(patch("/attachments/restore/" + sig).principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(content().string("Attachment restored"))
                .andReturn();
        assertEquals(19, restored.getResponse().getContentAsByteArray().length);

        verify(noteAttachments).softDelete(sig, CALLER);
        verify(noteAttachments).restore(sig, CALLER);
    }

    /**
     * NOBODY'S ROW: the 404 and the sentence "Attachment not found", on BOTH verbs. THE HOLE THIS CLOSES IS ONE THIS
     * FILE NAMED OUT LOUD AND DID NOT FILL: the controller's own javadoc on the soft delete carried, since P5.9 commit
     * C2, "NO test pinned this 404 before C2 and none is added here; that hole is named in the commit message rather
     * than papered over." ASK 10 commit 3 had to write a foreign-row row and an own-row row for the same address, and a
     * 403 and a 200 pinned without the 404 between them is three answers with one of them missing - so the named hole
     * is closed here, in the commit that had to look at the address anyway, with the sentence kept verbatim.
     */
    @Test
    void aHashNoAccountHoldsIsAnswered404WithTheSentenceTheseTwoPathsAlwaysWrote(@TempDir Path tempDir)
            throws Exception {
        String sig = "0000000000000000000000000000000000000000000000000000000000000009";
        when(noteAttachments.softDelete(sig, CALLER)).thenReturn(false);
        when(noteAttachments.restore(sig, CALLER)).thenReturn(false);

        MockMvc mvc = mvcWith(tempDir, CAP_CONFIGURED);

        mvc.perform(delete("/attachments/softdelete/" + sig).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("softdelete-no-such-file", r))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Attachment not found"));

        mvc.perform(patch("/attachments/restore/" + sig).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("restore-no-such-file", r))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Attachment not found"));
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
                anyString(), anyString(), anyLong(), eq(CALLER))).thenAnswer(invocation -> {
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

    /**
     * A part that CLAIMS a size over the cap while the bytes it really holds are tiny - the witness for the early
     * gate. Nothing dishonest happens on the network here: the container counts the bytes of a part it has received
     * and cannot be made to lie about them on a live request, so the claim being too big is supplied here, in a
     * mocked test, and only here.
     */
    private static class OverClaimingMultipartFile extends MockMultipartFile {
        private int timesStreamWasRequested;

        OverClaimingMultipartFile(String name, String filename, String contentType, byte[] content) {
            super(name, filename, contentType, content);
        }

        @Override
        public long getSize() {
            return CAP_BYTES + 1;
        }

        @Override
        public InputStream getInputStream() throws IOException {
            timesStreamWasRequested++;
            return super.getInputStream();
        }
    }

    /**
     * A part that DECLARES a size at the cap and then sends one byte more than the cap. This is the shape the count
     * exists for: a request whose claim is not over the limit, so the early gate lets it through, and only the
     * bytes actually read cross it. On a live request the container counts the bytes itself, so a claim this small
     * is supplied here, in a mocked test.
     */
    private static class UnderClaimingMultipartFile extends MockMultipartFile {
        private int timesStreamWasRequested;

        UnderClaimingMultipartFile(String name, String filename, String contentType, byte[] content) {
            super(name, filename, contentType, content);
        }

        @Override
        public long getSize() {
            return CAP_BYTES;
        }

        @Override
        public InputStream getInputStream() throws IOException {
            timesStreamWasRequested++;
            return super.getInputStream();
        }
    }

    /**
     * A part that CLAIMS one byte more than it really holds, with both numbers well under the cap, so the early
     * gate lets it through and the file is read in full. This is the shape the disagreement refusal exists for:
     * a claim and a count that are not the same number.
     */
    private static class DisagreeingMultipartFile extends MockMultipartFile {
        private final long claim;
        private int timesStreamWasRequested;

        DisagreeingMultipartFile(String name, String filename, String contentType, byte[] content) {
            super(name, filename, contentType, content);
            this.claim = content.length + 1L;
        }

        @Override
        public long getSize() {
            return claim;
        }

        @Override
        public InputStream getInputStream() throws IOException {
            timesStreamWasRequested++;
            return super.getInputStream();
        }
    }

    // ---------------------------------------------------------------------------------------------
    // THE 413: the cap is enforced INSIDE the read loop, on the bytes actually read
    // ---------------------------------------------------------------------------------------------

    @Test
    void uploadRefusesOnTheBytesActuallyReadWhenTheDeclaredSizeIsSmallerWith413AndTheRuledBody(@TempDir Path tempDir) throws Exception {
        // THE COUNT IS STILL THE REAL CHECK. The part declares a size AT the cap and then sends one byte more than
        // the cap: the gate lets it through, because the claim is not over the cap, and the byte-for-byte count
        // inside the read loop is what refuses it at the first byte past the limit.
        UnderClaimingMultipartFile oversize =
                new UnderClaimingMultipartFile("file", "oversize.bin", "image/png", filler(CAP_BYTES + 1));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(oversize))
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
                anyString(), anyString(), anyLong(), eq(CALLER));
        // ...and the cap was crossed by READING: the stream was asked for and read up to the first byte past the
        // limit, which is what "mid-stream" means.
        assertEquals(1, oversize.timesStreamWasRequested, "the refusal is mid-stream: the upload is read, then refused");
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void uploadRefusesWhenTheClaimedSizeAndTheCountedBytesDisagree(@TempDir Path tempDir) throws Exception {
        // THE DISAGREEMENT REFUSAL. The claim is one byte over what the part really holds, and both numbers are
        // under the cap: the gate lets it through, the file is read in full, the two numbers are compared, and they
        // do not match - so the request is refused with 400 BEFORE a single byte reaches storage.
        final String mismatchDetail = "The size the request declared does not match the bytes received.";
        final String mismatchProblem = "{\"detail\":\"" + mismatchDetail + "\",\"instance\":\"" + UPLOAD_URI
                + "\",\"status\":400,\"title\":\"" + REFUSAL_TITLE + "\"}";

        DisagreeingMultipartFile disagreeing =
                new DisagreeingMultipartFile("file", "disagree.bin", "image/png", filler(CAP_BYTES - 24));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(disagreeing))
                .andDo((MvcResult r) -> printRefusal("400 disagreement", r))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value(REFUSAL_TITLE))
                .andExpect(jsonPath("$.instance").value(UPLOAD_URI))
                .andExpect(jsonPath("$.detail").value(mismatchDetail))
                .andExpect(content().string(mismatchProblem));

        assertEquals(1, disagreeing.timesStreamWasRequested,
                "the part is read in full first, and only then are the two numbers compared");
        verify(storage, never()).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong(), eq(CALLER));
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void uploadRefusesOnTheSizeTheContainerClaimsBeforeReadingTheFile(@TempDir Path tempDir) throws Exception {
        // THE EARLY GATE. The claim is over the cap, the bytes are far under it. The refusal must land BEFORE this
        // method asks for the stream at all: nothing read, no temporary file created, storage never reached, and the
        // same 413 body the mid-stream refusal answers today.
        OverClaimingMultipartFile claimTooBig =
                new OverClaimingMultipartFile("file", "claim.bin", "image/png", filler(64));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(claimTooBig))
                .andDo((MvcResult r) -> printRefusal("413 gate", r))
                .andExpect(status().isContentTooLarge())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(413))
                .andExpect(jsonPath("$.title").value(REFUSAL_TITLE))
                .andExpect(jsonPath("$.instance").value(UPLOAD_URI))
                .andExpect(jsonPath("$.detail").value(SIZE_DETAIL))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andExpect(content().string(SIZE_PROBLEM));

        assertEquals(0, claimTooBig.timesStreamWasRequested,
                "the gate answers before the upload is read: zero bytes read, no buffered copy");
        verify(storage, never()).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong(), eq(CALLER));
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void uploadAcceptsAFileExactlyAtTheCap(@TempDir Path tempDir) throws Exception {
        // The boundary, both sides: one byte more is refused by the test above, this one is stored.
        CountingMultipartFile exact = new CountingMultipartFile("file", "exact.bin", "image/png", filler(CAP_BYTES));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(exact))
                .andExpect(status().isCreated());

        verify(storage).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong(), eq(CALLER));
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void theCapIsReadFromTheConfigurationAndNotHardCodedInTheController(@TempDir Path tempDir) throws Exception {
        // The SAME 1025-byte part: refused when the configured cap is 1KB, accepted when it is 2KB. The refusal
        // follows the knob, which is what "stored in the springboot configuration" (logs/p5_f425) has to mean.
        CountingMultipartFile refused =
                new CountingMultipartFile("file", "part.bin", "image/png", filler(CAP_BYTES + 1));
        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(refused))
                .andExpect(status().isContentTooLarge());

        CountingMultipartFile accepted =
                new CountingMultipartFile("file", "part.bin", "image/png", filler(CAP_BYTES + 1));
        mvcWith(tempDir, "2KB")
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(accepted))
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
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(refused))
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
                anyString(), anyString(), anyLong(), eq(CALLER));
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void uploadRefusesAPartThatDeclaresNoTypeAtAll(@TempDir Path tempDir) throws Exception {
        // This backend enforces what the client DECLARES. A part with no declared type is not on the list, and
        // inferring one from bytes IS content sniffing - deferred and named as not-done (logs/p5_f387 item 3C).
        CountingMultipartFile noDeclaredType = new CountingMultipartFile("file", "silent.bin", null, filler(64));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(noDeclaredType))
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
                    .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(part))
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
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(part))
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
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(part))
                .andExpect(status().isCreated());

        ArgumentCaptor<String> mimeType = ArgumentCaptor.forClass(String.class);
        verify(storage).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), mimeType.capture(), anyLong(), eq(CALLER));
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
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(oneShot))
                .andExpect(status().isCreated());

        ArgumentCaptor<String> signature = ArgumentCaptor.forClass(String.class);
        verify(storage).uploadAndRegisterAttachment(anyString(), signature.capture(), any(InputStream.class),
                anyString(), anyString(), anyLong(), eq(CALLER));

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
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(
                        new CountingMultipartFile("file", "read.bin", "image/png", filler(1024))))
                .andExpect(status().isCreated());

        verify(storage).uploadAndRegisterAttachment(anyString(), anyString(), storedStream.capture(),
                anyString(), anyString(), anyLong(), eq(CALLER));

        assertThrows(IOException.class, () -> readAll(storedStream.getValue()),
                "the controller closed the stream it handed over: a service must read it INSIDE the call");
    }

    @Test
    void theDisagreementBetweenTheClaimedSizeAndTheBufferedBytesIsRefusedBeforeTheFileReachesStorage(
            @TempDir Path tempDir) throws Exception {
        // RE-POINTED BY NAME from the defect pin "theSizeHandedToTheStorageLayerIsTheContainersClaimAboutThePart
        // NotACountOfTheBufferedBytes". That test pinned a disagreement that nothing refused and said out loud
        // that a later fix would re-point it. The disagreement refusal was ruled on 2026-10-25 and is now written,
        // so the pin moves. The claim here is wildly bigger than the body - 123456 claimed against 64 bytes
        // carried - and the configured cap is 1MB, so the early gate lets the request through and it is the
        // comparison that refuses it: 400, and the storage layer is never reached, so nothing is written anywhere.
        final String mismatchDetail = "The size the request declared does not match the bytes received.";
        byte[] content = filler(64);
        MockMultipartFile part = new MockMultipartFile("file", "small.bin", "image/png", content) {
            @Override
            public long getSize() {
                return 123456L; // a claim that disagrees with the 64 bytes this part actually carries
            }
        };

        mvcWith(tempDir, "1MB")
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(part))
                .andDo((MvcResult r) -> printRefusal("400 disagreement, wide gap", r))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value(mismatchDetail))
                .andExpect(jsonPath("$.title").value(REFUSAL_TITLE))
                .andExpect(jsonPath("$.instance").value(UPLOAD_URI));

        verify(storage, never()).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong(), eq(CALLER));
        assertNoBufferedUploadLeftBehind(tempDir);
    }

    @Test
    void theSizeHandedToTheStorageLayerIsTheCountedBytesAndNotTheContainersClaim(@TempDir Path tempDir) throws Exception {
        // RE-POINTED BY NAME together with the disagreement test above it. An accepted upload can no longer carry a
        // claim and a count that differ, because a difference is refused first - so what this pins is the SOURCE of
        // the number the service and the attachment row receive: the bytes counted in the read loop, 1000 of them.
        final int carried = 1000;
        CountingMultipartFile part = new CountingMultipartFile("file", "sized.bin", "image/png", filler(carried));

        mvcWith(tempDir, "1MB")
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(part))
                .andExpect(status().isCreated());

        ArgumentCaptor<Long> sizeSent = ArgumentCaptor.forClass(Long.class);
        verify(storage).uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), sizeSent.capture(), eq(CALLER));
        assertEquals(Long.valueOf(carried), sizeSent.getValue(),
                "the size on the call is the count made here, not the container's claim");
    }

    /**
     * P5.1 ASK 10 COMMIT 4 (2026-11-02, docs/P5.1-PLAN.md section 24 item 2 - the decision the plan says NO ruling
     * settles, so it is decided here and named): A CALLER THE CREDENTIALS NAME NOBODY IS REFUSED BEFORE A FILE ROW IS
     * WRITTEN, and `/attachments/upload` answers a status it has never answered. The answers this address has always had
     * are 201, 400, 413, 415 and 500; 401 is NEW to it, and it arrives because a row whose `owner_id` is NOT NULL
     * (ruling A1, "At the end an attachment is having a single owner, so no null") cannot be written for a caller nobody
     * can name. THE SENTENCE IS `CallerLogin.requireName`'S OWN, spelled by its subject and action - "file" and
     * "upload" - and not written here, so it reads like every other name refusal of this application.
     *
     * WHAT THIS ROW CAN PIN AND WHAT IT CANNOT, said in the same words commit 3 used for the same hazard: the storage
     * service is MOCKED in this harness, so the stub DELEGATES TO THE REAL `CallerLogin.requireName` - the technique
     * `NoteControllerTest` uses for its own 401 rows - which pins the sentence, the exception, the advice's 401 shape and
     * the fact that the controller hands a null login DOWN rather than inventing a name. What it cannot pin is the
     * service's decision to ASK for a name in the first place: that is pinned in `AttachmentManagerServiceTest`, because
     * a refusal pinned only where a mock answers it is a rule that lives in the mock.
     *
     * THE ORDER IT SITS IN, pinned by the rows above rather than by this one: a declared type (415), the size (413) and
     * a claim that disagrees with the count (400) are refused by the controller BEFORE the storage call is made, so a
     * nameless caller whose file is too big is refused for being too big first.
     */
    @Test
    void anUploadForACallerTheCredentialsDoNotNameIsRefused401InThisApplicationsOneErrorShape(@TempDir Path tempDir)
            throws Exception {
        when(storage.uploadAndRegisterAttachment(anyString(), anyString(), any(InputStream.class),
                anyString(), anyString(), anyLong(), isNull()))
                .thenAnswer(invocation -> CallerLogin.requireName(invocation.getArgument(6), "file", "upload"));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).principal(noNameAtAll())
                        .file(new MockMultipartFile("file", "nameless.png", "image/png", filler(64))))
                .andDo((MvcResult r) -> printProblem("upload-nameless-caller", r))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").value("Unauthorized"))
                .andExpect(jsonPath("$.instance").value(UPLOAD_URI))
                .andExpect(jsonPath("$.detail").value(
                        "A file upload records who made it: the credentials this request arrived with name no user."));

        // THE HAND-OFF, pinned as it actually happened: the controller read no name out of these credentials and passed
        // what it read - nothing - rather than writing one itself.
        verify(storage).uploadAndRegisterAttachment(eq(TEST_BUCKET), anyString(), any(InputStream.class),
                eq("nameless.png"), eq("image/png"), eq(64L), isNull());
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
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(part))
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
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(part))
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
                anyString(), anyString(), anyLong(), eq(CALLER))).thenThrow(new IllegalStateException("boom"));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(multipart(UPLOAD_URI).principal(caller(CALLER)).file(new MockMultipartFile("file", "broken.png", "image/png",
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
    // THE DOWNLOAD PATH - P5.9 COMMIT C6, the THIRD lying 404 the user named (logs/p5_f627 item 3)
    // ---------------------------------------------------------------------------------------------

    /**
     * THE SENTENCE THIS PATH HAS ALWAYS WRITTEN, KEPT VERBATIM. It is not this writing's wording and it is not a
     * ruling: it is the string {@code downloadAttachment} has put in its own body since before P5 existed (read off
     * NoteAttachmentController at 9fc4b12, the {@code catch (Exception e)} answering 404 with the String body). C6
     * moves its SHAPE only - from a hand-written String body to {@code detail} in the one ProblemDetail every other
     * refusal of this rung now rides - exactly as C2 folded every other hand-written sentence.
     */
    private static final String DOWNLOAD_ABSENT_DETAIL = "File not found or has been deleted.";

    /**
     * THE ONE NEW CLIENT SENTENCE IN THIS RUNG, AND IT IS THIS WRITING'S WORDING CHOICE, NOT A RULING. No ruling
     * covers a download failure the way rulings covered the two upload refusals (S1 / T1) and the four hand-written
     * sentences C2 folded. It mirrors the sentence this same file already answers its upload 500 with - "Upload
     * failed: " plus the exception's own message, kept unchanged by C2 - so a storage failure says what failed and
     * why, in the client's body. ONE WORD FROM THE USER REPLACES IT and the two pins below move with it.
     */
    private static final String DOWNLOAD_FAILURE_PREFIX = "Download failed: ";

    /** The three sha256-shaped keys the download pins use. They are harness keys: no request leaves the test JVM. */
    private static final String DOWNLOAD_ABSENT_SHA =
            "0000000000000000000000000000000000000000000000000000000000000001";
    private static final String DOWNLOAD_STORAGE_FAIL_SHA =
            "0000000000000000000000000000000000000000000000000000000000000002";
    private static final String DOWNLOAD_SECOND_LOOKUP_SHA =
            "0000000000000000000000000000000000000000000000000000000000000003";
    /** Ask 25's key, same shape as the three above: a harness key, no request leaves the test JVM. */
    private static final String DOWNLOAD_NON_ASCII_NAME_SHA =
            "0000000000000000000000000000000000000000000000000000000000000004";

    /**
     * C6 TEST 1 OF TWO - AN ABSENT ROW IS AN ABSENCE, SAID AS 404 AND THROWN RATHER THAN WRITTEN.
     *
     * WRITTEN BEFORE THE MAIN CODE OF ITS OWN COMMIT and measured RED first, the same discipline C4 and C5 followed.
     * BOTH RUNS ARE ON THE RECORD in logs/p5_f709c_c6_red_green_record.txt, and the two runs themselves are saved as
     * logs/p5_f709a_gate6_c6_red.txt (exit 1) and logs/p5_f709b_gate6_c6_green.txt (exit 0).
     *
     *   RED   - Tests run 67, Failures 2, Errors 0: this test on "Content type [text/plain;charset=ISO-8859-1] is not
     *           compatible with [application/problem+json]" and its twin below on "Status expected:<500> but was:<404>".
     *           What the OLD code printed for BOTH downloads, byte for byte identical: 404 /
     *           text/plain;charset=ISO-8859-1 / 35 B / "File not found or has been deleted." - the lying 404 MEASURED
     *           rather than argued, and the same 35 B the rung's capture pair records for the anonymous download probe.
     *   GREEN - this path answers 404 / application/problem+json / 181 B / {"detail":"File not found or has been
     *           deleted.","instance":"/attachments/download/...","status":404,"title":"Not Found"} - the byte count is
     *           PRINTED by this test off the response object before any assertion, so the number here is the run's own
     *           and not arithmetic (G40), and nothing had to be re-pointed.
     *
     * WHAT THE OLD CODE ANSWERS HERE, read off the file at 9fc4b12 rather than argued: the lookup finds nothing, the
     * {@code orElseThrow} raises {@code IllegalStateException("Attachment not found or deleted")}, the blanket
     * {@code catch (Exception e)} swallows it and writes 404 with a text/plain String body. The STATUS happens to be
     * right for this case - which is exactly what makes the path dangerous: the same catch answers a storage failure
     * with the same 404 and the same sentence, and the test below cannot tell the two apart.
     */
    @Test
    void downloadOfAnAbsentRowAnswers404AsTheOneProblemDetailWithItsOwnSentenceVerbatim(@TempDir Path tempDir)
            throws Exception {
        // ASK 10 commit 2 re-pointed the two stubs this row carries: the lookup that answers an absence is the CALLER'S
        // own row, and the question "is it anybody's" is answered with a NO here. The 404, the sentence, the media type
        // and the byte count this row pins are unchanged - ruling A5 keeps "404 when it is not there", and this is that
        // half, pinned as the same body it was measured in.
        when(noteAttachments.findOwnedBySignature(DOWNLOAD_ABSENT_SHA, CALLER)).thenReturn(Optional.empty());
        when(noteAttachments.findRowOfAnyAccount(DOWNLOAD_ABSENT_SHA)).thenReturn(Optional.empty());

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(get("/attachments/download/" + DOWNLOAD_ABSENT_SHA).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("download-absent-row", r))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.title").value("Not Found"))
                .andExpect(jsonPath("$.instance").value("/attachments/download/" + DOWNLOAD_ABSENT_SHA))
                .andExpect(jsonPath("$.detail").value(DOWNLOAD_ABSENT_DETAIL))
                .andExpect(jsonPath("$.type").doesNotExist())
                .andExpect(content().string("{\"detail\":\"" + DOWNLOAD_ABSENT_DETAIL + "\",\"instance\":\"/attachments"
                        + "/download/" + DOWNLOAD_ABSENT_SHA + "\",\"status\":404,\"title\":\"Not Found\"}"));

        // An absence is decided before the storage is asked for anything - the shape of the answer is not what this
        // line pins, the ABSENCE of the call is.
        verify(storage, never()).downloadAttachment(anyString(), anyString(), anyString());
    }

    /**
     * ASK 10 COMMIT 2, RULING A5 IN THE OWNER'S WORD "a" - A FILE THAT EXISTS AND IS NOT YOURS IS REFUSED, AND IT IS
     * REFUSED WITH THIS APPLICATION'S OWN REFUSAL SHAPE AND NOT WITH A STREAM.
     *
     * THE BEFORE READING THIS ROW REPLACES, read live on the owner's tab and kept in
     * {@code C:/msys64/tmp/p6_r209_out.txt}: as `notenodeallowed`, `GET /attachments/download/1c77eaa7-…` answered 200,
     * 495,055 bytes, `image/png`, magic bytes `89 50 4E 47`, and `download/6e0fc815-…` answered 200 with 68 bytes of a
     * file no note links - a file of `notenodedemo`'s, streamed to an account that owns 0 links and 0 files
     * (`p6_r208_att_buckets_out.txt`). What the mocked harness can pin is not the byte count and not MinIO: it is that
     * the refusal is raised BEFORE the storage is asked for a stream, in the status and the body this application
     * already uses for "this row is not yours", with the action named and the stored owner not named.
     *
     * WHY 403 AND NOT 404 HERE, since the row above answers 404 for an absence: ruling A5 spells both, and the pair is
     * the ruling's accepted cost - a stranger learns that a hash is stored somewhere, and learns nothing else. The
     * same split is measured on the note paths in {@code C:/msys64/tmp/p6_r203_out.txt} and is carried as open ask B2
     * of docs/P5.1-PLAN.md section 23; the sentence this row pins names the action and not the owner, which is
     * `OwnershipGuard`'s own rule.
     */
    @Test
    void aFileAnotherAccountOwnsIsRefused403AndNoByteOfItIsStreamed(@TempDir Path tempDir) throws Exception {
        String foreign = "0000000000000000000000000000000000000000000000000000000000000005";
        when(noteAttachments.findOwnedBySignature(foreign, CALLER)).thenReturn(Optional.empty());
        when(noteAttachments.findRowOfAnyAccount(foreign))
                .thenReturn(Optional.of(rowOfTheFile(foreign, OWNER_OF_THE_FILE, "somebody-elses.png", 495055L, false)));

        MvcResult refused = mvcWith(tempDir, CAP_CONFIGURED)
                .perform(get("/attachments/download/" + foreign).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("download-foreign-file", r))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.title").value("Forbidden"))
                .andExpect(jsonPath("$.instance").value("/attachments/download/" + foreign))
                .andExpect(jsonPath("$.detail").value(
                        "This file belongs to another account: the download was refused."))
                .andReturn();

        // The refusal names what was refused and never who owns it: `OwnershipGuard`'s stated rule, pinned on the body a
        // caller actually sees. The fixture's owner string is the only place this file writes it.
        assertTrue(!refused.getResponse().getContentAsString().contains(OWNER_OF_THE_FILE),
                "the refusal leaked the stored owner: " + refused.getResponse().getContentAsString());

        verify(storage, never()).downloadAttachment(anyString(), anyString(), anyString());
    }

    /**
     * ASK 10 COMMIT 2, RULING A5's "404 kept for a marked one": the caller's OWN marked row is still answered with this
     * path's own sentence, and it is answered AHEAD of the foreign question - the case a caller owns is never answered
     * as somebody else's file.
     *
     * THE HALF THIS FILE CANNOT MEASURE, said rather than implied: NO file row of this database is marked deleted -
     * `C:/msys64/tmp/p6_r209_out.txt` reads 10 rows, 10 active, 0 marked, and section 22 names the consequence ("the
     * marked-404 half is unreadable unless you create one"). So this pin is a mocked one, and the live half of it waits
     * on a file row this phase uploads itself, which is owed after the apply and the restart.
     */
    @Test
    void theCallersOwnMarkedRowIsAnswered404WithThisPathsOwnSentence(@TempDir Path tempDir) throws Exception {
        String marked = "0000000000000000000000000000000000000000000000000000000000000006";
        when(noteAttachments.findOwnedBySignature(marked, CALLER))
                .thenReturn(Optional.of(rowOfTheFile(marked, CALLER, "marked-by-me.png", 7L, true)));

        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(get("/attachments/download/" + marked).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("download-own-marked-row", r))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value(DOWNLOAD_ABSENT_DETAIL));

        // The any-account read is never asked once the caller's own row is in hand: a case the caller owns is not
        // answered by asking who else has it.
        verify(noteAttachments, never()).findRowOfAnyAccount(anyString());
        verify(storage, never()).downloadAttachment(anyString(), anyString(), anyString());
    }

    /**
     * ASK 10 COMMIT 2, the fail-closed half ruling A5 shares with every note read of this application: credentials that
     * name nobody are answered as an ABSENCE, and are never answered with a row somebody else owns. THE HARNESS CAN ASK
     * THIS and does: `CallerLogin.loginOf` reads no claim off a `TestingAuthenticationToken`, so the scoped read is
     * asked with a null caller - which matches no row in the SQL - and the answer below is the 404 the absence gets.
     */
    @Test
    void credentialsThatNameNoLoginAreAskedForNoonesFileAndAnsweredTheAbsence(@TempDir Path tempDir)
            throws Exception {
        mvcWith(tempDir, CAP_CONFIGURED)
                .perform(get("/attachments/download/" + DOWNLOAD_ABSENT_SHA).principal(noNameAtAll()))
                .andDo((MvcResult r) -> printProblem("download-nameless-caller", r))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value(DOWNLOAD_ABSENT_DETAIL));

        verify(noteAttachments).findOwnedBySignature(DOWNLOAD_ABSENT_SHA, null);
        verify(storage, never()).downloadAttachment(anyString(), anyString(), anyString());
    }

    /**
     * C6 TEST 2 OF TWO - A FAILURE IS NOT AN ABSENCE, AND IT IS NO LONGER ANSWERED AS ONE. TWO failure paths are
     * pinned in one test, because the blanket catch collapsed BOTH into the same lying 404.
     *
     * (a) THE STORAGE CALL ITSELF - the mock refuses to hand the stream over.
     *
     * (b) THE SECOND LOOKUP, THE ONE THIS WRITING DID NOT TOUCH AND NAMES INSTEAD: {@code
     * AttachmentManagerService.downloadAttachment} (:80-86 at 9fc4b12) repeats the SAME row lookup the controller
     * just did and raises {@code IllegalStateException("Attachment not found or has been deleted")}. That duplicate
     * lookup is a named leftover of this rung, left alone. The nuance, written plainly instead of coded around: after
     * C6 a row that the DB HAS but that the service's own second read refuses reaches the client as 500, not 404 -
     * because by the time the controller is told, the only thing it can honestly say is "the server could not carry
     * this out". A row the DB does not have never gets here: test 1 stops it at the controller's own lookup.
     *
     * WHY 500 AND NOT 404 is the same choice C4 made for the note delete and C5 for the folder delete (named in
     * StorageFailureException's own header): nothing about the REQUEST was wrong, the server could not do it.
     *
     * GREEN MEASURES BOTH HALVES: 500 / application/problem+json / 215 B each, detail "Download failed: the storage
     * would not hand the file over" and "Download failed: Attachment not found or has been deleted", printed by this
     * test before any assertion (logs/p5_f709b_gate6_c6_green.txt). Before the main code of this commit existed both
     * answered 404 / text/plain;charset=ISO-8859-1 / 35 B - the RED take is logs/p5_f709a_gate6_c6_red.txt.
     *
     * ASK 10 COMMIT 2 (2026-11-02) moved WHICH row that duplicate looks for, and this row is what pins it: the
     * duplicate now asks for the CALLER's row, for the fact ruling A2 makes possible - one hash can now match one row
     * per account, so an unscoped second lookup could refuse a caller whose own row was active on the strength of
     * another account's marked row of the same bytes. The two 500 answers, the two detail sentences and the fact that
     * both calls REACH the storage are unchanged.
     */
    @Test
    void aDownloadTheServerCannotCarryOutAnswers500AndNot404OnBothFailurePaths(@TempDir Path tempDir) throws Exception {
        // Both fixtures now name their owner: the constructor that could not name one is gone (ruling A1, "so no
        // null"), and this row is about a caller's OWN row failing below the controller - the foreign case is the row
        // above it.
        NoteAttachment rowTheDatabaseHas = rowOfTheFile(DOWNLOAD_STORAGE_FAIL_SHA, CALLER, "photo.png", 12L, false);
        NoteAttachment rowTheServiceRefuses = rowOfTheFile(DOWNLOAD_SECOND_LOOKUP_SHA, CALLER, "photo.png", 12L, false);
        when(noteAttachments.findOwnedBySignature(DOWNLOAD_STORAGE_FAIL_SHA, CALLER))
                .thenReturn(Optional.of(rowTheDatabaseHas));
        when(noteAttachments.findOwnedBySignature(DOWNLOAD_SECOND_LOOKUP_SHA, CALLER))
                .thenReturn(Optional.of(rowTheServiceRefuses));
        when(storage.downloadAttachment(TEST_BUCKET, DOWNLOAD_STORAGE_FAIL_SHA, CALLER))
                .thenThrow(new IOException("the storage would not hand the file over"));
        when(storage.downloadAttachment(TEST_BUCKET, DOWNLOAD_SECOND_LOOKUP_SHA, CALLER))
                .thenThrow(new IllegalStateException("Attachment not found or has been deleted"));

        MockMvc mvc = mvcWith(tempDir, CAP_CONFIGURED);

        mvc.perform(get("/attachments/download/" + DOWNLOAD_STORAGE_FAIL_SHA).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("download-storage-failure", r))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.detail")
                        .value(DOWNLOAD_FAILURE_PREFIX + "the storage would not hand the file over"))
                .andExpect(jsonPath("$.instance").value("/attachments/download/" + DOWNLOAD_STORAGE_FAIL_SHA))
                .andExpect(jsonPath("$.type").doesNotExist());

        mvc.perform(get("/attachments/download/" + DOWNLOAD_SECOND_LOOKUP_SHA).principal(caller(CALLER)))
                .andDo((MvcResult r) -> printProblem("download-service-second-lookup", r))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.detail")
                        .value(DOWNLOAD_FAILURE_PREFIX + "Attachment not found or has been deleted"))
                .andExpect(jsonPath("$.instance").value("/attachments/download/" + DOWNLOAD_SECOND_LOOKUP_SHA))
                .andExpect(jsonPath("$.type").doesNotExist());

        // Both calls DID reach the storage layer - which is what separates this test from test 1, where the answer is
        // an absence and the storage is never asked. The THIRD argument is what this commit added: the storage call is
        // made for a named account now.
        verify(storage).downloadAttachment(TEST_BUCKET, DOWNLOAD_STORAGE_FAIL_SHA, CALLER);
        verify(storage).downloadAttachment(TEST_BUCKET, DOWNLOAD_SECOND_LOOKUP_SHA, CALLER);
    }

    /**
     * ASK 25 (2026-10-28, your word "fix it and restart"): the NAME a download carries, pinned.
     *
     * THE FAILURE, read off the log rather than described. Tomcat writes response headers in ISO-8859-1 and this
     * database holds a file name ISO-8859-1 cannot write ({@code Capture d<00e9>cran 2023-08-29 193755.png} - the
     * accented letter is what the log prints as two broken characters). Tomcat logged {@code The HTTP response header
     * [Content-Disposition] with value [attachment; filename=...] has been removed from the response because it is
     * invalid} over a {@code java.nio.charset.UnmappableCharacterException} and sent the file WITH NO NAME. 52 of
     * those lines are in {@code logs/backend.log}, and they are the whole of open item 25.
     *
     * THE PIN: one header, the name spelled TWICE the way RFC 5987 / RFC 6266 say - an ASCII-only fallback in
     * {@code filename="..."} and the real name percent-encoded from its UTF-8 bytes in {@code filename*=UTF-8''...}
     * - and the header text itself pure ASCII, which is what makes the removal above impossible now.
     */
    @Test
    void aDownloadOfAFileWhoseNameIsNotAsciiCarriesTheNameInBothSpellingsOfOneHeader(@TempDir Path tempDir)
            throws Exception {
        String storedName = "Capture d\u00e9cran 2023-08-29 193755.png";
        NoteAttachment row = rowOfTheFile(DOWNLOAD_NON_ASCII_NAME_SHA, CALLER, storedName, 4L, false);
        when(noteAttachments.findOwnedBySignature(DOWNLOAD_NON_ASCII_NAME_SHA, CALLER)).thenReturn(Optional.of(row));
        when(storage.downloadAttachment(TEST_BUCKET, DOWNLOAD_NON_ASCII_NAME_SHA, CALLER))
                .thenReturn(new ByteArrayInputStream(new byte[] {1, 2, 3, 4}));

        MockMvc mvc = mvcWith(tempDir, CAP_CONFIGURED);

        MvcResult result = mvc.perform(get("/attachments/download/" + DOWNLOAD_NON_ASCII_NAME_SHA)
                .principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"Capture d_cran 2023-08-29 193755.png\"; "
                                + "filename*=UTF-8''Capture%20d%C3%A9cran%202023-08-29%20193755.png"))
                .andReturn();

        // printed before anything else reads it (the discipline every rung of this file follows): the header the
        // response actually carries, and the bytes that came with it
        System.out.println("MEASURED_DOWNLOAD_NAME header=" + result.getResponse().getHeader(
                HttpHeaders.CONTENT_DISPOSITION) + " | bytes=" + result.getResponse().getContentAsByteArray().length);
        assertArrayEquals(new byte[] {1, 2, 3, 4}, result.getResponse().getContentAsByteArray());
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

    /**
     * P5.9 commit C6 - the same PRINT-BEFORE-ASSERTION discipline as {@code printRefusal} above, with a label that
     * does not call a download an upload. Status, content type, the raw byte count the response actually holds, body.
     * Every number the C6 record quotes is printed here off the response object, not typed afterwards.
     */
    private static void printProblem(String label, MvcResult r) throws Exception {
        System.out.println("MEASURED_ERROR_SHAPE " + label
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
        // P5.9 COMMIT C6: the sentence the download path has always written, checked against the string read off
        // NoteAttachmentController at 9fc4b12 (the hand-written 404 body C6 folds into detail). It is KEPT VERBATIM - a
        // silent edit of it, here or in the controller, breaks this class instead of passing quietly. The prefix beside
        // it is NOT a ruled sentence: it is this writing's wording for a storage failure, named as that in its own
        // comment above and in the C6 message, and one word from the user replaces it.
        if (!DOWNLOAD_ABSENT_DETAIL.equals("File not found or has been deleted.")
                || !DOWNLOAD_FAILURE_PREFIX.equals("Download failed: ")) {
            throw new IllegalStateException("the download detail no longer matches the sentence read off "
                    + "NoteAttachmentController.downloadAttachment at 9fc4b12 / the named wording choice of commit C6");
        }
    }
}
