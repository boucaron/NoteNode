package com.notenode.backend.service;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * P8 ROW `R8.2` HALF 3 (2026-11-06): THE NAMING BLOCK OF THE FOLDER EXPORT, taken out of {@code NoteExportService} by
 * the split that file's own header named in advance - "the first split, if this file grows again, is the naming block out
 * of the walk - `sanitizeName`, `claim`, `claimNoteEntry`, the three patterns and the four name constants - which is a
 * self-contained rule set with its own tests and no dependency on the walk at all". Half 3 is exactly that growth (the
 * attachments and the manifest of `NoteExportAttachments`), so the named split is taken HERE rather than deferred a
 * second time, and it is taken as a MOVE: every rule, every pattern, every constant and every comment below is carried
 * out of `NoteExportService` VERBATIM, and `NoteExportNamingTest` carries the rows that pinned them. Nothing about a rule
 * changed in the move; the only new thing in this file is `claimAttachmentEntry`, the third caller of the same claim rule,
 * named where the new half needs it.
 *
 * WHY THESE RULES EXIST AT ALL, carried from the file they moved out of because they are still the reason they are here.
 *  - `sanitizeName` mirrors `frontend/notenode-app/src/features/export/markdownExport.ts`'s `exportFileNameFor` step for
 *    step, because the two halves of this row must agree about one note. Each RUN of an illegal character
 *    (`\ / : * ? " < > |` and the control range) becomes one `-`; leading and trailing dots and spaces are dropped; the
 *    name is capped at {@link #NAME_MAX_CHARS}; what is left empty falls back to a base name. The one deliberate
 *    difference: half 1's fallback is `note`, a FOLDER's is `folder`, because a folder called `note` inside a ZIP whose
 *    root is the export would read as a note.
 *  - THE COLLISION SUFFIX exists because a ZIP silently accepts two entries with the same name. Note titles are unique
 *    per folder and per owner, case-sensitive, a marked row's title counting (`TitleGuard`) - but two titles that differ
 *    only by case (`rootNote` / `RootNote`, allowed by ruling 2 and held in this database today) or two titles that
 *    sanitise to the same text (`a/b` and `a:b` both become `a-b`) land on ONE path, and folder names carry no uniqueness
 *    rule at all. So names are claimed case-insensitively - the way a Windows or macOS filesystem claims them - and the
 *    second claimant gets `-2`, the third `-3`. That is not a new product rule about titles; it is the rule that a ZIP
 *    may not hold two identical paths, applied.
 *  - THE SAME CLAIM SET IS SHARED. Folder paths, note entries and - since half 3 - attachment entries and the two names
 *    the export reserves for itself are claimed against ONE set, in the order the export writes them. The first claimant
 *    keeps the name and the later one is suffixed, whichever kind of entry it is. And because `writeZip` seeds that set
 *    with EVERY folder path of the plan before the export reserves its own two names, it is the EXPORT's own directory
 *    that yields to a real folder: a tree folder actually called `notenode-attachments` keeps its name and the export's
 *    attachments land under `notenode-attachments-2`. MEASURED and not assumed - `NoteExportServiceTest` pins it - and
 *    the clause that said the opposite in the first draft of this split is corrected here rather than left behind to
 *    disagree with the code.
 */
public final class NoteExportNaming {

    /** Half 1's cap, carried: `note.title` is `character varying(255)` and a name cap is commonly 255 BYTES. */
    public static final int NAME_MAX_CHARS = 200;

    /** The name a note falls back to when its title carries nothing a file name can hold (half 1's `note`). */
    public static final String UNTITLED_NOTE_BASE = "note";

    /** The name a folder falls back to, and the reason it is not `note` - see the header. */
    public static final String UNTITLED_FOLDER_BASE = "folder";

    /** The name an ATTACHMENT entry falls back to. It is not `note` and not `folder` for the same reason those two are
     *  different: an entry whose signature sanitises to nothing is neither a note nor a folder, and a name that reads as
     *  one of them inside an export would lie about what it is. */
    public static final String UNTITLED_ATTACHMENT_BASE = "attachment";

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

    private NoteExportNaming() {
        // A rule set, not an object: every method here is static and nothing here holds state, which is what makes one
        // export's claim set a parameter rather than a field.
    }

    /** The ZIP's own file name, the name {@code Content-Disposition} carries: the exported folder's name, half 1's
     *  rules, plus {@code .zip}. */
    public static String zipFileNameFor(String folderName) {
        return sanitizeName(folderName, UNTITLED_FOLDER_BASE) + ZIP_FILE_SUFFIX;
    }

    /** The name one note's title becomes INSIDE the zip, without the folder path in front of it. */
    public static String noteFileNameFor(String title) {
        return sanitizeName(title, UNTITLED_NOTE_BASE) + NOTE_ENTRY_SUFFIX;
    }

    /**
     * Half 1's rules, step for step (see the header). Package-private rather than private so
     * {@code NoteExportNamingTest} can ask it the boundary questions directly instead of reading them out of zip
     * bytes, and so {@code NoteExportAttachments} can name an attachment entry by the same rules rather than writing a
     * second copy of them (D26 rule 2, one account of a rule).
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
    static String claim(Set<String> claimed, String path) {
        String candidate = path;
        int attempt = 2;

        while (!claimed.add(candidate.toLowerCase(Locale.ROOT))) {
            candidate = path + "-" + attempt;
            attempt++;
        }

        return candidate;
    }

    /** Claim a note entry, the same rule with `.md` kept at the end of the name rather than after the suffix. */
    static String claimNoteEntry(Set<String> claimed, String folderPath, String title) {
        String stem = folderPath + "/" + sanitizeName(title, UNTITLED_NOTE_BASE);
        String candidate = stem + NOTE_ENTRY_SUFFIX;
        int attempt = 2;

        while (!claimed.add(candidate.toLowerCase(Locale.ROOT))) {
            candidate = stem + "-" + attempt + NOTE_ENTRY_SUFFIX;
            attempt++;
        }

        return candidate;
    }

    /** THE THIRD CALLER OF THE SAME RULE (half 3): an attachment entry, claimed inside the export's own attachments
     *  directory. The name is the SIGNATURE first because these entries are content-addressed - the same bytes
     *  referenced by twenty notes are ONE entry - and the extension is the stored file name's own suffix, so a viewer
     *  can tell what the bytes are without opening them. */
    static String claimAttachmentEntry(Set<String> claimed, String dirPath, String signature, String extension) {
        String stem = dirPath + "/" + sanitizeName(signature, UNTITLED_ATTACHMENT_BASE) + extension;
        String candidate = stem;
        int attempt = 2;

        while (!claimed.add(candidate.toLowerCase(Locale.ROOT))) {
            candidate = stem + "-" + attempt;
            attempt++;
        }

        return candidate;
    }

    /** The suffix an attachment entry carries: the stored file name's own extension when it is a plain ASCII suffix of
     *  one to eight characters, and nothing at all when it is not - because inventing a suffix the row does not carry is
     *  the kind of invented fact this application's other halves refuse. */
    static String extensionOf(String storedFileName) {
        if (storedFileName == null) {
            return "";
        }

        int dot = storedFileName.lastIndexOf('.');
        if (dot < 0 || dot == storedFileName.length() - 1) {
            return "";
        }

        String suffix = storedFileName.substring(dot + 1);
        return suffix.matches("[A-Za-z0-9]{1,8}") ? "." + suffix : "";
    }
}
