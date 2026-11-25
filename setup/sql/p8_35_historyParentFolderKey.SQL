-- ---------------------------------------------------------------------------
-- setup/sql/p8_35_historyParentFolderKey.SQL
--
-- WHAT IT DOES, in one line. It gives the saved-version table the parent key its sibling table has always had:
-- a foreign key from `note_history.parent_notenode_id` to `notenode(id)`, named the way PostgreSQL would have
-- named it, and added `NOT VALID`. One statement inside one transaction. 25 Nov 2026, the owner's word VERBATIM
-- "Ok A" (docs/STATE.md section 41).
--
-- WHAT WAS MEASURED BEFORE IT WAS WRITTEN -- the owner's own `psql` runs of 25 Nov 2026, both databases, one
-- read-only probe file `C:/msys64/tmp/p9_r1_history_fk_probe.sql` (78 lines, SELECT statements only), never a
-- read by this hand. The answers, both sides:
--   * `note_history` held `note_history_pkey` and `fk_version (version_id) -> note_history` and NOTHING else;
--     `notenode_history` held those two plus `notenode_history_parent_id_fkey (parent_id) -> notenode`.
--   * both parent columns are `uuid` and both nullable.
--   * native `5432` (PostgreSQL 16.8): 576 history rows, 574 naming a parent, **6 naming a folder the database
--     does not have**. Container `5433` (PostgreSQL 16.15): 1107 history rows, 1105 naming a parent, **the same
--     count, 6**. Whether the two sets of 6 are the same 6 rows is 0 measured and 0 claimed -- the tail below
--     prints their identifiers on whichever database it runs, so a later hand can compare them.
--   * `p5_29_attachmentOwner.SQL` IS applied on both sides, and the `users` table of the PARKED
--     `setup/sql/keycloakSchema.SQL` exists on neither side.
--
-- WHY `NOT VALID`, and it is the measured number that decides it. A plain `ADD CONSTRAINT ... FOREIGN KEY`
-- validates every existing row before it commits, so on this database today it would abort at the 6 rows and the
-- whole transaction would roll back. `NOT VALID` is the shape PostgreSQL has for exactly this case: the key is
-- enforced on every INSERT and every UPDATE from now on, and the existing rows are left alone and stay visible
-- as unvalidated (`pg_constraint.convalidated = false`). It is 0 fudge and 0 repair: it records in the schema
-- that the old rows are known bad.
--
-- WHY THE 6 ROWS ARE 0 TOUCHED HERE. Their parent uuids name no folder this database holds. Making the key
-- validate would mean either inventing folder rows to point at or blanking a parent column, and 0 record in this
-- repository says which folder those versions belonged to. Writing either one would be a data change with 0
-- evidence behind it. They are printed by the tail below instead of repaired.
--
-- WHY NO `ON DELETE` CLAUSE, so no CASCADE is smuggled in. `setup/sql/createSchema.SQL:607` writes the sibling
-- key as `FOREIGN KEY (parent_id) REFERENCES public.notenode(id)` with 0 `ON DELETE` clause, and the 2 Nov live
-- read (`docs/RULING-LEDGER-2026-11-06.md:1364`) measured it as `confdeltype 'a'`, NO ACTION. This key copies
-- that shape statement for statement so the two history tables answer alike. Beside it, `createSchema.SQL:598`
-- and `:616` carry `ON DELETE CASCADE` for the LIVE rows -- `note` and `notenode` -- and 0 line of those is
-- touched here.
--
-- WHAT IT ENFORCES, WHO CAN STILL HIT IT, and what changes for a hand-written SQL. The application's own history
-- triggers (`setup/sql/createSchema.SQL:106-107`, `:140-141`, `:174-175`, rewritten by `p5_13` and kept by
-- `p5_15`) copy `note.parent_notenode_id` straight into the history row, and the live `note` table already
-- carries `note_parent_notenode_id_fkey -> notenode(id)` (`createSchema.SQL:598`), so a note row's parent is a
-- folder the database holds; a NULL parent passes a foreign key untouched. So 0 application write path is
-- expected to violate this key. What DOES change is a hand at `psql`: today a hand-written `DELETE` of a folder
-- row is allowed and leaves note-history rows naming a folder that is gone; from this apply the database refuses
-- it, which is what the folder-history side already does today. This application hard-deletes nothing and has no
-- purge path (ruled 25 Oct 2026), so only a hand can reach that refusal.
--
-- ONE COST WORTH NAMING BEFORE IT IS RUN, 0 paid for here. PostgreSQL builds no index on the referencing column
-- of a foreign key. `note_history.parent_notenode_id` has none today -- the index `idx_note_parent_notenode_id`
-- at `createSchema.SQL:467` belongs to the `note` table, not to the history table -- so every delete of a folder
-- row now has to scan `note_history` (576 rows native, 1107 in the container stack) to honour this key. At that
-- size the scan is nothing, and a matching index is a separate ruling, not a tidy-up this file takes on its own.
--
-- WHY IT IS ONE FILE AND 0 LINE OF `setup/sql/script.bat`. That runner (2026-10-17) names `createSchema`, `user`,
-- `attachmentsSchema`, `p5_18` to `p5_22` only; `p5_13` to `p5_17`, `p5_23` to `p5_29` and every `p8_3N` file were
-- applied by the owner's hand, in numbered order. This file follows them.
--
-- HOW `scripts/schema-freshness.py` FOLDS IT, because getting this wrong makes a check cry wolf. The script's own
-- order is `createSchema.SQL`, then `attachmentsSchema.SQL`, then every `p5_NN` file, then everything else in
-- sorted order (`scripts/schema-freshness.py:146-155`), and `p8_35_...` sorts after every `p8_3N` file already in
-- `setup/sql`. It also drives `psql.exe` itself (`:99`, `:254-273`) against the database named by
-- `backend/src/main/resources/application-dev.yaml:7` -- `jdbc:postgresql://localhost:5432/notenode` -- which is
-- why the check is the owner's hand and why its newest record, `logs/schema/20261104-205405`, is 21 days old at
-- this writing. **Run the check AFTER this file is applied**, or it reports the opposite drift: a key the files
-- declare and the live database 0 holds.
--
-- 0 RESTART OWED, 0 BUILD OWED. A new constraint changes no byte of the backend, the frontend or any image.
--
-- DO NOT RUN IT TWICE. The second run aborts at the `ADD CONSTRAINT` because the key already exists, `ON_ERROR_STOP=1`
-- ends the transaction, and 0 row changes -- a clean refusal, not a partial apply. The tail below is safe to run
-- as many times as wanted: SELECT statements only.
-- ---------------------------------------------------------------------------

BEGIN;

-- 1. THE KEY. `NOT VALID` for the reason measured in the header: 6 rows on each database name a folder that is
--    not there, and a validating add would abort on them.
ALTER TABLE public.note_history
    ADD CONSTRAINT note_history_parent_notenode_id_fkey FOREIGN KEY (parent_notenode_id)
    REFERENCES public.notenode(id) NOT VALID;

-- 2. THE KEY DESCRIBED IN THE DATABASE ITSELF, written the way `p5_18`, `p5_20` and `p5_29` write a long
--    description -- SEVERAL adjacent single-quoted literals separated by line breaks, which PostgreSQL joins
--    into one string. The `||` operator is 0 used here: `p5_29` measured that a COMMENT `IS` clause 0 parse it.
COMMENT ON CONSTRAINT note_history_parent_notenode_id_fkey ON public.note_history IS
    'The folder a saved version of a note belonged to, pointed at by id. Added 2026-11-25 by the owner (docs/'
    'STATE.md section 41) to match notenode_history_parent_id_fkey, which createSchema.SQL:607 has always carried '
    'with no ON DELETE clause. Added NOT VALID because a measured read of 2026-11-25 found 6 history rows naming a '
    'folder the database does not hold; those rows are left as they are and this key enforces every new write only.';

COMMIT;

-- ---------------------------------------------------------------------------
-- THE READ-ONLY VERIFICATION. SELECT only. Run it and read the answers.
-- ---------------------------------------------------------------------------
SELECT 'the constraints of note_history now', conname, contype,
       CASE WHEN confrelid = 0 THEN '-' ELSE confrelid::regclass::text END AS references_table,
       convalidated
  FROM pg_constraint
 WHERE conrelid = 'public.note_history'::regclass
 ORDER BY 2, 1;

SELECT 'the two parent keys side by side', conname, conrelid::regclass::text AS on_table,
       confrelid::regclass::text AS points_at, confdeltype, convalidated
  FROM pg_constraint
 WHERE conname IN ('note_history_parent_notenode_id_fkey', 'notenode_history_parent_id_fkey')
 ORDER BY 1;

SELECT 'rows still naming a folder the database does not have', count(*)
  FROM public.note_history h
  LEFT JOIN public.notenode n ON n.id = h.parent_notenode_id
 WHERE h.parent_notenode_id IS NOT NULL AND n.id IS NULL;

SELECT 'the offending rows, identifiers only', h.id AS history_row, h.note_id,
       h.parent_notenode_id AS folder_named, h.operation, h.create_date
  FROM public.note_history h
  LEFT JOIN public.notenode n ON n.id = h.parent_notenode_id
 WHERE h.parent_notenode_id IS NOT NULL AND n.id IS NULL
 ORDER BY h.create_date;

SELECT 'history rows total, and how many name a parent', count(*), count(parent_notenode_id)
  FROM public.note_history;
