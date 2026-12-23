-- WP-DB-2 SCHEMA HALF  (THE `active` FLAG ON public.note_attachment -- WRITTEN BY THIS HAND, NOT APPLIED, NOT COMMITTED, NOT RUN.)
--
-- NAME AND PLACE ARE THE OWNER'S RULING, NOT THIS HAND'S. His word of 2026-11-11, at the stop after `d6bbeae`, is the
-- single letter "B": this file lands UNNUMBERED as `setup/sql/attachmentActiveFlag.SQL`, in the family he ruled for this
-- workstream (`appRole.SQL`, beside `user.SQL` and `createSchema.SQL`), and NOT as `p8_35_...` -- a `p8` number would read
-- as P8 reopening, which his ruling forbids ("P8 stays done and finished") -- and NOT under a new `p9` series, which would
-- name a phase he has not opened. The precedent it copies in shape is `setup/sql/p8_34_activeFlagOnTagLinks.SQL`, which
-- gave the same flag to `public.note_tag`; the ruling record of this stop stands in its ledger block.
--
-- WHAT IT DOES, in one line. It gives `public.note_attachment` a fourth column, `active boolean NOT NULL DEFAULT true`,
-- and writes down in the table's own comment that inactive pairs are the DESIGN (the owner's word `T1`) -- and nothing else.
--
-- HIS WORDS IT ANSWERS, VERBATIM, IN ORDER (2026-11-11, at the stop after `9907834`): "Ok let's do the LONG-TERM 2",
-- "Generate me a plan for that.", "T1", "A", "B", "yes, write it I run it", "yes", "yes", "Let's go faster give me the sql
-- scripts to run the migration". The plan it is the schema half of is `docs/DB-SECURITY-PLAN.md` section 5 (WP-DB-2;
-- the plan left the tree 22 Dec 2026 at eef38fb and reads with git show 6e0618e:docs/DB-SECURITY-PLAN.md), and
-- `T1` is its ruled fork: inactive rows on `note_attachment` are ACCEPTED FOREVER, no purge is opened, no reverse read is
-- written, and `T2` is not asked -- its re-open trigger stands in that plan's section 5.
--
-- THIS IS HALF OF WP-DB-2, AND IT SAYS SO. The other half is CODE and it is not in this file and not written by this act:
-- `deleteAllForNote` (`NoteAttachmentLinkRepository.java:59-61`) becoming three statements (deactivate all / re-activate the
-- pairs the markdown still names / insert only the new ones), `NoteAttachmentLinkService.java:179` and `:204` moving with
-- it, the reads gaining `active`, `model/NoteAttachmentLink.java` gaining the fourth mapped field, and the ELEVEN-statement
-- count families moving ON PURPOSE with the new number named in the commit message (`repository/GuardedWriteClearingTest.java:37`,
-- `repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest.java:32` and `:272`). Until that half lands,
-- `notenode_app` keeps its one DELETE grant and LONG-TERM 2 is NOT yet true.
-- (SINCE 2026-11-13 THAT LAST SENTENCE IS HISTORY. The code half landed -- `6f34304` took `deleteAllForNote` out of the
-- repository, `cb507b3` landed the marking sync, `76d6ccf` mapped the flag -- and the `REVOKE` in section 5 below stopped
-- being a comment on the owner's word "Implement A3, then run A5". LONG-TERM 2 is true of this chain: 0 DELETE for
-- `notenode_app`, measured in `appRole.SQL` census 5 (c) and guarded by ROW 9 of
-- `SetupSqlChainAgainstARealPostgresUnderTestcontainersTest`.)
--
-- IT IS SAFE TO APPLY BEFORE THE CODE HALF, AND THAT ORDER IS ON PURPOSE, NOT A SHORTCUT. `application.yaml:70` is
-- `ddl-auto: validate`, which refuses a MAPPED column the database does not have and says nothing about a column the entity
-- does not map -- so the column must exist first and the mapping may follow. Today's sync (DELETE every link of the note,
-- then INSERT the whole set again, `NoteAttachmentLinkService.java:179` and `:204`) keeps working untouched, and every row
-- it re-inserts comes out `active = true` by the default. 0 row of any table is read, written, marked or removed by this file.
--
-- IT IS SAFE TO RUN TWICE. `ADD COLUMN IF NOT EXISTS` adds nothing the second time and the two COMMENT lines re-state the
-- same sentences. No row is touched by either run. The one honest limit is the same one every ALTER here carries: this is
-- DDL on a live table, so it is applied once, deliberately, on the owner's word.
--
-- WHO RUNS IT. The owner's hand, on the standing ruling of `ASK 3` in docs/P8-PLAN.md section 6 and on his word of
-- 2026-11-09, verbatim: "Implement the Sql scripts and I will run those manually." No password and no variable are needed,
-- and no secret appears in this file. The command line, absolute:
--
--   psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\attachmentActiveFlag.SQL
--   (the whole run order, WP-DB-1 first and this file second, with the answers each census must give, is written in
--    C:\msys64\home\admin\github\boucaron\NoteNode\logs\wp_db_run_order_20261111.md)
--
-- WHY `-U postgres` IS NAMED, the reason `p8_34:44-46` gives: `postgres` owns the tables of this schema, and a column added
-- to a table is owned by whoever ran the statement.
--
-- IT ADDS NO INDEX, NO CONSTRAINT, NO TRIGGER, NO FUNCTION, AND THE ABSENCE IS ARGUED, NOT ACCIDENTAL. The pair key
-- `PRIMARY KEY (note_id, sha256_signature)` (`p5_18:91`) already answers "the links of THIS note", which is the read the
-- three-statement sync needs, and `idx_note_attachment_signature` (`p5_18:120`) already answers the reverse question. An
-- index carrying `active` would serve only a tombstone read, and `T1` rules that nobody performs one
-- (`NoteAttachmentLinkRepository.java:30-33` leaves the reverse read unwritten). If the `T2` measurement in section 5 of
-- `docs/DB-SECURITY-PLAN.md` (left the tree 22 Dec 2026; git show 6e0618e:docs/DB-SECURITY-PLAN.md) is ever taken and the inactive share dominates, an index becomes a ruling to make THEN -- with
-- the numbers, on his word. It is also honest to say who would not notice either way: `scripts/schema-freshness.py` compares
-- tables, named constraints, indexes and triggers, and says in its own header (lines 46-48) that COLUMNS, nullability,
-- defaults and grants are NOT drift it can see. So this file adds nothing that check folds, and a new `setup/sql` text
-- moves no gate run (`scripts/gate.sh` runs the five frontend and two backend checks, the census and the dist read).
--
-- PostgreSQL 11 AND NEWER, and this database is recorded as **16.8** twice by PREVIOUS hands (`p8_34:47`, read off the boot
-- log of 2026-11-10, and `setup/README.md:76-77`); this hand made 0 database read. In 11 and newer, `ADD COLUMN ... NOT NULL
-- DEFAULT true` fills the rows that are already there with the default and rewrites no table -- so every link this database
-- already holds comes out ACTIVE, which is the only answer that can be true of them: nothing of this table has ever been
-- marked before now.

-- ---------------------------------------------------------------------------
-- 1. THE FLAG, the fourth column of the table, beside the pair and its first-written timestamp.
-- ---------------------------------------------------------------------------

ALTER TABLE IF EXISTS public.note_attachment
    ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.note_attachment.active IS
    'This note uses this file now, or it stopped using it and the pairing is kept. Set false when the note''s own markdown '
    'no longer names the file, set true when it names it again -- and a pair named again is REVIVED in place, because the '
    'primary key (note_id, sha256_signature) is already taken and the same pair cannot be inserted twice. Ruled by the '
    'owner''s word of 2026-11-11, verbatim: "T1" -- inactive rows of this table are ACCEPTED, forever, with no purge opened '
    'and no reverse read written; the growth is the design and not the accident. Shaped on public.note_tag.active '
    '(`setup/sql/p8_34_activeFlagOnTagLinks.SQL:57-67`) and, behind that, on public.note.active and public.notenode.active.';

-- ---------------------------------------------------------------------------
-- 2. THE TABLE'S OWN SENTENCE, RESTATED IN NEW WORDS, IN THIS FILE.
--    `p5_18_attachmentLinksOnNotes.SQL:101-104` stands COMMITTED AND UNMOVED -- its text is never edited. What changes is
--    the LIVE comment, which now carries the clause `T1` added: the table is still never purged, and its inactive pairs
--    now accumulate on purpose. Restating a comment in a new file is the house way (p8_34 restated its own cap the same way);
--    rewriting a committed file is not.
-- ---------------------------------------------------------------------------

COMMENT ON TABLE public.note_attachment IS
    'Which uploaded file which note uses: one row per note-and-file. Derived from the note''s own markdown by the '
    'application at every note save; never edited on its own, never purged, and a file may be linked by any number of '
    'notes. Since the owner''s word "T1" of 2026-11-11 a pairing that stops is MARKED, not removed: `active = false` keeps '
    'the row, inactive pairs accumulate by design, and no read is built to purge them.';

-- ---------------------------------------------------------------------------
-- 3. WHAT TO READ AFTER IT IS RUN, in the order the answers matter. Every one of them is a READ, and the expected answer is
--    written next to the question it asks. (The `p8_34:136-183` habit: verify, do not hope.)
-- ---------------------------------------------------------------------------

-- 3a. The column is there, NOT NULL, defaulted true, and it is the FOURTH column of the table.
SELECT 'note_attachment columns' AS what,
       a.attname AS column_name,
       format_type(a.atttypid, a.atttypmod) AS type,
       a.attnotnull AS not_null,
       pg_get_expr(d.adbin, d.adrelid) AS default_value
  FROM pg_attribute a
  LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
 WHERE a.attrelid = 'public.note_attachment'::regclass
   AND a.attnum > 0
   AND NOT a.attisdropped
 ORDER BY a.attnum;

-- 3b. The flag now stands on FIVE subject-facing tables where it stood on four (note, note_history, notenode,
--     notenode_history from `createSchema.SQL`, tag and note_tag from `p8_30` and `p8_34`) -- READ THE ANSWER, do not trust
--     this line: it counts tables, and the honest number is the one the query prints.
SELECT table_name, column_name, is_nullable, column_default
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND column_name = 'active'
 ORDER BY table_name;

-- 3c. NOTHING was marked by this file. Expected after this file ALONE: 0 inactive rows -- the flag was born active.
SELECT 'links in note_attachment' AS what, COUNT(*) FROM public.note_attachment;
SELECT 'inactive links (must be 0 after this file alone)' AS what, COUNT(*) FROM public.note_attachment WHERE NOT active;

-- 3d. THE GROWTH LINE `T1` ACCEPTS, and the measurement that re-opens `T2` if it ever gets big enough to matter
--     (`docs/DB-SECURITY-PLAN.md` section 5; the plan left the tree 22 Dec 2026 at eef38fb, reads with
--     git show 6e0618e:docs/DB-SECURITY-PLAN.md). Expected today: 0 inactive, and no note carrying more inactive pairs than active.
--
-- CORRECTED 2026-11-11, ON THE OWNER'S WORD "1. ok fix it", and the correction is written here rather than carried quietly.
--     The third count below read `count(*) FILTER (active)`, which Postgres rejects -- `ERROR: syntax error at or near
--     "active"`, reported at file line 130 -- and it is what stopped the FIRST RUN of this file at 20:14 on 2026-11-11, when
--     that run carried `-v ON_ERROR_STOP=1`. Censuses 3d, 3e and 3f were then run by the owner's hand as separate queries
--     (answers 2 indexes, 0 triggers, 9 grant rows, DELETE grant 1 -- written in
--     C:\msys64\home\admin\github\boucaron\NoteNode\logs\wp_db_run_order_20261111.md). `FILTER (WHERE ...)` is the shape
--     every other census in `setup/sql` already uses (`p5_17:57, 61`, `p5_28:308`, `p8_32:94, 98, 101`, `p8_33:100, 104, 107,
--     110`); this line was the only one in the whole tree that did not.
SELECT count(*) AS total_pairs,
       count(*) FILTER (WHERE NOT active) AS inactive_pairs,
       count(*) FILTER (WHERE active) AS active_pairs
  FROM public.note_attachment;

SELECT note_id,
       count(*) AS pairs,
       count(*) FILTER (WHERE NOT active) AS inactive_pairs
  FROM public.note_attachment
 GROUP BY note_id
 HAVING count(*) FILTER (WHERE NOT active) > 0
 ORDER BY inactive_pairs DESC;

-- 3e. The shape of the table is UNCHANGED where this hand promised not to touch it. Expected: 2 indexes (the pair PRIMARY
--     KEY and `idx_note_attachment_signature`) and 0 triggers -- this table has never had a trigger, and `T1` needed none.
SELECT 'indexes on note_attachment' AS what, indexname
  FROM pg_indexes
 WHERE tablename = 'note_attachment'
 ORDER BY indexname;

SELECT 'row triggers on note_attachment (must be 0)' AS what, COUNT(*)
  FROM pg_trigger
 WHERE tgrelid = 'public.note_attachment'::regclass
   AND NOT tgisinternal;

-- 3f. THE ROLE CENSUS, re-stated here because it is the number the whole plan is measured by. Expected SINCE 2026-11-13:
--     0 DELETE for `notenode_app`, because `appRole.SQL` no longer grants it and the `REVOKE` in section 5 below runs in
--     this same chain. Expected of this file as applied from 2026-11-11 to 2026-11-13: 1, the grant `appRole.SQL` then
--     gave on THIS table, taken away afterwards by the owner's own hand.
SELECT table_name, string_agg(privilege_type, ',' ORDER BY privilege_type) AS privileges
  FROM information_schema.role_table_grants
 WHERE grantee = 'notenode_app'
 GROUP BY table_name
 ORDER BY table_name;

SELECT count(*) AS delete_grants_held_by_notenode_app
  FROM information_schema.role_table_grants
 WHERE grantee = 'notenode_app' AND privilege_type = 'DELETE';

-- ---------------------------------------------------------------------------
-- 4. THE CODE HALF THIS FILE DOES NOT DO, named now so the next act is not invented on the spot. None of it can be built
--    before this file is applied (a mapped column the database does not have fails the `ddl-auto: validate` boot), and the
--    owner's COMMIT WORD, the harness run and ONE gate run belong to that act, not to this file.
--      - `model/NoteAttachmentLink.java` gains the fourth mapped field (`updatable` stays false for the pair, the flag is
--        the one thing a link row may change), and the three-field lists in its tests become four while
--        `NoteAttachmentLinkKey` STAYS the pair -- the identity of a link is still note_id plus sha256_signature.
--      - `NoteAttachmentLinkRepository#deleteAllForNote` (one bulk statement today, `:59-61`) is replaced by THREE bulk
--        statements: deactivate all of this note's links, re-activate the pairs the content names, insert only the new ones.
--        `flushAutomatically` / `clearAutomatically` and the return-value-as-a-number habit (`:41-48`) carry over, and the
--        "WHY NO GUARD ON THIS STATEMENT" reasoning (`:49-54`) still holds -- a link set has no counter and no race of its own.
--      - `NoteAttachmentLinkService#syncNote` (`:177-209`) keeps its order (the note write first, then the links) and its
--        `SyncResult` three numbers, and the count it returns must still mean something testable after three statements.
--      - The ELEVEN-statement families move ON PURPOSE, WITH THE NEW NUMBER WRITTEN IN THE COMMIT MESSAGE:
--        `repository/GuardedWriteClearingTest.java:37` and `repository/TagWritesCarryTheirCounterTheirOwnerAndTheirClearingFlagTest.java:32,272`
--        -- ELEVEN becomes TWELVE (if the insert stays `saveAll`) or THIRTEEN (if the insert becomes a fourth named bulk
--        statement). A silent move of that number is the failure this house already guards against.
--      - The test that must EXIST and does not today: "save the same note twice, the link count is the same both times" --
--        the re-activation half is where a bug lives, because a pair deactivated and not re-activated silently drops a link
--        while the file row lives on. Today's DELETE-then-INSERT-all hides it; the marked form exposes it.
--      - The harness specs that read attachments stay as they are (`e2e/uploadInsert.spec.ts`, 3 tests, is the one that
--        crosses this table on every save); `src/features`, `package.json` and `pom.xml` stay put.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 5. THE LAST HALF OF LONG-TERM 2, RUNNABLE SINCE 2026-11-13 (the owner's word, verbatim: "Implement A3, then run A5").
--    From 2026-11-11 to 2026-11-13 the line below WAS a comment on purpose: running it before the code half existed would
--    have made every note save that carries an attachment link answer a permission error, because `deleteAllForNote` still
--    issued a DELETE until the code half replaced it. That half landed -- the bulk DELETE left
--    `NoteAttachmentLinkRepository` at `6f34304`, the three-statement marking sync landed at `cb507b3` -- and the same
--    statement had already been run on the live database by the owner's own hand, with the harness answering 26 PASSED
--    over it (ledger block `p6_r914`). So it is a statement now, not a note.
--
--    IT IS IDEMPOTENT AND IT SETTLES BOTH SHAPES OF THE CHAIN: a database built by the chain BEFORE 2026-11-13 loses a
--    grant it was never meant to keep, and a database built AFTER it never held the grant to lose, because `appRole.SQL`
--    now grants SELECT, INSERT and UPDATE on this table exactly like on the other eight. It runs 22nd, after `appRole.SQL`
--    at 21st, which is the whole reason it sits here and not there. Nothing else about the role moves: the maintenance
--    role `notenode` keeps the DELETE it has today for `setup/sql/p5_16_purgeOrphanedHistory.SQL`, which is the owner's
--    hand and not the application.

REVOKE DELETE ON TABLE public.note_attachment FROM notenode_app;

--    What this makes answer 0 is `appRole.SQL` census 5 (c) and the census 3f above. What guards it is ROW 9 of
--    `SetupSqlChainAgainstARealPostgresUnderTestcontainersTest`, which reads the census out of the built database AND
--    refuses a DELETE by this role with `42501`. This file still creates no table, no column, no index, no constraint, no
--    trigger and no function, and it reads, writes, marks or removes 0 row.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 6. ROLL BACK, if the ruling is ever withdrawn. Soft delete only, never a purge: the line below removes the flag and
--    nothing else, because this file added no index, no constraint, no trigger and no function. Written as a comment so
--    nothing is run by accident.
-- ---------------------------------------------------------------------------
-- ALTER TABLE public.note_attachment DROP COLUMN IF EXISTS active;
-- ...and re-run setup/sql/p5_18_attachmentLinksOnNotes.SQL unchanged to put the table comment back to its own wording
--    (the same file, the same sentence, the same three column comments).

-- WHAT THIS HAND RAN: nothing. 0 psql, 0 connection, 0 query, 0 apply, 0 database read, 0 row read / written / marked /
-- removed. The draft it came from stands UNDELETED at C:\msys64\tmp\p8_r1160_wp_db_2_attachment_active_flag.SQL, and this
-- file stands in the repository at the name and place his word "B" ruled -- UNCOMMITTED until he orders it BY PATH with its
-- own message, exactly as `appRole.SQL` was at the same stop (ruled "B", written by this hand, landed as `c45f6df`).
