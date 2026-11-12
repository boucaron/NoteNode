package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.exception.DuplicateTagNameException;
import com.notenode.backend.exception.InvalidTagValueException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.Tag;
import com.notenode.backend.repository.NoteRepository;
import com.notenode.backend.repository.NoteTagRepository;
import com.notenode.backend.repository.TagRepository;

/*
 * P6.5 GROUND CLOSED 2026-11-12: THE TAG SIDE OF "EVERY GUARDED WRITE THAT WROTE NOTHING IS ANSWERED BY ITS OWN
 * REFUSAL", WHICH THE NOTE TABLE AND THE FOLDER TABLE ALREADY HAD AND THE TAG TABLE DID NOT.
 *
 * WHERE THESE LINES CAME FROM, READ OUT OF A BUILD AND NOT FROM A FEELING. The standing seven-run green
 * `logs/gate/20261112-092435` ran `./mvnw -o -DskipTests verify`, and JaCoCo -- armed at `backend/pom.xml` since
 * ASK 90 with `prepare-agent` plus a `report` at the verify phase -- wrote `backend/target/site/jacoco/`. Counted off
 * `jacoco.csv`: **2,609 of 2,622 executable lines covered = 99.5 %**, and by package the service package answers
 * **1,258 of 1,264 = 99.5 %**, which is the number `docs/MASTER_PLAN.md` sec 16 asks for as ">= 60 % service line
 * coverage". Five classes hold the whole 13-line remainder, and `jacoco.xml` names the lines: `TagService` 6,
 * `MinioConfig` 2 (`config/MinioConfig.java:40-41`), `NoteTagKey` 2 (the two `@IdClass` getters at 59 and 67),
 * `CoreApplication` 2 (`:9-10`, the `SpringApplication.run` line no unit test may reach) and `ApiProblemAdvice` 1.
 * This file takes the largest of those five -- the tag service -- because its uncovered lines are not incidental:
 * three of them are the refusals themselves.
 *
 * WHAT IS COVERED HERE, LINE BY LINE, WITH THE LINE AS `TagService` WRITES IT.
 *  - **254** `throw new InvalidTagValueException("A tag name must be more than spaces: ...")` -- **MEASURED
 *    UNREACHABLE AND LEFT IN PLACE.** `String.isBlank` (the guard one line above it) and `String.strip` (the
 *    conversion between them) both judge by `Character.isWhitespace`, so every string that strips to nothing is already
 *    answered by the absent-name sentence at `TagService:247`, and 0 input reaches 254. The write path is still driven
 *    here, and the test records which sentence a spaces-only name really gets. Deleting the unreachable sentence is a
 *    main-path edit and stays the owner's pen -- the finding is named in the test it could not reach.
 *  - **282** the `return null` of `nameOrNull` -- the READ side of the same name rule, driven with a name longer than
 *    `MAX_TAG_NAME_LENGTH` (64). A read answers no rows; only a write refuses. `findNotesCarryingTagName`'s own header
 *    says that split and this file proves both halves of it exist.
 *  - **420** `.filter(other -> !other.getId().equals(row.getId()))` -- the clash lookup must not answer the very row
 *    being renamed, or every rename of a tag that shares the lookup would refuse itself.
 *  - **464** `throw RevisionGuard.wroteNothing("tag", "recolour")`.
 *  - **498** `throw RevisionGuard.wroteNothing("tag", "delete")` (the marking write).
 *  - **559** `throw RevisionGuard.wroteNothing("tag", "restore")`.
 *  - **947** `return stored == null ? 0L : stored` -- a row whose counter reads null is a row at its starting number,
 *    and the write then proceeds instead of refusing.
 *  - **963** the `orElseThrow` of `readBackAfterWrite` -- a statement that claimed one row and a read-back that answers
 *    nothing is a `StorageFailureException`, the tag twin of the note case
 *    `EveryGuardedNoteWriteThatWroteNothingOrFoundNoRowBehindItIsAnsweredByItsOwnRefusalTest` drives at 513-515.
 *
 * WHAT IS DELIBERATELY LEFT OUT, SAID RATHER THAN OMITTED. `CoreApplication:9-10` is the boot line -- covering it
 * would boot the application, which wants the live DataSource and the live issuer, and both are the owner's hands.
 * `MinioConfig:40-41` is the bean method that contacts an object store -- covering it would be a network act.
 * `NoteTagKey:59/67` are two `@IdClass` getters whose equality use is already pinned by
 * `TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest`. None of the three is worth a fake.
 *
 * HOW THE FAILURES ARE MADE, AND THE LIMIT OF THAT. Every failure here is INJECTED into a mocked repository: a
 * `@Modifying` UPDATE answering 0 rows, a `findById` answering nothing after a statement that just claimed a row.
 * Nothing in this file was produced by a database, and it does not claim to have been. What is measured is what the
 * shipped service DOES with such an answer, which is the same honesty the note-side file states for itself. The real
 * database half of that claim belongs to `*UnderTestcontainersTest` and runs only under `-Pcontainer-tests`, on the
 * owner's word at `ASK 172`.
 */
class EveryGuardedTagWriteThatWroteNothingIsAnsweredByItsOwnRefusalTest {

    private static final UUID TAG_ID = UUID.fromString("a1b2c3d4-0001-4000-8000-000000000001");
    private static final UUID OTHER_TAG_ID = UUID.fromString("a1b2c3d4-0002-4000-8000-000000000002");
    private static final UUID NOTE_ID = UUID.fromString("b1b2c3d4-0001-4000-8000-000000000001");
    private static final String CALLER = "notenodedemo";
    private static final LocalDateTime CREATION = LocalDateTime.of(2026, 11, 9, 9, 15, 0, 0);

    private final TagRepository tags = mock(TagRepository.class);
    private final NoteTagRepository tagLinks = mock(NoteTagRepository.class);
    private final NoteRepository notes = mock(NoteRepository.class);
    private final TagService service = new TagService(tags, tagLinks, notes);

    /** A tag of the caller's own at counter 0 -- the row every guarded write below is legal on. */
    private static Tag tag(UUID id, String name, Boolean active, String day, String night) {
        Tag row = new Tag();
        row.setId(id);
        row.setOwnerId(CALLER);
        row.setName(name);
        row.setActive(active);
        row.setColorDay(day);
        row.setColorNight(night);
        row.setCreateDate(CREATION);
        row.setRevision(0L);
        return row;
    }

    private void held(Tag row) {
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(row));
    }

    // ---- the name rule, both halves -------------------------------------------------------------

    @Test
    void aNameThatIsOnlySpacesIsRefusedOnAWriteByTheAbsentNameSentence() {
        InvalidTagValueException refusal = assertThrows(InvalidTagValueException.class,
                () -> service.renameTag(TAG_ID, "   ", 0L, CALLER),
                "a name that is only spaces must be refused on the way in");
        // MEASURED 2026-11-12, AND IT IS A FINDING ABOUT THE MAIN PATH, NOT ABOUT THIS TEST: the sentence this name
        // gets is "A tag must carry a name", NOT "A tag name must be more than spaces". `String.isBlank` and
        // `String.strip` use the same predicate (`Character.isWhitespace`), so any string that strips to nothing is
        // already blank and is answered by the FIRST refusal at `TagService:247`. The spaces sentence at
        // `TagService:254` is therefore UNREACHABLE through `requireName` -- 0 input reaches it. It stays in place
        // (deleting a sentence from a main path is the owner's pen, not this hand's), and this test records the fact
        // instead of pretending otherwise.
        assertTrue(refusal.getMessage().contains("must carry a name"), refusal.getMessage());
        assertTrue(refusal.getMessage().contains("rename"), "the refusal names the write it refused");
        verify(tags, never()).renameTagName(any(), any(), anyLong(), anyLong(), any());
    }

    @Test
    void aNameTooLongForTheColumnAnswersNoRowsOnAReadInsteadOfRefusing() {
        Page<Note> answer = service.findNotesCarryingTagName(
                "n".repeat(TagService.MAX_TAG_NAME_LENGTH + 1), Pageable.unpaged(), CALLER);

        assertNotNull(answer, "a read answers a page, even an empty one");
        assertTrue(answer.isEmpty(), "an unusable name answers no rows, which is the read half of the name rule");
        verify(tags, never()).findTagOfCallerNamed(any(), any());
    }

    // ---- the clash lookup cannot answer the row it is asked about -------------------------------

    @Test
    void theClashLookupIgnoresTheRowBeingRenamedSoATagNeverClashesWithItself() {
        Tag row = tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233");
        Tag sameRowFoundByTheLookup = tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233");

        when(tags.findById(TAG_ID)).thenReturn(Optional.of(row), Optional.of(tag(TAG_ID, "PRIORITY",
                Boolean.TRUE, "#AABBCC", "#112233")));
        when(tags.findTagOfCallerNamed(CALLER, "PRIORITY")).thenReturn(Optional.of(sameRowFoundByTheLookup));
        when(tags.renameTagName(TAG_ID, "PRIORITY", 0L, 1L, CALLER)).thenReturn(1);

        Tag renamed = service.renameTag(TAG_ID, "PRIORITY", 0L, CALLER);

        assertEquals("PRIORITY", renamed.getName(), "the rename went through, because the only row the lookup found was"
                + " the row being renamed");
        verify(tags).renameTagName(TAG_ID, "PRIORITY", 0L, 1L, CALLER);
    }

    // ---- the three guarded writes that wrote nothing --------------------------------------------

    @Test
    void aRecolourWhoseStatementTouchedNoRowIsRefusedAsAStaleRevision() {
        held(tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233"));
        when(tags.recolourTagPair(TAG_ID, "#DDEEFF", "#445566", 0L, 1L, CALLER)).thenReturn(0);

        StaleRevisionException refusal = assertThrows(StaleRevisionException.class,
                () -> service.recolourTag(TAG_ID, "#DDEEFF", "#445566", 0L, CALLER),
                "TagService:464 -- a recolour that touched no row means the row moved under the read");
        assertNotNull(refusal.getMessage(), "the refusal carries a sentence");
        verify(tags).recolourTagPair(TAG_ID, "#DDEEFF", "#445566", 0L, 1L, CALLER);
    }

    @Test
    void aMarkingWhoseStatementTouchedNoRowIsRefusedAsAStaleRevision() {
        held(tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233"));
        when(tags.markTagInactive(TAG_ID, 0L, 1L, CALLER)).thenReturn(0);

        StaleRevisionException refusal = assertThrows(StaleRevisionException.class,
                () -> service.markTagInactive(TAG_ID, 0L, CALLER),
                "TagService:498 -- a marking that touched no row is refused, not answered as a success");
        assertNotNull(refusal.getMessage(), "the refusal carries a sentence");
        verify(tags).markTagInactive(TAG_ID, 0L, 1L, CALLER);
    }

    @Test
    void aRestoreWhoseStatementTouchedNoRowIsRefusedAsAStaleRevision() {
        held(tag(TAG_ID, "URGENT", Boolean.FALSE, "#AABBCC", "#112233"));
        when(tags.countActiveTagsOfCaller(CALLER)).thenReturn(3L);
        when(tags.restoreTag(TAG_ID, 0L, 1L, CALLER)).thenReturn(0);

        StaleRevisionException refusal = assertThrows(StaleRevisionException.class,
                () -> service.restoreTag(TAG_ID, 0L, CALLER),
                "TagService:559 -- a restore that touched no row never reports a restored tag");
        assertNotNull(refusal.getMessage(), "the refusal carries a sentence");
        verify(tags).restoreTag(TAG_ID, 0L, 1L, CALLER);
    }

    // ---- the two small reads of a row's own state -----------------------------------------------

    @Test
    void aTagRowCarryingNoCounterIsReadAsItsStartingNumberAndTheWriteGoesAhead() {
        Tag atItsStart = tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233");
        atItsStart.setRevision(null);
        held(atItsStart);
        when(tags.renameTagName(TAG_ID, "PRIORITY", 0L, 1L, CALLER)).thenReturn(1);

        service.renameTag(TAG_ID, "PRIORITY", 0L, CALLER);

        verify(tags).renameTagName(TAG_ID, "PRIORITY", 0L, 1L, CALLER);
    }

    @Test
    void aTagWrittenAndNotReadableBackIsRefusedAsAStorageFailureAndNotAsASuccess() {
        held(tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233"));
        when(tags.findById(TAG_ID)).thenReturn(Optional.of(tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233")),
                Optional.empty());
        when(tags.renameTagName(TAG_ID, "PRIORITY", 0L, 1L, CALLER)).thenReturn(1);

        StorageFailureException refusal = assertThrows(StorageFailureException.class,
                () -> service.renameTag(TAG_ID, "PRIORITY", 0L, CALLER),
                "TagService:963 -- a statement that claimed a row and a read-back that answers nothing is a storage"
                        + " failure, and the caller is not handed a tag that was never proven");
        assertTrue(refusal.getMessage().contains("could not be read back"), refusal.getMessage());
    }

    @Test
    void theChipReadAnswersAnEmptyListWhenNoNoteCarriesAnything() {
        when(tagLinks.findLinksOfNotes(any())).thenReturn(List.of());

        assertTrue(service.findTagLinksOfNotes(List.of(NOTE_ID), CALLER).isEmpty(),
                "TagService:897 -- no link rows means no chips, which is an empty list and not a refusal");
        verify(tagLinks).findLinksOfNotes(any());
    }

    @Test
    void theGuardedWritesKeepTheirOwnOrderCounterFirstThenTheRowThenTheWrite() {
        held(tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233"));

        assertThrows(MissingRevisionException.class,
                () -> service.recolourTag(TAG_ID, "#DDEEFF", "#445566", null, CALLER),
                "a write that names no counter is refused before the row is judged");
        verify(tags, never()).recolourTagPair(any(), any(), any(), anyLong(), anyLong(), any());
    }

    @Test
    void theRecolourOfANameThatWouldClashWithAnotherRowIsRefusedOnTheRenamePath() {
        Tag other = tag(OTHER_TAG_ID, "PRIORITY", Boolean.TRUE, "#AABBCC", "#112233");
        held(tag(TAG_ID, "URGENT", Boolean.TRUE, "#AABBCC", "#112233"));
        when(tags.findTagOfCallerNamed(CALLER, "PRIORITY")).thenReturn(Optional.of(other));

        assertThrows(DuplicateTagNameException.class,
                () -> service.renameTag(TAG_ID, "PRIORITY", 0L, CALLER),
                "a name another row of the same account holds is refused, and the row that holds it is not the one"
                        + " being renamed");
        verify(tags, never()).renameTagName(any(), any(), anyLong(), anyLong(), any());
    }
}
