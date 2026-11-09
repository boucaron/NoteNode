package com.notenode.backend.exception;

/**
 * P8 line 899 stage 1 (2026-11-09, the owner's cap rulings of docs/P8-PLAN.md section 40, verbatim "Caps agreed, Tag
 * names all in uppercase unique per user, open creation. Tags on notes only." and "does not make sense to not set a
 * cap, imagine people putting 10 or 20 tags, it is pointless"): a tag WRITE was refused because a COUNT had reached
 * the number the owner ruled.
 *
 * THE TWO CAPS, both his number, and where each one lives.
 *  - FIVE TAGS PER NOTE. Ruled in section 40 and put IN THE DATABASE by {@code
 *    setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL} as the trigger {@code refuse_sixth_tag_per_note}, which
 *    counts a note's OTHER links and raises SQLSTATE 23514. The Java side ({@code TagService#addTagToNote}, judged on
 *    {@code NoteTagRepository#countTagsOnNote}) exists because section 40's open item 8 rules it: "The cap needs
 *    guarding in both the database and the screen, which is two refusals and two sentences." THE SENTENCE IS ONE
 *    SENTENCE, quoted byte for byte out of that file's own {@code RAISE EXCEPTION} line, so the refusal this application
 *    makes before a write and the refusal the table makes whatever any path writes read the same in two windows.
 *  - FIFTY TAG NAMES PER ACCOUNT. Ruled in section 40 as "about 50 distinct tag names per user" and deliberately put
 *    NOWHERE in the database - section 43's reading, "'about' cannot become a constraint; the application refuses at
 *    50 and a trigger can be added on his word". The number the application refuses at is therefore this class's to
 *    carry, and 50 is the ruled number with the "about" dropped: a refusal must name one number or it is not a refusal.
 *    The sentence below is this act's wording, built in the voice of the note-cap sentence the owner's own file wrote.
 *
 * WHY 409 and not 400 for both: nothing about the request's shape is wrong, the DATA is what is full. It is the status
 * this advice already uses for {@link DuplicateNoteTitleException}, {@link NoteAlreadyExistsException}, {@link
 * StaleRevisionException} and the SQLSTATE 23505 half of {@code handleDataIntegrityViolation}. A caller refused at a cap
 * has an action available - remove a tag, or free a name by bringing an old one back - which is what makes it a
 * conflict rather than a bad request.
 *
 * WHAT A CAP REFUSAL WRITES, which is the half a caller can act on: NOTHING. The Java guard runs before any row is
 * written, and the trigger is a {@code BEFORE} trigger, so a note at five tags does not first gain a tag row and a
 * failed link. {@code TagService#addTagToNote} orders its checks for exactly that reason, and its test pins that a
 * refused link creates no tag.
 *
 * WHAT THIS CLASS IS NOT: not the duplicate-name refusal ({@link DuplicateTagNameException} - one name clashing with
 * one name, not a count) and not the bad-value refusal ({@link InvalidTagValueException}). Not a cap on how many tags
 * exist in the world, or on tags per folder, or on tags per search: no such cap was ruled and none is written.
 *
 * ITS MAPPING LIVES IN {@code web/ApiProblemAdvice}, which maps BOTH the Java-side throw of this class and the
 * database's own 23514 refusal of the note cap - the two routes to one sentence.
 */
public class TagCapExceededException extends RuntimeException {

    /** THE NOTE CAP, word for word the sentence {@code p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL} raises (its
     *  {@code refuse_sixth_tag_per_note}, the line this repository quoted into docs/P8-PLAN.md section 43). Kept as one
     *  constant and not written twice, and pinned against the SQL text itself by {@code
     *  web/TheTwoTagGuardRefusalsOfTheDatabaseAnswerTheirOwnSentencesTest} so the two cannot drift apart. */
    public static final String NOTE_CAP_SENTENCE = "A note carries at most 5 tags. This note already carries 5.";

    /** THE NAME CAP, this act's wording in the same voice. 50 is the ruled number of docs/P8-PLAN.md section 40
     *  ("about 50 distinct tag names per user"), and this is the only place that number is written in Java. */
    public static final String NAME_CAP_SENTENCE = "An account carries at most 50 tags. This account already carries 50.";

    public TagCapExceededException(String message) {
        super(message);
    }
}
