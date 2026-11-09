package com.notenode.backend.model;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

/**
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 44's named precedent): the PRIMARY KEY CLASS of
 * {@link NoteTag}, which is the pair (the note, the tag) and nothing else.
 *
 * WHY A KEY CLASS AT ALL. {@code setup/sql/p8_30_tagsAndTheirLinks.SQL} gives {@code public.note_tag} no identifier of
 * its own: its PRIMARY KEY IS the pair, {@code pk_note_tag (note_id, tag_id)}. JPA needs one object to name one row
 * when the row's identifier is more than one column, and the pair IS the fact - "this tag sits on this note", once -
 * so there is no surrogate id to reach for. {@code @IdClass} is how a two-column identifier is mapped, and this class
 * follows the two that already ship here, field for field: {@link NoteAttachmentLinkKey} (the note-and-file pair) and
 * {@link NoteAttachmentKey} (the bytes-and-owner pair). Their own headers carry the requirements this one has: a public
 * class, a no-argument constructor, {@code Serializable}, and {@code equals} / {@code hashCode} over EXACTLY the two
 * {@code @Id} fields.
 *
 * WHY THE FIELDS MIRROR THE ENTITY'S TWO @Id FIELDS NAME FOR NAME - {@code noteId} and {@code tagId}, and not
 * {@code note_id} and {@code tag_id}. A key class whose field names do not line up with the entity's fails when the
 * persistence unit is built, which is at the boot and not in a test: nothing in {@code ./mvnw -o test} opens a
 * persistence unit (0 {@code @SpringBootTest}, 0 {@code @DataJpaTest} in {@code backend/src/test}), so the failure this
 * class can actually make is invisible to the gate. The honest offline substitute is the name-for-name comparison
 * {@code model/CompositeKeyClassesMirrorTheEntitysOwnIdFieldsTest} makes for the two committed key classes, and this
 * pair is compared the same way in {@code model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest}. If a rename
 * ever separates the two sets of names, that test goes red before a boot ever has to say it.
 *
 * WHY BOTH HALVES ARE UUID AND NOT ONE OF EACH. The pair joins two identifier columns of two tables -
 * {@code fk_note_tag_note -> public.note(id)} and {@code fk_note_tag_tag -> public.tag(id)} - and both are UUID. The
 * owner half of a link is NOT in this key and not in this table at all: which account a link belongs to is decided by
 * the tag's owner and the note's owner, which {@code p8_31}'s guard reads out of those two rows, and a copy of it here
 * would be a third place for one fact to drift.
 *
 * WHY EQUALITY OVER THE PAIR IS THE WHOLE RULE OF THIS CLASS. Hibernate looks a row up by its key, and two keys that
 * are equal name the same row. One tag on two notes is two rows; one note carrying two tags is two rows; the same note
 * and the same tag twice is ONE row, which is what {@code pk_note_tag} also says. An {@code equals} that ignored
 * either half would call two different links the same one, and the empty halves are tested in both directions for the
 * same reason the committed two key classes test them: {@code Objects.equals} answers a filled half against an empty
 * one, and a key that matches nothing must match nothing in both orders.
 */
public class NoteTagKey implements Serializable {

    private static final long serialVersionUID = 1L;

    private UUID noteId;
    private UUID tagId;

    public NoteTagKey() {
        // required, no-argument, by JPA
    }

    public NoteTagKey(UUID noteId, UUID tagId) {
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

        NoteTagKey that = (NoteTagKey) o;

        return Objects.equals(noteId, that.noteId) && Objects.equals(tagId, that.tagId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(noteId, tagId);
    }
}
