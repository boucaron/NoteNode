-- Create the table to store file metadata
--
-- P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): this table still says NOTHING about which note a file belongs
-- to, and it is not where that fact lives. `public.note_attachment`, created by `p5_18_attachmentLinksOnNotes.SQL`
-- (applied in `script.bat` right after this file), is the pairing: one row per note-and-file, keyed by
-- (note_id, sha256_signature), derived from the note's own markdown by `service/NoteAttachmentLinkService` at every
-- note save. Nothing is renamed or removed here, no column of this table is added, and the six columns below stay
-- exactly what this file has always created - the file's own facts, with no owner and no note.
CREATE TABLE public.notenode_attachments (
    sha256_signature VARCHAR(64) PRIMARY KEY,  -- SHA256 hash, also used as MinIO object name
    filename TEXT NOT NULL,                 -- Original uploaded filename
    size_bytes BIGINT NOT NULL,             -- File size in bytes
    mime_type TEXT NOT NULL,                -- MIME type (e.g., image/png)
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),  -- Upload timestamp
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE        -- Soft delete flag
);

-- Add descriptive comments for each column
COMMENT ON TABLE public.notenode_attachments IS
    'Stores metadata for uploaded files, keyed by their SHA256 hash (also used as the MinIO object name).';

COMMENT ON COLUMN public.notenode_attachments.sha256_signature IS
    'SHA256 hash of the file, used as the primary key and object name in MinIO.';

COMMENT ON COLUMN public.notenode_attachments.filename IS
    'Original filename as uploaded by the user.';

COMMENT ON COLUMN public.notenode_attachments.size_bytes IS
    'Size of the file in bytes.';

COMMENT ON COLUMN public.notenode_attachments.mime_type IS
    'MIME type of the file (e.g., image/jpeg, application/pdf).';

COMMENT ON COLUMN public.notenode_attachments.created_at IS
    'Timestamp when the file was first uploaded.';

COMMENT ON COLUMN public.notenode_attachments.is_deleted IS
    'Soft delete flag. TRUE means the file is considered deleted, but data is retained.';

-- Create index to optimize queries on the deletion flag
CREATE INDEX idx_notenode_attachments_is_deleted
    ON public.notenode_attachments (is_deleted);

-- Grant permissions to the 'notenode' role/user
GRANT SELECT, INSERT, UPDATE, DELETE
    ON public.notenode_attachments
    TO notenode;
