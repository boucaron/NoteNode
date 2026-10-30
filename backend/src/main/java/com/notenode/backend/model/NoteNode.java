package com.notenode.backend.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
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

    /**
     * P5.4 follow-up (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer "C" - BOTH TABLES in one pass - and
     * your answer 2 - THE LOGIN NAME): who last wrote this folder row, and when. The folder twin of
     * {@code Note.lastChangedBy} / {@code Note.lastChangedAt}, on the same terms.
     *
     * WHICH WRITES STAMP IT, all of them: the create, the rename, the marking delete, the un-marking restore and a
     * parent move. That is the whole of your answer 4 ("every write case"), and it is the difference from what
     * {@code Note}'s version of these two columns meant when `P5.4` first wrote them - there, only a version restore
     * stamped them, and the ruling of item 28 ended that.
     *
     * NULL MEANS SOMETHING, and today it means it for EVERY folder row: no folder of this database has ever had a
     * caller's name written on it by an ordinary write (measured 2026-10-30, before this code ran: 0 of the folder
     * rows carried a name), and `setup/sql/p5_20_everyWriteNamesItsCaller.SQL` defaults nothing and backfills nothing
     * for exactly that reason. A row this application has not written since this code exists answers "nobody recorded",
     * which is the truth and not a gap.
     *
     * IT IS NOT OWNERSHIP, said because the name says more than it carries. Nothing here filters a read, grants a right
     * or decides who may see a folder; ownership is row 10 of the same plan ({@code P5.1}), where a name arrives for
     * every table at once and starts carrying a decision. The one place a name is read out of a caller's credentials is
     * {@code service/CallerLogin}: the token's {@code preferred_username}, falling back to its {@code sub}.
     */
    @Column(name = "last_changed_by", length = 255)
    private String lastChangedBy; // who last wrote this row, or null when no write ever named one

    /** The moment that write landed, in the server's clock with its zone. Not {@code createDate}, not a counter. */
    @Column(name = "last_changed_at", columnDefinition = "TIMESTAMPTZ")
    private OffsetDateTime lastChangedAt; // when that write landed, or null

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
        NoteNode noteNode = (NoteNode) o;
        return id.equals(noteNode.id) &&
            name.equals(noteNode.name) &&
            Objects.equals(parentId, noteNode.parentId) &&
            createDate.equals(noteNode.createDate) &&
            active.equals(noteNode.active) &&
            Objects.equals(revision, noteNode.revision) &&
            Objects.equals(lastChangedBy, noteNode.lastChangedBy) &&
            Objects.equals(lastChangedAt, noteNode.lastChangedAt);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, name, parentId, createDate, active, revision, lastChangedBy, lastChangedAt);
    }

}

