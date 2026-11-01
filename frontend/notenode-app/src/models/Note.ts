export interface Note {
  id: string | null; // Primary Key (string)
  title: string; // Title of the note
  content: string; // Content of the note
  parentNotenodeId?: string; // Parent node ID (optional, string)
  createDate: string | null; // Creation date (ISO format string)
  active: boolean; // Active flag
  /**
   * P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5, your words "Both", "use revision", "json", "start at zero"):
   * the row's own write counter, read from `note.revision` and carried back on every write this app makes.
   *
   * WHAT IT IS FOR. Every write on this table names the counter it writes from, and the backend refuses a write whose
   * number is not the one the row carries: two windows on one note, and the second save is refused instead of winning.
   * So this member is not bookkeeping - a row the app holds WITHOUT its counter is a row the app cannot save, rename,
   * move, delete or restore, and the refusal would be a sentence about a number the browser never read.
   *
   * WHY IT IS REQUIRED AND NOT OPTIONAL. An optional member is a member a caller can forget to carry, and the failure
   * it forgets into is the exact overwrite this piece exists to stop. `src/models/NoteSearchResult.ts` inherits it, so
   * a hit picked out of the search dropdown carries it too and can be opened AND saved.
   *
   * IT COUNTS FROM 0 (your answer "start at zero"), and a row this app created starts there too: the create answers the
   * new row with 0 whatever the body named. This is NOT the history tables' `version_id`, which is a link to the
   * previous saved copy of a row - same word, two meanings, two tables (`setup/sql/p5_17_revisionOnNoteAndNode.SQL`
   * spells the difference out).
   */
  revision: number; // P5.7 write counter, counting from 0

  /**
   * THE PIECE "EVERY WRITE NAMES ITS CALLER" (2026-10-30, docs/P5-PLAN.md section 2 item 28, your word "C": both tables,
   * the login name, every write case). Who last wrote this row through this application, and when - the two keys every
   * note body of this application carries (`note.last_changed_by`, `note.last_changed_at`, added to the note table by
   * `setup/sql/p5_19_restoreVersionWhoAndWhen.SQL`).
   *
   * WHAT CHANGED WHEN THIS PIECE RE-TYPED THIS COMMENT. It used to say "who last restored a saved version into this row",
   * which was the truth when the version restore was the only writer of these columns and is FALSE today: the create, the
   * save, the rename, the move, the marking delete and the un-marking restore all stamp them
   * (`backend/.../service/NoteService.java`), on both tables. So the pair means **last written by, at** - nothing more.
   *
   * AND THE FACT THAT IS NOT IN THESE TWO KEYS, which is your ruling 4 of 2026-10-30 ("the two facts stay visibly
   * different", your answer "4b"): who brought an old saved version back, and when, is recorded in its own table
   * (`note_restore`) and answered by its own address (`GET /notesVersionRestores/{noteId}`), because an ordinary save
   * after a restore overwrites `lastChangedBy` and would otherwise swallow the restore. Read the saved-copies list and
   * these two keys as two different accounts of the same row: the list says what states exist and when they were saved
   * (no author - six database triggers write them and a trigger never sees an HTTP caller); these two keys say who last
   * wrote the live row; `note_restore` says who moved an old state back into it.
   *
   * WHY OPTIONAL AND NOT REQUIRED, where `revision` above is required. `revision` is a member a write must carry or the
   * write is refused; these two are members no write of this app carries at all - the server reads the who out of the
   * credentials, never out of a body - and a note nobody has ever written through a signed request answers them as null.
   * They are declared for what the ANSWER carries. `api/revisionAdoption.ts`'s `carriedStamp` is what puts them on the
   * row the client keeps after a write, and `features/changeAttribution/changeLabels.ts` is what prints them.
   */
  lastChangedBy?: string | null; // who last wrote this row through this app - ANY write, not one kind - or null
  lastChangedAt?: string | null; // when that write landed, as the server wrote it, or null
}
