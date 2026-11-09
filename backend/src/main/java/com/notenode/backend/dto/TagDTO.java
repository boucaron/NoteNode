package com.notenode.backend.dto;

import java.time.LocalDateTime;
import java.util.UUID;

import com.notenode.backend.model.Tag;

/**
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 44's stage 1): WHAT A TAG LOOKS LIKE TO A CALLER - the six
 * values a chip and a picker need, and nothing else.
 *
 * WHY A DTO AND NOT THE ENTITY, which is a choice named rather than a reflex: {@code GET /notes/parent/{id}} answers
 * whole {@code Note} rows today, and a tag list could do the same. It does not, for one reason: {@code Tag} carries
 * {@code owner_id}, and the caller already named themselves - the answer of this address is a list of the CALLER'S own
 * tags, decided by a filter on that column, so returning it would put a column into a body for no reason a caller can
 * act on. That is the same shape this application already chose for its other derived read, {@code
 * NoteRepository#searchNote}, whose eight-slot projection names no owner column (docs/P5.1-PLAN.md section 3.8). WHAT
 * THIS IS NOT: a rule that no body of this API names an owner. {@code Note} bodies do, and they keep doing it - this is
 * the shape of THIS answer.
 *
 * WHY {@code active} IS IN THE BODY when this read only ever answers ACTIVE rows, which reads like a wasted field and
 * is not: it is the field that makes the read honest about what it filtered. A caller who asks for a name the picker
 * does not draw gets an empty list, and the only way the body can say "the list you got is the active half" is to carry
 * the flag on every row it does carry.
 *
 * WHY BOTH COLOUR FACES TRAVEL TOGETHER HERE as they do on the row: the ruling of docs/P8-PLAN.md section 40 is that a
 * chip is drawn from the pair - the day face on the day surface and the night face on {@code #1d1d1d} - and a caller
 * given one face cannot draw the chip the ruling describes. A pair that is absent in both is the plain outlined chip of
 * the same ruling, and null in both is how that reads in the body. WHICH EIGHT PAIRS ARE OFFERED is not decided here
 * (docs/P8-PLAN.md section 44's stage 2), so nothing in this file knows or checks a pair list.
 *
 * WHY {@code createDate} TRAVELS AS {@code LocalDateTime}, the same spelling every note body of this API already
 * uses: it is what {@code model/Tag} maps the {@code timestamp without time zone} column to, and a body that disagrees
 * with the model is the drift {@code repository/NativeReadProjectionTest} exists to catch on the reads it covers.
 */
public class TagDTO {

    private UUID id;
    private String name;
    private String colorDay;
    private String colorNight;
    private Boolean active;
    private LocalDateTime createDate;
    private Long revision;

    /** The one mapping this DTO has, in the style {@code NoteAttachmentDTO#fromNoteAttachment} uses: a row of the model
     *  in, the six fields out, nothing derived and nothing invented. THE COUNT MOVED TO SEVEN on 2026-11-10, when
     *  {@code revision} joined this mapping; the sentence above was written when the answer carried six and it stands as
     *  it was written, with this new sentence beside it instead of over it. {@code createDate} can be null here for the one
     *  case a mocked suite can build and a boot cannot produce - a row this application made but never read back from
     *  the database - and the note-row precedent for that gap is {@code model/CreateDateComesFromTheDatabaseTest}. */
    public static TagDTO fromTag(Tag t) {
        TagDTO ret = new TagDTO();

        ret.setId(t.getId());
        ret.setName(t.getName());
        ret.setColorDay(t.getColorDay());
        ret.setColorNight(t.getColorNight());
        ret.setActive(t.getActive());
        ret.setCreateDate(t.getCreateDate());
        ret.setRevision(t.getRevision());

        return ret;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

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

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public LocalDateTime getCreateDate() {
        return createDate;
    }

    public void setCreateDate(LocalDateTime createDate) {
        this.createDate = createDate;
    }

    /** THE SEVENTH FIELD, and it is here for a reason that is not a detail of this file. A counter the server keeps and
     *  never answers is a counter the screen cannot name back on its next write, which is the whole of the guarded-write
     *  technique: the browser reads the number with the row, names it on the rename / recolour / mark / restore, and is
     *  refused 409 when the row moved in between. `src/models/Tag.ts` and `src/models/Note.ts` carry it for the same
     *  reason. (2026-11-10, the owner's word "Restore yes, using the revision scheme too, uniform technique".) */
    public Long getRevision() {
        return revision;
    }

    public void setRevision(Long revision) {
        this.revision = revision;
    }
}
