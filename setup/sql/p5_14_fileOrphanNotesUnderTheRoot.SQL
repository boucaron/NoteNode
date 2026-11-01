-- ---------------------------------------------------------------------------
-- setup/sql/p5_14_fileOrphanNotesUnderTheRoot.SQL
--
-- RUNG P5.14 (candidate D-30, THE PROTECTED ROOT), commit 3 of the rung. Written into this file BEFORE it is applied,
-- which is the limit the user put on live SQL the day ask (i) was answered YES (docs/P5-LOG.md sec 3a: "any SQL is
-- written into a setup/sql/ file BEFORE it is applied"). The ruling behind it is the user's own, quoted in
-- logs/p5_f112_answer_d30_ruling.txt: "we force always to have a least a root" ... "Ok let's do this then right now".
--
-- WHAT IT DOES: it files every note that has no parent onto the tree's root, so a note that no request in the shipped
-- app can ever list stops existing. That is the source of D-30: GET /notes/parent/{uuid} takes a uuid, so a note with
-- parent_notenode_id NULL is unreachable by every path the SPA has (measured, logs/p5_f68_rootitems_measurement.txt,
-- and re-measured for this rung in logs/p5_f145_sql_precheck_orphans.tsv / logs/p5_f146_sql_precheck_roots.tsv).
--
-- WHAT IT IS MEASURED TO DO ON THIS DATABASE, read out BEFORE the write (logs/p5_f145_sql_precheck_orphans.tsv):
--   1 row: note 05def414-8418-409a-b5c7-67e8a7d970ef "RootNote", parent NULL, active t, create_date 2025-04-01 21:16:32.675
-- and on the tree side (logs/p5_f146_sql_precheck_roots.tsv): 1 active root,
--   notenode c0b38e2c-b7fb-49f9-a55d-68e8a76a00d2a "NoteNode Documentation", parent NULL, create_date 2025-04-01 21:19:58.675.
-- 9 notes, 6 nodes, and ZERO notes pointing at a parent that does not exist (logs/p5_f147_sql_precheck_counts.tsv).
-- The protected note dba2c8c7-367e-4f2e-89e0-5cadc7988825 is NOT one of the rows this touches - it is not in the
-- orphan list - and the protected node is named here only as the root the code would pick, never as a literal below.
--
-- NO UUID IS WRITTEN IN THIS FILE, on purpose, the same rule the Java guard follows (NoteNodeService, NoteService):
-- "the root" is a QUERY - the ACTIVE node with parent_id IS NULL and the earliest create_date - so the file is a rule,
-- it runs unchanged on another dataset, and it does not hardwire this machine's fixture.
--
-- WHAT THIS FILE DOES NOT DO, said so it is not mistaken for an oversight: it does not change any table, column or
-- constraint (no schema change in this rung - ddl-auto: validate still stands and Flyway is still a P6.1 decision);
-- it does not add owner_id or a per-user root (there is no UserEntity and no owner_id anywhere, measured, which is
-- why "a root per new user" is P5.1 / P6 work); it does not touch the ON DELETE CASCADEs on note.parent_notenode_id
-- (createSchema.SQL:524) or notenode.parent_id (:542), which is P5.3's trash-and-restore decision; and it does not
-- delete anything. It is ONE UPDATE and two read-only counts.
-- ---------------------------------------------------------------------------

BEGIN;

-- The rows it will change are counted before they are changed, in the same transaction, so the file reports its own
-- blast radius instead of leaving it to be guessed afterwards.
SELECT count(*) AS notes_without_parent_before
  FROM note
 WHERE parent_notenode_id IS NULL;

UPDATE note n
   SET parent_notenode_id = r.id
  FROM (SELECT id
          FROM notenode
         WHERE parent_id IS NULL
           AND active = TRUE
         ORDER BY create_date ASC
         LIMIT 1) r
 WHERE n.parent_notenode_id IS NULL;

-- If the tree had no active root at all, the UPDATE above would change zero rows and the notes would still be
-- unreachable. That is the state the delete guard at NoteNodeService prevents, and this count is what says whether
-- this file actually did the job or found nothing to file.
SELECT count(*) AS notes_without_parent_after
  FROM note
 WHERE parent_notenode_id IS NULL;

COMMIT;
