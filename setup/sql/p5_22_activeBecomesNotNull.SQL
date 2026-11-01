-- ---------------------------------------------------------------------------
-- setup/sql/p5_22_activeBecomesNotNull.SQL
--
-- WHAT IT DOES, in one line. It makes the `active` column actually NOT NULL in the database, on the tables that hold an
-- `active` - so the claim this application's own Java has been making since the beginning (`Note.java:53`,
-- `NoteNode.java:43`: `@Column(nullable = false)`) is finally a rule the database enforces too, instead of a statement
-- only Hibernate could have honoured.
--
-- THE RULING IT COMES FROM. Your words of 2026-11-01, ~13:2x: "ok basically this is an incomplete migration of the db,
-- so now first check the db data and you set the flag appropriately. and after we update the db schema and put active as
-- non null". Half one - check the data and set the flags - is written here as a MEASUREMENT and it needed NO write; half
-- two is the four ALTERs below.
--
-- HALF ONE, measured first, SELECT only (C:/msys64/tmp/p5_r284_ask_active_data_and_schema.sql ->
-- p5_r284_ask_active_data_and_schema_out.txt):
--     note.active            NULL rows: 0   (of 16)
--     notenode.active        NULL rows: 0   (of 7)
--     note_history.active    NULL rows: 0   (of 113 - 22 INSERT, 84 UPDATE, 7 DELETE)
--     notenode_history.active NULL rows: 0  (of 33  - 10 INSERT, 19 UPDATE, 4 DELETE)
-- **There is no flag to set: every row of all four tables already answers `true` or `false`.** That is not luck - it is
-- `setup/sql/p5_15_historyCarriesItsRowsOwnActive.SQL` (2026-10-27), which rewrote the six trigger bodies so each
-- history copy carries the `active` of the row it describes (`NEW.active` after an insert or update, `OLD.active` for a
-- delete) and then corrected the rows the old bodies had written wrong, plus the `DEFAULT true` every one of these
-- columns has had since `setup/sql/createSchema.SQL` (`active boolean DEFAULT true`, four times: the two subject tables
-- and the two history tables). So this file sets no row: an ALTER over data that already satisfies it is the honest form
-- of "set the flag appropriately" once the data says it is already appropriate, and inventing UPDATEs to look busy would
-- have been a write for nothing.
--
-- WHY THIS IS CALLED AN INCOMPLETE MIGRATION, measured rather than asserted. The whole set of places where this
-- application's Java claims a column cannot be NULL, against what the live schema answers:
--     note.title      Java `nullable = false`   live `is_nullable` NO   agree
--     note.content    Java `nullable = false`   live `is_nullable` NO   agree
--     notenode.name   Java `nullable = false`   live `is_nullable` NO   agree
--     note.active     Java `nullable = false`   live `is_nullable` YES  **DISAGREE**
--     notenode.active Java `nullable = false`   live `is_nullable` YES  **DISAGREE**
-- `active` is the ONLY such pair in the whole schema - and today it was ruled KEPT with a pin (`a + pin`) on the ground
-- that the mapping claim was the only guard this application had against a body naming `"active": null`. This file makes
-- the guard real on the other side as well, which is the same cure the `create_date` column got on 2026-11-01 - there the
-- Java claim was the one that was wrong and Java stepped back; here the SCHEMA is the one that is behind, so the schema
-- steps up.
--
-- WHAT IT RUNS. One transaction, four statements, no data statement at all:
--     ALTER TABLE public.note             ALTER COLUMN active SET NOT NULL;
--     ALTER TABLE public.notenode         ALTER COLUMN active SET NOT NULL;
--     ALTER TABLE public.note_history     ALTER COLUMN active SET NOT NULL;
--     ALTER TABLE public.notenode_history ALTER COLUMN active SET NOT NULL;
-- Each ALTER validates the rows it is given by a scan and refuses the whole transaction if a NULL is found - with 0 NULL
-- rows measured, it is expected to succeed without touching one row. The two SUBJECT tables are the half your sentence
-- asked for. The two HISTORY tables are included because they carry their own `active` since `p5_15`, because
-- `model/NoteHistory.java` and `model/NoteNodeHistory.java` map it, and because once a subject row cannot be NULL the
-- trigger bodies that copy `NEW.active` / `OLD.active` can no longer write a NULL - leaving those two columns nullable
-- would keep the same disagreement alive in the copies. **If you want only the two subject tables, delete those two
-- statements before running it and say so, because this file's measurements below then need re-typing to the half that
-- ran.**
--
-- WHAT IT DOES NOT DO. No UPDATE of any row, no INSERT, no DELETE, no column added or dropped, no default changed (all
-- four already carry `DEFAULT true` and keep it), no index, no trigger body, no constraint other than the four null
-- rules, no change to `create_date` (`p5row8scratch` keeps its NULL date, `p5_21` is not re-run, `note_restore`
-- untouched), no change to the who-and-when columns (they stay nullable - `p5_20`'s ruling of "nobody, never" for a row
-- nobody wrote stands). `p5_13` / `p5_15` trigger bodies are not edited, and this ALTER does not fire them: an ALTER is
-- not an UPDATE of a row, so NO new history rows are expected from this file.
--
-- WHAT CHANGES IN THE APPLICATION AFTER IT RUNS, named before it runs.
--   * Java and the schema agree about `active` for the first time. `ddl-auto: validate` was never reading those claims
--     (`application.yaml:70`, and the `create_date` ruling of 2026-11-01 says why), so the boot does not change, and
--     `EntityEqualsToleratesTheNullableColumnsTest.activeKeepsItsNullGuardClaimOnBothEntitiesEvenThoughTheLiveColumnIs
--     Nullable` - which was written against "the live columns answer is_nullable YES" - needs its own re-typing, because
--     the measurement its message quotes will no longer be true. That re-typing is a follow-up ask, not this file's work.
--   * The `equals` ruling of today becomes half-outdated: `active` is a column the schema now guarantees, so the
--     null-tolerant comparison of `active` stops being needed for STORED rows (it is still needed for a row Java built
--     and never inserted).
--   * A body naming `"active": null` is refused instead of possibly stored. Which layer refuses it has still never been
--     read: Hibernate's own nullability check reads the mapping claim and is expected to answer first; if something ever
--     reaches the statement, the database now answers a NOT NULL violation - and `web/ApiProblemAdvice.java` carries no
--     handler for a data-integrity failure (its handlers are Unauthorized, StorageFailure, UnknownIdentifier,
--     NoteAlreadyExists, StaleRevision, MissingRevision, DuplicateNoteTitle), so such a violation would surface as an
--     unmapped server error rather than one of this application's problem shapes. That is a named consequence, not a
--     fixed one.
--
-- WHO APPLIES IT. An ALTER needs the schema owner, so this file is behind the same wall as `p5_15` to `p5_20`: the role
-- this work can reach answers `current_user = notenode`, `rolsuper = false` and no CREATE on the schema, and every table
-- here is owned by `postgres`. Your hand, in the role `setup/sql/script.bat` already uses:
--
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p5_22_activeBecomesNotNull.SQL
--
-- ---------------------------------------------------------------------------
-- THE CHANGE ITSELF.

BEGIN;

ALTER TABLE public.note             ALTER COLUMN active SET NOT NULL;
ALTER TABLE public.notenode         ALTER COLUMN active SET NOT NULL;
ALTER TABLE public.note_history     ALTER COLUMN active SET NOT NULL;
ALTER TABLE public.notenode_history ALTER COLUMN active SET NOT NULL;

COMMIT;

-- ---------------------------------------------------------------------------
-- ITS OWN MEASUREMENTS, SELECT only, run after the ALTERs by the same file. Expected answers against the tree this file
-- was written on: the four null rules answer NO; `attnotnull` answers t four times; the row counts answer 16 / 7 / 113 /
-- 33 UNMOVED and the NULL counts 0 four times; `create_date` NULL still 1. Anything different is carried into
-- docs/P5-PLAN.md as measured.

SELECT 'is_nullable now', table_name, is_nullable FROM information_schema.columns
 WHERE column_name='active' AND table_name IN ('note','notenode','note_history','notenode_history') ORDER BY table_name;
SELECT 'attnotnull', a.attname, a.attnotnull FROM pg_attribute a WHERE a.attrelid IN ('note'::regclass,'notenode'::regclass,
        'note_history'::regclass,'notenode_history'::regclass) AND a.attname='active' ORDER BY a.attrelid::regclass::text;
SELECT 'null active rows', count(*) FROM public.note             WHERE active IS NULL;
SELECT 'null active rows', count(*) FROM public.notenode         WHERE active IS NULL;
SELECT 'null active rows', count(*) FROM public.note_history     WHERE active IS NULL;
SELECT 'null active rows', count(*) FROM public.notenode_history WHERE active IS NULL;
SELECT 'rows', (SELECT count(*) FROM public.note), (SELECT count(*) FROM public.notenode),
               (SELECT count(*) FROM public.note_history), (SELECT count(*) FROM public.notenode_history);
SELECT 'create_date NULL unmoved', count(*) FROM public.note WHERE create_date IS NULL;
