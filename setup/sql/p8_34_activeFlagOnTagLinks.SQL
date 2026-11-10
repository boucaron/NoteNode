-- p8_34_activeFlagOnTagLinks.SQL
--
-- WHAT IT DOES, in one line. It gives public.note_tag the shape public.note and public.notenode have always had -- an
-- ACTIVE flag beside its counter -- so that taking a tag off a note MARKS the link instead of removing the row, and the
-- link's counter survives the mark instead of dying with it.
--
-- HIS WORD IT ANSWERS, VERBATIM (2026-11-10, `P8` working session 39, answering the reported list item 4): "4. Align
-- with notes/nodes". docs/P8-PLAN.md section 66 named the finding this file closes and section 63 named the two ways it
-- could be closed; his words choose the notes/nodes way. THE FINDING, said again here so this file is read without
-- reading a plan: a DELETE guards the removal of a link row and leaves nothing behind, so a pair that was detached and
-- attached again is a NEW row whose counter is 0 again, and a caller holding an old chip that names 0 is answered
-- "written" for a link it never saw. `notes` and `notenodes` do not have that hole because their rows are never removed
-- by an ordinary write -- they are marked, they keep their identifier and their counter, and they come back through
-- their own guarded restore. This file makes a link row the same kind of row.
--
-- WHAT IT TOUCHES, and nothing else: ONE new column on public.note_tag, and ONE replaced function body -- the counting
-- half of the five-tags-per-note guard, which must count the ACTIVE links of a note or every marked link of a note would
-- hold a slot forever. Both triggers stay exactly as `p8_31` created them (a `CREATE OR REPLACE FUNCTION` swaps the body
-- under a trigger that is already pointing at it, so no trigger is dropped and re-created here). No table, function,
-- trigger, index, constraint or row of `note`, `note_history`, `notenode`, `notenode_history`, `tag`, `attachment`,
-- `file`, `user` or Keycloak is touched. NO LINK IS WRITTEN, MARKED OR REMOVED BY THIS FILE: it changes what the table
-- can hold, not what it holds.
--
-- WHAT IT DOES NOT DO, said because the honest half is the half a later reader needs. It does not change a line of Java,
-- TypeScript or SQL anywhere else, and the application does not use this column until that Java lands -- see THE CODE
-- HALF section at the bottom of this file. Until then `TagService#removeTagFromNote` still DELETEs the row and a
-- detached-and-re-attached pair still starts at 0, so the finding stays open until the code half is built ON TOP of this
-- file being applied. Applying this file changes no answer of any address today.
--
-- ORDER, because the earlier files are already applied: p8_30 (the table, its pair key, its two colour CHECKs, the
-- tag_id index) -> p8_31 (the two guard functions and the two triggers) -> p8_32 (the counter on public.tag) -> p8_33
-- (the counter on public.note_tag) -> THIS. The counter half is a precondition, and it is written down rather than
-- discovered: the row this flag marks is the row whose counter the mark is supposed to keep.
--
-- IT IS SAFE TO RUN TWICE. `ADD COLUMN IF NOT EXISTS` adds nothing the second time, `CREATE OR REPLACE FUNCTION`
-- replaces the same function with the same body, and the COMMENT lines re-state the same sentence. No row is read,
-- written, marked or removed by either run.
--
-- WHO RUNS IT. The owner's hand, on the standing ruling of `ASK 3` in docs/P8-PLAN.md section 6 and on his word of
-- 2026-11-09, verbatim: "Implement the Sql scripts and I will run those manually." The command line, absolute:
--
--   psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p8_34_activeFlagOnTagLinks.SQL
--
-- WHY `-U postgres` IS NAMED, the reason `p8_30:167` already gives: `ALTER TABLE public.note_tag OWNER TO postgres;`
-- made postgres the owner of this table, and a column added to a table is owned by whoever runs the statement.
--
-- PostgreSQL 11 AND NEWER, which this database is (16.8, read off the boot log of 2026-11-10): `ADD COLUMN ... NOT NULL
-- DEFAULT true` fills the rows that are already there with the default and rewrites no table. So the three links
-- public.note_tag holds at the time of writing come out ACTIVE, which is the only answer that can be true of them --
-- nothing was detached, and no link row of this database has ever been marked before now.

-- ---------------------------------------------------------------------------
-- 1. THE FLAG, the third half of what a link row IS, beside the pair and its counter.
-- ---------------------------------------------------------------------------

ALTER TABLE IF EXISTS public.note_tag
    ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.note_tag.active IS
    'A tag is on this note, or it was taken off and the record of that pairing is kept. Set false by a detach, set true '
    'by an attach -- including an attach of a pair this note carried before, which REVIVES the same row and the same '
    'counter instead of making a new pair at 0. Ruled by the owner''s word of 2026-11-10, verbatim: "4. Align with '
    'notes/nodes" (docs/P8-PLAN.md section 67), and shaped on public.note.active and public.notenode.active, which are '
    'the two flags this application has had since createSchema.SQL and which p5_22 made NOT NULL.';

-- ---------------------------------------------------------------------------
-- 2. THE SAME CAP, NOW COUNTING THE LINKS THAT ARE ON THE NOTE RATHER THAN EVERY ROW OF THE TABLE.
--    The body below is `p8_31`'s body with ONE added condition in each of its two counts. Everything else in it -- the
--    DECLARE, the UPDATE branch's "count the OTHER links", the number 5, the sentence, the ERRCODE, the RETURN NEW --
--    stands word for word as p8_31 wrote it, because the cap is one ruling and one voice and this file changes only what
--    "carries" means.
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
           AND nt.active
           AND NOT (nt.note_id = OLD.note_id AND nt.tag_id = OLD.tag_id);
    ELSE
        SELECT COUNT(*)
          INTO already
          FROM note_tag nt
         WHERE nt.note_id = NEW.note_id
           AND nt.active;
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
    'ACTIVE links of the SAME note -- the word active is the amendment of 2026-11-10, on the owner''s word "4. Align with '
    'notes/nodes": a link that was detached is kept as a marked row, and a marked row is not a tag the note carries, so '
    'it holds no slot. A note whose links are all marked therefore has room for five again, which is the answer a reader '
    'of the five-per-note ruling expects. What it still cannot do is unchanged: it does not close two simultaneous writes '
    'of the same note -- see that paragraph in p8_31''s header.';

-- `refuse_note_tag_across_accounts` (p8_31's first guard) is NOT replaced here and its triggers are not dropped or
-- re-created: an UPDATE of the flag keeps both halves of the pair identical, so the owner guard judges exactly the same
-- rows it judged before, and re-creating a trigger that already points at an unchanged function is noise.

-- ---------------------------------------------------------------------------
-- 3. WHAT TO READ AFTER IT IS RUN, in the order the answers matter. Every one of them is a READ.
-- ---------------------------------------------------------------------------

-- 3a. The column is there, NOT NULL, defaulted true, and it is the FOURTH column of the table.
SELECT 'note_tag columns' AS what,
       a.attname AS column_name,
       format_type(a.atttypid, a.atttypmod) AS type,
       a.attnotnull AS not_null,
       pg_get_expr(d.adbin, d.adrelid) AS default_value
  FROM pg_attribute a
  LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
 WHERE a.attrelid = 'public.note_tag'::regclass
   AND a.attnum > 0
   AND NOT a.attisdropped
 ORDER BY a.attnum;

-- 3b. The flag now stands on FOUR tables where it stood on three (note, notenode, tag, note_tag). This is the same read
--     p8_32 and p8_33 each moved one step, and it is the read that proves the alignment is a fact and not a wish.
SELECT table_name, COUNT(*) AS active_flag_count
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND column_name = 'active'
 GROUP BY table_name
 ORDER BY table_name;

SELECT 'tables carrying an active flag' AS what, COUNT(*) AS tables_now
  FROM (SELECT DISTINCT table_name
          FROM information_schema.columns
         WHERE table_schema = 'public' AND column_name = 'active') t;

-- 3c. And the counter stands on FOUR tables too: note, notenode, tag, note_tag. Nothing of this file moved it.
SELECT 'tables carrying a revision' AS what, COUNT(DISTINCT table_name) AS tables_now
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND column_name = 'revision';

-- 3d. NOTHING was written, marked or removed by this file: the links are all ACTIVE, and every one of them still at the
--     counter p8_33 stamped it with. Expected at the time of writing: 3 links, 0 marked, every counter 0.
SELECT 'links in note_tag' AS what, COUNT(*) FROM public.note_tag;
SELECT 'marked links (must be 0 after this file alone)' AS what, COUNT(*) FROM public.note_tag WHERE NOT active;
SELECT 'links at a counter other than 0' AS what, COUNT(*) FROM public.note_tag WHERE revision <> 0;

-- 3e. The two guards and the two triggers of p8_31 still stand, one each, unchanged in number.
SELECT proname, pg_get_function_identity_arguments(oid) AS arguments
  FROM pg_proc
 WHERE proname IN ('refuse_note_tag_across_accounts', 'refuse_sixth_tag_per_note')
 ORDER BY proname;

SELECT 'row triggers on note_tag (must be 2)' AS what, COUNT(*)
  FROM pg_trigger
 WHERE tgrelid = 'public.note_tag'::regclass
   AND NOT tgisinternal;

-- 3f. No note is over the cap today, counted either way -- which is the read that shows the cap amendment cannot break
--     what is already in the table.
SELECT 'notes carrying more than 5 links (must be 0)' AS what, COUNT(*)
  FROM (SELECT nt.note_id FROM public.note_tag nt GROUP BY nt.note_id HAVING COUNT(*) > 5) over_cap;
SELECT 'notes carrying more than 5 ACTIVE links (must be 0)' AS what, COUNT(*)
  FROM (SELECT nt.note_id FROM public.note_tag nt WHERE nt.active GROUP BY nt.note_id HAVING COUNT(*) > 5) over_cap;

-- ---------------------------------------------------------------------------
-- 4. WHAT THE CODE HALF WILL DO AFTER HIS HAND RUNS THIS, named now so the next act is not invented on the spot.
--    None of it is built by this file, none of it can be built before this file is applied (a mapped column the database
--    does not have fails the `ddl-auto: validate` boot at application.yaml:70), and every one of these paths has a test
--    today that will move when they are written. THE OWNER'S COMMIT WORD AND ONE GATE RUN belong to that act, not to this
--    file, and a new SQL file moves no gate run: no test of either suite reads setup/sql as a directory, and the two that
--    read these files name them one by one (measured at 2026-11-10 in docs/P8-PLAN.md section 61).
--      - model/NoteTag gains the mapped flag, and `TagNoteTagAndTheirKey...Test`'s three-field list becomes four while
--        `NoteTagKey` STAYS the pair -- the identity of a link is still note_id plus tag_id.
--      - `NoteTagRepository#detachLinkOfNoteAndTag` becomes an UPDATE: SET active = false and the counter raised, WHERE
--        both halves of the pair AND the claimed counter. Its DELETE has no SET list today; the marked form has one, and
--        `TagWritesCarry...Test`'s "absence of a SET list" pin is one of the pins that moves.
--      - The attach gains the half the tag rows already have: a marked link is REVIVED by counter-guarded UPDATE before
--        any INSERT, so a re-attached pair keeps the counter it had and a stale chip naming an older number is refused
--        409 rather than answered "written". `TagReadsCarry...Test`'s link reads gain the active filter, and
--        `findLinksOfNotes` / `findNotesOfCallerCarryingTag` / `countTagsOnNote` / `countLinkOfNoteAndTag` all judge it.
--      - `TagService` keeps its order (note first, then the counter, then the tag, then the link) and its four answers,
--        and `TagServiceTest`'s detach rows move from "the row is gone" to "the row stays marked".
--      - The reads a screen sees: a marked link draws no chip, which is what `chipsFor` already expects of a row it was
--        never asked about, and `TagNoteLinkDTO` answers SIX fields still.
--      - 1 gate run for that act, and the 5-links cap trigger against two simultaneous writes of one note -- the carried
--        item of docs/P8-PLAN.md section 40 -- is still open after it: this flag changes WHAT the cap counts, not the
--        race the p8_31 header names.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 5. ROLL BACK, if the ruling is ever withdrawn. Soft delete only, never a purge -- the DROP lines below remove the flag
--    and put p8_31's own counting body back, and they are written as comments so nothing is run by accident.
-- ---------------------------------------------------------------------------
-- ALTER TABLE public.note_tag DROP COLUMN IF EXISTS active;
-- ...and re-run setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL unchanged, which replaces the function body with
--    the counting it had before this file (the same file, the same two guards, the same sentences).

-- WHAT THIS HAND RAN: nothing. No psql, no connection, no query, no apply. This file was written and left for the
-- owner's hand, exactly as p8_30, p8_31, p8_32 and p8_33 were.
