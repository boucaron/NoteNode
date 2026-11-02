package com.notenode.backend.service;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.notenode.backend.exception.FolderMoveLoopException;
import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.MarkedFolderMoveRefusalException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.RootFolderMoveRefusalException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;

/**
 * ITEM 26 (docs/P5-PLAN.md section 2, opened on your word of 2026-10-30 "Start the folder move", ruled the same day by
 * your answers 1, 2, 3-b, 4, 5, 6 and 7): the folder half of a move, which is the address this application never had.
 * A NOTE has had one since P4 (`NoteController#moveNote`); a FOLDER had create, rename, delete and restore and no way
 * to be relocated, so putting one in the wrong place meant deleting it and everything under it and building it again.
 *
 * IT IS ITS OWN SERVICE AND ITS OWN CONTROLLER, the way row 8's version restore became its own pair on 2026-10-30
 * (`NoteVersionRestoreService` / `NoteVersionRestoreController`) rather than another method bolted onto a file already
 * in the 250-to-500 band. `NoteNodeService` stands at 349 lines and `NoteNodeController` at 267; your ruling of
 * 2026-10-30 in section 3 measures a file in that band and REDESIGNS one that reaches 500, so the new job arrives as a
 * new file instead of pushing two measured ones towards the line.
 *
 * THE WRITE, in the order it happens and with the order stated because the order is a choice:
 *  1. the caller's own name is required before anything is read (your word of 2026-10-30, item 28, "every write names
 *     its caller" - a move whose credentials name nobody is refused, it is not written with an empty name);
 *  2. the counter the request claims is required (your answer 7: "all of them" of 2026-10-30 reaches this address too);
 *  3. the folder being moved and the folder it is being moved into are both read, and either one being absent answers
 *     null, which the controller answers 404 naming BOTH identifiers - the twin of the note move's own sentence;
 *  4. the two marked refusals (your answers 5 and 6): a deleted folder does not move, and a deleted folder does not
 *     receive a move;
 *  5. the ROOT refusal (your word of 2026-10-30, the whole of it: a root cannot be moved, nothing more): a folder whose
 *     parent is nothing - a top-level folder, `parent_id IS NULL` - is not movable under another folder. Every root,
 *     not the last active one, and no second half to the ruling: this is the refusal, and the `Move` entry stays live
 *     over a picked root so the sentence below is what the user reads;
 *  6. the loop guard (your ruling 3, answer b): ONE native statement walks the parents above the target and answers
 *     whether the folder being moved is on that chain - which covers "into itself" too, because the walk starts ON the
 *     target (see `NoteNodeRepository#countMovedFolderOnTheParentsAbove` for the statement and the reasons);
 *  7. the counter comparison, AFTER the refusals above it. The order copies `deleteNodeById`, which puts the rule about
 *     the TREE before the rule about the COUNTER and says why: the older refusal is about the shape of the tree, and a
 *     caller whose number is out of date is refused a moment later. Neither order writes anything the application is
 *     not allowed to write;
 *  8. THE NOTHING-WRITTEN ANSWER, judged after that claim and before any statement runs: a move that names the folder
 *     this row ALREADY hangs under has nothing to do, and it answers
 *     {@link MoveOutcome#alreadyUnderParent(Object)} - no guarded statement, no counter moved, no stamp, no trigger,
 *     no history row (your word of 2026-10-30, answer (b) of the question this piece left open; the same order the two
 *     restore twins keep, where a stale claim is refused rather than answered 204);
 *  9. the guarded UPDATE - new parent, who, when and the counter up by one, in one statement whose WHERE carries the
 *     number the caller named;
 * 10. the row read back after that write, the same rule `restoreNodeById` states: a guarded statement that reported one
 *     row written and a read back that answers nothing is a storage failure, not a 404 about a folder the database has.
 *
 * WHAT THIS LIST PREDATES, added forward by P5.1 row 5 commit 5 (2026-11-01) rather than renumbering the ten steps
 * above, which were true of the tree they were written on: a step now sits BETWEEN 3 and 4. The folder this method
 * moves is judged against its OWNERS before its marked state, before the root refusal, before the loop walk and before
 * the counter - `OwnershipGuard.requiredFolder(moved, callerLogin, "move")` - because 3.7 Q1 rules a folder WRITABLE
 * only by its owner and Q2 rules the refusal 403, and the order is the decision {@code service/OwnershipGuard} states:
 * a caller who does not own the folder is refused and learns nothing about whether it is marked, a root, or how its
 * counter reads. THE TARGET FOLDER OF STEP 3 AND 4 IS NOT GUARDED and never will be by this file: step 3's read of it,
 * step 4's marked check on it and step 8's "already hangs under" comparison against it are folder READS, and Q1(a)
 * rules a folder VISIBLE to every role holder - which is what lets `notenodeallowed` move its own folder under a folder
 * of `notenodedemo`'s and see it there, while `notenodedemo` sees nothing of it.
 *
 * **THE SENTENCE ABOVE IT IS NO LONGER THE RULE THIS FILE CARRIES, and it is named as a reversal rather than quietly
 * re-pointed** (2026-11-02, P5.1 row 5 commit 12, docs/P5.1-PLAN.md section 20 item 2 - the owner's word "Notes should
 * always have a folder", and then "Fix the data, and check the schema to enforce that, and also we need to update the
 * backend and the frontend to prevent it. So everything is aligned"). THE TARGET IS GUARDED NOW. What the paragraph
 * above describes is the ruling commit 5 shipped, and it is left where it was written because it is true of that
 * commit: Q1(a)'s visibility was never the objection - a folder is still visible to every role holder, and every folder
 * READ of this method still carries no owner judgement of its own. What closed is the write half: the owner closed Q1(a)
 * on their own tab ("it should not display at all the Tree Nodes from notenodedemo, fix that!"), commit 9 hid a foreign
 * tree from the account that owns nothing in it, and a folder moved into that hidden tree is a folder its own owner can
 * no longer reach - a subtree that answers no read of the tree and no read of the trash, which is the exact shape the
 * ruling is about. `OwnershipGuard.requiredFolder(target, callerLogin, "move")` is the refusal, its 403, and its own
 * sentence; the marked refusal of a target the delete has hidden is left exactly where it was, and it is still answered
 * after the two ownership questions, which is the order `OwnershipGuard` states.
 *
 * WHAT IS NOT WRITTEN HERE, and that is not an oversight: nothing under the moved folder is touched. Every note and
 * folder below it hangs off THIS row's identifier, and an identifier does not move, so the subtree travels with the
 * one row this statement updates. The history row this write leaves behind comes from the trigger chain the version-
 * restore piece accepted on your word (an UPDATE, so `after_note_update` answers one row) - this service never writes
 * `notenode_history` and never touches a trigger.
 *
 * THE CASE THE SEVEN ANSWERS OF 2026-10-30 DID NOT COVER, RULED (b) ON 2026-10-30. A move to the folder the row
 * ALREADY hangs under writes nothing and answers {@link MoveOutcome#alreadyUnderParent(Object)}, which
 * `NoteNodeMoveController` turns into 204 with no body. What the ruling refused is the alternative this file first
 * shipped: running the guarded statement anyway, which moves the counter, moves the who-and-when and leaves a history
 * row from the `after_notenode_update` trigger for a change that did not happen - a false entry in the one table whose
 * job is what happened to this folder, and a counter spent by a click that changed nothing, which then refuses
 * somebody else's real write with "changed by someone else". This is the same answer the application has given since
 * your word of 2026-10-27 for a restore of a row that is already active and for a saved version that is already the
 * text a row carries, and the claim on the counter is judged BEFORE it, the way those two twins judge it: a caller
 * looking at an old screen is refused, not told there is nothing to do.
 *
 * THE ROOT RULING, carried here because this service is the owner of the rule (your word of 2026-10-30, and the whole
 * of it is the sentence "you cannot move the root"): a folder with no parent - a ROOT, `parent_id IS NULL` - is not
 * moved, and there is nothing more to the ruling. Not "the last active root" (the shape the delete side of P5.14
 * carries, which protects only the tree's top and leaves a second root deletable): EVERY root, active or marked, is
 * unmovable. Not a menu half either - the `Move` entry stays live over a picked root, exactly as it stays live over a
 * folder this file's own marked and loop rules refuse, and the refusal the user reads is this one's sentence. It is
 * asked BEFORE the loop walk on purpose: the root fact is the row the service already holds, and a refusal that needs
 * no database statement should not ask for one. The delete side keeps its own, different rule (`deleteNodeById` refuses
 * only the LAST active root, so a mistaken top-level folder can still be deleted), and nothing here narrows or widens
 * that.
 *
 * WHAT NO PART OF THIS FILE CAN PROVE, said before any of it is read, the way row 8's service says the same thing: the
 * loop guard is a database statement, and this suite has no database test at all (no `@SpringBootTest`, no
 * `@DataJpaTest` - grep over `src/test` reads none). So the guard's PROOF is two readings and neither is a unit test:
 * the text of the statement, pinned beside the model it reads in `repository/NativeReadProjectionTest`, and a live call
 * against the running stack, which is yours to grant and which is the only reading that shows a loop actually refused.
 *
 * THAT PROOF WAS TAKEN ON 2026-10-31 AND IT CAUGHT THIS SERVICE'S GUARD WALKING THE WRONG WAY. The live call named a
 * folder's own current parent - the nothing-written case answer (b) exists to answer 204 - and got 409 with this file's
 * LOOP sentence; the case the sentence is for, naming a folder's own descendant, answered zero and would have been
 * written. What this service chose (step 6, the number before the counter claim and before the nothing-written answer)
 * is not what went wrong: it asks the question in the right place and obeys the answer faithfully. The statement it asks
 * was joining children where it claimed parents - see `repository/NoteNodeRepository` for the one-line fix, the four
 * count readings that show both directions, and the reason 17 mocked rows in `NoteNodeMoveServiceTest` could not see it
 * (they STUB this number, so they pin obedience and not correctness).
 */
@Service
public class NoteNodeMoveService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeMoveService.class);

    /**
     * How far up the parent chain the guard's walk is allowed to go. The cap is not a depth limit on the tree and is
     * not a rule about what the browser can show; it exists because a `WITH RECURSIVE` walk in PostgreSQL 16 has no
     * cycle detection of its own, so a cycle that some other path had ALREADY written would send this guard round the
     * same rows for ever. 1000 levels is deeper than any folder tree this application can render a page of 200 at a
     * time, so a real loop is found before the cap is reached and a cap that is reached is a tree this piece cannot
     * help.
     */
    static final int MAX_ANCESTOR_WALK_DEPTH = 1000;

    private static final String LOOP_SENTENCE = "A folder cannot be moved into itself or into one of its own folders:"
            + " that move would close a loop the tree cannot be read past.";

    private final NoteNodeRepository noteNodeRepository;

    public NoteNodeMoveService(NoteNodeRepository noteNodeRepository) {
        this.noteNodeRepository = noteNodeRepository;
    }

    /**
     * @param nodeId        the folder being moved
     * @param newParentId   the folder it is being moved into
     * @param claimedRevision the counter the caller read this folder row at, or null when the request named none
     * @param callerLogin   the name the caller's own credentials carry, or null when they carry none
     * @return {@link MoveOutcome#moved(Object)} for a folder this call moved into a new parent,
     *         {@link MoveOutcome#alreadyUnderParent(Object)} for a folder that already hung under the one that was
     *         named and was written nothing, or null when either identifier names no row (the controller's honest 404)
     * @throws MarkedFolderMoveRefusalException when the folder being moved is deleted, or the folder above it is
     *         deleted (your answers 5 and 6)
     * @throws FolderMoveLoopException when the move would place a folder inside itself or inside its own descendants
     * @throws com.notenode.backend.exception.RootFolderMoveRefusalException when the folder being moved is a root of
     *         the tree, a folder with no parent (your word of 2026-10-30: a root cannot be moved)
     * @throws com.notenode.backend.exception.MissingRevisionException when the request named no counter (400)
     * @throws com.notenode.backend.exception.StaleRevisionException when the counter it named is not the one the row
     *         carries (409)
     * @throws ForeignRowException when the folder being moved EXISTS and is not the caller's folder (403) - asked
     *         before the marked refusals, before the root refusal and before the counter, so a stranger is never told
     *         the state of a folder it may not write. Since row 5 commit 12 it is thrown for the SAME fact on the other
     *         half too: a target folder that exists and is not the caller's folder is refused with this sentence, before
     *         the marked refusal that used to be the only thing this method ever said about a target
     * @throws StorageFailureException when the guarded write or the read back after it failed
     */
    @Transactional
    public MoveOutcome<NoteNode> moveFolder(UUID nodeId, UUID newParentId, Long claimedRevision, String callerLogin) {
        CallerLogin.requireName(callerLogin, "folder", "move");

        long expected = RevisionGuard.required(claimedRevision, "folder", "move");

        try {
            Optional<NoteNode> found = noteNodeRepository.findById(nodeId);
            if (found.isEmpty()) {
                LOGGER.warn("Folder with ID {} not found. Move aborted.", nodeId);
                return null;
            }

            Optional<NoteNode> targetFound = noteNodeRepository.findById(newParentId);
            if (targetFound.isEmpty()) {
                LOGGER.warn("Target folder {} not found. Move of folder {} aborted.", newParentId, nodeId);
                return null;
            }

            NoteNode moved = found.get();
            NoteNode target = targetFound.get();

            // THE MOVED FOLDER IS A WRITE TARGET, so it is judged against its owner before every fact this method could
            // answer about it - marked, root, loop, counter (2026-11-01, P5.1 row 5 commit 5, docs/P5.1-PLAN.md section
            // 3.7 Q1 and Q2, and the order {@code service/OwnershipGuard} states). THE TARGET IS GUARDED TOO as of row 5
            // commit 12 (2026-11-02, docs/P5.1-PLAN.md section 20 item 2, the owner's word "Notes should always have a
            // folder"). The comment this line used to carry - "THE TARGET IS NOT GUARDED and that is the ruling, not an
            // omission", Q1(a)'s consequence spelled out as `notenodeallowed` filing its own note and its own folder
            // under a folder of `notenodedemo`'s - stands as the ruling commit 5 shipped, it is quoted there so it can
            // still be read as what was decided then, and it is REVERSED here. A folder moved into a tree its own owner
            // cannot see has a parent in the column and no folder in the tree, and since commit 9 hid that tree the
            // account that owns the moved row is the one that loses sight of it - which is the state the data half and
            // the schema half the owner applied (`setup/sql/p5_28_perOwnerRoot.SQL`) exist to make impossible.
            //
            // THE ORDER, kept: the two ownership questions run before the two marked ones, so nobody is told the state
            // of a folder they do not own - neither of the target's facts (marked, root, how its counter reads) is said
            // to a caller who is refused for it.
            OwnershipGuard.requiredFolder(moved, callerLogin, "move");
            OwnershipGuard.requiredFolder(target, callerLogin, "move");

            if (!Boolean.TRUE.equals(moved.getActive())) {
                LOGGER.warn("Move refused: folder {} is marked inactive.", nodeId);
                throw new MarkedFolderMoveRefusalException("This folder is deleted and cannot be moved: bring it back"
                        + " first (folder ID " + nodeId + ").");
            }

            if (!Boolean.TRUE.equals(target.getActive())) {
                LOGGER.warn("Move refused: target folder {} is marked inactive.", newParentId);
                throw new MarkedFolderMoveRefusalException("This folder cannot be moved into a deleted folder (folder"
                        + " ID " + newParentId + "): restore that folder first, or choose another one.");
            }

            // Your word of 2026-10-30, the whole ruling: a root is not moved. Asked here, after the two marked refusals
            // and before the loop walk, because a root's parent is on the row this service already holds and a refusal
            // that needs no statement runs no statement.
            if (moved.getParentId() == null) {
                LOGGER.warn("Move refused: folder {} is a root of the tree and roots are not moved.", nodeId);
                throw new RootFolderMoveRefusalException("This folder is a root of the tree and cannot be moved:"
                        + " a root stays at the top level (folder ID " + nodeId + ").");
            }

            // The walk starts ON the target, so a move into itself answers one here and needs no rule of its own.
            if (noteNodeRepository.countMovedFolderOnTheParentsAbove(newParentId, nodeId, MAX_ANCESTOR_WALK_DEPTH) > 0) {
                LOGGER.warn("Move refused: folder {} is on the chain of parents above target {}.", nodeId, newParentId);
                throw new FolderMoveLoopException(LOOP_SENTENCE);
            }

            RevisionGuard.matches(expected, moved.getRevision(), "folder", "move");

            // AFTER the claim, before any statement: the folder this row already hangs under is not a write, and the
            // honest answer for a write with nothing to write is the one this application has given since 2026-10-27.
            // Nothing is saved, so the counter the row carries is the counter it keeps, nobody's stamp moves, the
            // trigger answers nothing and no history row is written.
            if (target.getId().equals(moved.getParentId())) {
                LOGGER.debug("Folder {} already hangs under {}: nothing written.", nodeId, newParentId);
                return MoveOutcome.alreadyUnderParent(moved);
            }

            int written = noteNodeRepository.moveFolderToParent(nodeId, newParentId, callerLogin,
                    OffsetDateTime.now(), expected, expected + 1, callerLogin);
            if (written == 0) {
                throw RevisionGuard.wroteNothing("folder", "move");
            }

            NoteNode movedRow = noteNodeRepository.findById(nodeId).orElse(null);
            if (movedRow == null) {
                LOGGER.error("Folder {} was written by the move guard and could not be read back.", nodeId);
                throw new StorageFailureException("Node with ID " + nodeId + " was written and could not be read back.",
                        new IllegalStateException("the guarded move write on folder " + nodeId
                                + " reported one row written and the read back of that same id answered nothing"));
            }

            LOGGER.debug("Folder {} moved under {}, its counter moved {} -> {}.", nodeId, newParentId, expected,
                    expected + 1);
            return MoveOutcome.moved(movedRow);
        } catch (MissingRevisionException | StaleRevisionException | MarkedFolderMoveRefusalException
                | RootFolderMoveRefusalException | FolderMoveLoopException | StorageFailureException
                | ForeignRowException e) {
            // A refusal is the answer, not an error, and must not fall into the catch underneath and be re-described as
            // a storage failure. The same rule the delete's last-root refusal carries.
            throw e;
        } catch (Exception e) {
            LOGGER.error("An error occurred while moving folder {}: {}", nodeId, e.getMessage());
            throw new StorageFailureException("An error occurred while moving folder " + nodeId + ": " + e.getMessage(),
                    e);
        }
    }
}
