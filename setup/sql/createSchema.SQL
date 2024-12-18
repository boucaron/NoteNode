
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

-- Create the note_history table with simple version chaining
CREATE TABLE note_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,  -- Unique ID for the history record
    note_id UUID NOT NULL,                         -- Foreign key to the note table
    content TEXT NOT NULL,                         -- The content of the note at the time of the change
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Timestamp when this history record was created
    active BOOLEAN DEFAULT TRUE,                   -- Soft delete flag
    operation VARCHAR(10) NOT NULL,                 -- Operation type: 'INSERT', 'UPDATE', 'DELETE'
    version_id UUID,                               -- Foreign key to the next version (can be NULL for the last version)
    CONSTRAINT fk_version FOREIGN KEY (version_id) REFERENCES note_history (id)  -- Foreign key to next version
);




-- Trigger to insert into note_history when a new note is created
CREATE OR REPLACE FUNCTION insert_note_history_on_insert()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert the note's current state into the history table
    INSERT INTO note_history (note_id, content, operation, version_id)
    VALUES (NEW.id, NEW.content, 'INSERT', NULL);  -- First version has NULL for version_id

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

DECLARE
      new_history_id UUID;
BEGIN
  

    
    INSERT INTO note_history (note_id, content, operation, version_id)
    VALUES (NEW.id, NEW.content, 'UPDATE', NULL)  
    RETURNING id INTO new_history_id;  -- Capture the primary key of the inserted row into `new_history_id`

    
    -- Update last record to create the chain
    UPDATE note_history
    SET version_id = new_history_id 
    WHERE note_id = NEW.id
    AND id <> new_history_id 
    AND version_id IS NULL; 
    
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

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, content, operation, version_id)
    VALUES (OLD.id, OLD.content, 'DELETE', NULL)
    RETURNING id INTO new_history_id;  -- Capture the primary key of the inserted row into `new_history_id`

     -- Update last record to create the chain
    UPDATE note_history
    SET version_id = new_history_id 
    WHERE note_id = OLD.id
    AND id <> new_history_id 
    AND version_id IS NULL; 

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger for DELETE operations (soft delete)
CREATE TRIGGER after_note_delete
AFTER DELETE ON note
FOR EACH ROW
EXECUTE FUNCTION insert_note_history_on_delete();



CREATE INDEX idx_note_history_id ON note_history(id);

-- 4. Index on active for filtering active records
CREATE INDEX idx_note_history_active ON note_history(active);

-- 5. Index on create_date for time-based queries
CREATE INDEX idx_note_history_created_at ON note_history(created_at);

-- 6. Composite index for id and active (frequent filtering)
CREATE INDEX idx_note_history_id_active ON note_history(id, active);



