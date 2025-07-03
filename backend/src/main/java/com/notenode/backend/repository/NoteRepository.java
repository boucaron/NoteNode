package com.notenode.backend.repository;


import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Modifying;

import com.notenode.backend.model.Note;

@Repository
public interface NoteRepository extends JpaRepository<Note, UUID> {

    @Query("SELECT n FROM Note n ORDER BY n.parentNotenodeId")
    List<Note> findAllSortedByParentNotenodeId();

    @Query("SELECT n FROM Note n WHERE n.parentNotenodeId = :parentNoteNode and n.active = true ORDER BY n.createDate DESC")
    List<Note> findAllByParentNoteNodeId(@Param("parentNoteNode") UUID parentNoteNode);


    @Modifying   
    @Query("UPDATE Note n SET n.title = :newTitle WHERE n.id = :noteId")
    int renameNoteTitle(UUID noteId, String newTitle);

    // FULL TEXT SEARCH
    @Query(value = "SELECT * FROM note WHERE search_vector @@ to_tsquery(lang, :query)", nativeQuery = true)
    List<Note> searchNote(@Param("query") String query);

}
