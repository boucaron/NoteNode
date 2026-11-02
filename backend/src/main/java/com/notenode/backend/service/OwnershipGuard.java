package com.notenode.backend.service;

import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.model.Note;
import com.notenode.backend.model.NoteNode;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * P5.1 row 5 commit 5 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q2, Q3 and Q7) - THE ONE PLACE THAT SAYS WHAT A ROW
 * THAT IS NOT YOURS MEANS, for the half of this application's reach that no SQL statement can filter.
 *
 * WHY IT EXISTS AT ALL. 3.5 measured 54 in-scope call sites into the two row tables and split them in two: 27 into a
 * declared statement (every one of which carries the owner predicate since commits 3 and 4) and 27 into a
 * {@code JpaRepository}-inherited method that carries no WHERE a filter could sit in - {@code findById},
 * {@code existsById}, {@code save}. A predicate in a query cannot guard a read that is not a query. So the same ruling
 * lives in two shapes, and Q3 chose both: the predicate in the 24 declared things, AND one guard per table for the
 * inherited reads. That is why this file is small: it is not a second ownership system, it is the half the SQL cannot
 * reach.
 *
 * WHAT IT JUDGES, and it is one judgement: the row the service ALREADY LOADED, against the login the credentials carried.
 * It is called after the load and, on every write path, BEFORE {@link RevisionGuard#matches} - deliberately, and the
 * order is a decision worth reading twice: a caller who does not own a row must not be told whether the counter they
 * named matches it. Ownership first means a foreign caller is refused 403 and learns nothing about the row's state;
 * counter first would answer 409 to the same stranger and hand them a probe.
 *
 * THE PAIR OF REFUSALS, and the second one is a default and not a ruling:
 *  (1) the row names an owner and it is not the caller -> "This note belongs to another account: the rename was
 *      refused." The stored owner is never named in the sentence, so a refusal cannot read somebody's login out of a row.
 *  (2) the row names NO owner at all -> refused too. Measured today this case answers nothing: {@code p5_23} backfilled
 *      every row and {@code C:/msys64/tmp/p6_r30_out.txt} re-reads 0 NULL owners in {@code note} and 0 in {@code notenode}
 *      while the running stack (pid 27336, older than this code) is the only thing still writing them. Refusing is the
 *      fail-closed default: allowing the write would let a row stay ownerless through another edit and would answer the
 *      interim gap before {@code p5_24} closes it. **Whether an ownerless row should instead be claimable by the first
 *      caller to write it is a ruling, and it is named in docs/P5.1-PLAN.md as one rather than settled here.**
 *      **IT IS SETTLED, and the sentence above is left as it was written** (2026-11-01 ~22:1x, the owner's word "Fix the
 *      backend it should be refused", docs/P5.1-PLAN.md section 10 ruling 3): an ownerless row is REFUSED. What was a
 *      fail-closed default is the ruling, and {@code p5_24} - {@code owner_id SET NOT NULL}, the owner's hand - is the
 *      half that makes a row unable to answer no owner at all.
 *
 * WHERE IT IS NOT CALLED, named so the shape of the rule is readable: the FOLDER READS (3.7 Q1 - a folder is visible to
 * every role holder), which are the parent checks of a note move, the parent check of a note restore and the target
 * check of a folder move; the create paths, which have no stored row to own; the {@code existsById} of
 * {@code NoteService.noteExists}, which answers the attachment list's "no such note" and whose tables are out of row 5 by
 * Q8; and {@code NoteHistoryRepository}'s read of a saved version, which Q4 lets inherit its subject's owner - the note
 * guard above it is what refuses before any history is reached.
 *
 * **ONE HALF OF THAT LIST IS NOW WRONG ON THIS TREE, and it is named rather than quietly repaired** (2026-11-01 ~22:1x,
 * docs/P5.1-PLAN.md section 10, ruling 1 - the owner's word "Refuse"): a FOLDER CREATE that names an identifier the
 * database already has DOES have a stored row to own, and it is guarded now - {@code NoteNodeService#insertNoteNode}
 * calls {@link #requiredFolder} with the action "create". The sentence above is left as it was written, because it is
 * true of the commit that wrote it; the create half it names is the half the ruling closed.
 *
 * **THE OTHER HALF OF THAT LINE IS NOW WRONG TOO, and it is named here because the commit that made it wrong is this
 * file's own neighbour** (2026-11-02, P5.1 row 5 row 6, docs/P5.1-PLAN.md section 21 item 3): {@code NoteService.createNote}
 * now reads the row its body's identifier names - {@code findById}, where it used to ask {@code existsById} - so a NOTE
 * create that names an identifier the database already has has a stored row in hand exactly like the folder create above.
 * It is still NOT guarded, and that is not an oversight: the refusal a note create gives such a body is the refusal of the
 * identifier it stole ({@link com.notenode.backend.exception.NoteAlreadyExistsException}, your word "ii" of 2026-10-25), it
 * is given before any ownership question is reached, and its sentence names the identifier and nothing the stored row
 * holds. Row 6 adds no guard call site - the count this phase carries stays 16 - and {@code NoteServiceTest} pins both
 * refusals with {@code verify(notes, never()).existsById(any())} so the read that answers them cannot drift back.
 *
 * ONE FILE, TWO TABLES, on the reading 3.7's count ("1 new guard table-helper") and Q3's wording ("one guard helper per
 * table") agree on: one file, one rule, one method per table because {@code Note} and {@code NoteNode} are different
 * types with no shared supertype in this schema. The SUBJECT is what the overload names and the ACTION is what the caller
 * supplies, exactly as {@link RevisionGuard} spells its two refusals.
 */
public final class OwnershipGuard {

    private static final Logger LOGGER = LoggerFactory.getLogger(OwnershipGuard.class);

    private OwnershipGuard() {
        // Nothing to build: this is one rule, written once, not an object.
    }

    /**
     * The note the caller is allowed to reach, or the refusal.
     *
     * @param row    the note the service loaded, never null here - a row the database does not have keeps the 404 (or
     *               the empty answer) its own site already writes
     * @param caller the login {@link CallerLogin} read out of the credentials
     * @param action "save", "rename", "move", "delete", "restore" or "version restore" - the write being refused
     * @return the row, when the caller owns it
     * @throws ForeignRowException when the row exists and is not the caller's (403)
     */
    public static Note requiredNote(Note row, String caller, String action) {
        if (!owns(row == null ? null : row.getOwnerId(), caller, "note", action)) {
            throw new ForeignRowException(refusal("note", action));
        }
        return row;
    }

    /**
     * The folder the caller is allowed to write, or the refusal. Read the folder half of Q1 as the sentence this method
     * exists to enforce: a folder is VISIBLE to every role holder and WRITABLE only by its owner.
     *
     * @param folder the folder the service loaded for a write
     * @param caller the login {@link CallerLogin} read out of the credentials
     * @param action "rename", "delete", "restore", "move" or "create" - the write being refused
     *               ("create" since the ruling on the fifth write, docs/P5.1-PLAN.md section 10)
     * @return the folder, when the caller owns it
     * @throws ForeignRowException when the folder exists and is not the caller's (403)
     */
    public static NoteNode requiredFolder(NoteNode folder, String caller, String action) {
        if (!owns(folder == null ? null : folder.getOwnerId(), caller, "folder", action)) {
            throw new ForeignRowException(refusal("folder", action));
        }
        return folder;
    }

    /** THE ONE JUDGEMENT, spelled once for both tables. */
    private static boolean owns(String storedOwner, String caller, String subject, String action) {
        if (storedOwner == null || storedOwner.isBlank()) {
            LOGGER.warn("Refusing a {} {}: the row carries no owner, and this phase refuses rather than claims an"
                    + " ownerless row (ruled 2026-11-01 by the owner, docs/P5.1-PLAN.md section 10).", subject, action);
            return false;
        }
        if (caller == null || !storedOwner.equals(caller)) {
            LOGGER.warn("Refusing a {} {}: the row is owned by another account and the caller is {}.", subject, action,
                    caller);
            return false;
        }
        return true;
    }

    /** THE SENTENCE, built once - and it names the caller's action, never the stored owner. */
    private static String refusal(String subject, String action) {
        return "This " + subject + " belongs to another account: the " + action + " was refused.";
    }
}
