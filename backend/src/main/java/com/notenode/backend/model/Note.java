package com.notenode.backend.model;

import jakarta.persistence.*;

import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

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

    /**
     * 2026-11-01, docs/P5-PLAN.md section 2 item 28's open half, your word "(b)": THE MAPPING NO LONGER SENDS A
     * CREATION DATE, so the column's own database default answers it. Measured before the change
     * (`C:/msys64/tmp/p5_r208_askcreation_readonly.sql`, `p5_r210_askcreation_rows.txt`): the live column is
     * `create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP` and `is_nullable` reads YES on both tables,
     * while this mapping declared `nullable = false` and repeated the default in `columnDefinition` - a claim Java
     * never enforced (`ddl-auto: validate` does not read `columnDefinition`) and the row kept answering NULL whenever
     * the body named no date. `insertable = false` keeps the column out of the INSERT Hibernate builds, which is what
     * lets the default fire; `updatable = false` is the fact it already was (`updateNote`, rename, mark, move and the
     * version restore all leave this column alone) and no write of this application has ever moved a creation date.
     * `@Generated(event = INSERT)` is the honest half of the same ruling: after the INSERT Hibernate reads the stored
     * value back, so the answer a `POST /notes` gives names the moment the DATABASE recorded, not the value the caller
     * sent - which is what your ruling of item 10 ("the backend owns the time") has been asking for since 2026-10-26.
     * WHAT IS UNCHANGED: the request shape (the DTO still binds a body `createDate`, pinned in
     * `controller/NoteControllerTest`), the column, every stored row exactly as it stands, and the fact that no row
     * this application edits can have its creation date moved. Pinned in
     * `src/test/java/com/notenode/backend/model/CreateDateComesFromTheDatabaseTest.java`, which also names what a
     * mocked suite cannot prove.
     */
    @Column(name = "create_date", insertable = false, updatable = false)
    @Generated(event = EventType.INSERT)
    private LocalDateTime createDate; // Creation date - the database's own clock, read back after the INSERT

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

    /**
     * P5.1 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1 and Q7) - WHO THIS ROW BELONGS TO, which is a different fact
     * from who wrote it. {@code lastChangedBy} above answers who last wrote the row; this answers whose row it is, and
     * it is the column the filters of row 5 read a caller against. The value is a LOGIN, not a provider identifier
     * (your ruling of 2026-11-01 "login as owner and login is never reused", recorded in section 3.2), read out of the
     * caller's credentials by {@code service/CallerLogin} and written by the paths that make a row - never moved by a
     * write that merely edits one: a rename, a save, a move, a mark or a version restore all leave a row owned by
     * whoever owns it, which is why the guarded statements of {@code NoteRepository} name the owner in their WHERE and
     * not in their SET.
     *
     * IT IS NULLABLE, AND THAT IS A MEASURED STATE AND NOT A CONVENIENCE. {@code setup/sql/p5_23_ownerIsTheLogin.SQL}
     * added the column with no DEFAULT (a default would own every future row whether the code remembered its owner or
     * not) and no {@code SET NOT NULL} - the NOT NULL belongs to {@code p5_24}, after the write paths are proved to set
     * an owner on a live stack and both tables read back 0 / 0. Today's 18 rows are owned because that file backfilled
     * them by row identifier.
     *
     * IT IS NOT IN {@code equals} OR {@code hashCode}, deliberately: those answer "is this the same row", and ownership
     * is a decision about who may write the row rather than part of what makes it that row. The tests of row 5 read
     * {@code ownerId} directly rather than through them, and this choice is named here so it is not read as an
     * oversight later.
     */
    @Column(name = "owner_id", length = 255)
    private String ownerId; // whose row this is - a login, or null when no write path ever gave it one

    public String getOwnerId() {
        return ownerId;
    }

    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }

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
        // 2026-11-01 (docs/P5-ITEM26-STOP-20261101-1125.md "WHAT REMAINS" item 3, your word `b` at this stop): the three
        // columns the live schema says may be NULL - `parent_notenode_id`, `create_date`, `active`, all measured
        // `is_nullable` YES in `C:/msys64/tmp/p5_r238_ask4_columns.sql`, and one stored row (`p5row8scratch`) really does
        // carry no create_date - went from a bare `left.equals(right)`, which throws on the side that carries nothing, to
        // the same `Objects.equals` the stamp pair below already used. NOTHING ELSE MOVED: `id`, `title` and `content`
        // stay bare calls (the schema answers `is_nullable` NO for all three), the field list is the same field list, and
        // `hashCode` was already `Objects.hash`. Pinned by
        // `src/test/java/com/notenode/backend/model/EntityEqualsToleratesTheNullableColumnsTest.java`, which also names
        // that an uninserted row (NULL `id`) is a second trap this ruling does not clear.
        return id.equals(note.id) &&
                title.equals(note.title) &&
                content.equals(note.content) &&
                Objects.equals(parentNotenodeId, note.parentNotenodeId) &&
                Objects.equals(createDate, note.createDate) &&
                Objects.equals(active, note.active) &&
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