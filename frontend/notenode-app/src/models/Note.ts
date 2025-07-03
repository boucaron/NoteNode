export interface Note {
    id: string | null; // Primary Key (string)
    title: string; // Title of the note
    content: string; // Content of the note
    parentNotenodeId?: string; // Parent node ID (optional, string)
    createDate: string | null; // Creation date (ISO format string)
    active: boolean; // Active flag
  }