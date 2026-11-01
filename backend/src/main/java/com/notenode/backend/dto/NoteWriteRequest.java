package com.notenode.backend.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/*
 * P5.8 commit 4 (THE FIX ALONE): this class was introduced by commit 3 (the refactor) with NO annotation on purpose,
 * and the annotations land here, on their own, together with @Valid on the controllers that bind this body - a fix
 * never rides a refactor and a refactor never rides a fix (D18).
 *
 * WHAT IS VALIDATED, and it is exactly what the rung's ask was answered about: title is @NotBlank and @Size(max = 255)
 * (logs/p5_f7_ask_p58.txt item 3, answered "255 ok"; 255 is the column's own width - title varchar(255) NOT NULL,
 * measured in logs/p5_f6_p58_facts.txt). The user's answer to item 2 (B) is why the annotation sits on a request DTO
 * and not on the entity: the entity stays untouched.
 *
 * WHY THE FIELD SET IS EXACTLY THIS: it is what the SPA really sends on this path. src/models/Note.ts declares
 * { id: string | null; title: string; content: string; parentNotenodeId?: string; createDate: string | null;
 * active: boolean } and both write sites post an object of that shape - src/features/editor/useMarkdownEditor.ts
 * savePayloadFor (the editor save) and src/api/endpoints/noteService.ts saveNote (the new-note dialog). Nothing the
 * SPA sends is dropped, and a property neither object has is still ignored rather than rejected - the shape
 * NoteControllerTest pins.
 *
 * WHY active IS INITIALISED HERE, AND WHY NoteController COPIES IT UNCONDITIONALLY. The entity field Note.active is
 * `private Boolean active = true;`. Jackson only calls a setter for a key that is PRESENT in the body, so binding has
 * three outcomes: key absent -> the field keeps true; "active": false -> false; "active": null -> null. Initialising
 * this DTO the same way and copying the value across reproduces all three - measured, not argued, 27 bodies sent
 * through the pre-refactor entity binding and the post-refactor DTO binding in one harness
 * (logs/p5_f22_probe_before_after.txt). A DTO field left null and then copied would have turned the absent case into
 * null and hit the NOT NULL column.
 *
 * WHAT IS DELIBERATELY NOT VALIDATED: content has no maximum (the column is `text`, unlimited; a 100 000-character
 * content is accepted today and is still accepted - measured, logs/p5_f22_probe_before_after.txt, re-pinned by
 * postNotesStillAcceptsUnboundedContentAndABodyWithNoParentKey in NoteControllerTest). That half is still an UNANSWERED
 * ASK.
 *
 * WHAT CHANGED HERE AT P5.14, and it changed by the USER'S RULING not by an annotation (logs/p5_f112_answer_d30_ruling.txt):
 * parentNotenodeId is still a nullable field on a nullable column and still carries NO @NotNull - the user's answer
 * "Allow null" was later reversed into "we force always to have a least a root", and the reversal lands as BEHAVIOUR
 * in NoteService.saveNote (a parentless note is filed on the tree's root) rather than as a 400 on this body. An
 * annotation here would reject the very bodies the shipped SPA posts today; the guarantee is that no NOTE ends up
 * with a null parent, not that the request must name one. Earlier revisions of this header called a @NotNull parent
 * "an ask with no answer" - re-pointed, because the question is answered and the answer is enforced elsewhere (G36 / G50).
 *
 * Earlier revision of this header said "THIS CLASS CARRIES NO VALIDATION ANNOTATION YET" - that sentence was true of
 * commit 3 and is re-pointed here so no comment lies about the code it describes (the G36 / G50 family).
 */
public class NoteWriteRequest {

    private UUID id; // pinned as shipped, not fixed: the client supplies it today (P5.6 owns the verbs)

    @NotBlank
    @Size(max = 255) // the column's own width: note.title is varchar(255) NOT NULL
    private String title;
    private String content;
    private UUID parentNotenodeId; // nullable column, optional body key - unchanged
    private LocalDateTime createDate; // naive LocalDateTime, exactly as the entity field: no offset is converted
    private Boolean active = true; // mirrors Note.active's initializer, see the header

    /**
     * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your answers "all of them" and "json"): the counter the caller
     * read this row at, on the body of BOTH note writes - the create (`POST /notes`) and the edit (`PATCH /notes/{id}`).
     *
     * WHY IT IS NOT `@NotNull` here although the edit REQUIRES it: this class is the body of two addresses with two
     * different answers. A create has no earlier state to name, so it is not judged and its service half writes 0
     * whatever the body carried; an edit that names nothing is refused 400 with this application's own sentence, through
     * `service/RevisionGuard`, in the same voice as its twin refusal at 409. An annotation would answer the missing case
     * with the framework's message instead, and the pair of refusals this piece answers with would say the same thing in
     * two voices. `Long` and not `long` so "named nothing" stays the fact it is instead of becoming a 0 the server made
     * up - and a 0 is exactly the number a real row carries after the migration file, so inventing one would be the
     * silent overwrite this piece exists to refuse.
     */
    private Long revision; // P5.7: the state the caller read the row at; required on the edit, ignored on the create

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

    public Long getRevision() {
        return revision;
    }

    public void setRevision(Long revision) {
        this.revision = revision;
    }

}
