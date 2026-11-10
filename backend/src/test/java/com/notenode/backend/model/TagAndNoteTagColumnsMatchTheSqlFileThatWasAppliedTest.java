package com.notenode.backend.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.notenode.backend.exception.TagCapExceededException;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/*
 * P8 line 899 stage 1 (2026-11-09): THE ONE OFFLINE READING OF THE APPLIED TAG SCHEMA THIS REPOSITORY CAN TAKE, and it
 * exists because the honest reading is not available. docs/P8-PLAN.md section 44 says it plainly: the live tables,
 * constraints, functions and triggers are known to this repository ONLY through that section and the owner's own pasted
 * run output, `psql` is not on this hand's PATH, and a connection was never taken. So the one thing this act CAN prove
 * without a database is the pair that a boot would otherwise be the first to read: whether the mapping this code ships
 * names the same columns, in the same widths and the same types, as the SQL text the owner actually ran.
 *
 * WHAT IS COMPARED, in one sentence each: the SQL file's `CREATE TABLE` column list against the entity's mapped fields,
 * column NAME for NAME and width for WIDTH and type for TYPE; the composite key class against its entity's own `@Id`
 * field names, which is the failure `model/CompositeKeyClassesMirrorTheEntitysOwnIdFieldsTest` already guards for the
 * two committed key classes and which fails at boot and not in a test; and the two guard NAMES of `p8_31` plus the cap
 * sentence the application quotes, against the text of that file.
 *
 * WHY THE SQL FILE IS READ AS TEXT FROM THE WORKING TREE and not typed out here: a list typed into a test is the same
 * kind of drift this file exists to catch. The two paths are found by walking up from the directory the build runs in
 * (`backend/`) to the repository root, and a missing file is an explicit failure naming what it looked for, not a quiet
 * pass. The file read is the committed text of the script the owner applied - `setup/sql/p8_30_tagsAndTheirLinks.SQL`
 * and `setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL`, both committed before he ran them and both unchanged
 * since.
 *
 * WHAT THIS CANNOT PROVE, and it is the sentence that keeps the rest honest: it cannot prove that the live database
 * holds what those files created. Section 44 records the owner's run and its verification answer (2 tables, 9 tag
 * constraints, 3 note_tag constraints, 1 index, 2 functions, 2 triggers, 0 tags, 0 links) and this file does not
 * re-take any of it - there is no connection here, no query and no `psql`. It also cannot prove that Hibernate accepts
 * the mapping: nothing in `./mvnw -o test` opens a persistence unit (0 `@SpringBootTest`, 0 `@DataJpaTest`), so the
 * acceptance is a boot fact and the boot is the owner's restart. WHAT IT DOES CATCH is the drift between two texts this
 * repository owns - the script and the model - which is exactly the failure that made the 2026-10-30 folder-tree
 * reading of `repository/NativeReadProjectionTest` necessary.
 *
 * WHAT MOVED IN THIS FILE ON 2026-11-10 (`P8` STAGE B, the owner's word, verbatim: "Restore yes, using the revision
 * scheme too, uniform technique"), said here because the file's own reading of "the applied file" is now a READING OF
 * THREE FILES and not one. `public.tag` was created by `p8_30` with SEVEN columns and it answers EIGHT today, because
 * the owner applied `setup/sql/p8_32_revisionOnTags.SQL` by his own hand and that file ADDS `revision bigint NOT NULL
 * DEFAULT 0` to a table it does not create. A comparison of the mapping against the CREATE TABLE alone would therefore
 * have gone red on the SHIPPING side being right and the TEST side being stale - the exact shape this file exists to
 * catch, arriving from the direction it was written to look at. The CREATE TEXT of `p8_30` is not edited here and is
 * still compared as it was written, because it is still the text the owner ran; what the comparison now reads is that
 * text PLUS the columns the later applied file adds to the same table, and the row
 * `theEighthTagColumnArrivesFromTheThirdAppliedFileAndNotFromTheFirst` is what pins which file contributed which.
 *
 * AND THE READING IS NOW OF FOUR FILES (`P8` STAGE D, 2026-11-10, docs/P8-PLAN.md section 63; the owner's words,
 * verbatim: "Yes a counter is needed on the note_tag to align with notes/nodes", then "Follow recommendation").
 * {@code setup/sql/p8_33_revisionOnNoteTag.SQL} - written by this hand, applied by his hand - put the same column on
 * {@code public.note_tag}, which {@code p8_30} created with TWO and which his own verification answers at THREE today
 * (`note_id`, `tag_id`, `revision`). The same rule the stage-B paragraph above wrote for `public.tag` now runs for the
 * link table: the mapping is compared against the APPLIED SUM and not against the CREATE TABLE of the day the table was
 * made, because `ddl-auto: validate` reads the mapping against the live table. Which file contributed which column is
 * pinned by `theThirdNoteTagColumnArrivesFromTheFourthAppliedFileAndNotFromTheFirst`, and `p8_30`'s CREATE text is still
 * compared exactly as it was run.
 *
 * AND THE READING IS NOW OF FIVE FILES (2026-11-10, `P8` STAGE E, docs/P8-PLAN.md section 67; the owner's words, verbatim:
 * "4. Align with notes/nodes", then his own hand running `setup/sql/p8_34_activeFlagOnTagLinks.SQL`). {@code
 * public.note_tag} answers FOUR columns today - `p8_30`'s pair, `p8_33`'s counter and `p8_34`'s {@code active} (his own
 * pasted verification answered {@code note_id, tag_id, revision, active}, 3 links and 0 marked links) - and {@code p8_34}
 * is the first file of this schema that does TWO things in one run: it ALTERs a column onto a table it does not create,
 * exactly as `p8_32` and `p8_33` did, AND it replaces the BODY of a function an earlier file created, without touching the
 * trigger that already points at it. A NEW QUESTION THEREFORE ARRIVES in this file, and
 * `theFifthAppliedFileReplacesTheCapGuardsBodyAndKeepsTheSentenceThisApplicationQuotes` is where it is asked: when the
 * live body of the five-per-note guard no longer comes from the file this application quotes its refusal sentence from,
 * that sentence still has to be found in the file that replaced it, byte for byte. `p8_30`, `p8_31`, `p8_32` and `p8_33`
 * are read here exactly as they were run.
 */
class TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest {

    private static final Path TAG_SQL = Path.of("setup", "sql", "p8_30_tagsAndTheirLinks.SQL");
    private static final Path GUARD_SQL = Path.of("setup", "sql", "p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL");
    // THE THIRD APPLIED FILE (2026-11-10). Read the same way as the other two: as TEXT, from the working tree, by
    // walking up to the repository root. It is the file that put `revision` on `public.tag`, applied by the owner's
    // hand and recorded in docs/P8-PLAN.md section 60 with his own pasted verification answer.
    private static final Path REVISION_SQL = Path.of("setup", "sql", "p8_32_revisionOnTags.SQL");
    // THE FOURTH APPLIED FILE (2026-11-10, `P8` STAGE D). Read the same way as the other three: as TEXT, from the
    // working tree, by walking up to the repository root. It is the file that put `revision` on `public.note_tag`,
    // applied by the owner's hand and recorded in docs/P8-PLAN.md section 62 with his own pasted verification answer
    // (3 link rows, all at 0).
    private static final Path LINK_REVISION_SQL = Path.of("setup", "sql", "p8_33_revisionOnNoteTag.SQL");
    // THE FIFTH APPLIED FILE (2026-11-10, `P8` STAGE E, the owner's word "4. Align with notes/nodes" of docs/P8-PLAN.md
    // section 67, APPLIED BY HIS HAND - every live answer quoted from it below is his pasted output and not a reading this
    // file took). Read the same way as the other four: as TEXT, from the working tree, by walking up to the root.
    private static final Path LINK_ACTIVE_SQL = Path.of("setup", "sql", "p8_34_activeFlagOnTagLinks.SQL");

    private static String read(String label, Path relative) {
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
    private static Map<String, String> columnsOf(String sql, String tableName) {
        String opener = "CREATE TABLE IF NOT EXISTS public." + tableName + " (";
        int start = sql.indexOf(opener);
        assertTrue(start >= 0, "the applied script carries no 'CREATE TABLE IF NOT EXISTS public." + tableName
                + "' block to compare against - the file was read and this is what it holds: "
                + (sql.isEmpty() ? "nothing" : sql.substring(0, Math.min(120, sql.length()))));

        int end = sql.indexOf("\n);", start);
        assertTrue(end > start, "the public." + tableName + " block is not closed where the reader expected it");

        // WHAT THE READER DOES, and why it was changed at this file's FIRST RUN (2026-11-09). docs/P8-PLAN.md section 45
        // records that only `./mvnw -o -q compile` was ever run for this act - main sources only - so these rows ran for
        // the first time when the four owed test paths were finished, and five of them went red ON THEIR OWN
        // ASSERTIONS, not on the shipping code. The applied file writes each column as NAME TYPE [NOT NULL] [DEFAULT
        // ...] on its own line and then a CONSTRAINT block whose lines WRAP: `fk_note_tag_note` runs over three lines,
        // the second starting "FOREIGN KEY" and the third "ON UPDATE NO ACTION ON DELETE CASCADE". Skipping only lines
        // that START with CONSTRAINT therefore read "foreign" and "on" as columns of public.note_tag; and taking the
        // WHOLE line as the column's type made "owner_id varchar(255) not null," fail an assertion that asked for
        // "varchar(255)". Both readings are fixed here: the column list is read UP TO the first constraint line, and
        // what is stored is the text the file writes AFTER the column name - which is where the type, the NOT NULL claim
        // and the DEFAULT live, and the three of them are what `ddl-auto: validate` reads at the boot.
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
     *  the created list - out of the script's own text and not typed out here. What it looks for is the shipped shape:
     *  an `ALTER TABLE ... public.<table>` line that names the table, followed by `ADD COLUMN IF NOT EXISTS NAME TYPE
     *  ...` lines. The target is remembered per ALTER block so a file that alters two tables cannot hand this reader
     *  the wrong table's columns, and a table no ALTER touches answers an EMPTY map rather than being skipped quietly -
     *  which is the half that pins `public.note_tag` gaining no counter in `p8_32`. */
    private static Map<String, String> addedColumnsOf(String sql, String tableName) {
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

    /** THE COLUMN LIST public.tag ANSWERS TODAY, which is not the CREATE TABLE of the day the table was made. A table a
     *  later applied file alters has a column list that is the sum of the files, in the order they were run - the same
     *  fact `information_schema` answered the owner when his run listed `public.tag` at EIGHT columns, `revision` last
     *  (docs/P8-PLAN.md section 60). The mapping is compared against THAT list, because `ddl-auto: validate` reads the
     *  mapping against the live table and not against the first script. */
    private static Map<String, String> tagColumnsAsApplied() {
        Map<String, String> asApplied = new LinkedHashMap<>(
                columnsOf(read("setup/sql/p8_30_tagsAndTheirLinks.SQL", TAG_SQL), "tag"));
        asApplied.putAll(addedColumnsOf(read("setup/sql/p8_32_revisionOnTags.SQL", REVISION_SQL), "tag"));
        return asApplied;
    }

    /** THE COLUMN LIST public.note_tag ANSWERS TODAY, built the same way: `p8_30`'s two-column CREATE block plus the
     *  one column `p8_33` ALTERed onto that same table (`p8_32` touches neither). It exists for the same reason
     *  {@link #tagColumnsAsApplied} does - the live table is the thing `ddl-auto: validate` compares the mapping against,
     *  and a comparison against the first file alone is the stale reading this file was written to refuse. */
    private static Map<String, String> noteTagColumnsAsApplied() {
        Map<String, String> asApplied = new LinkedHashMap<>(
                columnsOf(read("setup/sql/p8_30_tagsAndTheirLinks.SQL", TAG_SQL), "note_tag"));
        asApplied.putAll(addedColumnsOf(read("setup/sql/p8_33_revisionOnNoteTag.SQL", LINK_REVISION_SQL), "note_tag"));
        // THE FIFTH APPLIED FILE JOINS THE SUM (2026-11-10, `P8` STAGE E), in the order he ran the files: pair, counter,
        // flag. Read by the SAME reader that read `p8_32` and `p8_33`, so nothing in this sum is typed out by hand.
        asApplied.putAll(addedColumnsOf(read("setup/sql/p8_34_activeFlagOnTagLinks.SQL", LINK_ACTIVE_SQL), "note_tag"));
        return asApplied;
    }

    /** The columns the ENTITY maps, read off its own annotations and never typed by hand here. */
    private static Map<String, Field> mappedColumnsOf(Class<?> entity) {
        Table table = entity.getAnnotation(Table.class);
        assertNotNull(table, entity.getSimpleName() + " must name the table it maps");

        Map<String, Field> mapped = new LinkedHashMap<>();
        for (Field field : entity.getDeclaredFields()) {
            if (field.isSynthetic() || Modifier.isStatic(field.getModifiers())
                    || Modifier.isTransient(field.getModifiers())) {
                continue;
            }
            Column column = field.getAnnotation(Column.class);
            String name = column != null && !column.name().isEmpty() ? column.name() : field.getName();
            mapped.put(name.toLowerCase(Locale.ROOT), field);
        }
        return mapped;
    }

    // ------------------------------------------------------------- the columns, name for name and width for width

    /** RE-POINTED 2026-11-10 BY `P8` STAGE B: the left-hand list is now the APPLIED SUM (seven columns from `p8_30`
     *  plus `revision` from `p8_32`) and not the CREATE list alone. The assertion itself - the two key sets must be
     *  equal, name for name - is the one this row has always made; only the side holding the script moved, and it moved
     *  because the shipping model gained the column the owner's own hand gave the table. */
    @Test
    void tagMapsExactlyTheColumnsTheAppliedFileCreatedAndNothingElse() {
        Map<String, String> created = tagColumnsAsApplied();
        Map<String, Field> mapped = mappedColumnsOf(Tag.class);

        assertEquals(created.keySet(), mapped.keySet(), "public.tag and model/Tag must name the same columns - the"
                + " script says " + created.keySet() + " and the mapping says " + mapped.keySet());
    }

    /** RE-POINTED 2026-11-10 BY `P8` STAGE D: the left-hand side is the APPLIED SUM of the link table (two columns from
     *  `p8_30` plus `revision` from `p8_33`) and not its CREATE block alone - the same move the row above records for
     *  `public.tag`, arriving for the same reason. The assertion itself is the one this row has always made.
     *
     *  RE-POINTED AGAIN 2026-11-10 BY `P8` STAGE E, and the assertion did not have to move for it: the applied sum now
     *  carries {@code active} from `p8_34` as well, and `model/NoteTag` mapped that column before this file was run, so
     *  both sides moved together. The count that DID move in this file is under
     *  `theThirdNoteTagColumnArrivesFromTheFourthAppliedFileAndNotFromTheFirst` (three mapped columns -> four), and the
     *  flag's own provenance is pinned by the new row `theFourthNoteTagColumnArrivesFromTheFifthAppliedFileAndNotFromThe
     *  CounterFile` - so a drift between a script and a mapping is answered with the name of a file and not a guess. */
    @Test
    void noteTagMapsExactlyTheColumnsTheAppliedFileCreatedAndNothingElse() {
        Map<String, String> created = noteTagColumnsAsApplied();
        Map<String, Field> mapped = mappedColumnsOf(NoteTag.class);

        assertEquals(created.keySet(), mapped.keySet(), "public.note_tag and model/NoteTag must name the same columns."
                + " A column on one side and not the other is the live failure NativeReadProjectionTest exists for: the"
                + " script says " + created.keySet() + " and the mapping says " + mapped.keySet());
    }

    /** THE WIDTHS AND THE TYPES, one column at a time, because a name that matches and a width that does not is a boot
     *  failure under `ddl-auto: validate` and not a test failure. The script's own text is the source: `varchar(255)`
     *  against the mapping's declared `length`, `uuid` against a `UUID` field, `boolean` against a `Boolean`,
     *  `timestamp` against the `LocalDateTime` this repository already uses for `note.create_date`. */
    @Test
    void everyTagColumnCarriesTheWidthAndTheJavaTypeTheScriptImplies() {
        Map<String, String> created = tagColumnsAsApplied();
        Map<String, Field> mapped = mappedColumnsOf(Tag.class);

        assertTrue(created.get("owner_id").startsWith("varchar(255)"), "the applied script writes owner_id as"
                + " varchar(255), the type p5_23 and p5_29 give every owner column of this schema: "
                + created.get("owner_id"));
        assertTrue(created.get("owner_id").contains("not null"), "and NOT NULL, which is the reading section 43 gives"
                + " for why a tag's owner is not nullable when note.owner_id was ADDED nullable: 18 stored note rows had"
                + " to be backfilled first, and a tag table starts with 0 rows");
        assertEquals(255, mapped.get("owner_id").getAnnotation(Column.class).length());
        assertEquals(String.class, mapped.get("owner_id").getType());

        assertTrue(created.get("name").startsWith("varchar(64)"), "a tag name is the column's own 64 and TagService"
                + " refuses longer rather than shortening");
        assertTrue(created.get("name").contains("not null"));
        assertEquals(64, mapped.get("name").getAnnotation(Column.class).length());

        assertTrue(created.get("color_day").startsWith("varchar(7)"), "one face is a # plus six characters, and the"
                + " column is exactly seven wide");
        assertFalse(created.get("color_day").contains("not null"), "and each face is NULLABLE - the plain outlined chip"
                + " of the ruling is a row carrying neither");
        assertEquals(7, mapped.get("color_day").getAnnotation(Column.class).length());
        assertTrue(created.get("color_night").startsWith("varchar(7)"));
        assertFalse(created.get("color_night").contains("not null"));
        assertEquals(7, mapped.get("color_night").getAnnotation(Column.class).length());

        assertTrue(created.get("id").startsWith("uuid"), "tag.id is a uuid column");
        assertTrue(created.get("id").contains("not null") && created.get("id").contains("default gen_random_uuid()"),
                "the column's OWN default is a database default, kept for the half this application does not do - a"
                        + " hand-written INSERT in SQL - which is model/Tag's own reading of why Java generates the"
                        + " identifier as well");
        assertEquals(UUID.class, mapped.get("id").getType());
        assertNotNull(mapped.get("id").getAnnotation(Id.class), "and the mapping names it the identifier");
        assertNotNull(mapped.get("id").getAnnotation(GeneratedValue.class), "which this application generates in Java,"
                + " the way Note.id and NoteNode.id do. ddl-auto: validate reads NEITHER the default nor the generator,"
                + " so this pairing is a shape pinned so a later hand cannot swap one side for the other quietly");

        assertTrue(created.get("active").startsWith("boolean"), "tag.active is a boolean column");
        assertTrue(created.get("active").contains("not null") && created.get("active").contains("default true"),
                "NOT NULL with a database default of true - the pairing the `a + pin` ruling of 2026-11-01 and"
                        + " setup/sql/p5_22_activeBecomesNotNull.SQL established for note.active and notenode.active,"
                        + " built in from the start here instead of migrated to");
        assertEquals(Boolean.class, mapped.get("active").getType());

        assertTrue(created.get("create_date").startsWith("timestamp"), "tag.create_date is a timestamp column, the"
                + " same spelling note.create_date has - `timestamp without time zone`, which is why the field is a"
                + " LocalDateTime and not an OffsetDateTime; a mismatch on that pair is a boot failure and not a test"
                + " failure");
        assertTrue(created.get("create_date").contains("not null")
                && created.get("create_date").contains("default current_timestamp"),
                "the database owns the time - docs/P5-PLAN.md section 2 item 28, the ruling model/CreateDateComesFrom"
                        + "TheDatabaseTest pins for Note and NoteNode and which Tag maps the same way");
        assertEquals(LocalDateTime.class, mapped.get("create_date").getType());
    }

    @Test
    void noteTagIsMappedWithThePairAsItsIdentifierAndNeitherHalfUpdatable() {
        Map<String, String> created = columnsOf(read("setup/sql/p8_30_tagsAndTheirLinks.SQL", TAG_SQL), "note_tag");
        Map<String, Field> mapped = mappedColumnsOf(NoteTag.class);

        assertTrue(created.get("note_id").startsWith("uuid") && created.get("note_id").contains("not null"),
                "note_id is a NOT NULL uuid and half of the primary key");
        assertTrue(created.get("tag_id").startsWith("uuid") && created.get("tag_id").contains("not null"),
                "and so is tag_id. Neither half is nullable, which is what the empty-half rows of"
                        + " TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest stand on: a key half can"
                        + " hold nothing only in a class built in Java, never in a row of this table");
        for (String half : new String[] { "note_id", "tag_id" }) {
            Field field = mapped.get(half);
            assertNotNull(field.getAnnotation(Id.class), half + " must be one of the two halves of the identifier");
            assertTrue(field.getAnnotation(Column.class).updatable() == false, "a link row is never EDITED - which"
                    + " half a pair names is decided by deleting one link and inserting another, and the mapping says"
                    + " so instead of leaving it to the service's good intentions");
        }
        assertNotNull(NoteTag.class.getAnnotation(jakarta.persistence.IdClass.class), "a two-column identifier is"
                + " mapped with @IdClass, the way NoteAttachmentLink and NoteAttachment are");
        assertEquals(NoteTagKey.class, NoteTag.class.getAnnotation(jakarta.persistence.IdClass.class).value());
    }

    /** THE NAME-FOR-NAME RULE OF THE KEY CLASS, the same check
     *  `model/CompositeKeyClassesMirrorTheEntitysOwnIdFieldsTest` runs for the two committed pairs. A key whose field
     *  names do not line up with the entity's `@Id` field NAMES fails when the persistence unit is built - at the boot,
     *  invisible to this suite - so comparing the two sets of names here is the honest offline substitute. */
    @Test
    void noteTagKeyMirrorsNoteTagsOwnIdFieldsNameForName() {
        Set<String> idFields = new LinkedHashSet<>();
        for (Field field : NoteTag.class.getDeclaredFields()) {
            if (field.isAnnotationPresent(Id.class)) {
                idFields.add(field.getName());
            }
        }

        Set<String> keyFields = new LinkedHashSet<>();
        for (Field field : NoteTagKey.class.getDeclaredFields()) {
            if (!Modifier.isStatic(field.getModifiers())) {
                keyFields.add(field.getName());
            }
        }

        assertFalse(idFields.isEmpty(), "a rename that deleted an @Id must not pass by comparing two empty sets");
        assertEquals(idFields, keyFields, "NoteTagKey must mirror NoteTag's @Id fields name for name - the entity says"
                + " " + idFields + " and the key says " + keyFields);
    }

    // ------------------------------------------------- the two guards of p8_31, and the sentence this code quotes

    /** THE TWO GUARDS EXIST IN THE FILE THE OWNER RAN, by name, and THE CAP NUMBER IS IN THE CAP GUARD'S OWN COUNTING
     *  LINE. Both are read out of that file's text rather than inherited from a plan section, because a rule this
     *  application quotes has to be checkable against the text it quotes from. */
    @Test
    void theTwoAppliedGuardsAreNamedInTheFileThatCreatedThemAndTheCapTheyCountIsWrittenInThatFile() {
        String guards = read("setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL", GUARD_SQL);

        // `CREATE OR REPLACE FUNCTION`, read out of the file and not assumed. Its own header says the file "IS SAFE TO
        // RUN TWICE" because each function is replaced with the same body; a bare CREATE would fail on a second run. The
        // first draft of this row asked for "CREATE FUNCTION ..." and the run answered false - the file was right and the
        // assertion was wrong, and the correction is written here rather than left in the diff.
        assertTrue(guards.contains("CREATE OR REPLACE FUNCTION public.refuse_note_tag_across_accounts()"),
                "the same-account guard of the ruling 'Tags on notes only' + 'unique per user'");
        assertTrue(guards.contains("CREATE OR REPLACE FUNCTION public.refuse_sixth_tag_per_note()"),
                "the cap guard of 'Caps agreed'");
        assertTrue(guards.contains("CREATE TRIGGER refuse_note_tag_across_accounts"), "a function is not a trigger;"
                + " the guard that runs is the trigger");
        assertTrue(guards.contains("CREATE TRIGGER refuse_sixth_tag_per_note"));
        assertTrue(guards.contains("BEFORE INSERT OR UPDATE ON public.note_tag") && guards.contains("FOR EACH ROW"),
                "both guards run BEFORE the write, one row at a time - the fact TagCapExceededException's own header"
                        + " claims when it says a refusal at a cap writes nothing, checked here instead of accepted");
        assertTrue(guards.contains("DROP TRIGGER IF EXISTS refuse_note_tag_across_accounts ON public.note_tag")
                && guards.contains("DROP TRIGGER IF EXISTS refuse_sixth_tag_per_note ON public.note_tag"),
                "each trigger is dropped before it is created, which is the reading docs/P8-PLAN.md section 44 records"
                        + " out of the owner's own run: two NOTICE lines answering 'does not exist, skipping' on a first"
                        + " run, written down there rather than passed over");
        assertTrue(guards.contains("USING ERRCODE = 'check_violation'"), "both guards answer SQLSTATE 23514, which is"
                + " the reading docs/P8-PLAN.md section 43 recorded as 'the application needs no new error path' - and"
                + " web/ApiProblemAdvice maps that state today");
        assertTrue(guards.contains(">= 5"), "the number the cap guard counts to is written in its own counting line,"
                + " and TagService's Java-side guard is pinned to the same number in service/TagServiceTest");
    }

    /** THE SENTENCE IS ONE SENTENCE. {@code TagCapExceededException} quotes the guard's own raised text so the refusal
     *  this application makes before a write and the refusal the table makes whatever any path writes read the same in
     *  two windows. The quote is checked against the file, byte for byte. */
    @Test
    void theNoteCapSentenceThisApplicationRefusesWithIsTheSentenceTheAppliedGuardRaises() {
        String guards = read("setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL", GUARD_SQL);

        assertTrue(guards.contains("'" + TagCapExceededException.NOTE_CAP_SENTENCE + "'"),
                "TagCapExceededException.NOTE_CAP_SENTENCE must be the guard's own words, because one protection with"
                        + " two voices is how a rule starts disagreeing with itself: the exception says \""
                        + TagCapExceededException.NOTE_CAP_SENTENCE + "\"");
    }

    /** THE COLOUR SPELLING THE TABLE ACCEPTS, read out of its own CHECK text. Which pairs are OFFERED is stage 2's
     *  ruling to make and this file does not pretend otherwise - the only thing compared here is the SHAPE of a face,
     *  because that is the half both the table and this application hold today. */
    @Test
    void theColourSpellingTheTableChecksIsSpelledInTheAppliedFileAsAHexPairShape() {
        String tagSql = read("setup/sql/p8_30_tagsAndTheirLinks.SQL", TAG_SQL);

        assertTrue(tagSql.contains("ck_tag_colour_pair_is_whole"), "the half-pair failure the ruling of two stored"
                + " colours opened is enforced by the table, and TagService refuses it before a statement");
        assertTrue(tagSql.contains("ck_tag_colour_day_spelling") && tagSql.contains("ck_tag_colour_night_spelling"));
        assertTrue(tagSql.contains("'^#[0-9A-Fa-f]{6}$'"), "the CHECK's own pattern, spelled IN the applied file with"
                + " its anchors. The first draft of this row asked for the pattern without them and the run answered"
                        + " false: a substring the file does not contain is a red test and not a green one. TagService's"
                        + " own Java-side pattern is pinned beside it in service/TagServiceTest, which is where a"
                        + " Java-side spelling lives");
        assertTrue(tagSql.contains("CONSTRAINT uq_tag_owner_name UNIQUE (owner_id, name)"),
                "the per-account half of 'Tag names all in uppercase unique per user', which every tag read of this act"
                        + " filters on and every tag refusal of it is written around");
        assertTrue(tagSql.contains("ON UPDATE NO ACTION ON DELETE CASCADE"),
                "the two foreign keys of public.note_tag, which model/NoteTag's own header calls a BACKSTOP for a hard"
                        + " delete this application does not do - soft delete only, never purge");
        assertFalse(tagSql.toLowerCase(Locale.ROOT).contains("color_day ~ '#aabbcc"), "no pair VALUE is a database"
                + " rule: the eight pairs are stage 2's ruling, chosen on the owner's eye, and nothing in this"
                + " repository holds them today");
    }

    // ----------------------------------- which applied file contributed which column (2026-11-10, P8 STAGE B)

    /** THE EIGHTH COLUMN, AND WHERE IT CAME FROM. This row exists so the merge above cannot hide a drift: if the sum of
     *  the applied files ever stops being the mapping, the answer must say WHICH FILE moved. `p8_30` created seven
     *  columns in the order it writes them and no counter; `p8_32` adds `revision` to that same table and touches no
     *  other table; the mapping carries eight. All three facts are read out of the three texts. */
    @Test
    void theEighthTagColumnArrivesFromTheThirdAppliedFileAndNotFromTheFirst() {
        String createdFile = read("setup/sql/p8_30_tagsAndTheirLinks.SQL", TAG_SQL);
        String addedFile = read("setup/sql/p8_32_revisionOnTags.SQL", REVISION_SQL);

        Map<String, String> created = columnsOf(createdFile, "tag");
        assertEquals(java.util.List.of("id", "owner_id", "name", "color_day", "color_night", "active", "create_date"),
                java.util.List.copyOf(created.keySet()),
                "the CREATE block of the file the owner ran first stands unchanged at seven columns - this act wrote no"
                        + " SQL and edited no applied file, and the applied texts stay what was run");
        assertFalse(created.containsKey("revision"),
                "the counter is not in the first file, so a comparison against the first file alone is the stale reading"
                        + " this row refuses");

        Map<String, String> added = addedColumnsOf(addedFile, "tag");
        assertEquals(java.util.List.of("revision"), java.util.List.copyOf(added.keySet()),
                "the third applied file adds ONE column to public.tag - `p8_32`'s own header says 'ONE COLUMN ON ONE"
                        + " TABLE' and this is that claim, read out of the act instead of taken from the header");
        assertTrue(added.get("revision").startsWith("bigint"),
                "the counter's own type, which is the same spelling `p5_17` gave public.note and public.notenode: "
                        + added.get("revision"));
        assertTrue(added.get("revision").contains("not null") && added.get("revision").contains("default 0"),
                "NOT NULL with a default of 0 - the pairing that makes the first guarded write of a tag this database"
                        + " already held an ordinary write and not a refusal: " + added.get("revision"));
        assertTrue(addedFile.contains("ALTER TABLE IF EXISTS public.tag")
                && addedFile.contains("ADD COLUMN IF NOT EXISTS revision"),
                "and it arrives by ALTER on a table it does not create, which is why the safe order was SQL first and"
                        + " Java second (docs/P8-PLAN.md section 60)");

        assertTrue(addedColumnsOf(addedFile, "note_tag").isEmpty(),
                "THE HALF THIS ACT DID NOT RULE, and it moved in the act after it rather than here: `p8_32` gives the"
                        + " counter to `public.tag` and touches no other table, which is still true as a fact about that"
                        + " file's text. THE CONSEQUENCE THIS MESSAGE USED TO DRAW from it - that the two link writes"
                        + " stay unguarded and `GET /tags/ofNotes` answers a flat pair with no number - stood for the"
                        + " stage it was written in and was ruled away on 2026-11-10 by `p8_33` and the owner's 'Follow"
                        + " recommendation' (docs/P8-PLAN.md sections 62 and 63). Read the link half in"
                        + " theThirdNoteTagColumnArrivesFromTheFourthAppliedFileAndNotFromTheFirst below, which reads"
                        + " this same file's text and says which file moved it");

        Map<String, Field> mapped = mappedColumnsOf(Tag.class);
        assertEquals(8, mapped.size(), "model/Tag maps eight columns today, and the sum of the applied files is eight:"
                + " " + mapped.keySet());
        assertTrue(mapped.containsKey("revision"), "the mapping names the column the third file added: "
                + mapped.keySet());
    }

    /** THE LINK TABLE'S COUNTER, AND WHICH FILE GAVE IT (`P8` STAGE D, 2026-11-10, docs/P8-PLAN.md section 63; the
     *  owner's words, verbatim: "Yes a counter is needed on the note_tag to align with notes/nodes" then "Follow
     *  recommendation"). THE SAME SHAPE AS THE ROW ABOVE, asked of the other table and from the other direction:
     *  `p8_30` created {@code public.note_tag} with TWO columns and still answers two in its own text; `p8_32` added a
     *  counter to `public.tag` and named no other table; `p8_33` is the file that ALTERed the counter onto the LINK
     *  table, and it is the fourth file of this schema to be read here. Every claim below is read out of those three
     *  texts and out of the mapping - no connection, no `psql`, no schema read (docs/P8-PLAN.md section 44), and what
     *  the live table answers today is the owner's own pasted verification of section 62: three columns, 3 rows, all at
     *  0.
     *
     *  THE COUNT UNDER THIS PARAGRAPH MOVED IN `P8` STAGE E AND THE MOVE IS NAMED RATHER THAN SMOOTHED. It read "three"
     *  and asserted 3, which was the true count of the stage it was written in. {@code p8_34} landed after it - his hand,
     *  his verification answering FOUR columns - so the mapping this row compares against carries the pair, the counter
     *  and the flag. The number below is read off the applied texts and the shipped mapping at this stop; the flag's own
     *  provenance is pinned in the new row after this one, so neither file's claim is folded into the other's. */
    @Test
    void theThirdNoteTagColumnArrivesFromTheFourthAppliedFileAndNotFromTheFirst() {
        String createdFile = read("setup/sql/p8_30_tagsAndTheirLinks.SQL", TAG_SQL);
        String tagCounterFile = read("setup/sql/p8_32_revisionOnTags.SQL", REVISION_SQL);
        String linkCounterFile = read("setup/sql/p8_33_revisionOnNoteTag.SQL", LINK_REVISION_SQL);

        Map<String, String> created = columnsOf(createdFile, "note_tag");
        assertEquals(java.util.List.of("note_id", "tag_id"), java.util.List.copyOf(created.keySet()),
                "the CREATE block of the file the owner ran first stands unchanged at two columns - this act wrote no"
                        + " SQL and edited no applied file, and the applied texts stay what was run");
        assertFalse(created.containsKey("revision"),
                "the counter is not in the first file, so a comparison of model/NoteTag against that file alone is the"
                        + " stale reading this row refuses - and it is the reading that passed here until this act");

        assertTrue(addedColumnsOf(tagCounterFile, "note_tag").isEmpty(),
                "the third file gave the counter to `public.tag` and named no other table, which is the fact its own"
                        + " header states and which is why `p8_33` had to be written at all");

        Map<String, String> added = addedColumnsOf(linkCounterFile, "note_tag");
        assertEquals(java.util.List.of("revision"), java.util.List.copyOf(added.keySet()),
                "the fourth applied file adds ONE column to public.note_tag - the same shape `p8_32` states for"
                        + " public.tag, and read out of the act rather than from its header: " + added.keySet());
        assertTrue(added.get("revision").startsWith("bigint"),
                "the same spelling `p5_17` gave public.note and public.notenode and `p8_32` gave public.tag, which is"
                        + " what 'align with notes/nodes' means at the column level: " + added.get("revision"));
        assertTrue(added.get("revision").contains("not null") && added.get("revision").contains("default 0"),
                "NOT NULL with a DEFAULT 0 - the pairing that made the first guarded write of the three link rows this"
                        + " database already held an ordinary write and not a refusal: " + added.get("revision"));
        assertTrue(linkCounterFile.contains("ALTER TABLE IF EXISTS public.note_tag")
                        && linkCounterFile.contains("ADD COLUMN IF NOT EXISTS revision"),
                "and it arrives by ALTER on a table it does not create, which is the order that keeps a boot honest"
                        + " under `ddl-auto: validate` (docs/P8-PLAN.md section 60's measured reason, re-proven by the"
                        + " restart of section 62)");
        assertTrue(addedColumnsOf(linkCounterFile, "tag").isEmpty(),
                "and it moves no other table: `p8_33` alters public.note_tag and nothing else, so the eight columns of"
                        + " public.tag this file reads above are untouched by it");

        Map<String, Field> mapped = mappedColumnsOf(NoteTag.class);
        assertEquals(4, mapped.size(), "model/NoteTag maps four columns today, and the sum of the applied files for"
                + " this table is four: " + mapped.keySet());
        assertTrue(mapped.containsKey("revision"), "the mapping names the column the fourth file added: "
                + mapped.keySet());
    }

    /** THE LINK FLAG, AND WHICH FILE GAVE IT (`P8` STAGE E, 2026-11-10, docs/P8-PLAN.md section 67; the owner's words,
     *  verbatim: "4. Align with notes/nodes", then his own hand running the file). THE SAME SHAPE AS THE TWO ROWS ABOVE,
     *  asked of the newest applied text: {@code p8_30} created two columns and its own text still answers two, {@code
     *  p8_33} added the counter and no flag, {@code p8_34} adds the flag and alters {@code public.note_tag} ONLY - the
     *  half that keeps the eight columns of {@code public.tag} pinned above untouched by it. Every claim below is read out
     *  of those texts and out of the shipped mapping: no connection, no `psql`, no schema read (docs/P8-PLAN.md section
     *  44), and every live answer quoted is HIS OWN pasted verification of the apply - {@code active | boolean | not_null
     *  t | default true}, {@code tables carrying an active flag 6}, {@code tables carrying a revision 4}, 3 links, 0
     *  marked links, 2 guard functions, 2 row triggers on note_tag, 0 notes over the cap either way. */
    @Test
    void theFourthNoteTagColumnArrivesFromTheFifthAppliedFileAndNotFromTheCounterFile() {
        String linkCounterFile = read("setup/sql/p8_33_revisionOnNoteTag.SQL", LINK_REVISION_SQL);
        String linkFlagFile = read("setup/sql/p8_34_activeFlagOnTagLinks.SQL", LINK_ACTIVE_SQL);

        assertFalse(addedColumnsOf(linkCounterFile, "note_tag").containsKey("active"),
                "the fourth applied file added the counter and NOTHING else, so a comparison of model/NoteTag against"
                        + " the first four files is the stale reading this row refuses: "
                        + addedColumnsOf(linkCounterFile, "note_tag").keySet());

        Map<String, String> added = addedColumnsOf(linkFlagFile, "note_tag");
        assertEquals(java.util.List.of("active"), java.util.List.copyOf(added.keySet()),
                "the fifth applied file adds ONE column to public.note_tag - the same shape `p8_32` and `p8_33` state for"
                        + " their own tables, read out of the act and not out of a header: " + added.keySet());
        assertTrue(added.get("active").startsWith("boolean"),
                "a boolean column, the spelling public.note.active and public.notenode.active have carried since"
                        + " createSchema.SQL, which is what 'align with notes/nodes' means at the column level: "
                                + added.get("active"));
        assertTrue(added.get("active").contains("not null") && added.get("active").contains("default true"),
                "NOT NULL with a DEFAULT true - the pairing p5_22 made permanent for note.active, and the one that made"
                        + " the three links this database already held come out ACTIVE with no row written and no table"
                        + " rewritten: " + added.get("active"));
        assertTrue(linkFlagFile.contains("ALTER TABLE IF EXISTS public.note_tag")
                        && linkFlagFile.contains("ADD COLUMN IF NOT EXISTS active"),
                "and it arrives by ALTER on a table it does not create, which is the order that keeps a boot honest under"
                        + " `ddl-auto: validate` (docs/P8-PLAN.md section 60's measured reason) and the reason the code"
                        + " half of this ruling could only be written AFTER his hand ran this file");
        assertTrue(addedColumnsOf(linkFlagFile, "tag").isEmpty(),
                "and it moves no other table: `p8_34` alters public.note_tag and nothing else, so the eight columns of"
                        + " public.tag pinned above stand untouched by it");

        Map<String, Field> mapped = mappedColumnsOf(NoteTag.class);
        // RE-POINTED 2026-11-10 (`P8` STAGE E, the owner's word, verbatim: "Yes"), in the first act that could RUN this
        // row at all. THE CLAIM OF THE PIN IS UNMOVED and still measures the order the applied files put the columns on
        // the table - pair, counter, flag. WHAT MOVED is the SPELLING of its expected list: `mappedColumnsOf` keys its
        // map on the MAPPED COLUMN NAME, lowercased - the same reading this file's own rows take for "the columns of
        // public.note_tag" (`note_id`, `tag_id`) and for the eight of `public.tag` (`owner_id`, `color_day`,
        // `create_date`) - and this row had typed JAVA FIELD names into a list of COLUMN names. The refusal it raised
        // was this row's own typing and not a fact about the mapping: the shipped mapping answers
        // [note_id, tag_id, revision, active], which is exactly what the row asserts.
        assertEquals(java.util.List.of("note_id", "tag_id", "revision", "active"), java.util.List.copyOf(mapped.keySet()),
                "the mapping in the order the applied files put the columns on the table - pair, counter, flag: "
                        + mapped.keySet());
    }

    /** THE CAP GUARD'S NEW BODY, AND THE SENTENCE THIS APPLICATION QUOTES. {@code p8_34} created no guard, dropped no
     *  trigger and re-created none: it replaced the BODY of `p8_31`'s {@code refuse_sixth_tag_per_note} under a trigger
     *  that already points at it, and the body it put there counts {@code nt.active}. THE READING THIS FILE HAS TO MAKE
     *  NOW, and had not had to make before this act: the sentence {@code TagCapExceededException} quotes is the sentence
     *  of the LIVE guard, and the live body is now the fifth file's. Both texts are read, the cap number is read out of
     *  the NEW body, and the original body stands quoted as the text it was - because this file reads applied scripts as
     *  they were run and not as the newest file would have written them. */
    @Test
    void theFifthAppliedFileReplacesTheCapGuardsBodyAndKeepsTheSentenceThisApplicationQuotes() {
        String originalGuard = read("setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL", GUARD_SQL);
        String replacedGuard = read("setup/sql/p8_34_activeFlagOnTagLinks.SQL", LINK_ACTIVE_SQL);

        assertTrue(replacedGuard.contains("CREATE OR REPLACE FUNCTION public.refuse_sixth_tag_per_note()"),
                "the SAME function, replaced and not added - which is why no trigger is touched: a CREATE OR REPLACE"
                        + " swaps a body under a trigger already pointing at it");
        assertFalse(replacedGuard.contains("CREATE TRIGGER") || replacedGuard.contains("DROP TRIGGER"),
                "no trigger is dropped and none is re-created by `p8_34`, which is the claim its own header makes and the"
                        + " owner's verification answered as 2 row triggers on note_tag after his run");
        assertTrue(replacedGuard.contains("AND nt.active"),
                "THE AMENDMENT ITSELF, read out of the shipped body and not from a plan: a marked link holds no slot, so"
                        + " a note whose links are all marked has room for five again");
        assertTrue(replacedGuard.contains(">= 5"),
                "and the cap NUMBER is unchanged, read out of the new body: the ruling this application quotes is five"
                        + " tags, and only WHAT IS COUNTED moved");
        assertTrue(replacedGuard.contains("'" + TagCapExceededException.NOTE_CAP_SENTENCE + "'"),
                "AND THE SENTENCE TRAVELLED WITH THE BODY: TagCapExceededException quotes the guard's own words byte for"
                        + " byte, and the file that now owns the live body raises those SAME words - otherwise the refusal"
                        + " this application makes before a write and the refusal the table makes would read differently in"
                        + " two windows: " + TagCapExceededException.NOTE_CAP_SENTENCE);
        assertFalse(originalGuard.contains("nt.active"),
                "the original body of `p8_31` counted EVERY link of the note, which is the fact `p8_34`'s own header names"
                        + " as the one thing it had to change - and that text stands here as it was run, because the"
                        + " comparison this file makes is against the scripts, all five of them, and not against a"
                        + " summary of the newest");
    }

    /** THE LINK COUNTER'S OWN MAPPING, asked on its own for the same reason the tag counter's is asked on its own above:
     *  this is the field the guarded detach compares. {@code NoteTagRepository#detachLinkOfNoteAndTag} carries
     *  {@code AND nt.revision = :expected} into its own WHERE, and a counter that may be empty is a counter that
     *  statement and {@code RevisionGuard} have nothing to compare against. */
    @Test
    void theLinkCounterIsMappedNotNullAsATypeAndAsTheColumnTheAppliedAlterAdded() throws NoSuchFieldException {
        Column column = NoteTag.class.getDeclaredField("revision").getAnnotation(Column.class);
        assertNotNull(column, "model/NoteTag.revision lost its @Column mapping, so nothing in this application claims"
                + " the NOT NULL rule public.note_tag enforces any more");
        assertEquals("revision", column.name(), "the mapping names the column the applied ALTER named and does not"
                + " rename it - the owner's word of 2026-11-10 was 'so we don't change it', on the link table as on the"
                + " tag table");
        assertFalse(column.nullable(), "nullable = false, matching the column's own NOT NULL");
        assertEquals(Long.class, NoteTag.class.getDeclaredField("revision").getType(),
                "a bigint column answered by a Long field, the pair ddl-auto: validate reads - and a Long and not a"
                        + " long, so a counter a detach was handed nothing for is nothing and not a zero this"
                        + " application invented");
        assertTrue(column.updatable(),
                "THE DIFFERENCE FROM BOTH HALVES ABOVE, pinned rather than assumed: the pair is updatable = false"
                        + " because a link row is never edited, and the counter is not, because it is the one field a"
                        + " write of this row is allowed to name. The shipped statement never UPDATES it - a DELETE"
                        + " carries no SET list - so this claim pins the mapping's permission and not a write");
        int identifierHalves = 0;
        for (Field field : NoteTag.class.getDeclaredFields()) {
            if (field.isAnnotationPresent(Id.class)) {
                identifierHalves++;
            }
        }
        assertFalse(NoteTag.class.getDeclaredField("revision").isAnnotationPresent(Id.class),
                "the counter is NOT half of the identifier: @Id stays on the two halves and on nothing else, which is"
                        + " what keeps NoteTagKey mirroring the pair");
        assertEquals(2, identifierHalves,
                "exactly two @Id fields, so a later hand that made the counter a third half of the key would break here"
                        + " before it broke the boot (docs/P8-PLAN.md section 63: the pair IS the row's identity and the"
                        + " counter is a write guard)");
    }

    /** THE LINK FLAG'S OWN MAPPING, asked on its own for the same reason the two counters above are asked on their own
     *  (`P8` STAGE E, 2026-11-10, docs/P8-PLAN.md section 67; the owner's word "4. Align with notes/nodes"): it is the
     *  field a detach SETs and a revive SETs back, and the field every link READ of this application now filters on. A
     *  `nullable` claim that slipped to true is a boot failure under `ddl-auto: validate` against a column the applied
     *  ALTER wrote NOT NULL DEFAULT true; a flag that slipped INTO the identifier would break `NoteTagKey` at the boot;
     *  and a flag that slipped into {@code NoteTag.equals} would make a detached link and a live link two rows of a table
     *  whose primary key forbids two - which is the case
     *  `model/TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest` pins from the other side. */
    @Test
    void theLinkFlagIsMappedNotNullAsATypeAndIsNotHalfOfTheIdentifier() throws NoSuchFieldException {
        Column column = NoteTag.class.getDeclaredField("active").getAnnotation(Column.class);
        assertNotNull(column, "model/NoteTag.active lost its @Column mapping, so nothing in this application claims the"
                + " NOT NULL rule public.note_tag enforces any more");
        assertEquals("active", column.name(), "the mapping names the column the applied ALTER named and does not rename"
                + " it - the flag carries the SAME name note.active, notenode.active and tag.active use, which is the"
                + " whole of 'align with notes/nodes' at the column level");
        assertFalse(column.nullable(), "nullable = false, matching the column's own NOT NULL DEFAULT true");
        assertEquals(Boolean.class, NoteTag.class.getDeclaredField("active").getType(),
                "a boolean column answered by a Boolean field, the pair ddl-auto: validate reads - and a Boolean and not"
                        + " a boolean, the way Tag.active, Note.active and NoteNode.active are spelled, so a row the"
                        + " database does not have cannot answer a confident yes or no");
        assertTrue(column.updatable(),
                "the flag IS updatable, and it is one of the two fields of this row a write may name: a detach SETs it"
                        + " FALSE and a revive SETs it TRUE, each in a guarded statement (docs/P8-PLAN.md section 67)");
        assertFalse(NoteTag.class.getDeclaredField("active").isAnnotationPresent(Id.class),
                "the flag is NOT half of the identifier, so @Id stands on the pair alone - the same rule the counter is"
                        + " held to above, and the reason a marked link and a live link of one pair are still ONE row and"
                        + " the revive can find the row it exists to bring back");
    }

    /** THE COUNTER'S OWN MAPPING, asked on its own because it is the only mapped tag field a GUARD reads. A `nullable`
     *  claim that slipped to true here would not be a style miss: `service/RevisionGuard` compares a claimed number
     *  against the stored one, and `TagRepository`'s four guarded statements carry `AND t.revision = :expected` into
     *  their own WHERE - a counter that may be empty is a counter the guard has nothing to compare against, which is
     *  the reasoning `p8_32`'s own header copies word for word from `p5_17`. */
    @Test
    void theTagCounterIsMappedNotNullAsATypeAndAsTheColumnTheAppliedAlterAdded() throws NoSuchFieldException {
        Column column = Tag.class.getDeclaredField("revision").getAnnotation(Column.class);
        assertNotNull(column, "model/Tag.revision lost its @Column mapping, so nothing in this application claims the"
                + " NOT NULL rule public.tag enforces any more");
        assertEquals("revision", column.name(), "the mapping names the column the applied ALTER named, and does not"
                + " rename it - the owner's word of 2026-11-10 was 'so we don't change it'");
        assertFalse(column.nullable(), "nullable = false, matching the column's own NOT NULL");
        assertEquals(Long.class, Tag.class.getDeclaredField("revision").getType(),
                "a bigint column answered by a Long field, the pair ddl-auto: validate reads - and a Long and not a"
                        + " long, the way dto/RevisionRequest.revision is, so a counter nobody named is nothing rather"
                        + " than a zero this application invented");
    }
}
