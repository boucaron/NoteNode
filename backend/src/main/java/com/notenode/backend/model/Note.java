package com.notenode.backend.model;

import jakarta.persistence.*;


import java.time.LocalDateTime;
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
                Objects.equals(revision, note.revision);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, title, content, parentNotenodeId, createDate, active, revision);
    }
        

}