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
 *
 * IT GREW AGAIN, THE SPLIT NAMED HERE WAS TAKEN, AND THIS FILE NOW SAYS SO (2026-11-06, `R8.2` HALF 3 below). The naming
 * block moved out VERBATIM into `NoteExportNaming` - `sanitizeName`, `claim`, `claimNoteEntry`, the three patterns, the
 * name constants and `zipFileNameFor` / `noteFileNameFor` - together with the rows that pinned them, which now live in
 * `NoteExportNamingTest`. Nothing about a rule moved in that transfer: the same patterns, the same fallbacks, the same
 * case-insensitive claim, the same `-2` / `-3` suffixes, and `NoteExportServiceTest`'s zip-level rows still pin the same
 * names through the zip bytes. What this file keeps is the WALK and the WRITE and nothing else, which is what its own
 * header said the split would leave behind.
 *
 * HALF 3 (2026-11-06), THE ATTACHMENTS AND THE MANIFEST, ruled by the owner's words "I want both B and C. Do it now"
 * after the frontend half landed and he reported that the export worked but the attachments were missing. The half is
 * written in `NoteExportAttachments` and this class only ORDERS it: every folder path of the plan is claimed first, then
 * the export's own two names (`notenode-attachments/`, `notenode-export-manifest.txt`), then the notes as they are walked
 * - each note's text handed to the rewrite before it is written, so an attachment link points at the entry that will hold
 * those bytes - then the manifest, then the attachment streams. ONE VERBATIM SENTENCE BELOW IS SUPERSEDED by that: the
 * paragraph above that says attachments are UNRULIED and that "no attachment row, no Minio read, no blob appears in this
 * file" stands as the record of half 2, and it is no longer true - a blob now travels through this method, and it is
 * written there rather than here. What half 3 did NOT change is the shape of the body it writes: no heading, no front
 * matter, no added newline, and the row's own text except where an attachment link is replaced - the narrowing is
 * `NoteExportAttachments`'s own account, and the `markdownExport.ts` half keeps its links exactly as the live app writes
 * them because a single note has no room for a second file.
 */
@Service
public class NoteExportService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteExportService.class);

    /** The page every read of this export asks for: the shipped default page size
     *  (`spring.data.web.pageable.default-page-size`, `application.yaml`), not a number invented here. */
    public static final int EXPORT_PAGE_SIZE = 50;

    private final NoteNodeService noteNodeService;
    private final NoteService noteService;
    private final NoteExportAttachments noteExportAttachments;

    public NoteExportService(NoteNodeService noteNodeService, NoteService noteService,
            NoteExportAttachments noteExportAttachments) {
        this.noteNodeService = noteNodeService;
        this.noteService = noteService;
        this.noteExportAttachments = noteExportAttachments;
    }

    /** One folder the export will write, beside the ZIP path its name became. */
    public record ExportFolder(NoteNode node, String entryPath) {
    }

    /** What {@link #planFolderSubtree} settled BEFORE any byte was written: the folders, in the order they will be
     *  written, root first. */
    public record ExportPlan(ExportFolder root, List<ExportFolder> foldersInOrder) {
    }

    /** What an export wrote, for the one log line it leaves behind. {@code attachmentBytes} is what the export PLANNED
     *  to write, read off the attachment rows it had to read - the manifest carries the same number, and neither is a
     *  cap: no ceiling was ruled and none is written. */
    public record ExportCounts(int folders, int notes, int attachmentEntries, long attachmentBytes,
            int referencedButNotWritten) {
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
            String ownName = NoteExportNaming.sanitizeName(folder.getName(), NoteExportNaming.UNTITLED_FOLDER_BASE);
            String path = pending.parentPath() == null
                    ? NoteExportNaming.claim(claimedPaths, ownName)
                    : NoteExportNaming.claim(claimedPaths, pending.parentPath() + "/" + ownName);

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
        // HALF 3, THE ORDER OF THE CLAIMS, written down because it is the whole point of it: every folder path the plan
        // settled is claimed FIRST, so a folder of the caller's own tree always keeps the name the plan gave it and it
        // is the export's OWN two names that move if they clash with a real folder. Then the export's two names, then
        // the notes as they are walked, then the attachment entries. One set, one order, every kind of entry.
        Set<String> claimedPaths = new HashSet<>();
        for (ExportFolder folder : plan.foldersInOrder()) {
            claimedPaths.add(folder.entryPath().toLowerCase(Locale.ROOT));
        }

        NoteExportAttachments.Run attachments = noteExportAttachments.newRun(callerLogin);
        noteExportAttachments.reserveNames(attachments, claimedPaths, plan.root().entryPath());

        int folders = 0;
        int notes = 0;
        int attachmentEntries = 0;

        ZipOutputStream zip = new ZipOutputStream(target, StandardCharsets.UTF_8);
        OutputStreamWriter bodyWriter = new OutputStreamWriter(zip, StandardCharsets.UTF_8);
        boolean wroteEverything = false;

        try {
            for (ExportFolder folder : plan.foldersInOrder()) {
                // The hierarchy first: every folder of the walked subtree gets its own directory entry, so an empty
                // folder is still part of the export. Trailing '/' is how a ZIP says "this entry is a directory".
                zip.putNextEntry(new ZipEntry(folder.entryPath() + "/"));
                zip.closeEntry();
                folders++;

                int page = 0;
                while (true) {
                    Page<Note> batch = noteService.getAllNotesFromParent(folder.node().getId(),
                            PageRequest.of(page, EXPORT_PAGE_SIZE), callerLogin);
                    List<Note> rows = batch.getContent();

                    for (Note row : rows) {
                        String entryPath = NoteExportNaming.claimNoteEntry(claimedPaths, folder.entryPath(),
                                row.getTitle());
                        zip.putNextEntry(new ZipEntry(entryPath));
                        // VERBATIM, the half-1 ruling: no heading, no front matter, no added newline. An empty note
                        // writes an empty entry. Written through a writer so the text is never copied as one byte
                        // array on top of the String the row already is.
                        // HALF 3 narrows that word, and only that word: an attachment link of the shape this
                        // application writes is replaced by the relative path of the entry that will hold those bytes,
                        // and every other character of the row travels as it was. The narrowing itself belongs to
                        // `NoteExportAttachments`, which owns the link shape, the rewrite and the entry names.
                        String body = noteExportAttachments.rewriteNoteBody(attachments,
                                row.getContent() == null ? "" : row.getContent(), entryPath, claimedPaths);
                        bodyWriter.write(body);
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

            // THE MANIFEST BEFORE THE BULK: the reader gets the list of what is coming, and of what was referenced and
            // could not be written, before the attachment bytes arrive.
            zip.putNextEntry(new ZipEntry(attachments.manifestPath()));
            noteExportAttachments.writeManifest(attachments, bodyWriter, plan.root().entryPath(), folders, notes);
            zip.closeEntry();

            attachmentEntries = noteExportAttachments.streamAttachments(attachments, zip);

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

        int notWritten = attachments.unresolvedReferences().size();
        LOGGER.info("Export written: {} folders, {} note entries, {} attachment entries of {} bytes planned, "
                + "{} referenced but not written.", folders, notes, attachmentEntries,
                attachments.plannedAttachmentBytes(), notWritten);
        return new ExportCounts(folders, notes, attachmentEntries, attachments.plannedAttachmentBytes(), notWritten);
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
