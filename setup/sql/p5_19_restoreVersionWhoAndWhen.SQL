-- ---------------------------------------------------------------------------
-- setup/sql/p5_19_restoreVersionWhoAndWhen.SQL
--
-- WHAT IT DOES, in one line. It gives this application a place to record WHO brought an old saved version of a
-- note back into the note row and WHEN, in two shapes: one row per restore event in its own table, and the last one
-- of them written on the note row itself. That is row 8 of docs/P5-PLAN.md section 6 (`P5.4`, "bring back a saved
-- version of a note, and record who changed it"), opened on your word of 2026-10-30 ("Start 8 in the next session")
-- and shaped by your seven answers of the same day, 2026-10-30: a restore REWRITES the note row (answer 1), the who is recorded
-- now so it is readable when the multi-user work arrives (answer 2), a NEW address answers it (answer 3), the shape
-- is this file's Shape A (answer 3 of the five asks this row then needed).
--
-- THE TWO THINGS IT ADDS, and nothing else:
--     public.note_restore                    a new table, one row per restore event
--     public.note.last_changed_by            varchar(255), nullable
--     public.note.last_changed_at            timestamptz,    nullable
--
-- WHY A TABLE AND NOT A COLUMN ON note_history. The who this row records comes from the credentials the caller
-- arrived with - the name `service/CallerLogin` reads out of them (your answer 1 of this row: `login`, which is the
-- token's `preferred_username`, falling back to its `sub`). The saved states in `note_history` are NOT written by
-- the application: six trigger bodies owned by the `postgres` role copy them
-- (`p5_13_historyChainOneTarget.SQL`, `p5_15_historyCarriesItsRowsOwnActive.SQL`), and a database trigger never
-- sees an HTTP caller. A who-column on `note_history` would therefore have to be stamped afterwards, onto a row the
-- application did not write, by a query that first has to GUESS which row the trigger just made (the chain's own tie
-- rule, `ORDER BY create_date DESC, id DESC LIMIT 1`, is a race waiting to be lost). This table names the row it is
-- about out loud: the saved state is the identifier the request carries in its path, so no guess and no race is
-- involved. This file touches NO trigger body.
--
-- WHY THE TWO COLUMNS ON note BESIDE THE TABLE. `note_restore` answers "every restore this note has had, oldest to
-- newest, with a name and a moment beside each". The two columns answer the question a reader of one note asks most
-- often - "was the text I am looking at brought back from an old version, by whom, when" - without reading the
-- history of events. They are the SAME fact held at the row, which is why they are nullable and why nothing about
-- them is defaulted: a note nobody has ever restored answers empty for both, and that empty is the truth.
--
-- WHAT WRITES THEM TODAY, spelled out because the name says more than the current code does: the version-restore
-- path (`service/NoteVersionRestoreService`, `repository/NoteRepository#restoreVersionRow`) is the ONLY write in this
-- application that stamps them, so `last_changed_by` means "who last rewrote this row's TEXT from a saved version".
-- The five other writes on `note` - the save (`editNoteRow`), the rename, the move, the marking delete and the
-- un-marking restore - do not stamp it, and a note edited by the ordinary save keeps whatever its last restore left
-- there or NULL. Closing that gap is row 10 (`P5.1`, ownership arriving for every table at once), where the name
-- becomes load-bearing rather than informative; it is named in docs/P5-PLAN.md rather than fixed here. Say the word
-- and the five statements gain the same two values, which costs four more statements, their tests, and no new table.
--
-- WHY `restored_by` IS NOT NULL AND THE TWO NOTE COLUMNS ARE. A restore event without a name is not a restore
-- record: the whole point of the row is the name, so the application refuses a version restore whose credentials
-- name no user instead of writing an empty one (see `service/CallerLogin`, 401). A note row with no restore ever
-- is a normal note row, and a NOT NULL there would be a column every other write path of this application would
-- have to invent a value for.
--
-- WHY BOTH FOREIGN KEYS ARE `NO ACTION`, the same ruling row 7's `p5_18_attachmentLinksOnNotes.SQL` carries. This
-- application has NO hard-delete path and NO purge - your ruling of 2026-10-25, kept by row 7's "So no purge" - so a
-- cascade could never be reached by the application and would only be a way for a hand-run DELETE to erase restore
-- records without saying so. A restore record is history: it outlives the note's next edit by design, and it is
-- never edited. The keys still hold, so a record naming a note or a saved state the database does not have is
-- refused at the write.
--
-- WHY THE ROW IDENTIFIER IS ITS OWN, where `note_attachment` has none. One note-and-file pair is one fact that
-- happens once, so its two columns ARE its key. A note can be restored to the same saved state many times, and each
-- of those is a different event with a different moment; a primary key on (note_id, note_history_id) would refuse
-- the second one, which is a lie about what happened. So the row has its own id, `gen_random_uuid()` exactly as
-- `note_history.id` and `notenode_attachments.id` get theirs.
--
-- WHY NO COUNTER ON THIS TABLE, your answer 4 of this row: a restore is judged by the note row's own `revision`
-- (`service/RevisionGuard`, `repository/NoteRepository#restoreVersionRow`), which rises by one when the restore
-- writes. A second number here would describe a write the first number already judged - and `note.revision` beside
-- `note_history.version_id` is already this schema's one case of "same word, two meanings, two tables", named in
-- `p5_17_revisionOnNoteAndNode.SQL` and in `src/models/Note.ts`. This table adds no third.
--
-- WHAT IT DOES NOT DO: no trigger, no history row, no edit of any stored value. `note_history` keeps every row it
-- has and its six trigger bodies are untouched; no note row's title, content, parent, active flag or counter is
-- changed here; the new columns land on the rows already there as NULL, which `DEFAULT`-free `ADD COLUMN` does
-- without rewriting a value.
--
-- WHO MAY APPLY IT, measured and not assumed - the same wall `p5_15`, `p5_17` and `p5_18` record. The only role this
-- work can reach with credentials it is allowed to read answers `current_user = notenode`, `rolsuper = false`,
-- `has_schema_privilege('notenode','public','CREATE') = false`, and `pg_tables` shows every table of this schema
-- owned by `postgres`. `CREATE TABLE` in `public` and `ALTER TABLE public.note` both need CREATE on the schema, so
-- this file is applied by the owner's own hand, in the role `setup/sql/script.bat` already uses:
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f setup\sql\p5_19_restoreVersionWhoAndWhen.SQL
--
-- Run it BEFORE the backend is restarted: `spring.jpa.hibernate.ddl-auto: validate`
-- (`backend/src/main/resources/application.yaml:70`) refuses to boot over a table the entity maps and does not
-- exist, and over two mapped columns that are not there - the same ordering row 7 had to keep.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.note_restore (
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    note_id UUID NOT NULL,
    note_history_id UUID NOT NULL,
    restored_by VARCHAR(255) NOT NULL,
    restored_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_note_restore PRIMARY KEY (id),

    CONSTRAINT fk_note_restore_note
        FOREIGN KEY (note_id) REFERENCES public.note (id)
        ON UPDATE NO ACTION ON DELETE NO ACTION,

    CONSTRAINT fk_note_restore_history
        FOREIGN KEY (note_history_id) REFERENCES public.note_history (id)
        ON UPDATE NO ACTION ON DELETE NO ACTION
);

COMMENT ON TABLE public.note_restore IS
    'Who brought an old saved version of a note back into the note row, and when. One row per restore event: a note '
    'restored to the same saved state twice is two rows. Written by the version-restore path alone, never edited, '
    'never purged.';

COMMENT ON COLUMN public.note_restore.note_id IS
    'The note whose row was rewritten. A foreign key to public.note, NO ACTION: a restore record outlives the note''s '
    'next edit, and this application has no hard delete that could reach it.';

COMMENT ON COLUMN public.note_restore.note_history_id IS
    'The saved state that was chosen, a foreign key to public.note_history. It names the SOURCE of the text, not the '
    'history row the restore itself left behind - that row is written by the after_note_update trigger and carries no '
    'name, because a trigger never sees an HTTP caller.';

COMMENT ON COLUMN public.note_restore.restored_by IS
    'The caller who did it, read out of the credentials that request arrived with: the token''s preferred_username, '
    'or its sub when the token names no preferred_username. NOT an owner and NOT a permission - the owner column on '
    'note and notenode is row 10 (P5.1) and arrives for every table at once there.';

COMMENT ON COLUMN public.note_restore.restored_at IS
    'When the restore wrote. It is not the saved state''s date (that is note_history.create_date, the moment the text '
    'was saved) and not the note''s create_date: it is the moment the old text was written back.';

-- THE TWO READS A RECORD TABLE NEEDS, neither of which the primary key can answer:
-- every restore of one note (newest first), and every note this saved state was restored into.
CREATE INDEX IF NOT EXISTS idx_note_restore_note_id
    ON public.note_restore (note_id, restored_at DESC);

CREATE INDEX IF NOT EXISTS idx_note_restore_note_history_id
    ON public.note_restore (note_history_id);

-- The application's own role needs the four rights, as `p5_18` grants them on its own table. It cannot write them
-- for itself: it holds no CREATE on `public`, and a table it may not create is a table it cannot be granted on.
GRANT SELECT, INSERT, UPDATE, DELETE
    ON public.note_restore
    TO notenode;

-- THE TWO COLUMNS ON THE NOTE ROW. Nullable on purpose, and named for what writes them - read the paragraph above
-- this file's first CREATE, under "WHAT WRITES THEM TODAY".
ALTER TABLE public.note
    ADD COLUMN IF NOT EXISTS last_changed_by VARCHAR(255);

ALTER TABLE public.note
    ADD COLUMN IF NOT EXISTS last_changed_at TIMESTAMPTZ;

COMMENT ON COLUMN public.note.last_changed_by IS
    'Who last rewrote this row''s text from a saved version - the same name note_restore.restored_by carries, kept at '
    'the row so reading one note does not have to read the event table. NULL means no version restore has ever written '
    'this row. The ordinary save, rename, move, mark and un-mark do NOT stamp it, and that gap is named, not hidden.';

COMMENT ON COLUMN public.note.last_changed_at IS
    'When that rewrite happened. NOT create_date (the moment the row was created) and NOT a counter of anything.';

-- ---------------------------------------------------------------------------
-- THE MEASUREMENTS, SELECT only, run by the file itself so the apply answers its own shape. Every number below is
-- what a brand-new apply must answer; anything else means the file did not land whole.
-- ---------------------------------------------------------------------------

SELECT 'note_restore rows (must be 0: nothing has restored a version yet)' AS measurement,
       COUNT(*) AS number
  FROM public.note_restore
UNION ALL
SELECT 'note_restore indexes (primary key plus the two reads above)', COUNT(*)
  FROM pg_indexes
 WHERE tablename = 'note_restore'
UNION ALL
SELECT 'note_restore foreign keys, confdeltype a = NO ACTION (must be 2)', COUNT(*)
  FROM pg_constraint
 WHERE conrelid = 'public.note_restore'::regclass
   AND contype = 'f'
UNION ALL
SELECT 'note columns named last_changed_by or last_changed_at (must be 2)', COUNT(*)
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND table_name = 'note'
   AND column_name IN ('last_changed_by', 'last_changed_at')
UNION ALL
SELECT 'note rows whose last_changed_by is still NULL (must equal the note count)', COUNT(*)
  FROM public.note
 WHERE last_changed_by IS NULL
UNION ALL
SELECT 'trigger bodies still in the database (must be 6, untouched by this file)', COUNT(*)
  FROM pg_proc
 WHERE proname IN ('insert_note_history_on_insert', 'insert_note_history_on_update',
                   'insert_note_history_on_delete', 'insert_notenode_history_on_insert',
                   'insert_notenode_history_on_update', 'insert_notenode_history_on_delete');

-- The one file-level answer, so the rights can be looked at and not only counted.
SELECT table_name, privilege_type
  FROM information_schema.role_table_grants
 WHERE grantee = 'notenode'
   AND table_name IN ('note_restore', 'note')
 ORDER BY table_name, privilege_type;
