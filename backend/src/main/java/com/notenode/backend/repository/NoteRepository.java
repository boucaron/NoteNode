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
     * NEW 2026-10-26, THE TRASH LIST OF NOTES (docs/P5-PLAN.md item 21, ruling (c)1); READ 2026-10-27 to answer ONE
     * kind of row, on the user's word "b" to ask 5 of logs/p25_record_20261027.md sec 13.2. Every list of this
     * application - the active ones and this inactive one alike - now answers rows whose OWN flag says what it is:
     * a note this delete marked (active = FALSE), newest first, and nothing else.
     *
     * WHAT CHANGED ON 2026-10-27 22:28, and what was overruled. Until today this query also answered a note that was
     * still active and still whole but hung under a folder that is marked inactive or gone - the second kind ruling
     * (d)1 named on 2026-10-26, because no active tree list could reach it. The user's ruling of 2026-10-27 taken in
     * sec 12.9 of the record had already decided the other half: those rows are NOT deleted, the row's own flag decides,
     * and the browser filter in
     * src/features/trash/useTrashPanel.ts (noteRows: !row.active && row.parentNotenodeId === key) threw every one of
     * them away before drawing. So the answer carried rows no view of this application could ever show. The filter is
     * now active = FALSE alone, which says the same thing the browser already said.
     *
     * WHAT A LIVE NOTE UNDER A MARKED FOLDER STILL GETS. It is not deleted, not restored, not hidden by this change:
     * GET /notes/parent/{id} (findAllByParentNoteNodeId, active rows only, no check on the parent's flag) answers it as
     * the live row it is when its marked folder is selected in a tree that shows deleted folders, and GET /notes/sorted
     * and GET /notes/search answer it too. What it no longer gets is a place on the TRASH list of some other selection
     * - a list it was reading and then discarding.
     *
     * MEASURED 2026-10-27 on the live database, read-only (C:/msys64/tmp/p24_psql.sh, no write): 11 notes, 1 marked,
     * 0 live notes under a marked or missing folder - so the OLD query answered 1 row and this one answers 1 row. No
     * answer this application gives today changes; only an answer a delete could have created. No note row and no
     * history row is written by this change, and a note with no folder of its own is still not included here (measured
     * 2026-10-26: zero notes are parentless today).
     */
    @Query("SELECT n FROM Note n WHERE n.active = FALSE ORDER BY n.createDate DESC")
    List<Note> findTrashNotes();


    @Modifying   
    @Query("UPDATE Note n SET n.title = :newTitle WHERE n.id = :noteId")
    int renameNoteTitle(UUID noteId, String newTitle);

    // FULL TEXT SEARCH - active rows only, for the same reason as the list above
    @Query(value = "SELECT * FROM note WHERE search_vector @@ to_tsquery(lang, :query) AND active = true", nativeQuery = true)
    List<Note> searchNote(@Param("query") String query);

}
