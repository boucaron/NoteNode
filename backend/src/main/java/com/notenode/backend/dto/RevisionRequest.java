package com.notenode.backend.dto;

/**
 * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your answer "all of them"): the body of the writes that carry
 * NOTHING but the revision they are writing from.
 *
 * WHICH ADDRESSES TAKE IT: `PATCH /notes/{id}/move/{newParentId}`, `PATCH /notes/{id}/restore`, `DELETE /notes/{id}`,
 * and the folder twins `PATCH /notenodes/{id}/restore` and `DELETE /notenodes/{id}`. All five used to be bodyless - a
 * path was the whole request - and a guard needs one more thing to compare, so this body is what carries it. Your answer
 * to decision 2_3 of 2026-10-30 was "json", so the counter travels in a body and not in a header: this file is the
 * body half of that answer, and no `If-Match` / `ETag` pair exists anywhere in this application.
 *
 * WHY `revision` IS NOT `@NotNull` HERE, when the piece REQUIRES it: the requirement is enforced by the service that
 * owns the write, which answers the missing case with its own sentence (400, "A folder restore must name the revision it
 * writes from: this request carries none.") through `service/RevisionGuard`. A `@NotNull` here would answer the same
 * case with the framework's own message instead, and the two refusals of this piece - "you named nothing" and "what you
 * named is out of date" - belong in the same voice. `Long` and not `long` so that a request naming nothing is the fact
 * it is, not a zero the server invented.
 *
 * WHY THE BODIES ARE OPTIONAL AT THE HANDLER (`@RequestBody(required = false)`) rather than mandatory: a caller that
 * sends no body at all then gets THIS application's sentence about the revision it did not name, which is the truth
 * about what is missing, instead of a framework error about a body it never asked for. A `{"revision": null}` body and
 * no body at all end at the same refusal for the same reason.
 */
public class RevisionRequest {

    private Long revision;

    public Long getRevision() {
        return revision;
    }

    public void setRevision(Long revision) {
        this.revision = revision;
    }
}
