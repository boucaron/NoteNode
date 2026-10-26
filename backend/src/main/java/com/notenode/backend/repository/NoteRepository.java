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

    /**
     * NEW 2026-10-26, THE TRASH LIST OF NOTES (docs/P5-PLAN.md item 21, rulings (c)1 and (d)1). Every other list of
     * this application filters active rows only; this one is the list of the notes a delete took out of sight, newest
     * first, and it answers TWO kinds of row because ruling (d)1 says so:
     *  - a note the marking delete marked itself (active = false), and
     *  - a note that is still active and still whole but hangs under a folder that is marked inactive or is gone, so
     *    no list of the tree can ever reach it - the difference section 5 of the plan named on 2026-10-25, and the
     *    reason the plan says the trash view cannot dodge it.
     *
     * A note with no folder of its own is NOT included here: nothing marked it and no marked folder hides it, and this
     * query invents no third kind. Measured 2026-10-26 on the live database, zero notes are parentless today.
     *
     * The row's own active flag is what tells the two kinds apart - false means the note was marked, true means the
     * folder above it was - and the flag is already in every body this application answers for a note, so no new field
     * is needed and no shipped answer changes shape.
     */
    @Query("SELECT n FROM Note n WHERE n.active = FALSE"
            + " OR (n.active = TRUE AND n.parentNotenodeId IS NOT NULL"
            + " AND NOT EXISTS (SELECT p.id FROM NoteNode p WHERE p.id = n.parentNotenodeId AND p.active = TRUE))"
            + " ORDER BY n.createDate DESC")
    List<Note> findTrashNotes();


    @Modifying   
    @Query("UPDATE Note n SET n.title = :newTitle WHERE n.id = :noteId")
    int renameNoteTitle(UUID noteId, String newTitle);

    // FULL TEXT SEARCH - active rows only, for the same reason as the list above
    @Query(value = "SELECT * FROM note WHERE search_vector @@ to_tsquery(lang, :query) AND active = true", nativeQuery = true)
    List<Note> searchNote(@Param("query") String query);

}
