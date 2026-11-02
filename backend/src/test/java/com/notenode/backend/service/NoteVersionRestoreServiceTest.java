package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.lang.reflect.Method;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.jpa.repository.Query;

import com.notenode.backend.exception.DuplicateNoteTitleException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.model.NoteRestore;
import com.notenode.backend.repository.NoteHistoryRepository;
import com.notenode.backend.repository.NoteNodeRepository;
import com.notenode.backend.repository.NoteRepository;
import com.notenode.backend.repository.NoteRestoreRepository;

/*
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8 - "bring back a saved version of a note, and record who
 * changed it"): the rules of the version restore, pinned where they are written. Plain Mockito over the real service
 * with its four collaborators mocked - the same harness `service/NoteServiceTest` and
 * `service/NoteAttachmentLinkServiceTest` run: no Spring context, no database, no live stack, nothing installed.
 *
 * WHAT A MOCK CANNOT CARRY, said before any of it is read, and they are the same three facts row 7 named. These rows do
 * NOT prove: that `public.note_restore` exists, that `note.last_changed_by` and `note.last_changed_at` exist, or that
 * the after_note_update trigger answers a history row for a restore. A mocked repository pins WHICH statements the
 * service asks for and with WHAT values; the history row a restore leaves behind is written by a database trigger no
 * mock can run (`setup/sql/p5_13_historyChainOneTarget.SQL`); and the existence of the table is a live reading this
 * file does not invent - `setup/sql/p5_19_restoreVersionWhoAndWhen.SQL` is applied by the owner's own hand.
 *
 * WHAT IS PINNED, and that each one is a ruling of this row rather than a preference of this file:
 *  1. a rewrite of the row, not a new row (your answer 1);
 *  2. the name read off the caller's own credentials, and a refusal instead of an empty name (your answer 2);
 *  3. the row's OWN counter, up by one, judged by the same guard as every other write - no new counter beside it
 *     (your answer 4, the one you asked back);
 *  4. a restore is an ordinary UPDATE as far as history goes, so this service never writes `note_history` and never
 *     touches a trigger (your answer 5);
 *  5. the mark and the folder are NOT touched, pinned as a fact about the write's own column list (your answer 5 of
 *     the five asks this row then needed);
 *  6. the attachment re-pair runs on the text the ROW carries, after a successful write and not at all after a refused
 *     one (your answer 4 of those same five asks);
 *  7. "nothing to bring back" answers as nothing written, the twin of the 204 ruling of 2026-10-27.
 *
 * ADDED 2026-10-30 by the piece "EVERY WRITE NAMES ITS CALLER" (docs/P5-PLAN.md section 2 item 28, your answer 4 -
 * ALL THE CASES, with the two facts kept visibly DIFFERENT): the last row of this file puts BOTH services of this pair
 * on ONE repository mock and pins that a save after a version restore leaves `note_restore` exactly as the restore
 * left it and stamps the SAVER on the row, not the restorer. It is the only place this suite can pin that ruling, for
 * a reason measured rather than assumed: this suite holds no database test at all (no `@SpringBootTest`, no
 * `@DataJpaTest` - grep over src/test reads none), so "the restore record is left alone" can only be read as what one
 * service does to the `NoteRestoreRepository` mock while a different service writes the same note row.
 *
 * ADDED 2026-11-02 by P5.1 ASK 10 COMMIT 5 (docs/P5.1-PLAN.md section 24 item 3, your ruling "It should be I have this
 * file"): the re-pair these rows pin is now ASKED FOR AN ACCOUNT. `NoteAttachmentLinkService#syncNote` gained a third
 * argument and all nine pins here gained `WHO` - the same login `restoreVersion` had already required from the
 * credentials before it touched the row, and the name `note_restore` records beside it. ONE RE-POINT THIS RUN HAD TO
 * MAKE IS NAMED RATHER THAN SMOOTHED, because the run measured it instead of predicting it: eight of those nine pins
 * are `never()` pins spelled `syncNote(any(), anyString(), WHO)`, and Mockito refuses a call that mixes matchers with a
 * raw value - "Invalid use of argument matchers! 3 matchers expected, 2 recorded", eight `InvalidUseOfMatchers`
 * ERRORS in the first take of the red (`C:/msys64/tmp/p6_r228_backend_gate_red_take1_superseded.txt`). Those eight now
 * read `eq(WHO)`; the one POSITIVE pin keeps its raw `WHO`, because no matcher stands beside it. The same trap, met and
 * named in `NoteAttachmentLinkServiceTest`, moved that file's stubs to `eq(...)` for the same measured reason.
 */
class NoteVersionRestoreServiceTest {

    private static final UUID NOTE_ID = UUID.fromString("aaaaaa08-0000-0000-0000-000000000008");
    private static final UUID VERSION_ID = UUID.fromString("eeeeeeee-0000-0000-0000-000000000001");
    private static final UUID OTHER_NOTE = UUID.fromString("dddddddd-0000-0000-0000-000000000002");
    /**
     * THE SAVER'S OWN ROW, new at P5.1 row 5 commit 5 (2026-11-01) for the section "THE TWO FACTS KEPT DIFFERENT".
     * That section used to let a DIFFERENT name save the very row the restorer had just restored, and the ownership
     * guard of `service/OwnershipGuard` makes that premise impossible: a row is owned by one login, no write moves an
     * owner, and a save by a second name onto the first name's row is now a 403 rather than a stamp. The two FACTS the
     * section pins are untouched - only the row they are pinned on is split. See that section for the full statement.
     */
    private static final UUID SAVERS_NOTE = UUID.fromString("dddddddd-0000-0000-0000-000000000009");
    private static final UUID PARENT = UUID.fromString("88888888-8888-8888-8888-888888888888");

    private static final String WHO = "notenodedemo";
    /** A DIFFERENT name, for the one row of this file that needs two of them (see the last section). */
    private static final String SAVER = "secondcaller";

    private final NoteRepository notes = mock(NoteRepository.class);
    private final NoteHistoryRepository history = mock(NoteHistoryRepository.class);
    private final NoteRestoreRepository restores = mock(NoteRestoreRepository.class);
    private final NoteAttachmentLinkService links = mock(NoteAttachmentLinkService.class);

    private final NoteVersionRestoreService service =
            new NoteVersionRestoreService(notes, history, restores, links);

    /** A live row: title "Now", text "CURRENT text", counter 3, filed under a folder, active, never restored.
     *  OWNED BY WHO since P5.1 row 5 commit 5 (2026-11-01): the guard judges this row before the counter is judged,
     *  and a fixture with no owner - or with another account's - is refused 403 before any of what these rows assert. */
    private static Note liveRow() {
        Note note = new Note();
        note.setId(NOTE_ID);
        note.setTitle("Now");
        note.setContent("CURRENT text");
        note.setParentNotenodeId(PARENT);
        note.setActive(Boolean.TRUE);
        note.setRevision(3L);
        note.setOwnerId(WHO);
        return note;
    }

    /** The row as the storage describes it AFTER one restore: the saved text, the counter one higher, the who named. */
    private static Note restoredRow() {
        Note note = liveRow();
        note.setTitle("Old");
        note.setContent("OLD text");
        note.setRevision(4L);
        note.setLastChangedBy(WHO);
        note.setLastChangedAt(OffsetDateTime.parse("2026-10-30T14:20:00+01:00"));
        return note;
    }

    /** A saved state of one note: an older title and an older text. */
    private static NoteHistory savedState(UUID ofNote, String title, String content) {
        NoteHistory saved = new NoteHistory();
        saved.setId(VERSION_ID);
        saved.setNoteId(ofNote);
        saved.setTitle(title);
        saved.setContent(content);
        saved.setParentNoteNodeId(PARENT);
        saved.setActive(Boolean.TRUE);
        saved.setOperation("UPDATE");
        return saved;
    }

    /** The write the guard is about to make, stubbed to answer "one row written". */
    private void theGuardedStatementWritesOneRow() {
        when(notes.restoreVersionRow(eq(NOTE_ID), any(), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(WHO)))
                .thenReturn(1);
    }

    /** The refusal of a write this service must not make, spelled once so no pin here depends on how long it is. */
    private void verifyNoVersionWriteAtAll() {
        verify(notes, never()).restoreVersionRow(any(), any(), any(), any(), any(OffsetDateTime.class), anyLong(),
                anyLong(), any());
    }

    // ---------------------------------------------------------------------------------------------
    // 1. THE COUNTER: the row's own, judged like every other write, and no second one beside it.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aRestoreThatNamesNoCounterIsRefusedBeforeTheNoteIsEvenRead() {
        MissingRevisionException refusal = assertThrows(MissingRevisionException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, null, WHO));

        assertEquals("A note version restore must name the revision it writes from: this request carries none.",
                refusal.getMessage());
        verify(notes, never()).findById(any());
        verifyNoVersionWriteAtAll();
    }

    @Test
    void aRestoreFromACounterTheRowDoesNotCarryIsRefusedAndWritesNothing() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()));

        StaleRevisionException refusal = assertThrows(StaleRevisionException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 2L, WHO));

        // The sentence is the guard's own, built in one place for every guarded write of this application - this file
        // did not write a version-restore copy of it.
        assertEquals("This note has been changed by someone else since it was last seen: the version restore was "
                + "refused.", refusal.getMessage());
        verifyNoVersionWriteAtAll();
        verify(links, never()).syncNote(any(), anyString(), eq(WHO));
        verify(restores, never()).save(any(NoteRestore.class));
    }

    @Test
    void aGuardedStatementThatAnswersZeroRowsIsTheSameRefusalAsAStaleClaim() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        when(notes.restoreVersionRow(eq(NOTE_ID), any(), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(WHO)))
                .thenReturn(0);

        StaleRevisionException refusal = assertThrows(StaleRevisionException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));

        assertTrue(refusal.getMessage().endsWith("the version restore was refused."));
        verify(links, never()).syncNote(any(), anyString(), eq(WHO));
        verify(restores, never()).save(any(NoteRestore.class));
    }

    @Test
    void theRowsOwnCounterGoesUpByOneAndNoSecondCounterIsInvolved() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()), Optional.of(restoredRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        theGuardedStatementWritesOneRow();

        RestoreOutcome<Note> outcome = service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO);

        ArgumentCaptor<Long> claimed = ArgumentCaptor.forClass(Long.class);
        ArgumentCaptor<Long> next = ArgumentCaptor.forClass(Long.class);
        verify(notes).restoreVersionRow(eq(NOTE_ID), eq("Old"), eq("OLD text"), eq(WHO),
                any(OffsetDateTime.class), claimed.capture(), next.capture(), eq(WHO));

        assertEquals(3L, claimed.getValue().longValue());
        assertEquals(4L, next.getValue().longValue());
        assertTrue(outcome.written());
        // The answer is the row read back, so what the caller is handed is the counter the ROW carries - the number its
        // next write has to name. One counter, the note's own: no second number is asked for or answered anywhere here.
        assertEquals(4L, outcome.row().getRevision().longValue());
        assertEquals(WHO, outcome.row().getLastChangedBy());
    }

    // ---------------------------------------------------------------------------------------------
    // 2. THE WHO: read off these credentials, and a refusal rather than an empty name.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aCallerWithNoNameToRecordIsRefusedBeforeAnythingAboutTheDataIsJudged() {
        UnauthorizedException refusal = assertThrows(UnauthorizedException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, null));

        assertEquals("A version restore records who made it: the credentials this request arrived with name no user.",
                refusal.getMessage());
        verify(notes, never()).findById(any());
    }

    @Test
    void aBlankNameIsNoNameAtAll() {
        assertThrows(UnauthorizedException.class, () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, "   "));
        verify(notes, never()).findById(any());
    }

    @Test
    void theRecordNamesTheNoteTheSavedStateTheWhoAndTheMomentTheStatementWrote() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()), Optional.of(restoredRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        theGuardedStatementWritesOneRow();

        service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO);

        ArgumentCaptor<NoteRestore> record = ArgumentCaptor.forClass(NoteRestore.class);
        ArgumentCaptor<OffsetDateTime> stamped = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(restores).save(record.capture());
        verify(notes).restoreVersionRow(eq(NOTE_ID), eq("Old"), eq("OLD text"), eq(WHO), stamped.capture(),
                eq(3L), eq(4L), eq(WHO));

        NoteRestore written = record.getValue();
        assertEquals(NOTE_ID, written.getNoteId());
        assertEquals(VERSION_ID, written.getNoteHistoryId());
        assertEquals(WHO, written.getRestoredBy());
        assertNotNull(written.getId());
        // ONE MOMENT FOR BOTH HALVES: the instant stamped on the note row and the one on the record are the same, so no
        // reader is ever shown a restore record at a moment the row itself does not agree with.
        assertEquals(stamped.getValue(), written.getRestoredAt());
    }

    // ---------------------------------------------------------------------------------------------
    // 3. WHICH ROW, WHICH SAVED STATE, and what each absence answers.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aNoteTheDatabaseDoesNotHaveAnswersNullWhichItsControllerTurnsIntoItsHonest404() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());

        assertNull(service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));
        verify(history, never()).findById(any());
        verify(restores, never()).save(any(NoteRestore.class));
    }

    @Test
    void aSavedVersionTheDatabaseDoesNotHaveIsRefusedWithItsOwnSentence() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.empty());

        UnknownIdentifierException refusal = assertThrows(UnknownIdentifierException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));

        assertEquals("A version restore must name a saved version of the note it writes: no saved version with ID "
                + VERSION_ID + " for note with ID " + NOTE_ID + ".", refusal.getMessage());
        verifyNoVersionWriteAtAll();
    }

    @Test
    void aSavedVersionOfANoteOtherThanTheOneBeingWrittenIsTheSameRefusal() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(OTHER_NOTE, "Old", "OLD text")));

        UnknownIdentifierException refusal = assertThrows(UnknownIdentifierException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));

        assertTrue(refusal.getMessage().contains("for note with ID " + NOTE_ID));
        verifyNoVersionWriteAtAll();
    }

    // ---------------------------------------------------------------------------------------------
    // 4. NOTHING TO BRING BACK: the saved state IS the text the row already carries.
    // ---------------------------------------------------------------------------------------------

    @Test
    void restoringTheTextTheRowAlreadyCarriesWritesNothingAndSaysSoAsNothingWritten() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Now", "CURRENT text")));

        RestoreOutcome<Note> outcome = service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO);

        assertFalse(outcome.written());
        assertEquals(NOTE_ID, outcome.row().getId());
        verifyNoVersionWriteAtAll();
        verify(links, never()).syncNote(any(), anyString(), eq(WHO));
        verify(restores, never()).save(any(NoteRestore.class));
    }

    @Test
    void theSameTextUnderADifferentTitleIsStillSomethingToWriteBecauseTheWriteSetsBoth() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()), Optional.of(restoredRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "CURRENT text")));
        theGuardedStatementWritesOneRow();

        RestoreOutcome<Note> outcome = service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO);

        assertTrue(outcome.written());
        verify(notes).restoreVersionRow(eq(NOTE_ID), eq("Old"), eq("CURRENT text"), eq(WHO),
                any(OffsetDateTime.class), eq(3L), eq(4L), eq(WHO));
    }

    // ---------------------------------------------------------------------------------------------
    // 5. THE TEXT, THE MARK, THE FOLDER, THE HISTORY TABLE, THE FILES.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theWriteSetsFiveColumnsAndNothingThatBelongsToTheMarkTheFolderOrTheCreationDate() throws Exception {
        Method statement = NoteRepository.class.getMethod("restoreVersionRow", UUID.class, String.class,
                String.class, String.class, OffsetDateTime.class, long.class, long.class, String.class);
        String query = statement.getAnnotation(Query.class).value();

        String setPart = query.substring(query.indexOf(" SET ") + 5, query.indexOf(" WHERE "));
        String[] columns = setPart.split(",");

        // FIVE and only five: the two pieces of text, the who, the when, the counter.
        assertEquals(5, columns.length);
        for (String column : columns) {
            assertTrue(column.contains("n.title") || column.contains("n.content") || column.contains("n.lastChangedBy")
                            || column.contains("n.lastChangedAt") || column.contains("n.revision"),
                    "a column this write has no business setting: " + column);
        }
        assertFalse(query.contains("n.active"), "a version restore does not clear a mark");
        assertFalse(query.contains("parentNotenodeId"), "a version restore does not move a note");
        assertFalse(query.contains("createDate"), "a version restore does not move a creation date");
        assertTrue(query.contains("n.revision = :expected"), "the race is refused in the database, not hoped away");
    }

    @Test
    void thisServiceNeverWritesTheHistoryTableAndLeavesTheTriggerChainAlone() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()), Optional.of(restoredRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        theGuardedStatementWritesOneRow();

        service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO);

        // The history row a restore leaves behind is written by the after_note_update trigger, carrying the restored
        // text and the subject row's own active flag (p5_15). The only thing this service ever does to that table is
        // READ the saved state it was asked to bring back.
        verify(history).findById(VERSION_ID);
        verify(history, never()).save(any(NoteHistory.class));
        verify(history, never()).saveAndFlush(any(NoteHistory.class));
        verify(history, never()).delete(any(NoteHistory.class));
    }

    @Test
    void theAttachmentPairingIsBuiltFromTheTextTheRowCarriesAndOnlyAfterAWriteSucceeded() {
        when(notes.findById(NOTE_ID))
                .thenReturn(Optional.of(liveRow()), Optional.of(restoredRowWith("OLD text, read back from the row")));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        theGuardedStatementWritesOneRow();

        service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO);

        // Not the saved copy, not a body, not what the row used to carry: the text the row NOW carries - the same text
        // the answer is built from, which is what keeps the pairing and the answer from disagreeing.
        verify(links).syncNote(NOTE_ID, "OLD text, read back from the row", WHO);
    }

    @Test
    void aRefusedWritePairsNoAttachmentRowEither() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        when(notes.restoreVersionRow(eq(NOTE_ID), any(), any(), any(), any(OffsetDateTime.class), anyLong(), anyLong(), eq(WHO)))
                .thenReturn(0);

        assertThrows(StaleRevisionException.class, () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));

        verify(links, never()).syncNote(any(), anyString(), eq(WHO));
    }

    @Test
    void aRowWrittenByTheGuardThatCannotBeReadBackIsAStorageFailureAndNotALying404() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()), Optional.empty());
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        theGuardedStatementWritesOneRow();

        StorageFailureException failure = assertThrows(StorageFailureException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));

        assertTrue(failure.getMessage().contains("could not be read back"));
        verify(links, never()).syncNote(any(), anyString(), eq(WHO));
        verify(restores, never()).save(any(NoteRestore.class));
    }

    private static Note restoredRowWith(String content) {
        Note note = restoredRow();
        note.setContent(content);
        return note;
    }

    // ---------------------------------------------------------------------------------------------
    // 6. THE TWO FACTS KEPT DIFFERENT (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer 4).
    // ---------------------------------------------------------------------------------------------

    /**
     * "LAST CHANGED BY" and "TEXT BROUGHT BACK FROM AN OLD VERSION BY" are two facts and this row pins that they stay
     * two facts, in the only place this suite can: no database test exists in this suite, so the pair stands on ONE
     * mocked `NoteRepository` - the version-restore service first, then an ordinary `NoteService#updateNote` by a
     * DIFFERENT name.
     *
     * WHAT IT PINS, in the order the row reads it: (a) the restore writes ONE `note_restore` row and the save writes no
     * second one - `verifyNoMoreInteractions` on that mock is the whole claim that `note_restore` and its rows are left
     * alone, and it is the pin that the save path never learns to write a restore record; (b) the ordinary save's own
     * guarded statement (`NoteRepository#editNoteRow`, the write a browser save makes) carries the SAVER's name and not
     * the restorer's, at a moment taken by that save and not the restore's moment; (c) the restore record still names
     * the restorer. Two names in one row, each attached to the write it belongs to - which is exactly the difference the
     * ruling asked to keep visible on the screen, and the reason one column cannot stand in for the other.
     *
     * WHAT IT DOES NOT PIN: that the row the database holds carries either name (a mock cannot), that the trigger chain
     * wrote a history row for either write, or that the note list and the History window show the difference - the
     * browser half of this piece is unbuilt and is the owner's word to start.
     *
     * RE-POINTED 2026-11-01 AT P5.1 ROW 5 COMMIT 5 (the guard of `service/OwnershipGuard`), and the re-pointing is a
     * CONSEQUENCE WORTH READING, not a fix: the half below used to save "that SAME row" under a DIFFERENT name, and a
     * row now belongs to ONE login. `OwnershipGuard.requiredNote` judges a save against the owner of the row it loaded,
     * no write of this application moves an owner, and `WHO` owns the row the restore above restored - so a save of it
     * by `SAVER` is refused 403 (pinned in the row that follows this one) and the two NAMES could never again meet on
     * one row. What the section exists to pin is unchanged and is pinned on two rows of one mocked repository instead:
     * the restore names the restorer on the row the restorer owns, an ordinary save names its own saver on the row the
     * saver owns, and `note_restore` is untouched by the save. The claim "two names, one repository, two facts" is the
     * claim this section made before and makes now; only "one row" had to go.
     */
    @Test
    void anOrdinarySaveAfterAVersionRestoreLeavesTheRestoreRecordAloneAndNamesItsSaver() {
        // (1) A version restore, by WHO: the old text goes back into the live row and one restore record is written.
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()), Optional.of(restoredRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        theGuardedStatementWritesOneRow();

        service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO);

        ArgumentCaptor<NoteRestore> record = ArgumentCaptor.forClass(NoteRestore.class);
        verify(restores, times(1)).save(record.capture());
        final NoteRestore writtenRecord = record.getValue();
        assertEquals(WHO, writtenRecord.getRestoredBy());
        // (2) An ordinary save by a DIFFERENT name, standing on the SAME repository mock - and, since the ownership
        // guard, on a row that name OWNS (docs/P5.1-PLAN.md section 3.7 Q1 and Q2: a row is written only by the account
        // that owns it, so the row the restore above restored is not this name's to save). Its own two collaborators
        // are fresh mocks, so nothing this save touches can be mistaken for something the restore touched.
        NoteService saver = new NoteService(notes, mock(NoteNodeRepository.class),
                mock(NoteAttachmentLinkService.class));

        Note storedBySaver = liveRow();
        storedBySaver.setId(SAVERS_NOTE);
        storedBySaver.setOwnerId(SAVER);
        storedBySaver.setRevision(4L);
        when(notes.findById(SAVERS_NOTE)).thenReturn(Optional.of(storedBySaver));

        Note incoming = new Note();
        incoming.setId(SAVERS_NOTE);
        incoming.setTitle("Saved again");
        incoming.setContent("NEW text");
        incoming.setParentNotenodeId(PARENT);
        incoming.setActive(Boolean.TRUE);
        // The counter the row carries when the saver reads it - an ordinary guarded save, not a second restore.
        incoming.setRevision(4L);
        when(notes.editNoteRow(eq(SAVERS_NOTE), any(), any(), any(), any(), any(), any(OffsetDateTime.class),
                anyLong(), anyLong(), eq(SAVER))).thenReturn(1);

        OffsetDateTime beforeSave = OffsetDateTime.now();
        saver.updateNote(SAVERS_NOTE, incoming, SAVER);
        OffsetDateTime afterSave = OffsetDateTime.now();

        // (3) `note_restore` untouched: the ONE row the restore wrote, and nothing since - no second save, no update,
        // no delete, no read this save decided to make.
        verifyNoMoreInteractions(restores);

        // (4) The save's own guarded statement names the SAVER, at the SAVE's moment - and TWICE now (2026-11-01, P5.1
        // row 5 commit 3): as the name it stamps and as the name its `AND n.ownerId = :caller` is judged against. The
        // tenth argument is that second one, pinned to SAVER and not to WHO, which is the half this row now proves: a
        // save of a row is judged against the caller making THIS write.
        ArgumentCaptor<String> stampedBy = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<OffsetDateTime> stampedAt = ArgumentCaptor.forClass(OffsetDateTime.class);
        verify(notes).editNoteRow(eq(SAVERS_NOTE), eq("Saved again"), eq("NEW text"), eq(PARENT), eq(Boolean.TRUE),
                stampedBy.capture(), stampedAt.capture(), eq(4L), eq(5L), eq(SAVER));

        assertEquals(SAVER, stampedBy.getValue(),
                "an ordinary save stamps its own caller on the row - the name the restore carried does not travel into "
                        + "a write it was not part of");
        assertFalse(WHO.equals(stampedBy.getValue()),
                "the restorer's name is not the saver's name: `last_changed_by` does not remember the restore, it "
                        + "remembers this write");
        assertNotNull(stampedAt.getValue(), "no moment on the statement means nothing was stamped");
        assertFalse(stampedAt.getValue().isBefore(beforeSave), "a moment taken from before the save");
        assertFalse(stampedAt.getValue().isAfter(afterSave), "a moment taken from after the save");

        // (5) And the two facts read apart, side by side: the row names the saver, the restore record still names the
        // restorer, and the row the save wrote carries the counter the save moved (4 -> 5), which is what the restore's
        // own record has nothing to do with.
        assertEquals(WHO, writtenRecord.getRestoredBy(),
                "the restore record keeps its own name while the row carries the saver's");
    }

    /**
     * THE HALF THE SPLIT ABOVE LEAVES BEHIND, pinned rather than narrated (P5.1 row 5 commit 5, 2026-11-01,
     * docs/P5.1-PLAN.md section 3.7 Q1 and Q2): the row one name restored is not another name's to save. The row is
     * WHO's, the caller is SAVER, the counter the caller names is the one the row really carries - so the only refusal
     * left on this path is the ownership one, asked before the counter and before the statement.
     */
    @Test
    void aSaveByAnotherNameOntoTheRowAnotherNameRestoredIsRefusedAndWritesNothing() {
        NoteService saver = new NoteService(notes, mock(NoteNodeRepository.class),
                mock(NoteAttachmentLinkService.class));
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow())); // liveRow() is WHO's row

        Note incoming = new Note();
        incoming.setId(NOTE_ID);
        incoming.setTitle("Saved by somebody else");
        incoming.setContent("NEW text");
        incoming.setParentNotenodeId(PARENT);
        incoming.setActive(Boolean.TRUE);
        incoming.setRevision(3L); // the number the row really carries: no counter refusal is available here

        com.notenode.backend.exception.ForeignRowException refusal = assertThrows(
                com.notenode.backend.exception.ForeignRowException.class,
                () -> saver.updateNote(NOTE_ID, incoming, SAVER));

        assertEquals("This note belongs to another account: the save was refused.", refusal.getMessage());
        verify(notes, never()).editNoteRow(any(), any(), any(), any(), any(), any(), any(OffsetDateTime.class),
                anyLong(), anyLong(), any());
        verify(links, never()).syncNote(any(), anyString(), eq(WHO));
        verifyNoVersionWriteAtAll();
    }

    // ---------------------------------------------------------------------------------------------
    // THE TITLE RULE ON THIS PATH (your word "do all of it" of 2026-10-31, item 16 of the older opens of
    // docs/P5-ITEM26-STOP-20261031-1755.md). A version restore writes a TITLE - the one a saved version carried - into
    // a row that has a folder, so bringing an old text back can put a title into a folder another note already holds.
    // WHAT THAT MEANS OUT LOUD, and it is the consequence the header of this path states rather than a side effect of
    // this file: a Restore can now be REFUSED, until the note holding the title is renamed or moved. Leaving this half
    // out would make the rule deniable from the history screen.
    // ---------------------------------------------------------------------------------------------

    /** The refusal itself: the saved title belongs to another note of the same folder, and nothing is written - no row,
     *  no re-pairing, no restore record. */
    @Test
    void aRestoreOfATitleAnotherNoteInTheFolderAlreadyHoldsIsRefusedAndWritesNothing() {
        Note other = liveRow();
        other.setId(UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd"));
        other.setTitle("Old");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));
        when(notes.findNotesHoldingTitleOtherThan(PARENT, "Old", NOTE_ID, WHO)).thenReturn(List.of(other));

        DuplicateNoteTitleException refusal = assertThrows(DuplicateNoteTitleException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));

        assertEquals("A note titled \"Old\" is already in this folder (folder ID " + PARENT
                + ", capitalisation counts): the version restore was refused.", refusal.getMessage());
        verifyNoVersionWriteAtAll();
        verify(links, never()).syncNote(any(), anyString(), eq(WHO));
        verify(restores, never()).save(any(NoteRestore.class));
    }

    /** The half a naive guard would break: restoring a version whose title is the one THIS row already carries, in a
     *  folder that holds nothing else with it. The row is excluded by identifier, and that exclusion is pinned as an
     *  argument rather than inferred from the write having happened. */
    @Test
    void aRestoreOntoTheTitleThisRowAlreadyCarriesIsAllowedBecauseItsOwnRowIsExcluded() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(liveRow()));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Now", "older text")));
        when(notes.findNotesHoldingTitleOtherThan(PARENT, "Now", NOTE_ID, WHO)).thenReturn(List.of());
        theGuardedStatementWritesOneRow();

        service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO);

        verify(notes).findNotesHoldingTitleOtherThan(PARENT, "Now", NOTE_ID, WHO);
        verify(notes).restoreVersionRow(eq(NOTE_ID), eq("Now"), eq("older text"), eq(WHO),
                any(OffsetDateTime.class), eq(3L), eq(4L), eq(WHO));
    }

    /*
     * ==============================================================================================
     * THE OWNERSHIP HALF OF THIS PATH ITSELF (2026-11-01, P5.1 row 5 commit 5, docs/P5.1-PLAN.md
     * section 3.7 Q2, Q4 and Q7). The note row this write rewrites is loaded through the inherited
     * `findById` and is guarded before the counter is compared, before the saved version is looked up and
     * before the title rule runs. The SAVED VERSION is deliberately not guarded: Q4 rules that a history
     * read INHERITS its subject's owner, and this guard is what reaches a foreign subject first - which
     * is the half that keeps the leak Q4 named ("an unfiltered history read would answer every word
     * another user ever typed") shut at its note side.
     * ==============================================================================================
     */

    /** The refusal on this path's own address, in the sentence this path's action names. */
    @Test
    void aVersionRestoreOntoARowOfAnotherAccountIsRefusedWithItsOwnSentenceAndWritesNothing() {
        Note foreign = liveRow();
        foreign.setOwnerId("notenodeallowed"); // the one account of this deployment that owns a note `WHO` may not write
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(foreign));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));

        com.notenode.backend.exception.ForeignRowException refusal = assertThrows(
                com.notenode.backend.exception.ForeignRowException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));

        assertEquals("This note belongs to another account: the version restore was refused.", refusal.getMessage(),
                "the ACTION the guard was asked about is this path's own name, built in the same place every other "
                        + "refusal of both tables builds its sentence");
        verifyNoVersionWriteAtAll();
        verify(links, never()).syncNote(any(), anyString(), eq(WHO));
        verify(restores, never()).save(any(NoteRestore.class));
    }

    /**
     * THE ORDER, on the two things this method reads. The counter matches, so no 409 is available; and the saved version
     * IS in the mock, so a path that asked the history first would hand a stranger another account's stored text. The
     * guard is asked between the two reads, and the history mock is never touched at all.
     */
    @Test
    void aForeignCallerIsRefusedBeforeTheCounterAndBeforeAnySavedVersionIsReadFromAnotherSubjectsHistory() {
        Note foreign = liveRow();
        foreign.setOwnerId("notenodeallowed");
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(foreign));
        when(history.findById(VERSION_ID)).thenReturn(Optional.of(savedState(NOTE_ID, "Old", "OLD text")));

        assertThrows(com.notenode.backend.exception.ForeignRowException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));

        verify(history, never()).findById(any());
        verify(notes, never()).findNotesHoldingTitleOtherThan(any(), any(), any(), any());
        verifyNoVersionWriteAtAll();
    }

    /** No such note keeps its own answer (its controller's honest 404) and an ownerless note keeps this refusal. */
    @Test
    void aNoteTheDatabaseDoesNotHaveKeepsItsAnswerAndANoteItHasWithNoOwnerKeepsTheRefusal() {
        when(notes.findById(NOTE_ID)).thenReturn(Optional.empty());
        assertNull(service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO), "no such note is still no such note (404)");

        Note ownerless = liveRow();
        ownerless.setOwnerId(null);
        when(notes.findById(NOTE_ID)).thenReturn(Optional.of(ownerless));

        assertThrows(com.notenode.backend.exception.ForeignRowException.class,
                () -> service.restoreVersion(NOTE_ID, VERSION_ID, 3L, WHO));
        verifyNoVersionWriteAtAll();
        verify(restores, never()).save(any(NoteRestore.class));
    }
}
