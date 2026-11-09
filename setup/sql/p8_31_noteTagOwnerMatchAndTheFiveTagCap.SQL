-- ---------------------------------------------------------------------------
-- setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL
--
-- WHAT IT DOES, in one line. It puts the two rules that a plain constraint cannot say on `public.note_tag` -- a tag may
-- only sit on a note of the SAME account, and a note may carry no more than FIVE tags -- as two triggers, and it writes
-- no row.
--
-- WRITTEN, NOT APPLIED. This hand wrote the file and ran nothing: no `psql`, no connection to the live database, no
-- trigger created. It is applied by YOUR hand, in the role that owns the schema. Your word of 2026-11-09 was
-- **"Implement the Sql scripts and I will run those manually."**
--
-- THE ORDER IT RUNS IN. Apply this AFTER `p8_30_tagsAndTheirLinks.SQL`, which after `createSchema.SQL`, `user.SQL`,
-- `p5_23_ownerIsTheLogin.SQL` and `p5_24_ownerIdBecomesNotNull.SQL`. The reason is the first guard: it compares
-- `tag.owner_id` with `note.owner_id`, so both columns must exist and neither may be nullable -- which is what `p5_23`
-- and `p5_24` made true. The path below is ABSOLUTE, in the Windows spelling `psql` answers on this machine, so the file
-- runs from any directory:
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL
--
-- THE RULINGS IT HOLDS, the owner's words, recorded in `docs/P8-PLAN.md` section 40:
--     "Caps agreed, Tag names all in uppercase unique per user, open creation. Tags on notes only."
--     "does not make sense to not set a cap, imagine people putting 10 or 20 tags, it is pointless"
--     "mmh the tags should be customizable per user no ?"
-- and the number it holds, ruled as 5: a note carrying 10 or 20 tags "is pointless", so the database refuses the sixth.
--
-- WHY A TRIGGER AND NOT A CONSTRAINT, said because it is the interesting part of this file. "At most five rows of this
-- table for one parent" is not a rule a CHECK can state -- a CHECK sees one row at a time and cannot count its brothers.
-- Postgres answers it the same way this schema already answers its history-chain rules (`p5_13`'s functions,
-- `p5_15`'s, `createSchema.SQL`'s six triggers): a `BEFORE` row trigger that reads the table and raises. The trigger runs
-- BEFORE the row exists, so a refusal leaves no row, no half-written link and nothing to clean.
--
-- WHAT THE TWO REFUSALS SAY, in the database's own words. The application maps each to a sentence on screen, and each
-- sentence is a dictionary key in nine languages (`docs/P8-PLAN.md` section 40's estimate of 4 to 6 keys, 36 to 54 filled
-- fields). They are written to be readable by a person who sees them:
--   * `A tag belongs to one account. <tag name> belongs to <tag owner> and <note title> belongs to <note owner>.`
--   * `A note carries at most 5 tags. This note already carries 5.`
-- Both raise under SQLSTATE 23514 (`check_violation`), the code a CHECK violation would answer, so the application does
-- not need a new kind of error handling for a tag refusal.
--
-- WHAT THE FIVE-CAP GUARD DOES NOT COVER, named rather than smoothed over. It counts, so two sessions writing the same
-- note at the same instant could both read "4" and both insert, leaving 6. This application writes one note's tags from
-- one request at a time and its own layer has never relied on cross-row atomicity anywhere else in this schema, so the
-- exposure today is theoretical. If you ever want it closed in the database, the answer is an advisory lock on the note id
-- inside this function -- that is a ruling for a separate word, and this file deliberately does not reach for a lock now.
--
-- WHAT ELSE IT REFUSES, and what it leaves where it is. It refuses a link between a tag and a note of a different account,
-- including an attempt to MOVE a link from one note to another note of another account. It does not enforce the
-- "about 50 tag names per user" soft cap (that is the application's screen rule, and "about" is not a constraint), it does
-- not enforce the eight colour pairs (the application's list and its test), it does not touch the `active` soft-delete
-- rule, and it does not stop the application from renaming or recolouring a tag -- a tag's own row is unguarded here on
-- purpose, because the rules on it are uppercase, length and colour spelling, all held by `p8_30`'s CHECKs.
--
-- WHAT IT DOES NOT DO. No row written, no row changed, no row deleted, nothing purged. It creates two functions and two
-- triggers on `public.note_tag` and nothing else: no change to `note`, `note_history`, `notenode`, `notenode_history`,
-- `notenode_attachments`, `note_attachment` or `note_restore`; no change to any existing history trigger or function; no
-- grant (the four rights were granted by `p8_30`); no edit to `createSchema.SQL` or `script.bat`. Both functions are
-- `BEFORE` row triggers on a table that has no history trigger of its own, so no history row is written and no existing
-- trigger fires.
--
-- IT IS SAFE TO RUN TWICE. `CREATE OR REPLACE FUNCTION` replaces the same function with the same body, each trigger is
-- dropped and recreated in the same pass, and `ALTER FUNCTION ... OWNER TO postgres` re-states the same owner. A second
-- run changes nothing and its verification SELECTs answer the same numbers. The two functions carry
-- `SET search_path = public` so they resolve their own tables the same way whatever role calls them.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- GUARD 1 -- a tag and the note it sits on must belong to the same account.
-- "Tags on notes only" and "customizable per user" mean one thing together: a tag is one account's word, and it cannot be
-- pushed onto another account's note through this table, whatever writes to it.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refuse_note_tag_across_accounts() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = public
    AS $$

DECLARE
      tag_owner  VARCHAR(255);
      note_owner VARCHAR(255);
      tag_name   VARCHAR(64);
      note_title VARCHAR(255);

BEGIN

    SELECT t.owner_id, t.name
      INTO tag_owner, tag_name
      FROM tag t
     WHERE t.id = NEW.tag_id;

    SELECT n.owner_id, n.title
      INTO note_owner, note_title
      FROM note n
     WHERE n.id = NEW.note_id;

    IF tag_owner IS NULL OR note_owner IS NULL THEN
        RAISE EXCEPTION 'A tag link names a row that does not exist: tag % on note %', NEW.tag_id, NEW.note_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF tag_owner IS DISTINCT FROM note_owner THEN
        RAISE EXCEPTION 'A tag belongs to one account. % belongs to % and % belongs to %',
            tag_name, tag_owner, note_title, note_owner
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$;

ALTER FUNCTION public.refuse_note_tag_across_accounts() OWNER TO postgres;

COMMENT ON FUNCTION public.refuse_note_tag_across_accounts() IS
    'The guard that a tag may only be put on a note of the account that owns the tag. Ruled in docs/P8-PLAN.md '
    'section 40 ("Tags on notes only", "customizable per user"). It fires on INSERT and on UPDATE, so moving an existing '
    'link onto another account''s note is refused the same way a fresh one is.';

-- ---------------------------------------------------------------------------
-- GUARD 2 -- a note carries at most 5 tags. BEFORE the row exists, so a refusal writes nothing.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refuse_sixth_tag_per_note() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = public
    AS $$

DECLARE
      already INT;

BEGIN

    IF TG_OP = 'UPDATE' THEN
        -- The row being moved is still in the table at this moment, and it is one of the note's own tags. Counting the
        -- OTHER links is what makes re-choosing a tag on the same note cost nothing: five tags swapped for five tags is
        -- not a sixth tag, and the refusal is for a note that would end up with six.
        SELECT COUNT(*)
          INTO already
          FROM note_tag nt
         WHERE nt.note_id = NEW.note_id
           AND NOT (nt.note_id = OLD.note_id AND nt.tag_id = OLD.tag_id);
    ELSE
        SELECT COUNT(*)
          INTO already
          FROM note_tag nt
         WHERE nt.note_id = NEW.note_id;
    END IF;

    IF already >= 5 THEN
        RAISE EXCEPTION 'A note carries at most 5 tags. This note already carries 5.'
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$;

ALTER FUNCTION public.refuse_sixth_tag_per_note() OWNER TO postgres;

COMMENT ON FUNCTION public.refuse_sixth_tag_per_note() IS
    'The cap the owner ruled ("Caps agreed", and "imagine people putting 10 or 20 tags, it is pointless"). It counts the '
    'other links of the SAME note, which is what a CHECK cannot do, and it refuses the sixth before the row exists. It '
    'does not close two simultaneous writes of the same note -- see that paragraph in this file''s header.';

DROP TRIGGER IF EXISTS refuse_note_tag_across_accounts ON public.note_tag;

CREATE TRIGGER refuse_note_tag_across_accounts
    BEFORE INSERT OR UPDATE ON public.note_tag
    FOR EACH ROW
    EXECUTE FUNCTION public.refuse_note_tag_across_accounts();

DROP TRIGGER IF EXISTS refuse_sixth_tag_per_note ON public.note_tag;

CREATE TRIGGER refuse_sixth_tag_per_note
    BEFORE INSERT OR UPDATE ON public.note_tag
    FOR EACH ROW
    EXECUTE FUNCTION public.refuse_sixth_tag_per_note();

-- Order matters and it is written down rather than left to Postgres: the owner guard first, so a cross-account attempt
-- is refused as a cross-account attempt and not reported as a cap refusal by whichever trigger happened to run second.

-- ---------------------------------------------------------------------------
-- THE CHECK, run in the same pass so the apply reads its own answer. SELECT only, nothing written.
--
-- WHAT TO EXPECT on the first run against this machine's database: 2 functions of this file, 2 row triggers on
-- `public.note_tag`, 0 links, 0 notes already over the cap, 0 links across accounts, and every existing table, trigger,
-- function and row UNCHANGED.
-- ---------------------------------------------------------------------------
SELECT 'this file''s functions'   AS measurement, COUNT(*) AS number
  FROM pg_proc
 WHERE proname IN ('refuse_note_tag_across_accounts', 'refuse_sixth_tag_per_note')
   AND pronamespace = 'public'::regnamespace
UNION ALL
SELECT 'row triggers on note_tag', COUNT(*)
  FROM pg_trigger
 WHERE tgrelid = 'public.note_tag'::regclass
   AND NOT tgisinternal
UNION ALL
SELECT 'links written by this file (must be 0)', COUNT(*) FROM public.note_tag
UNION ALL
SELECT 'notes already carrying more than 5 tags (must be 0)',
       COUNT(*) FROM (SELECT nt.note_id FROM public.note_tag nt GROUP BY nt.note_id HAVING COUNT(*) > 5) over
UNION ALL
SELECT 'links across accounts (must be 0)',
       COUNT(*) FROM public.note_tag nt
           JOIN public.tag  t ON t.id = nt.tag_id
           JOIN public.note n ON n.id = nt.note_id
        WHERE t.owner_id <> n.owner_id
ORDER BY measurement;

-- ---------------------------------------------------------------------------
-- THE UNDO, written and NOT run, for the day either rule is ever ruled out. It drops only these two triggers and their
-- two functions; it deletes no row, touches no other table and leaves `p8_30`'s tables and constraints in place. Run it
-- only on your word, only in the `postgres` role.
--
-- DROP TRIGGER IF EXISTS refuse_sixth_tag_per_note       ON public.note_tag;
-- DROP TRIGGER IF EXISTS refuse_note_tag_across_accounts ON public.note_tag;
-- DROP FUNCTION IF EXISTS public.refuse_sixth_tag_per_note();
-- DROP FUNCTION IF EXISTS public.refuse_note_tag_across_accounts();
-- ---------------------------------------------------------------------------
