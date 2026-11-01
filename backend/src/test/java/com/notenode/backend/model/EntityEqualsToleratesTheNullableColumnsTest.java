package com.notenode.backend.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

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
 * nullable columns - and THAT trap is pinned too now (2026-11-01, ASK 4 of docs/P5-ITEM26-STOP-20261101-1240.md's "WHAT
 * REMAINS", your word `(a + pin)`): `id`, `title`, `content` and `name` stay bare `.equals(...)` calls, and the last two
 * tests below record that an unsaved row - a row built in Java whose `id` is still NULL - REFUSES to be compared, loudly,
 * instead of quietly answering `false` or, worse, answering `true` for two rows that do not exist yet.
 *
 * One more thing was named and NOT changed by that ruling: `active` was declared `@Column(nullable = false)` on both
 * entities while the live columns answered `is_nullable` YES - the same kind of Java claim the creation-date ruling found
 * the schema contradicting.
 *
 * THAT ASK WAS RULED `a + pin` (2026-11-01, docs/P5-ITEM26-STOP-20261101-1240.md "WHAT REMAINS" item 3): the Java claim
 * was KEPT, not dropped, and the test below pins that it stays. WHY IT WAS KEPT AND NOT CURED LIKE `create_date` was:
 * `NoteWriteRequest.java:26-30` says out loud that a body naming `"active": null` binds to a Java `null`, and
 * `NoteController.java:251` / `NoteNodeController.java:68` copy it onto the entity unconditionally - while
 * `C:/msys64/tmp/p5_r264_ask3_active.sql` measured both live columns as `is_nullable` YES with default `true`, enforcing
 * nothing. Dropping the claim (option `b`) would have removed the only guard to gain a description.
 *
 * **AND THEN YOU CURED IT THE OTHER WAY, 2026-11-01 ~13:3x, on your words "this is an incomplete migration of the db …
 * put active as non null": `setup/sql/p5_22_activeBecomesNotNull.SQL`, ALTERs run by your own hand as `postgres`, made
 * `active` NOT NULL in `note`, `notenode`, `note_history` and `notenode_history` - `is_nullable` NO four times and
 * `attnotnull` t four times, read out of that file's own measurements. It wrote no row: 0 NULLs in 16 notes, 7 folders,
 * 113 `note_history` and 33 `notenode_history`
 * (`C:/msys64/tmp/p5_r284_ask_active_data_and_schema_out.txt`), and `diff
 * C:/msys64/tmp/p5_r285_snapshot_before_p5_22.txt C:/msys64/tmp/p5_r286_snapshot_after_p5_22.txt` answers **exit 0** - an
 * ALTER is not an UPDATE, so not one history row was written either.** Java and the table now claim the same rule, which
 * is why the pin below is kept with a different reasoner behind it: the drift worth refusing is now one side quietly
 * stepping back while the other still enforces. Still never read, and still named as owed: what the running stack answers
 * to a body naming `"active": null` - Hibernate's own nullability check or the table's NOT NULL rule, and which answers
 * first. Reading it is a live write and that is your word to give.
 */
class EntityEqualsToleratesTheNullableColumnsTest {

    /** A row of its own, so nothing here reads a stored row. */
    private static final UUID ID = UUID.fromString("2f6a5f0e-3b8a-4b0e-9a63-2c1a7a3f9d01");
    private static final UUID PARENT = UUID.fromString("467e81f7-d61f-4c01-9255-7d5342fa7de9");
    private static final LocalDateTime CREATE_DATE = LocalDateTime.of(2026, 11, 1, 11, 18, 38, 996157000);
    private static final OffsetDateTime STAMP = OffsetDateTime.of(2026, 11, 1, 11, 18, 38, 990638000, ZoneOffset.ofHours(2));

    /** The columns `C:/msys64/tmp/p5_r238_ask4_columns.sql` measured as `is_nullable` YES on the live `note` table - kept
     * as the list that sized the trap. `active` left that list the same day `p5_22_activeBecomesNotNull.SQL` ran (the
     * column is NOT NULL in the database now) and stays in it here because a row BUILT IN JAVA can still hold a null
     * `active`, and it is Java-built rows these comparisons use. */
    private static final List<String> NULLABLE_NOTE_FIELDS =
            List.of("parentNotenodeId", "createDate", "active", "lastChangedBy", "lastChangedAt");

    /** The same reading on the live `notenode` table, with the same `active` re-mark as above. */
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

    /**
     * THE PIN ASKED FOR AND GRANTED AS `a + pin` (2026-11-01, ASK 3 of
     * docs/P5-ITEM26-STOP-20261101-1240.md's "WHAT REMAINS"): `active` keeps its Java-side null guard on BOTH entities.
     *
     * This is NOT a claim that the schema agrees. When this row was written the schema did NOT agree, and the measurement
     * saying so was `C:/msys64/tmp/p5_r264_ask3_active.sql` (`note.active` and `notenode.active`: `is_nullable` YES,
     * `boolean`, default `true`, 0 NULLs in 16 notes and 7 folders). **That reading is superseded the same day by
     * `setup/sql/p5_22_activeBecomesNotNull.SQL`: this file's own answers say `is_nullable` NO and `attnotnull` t on
     * `note`, `notenode`, `note_history` and `notenode_history`.** It is a guard on the GUARD:
     * a later edit that reads "the mapping says NOT NULL and the column says nullable" must have to break this row to
     * drop `nullable = false`, instead of doing it quietly while believing it is curing a contradiction - which is the
     * exact move the creation-date ruling made in the other direction, for a column whose OWN DEFAULT the database owns.
     *
     * The field type is read too, because it is the honest half of the claim: the field is `Boolean`, the BOXED type, so
     * Java can and does hold a null in it (`"active": null` binds one). The NOT NULL rule is a mapping statement about
     * the INSERT, not something the Java type enforces - which is why the mapping claim is the only enforcement this
     * application has for this column.
     */
    @Test
    void activeKeepsItsNullGuardClaimOnBothEntitiesEvenThoughTheLiveColumnIsNullable() {
        for (Class<?> entity : List.of(Note.class, NoteNode.class)) {
            Field field;
            try {
                field = entity.getDeclaredField("active");
            } catch (NoSuchFieldException e) {
                throw new AssertionError(entity.getSimpleName() + " no longer has an `active` field to claim a rule about",
                        e);
            }
            jakarta.persistence.Column column = field.getAnnotation(jakarta.persistence.Column.class);
            assertEquals(true, column != null,
                    entity.getSimpleName() + ".active lost its @Column mapping, so nothing in this application claims a"
                            + " null rule for that column any more - while the TABLE now claims one, which is the worse"
                            + " version of the drift: mapping silent, schema enforcing");
            assertEquals(false, column.nullable(),
                    entity.getSimpleName() + ".active no longer claims NOT NULL. The TABLE was made to claim it on"
                            + " 2026-11-01 (`setup/sql/p5_22_activeBecomesNotNull.SQL`: `is_nullable` NO, `attnotnull` t, on"
                            + " `note`, `notenode`, `note_history` and `notenode_history`), so the mapping is now the side"
                            + " that could quietly step back while the table still refuses the NULL - and a body naming"
                            + " \"active\": null is copied onto the entity by NoteWriteRequest.java:26-30 ->"
                            + " NoteController.java:251 and NodeWriteRequest.java:81 -> NoteNodeController.java:68."
                            + " Dropping the claim is a ruling, not a tidy-up, and it is your word to give, not this"
                            + " file's");
            assertEquals(Boolean.class, field.getType(),
                    entity.getSimpleName() + ".active is no longer the BOXED Boolean: if it became a primitive the three"
                            + " binding outcomes this pin depends on (key absent -> true, false -> false, null -> null,"
                            + " NoteWriteRequest.java:26-30) would stop being what they are and this file's header would"
                            + " be describing a field that no longer exists");
        }
    }

    /**
     * THE PIN ASKED AND GRANTED AS `(a + pin)` (2026-11-01, ASK 4 of docs/P5-ITEM26-STOP-20261101-1240.md's "WHAT
     * REMAINS"): the bare calls on `id` stay bare, and an unsaved row is NOT comparable.
     *
     * WHY A THROW IS THE HONEST ANSWER AND NOT A BUG TO CURE HERE: `C:/msys64/tmp/p5_r271_ask4_bare_columns.sql` reads
     * `note.id`, `note.title`, `note.content`, `notenode.id` and `notenode.name` all `is_nullable` NO, with 0 stored rows
     * holding a NULL in any of them - so no row this database holds can ever trip these calls. What can trip them is a row
     * built in Java and not yet inserted. Making those calls null-safe (option `b`) would make `null` compare equal to
     * `null`, which means TWO unsaved rows built the same way - same title, same body, same parent, neither with an `id` -
     * would answer `true` and hash alike: two rows that do not exist would become ONE row to any `Set` or `Map` key. This
     * row is the guard against doing that by accident. Hashing the same unsaved row is pinned as SAFE, because both
     * `hashCode`s were already `Objects.hash`, so it is the comparison alone that refuses an unsaved row. The asymmetry
     * was measured on the way in and not assumed: a bare `left.equals(right)` throws only when LEFT is empty, so a row
     * that has an `id` compared against a row that has none answers `false` and does not throw.
     */
    @Test
    void aRowBuiltInJavaAndNotInsertedRefusesToBeCompared() {
        Note unsavedNote = new Note();
        NoteNode unsavedFolder = new NoteNode();
        NullPointerException onNote = assertThrows(NullPointerException.class, () -> unsavedNote.equals(note()),
                "Note.equals read `id.equals(...)` on a row with no id - that is the current ruling, recorded here so a"
                        + " future edit cannot move id to Objects.equals while believing it is finishing the nullable work"
                        + " (Objects.equals(null, null) is true, and two unsaved rows would then be the same row)");
        assertEquals(true, onNote.getMessage() != null && onNote.getMessage().contains("this.id"),
                "the throw should name the field it tripped on, which is how this row is read as a real reading and not a"
                        + " coincidence: the message this suite answers was `" + onNote.getMessage() + "`");
        assertEquals(false, compared("a stored-shape row asked whether it equals an unsaved one", note(), unsavedNote),
                "MEASURED, and NOT what this row expected when it was first written (`p5_r273` answered `nothing was"
                        + " thrown`): a bare left.equals(right) call only throws when the LEFT side is empty. A row that"
                        + " has an id asked against a row that has none answers `false` cleanly - the trap sits on the"
                        + " caller's own id, not on the one it is compared against");
        assertThrows(NullPointerException.class, () -> unsavedFolder.equals(node()),
                "NoteNode.equals reads id / name the same bare way, so an unsaved folder refuses the same way");
        assertThrows(NullPointerException.class, () -> unsavedNote.equals(new Note()),
                "two unsaved notes do NOT answer `true` for each other and do not answer `false` either: they refuse,"
                        + " which is the difference between this ruling and a null-safe sweep");
        hashed("an unsaved note can still be hashed", unsavedNote);
        hashed("an unsaved folder can still be hashed", unsavedFolder);
    }

    /** `title` / `content` / `name` are the other three bare calls of the same ruling; the schema says they hold nothing. */
    @Test
    void theThreeNotNullColumnsStayBareCallsBecauseTheLiveSchemaAnswersIsNullableNo() {
        for (Class<?> entity : List.of(Note.class, NoteNode.class)) {
            for (String field : entity == Note.class
                    ? List.of("id", "title", "content")
                    : List.of("id", "name")) {
                Class<?> expected = "id".equals(field) ? UUID.class : String.class;
                try {
                    assertEquals(expected, entity.getDeclaredField(field).getType(),
                            entity.getSimpleName() + "." + field + " is no longer the type the NOT NULL reading was taken"
                                    + " about (C:/msys64/tmp/p5_r271_ask4_bare_columns.sql: id is a UUID, title / content"
                                    + " / name are String, all `is_nullable` NO on both tables, 0 stored rows hold a NULL)");
                } catch (NoSuchFieldException e) {
                    throw new AssertionError(entity.getSimpleName() + " no longer has `" + field
                            + "`, the column this ruling leaves a bare .equals(...) call on", e);
                }
            }
        }
    }
}
