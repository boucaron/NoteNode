-- ---------------------------------------------------------------------------
-- setup/sql/p5_28_perOwnerRoot.SQL
--
-- WHAT IT DOES, in one line. It moves the notes that are filed inside somebody else's folders onto their OWN account's
-- own root folder, and then it makes the database unable to hold that shape any more. Three moves in one transaction:
-- fix the rows, add the keys that refuse the shape, close the door a NULL parent would leave open.
--
-- THE RULING IT COMES FROM. Your words of 2026-11-02, recorded in docs/P5.1-PLAN.md section 20: "Notes should always
-- have a folder." Then: "Fix the data, and check the schema to enforce that, and also we need to update the backend and
-- the frontend to prevent it. So everything is aligned." The backend half is already in and committed (b13bea7 the two
-- root reads, 8b3beec the four folder refusals, gate 497 / 0 / 0 / 0, live reading read on your own logged-in tab). This
-- file is the data half and the schema half. The frontend half is a separate commit and is not in here.
--
-- WHY A NOT NULL IS NOT THE ENFORCEMENT, which is the correction that was made in that exchange and carried here.
-- Every note in this database already HAS a folder - not one row has a NULL parent (measured 0) - and both write paths
-- of the service already supply a parent. What is wrong is not that the column is empty, it is that five rows point at a
-- folder belonging to the OTHER account. A NOT NULL would have been added cleanly and refused none of the five. What
-- actually enforces "notes should always have a folder" is a folder key that can only be answered by a folder of the
-- SAME owner: a unique key on notenode (id, owner_id) plus foreign keys that name BOTH the folder and the owner. A
-- database that refuses a row filed where its owner cannot stand. The NOT NULL rides along at the end because it costs
-- nothing and it closes the shape for anything that writes beside the service layer.
--
-- THE SHAPE IT IS ABOUT, measured rather than described. Five notes of `notenodeallowed` hang inside folders of
-- `notenodedemo` (`C:/msys64/tmp/p6_r159_stranded_and_fks.sql` -> `p6_r159_out.txt`, read 02/11/2026):
--   b84e27e5-5270-4020-ac8a-4c7673d631c9  "p5row8scratch"                active, counter 8,  in "NoteNode Documentation"
--   8deab27f-338a-4c78-8b17-c704e4581b60  "yrdy"                        active, counter 1,  in "NoteNode Documentation"
--   fbed9d6a-e6e1-437a-a1d1-e16c57a70113  "p5r289 active true 20261101" marked, counter 2,  in "test"
--   55f4cdef-f693-402a-ba8c-4998f821b218  "p5r310 live 20261101"        marked, counter 2,  in "test"
--   aaa7d0bf-f9e8-41e6-b30f-224d61e97e43  "to be delete"                marked, counter 0,  in "deletedchild" (a folder the delete has marked)
-- `setup/sql/p5_14_fileOrphanNotesUnderTheRoot.SQL` is the file that once put rows like these there: its rule was "file
-- an ownerless note on the tree's one root", written on a database that had one root and no owner column. Both halves of
-- that premise are gone - every row has an owner (p5_23, p5_24) and this database now has TWO active roots, one per
-- account (`yesy` for notenodeallowed made in your own tab at 02/11/2026 00:41:34, `NoteNode Documentation` for
-- notenodedemo from 2025-04-01). The rule this file runs is the same idea corrected: a note with no usable folder is
-- filed on ITS OWN OWNER's oldest active root, and nothing is filed on another account's tree.
-- Four of the five also carry a stamp that contradicts their owner: `last_changed_by = notenodedemo` on rows owned by
-- `notenodeallowed`. That half is fixed too, for the reason written under "THE STAMPS" below.
--
-- NO UUID IS WRITTEN IN THE EXECUTED HALF, on purpose, the rule `p5_14` already follows. Both the rows to fix and the
-- root to file them on are QUERIES: "a note whose folder belongs to a different account" and "that note's own owner's
-- oldest active root". The file is a rule, it runs unchanged against another dataset, and it does not hardwire this
-- machine's fixture. The identifiers above are the measured answer today, written here to be read, not to be executed.
--
-- WHAT WAS MEASURED BEFORE IT WAS WRITTEN, SELECT only, and the numbers a later run should agree with.
--   * `note.parent_notenode_id` nullable YES; `note_parent_notenode_id_fkey ... REFERENCES notenode(id) ON DELETE
--     CASCADE`; `notenode_parent_id_fkey` the same shape on the folder table's own parent; no unique key on notenode
--     except `notenode_pkey (id)` (`C:/msys64/tmp/p6_r158_schema_before.sql` -> `p6_r158_out.txt`, re-read as full
--     constraint text at `p6_r160_fk_landscape.sql` -> `p6_r160_out.txt`).
--   * 0 notes with a NULL parent, 0 notes naming a parent row that does not exist, 0 NULL `owner_id` on either table
--     (`p6_r158_out.txt`), 0 folder rows hanging under a folder of another account (`p6_r158_out.txt`, the
--     `violatingFolders` line, which answered NO ROWS - and that is why this file has a data half for notes and none for
--     folders).
--   * one active root per account, listed above (`p6_r159_out.txt`).
--   * THE FILE'S OWN FILING RUN AS A READ, with no write at all: `C:/msys64/tmp/p6_r162_dryrun_filing.sql` ->
--     `p6_r162_out.txt` runs the same source query and the same root-picking `ORDER BY create_date ASC LIMIT 1` as a
--     SELECT. It answers **exactly 5 rows**, every one of them filing on `bfec66c4-...` (`notenodeallowed`'s own oldest
--     active root), none answering "no root for that owner", and the counters it would move read 2->3, 2->3, 8->9,
--     0->1, 1->2. It also answers 0 for the same predicate with the two owners required to be equal, which is the
--     re-run half: a second run of this file selects nothing.
--   * the table privileges the application user holds: `notenode` has INSERT / SELECT / UPDATE / DELETE on `note` and on
--     `notenode` and nothing else (`p6_r161_privs.sql` -> `p6_r161_out.txt`, which also reads `current_user = notenode`).
--     That is why THIS FILE IS YOURS TO RUN and not the application's to do: it ALTERs tables and adds constraints, and
--     the role the app connects as does not own them. Run it as the schema owner (`postgres`), the way `p5_22` to
--     `p5_27` were run.
--
-- THE ORDER OF THIS FILE IS NOT COSMETIC. A constraint is validated the moment it is added, inside the same transaction,
-- against what the transaction has already written. So the UPDATE runs first; the keys are added after; and if any row
-- still does not fit, the ALTER fails and the whole transaction - the UPDATE included - is rolled back. Nothing is left
-- half applied. The prechecks at the top say so out loud before any of that, rather than letting a constraint be the
-- first thing that mentions the problem.
--
-- THE STAMPS, and it is a choice written down instead of slipped in. For each of the rows it moves this file writes:
-- the new parent, `last_changed_by = the row's own owner`, `last_changed_at = now()`, and `revision + 1`.
--   * `last_changed_by`: every write path of this application stamps that column with the caller, and the ownership
--     guard means the caller is the owner. So a row whose stamp names an account that does not own it is already a
--     contradiction - four of these five are that today. Naming the owner keeps the one meaning the column has.
--   * `revision + 1`: the counter exists to refuse a write made from an out-of-date screen. These five rows change under
--     anybody holding them, so their counter moves. The cost is named: a browser holding one of these five rows will be
--     refused (409, "the row has changed") and must re-read it. If you rule that the counter should not move by hand,
--     that is a ruling and it is one line to take out - it is not assumed here, and it is not left unspoken.
--   * It writes no `owner_id` and no `active`: nobody is given a new row and nothing is restored or deleted.
--
-- WHAT IT COSTS, said before it runs rather than discovered after.
--   * Five UPDATE history rows. Any UPDATE of a `note` row fires `after_note_update` (`createSchema.SQL:539`), which
--     inserts one `note_history` row with `operation = 'UPDATE'` and re-links the version chain. `p5_21` paid the same
--     cost on purpose. This file writes no history row by hand; it lets the trigger do the one it always does. The
--     history copies keep the parent each one used to name - the old, wrong parents stay readable in the history table,
--     which is what a history table is for. The file counts `note_history` before and after so the number is read.
--   * The BEFORE trigger `notes_search_update` runs on those five rows too and recomputes `search_vector`. Nothing about
--     the title or the content changes, so nothing about the vector should change; it is named because "no content was
--     touched" is not the same as "no trigger ran".
--   * One new index. `ADD UNIQUE (id, owner_id)` creates a unique index. It is the key the two new foreign keys need;
--     it is NOT an index on `owner_id` alone and does nothing for the `WHERE n.ownerId = :caller` reads. No other index
--     is added and none is dropped.
--   * `ON DELETE RESTRICT` instead of `ON DELETE CASCADE`, on both folder keys. Today nothing fires either of them: this
--     application soft-deletes and has no purge path. What changes is the hypothetical: today a hard delete of a folder
--     row would silently take its notes with it, which is the exact opposite of the ruling; afterwards a hard delete of
--     a folder row is REFUSED while any note names it - including a note that is itself in the trash, and including a
--     note that has been marked for six months. That is a rule about the shape, not about today's behaviour, and it is
--     why the CASCADE is replaced instead of left alone.
--   * Nothing about the history tables is touched, and the open half stays open: `note_history.parent_notenode_id` has
--     no foreign key at all and `notenode_history.parent_id` has one without cascade (`fkReferencingNotenode` in
--     `p6_r160_out.txt`: `notenode_history_parent_id_fkey ... deltype=a`). Docs section 19 named "a history row does not
--     release the folder it names" as still open. It is not closed here, and closing it is not what this ruling said.
--   * No GRANT (a key is not a privilege, and the app role's privileges are listed above), no seed of a root folder for
--     an account that has none - both accounts already own one, measured - no purge, no delete, no new table, no column,
--     no trigger body, nothing in `note_attachment`, `note_restore`, `notenode_attachments` or either history table.
--
-- WHAT IT DOES NOT DO, and is not a gap in it.
--   * It is not the backend refusal. The backend already refuses before the database is reached (403 for a folder that
--     is not yours, 409 for a folder the delete has marked, and the 400 a missing folder already had), committed at
--     8b3beec and read live on your tab. This file is what makes the shape impossible even for a write that comes from
--     somewhere the service layer does not own.
--   * It is not commit 12. The FOLDER writes - `NoteNodeService#insertNoteNode` naming a parent it does not own and
--     `NoteNodeMoveService#moveFolder`'s target - are still code to write. After this file, a folder move into another
--     account's folder is refused by the DATABASE; the honest sentence for it in the code is still owed. That is a
--     reason to write commit 12, not a reason to skip this file.
--   * It is not the frontend half, and it changes nothing about what the browser offers.
--   * It re-files nothing of `notenodedemo`: the measured list of foreign-filed rows holds no row of that account.
--   * It touches no `ORDER BY`, no root-counting rule, no code, no test.
--
-- IT IS SAFE TO RUN TWICE. The UPDATE's WHERE clause selects only rows that are actually filed in another account's
-- folder, so the second run selects nothing. Both new constraints are added only if they are not already there, and the
-- old one is dropped with `IF EXISTS`. `SET NOT NULL` on a column that is already NOT NULL is a no-op. The NOTICE lines
-- say which half ran and which half was already there.
--
-- TRAPS THIS FILE KEEPS IN MIND, the two this phase keeps tripping over. `note` names its folder `parent_notenode_id`
-- and `notenode` names its parent `parent_id`: they are not the same column name and one is not the other. And
-- `Hibernate ddl-auto: validate` neither reads nullability nor checks constraints, so the boot after this runs is a thing
-- to READ, not a thing to assume either way - what is expected is an unchanged boot, and the reading of it belongs to the
-- stop that restarts.
-- ---------------------------------------------------------------------------

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. PRECHECKS. Counts first, and a refusal in words before a refusal from a constraint.
-- ---------------------------------------------------------------------------

SELECT 'notes filed inside another account''s folder, before: ' || count(*)
  FROM public.note n
  JOIN public.notenode f ON f.id = n.parent_notenode_id
 WHERE f.owner_id <> n.owner_id;

SELECT 'note_history rows, before: ' || count(*) FROM public.note_history;

SELECT 'notes with no parent at all, before: ' || count(*) FROM public.note WHERE parent_notenode_id IS NULL;

DO $$
DECLARE
    missing_folder   integer;
    foreign_folders  integer;
    rootless_owner   integer;
BEGIN
    -- A note naming a folder that does not exist would break the new key for a reason this file has no fix for. It
    -- measured 0 when this file was written; if it is not 0 now, this file is the wrong tool and it stops.
    SELECT count(*) INTO missing_folder
      FROM public.note n
      LEFT JOIN public.notenode f ON f.id = n.parent_notenode_id
     WHERE n.parent_notenode_id IS NOT NULL AND f.id IS NULL;
    IF missing_folder > 0 THEN
        RAISE EXCEPTION 'p5_28 stopped: % note rows name a folder the tree does not have. Measured 0 when this file was written. Re-filing them is a ruling about where they go, not a job this file may invent.', missing_folder;
    END IF;

    -- The folder table's own parents measured 0 foreign. If that has changed, the folder half needs its own data half,
    -- and none was ruled: the ruling named five notes, not a folder move. So this stops rather than guess.
    SELECT count(*) INTO foreign_folders
      FROM public.notenode c
      JOIN public.notenode p ON p.id = c.parent_id
     WHERE p.owner_id <> c.owner_id;
    IF foreign_folders > 0 THEN
        RAISE EXCEPTION 'p5_28 stopped: % folder rows hang under a folder of another account, and this file has no ruled fix for a folder row. Add a data half for them, or rule how they are moved, then run it again.', foreign_folders;
    END IF;

    -- The filing rule needs somewhere to file. An account whose notes are stranded in somebody else's tree and which
    -- owns no active root of its own has no legal place to stand, and this file does not quietly make a root for it -
    -- the backend already refuses that shape instead, and that refusal is the one the code tests.
    SELECT count(*) INTO rootless_owner
      FROM public.note n
      JOIN public.notenode f ON f.id = n.parent_notenode_id
     WHERE f.owner_id <> n.owner_id
       AND NOT EXISTS (SELECT 1 FROM public.notenode c
                        WHERE c.owner_id = n.owner_id AND c.parent_id IS NULL AND c.active IS TRUE);
    IF rootless_owner > 0 THEN
        RAISE EXCEPTION 'p5_28 stopped: % notes are stranded in another account''s folders and their owner holds no active root to be re-filed on. That is the refusal the backend already answers, not a state this file creates a root around.', rootless_owner;
    END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 2. THE DATA HALF. Every note filed in a folder of another account is re-filed on its own owner's oldest active root -
-- the same pick `NoteService#fileParentlessOnRoot` makes, in SQL. Runs first, because a key is validated when it is
-- added. Guarded by its own WHERE: run twice and the second run moves nothing.
-- ---------------------------------------------------------------------------

UPDATE public.note n
   SET parent_notenode_id = filing.new_root_id,
       last_changed_by    = n.owner_id,
       last_changed_at    = now(),
       revision           = n.revision + 1
  FROM (SELECT row_to_fix.note_id,
               (SELECT c.id
                  FROM public.notenode c
                 WHERE c.owner_id = row_to_fix.owner_id
                   AND c.parent_id IS NULL
                   AND c.active IS TRUE
                 ORDER BY c.create_date ASC
                 LIMIT 1) AS new_root_id
          FROM (SELECT x.id AS note_id, x.owner_id AS owner_id
                  FROM public.note x
                  JOIN public.notenode f ON f.id = x.parent_notenode_id
                 WHERE f.owner_id <> x.owner_id) row_to_fix) filing
 WHERE n.id = filing.note_id
   AND filing.new_root_id IS NOT NULL;

-- The rows it moved, read back out of the table in the same transaction, beside the root they now stand on.
SELECT 'now filed on their own root :: ' || n.id || ' | ' || n.title || ' | active=' || n.active
       || ' | rev=' || n.revision || ' | filedBy=' || n.last_changed_by
       || ' | folder=' || f.name || ' (owner ' || f.owner_id || ', root=' || (f.parent_id IS NULL)
       || ', folderActive=' || f.active || ')'
  FROM public.note n
  JOIN public.notenode f ON f.id = n.parent_notenode_id
 WHERE f.owner_id = n.owner_id
   AND n.title IN ('p5row8scratch', 'yrdy', 'p5r289 active true 20261101', 'p5r310 live 20261101', 'to be delete')
 ORDER BY n.title;

-- ---------------------------------------------------------------------------
-- 3. THE SCHEMA HALF. The target key first, because both new foreign keys point at it.
-- ---------------------------------------------------------------------------

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint
                WHERE conrelid = 'public.notenode'::regclass
                  AND conname  = 'notenode_id_owner_id_key') THEN
        RAISE NOTICE 'p5_28: notenode (id, owner_id) is already unique - nothing added.';
    ELSE
        ALTER TABLE public.notenode ADD CONSTRAINT notenode_id_owner_id_key UNIQUE (id, owner_id);
        RAISE NOTICE 'p5_28: notenode (id, owner_id) is unique now.';
    END IF;
END $$;

DO $$
BEGIN
    -- The old key is dropped and rebuilt in the same shape it had, with two changes: it now names the OWNER as well as
    -- the folder, and the CASCADE becomes RESTRICT (see the header: the CASCADE is a purge path that has never run and
    -- that contradicts the ruling it would be used for).
    ALTER TABLE public.note DROP CONSTRAINT IF EXISTS note_parent_notenode_id_fkey;
    ALTER TABLE public.note ADD CONSTRAINT note_parent_notenode_id_fkey
        FOREIGN KEY (parent_notenode_id, owner_id) REFERENCES public.notenode (id, owner_id) ON DELETE RESTRICT;
    RAISE NOTICE 'p5_28: note (parent_notenode_id, owner_id) -> notenode (id, owner_id), ON DELETE RESTRICT.';
END $$;

DO $$
BEGIN
    ALTER TABLE public.notenode DROP CONSTRAINT IF EXISTS notenode_parent_id_fkey;
    ALTER TABLE public.notenode ADD CONSTRAINT notenode_parent_id_fkey
        FOREIGN KEY (parent_id, owner_id) REFERENCES public.notenode (id, owner_id) ON DELETE RESTRICT;
    RAISE NOTICE 'p5_28: notenode (parent_id, owner_id) -> notenode (id, owner_id), ON DELETE RESTRICT.';
END $$;

-- Last, because by now no row can answer a folder of somebody else's and none answers none at all.
ALTER TABLE public.note ALTER COLUMN parent_notenode_id SET NOT NULL;

-- ---------------------------------------------------------------------------
-- 4. ITS OWN MEASUREMENTS. SELECT only, read in the same transaction it changed things in.
-- ---------------------------------------------------------------------------

SELECT 'notes filed inside another account''s folder, after: ' || count(*)
  FROM public.note n
  JOIN public.notenode f ON f.id = n.parent_notenode_id
 WHERE f.owner_id <> n.owner_id;

SELECT 'notes with no parent at all, after: ' || count(*) FROM public.note WHERE parent_notenode_id IS NULL;

SELECT 'note_history rows, after: ' || count(*) FROM public.note_history;

-- The history rows THIS RUN wrote, and only them. `note_history.create_date` has `DEFAULT CURRENT_TIMESTAMP`
-- (`C:/msys64/tmp/p6_r163_history_defaults.sql` -> `p6_r163_out.txt`), and in PostgreSQL that default is the start time
-- of the transaction - which is this one. So a history row written by this run answers `>= now()` and a history row left
-- by an earlier run does not. Expect the count and the list to agree, and expect the list to name the NEW parents.
SELECT 'history rows this run wrote, count: ' || count(*) FROM public.note_history WHERE create_date >= now();

SELECT 'history row this run wrote :: ' || h.note_id || ' | ' || h.operation
       || ' | parent=' || COALESCE(h.parent_notenode_id::text, '-')
       || ' | active=' || COALESCE(h.active::text, '-')
  FROM public.note_history h
 WHERE h.create_date >= now()
 ORDER BY h.note_id;

SELECT 'column shape, after :: ' || table_name || '.' || column_name || ' | null=' || is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND ((table_name = 'note'     AND column_name IN ('parent_notenode_id', 'owner_id'))
     OR (table_name = 'notenode' AND column_name IN ('parent_id', 'owner_id')))
 ORDER BY table_name, column_name;

SELECT 'constraints, after :: ' || conrelid::regclass::text || ' | ' || conname || ' | deltype='
       || confdeltype::text || ' | ' || pg_get_constraintdef(oid)
  FROM pg_constraint
 WHERE conrelid IN ('public.note'::regclass, 'public.notenode'::regclass)
 ORDER BY conrelid::regclass::text, conname;

SELECT 'active notes per owner, after :: ' || owner_id || ' = ' || count(*)
  FROM public.note WHERE active IS TRUE GROUP BY owner_id ORDER BY owner_id;

SELECT 'active folders and active roots per owner, after :: ' || owner_id
       || ' | folders=' || count(*)
       || ' | roots=' || count(*) FILTER (WHERE parent_id IS NULL)
  FROM public.notenode WHERE active IS TRUE GROUP BY owner_id ORDER BY owner_id;

COMMIT;

-- ---------------------------------------------------------------------------
-- WHAT TO READ AFTER IT RUNS, in this order. None of it is assumed by this file.
--   1. The precheck counts and the after counts, and that the two "filed inside another account's folder" numbers read
--      BEFORE = 5 and AFTER = 0. If the transaction aborted, nothing was applied at all and the numbers were never
--      written: the whole file is one transaction, by design.
--   2. `logs/backend.log`: no restart is needed for a constraint to exist, but the restart is what lets the running
--      process see the shape, and the boot line is where Hibernate's `validate` is read. Expect an unchanged boot; read
--      it, because this file's claim is about the database, not about the mapping - the Java model still maps
--      `parent_notenode_id` as nullable and no Java file changes in this half.
--   3. The live reading the plan owes after your hand: the five rows visible in `notenodeallowed`'s own tree under its own
--      root, no longer stranded; and an attempt to file into a foreign folder refused by the code BEFORE the database
--      is reached, which is the order this ruling wants (403 first, the key behind it as the backstop).
--   4. That a key is now the reason a hand-written write fails. Test it as a READING and not as a cleanup: one INSERT
--      that names a folder of another account, answered by the key, in a transaction that changes nothing.
--   5. Row 5 is closed by your word only, and this file is not that word.
-- ---------------------------------------------------------------------------
