package com.notenode.backend.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.notenode.backend.model.NoteNodeHistory;

/**
 * The read side of the folder history table (Piece B, 2026-10-25).
 *
 * ONE QUERY, AND IT IS THE ONE THE ADDRESS NEEDS: every saved state of one folder, NEWEST FIRST. The twin this was
 * built against is {@link NoteHistoryRepository#findAllByNoteId}, and the query below is that query with the folder
 * table's names - {@code notenode_history}, {@code notenode_id}.
 *
 * THE ONE DIFFERENCE FROM THE TWIN, AND IT IS DELIBERATE: the order is {@code create_date DESC, id}. The twin orders
 * by the date alone. A date alone does not pin the answer when two rows share it - and history rows written by the six
 * database triggers CAN share one timestamp, because one statement writes more than one row and the database clock
 * writes them all in the same instant. Two runs of the same probe over the same unchanged data would then be allowed to
 * print the rows in two orders, which is exactly the instability a saved shape pair exists to catch. Breaking the tie
 * by the row identifier is the same tie-break Piece A's chain update uses, and Piece A names that tie-break arbitrary;
 * here it is not arbitrary in the useful sense - it is the thing that makes a repeat reading repeat.
 *
 * WHAT THIS INTERFACE ALSO CARRIES, SAID OUT LOUD: it extends the framework's ordinary repository, so it inherits save
 * and delete methods even though nothing in this application calls them and nothing should. The history rows belong to
 * the database's own triggers, and a piece that let this application write them would be writing a second, competing
 * account of the same history. Narrowing the interface to a read-only one is a change of its own, on the user's word,
 * not a line to slip into this piece.
 */
@Repository
public interface NoteNodeHistoryRepository extends JpaRepository<NoteNodeHistory, UUID> {

    @Query(value = "SELECT "
            + "    id, "
            + "    notenode_id, "
            + "    name, "
            + "    parent_id, "
            + "    create_date, "
            + "    active, "
            + "    operation, "
            + "    version_id "
            + "FROM notenode_history "
            + "WHERE notenode_id = :notenode_id "
            + "ORDER BY create_date DESC, id", nativeQuery = true)
    List<NoteNodeHistory> findAllByNoteNodeId(@Param("notenode_id") UUID notenodeId);
}
