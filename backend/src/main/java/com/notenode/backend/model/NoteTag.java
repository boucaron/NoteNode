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
 * THE THIRD COLUMN ARRIVES, AND THE TWO PARAGRAPHS ABOVE STAND EXACTLY AS THEY WERE WRITTEN FOR THE TWO COLUMNS THEY
 * COUNTED (2026-11-10, `P8` STAGE D, docs/P8-PLAN.md section 63; the owner's words, verbatim: "Yes a counter is needed
 * on the note_tag to align with notes/nodes" of section 61, then "Follow recommendation" on the shape section 62 named
 * and he answered). {@code public.note_tag} now answers THREE columns: {@code p8_30}'s pair and
 * {@code p8_33}'s {@code revision bigint NOT NULL DEFAULT 0}, applied by his own hand. WHAT MOVES from the paragraph
 * above is the count of columns and nothing else: {@code revision} is deliberately NOT in {@code equals}, NOT in
 * {@code hashCode} and NOT in {@link NoteTagKey}, and the reason is the difference between this row and {@link Tag}.
 *
 * WHY THE COUNTER IS NOT HALF OF WHAT A LINK IS WHEN {@code Tag} PUT ITS OWN COUNTER INTO {@code Tag.equals}. A tag row
 * has ONE identifier, {@code id}, so {@code Tag.equals} compares the whole row and its counter rides with it. This row
 * has an {@code @IdClass}: Hibernate's own identity for it IS the pair, and the second spelling of that identity -
 * {@link NoteTagKey} - must agree with the entity's own comparison or a Set of links and the lookup of a row answer
 * different questions. The pair IS the row's identity - {@code pk_note_tag (note_id, tag_id)} says so in the applied
 * file - and the key class mirrors the two {@code @Id} halves and nothing wider. {@code revision} here is a WRITE GUARD:
 * the number a detach names to prove it is removing the link it saw, and a guard is not a fact about WHICH link a note
 * carries. The same pair at counter 3 and at counter 0 IS the same link of the same note, which is also what the shipped
 * detach statement leans on ({@code NoteTagRepository#detachLinkOfNoteAndTag} judges the pair AND the counter in its own
 * WHERE) and what {@code aLinksCounterIsNotHalfOfWhatTheLinkIs...} in
 * {@code model/TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest} pins against a later edit.
 *
 * WHAT THIS COUNTER CANNOT DO, said before a guarded detach is read as a complete guard: it guards the REMOVAL of one
 * row and it dies with that row. An attach of the same pair writes a NEW row whose counter is the declaration's own 0,
 * so a caller holding a stale chip can detach a link that was deleted and re-attached in between and be answered
 * "written". A tag row survives that case because a restore BUMPS its counter; a link row cannot, because there is no
 * row left to bump. It is written here and in section 63 instead of being left for a later hand to find.
 *
 * WHAT THIS MAPPING CANNOT PROVE OFFLINE, and no reading of this file should be allowed to claim it: the persistence
 * unit is never built by the gate (0 {@code @SpringBootTest}, 0 {@code @DataJpaTest}), so {@code @IdClass}, the two
 * foreign keys and the CASCADE are read by the boot and by the database, which are the owner's hands. The offline
 * reading this repository can take is the name-for-name comparison of the key against the entity's own {@code @Id}
 * fields, and the column-for-column comparison against the SQL text the owner applied - both in
 * {@code model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest}.
 *
 * THE FOURTH COLUMN, AND THE ONE SENTENCE IT RETIRES (2026-11-10, `P8` STAGE E; the owner's words of docs/P8-PLAN.md
 * section 67, verbatim: "4. Align with notes/nodes", with {@code setup/sql/p8_34_activeFlagOnTagLinks.SQL} applied by his
 * own hand at the stop ledger block `p6_r848` records). {@code public.note_tag} answers FOUR columns today: {@code
 * p8_30}'s pair, {@code p8_33}'s counter and {@code p8_34}'s {@code active boolean NOT NULL DEFAULT true}. THE SENTENCE
 * THAT MOVES is in the {@code revision} field's own comment below, and it is named here rather than edited there: it ends
 * "the shipped detach statement never moves it - a DELETE carries no SET list", which was the truth of the stage it was
 * written for. The detach is now an UPDATE that SETs this flag AND raises the counter in the same statement, so a link's
 * counter survives the act that hid it. Everything else that field says stands, and so does the paragraph above named
 * "WHY BOTH FIELDS ARE {@code updatable = false}": a link row is still never edited in the sense that paragraph rules -
 * WHICH note or WHICH tag a pair names is still changed by marking one link and reviving another, never by rewriting
 * either half of the key, and both halves stay {@code updatable = false} for that reason.
 *
 * WHY A MARKED LINK AND AN ACTIVE LINK OF ONE PAIR ARE THE SAME ROW, which is the fact the whole revive half leans on and
 * is pinned by {@code aLinksFlagIsNotHalfOfWhatTheLinkIsEitherAndThePairStillIs}. {@code equals}, {@code hashCode} and
 * {@link NoteTagKey} stay the two halves. The flag is a STATE the pair is in, not a second answer to "which link": if it
 * joined the comparison, a note that detached a tag and attached it again would be two rows of a table whose primary key
 * says it cannot hold two, and the revive could not find the row it exists to bring back. This is the shape {@code
 * public.note} and {@code public.notenode} have had since `createSchema.SQL`: one row, one identifier, a flag that says
 * whether anyone can see it, and a guarded write to turn it back.
 *
 * WHAT THE FLAG CHANGES ABOUT THE CAP, because a flag that changes a count is the kind of change a later reader must not
 * have to discover. {@code setup/sql/p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL} counted a note's LINKS; {@code p8_34}
 * replaced that function's body so it counts a note's ACTIVE links, and the Java-side guard of the same cap ({@code
 * NoteTagRepository#countTagsOnNote}) gained the same filter, so a note whose links are all marked has room for five
 * again - the answer a reader of the five-per-note ruling expects, and the reason the two guards still say one sentence.
 * What neither guard does is unchanged and still carried open: the cap does not close two simultaneous writes of one note
 * (docs/P8-PLAN.md section 40's item, named in {@code p8_31}'s own header).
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

    /** THE WRITE COUNTER, the column {@code setup/sql/p8_33_revisionOnNoteTag.SQL} added to this table (the owner's hand,
     *  docs/P8-PLAN.md section 62) and mapped here as its third column. {@code nullable = false} because the applied
     *  ALTER wrote {@code NOT NULL}, and the {@code 0L} this declaration carries is the number that same column's own
     *  {@code DEFAULT 0} handed every link row the database already held: {@code public.note_tag} answered 3 rows, all
     *  at 0, in his own verification.
     *
     *  WHY {@code Long} AND NOT {@code long}, the way {@code Tag.revision} and {@code dto/RevisionRequest.revision} are
     *  spelled: a counter a read found is a number, and a counter nobody named is NOTHING rather than a zero this
     *  application invented for it - {@code RevisionGuard#required} is what refuses that nothing. The initialisation to
     *  {@code 0L} stays because an attach CREATES this row in Java before the INSERT runs, and a {@code NOT NULL}
     *  column may not be handed a null by the mapping that claims it.
     *
     *  NOT {@code updatable = false}, unlike both halves above: this is the one field of the row a write may move, and
     *  the shipped detach statement never moves it - a DELETE carries no SET list. */
    @Column(name = "revision", nullable = false)
    private Long revision = 0L;

    /** THE MARKED HALF OF A LINK ROW, the column {@code setup/sql/p8_34_activeFlagOnTagLinks.SQL} added to this table (the
     *  owner's ruling "4. Align with notes/nodes" of docs/P8-PLAN.md section 67, applied by his own hand) and mapped here
     *  as its fourth column. {@code nullable = false} because the applied ALTER wrote {@code NOT NULL}, and the {@code
     *  true} this declaration carries is the number that same column's own {@code DEFAULT true} handed every link row the
     *  database already held: his own verification after the apply answered 3 links and 0 marked links.
     *
     *  WHY {@code Boolean} AND NOT {@code boolean}, the way {@code Tag.active}, {@code Note.active} and {@code
     *  NoteNode.active} are spelled: the reads of this application ask "is it active" of a row the database may not have,
     *  and a wrapper is the spelling that keeps an absent row from answering a confident yes or no. The initialisation to
     *  {@code true} stays for the same reason {@code revision}'s {@code 0L} does: an attach builds this row in Java before
     *  the INSERT runs, and a {@code NOT NULL} column may not be handed a null by the mapping that claims it.
     *
     *  NOT {@code updatable = false}, and NOT half of {@code equals}, {@code hashCode} or {@link NoteTagKey}: this is the
     *  field a write of this row is allowed to move, and it is not half of what the row IS. The two header paragraphs
     *  above it carry both halves of that claim and the sentence of {@code revision}'s own comment this column retires. */
    @Column(name = "active", nullable = false)
    private Boolean active = true;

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

    public Long getRevision() {
        return revision;
    }

    public void setRevision(Long revision) {
        this.revision = revision;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    /** {@code equals} / {@code hashCode} over the TWO halves, UNCHANGED by the third column and deliberately so: see the
     *  header paragraph "THE THIRD COLUMN ARRIVES" for why a write guard is not half of what a link IS. */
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
