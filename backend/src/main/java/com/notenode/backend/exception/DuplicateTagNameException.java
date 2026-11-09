package com.notenode.backend.exception;

/**
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 40's ruling "Tag names all in uppercase unique per user"):
 * a tag RENAME was refused because THIS SAME ACCOUNT already holds a tag of that name.
 *
 * WHY 409: the request is well formed and the DATA is what conflicts. That is the reasoning {@code
 * web/ApiProblemAdvice} already gives for {@link DuplicateNoteTitleException} (a title another row of the same folder
 * holds), {@link NoteAlreadyExistsException} (a create naming an identifier the table has) and {@link
 * StaleRevisionException} (a counter that moved). Nothing about the body's shape is wrong and nothing about the server
 * failed; there is another row, and it is the caller's own.
 *
 * THE FOUR FACTS THIS REFUSAL CARRIES, each one a ruling or a measured fact of the applied file, and all four named
 * because a uniqueness rule is easy to state too loosely.
 *  (1) PER ACCOUNT, not globally. Two accounts may each hold a {@code URGENT} and neither clashes with the other - the
 *      {@code UNIQUE (owner_id, name)} of {@code setup/sql/p8_30_tagsAndTheirLinks.SQL} line 102 and the owner's ruling
 *      "unique per user". The clash check reads the caller's rows only ({@code TagRepository#findTagOfCallerNamed}).
 *  (2) CASE AND OUTER SPACES DO NOT CLASH - they normalise into the same name before the comparison, so {@code urgent},
 *      {@code URGENT} and {@code "  Urgent  "} all name one tag. This is the opposite half of the title rule, which is
 *      case-SENSITIVE on the owner's word of 2026-10-31; a tag name is normalised on the way in and a note title is
 *      not, and the two rules were ruled apart.
 *  (3) A MARKED TAG'S NAME IS SPOKEN FOR. Soft delete never purges, so the marked row still holds the name and the
 *      table would refuse a second row of it. A rename onto that name is refused rather than silently merging two tags,
 *      because merging - moving one tag's links onto another row - is a ruling about data no ruling of section 40 or 43
 *      covers. The sentence says out loud that the tag holding the name is marked, in the same voice {@code
 *      service/TitleGuard} uses for a refusal about a row the panel is hiding.
 *  (4) A TAG RENAMED TO THE NAME IT ALREADY HAS writes nothing and is refused nothing: it is the same row, and a rule
 *      that made it a clash would make a no-op edit an error. {@code TagService#renameTag} answers the stored row.
 *
 * WHAT THIS CLASS IS NOT. Not the cap ({@link TagCapExceededException}, which is about how many, not which). Not the
 * bad-value refusal ({@link InvalidTagValueException}, which is about a value the record cannot hold rather than a row
 * it already holds). Not a rule about the OTHER account's names: a caller is never told whether a name exists under a
 * different login, because the read that decides this refusal filters on {@code owner_id} and cannot see one.
 *
 * ITS MAPPING LIVES IN {@code web/ApiProblemAdvice}, like every other refusal of this phase: no status, no body and no
 * framework type here.
 */
public class DuplicateTagNameException extends RuntimeException {

    public DuplicateTagNameException(String message) {
        super(message);
    }
}
