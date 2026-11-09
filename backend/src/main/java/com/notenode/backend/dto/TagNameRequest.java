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
 */
public class TagNameRequest {

    private String name;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
