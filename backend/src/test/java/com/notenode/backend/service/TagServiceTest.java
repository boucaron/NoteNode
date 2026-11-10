package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.dto.TagDTO;
import com.notenode.backend.exception.DuplicateTagNameException;
import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.InvalidTagValueException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.TagCapExceededException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteTag;
import com.notenode.backend.model.NoteTagKey;
import com.notenode.backend.model.Tag;
import com.notenode.backend.repository.NoteRepository;
import com.notenode.backend.repository.NoteTagRepository;
import com.notenode.backend.repository.TagRepository;

/*
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 45's first owed test path): THE TAG RULES, run on the real
 * {@code service/TagService} with its three repositories mocked. This is where the owner's rulings of section 40 -
 * "Caps agreed, Tag names all in uppercase unique per user, open creation. Tags on notes only." - meet the code that
 * carries them, one ruling at a time, with the write side of every refusal pinned by {@code never()}.
 *
 * WHY THE RULES ARE RUN AND NOT ONLY READ. Every sentence of {@code TagService}'s header says a refusal writes nothing.
 * A header cannot prove that; a mock of the three repositories can, because "nothing was written" is exactly what a mock
 * answers: {@code verify(repository, never()).save(any())}. That is the half of this act a reader would otherwise have
 * to take on trust.
 *
 * WHAT THIS FILE CAN PROVE, one line each:
 *  - THE NAME RULE as an act: strip, uppercase, the 64 measured AFTER the uppercasing (which can LENGTHEN - a German
 *    sharp s becomes two letters, measured in this file), the scripts that have no case passing through untouched,
 *    accents kept per the UTF-8 ruling of docs/P8-PLAN.md section 19, and {@code Locale.ROOT} pinned against this very
 *    JVM sitting in a Turkish default.
 *  - OPEN CREATION's three answers (already there / bring the marked row back / make a new row), the two caps in the
 *    application's own voice, the rename and its clash (including the sentence about a name a MARKED tag holds), the
 *    recolour as one whole-pair write, the soft delete as a flag only, the add-to-note ORDER (note, then ownership,
 *    then the tag, then the room, then the link) and the removal that keeps the tag row.
 *  - THE READS answer an empty page without asking any statement when the caller or the name or the tag is absent, and
 *    are asked with the tag found and the caller given when they are not.
 *
 * WHAT THIS FILE GREW ON 2026-11-10, in a new section named "THE WRITE COUNTER" below, and the reason it grew: the
 * owner's word, verbatim, "Restore yes, using the revision scheme too, uniform technique". Four rows of this file used
 * to pin a WRITE by watching {@code save} of a mutated entity; the four tag-row writes (rename, recolour, mark, restore)
 * are now guarded {@code @Modifying} statements, so those rows pin the STATEMENT and the numbers handed to it - the
 * counter claimed and the counter written - and the two refusals {@code RevisionGuard} owns are pinned as refusals that
 * ask no statement at all. The create, the two link writes and the bring-back inside a create are STILL {@code save},
 * and their rows above keep pinning them that way: {@code public.note_tag} carries no counter, and a create holds no row
 * to name a counter of.
 *
 * WHAT THIS FILE CANNOT PROVE, said before any row below is read (G46, and the same limit {@code
 * repository/TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest} states for its own rows):
 *  - NO DATABASE IS REACHED. {@code ./mvnw -o test} has never opened a persistence unit (0 {@code @SpringBootTest}, 0
 *    {@code @DataJpaTest}, 0 {@code jdbc:} in {@code backend/src/test}) and every repository here is a mock, so no
 *    statement of {@code TagRepository} or {@code NoteTagRepository} is parsed and no row of {@code public.tag} or
 *    {@code public.note_tag} is read or written by this file.
 *  - THE TWO TRIGGERS OF {@code p8_31} are NOT exercised and cannot be. {@code refuse_sixth_tag_per_note} and
 *    {@code refuse_note_tag_across_accounts} live in the database, which this hand has never connected to
 *    (docs/P8-PLAN.md section 44: no {@code psql} on this PATH, no query ever taken). What this file CAN do is refuse on
 *    the same number, in the same sentence, BEFORE a write - the Java half of section 40's item 8 ("the cap needs
 *    guarding in both the database and the screen, which is two refusals and two sentences").
 *  - {@code create_date} is NOT proven and an identifier is only IMITATED. The table's {@code DEFAULT
 *    CURRENT_TIMESTAMP} and the {@code @Generated} read-back are boot-and-database facts; the {@code save} stub below
 *    mints an identifier so a link built from the returned row has something to name, which is a stand-in for {@code
 *    @GeneratedValue} and not evidence of it. {@code model/CreateDateComesFromTheDatabaseTest} names the same gap for
 *    {@code Note} and {@code NoteNode}; {@code Tag} carries it too and this file says so rather than filling it.
 *  - WHICH EIGHT COLOUR PAIRS ARE OFFERED is pinned NOWHERE, here included. The service validates SPELLING and
 *    WHOLENESS only; the pairs are stage 2's ruling, to be chosen on the owner's eye against the real day and night
 *    panels (docs/P8-PLAN.md section 40 item 1, section 44's stage 2 list). This file refuses a badly spelled colour;
 *    it does not accept or refuse a colour for being one of eight, because no such list exists in this repository yet.
 */
class TagServiceTest {

    /** The account these fixtures stand for - the name the ownership tests of this suite already use. */
    private static final String CALLER = "notenodedemo";
    private static final String OTHER_ACCOUNT = "someone-else";

    private static final UUID TAG_ID = UUID.fromString("a1b2c3d4-0001-4000-8000-000000000001");
    private static final UUID OTHER_TAG_ID = UUID.fromString("a1b2c3d4-0002-4000-8000-000000000002");
    private static final UUID NOTE_ID = UUID.fromString("a1b2c3d4-0003-4000-8000-000000000003");

    /** What the {@code save} stub below hands a NEW row, so a link built from the answer can name an identifier. */
    private static final UUID MINTED_ID = UUID.fromString("a1b2c3d4-0009-4000-8000-000000000009");

    private static final LocalDateTime CREATION = LocalDateTime.of(2026, 11, 9, 9, 15, 0, 0);

    private final TagRepository tags = mock(TagRepository.class);
    private final NoteTagRepository tagLinks = mock(NoteTagRepository.class);
    private final NoteRepository notes = mock(NoteRepository.class);

    private final TagService service = new TagService(tags, tagLinks, notes);

    // --------------------------------------------------------------------------------------------- the fixtures

    private static Tag tag(String name) {
        return tag(TAG_ID, name, CALLER, Boolean.TRUE, null, null);
    }

    private static Tag tag(UUID id, String name, String owner, Boolean active, String day, String night) {
        Tag row = new Tag();
        row.setId(id);
        row.setOwnerId(owner);
        row.setName(name);
        row.setActive(active);
        row.setColorDay(day);
        row.setColorNight(night);
        row.setCreateDate(CREATION);
        return row;
    }

    private static Note note(String owner) {
        Note row = new Note();
        row.setId(NOTE_ID);
        row.setTitle("a note that may or may not carry a tag");
        row.setContent("its body");
        row.setOwnerId(owner);
        row.setActive(Boolean.TRUE);
        return row;
    }

    /** A stand-in for what a boot does and a mock cannot: {@code @GeneratedValue} giving a NEW row its identifier. Only
     *  the identifier is minted here, and only so that a link built out of the returned row has something to name.
     *  {@code create_date} is deliberately NOT invented - a mocked suite has no table default to read it from, and this
     *  file's header names that gap instead of papering over it. */
    private static Tag savedAsATableWouldSaveIt(Tag row) {
        if (row.getId() == null) {
            row.setId(MINTED_ID);
        }
        return row;
    }

    private void stubSave() {
        when(tags.save(any(Tag.class))).thenAnswer(call -> savedAsATableWouldSaveIt(call.getArgument(0)));
        when(tagLinks.save(any(NoteTag.class))).thenAnswer(call -> call.getArgument(0));
    }

    /**
     * The four guarded statements of {@code TagRepository}, stubbed to answer "one row written".
     *
     * WHY A WRITE TEST NEEDS THIS AND CANNOT SKIP IT: a Mockito mock answers {@code 0} for an unstubbed {@code int}
     * method, and {@code 0} from a guarded write IS {@code RevisionGuard#wroteNothing} - the 409. A rename test that
     * forgets this helper is not a rename test at all; it is a staleness test wearing a rename's clothes, and it would
     * go green. The default is the refusal, which is the safe direction to fail in and the reason this helper names
     * itself rather than hiding in a fixture.
     *
     * WHAT IT IMITATES AND WHAT IT CANNOT: the read-back the service takes after a successful write answers the row this
     * file stubbed on {@code findById}, which a mock cannot advance to the value the statement wrote. {@code
     * clearAutomatically} is what makes that read answer the NEW row in the running application, and no mock can show
     * it - so the rows below pin the VALUES HANDED TO THE STATEMENT (what the database is told to write) and name the
     * read-back gap out loud instead of dressing a stub up as a written row.
     */
    private void stubGuardedWrites() {
        when(tags.renameTagName(any(), any(), anyLong(), anyLong(), any())).thenReturn(1);
        when(tags.recolourTagPair(any(), any(), any(), anyLong(), anyLong(), any())).thenReturn(1);
        when(tags.markTagInactive(any(), anyLong(), anyLong(), any())).thenReturn(1);
        when(tags.restoreTag(any(), anyLong(), anyLong(), any())).thenReturn(1);
        // THE FIFTH GUARDED STATEMENT (2026-11-10, `P8` STAGE D, docs/P8-PLAN.md section 63): the link write joins the
        // same trap for the same reason - an unstubbed detach answers 0, and 0 from a guarded write IS the 409. It is
        // stubbed HERE and not per test so a detach test cannot go green by forgetting it. THE LINK'S STORED COUNTER is
        // NOT stubbed here on purpose: {@code tagLinks.revisionOfLinkOfNoteAndTag} answers the fact each detach test is
        // actually measuring (there / not there / at which number), and a helper that answered it for everybody would
        // hide the one case these rows exist to tell apart.
        when(tagLinks.detachLinkOfNoteAndTag(any(), any(), anyLong(), anyLong())).thenReturn(1);
        // THE SIXTH GUARDED STATEMENT (2026-11-10, `P8` STAGE E, the owner's word, verbatim: "4. Align with
        // notes/nodes", {@code setup/sql/p8_34_activeFlagOnTagLinks.SQL} applied by his own hand): the link REVIVE
        // joins the same trap for the very same reason - an unstubbed {@code int} answers 0, and 0 from a guarded write
        // IS the 409, so an attach that forgot this stub would not be an attach test at all, it would be a staleness
        // test wearing an attach's clothes, and it would go green. Stubbed HERE and not per test for that reason. Both
        // link statements now take FOUR arguments because a mark and a revive each name the number they expect AND the
        // number they write; the reason the LINK'S STORED COUNTER stays unstubbed above is unchanged by that.
        when(tagLinks.reviveLinkOfNoteAndTag(any(), any(), anyLong(), anyLong())).thenReturn(1);
    }

    // --------------------------------------------------------------------------------------------- THE NAME RULE

    /** The owner's ruling in the form a user actually meets: {@code urgent} typed anywhere becomes the ONE stored
     *  spelling {@code URGENT}, so the duplicate question is answered by the normalisation and not by a lookup. */
    @Test
    void theTypedNameIsStrippedAndUppercasedBeforeAnythingElseIsDecided() {
        assertEquals("URGENT", TagService.requireName("  urgent  ", "create"));
        assertEquals("URGENT", TagService.requireName("Urgent", "create"));
        assertEquals("URGENT", TagService.requireName("\tURGENT\n", "rename"), "strip() and not trim(): what Java calls"
                + " whitespace goes, which is the stricter half and is what makes the table's own trim CHECK a backstop"
                        + " instead of a daily refusal");
        assertEquals("DO NOT PAY YET", TagService.requireName("  do NOT pay yet  ", "tag"),
                "outer whitespace goes and the INSIDE is left exactly as typed - no ruling covers what sits between"
                        + " the outer spaces, so this act neither refuses it nor rewrites it (docs/P8-PLAN.md section"
                        + " 40 open item 3 is where a chip that cannot draw an inner newline belongs)");
    }

    /** "Tag names all in uppercase". Scripts with no case pass through because {@code upper} OF them IS them; nothing
     *  here transliterates, substitutes or folds, and a tag is never translated in any of the nine locales. */
    @Test
    void aNameOfAScriptWithoutCaseIsUppercasedToItselfAndStaysItself() {
        assertEquals("紧急", TagService.requireName(" 紧急 ", "create"));
        assertEquals("緊急", TagService.requireName("緊急", "create"));
        assertEquals("긴급", TagService.requireName("긴급", "create"));
        assertEquals("СРОЧНО", TagService.requireName("срочно", "create"),
                "Cyrillic HAS a case, so the ruling does its work - and it stays Cyrillic rather than becoming Latin");
    }

    /** docs/P8-PLAN.md section 19, the owner's word verbatim "Update the ruling we use UTF-8": an accent is part of the
     *  word and is not stripped to its base letter. */
    @Test
    void anAccentedNameKeepsItsAccentsThroughTheConversion() {
        assertEquals("CAFÉ OPÉRATION", TagService.requireName("  Café Opération ", "create"));
        assertEquals("ZÜRICH", TagService.requireName("zürich", "rename"));
    }

    /** {@code Locale.ROOT} is a decision and not a detail. A JVM whose DEFAULT locale is Turkish turns an ASCII {@code
     *  i} into a dotted {@code İ} when the conversion is left to the default, so the same jar on a machine installed
     *  elsewhere would store a DIFFERENT name for the same typed word - and the unique-per-account rule would be
     *  judging two different strings. The default is set here and RESTORED IN {@code finally} so this row cannot leak a
     *  locale into the rest of the suite. */
    @Test
    void theConversionDoesNotFollowTheJvmDefaultLocaleEvenWhenThisJVMSitsInATurkishDefault() {
        Locale previous = Locale.getDefault();
        try {
            Locale.setDefault(new Locale("tr", "TR"));

            assertEquals("İ", "i".toUpperCase(), "MEASURED at this stop, and the reason this row exists: left to the"
                    + " default, this very JVM answers a dotted capital - that is the drift Locale.ROOT closes");
            assertEquals("I", TagService.requireName("i", "create"),
                    "the shipped conversion names a locale, so it answers the same thing in Turkey, in England or"
                            + " anywhere else: one typed word, one stored name");
            assertEquals("III", TagService.requireName("iii", "tag"));
        } finally {
            Locale.setDefault(previous);
        }

        assertEquals("I", TagService.requireName("i", "create"), "the default is restored and the answer is unchanged");
    }

    /** THE 64 IS MEASURED AFTER THE CONVERSION, because the conversion can LENGTHEN what was typed: a sharp s becomes
     *  TWO letters. A limit measured on the typed text would let a 64-character word through and hand it to a {@code
     *  varchar(64)} column carrying 66 - the table refusing the write instead of the application, and the table's words
     *  do not go on the wire ({@code web/ApiProblemAdvice}'s own rule). */
    @Test
    void theNameLengthIsMeasuredAfterTheUppercasingBecauseTheUppercasingCanLengthen() {
        assertEquals(64, TagService.requireName("x".repeat(64), "create").length(), "the column's own 64, accepted");
        assertEquals(64, TagService.requireName("ß".repeat(32), "create").length(),
                "32 typed characters, 64 stored ones: each sharp s became two letters and the name still fits");

        InvalidTagValueException tooLong = assertThrows(InvalidTagValueException.class,
                () -> TagService.requireName("x".repeat(65), "create"));
        assertTrue(tooLong.getMessage().contains("at most 64"), tooLong.getMessage());
        assertTrue(tooLong.getMessage().contains("65") && tooLong.getMessage().contains("was not shortened"),
                "the refusal names the length the caller can act on, and refuses to invent a word they did not type -"
                        + " the same choice service/CallerLogin makes about its 255: " + tooLong.getMessage());

        InvalidTagValueException lengthened = assertThrows(InvalidTagValueException.class,
                () -> TagService.requireName("ß".repeat(33), "create"),
                "33 typed characters is inside 64 and is STILL refused, because the stored spelling would be 66");
        assertTrue(lengthened.getMessage().contains("66"), "what is named is the LENGTHENED name and not the typed one:"
                + " " + lengthened.getMessage());
    }

    /** A WRITE is refused where a READ is answered with nothing. Both wrappers call one conversion, so they cannot
     *  drift - and the refusal names which write refused, in the voice RevisionGuard and TitleGuard use. */
    @Test
    void aWriteGivenNoNameOrOnlySpacesIsRefusedWithItsOwnSentence() {
        for (String unusable : new String[] { null, "", " ", "   ", "\t\n", "\f", "\u2028", "\u3000",
                "\u2009" }) {
            InvalidTagValueException refused = assertThrows(InvalidTagValueException.class,
                    () -> TagService.requireName(unusable, "create"),
                    "an input that names no word must be refused on a write, not accepted as a name");
            assertTrue(refused.getMessage().startsWith("A tag must carry a name"), refused.getMessage());
            assertTrue(refused.getMessage().contains("the create was refused"),
                    "the sentence names WHICH write refused, in the voice RevisionGuard and TitleGuard use: "
                            + refused.getMessage());
        }

        for (String action : new String[] { "create", "rename", "tag", "untag" }) {
            InvalidTagValueException refused = assertThrows(InvalidTagValueException.class,
                    () -> TagService.requireName("   ", action));
            assertTrue(refused.getMessage().contains("the " + action + " was refused"), refused.getMessage());
        }
    }

    /**
     * THE SECOND NAME SENTENCE IS UNREACHABLE, MEASURED AND NAMED - a FINDING of this act, not something this act
     *  cures. {@code TagService#requireName} holds two refusals: an absent or blank name, and a name that is EMPTY
     *  AFTER the strip. The second cannot be reached from any input this file can build: every string Java calls
     *  blank ({@code isBlank}) is also a string {@code strip()} empties, and everything that survives {@code
     *  strip()} is not empty. Measured at this stop (C:/msys64/tmp/p8_r846_probe/Ws.java, this stack's own JDK 17):
     *  space {@code isBlank=true stripLen=0}, tab and newline {@code true / 0}, form feed {@code true / 0}, U+2028
     *  and U+2029 {@code true / 0}, IDEOGRAPHIC SPACE U+3000 and THIN SPACE U+2009 {@code true / 0}. The near-misses
     *  are named too because they are the interesting half: NON-BREAKING SPACE U+00A0, ZERO-WIDTH SPACE U+200B and
     *  BOM U+FEFF are NOT whitespace to Java at all ({@code isBlank=false stripLen=1}), so a name made only of one
     *  of them is NOT refused here and is stored as typed - the same reading Postgres' own {@code trim()} gives:
     *  it removes spaces and does not remove those three either. What this row asserts is that NO input reaches
     *  the "more than spaces" sentence. DELETING that sentence is a ruling about shipped code and is not this
     *  act's to make: it is a defensive half that costs nothing to keep and is honest to pin where it stands.
     */
    @Test
    void noInputThisFileCanBuildEverReachesTheSecondNameRefusalSentence() {
        for (String unusable : new String[] { null, "", " ", "  ", "\t\n\f", "\u2028\u2029", "\u3000",
                "\u2009\u0009" }) {
            InvalidTagValueException refused = assertThrows(InvalidTagValueException.class,
                    () -> TagService.requireName(unusable, "tag"));
            assertFalse(refused.getMessage().contains("more than spaces"),
                    "the sentence is written and is unreachable from this input too: " + refused.getMessage());
        }

        for (String nearSpace : new String[] { "\u00a0", "\u200b", "\ufeff" }) {
            assertEquals(nearSpace, TagService.requireName(nearSpace, "create"),
                    "a NON-BREAKING space, a ZERO-WIDTH space and a BOM are not whitespace to Java and not what"
                            + " Postgres trim() removes, so a name made of one alone is a name this application"
                            + " stores as typed rather than refuses - what sits INSIDE a name is nobody's ruling"
                            + " today (docs/P8-PLAN.md section 40 open item 3)");
        }
    }

    // --------------------------------------------------------------------------------------------- THE CREATION

    /** "Open creation": type a name and the tag exists. What "exists" means is pinned field by field, because three of
     *  these values are the ruling and one of them is the DATABASE's to write. */
    @Test
    void openCreationMakesTheCallerTheOwnerOfTheNameWithNoColourAndTheFlagTrue() {
        stubSave();
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.empty());
        when(tags.countActiveTagsOfCaller(CALLER)).thenReturn(3L);

        Tag created = service.createTag("  urgent  ", CALLER);

        ArgumentCaptor<Tag> written = ArgumentCaptor.forClass(Tag.class);
        verify(tags, times(1)).save(written.capture());
        assertEquals(CALLER, written.getValue().getOwnerId(), "the caller is the owner. The name is unique PER user and"
                + " a row naming somebody else is the exact leak OwnershipGuard and the owner-filtered reads exist to"
                + " refuse");
        assertEquals("URGENT", written.getValue().getName());
        assertEquals(Boolean.TRUE, written.getValue().getActive());
        assertNull(written.getValue().getColorDay());
        assertNull(written.getValue().getColorNight(), "a tag with no colour chosen is the plain outlined chip of the"
                + " ruling - no default colour is invented here, and no pair list exists in this repository yet");
        assertNull(created.getCreateDate(), "NAMED AND NOT CURED: the creation date is the table's own DEFAULT"
                + " CURRENT_TIMESTAMP read back through @Generated, which a mocked suite cannot reach");
    }

    /** A write that would change nothing is refused nothing and writes nothing - and it is NOT a clash either: the
     *  account typing a tag it already has gets the tag, not a 409. */
    @Test
    void typingANameTheAccountAlreadyHoldsActiveAnswersTheStoredRowAndWritesNothing() {
        Tag held = tag("URGENT");
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(held));

        Tag answered = service.createTag("urgent", CALLER);

        assertSame(held, answered, "the stored row - not a copy, not a new row, not a 409");
        verify(tags, never()).save(any(Tag.class));
        // An already-held name is not a new name, so the name cap is not even asked about it.
        verify(tags, never()).countActiveTagsOfCaller(CALLER);
        verify(tagLinks, never()).save(any(NoteTag.class));
    }

    /** The answer {@code setup/sql/p8_30_tagsAndTheirLinks.SQL} writes into its own header instead of leaving it to be
     *  discovered: a soft-deleted tag KEEPS its name, {@code UNIQUE (owner_id, name)} therefore refuses a second row of
     *  it, and the honest answer is the old row back - its colours, its identifier and its history intact.
     *
     *  RE-POINTED 2026-11-10 (`P8` working session 39, the owner's word, verbatim: "5. Align with notes/nodes"; docs/
     *  P8-PLAN.md section 67), and the paragraph above stands as it was written for the stage it described. THE ANSWER
     *  MOVED: a marked name is no longer revived by being typed, because {@code notes} and {@code notenodes} have no
     *  address that brings a marked row back by its title and the tag half keeps that shape now. What this row measures
     *  is the refusal and the writes it does NOT make, and the method is renamed for what it measures. */
    @Test
    void aMarkedNameIsRefusedOnTheTakenNameSentenceAndNothingIsSavedOrCounted() {
        Tag marked = tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, "#AABBCC", "#112233");
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(marked));

        DuplicateTagNameException refused = assertThrows(DuplicateTagNameException.class,
                () -> service.createTag("URGENT", CALLER));

        assertTrue(refused.getMessage().contains("the create was refused"), refused.getMessage());
        assertTrue(refused.getMessage().contains("marked deleted: bring it back, or rename it"), refused.getMessage());
        assertEquals(Boolean.FALSE, marked.getActive(), "the row is left MARKED - a create no longer puts it back");
        verify(tags, never()).save(any(Tag.class));
        verify(tags, never()).countActiveTagsOfCaller(CALLER);
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
    }

    /** The bring-back puts a name back in front of the picker, so the cap is judged on it too. The cap counts ACTIVE
     *  rows - the choice and its cost are written in {@code TagRepository}'s own header and pinned by
     *  {@code repository/TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest}.
     *
     *  RE-POINTED 2026-11-10 (`P8` working session 39, his word, verbatim: "5. Align with notes/nodes"; docs/P8-PLAN.md
     *  section 67): the bring-back half of this row's title and body is GONE, so the cap is now judged on ONE answer
     *  that puts a name back - the new row - and a marked name is refused before the cap is asked at all. The paragraph
     *  above stands as committed for the stage it described, and the row is renamed for what it measures. */
    @Test
    void theNameCapRefusesANewNameBeforeItIsWrittenAndAMarkedNameIsRefusedByItsOwnSentence() {
        when(tags.countActiveTagsOfCaller(CALLER)).thenReturn((long) TagService.MAX_TAG_NAMES_PER_ACCOUNT);
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.empty());

        TagCapExceededException fresh = assertThrows(TagCapExceededException.class,
                () -> service.createTag("urgent", CALLER));
        assertEquals(TagCapExceededException.NAME_CAP_SENTENCE, fresh.getMessage(), "50 is this application's number"
                + " and this is its only Java home: docs/P8-PLAN.md section 43 records that the cap is nowhere in the"
                + " database because 'about' cannot become a constraint");
        verify(tags, never()).save(any(Tag.class));

        Tag marked = tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, null, null);
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(marked));

        // RE-POINTED 2026-11-10 (`P8` working session 39, his word, verbatim: "5. Align with notes/nodes"; docs/P8-PLAN.md
        // section 67): a MARKED name is refused by the taken-name sentence BEFORE this class asks the account whether it
        // has room, so the cap read of the first half above stands ALONE - the count moved from 2 to 1, read off this run.
        assertThrows(DuplicateTagNameException.class, () -> service.createTag("URGENT", CALLER),
                "a marked name is refused as a taken name, not as a cap refusal");
        verify(tags, never()).save(any(Tag.class));
        verify(tags, times(1)).countActiveTagsOfCaller(CALLER);
    }

    /** Every write of this application records who made it, so a caller the credentials do not name is refused (401)
     *  before any tag is looked at or written. */
    @Test
    void aWriteThatCannotNameItsCallerIsRefusedBeforeAnythingIsLookedUp() {
        assertThrows(UnauthorizedException.class, () -> service.createTag("urgent", null));
        assertThrows(UnauthorizedException.class, () -> service.createTag("urgent", "   "));
        assertThrows(UnauthorizedException.class, () -> service.renameTag(TAG_ID, "LATER", 0L, null));
        assertThrows(UnauthorizedException.class, () -> service.recolourTag(TAG_ID, "#AABBCC", "#112233", 0L, null));
        assertThrows(UnauthorizedException.class, () -> service.markTagInactive(TAG_ID, 0L, null));
        assertThrows(UnauthorizedException.class, () -> service.addTagToNote(NOTE_ID, "URGENT", null));
        assertThrows(UnauthorizedException.class, () -> service.removeTagFromNote(NOTE_ID, "URGENT", 0L, "  "));
        verify(tags, never()).findTagOfCallerNamed(any(), any());
        verify(tags, never()).findById(any());
        verify(tags, never()).save(any(Tag.class));
        verify(notes, never()).findById(any());
    }

    // --------------------------------------------------------------------------------------------- THE RENAME

    /** A rename is the same row with a different word. What must NOT move is pinned one field at a time, because "the
     *  tag is not re-made" is the whole reason a rename is a save of a loaded row and not a delete plus a create. */
    @Test
    void aRenameMovesTheNameAndNothingElseAndTouchesNoLinkRow() {
        stubSave();
        stubGuardedWrites();
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, "#AABBCC", "#112233");
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));
        when(tags.findTagOfCallerNamed(CALLER, "LATER")).thenReturn(Optional.empty());

        Tag renamed = service.renameTag(TAG_ID, "  later  ", 0L, CALLER);

        ArgumentCaptor<String> wroteName = ArgumentCaptor.forClass(String.class);
        verify(tags, times(1)).renameTagName(eq(TAG_ID), wroteName.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals("LATER", wroteName.getValue(), "the name the guarded statement is told to write, measured AFTER the"
                + " normalisation - the claim is the typed `  later  ` and the write is LATER");
        verify(tags, never()).save(any(Tag.class));
        // A tag-row rename is no longer a save of a mutated entity, and `never()` is the pin that says so here rather
        // than in a comment: the four tag-row writes are guarded statements, and a save that this service does not make
        // is a save no future edit should be able to re-introduce quietly.
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
        verify(tagLinks, never()).countTagsOnNote(any());
        verify(notes, never()).findById(any());
        assertSame(held, renamed, "NAMED AND NOT CURED: the row this call hands back is the one this file stubbed on"
                + " findById, and a mock cannot advance it to the value the statement wrote. In the running"
                + " application `clearAutomatically` on the statement is what makes that read answer the row it just"
                + " wrote; the flags that do it are pinned in TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest, and"
                + " what the statement writes - and refuses to write - is pinned there column by column");
        assertEquals(TAG_ID, renamed.getId());
        assertEquals(CALLER, renamed.getOwnerId());
        assertEquals("#AABBCC", renamed.getColorDay());
        assertEquals("#112233", renamed.getColorNight());
        assertEquals(CREATION, renamed.getCreateDate(), "a rename does not re-make the tag, so its creation date does"
                + " not move - which is the fact a rename is FOR, and the SET list of the statement is where it is"
                + " pinned: name, revision, nothing else");
    }

    /** Renaming to the name the row already carries is a no-op, not a clash and not a write - including when it was
     *  typed in another case, which normalises to the same word. */
    @Test
    void aRenameToTheNameTheRowAlreadyCarriesWritesNothingAndRefusesNothing() {
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        Tag answered = service.renameTag(TAG_ID, "  urgent  ", 0L, CALLER);

        assertSame(held, answered);
        assertEquals("URGENT", answered.getName());
        verify(tags, never()).save(any(Tag.class));
        verify(tags, never()).renameTagName(any(), any(), anyLong(), anyLong(), any());
        // The clash question is never even asked: the name the row already carries is compared first.
        verify(tags, never()).findTagOfCallerNamed(CALLER, "URGENT");
    }

    /** The clash is PER ACCOUNT - the {@code UNIQUE (owner_id, name)} of the applied file - and the clash read is
     *  filtered by owner, so a name another account holds can be neither seen nor clashed with. */
    @Test
    void aRenameOntoANameThisAccountAlreadyHoldsOnAnotherRowIsRefusedAndWritesNothing() {
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        Tag other = tag(OTHER_TAG_ID, "LATER", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));
        when(tags.findTagOfCallerNamed(CALLER, "LATER")).thenReturn(Optional.of(other));

        DuplicateTagNameException refused = assertThrows(DuplicateTagNameException.class,
                () -> service.renameTag(TAG_ID, "later", 0L, CALLER));

        assertTrue(refused.getMessage().contains("This account already has a tag called LATER"), refused.getMessage());
        assertTrue(refused.getMessage().contains("the rename was refused"), refused.getMessage());
        assertFalse(refused.getMessage().contains("marked"), "this clash is with a row the picker DOES draw, so the"
                + " second sentence about a hidden row is not said");
        verify(tags, never()).save(any(Tag.class));
        verify(tags, never()).renameTagName(any(), any(), anyLong(), anyLong(), any());
    }

    /** The second sentence, and why it is not a courtesy: a MARKED tag holds the name while the picker draws something
     *  else, so without the sentence the refusal looks arbitrary. The same voice {@code service/TitleGuard} uses for a
     *  title a marked note holds. */
    @Test
    void aClashWithANameAMarkedTagHoldsSaysOutLoudThatThePanelIsHidingIt() {
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        Tag marked = tag(OTHER_TAG_ID, "LATER", CALLER, Boolean.FALSE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));
        when(tags.findTagOfCallerNamed(CALLER, "LATER")).thenReturn(Optional.of(marked));

        DuplicateTagNameException refused = assertThrows(DuplicateTagNameException.class,
                () -> service.renameTag(TAG_ID, "LATER", 0L, CALLER));

        assertTrue(refused.getMessage().contains("marked deleted: bring it back, or rename it"), refused.getMessage());
        verify(tags, never()).save(any(Tag.class));
    }

    /** Ownership BEFORE the clash, in that order, for the reason {@code OwnershipGuard}'s header gives: a caller who
     *  does not own the row is refused and learns nothing about it. A name under another account is never reached -
     *  the name read filters the owner, and this path never gets that far. */
    @Test
    void aRenameIsRefusedAtTheTagFirstAndAForeignTagIsNeverComparedForAClash() {
        Tag foreign = tag(TAG_ID, "URGENT", OTHER_ACCOUNT, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(foreign));

        ForeignRowException refused = assertThrows(ForeignRowException.class,
                () -> service.renameTag(TAG_ID, "LATER", 0L, CALLER));
        assertEquals("This tag belongs to another account: the rename was refused.", refused.getMessage(),
                "the guard's own sentence, naming the ACTION and not the stored owner - a refusal must not be a way to"
                        + " read somebody's login out of a row");
        verify(tags, never()).findTagOfCallerNamed(CALLER, "LATER");
        verify(tags, never()).save(any(Tag.class));
    }

    /** An identifier the database does not have keeps the 400 its own site writes, and keeps it BEFORE the ownership
     *  question - there is no row to be the caller's. */
    @Test
    void aRenameOfATagTheDatabaseDoesNotHaveIsRefusedWithTheUnknownIdentifierSentence() {
        when(tags.findById(TAG_ID)).thenReturn(Optional.empty());

        UnknownIdentifierException refused = assertThrows(UnknownIdentifierException.class,
                () -> service.renameTag(TAG_ID, "LATER", 0L, CALLER));
        assertTrue(refused.getMessage().contains("a tag the database does not have")
                && refused.getMessage().contains("the rename was refused"), refused.getMessage());
        verify(tags, never()).save(any(Tag.class));
    }

    /** The rename is normalised BEFORE the clash is judged, which is what makes a rename onto the same word in another
     *  case a no-op and a rename onto a held word a clash - one rule, one place. */
    @Test
    void aRenameIsJudgedInTheStoredSpellingAndNotInWhateverTheCallerTyped() {
        stubSave();
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        Tag other = tag(OTHER_TAG_ID, "LATER", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));
        when(tags.findTagOfCallerNamed(CALLER, "LATER")).thenReturn(Optional.of(other));

        assertThrows(DuplicateTagNameException.class, () -> service.renameTag(TAG_ID, "  lateR  ", 0L, CALLER));
        verify(tags).findTagOfCallerNamed(CALLER, "LATER");
    }

    // --------------------------------------------------------------------------------------------- THE RECOLOUR

    /** One decision, one write: the pair travels together, because the failure storing two colours opened is a row
     *  carrying one ({@code ck_tag_colour_pair_is_whole} in the applied file). */
    @Test
    void aWholeColourPairTravelsInOneGuardedStatementAndOneStatementOnly() {
        stubSave();
        stubGuardedWrites();
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        service.recolourTag(TAG_ID, "#aabbcc", "#112233", 0L, CALLER);

        ArgumentCaptor<String> writesDay = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> writesNight = ArgumentCaptor.forClass(String.class);
        verify(tags, times(1)).recolourTagPair(eq(TAG_ID), writesDay.capture(), writesNight.capture(),
                eq(0L), eq(1L), eq(CALLER));
        assertEquals("#AABBCC", writesDay.getValue(), "stored in one spelling - see the row below");
        assertEquals("#112233", writesNight.getValue());
        verify(tags, never()).save(any(Tag.class));
        // ONE statement carrying BOTH faces: `times(1)` on the pair statement above is the whole of that pin, and it is
        // the pin that keeps a row from ever standing between the two halves of a pair - the state
        // `ck_tag_colour_pair_is_whole` exists to make impossible, which two writes could still produce.
        assertEquals("URGENT", held.getName(), "a recolour moves no name, no identifier, no owner and no flag - and the"
                + " proof of that is the SET list of the statement, pinned colour and revision only in"
                + " TagReadsCarryTheirOwnerTheirFlagAndTheirOrderTest. This row can only pin what the service did NOT"
                + " hand to a write");
        assertEquals(Boolean.TRUE, held.getActive());
        assertEquals(TAG_ID, held.getId());
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
    }

    /** Half a pair is the one shape the ruling of two stored colours makes impossible. It is refused BEFORE a statement
     *  is built, so it never reaches the CHECK and never reaches a row. */
    @Test
    void ahalfColourPairIsRefusedAndNeverReachesAStatement() {
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        InvalidTagValueException onlyDay = assertThrows(InvalidTagValueException.class,
                () -> service.recolourTag(TAG_ID, "#AABBCC", null, 0L, CALLER));
        assertTrue(onlyDay.getMessage().contains("a pair - the day face and the night face together"),
                onlyDay.getMessage());
        assertTrue(onlyDay.getMessage().contains("the recolour was refused"), onlyDay.getMessage());

        assertThrows(InvalidTagValueException.class, () -> service.recolourTag(TAG_ID, null, "#112233", 0L, CALLER));
        assertThrows(InvalidTagValueException.class, () -> service.recolourTag(TAG_ID, "#AABBCC", "   ", 0L, CALLER));
        verify(tags, never()).save(any(Tag.class));
        assertNull(held.getColorDay(), "the refused write left the row exactly as it was, in memory and in the database");
    }

    /** Four spellings a user can actually reach for, each named because "a colour is # plus six hex digits" is only
     *  testable against the refusals a person meets. */
    @Test
    void aColourThatIsNotHashPlusSixHexDigitsIsRefusedWithTheSpellingSentence() {
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        for (String bad : new String[] { "red", "#FFF", "#GGGGGG", "#AABBCCDD", "AABBCC", "#12 345" }) {
            InvalidTagValueException refused = assertThrows(InvalidTagValueException.class,
                    () -> service.recolourTag(TAG_ID, bad, bad, 0L, CALLER), bad + " is not a colour this table can hold");
            assertTrue(refused.getMessage().contains("# plus six hex digits")
                    && refused.getMessage().contains("the recolour was refused"), bad + " -> " + refused.getMessage());
        }
        verify(tags, never()).save(any(Tag.class));
    }

    /** Clearing a colour is a whole decision and not a half write (both null is the plain outlined chip of the ruling),
     *  and a recolour to the pair a tag already wears writes nothing - including when it was typed in lower case. */
    @Test
    void clearingAColourIsAWholePairAndWearingThePairYouAlreadyWearWritesNothing() {
        stubSave();
        stubGuardedWrites();
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, "#AABBCC", "#112233");
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        service.recolourTag(TAG_ID, null, null, 0L, CALLER);

        verify(tags, times(1)).recolourTagPair(TAG_ID, null, null, 0L, 1L, CALLER);
        verify(tags, never()).save(any(Tag.class));

        Tag worn = tag(OTHER_TAG_ID, "LATER", CALLER, Boolean.TRUE, "#AABBCC", "#112233");
        when(tags.findById(OTHER_TAG_ID)).thenReturn(Optional.of(worn));

        service.recolourTag(OTHER_TAG_ID, "#aabbcc", "#112233", 0L, CALLER);

        // The second recolour was to the pair the tag already wore, typed in another case: the same colour, so not a
        // write - and the row it was asked of was never handed to a statement at all. THE CLEARING IS THE CALL AND THE
        // TWO NULLS ARE IN IT: a cleared colour is the same address with both faces null, not an absence of a call.
        verify(tags, times(1)).recolourTagPair(TAG_ID, null, null, 0L, 1L, CALLER);
        verify(tags, never()).recolourTagPair(eq(OTHER_TAG_ID), any(), any(), anyLong(), anyLong(), any());
    }

    /** Both faces are stored in ONE spelling so a chip can compare them: {@code #aabbcc} and {@code #AABBCC} are the
     *  same colour, the CHECKs accept both spellings, and this writing chose one. */
    @Test
    void bothFacesAreStoredInOneSpellingWhateverTheCallerTyped() {
        stubSave();
        stubGuardedWrites();
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        service.recolourTag(TAG_ID, "#aAbBcC", "#001122", 0L, CALLER);
        ArgumentCaptor<String> day = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> night = ArgumentCaptor.forClass(String.class);
        verify(tags, times(1)).recolourTagPair(eq(TAG_ID), day.capture(), night.capture(), eq(0L), eq(1L), eq(CALLER));
        assertEquals("#AABBCC", day.getValue());
        assertEquals("#001122", night.getValue());

        Tag outer = tag(OTHER_TAG_ID, "LATER", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(OTHER_TAG_ID)).thenReturn(Optional.of(outer));
        service.recolourTag(OTHER_TAG_ID, " #aabbcc ", " #112233 ", 0L, CALLER);
        ArgumentCaptor<String> paddedDay = ArgumentCaptor.forClass(String.class);
        verify(tags, times(1)).recolourTagPair(eq(OTHER_TAG_ID), paddedDay.capture(), any(), eq(0L), eq(1L),
                eq(CALLER));
        assertEquals("#AABBCC", paddedDay.getValue(), "the faces are stripped before they are judged, so a colour pasted"
                + " with padding is one colour and not a refusal");
    }

    /** THE COUPLING, read rather than claimed: the spelling this application accepts is the spelling the APPLIED file's
     *  CHECK accepts, and the three name CHECKs are the table's second line of the rule this file converts on the way
     *  in. Compared against the text of {@code p8_30} - the file the owner ran - so a drift is caught here and not at a
     *  boot. NO connection, NO query, NO {@code psql}: this is the committed script read as text. */
    @Test
    void theRulesThisApplicationAppliesAreSpelledInTheAppliedScriptTheyPairWith() {
        String applied = readApplied("setup/sql/p8_30_tagsAndTheirLinks.SQL");

        assertTrue(applied.contains("ck_tag_colour_day_spelling") && applied.contains("'^#[0-9A-Fa-f]{6}$'"),
                "the CHECK's own pattern, read out of the file that was applied");
        assertTrue(applied.contains("ck_tag_name_is_uppercase") && applied.contains("name = upper(name)"));
        assertTrue(applied.contains("ck_tag_name_is_trimmed") && applied.contains("name = trim(name)"));
        assertTrue(applied.contains("ck_tag_name_is_not_blank") && applied.contains("length(trim(name)) > 0"));
        assertTrue(applied.contains("UNIQUE (owner_id, name)"), "the per-account half of 'unique per user', which every"
                + " name read in this suite is filtered by");
        assertTrue(applied.contains("ck_tag_colour_pair_is_whole"));
    }

    // --------------------------------------------------------------------------------------------- THE SOFT DELETE

    /** The flag, and nothing else: no link is deleted (a bring-back finds what was labelled where it was left) and no
     *  row is removed (soft delete only, never purge - and the row keeps its NAME, which is what the bring-back above
     *  exists to serve). */
    @Test
    void markingATagInactiveWritesTheFlagAloneAndLeavesEveryLinkWhereItIs() {
        stubSave();
        stubGuardedWrites();
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, "#AABBCC", "#112233");
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        service.markTagInactive(TAG_ID, 0L, CALLER);

        verify(tags, times(1)).markTagInactive(TAG_ID, 0L, 1L, CALLER);
        verify(tags, never()).save(any(Tag.class));
        assertEquals(TAG_ID, held.getId());
        assertEquals("URGENT", held.getName());
        assertEquals("#AABBCC", held.getColorDay());
        assertEquals(CREATION, held.getCreateDate());
        // THE PIN THAT CARRIES THE RULING: the statement this call ran sets `active` and `revision` and nothing else,
        // and the two link repositories were asked NOTHING - no delete, no save, no count. A marked tag keeps its
        // links, which is `p8_30`'s own comment on the column and the reason a bring-back finds what was labelled where
        // it was left. The flag itself is pinned on the statement's SET list, not on a mutated entity this suite can no
        // longer show.
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tagLinks, never()).countTagsOnNote(any());
    }

    @Test
    void markingAnAlreadyMarkedTagWritesNothing() {
        Tag marked = tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(marked));

        Tag answered = service.markTagInactive(TAG_ID, 0L, CALLER);

        assertSame(marked, answered);
        assertEquals(Boolean.FALSE, answered.getActive());
        verify(tags, never()).save(any(Tag.class));
        verify(tags, never()).markTagInactive(any(), anyLong(), anyLong(), any());
    }

    @Test
    void markingATagThatIsNotTheCallersIsRefusedBeforeTheFlagIsTouched() {
        Tag foreign = tag(TAG_ID, "URGENT", OTHER_ACCOUNT, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(foreign));

        assertThrows(ForeignRowException.class, () -> service.markTagInactive(TAG_ID, 0L, CALLER));
        assertEquals(Boolean.TRUE, foreign.getActive(), "the foreign row is not even changed in memory, let alone"
                + " saved");
        verify(tags, never()).save(any(Tag.class));
        verify(tags, never()).markTagInactive(any(), anyLong(), anyLong(), any());
    }

    // ---------------------------------------------------------------------------------------- PUT A TAG ON A NOTE

    /** The order IS the ruling, and this row is the one that pins it: the note is loaded before the tag is looked at,
     *  the tag before the room is counted, and the room before anything is written. */
    @Test
    void theAddAsksTheNoteThenTheTagThenTheRoomAndOnlyThenWritesTheLink() {
        stubSave();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(tag("URGENT")));
        when(tagLinks.countLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(0L);
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn(2L);

        TagService.TagLinkOutcome outcome = service.addTagToNote(NOTE_ID, "  urgent  ", CALLER);

        InOrder order = inOrder(notes, tags, tagLinks);
        order.verify(notes).findById(NOTE_ID);
        order.verify(tags).findTagOfCallerNamed(CALLER, "URGENT");
        order.verify(tagLinks).countLinkOfNoteAndTag(NOTE_ID, TAG_ID);
        order.verify(tagLinks).countTagsOnNote(NOTE_ID);
        order.verify(tagLinks).save(new NoteTag(NOTE_ID, TAG_ID));
        verify(tags, never()).save(any(Tag.class));
        assertFalse(outcome.alreadyCarried());
        // RE-POINTED 2026-11-10 (`P8` working session 39, his word, verbatim: "5. Align with notes/nodes"): the fourth
        // half of this answer is GONE with the revive it described, so the two halves that remain are named here.
        verify(tags, never()).save(any(Tag.class));
        assertTrue(outcome.tag().equals(tag("URGENT")), "the tag answered is the tag that was already held, judged by"
                + " the row equality model/Tag documents (every mapped field, the owner among them - because the owner"
                + " IS half of what a tag is)");
    }

    /** A note the database does not have is refused before a tag is looked at, named or made. */
    @Test
    void aNoteTheDatabaseDoesNotHaveIsRefusedBeforeAnyTagIsTouched() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        UnknownIdentifierException refused = assertThrows(UnknownIdentifierException.class,
                () -> service.addTagToNote(NOTE_ID, "URGENT", CALLER));
        assertTrue(refused.getMessage().contains("a note the database does not have")
                && refused.getMessage().contains("the tag was refused"), refused.getMessage());
        verify(tags, never()).findTagOfCallerNamed(any(), any());
        verify(tags, never()).save(any(Tag.class));
        verify(tagLinks, never()).save(any(NoteTag.class));
    }

    /** A note that exists and is not the caller's is refused by the guard BEFORE any tag lookup - the order
     *  {@code OwnershipGuard} spells for every table it guards, so a stranger learns nothing about the caller's tags
     *  and the caller's account costs nothing. */
    @Test
    void aNoteThatIsNotTheCallersIsRefusedBeforeOneOfTheirTagsIsReached() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(OTHER_ACCOUNT)));

        ForeignRowException refused = assertThrows(ForeignRowException.class,
                () -> service.addTagToNote(NOTE_ID, "URGENT", CALLER));
        assertTrue(refused.getMessage().contains("This note belongs to another account: the tag was refused."),
                refused.getMessage());
        verify(tags, never()).findTagOfCallerNamed(any(), any());
        verify(tags, never()).save(any(Tag.class));
        verify(tagLinks, never()).countTagsOnNote(any());
    }

    /** Re-choosing a tag the note already carries writes nothing - and it is NOT refused at the cap either, because
     *  {@code p8_31}'s trigger counts a note's OTHER links so a no-op costs nothing, and the Java-side guard has to
     *  answer the same way. */
    @Test
    void aTagTheNoteAlreadyCarriesWritesNothingEvenOnANoteThatIsFull() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(tag("URGENT")));
        when(tagLinks.countLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(1L);

        TagService.TagLinkOutcome outcome = service.addTagToNote(NOTE_ID, "urgent", CALLER);

        assertTrue(outcome.alreadyCarried());
        assertEquals(NOTE_ID, outcome.link().getNoteId());
        assertEquals(TAG_ID, outcome.link().getTagId());
        // The cap is not even asked about a write that writes nothing - which is why the already-carries check
        // sits before the room check in TagService#addTagToNote.
        verify(tagLinks, never()).countTagsOnNote(any());
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tags, never()).save(any(Tag.class));
    }

    /** THE CAP LEAVES NOTHING BEHIND, which is the half a caller can act on: a note at five tags is refused with the
     *  trigger's own sentence and does NOT first gain a tag row no note carries. That is why the room is judged before
     *  the creation in {@code TagService#addTagToNote}. */
    @Test
    void aNoteAlreadyCarryingFiveTagsIsRefusedInTheTriggersOwnSentenceAndGainsNoTagRow() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.empty());
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn((long) TagService.MAX_TAGS_PER_NOTE);

        TagCapExceededException refused = assertThrows(TagCapExceededException.class,
                () -> service.addTagToNote(NOTE_ID, "urgent", CALLER));
        assertEquals(TagCapExceededException.NOTE_CAP_SENTENCE, refused.getMessage(),
                "quoted byte for byte out of p8_31's own RAISE EXCEPTION line, so the refusal this application makes"
                        + " before a write and the refusal the trigger makes whatever any path writes read the same in"
                        + " two windows");
        verify(tags, never()).save(any(Tag.class));
        // A note with no room costs no name-cap read either: the room is judged first precisely so that a
        // refused link cannot leave a tag row behind it.
        verify(tags, never()).countActiveTagsOfCaller(CALLER);
        verify(tagLinks, never()).save(any(NoteTag.class));
    }

    /** The same cap reached by a name the account already holds (marked, so putting it back needs a bring-back):
     *  refused the same way, and the bring-back does not happen either. */
    @Test
    void aFullNoteDoesNotBringAMarkedTagBackEither() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(
                Optional.of(tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, null, null)));
        when(tagLinks.countLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(0L);
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn((long) TagService.MAX_TAGS_PER_NOTE);

        assertThrows(TagCapExceededException.class, () -> service.addTagToNote(NOTE_ID, "URGENT", CALLER));
        verify(tags, never()).save(any(Tag.class));
        verify(tagLinks, never()).save(any(NoteTag.class));
    }

    /** A name the account holds and this note does not yet carry: one link and no new tag row - a tag is shared by
     *  every note of its owner that carries it, which {@code p8_30}'s own comment on {@code note_tag.tag_id} says. */
    @Test
    void aNameTheAccountAlreadyHoldsGainsTheLinkAndNotATagRow() {
        stubSave();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(tag("URGENT")));
        when(tagLinks.countLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(0L);
        // One short of the cap on purpose: the room check is a >=, so 4 carried tags lets the fifth through and
        // 5 does not.
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn(4L);

        service.addTagToNote(NOTE_ID, "URGENT", CALLER);

        verify(tags, never()).save(any(Tag.class));
        verify(tagLinks, times(1)).save(new NoteTag(NOTE_ID, TAG_ID));
        // The name already exists, so no name is being made and the name cap is not asked about.
        verify(tags, never()).countActiveTagsOfCaller(CALLER);
    }

    /** Open creation reached through a note: a name nobody holds makes the tag AND the link, in that order, and the
     *  account cap is judged before the name is made. */
    @Test
    void aNameNobodyHoldsMakesTheTagAndThenTheOneLinkThatNeededIt() {
        stubSave();
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.empty());
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn(0L);
        when(tags.countActiveTagsOfCaller(CALLER)).thenReturn(11L);

        TagService.TagLinkOutcome outcome = service.addTagToNote(NOTE_ID, "urgent", CALLER);

        InOrder order = inOrder(tags, tagLinks);
        order.verify(tagLinks).countTagsOnNote(NOTE_ID);
        order.verify(tags).countActiveTagsOfCaller(CALLER);
        order.verify(tags).save(any(Tag.class));
        order.verify(tagLinks).save(any(NoteTag.class));
        assertEquals(MINTED_ID, outcome.tag().getId(), "the identifier the save stub minted - a stand-in for the"
                + " @GeneratedValue a boot does and a mock cannot (see this file's header)");
        assertEquals(MINTED_ID, outcome.link().getTagId());
        assertEquals(CALLER, outcome.tag().getOwnerId());
        assertEquals("URGENT", outcome.tag().getName());
        // RE-POINTED 2026-11-10 (`P8` working session 39, his word, verbatim: "5. Align with notes/nodes"): the row above
        // already pins `alreadyCarried` false; the `tagBroughtBack` pin is gone because the component is gone.
    }

    /** A MARKED tag put on a note again is brought back by the same ruling and the link follows: the name the screen had
     *  stopped drawing is drawn again because the owner typed it.
     *
     *  RE-POINTED 2026-11-10 (`P8` working session 39, the owner's word, verbatim: "5. Align with notes/nodes"; docs/
     *  P8-PLAN.md section 67), and the paragraph above stands as written for the stage it described. THE ATTACH NO LONGER
     *  REVIVES ANYTHING: a name held MARKED is refused with this class's own taken-name sentence, AFTER the room check
     *  (so a full note is still refused for being full, which is the row above this one) and BEFORE any name-cap read,
     *  and no link row is written. The method is renamed for what it measures now. */
    @Test
    void puttingAMarkedTagsNameOnANoteIsRefusedAndWritesNoLink() {
        Tag marked = tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, "#AABBCC", "#112233");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(marked));
        when(tagLinks.countLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(0L);
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn(1L);

        DuplicateTagNameException refused = assertThrows(DuplicateTagNameException.class,
                () -> service.addTagToNote(NOTE_ID, "urgent", CALLER));

        assertTrue(refused.getMessage().contains("the attach was refused"), refused.getMessage());
        assertTrue(refused.getMessage().contains("marked deleted: bring it back, or rename it"), refused.getMessage());
        assertEquals(Boolean.FALSE, marked.getActive(), "the row stays marked: the guarded restore is the only route back");
        assertEquals("#AABBCC", marked.getColorDay(), "a refusal touches nothing - not the flag, not either colour face");
        verify(tagLinks, times(1)).countTagsOnNote(NOTE_ID);
        verify(tags, never()).countActiveTagsOfCaller(CALLER);
        verify(tags, never()).save(any(Tag.class));
        verify(tagLinks, never()).save(any(NoteTag.class));
    }

    // -------------------------------------------------------------------------------------- TAKE A TAG OFF A NOTE

    /** The link goes and the tag stays: tags are shared, so removing one use of a word is not removing the word. Its
     *  own soft delete is its own act ({@code markTagInactive}).
     *
     *  RE-POINTED 2026-11-10 (`P8` STAGE D, docs/P8-PLAN.md section 63; the owner's word, verbatim: "Follow
     *  recommendation" on the shape section 62 named): the removal is no longer {@code deleteById} of a whole row. The
     *  pair stays the identity of the row, but the write is now {@code detachLinkOfNoteAndTag}, whose WHERE carries the
     *  pair AND the counter this window named - so the call site names a counter (0L, the counter every link row of this
     *  database carries today, read from the owner's own verification of {@code p8_33}: 3 rows, all at 0) and the stub
     *  that answered "the link exists" is replaced by the stub that answers "the link exists AT THIS NUMBER". The
     *  {@code never()} on {@code deleteById} stays, because the shape it refuses is the one this act replaced: a whole-row
     *  delete that can name no condition answers "gone" whether the link was there or somebody else removed it first.
     *
     *  RENAMED 2026-11-10 (`P8` STAGE E, the owner's word, verbatim: "4. Align with notes/nodes"), and the row stood
     *  here as {@code takingATagOffANoteDeletesTheLinkAndKeepsTheTagRow}. WHAT THE ROW DOES NOW: the link row SURVIVES,
     *  marked, with its counter raised in the same statement - so the name of this row is the name of what it measures,
     *  and the tag row keeping its name, its pair and its other links is the half that never moved. The 0L below is the
     *  counter every link row of this database carried at the stage that wrote it, and the row that follows this one
     *  names 3L -> 4L so the numbers themselves are pinned and not inherited. */
    @Test
    void takingATagOffANoteMarksTheLinkAndKeepsTheTagRow() {
        Tag held = tag("URGENT");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(held));
        when(tagLinks.revisionOfLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(Optional.of(0L));
        when(tagLinks.detachLinkOfNoteAndTag(NOTE_ID, TAG_ID, 0L, 1L)).thenReturn(1);

        boolean removed = service.removeTagFromNote(NOTE_ID, "  urgent  ", 0L, CALLER);

        assertTrue(removed);
        verify(tagLinks, times(1)).detachLinkOfNoteAndTag(NOTE_ID, TAG_ID, 0L, 1L);
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
        verify(tags, never()).save(any(Tag.class));
        verify(tagLinks, never()).save(any(NoteTag.class));
        assertEquals(Boolean.TRUE, held.getActive());
    }

    /** The note is judged first here too: a caller who does not own it is refused before the tag is looked at. THE NEW
     *  COUNTER ARGUMENT DOES NOT MOVE THAT ORDER, and this row is where that is pinned: the claim arrives AFTER the
     *  ownership guard in {@code TagService#removeTagFromNote}, so a stranger with a body carrying no counter is refused
     *  403 for the note and never reaches the sentence about its counter. */
    @Test
    void takingATagOffANoteThatIsNotTheCallersIsRefusedBeforeTheTagIsLookedAt() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(OTHER_ACCOUNT)));

        assertThrows(ForeignRowException.class, () -> service.removeTagFromNote(NOTE_ID, "URGENT", null, CALLER));
        verify(tags, never()).findTagOfCallerNamed(any(), any());
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
        verify(tagLinks, never()).revisionOfLinkOfNoteAndTag(any(), any());
        verify(tagLinks, never()).detachLinkOfNoteAndTag(any(), any(), anyLong(), anyLong());
    }

    /** A name this account holds no tag under, and a name it holds but this note does not carry, both answer "nothing
     *  happened" and write nothing - the fail-closed shape every read of this application gives the same case. RE-POINTED
     *  in the same act: the second half now measures the ABSENT ANSWER OF THE COUNTER READ rather than a count of zero,
     *  because that read is what the guarded detach needs - and it is why the counter read returns an {@code Optional}
     *  and not a {@code long}: a bare {@code long} answers 0 for "no row", and 0 is also the real counter of every real
     *  link row this database holds. */
    @Test
    void removingANameNobodyHoldsOrANoteDoesNotCarryWritesNothing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.empty());

        assertFalse(service.removeTagFromNote(NOTE_ID, "URGENT", 0L, CALLER));

        when(tags.findTagOfCallerNamed(CALLER, "LATER")).thenReturn(
                Optional.of(tag(OTHER_TAG_ID, "LATER", CALLER, Boolean.TRUE, null, null)));
        when(tagLinks.revisionOfLinkOfNoteAndTag(NOTE_ID, OTHER_TAG_ID)).thenReturn(Optional.empty());
        assertFalse(service.removeTagFromNote(NOTE_ID, "later", 0L, CALLER));

        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
        verify(tagLinks, never()).detachLinkOfNoteAndTag(any(), any(), anyLong(), anyLong());
        verify(tags, never()).save(any(Tag.class));
    }

    /** A removal is a WRITE, so an unusable name is refused there and not answered with nothing - the read/write split
     *  of {@code TagService#requireName} against {@code nameOrNull}, pinned at both of its halves. */
    @Test
    void removingANameThatIsNotANameIsRefusedRatherThanAnsweredWithNothing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));

        assertThrows(InvalidTagValueException.class, () -> service.removeTagFromNote(NOTE_ID, "   ", 0L, CALLER));
        // An absent note keeps the 400 its own site writes, and keeps it BEFORE the name is looked up: the note
        // is judged first, and it is asked with an identifier this suite never stubbed.
        assertThrows(UnknownIdentifierException.class,
                () -> service.removeTagFromNote(UUID.fromString("a1b2c3d4-0099-4000-8000-000000000099"),
                        "URGENT", 0L, CALLER));
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
    }

    /** THE COUNTER THE DETACH NAMES (2026-11-10, `P8` STAGE D), pinned in the three shapes a caller can actually meet.
     *  A body naming no counter is refused 400 BEFORE the tag is looked for or the link is read - the note is still
     *  judged first (the row above pins that) and the counter is asked before any work is spent on the tag side, which
     *  is the order the four tag-row writes keep for the same reason. A counter that does not match the stored one is
     *  refused 409 before a write. And a guarded statement that answers ZERO rows - the row was read a moment ago and the
     *  guard agreed with the number - is refused as STALE and not as missing, which is {@code
     *  RevisionGuard#wroteNothing}'s standing ruling and the half that keeps "no rows" from being read as "it was never
     *  there". All three refuse with the sentences every other write of this application uses, and 0 links were written
     *  by any of them. */
    @Test
    void aDetachNamingNoCounterIsRefusedBeforeTheTagOrTheLinkIsLookedAt() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));

        assertThrows(MissingRevisionException.class,
                () -> service.removeTagFromNote(NOTE_ID, "URGENT", null, CALLER));

        verify(notes, times(1)).findById(NOTE_ID);
        verify(tags, never()).findTagOfCallerNamed(any(), any());
        verify(tagLinks, never()).revisionOfLinkOfNoteAndTag(any(), any());
        verify(tagLinks, never()).detachLinkOfNoteAndTag(any(), any(), anyLong(), anyLong());
    }

    @Test
    void aDetachNamingTheWrongCounterIsRefusedWithTheSentenceEveryOtherWriteUses() {
        Tag held = tag("URGENT");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(held));
        // 3 is what a link of this database would answer after three guarded writes of it; the window asking here is
        // holding the 0 its chip was drawn with, which is the second-writer case a guard exists for.
        when(tagLinks.revisionOfLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(Optional.of(3L));

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.removeTagFromNote(NOTE_ID, "urgent", 0L, CALLER));

        assertEquals("This tag has been changed by someone else since it was last seen: the untag was refused.",
                refused.getMessage(), "the one voice again ({@code RevisionGuard#stale}), with only the two words this"
                        + " application was fed changed - 'tag' and 'untag'");
        verify(tagLinks, never()).detachLinkOfNoteAndTag(any(), any(), anyLong(), anyLong());
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
    }

    @Test
    void aGuardedDetachThatAnswersZeroRowsIsRefusedAsStaleAndNotAsAbsent() {
        Tag held = tag("URGENT");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(held));
        when(tagLinks.revisionOfLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(Optional.of(0L));
        // The counter matched, and the statement still found nothing: the link moved between the read and the DELETE.
        when(tagLinks.detachLinkOfNoteAndTag(NOTE_ID, TAG_ID, 0L, 1L)).thenReturn(0);

        assertThrows(StaleRevisionException.class, () -> service.removeTagFromNote(NOTE_ID, "urgent", 0L, CALLER));

        verify(tagLinks, times(1)).detachLinkOfNoteAndTag(NOTE_ID, TAG_ID, 0L, 1L);
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
        verify(tags, never()).save(any(Tag.class));
    }

    // --------------------------------------------------------------------- THE MARK, AND THE REVIVE (P8 STAGE E)

    /** THE MARK ITSELF, PINNED AT THE NUMBERS IT HANDS THE STATEMENT (2026-11-10, `P8` STAGE E; the owner's word,
     *  verbatim: "4. Align with notes/nodes", docs/P8-PLAN.md section 67, landed at the database by his own hand on
     *  {@code setup/sql/p8_34_activeFlagOnTagLinks.SQL}). The row above names {@code 0L -> 1L} because 0 is the counter
     *  every link row of this database carried at the stage that row was written; this one names {@code 3L -> 4L} so
     *  the number a write stores is read off a test and not inherited, and so a link that ALREADY moved is told apart
     *  from a link that never was. WHAT THIS SUITE CANNOT ANSWER is named rather than dressed up: no mock writes a
     *  flag, so what is pinned is the ARGUMENT PAIR the service hands the statement, the ABSENCE of a delete, the
     *  ABSENCE of a save, and the ABSENCE of a revive on a detach - the flag itself, and the row that survives a
     *  detach, are a live reading on a restarted backend, which is the owner's hand.
     *
     *  THE PIN {@code never() ... (any(), any(), eq(3L), eq(3L))} is the half a reader is most likely to skip and the
     *  reason it is here: a statement handed the same number twice would set the counter to the value it just compared
     *  against, which raises nothing and leaves the next write naming a number the previous one did not produce.
     *  {@code model/NoteTag}'s paragraph "WHAT THIS COUNTER CANNOT DO" named that hole; this row pins it closed. */
    @Test
    void aDetachMarksTheLinkAndHandsTheStatementItsCounterRaisedByOne() {
        Tag held = tag("URGENT");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(held));
        // 3 is what a link of this database answers after three guarded writes of it, read from the row itself.
        when(tagLinks.revisionOfLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(Optional.of(3L));
        when(tagLinks.detachLinkOfNoteAndTag(NOTE_ID, TAG_ID, 3L, 4L)).thenReturn(1);

        assertTrue(service.removeTagFromNote(NOTE_ID, "urgent", 3L, CALLER));

        verify(tagLinks, times(1)).detachLinkOfNoteAndTag(NOTE_ID, TAG_ID, 3L, 4L);
        verify(tagLinks, never()).detachLinkOfNoteAndTag(any(), any(), eq(3L), eq(3L));
        verify(tagLinks, never()).reviveLinkOfNoteAndTag(any(), any(), anyLong(), anyLong());
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tags, never()).save(any(Tag.class));
        assertEquals(Boolean.TRUE, held.getActive(),
                "the TAG row is not marked by a link write - a detach marks the link and the tag keeps every other link"
                        + " it carries, which is the ruling {@code p8_30}'s own comment on {@code note_tag.tag_id} gives");
    }

    /** THE ANSWER THE CODE HALF EXISTS TO PIN: an attach of a pair this note DETACHED before is a REVIVE of the row that
     *  is still there, marked, and not an INSERT of a fresh one (2026-11-10, `P8` STAGE E, the owner's word, verbatim:
     *  "4. Align with notes/nodes"). The pair keeps its identifier AND the counter its detach raised, so the hole
     *  docs/P8-PLAN.md section 66 named - a re-attached pair starting again at 0, which let a stale chip naming 0 be
     *  answered "written" for a link that window never saw - is closed here at the service and in the statement
     *  {@code repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest} reads.
     *
     *  THREE FIXTURES CARRY THE THREE FACTS THIS ROW SEPARATES, and each is why it is stubbed that way: the TAG row is
     *  ACTIVE (only the LINK is marked - a MARKED tag named here is the refusal the row above this section pins, not
     *  this one); {@code countLinkOfNoteAndTag} answers 0 because that read now counts ACTIVE links, which is the half
     *  that makes a marked pair "not carried" and therefore attachable instead of "already carried" and answered with a
     *  no-op; and {@code revisionOfLinkOfNoteAndTag} answers 4L because that read is the ONE link read that still sees
     *  a marked row - the number the guard needs to guard it. */
    @Test
    void anAttachOfAMarkedPairRevivesItAtTheCounterThatLinkAlreadyCarries() {
        stubSave();
        stubGuardedWrites();
        Tag held = tag("URGENT");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(held));
        when(tagLinks.countLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(0L);
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn(1L);
        when(tagLinks.revisionOfLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(Optional.of(4L));
        when(tagLinks.reviveLinkOfNoteAndTag(NOTE_ID, TAG_ID, 4L, 5L)).thenReturn(1);

        TagService.TagLinkOutcome outcome = service.addTagToNote(NOTE_ID, "urgent", CALLER);

        assertFalse(outcome.alreadyCarried(),
                "the answer is a WRITE and not a no-op: this note was not carrying the tag when the ask arrived");
        verify(tagLinks, times(1)).reviveLinkOfNoteAndTag(NOTE_ID, TAG_ID, 4L, 5L);
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tags, never()).save(any(Tag.class));
        verify(tags, never()).countActiveTagsOfCaller(CALLER);
        verify(tagLinks, never()).detachLinkOfNoteAndTag(any(), any(), anyLong(), anyLong());
        assertEquals(NOTE_ID, outcome.link().getNoteId(), "the SAME pair, reached by the identity the table owns - no"
                + " new pair and no new tag row");
        assertEquals(TAG_ID, outcome.link().getTagId());
        assertEquals(5L, outcome.link().getRevision().longValue(),
                "the counter the row already carried, raised by the one the SERVICE computed - 4 read, 5 written, and"
                        + " nothing restarted at 0");
        assertEquals(Boolean.TRUE, outcome.link().getActive(),
                "and the link is live again, which is what draws the chip again on the notes table");
    }

    /** THE CAP JUDGES A REVIVAL THE SAME WAY IT JUDGES A NEW LINK, because the order of {@code TagService#addTagToNote}
     *  is its ruling and a revive did not move it (2026-11-10, `P8` STAGE E). The room is read BEFORE the marked row is
     *  looked at, so a note carrying five ACTIVE tags is refused for being full and the marked link stays marked: the
     *  row that stood here for the closed bring-back ({@code aFullNoteDoesNotBringAMarkedTagBackEither}) measured a
     *  refusal this method no longer makes, and this row measures the one it now makes in the same place - a cap, with
     *  the link marked and nothing written. THE SENTENCE IS THE TRIGGER'S OWN, byte for byte, and it is the same
     *  sentence whether the slot the note has no room for was asked for by a new pair or by an old one. */
    @Test
    void aNoteWithNoRoomRefusesTheRevivalOfAMarkedLinkAndRevivesNothing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(tag("URGENT")));
        when(tagLinks.countLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(0L);
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn((long) TagService.MAX_TAGS_PER_NOTE);

        TagCapExceededException refused = assertThrows(TagCapExceededException.class,
                () -> service.addTagToNote(NOTE_ID, "URGENT", CALLER));
        assertEquals(TagCapExceededException.NOTE_CAP_SENTENCE, refused.getMessage());

        verify(tagLinks, never()).reviveLinkOfNoteAndTag(any(), any(), anyLong(), anyLong());
        verify(tagLinks, never()).revisionOfLinkOfNoteAndTag(any(), any());
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tags, never()).save(any(Tag.class));
    }

    /** A REVIVE THAT ANSWERS ZERO ROWS IS THE SAME REFUSAL AS A STALE DETACH, and it is refused as STALE and not as
     *  absent (2026-11-10, `P8` STAGE E): the row was read a moment ago, its number matched, and the statement still
     *  found nothing - which can only mean the marked link moved in between, and {@code RevisionGuard#wroteNothing} is
     *  the one voice this application has for that. THE SENTENCE NOW CARRIES THE WORD "attach", which is the word the
     *  HTTP layer of this address already used for every other refusal it makes, and the proof the finding closed is in
     *  the {@code never()} on the save: a window holding an old chip is refused instead of being answered "written" for
     *  a link it never saw. */
    @Test
    void aReviveThatAnswersZeroRowsIsRefusedAsStaleAndNotAsAbsent() {
        Tag held = tag("URGENT");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(note(CALLER)));
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(held));
        when(tagLinks.countLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(0L);
        when(tagLinks.countTagsOnNote(NOTE_ID)).thenReturn(1L);
        when(tagLinks.revisionOfLinkOfNoteAndTag(NOTE_ID, TAG_ID)).thenReturn(Optional.of(4L));
        // The counter matched, and the statement still found nothing: the marked link moved between the read and the
        // UPDATE.
        when(tagLinks.reviveLinkOfNoteAndTag(NOTE_ID, TAG_ID, 4L, 5L)).thenReturn(0);

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.addTagToNote(NOTE_ID, "urgent", CALLER));

        assertEquals("This tag has been changed by someone else since it was last seen: the attach was refused.",
                refused.getMessage(), "the one voice again ({@code RevisionGuard#stale}), reached through"
                        + " {@code wroteNothing}, with only the two words this application was fed changed - 'tag' and"
                        + " 'attach'");
        verify(tagLinks, times(1)).reviveLinkOfNoteAndTag(NOTE_ID, TAG_ID, 4L, 5L);
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tags, never()).save(any(Tag.class));
    }

    // --------------------------------------------------------------------------------------------- THE TWO READS

    /** The picker's list carries the caller into its statement, and a caller the credentials name nobody is answered an
     *  empty page WITHOUT a statement - the shape every list read of this application already answers. */
    @Test
    void thePickerListCarriesTheCallerAndAnswersAnEmptyPageForNoCallerWithoutAStatement() {
        Pageable page = PageRequest.of(0, 50);
        when(tags.findActiveTagsOfCaller(CALLER, page)).thenReturn(
                new PageImpl<>(List.of(tag("URGENT")), page, 1));

        Page<TagDTO> answer = service.findTagsOfCaller(page, CALLER);

        verify(tags).findActiveTagsOfCaller(CALLER, page);
        assertEquals(1, answer.getContent().size());
        TagDTO row = answer.getContent().get(0);
        assertEquals(TAG_ID, row.getId());
        assertEquals("URGENT", row.getName());
        assertEquals(Boolean.TRUE, row.getActive());
        assertEquals(CREATION, row.getCreateDate(), "the DTO carries the model's value and invents nothing: in"
                + " a mocked suite that value is whatever the fixture put in, which is exactly why create_date"
                + " is named as a gap this suite cannot close (TagDTO's own header, and the same gap"
                + " model/CreateDateComesFromTheDatabaseTest names for Note and NoteNode)");
        assertEquals(List.of("active", "colorDay", "colorNight", "createDate", "id", "name", "revision"),
                declaredFieldsOf(TagDTO.class), "the body names SEVEN values and NO owner column: the caller already"
                        + " named themselves and the filter that answered this page filtered on it. The seventh joined"
                        + " on 2026-11-10 (the owner's word, \"Restore yes, using the revision scheme too, uniform"
                        + " technique\"), and a counter the server keeps and never answers is a counter the screen"
                        + " cannot name back on its next write - which is the whole guarded-write technique. That is"
                        + " the shape of THIS answer (TagDTO's own header) and not a rule about every body of this API"
                        + " - Note bodies name their owner and keep doing it");

        Page<TagDTO> nameless = service.findTagsOfCaller(page, null);
        assertTrue(nameless.isEmpty());
        assertEquals(0, nameless.getTotalElements());
        Page<TagDTO> blank = service.findTagsOfCaller(page, "   ");
        assertTrue(blank.isEmpty());
        verify(tags, never()).findActiveTagsOfCaller(null, page);
        verify(tags, times(1)).findActiveTagsOfCaller(CALLER, page);
    }

    /** The named read answers NOTHING rather than refusing, for the cases a caller can produce. A filter is a read of a
     *  set and not an ask for a row, and a MARKED tag hides from filtering by the applied file's own comment on the
     *  flag - so a marked name answers no notes, which is also the answer that does not announce that the name means
     *  something under somebody else's account. */
    @Test
    void theTaggedNoteReadAnswersAnEmptyPageWithoutAStatementWhenTheNameOrTheTagOrTheCallerIsAbsent() {
        Pageable page = PageRequest.of(0, 50);

        for (String unusable : new String[] { null, "", "   " }) {
            Page<Note> answered = service.findNotesCarryingTagName(unusable, page, CALLER);
            assertTrue(answered.isEmpty(), "a filter that was not filled answers no notes and not a refusal");
            assertEquals(0, answered.getTotalElements());
        }
        verify(tags, never()).findTagOfCallerNamed(any(), any());
        verify(tagLinks, never()).findNotesOfCallerCarryingTag(any(), any(), any());

        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.empty());
        assertTrue(service.findNotesCarryingTagName("urgent", page, CALLER).isEmpty(),
                "a name this account holds no tag under answers NO notes and not a 404: the ask is 'which notes', the"
                        + " honest answer is none, and a 404 would leak that the name means something elsewhere");

        when(tags.findTagOfCallerNamed(CALLER, "LATER")).thenReturn(
                Optional.of(tag(OTHER_TAG_ID, "LATER", CALLER, Boolean.FALSE, null, null)));
        assertTrue(service.findNotesCarryingTagName("later", page, CALLER).isEmpty(),
                "a MARKED tag hides from filtering - the read must not resurrect a tag the screen agreed to hide, and"
                        + " bringing it back is its own act (createTag on that same name)");
        verify(tagLinks, never()).findNotesOfCallerCarryingTag(any(), any(), any());

        assertTrue(service.findNotesCarryingTagName("urgent", page, null).isEmpty());
        assertTrue(service.findNotesCarryingTagName("  urgent  ", page, "   ").isEmpty());
        // The name was normalised BEFORE the lookup, so 'urgent', 'URGENT' and ' Urgent ' all reach one tag row
        // and the same notes.
        verify(tags, times(1)).findTagOfCallerNamed(CALLER, "URGENT");
    }

    /** When the name is real, the statement is asked with the tag it FOUND and the caller it was GIVEN - and with the
     *  page that was asked for, and never with the name itself. */
    @Test
    void theTaggedNoteReadIsAskedWithTheTagItFoundAndTheCallerItWasGiven() {
        // THE FIXTURE IS SHAPED LIKE A FULL PAGE, and the shape was not free to choose: HarnessPageable measured
        // on this stack's own Spring Data 4.1.1 that a page built with the three-argument constructor keeps the
        // CONTENT's number when its content contradicts the number handed it. This file's first draft asked for
        // a total of 7 under `page 2 size 20` and the run answered 41 - the offset 40 plus the one row that is
        // really there - which is that measurement re-taken by accident. A FULL page is the case where the count
        // does travel, and a full page is also what a repository of this application answers, because its own
        // countQuery counts the SET and not the rows on the page.
        Pageable page = PageRequest.of(0, 1);
        when(tags.findTagOfCallerNamed(CALLER, "URGENT")).thenReturn(Optional.of(tag("URGENT")));
        when(tagLinks.findNotesOfCallerCarryingTag(TAG_ID, page, CALLER))
                .thenReturn(new PageImpl<>(List.of(note(CALLER)), page, 7));

        Page<Note> answer = service.findNotesCarryingTagName("  urgent  ", page, CALLER);

        verify(tagLinks).findNotesOfCallerCarryingTag(TAG_ID, page, CALLER);
        assertEquals(1, answer.getContent().size());
        assertEquals(7, answer.getTotalElements(), "the total travels with a FULL page, which is what the read's"
                + " own countQuery answers and what a picker's count badge reads");
        assertEquals(7, answer.getTotalPages());
        assertFalse(answer.isLast(), "one row of a set of seven, at a page size of one, is not the last page");
        assertEquals(NOTE_ID, answer.getContent().get(0).getId());
    }

    // -------------------------------------------- STAGE 2 (2026-11-09): the CHIP READ, the one read the notes table asks

    /* Four rows for {@code TagService#findTagLinksOfNotes}, the read that draws the chips of a page of note rows. What
     * they pin is the FOUR ANSWERS its header names, in order, and the shape no repository can pin: the read is TWO
     * statements over two mapped entities and NOT a join, because {@code NoteTag} is an {@code @IdClass} row of two ids
     * with no mapped relation to {@code Tag} and an entity join across an unmapped pair is a shape no test of this suite
     * can prove offline ({@code backend/src/test} reaches no database, docs/P8-PLAN.md section 44). The cost of that
     * choice - one extra round trip per notes page - is written in the service and re-named here. */

    @Test
    void theChipReadAsksNoStatementWhenTheCallerIsAbsentOrTheNoteListIsAbsentOrEmpty() {
        assertTrue(service.findTagLinksOfNotes(List.of(), CALLER).isEmpty());
        assertTrue(service.findTagLinksOfNotes(List.of(NOTE_ID), null).isEmpty());
        assertTrue(service.findTagLinksOfNotes(List.of(NOTE_ID), "   ").isEmpty());
        assertTrue(service.findTagLinksOfNotes(null, CALLER).isEmpty());

        verifyNoInteractions(tags);
        verifyNoInteractions(tagLinks);
    }

    @Test
    void theChipReadRefusesMoreNoteRowsThanOnePageCanHoldBeforeItAsksAnything() {
        List<UUID> tooMany = new java.util.ArrayList<>();
        for (int i = 0; i <= TagService.MAX_NOTES_PER_CHIP_READ; i++) {
            tooMany.add(UUID.randomUUID());
        }
        assertEquals(TagService.MAX_NOTES_PER_CHIP_READ + 1, tooMany.size());

        InvalidTagValueException refusal = assertThrows(InvalidTagValueException.class,
                () -> service.findTagLinksOfNotes(tooMany, CALLER));

        assertTrue(refusal.getMessage().contains(String.valueOf(TagService.MAX_NOTES_PER_CHIP_READ)),
                "the refusal names the number it refuses against, the way both caps of this class do");
        verifyNoInteractions(tags);
        verifyNoInteractions(tagLinks);
    }

    @Test
    void theChipReadDrawsNoChipWhenNoneOfTheLinksTagsIsACallersActiveTag() {
        // The two halves the OWNER filter and the FLAG filter on `TagRepository#findActiveTagsOfCallerWithIds` answer
        // together: a link to a stranger's tag and a link to a tag this account marked both draw nothing here, because
        // the tag query answers no row for either. The service does not re-filter; it asks once and believes the answer.
        when(tagLinks.findLinksOfNotes(List.of(NOTE_ID)))
                .thenReturn(List.of(new NoteTag(NOTE_ID, TAG_ID), new NoteTag(NOTE_ID, OTHER_TAG_ID)));
        when(tags.findActiveTagsOfCallerWithIds(eq(CALLER), any())).thenReturn(List.of());

        assertTrue(service.findTagLinksOfNotes(List.of(NOTE_ID), CALLER).isEmpty());

        verify(tagLinks).findLinksOfNotes(List.of(NOTE_ID));
        verify(tags).findActiveTagsOfCallerWithIds(eq(CALLER), any());
    }

    @Test
    void theChipReadAnswersOneFlatRowPerLinkAndHandsTheTagQueryDistinctIdsFromThoseLinks() {
        UUID secondNote = UUID.fromString("a1b2c3d4-0004-4000-8000-000000000004");
        List<UUID> asked = List.of(NOTE_ID, secondNote);
        // Two notes carrying the SAME tag, and a second tag on the first note. The link list is what the database
        // returns, in the order `NoteTagRepository#findLinksOfNotes` spells it; the tag rows come back in the picker's
        // order, and the ANSWER follows the LINK order - so a tag two notes carry is drawn twice, from one TAG row, in
        // the same spelling and the same pair.
        when(tagLinks.findLinksOfNotes(asked)).thenReturn(
                List.of(new NoteTag(NOTE_ID, TAG_ID), new NoteTag(secondNote, TAG_ID), new NoteTag(NOTE_ID, OTHER_TAG_ID)));
        when(tags.findActiveTagsOfCallerWithIds(eq(CALLER), any()))
                .thenReturn(List.of(tag(TAG_ID, "LATER", CALLER, Boolean.TRUE, null, null),
                        tag(OTHER_TAG_ID, "URGENT", CALLER, Boolean.TRUE, "#AABBCC", "#112233")));

        List<com.notenode.backend.dto.TagNoteLinkDTO> answer = service.findTagLinksOfNotes(asked, CALLER);

        assertEquals(3, answer.size(), "one row per LINK, so a tag two notes carry appears twice - once per note");
        assertEquals(TAG_ID, answer.get(0).getTagId());
        assertEquals(NOTE_ID, answer.get(0).getNoteId());
        assertEquals(TAG_ID, answer.get(1).getTagId(), "the SAME tag on a SECOND note is a SECOND row carrying the same"
                + " word and the same pair - which is why the body is a flat pair and not a list of tags per note");
        assertEquals(secondNote, answer.get(1).getNoteId());
        assertEquals(OTHER_TAG_ID, answer.get(2).getTagId());
        assertEquals(NOTE_ID, answer.get(2).getNoteId());
        assertEquals("URGENT", answer.get(2).getName());
        assertEquals("#112233", answer.get(2).getColorNight());

        @SuppressWarnings("unchecked")
        ArgumentCaptor<java.util.Collection<UUID>> ids = ArgumentCaptor.forClass(java.util.Collection.class);
        verify(tags).findActiveTagsOfCallerWithIds(eq(CALLER), ids.capture());
        assertEquals(List.of(TAG_ID, OTHER_TAG_ID), List.copyOf(ids.getValue()),
                "THREE links, TWO distinct tag ids, in the order the links first named them: the second statement is"
                        + " bounded by the distinct tags and not by the link count");
    }

    // ------------------------------------------------------------------------------------- THE WRITE COUNTER (2026-11-10)

    /** THE RULING THESE ROWS STAND ON, the owner's word verbatim: "Restore yes, using the revision scheme too, uniform
     *  technique". What "uniform" buys is measured here rather than claimed: the same {@code RevisionGuard} that guards
     *  the eight writes of the note and folder tables guards the four tag-row writes, refusing with the SAME two
     *  sentences - a write that named no counter is refused 400 before a row is even read, and a counter that does not
     *  match the row's is refused 409 before anything else about the row is judged. A guard that lives in three tables
     *  but is stated in two voices is not uniform, and these rows are where the voice is pinned. */
    @Test
    void aTagRowWriteThatNamesNoCounterIsRefusedBeforeTheRowIsEvenRead() {
        assertThrows(MissingRevisionException.class, () -> service.renameTag(TAG_ID, "LATER", null, CALLER));
        assertThrows(MissingRevisionException.class,
                () -> service.recolourTag(TAG_ID, "#AABBCC", "#112233", null, CALLER));
        assertThrows(MissingRevisionException.class, () -> service.markTagInactive(TAG_ID, null, CALLER));
        assertThrows(MissingRevisionException.class, () -> service.restoreTag(TAG_ID, null, CALLER));

        // 400 and not 409: "this request is not something I can judge", which is `MissingRevisionException`'s own
        // reasoning, and the consequence that makes this row worth having - a write that named nothing is refused before
        // the row is read, so a caller that forgot the counter is told about the counter and not about a row it may not
        // even own.
        verify(tags, never()).findById(any());
        verify(tags, never()).renameTagName(any(), any(), anyLong(), anyLong(), any());
        verify(tags, never()).recolourTagPair(any(), any(), any(), anyLong(), anyLong(), any());
        verify(tags, never()).markTagInactive(any(), anyLong(), anyLong(), any());
        verify(tags, never()).restoreTag(any(), anyLong(), anyLong(), any());
    }

    @Test
    void theTwoCounterRefusalsAreSaidInTheOneVoiceTheNoteAndFolderWritesAlreadyUse() {
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        held.setRevision(3L);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        MissingRevisionException nothingNamed = assertThrows(MissingRevisionException.class,
                () -> service.renameTag(TAG_ID, "LATER", null, CALLER));
        assertEquals("A tag rename must name the revision it writes from: this request carries none.",
                nothingNamed.getMessage(), "the sentence {@code RevisionGuard} builds for every subject and action of"
                        + " this application - only the two words it is fed change");

        StaleRevisionException lost = assertThrows(StaleRevisionException.class,
                () -> service.renameTag(TAG_ID, "LATER", 0L, CALLER));
        assertEquals("This tag has been changed by someone else since it was last seen: the rename was refused.",
                lost.getMessage(), "and the same shape on the staleness side - `changed` and not `saved`, because this"
                        + " application knows the row moved and does not know whether the other window saved, renamed,"
                        + " recoloured, marked or restored it (RevisionGuard's own named choice)");
    }

    @Test
    void aStaleRenameIsRefusedForItsCounterFirstAndIsToldNothingAboutTheNameOrTheClash() {
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        held.setRevision(3L);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));

        // The row this window names IS renamable and the name it wants is free. It is still refused, and it is refused
        // for its view of the row - before the clash read is asked and before any write. This is the note rename's
        // order (a stale window is not told about a title before it is told its view is out of date), kept.
        assertThrows(StaleRevisionException.class, () -> service.renameTag(TAG_ID, "LATER", 0L, CALLER));

        verify(tags, never()).findTagOfCallerNamed(CALLER, "LATER");
        verify(tags, never()).renameTagName(any(), any(), anyLong(), anyLong(), any());
        verify(tags, never()).save(any(Tag.class));
    }

    /** A guarded statement answering ZERO rows on a row this method loaded a moment ago, with its counter matching, has
     *  ONE meaning: the row moved between that read and this statement. It is the same 409 as a claimed counter that
     *  lost, and it is NOT "no rows affected" dressed up as a 404 about a row the database has. */
    @Test
    void aGuardedTagWriteThatAnsweredZeroRowsIsRefusedAsStaleAndNotAsMissingOrMissingRow() {
        stubSave();
        // stubGuardedWrites() DELIBERATELY NOT CALLED: an unstubbed Mockito int method answers 0, which is the raced
        // write. This row is the proof that the default in `stubGuardedWrites` above is the refusal and not a convenience.
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));
        when(tags.findTagOfCallerNamed(CALLER, "LATER")).thenReturn(Optional.empty());

        StaleRevisionException refused = assertThrows(StaleRevisionException.class,
                () -> service.renameTag(TAG_ID, "later", 0L, CALLER));
        assertTrue(refused.getMessage().contains("the rename was refused"), refused.getMessage());
        verify(tags, times(1)).renameTagName(TAG_ID, "LATER", 0L, 1L, CALLER);
    }

    @Test
    void theCounterWrittenIsTheCounterNamedRaisedByOneAndComesFromTheCallerAndNotFromTheRow() {
        stubGuardedWrites();
        Tag held = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        held.setRevision(7L);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(held));
        when(tags.findTagOfCallerNamed(CALLER, "LATER")).thenReturn(Optional.empty());

        service.renameTag(TAG_ID, "LATER", 7L, CALLER);

        // The pair written is (expected 7, next 8) - `expected + 1` computed in Java, which is what `NoteRepository`
        // spells and what its header gives as the reason: the number written is one a test can read in its own row
        // rather than arithmetic a query has to be trusted to do.
        verify(tags, times(1)).renameTagName(TAG_ID, "LATER", 7L, 8L, CALLER);
    }

    // ------------------------------------------------------------------------------------------- THE RESTORE

    /** "Bring it back", and the three things it must NOT do in the same breath: create nothing, remove no link, and
     *  walk around neither the cap nor its counter. */
    @Test
    void restoringAMarkedTagWritesTheFlagRaisesTheCounterAndLeavesEveryLinkWhereItIs() {
        stubSave();
        stubGuardedWrites();
        Tag marked = tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, "#AABBCC", "#112233");
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(marked));
        when(tags.countActiveTagsOfCaller(CALLER)).thenReturn(4L);

        RestoreOutcome<Tag> outcome = service.restoreTag(TAG_ID, 0L, CALLER);

        assertTrue(outcome.written(), "this call wrote the mark-off, and the answer SAYS so - which is the whole reason"
                + " RestoreOutcome exists: a row that comes back and a row that was never away look identical");
        assertSame(marked, outcome.row(), "the SAME row, not a new one - a restore creates nothing, and an identifier"
                + " this database does not have is refused, the ruling of 2026-10-25 the note and folder restores carry");
        verify(tags, times(1)).restoreTag(TAG_ID, 0L, 1L, CALLER);
        verify(tags, never()).save(any(Tag.class));
        // `never()` on save is the pin that says a restore creates nothing and re-makes nothing: the row that comes back
        // is the row the database already had, which is the ruling of 2026-10-25 the note and folder restores carry.
        verify(tags, times(1)).countActiveTagsOfCaller(CALLER);
        verify(tagLinks, never()).save(any(NoteTag.class));
        verify(tagLinks, never()).deleteById(any(NoteTagKey.class));
        verify(tagLinks, never()).findLinksOfNotes(any());
        assertEquals("#AABBCC", marked.getColorDay(), "a tag comes back as the row it was: its name, its pair, its"
                + " identifier and its creation date are not this write's to touch");
        assertEquals("URGENT", marked.getName());
    }

    @Test
    void restoringAnAlreadyActiveTagWritesNothingAndIsAnsweredAsAlreadyActiveNotAsARestore() {
        Tag active = tag(TAG_ID, "URGENT", CALLER, Boolean.TRUE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(active));

        RestoreOutcome<Tag> outcome = service.restoreTag(TAG_ID, 0L, CALLER);

        assertFalse(outcome.written(), "nothing to do and nothing changed - the controller's 204, and the answer HTTP"
                + " reserves for it");
        assertSame(active, outcome.row());
        verify(tags, never()).restoreTag(any(), anyLong(), anyLong(), any());
        verify(tags, never()).save(any(Tag.class));
        // THE CAP IS NOT EVEN ASKED: a write that is not a write cannot consume room, and asking the 50-name question
        // of a no-op would be a second account of a rule the service already owns.
        verify(tags, never()).countActiveTagsOfCaller(CALLER);
    }

    /** THE HALF A READER CAN EASILY MISS, and the reason it is a row of its own: the 50-name cap counts ACTIVE rows, and
     *  a restore turns a marked row into an active one. A restore is not a back door around the cap, so it can be refused
     *  for a reason that has nothing to do with its counter - and the refusal writes nothing. */
    @Test
    void aRestoreTheAccountHasNoRoomForIsRefusedWithTheCapsOwnSentenceAndWritesNothing() {
        stubGuardedWrites();
        Tag marked = tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, null, null);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(marked));
        when(tags.countActiveTagsOfCaller(CALLER)).thenReturn(50L);

        TagCapExceededException refused = assertThrows(TagCapExceededException.class,
                () -> service.restoreTag(TAG_ID, 0L, CALLER));
        assertEquals(TagCapExceededException.NAME_CAP_SENTENCE, refused.getMessage(),
                "the same sentence, in the same voice, as a create that has no room - two refusals of one rule and not"
                        + " two wordings of it");
        verify(tags, never()).restoreTag(any(), anyLong(), anyLong(), any());
        verify(tags, never()).save(any(Tag.class));
    }

    @Test
    void aRestoreAgainstAStaleCounterIsRefusedBeforeTheCapIsEvenAsked() {
        Tag marked = tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, null, null);
        marked.setRevision(9L);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(marked));

        assertThrows(StaleRevisionException.class, () -> service.restoreTag(TAG_ID, 0L, CALLER));

        verify(tags, never()).countActiveTagsOfCaller(CALLER);
        verify(tags, never()).restoreTag(any(), anyLong(), anyLong(), any());
    }

    @Test
    void aRestoreOfATagTheDatabaseDoesNotHaveIsRefusedAndCreatesNothing() {
        when(tags.findById(TAG_ID)).thenReturn(Optional.empty());

        assertThrows(UnknownIdentifierException.class, () -> service.restoreTag(TAG_ID, 0L, CALLER));

        verify(tags, never()).restoreTag(any(), anyLong(), anyLong(), any());
        verify(tags, never()).save(any(Tag.class));
        verify(tags, never()).findTagOfCallerNamed(any(), any());
        verify(tagLinks, never()).save(any(NoteTag.class));
    }

    @Test
    void restoringATagOfAnotherAccountIsRefusedBeforeItsCounterIsJudged() {
        Tag foreign = tag(TAG_ID, "URGENT", OTHER_ACCOUNT, Boolean.FALSE, null, null);
        foreign.setRevision(4L);
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(foreign));

        // A caller who does not own the row is refused 403 and is NOT told whether the counter they named matches it -
        // `OwnershipGuard`'s order, the one every table of this application keeps, and the reason a stale claim against
        // somebody else's tag says "another account" and not "out of date".
        assertThrows(ForeignRowException.class, () -> service.restoreTag(TAG_ID, 0L, CALLER));
        verify(tags, never()).restoreTag(any(), anyLong(), anyLong(), any());
    }

    // --------------------------------------------------------------------------------------- THE MARKED LIST

    /** The read the checkbox needed, pinned the way the picker's list is pinned: the caller carried into the statement,
     *  no caller answered without a statement, and MARKED rows only - which is the statement's own filter and not a
     *  second account of the rule sitting in the service above it. */
    @Test
    void theMarkedListCarriesTheCallerAndAnswersAnEmptyPageForNoCallerWithoutAStatement() {
        Pageable page = PageRequest.of(0, 50);
        Tag marked = tag(TAG_ID, "URGENT", CALLER, Boolean.FALSE, "#AABBCC", "#112233");
        when(tags.findInactiveTagsOfCaller(CALLER, page)).thenReturn(new PageImpl<>(List.of(marked), page, 1));

        Page<TagDTO> answer = service.findInactiveTagsOfCaller(page, CALLER);

        verify(tags).findInactiveTagsOfCaller(CALLER, page);
        assertEquals(1, answer.getContent().size());
        TagDTO row = answer.getContent().get(0);
        assertEquals(TAG_ID, row.getId());
        assertEquals(Boolean.FALSE, row.getActive(), "a marked row, drawn because the screen asked for marked rows - the"
                + " one answer the picker's list can never give, because its own statement filters the flag the other"
                + " way");
        assertEquals(Long.valueOf(0L), row.getRevision(), "the counter travels on the row, marked or not: this is the"
                + " read a Restore button needs an answer from, and an answer with no counter in it cannot be named"
                + " back on the next write");
        verify(tags, never()).findActiveTagsOfCaller(any(), any());

        for (String unusable : new String[] { null, "   " }) {
            Page<TagDTO> nameless = service.findInactiveTagsOfCaller(page, unusable);
            assertTrue(nameless.isEmpty(), "a caller the credentials name nobody is answered an empty page, the shape"
                    + " every list read of this application already answers");
            assertEquals(0, nameless.getTotalElements());
        }
        verify(tags, never()).findInactiveTagsOfCaller(null, page);
        verify(tags, never()).findInactiveTagsOfCaller("   ", page);
        verify(tags, times(1)).findInactiveTagsOfCaller(CALLER, page);
    }

    // ------------------------------------------------------------------------------------------------- helpers

    private static List<String> declaredFieldsOf(Class<?> type) {
        List<String> names = new java.util.ArrayList<>();
        for (Field field : type.getDeclaredFields()) {
            if (!field.isSynthetic() && !java.lang.reflect.Modifier.isStatic(field.getModifiers())) {
                names.add(field.getName());
            }
        }
        java.util.Collections.sort(names);
        return names;
    }

    /** The applied script, read as TEXT by walking up from the directory the build runs in - the same reading {@code
     *  model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest} takes, for the same reason: a rule this application
     *  quotes has to be checkable against the text it quotes from, and a list typed into a test is the same drift this
     *  row exists to catch. NO connection, NO query, NO {@code psql} (docs/P8-PLAN.md section 44). */
    private static String readApplied(String label) {
        Path relative = Path.of(label);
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
        throw new AssertionError(label + " was not found by walking up from " + start + " - this row compares the"
                + " shipped rule against the applied script and refuses to guess what the script says");
    }
}
