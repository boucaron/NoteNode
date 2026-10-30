-- ---------------------------------------------------------------------------
-- setup/sql/p5_18_attachmentLinksOnNotes.SQL
--
-- WHAT IT DOES, in one line. It creates the table that says WHICH FILE BELONGS TO WHICH NOTE.
-- That is `P5.11`, row 7 of docs/P5-PLAN.md section 6 ("a table recording which attachment belongs
-- to which note"), opened on your word of 2026-10-30 ("Ok great, now let's start Row 7") and ruled
-- in the same session: the link is MANY-to-MANY ("the link is still available because it can be reused
-- in other notes"), the link is made by the SERVER from the note's own text at create and at edit, a
-- note delete touches neither the link nor the file, the list address grows a FILTER and no new address
-- arrives, NOTHING is ever purged, and the link rows carry NO write counter (link rows are derived data
-- written inside the note's own guarded save, so the note's `revision` already judges them).
--
-- ONE TABLE AND NOTHING ELSE:
--     public.note_attachment ( note_id uuid NOT NULL,
--                              sha256_signature varchar(64) NOT NULL,
--                              created_at timestamptz NOT NULL DEFAULT NOW(),
--                              PRIMARY KEY (note_id, sha256_signature) )
-- plus one index on `sha256_signature` (the reverse read: which notes use this file).
--
-- WHY A PAIR OF ROWS AND NOT A COLUMN ON EITHER TABLE. `notenode_attachments` is keyed by the file's own
-- SHA256 - the same bytes are one row whatever the number of notes that use them, which is what the
-- upload path already answers (`AttachmentManagerService` returns the row it found with `isDuplicated`
-- TRUE rather than storing a second copy). A `note_id` column on that table would therefore name ONE
-- owner for a file that can have several, and a second note using the same picture would either fail or
-- steal the file. A column on `note` cannot hold a list of 64-character hashes either: `note.content` is
-- the markdown itself, and a copy of it in a column is a second place the same fact is kept. So the fact
-- lives in its own table, one row per note-and-file.
--
-- WHY BOTH KEYS ARE THE PRIMARY KEY AND WHY THERE IS NO ROW IDENTIFIER OF ITS OWN. (note_id,
-- sha256_signature) is the whole fact: one note uses one file, once. A surrogate id would be a second name
-- for a fact that already has one, and a duplicate pair would then be a row the primary key does not stop.
--
-- WHY `NO ACTION` ON BOTH FOREIGN KEYS, AND NOT `CASCADE`. `note.parent_notenode_id` and
-- `notenode.parent_id` are `ON DELETE CASCADE`, and the two history tables' foreign keys are `NO ACTION`
-- (measured read-only 2026-10-30: `confdeltype` 'c' on the two parent keys, 'a' on the three history ones).
-- This application has NO hard-delete path and NO purge - your ruling of 2026-10-25, kept by row 7's answer
-- "So no purge" - so a cascade here could never be reached by the application and would only be a way for
-- a hand-run DELETE to erase link rows without saying so. A link row goes when the note is saved again
-- without that link (the sync the service does), which is a write this application performs and can explain.
-- The two keys still hold, so a link naming a note or a file the database does not have is refused.
--
-- WHAT HAS NO COLUMN HERE, named so it is not discovered later. NO `revision`: a link row is not something
-- a caller edits, it is what a note save leaves behind, and the note's own guarded counter judges that save
-- (docs/MASTER_PLAN.md line 603's sketch is not the ruling; your answer of 2026-10-30 is). NO `is_deleted`:
-- a marked note KEEPS its link rows (your answer 3 (a): "the link is still available because it can be
-- reused in other notes"), so a link has no deleted state to carry - it is either still in the note's text
-- or it is not, and the note's next save decides which. NO `owner_id`: nothing in these tables has an owner
-- yet, and row 10 (`P5.1`) is where ownership arrives for every table at once.
--
-- THE BACKFILL BELOW, and why it is in this file rather than left out. READ IT CAREFULLY: IT WRITES ROWS.
-- `note_attachment` starts empty, but the fact it records ALREADY EXISTS in this database as markdown text.
-- Read read-only on 2026-10-30 (`C:/msys64/tmp/p24_psql.sh`, no write): 12 note rows (1 marked), 10
-- attachment rows (0 marked), 3 notes carry attachment links, 7 distinct links, every one spelled
-- `/api/attachments/download/<64 hex>` inside `![name](...)` or `[name](...)`, each link used by exactly
-- 1 note - and 3 of the 10 files are referenced by NO note at all (`CC3D_ToolpathHierarchyNew.png`
-- 626503 bytes, `www.Torrent9.NZ - Chernobyl.S01E03...` 530875506 bytes, `p5_probe.png` 68 bytes, the last
-- one the 68-byte probe upload of the upload piece). Without the backfill, the new read answers an EMPTY
-- page for a note that has had its picture since before this file existed, and the table lies about data
-- the database already holds until that note is saved again. The backfill writes the links the stored text
-- already carries, using the SAME rule the service uses and the SAME rule about a link naming a file the
-- database has never heard of: a link whose hash has no attachment row is NOT written (measured today: all
-- 7 referenced hashes DO have a row, so nothing is skipped on this data).
--
-- IT IS SAFE TO RUN TWICE. `CREATE TABLE IF NOT EXISTS` answers a NOTICE, and the backfill is
-- `ON CONFLICT DO NOTHING` over the primary key: a second run inserts nothing and the verification SELECTs
-- answer the same numbers either way.
--
-- WHO MAY APPLY IT, measured and not assumed - the same wall `p5_15` and `p5_17` recorded. Read-only on
-- 2026-10-25 and 2026-10-30: `current_user = notenode`, `rolsuper = false`, and every table of this schema
-- (`note`, `note_history`, `notenode`, `notenode_attachments`, `notenode_history`) is OWNED by `postgres`;
-- the role `notenode` holds `U` (USAGE) on the schema and SELECT/INSERT/UPDATE/DELETE on the tables. A
-- `CREATE TABLE` in `public` through the application's own role is therefore a refusal. This file is applied
-- in the role `setup/sql/script.bat` already uses, BY YOUR HAND:
--     psql -U postgres -h localhost -p 5432 -d notenode -f setup\sql\p5_18_attachmentLinksOnNotes.SQL
-- and the application's role is then granted the four rights on the new table, below, the way
-- `attachmentsSchema.SQL` grants them on its own table.
--
-- WHAT A FRESH DATABASE DOES. `setup/sql/script.bat` applies this file after `attachmentsSchema.SQL`, so a
-- database built from zero gets the table in the same pass (the way `notenode_attachments` joined the
-- bootstrap after gotcha G14 showed a missing table stops Hibernate validation). `createSchema.SQL` is
-- pg_dump output and is NOT edited here; the two hand-written files this schema carries are this one and
-- `attachmentsSchema.SQL`, and the point where the new table is created is written into
-- `attachmentsSchema.SQL` as a comment so a reader of that file is not left looking for it.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.note_attachment (
    note_id UUID NOT NULL,
    sha256_signature VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_note_attachment PRIMARY KEY (note_id, sha256_signature),

    CONSTRAINT fk_note_attachment_note
        FOREIGN KEY (note_id) REFERENCES public.note (id)
        ON UPDATE NO ACTION ON DELETE NO ACTION,

    CONSTRAINT fk_note_attachment_signature
        FOREIGN KEY (sha256_signature) REFERENCES public.notenode_attachments (sha256_signature)
        ON UPDATE NO ACTION ON DELETE NO ACTION
);

COMMENT ON TABLE public.note_attachment IS
    'Which uploaded file which note uses: one row per note-and-file. Derived from the note''s own markdown '
    'by the application at every note save; never edited on its own, never purged, and a file may be linked '
    'by any number of notes.';

COMMENT ON COLUMN public.note_attachment.note_id IS
    'The note that carries the link. A marked (soft deleted) note keeps its link rows: the link stays '
    'available because it can be reused in other notes, and a restore has nothing to bring back.';

COMMENT ON COLUMN public.note_attachment.sha256_signature IS
    'The file, named by the same SHA256 that is the primary key of public.notenode_attachments and the '
    'object name in MinIO. A link whose hash has no attachment row is not written at all.';

COMMENT ON COLUMN public.note_attachment.created_at IS
    'When this link was first written. It is NOT a note timestamp and it is NOT a file timestamp: the note '
    'has create_date, the file has created_at, and this one belongs to the pair.';

-- THE REVERSE READ, the one the primary key cannot answer: which notes use this file.
CREATE INDEX IF NOT EXISTS idx_note_attachment_signature
    ON public.note_attachment (sha256_signature);

-- The application's own role needs the four rights, as `attachmentsSchema.SQL` grants them on its own table.
GRANT SELECT, INSERT, UPDATE, DELETE
    ON public.note_attachment
    TO notenode;

-- ---------------------------------------------------------------------------
-- THE BACKFILL. It writes the pairs the stored note text ALREADY carries. Read it before you run it.
--
-- THE LINK SPELLING, one regular expression, the same rule the Java side writes
-- (`service/NoteAttachmentLinkService.LINK_PATTERN`), in its three parts. A slash that STARTS a path -
-- `(?<![0-9A-Za-z._/-])` in front of it, so no letter, digit, dot, underscore or slash precedes it: that is what makes
-- `https://example.com/attachments/download/<sha>` and `./attachments/download/<sha>` NOT links of this application.
-- That half of the rule was paid for in red on the Java side of this same piece (the first pattern matched both), and
-- this file carries the same rule rather than a looser one. Then the optional `api/` proxy prefix, the word
-- `attachments/download/`, then EXACTLY 64 hex characters with no 65th hex character behind them
-- (`(?![0-9a-fA-F])`). `note.content` in this database spells the link with the proxy prefix
-- (`/api/attachments/download/<64 hex>`) because that text is a path the BROWSER will later request through Vite, not a
-- path the application requests (G44). The prefix is optional here so a hand-written `/attachments/download/<64 hex>`
-- counts as the same link; anything else - an external URL, a relative path, a hash of the wrong length - matches
-- nothing and is left exactly as the text it is.
--
-- LOWER-CASED, the way the Java side lower-cases (`lower(...)`, the same reason: the stored hash is lower-case hex from
-- `HexFormat.of()` and `sha256_signature` is a plain varchar, so an upper-cased copy names no row).
--
-- MEASURED READ-ONLY ON 2026-10-30 THROUGH `C:/msys64/tmp/p24_psql.sh`, this same expression run over the stored content
-- of every note row and no write taken: 7 pairs, 3 notes, 7 distinct files - the same 7 a looser expression found, so
-- tightening the expression removed nothing that was really a link.
--
-- THE UNKNOWN-HASH RULE, spelled as a join rather than as a guess: the inner join to notenode_attachments is
-- what skips a link naming a file this database has never heard of, and it is the same rule the service
-- applies at save time ("skip that link and log it, a save is never refused over a picture").
-- ---------------------------------------------------------------------------

INSERT INTO public.note_attachment (note_id, sha256_signature)
SELECT DISTINCT n.id, lower((m[1]).text)
  FROM public.note n
 CROSS JOIN LATERAL regexp_matches(
            n.content,
            '(?<![0-9A-Za-z._/-])/(?:api/)?attachments/download/([0-9a-fA-F]{64})(?![0-9a-fA-F])',
            'g') AS m
  JOIN public.notenode_attachments a
    ON a.sha256_signature = (m[1]).text
ON CONFLICT (note_id, sha256_signature) DO NOTHING;

-- THE CHECK, run in the same pass so the apply reads its own answer.
-- WHAT TO EXPECT on the data of 2026-10-30, first run: 12 note rows, 10 attachment rows, 7 pairs, 3 notes
-- holding a pair, 7 distinct files paired, 3 files paired by no note (the two large uploads and the 68-byte
-- probe file), and every stored content, title, parent and active flag UNCHANGED - this file writes rows
-- into one new table and touches nothing else.
SELECT 'note_attachment pairs' AS measurement, COUNT(*) AS number
  FROM public.note_attachment
UNION ALL
SELECT 'notes holding at least one pair', COUNT(DISTINCT note_id) FROM public.note_attachment
UNION ALL
SELECT 'distinct files paired', COUNT(DISTINCT sha256_signature) FROM public.note_attachment
UNION ALL
SELECT 'attachment rows linked by no note', COUNT(*)
  FROM public.notenode_attachments a
 WHERE NOT EXISTS (SELECT 1 FROM public.note_attachment l
                    WHERE l.sha256_signature = a.sha256_signature)
UNION ALL
SELECT 'links naming a hash with no attachment row (must be 0)', COUNT(*)
  FROM public.note_attachment l
 WHERE NOT EXISTS (SELECT 1 FROM public.notenode_attachments a
                    WHERE a.sha256_signature = l.sha256_signature);

-- The one file-level answer, so a pair can be looked at and not only counted.
SELECT l.note_id, left(n.title, 30) AS note_title, n.active AS note_active,
       left(a.filename, 34) AS filename, a.is_deleted
  FROM public.note_attachment l
  JOIN public.note n ON n.id = l.note_id
  JOIN public.notenode_attachments a ON a.sha256_signature = l.sha256_signature
 ORDER BY n.title, a.filename;
