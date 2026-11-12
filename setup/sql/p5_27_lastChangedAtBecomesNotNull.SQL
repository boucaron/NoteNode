-- ---------------------------------------------------------------------------
-- setup/sql/p5_27_lastChangedAtBecomesNotNull.SQL
--
-- WHAT IT DOES, in one line. It makes `last_changed_at` NOT NULL on the two tables that have it - `public.note` and
-- `public.notenode` - and nothing else. Two ALTERs, no backfill (the two columns carry 0 NULLs), no DEFAULT.
--
-- THE RULING IT COMES FROM. Your words of 2026-11-01 ~22:1x, "Dates are mandatory: fix the data and if needed the
-- schema", recorded in docs/P5.1-PLAN.md section 10 and re-ruled forward in 0.6 ruling 1 (ii): `last_changed_at` IS
-- mandatory, and NOT in `p5_26`. 0.6 put its two ALTERs in a later file, written after the restart and after the proof
-- that a create writes a real owner. Both of those happened at 0.7 - the backend restarted as pid 11468 at 22:54 and
-- the two live creates at 23:02 and 23:04 - so this file is that later file, and 0.6 named it `p5_27` "unless you name
-- it otherwise". You named it `write it` on 2026-11-01 ~23:1x.
--
-- WHY IT IS A DIFFERENT KIND OF RULE FROM `p5_26`, and that is the whole reason it was deferred.
--   * `create_date` is mapped `insertable = false, updatable = false` with `@Generated(event = EventType.INSERT)`
--     (`model/Note:49`, `model/NoteNode:39`), so no INSERT this application makes names it and the column's own
--     `DEFAULT CURRENT_TIMESTAMP` answers it. A NOT NULL there is a rule about the DATABASE's clock and no write of
--     this code can break it.
--   * `last_changed_at` is `timestamp with time zone`, nullable, with NO DEFAULT (`p6_r80_out.txt` block A and C), and
--     it is written by the application: the two proof rows this stop made carry `2026-11-01 23:02:21.819481+01` and
--     `23:04:52.380596+01` from the write path, beside a `create_date` of `23:02:21.813081` / `23:04:52.382545` from
--     the database. A NOT NULL here is therefore a rule about EVERY WRITE PATH remembering to stamp its caller. That is
--     a stronger rule, and it is why it waits until the stack is proved rather than riding along with the dates file.
--
-- WHAT WAS MEASURED BEFORE IT WAS WRITTEN, SELECT only, `C:/msys64/tmp/p6_r80_last_changed_at_measured.sql` ->
-- `p6_r80_out.txt`.
--   * block A / C: `note.last_changed_at` and `notenode.last_changed_at` - `is_nullable YES`, `attnotnull f`,
--     `column_default` NONE, `timestamptz`. `note.last_changed_by` and `notenode.last_changed_by` are in the same
--     shape (nullable, no default, `varchar`) and are NOT touched by this file - see "what this file does not do".
--   * block B: NULL counts **0 / 0** for `last_changed_at` and **0 / 0** for `last_changed_by`, on 19 notes and 8
--     folders (`p6_r73_out.txt` measured the same totals from the two live creates). Nothing was ever stamped by hand:
--     `p5_20` / `p5_21` stamped every existing row, and every write path has stamped its caller since.
--   * block D: `note_history` and `notenode_history` carry NEITHER column, so this file has nothing to say about them.
--   * block E: `owner_id` NULL is 0 / 0, which is what `p5_24` makes permanent. Independent files, independent rules.
--
-- WHY IT IS SAFE AGAINST EVERY WRITE THIS APPLICATION MAKES, read rather than assumed. `CallerLogin.requireName`
-- refuses a write whose credentials name no user (401) BEFORE anything is inserted, and the same value it checks is the
-- one the stamp is written from - so the stamp is not a step a path can forget while still succeeding at its write.
-- The two create paths (`NoteService#createNote`, `NoteNodeService#insertNoteNode`) stamp it, every guarded statement of
-- both repositories carries its own `SET` of `last_changed_by` / `last_changed_at` exactly as `dd00a8b` left them, and
-- the guarded moves and restores stamp it too (`NoteNodeMoveService`, `NoteVersionRestoreService`). The proof is live,
-- not only pinned: the two rows made through the restarted stack at 23:02 and 23:04 both carry the stamp (the answers,
-- `C:/msys64/tmp/p6_r71_out.txt` and `p6_r72_out.txt`, and the table rows, `p6_r74_out.txt`). If a write path ever did
-- omit it, the honest outcome is what this constraint produces: the statement fails and nothing is written, which is
-- the shape this phase prefers over a row that says nobody changed it.
--
-- WHY THERE IS NO DEFAULT, said because a default is the tempting wrong answer here. `DEFAULT CURRENT_TIMESTAMP` on
-- `last_changed_at` would stamp a row the application forgot to stamp - a timestamp with no author behind it, which is
-- precisely the hole row 5 exists to close. The who-wrote stamp must come from the caller or the write must not happen;
-- a default silently breaks that half. This file therefore adds the constraint and no default.
--
-- WHAT THIS FILE DOES NOT DO, named rather than implied.
--   * It does NOT make `last_changed_by` NOT NULL. "Dates are mandatory" is a ruling about dates, and
--     `last_changed_by` is not a date - it is a name. The two columns are stamped by the same code in the same
--     statements and both read 0 NULL today, so the second ALTER is one sentence away if you rule it; it is not
--     assumed here.
--   * It touches no history table (they carry neither column), no `owner_id` (that is `p5_24`), no `create_date` (that
--     is `p5_26`), no `revision`, no `active`, no `create_date` default, no trigger body, no `note_restore`, no
--     attachment table, no index, no GRANT (a NOT NULL is not a privilege and `notenode` already holds the table-level
--     DML on both tables).
--   * It backfills nothing, because there is nothing to backfill. If a NULL were found, this file would answer an error
--     and change nothing, and the honest fix would be to find the write path that omitted the stamp - not to invent a
--     timestamp.
--   * It is ordered last, not by necessity but by ruling: `p5_26` first (0.6 ruling 1 (iii)), `p5_24` next, this one
--     last because it is the only one of the three whose safety depends on proved application behaviour rather than on
--     the data as it stands. Any order runs; this is the one 0.6 ruled.
--
-- WHAT IT COSTS, said before it runs. An ALTER TABLE is not an UPDATE of a row, so **no history row is written** and
-- no counter moves: `note_history` 138 unmoved, `notenode_history` 41 unmoved, `revision` unmoved on every row. Row
-- counts unmoved: 19 notes, 8 folders. The cost that is real belongs to the owner's hand rather than to the
-- application: from the moment this runs, a manual `INSERT` written with `psql` must name a `last_changed_at` (and,
-- once `p5_24` has run, an `owner_id` too) or it is refused.
--
-- WHO APPLIES IT - and it is not this work. Same wall as `p5_15` to `p5_24` and `p5_26`: the role this work can reach
-- answers `current_user = notenode`, `rolsuper = false`, no `CREATE` in `public`, every table owned by `postgres`, and
-- `psql -w -U postgres` from this shell answers `fe_sendauth: no password supplied`. Your hand, in the role
-- `setup/sql/script.bat` uses:
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p5_27_lastChangedAtBecomesNotNull.SQL
--
-- ---------------------------------------------------------------------------
-- THE CHANGE ITSELF.

BEGIN;

ALTER TABLE public.note     ALTER COLUMN last_changed_at SET NOT NULL;
ALTER TABLE public.notenode ALTER COLUMN last_changed_at SET NOT NULL;

COMMIT;

-- ---------------------------------------------------------------------------
-- ITS OWN MEASUREMENTS, SELECT only, run after the transaction by the same file. Expected answers against the data
-- measured when it was written (C:/msys64/tmp/p6_r80_out.txt, p6_r73_out.txt, p6_r74_out.txt): `is_nullable` NO and
-- `attnotnull` t on both `last_changed_at`s; `column_default` still `-` (no default was added); the two
-- `last_changed_by`s UNTOUCHED at `YES` / `f`; `last_changed_at` NULL 0 and 0, which was already true and is now a
-- rule; `note` 19 rows and `notenode` 8 rows UNMOVED; owners `notenodeallowed 4` / `notenodedemo 15` and folders 8 all
-- `notenodedemo`, unmoved; `owner_id` NULL still 0 and 0 (this file does not constrain it - `p5_24` does);
-- `note_history` 138 and `notenode_history` 41 UNMOVED; `revision` min/max unmoved; the two proof rows still carrying
-- `2026-11-01 23:02:21.819481+01` and `2026-11-01 23:04:52.380596+01`, unchanged - a constraint writes no timestamp;
-- `note_attachment` 7 and `note_restore` 2 unmoved. Anything different is carried into docs/P5.1-PLAN.md as measured.

SELECT 'last_changed_at nullability after', table_name, column_name, is_nullable, coalesce(column_default,'-')
  FROM information_schema.columns
 WHERE table_schema='public' AND column_name='last_changed_at' ORDER BY table_name;
SELECT 'attnotnull after (both last_changed_at and, for the comparison, last_changed_by)',
       c.relname, a.attname, a.attnotnull FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid
 WHERE a.attname IN ('last_changed_at','last_changed_by') AND c.relname IN ('note','notenode') ORDER BY c.relname, a.attname;
SELECT 'last_changed_at NULL now zero, and last_changed_by left alone',
       (SELECT count(*) FROM public.note     WHERE last_changed_at IS NULL),
       (SELECT count(*) FROM public.notenode WHERE last_changed_at IS NULL),
       (SELECT count(*) FROM public.note     WHERE last_changed_by IS NULL),
       (SELECT count(*) FROM public.notenode WHERE last_changed_by IS NULL);
SELECT 'rows unmoved', (SELECT count(*) FROM public.note), (SELECT count(*) FROM public.notenode);
SELECT 'owner_id untouched by this file (p5_24 owns that half)',
       (SELECT count(*) FROM public.note WHERE owner_id IS NULL),
       (SELECT count(*) FROM public.notenode WHERE owner_id IS NULL);
SELECT 'history unmoved (expect 138 and 41)', (SELECT count(*) FROM public.note_history),
         (SELECT count(*) FROM public.notenode_history);
-- 2026-11-12, MEASURED FIX (the hand that wrote this line ran 0 statement and 0 `psql`, and 0 database was
-- read by it). THE SECOND SIDE OF THIS `UNION ALL` WAS MISSING ITS LABEL COLUMN: 6 columns on the first side,
-- 5 on the second, which PostgreSQL refuses (`each UNION query must have the same number of columns`). It
-- sits AFTER this file's own `COMMIT` (BEGIN 84, COMMIT 89), so 0 data was ever at risk and the NOT NULL work
-- at lines 86-87 landed; what broke was the proof read itself. `script.bat` carries 0 `ON_ERROR_STOP`, so
-- psql printed the error and still exited 0 -- a clean build with a red line in it. The label column is now
-- on BOTH sides, which is the only change; the two rows and every value they print are unchanged.
SELECT 'the two proof rows keep their stamps, unchanged', id, last_changed_at, last_changed_by, create_date, revision
  FROM public.note     WHERE id='bcd6f570-0bdc-4ef3-8c2f-0b60f166a792'
  UNION ALL
SELECT 'the two proof rows keep their stamps, unchanged', id, last_changed_at, last_changed_by, create_date, revision
  FROM public.notenode WHERE id='bf0142f4-f052-423f-9fc0-8fe49ff2524e';
SELECT 'counters untouched by this file', min(revision), max(revision) FROM public.note;
SELECT 'links and restores unmoved', (SELECT count(*) FROM public.note_attachment),
         (SELECT count(*) FROM public.note_restore);

-- ---------------------------------------------------------------------------
-- ITS UNDO, written because it is bounded and known rather than open-ended, and NOT run by this file.

-- BEGIN;
-- ALTER TABLE public.notenode ALTER COLUMN last_changed_at DROP NOT NULL;
-- ALTER TABLE public.note     ALTER COLUMN last_changed_at DROP NOT NULL;
-- COMMIT;
--
-- What the undo buys back and what it does not, named here rather than discovered later: it re-opens the SHAPE and
-- changes no row - no timestamp is removed, no timestamp is invented, no history row is written by the undo either.
-- What returns is the possibility of a row that says nothing changed it: the read filters and the guard stay exactly as
-- they are, and the application-side refusal (`CallerLogin.requireName` answering 401 before a write) does not depend on
-- this constraint. Removing the constraint is therefore a weakening of the database's rule only.
