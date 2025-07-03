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

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        NoteNode noteNode = (NoteNode) o;
        return id.equals(noteNode.id) &&
            name.equals(noteNode.name) &&
            Objects.equals(parentId, noteNode.parentId) &&
            createDate.equals(noteNode.createDate) &&
            active.equals(noteNode.active);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, name, parentId, createDate, active);
    }

}

