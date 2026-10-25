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

    /**
     * NEW FILTER 2026-10-25, carried by the ruling that deleting marks a row inactive. Every list this application
     * answers with a note already kept active rows only - getAllNotesFromParent filters active, the folder tree query
     * filters active, the attachment list filters its own deleted flag - except THIS one and the full-text search
     * below. Without the filter here, a marked note would keep showing up in GET /notes/sorted and in GET
     * /notes/search while being invisible everywhere else, which is a difference nobody ruled. Measured 2026-10-25
     * before the filter went in: every note and every folder in this database is active, so the filter changes no
     * answer that exists today - it changes only answers that a delete would otherwise have created.
     */
    @Query("SELECT n FROM Note n WHERE n.active = true ORDER BY n.parentNotenodeId")
    List<Note> findAllSortedByParentNotenodeId();

    @Query("SELECT n FROM Note n WHERE n.parentNotenodeId = :parentNoteNode and n.active = true ORDER BY n.createDate DESC")
    List<Note> findAllByParentNoteNodeId(@Param("parentNoteNode") UUID parentNoteNode);


    @Modifying   
    @Query("UPDATE Note n SET n.title = :newTitle WHERE n.id = :noteId")
    int renameNoteTitle(UUID noteId, String newTitle);

    // FULL TEXT SEARCH - active rows only, for the same reason as the list above
    @Query(value = "SELECT * FROM note WHERE search_vector @@ to_tsquery(lang, :query) AND active = true", nativeQuery = true)
    List<Note> searchNote(@Param("query") String query);

}
