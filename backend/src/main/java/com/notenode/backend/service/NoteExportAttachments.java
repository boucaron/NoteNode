package com.notenode.backend.service;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStreamWriter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.notenode.backend.model.NoteAttachment;

/**
 * P8 ROW `R8.2` HALF 3 (2026-11-06): THE ATTACHMENTS OF AN EXPORT, and the manifest that names them. The owner's ruling,
 * asked at this stop after the frontend half landed and answered with his words "I want both B and C. Do it now": B = a
 * manifest that names every attachment the exported notes reference, what was exported and what was not; C = the
 * attachment BYTES inside the ZIP, with each note's link rewritten to the entry that now holds them. Both halves of this
 * file exist for that answer and nothing else.
 *
 * WHAT CHANGED ABOUT THE VERBATIM RULING, said plainly because it is the ruling this half moves. Halves 1 and 2 wrote
 * `note.content` VERBATIM. A note's stored text carries an attachment as a link the browser can only resolve inside the
 * running application - `useAttachments.ts` :246 and :249 insert `![name](/api/attachments/download/<signature>)`, and
 * that string is what the row holds. Written into a ZIP and opened anywhere else, that link resolves to nothing: the
 * export named the attachment and could not show it. Half 3 narrows the ruling to: THE BODY IS THE ROW'S TEXT WITH
 * ATTACHMENT LINKS REPLACED BY THE RELATIVE PATH OF THE ENTRY THAT NOW HOLDS THOSE BYTES, AND NOTHING ELSE IN THE TEXT
 * MOVES - no heading, no front matter, no added newline, no re-serialising, no touching of any other link, span or word.
 * Half 1 (one note, one `.md`, no ZIP, no room for a second file) keeps the row's text as it was and keeps the link as
 * the live app writes it; that asymmetry is named in `markdownExport.ts` and pinned in `NoteExportServiceTest`.
 *
 * WHAT ONE NOTE'S TEXT IS TOUCHED BY, and what is deliberately NOT. A link is rewritten only when it is spelled the way
 * this application writes it - the prefix `/api/attachments/download/` followed by 8 to 64 lower-case hex characters,
 * which is what `NoteAttachmentController` :300 produces (`HexFormat.of().formatHex`) and what the editor inserts. A
 * token that is not that shape is left EXACTLY as the row holds it and is not counted as an attachment reference at all:
 * this class does not guess at a link. Two consequences are named rather than hidden. (1) A note that QUOTES the address
 * as text - a code sample of the download path - has that sample rewritten too, because this class reads a link shape
 * and not a Markdown parser: no fence awareness exists here and inventing one is not this row's ruling. (2) A signature
 * with no active row of the caller keeps its link untouched (the reader can still ask the live app for it) and appears in
 * the manifest under the reason that is true of it.
 *
 * WHERE THE BYTES GO, and why there is one copy of each. Attachments are content-addressed: the storage object key is
 * the signature and the row is the pair `(signature, owner)` (ruling A2, "the bytes stored once, each account holding
 * its own row"). So ONE entry per DISTINCT signature is written, under `<root>/notenode-attachments/<signature><suffix>`,
 * and every note that references it gets its own RELATIVE path to that one entry - `notenode-attachments/x.png` for a
 * note at the root, `../../notenode-attachments/x.png` for a note two folders down. The suffix is the stored file name's
 * own extension when it is a plain one-to-eight-character ASCII suffix, and NOTHING when it is not: inventing a suffix
 * the row does not carry is the kind of invented fact the other halves refuse. The entry NAME is the signature first,
 * because two references to the same bytes must land on one path and a file name is not unique across attachments.
 *
 * TWO NAMES THE EXPORT RESERVES: `<root>/notenode-attachments` (the directory above) and `<root>/notenode-export-manifest.txt`
 * (the manifest). They are claimed AFTER every folder path of the plan and BEFORE any note or attachment entry, which is
 * the order that lets a real tree folder keep its own name: a folder actually called `notenode-attachments` keeps it,
 * and it is the export's OWN directory that is the second claimant and arrives as `notenode-attachments-2`, with every
 * rewritten link under that folder pointing at the renamed directory. The manifest is
 * written BEFORE the attachment entries so a reader sees what is coming before the bulk of the bytes, and it is a plain
 * text file rather than a second machine format because nobody asked for one and nothing here invents one.
 *
 * WHAT IS READ, and no new statement is written. Each distinct signature is asked of `NoteAttachmentService#findOwnedBy
 * Signature` - the caller-scoped read the download address already uses, one indexed read per DISTINCT signature, all of
 * them BEFORE the first byte of the affected entry is written. `findRowOfAnyAccount` is deliberately NOT asked here: the
 * manifest says "no active row of yours for that signature", and whether SOMEBODY else holds those bytes is the
 * cross-account existence question this application keeps to its refusals (open ask B2 of `docs/P5.1-PLAN.md` section 23)
 * - it is not something an exported text file should widen.
 *
 * WHAT IS STREAMED, and what a failure costs. The bytes travel the way half 2's ruling said they travel: the ZIP is
 * never held whole. `AttachmentManagerService#downloadAttachment` is asked at the moment its entry is written - the same
 * call the shipped download makes, guard included, so a file the caller marks deleted DURING an export is refused at the
 * read rather than smuggled in by a decision made earlier. Its `IllegalStateException` and its Minio failures are wrapped
 * in an `IOException` with the signature named in the log, and RAISED: an export that cannot finish one entry stops
 * there, the caller gets a truncated archive, and nothing pretends the file is whole. That is the cost of streaming that
 * half 2 already wrote down and half 3 does not improve on: after the first byte there is no refusal left to answer with.
 *
 * NO CEILING IS WRITTEN HERE EITHER, because none was ruled - and the manifest is what makes that visible rather than
 * silent: it carries the TOTAL attachment bytes the export planned, read off the rows it had to read anyway. A number
 * that a reader can see is not a limit the server imposes, and imposing one is a ruling the owner has not made.
 *
 * THE MANIFEST'S OWN WORDS WERE A LIE ABOUT TIME, AND THIS STOP CORRECTED THEM (2026-11-07, at the live check the owner
 * opened with his words "Restart the backend, and I login in the firefox and you connect remotly to check"). Half 3 wrote
 * the counts as `attachment entries:` and `attachment bytes:` under a list header that said ATTACHMENT ENTRIES - words a
 * reader of a finished file takes as a description of what the file HOLDS. Every one of those numbers is settled BEFORE
 * this entry is written, and the bytes it names are streamed AFTER it, so the only honest word for them is PLANNED. The
 * word now sits in the two counts, in the name of the list, and in a closing block that states the position of this entry
 * and what a truncated archive means. WHAT IS NOT FIXED, because it cannot be fixed here: a stream that stops mid-entry
 * leaves an archive holding fewer attachment entries than this file names, `streamAttachments` runs after this entry
 * exists, and after the first byte of a stream there is no refusal left to answer with - the cost half 2 already wrote
 * down and `NoteExportServiceTest.anAttachmentThatStorageCannotHandOverIsRaisedNotSwallowedAndTheArchiveStopsWhereItStopped`
 * pins. Renaming a claim is not a ceiling either: no cap was ruled, none is written, and the number stays data.
 *
 * THE OTHER NAMED COST OF THIS HALF IS CLOSED TOO, SAME STOP. The paragraph above that says a note which QUOTES the
 * download address "has that sample rewritten too ... no fence awareness exists here and inventing one is not this row's
 * ruling" is the record of the stop that wrote it: superseded for the row, kept exactly as written, and this paragraph is
 * the one that holds. `codeRegionsOf` marks what the NOTE ITSELF marks as code - a fenced block (three or more backticks
 * or tildes opening, the same marker at least as long closing, a fence never closed reaching the end of the note) and an
 * inline span (a run of backticks closed by a matching run on the same line) - and the rewrite declines to touch a match
 * inside those ranges. A quoted address therefore travels byte-identical AND is not counted at all: no row is read for it,
 * no entry is planned for it, no line of the manifest names it. Still no parser: nothing here knows what a code fence
 * MEANS, only that the row drew one. And the one open branch of this half is closed the same way - `relativeLink` builds
 * its segments and joins them once instead of appending them behind a guard no real export could ever take.
 */
@Service
public class NoteExportAttachments {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteExportAttachments.class);

    /** The directory the attachment entries of one export live in, inside the exported folder's own root entry. */
    public static final String ATTACHMENT_DIR_NAME = "notenode-attachments";

    /** The manifest's own entry name, at the same level as the exported folder's notes. */
    public static final String MANIFEST_NAME = "notenode-export-manifest.txt";

    /** The prefix this application writes into a note's text for an attachment (`useAttachments.ts` :246 and :249,
     *  `vditorConfig.ts`'s upload half, and the address `NoteAttachmentController` :422 answers). */
    private static final String LINK_PREFIX = "/api/attachments/download/";

    /** A link this class is allowed to act on: the prefix above, then 8 to 64 lower-case hex characters - the shape
     *  `HexFormat.of().formatHex` produces. Anything else is left as the row holds it. */
    private static final Pattern ATTACHMENT_LINK = Pattern.compile(Pattern.quote(LINK_PREFIX) + "([0-9a-f]{8,64})");

    /** One FENCED code block's opening or closing line: up to three spaces of indentation, then three or more backticks
     *  or three or more tildes. Written as a line rule and nothing more, because what this class has to know is where a
     *  sample starts and ends - not what Markdown means. */
    private static final Pattern FENCE_LINE = Pattern.compile("^ {0,3}(`{3,}|~{3,})");

    private final NoteAttachmentService attachmentService;
    private final AttachmentManagerService attachmentManagerService;
    private final String minioBucket;

    public NoteExportAttachments(NoteAttachmentService attachmentService,
            AttachmentManagerService attachmentManagerService,
            @Value("${minio.bucket}") String minioBucket) {
        this.attachmentService = attachmentService;
        this.attachmentManagerService = attachmentManagerService;
        this.minioBucket = minioBucket;
    }

    /** One attachment this export decided to write: the row, the entry its bytes got, and the note entries that name it. */
    public record PlannedAttachment(String signature, String entryPath, String storedFileName, String mimeType,
            long sizeBytes, List<String> referencedBy) {
    }

    /** One reference the export saw and could NOT write, with the reason this class is allowed to give for it. */
    public record UnresolvedReference(String signature, String reason, List<String> referencedBy) {
    }

    /** THE STATE OF ONE EXPORT. This class is a singleton bean, so nothing about one request may live in its fields:
     *  every plan, claim and count of an export travels inside one `Run` object, created per export and dropped after
     *  it. That is also what makes a test able to run two exports through the same instance. */
    public static final class Run {

        private final String callerLogin;
        private final Map<String, PlannedAttachment> planned = new LinkedHashMap<>();
        private final Map<String, UnresolvedReference> unresolved = new LinkedHashMap<>();
        private String attachmentsDir;
        private String manifestPath;

        private Run(String callerLogin) {
            this.callerLogin = callerLogin;
        }

        public String attachmentsDir() {
            return attachmentsDir;
        }

        public String manifestPath() {
            return manifestPath;
        }

        public List<PlannedAttachment> plannedAttachments() {
            return List.copyOf(planned.values());
        }

        public List<UnresolvedReference> unresolvedReferences() {
            return List.copyOf(unresolved.values());
        }

        /** The bytes this export PLANNED to write - the sum the plan asked for as a pre-flight number, read off the rows
         *  it had to read for the manifest and not from a statement it was not given. */
        public long plannedAttachmentBytes() {
            return planned.values().stream().mapToLong(PlannedAttachment::sizeBytes).sum();
        }
    }

    /** The per-export state every method below reads and writes. */
    public Run newRun(String callerLogin) {
        return new Run(callerLogin);
    }

    /** Claim the two names this export reserves, AFTER every folder path of the plan is claimed and BEFORE any note or
     *  attachment entry is. The order is the whole point: it is what lets a real folder keep its own name. */
    public void reserveNames(Run run, Set<String> claimedPaths, String rootPath) {
        run.attachmentsDir = NoteExportNaming.claim(claimedPaths, rootPath + "/" + ATTACHMENT_DIR_NAME);
        run.manifestPath = NoteExportNaming.claim(claimedPaths, rootPath + "/" + MANIFEST_NAME);
    }

    /**
     * THE REWRITE. The note's text with every attachment link this class can honour replaced by the relative path of the
     * entry that will hold those bytes. The text is scanned once, in order, and every character that is not part of such
     * a link travels unchanged.
     *
     * THE ONE THING THAT MOVED IN THE SCAN (2026-11-07): a link that sits INSIDE code - a fenced block or an inline
     *  backtick span - is no longer acted on. Half 3 named that cost out loud ("a note that QUOTES the address ... has
     *  that sample rewritten too, because this class reads a link shape and not a Markdown parser") and the owner's word
     *  at this stop was to fix it. What was added is NOT a parser: `codeRegionsOf` marks the ranges the row already
     *  claims as code (the fence rule `FENCE_LINE` above, and a backtick run closed by a matching run on the same line,
     *  which is how the editor writes an inline span) and the rewrite declines to touch anything inside them. A quoted
     *  address therefore travels byte-identical AND is not counted as a reference: no row is read for it, no entry is
     *  planned for it, and it appears nowhere in the manifest. A note that carries the same signature twice - once in
     *  prose and once in a sample - still gets its entry from the prose occurrence alone.
     *
     * @param run          this export's state
     * @param content      the row's own text, as `note.content` holds it
     * @param noteEntryPath the ZIP path the note itself is being written to, which is what fixes the depth of the `../`
     * @param claimedPaths the one claim set the export writes against (folders, notes, attachments, manifest)
     * @return the text to write - the original object when the note carries no honours-the-shape attachment link
     */
    public String rewriteNoteBody(Run run, String content, String noteEntryPath, Set<String> claimedPaths) {
        if (content == null || content.isEmpty()) {
            return content;
        }

        Matcher matcher = ATTACHMENT_LINK.matcher(content);
        List<int[]> codeRegions = codeRegionsOf(content);
        StringBuilder rewritten = new StringBuilder(content.length());
        int cursor = 0;
        int replacements = 0;
        int quoted = 0;

        while (matcher.find()) {
            // Code first: a sample that QUOTES the address is the row's own text, not a request for an attachment.
            if (insideCode(codeRegions, matcher.start())) {
                quoted++;
                continue;
            }

            String signature = matcher.group(1);
            String replacement = planReference(run, signature, noteEntryPath, claimedPaths);

            rewritten.append(content, cursor, matcher.start());
            rewritten.append(replacement == null ? matcher.group() : replacement);
            cursor = matcher.end();

            if (replacement != null) {
                replacements++;
            }
        }

        if (cursor == 0) {
            if (quoted > 0) {
                LOGGER.debug("Left {} quoted download address(es) of note entry {} untouched and uncounted: they sit "
                        + "inside code.", quoted, noteEntryPath);
            }
            return content; // not one link this class can honour: the row's text, the same object, unchanged
        }

        rewritten.append(content, cursor, content.length());

        LOGGER.debug("Rewrote {} attachment link(s) of note entry {} to their entries inside the export.",
                replacements, noteEntryPath);
        return rewritten.toString();
    }

    /**
     * THE RANGES OF ONE NOTE'S TEXT THAT ITS OWN TEXT MARKS AS CODE, as `[start, end)` pairs: fenced blocks and inline
     * backtick spans. A scanning rule, not a Markdown parser. A line that `FENCE_LINE` matches opens a block and a later
     * line carrying the SAME marker character at least as long closes it; a fence never closed runs to the end of the
     * note, because that is what an unfinished sample is. Inside a line that is not inside a block, a run of N backticks
     * opens a span that a later run of exactly N backticks on the SAME line closes; a run nothing closes is text the row
     * carries. Nothing here decides what a code block is FOR - only that the row marked it as code.
     */
    static List<int[]> codeRegionsOf(String content) {
        List<int[]> regions = new ArrayList<>();

        int position = 0;
        String openFence = null;
        int openAt = 0;

        while (position < content.length()) {
            int lineEnd = content.indexOf('\n', position);
            if (lineEnd < 0) {
                lineEnd = content.length();
            }
            String line = content.substring(position, lineEnd);

            if (openFence == null) {
                Matcher opening = FENCE_LINE.matcher(line);
                if (opening.find()) {
                    openFence = opening.group(1);
                    openAt = position;
                } else {
                    spanRegionsOf(line, position, regions);
                }
                position = lineEnd + 1;
                continue;
            }

            Matcher closing = FENCE_LINE.matcher(line);
            if (closing.find() && closing.group(1).charAt(0) == openFence.charAt(0)
                    && closing.group(1).length() >= openFence.length()) {
                regions.add(new int[] { openAt, lineEnd });
                openFence = null;
            }

            position = lineEnd + 1;
        }

        if (openFence != null) {
            regions.add(new int[] { openAt, content.length() });
        }

        return regions;
    }

    /** The inline spans of ONE line, reported as absolute offsets into the whole note. */
    private static void spanRegionsOf(String line, int lineStart, List<int[]> regions) {
        int cursor = 0;

        while (cursor < line.length()) {
            int open = indexOfMarker(line, '`', cursor);

            if (open < 0) {
                return;
            }

            int runLength = runLengthAt(line, open);
            int close = findRunOfLength(line, open + runLength, runLength);

            if (close < 0) {
                return; // a run nothing closes is the row's own text, and the rest of the line is text too
            }

            regions.add(new int[] { lineStart + open, lineStart + close + runLength });
            cursor = close + runLength;
        }
    }

    private static int indexOfMarker(String line, char marker, int from) {
        for (int at = from; at < line.length(); at++) {
            if (line.charAt(at) == marker) {
                return at;
            }
        }

        return -1;
    }

    private static int runLengthAt(String line, int at) {
        char marker = line.charAt(at);
        int end = at;

        while (end < line.length() && line.charAt(end) == marker) {
            end++;
        }

        return end - at;
    }

    /** The next run of EXACTLY `runLength` backticks at or after `from`. A longer run does not close a shorter one. */
    private static int findRunOfLength(String line, int from, int runLength) {
        int at = from;

        while (at < line.length()) {
            if (line.charAt(at) == '`') {
                int length = runLengthAt(line, at);

                if (length == runLength) {
                    return at;
                }

                at += length;
                continue;
            }

            at++;
        }

        return -1;
    }

    private static boolean insideCode(List<int[]> regions, int at) {
        for (int[] region : regions) {
            if (at >= region[0] && at < region[1]) {
                return true;
            }
        }

        return false;
    }

    /**
     * Resolve ONE signature once per export: read the caller's own row, plan its entry the first time it is seen, and
     * record that this note names it. Returns the relative path to write, or {@code null} when this export will not
     * write those bytes - which leaves the note's own link exactly as the row holds it.
     */
    private String planReference(Run run, String signature, String noteEntryPath, Set<String> claimedPaths) {
        PlannedAttachment existing = run.planned.get(signature);

        if (existing != null) {
            addReference(existing.referencedBy(), noteEntryPath);
            return relativeLink(noteEntryPath, existing.entryPath());
        }

        if (run.unresolved.containsKey(signature)) {
            addReference(run.unresolved.get(signature).referencedBy(), noteEntryPath);
            return null;
        }

        Optional<NoteAttachment> row = attachmentService.findOwnedBySignature(signature, run.callerLogin);

        if (row.isEmpty()) {
            run.unresolved.put(signature, new UnresolvedReference(signature,
                    "no active attachment row of this caller for that signature", new ArrayList<>(List.of(noteEntryPath))));
            LOGGER.warn("Export references attachment {} which this caller holds no row for; the note's own link is left as it was.",
                    signature);
            return null;
        }

        NoteAttachment attachment = row.get();

        if (Boolean.TRUE.equals(attachment.getIsDeleted())) {
            run.unresolved.put(signature, new UnresolvedReference(signature,
                    "this caller holds that file and has marked it deleted", new ArrayList<>(List.of(noteEntryPath))));
            LOGGER.warn("Export references marked attachment {}; it is not written into the export, the note's own link is left as it was.",
                    signature);
            return null;
        }

        String extension = NoteExportNaming.extensionOf(attachment.getFilename());
        String entryPath = NoteExportNaming.claimAttachmentEntry(claimedPaths, run.attachmentsDir, signature, extension);
        PlannedAttachment planned = new PlannedAttachment(signature, entryPath, attachment.getFilename(),
                attachment.getMimeType(), attachment.getSizeBytes() == null ? 0L : attachment.getSizeBytes(),
                new ArrayList<>(List.of(noteEntryPath)));
        run.planned.put(signature, planned);

        return relativeLink(noteEntryPath, entryPath);
    }

    /** The path a note's Markdown must carry to reach an entry the ZIP holds - `..` for every folder between them, and
     *  nothing at all for a note that sits in the exported root itself. */
    static String relativeLink(String noteEntryPath, String attachmentEntryPath) {
        String[] from = noteEntryPath.split("/");
        String[] to = attachmentEntryPath.split("/");

        int common = 0;
        while (common < from.length - 1 && common < to.length && from[common].equals(to[common])) {
            common++;
        }

        // THE TAIL IS BUILT AS SEGMENTS AND JOINED ONCE (2026-11-07). Half 3 appended the segments with an
        // `if (step > common)` guard for the leading '/', and that guard carried a branch no export this application can
        // build could ever take - the coverage run counted it as this class's one open branch. Same answer, one shape:
        // the steps UP out of the note's own folders, then the segments of the entry, joined by '/'.
        List<String> steps = new ArrayList<>();
        for (int step = common; step < from.length - 1; step++) {
            steps.add("..");
        }
        for (int step = common; step < to.length; step++) {
            steps.add(to[step]);
        }

        return String.join("/", steps);
    }

    private static void addReference(List<String> references, String noteEntryPath) {
        if (!references.contains(noteEntryPath)) {
            references.add(noteEntryPath);
        }
    }

    /**
     * THE MANIFEST (ruling B). One plain text entry at the exported root: what the export wrote, what it could not, and
     * the bytes it planned - read off the rows it had to read, not off a statement this row was not given. Written BEFORE
     * the attachment entries so the list comes before the bulk of the bytes.
     *
     * EVERY WORD BELOW IS NOW FITTING FOR THE ORDER IT IS WRITTEN IN (2026-11-07). The two counts carry the word
     * PLANNED, the list is named for what it is - a plan - and the file closes by telling the reader where this entry
     * sits, that the attachment directory carries no entry of its own, and that an archive whose stream stopped early
     * holds fewer attachment entries than this file names. The two lists keep their shape and every field keeps its
     * place: only the claims moved.
     */
    public void writeManifest(Run run, OutputStreamWriter writer, String rootPath, int folders, int notes)
            throws IOException {
        writer.write("notenode folder export - MANIFEST\n");
        writer.write("exported root entry: " + rootPath + '\n');
        writer.write("folders: " + folders + '\n');
        writer.write("note entries: " + notes + '\n');
        writer.write("attachment entries planned: " + run.planned.size() + '\n');
        writer.write("attachment bytes planned: " + run.plannedAttachmentBytes() + '\n');
        writer.write("referenced but not written: " + run.unresolved.size() + '\n');
        writer.write('\n');
        writer.write("ATTACHMENT ENTRIES THIS EXPORT PLANNED TO WRITE (signature, bytes, mime, stored file name,"
                + " entry, referenced by)\n");

        for (PlannedAttachment attachment : run.planned.values()) {
            writer.write(String.join("\t",
                    attachment.signature(),
                    Long.toString(attachment.sizeBytes()),
                    textOrDash(attachment.mimeType()),
                    oneLine(attachment.storedFileName()),
                    attachment.entryPath(),
                    String.join("; ", attachment.referencedBy())) + '\n');
        }

        writer.write('\n');
        writer.write("REFERENCED, NOT WRITTEN (the note's own link was left exactly as its row holds it)\n");

        for (UnresolvedReference reference : run.unresolved.values()) {
            writer.write(reference.signature() + "\t" + reference.reason() + "\t"
                    + String.join("; ", reference.referencedBy()) + '\n');
        }

        // THE CLOSING BLOCK, and the reason it exists: the lists above were written while none of their bytes had been
        // asked of storage. A reader who finds this file inside an archive that stops halfway needs the difference said
        // where they read it, not in a header comment inside a Java class.
        writer.write('\n');
        writer.write("HOW TO READ THIS FILE (the two lists above are a plan, not a description of the bytes)\n");
        writer.write("this entry is written before the attachment entries it names, and no directory entry is written"
                + " for the attachment folder: every attachment entry above carries its own path\n");
        writer.write("an export whose stream stopped early holds fewer attachment entries than this file names, and no"
                + " byte already sent can be taken back\n");

        writer.flush();
    }

    /**
     * THE BYTES (ruling C), one entry at a time, straight from storage into the ZIP. The order is the order the notes
     * first named them, which is the order the manifest lists them in.
     *
     * @throws IOException when storage cannot hand a file over, or the stream cannot take it: the signature is named in
     *         the log, the failure is raised and NOT swallowed, and the archive stops where it stopped. Half 2's cost,
     *         carried - after the first byte of a stream there is no refusal left to answer with.
     */
    public int streamAttachments(Run run, ZipOutputStream zip) throws IOException {
        int streamed = 0;

        for (PlannedAttachment attachment : run.planned.values()) {
            try (InputStream source = attachmentManagerService.downloadAttachment(minioBucket, attachment.signature(),
                    run.callerLogin)) {
                zip.putNextEntry(new ZipEntry(attachment.entryPath()));
                source.transferTo(zip);
                zip.closeEntry();
                streamed++;
            } catch (IOException streamFailure) {
                LOGGER.error("Export could not write attachment entry {} (signature {}): {}",
                        attachment.entryPath(), attachment.signature(), streamFailure.getMessage());
                throw streamFailure;
            } catch (Exception storageFailure) {
                // `AttachmentManagerService` answers an IllegalStateException when the row it re-reads is gone or marked,
                // and a Minio failure for everything else. Both mean the SAME thing to this export: one entry it planned
                // could not be written. Wrapped, because `writeZip` speaks `IOException` and the servlet layer is the
                // place that describes an answer - and never re-described as a refusal this export cannot make any more.
                LOGGER.error("Export could not read attachment {} from storage: {}",
                        attachment.signature(), storageFailure.getMessage());
                throw new IOException("Export could not write attachment " + attachment.signature() + ": "
                        + storageFailure.getMessage(), storageFailure);
            }
        }

        LOGGER.info("Export wrote {} attachment entries totalling {} bytes planned.", streamed, run.plannedAttachmentBytes());
        return streamed;
    }

    /** A stored file name, kept as the row holds it but made one line: a tab or a newline inside a 255-character name
     *  would otherwise break the shape of the manifest line it belongs to. */
    private static String oneLine(String value) {
        if (value == null || value.isEmpty()) {
            return "-";
        }

        return value.replaceAll("\\s+", " ");
    }

    private static String textOrDash(String value) {
        return value == null || value.isEmpty() ? "-" : value;
    }
}
