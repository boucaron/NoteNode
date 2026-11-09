package com.notenode.backend.dto;

/**
 * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): THE ONE WORD a tag write asks for. It is the body
 * of {@code POST /tags} (make the name, or bring the marked row back under it), of {@code PATCH /tags/{tagId}/name}
 * (rename), of {@code POST /tags/notes/{noteId}} (put this name on that note) and of {@code DELETE
 * /tags/notes/{noteId}} (take it off), and it is the whole of each of those four bodies.
 *
 * WHY NO BEAN-VALIDATION ANNOTATION IS ON THIS FIELD, when {@code dto/RenameRequest} carries {@code @NotBlank} and
 * {@code @Size}: a tag name has ONE judge in this application, {@code TagService}'s name rule, and that judge already
 * writes its own two refusal sentences with the measurement in them - the 64 counted AFTER the uppercasing that can
 * lengthen, and the blank case. Putting {@code @NotBlank} / {@code @Size(max = 64)} here would answer the same two
 * facts with Spring's generic validation body instead, and the pair would disagree: {@code @Size} measures BEFORE the
 * conversion the ruling of docs/P8-PLAN.md section 40 requires, so a 33-character sharp-s name that the service refuses
 * at 66 would pass here and be refused there. One judge, one sentence, one measurement - and the address keeps the
 * shape {@code web/ApiProblemAdvice} already maps for it (400 with the sentence in {@code detail}).
 *
 * WHY THE NAME IS HANDED OVER AS TYPED, in this body as in {@code GET /tags/notes?tag=}: the stored spelling is
 * {@code strip()} + {@code toUpperCase(Locale.ROOT)} of what the caller typed, and only the service may do that
 * conversion. A body that pre-normalised would be a second copy of the rule with a different locale.
 *
 * WHAT THIS BODY DOES NOT CARRY, and no reader should infer a rule from its absence: no {@code owner_id} (the caller is
 * the credentials, per {@code CallerLogin}), no {@code active} flag (marking is its own address, not a field a caller
 * sets), no {@code revision} (a tag row carries no write counter - docs/P8-PLAN.md section 45's named decision, and the
 * cost it names is last-write-wins between two windows renaming one tag).
 *
 * THAT LAST CLAIM IS NOW SUPERSEDED, IN THIS NEW PARAGRAPH AND NOT IN THE ONE ABOVE, which stands as it was written.
 * The owner's word of 2026-11-10, verbatim: "Restore yes, using the revision scheme too, uniform technique". A tag row
 * DOES carry a counter ({@code setup/sql/p8_32_revisionOnTags.SQL}, applied by his hand; {@code model/Tag.revision}), and
 * this body now carries the number the write names it is writing from - for ONE of the four addresses above, and the
 * three exceptions are named rather than left to be guessed:
 *  - {@code PATCH /tags/{tagId}/name} READS it and refuses without it (400, {@code RevisionGuard#required}, the same
 *    sentence shape the note and folder renames answer with).
 *  - {@code POST /tags} IGNORES it. A create has no stored row to name a number of, which is what {@code
 *    dto/NodeWriteRequest#revision} already does on the folder side: the field is there, nothing reads it, and the new
 *    row's own counter comes from the column default and the field initialiser, at 0.
 *  - {@code POST /tags/notes/{noteId}} and {@code DELETE /tags/notes/{noteId}} IGNORE it. Those two writes make and
 *    break a LINK row, and {@code public.note_tag} carries no counter - {@code (note_id, tag_id)} is its whole shape and
 *    the chip read answers a flat pair with no number to carry back. Guarding a link write is another ruling, another
 *    column and a change to what {@code GET /tags/ofNotes} answers, and this act does not make it.
 * Keeping one body for four addresses and naming which three ignore one field is the choice; a second body class per
 * address would be the alternative, and this file follows {@code NodeWriteRequest}'s precedent instead.
 */
public class TagNameRequest {

    private String name;

    /** The counter the RENAME claims to be writing from. Read by the rename alone, out of the three uses above; see this
     *  file's own header for why the create and the two link writes ignore it. A {@code Long} and not a {@code long}, so
     *  that a request naming nothing is the fact it is - not a zero this application invented - exactly as {@code
     *  dto/RenameRequest.revision} and {@code dto/RevisionRequest.revision} are. */
    private Long revision;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Long getRevision() {
        return revision;
    }

    public void setRevision(Long revision) {
        this.revision = revision;
    }
}
