package com.notenode.backend.repository;


import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;

import com.notenode.backend.model.NoteNode;

@Repository
public interface NoteNodeRepository extends JpaRepository<NoteNode, UUID> {


    @Query(value = "WITH RECURSIVE tree AS ( " +
    "    SELECT id, name, parent_id, create_date, active " +
    "    FROM notenode " +
    "    WHERE active = TRUE AND parent_id IS NULL " +
    "    UNION ALL " +
    "    SELECT n.id, n.name, n.parent_id, n.create_date, n.active " +
    "    FROM notenode n " +
    "    INNER JOIN tree t ON n.parent_id = t.id " +
    "    WHERE n.active = TRUE " +
    ") " +
    "SELECT * FROM tree " +
    "ORDER BY create_date DESC", nativeQuery = true)
    List<NoteNode> findAllActiveNodesSortedByCreateDate();

    /**
     * NEW 2026-10-26, THE TRASH LIST OF FOLDERS (docs/P5-PLAN.md item 21, ruling (c)1): every folder the marking delete
     * took out of the tree, newest first, created_date the same way the active walk orders it. Only marked rows are
     * here - a folder that is active is in the tree walk above, and a folder that is marked is exactly what the sidebar
     * lost. A marked root is on this list too: it has nothing above it to wait for, and restoring it is what makes its
     * whole subtree reachable again.
     */
    @Query("SELECT n FROM NoteNode n WHERE n.active = FALSE ORDER BY n.createDate DESC")
    List<NoteNode> findInactiveNodesSortedByCreateDate();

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


    @Modifying   
    @Query("UPDATE NoteNode n SET n.name = :newTitle WHERE n.id = :nodeId")
    int renameNodeTitle(UUID nodeId, String newTitle);
}
