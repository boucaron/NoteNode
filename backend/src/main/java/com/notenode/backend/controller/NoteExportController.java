package com.notenode.backend.controller;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.security.core.Authentication;

import jakarta.servlet.http.HttpServletResponse;

import com.notenode.backend.service.CallerLogin;
import com.notenode.backend.service.NoteExportNaming;
import com.notenode.backend.service.NoteExportService;

/**
 * P8 ROW `R8.2` HALF 2 (2026-11-06, `docs/P8-PLAN.md` section 2's `R8.2` row): `GET /notenodes/{nodeId}/export` --
 * one folder's whole subtree, streamed out as one ZIP. The subject is a FOLDER (`notenode`), the same identifier every
 * other address of `NoteNodeController` takes; the file name rules, the hierarchy and the note bodies all live in
 * {@link NoteExportService}, which carries the rulings and does the work. This class is the HTTP half: which answer,
 * in which shape, in which order.
 *
 * THE ANSWERS, in the order they can be reached:
 *  - **200 + `application/zip` + `Content-Disposition`**, and the ZIP itself written straight to the response. There is
 *    deliberately **NO `Content-Length`**: the size of a compressed stream is not known before it is written, and the
 *    download path this address is modelled on (`NoteController`'s and `NoteAttachmentController`'s streamed download,
 *    which answers `InputStreamResource` with no length either) has answered the same way since before `P5`. A browser
 *    therefore shows this download without a total. `scripts/stack.sh` was not run for this row and NO live reading of
 *    this address exists yet: the shipped backend (pid re-read at this stop) serves the classes it loaded before this
 *    file existed, and a restart is the owner's act, not this one.
 *  - **400 `Invalid UUID format: <value>`** for a path that is not an identifier, in the one ProblemDetail every other
 *    address of this server answers refusals in. Refused BEFORE the tree is read and before a byte is written.
 *  - **404 `Node with ID <value> not found.`** for a folder this caller cannot reach -- absent, marked inactive, or
 *    owned by another account. The three are one answer because the caller's own walk answers no row for all three,
 *    and 3.7 Q3 rules that this class is not the place an ownership judgement is made: the sentence here is about a
 *    folder the caller cannot reach, which is exactly what was measured.
 *  - **No 401 of its own.** `config/SecurityConfig` gates every path of this server except `/login/**`, so a request
 *    that reaches this handler is authenticated; credentials that name nobody travel to the reads as a predicate
 *    nothing matches, which is the 404 above -- the same fail-closed shape `GET /notes/parent/{id}` has answered since
 *    P5.1 row 5 commit 3.
 *
 * WHY THE HANDLER IS `void` AND WRITES THE RESPONSE ITSELF, and not a `ResponseEntity` body. The two shapes available
 * for a stream out of Spring are a body object the framework copies (`InputStreamResource`, `Resource`, ...) or a
 * `StreamingResponseBody`. The first needs the bytes to exist before the answer is built -- a whole ZIP in memory or on
 * disk, which is the thing "stream it" ruled out. The second runs on an async thread, and `application.yaml` carries
 * **0** async or request-timeout keys while `src/main/java` carries **0** uses of `StreamingResponseBody`: an export of
 * gigabytes would then be governed by a container timeout nobody in this repository has read or ruled. Writing the
 * response's own output stream on the request thread is what `NoteAttachmentController`'s download effectively does,
 * adds no mechanism, and leaves no timeout unmeasured. It also means the ordering rule of this address is a hard one:
 * every refusal happens before `response.getOutputStream()` is reached, because after that a refusal is bytes.
 *
 * WHAT THIS CLASS DOES NOT DO: no ownership judgement, no filter of its own, no page built from a request (the export
 * pages are the service's), no attachment, no write to either table, no new SQL, no dependency, no temp file. It reads
 * the caller's name the one way (`CallerLogin.loginOf`) and hands it down.
 *
 * HALF 3 (2026-11-06) MOVED ONE SENTENCE OF THE PARAGRAPH ABOVE AND CHANGED NONE OF THE ANSWERS. "no attachment" is the
 * record of half 2: the attachment entries, the manifest and the rewrite of a note's links are built in
 * `NoteExportAttachments` and ORDERED by `NoteExportService`, and this class still touches no attachment, no bucket and
 * no row - it hands the caller's name down as before and now logs the three numbers the export leaves behind (entries
 * written, bytes planned, references it could not write). The name rules behind `Content-Disposition` moved with the
 * naming split into `NoteExportNaming.zipFileNameFor`, which is the same rule under a different owner. THE ANSWER LIST
 * ABOVE - 200 with no `Content-Length`, 400, 404, no 401 of its own, every refusal before the first byte - is unchanged
 * by half 3 and stands exactly as it was written.
 */
@RestController
public class NoteExportController {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteExportController.class);

    /** The media type the ZIP registry spells for `.zip`, named because an octet-stream answer would make a browser
     *  guess at what it just downloaded. */
    static final String ZIP_MEDIA_TYPE = "application/zip";

    /** The 404 this address answers, spelled out because `NoteNodeController`'s delete and restore paths answer a
     *  sentence of the same shape about this same table: "Node with ID <value> not found." */
    private static final String ABSENT_FOLDER_SENTENCE = "Node with ID ";

    @Autowired
    private NoteExportService noteExportService;

    /**
     * The subtree of one folder, streamed. The plan is built first (read, walk, name every folder) so that a bad
     * identifier or an unreachable folder still answers this application's one error shape; only a folder that exists
     * for this caller gets as far as an output stream.
     *
     * @param nodeId        the folder to export, as the string the path carried
     * @param authentication what the filter chain put on the request, or {@code null} in a harness that runs none
     * @param response      the response this method writes the ZIP into, on the request thread
     * @throws IOException  from the client's own connection or the stream. Not swallowed, and not re-described: once
     *         bytes are out, the only honest record left is a log and a truncated file.
     */
    @GetMapping("/notenodes/{nodeId}/export")
    public void exportFolderSubtreeAsZip(@PathVariable String nodeId, Authentication authentication,
            HttpServletResponse response) throws IOException {

        final UUID folderUUID;
        try {
            folderUUID = UUID.fromString(nodeId);
        } catch (IllegalArgumentException notAnIdentifier) {
            LOGGER.error("Invalid UUID format: {}", nodeId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid UUID format: " + nodeId,
                    notAnIdentifier);
        }

        String caller = CallerLogin.loginOf(authentication);
        NoteExportService.ExportPlan plan = noteExportService.planFolderSubtree(folderUUID, caller);

        if (plan == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, ABSENT_FOLDER_SENTENCE + nodeId + " not found.");
        }

        String zipFileName = NoteExportNaming.zipFileNameFor(plan.root().node().getName());

        response.setStatus(HttpStatus.OK.value());
        response.setContentType(ZIP_MEDIA_TYPE);
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION, contentDispositionFor(zipFileName));

        NoteExportService.ExportCounts counts = noteExportService.writeZip(plan, caller, response.getOutputStream());

        LOGGER.info("Streamed export of folder {} as {}: {} folders, {} note entries, {} attachment entries of {} "
                + "bytes planned, {} referenced but not written.", nodeId, zipFileName, counts.folders(),
                counts.notes(), counts.attachmentEntries(), counts.attachmentBytes(),
                counts.referencedButNotWritten());
    }

    /**
     * The header shape this application already writes for a streamed file ({@code NoteAttachmentController}'s own
     * private helper of the same name, ask 25 of 2026-10-28, "fix it and restart"): an ASCII-only `filename` for a
     * reader that cannot decode anything else, and the percent-encoded UTF-8 name beside it as `filename*`, so a folder
     * named with spaces, dots or non-ASCII characters arrives with the name it has and not one the server invented.
     * Carried here as a second copy rather than reached across two controllers, the same way that path carries its own.
     * Package-private rather than private so the half of it that answers a name that arrived empty is a PIN and not an
     * untested promise - `zipFileNameFor` can never answer empty, which is exactly why the branch would otherwise sit
     * uncovered forever.
     */
    static String contentDispositionFor(String fileName) {
        String name = (fileName == null || fileName.isEmpty()) ? "file" : fileName;
        String asciiFallback = name.replaceAll("[^\\x20-\\x7E]", "_").replace('"', '_').replace('\\', '_');
        String utf8Name = URLEncoder.encode(name, StandardCharsets.UTF_8).replace("+", "%20");

        return "attachment; filename=\"" + asciiFallback + "\"; filename*=UTF-8''" + utf8Name;
    }
}
