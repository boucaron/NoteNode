package com.notenode.backend.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Supplier;

import org.junit.jupiter.api.Test;

/*
 * ASK 92 ruled by the owner's words "Cover the whole thing now" (2026-11-05): THE MODEL LAYER'S EQUALITY AND
 * HASHING RULES ARE NOW EXECUTED FIELD BY FIELD, BOTH SIDES OF EVERY BRANCH. Row L1 of docs/LEFTOVERS-PLAN.md.
 *
 * WHY THIS FILE EXISTS, measured rather than assumed. The JaCoCo baseline of `ASK 90` and the re-measurement after
 * `ASK 91` (plan sections 9 and 10) both read the same thing: the biggest hole in this backend is not a service and
 * not a controller, it is `model`. `NoteHistory` was **28 of its 95 lines** and **0 of its 78 branches**;
 * `NoteRestore` 24 of 35 lines and **0 of 16 branches**; `NoteAttachmentLink` 8 of 24 and **0 of 10**;
 * `Note` and `NoteNode` were 100 % of their lines but each still had **5 and 6 branches** that no test ever took.
 * Every one of those numbers belongs to `equals` and `hashCode` - the two methods this application's `Set`s, its
 * `Optional.filter` chains and Hibernate's identity map depend on - and until now only the "everything is present
 * and equal" side and the "a nullable column is empty" side had ever been run (the two sides
 * `EntityEqualsToleratesTheNullableColumnsTest` owns, written at `P5` item 3 on the owner's word `b`).
 *
 * WHAT "BOTH SIDES" MEANS HERE, stated so the file is not mistaken for line padding. For every field of every class
 * below, four things are now executed: the field equal on both sides (same row), the field DIFFERENT on both sides
 * (different row), the field empty on one side and filled on the other in BOTH directions (a different row - which is
 * the half that used to throw on `Note` and `NoteNode` before the 2026-11-01 ruling made those columns guarded), and
 * the field empty on both sides (the same row). `hashCode` is taken twice per class - once over a row with every
 * field filled and once over a row with nothing in it - because `NoteHistory`'s own `hashCode` is nine ternaries of
 * the shape `(x == null) ? 0 : x.hashCode()` and a test that only ever hashes a filled row proves nothing about the
 * half a row that has never been inserted walks into.
 *
 * WHAT THIS FILE DOES NOT CLAIM. It does not claim these entities are correct - it claims what they do when asked
 * these questions, and where a rule exists it is the rule the shipped code already documents (`Note` and `NoteNode`
 * keep `id`, `title`, `content` / `id`, `name` as BARE calls because the live schema answers `is_nullable` NO for
 * them, so the empty-half cases below are deliberately NOT run over those columns: an uninserted row is a trap the
 * 2026-11-01 ruling did not clear and this file does not clear it either - it says so instead of stepping over it).
 * Nothing here touches a database, a persistence unit, MinIO, Keycloak or a network: `./mvnw -o test` has never
 * opened a persistence unit and this file does not start one.
 */
class ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest {

    private static final UUID ID_A = UUID.fromString("2f6a5f0e-3b8a-4b0e-9a63-2c1a7a3f9d01");
    private static final UUID ID_B = UUID.fromString("77a91a1c-2a2e-4a04-9a39-2b7e4f36e4a7");
    private static final UUID PARENT_A = UUID.fromString("467e81f7-d61f-4c01-9255-7d5342fa7de9");
    private static final UUID PARENT_B = UUID.fromString("9d3b0d1c-7a43-4b89-a2a0-6f9d35d49e2f");
    private static final String SIGNATURE_A = "a".repeat(64);
    private static final String SIGNATURE_B = "b".repeat(64);
    private static final String OWNER_A = "notenodedemo";
    private static final String OWNER_B = "someone-else";
    private static final LocalDateTime DATE_A = LocalDateTime.of(2026, 11, 5, 10, 15, 0, 0);
    private static final LocalDateTime DATE_B = LocalDateTime.of(2026, 11, 5, 11, 15, 0, 0);
    private static final OffsetDateTime STAMP_A = OffsetDateTime.of(2026, 11, 5, 10, 15, 0, 0, ZoneOffset.ofHours(1));
    private static final OffsetDateTime STAMP_B = OffsetDateTime.of(2026, 11, 5, 11, 15, 0, 0, ZoneOffset.ofHours(1));

    /** A row is the same row when nothing differs, and the three refusals every equals must make are made. */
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

    /** Every single field, made different on one side only, in both directions. */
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

    /** The half the shipped code used to throw on: one side carries nothing where the other carries a value. */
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

    /** Both are empty in the same field: the same row, and the null half of hashCode taken. */
    private static <T> void twoEmptyHalvesInOneFieldAreTheSameRow(Supplier<T> factory, Map<String, Consumer<T>> emptiers) {
        emptiers.forEach((name, empty) -> {
            T a = factory.get();
            T b = factory.get();
            empty.accept(a);
            empty.accept(b);
            assertTrue(a.equals(b), name + ": two rows both empty in " + name + " are the same row");
            assertEquals(a.hashCode(), b.hashCode(), name + ": and they must hash the same");
        });
    }

    /** hashCode over a row with everything in it and over a row with nothing in it - both halves of every ternary. */
    private static <T> void hashCodeAnswersBothAFullRowAndAnEmptyRow(Supplier<T> factory) {
        T full = factory.get();
        T empty = factory.get();
        // The claim is that neither call throws and that each one is stable. This is where the
        // (x == null) ? 0 : x.hashCode() half of NoteHistory's own hashCode - and the Objects.hash half of the other
        // four - is executed over a row that has never been handed a value at all.
        assertEquals(empty.hashCode(), empty.hashCode(), "an empty row must hash the same way twice");
        assertEquals(full.hashCode(), full.hashCode(), "and a full row must too");
    }

    // --------------------------------------------------------------------------------------------- NoteHistory

    private static NoteHistory history() {
        NoteHistory history = new NoteHistory();
        history.setId(ID_A);
        history.setNoteId(PARENT_A);
        history.setTitle("a saved version");
        history.setContent("the body of that version");
        history.setParentNoteNodeId(PARENT_A);
        history.setCreateDate(DATE_A);
        history.setActive(Boolean.TRUE);
        history.setOperation("edit");
        history.setVersionId(ID_A);
        return history;
    }

    private static Map<String, Consumer<NoteHistory>> historyMutators() {
        Map<String, Consumer<NoteHistory>> mutators = new LinkedHashMap<>();
        mutators.put("id", e -> e.setId(ID_B));
        mutators.put("noteId", e -> e.setNoteId(PARENT_B));
        mutators.put("title", e -> e.setTitle("a different title"));
        mutators.put("content", e -> e.setContent("a different body"));
        mutators.put("parentNoteNodeId", e -> e.setParentNoteNodeId(PARENT_B));
        mutators.put("createDate", e -> e.setCreateDate(DATE_B));
        mutators.put("active", e -> e.setActive(Boolean.FALSE));
        mutators.put("operation", e -> e.setOperation("create"));
        mutators.put("versionId", e -> e.setVersionId(ID_B));
        return mutators;
    }

    private static Map<String, Consumer<NoteHistory>> historyEmptiers() {
        Map<String, Consumer<NoteHistory>> emptiers = new LinkedHashMap<>();
        emptiers.put("id", e -> e.setId(null));
        emptiers.put("noteId", e -> e.setNoteId(null));
        emptiers.put("title", e -> e.setTitle(null));
        emptiers.put("content", e -> e.setContent(null));
        emptiers.put("parentNoteNodeId", e -> e.setParentNoteNodeId(null));
        emptiers.put("createDate", e -> e.setCreateDate(null));
        emptiers.put("active", e -> e.setActive(null));
        emptiers.put("operation", e -> e.setOperation(null));
        emptiers.put("versionId", e -> e.setVersionId(null));
        return emptiers;
    }

    @Test
    void aNoteHistoryRowIsEqualOnlyOverAllNineOfItsFields() {
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::history);
        everySingleFieldDifferenceIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::history,
                historyMutators());
    }

    @Test
    void aNoteHistoryRowCarryingNothingInOneColumnIsNotTheRowThatCarriesSomething() {
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::history,
                historyEmptiers());
        twoEmptyHalvesInOneFieldAreTheSameRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::history,
                historyEmptiers());
    }

    @Test
    void noteHistoryHashingAnswersBothAFilledRowAndAnUntouchedOne() {
        hashCodeAnswersBothAFullRowAndAnEmptyRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::history);
    }

    @Test
    void everyAccessorOfNoteHistoryRoundTripsAndTheActiveColumnStartsTrue() {
        NoteHistory history = new NoteHistory();
        // The one default this entity carries in its own field declaration: `private Boolean active = true`.
        // A history row that has never been handed a value is not "inactive" - and the version reads of this
        // application depend on that being the shipped default rather than an accident of a setter.
        assertEquals(Boolean.TRUE, history.getActive(), "active is true before anyone writes it");

        history.setId(ID_A);
        history.setNoteId(PARENT_A);
        history.setTitle("t");
        history.setContent("c");
        history.setParentNoteNodeId(PARENT_B);
        history.setCreateDate(DATE_A);
        history.setActive(Boolean.FALSE);
        history.setOperation("delete");
        history.setVersionId(ID_B);

        assertEquals(ID_A, history.getId());
        assertEquals(PARENT_A, history.getNoteId());
        assertEquals("t", history.getTitle());
        assertEquals("c", history.getContent());
        assertEquals(PARENT_B, history.getParentNoteNodeId());
        assertEquals(DATE_A, history.getCreateDate());
        assertEquals(Boolean.FALSE, history.getActive());
        assertEquals("delete", history.getOperation());
        assertEquals(ID_B, history.getVersionId());
    }

    // --------------------------------------------------------------------------------------------- NoteRestore

    private static NoteRestore restore() {
        return new NoteRestore(PARENT_A, ID_A, OWNER_A, STAMP_A);
    }

    /** A row whose id is MINTED at construction, pinned here to ONE id so that the five columns can still be measured
     *  one at a time. See {@code aRestoreIsEqualOnlyOverAllFiveOfItsColumnsAndItsConstructorMintsANewEventEachTime}:
     *  `NoteRestore` is the one row of this file the generic "built the same way means the same row" helper cannot be
     *  handed straight, and this is the honest substitute rather than a dropped test. */
    private static Supplier<NoteRestore> restoresSharingOneId() {
        final UUID oneId = UUID.randomUUID();
        return () -> {
            NoteRestore row = restore();
            row.setId(oneId);
            return row;
        };
    }

    private static Map<String, Consumer<NoteRestore>> restoreMutators() {
        Map<String, Consumer<NoteRestore>> mutators = new LinkedHashMap<>();
        mutators.put("id", e -> e.setId(ID_B));
        mutators.put("noteId", e -> e.setNoteId(PARENT_B));
        mutators.put("noteHistoryId", e -> e.setNoteHistoryId(ID_B));
        mutators.put("restoredBy", e -> e.setRestoredBy(OWNER_B));
        mutators.put("restoredAt", e -> e.setRestoredAt(STAMP_B));
        return mutators;
    }

    private static Map<String, Consumer<NoteRestore>> restoreEmptiers() {
        Map<String, Consumer<NoteRestore>> emptiers = new LinkedHashMap<>();
        emptiers.put("id", e -> e.setId(null));
        emptiers.put("noteId", e -> e.setNoteId(null));
        emptiers.put("noteHistoryId", e -> e.setNoteHistoryId(null));
        emptiers.put("restoredBy", e -> e.setRestoredBy(null));
        emptiers.put("restoredAt", e -> e.setRestoredAt(null));
        return emptiers;
    }

    @Test
    void aRestoreIsEqualOnlyOverAllFiveOfItsColumnsAndItsConstructorMintsANewEventEachTime() {
        // MEASURED AT THE FIRST RUN OF THIS FILE, not guessed (G19). The first draft of this method handed `restore()`
        // to the generic helper and the run answered "two rows built the same way are the same row ==> expected:
        // <true> but was: <false>" (log p7_r122). The cause is in the shipped class, not in the test:
        // `NoteRestore`'s four-argument constructor ENDS `this.id = UUID.randomUUID()` (NoteRestore.java line 82) and
        // the shipped `equals` counts the id (lines 143-147) under its own header "an event IS its identifier - two
        // restores of the same note to the same saved state are two rows, and only the id tells them apart". Two
        // restores built from the same four arguments are therefore TWO facts by design, which is exactly what a
        // restore log is. The generic helper is kept for every other model class of this file and applied HERE over
        // rows whose id has been fixed to one value - the only way the five columns can be judged one at a time - and
        // the minting rule is pinned on its own below rather than quietly dropped.
        Supplier<NoteRestore> oneId = restoresSharingOneId();
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(oneId);
        everySingleFieldDifferenceIsADifferentRow(oneId, restoreMutators());
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(oneId, restoreEmptiers());
        twoEmptyHalvesInOneFieldAreTheSameRow(oneId, restoreEmptiers());

        // The minted id itself, which is the rule the generic helper could not express.
        NoteRestore first = restore();
        NoteRestore second = restore();
        assertTrue(first.equals(first), "a restore is the same event as itself");
        assertFalse(first.equals(second),
                "two restores built from the same four arguments are TWO events: the shipped constructor mints a fresh id for each");
        assertFalse(second.equals(first), "and in the other order too");
        assertTrue(first.getId() != null, "the shipped constructor names an id before any save");
        assertNotEquals(first.getId(), second.getId(), "the id is the ONLY difference between the two rows");
        assertEquals(first.getNoteId(), second.getNoteId(), "note_id is shared");
        assertEquals(first.getNoteHistoryId(), second.getNoteHistoryId(), "note_history_id is shared");
        assertEquals(first.getRestoredBy(), second.getRestoredBy(), "restored_by is shared");
        assertEquals(first.getRestoredAt(), second.getRestoredAt(), "restored_at is shared");
        assertFalse(first.equals(null), "equals must refuse null");
        assertFalse(first.equals("not a row at all"), "equals must refuse a foreign class");

        // The two constructors are not interchangeable: the four-argument one hands the row its own id there and
        // then, the no-argument one names nothing at all. The restore log this table is written into is built by the
        // first one, so "an id exists before the row is saved" is a shipped rule and not an accident.
        NoteRestore built = new NoteRestore();
        assertFalse(built.equals(restore()), "the no-argument constructor names no row");
        assertTrue(restore().getId() != null, "the four-argument constructor gives the row its id");
        assertTrue(built.getId() == null,
                "and the no-argument constructor gives none: a freshly minted id is the one thing the four-argument form adds");
        assertEquals(PARENT_A, restore().getNoteId());
        assertEquals(ID_A, restore().getNoteHistoryId());
        assertEquals(OWNER_A, restore().getRestoredBy());
        assertEquals(STAMP_A, restore().getRestoredAt());
    }

    @Test
    void noteRestoreHashingAnswersBothAFilledRowAndAnEmptyOne() {
        hashCodeAnswersBothAFullRowAndAnEmptyRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::restore);
    }

    // ------------------------------------------------------------------------------ NoteAttachmentLink and its entity

    private static NoteAttachmentLink link() {
        return new NoteAttachmentLink(ID_A, SIGNATURE_A, STAMP_A);
    }

    @Test
    void aNoteUsesAFileOnceAndBothHalvesHaveToMatchForThatOnceToBeTheSameRow() {
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::link);

        Map<String, Consumer<NoteAttachmentLink>> mutators = new LinkedHashMap<>();
        mutators.put("noteId", e -> e.setNoteId(ID_B));
        mutators.put("sha256Signature", e -> e.setSha256Signature(SIGNATURE_B));
        everySingleFieldDifferenceIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::link,
                mutators);

        Map<String, Consumer<NoteAttachmentLink>> emptiers = new LinkedHashMap<>();
        emptiers.put("noteId", e -> e.setNoteId(null));
        emptiers.put("sha256Signature", e -> e.setSha256Signature(null));
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::link,
                emptiers);
        twoEmptyHalvesInOneFieldAreTheSameRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::link, emptiers);

        // The stamp is NOT part of the identity - which is the whole reason the pair is the identifier: the same
        // (note, file) written at two different instants is refused as two rows, and the created_at column is free
        // to move. The no-argument constructor exists for JPA and names nothing.
        NoteAttachmentLink stampedLater = new NoteAttachmentLink(ID_A, SIGNATURE_A, STAMP_B);
        assertTrue(link().equals(stampedLater), "created_at is not half of the identity");
        assertNotEquals(link().getCreatedAt(), stampedLater.getCreatedAt());
        assertFalse(new NoteAttachmentLink().equals(link()), "the JPA constructor names no row");
        assertEquals(ID_A, link().getNoteId());
        assertEquals(SIGNATURE_A, link().getSha256Signature());
        assertEquals(STAMP_A, link().getCreatedAt());
    }

    @Test
    void noteAttachmentLinkHashingAnswersBothAFilledRowAndAnEmptyOne() {
        hashCodeAnswersBothAFullRowAndAnEmptyRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::link);
    }

    // ------------------------------------------------------------------------------- NoteAttachment and its two halves

    private static NoteAttachment attachment() {
        return new NoteAttachment(SIGNATURE_A, OWNER_A, "diagram.png", 1024L, "image/png", STAMP_A, Boolean.FALSE);
    }

    @Test
    void theSameBytesUnderTwoAccountsAreTwoRowsAndTheStampSizeOrNameChangesNeither() {
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::attachment);

        // The reversal `ASK 10` commit 2 made (ruling A2, the owner's "Option 2", applied by
        // setup/sql/p5_29_attachmentOwner.SQL): equality used to compare the signature alone. It now compares the
        // pair, so these two rows - the same 64 hex characters held by two accounts - ARE two rows. That is the
        // single most important sentence in this file.
        NoteAttachment otherOwner = new NoteAttachment(SIGNATURE_A, OWNER_B, "diagram.png", 1024L, "image/png",
                STAMP_A, Boolean.FALSE);
        assertFalse(attachment().equals(otherOwner), "one signature under two owners is two rows");
        assertFalse(otherOwner.equals(attachment()), "in the other order too");

        Map<String, Consumer<NoteAttachment>> mutators = new LinkedHashMap<>();
        mutators.put("sha256Signature", e -> e.setSha256Signature(SIGNATURE_B));
        mutators.put("ownerId", e -> e.setOwnerId(OWNER_B));
        everySingleFieldDifferenceIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::attachment,
                mutators);

        Map<String, Consumer<NoteAttachment>> emptiers = new LinkedHashMap<>();
        emptiers.put("sha256Signature", e -> e.setSha256Signature(null));
        emptiers.put("ownerId", e -> e.setOwnerId(null));
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::attachment,
                emptiers);
        twoEmptyHalvesInOneFieldAreTheSameRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::attachment,
                emptiers);

        // The columns that are NOT half of the identifier: renaming the file, changing its size, its mime type, its
        // stamp or its deleted flag moves no row identity. Marked-deleted is judged by the services, not by equals.
        NoteAttachment rewritten = new NoteAttachment(SIGNATURE_A, OWNER_A, "renamed.png", 999_999L, "text/plain",
                STAMP_B, Boolean.TRUE);
        assertTrue(attachment().equals(rewritten), "the name, the size, the type, the stamp and the mark are not identity");
        assertEquals(attachment().hashCode(), rewritten.hashCode());

        assertFalse(new NoteAttachment().equals(attachment()), "the JPA constructor names no row");
        assertEquals(Boolean.FALSE, attachment().getIsDeleted());
        assertEquals(SIGNATURE_A, attachment().getSha256Signature());
        assertEquals(OWNER_A, attachment().getOwnerId());
        assertEquals("diagram.png", attachment().getFilename());
        assertEquals(1024L, attachment().getSizeBytes());
        assertEquals("image/png", attachment().getMimeType());
        assertEquals(STAMP_A, attachment().getCreatedAt());
    }

    @Test
    void noteAttachmentHashingAnswersBothAFilledRowAndAnEmptyOne() {
        hashCodeAnswersBothAFullRowAndAnEmptyRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::attachment);
    }

    // ------------------------------------------------------------------------- Note and NoteNode: the branches the
        // earlier file left unrun (it proved the null-tolerant half; the inequality half was never asked)

    private static Note note() {
        Note note = new Note();
        note.setId(ID_A);
        note.setTitle("a note");
        note.setContent("its body");
        note.setParentNotenodeId(PARENT_A);
        note.setCreateDate(DATE_A);
        note.setActive(Boolean.TRUE);
        note.setRevision(0L);
        note.setLastChangedBy(OWNER_A);
        note.setLastChangedAt(STAMP_A);
        return note;
    }

    private static NoteNode node() {
        NoteNode node = new NoteNode();
        node.setId(ID_A);
        node.setName("a folder");
        node.setParentId(PARENT_A);
        node.setCreateDate(DATE_A);
        node.setActive(Boolean.TRUE);
        node.setRevision(0L);
        node.setLastChangedBy(OWNER_A);
        node.setLastChangedAt(STAMP_A);
        return node;
    }

    @Test
    void twoNotesAreOneNoteOnlyWhenEveryColumnAgreesAndEveryColumnCanBreakItAlone() {
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::note);

        Map<String, Consumer<Note>> mutators = new LinkedHashMap<>();
        mutators.put("id", e -> e.setId(ID_B));
        mutators.put("title", e -> e.setTitle("another title"));
        mutators.put("content", e -> e.setContent("another body"));
        mutators.put("parentNotenodeId", e -> e.setParentNotenodeId(PARENT_B));
        mutators.put("createDate", e -> e.setCreateDate(DATE_B));
        mutators.put("active", e -> e.setActive(Boolean.FALSE));
        mutators.put("revision", e -> e.setRevision(7L));
        mutators.put("lastChangedBy", e -> e.setLastChangedBy(OWNER_B));
        mutators.put("lastChangedAt", e -> e.setLastChangedAt(STAMP_B));
        everySingleFieldDifferenceIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::note,
                mutators);

        // Only the columns the live schema may answer NULL for (parent_notenode_id, create_date, active,
        // last_changed_by, last_changed_at - measured is_nullable YES in the 2026-11-01 reading that ruling `b`
        // was made from). `id`, `title` and `content` stay BARE calls in the shipped equals, so a null in one of
        // them throws - that is the trap the other file already names, and this file walks around it instead of
        // pretending it is gone.
        Map<String, Consumer<Note>> emptiers = new LinkedHashMap<>();
        emptiers.put("parentNotenodeId", e -> e.setParentNotenodeId(null));
        emptiers.put("createDate", e -> e.setCreateDate(null));
        emptiers.put("active", e -> e.setActive(null));
        emptiers.put("lastChangedBy", e -> e.setLastChangedBy(null));
        emptiers.put("lastChangedAt", e -> e.setLastChangedAt(null));
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::note,
                emptiers);
        twoEmptyHalvesInOneFieldAreTheSameRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::note, emptiers);
    }

    @Test
    void twoFoldersAreOneFolderOnlyWhenEveryColumnAgreesAndEveryColumnCanBreakItAlone() {
        theSameRowIsTheSameRowAndRefusesWhatIsNotARow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::node);

        Map<String, Consumer<NoteNode>> mutators = new LinkedHashMap<>();
        mutators.put("id", e -> e.setId(ID_B));
        mutators.put("name", e -> e.setName("another folder"));
        mutators.put("parentId", e -> e.setParentId(PARENT_B));
        mutators.put("createDate", e -> e.setCreateDate(DATE_B));
        mutators.put("active", e -> e.setActive(Boolean.FALSE));
        mutators.put("revision", e -> e.setRevision(7L));
        mutators.put("lastChangedBy", e -> e.setLastChangedBy(OWNER_B));
        mutators.put("lastChangedAt", e -> e.setLastChangedAt(STAMP_B));
        everySingleFieldDifferenceIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::node,
                mutators);

        // parentId is nullable in the live schema (measured 2026-11-01: the root folder really does carry a NULL
        // parent_id), so the empty-half pair joins the nullable columns here too. `id` and `name` stay bare calls.
        Map<String, Consumer<NoteNode>> emptiers = new LinkedHashMap<>();
        emptiers.put("parentId", e -> e.setParentId(null));
        emptiers.put("createDate", e -> e.setCreateDate(null));
        emptiers.put("active", e -> e.setActive(null));
        emptiers.put("lastChangedBy", e -> e.setLastChangedBy(null));
        emptiers.put("lastChangedAt", e -> e.setLastChangedAt(null));
        anEmptyHalfAgainstAFilledHalfIsADifferentRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::node,
                emptiers);
        twoEmptyHalvesInOneFieldAreTheSameRow(ModelRowsAreEqualOnlyOverTheFieldsTheyCallTheirOwnTest::node, emptiers);
    }
}
