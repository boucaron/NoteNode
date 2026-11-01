-- ---------------------------------------------------------------------------
-- setup/sql/p5_23_ownerIsTheLogin.SQL
--
-- WHAT IT DOES, in one line. It puts an `owner_id` column on the two tables that hold a person's things - `note` and
-- `notenode` - and gives every row that already exists an owner: the four scratch rows P5 ruled kept go to
-- `notenodeallowed` and everything else goes to `notenodedemo`.
--
-- THE RULING IT COMES FROM. Your words of 2026-11-01, ~19:4x: **"login as owner and login is never reused"**, and the
-- four answers of the same stop recorded forward in docs/P5.1-PLAN.md section 3.3 - ASK 3 (this file, your hand, Flyway
-- stays at P6.1), ASK 6 (the filters answer to the 29 query methods measured across seven repository files, and the two
-- attachment repositories stay out), ASK 7 (the split: scratch rows to `notenodeallowed`, the rest to `notenodedemo`),
-- ASK 8 (the acceptance test mocked first, your browser for the realm half).
--
-- THE RULE THAT TRAVELS WITH THE COLUMN, quoted because it is what makes a login safe to be a key: **a login is never
-- reused.** Retiring an account means renaming it and leaving its rows where they are. With an owner column holding a
-- login, delete-and-recreate under the same name hands one person's notes to whoever takes that name, and nothing in the
-- database shows it happened.
--
-- MEASURED BEFORE THIS FILE WAS WRITTEN, SELECT only (C:/msys64/tmp/p6_r9_scratch_rows.sql -> p6_r9_out.txt,
-- p6_r10_scratch_parents.sql -> p6_r10_out.txt, p6_r7_identity_columns.sql -> p6_r7_out.txt):
--   18 `note` rows and 7 `notenode` rows, every one of them written by `notenodedemo` (`last_changed_by`, and
--   `note_restore.restored_by` answers `notenodedemo` plus `service-account-notenode_backend`).
--   NO owner column on either table, and every `uuid` column in `public` is a row identifier or a link between rows -
--   nothing in this schema identifies a person.
--   The four rows P5's scratch inventory named and ruled kept, by their own identifiers, with the folder each hangs
--   under measured:
--     b84e27e5-5270-4020-ac8a-4c7673d631c9  "p5row8scratch"              under "NoteNode Documentation" (the ROOT)
--     55f4cdef-f693-402a-ba8c-4998f821b218  "p5r310 live 20261101"       under "test"
--     fbed9d6a-e6e1-437a-a1d1-e16c57a70113  "p5r289 active true 20261101" under "test"
--     aaa7d0bf-f9e8-41e6-b30f-224d61e97e43  "to be delete"               under "deletedchild" (itself delete-marked)
--   `notenode` is granted INSERT, SELECT, UPDATE, DELETE on `public.note` at TABLE level, so a new column on a table it
--   already has those on needs **no new grant**. This file therefore writes no GRANT at all.
--
-- **THE SPLIT YOU CHOSE CREATES MIXED OWNERSHIP ON PURPOSE, and that is the point of it.** Three of the four rows go to
-- `notenodeallowed` while the folder they hang under - including the ROOT - stays owned by `notenodedemo`. That is the
-- exact shape the acceptance test needs: one account, another account's row, reachable. It is also a question this file
-- does NOT answer, and row 5 of docs/P5.1-PLAN.md cannot dodge it because the data will demonstrate it: **what does the
-- tree do with a note whose owner is not the owner of its folder?** Hide it? Show it? Refuse the move that produced it?
-- That is your ruling at row 5's opening, not a choice this file makes by setting values.
--
-- WHY NO DEFAULT AND NO NOT NULL IN THIS FILE, both named rather than slid past.
--   * NO DEFAULT on `owner_id` (2026-10-30's standing ruling against defaults, re-confirmed here): a default would make
--     every future row owned by one login whether the code remembered to say so or not - which is precisely the hole the
--     filters exist to close, papered over. A row written by a path that forgot its owner should answer NULL loudly, not
--     answer `notenodedemo` quietly.
--   * NO `SET NOT NULL` yet. Today's rows can be NOT NULL only because this file backfills them; the FUTURE rows come
--     from the write paths, and those paths do not set an owner until row 5's code exists. Making the column NOT NULL
--     now would refuse a create the moment the code is written but before the owner is read from the caller - a schema
--     constraint ahead of the code that has to satisfy it. The NOT NULL belongs in a later file, `p5_24`, written after
--     the write paths set an owner and proved it, the way `p5_22` made `active` NOT NULL once the data already answered.
--   * THE INTERIM COST OF THAT ORDER, named: between this file running and row 5 landing, a new note or folder is
--     created with `owner_id` NULL. Nothing reads the column yet, so nothing breaks; once the filters land, a NULL-owned
--     row is visible to nobody. If you want that gap closed the same day, it is the same ruling that closes it - the
--     backfill statement extended to the rows created in between - and not a default invented here.
--   * NO INDEX on `owner_id` yet: an index is a decision about the shape of the queries, and the queries change in row
--     5. Adding one before them would be a guess about what the filters ask.
--
-- WHAT THIS FILE DOES NOT TOUCH. No history TABLE is altered (they gain no column; the copies stay as `p5_15` wrote
-- them - and see the history arithmetic below, because they still gain ROWS). No `note_restore`, no `note_attachment`,
-- no `notenode_attachments` - the two attachment repositories stay out of the filter work on your ASK 6 answer, because
-- your ruling of 2026-10-30 was that an attachment link "is still available because it can be reused in other notes".
-- No trigger body is edited (`p5_13` / `p5_15` stay exactly as they are). No `active`, no `create_date`, no `revision`,
-- no `last_changed_by` / `last_changed_at`, no purge, no DELETE, no INSERT of a subject row.
--
-- **THE HISTORY ARITHMETIC THIS FILE CAUSES, named BEFORE it runs rather than discovered afterwards.** The ALTERs write
-- no history - an ALTER is not an UPDATE of a row. **The two backfill UPDATEs do**: `after_note_update` and
-- `after_notenode_update` are `FOR EACH ROW` triggers (`setup/sql/createSchema.SQL:539` and `:563`), and 18 note rows
-- plus 7 folder rows are being updated. Expected, and the verification block below reads it: `note_history` 119 ->
-- **137** and `notenode_history` 33 -> **40**, every new row `operation = UPDATE`, each one chained to the previous
-- newest row by the `p5_13` / `p5_15` bodies. Three things that follow from reading those bodies
-- (`setup/sql/p5_15_historyCarriesItsRowsOwnActive.SQL:147-149`, measured, not assumed):
--   * a history copy carries `note_id, title, content, parent_notenode_id, active, operation, version_id` - **no who**.
--     The who lives on the subject row (`last_changed_by`) and in `note_restore`, never in a history copy, and this
--     file writes neither of those.
--   * the history tables have **no owner column**, so a history read can only be filtered through the row it describes.
--     Whether a history row inherits its subject's owner or carries its own is a ruling for row 5 of docs/P5.1-PLAN.md,
--     and these 25 new rows are what makes the question concrete instead of theoretical.
--   * the chain's own follow-up statement updates `note_history` / `notenode_history` rows, and those tables carry no
--     triggers, so the writes do not cascade: 18 + 7 new rows, not a chain reaction.
-- `revision` is NOT touched by these UPDATEs (the guarded write paths use that counter and this file must not race them),
-- and `last_changed_by` / `last_changed_at` are NOT touched either - which is the point of your ruling made visible: a
-- row can be stamped "written by `notenodedemo`" and owned by `notenodeallowed`, because who wrote and who owns are
-- different columns answering different questions.
--
-- WHO APPLIES IT - and it is not this work. An ALTER and an UPDATE of the schema owner's tables are behind the same
-- wall as `p5_15` to `p5_22`: the role this work can reach answers `current_user = notenode`, `rolsuper = false`, no
-- CREATE in `public`, and every table here is owned by `postgres`. Your hand, in the role `setup/sql/script.bat` uses:
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p5_23_ownerIsTheLogin.SQL
--
-- The application's own role CAN read the new column the moment it exists (table-level INSERT/SELECT/UPDATE/DELETE
-- already cover it), so nothing about this file needs a GRANT for `notenode`.
--
-- ---------------------------------------------------------------------------
-- THE CHANGE ITSELF.

BEGIN;

-- HALF ONE: the column, on the two tables that hold a person's things.
ALTER TABLE public.note     ADD COLUMN IF NOT EXISTS owner_id varchar(255);
ALTER TABLE public.notenode ADD COLUMN IF NOT EXISTS owner_id varchar(255);

-- HALF TWO: today's rows, in the split you chose. The four scratch rows by identifier - not by title, because titles
-- are the thing users change. Every other row of both tables to the login that wrote all of them.
UPDATE public.note
   SET owner_id = 'notenodeallowed'
 WHERE id IN ('b84e27e5-5270-4020-ac8a-4c7673d631c9',
              '55f4cdef-f693-402a-ba8c-4998f821b218',
              'fbed9d6a-e6e1-437a-a1d1-e16c57a70113',
              'aaa7d0bf-f9e8-41e6-b30f-224d61e97e43');

UPDATE public.note     SET owner_id = 'notenodedemo'  WHERE owner_id IS NULL;
UPDATE public.notenode SET owner_id = 'notenodedemo'  WHERE owner_id IS NULL;

COMMIT;

-- ---------------------------------------------------------------------------
-- ITS OWN MEASUREMENTS, SELECT only, run after the transaction by the same file. Expected answers against the data
-- measured when it was written: 18 / 7 subject rows unMOVED; `owner_id` present on both tables, `is_nullable` YES,
-- `attnotnull` f; owners answering `notenodeallowed` 4 notes + 0 folders and `notenodedemo` 14 notes + 7 folders; NULL
-- owners 0 / 0; **the history counts expected to MOVE, by the arithmetic named above** - 119 -> 137 and 33 -> 40, all 25
-- new rows `operation = UPDATE`; `note_attachment` 7 and `note_restore` 2 unmoved; `create_date` NULL still 1. Anything
-- different is carried into docs/P5.1-PLAN.md as measured.

SELECT 'owner_id present', table_name, column_name, data_type, is_nullable
  FROM information_schema.columns WHERE column_name='owner_id' AND table_schema='public' ORDER BY table_name;
SELECT 'attnotnull', c.relname, a.attnotnull FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid
 WHERE a.attname='owner_id' AND c.relname IN ('note','notenode') ORDER BY c.relname;
SELECT 'rows unmoved', (SELECT count(*) FROM public.note), (SELECT count(*) FROM public.notenode);
SELECT 'owner of notes', coalesce(owner_id,'NULL'), count(*) FROM public.note GROUP BY owner_id ORDER BY owner_id;
SELECT 'owner of folders', coalesce(owner_id,'NULL'), count(*) FROM public.notenode GROUP BY owner_id ORDER BY owner_id;
SELECT 'null owners unmoved', (SELECT count(*) FROM public.note WHERE owner_id IS NULL),
                              (SELECT count(*) FROM public.notenode WHERE owner_id IS NULL);
SELECT 'the four scratch rows, now owned by the intruder account', n.title, n.active, n.owner_id, f.name AS parent_folder
  FROM public.note n LEFT JOIN public.notenode f ON f.id = n.parent_notenode_id
 WHERE n.id IN ('b84e27e5-5270-4020-ac8a-4c7673d631c9','55f4cdef-f693-402a-ba8c-4998f821b218',
                'fbed9d6a-e6e1-437a-a1d1-e16c57a70113','aaa7d0bf-f9e8-41e6-b30f-224d61e97e43') ORDER BY n.title;
SELECT 'history moved by the backfill (expect 137 / 40, all UPDATE)', (SELECT count(*) FROM public.note_history),
         (SELECT count(*) FROM public.notenode_history),
         (SELECT count(*) FROM public.note_history WHERE operation='UPDATE'),
         (SELECT count(*) FROM public.notenode_history WHERE operation='UPDATE');
SELECT 'links and restores unmoved', (SELECT count(*) FROM public.note_attachment),
         (SELECT count(*) FROM public.note_restore);
SELECT 'revision untouched by this file', min(revision), max(revision), count(*) FROM public.note;
SELECT 'who wrote stays who wrote (note rows owned by the intruder but written by the demo login)',
         owner_id, last_changed_by, count(*) FROM public.note GROUP BY owner_id, last_changed_by ORDER BY owner_id;
SELECT 'create_date NULL still 1', count(*) FROM public.note WHERE create_date IS NULL;

-- ---------------------------------------------------------------------------
-- ITS UNDO, written because it is bounded and known rather than open-ended, and NOT run by this file. It removes the
-- ownership information itself - the values, not just the column - so it is a step back to before this ruling, not a
-- re-do of it.

-- BEGIN;
-- ALTER TABLE public.note     DROP COLUMN IF EXISTS owner_id;
-- ALTER TABLE public.notenode DROP COLUMN IF EXISTS owner_id;
-- COMMIT;
--
-- The half that is NOT bounded: `active`, `revision`, `last_changed_by` and the history chain are not touched by this
-- file's statements, so they are not touched by the undo either. But the backfill UPDATEs already fired `after_note_update`
-- and `after_notenode_update` - 18 + 7 history rows carrying `operation = UPDATE` - and **dropping the column does not
-- remove those history rows.** They are literally true statements about rows that were changed, and removing records
-- because they are awkward is the move P5 refused every time it was offered. If the undo is taken, the 25 history rows
-- stay, and that is named here as part of the price rather than found later.
