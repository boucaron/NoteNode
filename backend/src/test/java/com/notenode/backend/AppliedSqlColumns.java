package com.notenode.backend;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * THE SHARED READER OF THE APPLIED SQL TEXTS (2026-11-11, WP-DB-2 of docs/DB-SECURITY-PLAN.md, the owner's answer `A` to
 * `ASK 158` of docs/P8-PLAN.md section 109). It is THREE METHODS moved out of
 * `model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest` (its lines 112-209, 98 LINES, where they were named 28
 * times) and put here, in the package the suite already uses for a shared test helper - `HarnessPageable.java` is the
 * precedent, and its own header gives the reason this house does not write a decision twice: "If a test hard-coded 50
 * and 200, the test would keep passing after somebody changed the file, which is the kind of green that lies."
 *
 * WHY IT MOVES AND WHY IT IS NOT COPIED A SECOND TIME. These methods read a `setup/sql/*.SQL` file as TEXT and answer
 * the column list of one table. `model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest` uses them for `public.tag`
 * and `public.note_tag`; `model/AttachmentLinkColumnsMatchTheSqlFilesThatWereAppliedTest` needs them for
 * `public.note_attachment`. Both files exist to catch ONE thing - the drift between the SQL text the owner applied and
 * the columns the entity maps - and a reader copied into each file is that same drift held in the tool instead of in the
 * schema: a script shape neither file has met yet (a wrapped CONSTRAINT block, a second table altered in one file) would
 * have to be fixed twice, and only one copy would go red. ONE reader means one place to fix and one place to be wrong.
 *
 * WHAT IS DELIBERATELY NOT MOVED: each file's OWN applied-sum (which files contributed which columns to which table)
 * and each file's own entity-side reading. Those are the claims of the files that hold them, and pulling them here would
 * put a test's conclusion in a shared helper - the opposite of what a helper is for. The three methods below read; the
 * files decide.
 *
 * WHAT IT CANNOT PROVE is the sentence every one of these files carries: it reads committed TEXT and opens nothing.
 * There is no connection here, no query, no `psql`; 0 `@SpringBootTest` and 0 `@DataJpaTest` exist in this suite, so
 * whether the LIVE table holds what those files created is the owner's `psql` reading and the boot's `ddl-auto: validate`
 * answer, and both are outside this file.
 */
public final class AppliedSqlColumns {

    private AppliedSqlColumns() {
        // a reader, not a row: nothing of this class is ever constructed
    }

    /** Walk up from the directory the build runs in (`backend/`) until the relative path resolves, so the SQL file is
     *  read as the committed TEXT the owner applied and not typed out here. A missing file is an explicit failure naming
     *  what it looked for, never a quiet pass. */
    public static String read(String label, Path relative) {
        Path start = Path.of(System.getProperty("user.dir")).toAbsolutePath();
        for (Path directory = start; directory != null; directory = directory.getParent()) {
            Path candidate = directory.resolve(relative);
            if (Files.isRegularFile(candidate)) {
                try {
                    return Files.readString(candidate, StandardCharsets.UTF_8);
                } catch (IOException unreadable) {
                    throw new AssertionError(label + " could not be read at " + candidate, unreadable);
                }
            }
        }
        throw new AssertionError(label + " was not found by walking up from " + start + " looking for " + relative
                + " - this test reads the applied script as TEXT and refuses to guess its contents");
    }

    /** The column list of one `CREATE TABLE IF NOT EXISTS public.<name> (` block, in the order the file writes it, as
     *  NAME -> TYPE TEXT. Constraint lines are skipped because they are not columns; nothing else is interpreted. */
    public static Map<String, String> columnsOf(String sql, String tableName) {
        String opener = "CREATE TABLE IF NOT EXISTS public." + tableName + " (";
        int start = sql.indexOf(opener);
        assertTrue(start >= 0, "the applied script carries no 'CREATE TABLE IF NOT EXISTS public." + tableName
                + "' block to compare against - the file was read and this is what it holds: "
                + (sql.isEmpty() ? "nothing" : sql.substring(0, Math.min(120, sql.length()))));

        int end = sql.indexOf("\n);", start);
        assertTrue(end > start, "the public." + tableName + " block is not closed where the reader expected it");

        // WHAT THE READER DOES, and why it was changed at its FIRST RUN (2026-11-09, in the file these methods came
        // from). docs/P8-PLAN.md section 45 records that only `./mvnw -o -q compile` was ever run for that act - main
        // sources only - so these rows ran for the first time when the four owed test paths were finished, and five of
        // them went red ON THEIR OWN ASSERTIONS, not on the shipping code. The applied file writes each column as NAME
        // TYPE [NOT NULL] [DEFAULT ...] on its own line and then a CONSTRAINT block whose lines WRAP: `fk_note_tag_note`
        // runs over three lines, the second starting "FOREIGN KEY" and the third "ON UPDATE NO ACTION ON DELETE CASCADE".
        // Skipping only lines that START with CONSTRAINT therefore read "foreign" and "on" as columns of public.note_tag;
        // and taking the WHOLE line as the column's type made "owner_id varchar(255) not null," fail an assertion that
        // asked for "varchar(255)". Both readings are fixed here: the column list is read UP TO the first constraint
        // line, and what is stored is the text the file writes AFTER the column name - which is where the type, the NOT
        // NULL claim and the DEFAULT live, and the three of them are what `ddl-auto: validate` reads at the boot.
        Map<String, String> columns = new LinkedHashMap<>();
        for (String raw : sql.substring(start + opener.length(), end).split("\n")) {
            String line = raw.trim();
            if (line.isEmpty() || line.startsWith("--")) {
                continue;
            }
            String upper = line.toUpperCase(Locale.ROOT);
            if (upper.startsWith("CONSTRAINT") || upper.startsWith("PRIMARY KEY") || upper.startsWith("UNIQUE")
                    || upper.startsWith("FOREIGN KEY") || upper.startsWith("REFERENCES") || upper.startsWith("CHECK")
                    || upper.startsWith("ON ")) {
                break;
            }
            String[] parts = line.split("\\s+");
            String after = String.join(" ", java.util.Arrays.copyOfRange(parts, 1, parts.length))
                    .toLowerCase(Locale.ROOT).trim();
            columns.put(parts[0].toLowerCase(Locale.ROOT),
                    after.endsWith(",") ? after.substring(0, after.length() - 1).trim() : after);
        }
        assertFalse(columns.isEmpty(), "no column of public." + tableName + " was read out of the script");
        return columns;
    }

    /** THE COLUMNS A LATER APPLIED FILE ADDS to a table an earlier file created, NAME -> TYPE TEXT, read the same way as
     *  the created list - out of the script's own text and not typed out here. What it looks for is the shipped shape: an
     *  `ALTER TABLE ... public.<table>` line that names the table, followed by `ADD COLUMN IF NOT EXISTS NAME TYPE ...`
     *  lines. The target is remembered per ALTER block so a file that alters two tables cannot hand this reader the wrong
     *  table's columns, and a table no ALTER touches answers an EMPTY map rather than being skipped quietly - which is
     *  the half that pins `public.note_tag` gaining no counter in `p8_32`, and the half that will refuse a
     *  `public.note_attachment` that gained its flag nowhere. */
    public static Map<String, String> addedColumnsOf(String sql, String tableName) {
        Map<String, String> added = new LinkedHashMap<>();
        String alterNamesThisTable = null;
        for (String raw : sql.split("\n")) {
            String line = raw.trim();
            if (line.isEmpty() || line.startsWith("--")) {
                continue;
            }
            String lower = line.toLowerCase(Locale.ROOT);
            if (lower.startsWith("alter table")) {
                alterNamesThisTable = lower.contains("public." + tableName.toLowerCase(Locale.ROOT))
                        ? tableName : null;
                continue;
            }
            if (alterNamesThisTable == null || !lower.startsWith("add column if not exists ")) {
                continue;
            }
            String[] parts = line.substring("ADD COLUMN IF NOT EXISTS ".length()).split("\\s+");
            String after = String.join(" ", java.util.Arrays.copyOfRange(parts, 1, parts.length))
                    .toLowerCase(Locale.ROOT).trim();
            added.put(parts[0].toLowerCase(Locale.ROOT),
                    after.endsWith(";") ? after.substring(0, after.length() - 1).trim() : after);
        }
        return added;
    }
}
