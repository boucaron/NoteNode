export interface NoteHistory {
  id: string; // UUID for the note history entry
  noteId: string; // Foreign key for the note this history entry is associated with
  title: string; // Title of the note at this point in time
  content: string; // Content of the note at this point in time
  parentNotenodeId?: string; // Optional field for the parent note history entry
  createDate: string; // ISO 8601 string of the creation date for this history entry
  operation: string; // Operation performed (e.g., "create", "update", etc.)
  versionId?: string; // Optional field for the version ID of the history entry
  active: boolean; // Whether the note is active or not at this point in time
}

/**
 * Folder-history contract: the shape `GET /notenodesHistory/{nodeId}` answers, row for row (Piece B, 2026-10-25).
 * Measured live 2026-10-25: the eight keys below are exactly the eight the answer carries; nothing renames a column
 * and nothing adds one the backend does not send.
 *
 * A folder has no text: the row carries a `name` where the note carries `title` and `content` -- that is why the
 * reused History dialog shows a folder differently from a note (ruling on Piece B, 2026-10-25).
 *
 * `versionId` points FORWARD: the newest row carries none, every older row names the row that replaced it
 * (measured live 2026-10-25).
 *
 * `parentId` is optional because the backend answers `null` for the root folder; the `?` covers that and an absent key.
 */
export interface NoteNodeHistory {
  id: string; // UUID for this folder history row
  notenodeId: string; // The folder this row is about
  name: string; // The folder's name at this point in time
  parentId?: string; // The folder that held it at the moment the row was written, null for the root
  createDate: string; // Naive local timestamp of the moment the row was written, microseconds, no offset
  active: boolean; // Whether the folder was active at the moment the row was written
  operation: string; // The database operation that wrote the row: INSERT, UPDATE or DELETE
  versionId?: string; // The row that replaced this one, empty on the newest row
}

/**
 * One entry of `public.note_restore`, answered by `GET /notesVersionRestores/{noteId}` (backend
 * `controller/NoteRestoreHistoryController`, opened 2026-10-30 on the owner's word "4b",
 * docs/P5-PLAN.md section 2 item 28).
 *
 * Its own shape, not a field on `NoteHistory`: saved versions are written by six postgres triggers, which never see
 * an HTTP caller and carry no author, while a restore is written by the application from the request's credentials.
 * Ruling 4 of 2026-10-30 ("the two facts stay visibly different"): folding a restore into a history row would invent
 * an author for a trigger-written row or lose the one the record names.
 *
 * The five keys are the five columns of `note_restore` (`model/NoteRestore.java`,
 * `repository/NoteRestoreRepository.java`). No `title`/`content`: the restored text is the saved version's own,
 * readable from `NoteHistory` by `noteHistoryId`. Nothing is optional: every column is NOT NULL
 * (`setup/sql/p5_19_restoreVersionWhoAndWhen.SQL`), and a restore whose credentials named no user is refused before
 * the row exists.
 *
 * `restoredAt` is a `timestamptz`, so it arrives WITH an offset, while the two history interfaces above answer naive
 * local values; `features/history/formatHistoryDate.ts` reads the clock correctly on both.
 */
export interface NoteRestoreEvent {
  id: string; // The restore event's own identifier (`note_restore.id`)
  noteId: string; // The note whose row was rewritten
  noteHistoryId: string; // The saved state that was chosen (`note_history.id`) - the SOURCE of the text brought back
  restoredBy: string; // Whose credentials made it happen: `preferred_username`, falling back to the token's `sub`
  restoredAt: string; // The moment the old text was written back, as the database stored it (offset carried)
}
