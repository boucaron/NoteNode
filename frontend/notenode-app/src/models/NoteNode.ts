export interface NoteNode {
  id: string | null; // Primary Key (string)
  name: string; // Name of the node
  parentId: string | null; //  Foreign key reference to parent node (optional, string) -> (null = root)
  createDate: string | null; // Creation date (ISO format string)
  active: boolean; // Active flag
  /**
   * P5.7 (2026-10-29/30, docs/P5-PLAN.md section 6 row 5, your word "Both"): the folder twin of `Note.revision`, read
   * from `notenode.revision` and named back on a folder rename, delete and restore - the three writes this model
   * reaches. The tree's rows come from `GET /notenodes/active` and the trash's from `GET /notenodes/inactive`, both of
   * which answer this key, so a folder the sidebar holds is a folder the app can write to.
   *
   * Required for the same reason the note side's is: a folder row without its counter is a folder this application
   * refuses to write, and it refuses with a sentence about the number it was not given.
   */
  revision: number; // P5.7 write counter, counting from 0
}
