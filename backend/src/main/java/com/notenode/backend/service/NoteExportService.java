package com.notenode.backend.service;

import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;

/**
 * P8 ROW `R8.2` HALF 2 (2026-11-06, `docs/P8-PLAN.md` section 2's `R8.2` row): a FOLDER'S WHOLE SUBTREE AS ONE ZIP,
 * STREAMED. The owner's words that opened the row, verbatim: "First let's focus on the export, you can export a note
 * as md, you can export a tree/note as a zip containing the hierarchy and the notes. The additional work is to export
 * the attachments, those can be huge." Then "A.", ruling WHERE it is built: the BACKEND. Then "stream it", ruling HOW:
 * the ZIP is written straight out, one entry at a time, and is never held whole anywhere.
 *
 * WHAT IT CARRIES. The hierarchy, as one directory entry per folder, and every ACTIVE note of every folder in the
 * walked subtree as `<title>.md` whose body is `note.content` VERBATIM - the same ruling half 1 wrote in
 * `frontend/notenode-app/src/features/export/markdownExport.ts` (`markdownBodyFor`: no heading, no front matter, no
 * added newline), so one note answers one text from both halves. The ZIP is rooted at the exported folder's own name:
 * exporting a folder called `ROOT` answers `ROOT/...`, `ROOT/<folder>/...`, `ROOT/<folder>/<note>.md`.
 *
 * WHAT IT DOES NOT CARRY, said rather than left silent.
 *  - **Attachments.** "Additional work... can be huge", and still UNRULIED (link-only or embedded). No attachment row,
 *    no Minio read, no blob appears in this file. Half 3 stays the owner's ruling.
 *  - **Marked rows.** The walk is the ACTIVE tree walk `/notenodes/active` already answers, and that walk reaches a
 *    child only through an active parent, so a marked folder and everything under it are outside an export while they
 *    stay marked. Half 1 exports a marked NOTE (its text is already in the browser); this half cannot reach a marked
 *    FOLDER. That asymmetry is the tree ruling talking, not an oversight here.
 *  - **Another account's rows.** This class adds NO filter of its own. It calls the two reads that already carry the
 *    owner predicate (`NoteNodeService#getAllActiveNodesSortedByCreateDate`, `NoteService#getAllNotesFromParent`) and
 *    hands them the name `CallerLogin` read off the credentials. A folder of another account answers NO ROWS, which this
 *    class reports as "not found" - 3.7 Q3 rules that no service or controller here judges ownership.
 *  - **A size cap.** None is written, because none was ruled: "stream it" was the ruling and a ceiling number is a
 *    ruling, not a side effect of an export.
 *
 * WHY IT IS STREAMED AND WHAT THAT COSTS, measured before writing rather than argued. A scratch probe
 * (`C:/msys64/tmp/p8_r783_zip/ZipProbe.java`, JDK 17.0.14.7, `-Xmx128m`) streamed 30,000 `.md` entries totalling
 * 3,932,160,000 bytes in 11.3 seconds with 21 MB of heap used, and streamed ONE entry of 4,299,948,032 bytes in 13.1
 * seconds with 3 MB used - `java.util.zip` crossed the 4 GB boundary inside a stream on its own and `unzip -l` read the
 * size back. So no temp file, no `java.io.tmpdir`, no Minio object, nothing to delete: the ZIP exists only as bytes
 * moving through an `OutputStream`. The cost of that shape is named in `controller/NoteExportController`: once a byte
 * has been written, no refusal is possible any more, which is why the whole tree is read and settled BEFORE the first
 * byte (see {@link #planFolderSubtree}).
 *
 * WHAT ONE NOTE STILL COSTS, because streaming does not change it. `model/Note#content` is a Java `String` and
 * `src/main/java` carries no `@Lob`, no `getCharacterStream` and no cursor - measured 0 hits - so one note's whole text
 * is in memory while its entry is written. This class bounds that the only way it can: ONE PAGE of notes at a time
 * ({@link #EXPORT_PAGE_SIZE}, the shipped `spring.data.web.pageable.default-page-size`), and one note's body at a time
 * (written through an `OutputStreamWriter`, so no second copy of the text is made as bytes). A single multi-gigabyte
 * note is already impossible on the note panel today; this export neither fixes that nor makes it worse.
 *
 * NO NEW QUERY IS WRITTEN HERE, and that is a decision. The folders come from the same paged walk the sidebar builds
 * its tree from, and the notes from the same paged read the notes panel uses - in pages, until a page says it is the
 * last one, which is exactly how the browser consumes both addresses today. Nothing new reaches the boot's query
 * parsing, no column list to keep aligned with a model, and `repository/NativeReadProjectionTest` has nothing new to
 * check. What this file adds is the WALK and the NAMING, not a statement.
 *
 * THE NAMING RULES ARE HALF 1'S, copied because the two halves must agree about one note. {@link #sanitizeName}
 * mirrors `markdownExport.ts`'s `exportFileNameFor` step for step: each RUN of an illegal character (`\ / : * ? " < >
 * |` and the control range) becomes one `-`; leading and trailing dots and spaces are dropped; the name is capped at
 * {@link #NAME_MAX_CHARS}; what is left empty falls back to a base name. One deliberate difference is spelled out:
 * half 1's fallback is `note`, and a FOLDER whose name sanitises to nothing falls back to `folder`, because a folder
 * called `note` inside a ZIP whose root is the export would read as a note. Both are pinned.
 *
 * THE COLLISION SUFFIX EXISTS BECAUSE A ZIP SILENTLY ACCEPTS TWO ENTRIES WITH THE SAME NAME. Note titles are unique
 * per folder and per owner, case-sensitive, a marked row's title counting (`service/TitleGuard`) - but two titles that
 * differ only by case (`rootNote` and `RootNote`, allowed by ruling 2 and held in this database today) or two titles
 * that sanitise to the same text (`a/b` and `a:b` both become `a-b`) land on ONE path. Folder names carry no uniqueness
 * rule at all (`DuplicateNoteTitleException` says so out loud). So names are claimed case-insensitively - the way a
 * Windows or macOS filesystem claims them - and the second claimant gets `-2`, the third `-3`. This is not a new
 * product rule about titles: it is the rule that a ZIP may not hold two identical paths, applied.
 *
 * THIS FILE'S OWN LENGTH, WRITTEN DOWN AND NOT HIDDEN. It is over the 250-line aim this repository counts for a source
 * file (`docs/LEFTOVERS-PLAN.md` `L6`, ruled "(a)" on 2026-11-06: named, not cut) and joins `src/main/java` as its
 * ELEVENTH file over that aim. The count is re-read by `wc -l` at the stop that writes it, never carried. The first
 * split, if this file grows again, is the naming block out of the walk - `sanitizeName`, `claim`, `claimNoteEntry`, the
 * three patterns and the four name constants - which is a self-contained rule set with its own tests and no dependency
 * on the walk at all.
 */
@Service
public class NoteExportService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteExportService.class);

    /** The page every read of this export asks for: the shipped default page size
     *  (`spring.data.web.pageable.default-page-size`, `application.yaml`), not a number invented here. */
    public static final int EXPORT_PAGE_SIZE = 50;

    /** Half 1's cap, carried: `note.title` is `character varying(255)` and a name cap is commonly 255 BYTES. */
    public static final int NAME_MAX_CHARS = 200;

    /** The name a note falls back to when its title carries nothing a file name can hold (half 1's `note`). */
    public static final String UNTITLED_NOTE_BASE = "note";

    /** The name a folder falls back to, and the reason it is not `note` - see the header. */
    public static final String UNTITLED_FOLDER_BASE = "folder";

    /** The suffix every note entry carries, the same one half 1 gives a downloaded file. */
    public static final String NOTE_ENTRY_SUFFIX = ".md";

    /** The suffix of the ZIP file itself, named in `Content-Disposition` by the controller. */
    public static final String ZIP_FILE_SUFFIX = ".zip";

    /** Half 1's `ILLEGAL_FILE_NAME_CHARS`, spelled the Java way (`\x00-\x1f` so the regex engine reads the range and
     *  the Java lexer never sees a control character in the source). */
    private static final Pattern ILLEGAL_NAME_CHARS = Pattern.compile("[\\\\/:*?\"<>|\\x00-\\x1f]+");

    /** Half 1's `NAME_EDGES`: leading and trailing runs of dots and spaces. */
    private static final Pattern NAME_EDGES = Pattern.compile("^[.\\s]+|[.\\s]+$");

    /** Half 1's final strip, applied again AFTER the cut, because a cut can create a new trailing dot or space. */
    private static final Pattern TRAILING_EDGES = Pattern.compile("[.\\s]+$");

    private final NoteNodeService noteNodeService;
    private final NoteService noteService;

    public NoteExportService(NoteNodeService noteNodeService, NoteService noteService) {
        this.noteNodeService = noteNodeService;
        this.noteService = noteService;
    }

    /** One folder the export will write, beside the ZIP path its name became. */
    public record ExportFolder(NoteNode node, String entryPath) {
    }

    /** What {@link #planFolderSubtree} settled BEFORE any byte was written: the folders, in the order they will be
     *  written, root first. */
    public record ExportPlan(ExportFolder root, List<ExportFolder> foldersInOrder) {
    }

    /** What an export wrote, for the one log line it leaves behind. */
    public record ExportCounts(int folders, int notes) {
    }

    /**
     * THE PRE-FLIGHT. Read the caller's own tree, find the asked folder, settle every path -- and answer {@code null}
     * for a folder the caller cannot reach, BEFORE this class touches an output stream. That ordering is what lets
     * {@code NoteExportController} still answer 400 / 404 in this application's one error shape: after the first byte
     * of a stream, no refusal is available any more.
     *
     * @param folderId   the folder asked for
     * @param callerLogin what {@code CallerLogin#loginOf} read, or {@code null} when the credentials named nobody -
     *                    which travels to the walk as a predicate nothing matches, so no folder is found and this
     *                    answers {@code null}: fail-closed, and no ownership judgement is made here (3.7 Q3)
     * @return the plan, or {@code null} when no folder this caller can reach carries that ID
     */
    public ExportPlan planFolderSubtree(UUID folderId, String callerLogin) {
        List<NoteNode> everyFolder = everyPageOfCallersTree(callerLogin);

        Map<UUID, NoteNode> byId = new LinkedHashMap<>();
        for (NoteNode folder : everyFolder) {
            byId.put(folder.getId(), folder);
        }

        NoteNode asked = byId.get(folderId);
        if (asked == null) {
            LOGGER.warn("Export refused for folder {}: no active folder of this caller reaches it.", folderId);
            return null;
        }

        Map<UUID, List<NoteNode>> childFolders = new LinkedHashMap<>();
        for (NoteNode folder : everyFolder) {
            if (folder.getParentId() == null) {
                continue; // a root is reached from the walk itself, not as anybody's child
            }
            childFolders.computeIfAbsent(folder.getParentId(), key -> new ArrayList<>()).add(folder);
        }

        List<ExportFolder> ordered = new ArrayList<>();
        Set<UUID> visited = new LinkedHashSet<>();
        Set<String> claimedPaths = new HashSet<>();
        Deque<Pending> queue = new ArrayDeque<>();

        visited.add(asked.getId());
        queue.add(new Pending(asked, null));

        while (!queue.isEmpty()) {
            Pending pending = queue.poll();
            NoteNode folder = pending.node();
            String path = pending.parentPath() == null
                    ? claim(claimedPaths, sanitizeName(folder.getName(), UNTITLED_FOLDER_BASE))
                    : claim(claimedPaths, pending.parentPath() + "/" + sanitizeName(folder.getName(), UNTITLED_FOLDER_BASE));

            ordered.add(new ExportFolder(folder, path));

            for (NoteNode child : childFolders.getOrDefault(folder.getId(), List.of())) {
                // A folder already visited is NOT enqueued again. The move paths refuse a folder under its own
                // descendant (`FolderMoveLoopException`, the guard statement in `NoteNodeRepository`), so a cycle
                // here is data this application did not write - but a walk that trusted it would never end.
                if (visited.add(child.getId())) {
                    queue.add(new Pending(child, path));
                }
            }
        }

        LOGGER.info("Export planned for folder {}: {} folders of this caller's tree, deepest order breadth-first.",
                folderId, ordered.size());
        return new ExportPlan(ordered.get(0), ordered);
    }

    /**
     * WRITE IT, one entry at a time, into the stream it is handed. Every note is read when its own folder is reached
     * and in pages of {@link #EXPORT_PAGE_SIZE}, so the biggest set of note rows this method ever holds is one page of
     * one folder.
     *
     * Every entry name is claimed against the names already written, folder paths included.
     *
     * @throws IOException from the stream itself. It is NOT swallowed: an export that fails part way has already sent
     *         bytes, the caller gets a truncated file, and the failure is logged by the servlet layer as what it is.
     *         {@code web/ApiProblemAdvice} cannot answer at this point and this class does not pretend it can.
     */
    public ExportCounts writeZip(ExportPlan plan, String callerLogin, OutputStream target) throws IOException {
        Set<String> claimedPaths = new HashSet<>();
        int folders = 0;
        int notes = 0;

        ZipOutputStream zip = new ZipOutputStream(target, StandardCharsets.UTF_8);
        OutputStreamWriter bodyWriter = new OutputStreamWriter(zip, StandardCharsets.UTF_8);
        boolean wroteEverything = false;

        try {
            for (ExportFolder folder : plan.foldersInOrder()) {
                // The hierarchy first: every folder of the walked subtree gets its own directory entry, so an empty
                // folder is still part of the export. Trailing '/' is how a ZIP says "this entry is a directory".
                zip.putNextEntry(new ZipEntry(folder.entryPath() + "/"));
                zip.closeEntry();
                claimedPaths.add(folder.entryPath().toLowerCase(Locale.ROOT));
                folders++;

                int page = 0;
                while (true) {
                    Page<Note> batch = noteService.getAllNotesFromParent(folder.node().getId(),
                            PageRequest.of(page, EXPORT_PAGE_SIZE), callerLogin);
                    List<Note> rows = batch.getContent();

                    for (Note row : rows) {
                        String entryPath = claimNoteEntry(claimedPaths, folder.entryPath(), row.getTitle());
                        zip.putNextEntry(new ZipEntry(entryPath));
                        // VERBATIM, the half-1 ruling: no heading, no front matter, no added newline. An empty note
                        // writes an empty entry. Written through a writer so the text is never copied as one byte
                        // array on top of the String the row already is.
                        bodyWriter.write(row.getContent() == null ? "" : row.getContent());
                        bodyWriter.flush();
                        zip.closeEntry();
                        notes++;
                    }

                    if (rows.isEmpty() || batch.isLast()) {
                        break;
                    }
                    page++;
                }
            }

            bodyWriter.flush();
            zip.finish(); // the ZIP's own tail: every byte of every entry is in the stream before this returns
            wroteEverything = true;
        } finally {
            // A close failure is only allowed to be quiet when something ALREADY failed. Swallowing the close of an
            // export that wrote everything would report a truncated ZIP as a good one - the kind of silence the `P5.9`
            // commits C5 and C6 spent a rung removing. When the export already failed, the close must not speak over
            // the failure it followed: that failure is what the caller hears.
            try {
                zip.close();
            } catch (IOException closeFailure) {
                if (wroteEverything) {
                    throw closeFailure; // the export wrote every entry and then could not finish the file: that IS the failure
                }
                LOGGER.warn("The closing of an export that had already failed could not be written either: {}",
                        closeFailure.getMessage());
            }
        }

        LOGGER.info("Export written: {} folders, {} note entries.", folders, notes);
        return new ExportCounts(folders, notes);
    }

    /** The ZIP's own file name, the name {@code Content-Disposition} carries: the exported folder's name, half 1's
     *  rules, plus {@code .zip}. */
    public static String zipFileNameFor(String folderName) {
        return sanitizeName(folderName, UNTITLED_FOLDER_BASE) + ZIP_FILE_SUFFIX;
    }

    /** The name one note's title becomes INSIDE the zip, without the folder path in front of it. */
    static String noteFileNameFor(String title) {
        return sanitizeName(title, UNTITLED_NOTE_BASE) + NOTE_ENTRY_SUFFIX;
    }

    /**
     * Half 1's rules, step for step (see the header). Package-private rather than private so
     * {@code NoteExportServiceTest} can ask it the boundary questions directly instead of reading them out of zip
     * bytes.
     */
    static String sanitizeName(String raw, String fallback) {
        String value = raw == null ? "" : raw;

        String cleaned = ILLEGAL_NAME_CHARS.matcher(value).replaceAll("-");
        cleaned = NAME_EDGES.matcher(cleaned).replaceAll("");

        if (cleaned.length() > NAME_MAX_CHARS) {
            cleaned = cleaned.substring(0, NAME_MAX_CHARS);
        }

        cleaned = TRAILING_EDGES.matcher(cleaned).replaceAll("");

        return cleaned.isEmpty() ? fallback : cleaned;
    }

    /** Claim a folder path, suffixing `-2`, `-3` ... on a case-insensitive clash. */
    private static String claim(Set<String> claimed, String path) {
        String candidate = path;
        int attempt = 2;

        while (!claimed.add(candidate.toLowerCase(Locale.ROOT))) {
            candidate = path + "-" + attempt;
            attempt++;
        }

        return candidate;
    }

    /** Claim a note entry, the same rule with `.md` kept at the end of the name rather than after the suffix. */
    private static String claimNoteEntry(Set<String> claimed, String folderPath, String title) {
        String stem = folderPath + "/" + sanitizeName(title, UNTITLED_NOTE_BASE);
        String candidate = stem + NOTE_ENTRY_SUFFIX;
        int attempt = 2;

        while (!claimed.add(candidate.toLowerCase(Locale.ROOT))) {
            candidate = stem + "-" + attempt + NOTE_ENTRY_SUFFIX;
            attempt++;
        }

        return candidate;
    }

    /** Every page of the caller's own folder tree, the way the sidebar consumes `/notenodes/active`: page by page
     *  until a page says it is the last one. The order each page answers is the walk's own and is not touched. */
    private List<NoteNode> everyPageOfCallersTree(String callerLogin) {
        List<NoteNode> every = new ArrayList<>();
        int page = 0;

        while (true) {
            Page<NoteNode> batch = noteNodeService.getAllActiveNodesSortedByCreateDate(
                    PageRequest.of(page, EXPORT_PAGE_SIZE), callerLogin);
            every.addAll(batch.getContent());

            if (batch.isLast() || batch.getContent().isEmpty()) {
                return every;
            }
            page++;
        }
    }

    /** A folder waiting to be planned, with the ZIP path of the folder it hangs under (null for the asked folder). */
    private record Pending(NoteNode node, String parentPath) {
    }
}
