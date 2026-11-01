package com.notenode.backend.exception;

/**
 * NEW 2026-10-31 (docs/P5-ITEM26-STOP-20261031-1755.md "WHAT REMAINS" item 1, your word "a" of 2026-10-31 and your
 * three answers to its prerequisites): a note write was refused because ANOTHER note in the SAME folder already carries
 * the SAME title. Until this ruling there was no title rule of any kind in this application - `findByTitle` /
 * `existsByTitle` answered nothing across `backend/src/main/java`, a duplicate-title `POST /notes` answered 200 and a
 * rename onto an existing title answered 200, both measured live on 2026-10-31 (the duplicate row
 * `p5r110 dup 20261031` / `cf40ce8f-2261-4a0e-a5b3-c40ee30e0c50` is still in the database as the proof of it).
 *
 * THE THREE ANSWERS THIS CLASS CARRIES, because a title rule is three rules and each one had to be chosen before any
 * code could be written:
 *
 *  (1) PER FOLDER, not global. Two notes titled the same in two different folders stay allowed - which is what the
 *      data already holds today (`test` under `child` 563c8cf1-… and `test` under `test2Ren` 23b05c7f-…, measured in
 *      the snapshot of 17:5x, and neither one is a violation of this rule). A title used in one folder does not block
 *      a note in another.
 *
 *  (2) CASE-SENSITIVE. `rootNote` and `RootNote` sit in the same folder (NoteNode Documentation, c0b38e2c-…) and stay
 *      two different titles. Nothing already in this database violates the new rule, and no lower-cased comparison and
 *      no index work is needed to make it hold.
 *
 *  (3) A ROW THE DELETE MARKED COUNTS. Its title is spoken for even though the row is invisible unless the Show-deleted
 *      tick is on. The downside - a refusal whose reason the user cannot see - is answered in the SENTENCE and not in
 *      the rule: {@code service/TitleGuard} says, out loud, that the row holding the title is marked deleted. The
 *      upside is why this half was chosen: a note marked deleted can be restored, and if its title had been free to
 *      take in the meantime, the Restore would be the write that created the duplicate this rule exists to prevent.
 *
 * WHAT THIS CLASS IS NOT, named so it is not mistaken for a bigger rule than it is:
 *  - Not a folder rule. `notenode.name` carries no uniqueness rule and nothing here adds one; the folder rename and
 *    the folder move are untouched by this ruling, and that asymmetry is recorded in the plan rather than fixed.
 *  - Not the identifier refusal. {@link NoteAlreadyExistsException} is about a body naming an ID the database has, and
 *    a title is not an identifier.
 *  - Not a whitespace rule. "exact" means exact: `X` and `X ` are two titles, as `X` and `x` are, because the lookup
 *    compares the title the body carried with the title the row carries and rewrites neither.
 *
 * ITS MAPPING LIVES IN web/ApiProblemAdvice, like every other error of this phase: this class carries no status, no
 * body and no framework type. 409 is your word of 2026-10-31, and the sentence the refusing site writes is what the
 * client sees verbatim, in `detail`, under the `Refused` card item 26's other half installed.
 */
public class DuplicateNoteTitleException extends RuntimeException {

    public DuplicateNoteTitleException(String message) {
        super(message);
    }
}
