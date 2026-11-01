package com.notenode.backend.model;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.lang.reflect.Field;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

/*
 * WHY THIS FILE EXISTS (2026-11-01, docs/P5-ITEM26-STOP-20261101-1125.md "WHAT REMAINS" item 3, your word `b` asked at
 * this stop).
 *
 * `Note.equals` and `NoteNode.equals` compared a whole row field by field, and three of those fields were read with a
 * bare `something.equals(other.something)` on columns the LIVE schema says may be NULL: `Note` read
 * `parentNotenodeId`, `createDate` and `active` that way, `NoteNode` read `createDate` and `active` (its `parentId`
 * already went through `Objects.equals`). A bare call on the left-hand side throws when that row carries no value - so
 * comparing two loaded rows was a trap the moment one of them had no creation date. Both `hashCode`s were already safe
 * (`Objects.hash`), which is why the trap sat there unnoticed.
 *
 * THE MEASUREMENT THAT SIZES IT (2026-11-01, `C:/msys64/tmp/p5_r238_ask4_columns.sql` and
 * `C:/msys64/tmp/p5_r239_ask4_nulls.sql`, `SELECT` only): `note` answers `is_nullable` YES for
 * `parent_notenode_id`, `create_date`, `active`, `last_changed_by`, `last_changed_at`, and today's data holds exactly
 * ONE note row with a NULL `create_date` (`p5row8scratch`, `b84e27e5-...`) and none with a NULL parent or a NULL
 * `active`; `notenode` answers YES for `parent_id` (one row - the root - holds NULL) and NO for a NULL `create_date`.
 * Nothing in `src/main/java` compares two entities today - the only `.contains(` in the whole main tree is
 * `service/NoteAttachmentLinkService.java:165`, on a list of signature strings, and there is no `Set<Note>` or
 * `Map<Note, …>` anywhere - so this is a trap kept out, not a bug being patched under a live caller.
 *
 * WHAT THIS CAN PROVE: that comparing two rows which differ ONLY in one of those nullable columns - one side carrying a
 * value, the other carrying nothing - answers `false` instead of throwing, in both directions, for every nullable
 * column of both entities; that a row with the whole nullable set empty still compares and still hashes; that two rows
 * identical in every field are still equal and hash alike, so the fix did not quietly turn value equality into identity
 * equality; and that a row equal to itself is still equal.
 *
 * WHAT THIS CANNOT PROVE, named rather than implied, in the idiom `CreateDateComesFromTheDatabaseTest` and
 * `TitleUniquenessRuleTest` use for their own limits: there is no database in this suite, so nothing here shows what a
 * `HashSet<Note>` would do inside a running request - it shows the shape of the comparison the moment anyone writes
 * one. It does not cover `id`, `title` or `content`, which this file leaves as bare `.equals(...)` calls because the
 * live schema answers `is_nullable` NO for all three. And a row built in Java but not yet inserted carries a NULL `id`,
 * which would throw on `id.equals(...)` for the same reason - named here, NOT fixed by your `b`, which was about the
 * nullable columns. One more thing is named and NOT changed: `active` is declared `@Column(nullable = false)` on both
 * entities while the live columns answer `is_nullable` YES - the same kind of Java claim the creation-date ruling found
 * the schema contradicting, and a separate ask.
 */
class EntityEqualsToleratesTheNullableColumnsTest {

    /** A row of its own, so nothing here reads a stored row. */
    private static final UUID ID = UUID.fromString("2f6a5f0e-3b8a-4b0e-9a63-2c1a7a3f9d01");
    private static final UUID PARENT = UUID.fromString("467e81f7-d61f-4c01-9255-7d5342fa7de9");
    private static final LocalDateTime CREATE_DATE = LocalDateTime.of(2026, 11, 1, 11, 18, 38, 996157000);
    private static final OffsetDateTime STAMP = OffsetDateTime.of(2026, 11, 1, 11, 18, 38, 990638000, ZoneOffset.ofHours(2));

    /** The columns `C:/msys64/tmp/p5_r238_ask4_columns.sql` measured as `is_nullable` YES on the live `note` table. */
    private static final List<String> NULLABLE_NOTE_FIELDS =
            List.of("parentNotenodeId", "createDate", "active", "lastChangedBy", "lastChangedAt");

    /** The same reading on the live `notenode` table. */
    private static final List<String> NULLABLE_NOTENODE_FIELDS =
            List.of("parentId", "createDate", "active", "lastChangedBy", "lastChangedAt");

    private static Note note() {
        Note note = new Note();
        note.setId(ID);
        note.setTitle("p5r240 equals probe");
        note.setContent("the body of the row");
        note.setParentNotenodeId(PARENT);
        note.setCreateDate(CREATE_DATE);
        note.setActive(Boolean.TRUE);
        note.setRevision(0L);
        note.setLastChangedBy("notenodedemo");
        note.setLastChangedAt(STAMP);
        return note;
    }

    private static NoteNode node() {
        NoteNode node = new NoteNode();
        node.setId(ID);
        node.setName("p5r240 equals probe");
        node.setParentId(PARENT);
        node.setCreateDate(CREATE_DATE);
        node.setActive(Boolean.TRUE);
        node.setRevision(0L);
        node.setLastChangedBy("notenodedemo");
        node.setLastChangedAt(STAMP);
        return node;
    }

    /** A copy of the fixture with ONE field emptied - the shape a stored row really has. */
    private static Object copyWithOneFieldEmptied(Object row, String fieldName) {
        try {
            Object copy = row.getClass().getDeclaredConstructor().newInstance();
            for (Field field : row.getClass().getDeclaredFields()) {
                if (java.lang.reflect.Modifier.isStatic(field.getModifiers())) {
                    continue;
                }
                field.setAccessible(true);
                field.set(copy, field.getName().equals(fieldName) ? null : field.get(row));
            }
            return copy;
        } catch (ReflectiveOperationException e) {
            throw new AssertionError("this file cannot build a copy of " + row.getClass().getSimpleName()
                    + " - the fixture stopped being a plain object with a no-arg constructor", e);
        }
    }

    /** Reads the comparison the way a caller would, and turns a throw into a sentence that says WHY it matters. */
    private static boolean compared(String what, Object left, Object right) {
        try {
            return left.equals(right);
        } catch (RuntimeException e) {
            throw new AssertionError(what + ": comparing two rows threw " + e.getClass().getSimpleName()
                    + " - a nullable column is being read with a bare .equals(...) on the left-hand side, which is the"
                    + " trap this file exists to keep out (`p5row8scratch` is a stored note row with no create_date)", e);
        }
    }

    /** A hash is read too: `hashCode` is what a `Set` or a `Map` key calls first, and it must not be the one that throws. */
    private static int hashed(String what, Object row) {
        try {
            return row.hashCode();
        } catch (RuntimeException e) {
            throw new AssertionError(what + ": hashing that row threw " + e.getClass().getSimpleName(), e);
        }
    }

    private static void assertToleratesANullOn(Class<?> entity, List<String> nullableFields) {
        Object full = entity == Note.class ? note() : node();
        for (String field : nullableFields) {
            Object missing = copyWithOneFieldEmptied(full, field);
            String what = entity.getSimpleName() + ": one row names `" + field + "`, the other carries nothing";
            assertEquals(false, compared(what, full, missing), what + " - the answer is NOT equal, and it must not throw");
            assertEquals(false, compared(what + " (the other way round)", missing, full),
                    what + " - the same answer in the other order");
            hashed(entity.getSimpleName() + ": the row that carries nothing in `" + field + "`", missing);
        }
    }

    @Test
    void everyNullableNoteColumnIsComparedWithoutThrowing() {
        assertToleratesANullOn(Note.class, NULLABLE_NOTE_FIELDS);
    }

    @Test
    void everyNullableFolderColumnIsComparedWithoutThrowing() {
        assertToleratesANullOn(NoteNode.class, NULLABLE_NOTENODE_FIELDS);
    }

    @Test
    void aRowWithNoCreationDateAndNoStampStillComparesAndStillHashes() {
        // The shape of `p5row8scratch`: a stored note row whose create_date is NULL and which no signed write ever stamped.
        Object bare = copyWithOneFieldEmpted(Note.class, "createDate");
        Object bare2 = copyWithOneFieldEmpted(Note.class, "createDate");
        assertEquals(true, compared("two rows both carrying no create_date and no stamp", bare, bare2),
                "two rows identical in every field are equal, whichever side the emptiness sits on");
        hashed("the bare row", bare);
        assertEquals(false, compared("a bare row against a fully stamped row", bare, note()),
                "a row with nothing in create_date is not the same row as one that names one");
    }

    @Test
    void aRowIsStillEqualToItselfAndATwinRowIsEqualToo() {
        Note note = note();
        assertEquals(true, compared("a note against itself", note, note), "identity is still equality");
        Note twin = note();
        assertEquals(true, compared("a note against a row built the same way", note, twin),
                "the fix is a null guard, not a quiet move to identity equality: two rows built field for field"
                        + " the same are still the same row to this comparison");
        assertEquals(hashed("the note", note), hashed("its twin", twin),
                "equal rows keep the same hash, which is what a Set and a Map key depend on");
        NoteNode folder = node();
        NoteNode folderTwin = node();
        assertEquals(true, compared("a folder against a folder built the same way", folder, folderTwin),
                "the folder twin is the same ruling");
        assertEquals(hashed("the folder", folder), hashed("its twin", folderTwin), "and the same hash rule");
    }

    @Test
    void aDifferentNonNullValueIsStillANonEqualRow() {
        // The guard must not have swallowed a real difference: the same column, two different values.
        Object otherDate = copyWithOneFieldEmpted(Note.class, "createDate");
        try {
            Field field = Note.class.getDeclaredField("createDate");
            field.setAccessible(true);
            field.set(otherDate, LocalDateTime.of(2026, 10, 31, 17, 0, 0, 698269000));
        } catch (ReflectiveOperationException e) {
            throw new AssertionError("this file cannot move create_date on its fixture", e);
        }
        assertEquals(false, compared("two notes whose create_date names two different moments", note(), otherDate),
                "the nullable guard tolerates an EMPTY value, it does not ignore a value that is present");
    }

    /** Builds a fixture of `entity` whose `createDate` is empty, through the same copy path the rows above use. */
    private static Object copyWithOneFieldEmpted(Class<?> entity, String fieldName) {
        return copyWithOneFieldEmptied(entity == Note.class ? note() : node(), fieldName);
    }
}
