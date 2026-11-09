/**
 * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): WHAT A TAG IS TO THE SCREEN - the six fields
 * `backend/.../dto/TagDTO.java` answers, in the spelling this folder's other models use (`id` as a string, a date as the
 * ISO string the server wrote, a nullable colour face as `string | null`).
 *
 * WHY THE COLOUR FACES ARE `string | null` AND NOT optional properties: the ruling of docs/P8-PLAN.md section 40 stores
 * a pair or stores nothing - "either both null or both not null", which `p8_30` applies as `ck_tag_colour_pair_is_whole`
 * and `TagService#recolourTag` refuses before a write. A half pair therefore cannot arrive from a correct server, but the
 * SHAPE of "a face can be absent" is exactly what a chip has to render: the plain outlined chip of the same ruling.
 * `string | null` is the shape the answer actually carries; `exactOptionalPropertyTypes` is on in this project, so an
 * optional property here would mean "the key may be missing", which is not what the backend answers.
 *
 * WHY `active` IS HERE when the only read that fills this list answers ACTIVE rows: the same reason its backend twin
 * carries it - the body has to be honest about what it filtered. The store may hold a row a mark-inactive write just
 * returned, and that row's own flag is what tells the picker to drop it.
 *
 * `TagNoteLink` is the OTHER half of stage 2's reading: the flat pair `dto/TagNoteLinkDTO` answers, one row per LINK,
 * which is what lets the notes table draw chips for the rows it already holds with ONE request instead of one per row.
 * It carries no `active` and no `createDate` for the reason that DTO's header gives: this answer is ACTIVE tags of the
 * caller only, and no chip draws a date.
 */
export interface Tag {
  id: string;
  name: string;
  colorDay: string | null;
  colorNight: string | null;
  active: boolean;
  createDate: string | null;
}

export interface TagNoteLink {
  noteId: string;
  tagId: string;
  name: string;
  colorDay: string | null;
  colorNight: string | null;
}
