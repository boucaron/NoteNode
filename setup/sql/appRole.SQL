-- appRole.SQL  (WP-DB-1 OF docs/DB-SECURITY-PLAN.md -- WRITTEN BY THIS HAND, NOT APPLIED, NOT COMMITTED, NOT RUN.)
--
-- NOTE 22 Dec 2026+: docs/DB-SECURITY-PLAN.md, named in this header and inside the two COMMENT ON literals
-- below, left the tree at eef38fb; it reads whole with git show 6e0618e:docs/DB-SECURITY-PLAN.md, and the
-- landed role shape lives in setup/README.md. The two COMMENT ON literals keep the plan's name UNCHANGED on
-- purpose: they are the text this file applied to both live databases (docs/STATE.md records both passes),
-- and re-pointing them here would make this file disagree with the role comments the databases actually
-- hold. 0 privilege, 0 grant and 0 row of this file moved with the note.
--
-- NAME AND PLACEMENT ARE THE OWNER'S RULING, NOT THIS HAND'S. His word of 2026-11-11, at the stop after `2c54582`, is the
-- single letter "B": this file lands UNNUMBERED as `setup/sql/appRole.SQL`, in the family of `user.SQL`,
-- `userKeycloak.SQL` and `createSchema.SQL`, and NOT as `p8_35_...` -- a `p8` number would read as P8 reopening, which his
-- ruling forbids ("P8 stays done and finished"). Ruling record: C:\msys64\tmp\p8_r1155_b_ruling.md; the ask it answers is
-- `docs/P8-PLAN.md` section 106 item (1). The highest number in `setup/sql` stays `p8_34` and the chain stays closed.
--
-- WHAT IT DOES, in one line. It creates a SECOND runtime role, `notenode_app`, that can read, insert and update this
-- application's nine tables -- and that, in this first step, can DELETE exactly one of them: `public.note_attachment`.
--
-- WHAT THAT SENTENCE MEANT, AND WHAT THIS FILE DOES SINCE 2026-11-13 (the owner's word, verbatim: "Implement A3, then run
-- A5"). The two lines above are the state of 2026-11-11 and they are left where they were written. The exception they name
-- IS GONE. The code half it was waiting for landed first: `deleteAllForNote` left `NoteAttachmentLinkRepository` at
-- `6f34304`, `NoteAttachmentLinkService.syncNote` became the three-statement marking path at `cb507b3`, and
-- `attachmentActiveFlag.SQL` added the `active` flag and was applied. This file now grants SELECT, INSERT and UPDATE on all
-- nine tables and NO DELETE on any of them, which is LONG-TERM 2 of `docs/DB-SECURITY-PLAN.md` (see the NOTE at
-- the head of this file -- the plan left the tree 22 Dec 2026) -- census 5 (c) below
-- answers 0, and the shape is guarded by a test row rather than by a comment. The statement that takes the stale grant
-- away from databases the OLDER chain already built lives in `setup/sql/attachmentActiveFlag.SQL` section 5, which runs
-- AFTER this file in `script.bat` (this file 21st, that one 22nd), so one run of the chain settles both shapes. Still 0
-- row of any table is read, written, marked or removed by this file, in either shape.
--
-- HIS WORDS IT ANSWERS, VERBATIM, IN ORDER (2026-11-11, at the stop after `2c54582`): "The long term is to do Shape 2?"
-- then "Ok let's do the LONG-TERM 2", then "Generate me a plan for that.", then "T1", then "A". The plan it is step one
-- of is `docs/DB-SECURITY-PLAN.md` (see the NOTE at the head of this file; LONG-TERM 2 = the runtime role holds 0 DELETE on any table, enforced by the
-- database; `T1` = inactive rows of `note_attachment` are accepted forever, no purge opened).
--
-- THIS IS THE STEP, NOT THE TARGET, AND IT SAYS SO. The target is reached when the DELETE census at the bottom of this
-- file answers ZERO rows. Today the application has one live hard delete and this file keeps it legal:
-- `repository/NoteAttachmentLinkRepository.java:59-61` (`DELETE FROM NoteAttachmentLink l WHERE l.noteId = :noteId`),
-- called at `service/NoteAttachmentLinkService.java:179` with the re-insert at `:204`. WP-DB-2 of the plan (the `active`
-- flag on `note_attachment`, the three-statement sync, the `T1` tombstones) is what lets step 5 delete the one `GRANT
-- DELETE` line below. Until then this file does not claim the target.
--
-- WHAT IT DOES NOT DO, said because the honest half is what a later reader needs. It creates no table, no column, no
-- index, no constraint, no trigger and no function. It reads, writes, marks, restores or removes 0 row. IT REVOKES
-- NOTHING FROM ANY EXISTING ROLE -- `notenode`, `keycloak` and `postgres` keep exactly the privileges `user.SQL`,
-- `userKeycloak.SQL` and `createSchema.SQL` gave them, so switching back is one configuration value and not a repair.
-- It changes 0 line of Java or TypeScript, and the application still connects as `notenode` until the owner sets
-- `NOTENODE_DB_USER` in the git-ignored `backend/src/main/resources/application-dev.yaml` (his pen).
--
-- WHY SELECT IS GRANTED ON EVERY TABLE, INCLUDING THE ONES ONLY WRITTEN. A foreign-key check runs its RI trigger AS THE
-- INVOKING ROLE, so an INSERT into `public.note_attachment` must be able to read the two tables it points at -- `note`
-- and `notenode_attachments` (`p5_18_attachmentLinksOnNotes.SQL:91-99`, both FKs `ON DELETE NO ACTION`). Miss it and the
-- first upload answers a permission error, not a clean refusal.
--
-- WHY INSERT IS GRANTED ON THE TWO HISTORY TABLES. `createSchema.SQL:531, 555` put `AFTER INSERT` triggers and `:539,
-- 563` put `AFTER UPDATE` triggers on `note` and on `notenode`, calling `insert_note_history_on_insert` /
-- `insert_note_history_on_update` and their `notenode` twins, and those functions INSERT a history row AS THE INVOKING
-- ROLE -- `createSchema.SQL` holds **0 `SECURITY DEFINER`**, measured. So a save by `notenode_app` writes a `note_history`
-- row AS `notenode_app`. Without INSERT on `note_history` and `notenode_history`, EVERY note save fails -- which is the
-- loudest possible way to discover this paragraph.
--
-- WHY THE DEFAULT-PRIVILEGES LINES AT THE END ARE NARROW ON PURPOSE. Today `user.SQL:21` and `createSchema.SQL:677` give
-- `notenode` `SELECT, INSERT, UPDATE, DELETE` on tables created later. This file gives `notenode_app` the SAME future
-- treatment MINUS DELETE, so a table created next month cannot inherit a privilege this role was never meant to hold.
-- `FOR ROLE postgres` is named because `postgres` owns the app's tables (`createSchema.SQL` ownership lines, and
-- `p8_34:44-46` explains why: a column added to a table is owned by whoever ran it), and `notenode` holds USAGE on the
-- schema but no CREATE, so it creates no tables -- naming `postgres` is the whole story, not half of it.
--
-- IT IS SAFE TO RUN TWICE, WITH ONE HONEST EXCEPTION. The `DO` block creates the role only if it is absent, every
-- `GRANT` re-states the same list, and the default-privilege lines are idempotent. The exception is the password: the
-- `ALTER ROLE ... PASSWORD` line re-sets it from the variable you pass, so a second run IS a rotation. If you do not
-- mean to rotate, run this file once. No row of any table is read, written, marked or removed by either run.
--
-- WHO RUNS IT. The owner's hand, on the standing ruling of `ASK 3` in docs/P8-PLAN.md section 6 and on his word of
-- 2026-11-09, verbatim: "Implement the Sql scripts and I will run those manually." The password is NOT stored in the
-- repository: it comes from a shell variable as a psql variable, the `user.SQL:6` habit, and psql fails loudly when the
-- variable is undefined, so no default credential can leak. The command line, absolute:
--
--   set NOTENODE_APP_DB_PASSWORD=<strong-password>
--   psql -U postgres -h localhost -p 5432 -d notenode -v notenode_app_password="%NOTENODE_APP_DB_PASSWORD%" -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\appRole.SQL
--   (the same command, with its answer kept for a later hand to read, is written in the log file
--    C:\msys64\home\admin\github\boucaron\NoteNode\logs\appRole_run_cmd_20261111.md)
--
-- A NEW SECRET ROW IS BORN HERE, AND IT IS HIS PEN: `docs/SECRETS.md` (86 lines today) and the `L9` board already have
-- rows 1, 3, 4, 5 and 6 open; a second role is a second credential, and this file names the variable without ever
-- naming a value.
--
-- PostgreSQL 11 AND NEWER, and this database is recorded as **16.8** at `setup/sql/p8_34_activeFlagOnTagLinks.SQL:47`
-- ("read off the boot log of 2026-11-10" -- a previous hand's reading; this hand made 0 database read). Nothing in this
-- file needs anything newer than what `createSchema.SQL` already assumes.

-- ---------------------------------------------------------------------------
-- 1. THE ROLE. Standalone: no role membership is granted, and no attribute this application does not use is given.
-- ---------------------------------------------------------------------------

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'notenode_app') THEN
        CREATE ROLE notenode_app NOLOGIN;
        COMMENT ON ROLE notenode_app IS
            'The runtime identity WP-DB-1 of docs/DB-SECURITY-PLAN.md. Reads, inserts and updates; holds NO DELETE on '
            'any table -- LONG-TERM 2, true of this chain since the owner ordered A3 on 2026-11-13.';
    END IF;
END
$$;

-- THE SAME WORDING, SET EVERY RUN. The block above only speaks when the role is born, so a role created before 2026-11-13
-- would keep the comment of its own day forever. This line re-states it on every run of the chain, and it changes no
-- privilege and no row.
COMMENT ON ROLE notenode_app IS
    'The runtime identity WP-DB-1 of docs/DB-SECURITY-PLAN.md. Reads, inserts and updates; holds NO DELETE on '
    'any table -- LONG-TERM 2, true of this chain since the owner ordered A3 on 2026-11-13.';

ALTER ROLE notenode_app WITH LOGIN PASSWORD :'notenode_app_password';
ALTER ROLE notenode_app NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

-- ---------------------------------------------------------------------------
-- 2. CONNECT AND SCHEMA USAGE. `user.SQL:9, 12` set the pattern; nothing wider is given.
-- ---------------------------------------------------------------------------

GRANT CONNECT ON DATABASE notenode TO notenode_app;
GRANT USAGE ON SCHEMA public TO notenode_app;

-- ---------------------------------------------------------------------------
-- 3. THE NINE TABLES OF THIS APPLICATION (the whole inventory, measured from `setup/sql`: `grep -rhoE
--   "CREATE TABLE (IF NOT EXISTS )?public\.[a-z_]+" setup/sql/*.SQL` answers exactly these nine names). Read and write,
--   and NO DELETE -- each table named on its own line, the `createSchema.SQL:634-661` habit, so a later reader sees
--   which table carries what rather than trusting a wildcard.
-- ---------------------------------------------------------------------------

GRANT SELECT, INSERT, UPDATE ON TABLE public.note                TO notenode_app;  -- `createSchema.SQL:325`
GRANT SELECT, INSERT, UPDATE ON TABLE public.note_history        TO notenode_app;  -- `:344` (written by its triggers)
GRANT SELECT, INSERT, UPDATE ON TABLE public.notenode            TO notenode_app;  -- `:364`
GRANT SELECT, INSERT, UPDATE ON TABLE public.notenode_history    TO notenode_app;  -- `:380` (written by its triggers)
GRANT SELECT, INSERT, UPDATE ON TABLE public.notenode_attachments TO notenode_app; -- `attachmentsSchema.SQL:9`
GRANT SELECT, INSERT, UPDATE ON TABLE public.note_restore        TO notenode_app;  -- `p5_19:86`
GRANT SELECT, INSERT, UPDATE ON TABLE public.tag                 TO notenode_app;  -- `p8_30:91`
GRANT SELECT, INSERT, UPDATE ON TABLE public.note_tag            TO notenode_app;  -- `p8_30:152`

-- THE EXCEPTION THAT USED TO BE ON THIS LINE (2026-11-11 to 2026-11-13), AND WHY THE LINE NOW READS LIKE THE EIGHT ABOVE
-- IT. `note_attachment` is the derived link index the application rebuilds on every note save, and rebuilding it used to
-- be one DELETE (`NoteAttachmentLinkRepository.java:60`, called at `NoteAttachmentLinkService.java:179`). That statement is
-- no longer in the shipped code -- it was swapped for the marked-inactive pair of UPDATEs at `6f34304` and the
-- three-statement sync landed at `cb507b3` -- so there is nothing left for this role to be allowed to delete. The table's
-- own comment at `p5_18:101-104` ("Derived from the note's own markdown ... never purged") is why this line is named
-- table by table and never left to a wildcard.
GRANT SELECT, INSERT, UPDATE ON TABLE public.note_attachment     TO notenode_app;  -- `p5_18:86` -- the DELETE it used to
--                                                                                  carry is REVOKED, idempotently, by
--                                                                                  `attachmentActiveFlag.SQL` section 5

-- Sequences: the habit of `user.SQL:18`. Ids here come from `gen_random_uuid()` defaults (`createSchema.SQL:345, 381`),
-- so this line is future-proofing and honesty, not a need today.
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO notenode_app;

-- ---------------------------------------------------------------------------
-- 4. FUTURE TABLES, NARROW. Compare `user.SQL:21` and `createSchema.SQL:677`, which widen `notenode` WITH DELETE. The
-- point of the absence of the word here is the whole point of the file.
-- ---------------------------------------------------------------------------

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE ON TABLES TO notenode_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO notenode_app;

-- ---------------------------------------------------------------------------
-- 5. THE CENSUSES, run last, read by the owner in the same session (the `p8_34:144-147` habit of verifying instead of
--   hoping). WHAT EACH ANSWER MUST BE, written next to the question it asks.
-- ---------------------------------------------------------------------------

-- (a) THE ROLE AND ITS ATTRIBUTES. Expected: one row, `rolcanlogin = true`, and `false` in all four of
--     `rolsuper`, `rolcreaterole`, `rolcreatedb`, `rolbypassrls` -- the DDL bar the target depends on.
SELECT rolname, rolcanlogin, rolsuper, rolcreaterole, rolcreatedb, rolbypassrls
  FROM pg_roles
 WHERE rolname = 'notenode_app';

-- (b) EVERY PRIVILEGE ON EVERY TABLE, ONE LINE PER TABLE. Expected SINCE 2026-11-13: NINE rows, and every one of them
--     reads exactly `INSERT,SELECT,UPDATE`. What it answered from 2026-11-11 to 2026-11-13 -- eight `INSERT,SELECT,UPDATE`
--     and ONE `DELETE,INSERT,SELECT,UPDATE` on `note_attachment` -- is kept here as the history of that stretch. A tenth
--     table in the answer is a finding to read, not a detail to skip.
SELECT table_name, string_agg(privilege_type, ',' ORDER BY privilege_type) AS privileges
  FROM information_schema.role_table_grants
 WHERE grantee = 'notenode_app'
 GROUP BY table_name
 ORDER BY table_name;

-- (c) THE CENSUS THIS WHOLE FILE IS ABOUT. Expected SINCE 2026-11-13: 0 -- no table this role may delete, which is the
--     whole of LONG-TERM 2. Expected of the chain as it stood from 2026-11-11 to 2026-11-13: 1, on `note_attachment`.
--     The number is measured by this query, and since 2026-11-13 it is also guarded by ROW 9 of
--     `backend/src/test/java/com/notenode/backend/repository/SetupSqlChainAgainstARealPostgresUnderTestcontainersTest`,
--     which reads the census AND refuses a DELETE by this role with `42501`.
SELECT count(*) AS delete_grants_held_by_notenode_app
  FROM information_schema.role_table_grants
 WHERE grantee = 'notenode_app' AND privilege_type = 'DELETE';

-- (d) THE INVENTORY CROSS-CHECK. Expected: the same nine names section 3 grants. A name in (d) and not in (b) is a table
--     the application cannot touch -- which is correct for a table it does not map, and a bug for one it does.
SELECT tablename
  FROM pg_tables
 WHERE schemaname = 'public'
 ORDER BY tablename;

-- ---------------------------------------------------------------------------
-- 6. THE HALF THIS FILE DOES NOT DO, AND WHO OWNS IT (so the finding is not left for a later hand to discover).
--   (i)  The switch is CONFIGURATION, not code: `NOTENODE_DB_USER=notenode_app` and its password in the git-ignored
--        `backend/src/main/resources/application-dev.yaml` (the owner's pen; `application.yaml:64` already reads the
--        placeholder `${NOTENODE_DB_USER:notenode}`). 0 line of Java is needed to move the identity.
--   (ii) The restart is the owner's act (`scripts/stack.sh stop backend` then `start backend`), and the proof is NOT a
--        boot: `application.yaml:70` is `ddl-auto: validate`, which checks SCHEMA and no privilege at all. The proof is a
--        note save that carries an attachment link -- `e2e/uploadInsert.spec.ts` (3 of the 26 tests) crosses the
--        exception table on every save -- then the whole harness, 26 tests in 9 files, 55.6 s when green.
--   (iii) A gate run is owed when code or config moves. Nothing in this file is code and nothing is committed until the
--        owner orders it BY PATH with its own message.
--   (iv) `docs/SECRETS.md` gains a row for the new role, and `docs/SECRETS.md` is the owner's pen.
--   (v)  WP-DB-2 LANDED, item by item, and this is where each half ended up. The `active` column on `note_attachment`
--        landed as `attachmentActiveFlag.SQL` (applied); the three-statement sync landed as `cb507b3`; the fourth mapped
--        field landed as `76d6ccf`; the bulk DELETE left the repository at `6f34304`; the ELEVEN-statement families moved
--        ON PURPOSE with the new number named in those commits' own messages; and the removal of the `GRANT DELETE` line
--        above is what this file now states, run idempotently by `attachmentActiveFlag.SQL` section 5. `T1` -- accepted
--        tombstones, no purge -- stands ruled, the growth line is written in that migration's own comments, and `T2` stays
--        unasked until a count is measured.
-- ---------------------------------------------------------------------------
