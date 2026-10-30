package com.notenode.backend.service;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import com.notenode.backend.model.NoteRestore;
import com.notenode.backend.repository.NoteRestoreRepository;

/**
 * P5.4 row 8's SECOND half of {@code public.note_restore}: the READ of it, opened 2026-10-30 on your word "4b"
 * (docs/P5-PLAN.md section 2 item 28, the ruling "EVERY WRITE NAMES ITS CALLER", your answer to the History-window
 * question). Its twin {@link NoteVersionRestoreService} is the only writer of this table and stays the only writer;
 * this class reads it and writes nothing, the same split {@link NoteHistoryService} (read) holds against the trigger
 * writes of {@code note_history}.
 *
 * WHY A READ OF THIS TABLE IS NEEDED AT ALL, which is the measured fact this class exists on. The saved copies a note
 * has are written by six postgres TRIGGERS, and a trigger never sees an HTTP caller - so a saved version has a moment
 * and NO author, and no screen can name who last brought one back out of {@code note_history} alone. The name lives
 * here, in {@code note_restore.restored_by}, written by {@code service/CallerLogin} out of the credentials of the
 * request that did it. Before this class, that name reached the browser only as the note row's own
 * {@code last_changed_by} - which every write of both tables now overwrites, so it says "last written by", never
 * "last restored by". Reading this table is what keeps those two facts different on the screen, which is your ruling
 * 4 of the same day ("the two facts stay visibly different").
 *
 * WHAT THIS CLASS DOES, and it is a hand-off and nothing more. No filter is written here, no order is written here, no
 * row is built here: the filter, the newest-first order with its identifier tie-break and the row count all live in
 * {@link NoteRestoreRepository#findRestoresOfNote}, which {@code idx_note_restore_note_id} exists to serve. The page
 * the caller asked for is what comes back, with the totals beside it.
 *
 * WHAT IS NOT HERE, on purpose. No refusal of a note that does not exist: an unknown identifier answers an empty page,
 * exactly as {@code /notesHistory/{noteId}} and {@code /notenodesHistory/{nodeId}} answer an empty list, so "this note
 * has never had a version brought back" and "this note does not exist" are not made into two different answers a
 * client has to tell apart. No counter, no guard, no caller name - a read of a fact of the past is not a write, and
 * {@code note_restore} rows carry no counter (row 7's ruling, kept by row 8's model).
 */
@Service
public class NoteRestoreHistoryService {

    private final NoteRestoreRepository noteRestoreRepository;

    public NoteRestoreHistoryService(NoteRestoreRepository noteRestoreRepository) {
        this.noteRestoreRepository = noteRestoreRepository;
    }

    /**
     * One PAGE of one note's version-restore events, newest first. The name each row carries is a login name
     * ({@code preferred_username}, falling back to the token's {@code sub}) - {@link CallerLogin}'s reading, the same
     * one every write of both tables stamps, and not a display name copied out of a request body.
     */
    public Page<NoteRestore> getRestoresOfNote(UUID noteId, Pageable pageable) {
        return noteRestoreRepository.findRestoresOfNote(noteId, pageable);
    }
}
