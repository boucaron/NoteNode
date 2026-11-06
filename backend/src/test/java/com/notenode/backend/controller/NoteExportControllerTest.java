package com.notenode.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.notenode.backend.model.NoteNode;
import com.notenode.backend.service.NoteExportService;
import com.notenode.backend.web.ApiProblemAdvice;

/*
 * P8 ROW `R8.2` HALF 2 (2026-11-06): the HTTP half of `GET /notenodes/{nodeId}/export`, asked only the questions the
 * HTTP half can answer - which answer, in which shape, in WHICH ORDER, and what the answer carries beside the bytes.
 * The harness is the one its neighbours use: `standaloneSetup` over the REAL controller with the service mocked in
 * through `ReflectionTestUtils.setField`, and `ApiProblemAdvice` installed through `setControllerAdvice` because
 * standaloneSetup does not pick a @RestControllerAdvice up on its own (measured at P5.9 commit C1,
 * logs/p5_f649_gate6_c1_red.txt). No Spring context, no database, no storage client, no live stack - the shipped
 * backend is NOT restarted by this row, so no reading of this address on a running server exists yet and none is
 * claimed here.
 *
 * WHAT THE MOCKED SERVICE CANNOT PROVE. It answers whatever this file tells it to answer, so the walk, the naming and
 * the page loop are pinned in `NoteExportServiceTest` and not here. What is pinned here is that this class hands the
 * caller's name over unchanged, refuses in this application's one error shape BEFORE it reaches an output stream,
 * answers a successful export with the headers a browser needs and no `Content-Length` it cannot honestly claim, and
 * does not re-describe a broken stream as a refusal.
 */
class NoteExportControllerTest {

    private static final String CALLER = "notenodeallowed";
    private static final UUID ROOT_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final String NOT_AN_IDENTIFIER = "not-a-uuid";

    private final NoteExportService service = mock(NoteExportService.class);

    // ---- the harness, and the shapes the mocked service answers ----

    private MockMvc mvcWith(NoteExportService wired) {
        NoteExportController controller = new NoteExportController();
        ReflectionTestUtils.setField(controller, "noteExportService", wired);

        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiProblemAdvice())
                .build();
    }

    /** The same bearer principal `NoteControllerTest` and `NoteVersionRestoreControllerTest` build. */
    private static JwtAuthenticationToken caller(String preferredUsername) {
        Map<String, Object> tokenClaims = new LinkedHashMap<>();
        tokenClaims.put("sub", "11111111-1111-1111-1111-111111111111");
        if (preferredUsername != null) {
            tokenClaims.put("preferred_username", preferredUsername);
        }
        return new JwtAuthenticationToken(new Jwt("signed-value-not-parsed-here",
                Instant.parse("2026-11-06T10:00:00Z"), Instant.parse("2026-11-06T11:00:00Z"),
                Map.of("alg", "RS256", "typ", "JWT"), tokenClaims), List.of());
    }

    /** Credentials that authenticate somebody and name nobody - what `CallerLogin.loginOf` answers null for. */
    private static TestingAuthenticationToken noNameAtAll() {
        return new TestingAuthenticationToken("no-claims-principal", "credentials-not-used", List.of());
    }

    private static NoteExportService.ExportPlan planNamed(String folderName) {
        NoteNode folder = new NoteNode();
        folder.setId(ROOT_ID);
        folder.setName(folderName);
        folder.setActive(true);

        NoteExportService.ExportFolder root = new NoteExportService.ExportFolder(folder, folderName);
        return new NoteExportService.ExportPlan(root, List.of(root));
    }

    /** A service that plans one folder and writes one note of it into whatever stream it is handed - under the path
     *  the plan carries, so an entry name and a header can never disagree inside a test. */
    private void serviceExporting(String folderName) throws IOException {
        when(service.planFolderSubtree(any(), nullable(String.class))).thenReturn(planNamed(folderName));
        when(service.writeZip(any(NoteExportService.ExportPlan.class), nullable(String.class), any(OutputStream.class)))
                .thenAnswer(call -> {
                    String root = ((NoteExportService.ExportPlan) call.getArgument(0)).root().entryPath();
                    ZipOutputStream zip = new ZipOutputStream(call.getArgument(2), StandardCharsets.UTF_8);
                    zip.putNextEntry(new ZipEntry(root + "/"));
                    zip.closeEntry();
                    zip.putNextEntry(new ZipEntry(root + "/One note.md"));
                    zip.write("the body".getBytes(StandardCharsets.UTF_8));
                    zip.closeEntry();
                    // HALF 3: the manifest entry every real export writes, carried here so the fake answers the shape
                    // the service actually answers - a header and a body that agree inside a test.
                    zip.putNextEntry(new ZipEntry(root + "/notenode-export-manifest.txt"));
                    zip.write("notenode folder export - MANIFEST\n".getBytes(StandardCharsets.UTF_8));
                    zip.closeEntry();
                    zip.close();
                    // The five fields of the record half 3 moved: folders, notes, entries written, bytes planned, and
                    // the references this export could not write. This fake writes no attachment, so three are zero.
                    return new NoteExportService.ExportCounts(1, 1, 0, 0L, 0);
                });
    }

    /** Read the answer back the way an unzipper reads it: name, then bytes, in the order they were written. */
    private static Map<String, String> entriesOf(byte[] zipBytes) throws IOException {
        Map<String, String> entries = new LinkedHashMap<>();

        try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(zipBytes), StandardCharsets.UTF_8)) {
            ZipEntry entry;
            while ((entry = in.getNextEntry()) != null) {
                ByteArrayOutputStream body = new ByteArrayOutputStream();
                in.transferTo(body);
                entries.put(entry.getName(), body.toString(StandardCharsets.UTF_8));
            }
        }

        return entries;
    }

    // ---- 200: the answer a download needs ----

    @Test
    void anExportAnswersTwentyZeroWithTheZipInTheBodyAndTheZipTypeNamed() throws Exception {
        serviceExporting("ROOT");

        MockHttpServletResponse response = mvcWith(service)
                .perform(get("/notenodes/" + ROOT_ID + "/export").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "application/zip"))
                .andReturn().getResponse();

        assertEquals(Map.of("ROOT/", "", "ROOT/One note.md", "the body",
                "ROOT/notenode-export-manifest.txt", "notenode folder export - MANIFEST\n"),
                entriesOf(response.getContentAsByteArray()));
        assertEquals(List.of("ROOT/", "ROOT/One note.md", "ROOT/notenode-export-manifest.txt"),
                new ArrayList<>(entriesOf(response.getContentAsByteArray()).keySet()),
                "in the order the service writes them: the hierarchy, the notes, then the manifest");
    }

    @Test
    void theZipIsNamedAfterTheFolderItExportsInTheShapeAnAttachmentDownloadAlreadyUses() throws Exception {
        serviceExporting("ROOT");

        mvcWith(service).perform(get("/notenodes/" + ROOT_ID + "/export").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"ROOT.zip\"; filename*=UTF-8''ROOT.zip"));
    }

    @Test
    void aFolderNameWithSpacesBracketsAndNonAsciiArrivesAsAnAsciiNameAndTheRealNameBesideIt() throws Exception {
        // Built with an escape rather than a literal so this file stays ASCII-only (house rule: ASCII only).
        String folderName = "My Root (" + (char) 0xE9 + "2026)";
        serviceExporting(folderName);

        MockHttpServletResponse response = mvcWith(service)
                .perform(get("/notenodes/" + ROOT_ID + "/export").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andReturn().getResponse();

        String disposition = response.getHeader(HttpHeaders.CONTENT_DISPOSITION);
        assertTrue(disposition.startsWith("attachment; filename=\"My Root (_2026).zip\""),
                "the ASCII half, the same fallback `NoteAttachmentController` writes: " + disposition);
        assertTrue(disposition.contains("filename*=UTF-8''My%20Root%20%28%C3%A92026%29.zip"),
                "the name that actually arrived, percent-encoded the way ask 25 ruled it: " + disposition);
        assertTrue(entriesOf(response.getContentAsByteArray()).keySet().contains(folderName + "/One note.md"),
                "and inside the zip the folder keeps its own name too");
    }

    @Test
    void aStreamedExportClaimsNoContentLengthBecauseTheCompressedSizeIsNotKnownYet() throws Exception {
        serviceExporting("ROOT");

        MockHttpServletResponse response = mvcWith(service)
                .perform(get("/notenodes/" + ROOT_ID + "/export").principal(caller(CALLER)))
                .andExpect(status().isOk())
                .andReturn().getResponse();

        assertNull(response.getHeader(HttpHeaders.CONTENT_LENGTH),
                "no Content-Length is claimed: the same shape the attachment download has always had");
        assertTrue(response.getContentAsByteArray().length > 0, "and the bytes arrived anyway");
    }

    // ---- the refusals, every one of them BEFORE a byte ----

    @Test
    void aFolderThisCallerCannotReachIsAnsweredFourZeroFourInTheOneErrorShapeAndNothingIsStreamed()
            throws Exception {
        when(service.planFolderSubtree(any(), nullable(String.class))).thenReturn(null);

        MockHttpServletResponse response = mvcWith(service)
                .perform(get("/notenodes/" + ROOT_ID + "/export").principal(caller(CALLER)))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.detail").value("Node with ID " + ROOT_ID + " not found."))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + ROOT_ID + "/export"))
                .andExpect(jsonPath("$.status").value(404))
                .andReturn().getResponse();

        assertNull(response.getHeader(HttpHeaders.CONTENT_DISPOSITION),
                "no download header on a refusal: there is no file being offered");
        assertTrue(response.getContentAsByteArray().length > 0, "the body is the ProblemDetail and nothing else");
        verify(service, never()).writeZip(any(), nullable(String.class), any(OutputStream.class));
    }

    @Test
    void aPathThatIsNotAnIdentifierIsRefusedBeforeTheTreeIsReadAtAll() throws Exception {
        MockHttpServletResponse response = mvcWith(service)
                .perform(get("/notenodes/" + NOT_AN_IDENTIFIER + "/export").principal(caller(CALLER)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Invalid UUID format: " + NOT_AN_IDENTIFIER))
                .andExpect(jsonPath("$.instance").value("/notenodes/" + NOT_AN_IDENTIFIER + "/export"))
                .andReturn().getResponse();

        assertNull(response.getHeader(HttpHeaders.CONTENT_DISPOSITION));
        assertTrue(response.getContentAsByteArray().length > 0);
        verify(service, never()).planFolderSubtree(any(), nullable(String.class));
        verify(service, never()).writeZip(any(), nullable(String.class), any(OutputStream.class));
    }

    // ---- who the export is answered for ----

    @Test
    void theCallerIsReadOffThePrincipalOnceAndHandedToBothHalvesOfTheExport() throws Exception {
        serviceExporting("ROOT");

        mvcWith(service).perform(get("/notenodes/" + ROOT_ID + "/export").principal(caller(CALLER)))
                .andExpect(status().isOk());

        ArgumentCaptor<UUID> ids = ArgumentCaptor.forClass(UUID.class);
        ArgumentCaptor<String> planCallers = ArgumentCaptor.forClass(String.class);
        verify(service).planFolderSubtree(ids.capture(), planCallers.capture());
        assertEquals(List.of(ROOT_ID), ids.getAllValues());
        assertEquals(List.of(CALLER), planCallers.getAllValues());

        ArgumentCaptor<String> writeCallers = ArgumentCaptor.forClass(String.class);
        verify(service).writeZip(any(NoteExportService.ExportPlan.class), writeCallers.capture(),
                any(OutputStream.class));
        assertEquals(List.of(CALLER), writeCallers.getAllValues());
    }

    @Test
    void credentialsThatAuthenticateButNameNobodyTravelAsNullAndThisClassRaisesNoFourZeroOneOfItsOwn()
            throws Exception {
        // `SecurityConfig` gates every path of this server except `/login/**`, so this class is not where an
        // unauthenticated caller is refused. Credentials that name nobody reach the reads as null - the owner
        // predicate matches nothing against it - and the honest answer is the 404 about a folder not reached.
        when(service.planFolderSubtree(any(), nullable(String.class))).thenReturn(null);

        mvcWith(service).perform(get("/notenodes/" + ROOT_ID + "/export").principal(noNameAtAll()))
                .andExpect(status().isNotFound());

        ArgumentCaptor<String> callers = ArgumentCaptor.forClass(String.class);
        verify(service).planFolderSubtree(eq(ROOT_ID), callers.capture());
        assertEquals(1, callers.getAllValues().size());
        assertNull(callers.getAllValues().get(0));
    }

    @Test
    void theDownloadNameHelperAnswersFileForANameThatArrivedEmptyOrNullAndInventsNothingElse() {
        // The other half of the header this class writes. `zipFileNameFor` cannot answer empty (its own fallback
        // stands between a folder name and this helper), so without this row the fallback would be a promise no test
        // had ever asked about.
        assertEquals("attachment; filename=\"file\"; filename*=UTF-8''file",
                NoteExportController.contentDispositionFor(null));
        assertEquals("attachment; filename=\"file\"; filename*=UTF-8''file",
                NoteExportController.contentDispositionFor(""));
        assertEquals("attachment; filename=\"a_ b\"; filename*=UTF-8''a%22%20b",
                NoteExportController.contentDispositionFor("a\" b"));
    }

    // ---- once bytes are already out ----

    @Test
    void anExportThatFailsAfterBytesAreWrittenIsNotReDescribedAsARefusal() throws Exception {
        when(service.planFolderSubtree(any(), nullable(String.class))).thenReturn(planNamed("ROOT"));
        when(service.writeZip(any(NoteExportService.ExportPlan.class), nullable(String.class), any(OutputStream.class)))
                .thenThrow(new IOException("the client went away mid-export"));

        Exception raised = assertThrows(Exception.class, () -> mvcWith(service)
                .perform(get("/notenodes/" + ROOT_ID + "/export").principal(caller(CALLER))));

        assertTrue(chainOf(raised).contains("java.io.IOException"),
                "the failure stays the failure it was, unwrapped in a refusal it is not: " + chainOf(raised));
        assertTrue(chainOf(raised).contains("the client went away mid-export"));
        assertFalse(chainOf(raised).contains("org.springframework.web.server.ResponseStatusException"),
                "no 4xx was invented for an answer the caller already holds part of");
    }

    /** Every class and message down a cause chain, so a wrapper cannot hide what was thrown. */
    private static List<String> chainOf(Throwable thrown) {
        List<String> chain = new ArrayList<>();
        for (Throwable at = thrown; at != null; at = at.getCause()) {
            chain.add(at.getClass().getName());
            if (at.getMessage() != null) {
                chain.add(at.getMessage());
            }
            if (at.getCause() == at) {
                break;
            }
        }
        return chain;
    }
}
