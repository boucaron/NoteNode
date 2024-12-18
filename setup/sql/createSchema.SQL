
-- CREATE DATABASE notenode;

-- Enable UUID generation extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: notenode
CREATE TABLE notenode (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Primary Key
    name VARCHAR(255) NOT NULL,                    -- Name of the node
    parent_id UUID REFERENCES notenode(id) ON DELETE CASCADE, -- Optional FK for parent node
    create_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Creation date
    active BOOLEAN DEFAULT TRUE                    -- Active flag
);

-- Table: note
CREATE TABLE note (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- Primary Key
    content TEXT NOT NULL,                          -- Content (more than 4KB allowed)
    parent_notenode_id UUID REFERENCES notenode(id) ON DELETE CASCADE, -- FK to notenode
    create_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Creation date
    active BOOLEAN DEFAULT TRUE                     -- Active flag
);

-- Indexes for better performance
CREATE INDEX idx_notenode_parent_id ON notenode(parent_id);
CREATE INDEX idx_note_parent_notenode_id ON note(parent_notenode_id);


-- HISTORY 


-- Step 1: Create the note_version table
CREATE TABLE note_version (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,  -- Automatically generated UUID
    note_id UUID NOT NULL,                         -- Foreign key reference to note table
    version INT NOT NULL,                          -- Version number for each note_id
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Timestamp of when the version was created
    active BOOLEAN DEFAULT TRUE,                   -- Soft delete flag for versioning
    CONSTRAINT fk_note FOREIGN KEY (note_id) REFERENCES note (id)  -- Foreign key constraint
);

-- Step 2: Create a sequence for each note_id to increment the version
-- The sequence will be reset per note_id, so we will create a function and trigger.

-- Function to generate the next version for a given note_id
CREATE OR REPLACE FUNCTION get_next_note_version(note_uuid UUID)
RETURNS INT AS $$
DECLARE
    next_version INT;
BEGIN
    -- Get the next version number, starting from 1 for each note_id
    SELECT COALESCE(MAX(version), 0) + 1
    INTO next_version
    FROM note_version
    WHERE note_id = note_uuid;
    
    RETURN next_version;
END;
$$ LANGUAGE plpgsql;

-- Step 3: Create a trigger that automatically populates the version number for a new record in note_version
CREATE TRIGGER set_note_version
BEFORE INSERT ON note_version
FOR EACH ROW
EXECUTE FUNCTION set_note_version_function();

-- Function to set the version before inserting the note version
CREATE OR REPLACE FUNCTION set_note_version_function()
RETURNS TRIGGER AS $$
BEGIN
    -- Set the version field using the get_next_note_version function
    NEW.version := get_next_note_version(NEW.note_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- Table: note_history
CREATE TABLE note_history (
    id UUID NOT NULL,                          -- Original note's ID
    content TEXT NOT NULL,                     -- Content (copied from the original note)
    parent_notenode_id UUID,                   -- FK to notenode (copied from the original note)
    create_date TIMESTAMP NOT NULL,            -- Creation date of the original note
    active BOOLEAN NOT NULL,                   -- Active flag of the original note
    version INT NOT NULL,                      -- Version number
    PRIMARY KEY (id, version),                 -- Composite primary key on ID and version
    FOREIGN KEY (id) REFERENCES note(id), -- FK to note
    FOREIGN KEY (parent_notenode_id) REFERENCES notenode(id),
    FOREIGN KEY (version) REFERENCES note_version(id) -- FK to version
);



-- Trigger function to handle note updates and deletes
CREATE OR REPLACE FUNCTION log_note_history()
RETURNS TRIGGER AS $$
BEGIN
    -- When updating or "soft deleting", create a history record
    IF TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
        INSERT INTO note_history (
            id,
            content,
            parent_notenode_id,
            create_date,
            active,
            version
        )
        VALUES (
            OLD.id,
            OLD.content,
            OLD.parent_notenode_id,
            OLD.create_date,
            OLD.active,
            COALESCE(
                (SELECT MAX(version) + 1 FROM note_history WHERE id = OLD.id),
                1
            )
        );
    END IF;

    -- For soft delete, set active = FALSE instead of deleting
    IF TG_OP = 'DELETE' THEN
        UPDATE note
        SET active = FALSE
        WHERE id = OLD.id;
        RETURN NULL; -- Prevent actual deletion
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach the trigger to the `note` table
CREATE TRIGGER note_soft_delete_and_update
AFTER UPDATE OR DELETE ON note
FOR EACH ROW
EXECUTE FUNCTION log_note_history();



CREATE INDEX idx_note_history_id ON note_history(id);

-- 3. Index on version for querying by version
CREATE INDEX idx_note_history_version ON note_history(version);

-- 4. Index on active for filtering active records
CREATE INDEX idx_note_history_active ON note_history(active);

-- 5. Index on create_date for time-based queries
CREATE INDEX idx_note_history_create_date ON note_history(create_date);

-- 6. Composite index for id and active (frequent filtering)
CREATE INDEX idx_note_history_id_active ON note_history(id, active);



