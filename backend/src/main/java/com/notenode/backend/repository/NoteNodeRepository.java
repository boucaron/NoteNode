package com.notenode.backend.repository;


import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.NoteNode;

@Repository
public interface NoteNodeRepository extends JpaRepository<NoteNode, UUID> {


    /**
     * P5.10 (2026-10-29): this read is paged. Two things travel with paging a recursive walk.
     *
     * THE COUNT QUERY IS WRITTEN OUT, NOT DERIVED. A paged read needs the number of rows behind the page. The framework
     * can try to build that count out of the statement it was given, and over a `WITH RECURSIVE` walk that is a rewrite
     * of the very query the tree depends on. The count below repeats the same walk and asks it for one number, so what
     * "how many folders are reachable" means is written here in the same words as the page above it.
     *
     * THE ORDER IS NOT TOTAL, AND PAGING CARES. `create_date DESC` alone leaves folders that share a timestamp free to
     * move between pages, so `id` is appended as the tie-break. The walk itself is unchanged: the anchor, the recursion
     * and the two `active = TRUE` filters are what they were, and `limit` / `offset` are added by the framework AFTER
     * the walk, which is why a page of this list is a page of the whole reachable tree and not a page of one branch.
     *
     * **THE PROJECTION CARRIES EVERY COLUMN `NoteNode` MAPS, and that is not a style point (measured live on 2026-10-30
     * by the piece "EVERY WRITE NAMES ITS CALLER"). This is the one read of this application that lists its columns BY
     * HAND and then has the framework build a `NoteNode` out of the answer - so this column list and the model's mapped
     * columns are one list, or the read dies. Giving the model `last_changed_by` and `last_changed_at` without giving
     * them here broke `GET /notenodes/active` on the live stack with
     * `org.postgresql.util.PSQLException: The column name last_changed_at was not found in this ResultSet` - logged
     * three times at 18:36:33 in `logs/backend.log`, at `NoteNodeService#getAllActiveNodesSortedByCreateDate` under
     * `NoteNodeController#getActiveNoteNodes` - while the whole mocked suite stayed green, because a mocked repository
     * never runs a statement and no database test exists in this suite. Both legs of the walk carry the two columns
     * now; the count half below carries neither, because it asks the walk for one number and never maps a row out of
     * it. What keeps the mismatch from coming back is `repository/NativeReadProjectionTest`, which reads this
     * statement's own text beside the model's own annotations and answers red instead of waiting for a browser to find
     * it.** Which list that is moved by the column `setup/sql/p5_23_ownerIsTheLogin.SQL` put on this table (2026-11-01,
     * P5.1 row 4): `model/NoteNode` mapping `owner_id` makes `NativeReadProjectionTest` red until the hand-written list
     * carries the column too, and both legs of the walk below now do - which is that guard doing the job it was written
     * for on the day the column arrived, instead of a browser finding the same failure a second time.
     */
    /**
     * P5.1 row 5 commit 9 (2026-11-02, the owner's word on their own logged-in tab as `notenodeallowed`: "it should not
     * display at all the Tree Nodes from notenodedemo, fix that!"). THE FOLDER TREE IS NOW THE CALLER'S TREE: the owner
     * clause sits in BOTH legs of the walk and in BOTH halves of the statement - anchor, recursion, page and count -
     * which is exactly the shape 3.7 Q1(a) weighed and set aside, now taken because the owner asked for it and measured
     * it live: {@code C:/msys64/tmp/p6_r117_out.txt} reads {@code GET /notenodes/active} answering EIGHT folders, every
     * one of them {@code owner=notenodedemo}, to a caller that owns none.
     *
     * WHY THE CLAUSE IS IN THE ANCHOR AND NOT ONLY IN THE RECURSION. A walk filters a child by its own row and reaches
     * that row only through a parent. Put the clause in the recursive leg alone and a folder the caller owns, hanging
     * under a folder they do not, is cut off at the parent above it and never appears; put it in the anchor alone and
     * the caller's own subtree is reached only through a root they own. Both legs is the only reading that answers
     * "the caller's folders, with the chain above them that belongs to somebody else gone" - which is also why this is
     * a per-account tree and not a filtered view of one global tree, and why the per-owner root (section 3.7, named
     * open) is what this ruling sends back to the front of the queue: an account that owns no folder now owns no root,
     * and a root is the only place a parentless note can be filed.
     *
     * WHAT THIS STATEMENT DOES NOT DECIDE, and is not changed by this commit: the ORDER (`create_date DESC, id` - ASK 9
     * is open and an order key is the owner's to rule), the projection (nine columns per leg, pinned by
     * {@code repository/NativeReadProjectionTest}), the protected-root reads below, the loop guard below, and the four
     * guarded writes above them, which carried this clause since commit 4 and keep it exactly as they wrote it.
     */
    @Query(value = "WITH RECURSIVE tree AS ( " +
    "    SELECT id, name, parent_id, create_date, active, revision, last_changed_by, last_changed_at, owner_id " +
    "    FROM notenode " +
    "    WHERE active = TRUE AND parent_id IS NULL AND owner_id = :caller " +
    "    UNION ALL " +
    "    SELECT n.id, n.name, n.parent_id, n.create_date, n.active, n.revision, n.last_changed_by, n.last_changed_at, n.owner_id " +
    "    FROM notenode n " +
    "    INNER JOIN tree t ON n.parent_id = t.id " +
    "    WHERE n.active = TRUE AND n.owner_id = :caller " +
    ") " +
    "SELECT * FROM tree " +
    "ORDER BY create_date DESC, id", countQuery = "WITH RECURSIVE tree AS ( " +
    "    SELECT id, name, parent_id, create_date, active, revision " +
    "    FROM notenode " +
    "    WHERE active = TRUE AND parent_id IS NULL AND owner_id = :caller " +
    "    UNION ALL " +
    "    SELECT n.id, n.name, n.parent_id, n.create_date, n.active, n.revision " +
    "    FROM notenode n " +
    "    INNER JOIN tree t ON n.parent_id = t.id " +
    "    WHERE n.active = TRUE AND n.owner_id = :caller " +
    ") " +
    "SELECT count(*) FROM tree", nativeQuery = true)
    Page<NoteNode> findAllActiveNodesSortedByCreateDate(Pageable pageable, @Param("caller") String caller);

    /**
     * NEW 2026-10-26, THE TRASH LIST OF FOLDERS (docs/P5-PLAN.md item 21, ruling (c)1): every folder the marking delete
     * took out of the tree, newest first, created_date the same way the active walk orders it. Only marked rows are
     * here - a folder that is active is in the tree walk above, and a folder that is marked is exactly what the sidebar
     * lost. A marked root is on this list too: it has nothing above it to wait for, and restoring it is what makes its
     * whole subtree reachable again.
     */
    /**
     * P5.10 (2026-10-29): paged, with the same two things as the active walk above - the identifier tie-break on the
     * order, and a count written out over the same filter instead of derived from the page.
     */
    /**
     * P5.1 row 5 commit 9 (2026-11-02): THE FOLDER TRASH LIST IS NOW THE CALLER'S TOO, its page half and its count half
     * both, on the same word as the tree walk above it - a marked folder of another account is a row of somebody else's
     * tree, and "what I deleted" answering somebody else's deletions is the same leak wearing the trash's clothes.
     */
    @Query(value = "SELECT n FROM NoteNode n WHERE n.active = FALSE AND n.ownerId = :caller ORDER BY n.createDate DESC, n.id",
            countQuery = "SELECT count(n) FROM NoteNode n WHERE n.active = FALSE AND n.ownerId = :caller")
    Page<NoteNode> findInactiveNodesSortedByCreateDate(Pageable pageable, @Param("caller") String caller);

    /**
     * NEW at P5.14 (the protected-root ruling). "Root" is spelled here as data, never as a constant: parent_id IS
     * NULL and active = TRUE - the same condition the recursive tree query above already starts from
     * (findAllActiveNodesSortedByCreateDate's anchor row). Counting active roots is what makes "the last one cannot
     * be deleted" a queryable rule instead of a hardcoded uuid.
     */
    /**
     * NEW at P5.14 (the protected-root ruling). "Root" is spelled here as data, never as a constant: parent_id IS
     * NULL and active = TRUE - the same condition the recursive tree query above already starts from
     * (findAllActiveNodesSortedByCreateDate's anchor row). Counting active roots is what makes "the last one cannot
     * be deleted" a queryable rule instead of a hardcoded uuid.
     *
     * CARRIES ITS CALLER SINCE P5.1 ROW 5 COMMIT 10 (2026-11-02, docs/P5.1-PLAN.md section 20, the owner's words
     * "Notes should always have a folder" followed by "Fix the data, and check the schema to enforce that, and also we
     * need to update the backend and the frontend to prevent it. So everything is aligned"). THE SENTENCE ABOVE STANDS
     * AS IT WAS WRITTEN and this paragraph is the change, forward: the count was the GLOBAL one until this commit, and
     * once every account owns its own root a global count protects nobody - measured at `C:/msys64/tmp/p6_r134_out.txt`
     * and `p6_r137_out.txt`, TWO active roots in one database, one per account, so `<= 1` answered false and either
     * account could empty its own tree while the other account's root kept the number looking safe. "The last root
     * cannot be deleted" is now "the last root of THIS CALLER'S tree cannot be deleted", because that is the only tree
     * a caller can empty.
     */
    @Query("SELECT COUNT(n) FROM NoteNode n WHERE n.parentId IS NULL AND n.active = TRUE AND n.ownerId = :caller")
    long countActiveRoots(@Param("caller") String caller);

    /**
     * NEW at P5.14 commit 2 (THE NOTE HALF OF THE PROTECTED ROOT). THE ROOTS A PARENTLESS NOTE CAN BE FILED ONTO:
     * the ACTIVE roots, oldest first (create_date ASC), so the answer is the original top of the tree and it is
     * deterministic when more than one root exists. "Root" is again spelled as data - parent_id IS NULL AND
     * active = TRUE - and no uuid is written anywhere.
     *
     * CARRIES ITS CALLER SINCE P5.1 ROW 5 COMMIT 10, on the same word as the count beside it and for a leak that was
     * measured rather than imagined. This is the read `NoteService#fileParentlessOnRoot` files a note into, and while
     * it was global it handed a note of one account to a folder of another one: `C:/msys64/tmp/p6_r133_out.txt` reads
     * FIVE notes of `notenodeallowed` filed inside folders of `notenodedemo`, two of them active inside `NoteNode
     * Documentation`, and `p5_14_fileOrphanNotesUnderTheRoot.SQL` is the file that once put them there. A note filed
     * where its owner cannot see it does not "have a folder" in any sense this phase is guarding, and after commit 9
     * hid the tree from a foreign caller the filing rule was the half still writing into somebody else's tree.
     * NO ORDER KEY MOVED: create_date ASC, unchanged, because ASK 9 is closed and an order is a ruling.
     */
    @Query("SELECT n FROM NoteNode n WHERE n.parentId IS NULL AND n.active = TRUE AND n.ownerId = :caller"
            + " ORDER BY n.createDate ASC")
    List<NoteNode> findActiveRootsByCreateDate(@Param("caller") String caller);

    // Insert Method (uses JpaRepository's save method)
    @Override
    NoteNode save(NoteNode noteNode); // This is used to insert a new NoteNode or update an existing one.

    /**
     * P5.1 row 5 commit 4 (2026-11-01, docs/P5.1-PLAN.md section 3.7 Q1 and Q6): THE FOUR GUARDED FOLDER WRITES ARE
     * JUDGED AGAINST THEIR OWNER - `AND n.ownerId = :caller` in the WHERE of the rename, the marking delete, the
     * un-marking restore and the parent move, and nothing added to any SET list, on the same grounds its six note twins
     * carry (see `NoteRepository`'s block above them): a write may change a folder the caller owns and may not take over
     * one it does not, ownership is judged by Postgres rather than by an `if` in front of the statement, and the write
     * that was not allowed answers ZERO rows and wrote nothing.
     *
     * **WHAT IS DELIBERATELY UNCHANGED IN THIS FILE, because Q1(a) and Q6 rule it and not this commit:** the THREE
     * FOLDER READS. `findAllActiveNodesSortedByCreateDate` (the sidebar the browser walks, both legs and both halves of
     * its count), `findInactiveNodesSortedByCreateDate` (the trash half) and `countActiveRoots` / `findActiveRootsByCreateDate`
     * carry no owner predicate and gain none here: a folder is visible to every role holder, which is what keeps the tree
     * navigable for an account that owns no folder at all - `notenodeallowed` owns 0 of the 7 folders of this database
     * (`C:/msys64/tmp/p6_r30_out.txt`) and today reads all of them, and hiding them was the shape Q1 rejected for
     * leaving that account a sidebar with nowhere to create. Q6's other half is left exactly as it was too:
     * `countActiveRoots` stays the global count it is (1 today, and `notenodedemo` owns the one root), because a
     * per-owner version of "the last root cannot be deleted" would be a rule about a case this data does not contain -
     * named for the next phase in section 3.7, not answered here.
     *
     * FORWARD, 2026-11-02, ROW 5 COMMIT 9: that paragraph stands as it was written, of commit 4, and it is no longer
     * true of this file. The owner's own tab reading of the restarted stack (`C:/msys64/tmp/p6_r117_out.txt`, logged in
     * as `notenodeallowed`, eight folders all owned by `notenodedemo`) closed Q1(a) and Q6's read half: the tree walk and
     * the trash list now carry the clause. `countActiveRoots` and `findActiveRootsByCreateDate` are the two that were
     * NOT moved, and the reason is written on the walk above them - moving them is the per-owner root ruling, which is
     * the owner's to make and is asked for in docs/P5.1-PLAN.md section 17, not decided here.
     *
     * FORWARD AGAIN, 2026-11-02, ROW 5 COMMIT 10: THE RULING WAS MADE and those two are moved. The owner's words of
     * docs/P5.1-PLAN.md section 20 - "Notes should always have a folder", then "Fix the data, and check the schema to
     * enforce that, and also we need to update the backend and the frontend to prevent it. So everything is aligned" -
     * are the ruling this file waits for, and `C:/msys64/tmp/p6_r134_out.txt` is the measurement that says why the
     * global shape protects no account: 1 root for `notenodeallowed` and 1 for `notenodedemo`, so the global count is 2
     * and "the last root cannot be deleted" answers false for both. Four folder reads carry their caller now - the walk,
     * the trash, and these two - and ONE does not: `countMovedFolderOnTheParentsAbove`, which asks a fact about rows
     * ("is the folder being moved somewhere on the chain above this target?") rather than a set of rows to show, and a
     * loop that exists through somebody else's rows is still a loop the day one of them is restored. That is the one
     * un-carried folder read left in this file, and it stays un-carried on purpose.
     */


    /**
     * P5.7 (2026-10-30, docs/P5-PLAN.md section 6 row 5, your answer "all of them"): the folder rename, guarded the same
     * way its note twin is - the new name and the new counter in one statement, the counter the caller named in the
     * WHERE. A folder rename from a window holding an old view of the row is refused instead of winning.
     *
     * WHY `revision` IS IN THE SET LIST AND `create_date` IS NOT: this statement never wrote a creation date before
     * this piece either, and it does not start now. The `next` / `expected` pair and `clearAutomatically` are the same
     * two decisions spelled out on `NoteRepository#editNoteRow`, and the reason this pair is not left to Hibernate's
     * `@Version` is written on `model/NoteNode#revision`.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteNode n SET n.name = :newTitle, n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, "
            + "n.revision = :next WHERE n.id = :nodeId AND n.revision = :expected AND n.ownerId = :caller")
    int renameNodeTitle(@Param("nodeId") UUID nodeId,
            @Param("newTitle") String newTitle,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);

    /** P5.7: the mark-inactive write of a folder delete, guarded like the note twin. The last-root refusal is decided
     *  BEFORE this runs, in `NoteNodeService.deleteNodeById`, and is untouched by this piece. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteNode n SET n.active = FALSE, n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, "
            + "n.revision = :next WHERE n.id = :nodeId AND n.revision = :expected AND n.ownerId = :caller")
    int markNodeInactive(@Param("nodeId") UUID nodeId,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);

    /** P5.7: the mark-active write of a folder restore. Reached only for a folder this application has judged marked -
     *  a folder already active is answered 204 with nothing written, and a 204 does not move a counter. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteNode n SET n.active = TRUE, n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, "
            + "n.revision = :next WHERE n.id = :nodeId AND n.revision = :expected AND n.ownerId = :caller")
    int markNodeActive(@Param("nodeId") UUID nodeId,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);

    /**
     * ITEM 26 (2026-10-30, docs/P5-PLAN.md section 2, your ruling "b Recommended" for the guard): the folder move's
     * loop check, written as ONE statement that walks UP from the folder the move would land in.
     *
     * WHY UPWARD AND NOT DOWNWARD. The refusal this answers is "a folder may not be placed inside its own descendants".
     * That is the same fact read from either end, and the two ends are not the same size: walking down from the moved
     * folder visits every folder under it - a subtree this application has never read server-side, the browser walks
     * it a page of 200 at a time (`MAX_PAGE_SIZE` in `src/api/paging.ts`) - while walking up from the target visits one
     * chain, the chain of parents that folder hangs in. The moved folder appearing anywhere on that chain is exactly
     * the loop, and it is the whole answer.
     *
     * THE JOIN CARRIES THE DIRECTION, AND IT IS THE WHOLE STATEMENT'S SENSITIVITY: `ON n.id = g.parent_id` adds the row
     * whose IDENTIFIER is the current row's PARENT, which is the chain upward. `ON n.parent_id = g.id` - the shape this
     * file shipped until 2026-10-31 - adds the rows whose PARENT is the current row, which is the target's SUBTREE, and
     * it answers the mirror-image question ("is the moved folder a descendant of the target?") while looking identical
     * beside a javadoc that says upward. THE MEASURED COST OF THAT SHAPE, read off the running stack on 2026-10-31: a
     * no-op move (`child` named into `P4WALK`, the folder it already hangs under) answered 409 with the LOOP sentence and
     * never reached {@code MoveOutcome#alreadyUnderParent}, every move up the tree was refused for the same reason, and
     * the one case this guard exists for - naming a folder's own descendant as its new parent - answered ZERO and would
     * have been written. Both directions were read as pure `SELECT count(*)` against the live database (target/moved in
     * both orders, shipped join then corrected join: 1-and-0, then 0-and-1), and the same pair was read through the
     * running address. No test of this suite could have caught it: the 17 rows of `NoteNodeMoveServiceTest` STUB this
     * method, so they prove the service obeys the number and say nothing about whether the number is right - which is
     * why this file's own claim that a real loop is proven only on the running stack is the rule, and why the sentence
     * above is pinned statement-by-statement in `repository/NativeReadProjectionTest`.
     *
     * THE TARGET ITSELF IS THE FIRST ROW OF THE WALK (`depth = 0`), and that is why "move a folder into itself" needs
     * no separate rule and no second statement: the folder being moved is the target, the walk starts on it, and the
     * count answers one.
     *
     * THE `active` FLAG IS NOT A FILTER HERE, and that is deliberate. A marked folder is a folder the delete hid, not
     * one the tree forgot: `notenode.parent_id` still points at it. Whether a move is ALLOWED across a hidden row is
     * decided by the service (your rulings 5 and 6, both refused); whether a loop EXISTS is a fact about the rows,
     * hidden or not, and a loop that only exists through hidden rows is still a loop the day one of them is restored.
     *
     * THE DEPTH CAP EXISTS SO THAT THIS GUARD CANNOT RUN FOR EVER. A `WITH RECURSIVE` walk has no cycle detection of
     * its own in PostgreSQL 16, and a cycle that some other path had already written would send this one round the
     * same rows without end. `:maxDepth` bounds it. A bounded walk answers "no loop" for a chain deeper than the cap
     * and that answer is named in `service/NoteNodeMoveService`, which is the only caller and states the number.
     *
     * WHAT THIS STATEMENT ANSWERS IS A NUMBER, NOT AN ENTITY - `count(*)`, one row, one column. That is what puts it
     * OUTSIDE the projection rule `repository/NativeReadProjectionTest` holds over the hand-written reads that build a
     * `NoteNode` out of a ResultSet: no column list of the model is repeated here, and the test names this statement as
     * outside its own claim rather than leaving a reader to assume it is inside.
     */
    @Query(value = "WITH RECURSIVE move_guard (id, parent_id, depth) AS ( "
            + "SELECT id, parent_id, 0 FROM notenode WHERE id = :targetId "
            + "UNION ALL "
            + "SELECT n.id, n.parent_id, g.depth + 1 FROM notenode n "
            + "INNER JOIN move_guard g ON n.id = g.parent_id "
            + "WHERE g.depth < :maxDepth "
            + ") SELECT count(*) FROM move_guard WHERE id = :movedId", nativeQuery = true)
    long countMovedFolderOnTheParentsAbove(@Param("targetId") UUID targetId,
            @Param("movedId") UUID movedId,
            @Param("maxDepth") int maxDepth);

    /** ITEM 26: the write itself, guarded the way every other write of this table is guarded since your word "all of
     *  them" of 2026-10-30 - the new parent, the who, the when and the new counter in one statement, the counter the
     *  caller named in the WHERE. The loop refusal and the two marked refusals are decided BEFORE this runs, in
     *  `service/NoteNodeMoveService`, and are untouched by it. Nothing under the moved folder is rewritten here: every
     *  note and folder below it hangs off THIS row's identifier, which does not change, so a move reparents one row and
     *  the subtree comes with it. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteNode n SET n.parentId = :newParentId, n.lastChangedBy = :changedBy, "
            + "n.lastChangedAt = :changedAt, n.revision = :next WHERE n.id = :nodeId AND n.revision = :expected "
            + "AND n.ownerId = :caller")
    int moveFolderToParent(@Param("nodeId") UUID nodeId,
            @Param("newParentId") UUID newParentId,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next, @Param("caller") String caller);
}
