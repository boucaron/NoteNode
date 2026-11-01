package com.notenode.backend.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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
 * RE-POINTED AT P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3), on the section 3 rule that a written reading a
 * measurement disproves is corrected as you go. Two sentences above this one are no longer true. The twin no longer
 * "orders by the date alone": it breaks its ties by the row identifier too, because a paged read asks for rows 0-49 and
 * then 50-99 and an order that is not total lets one row answer on both pages or on neither - so the difference this
 * paragraph names is closed. And "ONE QUERY" is now two statements: the page below, and an explicit count over the same
 * filter, so the number of saved states is written in this file instead of being produced by a rewrite of the page.
 *
 * WHAT THIS INTERFACE ALSO CARRIES, SAID OUT LOUD: it extends the framework's ordinary repository, so it inherits save
 * and delete methods even though nothing in this application calls them and nothing should. The history rows belong to
 * the database's own triggers, and a piece that let this application write them would be writing a second, competing
 * account of the same history. Narrowing the interface to a read-only one is a change of its own, on the user's word,
 * not a line to slip into this piece.
 */
@Repository
public interface NoteNodeHistoryRepository extends JpaRepository<NoteNodeHistory, UUID> {

    /**
     * P5.10 (2026-10-29): a PAGE of one folder's saved states, newest first, with the number of saved states carried
     * beside them. The count query repeats this filter and asks it for one number.
     *
     * P5.1 ROW 5 COMMIT 8 (2026-11-01, section 3.7 Q4 and the four asks of section 14, your words "1. Keep it / 2. Yes /
     * 3. Yes" following the recommendations): the folder twin now inherits its subject's owner too, in the same shape as
     * {@link NoteHistoryRepository#findAllByNoteId} - {@code EXISTS} over {@code notenode}, {@code n.owner_id = :caller},
     * no new column on {@code notenode_history}.
     *
     * THE HONEST HALF OF THIS ONE, said because it is the one of the three reads whose leak was NOT measured. 0.9
     * (`C:/msys64/tmp/p6_r82_out.txt`) found this address answering nothing foreign, and wrote the reason itself: "no
     * folder in this database is owned by `notenodeallowed`" - measured again just now (`p6_r92_out.txt`: 8 folders,
     * every one `notenodedemo`). So this filter closes a door this database happens not to have open yet, and the proof
     * it closes is the rule test and the live reading of the statement against the tables, not a leak this pair of
     * accounts could produce. A read filtered by luck is not a filtered read.
     *
     * THE ORPHANS, folder half: 12 of the 34 saved folder states describe a folder no longer in `notenode`, and under
     * inherit they answer nobody. No purge path, per the standing rule - they stay in the table unread.
     */
    @Query(value = "SELECT "
            + "    h.id, "
            + "    h.notenode_id, "
            + "    h.name, "
            + "    h.parent_id, "
            + "    h.create_date, "
            + "    h.active, "
            + "    h.operation, "
            + "    h.version_id "
            + "FROM notenode_history h "
            + "WHERE h.notenode_id = :notenode_id "
            + "AND EXISTS (SELECT 1 FROM notenode n WHERE n.id = h.notenode_id AND n.owner_id = :caller) "
            + "ORDER BY h.create_date DESC, h.id",
            countQuery = "SELECT count(*) FROM notenode_history h WHERE h.notenode_id = :notenode_id "
            + "AND EXISTS (SELECT 1 FROM notenode n WHERE n.id = h.notenode_id AND n.owner_id = :caller)",
            nativeQuery = true)
    Page<NoteNodeHistory> findAllByNoteNodeId(@Param("notenode_id") UUID notenodeId, Pageable pageable,
            @Param("caller") String callerLogin);
}
