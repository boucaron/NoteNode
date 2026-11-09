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
 *
 * THE WRITE COUNTER ARRIVES ON BOTH MODELS (2026-11-10, `P8` STAGE C, docs/P8-PLAN.md section 63; the owner's words,
 * verbatim: "Restore yes, using the revision scheme too, uniform technique" of 2026-11-10 and then "Follow
 * recommendation" on the shape section 62 named - carry the number on the chip read, guard the detach only). WHY BOTH,
 * in plain terms: every tag write this screen can make is now a GUARDED write, and a guarded write has to name the
 * number the row carried the last time this screen read it. `Tag.revision` is the counter of the TAG row (`public.tag`,
 * given by `setup/sql/p8_32_revisionOnTags.SQL`), which the rename, the recolour, the mark and the Restore button name.
 * `TagNoteLink.revision` is the counter of the LINK row (`public.note_tag`, given by `p8_33`), which the detach of one
 * chip names. Two counters, two rows, two writes - and a screen that mixed them would refuse its own next write with a
 * 409 about a race that never happened, which is the failure mode `src/api/revisionAdoption.ts` was written to keep out
 * of five copies. Both are REQUIRED and not optional, the way `models/Note.ts` carries its own counter: the backend
 * answers the key on every one of these bodies, and `exactOptionalPropertyTypes` is on in this project, so an optional
 * here would claim a key the answer always carries may be missing.
 */
export interface Tag {
  id: string;
  name: string;
  colorDay: string | null;
  colorNight: string | null;
  active: boolean;
  createDate: string | null;
  /** The row's own write counter, out of `dto/TagDTO`. The number the next rename, recolour, mark or restore names. */
  revision: number;
}

export interface TagNoteLink {
  noteId: string;
  tagId: string;
  name: string;
  colorDay: string | null;
  colorNight: string | null;
  /** THE LINK'S counter, out of `dto/TagNoteLinkDTO` - and not the tag row's. The number a detach of this one chip
   *  names, and the only number that can name it: a tag row is shared by every note of its owner that carries it, so
   *  removing one link moves no tag counter at all. */
  revision: number;
}
