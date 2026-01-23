export interface NoteNode {
    id: string | null ; // Primary Key (string)
    name: string; // Name of the node
   parentId: string | null; //  Foreign key reference to parent node (optional, string) -> (null = root)
    createDate: string | null ; // Creation date (ISO format string)
    active: boolean; // Active flag
  }