export interface Note {
  id: string | null; // Primary Key (string)
  title: string; // Title of the note
  content: string; // Content of the note
  parentNotenodeId?: string; // Parent node ID (optional, string)
  createDate: string | null; // Creation date (ISO format string)
  active: boolean; // Active flag
  /**
   * P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5; owner rulings "Both", "use revision", "start at zero"):
   * the row's own write counter, read from `note.revision` and carried back on every write this app makes. Required,
   * not optional: every write names the counter it writes from and the backend refuses a write whose number is not the
   * row's (two windows, one note: the second save is refused, not winning), so a row held WITHOUT its counter cannot be
   * saved, renamed, moved, deleted or restored; an optional member could be forgotten and fail into the very overwrite
   * this stops. Counts from 0; an app-created row starts at 0 whatever the body named. NOT the history tables'
   * `version_id` (a link to the previous saved copy - same word, two tables; `setup/sql/p5_17_revisionOnNoteAndNode.SQL`
   * spells the difference out). `src/models/NoteSearchResult.ts` inherits it, so a search hit carries it too.
   */
  revision: number; // P5.7 write counter, counting from 0

  /**
   * P5.7 "every write names its caller" (2026-10-30, docs/P5-PLAN.md section 2 item 28; owner ruling "C": both tables,
   * the login name, every write case): who last wrote this row through this application, and when - columns
   * `note.last_changed_by` / `note.last_changed_at`, added by `setup/sql/p5_19_restoreVersionWhoAndWhen.SQL`. Re-typed
   * 2026-10-30: the pair used to mean "who last restored a version into this row"; create, save, rename, move, marking
   * delete and un-marking restore all stamp them (`backend/.../service/NoteService.java`), so they mean last written by,
   * at - nothing more. The restore fact is deliberately NOT here (owner ruling 4 of 2026-10-30, answer "4b", "the two
   * facts stay visibly different"): who restored and when lives in its own table (`note_restore`, answered by
   * `GET /notesVersionRestores/{noteId}`), because an ordinary save after a restore overwrites `lastChangedBy` and would
   * swallow the restore. Optional where `revision` above is required: no write of this app carries these - the server
   * reads the who out of the credentials, never a body - so a note never written through a signed request answers them
   * null; they are declared for what the answer carries. `api/revisionAdoption.ts`'s `carriedStamp` puts them on the
   * kept row after a write; `features/changeAttribution/changeLabels.ts` prints them.
   */
  lastChangedBy?: string | null; // who last wrote this row through this app - ANY write, not one kind - or null
  lastChangedAt?: string | null; // when that write landed, as the server wrote it, or null
}
