package com.notenode.backend.dto;

/**
 * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): THE COLOUR PAIR, asked by ONE address -
 * {@code PATCH /tags/{tagId}/colour}. Two fields, both nullable, and they travel together or not at all.
 *
 * WHY THE PAIR IS ONE BODY AND NOT TWO ADDRESSES: the ruling of docs/P8-PLAN.md section 40 is that a tag's colour is
 * stored as a DAY face and a NIGHT face on the same row, and its named failure mode is half a pair ("a CHECK that the
 * two colour columns are either both null or both not null", which {@code p8_30} applies as {@code
 * ck_tag_colour_pair_is_whole}). An address that could write one face is an address that can produce the exact shape the
 * CHECK exists to refuse, so the write is the pair: one save, two columns, or nothing.
 *
 * WHY BOTH FIELDS MAY BE NULL, which is the pair's other half and not an oversight: "no colour chosen" is a ruled state
 * of the chip - the plain outlined chip of the same section - and clearing a colour means writing null to BOTH. A body
 * that carries neither field is that clearing; a body that carries ONE is the half pair the ruling refuses, and
 * {@code TagService#recolourTag} answers it with its own sentence at 400 before anything is written.
 *
 * WHY NO PATTERN ANNOTATION HERE when {@code TagService} holds {@code COLOUR_SPELLING}: the same reason
 * {@link TagNameRequest} carries no {@code @Size}. The spelling this app writes and the CHECK the applied SQL file
 * writes are pinned against EACH OTHER offline
 * ({@code model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest}); a second copy of the pattern in a body
 * annotation would be a third place the same six hex digits are spelled, and a drift between three copies is harder to
 * catch than a drift between two that are pinned together.
 *
 * WHAT THIS BODY STILL DOES NOT HOLD, said rather than left to be discovered: WHICH EIGHT DAY/NIGHT PAIRS ARE OFFERED
 * is not chosen anywhere in this repository (docs/P8-PLAN.md section 40's open item 1, the owner's own eye on the real
 * day and night panels). This address therefore validates WHOLENESS and SPELLING only and writes any whole spelled pair
 * it is handed - which is what stage 1 decided and stage 2 keeps until that ruling is made.
 *
 * AND IT CARRIES A COUNTER NOW, which is new text beside the header above and not an edit of it. The owner's word of
 * 2026-11-10, verbatim: "Restore yes, using the revision scheme too, uniform technique". {@code PATCH
 * /tags/{tagId}/colour} is a WRITE on a tag row, and every write of a row that carries a counter names the number it
 * writes from: absent is refused 400 by {@code service/RevisionGuard#required}, out of date is refused 409 by
 * {@code RevisionGuard#matches} or, if the row moved between the read and the statement, by the guarded UPDATE answering
 * zero rows. A recolour to the pair the tag already wears still writes nothing - but it must still name a counter to
 * be told that, which is the same order the note rename keeps (a stale window is refused for its counter FIRST, so it
 * is not told about a value before it is told its view of the row is out of date).
 */
public class TagColourRequest {

    private String colorDay;
    private String colorNight;

    /** The counter this recolour claims to write from. See this file's header for the two refusals it answers. */
    private Long revision;

    public String getColorDay() {
        return colorDay;
    }

    public void setColorDay(String colorDay) {
        this.colorDay = colorDay;
    }

    public String getColorNight() {
        return colorNight;
    }

    public void setColorNight(String colorNight) {
        this.colorNight = colorNight;
    }

    public Long getRevision() {
        return revision;
    }

    public void setRevision(Long revision) {
        this.revision = revision;
    }
}
