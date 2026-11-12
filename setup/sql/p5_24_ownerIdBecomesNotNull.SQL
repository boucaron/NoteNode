-- ---------------------------------------------------------------------------
-- setup/sql/p5_24_ownerIdBecomesNotNull.SQL
--
-- WHAT IT DOES, in one line. It makes `owner_id` actually NOT NULL on the two tables that have it - `public.note` and
-- `public.notenode` - and nothing else. No backfill, because there is nothing to backfill: the two tables read 0 NULL
-- owners and this file therefore writes two ALTERs and no UPDATE.
--
-- THE RULING IT COMES FROM, and the half of it this is. Your words of 2026-11-01 ~22:2x recorded in docs/P5.1-PLAN.md
-- section 10: "Fix the backend it should be refused". The refusal half of that landed in code at `c36619a` (the guard
-- refuses a row that is not the caller's, and refuses an OWNERLESS row fail-closed). The "backend" half was the
-- restart, which is the owner's act: pid 27336 (booted 16:17:17) ran classes older than the code that stamps an owner
-- and was the only thing in this deployment still writing `owner_id NULL`. It was stopped and replaced at
-- 2026-11-01 22:54 by this stop, on the owner's word ("Compile, and restart it"): pid 11468, `java.exe`,
-- `CreationDate 01/11/2026 22:54:40`, "Started CoreApplication in 3.486 seconds", 0 ERROR lines in `logs/backend.log`.
-- THIS FILE is the schema half of the same ruling: once a create can be proved to write an owner, a row without one
-- stops being a shape the database can hold.
--
-- THE PROOF THAT CAME FIRST, and it is why this file exists in this order. docs/P5.1-PLAN.md 0.4 and 0.6 both ruled
-- that `p5_24` follows the proof rather than leading it - "proved by a create through the running app and a 0 / 0 read
-- on a stack carrying the code" (`91e0578`, committed text). That proof is taken, on both tables, on the restarted
-- stack, on the owner's own logged-in tab (login `notenodedemo`, read at `C:/msys64/tmp/p6_r67_whoami_out.txt`):
--   * A POST to `/notes` with a body naming NO identifier (so it is a create, not the ruling-3 identifier case) made
--     `bcd6f570-0bdc-4ef3-8c2f-0b60f166a792` "p6r68 owner proof 20261101" at 23:02:21. It carries
--     **`owner_id = notenodedemo`**, `last_changed_by = notenodedemo`, `revision 0`, filed on the ROOT
--     `c0b38e2c-...`, and `create_date 2026-11-01 23:02:21.813081` on the DATABASE's clock while the body named
--     `createDate: null` - the `@Generated(event = INSERT)` mapping and the column default, unchanged.
--     `C:/msys64/tmp/p6_r68_owner_proof_before.sql` -> `p6_r68_out.txt` (before: 18 notes / 7 folders, 0 / 0 NULL
--     owners) and `p6_r70_owner_proof_after.sql` -> `p6_r70_out.txt`, `p6_r74_two_rows_and_history.sql` ->
--     `p6_r74_out.txt` (the row itself, read out of the table).
--   * A POST to `/notenodes` naming its parent explicitly made `bf0142f4-f052-423f-9fc0-8fe49ff2524e`
--     "p6r72 folder proof 20261101" at 23:04:52, carrying **`owner_id = notenodedemo`** and the same stamps
--     (`C:/msys64/tmp/p6_r72_folder_proof.py` -> `p6_r72_out.txt` for the answer as the application served it,
--     `p6_r73_both_proofs_after.sql` -> `p6_r73_out.txt` block A for the table: 19 notes, 8 folders,
--     **`owner_id` NULL 0 on `note` and 0 on `notenode`**). The folder half matters because this file alters BOTH
--     columns: altering a column whose write path was never proved live would be an alteration with an unproved half.
--   * `C:/msys64/tmp/p6_r71_readback.py` -> `p6_r71_out.txt` adds the reading that row 5's filters are live too: the
--     caller's own ROOT list answers **4 rows, every one `ownerId=notenodedemo`**, while the same folder read straight
--     out of the table (`p6_r70_out.txt` block I) answers 5 rows because it also holds `notenodeallowed`'s
--     `p5row8scratch`. The row that belongs to the other account is not in this caller's list. That is `1950e0f`'s
--     owner clause, running.
--
-- WHY THE ALTER IS SAFE AGAINST EVERY WRITE THIS APPLICATION MAKES, read off the shipped code rather than assumed.
--   * The two places a row is MADE stamp the caller: `NoteService#createNote` and `NoteNodeService#insertNoteNode`
--     (`dd00a8b`), and both are behind `CallerLogin.requireName(callerLogin, subject, action)`, which refuses a write
--     whose credentials name no user at all (401) BEFORE anything is inserted. A row cannot be born without an owner by
--     omission, because the omission is refused one layer earlier.
--   * No guarded write moves or clears an owner: the guarded statements of both repositories keep their `SET` lists as
--     `dd00a8b` left them, and the guard (`OwnershipGuard`, eleven call sites measured at 0.5, twelve after ruling 3's
--     twin lands) refuses a row that is not the caller's before any statement runs.
--   * An OWNERLESS row is already refused fail-closed - `OwnershipGuard`'s own sentence says the phase "refuses rather
--     than claims an ownerless row". So the NOT NULL is the same decision written in the database instead of only in
--     the Java.
--   * Hibernate's `ddl-auto: validate` (`application.yaml:70`) does not read nullability, and the two mappings declare
--     `owner_id` nullable - so the Java side neither blocks the change nor is broken by it. What is expected is what
--     `p5_22` and `p5_23` already showed: a boot that validates unchanged. It is named as a boot to READ after the run,
--     not as a fact to assume.
--
-- WHY THERE IS NO DEFAULT, said again because a default is the easy wrong answer here. A `DEFAULT` on `owner_id` would
-- own every future row whether the code remembered its owner or not - which is the exact hole the read filters, the
-- write filters and the guard exist to close. The column has no default today and stays without one. `p5_23` made the
-- same argument for the column itself; this file keeps it for the constraint.
--
-- WHAT THIS FILE DOES NOT DO, named rather than implied.
--   * It touches no history table. `note_history` and `notenode_history` carry NO owner column at all - that is
--     `p5_25`'s question, and `p5_25` is unwritten because the ruling on who owns the 34 rows that describe rows no
--     longer exist has not been given (inherit or carry).
--   * It backfills nothing, because nothing is missing (0 / 0 measured). If a NULL had been found, this file would
--     have REFUSED rather than invented an owner: an ALTER against a table holding a NULL answers an error and changes
--     nothing, and the honest fix for an ownerless row is the one ruling 3 already gave - refuse it.
--   * It writes no GRANT and needs none: `notenode` already holds `INSERT / SELECT / UPDATE / DELETE` at table level on
--     both tables (`p5_23` measured it and re-measured it after running), and a NOT NULL constraint is not a privilege.
--   * It writes no index. `owner_id` is used in `WHERE` clauses, and whether an index earns its keep here is a
--     measurement question this phase has not been given, not a default to add on the way through a constraint.
--   * It changes no `active`, no `revision`, no `last_changed_by`, no `last_changed_at` (0.6 ruling 1 (ii) ruled
--     `last_changed_at` mandatory and put its two ALTERs in a LATER file), no `create_date` (that is `p5_26`), no
--     trigger body, no `note_restore`, no attachment table.
--   * It is not ordered against `p5_26`: 0.6 ruling 1 (iii) ruled that `p5_26` is applied before `p5_24` and `p5_25`
--     even though it carries the higher number. Either order runs.
--
-- WHAT IT COSTS, said before it runs. An ALTER TABLE is not an UPDATE of a row, so **no history row is written** by
-- this file: `after_note_insert` / `after_note_update` are row triggers on rows, and no row is touched. Expected:
-- `note_history` 138 unmoved, `notenode_history` 41 unmoved (both as measured at `p6_r73_out.txt` block F after the
-- two proof creates), `revision` unmoved on every row, `version_id` unmoved. Row counts unmoved: 19 notes, 8 folders.
-- The one cost that is real and belongs to the owner's hand, not to the application: from the moment this runs, a
-- manual `INSERT` into `public.note` or `public.notenode` - a fixture row written with `psql`, a repair row, a
-- hand-made demo - must name an `owner_id` or it is refused. That is the point of the constraint and it is stated here
-- so it is not discovered at the moment it bites.
--
-- WHO APPLIES IT - and it is not this work. Same wall as `p5_15` to `p5_23` and `p5_26`: the role this work can reach
-- answers `current_user = notenode`, `rolsuper = false`, no `CREATE` in `public`, and every table here is owned by
-- `postgres` (`fe_sendauth: no password supplied` for the postgres role from this shell). Your hand, in the role
-- `setup/sql/script.bat` uses:
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p5_24_ownerIdBecomesNotNull.SQL
--
-- ---------------------------------------------------------------------------
-- THE CHANGE ITSELF.

BEGIN;

ALTER TABLE public.note     ALTER COLUMN owner_id SET NOT NULL;
ALTER TABLE public.notenode ALTER COLUMN owner_id SET NOT NULL;

COMMIT;

-- ---------------------------------------------------------------------------
-- ITS OWN MEASUREMENTS, SELECT only, run after the transaction by the same file. Expected answers against the data
-- measured when it was written (C:/msys64/tmp/p6_r73_out.txt, p6_r74_out.txt): `is_nullable` NO and `attnotnull` t on
-- both; `column_default` still `-` (NO default, unchanged); `note` 19 rows and `notenode` 8 rows UNMOVED;
-- `owner_id` NULL 0 and 0, which was already true and is now a rule instead of a habit; owners `notenodeallowed 4` /
-- `notenodedemo 15` on notes and `notenodedemo 8` on folders, unmoved; `note_history` 138 and `notenode_history` 41
-- UNMOVED (this file writes no history); the two proof rows `bcd6f570-...` and `bf0142f4-...` still carrying
-- `notenodedemo` as owner and as who wrote; `revision` and `create_date` untouched on every row;
-- `note_attachment` 7 and `note_restore` 2 unmoved. Anything different is carried into docs/P5.1-PLAN.md as measured.

SELECT 'owner_id nullability after', c.table_name, c.is_nullable, coalesce(c.column_default,'-')
  FROM information_schema.columns c
 WHERE c.table_schema='public' AND c.column_name='owner_id' ORDER BY c.table_name;
SELECT 'attnotnull after', c.relname, a.attnotnull FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid
 WHERE a.attname='owner_id' AND c.relname IN ('note','notenode') ORDER BY c.relname;
SELECT 'owner_id NULL still zero', (SELECT count(*) FROM public.note WHERE owner_id IS NULL),
                                    (SELECT count(*) FROM public.notenode WHERE owner_id IS NULL);
SELECT 'rows unmoved', (SELECT count(*) FROM public.note), (SELECT count(*) FROM public.notenode);
SELECT 'owners unmoved, notes', coalesce(owner_id,'NULL'), count(*) FROM public.note GROUP BY owner_id ORDER BY owner_id;
SELECT 'owners unmoved, folders', coalesce(owner_id,'NULL'), count(*) FROM public.notenode GROUP BY owner_id ORDER BY owner_id;
SELECT 'history unmoved (expect 138 and 41)', (SELECT count(*) FROM public.note_history),
         (SELECT count(*) FROM public.notenode_history);
-- 2026-11-12, MEASURED FIX (the hand that wrote this line ran 0 statement and 0 `psql`, and 0 database was
-- read by it). THE SECOND SIDE OF THIS `UNION ALL` WAS MISSING ITS LABEL COLUMN: 5 columns on the first side,
-- 4 on the second, which PostgreSQL refuses (`each UNION query must have the same number of columns`). It
-- sits AFTER this file's own `COMMIT` (BEGIN 99, COMMIT 104), so 0 data was ever at risk and the NOT NULL
-- work at lines 101-102 landed; what broke was the proof read itself. `script.bat` carries 0 `ON_ERROR_STOP`,
-- so psql printed the error and still exited 0 -- a clean build with a red line in it. The label column is
-- now on BOTH sides, which is the only change; the two rows and every value they print are unchanged.
SELECT 'the two proof rows keep their owner', id, owner_id, last_changed_by, revision
  FROM public.note     WHERE id='bcd6f570-0bdc-4ef3-8c2f-0b60f166a792'
  UNION ALL
SELECT 'the two proof rows keep their owner', id, owner_id, last_changed_by, revision
  FROM public.notenode WHERE id='bf0142f4-f052-423f-9fc0-8fe49ff2524e';
SELECT 'counters untouched by this file', min(revision), max(revision) FROM public.note;
SELECT 'the dateless row is still dateless here (p5_26 is a different file)', count(*)
  FROM public.note WHERE create_date IS NULL;
SELECT 'links and restores unmoved', (SELECT count(*) FROM public.note_attachment),
         (SELECT count(*) FROM public.note_restore);

-- ---------------------------------------------------------------------------
-- ITS UNDO, written because it is bounded and known rather than open-ended, and NOT run by this file.

-- BEGIN;
-- ALTER TABLE public.notenode ALTER COLUMN owner_id DROP NOT NULL;
-- ALTER TABLE public.note     ALTER COLUMN owner_id DROP NOT NULL;
-- COMMIT;
--
-- What the undo does not buy back, named rather than discovered later: it re-opens the shape rather than changing any
-- row. Every row that already carries an owner keeps it - no row is emptied, no owner is reassigned, no history row is
-- written by the undo either. What returns is the possibility of an ownerless row: a future `INSERT` from `psql`, or a
-- future write path that forgets the stamp, would again be able to land a row that the read filters then hide from
-- everybody (0.2's interim-gap reading of a NULL owner: visible to nobody). The application-side refusal does not
-- depend on this constraint - `OwnershipGuard` refuses an ownerless row fail-closed with or without it - so the undo
-- weakens the database's rule and not the application's.
