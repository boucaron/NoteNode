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
 * The FOLDER half of this file's own name (Piece B, opened 2026-10-25: "let's do the folder-history read side").
 * The file has been named for folder history since it was written and has held only the note interface until now,
 * so this is the interface the plan names: the shape `GET /notenodesHistory/{nodeId}` answers, row for row.
 *
 * IT IS THE ANSWER, NOT A TRANSLATION. Measured live on 2026-10-25 against the running backend after that address
 * was deployed: the eight keys below are exactly the eight the answer carries (`active`, `createDate`, `id`, `name`,
 * `notenodeId`, `operation`, `parentId`, `versionId`), in the order the answer names them once the JSON is read
 * sorted. Nothing here renames a column and nothing here adds one the backend does not send.
 *
 * THE ONE DIFFERENCE FROM `NoteHistory` ABOVE, AND IT IS A FACT ABOUT A FOLDER: a folder has no text. The note row
 * carries a `title` and a `content`; the folder row carries a `name`, its parent, its active flag, the operation
 * that wrote it and the link to the row that replaced it, and NOTHING that could be previewed. That is the whole
 * reason the reused History dialog shows a folder differently from a note, and it is what the ruling on this piece
 * answered.
 *
 * `versionId` is the column's own name, spelled as the note answer already spells it. The link points FORWARD: the
 * newest row carries none and every older row names the row that replaced it (measured live on 2026-10-25, and it
 * corrected an earlier sentence that had this backwards).
 *
 * `parentId` is optional because the root folder has no parent: the backend answers that field as `null`, which the
 * `?` covers together with an absent key.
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
 * THE THIRD SHAPE THIS FILE HOLDS, and the one this application had no way to ask for until 2026-10-30: one entry of
 * `public.note_restore`, answered by `GET /notesVersionRestores/{noteId}` (backend
 * `controller/NoteRestoreHistoryController`, opened on your word "4b", docs/P5-PLAN.md section 2 item 28).
 *
 * WHY IT IS A SHAPE OF ITS OWN AND NOT A FIELD ADDED TO `NoteHistory`. A saved version and the act of bringing one back
 * are two different facts written by two different mechanisms: the saved copies are written by six postgres triggers,
 * which never see an HTTP caller and therefore carry NO AUTHOR, while a restore event is written by the application
 * itself out of the credentials of the request that did it (`backend/.../service/CallerLogin`). Your ruling 4 of
 * 2026-10-30 - "the two facts stay visibly different" - is what this interface exists to keep visible: folding a restore
 * into a history row would either invent an author for a trigger-written row or lose the one the record names.
 *
 * THE FIVE KEYS ARE THE FIVE COLUMNS OF THE TABLE, read out of `backend/.../model/NoteRestore.java` and the live
 * statement in `backend/.../repository/NoteRestoreRepository.java`, not typed from memory. No `title` and no `content`:
 * the text that was brought back is the saved version's own, and it is readable from `NoteHistory` by
 * `noteHistoryId`. Nothing here is optional except where the backend really answers null - which, for these five, is
 * nowhere: every column of `note_restore` is NOT NULL (`setup/sql/p5_19_restoreVersionWhoAndWhen.SQL`), and a restore
 * whose credentials named no user is refused before the row exists.
 *
 * `restoredAt` is a `timestamptz`, so it arrives WITH AN OFFSET (`2026-10-30T13:11:25.00086Z` on the live answer of
 * 2026-10-30), where the two history interfaces above answer naive local values with no offset. Which spelling arrived
 * is a fact about the column, and `features/history/formatHistoryDate.ts` reads the clock correctly on both - a naive
 * value as the wall clock it spells, an offset value as the local reading of that instant.
 */
export interface NoteRestoreEvent {
  id: string; // The restore event's own identifier (`note_restore.id`)
  noteId: string; // The note whose row was rewritten
  noteHistoryId: string; // The saved state that was chosen (`note_history.id`) - the SOURCE of the text brought back
  restoredBy: string; // Whose credentials made it happen: `preferred_username`, falling back to the token's `sub`
  restoredAt: string; // The moment the old text was written back, as the database stored it (offset carried)
}
