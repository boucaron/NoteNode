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
     * it.**
     */
    @Query(value = "WITH RECURSIVE tree AS ( " +
    "    SELECT id, name, parent_id, create_date, active, revision, last_changed_by, last_changed_at " +
    "    FROM notenode " +
    "    WHERE active = TRUE AND parent_id IS NULL " +
    "    UNION ALL " +
    "    SELECT n.id, n.name, n.parent_id, n.create_date, n.active, n.revision, n.last_changed_by, n.last_changed_at " +
    "    FROM notenode n " +
    "    INNER JOIN tree t ON n.parent_id = t.id " +
    "    WHERE n.active = TRUE " +
    ") " +
    "SELECT * FROM tree " +
    "ORDER BY create_date DESC, id", countQuery = "WITH RECURSIVE tree AS ( " +
    "    SELECT id, name, parent_id, create_date, active, revision " +
    "    FROM notenode " +
    "    WHERE active = TRUE AND parent_id IS NULL " +
    "    UNION ALL " +
    "    SELECT n.id, n.name, n.parent_id, n.create_date, n.active, n.revision " +
    "    FROM notenode n " +
    "    INNER JOIN tree t ON n.parent_id = t.id " +
    "    WHERE n.active = TRUE " +
    ") " +
    "SELECT count(*) FROM tree", nativeQuery = true)
    Page<NoteNode> findAllActiveNodesSortedByCreateDate(Pageable pageable);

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
    @Query(value = "SELECT n FROM NoteNode n WHERE n.active = FALSE ORDER BY n.createDate DESC, n.id",
            countQuery = "SELECT count(n) FROM NoteNode n WHERE n.active = FALSE")
    Page<NoteNode> findInactiveNodesSortedByCreateDate(Pageable pageable);

    /**
     * NEW at P5.14 (the protected-root ruling). "Root" is spelled here as data, never as a constant: parent_id IS
     * NULL and active = TRUE - the same condition the recursive tree query above already starts from
     * (findAllActiveNodesSortedByCreateDate's anchor row). Counting active roots is what makes "the last one cannot
     * be deleted" a queryable rule instead of a hardcoded uuid.
     */
    @Query("SELECT COUNT(n) FROM NoteNode n WHERE n.parentId IS NULL AND n.active = TRUE")
    long countActiveRoots();

    /**
     * NEW at P5.14 commit 2 (THE NOTE HALF OF THE PROTECTED ROOT). THE ROOTS A PARENTLESS NOTE CAN BE FILED ONTO:
     * the ACTIVE roots, oldest first (create_date ASC), so the answer is the original top of the tree and it is
     * deterministic when more than one root exists. "Root" is again spelled as data - parent_id IS NULL AND
     * active = TRUE - and no uuid is written anywhere.
     */
    @Query("SELECT n FROM NoteNode n WHERE n.parentId IS NULL AND n.active = TRUE ORDER BY n.createDate ASC")
    List<NoteNode> findActiveRootsByCreateDate();

    // Insert Method (uses JpaRepository's save method)
    @Override
    NoteNode save(NoteNode noteNode); // This is used to insert a new NoteNode or update an existing one.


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
            + "n.revision = :next WHERE n.id = :nodeId AND n.revision = :expected")
    int renameNodeTitle(@Param("nodeId") UUID nodeId,
            @Param("newTitle") String newTitle,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next);

    /** P5.7: the mark-inactive write of a folder delete, guarded like the note twin. The last-root refusal is decided
     *  BEFORE this runs, in `NoteNodeService.deleteNodeById`, and is untouched by this piece. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteNode n SET n.active = FALSE, n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, "
            + "n.revision = :next WHERE n.id = :nodeId AND n.revision = :expected")
    int markNodeInactive(@Param("nodeId") UUID nodeId,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next);

    /** P5.7: the mark-active write of a folder restore. Reached only for a folder this application has judged marked -
     *  a folder already active is answered 204 with nothing written, and a 204 does not move a counter. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE NoteNode n SET n.active = TRUE, n.lastChangedBy = :changedBy, n.lastChangedAt = :changedAt, "
            + "n.revision = :next WHERE n.id = :nodeId AND n.revision = :expected")
    int markNodeActive(@Param("nodeId") UUID nodeId,
            @Param("changedBy") String changedBy,
            @Param("changedAt") OffsetDateTime changedAt,
            @Param("expected") long expected,
            @Param("next") long next);
}
