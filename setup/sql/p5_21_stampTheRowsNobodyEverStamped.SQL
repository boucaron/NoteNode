-- ---------------------------------------------------------------------------
-- setup/sql/p5_21_stampTheRowsNobodyEverStamped.SQL
--
-- WHAT IT DOES, in one line. It writes a who-and-when onto the rows of `note` and `notenode` that have never had one -
-- the 9 note rows and 5 folder rows no signed write ever touched - using today's login name and the database's own
-- clock, so that every row of this application answers the same question with an answer instead of an empty pair.
--
-- THE RULING IT COMES FROM. docs/P5-ITEM26-STOP-20261101-1240.md "WHAT REMAINS" item 5, ASK 5 of that stop's own list,
-- your word `b` of 2026-11-01: "stamp them with today's user". MEASURED before writing this file, SELECT only
-- (C:/msys64/tmp/p5_r275_ask5_stamps.sql -> p5_r275_ask5_stamps_out.txt): 9 of 16 `note` rows and 5 of 7 `notenode`
-- rows answer NULL for `last_changed_by` and/or `last_changed_at`; 16 notes, 7 folders in total.
--
-- **THIS REVERSES A STANDING RULING, and says so instead of slipping past it.** Section 2 item 10 of docs/P5-PLAN.md,
-- and `setup/sql/p5_20_everyWriteNamesItsCaller.SQL` with it, ruled the opposite: no default, NO BACKFILL, "a row nobody
-- has ever touched through this application keeps answering 'nobody, never', which is the truth". Your `b` supersedes
-- that for these 14 rows. Nothing is rewritten here: item 10's own words stay in the plan and in `p5_20`'s header as
-- what they ruled on 2026-10-30, and the correction goes forward in docs/P5-PLAN.md, which is how every superseded
-- ruling in this repository has been handled.
--
-- WHAT IT CHANGES, and nothing else. Two UPDATEs, each guarded so running the file twice changes nothing the second
-- time:
--     public.note      -> last_changed_by = 'notenodedemo', last_changed_at = now()
--                          on the rows where either column is still NULL
--     public.notenode  -> the same two columns, the same rule
-- `id`, `title`, `content`, `name`, `parent_id`, `parent_notenode_id`, `active`, `revision`, `create_date` and every
-- attachment link are named in neither statement: no title moves, no parent moves, no row is marked deleted or
-- restored, no counter moves, nothing is created and nothing is deleted.
--
-- WHY 'notenodedemo'. It is the login this work has been using on the running stack since the baseline pairs were
-- taken (every `Properties` dialog read of 2026-11-01 prints it, and `service/CallerLogin` reads exactly this name out
-- of a caller's credentials). Your word was "today's user", and this is today's user. It is NOT the name of whoever
-- made those rows in 2026-10-17 / 2026-10-22 / 2026-10-28, because nothing stored ever recorded it and no source has
-- been invented: the honest reading is "the application's own login stamped this row on 2026-11-01", which is exactly
-- what the file does, and what section 5's entry says after it runs.
--
-- WHY now(), the DATABASE's clock, and not a Java-supplied value. `now()` is `timestamptz` from the server, the same
-- authority `create_date`'s ruling of 2026-11-01 gave the column's own DEFAULT: the database answers when, Java does
-- not get to name it.
--
-- WHAT LANDS THAT IS NOT THE STAMP - measured as owed, not assumed. Both tables carry the history chain of
-- `p5_13` / `p5_15`: `insert_note_history_on_insert`, `insert_note_history_on_update` and
-- `insert_note_history_on_delete` on `note`, the same three on `notenode`. An UPDATE of a subject row fires the UPDATE
-- trigger, so this file is EXPECTED to add one history row per stamped row - 9 on the note chain and 5 on the folder
-- chain, against the 104 `note_history` and 28 `notenode_history` rows measured standing 2026-11-01. THE TRIGGERS ARE
-- NOT DISABLED, and no `ALTER TABLE` is in this file: a backfill that hid itself from the history chain would be a
-- write this application's own record cannot see. The counts this file actually leaves behind are read out by its own
-- measurements below and carried into docs/P5-PLAN.md as measured, whatever they turn out to be.
--
-- WHAT THE SCREEN WILL SAY AFTERWARD, named before it happens. The notes table's title cell prints the stamp as hover
-- text and the `Properties` dialog prints who and when. 14 rows will read `notenodedemo` with a 2026-11-01 moment -
-- including rows last genuinely changed on 2026-10-17, 2026-10-22 and 2026-10-28 and rows this application never wrote
-- at all. That is the cost your `b` accepted, and it is the reason this file is one UPDATE pair with a guard rather
-- than a default on the columns: a default would stamp every FUTURE row a write never names, this stamps the 14 that
-- stand today and stops.
--
-- WHAT THIS FILE DOES NOT TOUCH. `create_date` stays as the 2026-11-01 ruling left it - the column's own DEFAULT
-- answers it on a create, the mapping sends nothing, and `p5row8scratch` (`b84e27e5-...`) keeps its NULL. Filling that
-- one row in would be a second ruling on the same column that already has two, and this file does not take it. No
-- `note_restore` row, no attachment row, no history row is edited, no trigger body is edited, no column is added, no
-- index is touched (ask 23's ruling `a` of 2026-11-01 left `active` and the four indexes exactly as they were).
--
-- WHO MAY APPLY IT. Measured 2026-11-01 (C:/msys64/tmp/p5_r276_ask5_privileges.sql -> p5_r276_ask5_privileges_out.txt):
-- `has_table_privilege('notenode','note','UPDATE') = t`, the same for `notenode`, `current_user = notenode` for the
-- credentials this work reads. So unlike `p5_15` to `p5_20`, which all need the schema owner because they ALTER tables,
-- this file writes ROWS ONLY and either hand can run it. It is still written in the `setup/sql` house shape and run by
-- the owner's hand, in the role `setup/sql/script.bat` already uses:
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p5_21_stampTheRowsNobodyEverStamped.SQL
--
-- ---------------------------------------------------------------------------
-- THE CHANGE ITSELF.

BEGIN;

-- The note half: the rows no signed write ever stamped.
UPDATE public.note
   SET last_changed_by = 'notenodedemo',
       last_changed_at = now()
 WHERE last_changed_by IS NULL
    OR last_changed_at IS NULL;

-- The folder half: the same rule on the same two columns of the other table.
UPDATE public.notenode
   SET last_changed_by = 'notenodedemo',
       last_changed_at = now()
 WHERE last_changed_by IS NULL
    OR last_changed_at IS NULL;

COMMIT;

-- ---------------------------------------------------------------------------
-- ITS OWN MEASUREMENTS, SELECT only, run after the UPDATEs by the same file.
-- Expected answers on the tree this file was written against (16 notes, 7 folders, 104 note_history, 28
-- notenode_history): the two UNSTAMPED counts both answer 0; the two history counts are expected to answer 113 and 33
-- (104 + 9, 28 + 5); `create_date` NULL is expected to answer 1, unmoved. Whatever the answers really are is carried
-- into docs/P5-PLAN.md as measured, including the history rows this file did not plan for.

SELECT 'notes left unstamped', count(*) FROM public.note      WHERE last_changed_by IS NULL OR last_changed_at IS NULL;
SELECT 'folders left unstamped', count(*) FROM public.notenode WHERE last_changed_by IS NULL OR last_changed_at IS NULL;
SELECT 'note rows',    count(*) FROM public.note;
SELECT 'notenode rows', count(*) FROM public.notenode;
SELECT 'note history rows',   count(*) FROM public.note_history;
SELECT 'notenode history rows', count(*) FROM public.notenode_history;
SELECT 'create_date still NULL', count(*) FROM public.note WHERE create_date IS NULL;
