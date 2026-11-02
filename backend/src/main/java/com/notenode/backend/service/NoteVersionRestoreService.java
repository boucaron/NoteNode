package com.notenode.backend.service;

import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteHistory;
import com.notenode.backend.model.NoteRestore;
import com.notenode.backend.repository.NoteHistoryRepository;
import com.notenode.backend.repository.NoteRepository;
import com.notenode.backend.repository.NoteRestoreRepository;

/**
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8 - "bring back a saved version of a note, and record who
 * changed it", opened on your word of 2026-10-30 "Start 8 in the next session"): the ONE path that writes an old saved
 * state of a note back into the live note row, and the only writer of {@code note_restore} and of
 * {@code note.last_changed_by} / {@code note.last_changed_at}.
 *
 * THE FIVE ANSWERS THIS WAS BUILT TO, each one yours, in the order this row asked them:
 *  1. \"What does a restore do to the note row\" - your word: **rewrite**. This is an UPDATE of the row the database
 *     has, the family {@code NoteService#restoreNoteById} already belongs to, and never an insert of a new row. The
 *     text being replaced is not lost: the six history triggers already copy every state of every row
 *     ({@code setup/sql/p5_13_historyChainOneTarget.SQL}), so the state this write replaces is in {@code note_history}
 *     before it goes and a restore is itself undoable from the same list.
 *  2. \"Who is named, when no table has an owner\" - your word: **`login`**, read by {@link CallerLogin} out of the
 *     credentials this very request arrived with. Nothing about ownership opens here: row 10 ({@code P5.1}) is where a
 *     name starts carrying a decision.
 *  3. \"Which verb answers it\" - your word: **a new address**, spelled out on
 *     {@code controller/NoteVersionRestoreController} with its own word for its own meaning.
 *  4. \"What the write counter says when a restore brings back text the caller never read\" - you asked that back and
 *     the answer this file implements is **no new counter**: the note row's own {@code revision}, guarded by
 *     {@link RevisionGuard} and rising by one, because a rewrite IS a write on that row. {@code Note} carries its own
 *     comment on the difference between a counter and a chain link; this adds no third number.
 *  5. \"How it sits with the history tables and their trigger chain\" - by accepting it: this is an UPDATE, so the
 *     after_note_update trigger answers one history row for it, carrying the restored text and the subject row's own
 *     active flag. Nothing here writes {@code note_history} and nothing here edits a trigger.
 *
 * WHAT A RESTORE DOES NOT DO, which is your answer 5 of the five asks this row then needed and not an omission:
 * it does not un-mark a marked row, it does not move a note to another folder, it does not touch {@code create_date},
 * and it does not touch a file in MinIO or an attachment row directly. It writes {@code title} and {@code content} and
 * the who and the when, and nothing else - one write, one meaning, the same rule row 7 spelled as \"a note delete
 * touches neither the link nor the file\".
 *
 * THE ATTACHMENT RE-PAIR, your answer 4 of those same five asks, confirmed rather than assumed. Row 7 put the pairing
 * on the two writes that carry content, and {@code NoteService}'s own header says out loud that its other four writes
 * \"change no content, so they change no link set\". A VERSION restore changes content, so it is a content-carrying
 * write and it re-pairs like {@code NoteService#updateNote} does: {@link NoteAttachmentLinkService#syncNote} runs on
 * the text the row now carries, after the guarded statement has answered one row written. A save that refused wrote no
 * link row either, because this line is never reached. Row 7's other ruling is what makes restoring old text mean
 * something: \"So no purge\", MinIO untouched, so a picture an old version names still has its
 * {@code notenode_attachments} row and its object, and the restored link pairs to the file that is still there rather
 * than to nothing.
 *
 * THE NOTHING-TO-WRITE CASE, the twin of a ruling this application already made. When the saved state that was picked
 * IS the text the row already carries - same title, same content - there is nothing to bring back, and this answers
 * {@link RestoreOutcome#alreadyCurrent(Object)}, which its controller renders as 204 with no body: no guarded
 * statement, no counter moved, no trigger, no history row, no {@code note_restore} row, no re-pair. That is the answer
 * {@code NoteController#restoreNoteById} has given since 2026-10-27 for a row that was already active (ask 8 answer
 * (c1)), used for the same reason: \"something changed\" and \"nothing was written\" must not be the same answer.
 *
 * THE ORDER, and the reason for it. Who the caller is, then the counter the request names, then the row, then the
 * saved state, then the write. The who comes first because a record with no name cannot be written at all - the column
 * is NOT NULL on purpose - and a request whose credentials name no user is refused before anything about its data is
 * judged. The counter is judged before the saved state is looked up, on the rule {@code NoteService#updateNote}
 * states: a caller looking at an old view of the row is not in a position to ask anything else of it.
 *
 * ONE TRANSACTION, END TO END. The note write, the read back, the attachment re-pair and the restore record are one
 * unit of work: a {@code note_restore} row naming a note and a saved state is only ever stored next to the note row
 * that write produced, and a failure of any of them leaves none of them behind.
 */
@Service
public class NoteVersionRestoreService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteVersionRestoreService.class);

    private final NoteRepository noteRepository;
    private final NoteHistoryRepository noteHistoryRepository;
    private final NoteRestoreRepository noteRestoreRepository;
    private final NoteAttachmentLinkService attachmentLinkService;

    public NoteVersionRestoreService(NoteRepository noteRepository,
            NoteHistoryRepository noteHistoryRepository,
            NoteRestoreRepository noteRestoreRepository,
            NoteAttachmentLinkService attachmentLinkService) {
        this.noteRepository = noteRepository;
        this.noteHistoryRepository = noteHistoryRepository;
        this.noteRestoreRepository = noteRestoreRepository;
        this.attachmentLinkService = attachmentLinkService;
    }

    /**
     * Bring one saved version back into one note row.
     *
     * @param noteId         the note whose row is rewritten
     * @param savedVersionId the {@code note_history} row whose title and content are written back
     * @param claimedRevision the counter the caller read the note row at, or {@code null} when it named none
     * @param changedBy      who the caller is, as {@link CallerLogin} read it; {@code null} refuses the write
     * @return {@link RestoreOutcome#restored(Object)} when text was written, {@link RestoreOutcome#alreadyCurrent(Object)}
     *         when the saved state is what the row already carries, or {@code null} when no note carries that identifier
     *         - which its controller answers as this application's honest 404, because a restore does not create
     * @throws UnauthorizedException     when the credentials name no usable name (401)
     * @throws com.notenode.backend.exception.MissingRevisionException when the request named no counter at all (400),
     *         through {@link RevisionGuard}
     * @throws com.notenode.backend.exception.StaleRevisionException  when the counter is not the one the row carries,
     *         or a concurrent write moved the row between this method's read and its own guarded statement (409)
     * @throws UnknownIdentifierException when no saved version carries that identifier FOR THIS NOTE (400)
     * @throws ForeignRowException       when the note row exists and is not the caller's (403) - asked before the
     *         counter is asked, so a stranger is never told whether the number it named matches a row it may not write
     * @throws com.notenode.backend.exception.DuplicateNoteTitleException when another note of the folder this row hangs
     *         under already carries the title the saved version carries (409) - which means a Restore can be refused
     *         until the note holding that title is renamed or moved
     * @throws StorageFailureException   when a write that reported one row written could not read that row back (500)
     */
    @Transactional
    public RestoreOutcome<Note> restoreVersion(UUID noteId, UUID savedVersionId, Long claimedRevision, String changedBy) {
        // The one refusal half of this path, and it lives in `CallerLogin` now - the same sentence this class has
        // answered since `P5.4` (subject "version", action "restore"), built in the same place every other write of
        // both tables builds it (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer 4).
        CallerLogin.requireName(changedBy, "version", "restore");

        long expected = RevisionGuard.required(claimedRevision, "note", "version restore");

        Note stored = noteRepository.findById(noteId).orElse(null);
        if (stored == null) {
            LOGGER.warn("Refusing to restore a version: no note with identifier {}.", noteId);
            return null;
        }

        // WHO MAY WRITE THIS ROW (2026-11-01, P5.1 row 5 commit 5, docs/P5.1-PLAN.md section 3.7 Q2 and Q7): the row this
        // method just read through an INHERITED method - `findById`, no WHERE a predicate could sit in - judged against
        // the name the credentials carried, BEFORE {@link RevisionGuard#matches}. A restore of somebody else's note was
        // answered 409 by the guarded statement's zero rows until this line existed; it is answered 403 now, and the
        // 409 stays what a counter that moved means. THE SAVED VERSION below is deliberately NOT guarded: Q4 lets a
        // history read INHERIT its subject's owner, and this line is what refuses before any history is reached.
        OwnershipGuard.requiredNote(stored, changedBy, "version restore");

        RevisionGuard.matches(expected, stored.getRevision(), "note", "version restore");

        NoteHistory saved = noteHistoryRepository.findById(savedVersionId).orElse(null);
        if (saved == null || !Objects.equals(saved.getNoteId(), noteId)) {
            // ONE SENTENCE FOR BOTH HALVES, and both are true of it: a version identifier the database does not have,
            // and a saved state that belongs to another note, are the same refusal from this path's point of view -
            // there is no text here to bring back into THIS row. Naming them apart would invite a caller to probe
            // which of the two it was.
            LOGGER.warn("Refusing to restore a version: no saved version with identifier {} for note {}.",
                    savedVersionId, noteId);
            throw new UnknownIdentifierException("A version restore must name a saved version of the note it writes:"
                    + " no saved version with ID " + savedVersionId + " for note with ID " + noteId + ".");
        }

        if (isTheTextTheRowAlreadyCarries(stored, saved)) {
            LOGGER.info("Version {} of note {} is the text that row already carries: nothing written, answered 204.",
                    savedVersionId, noteId);
            return RestoreOutcome.alreadyCurrent(stored);
        }

        OffsetDateTime restoredAt = OffsetDateTime.now();

        // THE TITLE RULE, on its fourth path (your word "do all of it", item 16 of the older opens in
        // docs/P5-ITEM26-STOP-20261031-1755.md). A version restore writes a TITLE - the one a saved version carried -
        // into a row that has a folder, so bringing an old text back can put a title into a folder that already holds
        // it. Judged against the folder the row hangs in, with this row excluded. WHAT THAT MEANS, stated here because
        // it is the consequence a reader has to be told rather than discover: a Restore of a saved version can now be
        // REFUSED, until the note that took the title is renamed or moved. That is what the ruling of 2026-10-31 says a
        // duplicate is, on every path that can make one; a restore half left out would be the loophole that makes the
        // rule deniable from history. It runs AFTER the `alreadyCurrent` answer above, which writes nothing and so
        // cannot clash.
        if (stored.getParentNotenodeId() != null) {
            TitleGuard.refuseIfClashing(
                    noteRepository.findNotesHoldingTitleOtherThan(stored.getParentNotenodeId(), saved.getTitle(),
                            noteId, changedBy),
                    "note", "version restore", saved.getTitle(), stored.getParentNotenodeId());
        }
        // A row with no folder of its own has no folder to be unique inside; the rule is per folder. Named, and pinned
        // in `NoteServiceTest` for the rename half.

        // THE CALLER IS THE NAME THE CREDENTIALS CARRIED (2026-11-01, P5.1 row 5 commit 3): `changedBy` is what
        // `CallerLogin` read out of them, the same value this write stamps as `last_changed_by` and the same value the
        // statement's `AND n.ownerId = :caller` is judged against - one reading of a caller, folded into one helper in
        // `f1f5803`, feeding both halves. A restore that raced a concurrent writer answers 0 rows and 409; a restore onto
        // a row that exists and is not the caller's answers 0 rows too, and until the guard helper of docs/P5.1-PLAN.md
        // section 0.2 item 4 lands it is answered with that same 409 sentence rather than the 403 Q2 rules. Named here,
        // in the one place this file can name it, rather than left to be found in a shape snapshot.
        int written = noteRepository.restoreVersionRow(noteId, saved.getTitle(), saved.getContent(), changedBy,
                restoredAt, expected, expected + 1, changedBy);
        if (written == 0) {
            throw RevisionGuard.wroteNothing("note", "version restore");
        }

        Note row = readBackAfterGuardedWrite(noteId, "version restore");

        // The re-pair, on the text the ROW carries rather than a copy taken from anywhere else - the same rule
        // `NoteService#updateNote` states, and for the same reason: the pairing and the answer must not disagree.
        // P5.1 ASK 10 COMMIT 5 (2026-11-02): it is paired FOR THE CALLER - `changedBy`, the same name `requireName` just
        // cleared at the top of this method and the name `note_restore` is about to record.
        attachmentLinkService.syncNote(noteId, row.getContent(), changedBy);

        noteRestoreRepository.save(new NoteRestore(noteId, savedVersionId, changedBy, restoredAt));

        LOGGER.info("Restored version {} of note {} to its revision {} (from {}), by {}. Title {} characters, "
                + "content {} characters.", savedVersionId, noteId, expected + 1, expected, changedBy,
                row.getTitle() == null ? 0 : row.getTitle().length(),
                row.getContent() == null ? 0 : row.getContent().length());

        return RestoreOutcome.restored(row);
    }

    /**
     * The whole of the nothing-to-write judgement: the saved state picked carries the SAME title and the SAME content
     * this row carries now. Both columns are NOT NULL in the database and in the mapping, so a plain comparison of the
     * two pairs is the whole test and a null here would be a storage contradiction rather than a case to handle.
     *
     * WHY THE TITLE COUNTS AS WELL AS THE TEXT: the write sets both. Bringing back the words of a saved state that also
     * happens to carry the note's current title is a no-op; so is the reverse. Comparing only the content would answer
     * 200 with a row whose title never moved, which is the pair of lies {@code RestoreOutcome} was created to remove.
     */
    private static boolean isTheTextTheRowAlreadyCarries(Note stored, NoteHistory saved) {
        return Objects.equals(stored.getTitle(), saved.getTitle())
                && Objects.equals(stored.getContent(), saved.getContent());
    }

    /**
     * The row this write just wrote, read back so the ANSWER carries the counter the row now carries and the who and
     * the when it now names - the same hand {@code NoteService} uses for the same reason. A guarded statement has just
     * confirmed it wrote this very row, so a read answering nothing is a failure of the storage and not an honest answer
     * about the data: answering {@code null} here would reach a controller that says 404 "not found" about a row the
     * database has, the lying 404 P5.9 commit C4 removed from the delete path, and this path does not put one back.
     */
    private Note readBackAfterGuardedWrite(UUID noteId, String action) {
        Note written = noteRepository.findById(noteId).orElse(null);
        if (written == null) {
            LOGGER.error("Note with ID {} was written by the {} guard and could not be read back.", noteId, action);
            throw new StorageFailureException("Note with ID " + noteId + " was written by the version restore and "
                            + "could not be read back.",
                    new IllegalStateException("the guarded " + action + " write on note " + noteId
                            + " reported one row written and the read back of that same id answered nothing"));
        }
        return written;
    }
}
