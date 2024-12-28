-- Indexes for better performance
CREATE INDEX idx_notenode_parent_id ON notenode(parent_id);
CREATE INDEX idx_note_parent_notenode_id ON note(parent_notenode_id);


CREATE INDEX idx_note_history_id ON note_history(id);
CREATE INDEX idx_note_history_active ON note_history(active);
CREATE INDEX idx_note_history_created_at ON note_history(create_date);
CREATE INDEX idx_note_history_id_active ON note_history(id, active);


CREATE INDEX idx_notenode_history_id ON notenode_history(id);
CREATE INDEX idx_notenode_history_active ON notenode_history(active);
CREATE INDEX idx_notenode_history_created_at ON notenode_history(create_date);
CREATE INDEX idx_notenode_history_id_active ON notenode_history(id, active);

