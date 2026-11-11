package com.notenode.backend.model;

import static com.notenode.backend.AppliedSqlColumns.addedColumnsOf;
import static com.notenode.backend.AppliedSqlColumns.columnsOf;
import static com.notenode.backend.AppliedSqlColumns.read;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import org.junit.jupiter.api.Test;

import jakarta.persistence.Column;
import jakarta.persistence.Table;

/*
 * WP-DB-2 OF docs/DB-SECURITY-PLAN.md (2026-11-11), THE TEST FILE THE OWNER RULED VERBATIM "2 yes" FOR AND THAT WAS NOT
 * WRITTEN UNTIL THIS ACT. Its shape is the committed precedent in this same package,
 * `TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest` (753 lines before this act, 15 `@Test`), applied to the ONE
 * table this workstream changed: `public.note_attachment`.
 *
 * WHAT IT IS FOR, in one line: it is the file that goes RED if the Java half of WP-DB-2 lands before the column does, or
 * the column lands and the mapping never follows it. The ordering fact the migration's own header argues
 * -- `application.yaml:70` is `ddl-auto: validate`, which refuses a MAPPED column the database does not have and says
 * NOTHING about a column the entity does not map -- has no live test behind it, because every repository in `src/test`
 * is a mock and DOOR A (a real database under test) is closed and ruled "4 after". A comparison of two committed texts is the honest
 * stand-in for a schema this hand is not allowed to open: it is not the live table, it is the pair of texts that must
 * agree, and a boot would be the first to read the agreement if this file did not.
 *
 * WHAT IT COMPARES: the APPLIED SUM of `public.note_attachment` -- the three columns that
 * `setup/sql/p5_18_attachmentLinksOnNotes.SQL` created at its lines 86-90 (`note_id`, `sha256_signature`,
 * `created_at`) PLUS the one column `setup/sql/attachmentActiveFlag.SQL` ALTERed onto the same table at its lines 69-70
 * (`active boolean NOT NULL DEFAULT true`, APPLIED BY THE OWNER'S HAND at 20:14 and finished by his hand at 20:18, his
 * census answering FOUR columns with `active` `not_null t` / `default true`) -- against the columns
 * `model/NoteAttachmentLink` maps, read off its own annotations and never typed by hand here. THE SUM AND NOT THE FIRST SCRIPT, for the reason the precedent
 * states: the mapping is validated against the table as it is TODAY, not as it was the day it was made.
 *
 * THE THREE READERS ARE SHARED, AND THAT WAS HIS RULING AND NOT THIS FILE'S CHOICE. `read` / `columnsOf` /
 * `addedColumnsOf` stand in `com.notenode.backend.AppliedSqlColumns` and are static-imported here, on the owner's answer
 * `A` to `ASK 158` of docs/P8-PLAN.md section 109: copying a second copy of a reader into a second file is the drift
 * these two files exist to catch, held in the tool instead of in the schema. WHAT IS NOT SHARED stays unshared on
 * purpose: the applied-sum below (which file contributed which column to `public.note_attachment`) is THIS file's own
 * conclusion, and a shared helper must not carry a test's conclusion.
 *
 * WHAT IT DELIBERATELY DOES NOT CLAIM, and the sentence that keeps the rest honest: it does not claim the LIVE table has
 * the column (only his `psql` and the backend's own boot read that, and the migration's own census queries are the tool
 * for it), it does not claim any GRANT is right (0 test of this suite reads a privilege, and `ddl-auto: validate` checks
 * none), and it does not claim a marked row behaves as the owner's word `T1` rules (that is a live reading on a restarted
 * backend, and `e2e/uploadInsert.spec.ts` is the net for it). It claims agreement between two texts this repository owns,
 * and it refuses to guess either of them.
 */
class AttachmentLinkColumnsMatchTheSqlFilesThatWereAppliedTest {

    private static final Path LINK_TABLE_SQL = Path.of("setup", "sql", "p5_18_attachmentLinksOnNotes.SQL");
    private static final Path LINK_ACTIVE_SQL = Path.of("setup", "sql", "attachmentActiveFlag.SQL");

    /** THE COLUMN LIST `public.note_attachment` ANSWERS TODAY: `p5_18`'s CREATE block, then the one column
     *  `attachmentActiveFlag.SQL` added, in the order the files were run -- which is the order his own hand ran them in
     *  (STEP 1 at 20:13 for the role, STEP 3 at 20:14 for this column), and the order `setup/sql/script.bat` carries
     *  them in for a database built from zero (`p5_18` far above, the flag block last before the final connect). */
    private static Map<String, String> linkColumnsAsApplied() {
        Map<String, String> asApplied = new LinkedHashMap<>(columnsOf(
                read("setup/sql/p5_18_attachmentLinksOnNotes.SQL", LINK_TABLE_SQL), "note_attachment"));
        asApplied.putAll(addedColumnsOf(read("setup/sql/attachmentActiveFlag.SQL", LINK_ACTIVE_SQL), "note_attachment"));
        return asApplied;
    }

    /** THE COLUMNS THE ENTITY MAPS, read off its own annotations exactly as the precedent reads the tag entities --
     *  a column list typed here would be the drift this file exists to catch. */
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

    /** THE MAIN ROW: the applied sum and the mapping name THE SAME COLUMNS and nothing else. It was true at THREE before
     *  WP-DB-2 (the pair and its first-written stamp) and it is true at FOUR only when BOTH halves have moved -- the
     *  script he applied and the mapping this hand wrote. If one half lands without the other this row goes red and NAMES
     *  which side it found, which is the whole reason the two texts are read instead of asserted from memory. */
    @Test
    void linkMapsExactlyTheColumnsTheAppliedFilesCreatedAndAddsNothingOfItsOwn() {
        Map<String, String> applied = linkColumnsAsApplied();
        Map<String, Field> mapped = mappedColumnsOf(NoteAttachmentLink.class);

        assertEquals(applied.keySet(), mapped.keySet(), "public.note_attachment and model/NoteAttachmentLink must name"
                + " the same columns - the applied scripts say " + applied.keySet() + " and the mapping says "
                + mapped.keySet() + "; the script moves by his hand and the mapping moves by this repository's, and the"
                + " two are trusted only when they arrive in the same act");
        assertTrue(applied.containsKey("note_id") && applied.containsKey("sha256_signature")
                && applied.containsKey("created_at"),
                "the three columns `p5_18` created are still the three the reader finds - 0 column of the original"
                        + " table was renamed or dropped by this workstream");
    }

    /** THE FLAG JOINS THE COLUMNS AND STAYS OUTSIDE WHAT MAKES A LINK ITSELF. `model/NoteAttachmentLink`'s `equals` and
     *  `hashCode` cover `noteId` and `sha256Signature` only -- the pair that IS the row, and the pair
     *  `p5_18`'s `CONSTRAINT pk_note_attachment PRIMARY KEY (note_id, sha256_signature)` names -- and `created_at` has
     *  always been outside identity. `active` changes WHETHER the note carries the link and never WHICH link it is,
     *  which is the ruling this act must not blur, and `model/CompositeKeyClassesMirrorTheEntitysOwnIdFieldsTest` is
     *  where the pair key itself is pinned. */
    @Test
    void theMarkedFlagJoinsTheColumnsAndStaysOutsideWhatMakesALinkItself() {
        Map<String, Field> mapped = mappedColumnsOf(NoteAttachmentLink.class);

        assertTrue(mapped.containsKey("active"),
                "the marked form needs its column mapped or the boot refuses it -- `ddl-auto: validate` reads the"
                        + " mapping against the table his hand built");
        assertEquals(4, mapped.size(), "four columns today: the pair, the moment the pair was first written, and the flag");

        Column flag = mapped.get("active").getAnnotation(Column.class);
        assertNotNull(flag, "the flag arrives as a mapped column and not as a transient field");
        assertTrue(flag.updatable(),
                "the flag is the ONE field of this row that may change -- `deactivateAllForNote` and"
                        + " `reactivateNamedForNote` change it, and `NoteAttachmentLinkService#syncNote` refuses to let"
                        + " any other writer change it");
        assertTrue(!mapped.get("note_id").getAnnotation(Column.class).updatable()
                        && !mapped.get("sha256_signature").getAnnotation(Column.class).updatable(),
                "and the pair that IS the identity stays `updatable = false`: changing which note or which file a pair"
                        + " names is the same as deleting it and writing another, which this application does only"
                        + " through the statements that say so");
    }

    /** THE APPLIED SCRIPT SAYS `NOT NULL DEFAULT true` AND THE ENTITY SAYS `nullable = false`. THE PAIR OF CLAIMS IS WHAT
     *  MAKES A ROW WRITTEN BY THE APPLICATION COME OUT ACTIVE, and this row refuses one side drifting from the other in
     *  silence. WHAT IT CANNOT CHECK IS NAMED RATHER THAN SKIPPED: the Java-side `private boolean active = true`
     *  initialisation -- the half that stops Hibernate sending an implicit `false` and writing an INACTIVE link for a
     *  note that really carries the file -- is not readable out of a SQL text, and it is pinned in the model's own
     *  header and in `service/NoteAttachmentLinkServiceTest`, not here. */
    @Test
    void theFlagArrivesNotNullAndDefaultedTrueInTheScriptItWasAppliedFrom() {
        Map<String, String> added = addedColumnsOf(read("setup/sql/attachmentActiveFlag.SQL", LINK_ACTIVE_SQL),
                "note_attachment");

        assertEquals(Map.of("active", "boolean not null default true"), added,
                "exactly ONE column was ALTERed onto public.note_attachment, and the file names it in one shape - the"
                        + " census answer his own run gave (4 columns, `active` not_null t, default true) is the live"
                        + " reading of this same line, not something this file can take");
        assertTrue(!mappedColumnsOf(NoteAttachmentLink.class).get("active").getAnnotation(Column.class).nullable(),
                "the mapping says `nullable = false` where the script says NOT NULL - one side drifting from the other"
                        + " is the shape `ddl-auto: validate` is the first to meet at a boot this hand does not run");
    }
}
