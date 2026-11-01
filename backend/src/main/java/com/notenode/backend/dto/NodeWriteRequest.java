package com.notenode.backend.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/*
 * P5.8 commit 4 (THE FIX ALONE): introduced by commit 3 (the refactor) with NO annotation on purpose; the annotation
 * and @Valid land here, on their own (D18). An earlier revision of this header said "NO VALIDATION ANNOTATION IS ON
 * THIS CLASS YET" - true of commit 3, re-pointed here so no comment lies about the code it describes (G36 / G50).
 *
 * Field set = what the SPA really sends: src/models/NoteNode.ts declares { id: string | null; name: string;
 * parentId: string | null; createDate: string | null; active: boolean } and src/api/endpoints/nodeService.ts
 * createNode posts an object of that shape. parentId null means a root node, and the column parent_id is nullable,
 * so an omitted key stays legal - a @NotNull parent is one of this rung's UNANSWERED asks and is therefore NOT added.
 *
 * name is @NotBlank and @Size(max = 255): the rung's item 3 answered "255 ok", and 255 is the column's own width
 * (notenode.name varchar(255) NOT NULL, logs/p5_f6_p58_facts.txt).
 *
 * active mirrors NoteNode.active's own initializer (`private Boolean active = true;`) for the same three-case reason
 * written in NoteWriteRequest's header: key absent, false, explicit null - all three measured identical across the
 * refactor in logs/p5_f22_probe_before_after.txt.
 */
public class NodeWriteRequest {

    private UUID id; // pinned as shipped, not fixed: the client supplies it today (P5.6 owns the verbs)

    @NotBlank
    @Size(max = 255) // the column's own width: notenode.name is varchar(255) NOT NULL
    private String name;
    private UUID parentId; // nullable column, optional body key - unchanged (null = root)
    private LocalDateTime createDate;
    private Boolean active = true; // mirrors NoteNode.active's initializer, see the header

    /**
     * P5.7 (2026-10-30): the folder twin of `NoteWriteRequest.revision`, and on this side it is only read by the CREATE -
     * which ignores it and writes 0, exactly as the note create does. A folder has no edit body: its three writes
     * (rename, delete, restore) carry their counter in `RenameRequest` and in `RevisionRequest`, the two bodies those
     * addresses actually take. `Long`, not `long`, for the same reason written at length on the note side.
     */
    private Long revision; // P5.7: named by the create for nothing, and written as 0 whatever it says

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

}
