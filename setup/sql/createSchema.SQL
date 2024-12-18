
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

-- Function to set the version before inserting the note version
CREATE OR REPLACE FUNCTION set_note_version_function()
RETURNS TRIGGER AS $$
BEGIN
    -- Set the version field using the get_next_note_version function
    NEW.version := get_next_note_version(NEW.note_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 3: Create a trigger that automatically populates the version number for a new record in note_version
CREATE TRIGGER set_note_version
BEFORE INSERT ON note_version
FOR EACH ROW
EXECUTE FUNCTION set_note_version_function();




-- Updated note_history table to store the versioned history of the notes
CREATE TABLE note_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,  -- Unique ID for the history record
    note_id UUID NOT NULL,                         -- Foreign key to the note table
    version INT NOT NULL,                          -- The version number for the note
    content TEXT NOT NULL,                         -- The content of the note at the time of the change
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Timestamp when this history record was created
    active BOOLEAN DEFAULT TRUE,                   -- Soft delete flag
    operation VARCHAR(10) NOT NULL,                 -- Operation type: 'INSERT', 'UPDATE', 'DELETE'
    CONSTRAINT fk_note FOREIGN KEY (note_id) REFERENCES note (id) -- Foreign key to note table
);

-- Create a sequence for version numbering, linked to note_id
CREATE OR REPLACE FUNCTION get_next_note_version(note_uuid UUID)
RETURNS INT AS $$
DECLARE
    next_version INT;
BEGIN
    -- Get the next version for a specific note_id
    SELECT COALESCE(MAX(version), 0) + 1
    INTO next_version
    FROM note_history
    WHERE note_id = note_uuid;
    
    RETURN next_version;
END;
$$ LANGUAGE plpgsql;

-- Trigger to insert into note_history when a new note is created
CREATE OR REPLACE FUNCTION insert_note_history_on_insert()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert the note's current state into the history table
    INSERT INTO note_history (note_id, version, content, operation)
    VALUES (NEW.id, get_next_note_version(NEW.id), NEW.content, 'INSERT');
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger for INSERT operations
CREATE TRIGGER after_note_insert
AFTER INSERT ON note
FOR EACH ROW
EXECUTE FUNCTION insert_note_history_on_insert();

-- Trigger to insert into note_history when a note is updated
CREATE OR REPLACE FUNCTION insert_note_history_on_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert the note's current state into the history table with updated content and version
    INSERT INTO note_history (note_id, version, content, operation)
    VALUES (NEW.id, get_next_note_version(NEW.id), NEW.content, 'UPDATE');
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger for UPDATE operations
CREATE TRIGGER after_note_update
AFTER UPDATE ON note
FOR EACH ROW
EXECUTE FUNCTION insert_note_history_on_update();

-- Trigger to insert into note_history when a note is soft-deleted
CREATE OR REPLACE FUNCTION insert_note_history_on_delete()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert the note's current state into the history table with "DELETE" operation
    INSERT INTO note_history (note_id, version, content, operation)
    VALUES (OLD.id, get_next_note_version(OLD.id), OLD.content, 'DELETE');
    
    -- Soft delete the note (set the active flag to FALSE)
    UPDATE note
    SET active = FALSE
    WHERE id = OLD.id;
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger for DELETE operations (soft delete)
CREATE TRIGGER after_note_delete
AFTER DELETE ON note
FOR EACH ROW
EXECUTE FUNCTION insert_note_history_on_delete();


CREATE INDEX idx_note_history_id ON note_history(id);

-- 3. Index on version for querying by version
CREATE INDEX idx_note_history_version ON note_history(version);

-- 4. Index on active for filtering active records
CREATE INDEX idx_note_history_active ON note_history(active);

-- 5. Index on create_date for time-based queries
CREATE INDEX idx_note_history_created_at ON note_history(created_at);

-- 6. Composite index for id and active (frequent filtering)
CREATE INDEX idx_note_history_id_active ON note_history(id, active);



