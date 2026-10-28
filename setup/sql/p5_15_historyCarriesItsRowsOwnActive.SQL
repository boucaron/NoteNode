-- ---------------------------------------------------------------------------
-- setup/sql/p5_15_historyCarriesItsRowsOwnActive.SQL
--
-- STATUS: written 2026-10-27 23:15 local, APPLIED BY THE OWNER on 2026-10-27 (ask 9 answer (a) - the owner's own
--   hand in `psql -U postgres`), and this work could not have applied it: the six functions below are owned by the
--   `postgres` role (measured read-only: `pg_get_userbyid(proowner)` answers `postgres` for all six, still the
--   reading after the apply, because this file changes no ownership), and the role this work reads the database with
--   is `notenode` with `rolsuper = false`, holding USAGE on `public` and NO CREATE on `public`. `setup/sql/script.bat`
--   is the file that runs as `psql -U postgres`, and the header of `p5_13_historyChainOneTarget.SQL` says the same
--   thing about its own application: "it still needs a database role that may replace those functions".
--
-- THREE MEASUREMENTS TO CARRY: (1) and (2) taken 2026-10-27 while trying to apply this file, (3) taken read-only
--   after the owner applied it.
--   (1) WHICH SIX BODIES, measured with the instrument `p5_13_historyChainOneTarget.SQL` used. `octet_length(prosrc)`:
--       `insert_note_history_on_delete` 694, `insert_note_history_on_insert` 694, `insert_note_history_on_update` 865,
--       and the three folder bodies 672 each - byte for byte the six numbers that file records (694, 865, 694, 672,
--       672, 672), so the bodies this database ran before the apply were the ones `p5_13` wrote. The same six read 819 / 819 / 990 /
--       801 / 801 / 801 under `pg_get_functiondef`, which is the whole definition rather than the body: two
--       instruments, one fact. This file reproduces those six bodies with exactly two changes each - `active` in the
--       column list, `NEW.active` / `OLD.active` in the `VALUES` list - and nothing else.
--   (2) WHY IT COULD NOT BE APPLIED HERE, and what closed it. Run through `C:/msys64/tmp/p28_apply_sql.sh` (the
--       dev yaml's own role, no credential printed) with `-v ON_ERROR_STOP=1`: it stopped at line 95 of THIS file -
--       the first `CREATE OR REPLACE FUNCTION` - with `permission denied for schema public`, exit 3. Re-read after that
--       attempt, read-only: no body carried `active`, `notenode_history` 49 rows all reading `active = true`,
--       `note_history` 68 rows all reading `active = true`, 11 notes, 7 folders - nothing created, replaced or
--       removed. The refusal is the SCHEMA, not the function: even owning all six bodies, `CREATE OR REPLACE` still
--       needs CREATE on `public`, so the alternative route (`ALTER FUNCTION ... OWNER TO notenode` six times plus
--       `GRANT CREATE ON SCHEMA public TO notenode`) was NOT taken - the live database keeps `postgres` ownership
--       and `notenode` keeps no CREATE on `public`, exactly as before the apply.
--   (3) AFTER THE APPLY, read-only, the check that it landed whole. `octet_length(prosrc)` now reads 714 / 714 /
--       885 / 692 / 692 / 692 - each number of (1) plus exactly 20 bytes: 8 for `active, ` in the column list, 12
--       for `NEW.active, ` or `OLD.active, ` in the `VALUES` line, +120 across the six. Stronger, and the reason no
--       half-apply is possible: the md5 of each live `prosrc` equals the md5 of the same body read out of THIS file,
--       six for six - `289c89ae`, `d82f3d21`, `cc5b8ca7`, `813b8a29`, `211d97c3`, `f3d3c84a`. All six still carry
--       the chain statement with its tie rule, `ORDER BY candidate.create_date DESC, candidate.id DESC`, and all six
--       `RETURN NEW`. Re-read alongside it: 11 notes / 1 marked, 7 folders / 1 marked, 68 + 49 history rows, 117 of
--       117 still reading `active = true`, the four indexes over `active` as they were, the seven triggers as they
--       were (same names, same moments, same function targets), 5 base tables, both `active` columns still `DEFAULT
--       true`. No stored row rewritten, nothing dropped.
--
-- HOW IT WAS APPLIED, in the role `setup/sql/script.bat` already uses, on the owner's word (2026-10-27):
--     psql -U postgres -h localhost -p 5432 -d notenode -f setup\sql\p5_15_historyCarriesItsRowsOwnActive.SQL
-- and in the same pass the second account of this fix was re-pointed: the six `_history` column lists and their
-- `VALUES` lines in `setup/sql/createSchema.SQL` gained the same `active` entry, so a brand-new database does not
-- start with the defect this file closed. Both accounts are re-pointed now, so this file is a fix, not a written
-- fix waiting on a hand.
--
-- WHY THIS FILE EXISTS (docs/P5-PLAN.md item 22's ask list, ask 9 answer (b), the user's word "b fix it", 2026-10-27).
-- FINDING 4, measured not inferred: `note_history.active` and `notenode_history.active` are columns with
-- `DEFAULT true` (`setup/sql/createSchema.SQL:338` and `:374`) and NO trigger ever writes them. All six history
-- functions insert their column list without `active` - the live bodies, read today out of the database's own
-- function store with `pg_get_functiondef`, insert `(note_id, title, content, parent_notenode_id, operation,
-- version_id)` on the note side and `(notenode_id, name, parent_id, operation, version_id)` on the folder side.
-- The result on the live database, re-counted 2026-10-27: `notenode_history` 49 rows, 49 of them reading
-- `active = true`; `note_history` 68 rows, 68 reading `active = true` - including every row written for a row that is
-- marked Deleted right now. And the application shows the column: `src/features/history/useFolderHistoryPanel.ts:88-90`
-- builds a column headed `Active` off `row.active` and `:121` prints `Active:    true`, so the history panel of the
-- marked folder `deletedchild` says "Active: true" on every row it lists, and
-- `src/features/history/useHistory.test.ts:1509` pins that very line as the expected answer.
--
-- WHAT THIS FILE DOES, and it is one addition per body, no more.
-- Each of the six history trigger functions gains the subject row's OWN flag in the copy it writes: `active` joins
-- the INSERT column list, and the value is `NEW.active` in the two after-insert bodies, the two after-update bodies
-- and `OLD.active` in the two after-delete bodies (a delete copy describes the row as it was when it went). Every
-- other byte of all six bodies is carried across exactly as the live database holds them today - names, the
-- `DECLARE new_history_id UUID`, the `operation` words, `RETURN NEW`, and the follow-up chain update with its
-- tie rule (`ORDER BY candidate.create_date DESC, candidate.id DESC LIMIT 1`), which is the ruling of 2026-10-25 and
-- the `version_id` chain `p5_13_historyChainOneTarget.SQL` established. The triggers themselves are not touched:
-- `after_note_insert / _update / _delete` and `after_notenode_insert / _update / _delete` keep their names, their
-- moments and their `EXECUTE FUNCTION` targets, only the bodies they call change.
--
-- WHAT CHANGES IN BEHAVIOUR FROM THE MOMENT IT IS APPLIED.
--   Marking a note or a folder inactive is an UPDATE that sets `active = false`, and it is the marking delete of the
--   ruling of 2026-10-25 - so the history row that delete writes now reads `active = false`. Restoring is an UPDATE
--   that sets `active = true` and its history row reads `active = true`. A hard DELETE copies the flag the row held
--   at the moment it went, `OLD.active`. From here on a history row's own flag describes the row it was written from.
--
-- WHAT THIS FILE DOES NOT DO, said so none of it is mistaken for an oversight.
--   IT REWRITES NO STORED ROW. The 49 + 68 rows that already read `true` stay exactly as they are: ask 9's answer was
--     (b), "fix it forward", and the past of those tables is ask 10's decision - the purge is where they are already
--     on the table. So after this file is applied the column means "the flag the row was written from" for new rows
--     and "the column default of the day it was written" for the old ones, and that difference is real, not hidden.
--   IT CHANGES NO TABLE, COLUMN, CONSTRAINT OR INDEX. The four indexes over `active` (`idx_note_history_active`,
--     `idx_notenode_history_active` and the two `(id, active)` pairs, `createSchema.SQL:420-487`) are untouched; they
--     simply start pointing at a column that says something.
--   IT MOVES NO ROW OUT OF ANY PANEL. The application's two history reads filter on nothing but the row's own
--     identifier - `NoteHistoryRepository.findAllByNoteId` (`:33`) and `NoteNodeHistoryRepository.findAllByNoteNodeId`
--     (`:49`) - so no read of this application changes shape, and no shipped answer changes shape either.
--   IT DISTURBS THE CHAIN IN NO WAY. Ask 10's warning - "watch the `version_id` chain the p5_13 trigger maintains" -
--     is answered here by carrying that statement across in all six bodies, comment included.
--   IT TOUCHES NOTHING IN THE APPLICATION. `hibernate.ddl-auto: validate` (`setup/sql/p5_13` header, same rule), so
--     the running application neither reads nor writes triggers, and no backend test runs SQL: the 135-row suite
--     mocks the repositories and moves by zero lines because of this file.
--   IT DELETES NOTHING.
--
-- HOW TO READ THE TWO ACCOUNTS OF THIS FILE, said before anyone has to guess. `setup/sql/createSchema.SQL` is what a
-- brand-new database is built from, and `p5_13_historyChainOneTarget.SQL` established the habit of keeping the two
-- accounts equal: a fix applied to the live database is carried into `createSchema.SQL` in the same pass, so a fresh
-- database does not start with the old defect. BOTH ACCOUNTS ARE NOW RE-POINTED, in the order that habit gives: the
-- owner applied this file to the live database on 2026-10-27, then the six `INSERT INTO ..._history (...)` column
-- lists and their `VALUES` lines in `createSchema.SQL` gained the same `active` entry. The check is three-way and
-- byte-for-byte - the six bodies this database runs, the six bodies of this file and the six bodies of
-- `createSchema.SQL` hash identically, six for six - which is the point of keeping the promise, not a second fix.
-- What the apply cannot give is the behaviour proof, and that is still owed: no mark or restore has run since, so 0
-- of the 117 stored history rows read `active = false` today.
-- ---------------------------------------------------------------------------

-- THE NOTE SIDE. after INSERT: the row as it was written, and its own flag.
CREATE OR REPLACE FUNCTION public.insert_note_history_on_insert()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, title, content, parent_notenode_id, active, operation, version_id)
    VALUES (NEW.id, NEW.title, NEW.content, NEW.parent_notenode_id, NEW.active, 'INSERT', NULL)
    RETURNING id INTO new_history_id;

    UPDATE note_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM note_history candidate
                  WHERE candidate.note_id = NEW.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$function$;

-- THE NOTE SIDE. after UPDATE: the row as this update left it - which is what makes a marking delete read false.
-- The chain statement and its tie-rule comment are carried across from the body the live database holds today.
CREATE OR REPLACE FUNCTION public.insert_note_history_on_update()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, title, content, parent_notenode_id, active, operation, version_id)
    VALUES (NEW.id, NEW.title, NEW.content, NEW.parent_notenode_id, NEW.active, 'UPDATE', NULL)
    RETURNING id INTO new_history_id;

    -- One row only: the unchained row with the newest date. Ties are broken by the row identifier, and that second
    -- key is arbitrary - see the header of this file.
    UPDATE note_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM note_history candidate
                  WHERE candidate.note_id = NEW.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$function$;

-- THE NOTE SIDE. after DELETE: the row as it was when it went, flag included.
CREATE OR REPLACE FUNCTION public.insert_note_history_on_delete()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, title, content, parent_notenode_id, active, operation, version_id)
    VALUES (OLD.id, OLD.title, OLD.content, OLD.parent_notenode_id, OLD.active, 'DELETE', NULL)
    RETURNING id INTO new_history_id;

    UPDATE note_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM note_history candidate
                  WHERE candidate.note_id = OLD.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$function$;

-- THE FOLDER SIDE. after INSERT.
CREATE OR REPLACE FUNCTION public.insert_notenode_history_on_insert()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO notenode_history (notenode_id, name, parent_id, active, operation, version_id)
    VALUES (NEW.id, NEW.name, NEW.parent_id, NEW.active, 'INSERT', NULL)
    RETURNING id INTO new_history_id;

    UPDATE notenode_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM notenode_history candidate
                  WHERE candidate.notenode_id = NEW.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$function$;

-- THE FOLDER SIDE. after UPDATE: the marking delete of a folder writes a history row reading active = false.
CREATE OR REPLACE FUNCTION public.insert_notenode_history_on_update()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO notenode_history (notenode_id, name, parent_id, active, operation, version_id)
    VALUES (NEW.id, NEW.name, NEW.parent_id, NEW.active, 'UPDATE', NULL)
    RETURNING id INTO new_history_id;

    UPDATE notenode_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM notenode_history candidate
                  WHERE candidate.notenode_id = NEW.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$function$;

-- THE FOLDER SIDE. after DELETE.
CREATE OR REPLACE FUNCTION public.insert_notenode_history_on_delete()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO notenode_history (notenode_id, name, parent_id, active, operation, version_id)
    VALUES (OLD.id, OLD.name, OLD.parent_id, OLD.active, 'DELETE', NULL)
    RETURNING id INTO new_history_id;

    UPDATE notenode_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM notenode_history candidate
                  WHERE candidate.notenode_id = OLD.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$function$;
