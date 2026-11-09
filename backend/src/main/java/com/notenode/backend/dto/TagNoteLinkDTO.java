package com.notenode.backend.dto;

import java.util.UUID;

import com.notenode.backend.model.NoteTag;
import com.notenode.backend.model.Tag;

/**
 * P8 line 899 STAGE 2 (2026-11-09, the owner's word "start the job"): ONE CHIP ON ONE NOTE ROW - the pair the note list
 * needs, in the shape the bulk read {@code GET /tags/ofNotes} answers. A {@code noteId} and the half of a {@link TagDTO}
 * a chip draws from, and nothing else.
 *
 * WHY THIS SHAPE EXISTS AT ALL, and why it is not just a {@code List<TagDTO>} per note: the notes table shows ONE PAGE of
 * rows (default 50, ceiling 200, docs/P5-PLAN.md section 6 row 3) and a chip belongs to a row. Asking the tag read once
 * per row would be 50 requests for one table, so the panel asks ONCE for the tags of the rows it is holding and gets
 * pairs back - {@code (noteId, tag)} - and groups them itself. The flat pair is the shape that survives that grouping
 * without a map in a JSON body keyed by an identifier, which this API has never done for anything else.
 *
 * WHY {@code name} / {@code colorDay} / {@code colorNight} ARE COPIED HERE instead of nesting a {@code TagDTO}: a row of
 * this answer is not a tag, it is a LINK, and the two colours a chip paints are the pair the ruling of
 * docs/P8-PLAN.md section 40 says must travel together. Copying the three fields keeps the body one level deep and keeps
 * the pair visible in the shape, which is what makes a chip renderable without a second lookup by id.
 *
 * WHY NO {@code active} AND NO {@code createDate} AND NO {@code ownerId}: the read behind this DTO answers ACTIVE tags
 * under the CALLER only, so a row of this answer cannot be an inactive tag, cannot belong to another account and is not
 * sorted by a date the screen does not draw. {@code TagDTO} carries {@code active} for the opposite reason - its own
 * list is the picker, the one list that has to be honest about what it filtered.
 *
 * WHY {@code fromLink} TAKES BOTH HALVES: the link row carries only the two ids, and the tag row is what carries the
 * word and the colours. Assembling them in one static method is the shape {@link TagDTO#fromTag} uses - a mapping, no
 * derivation, nothing invented - and it is the only place these two models meet in a body.
 */
public class TagNoteLinkDTO {

    private UUID noteId;
    private UUID tagId;
    private String name;
    private String colorDay;
    private String colorNight;

    public static TagNoteLinkDTO fromLink(NoteTag link, Tag tag) {
        TagNoteLinkDTO ret = new TagNoteLinkDTO();

        ret.setNoteId(link.getNoteId());
        ret.setTagId(tag.getId());
        ret.setName(tag.getName());
        ret.setColorDay(tag.getColorDay());
        ret.setColorNight(tag.getColorNight());

        return ret;
    }

    public UUID getNoteId() {
        return noteId;
    }

    public void setNoteId(UUID noteId) {
        this.noteId = noteId;
    }

    public UUID getTagId() {
        return tagId;
    }

    public void setTagId(UUID tagId) {
        this.tagId = tagId;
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
}
