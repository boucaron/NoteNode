-- ---------------------------------------------------------------------------
-- setup/sql/p5_20_everyWriteNamesItsCaller.SQL
--
-- WHAT IT DOES, in one line. It gives the FOLDER table the two columns the note table already has, so that "who last
-- changed this row, and when" means the same thing on both tables of this application's tree. That is section 2 item
-- 28 of docs/P5-PLAN.md, ruled on your word of 2026-10-30 as option (C) - both tables in one pass, the login name,
-- both places on the screen, every write case - and it is half one of that ruling: the server half.
--
-- WHAT IT ADDS, and nothing else:
--     public.notenode.last_changed_by   varchar(255), nullable
--     public.notenode.last_changed_at   timestamptz,    nullable
--
-- WHY THE NOTE TABLE IS NOT TOUCHED HERE. `public.note` gained exactly these two columns in
-- `setup/sql/p5_19_restoreVersionWhoAndWhen.SQL`, and that file's own measurements read them as present. A second
-- file adding a column that already exists would be a file that looks like it changed something and changed nothing,
-- so this one says out loud which half it is: the folder half. Read `p5_19` for the who and the when themselves -
-- what the name is, where it comes from, why it is nullable on a subject row and NOT NULL on a restore record.
--
-- WHY BOTH TABLES IN ONE PASS, which is your answer 1 of the four this ruling needed. A folder is renamed, moved,
-- marked inactive and brought back by the same family of guarded writes a note is (the three statements in
-- `repository/NoteNodeRepository` beside the five in `repository/NoteRepository`), and a who-column on one table and
-- not the other means the same words mean two things in one schema. This schema has been caught making that mistake
-- once already - `revision` on a row beside `version_id` in the history chain, named in
-- `setup/sql/p5_17_revisionOnNoteAndNode.SQL` and in `src/models/Note.ts` - so the two tables are kept agreeing here
-- rather than later. Attachments keep today's shape, on row 7's ruling of 2026-10-30 ("attachments keep today's
-- shape"): no who is added to `notenode_attachments` or to `note_attachment` by this file or by the code that follows
-- it.
--
-- WHY NULLABLE, AND WHY NOTHING IS DEFAULTED AND NOTHING IS BACKFILLED. Not one row of either table has ever had a
-- caller's name stored on it by an ordinary write - measured on the live database 2026-10-30: 13 note rows, ONE
-- carrying a name (the version restore your own browser made) and 12 answering empty, and no folder row carrying a
-- name at all. A default would invent a name for rows nobody named, and a backfill would invent one out of nothing;
-- an empty pair of columns on a row this application has not written since this code exists is the truth, and it is
-- the answer every list of this application will print as "nobody recorded" until the row is written again.
--
-- WHY NO COUNTER, NO DELETED FLAG, NO OWNER. The write counter is `revision`, added to both tables by `p5_17`, and
-- this file adds no third number - the ruling row 7 kept for its link table applies here too. An owner column is row
-- 10 (`P5.1`), where a name starts FILTERING reads and not merely describing a write; the two columns here describe
-- who performed one action and grant nothing, and `service/CallerLogin` is the only place a name is read out of a
-- caller's credentials.
--
-- WHAT IT DOES NOT DO. No trigger, no history row, no edit of a stored value. The six history trigger bodies
-- (`insert_note_history_on_insert`, `insert_note_history_on_update`, `insert_note_history_on_delete` on the note
-- table and the same three on the folder table) are untouched and are re-counted by this file's own measurements;
-- `note_restore` is untouched, so the record of "text brought back from an old version" stays its own separate
-- record beside "last changed by", exactly as your answer 4 of this ruling asked. `public.note` is not touched. No
-- row's title, content, parent, active flag or counter moves.
--
-- WHO MAY APPLY IT, measured and not assumed - the same wall `p5_15`, `p5_17`, `p5_18` and `p5_19` record. The only
-- role this work can reach with credentials it is allowed to read answers `current_user = notenode`,
-- `rolsuper = false`, `has_schema_privilege('notenode','public','CREATE') = false`, and `pg_tables` shows every table
-- of this schema owned by `postgres`. `ALTER TABLE public.notenode` needs the table's own rights and CREATE on the
-- schema, so this file is applied by the owner's own hand, in the role `setup/sql/script.bat` already uses:
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f setup\sql\p5_20_everyWriteNamesItsCaller.SQL
--
-- The SAME command by ABSOLUTE path, which runs from any directory (and the path an msys shell spells
-- /c/msys64/home/admin/github/boucaron/NoteNode/setup/sql/p5_20_everyWriteNamesItsCaller.SQL):
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p5_20_everyWriteNamesItsCaller.SQL
--
-- Run it BEFORE the backend is restarted, for the reason `p5_19` gives: `spring.jpa.hibernate.ddl-auto: validate`
-- (`backend/src/main/resources/application.yaml:70`) refuses to boot over columns the entities map and the database
-- does not have - and `model/NoteNode` maps both of these.
-- ---------------------------------------------------------------------------

ALTER TABLE public.notenode
    ADD COLUMN IF NOT EXISTS last_changed_by VARCHAR(255);

ALTER TABLE public.notenode
    ADD COLUMN IF NOT EXISTS last_changed_at TIMESTAMPTZ;

COMMENT ON COLUMN public.notenode.last_changed_by IS
    'Who last wrote this folder row, whatever that write was: the create, the rename, the marking delete, the '
    'un-marking restore or a move. Read out of the credentials that request arrived with - preferred_username, or the '
    'token''s sub when no login name is spelled - by service/CallerLogin, the one place a name is read. NOT an owner '
    'and NOT a permission: the owner column on note and notenode is row 10 (P5.1). NULL means no write of this '
    'application has named a caller for this row since the column existed.';

COMMENT ON COLUMN public.notenode.last_changed_at IS
    'When that write landed, in the server''s own clock and with its zone. It is not create_date (the moment the row '
    'was made) and not revision (a counter, not a moment). The version-restore path stamps the same pair on the note '
    'row it rewrites, and it keeps its own separate record in note_restore beside it.';

-- THE MEASUREMENTS, SELECT only, run by the file itself so the apply answers its own shape. Every number below is
-- what a brand-new apply must answer; anything else means the file did not land whole.
SELECT 'notenode columns named last_changed_by or last_changed_at (must be 2)' AS measurement,
       COUNT(*) AS number
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND table_name = 'notenode'
   AND column_name IN ('last_changed_by', 'last_changed_at')
UNION ALL
SELECT 'notenode rows whose last_changed_by is still NULL (must equal the notenode count)', COUNT(*)
  FROM public.notenode
 WHERE last_changed_by IS NULL
UNION ALL
SELECT 'notenode rows in total (the two numbers above must match)', COUNT(*)
  FROM public.notenode
UNION ALL
SELECT 'note columns named last_changed_by or last_changed_at (must still be 2, p5_19 added them)', COUNT(*)
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND table_name = 'note'
   AND column_name IN ('last_changed_by', 'last_changed_at')
UNION ALL
SELECT 'note rows carrying a name (measured 1 before this code writes anything)', COUNT(*)
  FROM public.note
 WHERE last_changed_by IS NOT NULL
UNION ALL
SELECT 'note_restore rows (must still be 2: this file touches no restore record)', COUNT(*)
  FROM public.note_restore
UNION ALL
SELECT 'trigger bodies still in the database (must be 6, untouched by this file)', COUNT(*)
  FROM pg_proc
 WHERE proname IN ('insert_note_history_on_insert', 'insert_note_history_on_update',
                   'insert_note_history_on_delete', 'insert_notenode_history_on_insert',
                   'insert_notenode_history_on_update', 'insert_notenode_history_on_delete');

-- The rights the application's own role already holds on the folder table, listed so they can be looked at and not
-- only assumed: `ALTER TABLE` changes no grant, and a column the role may not write is a column that will fail at
-- the first save.
SELECT privilege_type
  FROM information_schema.role_table_grants
 WHERE grantee = 'notenode'
   AND table_name = 'notenode'
 ORDER BY privilege_type;
