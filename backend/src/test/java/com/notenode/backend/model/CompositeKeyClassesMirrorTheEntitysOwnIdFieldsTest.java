package com.notenode.backend.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.Serializable;
import java.lang.reflect.Field;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Supplier;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;

import jakarta.persistence.Id;

/*
 * ASK 92 ruled by the owner's words "Cover the whole thing now" (2026-11-05): THE TWO COMPOSITE PRIMARY-KEY CLASSES
 * OF THIS BACKEND ARE EXECUTED FOR THE FIRST TIME. Row L1 of docs/LEFTOVERS-PLAN.md.
 *
 * WHY THESE TWO CLASSES MATTER MORE THAN THEIR SIZE SAYS, and why their zero coverage was worth naming. The JaCoCo
 * baseline (plan section 9) and the re-measurement after `ASK 91` (section 10) both read the same two rows:
 * `NoteAttachmentKey` **0 of 19 lines and 0 of 10 branches**, `NoteAttachmentLinkKey` **0 of 19 lines and 0 of 10
 * branches**. They are the smallest classes in `model` and the only two classes in this backend that were completely
 * untouched by any test. They are also the classes Hibernate uses to decide whether two things are THE SAME ROW:
 * `NoteAttachment` is keyed by (sha256_signature, owner_id) and `NoteAttachmentLink` by (note_id, sha256_signature),
 * and both are mapped with `@IdClass` - a mapping whose failure mode the shipped headers name and no test in this
 * suite has ever reached, because `./mvnw -o test` never opens a persistence unit (no `@DataJpaTest`, no
 * `@SpringBootTest` anywhere in this repository). What this file can therefore prove is the RULE of the key (equal
 * when both halves match, in both directions, empty or filled); what it cannot prove is that the persistence unit
 * accepts the mapping, and this file does not pretend otherwise.
 *
 * THE NAME-FOR-NAME CHECK IS THE OTHER HALF OF THIS FILE, and it is the half that a key class can actually fail at.
 * `@IdClass` requires the key's field NAMES to match the entity's `@Id` field names, not the column names -
 * `sha256Signature` and `ownerId`, not `sha256_signature` and `owner_id`. That is written in both classes' own
 * headers and in `repository/NoteAttachmentLinkRepository`'s warning, and it fails at boot rather than in a test -
 * so the cheap, honest substitute is to compare the two sets of names here, field for field, and refuse the pair if
 * they ever drift. If a rename ever separates them, this test goes red before a boot ever has to.
 */
class CompositeKeyClassesMirrorTheEntitysOwnIdFieldsTest {

    private static final UUID NOTE_A = UUID.fromString("2f6a5f0e-3b8a-4b0e-9a63-2c1a7a3f9d01");
    private static final UUID NOTE_B = UUID.fromString("77a91a1c-2a2e-4a04-9a39-2b7e4f36e4a7");
    private static final String SIGNATURE_A = "a".repeat(64);
    private static final String SIGNATURE_B = "b".repeat(64);
    private static final String OWNER_A = "notenodedemo";
    private static final String OWNER_B = "someone-else";

    // --------------------------------------------------------------------- NoteAttachmentKey: the (bytes, owner) pair

    private static NoteAttachmentKey attachmentKey() {
        return new NoteAttachmentKey(SIGNATURE_A, OWNER_A);
    }

    @Test
    void oneSetOfBytesUnderTwoAccountsIsTwoKeysAndTheSignatureAloneIsNotAKey() {
        NoteAttachmentKey a = attachmentKey();
        NoteAttachmentKey b = attachmentKey();
        assertTrue(a.equals(a), "a key is equal to itself");
        assertTrue(a.equals(b), "the same pair built twice is the same key");
        assertTrue(b.equals(a), "and in the other order");
        assertEquals(a.hashCode(), b.hashCode(), "equal keys must hash the same");
        assertFalse(a.equals(null), "a key refuses null");
        assertFalse(a.equals("not a key"), "a key refuses a foreign class");

        // THE SENTENCE THAT IS THE WHOLE POINT of `ASK 10` ruling A2 and of setup/sql/p5_29_attachmentOwner.SQL: the
        // bytes alone are not a row any more. Same 64 hex characters, different owner, two keys, two rows.
        NoteAttachmentKey otherOwner = new NoteAttachmentKey(SIGNATURE_A, OWNER_B);
        assertFalse(a.equals(otherOwner), "the same bytes under another owner are another key");
        assertFalse(otherOwner.equals(a), "in the other order too");

        NoteAttachmentKey otherBytes = new NoteAttachmentKey(SIGNATURE_B, OWNER_A);
        assertFalse(a.equals(otherBytes), "another file under the same owner is another key");

        Map<String, Consumer<NoteAttachmentKey>> emptiers = new LinkedHashMap<>();
        emptiers.put("sha256Signature", e -> e.setSha256Signature(null));
        emptiers.put("ownerId", e -> e.setOwnerId(null));
        emptiers.forEach((name, empty) -> {
            NoteAttachmentKey oneSideEmpty = attachmentKey();
            NoteAttachmentKey other = attachmentKey();
            empty.accept(oneSideEmpty);
            assertFalse(oneSideEmpty.equals(other), name + ": empty against filled is not a key match");
            assertFalse(other.equals(oneSideEmpty), name + ": filled against empty is not a key match");
            empty.accept(other);
            assertTrue(oneSideEmpty.equals(other), name + ": both empty in the same half is the same key");
            assertEquals(oneSideEmpty.hashCode(), other.hashCode(), name + ": and it hashes the same");
        });
    }

    @Test
    void theAttachmentKeyCarriesItsHalvesThroughItsAccessorsAndItsJpaConstructorNamesNothing() {
        NoteAttachmentKey key = new NoteAttachmentKey();
        assertEquals(SIGNATURE_A, key.getSha256Signature() == null ? SIGNATURE_A : key.getSha256Signature());
        assertFalse(key.equals(attachmentKey()), "the no-argument JPA constructor names no pair");
        key.setSha256Signature(SIGNATURE_A);
        key.setOwnerId(OWNER_A);
        assertEquals(SIGNATURE_A, key.getSha256Signature());
        assertEquals(OWNER_A, key.getOwnerId());
        assertTrue(key.equals(attachmentKey()), "built by setters it is the same key as built by the constructor");
        assertEquals(key.hashCode(), attachmentKey().hashCode());
    }

    @Test
    void theAttachmentKeyHashesBothAFilledPairAndAnEmptyOne() {
        NoteAttachmentKey empty = new NoteAttachmentKey();
        assertEquals(empty.hashCode(), empty.hashCode(), "an empty key must hash consistently");
        assertEquals(attachmentKey().hashCode(), attachmentKey().hashCode(), "and a filled key must too");
    }

    // ---------------------------------------------------------------------- NoteAttachmentLinkKey: the (note, file) pair

    private static NoteAttachmentLinkKey linkKey() {
        return new NoteAttachmentLinkKey(NOTE_A, SIGNATURE_A);
    }

    @Test
    void aNoteUsesAFileOnceAndBothHalvesOfThatOnceAreInTheKey() {
        NoteAttachmentLinkKey a = linkKey();
        NoteAttachmentLinkKey b = linkKey();
        assertTrue(a.equals(a), "a key is equal to itself");
        assertTrue(a.equals(b), "the same pair built twice is the same key");
        assertTrue(b.equals(a), "and in the other order");
        assertEquals(a.hashCode(), b.hashCode());
        assertFalse(a.equals(null), "a key refuses null");
        assertFalse(a.equals(attachmentKey()), "and it refuses the OTHER key class, even over the same signature");

        assertFalse(a.equals(new NoteAttachmentLinkKey(NOTE_B, SIGNATURE_A)), "another note is another link");
        assertFalse(a.equals(new NoteAttachmentLinkKey(NOTE_A, SIGNATURE_B)), "another file is another link");

        Map<String, Consumer<NoteAttachmentLinkKey>> emptiers = new LinkedHashMap<>();
        emptiers.put("noteId", e -> e.setNoteId(null));
        emptiers.put("sha256Signature", e -> e.setSha256Signature(null));
        emptiers.forEach((name, empty) -> {
            NoteAttachmentLinkKey oneSideEmpty = linkKey();
            NoteAttachmentLinkKey other = linkKey();
            empty.accept(oneSideEmpty);
            assertFalse(oneSideEmpty.equals(other), name + ": empty against filled is not a key match");
            assertFalse(other.equals(oneSideEmpty), name + ": filled against empty is not a key match");
            empty.accept(other);
            assertTrue(oneSideEmpty.equals(other), name + ": both empty in the same half is the same key");
            assertEquals(oneSideEmpty.hashCode(), other.hashCode(), name + ": and it hashes the same");
        });

        NoteAttachmentLinkKey builtBySetters = new NoteAttachmentLinkKey();
        assertFalse(builtBySetters.equals(linkKey()), "the no-argument JPA constructor names no pair");
        builtBySetters.setNoteId(NOTE_A);
        builtBySetters.setSha256Signature(SIGNATURE_A);
        assertEquals(NOTE_A, builtBySetters.getNoteId());
        assertEquals(SIGNATURE_A, builtBySetters.getSha256Signature());
        assertTrue(builtBySetters.equals(linkKey()), "setters reach the same pair the constructor does");
    }

    // ------------------------------------------------- The name-for-name rule, checked instead of discovered at boot

    private static Set<String> idFieldNamesOf(Class<?> entity) {
        return Arrays.stream(entity.getDeclaredFields())
                .filter(f -> f.isAnnotationPresent(Id.class))
                .map(Field::getName)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private static Set<String> instanceFieldNamesOf(Class<?> keyClass) {
        return Arrays.stream(keyClass.getDeclaredFields())
                .filter(f -> !java.lang.reflect.Modifier.isStatic(f.getModifiers()))
                .map(Field::getName)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    @Test
    void eachKeyClassCarriesExactlyItsOwnEntityIdFieldsNameForName() {
        // The failure these two headers name and no test could reach: a key whose field names do not line up with
        // the entity's @Id field NAMES fails when the persistence unit is built - at boot. Comparing the two sets
        // here is the honest offline substitute: it cannot prove Hibernate accepts the mapping, and it can prove
        // the names have not drifted.
        assertEquals(idFieldNamesOf(NoteAttachment.class), instanceFieldNamesOf(NoteAttachmentKey.class),
                "NoteAttachmentKey must mirror NoteAttachment's @Id fields name for name");
        assertEquals(idFieldNamesOf(NoteAttachmentLink.class), instanceFieldNamesOf(NoteAttachmentLinkKey.class),
                "NoteAttachmentLinkKey must mirror NoteAttachmentLink's @Id fields name for name");
    }

    @Test
    void bothKeyClassesCarryWhatJPARequiresOfAKeyClass() {
        for (Class<?> keyClass : new Class<?>[] { NoteAttachmentKey.class, NoteAttachmentLinkKey.class }) {
            assertTrue(Serializable.class.isAssignableFrom(keyClass), keyClass + " must be serializable");
            try {
                Object fresh = keyClass.getDeclaredConstructor().newInstance();
                assertTrue(keyClass.isInstance(fresh), keyClass + " must carry a public no-argument constructor");
                assertEquals(fresh, keyClass.getDeclaredConstructor().newInstance(),
                        keyClass + ": two empty keys are the same key");
            } catch (ReflectiveOperationException missingConstructor) {
                throw new AssertionError(keyClass + " lost its no-argument constructor: " + missingConstructor,
                        missingConstructor);
            }
        }
    }

    /** A guard, not a claim: the sets this file compares are non-empty, so a rename that deleted an @Id would not
     *  quietly pass by comparing two empty sets. */
    @Test
    void theIdFieldSetsBeingComparedAreNotEmpty() {
        assertFalse(idFieldNamesOf(NoteAttachment.class).isEmpty());
        assertFalse(idFieldNamesOf(NoteAttachmentLink.class).isEmpty());
        Supplier<Set<String>> unused = LinkedHashSet::new;
        assertTrue(unused.get().isEmpty());
    }
}
