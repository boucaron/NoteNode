package com.notenode.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "notenode")
public class NoteNode {

    @Id
    @GeneratedValue
    private UUID id; // Primary Key

    @Column(nullable = false)
    private String name; // Name of the node

    @Column(name = "parent_id")
    private UUID parentId; // Foreign key reference to parent node (UUID field)

    @Column(name = "create_date", nullable = false, updatable = false, columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime createDate; // Creation date

    @Column(nullable = false)
    private Boolean active = true; // Active flag

    /**
     * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your answer "Both"): the folder twin of `Note.revision`, the
     * same counter on the same terms - 0 at the start, one more on every write that is allowed, and a write naming any
     * other number refused. It is here because a folder has the same silent overwrite a note has: two windows renaming
     * or marking the same folder, and the second one used to win with no answer.
     *
     * WHY NO `@Version`, and what is used instead, is written once on `Note.revision` and it is the same reason here.
     */
    @Column(name = "revision", nullable = false)
    private Long revision = 0L; // P5.7 write counter, counting from 0

    // Getters and Setters
    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public UUID getParentId() {
        return parentId;
    }

    public void setParentId(UUID parentId) {
        this.parentId = parentId;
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
        NoteNode noteNode = (NoteNode) o;
        return id.equals(noteNode.id) &&
            name.equals(noteNode.name) &&
            Objects.equals(parentId, noteNode.parentId) &&
            createDate.equals(noteNode.createDate) &&
            active.equals(noteNode.active) &&
            Objects.equals(revision, noteNode.revision);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, name, parentId, createDate, active, revision);
    }

}

