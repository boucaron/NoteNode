export interface NoteHistory {
    id: string; // UUID for the note history entry
    noteId: string; // Foreign key for the note this history entry is associated with
    title: string; // Title of the note at this point in time
    content: string; // Content of the note at this point in time
    parentNotenodeId?: string; // Optional field for the parent note history entry
    createDate: string; // ISO 8601 string of the creation date for this history entry
    operation: string; // Operation performed (e.g., "create", "update", etc.)
    versionId?: string; // Optional field for the version ID of the history entry
    active: boolean; // Whether the note is active or not at this point in time
}