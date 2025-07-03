package com.notenode.backend.repository;


import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;



import com.notenode.backend.model.NoteHistory;

@Repository
public interface NoteHistoryRepository extends JpaRepository<NoteHistory, UUID> {

    @Query(value = "SELECT \r\n" + //
                "    id,\r\n" + //
                "    note_id,\r\n" + //
                "    title,\r\n" + //
                "    content,\r\n" + //
                "    parent_notenode_id,\r\n" + //
                "    create_date,\r\n" + //
                "    operation,\r\n" + //
                "    version_id,\r\n" + //
                "    active\r\n" + //
                "FROM note_history\r\n" + //
                "WHERE note_id = :note_id\r\n" + // 
                "ORDER BY create_date DESC;\r\n" + //
                "", nativeQuery = true)
    List<NoteHistory> findAllByNoteId(@Param("note_id") UUID noteId);
}
