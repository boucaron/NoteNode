package com.notenode.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

/**
 * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, "restore an old version of a note, and record who changed
 * it"): ONE RESTORE EVENT - who brought which saved state of which note back into the note row, and when.
 *
 * WHAT THIS ROW IS, in the plainest words available. Somebody opened a note's History, picked one of its saved
 * states, and asked for that text to be written back into the live note row. This row is the record that it happened,
 * by whom, at what moment. It is written once and never edited: it is history in the ordinary sense, not a thing any
 * screen of this application changes.
 *
 * WHY THE WHO IS WRITTEN BY THE APPLICATION AND NOT BY THE DATABASE. The name comes out of the credentials the caller
 * arrived with ({@code service/CallerLogin}: the token's {@code preferred_username}, falling back to its {@code sub} -
 * your answer 1 of this row, "Ok great login"). The saved states themselves live in {@code note_history}, and those
 * rows are written by six database triggers owned by the {@code postgres} role
 * ({@code setup/sql/p5_13_historyChainOneTarget.SQL}, {@code p5_15_historyCarriesItsRowsOwnActive.SQL}) - and a
 * trigger never sees an HTTP request. Putting a who-column on {@code note_history} would mean stamping it after the
 * fact onto a row the application did not write, having first guessed which row the trigger had just made. Here the
 * saved state is named by identifier in the request's own path, so this row names it exactly and guesses nothing.
 * Your answer 3 of the five asks this row then needed took this shape (its "Shape A") over that one.
 *
 * WHY IT IS NOT OWNERSHIP. Nothing in this schema has an owner yet - not a note, not a folder, not an attachment -
 * and ownership is row 10 of the same plan ({@code P5.1}), where it arrives for every table at once. This column says
 * who performed one action. It grants nothing, filters nothing, and is not read by any address of this application
 * today; your answer 2 of this row named its purpose exactly that way: recorded now so that it is there when the
 * multi-user case is handled.
 *
 * WHY THE IDENTIFIER IS ASSIGNED IN JAVA, where {@code model/Note} lets the framework supply one. Hibernate picks an
 * identifier strategy from {@code @GeneratedValue} with no strategy named, and this row does not need that decision
 * made by a framework: the database default
 * ({@code setup/sql/p5_19_restoreVersionWhoAndWhen.SQL}: {@code DEFAULT gen_random_uuid()}) and
 * {@code UUID.randomUUID()} produce the same kind of value, and giving the value here means the row an insert test
 * inspects is the row the service built, with its name and its two identifiers readable before any database is
 * involved. A hand-written row in that file still gets the database's own default.
 *
 * WHY NO COUNTER AND NO DELETED FLAG, the ruling of row 7 kept here too: a restore event is judged by the note row's
 * own write counter ({@code service/RevisionGuard}, {@code repository/NoteRepository#restoreVersionRow}) and rises
 * with it, and an event of the past has no deleted state to carry.
 */
@Entity
@Table(name = "note_restore")
public class NoteRestore {

    @Id
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    /** The note whose row was rewritten. Never edited after the insert: an event does not change its subject. */
    @Column(name = "note_id", nullable = false, updatable = false)
    private UUID noteId;

    /** The saved state that was chosen, {@code note_history.id}. The SOURCE of the text, not the history row this
     *  restore left behind - that one is written by the after_note_update trigger and carries no name. */
    @Column(name = "note_history_id", nullable = false, updatable = false)
    private UUID noteHistoryId;

    /** Who did it, read off the credentials of the request that did it. NOT NULL, because a restore record with no
     *  name is not a record: {@code service/CallerLogin} refuses the write instead of storing an empty name. */
    @Column(name = "restored_by", nullable = false, length = 255, updatable = false)
    private String restoredBy;

    /** When it wrote. NOT the saved state's own date ({@code note_history.create_date} - the moment that text was
     *  saved) and not the note's {@code create_date}: the moment the old text was written back. */
    @Column(name = "restored_at", nullable = false, columnDefinition = "TIMESTAMPTZ", updatable = false)
    private OffsetDateTime restoredAt;

    public NoteRestore() {
        // Framework's no-argument constructor. Every column of this row is final in behaviour once written; only the
        // setters the JPA spec insists on are below, and no path of this application calls them after the insert.
    }

    public NoteRestore(UUID noteId, UUID noteHistoryId, String restoredBy, OffsetDateTime restoredAt) {
        this.id = UUID.randomUUID();
        this.noteId = noteId;
        this.noteHistoryId = noteHistoryId;
        this.restoredBy = restoredBy;
        this.restoredAt = restoredAt;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getNoteId() {
        return noteId;
    }

    public void setNoteId(UUID noteId) {
        this.noteId = noteId;
    }

    public UUID getNoteHistoryId() {
        return noteHistoryId;
    }

    public void setNoteHistoryId(UUID noteHistoryId) {
        this.noteHistoryId = noteHistoryId;
    }

    public String getRestoredBy() {
        return restoredBy;
    }

    public void setRestoredBy(String restoredBy) {
        this.restoredBy = restoredBy;
    }

    public OffsetDateTime getRestoredAt() {
        return restoredAt;
    }

    public void setRestoredAt(OffsetDateTime restoredAt) {
        this.restoredAt = restoredAt;
    }

    /**
     * Value equality, the way {@code model/NoteAttachmentLink} does it: this row is a fact, and two instances holding
     * the same fact are the same fact. The identifier is part of it because an event IS its identifier - two restores
     * of the same note to the same saved state are two rows, and only the id tells them apart.
     */
    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (other == null || getClass() != other.getClass()) {
            return false;
        }
        NoteRestore that = (NoteRestore) other;
        return Objects.equals(id, that.id)
                && Objects.equals(noteId, that.noteId)
                && Objects.equals(noteHistoryId, that.noteHistoryId)
                && Objects.equals(restoredBy, that.restoredBy)
                && Objects.equals(restoredAt, that.restoredAt);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, noteId, noteHistoryId, restoredBy, restoredAt);
    }
}
