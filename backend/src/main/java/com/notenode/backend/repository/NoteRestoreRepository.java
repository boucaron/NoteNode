package com.notenode.backend.repository;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.notenode.backend.model.NoteRestore;

/**
 * P5.4 row 8 (2026-10-30): the one writer of, and the one read of, {@code public.note_restore} - the record of who
 * brought an old saved version of a note back
 * ({@link com.notenode.backend.service.NoteVersionRestoreService},
 * {@link com.notenode.backend.model.NoteRestore}).
 *
 * WHAT IS WRITTEN HERE AND WHAT IS NOT. The write is a single {@code save} of one row built by that service - no
 * bulk statement, because a restore event is one row and nothing about it is derived from other rows. There is no
 * update statement and no delete statement on purpose: a restore event is a fact of the past, and this application
 * has no path that edits or purges a fact of the past (your ruling of 2026-10-25, kept by row 7's "So no purge").
 *
 * THE ONE READ, and the honest sentence about it: {@link #findRestoresOfNote} answers one note's restore events,
 * newest first, a page at a time - the read {@code setup/sql/p5_19_restoreVersionWhoAndWhen.SQL}'s
 * {@code idx_note_restore_note_id} exists for. NO ADDRESS OF THIS APPLICATION CALLS IT TODAY. No ruling of row 8
 * opened a read of this table (your answer 3 named one new address, the write), so the query stands here as the
 * shape the read will take when a screen asks for it, and its own test
 * ({@code src/test/java/com/notenode/backend/service/NoteVersionRestoreServiceTest}) is its only caller. That is
 * written down rather than left for a reader to discover, because "a table nothing reads" is the kind of thing this
 * phase has spent its other rungs naming.
 *
 * WHY THE ORDER IS WRITTEN OUT IN THE QUERY, like every other paged read of this application: newest restore first,
 * ties broken by the row identifier so the order is total and a page boundary cannot repeat or skip a row. A caller's
 * own sort is refused before it reaches here, by {@code web/Paging} - the same rule the note list, the two history
 * lists, the trash lists and the attachment list already hold.
 */
@Repository
public interface NoteRestoreRepository extends JpaRepository<NoteRestore, UUID> {

    /**
     * P5.1 ROW 5 COMMIT 8 (2026-11-01, section 3.7 Q4 and section 14's four asks): this read inherits its subject's
     * owner the way the two history twins above do. `note_restore` carries no owner column and never will under the
     * inherit ruling - it carries {@code restored_by}, which is WHO did a restore, not WHO MAY see it - so the only way
     * this read can be filtered is through the note the restore event describes.
     *
     * THIS ONE WAS MEASURED OPEN. 0.9 (`C:/msys64/tmp/p6_r82_out.txt`): {@code GET /api/notesVersionRestores/
     * b84e27e5-…} answered **2 restore events of another account's note**, and the table agreed - both rows of
     * `note_restore` describe a note owned by `notenodeallowed`, and the caller reading them was `notenodedemo`.
     *
     * ONE SENTENCE IN THE HEADER ABOVE IS NO LONGER TRUE, corrected forward rather than rewritten: it says NO ADDRESS OF
     * THIS APPLICATION CALLS this read. It does - {@code NoteRestoreHistoryController} answers
     * {@code GET /notesVersionRestores/{noteId}}, opened by row 8's own ruling and measured live at the two stops that
     * read this leak. What that paragraph got right is the half that still matters: this repository writes nothing, and a
     * fact of the past is not edited or purged here.
     */
    @Query(value = "SELECT r.id, r.note_id, r.note_history_id, r.restored_by, r.restored_at "
            + "FROM note_restore r "
            + "WHERE r.note_id = :note_id "
            + "AND EXISTS (SELECT 1 FROM note n WHERE n.id = r.note_id AND n.owner_id = :caller) "
            + "ORDER BY r.restored_at DESC, r.id",
            countQuery = "SELECT count(*) FROM note_restore r WHERE r.note_id = :note_id "
            + "AND EXISTS (SELECT 1 FROM note n WHERE n.id = r.note_id AND n.owner_id = :caller)",
            nativeQuery = true)
    Page<NoteRestore> findRestoresOfNote(@Param("note_id") UUID noteId, Pageable pageable,
            @Param("caller") String callerLogin);
}
