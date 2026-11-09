-- ---------------------------------------------------------------------------
-- setup/sql/p8_30_tagsAndTheirLinks.SQL
--
-- WHAT IT DOES, in one line. It creates the two tables `MASTER_PLAN` line 899 names -- `public.tag` (a tag, owned by
-- one account, with its two colour faces) and `public.note_tag` (which tag sits on which note) -- with the rules the
-- owner ruled written INTO them, and it writes NO ROW of its own.
--
-- WRITTEN, NOT APPLIED. Read that twice before you run anything. This hand wrote the file and ran nothing: no `psql`, no
-- `setup/sql`, no connection to the live database, no table created, nothing dropped. It is applied by YOUR hand, in the
-- role that owns the schema, the same way `p5_18`, `p5_19` and `p5_22` were applied. Your word of 2026-11-09 was
-- **"Implement the Sql scripts and I will run those manually."**
--
-- THE RULINGS IT COMES FROM, verbatim, all of them the owner's, recorded in `docs/P8-PLAN.md` section 40:
--     "Caps agreed, Tag names all in uppercase unique per user, open creation. Tags on notes only."
-- and, on the colours, `docs/P8-PLAN.md` section 40's ruling and these words of the same chat:
--     "Yes we will have to store in the tag both colors directly i think ?"
--     "problem with colors, it should work in day mode and in dark mode too"
-- and on the cap:
--     "does not make sense to not set a cap, imagine people putting 10 or 20 tags, it is pointless"
-- What this file holds and what it leaves to the application is said under "WHAT IS ENFORCED HERE AND WHAT IS NOT".
--
-- THE MEASURED FACTS IT IS BUILT ON, re-read at 2026-11-09 and not inherited.
--   * `owner_id` in this schema is **`varchar(255)`** and it is **the login string, not a uuid**: `p5_23_ownerIsTheLogin.SQL`
--     lines 100-101 add `owner_id varchar(255)` to `public.note` and `public.notenode`, and `p5_29_attachmentOwner.SQL`
--     line 120 adds the same type to `public.notenode_attachments`. `tag.owner_id` is the same type, so a tag can name an
--     owner the way a note already does.
--   * Ownership is **NOT NULL** on `note` and `notenode`: `p5_24_ownerIdBecomesNotNull.SQL` lines 101-102. That is what makes
--     the same-owner guard in `p8_31` answerable.
--   * `public.note.id` is UUID and is the primary key (`createSchema.SQL`, the `CREATE TABLE public.note` block), and
--     `public.notenode` carries `active boolean` with `p5_22_activeBecomesNotNull.SQL` making `active` NOT NULL in all four
--     tree tables. `tag.active` follows that habit: soft delete, never purge.
--   * The application's own role cannot make a table. `p5_18`'s own header measured it on 2026-10-25 and 2026-10-30:
--     `current_user = notenode`, `rolsuper = false`, every table of this schema owned by `postgres`, the role holding
--     USAGE plus SELECT/INSERT/UPDATE/DELETE. That measurement is quoted from that file, not re-taken here, and it is the
--     reason this file is yours to run in the `postgres` role and ends by granting the four rights to `notenode`.
--
-- Apply it AFTER `createSchema.SQL`, AFTER `user.SQL` and AFTER `p5_23` and `p5_24`, from any directory -- the path below
-- is ABSOLUTE, in the Windows spelling `psql` answers on this machine:
--     psql -U postgres -h localhost -p 5432 -d notenode -f C:\msys64\home\admin\github\boucaron\NoteNode\setup\sql\p8_30_tagsAndTheirLinks.SQL
-- it points a foreign key at `public.note` (needs `createSchema.SQL`) and the guard in `p8_31` reads `note.owner_id`
-- (needs `p5_23` and `p5_24`). Then apply `p8_31` right after this file.
--
-- A FINDING NAMED AND NOT FIXED HERE. `setup/sql/script.bat` -- the bootstrap that builds a database from zero -- stops at
-- `p5_22`. It does not carry `p5_23` through `p5_29`, so a from-zero database built by that script today has no
-- `owner_id` columns at all, and `p5_28` / `p5_29` are also not in it. **This file deliberately does NOT edit
-- `script.bat`**: putting these two files into a bootstrap that never applies the owner columns would make the owner-match
-- guard fail on a fresh database, which is worse than the stale bootstrap that already exists. Repairing `script.bat` is a
-- separate act for a separate word.
--
-- WHAT IS ENFORCED HERE, because it can be. Name uppercase and trimmed and non-empty; name at most 64 characters; one name
-- per owner; a tag owned by exactly one account; the two colour faces **both present or both absent**; each colour face
-- spelled `#` plus six hex digits; `active` NOT NULL; a link row keyed by the pair with each side naming a real row.
-- WHAT IS NOT ENFORCED HERE, on purpose, said rather than hidden. **(1) The cap of 5 tags per note is NOT in this file**
-- -- it lives in `p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL`, because "at most 5 rows per parent" is not something a
-- plain constraint can say. **(2) The "about 50 tag names per user" cap is nowhere in the database** -- it was ruled as a
-- soft cap on the screen, and "about" cannot become a constraint; the application refuses at 50 and a trigger can be added
-- later on your word. **(3) Which colour pairs are allowed is NOT a database rule** -- the eight pairs are the
-- application's list and its test, and the database only refuses a string that is not a spelled hex colour, because a pair
-- list belongs with the day/night values the application draws. **(4) Uppercasing is done by the application on the way
-- in**; the CHECK here refuses what arrives un-uppercased, and scripts that have no case (Cyrillic, Japanese, Korean,
-- Chinese) pass it untouched because `upper()` of such a name is that name.
--
-- WHY THE UNIQUE NAME SURVIVES A SOFT DELETE, which is a decision this file makes. `tag` is never purged (house rule:
-- soft delete only), so a soft-deleted tag still holds its name and `UNIQUE (owner_id, name)` will refuse a second tag of
-- the same name. The application's answer is to **bring the old row back to `active = true`** rather than invent a second
-- one: the user gets their name back, the colour faces they set come back with it, and the history of what was labelled
-- with it stays readable. A tag name is therefore never reused twice by the same account.
--
-- WHAT IT REFUSES, listed so a later hand knows what the database says no to. A tag with no owner. Two tags of one owner
-- with one name. A name longer than 64 characters, a name with outer spaces, a name that is only spaces, a name written
-- where its own `upper()` would differ. A tag carrying `color_day` without `color_night`, or the reverse. A colour spelled
-- `red`, `#FFF`, `#GGGGGG` or `#AABBCCDD`. A link naming a note or a tag that does not exist. The same note and tag linked
-- twice.
--
-- WHAT IT DOES NOT DO. It writes no row: no tag, no link, no backfill, nothing to repair -- this feature has never
-- existed, so there is nothing to carry. It alters no existing table, no column, no default, no trigger and no history
-- function of `note`, `note_history`, `notenode`, `notenode_history` or `notenode_attachments`. It touches no note content
-- and no attachment. It deletes nothing, purges nothing and `DROP`s nothing outside its own two tables. It edits no Java,
-- no TypeScript, no SQL dump (`createSchema.SQL` is pg_dump output and stays as it is) and no `script.bat`. It creates
-- nothing in `keycloakSchema.SQL`'s territory. Running it writes no history row, because an existing table's history
-- triggers fire on INSERT/UPDATE/DELETE of rows and this file inserts none.
--
-- IT IS SAFE TO RUN TWICE. `CREATE TABLE IF NOT EXISTS` answers a NOTICE and no change; `CREATE INDEX IF NOT EXISTS` the
-- same; `COMMENT ON` overwrites its own text with the same text; `GRANT` re-grants rights the role already holds. A second
-- run creates nothing, writes nothing and its verification SELECTs answer the same numbers.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- public.tag -- a tag, owned by one account, with both of its colour faces.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tag (
    id          UUID        NOT NULL DEFAULT gen_random_uuid(),
    owner_id    VARCHAR(255) NOT NULL,
    name        VARCHAR(64)  NOT NULL,
    color_day   VARCHAR(7),
    color_night VARCHAR(7),
    active      BOOLEAN      NOT NULL DEFAULT true,
    create_date TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_tag PRIMARY KEY (id),

    CONSTRAINT uq_tag_owner_name UNIQUE (owner_id, name),

    CONSTRAINT ck_tag_has_owner        CHECK (owner_id IS NOT NULL),
    CONSTRAINT ck_tag_name_is_uppercase CHECK (name = upper(name)),
    CONSTRAINT ck_tag_name_is_trimmed   CHECK (name = trim(name)),
    CONSTRAINT ck_tag_name_is_not_blank CHECK (length(trim(name)) > 0),
    CONSTRAINT ck_tag_colour_pair_is_whole CHECK ((color_day IS NULL) = (color_night IS NULL)),
    CONSTRAINT ck_tag_colour_day_spelling  CHECK (color_day   IS NULL OR color_day   ~ '^#[0-9A-Fa-f]{6}$'),
    CONSTRAINT ck_tag_colour_night_spelling CHECK (color_night IS NULL OR color_night ~ '^#[0-9A-Fa-f]{6}$')
);

ALTER TABLE public.tag OWNER TO postgres;

COMMENT ON TABLE public.tag IS
    'A tag: one word one account chose, and the two colour faces that word wears. Owned by one login, never shared, '
    'soft deleted through active and never purged. `MASTER_PLAN` line 899, ruled in docs/P8-PLAN.md section 40.';

COMMENT ON COLUMN public.tag.owner_id IS
    'The login that owns this tag -- the same spelling and the same type as note.owner_id and notenode.owner_id '
    '(p5_23, p5_24, p5_29). Two accounts may each hold a tag of the same name and neither sees the other.';

COMMENT ON COLUMN public.tag.name IS
    'The tag''s word, stored UPPERCASE because the owner ruled "Tag names all in uppercase unique per user". The '
    'application uppercases on the way in and this table refuses a name that arrives otherwise. At most 64 characters '
    '(shorter than this app''s 255-character titles, on the owner''s ruling that a tag stays a word or two), trimmed, '
    'never blank. Scripts that carry no case -- Cyrillic, Japanese, Korean, Chinese -- are stored as typed, because '
    'upper() of such a name is that name. Accents are allowed: docs/P8-PLAN.md section 19, "Update the ruling we use UTF-8".';

COMMENT ON COLUMN public.tag.color_day IS
    'The colour face this tag wears on the DAY surface, spelled # plus six hex digits. NULL means no colour chosen and '
    'the chip draws as a plain outline. Stored here and not derived, on the owner''s ruling: "Yes we will have to store '
    'in the tag both colors directly i think ?"';

COMMENT ON COLUMN public.tag.color_night IS
    'The colour face the same tag wears on the DARK surface, spelled the same way. Always present with color_day and '
    'always absent with it -- a half pair is the failure storing two colours opened, so the pair is enforced as a whole. '
    'Both faces come from one of the eight pairs the application offers and tests; a raw pick by a user is never written.';

COMMENT ON COLUMN public.tag.active IS
    'Soft delete, the house rule: false hides the tag from the picker and from filtering, and the row stays so what was '
    'labelled with it stays readable. Never purged, and the name it carries is never handed to a second tag.';

COMMENT ON COLUMN public.tag.create_date IS
    'When the tag was first created, the database''s own clock. It is not a note timestamp and it does not change when '
    'the tag is renamed, recoloured, marked inactive or brought back.';

-- ---------------------------------------------------------------------------
-- public.note_tag -- which tag sits on which note. Tags attach to notes only: there is deliberately no
-- notenode_tag table, because the owner ruled "Tags on notes only" -- no folder tags and nothing inherited.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.note_tag (
    note_id UUID NOT NULL,
    tag_id  UUID NOT NULL,

    CONSTRAINT pk_note_tag PRIMARY KEY (note_id, tag_id),

    CONSTRAINT fk_note_tag_note
        FOREIGN KEY (note_id) REFERENCES public.note (id)
        ON UPDATE NO ACTION ON DELETE CASCADE,

    CONSTRAINT fk_note_tag_tag
        FOREIGN KEY (tag_id) REFERENCES public.tag (id)
        ON UPDATE NO ACTION ON DELETE CASCADE
);

ALTER TABLE public.note_tag OWNER TO postgres;

COMMENT ON TABLE public.note_tag IS
    'One row per note-and-tag. It carries no colour and no name of its own: it points, and the word and both colour '
    'faces live on public.tag. The cap of 5 tags per note is held by p8_31, and the guard that the tag and the note '
    'belong to the same account is held there too.';

COMMENT ON COLUMN public.note_tag.note_id IS
    'The note that carries the tag. A marked (soft deleted) note keeps its tag rows, the way it keeps its own row: a '
    'restore finds its labels where it left them. The CASCADE is a backstop for a hard delete of a note row, which this '
    'application does not do -- soft delete only.';

COMMENT ON COLUMN public.note_tag.tag_id IS
    'The tag, which is owned by an account and not by this note. One tag row is shared by every note of its owner that '
    'carries it, which is what makes the word a filter and not a note''s private text.';

-- THE REVERSE READ, the one the primary key cannot answer: which notes carry this tag. This is the index the "show me
-- everything tagged X" read leans on, and it mirrors idx_note_attachment_signature in p5_18.
CREATE INDEX IF NOT EXISTS idx_note_tag_tag_id
    ON public.note_tag USING btree (tag_id);

-- The application's own role needs the four rights on both tables, as p5_18 and attachmentsSchema.SQL grant them.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tag      TO notenode;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.note_tag TO notenode;

-- ---------------------------------------------------------------------------
-- THE CHECK, run in the same pass so the apply reads its own answer. Nothing here writes: SELECT only.
--
-- WHAT TO EXPECT on the first run against this machine's database: 2 tables, 0 tags, 0 links, 9 constraints of
-- `public.tag` (1 primary key, 1 unique key, 7 checks), 3 constraints of `public.note_tag` (1 primary key, 2 foreign
-- keys), 1 index, and every note, folder, attachment, history row and trigger UNCHANGED -- this file creates two empty
-- tables and grants rights, and touches nothing else.
-- ---------------------------------------------------------------------------
SELECT 'tags'            AS measurement, COUNT(*) AS number FROM public.tag
UNION ALL
SELECT 'tag rows carrying a colour pair', COUNT(*) FROM public.tag WHERE color_day IS NOT NULL
UNION ALL
SELECT 'links',               COUNT(*) FROM public.note_tag
UNION ALL
SELECT 'notes carrying any tag', COUNT(DISTINCT note_id) FROM public.note_tag
UNION ALL
SELECT 'tag constraints',  COUNT(*) FROM pg_constraint WHERE conrelid = 'public.tag'::regclass
UNION ALL
SELECT 'note_tag constraints', COUNT(*) FROM pg_constraint WHERE conrelid = 'public.note_tag'::regclass
UNION ALL
SELECT 'tags owned by more than one account (must be 0)',
       COUNT(*) FROM (SELECT t.name FROM public.tag t GROUP BY t.name HAVING COUNT(DISTINCT t.owner_id) > 1) shared
UNION ALL
SELECT 'names not equal to their own upper (must be 0)',
       COUNT(*) FROM public.tag t WHERE t.name <> upper(t.name)
UNION ALL
SELECT 'half colour pairs (must be 0)',
       COUNT(*) FROM public.tag t WHERE (t.color_day IS NULL) <> (t.color_night IS NULL)
UNION ALL
SELECT 'links whose tag and note disagree in owner (must be 0)',
       COUNT(*) FROM public.note_tag nt
           JOIN public.tag  t ON t.id = nt.tag_id
           JOIN public.note n ON n.id = nt.note_id
        WHERE t.owner_id <> n.owner_id
ORDER BY measurement;

-- ---------------------------------------------------------------------------
-- THE UNDO, written and NOT run, for the day this row is ever ruled out. It drops only these two tables and what the
-- database derived from them; it deletes no note, no folder, no attachment, no history row and no trigger of any
-- existing table. Run it only on your word, only in the `postgres` role, and only AFTER `p8_31`'s own undo, because
-- `p8_31`'s triggers hang off `note_tag`.
--
-- DROP TRIGGER IF EXISTS refuse_sixth_tag_per_note           ON public.note_tag;
-- DROP TRIGGER IF EXISTS refuse_note_tag_across_accounts     ON public.note_tag;
-- DROP FUNCTION IF EXISTS public.refuse_sixth_tag_per_note();
-- DROP FUNCTION IF EXISTS public.refuse_note_tag_across_accounts();
-- DROP INDEX  IF EXISTS public.idx_note_tag_tag_id;
-- DROP TABLE  IF EXISTS public.note_tag;
-- DROP TABLE  IF EXISTS public.tag;
-- ---------------------------------------------------------------------------
