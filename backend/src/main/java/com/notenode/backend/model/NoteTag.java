package com.notenode.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.util.Objects;
import java.util.UUID;

/**
 * P8 line 899 stage 1 (2026-11-09, the owner's rulings of docs/P8-PLAN.md section 40 and the applied SQL of section
 * 44): the row of {@code public.note_tag} - WHICH TAG SITS ON WHICH NOTE, once.
 *
 * WHAT THE TABLE IS AND WHAT IT DELIBERATELY IS NOT. Two columns and a pair key: {@code note_id}, {@code tag_id},
 * {@code pk_note_tag (note_id, tag_id)}, and two foreign keys with {@code ON DELETE CASCADE} that the applied file's
 * own comment calls a backstop for a hard delete this application does not do. There is NO name here, NO colour and NO
 * owner: the word and both colour faces live on {@link Tag}, and the account a link belongs to is decided from the two
 * rows it points at - which is what {@code setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL} reads. A copy of any
 * of those three in this table would be a fourth place for one fact to disagree.
 *
 * THERE IS NO {@code notenode_tag} TABLE AND NO MAPPING FOR ONE, and that is a ruling and not an omission: "Tags on
 * notes only" (docs/P8-PLAN.md section 40, the owner's word). No folder carries a tag and no tag is inherited down a
 * tree, so nothing here reaches {@code notenode}.
 *
 * NO {@code created_at}, unlike its twin {@link NoteAttachmentLink}. {@code p5_18_attachmentLinksOnNotes.SQL} gave the
 * link table a moment of its own; {@code p8_30} gives this one none, and this mapping does not add a column the table
 * does not have. What is lost by that is named rather than hidden: "when did this note start carrying this tag" has no
 * answer today, and {@code tag.create_date} is not it (that is when the TAG was first created, and it does not move on
 * a rename, a recolour, a mark or a bring-back).
 *
 * WHY BOTH FIELDS ARE {@code updatable = false}, the same choice {@code NoteAttachmentLink} makes for the same reason.
 * A link row is never edited: it is written when the pair is made and deleted when it is undone. A mapping that allowed
 * an UPDATE would invite a write that changes WHICH note or WHICH tag a pair names, and that is the same act as
 * deleting one link and inserting another - with the difference that the cap trigger in {@code p8_31} counts the note's
 * OTHER links on an UPDATE so a swap costs nothing, while a delete-then-insert pair is judged as two writes. The shape
 * this application uses is insert and delete, and the mapping says so instead of leaving it to the service's good
 * intentions.
 *
 * WHY A MARKED NOTE AND A MARKED TAG KEEP THEIR LINKS. "a marked (soft deleted) note keeps its tag rows, the way it
 * keeps its own row: a restore finds its labels where it left them" - the table's own column comment, which is this
 * repository's soft-delete ruling spoken about tags. Nothing in {@code service/TagService} deletes a link because a tag
 * was marked inactive or because a note was: the reads hide those rows instead ({@code NoteTagRepository}'s read
 * filters on the note's own flag, {@code TagRepository}'s on the tag's), and a bring-back finds the pair where it was
 * left. What that costs, said out loud: a marked tag still occupies the 5-per-note cap of a note nobody can see a tag
 * on, because the cap counts LINKS and not visible tags. It is named in {@code TagService} and in the report of this
 * act, and it is not ruled away here.
 *
 * WHY {@code equals} / {@code hashCode} are the two halves and nothing else, kept in step with {@link NoteTagKey}:
 * these two fields ARE the row. There is no other column to compare, and a Set of links - which is what a
 * {@code JpaRepository} save of a pair and Hibernate's own identity map hold - must answer "this note carries this tag"
 * and nothing more.
 *
 * WHAT THIS MAPPING CANNOT PROVE OFFLINE, and no reading of this file should be allowed to claim it: the persistence
 * unit is never built by the gate (0 {@code @SpringBootTest}, 0 {@code @DataJpaTest}), so {@code @IdClass}, the two
 * foreign keys and the CASCADE are read by the boot and by the database, which are the owner's hands. The offline
 * reading this repository can take is the name-for-name comparison of the key against the entity's own {@code @Id}
 * fields, and the column-for-column comparison against the SQL text the owner applied - both in
 * {@code model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest}.
 */
@Entity
@Table(name = "note_tag")
@IdClass(NoteTagKey.class)
public class NoteTag {

    @Id
    @Column(name = "note_id", nullable = false, updatable = false)
    private UUID noteId;

    @Id
    @Column(name = "tag_id", nullable = false, updatable = false)
    private UUID tagId;

    public NoteTag() {
        // default constructor required by JPA
    }

    public NoteTag(UUID noteId, UUID tagId) {
        this.noteId = noteId;
        this.tagId = tagId;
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

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || getClass() != o.getClass()) {
            return false;
        }

        NoteTag that = (NoteTag) o;

        return Objects.equals(noteId, that.noteId) && Objects.equals(tagId, that.tagId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(noteId, tagId);
    }
}
