package com.notenode.backend.service;

import java.util.List;
import java.util.UUID;

import com.notenode.backend.exception.DuplicateNoteTitleException;
import com.notenode.backend.model.Note;

/**
 * THE ONE PLACE THAT SAYS WHAT A DUPLICATE TITLE MEANS (your word "a" of 2026-10-31, with your three answers to its
 * prerequisites - per folder, case-sensitive, a marked-deleted row's title counts;
 * docs/P5-ITEM26-STOP-20261031-1755.md "WHAT REMAINS" item 1).
 *
 * WHY A METHOD AND NOT TWO. The rule lands on two addresses - `POST /notes` and `PATCH /notes/{noteId}/rename` - and
 * your ruling named both on purpose: "create and rename both, or the asymmetry is worse than the duplicate". Two
 * sentences written at two sites is two chances for the same refusal to read differently in two windows of the same
 * application, which is the drift {@code RevisionGuard} was built to stop for the counter half. So the judgement is
 * made by each service method - which knows its own folder and its own row - and the WORDING is built here, once, from
 * the same four pieces every caller supplies: the SUBJECT, the ACTION, the title the body carried and the folder the
 * row would be written into.
 *
 * WHAT THIS CLASS DOES NOT DECIDE: whether a clash exists. It is handed the rows the repository found and turns a
 * non-empty list into a refusal, or an empty one into nothing at all. The three rulings that decide WHAT a clash is -
 * which folder, which capitalisation, whether a marked row counts - live in the two reads of
 * {@code repository/NoteRepository}, where they can be read in one place instead of inferred from Java.
 *
 * **A FOURTH OF THEM HAS BEEN RULED SINCE THAT PARAGRAPH WAS WRITTEN** (2026-11-01 ~22:1x, docs/P5.1-PLAN.md section 10
 * ruling 2, your words "Titles are unique per folder and per owner"): WHOSE ROWS are compared. The three above stand as
 * written. The fourth is the owner predicate P5.1 row 5 commit 3 put into both reads, and it reaches the sentence built
 * here by changing which rows can ever be handed to it - which is also how the worry that this class could name a marked
 * row of ANOTHER account (docs/P5.1-PLAN.md 0.3, consequence 1) closed: by the read, not by new wording here. THE
 * SENTENCES BELOW NEED NO CHANGE, and "per owner" is not a weaker rule: a caller still clashes with every row the
 * caller owns, in the folder the caller is writing into.
 *
 * THE SECOND SENTENCE, and why it is a sentence rather than a change to the rule. A marked-deleted row's title counts
 * (your answer 3), and such a row is not drawn in the notes panel unless the Show-deleted tick is on - so a refusal on
 * that ground is a refusal about something the screen is hiding. The honest answer to an invisible reason is to name it
 * out loud, which is what the second line below does, in the same voice this application already uses for a refusal the
 * user must act on ("restore that folder first, or choose another one" on the marked move destination).
 */
public final class TitleGuard {

    private TitleGuard() {
        // Nothing to build here: this is one rule, written once, not an object.
    }

    /**
     * The judgement, applied to whatever the caller's read found. One clashing row is the only shape this application
     * can produce today - the rule is new and the database was measured against it before the code was written (14 note
     * rows, 7 folders, and no folder holds two rows with the same exact-case title), so the active flag is read from
     * the first row of a list that can only ever hold one - and if a future data change made two possible, the first
     * is what the sentence names and the refusal is still correct.
     *
     * @param clashingRows the rows in this folder already carrying this exact title, this write's own row EXCLUDED by
     *                     the caller's read; empty means the write may go through
     * @param subject      "note" - the thing being written
     * @param action       "create" or "rename" - the write being refused
     * @param title        the title the body carried, quoted in the sentence as it came, because a rename is refused
     *                     for the text the caller typed and not for a normalised version of it
     * @param folderId     the folder the row would be written into, named in the sentence because "the same folder" is
     *                     the whole rule and a user is entitled to know which folder was judged
     * @throws DuplicateNoteTitleException when a row already holds this title in this folder
     */
    public static void refuseIfClashing(List<Note> clashingRows, String subject, String action, String title,
            UUID folderId) {
        if (clashingRows == null || clashingRows.isEmpty()) {
            return;
        }
        throw refusal(clashingRows.get(0), subject, action, title, folderId);
    }

    /** The sentence, built in one place. */
    private static DuplicateNoteTitleException refusal(Note clashingRow, String subject, String action, String title,
            UUID folderId) {
        StringBuilder sentence = new StringBuilder("A ")
                .append(subject)
                .append(" titled \"").append(title).append("\" is already in this folder (folder ID ").append(folderId)
                .append(", capitalisation counts): the ").append(action).append(" was refused.");
        if (!Boolean.TRUE.equals(clashingRow.getActive())) {
            sentence.append(" The ").append(subject).append(" that already holds this title is marked deleted here: ")
                    .append("restore it, or rename it, before writing another one with that title.");
        }
        return new DuplicateNoteTitleException(sentence.toString());
    }
}
