-- ---------------------------------------------------------------------------
-- setup/sql/p5_17_revisionOnNoteAndNode.SQL
--
-- WHAT IT DOES, in one line. It gives every note row and every folder row a counter named
-- `revision`, starting at 0, so that a write can be REFUSED when the row has been changed by
-- someone else since the caller read it. That is `P5.7`, row 5 of docs/P5-PLAN.md section 6
-- ("two windows editing the same note: the second save is refused instead of winning"), opened on
-- your words of 2026-10-30: the counter on BOTH tables ("Both"), named `revision` ("use revision"),
-- every stored row starting at zero ("start at zero").
--
-- TWO COLUMNS ON TWO TABLES, AND NOTHING ELSE:
--     public.note.revision      bigint NOT NULL DEFAULT 0
--     public.notenode.revision  bigint NOT NULL DEFAULT 0
--
-- THE TWO HISTORY TABLES ARE NOT TOUCHED, and their similar-looking column is named here so nobody
-- reads the two as one thing. `note_history.version_id` and `notenode_history.version_id` are the
-- LINK to the previous saved copy of the same row - the chain the history piece built
-- (`p5_13_historyChainOneTarget.SQL`, `p5_15_historyCarriesItsRowsOwnActive.SQL`). `revision` is the
-- counter a write has to name before it is allowed to write. Same word, two meanings, two tables,
-- and the difference is written down rather than left to be discovered.
--
-- WHY NOT NULL, AND WHY 0. A column that may be empty is a column every reader has to think about,
-- and the write guard this piece builds has nothing to compare against on a row that carries nothing.
-- DEFAULT 0 means the rows this database already holds (11 notes and 7 folders at the reading of
-- 2026-10-30, before this file ran) each start their counting at 0, so the FIRST save of an old row
-- after this file lands is an ordinary save and not a refusal. Counting from 1 would have meant the
-- same thing with one more rule to remember.
--
-- WHAT IT DOES NOT DO: no index (nothing searches by this column), no trigger, no history row, no
-- touched value in any stored row - title, content, parent and active flag of every existing row come
-- back unchanged, and the two history tables keep every row they have. `DEFAULT 0` fills the new
-- column for the rows already there and writes nothing else.
--
-- WHO MAY APPLY IT, measured on 2026-10-30 and not assumed. Read-only:
--     current_user = notenode, rolsuper = false
--     pg_tables: note, note_history, notenode, notenode_attachments, notenode_history - ALL owned by
--                `postgres`
--     pg_namespace: public owned by pg_database_owner, and notenode holds `U` (USAGE) only
-- A table may only be altered by the table's owner (or a superuser). `ADD COLUMN` on a `postgres`
-- table through the `notenode` role is therefore a refusal, the same wall `p5_15` recorded for
-- `CREATE OR REPLACE FUNCTION`. This file is applied in the role `setup/sql/script.bat` already uses:
--     psql -U postgres -h localhost -p 5432 -d notenode -f setup\sql\p5_17_revisionOnNoteAndNode.SQL
--
-- IT IS SAFE TO RUN TWICE (`ADD COLUMN IF NOT EXISTS`): a second run answers a NOTICE and changes
-- nothing, and the verification SELECT at the end answers the same numbers either way.
-- ---------------------------------------------------------------------------

ALTER TABLE IF EXISTS public.note
    ADD COLUMN IF NOT EXISTS revision bigint NOT NULL DEFAULT 0;

ALTER TABLE IF EXISTS public.notenode
    ADD COLUMN IF NOT EXISTS revision bigint NOT NULL DEFAULT 0;

-- THE CHECK, run in the same pass so the apply reads its own answer.
-- WHAT TO EXPECT, first run on the data of 2026-10-30: 11 note rows and 7 folder rows, every one of
-- them reading revision 0, and no history table named at all.
SELECT 'note' AS table_name, COUNT(*) AS rows, COUNT(*) FILTER (WHERE revision = 0) AS at_zero,
       MIN(revision) AS lowest, MAX(revision) AS highest
  FROM public.note
UNION ALL
SELECT 'notenode', COUNT(*), COUNT(*) FILTER (WHERE revision = 0), MIN(revision), MAX(revision)
  FROM public.notenode;

SELECT table_name, column_name, is_nullable, column_default
  FROM information_schema.columns
 WHERE table_schema = 'public' AND column_name = 'revision'
 ORDER BY table_name;
