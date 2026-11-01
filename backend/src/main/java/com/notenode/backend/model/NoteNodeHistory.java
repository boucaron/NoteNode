package com.notenode.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * One saved state of one folder (Piece B, opened 2026-10-25: "read the folder history and show it").
 *
 * WHAT THIS ROW IS. The database keeps a second table, {@code notenode_history}, holding one row per change a folder
 * went through: what it was called, what its parent was, whether it was active, and what kind of change wrote the row.
 * THE ROWS ARE NOT WRITTEN BY THIS APPLICATION. They are written by six database trigger functions - after an insert,
 * after an update and after a delete, on the folder table and on the note table - which are the code Piece A of this
 * line of work fixed and which {@code setup/sql/p5_13_historyChainOneTarget.SQL} holds. This class exists so the
 * application can READ those rows: nothing in this application inserts, updates or deletes one, and the address built
 * on top of it (see {@code NoteNodeHistoryController}) answers a GET and nothing else. Why a plain JPA repository still
 * carries write methods it should not need is named in {@code NoteNodeHistoryRepository}.
 *
 * THE EIGHT NAMES THIS ROW ANSWERS, which is the eight the piece was specified with (identifier, which folder the row
 * is about, name, parent, date, active flag, operation, link):
 *  - {@code id}          this history row's own identifier; the column default generates it,
 *  - {@code notenodeId}  the identifier of the folder this row is about - the folder table's {@code id},
 *  - {@code name}        the folder's name at the moment the row was written,
 *  - {@code parentId}    the folder's parent at that moment, and empty for a top-level folder,
 *  - {@code createDate}  the moment the row was written, on the database's own clock,
 *  - {@code active}      whether the folder was active at that moment (a delete today marks a row inactive rather
 *                        than removing it, so an inactive history row is a state the folder was in, not a gap),
 *  - {@code operation}   what kind of change wrote the row: INSERT, UPDATE or DELETE, written by the trigger,
 *  - {@code versionId}   THE LINK, AND ITS DIRECTION IS MEASURED, NOT ASSUMED. Reading the live rows of the folder
 *                        {@code f0b10db5-cc6a-4847-bb69-c4a5c1d1ebf4} out of the database on 2026-10-25: its three rows
 *                        are an insert at 16:39:49.034872, an update at 16:39:49.130526 and a delete at 16:40:08.446463,
 *                        the insert row names the update row, the update row names the delete row, and THE NEWEST ROW
 *                        NAMES NOTHING - its link is empty. So a row's link is the state that REPLACED it, and the chain
 *                        starts at the oldest row. Walking a folder's history backwards from the newest row is therefore
 *                        not what these rows support; walking them forwards is. The piece was specified with the word
 *                        "link" for this column and this writing spells it {@code versionId}, the column's own name and
 *                        the name the note history answer already uses, so both answers spell the same thing the same way.
 *                        Renaming it is one word from the user.
 *
 * THE TWIN THIS ONE WAS BUILT AGAINST. {@link NoteHistory} is the same idea on the note table, and it carries the two
 * columns a note has and a folder does not: {@code title} and {@code content}. The folder rows have no content, which
 * is why the browser half of this piece cannot simply reuse the note history dialog's preview and is written as the
 * same dialog with the folder's own columns.
 *
 * WHAT MEASURED THIS SHAPE (2026-10-25, read-only, no secret printed): the columns and their types were read out of
 * {@code setup/sql/createSchema.SQL}, which is the file this repository keeps as the definition of a fresh database,
 * and re-read against the live database's own {@code notenode_history} table before the class was written. The
 * application connects with {@code ddl-auto: validate}, so it never creates or changes a table: if this class and the
 * table disagreed, the application would refuse to start, which is the reading that proves a mapped entity is a
 * reading and not a wish.
 */
@Entity
@Table(name = "notenode_history")
public class NoteNodeHistory {

    @Id
    @GeneratedValue
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @Column(name = "notenode_id", nullable = false)
    private UUID notenodeId;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "parent_id")
    private UUID parentId;

    @Column(name = "create_date", nullable = false, updatable = false, columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime createDate;

    @Column(name = "active", nullable = false)
    private Boolean active = true;

    @Column(name = "operation", nullable = false, length = 10)
    private String operation;

    @Column(name = "version_id")
    private UUID versionId;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getNotenodeId() {
        return notenodeId;
    }

    public void setNotenodeId(UUID notenodeId) {
        this.notenodeId = notenodeId;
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

    public String getOperation() {
        return operation;
    }

    public void setOperation(String operation) {
        this.operation = operation;
    }

    public UUID getVersionId() {
        return versionId;
    }

    public void setVersionId(UUID versionId) {
        this.versionId = versionId;
    }
}
