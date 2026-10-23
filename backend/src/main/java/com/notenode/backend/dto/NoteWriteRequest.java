package com.notenode.backend.dto;

import java.time.LocalDateTime;
import java.util.UUID;

/*
 * P5.8 commit 3 (THE REFACTOR ALONE): the request body of POST /notes, which until this commit was bound straight
 * into the JPA entity com.notenode.backend.model.Note (docs/P5-PLAN.md logs/p5_f6_p58_facts.txt: "POST /notes binds
 * the ENTITY Note"). The user's answer to the rung's ask item 2 is B - NEW REQUEST DTOs + @Valid, entities untouched
 * (logs/p5_f7_ask_p58.txt). THIS CLASS CARRIES NO VALIDATION ANNOTATION YET: annotations and @Valid are the NEXT
 * commit, alone (D18: a fix never rides a refactor).
 *
 * WHY THE FIELD SET IS EXACTLY THIS: it is what the SPA really sends on this path. src/models/Note.ts declares
 * { id: string | null; title: string; content: string; parentNotenodeId?: string; createDate: string | null;
 * active: boolean } and both write sites post an object of that shape - src/features/editor/useMarkdownEditor.ts
 * savePayloadFor (the editor save) and src/api/endpoints/noteService.ts saveNote (the new-note dialog). Nothing else
 * is accepted and nothing the SPA sends is dropped: a property neither object has is still ignored, not rejected,
 * which is the shape NoteControllerTest pins.
 *
 * WHY active IS INITIALISED HERE, AND WHY THE CONTROLLER COPIES IT UNCONDITIONALLY. The entity field
 * Note.active is `private Boolean active = true;`. Jackson only calls a setter for a key that is PRESENT in the
 * body, so binding into the entity today has three outcomes: key absent -> the field keeps true; "active": false ->
 * false; "active": null -> null. Initialising this DTO the same way and copying the value across reproduces all
 * three, byte for byte - a DTO field left null and then copied would turn the absent case into null, which is a
 * behaviour change this commit is not allowed to make.
 *
 * WHAT IS DELIBERATELY NOT HERE: content is unbounded (the column is `text`, unlimited - docs/P5-PLAN.md
 * logs/p5_f5_live_rows_read.txt measured a max live title of 19 characters) and parentNotenodeId stays nullable
 * (the column parent_notenode_id is nullable). A content max and a @NotNull parent are ASKS THIS WRITING HAS NOT
 * BEEN ANSWERED (logs/p5_f7_ask_p58.txt item 3 answered "255 ok" for title and name only), so today's shipped
 * behaviour - unlimited content, optional parent - is what this class reproduces, and the MASTER_PLAN deviation is
 * named rather than assumed.
 */
public class NoteWriteRequest {

    private UUID id; // pinned as shipped, not fixed: the client supplies it today (P5.6 owns the verbs)
    private String title;
    private String content;
    private UUID parentNotenodeId; // nullable column, optional body key - unchanged
    private LocalDateTime createDate; // naive LocalDateTime, exactly as the entity field: no offset is converted
    private Boolean active = true; // mirrors Note.active's initializer, see the header

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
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

}
