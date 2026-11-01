-- ---------------------------------------------------------------------------
-- setup/sql/p5_26_createDateBecomesNotNull.SQL
--
-- WHAT IT DOES, in one line. It gives the ONE row of this database that carries no creation date its own creation
-- date, read out of that row's own history, and then makes `create_date` actually NOT NULL in the database - on
-- `note`, on `notenode`, and on the two history tables that already answer a date and already say they do in the Java
-- that maps them.
--
-- THE RULING IT COMES FROM. Your words of 2026-11-01 ~22:1x, recorded in docs/P5.1-PLAN.md section 10: ruling 2
-- ("Titles are unique per folder and per owner") closed the title question, and ruling 4 - **"Dates are mandatory:
-- fix the data and if needed the schema"** - closes the date one. This file is ruling 4. It is written here and it is
-- applied by your hand, exactly as `p5_23` was.
--
-- WHY THE DATA FIRST AND THE SCHEMA SECOND, in that order in one file. A `SET NOT NULL` against a table that holds a
-- NULL answers an error and changes nothing. Today `note` holds exactly one such row (`p6_r49_out.txt` block B:
-- `note.create_date` 1 NULL, `notenode.create_date` 0, `note_history` 0, `notenode_history` 0, and 18 / 7 / 137 / 40
-- rows beside those counts). So the backfill runs first, and the ALTER is what makes the backfilled shape permanent
-- rather than a repair that the next careless write undoes.
--
-- THE DATE IT GIVES THE DATELESS ROW, and it is read rather than invented. The row is
-- `b84e27e5-5270-4020-ac8a-4c7673d631c9` "p5row8scratch" (`notenodeallowed`'s, inside the ROOT, counter 8, marked
-- live). It is the only row of this database with no creation date, and it has one because it was created on
-- 2026-10-30 by a stack whose code did not know the column - `p5_22_activeBecomesNotNull.SQL:58` already recorded it:
-- "no change to `create_date` (`p5row8scratch` keeps its NULL date)". Your ruling now says it is mandatory, so it is
-- given the date the database already holds about it. `C:/msys64/tmp/p6_r48_the_dateless_row.sql` -> `p6_r48_out.txt`
-- block B read its ten history copies oldest first, and the oldest one is `operation = INSERT` at
-- **2026-10-30 14:04:57.382676** - the copy made by `after_note_insert` AT THE MOMENT THE ROW WAS MADE, which is the
-- definition of the moment this column wants. `p6_r58` re-read the live trigger body
-- (`pg_get_functiondef('insert_note_history_on_update')`, kept in `p6_r58_out.txt`) to prove the half that makes that
-- date honest: the history INSERT lists `note_id, title, content, parent_notenode_id, active, operation, version_id`
-- and DOES NOT list `create_date`, so the column's own `DEFAULT CURRENT_TIMESTAMP` answers it with the trigger's own
-- moment - a history copy is a statement about WHEN, not a copy of the subject row's date. `p6_r49_out.txt` block E
-- reads that against live rows: every newest history copy carries 2026-11-01 20:08:06 (the `p5_23` backfill's moment)
-- while the subject rows carry 2025-04-01, 2026-10-17, 2026-11-01 - `identical = f` six times out of six.
--
-- THE CANDIDATE THAT WAS NOT TAKEN, named because the choice is visible. The row's `last_changed_at` is
-- 2026-10-30 14:11:25.00086+01 - six minutes LATER than its own creation, and it is a different kind of fact: who
-- wrote last, not when the row was made. It is also a different type (`timestamp with time zone`, where `create_date`
-- is `timestamp without time zone`), so borrowing it would smuggle a session's offset into a column that has none.
-- "Now" would be a third candidate and is the worst of them: it would say this row was made today, which is false.
-- If you want a different date, say so before you run this file and it becomes that date with your word on it.
--
-- WHY THE ALTER IS SAFE FOR EVERY WRITE THIS APPLICATION MAKES, read off the shipped mapping rather than assumed. Both
-- subject models map the column `@Column(name = "create_date", insertable = false, updatable = false)` with
-- `@Generated(event = EventType.INSERT)` (`model/Note:49`, `model/NoteNode:39`, the 2026-11-01 re-type your word "(b)"
-- made), so the column is NOT IN THE INSERT AT ALL and the database's own `DEFAULT CURRENT_TIMESTAMP` answers it -
-- which `CreateDateComesFromTheDatabaseTest` pins, and which is the same default `information_schema` reports on all
-- four tables (`p6_r47_out.txt` block A: `is_nullable YES`, `column_default CURRENT_TIMESTAMP`, on `note`, `notenode`,
-- `note_history` and `notenode_history` alike). A NOT NULL on a column no INSERT names is a rule about the database's
-- own clock, and the clock answers every time. The two history models already declare `nullable = false` for that
-- column (`model/NoteHistory:31`, `model/NoteNodeHistory:75`) while the live schema says YES - so this file also makes
-- the schema agree with the Java that has been claiming it since the history tables were built. `ddl-auto: validate`
-- (`application.yaml:70`) is what `p5_22` passed unchanged when `active` became NOT NULL; the same is expected here and
-- it is named as a boot to READ rather than a fact to assume.
--
-- WHAT THIS FILE DOES NOT MAKE NOT NULL, and it is a question rather than a silence. `note.last_changed_at` and
-- `notenode.last_changed_at` are nullable in the live schema with NO default (`p6_r49_out.txt` block A) and carry zero
-- NULLs today (block B: 0 and 0, because `p5_20` / `p5_21` stamped every row and every write path has stamped its
-- caller since). "Dates are mandatory" plainly enough covers them. This file does not touch them, because the who-wrote
-- stamp and the creation date are different rulings and the second one has not been given. Say the word and a later
-- file adds two ALTERs; nothing in this one has to be redone to make room.
--
-- THE HISTORY THIS FILE CAUSES, named before it runs rather than found afterwards. The ALTERs write no history - an
-- ALTER is not an UPDATE of a row. **The backfill UPDATE does**: `after_note_update` is `FOR EACH ROW`
-- (`createSchema.SQL:539`), it fires for the one row being repaired, and it chains the previously-newest unchained
-- copy to the new one (`p6_r58_out.txt` read that chain statement out of the live function). Expected: `note_history`
-- 137 -> **138**, `note_history` rows describing `b84e27e5-...` 10 -> **11**, the new copy `operation = UPDATE`, and
-- `notenode_history` 40 UNMOVED (this file updates no folder row). `revision` is NOT touched by this file, so no
-- guarded write path of the application is raced and no counter moves. `version_id` on the one row that was the tip of
-- its chain moves - that is what a new copy does, and it is the same effect `p5_23`'s backfill had, three weeks ago,
-- at a larger scale.
--
-- WHO APPLIES IT - and it is not this work. Same wall as `p5_15` to `p5_23`: the role this work can reach answers
-- `current_user = notenode`, `rolsuper = false`, no CREATE in `public`, and every table here is owned by `postgres`.
-- Your hand, in the role `setup/sql/script.bat` uses:
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p5_26_createDateBecomesNotNull.SQL
--
-- No GRANT is written and none is needed: `notenode` already holds INSERT / SELECT / UPDATE / DELETE at table level on
-- all four tables, and a NOT NULL constraint is not a privilege.
--
-- ---------------------------------------------------------------------------
-- THE THREE QUESTIONS THIS HEADER POSES ARE NOW ANSWERED - the owner's words of 2026-11-01 ~23:0x, "recommended
-- choices", recorded forward in docs/P5.1-PLAN.md section 11 (0.6). This block is added forward and NOTHING above it
-- is rewritten: the questions stay where they were written, because a committed question is part of the record. The
-- statements below are UNCHANGED by these three answers - not one column, not one date, not one ALTER.
--   (i) THE DATE STAYS as this file reads it: each dateless row's own oldest note_history `INSERT` copy. `last_changed_at`
--       was not taken and "now" was not taken. Nothing in the UPDATE changes.
--  (ii) `last_changed_at` IS RULED MANDATORY, and NOT in this file. The two ALTERs (`note.last_changed_at`,
--       `notenode.last_changed_at`) belong to a later `setup/sql` file, written after the restart and after the proof
--       that a create writes a real owner - because `create_date` is a rule about the database's own clock (no INSERT
--       this application makes names it) while `last_changed_at` is a rule about every write path remembering to stamp
--       its caller, and that is exactly the thing the live stack is currently failing to do. This file touches neither
--       column and stays as written.
-- (iii) THE NUMBER 26 STAYS. `p5_24` and `p5_25` keep their numbers as committed text names them, and this file is
--       APPLIED BEFORE BOTH of them. The numbers record the order the names were received, not the order they run, and
--       the reordering is said in docs/P5.1-PLAN.md 0.6 rather than bought by renumbering committed text.
--
-- ---------------------------------------------------------------------------
-- THE CHANGE ITSELF.

BEGIN;

-- HALF ONE, THE DATA. One UPDATE, written as a rule and not as a hardcoded date, so it repairs whichever rows are
-- actually dateless and reads each one's own birth out of its own INSERT copy. A dateless row with no INSERT copy
-- under it is left NULL on purpose - the ALTER below then refuses it loudly, which is the honest answer to a row whose
-- beginning the database does not remember. Today there is exactly one dateless row and it has ten copies.
UPDATE public.note AS n
   SET create_date = (
           SELECT h.create_date
             FROM public.note_history h
            WHERE h.note_id = n.id
              AND h.operation = 'INSERT'
              AND h.create_date IS NOT NULL
            ORDER BY h.create_date ASC, h.id ASC
            LIMIT 1
       )
 WHERE n.create_date IS NULL;

-- HALF TWO, THE SCHEMA. The subject tables first, then the two history tables whose Java has claimed NOT NULL all
-- along. No DEFAULT is added: every one of these columns already carries `DEFAULT CURRENT_TIMESTAMP` (block A), and a
-- second default would be a second source for one fact.
ALTER TABLE public.note             ALTER COLUMN create_date SET NOT NULL;
ALTER TABLE public.notenode         ALTER COLUMN create_date SET NOT NULL;
ALTER TABLE public.note_history     ALTER COLUMN create_date SET NOT NULL;
ALTER TABLE public.notenode_history ALTER COLUMN create_date SET NOT NULL;

COMMIT;

-- ---------------------------------------------------------------------------
-- ITS OWN MEASUREMENTS, SELECT only, run after the transaction by the same file. Expected answers against the data
-- measured when it was written: `note` 18 rows and `notenode` 7 rows UNMOVED; **`create_date` NULL now 0 on all four
-- tables** (it was 1 / 0 / 0 / 0); `is_nullable` NO and `attnotnull` t on all four; `column_default` still
-- CURRENT_TIMESTAMP on all four, unmoved; the repaired row carrying 2026-10-30 14:04:57.382676 - the date of its own
-- INSERT copy - and `last_changed_at` UNMOVED at 2026-10-30 14:11:25.00086+01, because this file repairs a birth and
-- does not restamp a write; `note_history` 137 -> 138 and its 11 copies of that one row, `notenode_history` 40
-- UNMOVED; `note_attachment` 7 and `note_restore` 2 unmoved; `revision` 8 on the repaired row, unmoved, min and max
-- across the table unmoved. Anything different is carried into docs/P5.1-PLAN.md as measured.

SELECT 'create_date nullability after', c.table_name, c.is_nullable, c.column_default
  FROM information_schema.columns c
 WHERE c.table_schema='public' AND c.column_name='create_date' ORDER BY c.table_name;
SELECT 'attnotnull after', c.relname, a.attnotnull FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid
 WHERE a.attname='create_date' AND c.relname IN ('note','notenode','note_history','notenode_history')
 ORDER BY c.relname;
SELECT 'create_date NULL now zero', (SELECT count(*) FROM public.note WHERE create_date IS NULL),
                                    (SELECT count(*) FROM public.notenode WHERE create_date IS NULL),
                                    (SELECT count(*) FROM public.note_history WHERE create_date IS NULL),
                                    (SELECT count(*) FROM public.notenode_history WHERE create_date IS NULL);
SELECT 'rows unmoved', (SELECT count(*) FROM public.note), (SELECT count(*) FROM public.notenode);
SELECT 'the repaired row, its birth and its last write', id, title, owner_id, create_date, last_changed_at,
       last_changed_by, revision, active
  FROM public.note WHERE id='b84e27e5-5270-4020-ac8a-4c7673d631c9';
SELECT 'its own INSERT copy, for the comparison', id, operation, create_date
  FROM public.note_history WHERE note_id='b84e27e5-5270-4020-ac8a-4c7673d631c9' AND operation='INSERT';
SELECT 'history moved by the backfill (expect 138 and 40)', (SELECT count(*) FROM public.note_history),
         (SELECT count(*) FROM public.notenode_history),
         (SELECT count(*) FROM public.note_history WHERE note_id='b84e27e5-5270-4020-ac8a-4c7673d631c9');
SELECT 'counters untouched by this file', min(revision), max(revision), count(*) FROM public.note;
SELECT 'links and restores unmoved', (SELECT count(*) FROM public.note_attachment),
         (SELECT count(*) FROM public.note_restore);
SELECT 'the other date columns, left as they are', table_name, column_name, is_nullable, coalesce(column_default,'-')
  FROM information_schema.columns
 WHERE table_schema='public' AND column_name IN ('last_changed_at','restored_at','created_at')
 ORDER BY table_name, column_name;
SELECT 'owner_id untouched here (p5_24 owns that half)', coalesce(owner_id,'NULL'), count(*)
  FROM public.note GROUP BY owner_id ORDER BY owner_id;

-- ---------------------------------------------------------------------------
-- ITS UNDO, written because it is bounded and known rather than open-ended, and NOT run by this file. The ALTERs are
-- reversible in one statement each. The backfill is NOT reversible in the same sense: it put a date on a row that had
-- none, and putting NULL back is not restoring a truth, it is destroying one. If the undo below is ever taken, the
-- repaired date STAYS on the row and the column becomes nullable again - which is named here rather than discovered
-- later, and is the same shape of asymmetry `p5_23` wrote its undo with.

-- BEGIN;
-- ALTER TABLE public.note_history     ALTER COLUMN create_date DROP NOT NULL;
-- ALTER TABLE public.notenode_history ALTER COLUMN create_date DROP NOT NULL;
-- ALTER TABLE public.notenode         ALTER COLUMN create_date DROP NOT NULL;
-- ALTER TABLE public.note             ALTER COLUMN create_date DROP NOT NULL;
-- COMMIT;
--
-- And the half that is not bounded: the backfill UPDATE already fired `after_note_update` - one history row,
-- `operation = UPDATE`, chained onto the copy that was the tip of that row's chain. Dropping the NOT NULL does not
-- remove that history row, does not un-chain the row it chained to, and does not make the repaired row dateless
-- again. Removing records because they are awkward is the move P5 refused every time it was offered.
