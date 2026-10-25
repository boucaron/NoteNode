-- ---------------------------------------------------------------------------
-- setup/sql/p5_13_historyChainOneTarget.SQL
--
-- STATUS: written, NOT applied. Running this against the database needs a word from the owner of this repository.
--
-- WHAT THE HISTORY CHAINS ARE.
-- Every change to a note and to a folder writes a row into a history table: note_history for notes, notenode_history
-- for folders. Each such row holds the title or name and the content at that moment, what was done to it (INSERT,
-- UPDATE or DELETE), a date, an active flag, and a link column called version_id. The link points FORWARD, to the
-- newer row: the oldest history row names the next newer one, and the newest history row of an item carries no link.
-- Walking the links from the row that nothing else points at is what makes the versions readable in order, and the
-- later work that restores an old version depends on that walk being a single line, not a fan.
--
-- WHAT IS WRONG TODAY.
-- Four of the six trigger functions write the new row and then run one follow-up update to attach it to the row
-- before it. That update names its target rows by condition only: same item, not the row just written, still
-- unchained. It carries no order and no limit. So when an item has two or more unchained rows at that moment, every
-- one of them is pointed at the new row, several rows claim the same successor, and the chain becomes a fan.
--
-- WHAT THIS FILE DOES.
-- It replaces the bodies of the four functions that write a link - the after-update and after-delete functions on
-- the note table and the same two on the folder table - so that the follow-up update picks exactly one row: the
-- unchained row with the newest date, and nothing else. The trigger themselves are not touched: they keep their
-- names and keep firing at the same moments, only the body they call changes.
--
-- THE TIE RULE, and whose ruling it is. A history row's date is the start time of the transaction that wrote it, so
-- one transaction that writes two history rows for the same item gives both the same date, and "newest" is then a
-- tie. The owner's ruling of 2026-10-25 (item 18 in section 2 of docs/P5-PLAN.md, answer "one") is to break the tie
-- by a written rule and to say plainly that the choice is arbitrary. The rule used here is: newest date first, and
-- among equal dates the larger row identifier wins. The identifier is random, so the second half of that order
-- decides nothing meaningful - it exists so that the same run over the same rows always picks the same row.
--
-- MEASURED BEFORE WRITING THIS FILE, on 2026-10-25, through the running application (read-only requests only): all
-- ten live notes hold exactly one unchained history row each, with 4, 3, 4, 5, 4, 7, 4, 3, 2 and 3 history rows, and
-- a note with 7 rows shows one link per step. Nothing in the data is fanned today. Folder history rows cannot be read
-- through the application at all, so the folder side was read from setup/sql/createSchema.SQL only.
--
-- WHAT THIS FILE DOES NOT DO, said so it is not mistaken for an oversight.
--   It rewrites no stored row and changes no table, column or constraint. The fix is in behaviour from now on.
--   It leaves the two after-insert functions alone: the first history row of an item has nothing before it to link to.
--     Named here as a real gap, not hidden: if a note row is hard-deleted and later re-created with the same
--     identifier, its after-insert function writes a second unchained row for that note, which is exactly the state
--     the fixed update then has to choose between. Whether the after-insert functions should also chain is a ruling
--     that has not been given.
--   It leaves the existing data as it is, including the pinned history of note
--     dba2c8c7-367e-4f2e-89e0-5cadc7988825, which must keep answering 963 bytes with hash 3333fe863490ae5d.
--   It changes nothing about how the application handles the schema: the application runs with
--     hibernate.ddl-auto: validate, so the running application never alters a trigger.
--   It deletes nothing.
-- ---------------------------------------------------------------------------

BEGIN;

-- READ-ONLY CHECK 1: which notes today have a history that is not a single line, either because some row has no link
-- and there is more than one such row, or because two or more rows point at the same successor. Both counts must read
-- 0 before and after this file runs, because this file changes behaviour, not stored rows.
SELECT count(*) AS notes_with_more_than_one_unchained_history_row
  FROM (SELECT note_id
          FROM note_history
         WHERE version_id IS NULL
         GROUP BY note_id
        HAVING count(*) <> 1) unmatched;

SELECT count(*) AS history_rows_pointed_at_by_more_than_one_row
  FROM (SELECT version_id
          FROM note_history
         WHERE version_id IS NOT NULL
         GROUP BY version_id
        HAVING count(*) > 1) fanned;

-- The same two reads on the folder side. Today these cannot be seen through the application at all, which is why
-- they are written here.
SELECT count(*) AS folders_with_more_than_one_unchained_history_row
  FROM (SELECT notenode_id
          FROM notenode_history
         WHERE version_id IS NULL
         GROUP BY notenode_id
        HAVING count(*) <> 1) unmatched;

SELECT count(*) AS folder_history_rows_pointed_at_by_more_than_one_row
  FROM (SELECT version_id
          FROM notenode_history
         WHERE version_id IS NOT NULL
         GROUP BY version_id
        HAVING count(*) > 1) fanned;

-- ---------------------------------------------------------------------------
-- note table, after an update: link the new history row to the newest unchained row only.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.insert_note_history_on_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, title, content, parent_notenode_id, operation, version_id)
    VALUES (NEW.id, NEW.title, NEW.content, NEW.parent_notenode_id, 'UPDATE', NULL)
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
$$;

ALTER FUNCTION public.insert_note_history_on_update() OWNER TO postgres;

-- ---------------------------------------------------------------------------
-- note table, after a delete: same rule, applied to the state being removed. The RETURN statement is kept exactly as
-- it was written, because what an AFTER row trigger returns is ignored by the database.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.insert_note_history_on_delete() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, title, content, parent_notenode_id, operation, version_id)
    VALUES (OLD.id, OLD.title, OLD.content, OLD.parent_notenode_id, 'DELETE', NULL)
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
$$;

ALTER FUNCTION public.insert_note_history_on_delete() OWNER TO postgres;

-- ---------------------------------------------------------------------------
-- folder table, after an update.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.insert_notenode_history_on_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO notenode_history (notenode_id, name, parent_id, operation, version_id)
    VALUES (NEW.id, NEW.name, NEW.parent_id, 'UPDATE', NULL)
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
$$;

ALTER FUNCTION public.insert_notenode_history_on_update() OWNER TO postgres;

-- ---------------------------------------------------------------------------
-- folder table, after a delete. The RETURN statement is kept exactly as it was written, because what an AFTER row
-- trigger returns is ignored by the database.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.insert_notenode_history_on_delete() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO notenode_history (notenode_id, name, parent_id, operation, version_id)
    VALUES (OLD.id, OLD.name, OLD.parent_id, 'DELETE', NULL)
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
$$;

ALTER FUNCTION public.insert_notenode_history_on_delete() OWNER TO postgres;

-- READ-ONLY CHECK 2, the same four counts again, in the same transaction: a fan cannot appear from replacing a
-- function body, so all four numbers must read 0 here exactly as they read above.
SELECT count(*) AS notes_with_more_than_one_unchained_history_row
  FROM (SELECT note_id
          FROM note_history
         WHERE version_id IS NULL
         GROUP BY note_id
        HAVING count(*) <> 1) unmatched;

SELECT count(*) AS history_rows_pointed_at_by_more_than_one_row
  FROM (SELECT version_id
          FROM note_history
         WHERE version_id IS NOT NULL
         GROUP BY version_id
        HAVING count(*) > 1) fanned;

SELECT count(*) AS folders_with_more_than_one_unchained_history_row
  FROM (SELECT notenode_id
          FROM notenode_history
         WHERE version_id IS NULL
         GROUP BY notenode_id
        HAVING count(*) <> 1) unmatched;

SELECT count(*) AS folder_history_rows_pointed_at_by_more_than_one_row
  FROM (SELECT version_id
          FROM notenode_history
         WHERE version_id IS NOT NULL
         GROUP BY version_id
        HAVING count(*) > 1) fanned;

COMMIT;

-- ---------------------------------------------------------------------------
-- HOW THIS FILE IS PROVED, after it has been applied on the owner's word.
-- A test written in Java cannot exercise a trigger, so the proof is data, in five steps, and every step is a read
-- except the edits themselves:
--   1. edit one note five times in a row;
--   2. read its history through GET /notesHistory/{noteId} and write the answer down;
--   3. run the two note-side counts above and expect 0 and 0, and expect exactly one history row of that note to
--      carry no link;
--   4. check the chain by walking it: the number of links that point at some row of that note must be the number of
--      its history rows minus one, with no row pointed at twice;
--   5. re-take the shape pair and compare it with docs/baseline/auth-shapes-20261025-p5.13pre.txt and
--      docs/baseline/smoke-20261025-p5.13pre-anonymous.txt, where the history of note
--      dba2c8c7-367e-4f2e-89e0-5cadc7988825 must still read 963 bytes with hash 3333fe863490ae5d and the folder
--      list under node c0b38e2c-b7fb-49f9-a55d-68e876a00d2a must still read 611 bytes with hash 24c27c4a4a2e5aec.
-- ---------------------------------------------------------------------------
