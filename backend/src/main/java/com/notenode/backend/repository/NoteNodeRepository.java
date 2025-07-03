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

    // Insert Method (uses JpaRepository's save method)
    @Override
    NoteNode save(NoteNode noteNode); // This is used to insert a new NoteNode or update an existing one.


    @Modifying   
    @Query("UPDATE NoteNode n SET n.name = :newTitle WHERE n.id = :nodeId")
    int renameNodeTitle(UUID nodeId, String newTitle);
}
