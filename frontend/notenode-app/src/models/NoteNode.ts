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

  /**
   * THE PIECE "EVERY WRITE NAMES ITS CALLER" (2026-10-30, docs/P5-PLAN.md section 2 item 28, your answers "BOTH TABLES"
   * and "THE LOGIN NAME"): who
   * last wrote this folder row through this application, and when - the two keys `GET /notenodes/active` and
   * `GET /notenodes/inactive` have carried since `setup/sql/p5_20_everyWriteNamesItsCaller.SQL` gave the folder table the
   * columns the note table already had (`notenode.last_changed_by varchar(255)`, `notenode.last_changed_at
   * timestamptz`, both nullable, no default, no backfill on purpose: a folder nobody of this app has ever written really
   * does answer "nobody, never", and `features/changeAttribution/changeLabels.ts` is what prints those two words).
   *
   * OPTIONAL, WHERE `revision` ABOVE IS REQUIRED, and the difference is the rule: `revision` is a number a write must
   * name or the write is refused, so a member a caller can forget is a defect; these two are members no write of this
   * application CARRIES at all - the server reads the who out of the credentials the request arrived with
   * (`backend/.../service/CallerLogin`) and never out of a body - so declaring them required would invite a browser to
   * invent one. A row the app holds without them is a row it can still write.
   *
   * WHY THEY ARE DECLARED AT ALL, when nothing printed them until this piece: the tree keeps the backend row itself
   * inside every tree node (`mappers/nodeMapper.ts` hands `data: node`), and the hover text of a folder row and the
   * `Properties` dialog both read it. Without these two members a renderer cannot ask for them at all - the answer has
   * the keys, the type cannot name them, and the value is invisible. `api/revisionAdoption.ts`'s `carriedStamp` is what
   * keeps a renamed folder's row carrying what its own rename answered.
   */
  lastChangedBy?: string | null; // who last wrote this row through this app - ANY write, not one kind - or null
  lastChangedAt?: string | null; // when that write landed, as the server wrote it, or null
}
