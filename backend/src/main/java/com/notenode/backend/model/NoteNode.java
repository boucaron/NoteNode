package com.notenode.backend.model;

import jakarta.persistence.*;

import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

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

    /**
     * The folder twin of `model/Note`'s `createDate`, changed in the same piece on the same word - 2026-11-01,
     * docs/P5-PLAN.md section 2 item 28's open half, your word "(b)". THE MAPPING NO LONGER SENDS A CREATION DATE:
     * `insertable = false` keeps the column out of the INSERT, the column's own `DEFAULT CURRENT_TIMESTAMP` answers it,
     * and `@Generated(event = INSERT)` reads the stored value back so a `POST /notenodes` answer names the moment the
     * DATABASE recorded rather than the browser's clock value the body happened to carry. Measured before the change:
     * this column is nullable in the live schema with that default (it was measured NULL for a folder created through
     * `POST /notenodes` in the 2026-10-27 record), and this mapping declared the opposite (`nullable = false`, the
     * default repeated in `columnDefinition`), which `ddl-auto: validate` never checked. Same ruling, same shape, no
     * stored row rewritten and no backfill - see `model/Note` for the whole of it, and
     * `src/test/java/com/notenode/backend/model/CreateDateComesFromTheDatabaseTest.java` for the pin.
     */
    @Column(name = "create_date", insertable = false, updatable = false)
    @Generated(event = EventType.INSERT)
    private LocalDateTime createDate; // Creation date - the database's own clock, read back after the INSERT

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

    /**
     * P5.1 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1 and Q6) - WHO THIS FOLDER BELONGS TO. The same column and the
     * same ruling as {@code model/Note}: a login, read out of the caller's credentials by {@code service/CallerLogin},
     * never moved by a write that only edits the row.
     *
     * **A FOLDER IS READ WIDELY AND WRITTEN NARROWLY, and that is the ruling this column carries** (section 3.7 Q1):
     * the tree is shared scaffolding - every role holder sees the folders - while only the owner of a folder may rename
     * it, mark it, restore it or move it (section 3.7 Q6). This is the column a write refusal is judged against, not
     * the one a folder list filters on.
     *
     * NULLABLE for the same measured reason as {@code model/Note}: {@code p5_23} added it with no DEFAULT and no
     * {@code SET NOT NULL}, and today's 7 folders are owned because that file backfilled them by row identifier.
     *
     * NOT IN {@code equals} OR {@code hashCode}, on the same named grounds as {@code model/Note} - those answer which
     * row this is, and ownership answers who may write it.
     */
    @Column(name = "owner_id", length = 255)
    private String ownerId; // whose folder this is - a login, or null when no write path ever gave it one

    public String getOwnerId() {
        return ownerId;
    }

    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }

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
        // 2026-11-01 (docs/P5-ITEM26-STOP-20261101-1125.md "WHAT REMAINS" item 3, your word `b`), the folder twin of the
        // note's same line: `create_date` and `active` stop being bare `left.equals(right)` calls on columns the live
        // schema may answer NULL for, and join `parentId` (guarded since before this piece) and the stamp pair in
        // `Objects.equals`. Measured 2026-11-01 in `C:/msys64/tmp/p5_r239_ask4_nulls.sql`: one `notenode` row - the root -
        // really does carry a NULL `parent_id`, so this entity's guarded column is not a hypothetical one. `id` and
        // `name` stay bare calls (`is_nullable` NO), the field list is untouched, `hashCode` was already `Objects.hash`.
        return id.equals(noteNode.id) &&
            name.equals(noteNode.name) &&
            Objects.equals(parentId, noteNode.parentId) &&
            Objects.equals(createDate, noteNode.createDate) &&
            Objects.equals(active, noteNode.active) &&
            Objects.equals(revision, noteNode.revision) &&
            Objects.equals(lastChangedBy, noteNode.lastChangedBy) &&
            Objects.equals(lastChangedAt, noteNode.lastChangedAt);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, name, parentId, createDate, active, revision, lastChangedBy, lastChangedAt);
    }

}

