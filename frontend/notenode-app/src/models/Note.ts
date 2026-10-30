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
   * P5.4 row 8 (2026-10-30, docs/P5-PLAN.md section 6 row 8): who last rewrote this row's TEXT from a saved version, and
   * when - the two keys `GET`-and-`PATCH` note bodies carry since that piece (`note.last_changed_by` and
   * `note.last_changed_at`, `setup/sql/p5_19_restoreVersionWhoAndWhen.SQL`).
   *
   * WHY OPTIONAL AND NOT REQUIRED, where `revision` above is required. `revision` is a member a write must carry or the
   * write is refused; these two are members no write of this app carries at all - the server reads the who out of the
   * credentials, never out of a body - and a note nobody has ever restored answers them as null. Nothing on the screen
   * prints them today, so they are declared for what the ANSWER carries and not pretend to be something a caller must
   * bring.
   */
  lastChangedBy?: string | null; // who last restored a saved version into this row, null when none ever has
  lastChangedAt?: string | null; // when that restore wrote, null when none ever has
}
