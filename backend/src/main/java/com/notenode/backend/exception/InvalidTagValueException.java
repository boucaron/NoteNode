package com.notenode.backend.exception;

/**
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 40's rulings and section 43's split between what the table
 * refuses and what the application refuses): a tag WRITE was refused because the value it named is one the tag record
 * cannot hold - a NAME that is nothing but spaces, a NAME longer than the column's 64, a COLOUR given as one face and
 * not a pair, or a COLOUR not spelled {@code #} plus six hex digits.
 *
 * WHY 400, which is this class's own choice and is openable with one word: nothing about the stored row moved and
 * nothing about the server failed - the REQUEST named a value the record cannot carry. That is the reasoning
 * {@code web/ApiProblemAdvice} already gives for {@link UnknownIdentifierException} (an identifier the database does
 * not have), {@link MissingRevisionException} (a write that named no counter) and the SQLSTATE 23502 half of
 * {@code handleDataIntegrityViolation} ("this request names nothing where the record requires a value"). A 409 would
 * send the caller to look for a competing row, and there is none: the thing that is wrong is the text in the body.
 *
 * WHY ONE CLASS COVERS FOUR REFUSALS when this package has one class per refusal elsewhere: the four have one subject -
 * a value the tag record cannot hold - one status, and one throwing site ({@code service/TagService}, which spells the
 * rule and builds the sentence per case). Splitting them into four classes would put the sentence in four files and
 * the rule in a fifth, which is the drift {@code RevisionGuard} and {@code TitleGuard} were built to stop. The four
 * sentences differ, and they are built in the one place that knows which value was refused.
 *
 * WHY THE REFUSAL IS MADE AT ALL when the table has CHECKs for every one of these. Section 43's split: the CHECKs
 * ({@code ck_tag_name_is_uppercase}, {@code ck_tag_name_is_trimmed}, {@code ck_tag_name_is_not_blank}, {@code
 * ck_tag_colour_pair_is_whole}, the two colour-spelling CHECKs) are the second line, the one that holds whatever
 * any path writes. The first line is this application, and the difference is what the caller sees: the table's own
 * words name a column, a constraint and a failing row, and {@code ApiProblemAdvice}'s own header rules that those
 * words do not go on the wire. A refusal made here says, in the caller's own words, which value was refused and why -
 * and it is the only place the NAME RULE lives, since the uppercase-and-trim conversion the CHECKs test is the
 * application's act on the way in.
 *
 * WHAT THIS CLASS IS NOT. Not the cap: "at most 5 tags on a note" and "at most 50 tag names per account" are refusals
 * about a COUNT and not about a value, and they carry their own class ({@link TagCapExceededException}, 409) with the
 * two ruled sentences in it. Not the duplicate-name refusal, which is a clash with another row and not a bad value
 * ({@link DuplicateTagNameException}, 409). Not a whitespace rule about the INSIDE of a name: the ruling is uppercase,
 * trimmed and non-blank, and nothing ruled what may sit between the outer spaces - see {@code
 * service/TagService#requireName}.
 *
 * ITS MAPPING LIVES IN {@code web/ApiProblemAdvice}, like every other refusal of this application: this class carries
 * no status, no body and no framework type.
 */
public class InvalidTagValueException extends RuntimeException {

    public InvalidTagValueException(String message) {
        super(message);
    }
}
