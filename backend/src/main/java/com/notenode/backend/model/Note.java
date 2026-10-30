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
     * the who recorded "to see when we handle multi user case"): who last wrote this row, and when. Together with
     * {@code note_restore}, which holds every text-brought-back-from-an-old-version event instead of only the last one.
     *
     * WHAT STAMPS IT NOW - ALL OF THEM, which is the change the ruling of section 2 item 28 made the same day (your
     * answer "C", and your answer 4, "every write case"): the create, the whole-row save ({@code editNoteRow}), the
     * rename, the parent move, the marking delete, the un-marking restore and the version restore. On 2026-10-30 at the
     * {@code P5.4} close only the version-restore path stamped them, and the field name said more than the code did;
     * that gap is closed here rather than left to row 10. `notenode` carries the same two columns for the same
     * reasons - your answer 1, both tables in one pass.
     *
     * NULL STILL MEANS SOMETHING, and it is the common case today: every row of both tables that this application
     * created before this code existed answers empty for both, because nothing invented a name for them -
     * `setup/sql/p5_19_restoreVersionWhoAndWhen.SQL` and `p5_20_everyWriteNamesItsCaller.SQL` default nothing and
     * backfill nothing. A row nobody has written since is a row whose writer is not recorded, and saying so is the
     * honest answer.
     *
     * IT IS NOT OWNERSHIP and is not read by any address as a filter. Ownership is row 10 ({@code P5.1}), where a name
     * stops being information and starts deciding who may see what.
     */
    @Column(name = "last_changed_by", length = 255)
    private String lastChangedBy; // who last wrote this row - ANY write, not only a version restore - or null

    /** The moment that write landed, in the server's clock with its zone. NOT {@code createDate} (the moment the row
     *  was created) and not a counter. */
    @Column(name = "last_changed_at", columnDefinition = "TIMESTAMPTZ")
    private OffsetDateTime lastChangedAt; // when the write that named the caller above landed, or null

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