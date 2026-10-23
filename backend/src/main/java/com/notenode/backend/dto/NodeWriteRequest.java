package com.notenode.backend.dto;

import java.time.LocalDateTime;
import java.util.UUID;

/*
 * P5.8 commit 3 (THE REFACTOR ALONE): the request body of POST /notenodes, bound straight into the JPA entity
 * com.notenode.backend.model.NoteNode until this commit. NO VALIDATION ANNOTATION IS ON THIS CLASS YET - the
 * annotations and @Valid are the next commit, alone (D18).
 *
 * Field set = what the SPA really sends: src/models/NoteNode.ts declares { id: string | null; name: string;
 * parentId: string | null; createDate: string | null; active: boolean } and src/api/endpoints/nodeService.ts
 * createNode posts an object of that shape. parentId null means a root node, and the column parent_id is nullable,
 * so an omitted key stays legal.
 *
 * active mirrors NoteNode.active's own initializer (`private Boolean active = true;`) for the same three-case
 * reason written in NoteWriteRequest's header: absent key, false, explicit null.
 */
public class NodeWriteRequest {

    private UUID id; // pinned as shipped, not fixed: the client supplies it today (P5.6 owns the verbs)
    private String name;
    private UUID parentId; // nullable column, optional body key - unchanged (null = root)
    private LocalDateTime createDate;
    private Boolean active = true; // mirrors NoteNode.active's initializer, see the header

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

}
