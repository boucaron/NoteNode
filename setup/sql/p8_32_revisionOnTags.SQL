-- ---------------------------------------------------------------------------
-- setup/sql/p8_32_revisionOnTags.SQL
--
-- WHAT IT DOES, in one line. It gives every tag row the same write counter the note rows and the
-- folder rows already carry, named `revision`, starting at 0, so that a tag write can be REFUSED when
-- the tag has been changed by someone else since the caller read it - the uniform technique this
-- application already runs on `note` and `notenode` since `p5_17_revisionOnNoteAndNode.SQL`.
--
-- ONE COLUMN ON ONE TABLE, AND NOTHING ELSE:
--     public.tag.revision   bigint NOT NULL DEFAULT 0
--
-- WRITTEN, NOT APPLIED. This hand wrote the file and ran nothing: no `psql`, no connection to the live
-- database, no column created. It is applied by YOUR hand, in the role that owns the schema. Your word
-- of this session, verbatim: "Ok write the sql with the cmd line with absolute path and I will run it",
-- standing on the older ruling that SQL is your typing and not this hand's.
--
-- WHY THIS FILE RUNS BEFORE A LINE OF CODE IS WRITTEN, which is the ordering fact of this row and is
-- named here rather than discovered later. The application boots its own schema check: `ddl-auto:
-- validate` at `src/main/resources/application.yaml:70` against `jdbc:postgresql://localhost:5432/notenode`
-- (`application.yaml:63`), and 20 backend test files boot that application. `model/Tag.java` gains a
-- `revision` field in the NEXT act, and Hibernate reads a mapped field against a real column. So a
-- `revision` field that arrives BEFORE this column exists makes every one of those 20 boots fail, and
-- the suite and the gate go red. A column that arrives first is the safe half: until the application
-- reads it, the column sits there and changes nothing the running app does or the screens draw.
--
-- THE COMMAND LINE, ABSOLUTE, in the Windows spelling `psql` answers on this machine, so it runs from
-- any directory:
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p8_32_revisionOnTags.SQL
-- It is NOT added to `setup/sql/script.bat`, which is known-stale and stops at `p5_22`: the two tag
-- files before this one (`p8_30`, `p8_31`) were applied by your hand outside that script, and this one
-- follows them rather than the script.
--
-- THE ORDER IT RUNS IN. Apply this AFTER `p8_30_tagsAndTheirLinks.SQL` and AFTER
-- `p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL`, which after `createSchema.SQL`, `user.SQL`,
-- `p5_23_ownerIsTheLogin.SQL` and `p5_24_ownerIdBecomesNotNull.SQL`. There is no dependency of this file
-- on the two guards `p8_31` installs - it reads no link row and fires no trigger - but the tag table
-- must exist, and it exists only from `p8_30`.
--
-- WHY NOT NULL, AND WHY 0 - the same reasoning `p5_17` wrote for the two tables it stamped, kept word
-- for word so the three counters mean one thing. A column that may be empty is a column every reader
-- has to think about, and the write guard this row builds (`AND t.revision = :expected`, the shape
-- `NoteRepository.java:284,320,355,375,391,405` and `NoteNodeRepository.java:217,229,240,311` already
-- use) has nothing to compare against on a row that carries nothing. `DEFAULT 0` means the tag rows this
-- database already holds each start their counting at 0, so the FIRST guarded write of an old tag after
-- this file lands is an ordinary write and not a refusal. Counting from 1 would be the same thing with
-- one more rule to remember.
--
-- WHY `public.note_tag` IS NOT TOUCHED, which is the half of "uniform technique" left to your word and is
-- therefore NOT decided here. `public.note_tag` is a link: two columns (`note_id`, `tag_id`), no counter,
-- and no read of it hands the screen a counter to carry back - `dto/TagNoteLinkDTO` answers a flat pair,
-- which is what lets the notes table draw its chips with one request. Guarding the two link writes would
-- mean a second column on a second table AND a change to what the chip read answers, on a table whose
-- primary key is already the pair. The ruling this file serves is the restore and the tag-row writes: the
-- rename, the recolour, the mark, the restore. If you want the two link writes guarded too, that is
-- another file and another act, and it is your word to ask for.
--
-- WHAT IT DOES NOT DO. No index (nothing searches by this column). No trigger, no function, no
-- constraint - the two `p8_31` guards and their two functions are left exactly as they are. No row is
-- written and no stored value is touched: `owner_id`, `name`, `color_day`, `color_night`, `active` and
-- `create_date` of every tag row come back unchanged, and `DEFAULT 0` fills the new column for the rows
-- already there and writes nothing else. `public.note` and `public.notenode` are not touched - they carry
-- their counter since `p5_17`. `public.note_history` and `public.notenode_history` are not touched, and
-- their similar-looking `version_id` is the link to a previous saved copy of a row and NOT this counter,
-- the same difference `p5_17` wrote down.
--
-- WHO MAY APPLY IT. `public.tag` is owned by `postgres` - `p8_30` ends its tag block with
-- `ALTER TABLE public.tag OWNER TO postgres;` - and a table may only be altered by its owner or a
-- superuser, which is the same wall `p5_17` recorded: `ADD COLUMN` through the `notenode` role is a
-- refusal. Hence `-U postgres` on the line above.
--
-- IT IS SAFE TO RUN TWICE (`ADD COLUMN IF NOT EXISTS`): a second run answers a NOTICE and changes
-- nothing, and the verification SELECTs at the end answer the same numbers either way - the counters
-- do not move, because a NOTICE is not an UPDATE.
--
-- THE WORDS, so a reader of this file does not invent a third one. The column stays `active` and the
-- counter stays `revision`; neither is renamed by this file and nothing in the code is renamed by the
-- acts that follow it. The SCREEN words are the ones this application already uses for a soft-deleted
-- row - "Delete" (`menu.note.delete.label`, `menu.node.delete.label`), "Deleted"
-- (`common.state.deleted.label`), "Show deleted" (`common.tick.showDeleted.label`), "Restore"
-- (`common.button.restore.label`) - and your word of this session is what aligns the tag screens to them:
-- "Let's use the same terminology 'inactive' is 'deleted' so we don't change it."

-- THE ACT.
ALTER TABLE IF EXISTS public.tag
    ADD COLUMN IF NOT EXISTS revision bigint NOT NULL DEFAULT 0;

-- THE CHECK, run in the same pass so the apply reads its own answer.
-- WHAT TO EXPECT on the first run. The last reading the APPLICATION itself answered - read off its own
-- addresses and not from any psql, because `psql` is not on this hand's PATH - was thirteen tag names,
-- every one of them active. So expect: every tag row at 0, lowest 0, highest 0; and the three tables
-- reading the same shape - one column named `revision`, not nullable, defaulted to 0 - which is the
-- uniformity this file was asked to make true. If the tag count answers more than thirteen, that is your
-- own doing on your own screen and not a fault of this file; this file writes no row.
SELECT 'tag' AS table_name, COUNT(*) AS rows, COUNT(*) FILTER (WHERE revision = 0) AS at_zero,
       MIN(revision) AS lowest, MAX(revision) AS highest
  FROM public.tag
UNION ALL
SELECT 'note', COUNT(*), COUNT(*) FILTER (WHERE revision = 0), MIN(revision), MAX(revision)
  FROM public.note
UNION ALL
SELECT 'notenode', COUNT(*), COUNT(*) FILTER (WHERE revision = 0), MIN(revision), MAX(revision)
  FROM public.notenode;

SELECT table_name, column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
 WHERE table_schema = 'public' AND column_name = 'revision'
 ORDER BY table_name;

-- AND THE PROOF THAT NOTHING ELSE MOVED: the tag table's own column list, in order, after the act.
SELECT ordinal_position, column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public' AND table_name = 'tag'
 ORDER BY ordinal_position;
-- ---------------------------------------------------------------------------
