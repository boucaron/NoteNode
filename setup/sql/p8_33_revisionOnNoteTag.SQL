-- ---------------------------------------------------------------------------
-- setup/sql/p8_33_revisionOnNoteTag.SQL
--
-- WHAT IT DOES, in one line. It gives every TAG LINK row the same write counter the note rows, the folder rows and -
-- since `p8_32` - the tag rows already carry, named `revision`, starting at 0, so that a link can be REFUSED when the
-- pair has been changed by someone else since the caller read it. YOUR word of this session, verbatim: "Yes a counter
-- is needed on the note_tag to align with notes/nodes." This file is that ruling's schema half and nothing else.
--
-- ONE COLUMN ON ONE TABLE, AND NOTHING ELSE:
--     public.note_tag.revision   bigint NOT NULL DEFAULT 0
--
-- WRITTEN, NOT APPLIED. This hand wrote the file and ran nothing: no `psql`, no connection to the live database, no
-- column created. It is applied by YOUR hand, in the role that owns the schema, standing on the older ruling that SQL
-- is your typing and not this hand's (docs/P8-PLAN.md section 43: "Implement the Sql scripts and I will run those
-- manually") and on the same shape `p8_32` was carried in.
--
-- THE COMMAND LINE, ABSOLUTE, in the Windows spelling `psql` answers on this machine, so it runs from any directory:
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p8_33_revisionOnNoteTag.SQL
-- It is NOT added to `setup/sql/script.bat`, which is known-stale and stops at `p5_22`: `p8_30`, `p8_31` and `p8_32`
-- were all applied by your hand outside that script, and this one follows them.
--
-- WHO MAY APPLY IT. `public.note_tag` is owned by `postgres` - `setup/sql/p8_30_tagsAndTheirLinks.SQL:167` ends its
-- note_tag block with `ALTER TABLE public.note_tag OWNER TO postgres;` - and a table may only be altered by its owner
-- or a superuser. `ADD COLUMN` through the `notenode` role is a refusal, which is the wall `p5_17` and `p8_32` recorded
-- for the other three tables. Hence `-U postgres` on the line above.
--
-- THE ORDER IT RUNS IN. Apply this AFTER `p8_30_tagsAndTheirLinks.SQL` (which CREATES the table), after
-- `p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL` (which installs the two guards) and after
-- `p8_32_revisionOnTags.SQL` (which gave the counter to `public.tag`). There is no dependency of this file on the two
-- guards and no dependency between the two counter columns - but the table must exist, and it exists only from `p8_30`.
--
-- WHY THIS FILE RUNS BEFORE A LINE OF CODE IS WRITTEN - and why the order was MEASURED this time and not assumed.
-- `src/main/resources/application.yaml:63` is `jdbc:postgresql://localhost:5432/notenode` and `:70` is `ddl-auto:
-- validate`, and the backend was restarted on your word at 2026-11-09 18:40 (pid 9272, `logs/backend.log`): the boot
-- now ANSWERED, in 4.023 seconds, against the live schema - which is the first time this phase has had a real reading
-- of `ddl-auto: validate` rather than a reason to fear it. That reading proves the rule directly: `model/Tag`'s
-- `revision` field matched `public.tag`'s `revision` column because `p8_32` landed first, and the four guarded tag
-- statements plus `findInactiveTagsOfCaller` parsed when the persistence unit was built. So mapping `revision` on
-- `model/NoteTag` BEFORE this column exists would fail the next boot exactly the way `p8_32`'s header predicted: the
-- column arrives first, the mapping follows.
--
-- WHY NOT NULL, AND WHY 0 - the same reasoning `p5_17` wrote for the note and folder tables and `p8_32` copied for the
-- tag table, kept word for word so the four counters mean one thing. A column that may be empty is a column every
-- reader has to think about, and the write guard this ruling builds has nothing to compare against on a row that
-- carries nothing. `DEFAULT 0` means the link rows this database already holds each start their counting at 0, so the
-- FIRST guarded write of an old link is an ordinary write and not a refusal. Counting from 1 would be the same thing
-- with one more rule to remember.
--
-- WHAT IT DOES NOT DO. No index (nothing searches by this column; the primary key of `public.note_tag` IS the pair
-- `(note_id, tag_id)` and it is unchanged). No trigger, no function, no constraint: the two `p8_31` guards
-- `refuse_note_tag_across_accounts` and `refuse_sixth_tag_per_note` and their two functions are left exactly as they
-- are, and this file reads the guards' own text to say WHY the column cannot disturb them - the two bodies name only
-- `NEW.note_id`, `NEW.tag_id`, `OLD.note_id` and `OLD.tag_id` and `RETURN NEW` (`setup/sql/
-- p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL:70-149`); a column neither of them names cannot change what either of
-- them judges. No row is written and no stored value is touched: `note_id` and `tag_id` of every link row come back
-- unchanged and `DEFAULT 0` fills the new column for the rows already there. `public.note`, `public.notenode`,
-- `public.tag`, `public.note_history` and `public.notenode_history` are not touched - the first three carry their
-- counter since `p5_17` and `p8_32`, and the two history tables' similar-looking `version_id` is the link to a
-- previous saved copy of a row and NOT this counter, the same difference `p5_17` wrote down.
--
-- IT IS SAFE TO RUN TWICE (`ADD COLUMN IF NOT EXISTS`): a second run answers a NOTICE and changes nothing, and the
-- verification SELECTs at the end answer the same numbers either way - the counters do not move, because a NOTICE is
-- not an UPDATE.
--
-- WHAT THE COLUMN MAKES POSSIBLE, AND THE ONE THING IT DOES NOT SETTLE, said here rather than discovered in the code.
-- Today `model/NoteTag` maps two columns and nothing else, `NoteTagRepository` declares NO bulk write, and the two link
-- writes are a save of a pair and a delete of a pair - so nothing about a link can be refused as stale. This column is
-- what makes refusal possible, and it exposes one asymmetry that is a ruling and not a detail:
--   - THE DETACH (the way a link goes away) is a write on a row that EXISTS, so it can name the counter the row
--     carries and be refused when the row moved - the twin of `DELETE /notes/{id}` and `DELETE /notenodes/{id}`.
--   - THE ATTACH creates the row. A row that does not exist yet has no counter to name, so an attach cannot be
--     guarded the way an update is; what it can do is ANSWER the new row's own 0 and let the next write name that.
--     That is the same shape `TagService#createOrBringBack` and `POST /tags` already hold on the tag table.
--   - For either half to be nameable at a screen, the counter has to TRAVEL: `dto/TagNoteLinkDTO` answers a flat pair
--     (noteId, tagId, name, colorDay, colorNight) with no number in it today, which is what lets the notes table draw
--     its chips from one request. Putting the counter in that answer is a change to what `GET /tags/ofNotes` answers
--     and it is the ruling this file names and does NOT make.
-- WHAT THIS FILE IS THEREFORE: the schema half of your ruling, standing on its own, with the code half waiting on the
-- two questions above. It writes no row, fires no trigger and changes no behaviour of the running application: until
-- the mapping reads the column, the column sits there.
--
-- THE WORDS, so a reader of this file does not invent a third one. The pair columns stay `note_id` and `tag_id`, the
-- key stays the pair, and the counter stays `revision`; nothing is renamed by this file. `model/NoteTagKey` is the
-- identifier class and gains NOTHING from this ruling - the pair is how you REACH the row, the counter is a value the
-- row carries, and `NoteTagKey` mirroring `NoteTag`'s own `@Id` fields name for name is pinned twice in
-- `backend/src/test` (model/TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest and model
-- /TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest) precisely so the two cannot drift.

-- THE ACT.
ALTER TABLE IF EXISTS public.note_tag
    ADD COLUMN IF NOT EXISTS revision bigint NOT NULL DEFAULT 0;

-- THE CHECK, run in the same pass so the apply reads its own answer.
-- WHAT TO EXPECT on the first run. The last reading the APPLICATION itself answered - read off its own addresses and
-- not from any psql, because `psql` is not on this hand's PATH - was `GET /tags/notes` answering 0 rows and the notes
-- table drawing 0 chips: NO note carried any tag (docs/P8-PLAN.md sections 58 and 59). So expect either 0 rows (nothing
-- was tagged since that reading) or the number of links you have meanwhile made on your own screen - and in both cases
-- every one of them at 0, lowest 0, highest 0. If the count is not 0, that is your doing on your own screen and not a
-- fault of this file: this file writes no row.
SELECT 'note_tag' AS table_name, COUNT(*) AS rows, COUNT(*) FILTER (WHERE revision = 0) AS at_zero,
       MIN(revision) AS lowest, MAX(revision) AS highest
  FROM public.note_tag
UNION ALL
SELECT 'tag', COUNT(*), COUNT(*) FILTER (WHERE revision = 0), MIN(revision), MAX(revision)
  FROM public.tag
UNION ALL
SELECT 'note', COUNT(*), COUNT(*) FILTER (WHERE revision = 0), MIN(revision), MAX(revision)
  FROM public.note
UNION ALL
SELECT 'notenode', COUNT(*), COUNT(*) FILTER (WHERE revision = 0), MIN(revision), MAX(revision)
  FROM public.notenode;

-- THE UNIFORMITY ITSELF, read table by table: FOUR tables, ONE column named `revision`, each bigint, each NOT NULL,
-- each defaulted to 0. Before this file the answer was THREE (note, notenode, tag); after it the answer is four.
SELECT table_name, column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
 WHERE table_schema = 'public' AND column_name = 'revision'
 ORDER BY table_name;

-- AND THE PROOF THAT NOTHING ELSE MOVED: the link table's own column list, in order, after the act. Expect note_id (1),
-- tag_id (2), revision (3) - and the primary key of the pair unchanged.
SELECT ordinal_position, column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public' AND table_name = 'note_tag'
 ORDER BY ordinal_position;

-- AND THE PROOF THAT THE TWO GUARDS ARE STILL THERE AND STILL TWO, so a reader of the answer can see this column did
-- not disturb them.
SELECT trigger_name, event_manipulation, event_object_table, action_timing
  FROM information_schema.triggers
 WHERE trigger_schema = 'public' AND event_object_table = 'note_tag'
 ORDER BY trigger_name;
-- ---------------------------------------------------------------------------
