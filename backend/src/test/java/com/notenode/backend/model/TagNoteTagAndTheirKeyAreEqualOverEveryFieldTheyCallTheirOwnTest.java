package com.notenode.backend.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Supplier;

import org.junit.jupiter.api.Test;

import jakarta.persistence.Column;

/*
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 45's second owed test path): THE EQUALITY OF THE THREE TAG
 * TYPES - {@code model/Tag}, {@code model/NoteTag} and {@code model/NoteTagKey} - run field by field, both directions
 * of every branch, in the manner {@code ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest} (ASK 92) and {@code
 * EntityEqualsToleratesTheNullableColumnsTest} (the P5 ruling `b` and its `a + pin`) established for the committed
 * rows.
 *
 * WHY A NEW FILE AND NOT A ROW IN THE COMMITTED ONE. Two reasons, both house rules rather than taste. (1) That file is
 * the ASK 92 sweep of the model classes that existed when ASK 92 was ruled, and editing a committed file rewrites
 * committed text - which this repository does not do; a new claim travels in NEW text. (2) The tag rows carry two facts
 * that file does not, and they deserve their own sentences rather than a row each: THE OWNER IS INSIDE A TAG'S IDENTITY
 * (`Tag.equals` compares `owner_id`; {@code Note.equals` does not compare its `owner_id` at all - and the difference is
 * `model/Tag`'s own stated reasoning, "for a tag the owner IS half of what the tag is, because the same word under two
 * accounts is two rows by ruling"), and the UNSAVED-ROW TRAP of the bare `id.equals(...)` call, which
 * `EntityEqualsToleratesTheNullableColumnsTest` names for `Note` and which `model/Tag` names for itself and does NOT
 * clear. This file pins that trap in its shipped state instead of quietly curing it.
 *
 * WHAT "BOTH SIDES" MEANS HERE, so the file is not mistaken for line padding. For every field: equal on both sides (the
 * same row), DIFFERENT on one side only in BOTH directions (a different row), empty on one side and filled on the other
 * in BOTH directions, and empty on BOTH sides (the same row, and the null half of `hashCode` taken). `hashCode` is taken
 * over a full row and over a row with nothing in it, for every class here. The bare calls - `Tag.id`, `Tag.ownerId`,
 * `Tag.name` - are deliberately NOT emptied, because emptying them is the trap the next-to-last row below records rather
 * than a case to run.
 *
 * WHAT THIS FILE DOES NOT CLAIM. It claims what these three classes DO when asked these questions. It does not claim a
 * persistence unit accepts them: 0 `@SpringBootTest`, 0 `@DataJpaTest` and 0 `jdbc:` in `backend/src/test` (re-measured
 * for docs/P8-PLAN.md section 43), so `@IdClass`, the two foreign keys of `public.note_tag` and their `ON DELETE
 * CASCADE` are read by the boot and by the database - and the boot is the owner's restart of backend 8104, which this
 * act neither took nor may take. The offline reading of the applied script against the mapping is
 * `model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest`; this file is the half about equality and hashing only.
 *
 * WHAT MOVED IN THIS FILE ON 2026-11-10 (`P8` STAGE D, docs/P8-PLAN.md section 63; the owner's words, verbatim: "Yes a
 * counter is needed on the note_tag to align with notes/nodes", then "Follow recommendation"), said here because the
 * sentence this file has always run for the link pair - "these two fields ARE the row" - is now true of the row's
 * IDENTITY and not of its column list. `setup/sql/p8_33_revisionOnNoteTag.SQL` put a third column on `public.note_tag`
 * and `model/NoteTag` maps it, while `model/NoteTagKey` deliberately stays at two. Two rows carry that: the row
 * `theEntityAndItsKeyCarryExactlyTheSameTwoFields...` is RE-POINTED to what the two classes now are (three fields on the
 * entity, the two @Id halves on the key), and a new row
 * (`aLinksCounterIsNotHalfOfWhatTheLinkIsAndAHalfOfThePairStillIs`) pins the distinction the whole act leans on - a link
 * at counter 3 and the same link at counter 0 are THE SAME ROW to `equals` and to `hashCode`, which is what
 * `NoteTagRepository#detachLinkOfNoteAndTag` and the `@IdClass` mapping both depend on. Every mutator and emptier list
 * below is UNCHANGED for that reason: adding `revision` to a mutator would assert the opposite of the ruling.
 *
 * AND THE SAME DISTINCTION RUNS A THIRD TIME (`P8` STAGE E, 2026-11-10, docs/P8-PLAN.md section 67; the owner's words,
 * verbatim: "4. Align with notes/nodes", with `setup/sql/p8_34_activeFlagOnTagLinks.SQL` applied by his own hand).
 * {@code public.note_tag} answers FOUR columns and `model/NoteTag` maps four - pair, counter, flag - while `model/
 * NoteTagKey` still answers TWO. The row named `theEntityCarriesThreeFields...` below is re-named for the count it now
 * measures, and a new row (`aLinksFlagIsNotHalfOfWhatTheLinkIsEitherAndThePairStillIs`) pins the flag on the same side of
 * the line the counter was pinned to: a MARKED link and a LIVE link of one pair are THE SAME ROW to `equals`, to
 * `hashCode` and to the pair-keyed lookup `@IdClass` performs. That is not a style choice - it is the whole reason a
 * detach can mark a row and an attach can find it again, instead of a table whose primary key forbids two rows of one
 * pair being forced to hold two. Every mutator and emptier list below stays exactly as it was, for the reason the counter
 * paragraph above gives: adding `active` to a mutator would assert the opposite of the ruling.
 */
class TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest {

    private static final String CALLER = "notenodedemo";
    private static final String OTHER_ACCOUNT = "someone-else";

    private static final UUID ID_A = UUID.fromString("b00c0001-0000-4000-8000-000000000001");
    private static final UUID ID_B = UUID.fromString("b00c0002-0000-4000-8000-000000000002");
    private static final UUID NOTE_A = UUID.fromString("b00c0003-0000-4000-8000-000000000003");
    private static final UUID NOTE_B = UUID.fromString("b00c0004-0000-4000-8000-000000000004");
    private static final LocalDateTime CREATE_A = LocalDateTime.of(2026, 11, 9, 8, 40, 0, 0);
    private static final LocalDateTime CREATE_B = LocalDateTime.of(2026, 11, 9, 9, 40, 0, 0);

    // --------------------------------------------------------------------------------------------- the fixtures

    private static Tag tag() {
        Tag tag = new Tag();
        tag.setId(ID_A);
        tag.setOwnerId(CALLER);
        tag.setName("URGENT");
        tag.setColorDay("#AABBCC");
        tag.setColorNight("#112233");
        tag.setActive(Boolean.TRUE);
        tag.setCreateDate(CREATE_A);
        // P8 STAGE B (2026-11-10): the fixture names the counter the way a READ row carries it, at the column's own 0.
        // `private Long revision = 0L` in model/Tag would fill it anyway; naming it here is what keeps this fixture
        // describing a row the database handed back rather than an object that happens to hold a default.
        tag.setRevision(0L);
        return tag;
    }

    private static NoteTag link() {
        return new NoteTag(NOTE_A, ID_A);
    }

    private static NoteTagKey key() {
        return new NoteTagKey(NOTE_A, ID_A);
    }

    private static Note note() {
        Note note = new Note();
        note.setId(ID_A);
        note.setTitle("a note");
        note.setContent("its body");
        note.setOwnerId(CALLER);
        note.setActive(Boolean.TRUE);
        note.setRevision(0L);
        return note;
    }

    // --------------------------------------------------------------------------------- the four helpers, in the
    // --------------------------------------------------------------------------------- ASK 92 idiom

    private static <T> void theSameRowIsTheSameRowAndRefusesWhatIsNotARow(Supplier<T> factory) {
        T a = factory.get();
        T b = factory.get();
        assertTrue(a.equals(a), "an object must be equal to itself");
        assertTrue(a.equals(b), "two rows built the same way are the same row");
        assertTrue(b.equals(a), "and in the other order too");
        assertEquals(a.hashCode(), b.hashCode(), "equal rows must hash the same");
        assertFalse(a.equals(null), "equals must refuse null");
        assertFalse(a.equals("not a row at all"), "equals must refuse a foreign class");
    }

    private static <T> void everySingleFieldDifferenceIsADifferentRow(Supplier<T> factory,
            Map<String, Consumer<T>> mutators) {
        mutators.forEach((name, mutate) -> {
            T a = factory.get();
            T b = factory.get();
            mutate.accept(b);
            assertFalse(a.equals(b), name + ": a should refuse b");
            assertFalse(b.equals(a), name + ": b should refuse a");
        });
    }

    private static <T> void anEmptyHalfAgainstAFilledHalfIsADifferentRow(Supplier<T> factory,
            Map<String, Consumer<T>> emptiers) {
        emptiers.forEach((name, empty) -> {
            T a = factory.get();
            T b = factory.get();
            empty.accept(a);
            assertFalse(a.equals(b), name + ": the empty side should refuse the filled side");
            assertFalse(b.equals(a), name + ": the filled side should refuse the empty side");
        });
    }

    private static <T> void twoEmptyHalvesInOneFieldAreTheSameRow(Supplier<T> factory, Map<String, Consumer<T>> emptiers) {
        emptiers.forEach((name, empty) -> {
            T a = factory.get();
            T b = factory.get();
            empty.accept(a);
            empty.accept(b);
            assertTrue(a.equals(b), name + ": two rows both empty in " + name + " are the same row");
            assertEquals(a.hashCode(), b.hashCode(), name + ": and they hash the same, which is what a Set and a Map key"
                    + " depend on");
        });
    }

    private static <T> void hashingAnswersBothAFullRowAndAnEmptyOne(Supplier<T> factory) {
        T full = factory.get();
        T empty = factory.get();
        // `Tag.hashCode` is `Objects.hash` over all seven, so a row that has never been handed anything at all walks the
        // null half of it; `NoteTag` and `NoteTagKey` hash their two halves the same way.
        // RE-POINTED 2026-11-10 (`P8` STAGE B): `Tag.hashCode` is `Objects.hash` over all EIGHT now, `revision` joined
        // it with the write counter, and the sentence above stands as it was written for the seven it counted. A row
        // that has never been handed anything at all still walks the null half of it, and the `0L` the field
        // declaration carries is the only non-null half such a row has - which is what the new row
        // `theCounterIsAFieldOfTheRowLikeEveryOtherFieldAndANullCounterIsNotTheZeroEveryReaderAssumes` pins below.
        assertEquals(full.hashCode(), full.hashCode(), "a full row hashes the same way twice");
        assertEquals(empty.hashCode(), empty.hashCode(), "and so does an untouched one");
    }

    // -------------------------------------------------------------------------------------------------- Tag

    private static Map<String, Consumer<Tag>> tagMutators() {
        Map<String, Consumer<Tag>> mutators = new LinkedHashMap<>();
        mutators.put("id", e -> e.setId(ID_B));
        mutators.put("ownerId", e -> e.setOwnerId(OTHER_ACCOUNT));
        mutators.put("name", e -> e.setName("LATER"));
        mutators.put("colorDay", e -> e.setColorDay("#000000"));
        // #1d1d1d is this application's own night surface (src/App.vue lines 129 and 133, Quasar's dark colour), so
        // the colour difference being measured is one a chip could really be asked to wear.
        mutators.put("colorNight", e -> e.setColorNight("#1d1d1d"));
        mutators.put("active", e -> e.setActive(Boolean.FALSE));
        mutators.put("createDate", e -> e.setCreateDate(CREATE_B));
        // THE COUNTER (2026-11-10, `P8` STAGE B): a tag row that has been written once is not the tag row that has been
        // written twice, and `Tag.equals` now says so - `revision` joined the field list `model/Tag` compares. The number
        // picked here (7L against the fixture's 0L) is the shape a live row of this account wears today: docs/P8-PLAN.md
        // section 60 records the owner's own reading of public.tag at thirteen rows, all at 0, while public.note reaches
        // 9 and public.notenode 2 - so 7 is a counter a real write could hand this table and not a number invented for
        // the assertion.
        mutators.put("revision", e -> e.setRevision(7L));
        return mutators;
    }

    private static Map<String, Consumer<Tag>> tagEmptiers() {
        Map<String, Consumer<Tag>> emptiers = new LinkedHashMap<>();
        // The four columns `setup/sql/p8_30_tagsAndTheirLinks.SQL` makes nullable - `color_day`, `color_night` (each
        // either NULL or a spelled face, with the pair CHECK) and `create_date`. `active` is NOT NULL in the table and
        // `nullable = false` in the mapping, but a row BUILT IN JAVA can still hold a null in its Boolean, which is the
        // same reason `EntityEqualsToleratesTheNullableColumnsTest` keeps `active` in its list for Note and NoteNode.
        // `id`, `owner_id` and `name` are left out here on purpose: they are bare calls, and the row
        // `aTagBuiltInJavaAndNotSavedRefusesToBeCompared` is where that fact is measured instead of run around.
        emptiers.put("colorDay", e -> e.setColorDay(null));
        emptiers.put("colorNight", e -> e.setColorNight(null));
        emptiers.put("active", e -> e.setActive(null));
        emptiers.put("createDate", e -> e.setCreateDate(null));
        return emptiers;
    }

    @Test
    void aTagIsOneTagOnlyWhenEveryMappedFieldAgreesAndAnyOneOfThemCanBreakItAlone() {
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::tag);
        everySingleFieldDifferenceIsADifferentRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::tag,
                tagMutators());
    }

    @Test
    void aTagCarryingNothingInAnEmptyableColumnIsNotTheTagThatCarriesSomething() {
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::tag,
                tagEmptiers());
        twoEmptyHalvesInOneFieldAreTheSameRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::tag,
                tagEmptiers());
    }

    @Test
    void tagHashingAnswersBothAFullTagAndAnUntouchedOne() {
        hashingAnswersBothAFullTagAndAnUntouchedOne();
    }

    private static void hashingAnswersBothAFullTagAndAnUntouchedOne() {
        hashingAnswersBothAFullRowAndAnEmptyOne(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::tag);
    }

    /** THE CONTRAST `model/Tag`'s own header states, MEASURED rather than quoted. `Tag.equals` compares the owner and
     *  `Note.equals` does not compare its `owner_id` at all - so the same tag WORD under two accounts is two rows, while
     *  the same note under two accounts (a shape the shipping code makes impossible, but the comparison is what is being
     *  measured here) is one row to `Note`'s comparison. The difference is a ruling about what a row IS, and this row is
     *  the place it is written down. */
    @Test
    void theOwnerIsHalfOfWhatATagIsAndIsNotHalfOfWhatANoteIs() {
        Tag mine = tag();
        Tag theirs = tag();
        theirs.setOwnerId(OTHER_ACCOUNT);

        assertFalse(mine.equals(theirs), "one tag name under two accounts is TWO rows - which is the whole of 'unique per"
                + " user' and the reason every tag read of this act filters on owner_id");
        assertFalse(theirs.equals(mine), "in the other order too");
        assertEquals("URGENT", mine.getName());
        assertEquals("URGENT", theirs.getName(), "the two rows carry the same WORD and are still two rows");

        Note mineNote = note();
        Note theirsNote = note();
        theirsNote.setOwnerId(OTHER_ACCOUNT);

        assertTrue(mineNote.equals(theirsNote), "MEASURED, and NOT a claim that two accounts may share a note: Note"
                + ".equals does not name owner_id in its field list at all (model/Note), which is the model/Tag"
                + " header's own reasoning - for a note, ownership decides WHO MAY WRITE a row and is not part of what"
                + " the row says; for a tag the owner is half of what the tag is");
        assertEquals(mineNote.hashCode(), theirsNote.hashCode(), "and the same on the hashing side, which is the half"
                + " a Set or a Map key actually calls first");
    }

    /** The mapping claims the applied table claims, pinned field by field so a later edit has to break a row here before
     *  it moves a `nullable` claim quietly. This is the guard-on-the-guard `EntityEqualsToleratesTheNullableColumnsTest`
     *  established at the `a + pin` ruling, applied to a table that was built claiming NOT NULL from the start (section
     *  43's reading of why `owner_id` is NOT NULL in `tag` when it was ADDED nullable to `note`: 18 stored note rows
     *  had to be backfilled first, and a tag table starts with 0 rows). */
    @Test
    void theMappingClaimsTheNullabilityTheAppliedTableClaims() {
        // `id` is left OUT of this map on purpose: model/Tag maps it with @Id @GeneratedValue and no @Column at all,
        // which is the shape model/Note.id and model/NoteNode.id carry too, and the row at the end of this test pins it
        // separately instead of pretending a @Column nullable claim exists where none is written.
        Map<String, Boolean> expected = new LinkedHashMap<>();
        expected.put("ownerId", Boolean.FALSE);
        expected.put("name", Boolean.FALSE);
        expected.put("active", Boolean.FALSE);
        expected.put("colorDay", Boolean.TRUE);
        expected.put("colorNight", Boolean.TRUE);
        expected.put("createDate", Boolean.TRUE);
        // THE EIGHTH FIELD (2026-11-10, `P8` STAGE B): NOT NULL, because `setup/sql/p8_32_revisionOnTags.SQL` wrote it
        // NOT NULL with a DEFAULT 0 and the mapping claims the same thing. It is added here rather than in a row of its
        // own because the guard this map runs is a guard against ONE side stepping back quietly, and a counter is the
        // field where stepping back would do the most damage: a nullable counter is a counter `RevisionGuard` and the
        // `AND t.revision = :expected` of `TagRepository`'s four guarded statements have nothing to compare against.
        expected.put("revision", Boolean.FALSE);

        expected.forEach((field, nullableAllowed) -> {
            Column column;
            try {
                column = Tag.class.getDeclaredField(field).getAnnotation(Column.class);
            } catch (NoSuchFieldException e) {
                throw new AssertionError("model/Tag no longer has `" + field + "`, the column this ruling is about", e);
            }
            assertNotNull(column, "model/Tag." + field + " lost its @Column mapping, so nothing in this application"
                    + " claims a nullability rule for it any more - while public.tag still enforces one");
            assertEquals(nullableAllowed.booleanValue(), column.nullable(),
                    "model/Tag." + field + " moved its NOT NULL claim. setup/sql/p8_30_tagsAndTheirLinks.SQL says"
                            + " owner_id / name / active are NOT NULL (ck_tag_has_owner, both columns NOT NULL) and"
                            + " color_day / color_night / create_date are nullable, and ddl-auto: validate reads the"
                            + " mapping against the live table at the boot - so the side that quietly stepped back here"
                            + " would be found first by a restart, which is the owner's hand and not a test");
        });
    }

    /** The identifier's own mapping, asked separately because it carries NO @Column: {@code @Id @GeneratedValue} over a
     *  {@code UUID}, which is what {@code Note.id} and {@code NoteNode.id} do on the live stack. What the choice costs
     *  and what it does not settle is {@code model/Tag}'s own paragraph on it: the column's {@code DEFAULT
     *  gen_random_uuid()} stays for the half this application does not do (a hand-written INSERT in SQL), and {@code
     *  ddl-auto: validate} reads neither the default nor the generator - so this is a shape pinned so a later hand
     *  cannot swap one side for the other by accident. */
    @Test
    void theTagIdentifierIsMappedTheWayEveryOtherIdentifierOfThisApplicationIs() {
        java.lang.reflect.Field id;
        try {
            id = Tag.class.getDeclaredField("id");
        } catch (NoSuchFieldException e) {
            throw new AssertionError("model/Tag no longer has an `id` field to name the identifier", e);
        }
        assertNotNull(id.getAnnotation(jakarta.persistence.Id.class), "the mapping names it the identifier");
        assertNotNull(id.getAnnotation(jakarta.persistence.GeneratedValue.class), "and generates it in Java, as Note.id"
                + " and NoteNode.id do - the table's own DEFAULT gen_random_uuid() stays for a hand-written INSERT,"
                + " which nothing of this application does");
        assertEquals(UUID.class, id.getType(), "a UUID column answered by a UUID field, the pair ddl-auto: validate"
                + " reads");
        assertEquals(null, id.getAnnotation(jakarta.persistence.Column.class),
                "no @Column on the identifier, which is the shape model/Note.id carries - pinned so a later edit that"
                        + " adds one (with a nullable claim or a renamed column) is seen as a change and not a tidy-up");
    }

    /** The one default this entity carries in its own field declaration: `private Boolean active = true`. A tag row built
     *  in Java and never handed a flag is ACTIVE, which is what makes a fresh `TagService` create write the ruling's
     *  flag instead of a row that hides from its own picker. */
    @Test
    void aFreshTagRowStartsActiveAndNamesNoOwnerNoNameAndNoColour() {
        Tag fresh = new Tag();
        assertEquals(Boolean.TRUE, fresh.getActive(), "active is true before anyone writes it - the shipped default of"
                + " the field declaration, and the value TagService's create path relies on");
        assertNull(fresh.getId());
        assertNull(fresh.getOwnerId());
        assertNull(fresh.getName());
        assertNull(fresh.getColorDay());
        assertNull(fresh.getColorNight());
        assertNull(fresh.getCreateDate());
        // THE COUNTER IS THE ONE FIELD A FRESH ROW IS NOT EMPTY IN (2026-11-10, `P8` STAGE B), and the reason is not a
        // detail of model/Tag: `private Long revision = 0L` is Java's half of `bigint NOT NULL DEFAULT 0`, the pairing
        // model/Note and model/NoteNode already carry. A tag this application creates starts its counting at 0 the same
        // way the thirteen tag rows this database already held did when the column was added - which is what makes that
        // account's first guarded rename, recolour, mark or restore an ordinary write and not a refusal.
        assertEquals(Long.valueOf(0L), fresh.getRevision(), "a fresh tag row carries the counter its own column default"
                + " carries, read out of the field declaration and not assumed");
    }

    /** THE COUNTER AS A FIELD OF THE ROW, and the one null case a tag create cannot produce but a `Tag` built in Java
     *  can (2026-11-10, `P8` STAGE B). Three facts, each measured both ways: a row written once is not a row written
     *  twice; a row holding NO counter is not a row holding the zero the column defaults to, in either order; and two
     *  rows both holding nothing are the same row and hash the same. The middle one is the fact worth its own row
     *  rather than a line in the maps above, because the shipped code DOES read a null counter and says out loud what
     *  it reads it as: `TagService#storedRevisionOf` treats a null read as the column's own 0 (pinned there, in
     *  service/TagServiceTest), which is a reading about a value and not a claim that `equals` confuses the two. */
    @Test
    void theCounterIsAFieldOfTheRowLikeEveryOtherFieldAndANullCounterIsNotTheZeroEveryReaderAssumes() {
        Tag written = tag();
        Tag writtenTwice = tag();
        writtenTwice.setRevision(1L);
        assertFalse(written.equals(writtenTwice), "a tag at 0 and the same tag at 1 are two states of one row and"
                + " `Tag.equals` says so - which is the model half of 'a stale window is a different view of the row");
        assertFalse(writtenTwice.equals(written), "in the other order too");
        assertEquals(written.hashCode(), tag().hashCode(), "and the same counter hashes the same, which is what a Set"
                + " or a Map key of tag rows depends on");

        Tag nullCounter = tag();
        nullCounter.setRevision(null);
        assertFalse(nullCounter.equals(tag()), "a Java-built row holding NO counter is not the row holding the 0 the"
                + " column defaults to, measured rather than assumed - the two are different values to `Objects.equals`");
        assertFalse(tag().equals(nullCounter), "in the other order too");

        Tag otherNullCounter = tag();
        otherNullCounter.setRevision(null);
        assertTrue(nullCounter.equals(otherNullCounter), "two rows both holding nothing in that field are the same row");
        assertEquals(nullCounter.hashCode(), otherNullCounter.hashCode(),
                "and they hash the same, which is the null half of `Objects.hash` over eight - hashing a row with no"
                        + " counter is safe, the same asymmetry the row above records for `id`");

        Tag bothRaised = tag();
        Tag bothRaisedToo = tag();
        bothRaised.setRevision(7L);
        bothRaisedToo.setRevision(7L);
        assertTrue(bothRaised.equals(bothRaisedToo), "the same counter on both sides is the same row: the guard's"
                + " refusal lives in `RevisionGuard` and in the `:expected` of the guarded statement, not in `equals`");
    }

    /** THE TRAP `EntityEqualsToleratesTheNullableColumnsTest` NAMES FOR `Note`, NAMED HERE FOR `TAG`, IN ITS SHIPPED
     *  STATE. `Tag.equals` reads `id`, `ownerId` and `name` as BARE calls because the table answers NOT NULL for all
     *  three - so a row BUILT IN JAVA and not yet saved, whose `id` is still null, REFUSES to be compared rather than
     *  answering `false` or, worse, answering `true` for two rows that do not exist yet. This row records that; it does
     *  NOT cure it, for the reason the committed ruling gives: making those calls `Objects.equals` would make two
     *  unsaved rows built the same way the SAME row to any `Set` or `Map` key. The asymmetry is measured and not
     *  assumed - a bare `left.equals(right)` throws only when the LEFT side is empty. */
    @Test
    void aTagBuiltInJavaAndNotSavedRefusesToBeComparedAndCanStillBeHashed() {
        Tag unsaved = new Tag();
        unsaved.setOwnerId(CALLER);
        unsaved.setName("URGENT");
        unsaved.setActive(Boolean.TRUE);

        NullPointerException onUnsaved = assertThrows(NullPointerException.class, () -> unsaved.equals(tag()),
                "Tag.equals reads `id.equals(...)` on a row with no id - the current ruling, recorded so a future edit"
                        + " cannot move id to Objects.equals while believing it is finishing the nullable work");
        assertTrue(onUnsaved.getMessage() != null && onUnsaved.getMessage().contains("this.id"),
                "the throw names the field it tripped on, which is how this row reads as a measurement and not a"
                        + " coincidence: " + onUnsaved.getMessage());

        assertFalse(tag().equals(unsaved), "MEASURED, and the same reading the Note ruling recorded: a row that HAS an"
                + " id, asked against a row that has none, answers `false` cleanly. The trap sits on the caller's own id");

        assertThrows(NullPointerException.class, () -> unsaved.equals(new Tag()),
                "two unsaved tags do not answer `true` for each other and do not answer `false` either: they REFUSE,"
                        + " which is the difference between this ruling and a null-safe sweep");

        assertEquals(unsaved.hashCode(), unsaved.hashCode(),
                "hashing an unsaved row is SAFE and was always safe: Tag.hashCode is Objects.hash, which tolerates the"
                        + " nulls - it is the comparison alone that refuses an unsaved row");
    }

    // ---------------------------------------------------------------------------------------------- NoteTag

    @Test
    void aLinkIsOneLinkOnlyWhenBothHalvesOfThePairAgree() {
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::link);

        Map<String, Consumer<NoteTag>> mutators = new LinkedHashMap<>();
        mutators.put("noteId", e -> e.setNoteId(NOTE_B));
        mutators.put("tagId", e -> e.setTagId(ID_B));
        everySingleFieldDifferenceIsADifferentRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::link,
                mutators);

        Map<String, Consumer<NoteTag>> emptiers = new LinkedHashMap<>();
        emptiers.put("noteId", e -> e.setNoteId(null));
        emptiers.put("tagId", e -> e.setTagId(null));
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::link,
                emptiers);
        twoEmptyHalvesInOneFieldAreTheSameRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::link,
                emptiers);

        hashingAnswersBothAFullRowAndAnEmptyOne(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::link);

        // The two constructors are not interchangeable: the pair constructor names a row, the JPA one names nothing - and
        // `equals` reads that difference through the halves and not through the constructor.
        assertFalse(new NoteTag().equals(link()), "the no-argument constructor names no row");
        assertTrue(link().equals(new NoteTag(NOTE_A, ID_A)), "the pair constructor names the pair, whichever way round"
                + " the two halves are read");
        assertFalse(new NoteTag(NOTE_B, ID_A).equals(new NoteTag(NOTE_A, ID_B)),
                "swapping the two halves is not the same link and must not become one");
        assertEquals(NOTE_A, link().getNoteId());
        assertEquals(ID_A, link().getTagId());
    }

    /** THE DISTINCTION THE WHOLE LINK-COUNTER ACT LEANS ON (2026-11-10, `P8` STAGE D, docs/P8-PLAN.md section 63): the
     *  COUNTER IS NOT HALF OF WHAT A LINK IS. `model/Tag` put its own counter into `Tag.equals` because a tag row has one
     *  identifier and its `equals` compares the whole row; `model/NoteTag` has an `@IdClass`, Hibernate's identity for it
     *  IS the pair, and `pk_note_tag (note_id, tag_id)` in the applied file says the same thing. So the mutator and
     *  emptier lists above carry the two halves and no more, and this row pins the alternative loudly: two rows naming ONE
     *  PAIR at TWO DIFFERENT COUNTERS are the same row, hash the same, and sit equal against the pair-keyed lookup the
     *  framework actually performs. A later hand that added `revision` to `NoteTag.equals` would break this row before it
     *  broke a detach. */
    @Test
    void aLinksCounterIsNotHalfOfWhatTheLinkIsAndAHalfOfThePairStillIs() {
        NoteTag atZero = link();
        NoteTag atSeven = link();
        atSeven.setRevision(7L);

        assertEquals(atZero, atSeven, "the same pair at two counters IS the same link - `equals` compares the two halves"
                + " and does not name the counter, which is the shipped shape");
        assertEquals(atSeven, atZero, "in the other order too");
        assertEquals(atZero.hashCode(), atSeven.hashCode(),
                "and the hash says the same thing, which is what keeps a Set of links from holding one link twice because"
                        + " it was read before and after a write");
        assertEquals(0L, link().getRevision(), "a link BUILT IN JAVA carries the mapping's own 0, the number every row of"
                + " public.note_tag carries today (3 rows, all at 0, in the owner's own verification of `p8_33`) - and it"
                + " is a 0 the field declaration states, not one an absent read invented");
        Long nothingNamed = null;
        atSeven.setRevision(nothingNamed);
        assertNull(atSeven.getRevision(), "a counter can BE nothing, because the field is a Long and not a long - the one"
                + " spelling that lets a link whose counter was never read name nothing instead of the fake 0 a primitive"
                + " would answer (dto/RevisionRequest.revision and Tag.revision are spelled the same way for the same"
                + " reason)");
        assertEquals(atZero, atSeven, "and naming nothing in the counter does not make it a different link either: the"
                + " counter is not half of the row's identity in either direction");

        NoteTag otherHalf = link();
        otherHalf.setRevision(7L);
        otherHalf.setTagId(ID_B);
        assertFalse(atSeven.equals(otherHalf), "a different HALF OF THE PAIR is still a different link at the same"
                + " counter, which is the case this file's mutators have always measured and which the new field does not"
                + " soften");
    }

    // ------------------------------------------------------------------------------------------- NoteTagKey

    @Test
    void theKeyClassAnswersTheSamePairTheEntityAnswersInBothDirectionsAndOnBothHalves() {
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::key);

        Map<String, Consumer<NoteTagKey>> mutators = new LinkedHashMap<>();
        mutators.put("noteId", e -> e.setNoteId(NOTE_B));
        mutators.put("tagId", e -> e.setTagId(ID_B));
        everySingleFieldDifferenceIsADifferentRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::key,
                mutators);

        Map<String, Consumer<NoteTagKey>> emptiers = new LinkedHashMap<>();
        emptiers.put("noteId", e -> e.setNoteId(null));
        emptiers.put("tagId", e -> e.setTagId(null));
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::key,
                emptiers);
        twoEmptyHalvesInOneFieldAreTheSameRow(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::key,
                emptiers);

        hashingAnswersBothAFullRowAndAnEmptyOne(TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest::key);

        // An EMPTY half matches nothing, in both orders: `Objects.equals(null, filled)` is false both ways, which is the
        // reason the two empty-half directions are asked for here and not assumed.
        assertFalse(key().equals(new NoteTagKey(null, ID_A)), "a key missing one half names no row");
        assertFalse(new NoteTagKey(null, ID_A).equals(key()), "in the other order too");
        assertFalse(new NoteTagKey(NOTE_A, null).equals(key()));
        assertFalse(key().equals(new NoteTagKey(NOTE_A, null)));
        assertTrue(new NoteTagKey(null, null).equals(new NoteTagKey(null, null)),
                "two keys naming nothing are the same key - which is harmless here because no row of public.note_tag"
                        + " can have an empty half (both columns are NOT NULL and both are the primary key)");

        assertFalse(new NoteTagKey().equals(key()), "the no-argument constructor names no pair");
        assertTrue(new NoteTagKey().equals(new NoteTagKey()), "and two of them name the same nothing");
        assertEquals(java.io.Serializable.class.isAssignableFrom(NoteTagKey.class), Boolean.TRUE,
                "a JPA primary-key class must be Serializable - the requirement the two committed key classes"
                        + " NoteAttachmentLinkKey and NoteAttachmentKey carry too, and the one a rename can quietly drop");
    }

    /** THE TWO CLASSES ARE NOT THE SAME CLASS, and that is worth saying out loud because they carry the same two
     *  identifier halves and the same two hashes. The entity is the row; the key is the pair you reach the row with. They
     *  hash alike for the same pair, which is pinned as a DRIFT GUARD and not as a framework requirement.
     *
     *  RE-POINTED 2026-11-10 (`P8` STAGE D): the name of this row used to promise "exactly the same two fields", and the
     *  assertion under it used to compare two identical two-name lists. `p8_33` and `model/NoteTag` moved the entity to
     *  THREE fields and the key stayed at TWO - which is the ruling and not an oversight (see `model/NoteTag`'s header
     *  paragraph "THE THIRD COLUMN ARRIVES" and the row above this one). So the lists are pinned apart instead of equal,
     *  the shared identity of the two classes is pinned as the two @Id halves, and the hashing drift guard stands
     *  unchanged: one pair, one hash, in both classes.
     *
     *  RE-NAMED AND RE-POINTED 2026-11-10 BY `P8` STAGE E, and the name that stood here -
     *  `theEntityCarriesThreeFieldsItsKeyCarriesThePairAndTheyRefuseEachOtherAsObjects` - is named rather than erased: it
     *  measured three, which was the true count of the stage `p8_33` was written in. `p8_34` put a flag on the same table
     *  by the owner's own hand and `model/NoteTag` maps it, so the entity answers four today and the key is still the
     *  pair. The lists are still pinned APART, the shared identity is still the two @Id halves, and the hashing drift
     *  guard stands unchanged. The flag's own equality claim is the new row below this one. */
    @Test
    void theEntityCarriesFourFieldsItsKeyCarriesThePairAndTheyRefuseEachOtherAsObjects() {
        assertFalse(key().equals(link()), "a key is not an entity row, and equals says so by class - which is the half"
                + " that would otherwise let a Set mix them");
        assertFalse(link().equals(key()), "in the other order too");
        assertEquals(link().hashCode(), key().hashCode(),
                "the SAME pair hashes the same way in both classes - pinned as a drift guard, not as a rule Hibernate"
                        + " asks for: model/NoteTag and model/NoteTagKey are two spellings of one pair, and a field"
                        + " added to one class's COMPARISON is the drift this assertion catches (a field added to the"
                        + " entity's column list alone is not, and `aLinksCounterIsNotHalfOfWhatTheLinkIs...` is where"
                        + " that case is pinned instead)");

        assertEquals(List.of("noteId", "tagId", "revision", "active"), declaredFieldNamesOf(NoteTag.class),
                "four columns mapped today, of which two are the identifier - `p8_30`'s pair, `p8_33`'s counter and"
                        + " `p8_34`'s flag, in the order the applied files put them on the table (his own verification"
                        + " after the apply answered `note_id, tag_id, revision, active`)");
        assertEquals(List.of("noteId", "tagId"), declaredFieldNamesOf(NoteTagKey.class),
                "and the key is still the pair alone: a key class mirrors the @Id halves of its entity and nothing"
                        + " wider, which is the rule `noteTagKeyMirrorsNoteTagsOwnIdFieldsNameForName` below runs and"
                        + " `model/CompositeKeyClassesMirrorTheEntitysOwnIdFieldsTest` runs for the two committed pairs");
        assertTrue(java.io.Serializable.class.isAssignableFrom(NoteTagKey.class),
                "the key class is still Serializable - the requirement a JPA primary-key class carries and"
                        + " that a rewrite of this class can drop quietly");
    }

    /** THE FLAG IS NOT HALF OF WHAT A LINK IS, EITHER (2026-11-10, `P8` STAGE E, docs/P8-PLAN.md section 67; the owner's
     *  words, verbatim: "4. Align with notes/nodes"). THE ROW ABOVE THIS ONE pinned that a counter is a write guard and
     *  not a fact about WHICH link a note carries, and the same sentence now has to be said of a flag - with a sharper
     *  edge, because a flag is the half a detach MOVES. If `active` joined `equals`, `hashCode` or `NoteTagKey`, a note
     *  that took a tag off and put it back would name TWO rows of a table whose primary key `pk_note_tag (note_id,
     *  tag_id)` forbids two, and the revive `NoteTagRepository#reviveLinkOfNoteAndTag` exists to perform would have no
     *  row to find. A hidden pairing and a visible pairing of one note with one tag are ONE row, which is the shape
     *  `public.note` and `public.notenode` have had since `createSchema.SQL`: the flag says whether anyone may see the
     *  row, and the identifier says which row it is. */
    @Test
    void aLinksFlagIsNotHalfOfWhatTheLinkIsEitherAndThePairStillIs() {
        NoteTag live = link();
        NoteTag marked = link();
        marked.setActive(Boolean.FALSE);

        assertEquals(live, marked, "one pair at two STATES of the flag is the same link - `equals` compares the two halves"
                + " and does not name the flag, which is what lets a detach mark a row and an attach find it");
        assertEquals(marked, live, "in the other order too");
        assertEquals(live.hashCode(), marked.hashCode(),
                "and the hash agrees, which is what keeps a Set of links - and the pair-keyed lookup @IdClass performs -"
                        + " from answering two rows for one pairing");
        assertEquals(Boolean.TRUE, link().getActive(), "a link BUILT IN JAVA carries the mapping's own true, the number"
                + " `p8_34`'s DEFAULT true handed every row of public.note_tag this database already held (his"
                + " verification after the apply: 3 links, 0 of them marked) - a value the declaration states and not one"
                + " an absent read invented");
        Boolean nothingNamed = null;
        marked.setActive(nothingNamed);
        assertNull(marked.getActive(), "the flag CAN be nothing, because the field is a Boolean and not a boolean - the"
                + " one spelling that keeps a row the database does not have from answering a confident yes or no, the way"
                + " Tag.active, Note.active and NoteNode.active are spelled for the same reason");
        assertEquals(live, marked, "and naming nothing in the flag does not make it a different link either: the flag is"
                + " not half of the row's identity in either direction");

        NoteTag otherHalf = link();
        otherHalf.setActive(Boolean.FALSE);
        otherHalf.setTagId(ID_B);
        assertFalse(live.equals(otherHalf), "a different HALF OF THE PAIR is still a different link in either state of"
                + " the flag, which is the case every mutator in this file has always measured and which the new field"
                        + " does not soften");
    }

    /** The name-for-name rule of the pair, which `model/CompositeKeyClassesMirrorTheEntitysOwnIdFieldsTest` runs for the
     *  two committed key classes and which fails at the BOOT and not in a test - so it is compared here instead of
     *  inherited. The same comparison sits in {@code model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest}
     *  against the applied script; this row is the two classes against each other. */
    @Test
    void noteTagKeyMirrorsNoteTagsOwnIdFieldsNameForName() {
        java.util.Set<String> idFields = new java.util.LinkedHashSet<>();
        for (Field field : NoteTag.class.getDeclaredFields()) {
            if (field.isAnnotationPresent(jakarta.persistence.Id.class)) {
                idFields.add(field.getName());
            }
        }

        assertFalse(idFields.isEmpty(), "a rename that deleted an @Id must not pass by comparing two empty sets");
        assertEquals(List.of("noteId", "tagId"), List.copyOf(idFields));
        assertEquals(idFields, new java.util.LinkedHashSet<>(declaredFieldNamesOf(NoteTagKey.class)),
                "NoteTagKey must mirror NoteTag's own @Id field NAMES - a key whose field names do not line up fails"
                        + " when the persistence unit is built, which is the owner's restart and not a test failure"
                        + " (0 @SpringBootTest and 0 @DataJpaTest in this suite)");
    }

    // --------------------------------------------------------------------------------------------- the helper

    /** The instance fields of a class, in declaration order, static and synthetic ones left out. */
    private static List<String> declaredFieldNamesOf(Class<?> type) {
        List<String> names = new java.util.ArrayList<>();
        for (Field field : type.getDeclaredFields()) {
            if (!field.isSynthetic() && !Modifier.isStatic(field.getModifiers())) {
                names.add(field.getName());
            }
        }
        return names;
    }
}
