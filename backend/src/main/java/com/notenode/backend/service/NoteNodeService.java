package com.notenode.backend.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;


import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


import com.notenode.backend.exception.ForeignRowException;
import com.notenode.backend.exception.MissingRevisionException;
import com.notenode.backend.exception.ParentFolderMissingException;
import com.notenode.backend.exception.RootNodeUndeletableException;
import com.notenode.backend.exception.StaleRevisionException;
import com.notenode.backend.exception.StorageFailureException;
import com.notenode.backend.exception.UnknownIdentifierException;
import com.notenode.backend.model.NoteNode;
import com.notenode.backend.repository.NoteNodeRepository;

@Service
public class NoteNodeService {


    private static final Logger LOGGER = LoggerFactory.getLogger(NoteNodeService.class);


    
    private final NoteNodeRepository noteNodeRepository;

    public NoteNodeService(NoteNodeRepository noteNodeRepository) {
        this.noteNodeRepository = noteNodeRepository;
    }

    
    public NoteNode insertNoteNode(NoteNode noteNode, String callerLogin) {
        // P5.4 follow-up (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answer "C" - both tables - and your
        // answer 4 - every write case): the folder create names its caller too, refused 401 when the credentials name
        // no user, before anything about the body is judged.
        CallerLogin.requireName(callerLogin, "folder", "create");

        // The same rule the note write carries, spelled once per side. A body naming no identifier is an insert and the
        // write path supplies the identifier. A body naming an identifier this database already has is an update of that
        // row. A body naming an identifier the database does not have is neither, and asking first is what turns the
        // framework's own stale-state failure - which nothing here maps, so it used to answer 500 - into a refusal that
        // says what it means, before anything is written.
        // WHO THE FOLDER BELONGS TO (2026-11-01, P5.1, docs/P5.1-PLAN.md section 3.7 Q1 and Q7). A body naming no
        // identifier is a row this write makes, and the caller owns it. A body naming an identifier this database
        // ALREADY has is not a create at all: it is the folder half of the old `saveNote` shape, kept on this side
        // while `NoteService.createNote` refuses the same case (your word "ii"), so the write lands on a row somebody
        // already owns. ONE read now answers both halves - whether that row exists, and who owns it - where the
        // guard used to ask `existsById` and then write blind, and the write carries the stored owner forward instead
        // of moving a folder to whoever happened to post at it.
        //
        // **WHETHER THIS PATH SHOULD REFUSE A FOREIGN FOLDER OUTRIGHT IS A RULING AND NOT THIS COMMIT'S CHOICE.**
        // Section 3.7 Q6 names the four guarded folder writes that carry `owner_id` in their WHERE; this address is a
        // fifth write, it is not one of them, and it is recorded in docs/P5.1-PLAN.md as the open half of row 5 rather
        // than answered here by an implementation.
        //
        // **THE RULING IS GIVEN, AND THE HALF ABOVE IS LEFT EXACTLY AS IT WAS WRITTEN** (2026-11-01 ~22:1x, the owner's
        // word "1. Refuse", docs/P5.1-PLAN.md section 10). This fifth write REFUSES. The paragraph above is true of the
        // commit that wrote it - it refused to choose - and it is not rewritten here; what follows is the choice, made
        // when it was made and named where it lands.
        String ownerOfTheRowWritten;
        if (noteNode.getId() == null) {
            // A body naming no identifier is an insert. There is no stored row, so there is no owner to ask about, and
            // the row this write makes belongs to the caller who made it. Untouched by the ruling.
            ownerOfTheRowWritten = callerLogin;
        } else {
            NoteNode stored = noteNodeRepository.findById(noteNode.getId())
                    .orElseThrow(() -> {
                        LOGGER.warn("Refusing to create a folder: the body names identifier {} and no folder with that "
                                + "identifier exists.", noteNode.getId());
                        return new UnknownIdentifierException(
                                "A create must not name an identifier the database does not have: no folder with ID "
                                        + noteNode.getId() + ".");
                    });
            // THE REFUSAL (docs/P5.1-PLAN.md section 10, ruling 1). A body naming an identifier this database HAS is
            // the folder half of the old `saveNote` shape, and the row it names is owned by somebody. `OwnershipGuard`
            // is the same rule the ten write paths lean on, asked here with the action this caller attempted: a folder
            // of another account is refused 403 and NOTHING is written - no stamp, no counter reset, no save. A row
            // that names no owner is refused by the same call, which is ruling 3 (the owner's word of the same stop,
            // "Fix the backend it should be refused") - what was pinned as a fail-closed DEFAULT is now the ruling.
            //
            // THE ORDER, which is the same order every other guarded write of this application keeps: the credentials
            // are named first (`CallerLogin.requireName`, 401, above), then "no such row" keeps its own answer
            // (`UnknownIdentifierException`, 400 - item 26's ruling, and a row that does not exist has no owner to
            // ask about), then ownership, then the write. A caller who is refused is never told anything about the row
            // they named beyond the fact that it is not theirs.
            OwnershipGuard.requiredFolder(stored, callerLogin, "create");
            // THE OWNER IS CARRIED FORWARD, and the ruling is what makes that sentence provable rather than a promise:
            // the guard above passes only when the stored owner is a name and is the caller's own name, so the value
            // this line hands on is the owner the row already had. No write of this application MOVES an owner.
            ownerOfTheRowWritten = stored.getOwnerId();
        }

        // THE PARENT FOLDER THE BODY NAMES IS JUDGED BEFORE THIS WRITE FILES A FOLDER UNDER IT (2026-11-02, P5.1 row 5
        // commit 12, docs/P5.1-PLAN.md section 20 item 2 - the owner's word "Notes should always have a folder", and the
        // ruling that goes with it: "Fix the data, and check the schema to enforce that, and also we need to update the
        // backend and the frontend to prevent it. So everything is aligned"). A folder row this application makes either
        // names a parent or names nothing at all, and only one of those two is a hole: a parent belonging to another
        // account files a WHOLE SUBTREE where its own owner cannot see it, which is the folder twin of the note shape
        // commit 11 closed and of the read half commit 9 closed.
        //
        // THE HALF THAT IS NOT JUDGED, named instead of left to be inferred: a body naming NO parent is making a ROOT,
        // and making a root is the shape this ruling depends on rather than one it closes. `notenodeallowed`'s own `yesy`
        // is a root the owner's own tab made from the browser at 02/11/2026 00:41:34 with `parent_id` NULL
        // (`C:/msys64/tmp/p6_r133_out.txt`), and an account with no folder has to be able to make one or the refusal
        // "you own no root to file this note under" is a door with no way through it.
        //
        // AND THE OTHER HALF, refused for the same reason commit 11 refused it. A parent identifier the database does not
        // HAVE keeps the answer this address already has: the save reaches the foreign key `notenode_parent_id_fkey` -
        // composite and RESTRICT since the owner applied `setup/sql/p5_28_perOwnerRoot.SQL`, which the reading
        // `C:/msys64/tmp/p6_r168_out.txt` carries as `FOREIGN KEY (parent_id, owner_id) REFERENCES notenode(id, owner_id)
        // ON DELETE RESTRICT` -
        // and `web/ApiProblemAdvice` answers that 400 with its own folder-shaped sentence. Reaching for it from here
        // would replace a sentence this application already writes with one that says less.
        requireUsableParentFolder(noteNode.getParentId(), callerLogin, "create");

        // P5.7 (2026-10-30, your answer "start at zero"): a new folder's first counter is 0, whatever the body named -
        // the folder twin of `NoteService.createNote`, same ruling, same reason: a create has no earlier state of the
        // row to be out of date against, so a claim on a create is answered (0) rather than judged.
        noteNode.setRevision(0L);
        // WHO WROTE THIS ROW, on the row itself, the folder twin of `NoteService.createNote`'s two stamps.
        noteNode.setLastChangedBy(callerLogin);
        noteNode.setLastChangedAt(OffsetDateTime.now());
        noteNode.setOwnerId(ownerOfTheRowWritten);

        return noteNodeRepository.save(noteNode);
    }

    /**
     * THE PARENT A FOLDER WRITE IS ABOUT TO FILE A FOLDER UNDER, JUDGED BEFORE THE WRITE (NEW at P5.1 row 5 commit 12,
     * 2026-11-02, docs/P5.1-PLAN.md section 20 item 2). The folder twin of `NoteService#requireUsableParentFolder`, same
     * order, same two refusals, one deliberate non-refusal, and it exists because "notes should always have a folder" is
     * not a rule about notes alone: a folder filed where its owner cannot stand brings its whole subtree - notes and
     * folders both - out of that account's reach, and no read of the tree and no read of the trash offers any of it.
     *
     * WHAT IT REFUSES, in the order every write of this application already keeps. OWNERSHIP FIRST, through
     * {@link OwnershipGuard#requiredFolder}, so a caller who does not own the parent is refused 403 and is never told
     * whether that parent is deleted, hidden or standing; then a parent the delete has MARKED, in the type and the shape
     * of sentence the folder restore already uses for the same fact - {@link ParentFolderMissingException}, answered 409
     * by `NoteNodeController`.
     *
     * WHAT IT DOES NOT REFUSE, twice named because both halves are decisions: NO parent (a root is being made, and that
     * is the shape the ruling needs), and a parent the database does not have (the 400 that foreign key and
     * `web/ApiProblemAdvice` already answer, unchanged).
     *
     * WHERE IT IS NOT CALLED, and why: `restoreNodeById` judges its own parent already, with its own sentence, and this
     * file's restore half is not touched by this ruling; `NoteNodeMoveService#moveFolder` judges the folder being moved
     * here and its TARGET at the address that does the moving - the same rule, asked where the write is.
     *
     * WHY `action` NAMES THE GUARD AND NOT THE SENTENCE: `OwnershipGuard` builds its own refusal from the action, and
     * that is where the caller's verb belongs. This sentence is about the folder above the write and it is the one the
     * restore half of this class has always used for the same fact, so it is spelled rather than assembled - assembled
     * English turns "create" into "cannot be create" and reads as a bug even where the meaning was right, which is what
     * the first run of this commit's own new row measured.
     */
    private void requireUsableParentFolder(UUID parentId, String callerLogin, String action) {
        if (parentId == null) {
            // A root is being made. Nothing above it to judge, and making one is the ruling, not a hole in it.
            return;
        }
        Optional<NoteNode> parent = noteNodeRepository.findById(parentId);
        if (parent.isEmpty()) {
            // Left to the answer it already has: the foreign key and `web/ApiProblemAdvice`, 400, one error shape.
            LOGGER.debug("Folder create names parent {}: no folder carries that identifier. Left to the answer this "
                    + "address already writes for it.", parentId);
            return;
        }
        OwnershipGuard.requiredFolder(parent.get(), callerLogin, action);
        if (!Boolean.TRUE.equals(parent.get().getActive())) {
            LOGGER.warn("Refusing a folder {} write under folder {}: the folder it would hang under is marked inactive.",
                    action, parentId);
            throw new ParentFolderMissingException("This folder cannot be created: the folder it would hang under is"
                    + " deleted or missing (folder ID " + parentId + ").");
        }
    }

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): a PAGE of the reachable folders, newest first, with the total
     * beside them. The page is what the repository's walk produces - this class adds no filter and no ordering, as before.
     *
     * THE ONE CONSUMER THAT ASKS FOR EVERY PAGE, named here because it is the reason this address is paged in the shape
     * it is: the sidebar tree builds a parent-and-child structure, and it can only do that from every reachable folder at
     * once. The browser therefore walks this address page by page until a page tells it there is no next one. That is a
     * property of the tree, not of this read: the read still answers one page at a time, and a caller that wants the whole
     * tree asks for it in pages of the cap.
     */
    public Page<NoteNode> getAllActiveNodesSortedByCreateDate(Pageable pageable, String callerLogin) {
        // P5.1 row 5 commit 9 (2026-11-02, the owner's word "it should not display at all the Tree Nodes from
        // notenodedemo, fix that!"): the caller's login travels to the walk, which owns the filter. No filter and no
        // ordering is added here either - the sentence above this method, written for P5.10, is still true of this
        // class: it adds nothing. What moved is that the name now reaches the statement that judges it, the way it
        // reaches every note list read since 1950e0f. A caller the credentials never named travels as null, and
        // `owner_id = NULL` matches no row: an empty page, not another account's tree.
        return noteNodeRepository.findAllActiveNodesSortedByCreateDate(pageable, callerLogin);
    }

    /**
     * NEW 2026-10-26, THE TRASH LIST OF FOLDERS (docs/P5-PLAN.md item 21, ruling (c)1): the folders the marking delete
     * took out of the tree, newest first. One repository read, no filter added here.
     *
     * WHY IT NEEDS NO SUBTREE WORK: marking a folder inactive is what takes everything under it out of the sidebar -
     * the recursive walk reaches a child only through an active parent - while the rows underneath keep their own flags
     * and stay where they are. So this list names the marked folders only, and it does not try to list what each one
     * hides.
     */
    public Page<NoteNode> getInactiveNodesSortedByCreateDate(Pageable pageable, String callerLogin) {
        // P5.1 row 5 commit 9 (2026-11-02): the same word, the same clause, on the trash twin. `CallerLogin` reads the
        // name in the controller; this class hands it down and adds nothing.
        return noteNodeRepository.findInactiveNodesSortedByCreateDate(pageable, callerLogin);
    }


    /**
     * Renames the title of a note.
     *
     * @param nodeId   the ID of the node to rename
     * @param newTitle the new title for the node
     * @param claimedRevision the counter the caller read this folder row at, or null when the request named none (P5.7)
     * @return the updated NoteNode object if successful, or null if the note was not found or an error occurred
     */
    @Transactional
    public NoteNode renameNodeTitle(UUID nodeId, String newTitle, Long claimedRevision, String callerLogin) {
        // Named BEFORE the try for the same reason the counter is named there: this method answers everything it
        // catches with `null`, and "your credentials name no user" is a refusal with its own sentence.
        CallerLogin.requireName(callerLogin, "folder", "rename");

        // P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your answer "Both" and "all of them"): the folder half of
        // the pair. A folder rename from a window holding an old view of the row is refused 409 instead of winning, and
        // a request naming no counter is refused 400 - both named BEFORE the try below, because this method answers
        // everything it catches with `null` and a refusal must not be dressed as "not found or could not be updated".
        long expected = RevisionGuard.required(claimedRevision, "folder", "rename");
        try {
            // Fetch the existing note
            Optional<NoteNode> existingNode = noteNodeRepository.findById(nodeId);
            if (existingNode.isEmpty()) {
                LOGGER.warn("Node with ID {} not found. Cannot rename title.", nodeId);
                return null;
            }

            // Q1(a)'s folder half, in its short form: a folder is VISIBLE to every role holder and WRITABLE only by its
            // owner (2026-11-01, P5.1 row 5 commit 5, docs/P5.1-PLAN.md section 3.7 Q1, Q2, Q3). The read of the tree
            // carries no owner predicate - commit 4 names why - and this write carries it twice: here on the row this
            // method loaded, and in the `AND n.ownerId = :caller` of the statement below.
            OwnershipGuard.requiredFolder(existingNode.get(), callerLogin, "rename");

            RevisionGuard.matches(expected, existingNode.get().getRevision(), "folder", "rename");

            // Update the note title
            int updatedRows = noteNodeRepository.renameNodeTitle(nodeId, newTitle, callerLogin, OffsetDateTime.now(),
                    expected, expected + 1, callerLogin);
            if (updatedRows > 0) {
                LOGGER.debug("Successfully renamed note title for ID {}: {}", nodeId, newTitle);
                // Re-read, not the copy this transaction loaded before its own bulk statement: `clearAutomatically` on
                // the query is what makes that copy stale, and the 200 body now carries the name the rename wrote.
                return noteNodeRepository.findById(nodeId).orElse(null); // Return the updated Node
            } else {
                // Zero rows on a row loaded a moment ago with its counter matching: the row moved between the read and
                // the statement. Not "no rows affected" dressed up as a 404.
                throw RevisionGuard.wroteNothing("folder", "rename");
            }
        } catch (MissingRevisionException | StaleRevisionException | ForeignRowException e) {
            // Refusals of this piece, re-raised as themselves rather than swallowed into the `null` below.
            throw e;
        } catch (Exception e) {
            LOGGER.error("An error occurred while renaming the node title for ID {}: {}", nodeId, e.getMessage());
            return null;
        }
    }


     /**
     * Deletes a node by its ID - and since 2026-10-25 "delete" means MARK, not REMOVE.
     *
     * THE RULING THIS CARRIES (the owner's, 2026-10-25): deleting marks the folder inactive. The row keeps its
     * identifier, its name and its parent, and only the active flag changes. That matters twice. First, the cascades
     * stop firing: note.parent_notenode_id and notenode.parent_id both carry ON DELETE CASCADE, a cascade travels
     * only on a real delete, so marking a folder no longer destroys its notes and its whole subtree. Second, the
     * hidden subtree is not lost, only hidden: the folder walk and the note list keep active rows only, so everything
     * under a marked folder drops out of the browser together and comes back together when the folder is marked
     * active again - which is why a folder restore has no subtree work to do.
     *
     * ONE HONEST CONSEQUENCE, stated rather than discovered later: the history row this write leaves behind says
     * UPDATE, not DELETE, because the six history triggers follow what happens to the row and what happens now is an
     * update of the flag. Nothing is lost from the record, but the history no longer carries a word that says "this
     * one was deleted".
     *
     * P5.14 (THE PROTECTED ROOT, logs/p5_f112_answer_d30_ruling.txt): a root - a node whose parent is NULL and whose
     * active is TRUE - cannot be deleted while it is the LAST active root left. That is the whole point of the ruling:
     * every note hangs somewhere under a root, so a dataset with no root is a dataset whose notes cannot be listed at
     * all, and a hard delete here is not gentle - note.parent_notenode_id carries ON DELETE CASCADE
     * (setup/sql/createSchema.SQL:524) and notenode.parent_id cascades too (:542), so deleting a node used to take its
     * notes and its whole subtree with it whatever the active flag said. Changing those cascades was P5.3's decision
     * (trash + restore), and P5.3's ruling is what this commit now carries: nothing here hard-deletes any more, so
     * the cascades have nothing to travel on. What this rung does AND KEEPS from P5.14 is making the top of the tree
     * undeletable: the guard below still counts ACTIVE roots, and a marked root is not an active root, so the rule
     * reads exactly as it did.
     *
     * The rule protects the LAST root, not every root: if a second active root exists, this one is deletable, so a
     * mistaken top-level node is not permanently stuck. Non-root nodes are untouched by this commit.
     *
     * @param nodeId the ID of the node to delete
     * @param claimedRevision the counter the caller read this folder row at, or null when the request named none (P5.7)
     * @return true if the node was marked inactive, false ONLY when the row is absent
     * @throws RootNodeUndeletableException if the node is the last active root (NOT a false return: false already
     *         means "no such node" and the controller answers 404 with it - a refusal must not be dressed as absence)
     * @throws StorageFailureException if the row was there and the storage could not mark it (NEW at P5.9 commit C5,
     *         the node half of the same fix C4 made note-side: the catch below used to answer a failure with false, which
     *         reached NoteNodeController as a 404 "Node with ID ... not found." about a node the database HAD - the second
     *         of the three lying 404s named in logs/p5_f627_answer_ok_adopt_all_four_verbatim.txt item 3)
     */
    @Transactional
    public boolean deleteNodeById(UUID nodeId, Long claimedRevision, String callerLogin) {
        // Named before the try, like the counter below it: marking a folder is a write on it, so it names its caller,
        // and a refusal about a missing name must not be caught below and answered as "something went wrong".
        CallerLogin.requireName(callerLogin, "folder", "delete");

        // P5.7: a folder delete is a write on the folder row, so it names the state it writes from. Named before the
        // try, because the catch underneath answers failures with `StorageFailureException` and a refusal is not a
        // failure - the same reason the last-root refusal underneath it is re-raised rather than converted.
        long expected = RevisionGuard.required(claimedRevision, "folder", "delete");
        try {
            Optional<NoteNode> existingNode = noteNodeRepository.findById(nodeId);
            if (existingNode.isEmpty()) {
                LOGGER.warn("Node with ID {} not found. Deletion aborted.", nodeId);
                return false;
            }

            NoteNode marked = existingNode.get();

            // Ownership before the root rule and before the counter (the order `OwnershipGuard` states): a caller who does
            // not own this folder is refused 403 and is not told it is a root, or whether its counter matches. The root
            // rule below stays the GLOBAL count Q6 kept it as - `countActiveRoots` answers 1 today and `notenodedemo`
            // owns that one root, so today a foreign caller is refused before ever reaching it.
            //
            // IT IS NO LONGER THE GLOBAL COUNT (2026-11-02, P5.1 row 5 commit 10, docs/P5.1-PLAN.md section 20, the
            // owner's word "Notes should always have a folder" and then "Fix the data, and check the schema to enforce
            // that, and also we need to update the backend and the frontend to prevent it. So everything is aligned").
            // The paragraph above stands as it was written, and it is only true while one root exists in the database.
            // `C:/msys64/tmp/p6_r134_out.txt` reads TWO active roots, one owned by each account, and with a global count
            // that made this refusal answer false for both: either account could mark its own root and leave its own
            // tree with no root at all - the exact state `TreeHasNoRootException` exists to refuse on the note side -
            // while the other account's root kept the number above 1. The count is the caller's now, so each account is
            // protected in its own tree and neither is protected by the other one's folder.
            OwnershipGuard.requiredFolder(marked, callerLogin, "delete");

            if (marked.getParentId() == null && noteNodeRepository.countActiveRoots(callerLogin) <= 1) {
                LOGGER.warn("Node with ID {} is the caller's last active root. Deletion refused.", nodeId);
                throw new RootNodeUndeletableException(
                        "Node with ID " + nodeId + " is the last root of your tree and cannot be deleted.");
            }

            // Staleness after the root rule, and the order is a choice worth stating: the root rule is about the TREE
            // and it is the older refusal, and a caller whose counter is out of date is refused a moment later. What
            // neither order does is mark a folder this application is not allowed to mark.
            RevisionGuard.matches(expected, marked.getRevision(), "folder", "delete");

            int written = noteNodeRepository.markNodeInactive(nodeId, callerLogin, OffsetDateTime.now(),
                    expected, expected + 1, callerLogin);
            if (written == 0) {
                throw RevisionGuard.wroteNothing("folder", "delete");
            }
            LOGGER.debug("Node with ID {} marked inactive, its counter moved {} -> {}.", nodeId, expected,
                    expected + 1);
            return true;
        } catch (MissingRevisionException | StaleRevisionException | ForeignRowException e) {
            // Refusals of this piece, re-raised as themselves.
            throw e;
        } catch (RootNodeUndeletableException e) {
            // Deliberately re-thrown, not swallowed: the catch below answers "something went wrong" with false, which
            // would reach the controller as a 404 for a node that exists. The refusal is the answer, not an error.
            throw e;
        } catch (StorageFailureException e) {
            // C5, same rule as C4: a failure this method raised itself must not be described a second time by the catch
            // underneath it.
            throw e;
        } catch (Exception e) {
            LOGGER.error("An error occurred while deleting node with ID {}: {}", nodeId, e.getMessage());
            // C5: the sentence this method has always written to the server log is now ALSO the client's, carried by
            // ApiProblemAdvice as the one ProblemDetail at 500. WHO is told changes, WHAT is said does not.
            throw new StorageFailureException("An error occurred while deleting node with ID " + nodeId
                    + ": " + e.getMessage(), e);
        }
    }

    /**
     * Brings a marked folder back: the other half of the ruling that deleting marks instead of removing.
     *
     * WHAT IT DOES to a folder the database has and that is marked inactive: it sets the active flag back to true and
     * writes that one update. Nothing else is touched - the name, the parent and the identifier were never changed by
     * the delete, so there is nothing to put back - and everything under this folder becomes reachable again with it,
     * because the tree walk reaches a child only through an active parent.
     *
     * THE THREE OTHER ANSWERS, same meanings as the note side:
     *  - a folder that is not in the database at all answers null, which the controller answers with its existing
     *    honest 404. This method does not insert and does not name an identifier the database does not have.
     *  - a folder already active answers {@link RestoreOutcome#alreadyActive(Object)} - the folder itself, unchanged,
     *    with nothing written - and the controller turns that into 204 with no body (ask 8 answer (c1), 2026-10-27,
     *    the folder twin of the note side's re-shaped answer).
     *  - a marked folder whose own parent folder is absent or still marked inactive is refused with
     *    {@link ParentFolderMissingException}: bringing a child back into a hidden folder would hide it again, so the
     *    parent comes back first and the refusal names it. A folder with no parent is a root, and a root has nothing
     *    above it to wait for.
     *
     * THE LAST-ROOT GUARD IS NOT HERE, and that is deliberate: the guard protects the tree from losing its top, and a
     * restore can only ever ADD an active root, never take one away.
     *
     * @param nodeId the ID of the folder to bring back
     * @param claimedRevision the counter the caller read this folder row at, or null when the request named none (P5.7)
     * @return {@link RestoreOutcome#restored(Object)} for a folder this call marked active,
     *         {@link RestoreOutcome#alreadyActive(Object)} for one that was already active and was written nothing, or
     *         null when no such row exists
     * @throws ParentFolderMissingException if the folder above it is absent or still marked inactive
     * @throws StorageFailureException if the row was there and the storage could not write the mark back
     */
    @Transactional
    public RestoreOutcome<NoteNode> restoreNodeById(UUID nodeId, Long claimedRevision, String callerLogin) {
        // The who first, as on every write of both tables now: an un-marking restore of a folder raises its counter, so
        // it records who did it or it is refused.
        CallerLogin.requireName(callerLogin, "folder", "restore");

        // P5.7: named before the try, for the same reason as the delete above.
        long expected = RevisionGuard.required(claimedRevision, "folder", "restore");
        try {
            Optional<NoteNode> existingNode = noteNodeRepository.findById(nodeId);
            if (existingNode.isEmpty()) {
                LOGGER.warn("Node with ID {} not found. Restore aborted.", nodeId);
                return null;
            }

            NoteNode toRestore = existingNode.get();

            // Ownership before the already-active 204 and before the counter, for the reason `OwnershipGuard` gives: a
            // foreign caller is refused and learns nothing about the row's state. THE PARENT this restore files a
            // parentless folder onto is NOT guarded - that is a folder READ, and Q1 says every role holder sees the tree.
            OwnershipGuard.requiredFolder(toRestore, callerLogin, "restore");

            // Before the already-active answer, as on the note side: a folder that is active AND has moved since the
            // caller read it is a caller looking at an old screen, and the honest answer is the refusal.
            RevisionGuard.matches(expected, toRestore.getRevision(), "folder", "restore");

            if (Boolean.TRUE.equals(toRestore.getActive())) {
                LOGGER.debug("Node with ID {} is already active. Nothing written.", nodeId);
                return RestoreOutcome.alreadyActive(toRestore);
            }

            UUID parentId = toRestore.getParentId();
            if (parentId != null) {
                Optional<NoteNode> parent = noteNodeRepository.findById(parentId);
                if (parent.isEmpty() || !Boolean.TRUE.equals(parent.get().getActive())) {
                    LOGGER.warn("Restore refused for node {}: the folder {} it hung under is absent or still inactive.",
                            nodeId, parentId);
                    // ASK 7 ANSWER (b), 2026-10-27: the folder side of the same re-worded sentence (see NoteService
                    // .restoreNoteById for the ruling and the proof behind it).
                    // ASK 21 (2026-10-28, your word "reword it"): the instruction came out. "Restore the folder with
                    // ID ... before restoring this one" is a command no caller of this application can carry out when
                    // the parent is gone rather than merely marked - it is not in the tree, so nothing can select it,
                    // and no address of this application brings back a row that does not exist.
                    throw new ParentFolderMissingException("This folder cannot be restored: the folder it hung under"
                            + " is deleted or missing (folder ID " + parentId + ").");
                }
            }

            int written = noteNodeRepository.markNodeActive(nodeId, callerLogin, OffsetDateTime.now(),
                    expected, expected + 1, callerLogin);
            if (written == 0) {
                throw RevisionGuard.wroteNothing("folder", "restore");
            }
            NoteNode restored = noteNodeRepository.findById(nodeId).orElse(null);
            if (restored == null) {
                // The guarded statement just wrote this row, so a read answering nothing is a storage failure and not
                // a 404 about a folder the database has. The note side spells the same case in
                // `NoteService#readBackAfterGuardedWrite`; this table has one row per answer, so the check is here.
                LOGGER.error("Node with ID {} was written by the restore guard and could not be read back.", nodeId);
                throw new StorageFailureException("Node with ID " + nodeId + " was written and could not be read back.",
                        new IllegalStateException("the guarded restore write on folder " + nodeId
                                + " reported one row written and the read back of that same id answered nothing"));
            }
            LOGGER.debug("Node with ID {} marked active again, its counter moved {} -> {}.", nodeId, expected,
                    expected + 1);
            return RestoreOutcome.restored(restored);
        } catch (MissingRevisionException | StaleRevisionException | ParentFolderMissingException
                | StorageFailureException | ForeignRowException e) {
            // A refusal about the state of the tree is the answer, not an error, and must not fall into the catch
            // underneath and be re-described as a storage failure. Same rule as the root refusal on the delete side.
            throw e;
        } catch (Exception e) {
            LOGGER.error("An error occurred while restoring node with ID {}: {}", nodeId, e.getMessage());
            throw new StorageFailureException("An error occurred while restoring node with ID " + nodeId
                    + ": " + e.getMessage(), e);
        }
    }
    
}