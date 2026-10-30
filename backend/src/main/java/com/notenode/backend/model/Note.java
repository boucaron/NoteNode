package com.notenode.backend.model;

import jakarta.persistence.*;


import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "note")
public class Note {

    @Id
    @GeneratedValue
    private UUID id; // Primary Key

    @Column(nullable = false)
    private String title; // Title of the note

    @Column(nullable = false)
    private String content; // Content of the note

    @Column(name = "parent_notenode_id")
    private UUID parentNotenodeId; // Parent node ID (treated as plain UUID)

    @Column(name = "create_date", nullable = false, updatable = false, columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime createDate; // Creation date

    @Column(nullable = false)
    private Boolean active = true; // Active flag

    /**
     * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your words "Both", "use revision", "start at zero"): the row's
     * own write counter. It starts at 0, it goes up by exactly one on every write this application allows, and a write
     * that names a number other than the one this row carries is refused - which is the whole of "two windows editing
     * the same note, the second save is refused instead of winning".
     *
     * WHY THERE IS NO `@Version` ON IT, and it is a decision rather than an oversight. `@Version` would hand the column
     * to Hibernate on EVERY path that saves this entity, including the bulk queries `renameNoteTitle` and its folder
     * twin write, where the framework does not bump a version at all; it would answer a lost race with Hibernate's own
     * exception and the framework's own sentence instead of this application's refusal in this application's one error
     * shape; and it would turn a body that names no counter into a framework-level merge failure rather than the 400
     * "A note save must name the revision it writes from" this piece answers with. What is used instead is the pair
     * `service/RevisionGuard` describes: the service compares, and the UPDATE itself carries
     * `WHERE ... AND revision = :expected`, so the database refuses the write that raced. Same protection, one voice.
     *
     * THE INITIALISER IS NOT COSMETICS. `save()` on a new row writes this field, and the column is NOT NULL, so a field
     * left null would make a create fail. It is also the reason `NoteService.createNote` sets 0 whatever the body named
     * - a new row's first counter is 0 and nothing a caller claims can change that.
     */
    @Column(name = "revision", nullable = false)
    private Long revision = 0L; // P5.7 write counter, counting from 0

    /**
     * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8, your answer 2 of this row's seven opening questions -
     * the who recorded "to see when we handle multi user case"): who last rewrote this row's TEXT from a saved version,
     * and when. Together with {@code note_restore}, which holds every such event instead of only the last one.
     *
     * NULL MEANS SOMETHING, and it is the common case: no version restore has ever written this row. Both columns are
     * nullable in {@code setup/sql/p5_19_restoreVersionWhoAndWhen.SQL} for that reason - a note edited only by the
     * ordinary save is an ordinary note, and a NOT NULL here would be a column five other write paths of this
     * application would each have to invent a value for.
     *
     * WHAT DOES NOT STAMP IT, said because the field name says more than today's code does: the version-restore path
     * ({@code service/NoteVersionRestoreService}, {@code repository/NoteRepository#restoreVersionRow}) is the ONLY
     * writer. The save ({@code editNoteRow}), the rename, the move, the marking delete and the un-marking restore leave
     * both columns as they were. So {@code lastChangedBy} reads "who last rewrote this text out of a saved version",
     * and closing the rest of the gap is row 10 ({@code P5.1}, ownership arriving for every table at once), which is
     * where a who stops being information and starts carrying a decision. Named in the plan rather than settled here.
     */
    @Column(name = "last_changed_by", length = 255)
    private String lastChangedBy; // who restored a saved version into this row, or null

    /** The moment that restore wrote. NOT {@code createDate} (the moment the row was created) and not a counter. */
    @Column(name = "last_changed_at", columnDefinition = "TIMESTAMPTZ")
    private OffsetDateTime lastChangedAt; // when that restore wrote, or null

    // NOT MAPPED 
    // @Column(columnDefinition = "regconfig")
    // private String lang;

    // NOT MAPPED
    // @Column(columnDefinition = "TSVECTOR", insertable = false, updatable = false)
    // private String searchVector;

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getTitle() {
        return this.title;
    }

    public void setTitle(String t) {
        this.title = t;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public UUID getParentNotenodeId() {
        return parentNotenodeId;
    }

    public void setParentNotenodeId(UUID parentNotenodeId) {
        this.parentNotenodeId = parentNotenodeId;
    }

    public LocalDateTime getCreateDate() {
        return createDate;
    }

    public void setCreateDate(LocalDateTime createDate) {
        this.createDate = createDate;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public Long getRevision() {
        return revision;
    }

    public void setRevision(Long revision) {
        this.revision = revision;
    }

    public String getLastChangedBy() {
        return lastChangedBy;
    }

    public void setLastChangedBy(String lastChangedBy) {
        this.lastChangedBy = lastChangedBy;
    }

    public OffsetDateTime getLastChangedAt() {
        return lastChangedAt;
    }

    public void setLastChangedAt(OffsetDateTime lastChangedAt) {
        this.lastChangedAt = lastChangedAt;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Note note = (Note) o;
        return id.equals(note.id) &&
                title.equals(note.title) &&
                content.equals(note.content) &&
                parentNotenodeId.equals(note.parentNotenodeId) &&
                createDate.equals(note.createDate) &&
                active.equals(note.active) &&
                Objects.equals(revision, note.revision) &&
                Objects.equals(lastChangedBy, note.lastChangedBy) &&
                Objects.equals(lastChangedAt, note.lastChangedAt);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, title, content, parentNotenodeId, createDate, active, revision, lastChangedBy,
                lastChangedAt);
    }
        

}