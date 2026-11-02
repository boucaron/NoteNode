-- ---------------------------------------------------------------------------
-- setup/sql/p5_29_attachmentOwner.SQL
--
-- WHAT IT DOES, in one line. It gives every stored FILE the one account that owns it, refuses a file row that has no
-- owner, and re-keys the file table so the same bytes may be held once per account instead of once in total. One
-- transaction: add the column, fill it from the notes that link each file, attribute the rows no note links, make the
-- column unable to answer "nobody", ~~change the primary key to (signature, owner), and drop the one foreign key that
-- key no longer exists to be pointed at~~ - kept struck through because A RUN MEASURED THAT ORDER TO BE IMPOSSIBLE, see
-- THE ORDER OF THE DROPS below: it now drops the foreign key FIRST and then re-keys.
--
-- THE ORDER OF THE DROPS, measured by the first apply attempt and not thought of. That attempt aborted at what was then
-- line 127: "ERROR: cannot drop constraint notenode_attachments_pkey on table notenode_attachments because other objects
-- depend on it / DETAIL: constraint fk_note_attachment_signature on table note_attachment depends on index
-- notenode_attachments_pkey / HINT: Use DROP ... CASCADE". The reason is structural - a primary key is enforced BY that
-- index, and a foreign key standing on the index cannot be left behind while the index is pulled out - so THE FOREIGN
-- KEY GOES FIRST. It is written as an explicit `DROP CONSTRAINT` on `note_attachment` rather than as
-- `DROP CONSTRAINT notenode_attachments_pkey CASCADE`, because CASCADE would drop ruling A10's loss as a side effect of a
-- statement about something else, and this file's whole point is that the loss is named out loud.
-- WHAT THAT ABORT DID NOT DO, read and not assumed: `ON_ERROR_STOP=1` left the transaction open, the connection closed,
-- and everything the attempt had already written was ROLLED BACK. A read-only check immediately after
-- (`C:/msys64/tmp/p6_r233_after_abort_state_out.txt` and `C:/msys64/tmp/p6_r233b_constraints_before_out.txt`, psql exit 0)
-- answers no `owner_id` column at all, `notenode_attachments_pkey (sha256_signature)` still in place,
-- `fk_note_attachment_signature` still in place, `pg_depend` still naming the constraint that depends on that index, and
-- 10 file rows / 7 links / 24 notes / 11 folders - the same numbers as before the run. Nothing was half-applied. The
-- aborted transcript is kept, not overwritten, as `C:/msys64/tmp/p6_r232_p5_29_apply_log.txt`.
--
-- THE SECOND ABORT, a different statement and the same lesson: the re-ordered file ran EVERY write statement cleanly -
-- `ALTER TABLE` add column, `UPDATE 7`, `UPDATE 3`, `ALTER TABLE` SET NOT NULL, `ALTER TABLE` drop
-- `fk_note_attachment_signature`, `ALTER TABLE` drop `notenode_attachments_pkey`, `ALTER TABLE` add the composite key -
-- and then stopped at the COMMENT on what was then line 168: `ERROR: syntax error at or near "||"`. A `COMMENT`
-- statement's `IS` clause takes a STRING, not an expression, so chaining `||` between the parts of a long description is
-- not SQL this database will parse; `p5_18` and `p5_20`, both applied, write their long descriptions as ADJACENT
-- single-quoted literals separated by line breaks and that is the shape this file now copies, word for word the same
-- sentence. Rollback proved the same way again - `C:/msys64/tmp/p6_r236_after_abort2_state.sql` ->
-- `p6_r236_after_abort2_state_out.txt`, psql exit 0 - reading `fk_note_attachment_signature` and
-- `notenode_attachments_pkey (sha256_signature)` both back in place, `pg_depend` naming the dependency again, and 10
-- file rows / 7 links / 24 notes / 11 folders. THE POINT WORTH KEEPING: six statements ran inside that transaction and
-- NONE of them persisted. Two transcripts are kept as they are: `p6_r232_p5_29_apply_log.txt` (the order) and
-- `p6_r235_p5_29_apply_log_take2.txt` (the COMMENT).
--
-- THE RULINGS IT COMES FROM, all of them the owner's words of 2026-11-02, recorded in docs/P5.1-PLAN.md section 22
-- OWED item 2 (ASK 10) and taken one at a time in that session:
--   A1  "Yes follow recommendation" - a file is readable only if it belongs to the caller.
--       "At the end an attachment is having a single owner, so no null."
--   A2  "Option 2"                  - one row per owner per file: owner_id NOT NULL, the file table keyed by
--                                     (sha256_signature, owner_id), the same bytes stored once, each account holding its
--                                     own row for them.
--   A3  "Reading 1"                 - the permission test is ownership of the FILE ROW, not "a note of mine links it".
--                                     The link table keeps deciding which note shows which file, and stops deciding
--                                     permission.
--   A4  "a"                         - the three file rows no note links are attributed to notenodedemo, said out loud as
--                                     an ATTRIBUTION and not a measurement, and NOT marked deleted.
--   A10 "not super clean but go for a" - the link table's foreign key at the file side is DROPPED. It is a weakening,
--                                     it is named here rather than smoothed over, and the application's own write path
--                                     (a link naming a hash the database has never heard of is skipped and logged, the
--                                     save goes through - the owner's row 7 ruling) is what stands in its place.
--   A11 "Option 1"                  - data half and constraint half in THIS one file, so no file row ever exists without
--                                     an owner, at the price named under "THE WINDOW" below.
--
-- WHY THE PRIMARY KEY HAS TO MOVE IN THE SAME FILE. A primary key cannot contain a nullable column, so (sha256_signature,
-- owner_id) requires owner_id to be NOT NULL first, and NOT NULL requires the rows to be filled first. That is the order
-- the statements below run in, and it is the reason A11's two options were "one file" or "two files" at all. THE TWO
-- DROPS INSIDE IT HAVE AN ORDER OF THEIR OWN, and it is spelled out under THE ORDER OF THE DROPS above because a run
-- measured it rather than a reading finding it out.
--
-- THE WINDOW IT OPENS, named before anyone runs it rather than after. The file is applied by the owner's hand; the
-- backend is restarted by the agent, and the new code cannot boot against a table that has no owner column - so the
-- apply comes FIRST and the restart straight after it, in the same sitting. Between those two moments the OLD code is
-- still answering requests, and the old code knows nothing about this column: an upload of bytes this database has
-- never held would then reach the NOT NULL and be REFUSED, storing nothing. That is the price Option 1 was chosen to
-- pay instead of Option 2's alternative, which was an upload SUCCEEDING and leaving a file row with no owner that no
-- account can read and only the owner's word could ever attribute. A refused upload is visible and repeatable; an
-- ownerless file row is neither. No upload is planned in that window.
--
-- WHAT WAS MEASURED BEFORE THIS FILE WAS WRITTEN, SELECT only, every number read through
-- C:/msys64/tmp/p5_r144_query.sh (psql -X -q -A -t, exit 0 reported, never a clean, never -A outside that script):
--   * the two tables and what they hold: notenode_attachments is the FILE table (sha256_signature, filename, size_bytes,
--     mime_type, created_at, is_deleted) with 10 rows, 10 active, 0 marked; note_attachment is the LINK table
--     (note_id, sha256_signature, created_at) with 7 rows; note_restore 2 rows
--     (`p6_r205_tables_out.txt`, `p6_r206_att_cols_out.txt`, `p6_r207_att_state_out.txt`).
--   * who reaches what today: 7 file rows reachable only through notenodedemo's notes, 3 reachable through no note at
--     all, 0 reachable through two accounts, 0 links pointing at a note that no longer exists; notenodeallowed owns 0
--     links and, through them, 0 files (`p6_r208_att_buckets_out.txt`, `p6_r207_att_state_out.txt` halves E and F).
--   * owner_id on note and notenode reads `character varying(255) NOT NULL` - the shape this new column copies,
--     column for column (`p6_r210_attach_schema_before_out.txt` half A).
--   * the constraint this file drops, measured by name: `note_attachment.fk_note_attachment_signature` ->
--     `notenode_attachments(sha256_signature)`, `confdeltype 'a'` (NO ACTION); the key it replaces is
--     `notenode_attachments_pkey (sha256_signature)`; the link table's own key
--     `pk_note_attachment (note_id, sha256_signature)` and its key to `note` are LEFT EXACTLY AS THEY ARE; the index
--     `idx_notenode_attachments_is_deleted` is untouched and the new key arrives with its own index
--     (`p6_r210_attach_schema_before_out.txt` halves B and C).
--   * privileges: both tables are owned by `postgres`; the application role `notenode` already holds INSERT / SELECT /
--     UPDATE / DELETE on both, so this file GRANTS NOTHING - a new column inherits the table's privileges (`p6_r210` half
--     D). Neither table carries a trigger (`p6_r210` half E answered no rows), so nothing here can fire a history write.
--   * THE BACKFILL RUN AS A READ, writing nothing: `p6_r211_attach_backfill_dryrun.sql` ->
--     `p6_r211_attach_backfill_dryrun_out.txt` runs the same source query below against the live tables. It answers:
--     7 file rows attributed to `notenodedemo` by their earliest link, 3 file rows attributed by the second half because
--     no note links them at all, 0 file rows the rule would attribute to two different accounts, 0 links carried by a
--     note the delete has marked, and 0 links whose note's owner differs from the owner the rule picks. A second run of
--     this file finds `owner_id IS NULL` already empty and writes nothing.
--   * the live leak this file exists to make impossible, read on the owner's tab before any of it was written:
--     `p6_r209_out.txt` - as `notenodeallowed`, `GET /attachments/list` answered 200 with all 10 rows, `?noteId=` naming
--     a `notenodedemo` note answered that note's rows (5 and 1), and `GET /attachments/download/{signature}` streamed
--     495,055 bytes of somebody else's PNG and 68 bytes of a file no note links.
--
-- WHAT THIS FILE DOES NOT DO, named so it is not discovered later. It moves no file, it touches no MinIO object, it
-- marks nothing deleted, it deletes nothing (this application has no purge - the owner's ruling of 2026-10-25, kept by
-- row 7's "So no purge"). It changes no link row, no note row, no folder row, no counter, no stamp, no trigger. It adds
-- no line to `setup/sql/script.bat`, because `p5_23` to `p5_28` were not added to it either: every one of these files is
-- applied by the owner's hand, in order, against a stack whose backend has to be restarted afterwards. And it is
-- COMMITTED WITHOUT BEING APPLIED - the apply is the owner's hand, and it is owed before the backend that carries this
-- phase's attachment code can boot.
-- ---------------------------------------------------------------------------

BEGIN;

-- 1. THE COLUMN. Nullable at this instant, because the rows below have to be filled before the database is allowed to
--    refuse an empty one. VARCHAR(255), the width note.owner_id and notenode.owner_id already use.
ALTER TABLE public.notenode_attachments
    ADD COLUMN owner_id VARCHAR(255);

-- 2. THE ATTRIBUTIONS THAT ARE MEASUREMENTS. A file row takes the owner of the note that links it. Where more than one
--    note links the same bytes the earliest link wins (created_at, then the note identifier, so the choice is the same
--    one every time the file is run). A link whose note row is gone cannot lend an owner, and the join simply does not
--    see it - measured 0 such links today.
UPDATE public.notenode_attachments f
   SET owner_id = (
        SELECT n.owner_id
          FROM public.note_attachment l
          JOIN public.note n ON n.id = l.note_id
         WHERE l.sha256_signature = f.sha256_signature
         ORDER BY l.created_at ASC NULLS FIRST, n.id ASC
         LIMIT 1)
 WHERE f.owner_id IS NULL
   AND EXISTS (
        SELECT 1
          FROM public.note_attachment l
          JOIN public.note n ON n.id = l.note_id
         WHERE l.sha256_signature = f.sha256_signature
           AND n.owner_id IS NOT NULL);

-- 3. THE ATTRIBUTION THAT IS NOT A MEASUREMENT - the owner's ruling A4, in the owner's word "a".
--    Read this line as what it is: these are file rows no note links, no log in this repository and no table in this
--    database records who uploaded them, and the owner ruled that they belong to notenodedemo. Measured today that is
--    three rows (p5_probe.png 68 B, CC3D_ToolpathHierarchyNew.png 626503 B, and a 530875506 B AVI). The statement is
--    written as "every row still without an owner", not as three signatures, so the file stays a rule and not a transcript
--    of this machine's data - and on a dataset where every file is linked, this statement writes nothing.
--    What it CANNOT be is a guess about an account that does not exist: the value names a real login of this realm.
UPDATE public.notenode_attachments
   SET owner_id = 'notenodedemo'
 WHERE owner_id IS NULL;

-- 4. NO NULL, the owner's own words: "At the end an attachment is having a single owner, so no null."
ALTER TABLE public.notenode_attachments
    ALTER COLUMN owner_id SET NOT NULL;

-- 5. THE FOREIGN KEY THAT CANNOT SURVIVE THE NEW KEY - ruling A10, in the owner's word "not super clean but go for a".
--    FIRST, not last: the primary key below cannot be dropped while this foreign key stands on its index (see THE ORDER
--    OF THE DROPS in this file's header - the measured abort of 2026-11-02).
--    A single-column foreign key cannot point at a two-column primary key, so the link table's key at the file side goes.
--    WHAT STANDS IN ITS PLACE, written here so the weakening is not forgotten: the application refuses this case itself.
--    NoteAttachmentLinkService skips a hash the database does not have, logs it, and lets the note save through (the
--    owner's row 7 ruling of 2026-10-30). WHAT IS LOST: a hand-written INSERT into note_attachment naming a hash with no
--    file row is no longer stopped by the database. The application never performs that write.
--    The link table's other key - to note - and its own primary key and its index all stay exactly as they are.
ALTER TABLE public.note_attachment
    DROP CONSTRAINT fk_note_attachment_signature;

-- 6. THE KEY. The file table is now identified by (the bytes, the account that holds them), which is what makes one row
--    per owner per file possible and what stops one account's row from being another account's row. It runs AFTER the
--    drop above for the reason measured there.
ALTER TABLE public.notenode_attachments
    DROP CONSTRAINT notenode_attachments_pkey;
ALTER TABLE public.notenode_attachments
    ADD CONSTRAINT notenode_attachments_pkey PRIMARY KEY (sha256_signature, owner_id);

-- 7. THE COLUMN DESCRIBED IN THE TABLE ITSELF, the way p5_18 described the link columns.
--    THE SHAPE IS THE ONE THE APPLIED FILES USE - `p5_18` and `p5_20` write a long description as SEVERAL ADJACENT
--    single-quoted literals separated by line breaks, which PostgreSQL concatenates into one string. ~~The `||` operator
--    chained between them~~ is kept struck through because a run measured it: a COMMENT statement's `IS` clause takes a
--    STRING, not an expression, and the re-ordered attempt answered `syntax error at or near "||"` at what was then line
--    168. The text is unchanged word for word; only the way it is joined moved.
COMMENT ON COLUMN public.notenode_attachments.owner_id IS
    'The one account that owns this file row. Written by the upload path from the caller the credentials named, never '
    'from the body and never from the note that happens to link the file. One owner per row; the same bytes may be '
    'held once per account. Ruled 2026-11-02 by the owner (docs/P5.1-PLAN.md section 22, ASK 10): "At the end an '
    'attachment is having a single owner, so no null."';

COMMIT;

-- ---------------------------------------------------------------------------
-- THE READ-ONLY VERIFICATION. Run it and read the answers; a later run of this whole file should answer the same.
-- ---------------------------------------------------------------------------
SELECT 'file rows total', COUNT(*) FROM public.notenode_attachments;
SELECT 'file rows with no owner', COUNT(*) FROM public.notenode_attachments WHERE owner_id IS NULL;
SELECT 'file rows per owner', owner_id, COUNT(*) FROM public.notenode_attachments GROUP BY owner_id ORDER BY owner_id;
SELECT 'the new key', conname, array(SELECT a.attname FROM unnest(conkey) k
        JOIN pg_attribute a ON a.attrelid = conrelid AND a.attnum = k ORDER BY k)
  FROM pg_constraint WHERE conrelid = 'public.notenode_attachments'::regclass AND contype = 'p';
SELECT 'owner_id not nullable', is_nullable FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'notenode_attachments' AND column_name = 'owner_id';
SELECT 'the remaining constraints of the two tables', conrelid::regclass::text, conname, contype
  FROM pg_constraint WHERE connamespace = 'public'::regnamespace
   AND conrelid::regclass::text IN ('notenode_attachments','note_attachment') ORDER BY 1, 3;
SELECT 'the indexes', tablename, indexname FROM pg_indexes WHERE schemaname = 'public'
   AND tablename IN ('notenode_attachments','note_attachment') ORDER BY 1, 2;
SELECT 'links unmoved', COUNT(*) FROM public.note_attachment;
SELECT 'notes and folders unmoved', (SELECT COUNT(*) FROM public.note), (SELECT COUNT(*) FROM public.notenode);
