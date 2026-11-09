package com.notenode.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

/**
 * P8 line 899 stage 1 (2026-11-09, docs/P8-PLAN.md section 40's rulings and section 44's landing order): the row of
 * {@code public.tag} that {@code setup/sql/p8_30_tagsAndTheirLinks.SQL} created and the owner applied by his own hand.
 * ONE TAG, owned by ONE ACCOUNT, wearing BOTH of its colour faces.
 *
 * WHAT THE TABLE SAYS, read out of the file that made it and not invented here. {@code owner_id varchar(255)} - the
 * login string and not a uuid, the same type {@code p5_23_ownerIsTheLogin.SQL} line 100 gave to {@code note} and
 * {@code notenode} and {@code p5_29_attachmentOwner.SQL} line 120 gave to the file rows. {@code name varchar(64)} with
 * {@code UNIQUE (owner_id, name)} and the CHECKs {@code name = upper(name)}, {@code name = trim(name)} and a name that
 * is not only spaces. {@code color_day} / {@code color_night}, each {@code varchar(7)} and each either NULL or
 * {@code #} plus six hex digits, with a CHECK that they are BOTH present or BOTH absent. {@code active} NOT NULL, the
 * soft delete. {@code create_date} NOT NULL with the database's own default.
 *
 * WHY THE NAME IS 64 AND NOT 255, because a reader will ask: it is the column's own width, chosen in section 40 on the
 * owner's reading that a tag stays a word or two, beside this app's 255-character titles ({@code createSchema.SQL}
 * line 327). The application measures its names against 64 before a statement is built ({@code service/TagService}), so
 * the column is never the first thing to complain.
 *
 * WHY {@code owner_id} IS NOT NULL HERE WHEN IT WAS ADDED NULLABLE TO {@code note}: it is NOT NULL in the table
 * ({@code p8_30} line 93 plus {@code ck_tag_has_owner}) because {@code p5_24} already ruled an owner-bearing column
 * NOT NULL in the tables it applies to, and a tag with no owner is not a tag - the unique-per-account name is the
 * whole ruling and it cannot be judged about a row that names no account. {@code p5_23} added {@code note.owner_id}
 * nullable only because 18 stored rows had to be backfilled first; a tag table starts with 0 rows and needs no such
 * step. This mapping declares {@code nullable = false} to match the table, which is the fact {@code ddl-auto:
 * validate} reads.
 *
 * WHY THE TWO COLOUR FACES TRAVEL TOGETHER, and why no half pair can be written: the owner's ruling of 2026-11-09,
 * quoted in section 40 - "problem with colors, it should be working in day mode and in dark mode too" and "Yes we will
 * have to store in the tag both colors directly i think ?". Storing two colours is what makes a chip readable on the
 * night surface ({@code #1d1d1d}, this app's own dark colour at {@code src/App.vue} lines 129 and 133) and it opened
 * one failure mode, a row carrying one face and not the other, which the table refuses by CHECK and this application
 * refuses before a statement is built. WHICH PAIRS ARE ALLOWED is not held here: section 40 names the eight pairs as
 * values to be chosen on the owner's eye against the real panels and pinned in a test, and that is stage 2 of
 * section 44's list. Nothing in this file picks a colour.
 *
 * WHY {@code active} AND NOT A DELETE: house rule, soft delete only, never purge. The table's own comment on the
 * column says what false means - the tag hides from the picker and from filtering while the rows it labelled stay
 * readable - and that is also why a name is never handed to a second tag: {@code UNIQUE (owner_id, name)} still holds
 * the marked row's name, so the answer section 43 spells is to bring that row back to {@code active = true} with its
 * colour faces, which {@code TagService} does and never rewrites here.
 *
 * WHY {@code create_date} IS MAPPED THE WAY {@code Note}'s IS: {@code insertable = false} keeps the column out of the
 * INSERT so the table's own {@code DEFAULT CURRENT_TIMESTAMP} fires, {@code updatable = false} is the fact it already
 * is (no write of this application moves a tag's creation date - a rename, a recolour and a mark all leave it), and
 * {@code @Generated(event = INSERT)} reads the stored value back, so the answer names the moment the DATABASE recorded.
 * The precedent and the ruling behind that shape are {@code model/Note.java}'s own block and docs/P5-PLAN.md section 2
 * item 28 ("the backend owns the time"); what is pinned beside it is
 * {@code model/CreateDateComesFromTheDatabaseTest}. It is {@code LocalDateTime} because the live column is
 * {@code timestamp without time zone}, the same spelling {@code note.create_date} has, and not because a date is
 * zone-less - a mismatch here is a boot failure and not a test failure.
 *
 * WHY THE IDENTIFIER IS GENERATED IN JAVA WHEN THE TABLE HAS A DEFAULT: {@code @GeneratedValue} over a UUID field is
 * what {@code Note.id} and {@code NoteNode.id} do today on the live stack, and it is what lets a caller of
 * {@code save()} hold the row's identifier without a second read. The column's own {@code DEFAULT
 * gen_random_uuid()} stays for the half this application does not do - a hand-written INSERT in SQL - and
 * {@code ddl-auto: validate} reads neither the default nor the generator, so this is a shape choice and not a
 * validation claim.
 *
 * WHAT EQUALS COVERS AND WHY. Every mapped field: the identifier and the three NOT NULL columns are compared with bare
 * calls because the table answers NOT NULL for all three, and the four columns that may be empty ({@code color_day},
 * {@code color_night}, {@code active}, {@code create_date}) are compared with {@code Objects.equals}, the same split
 * {@code model/Note} carries and {@code model/EntityEqualsToleratesTheNullableColumnsTest} pins for that class. Two
 * consequences are named rather than left to be found: a RENAME makes the loaded copy unequal to the row it came from,
 * which is the fact a rename is; and an unsaved row (identifier NULL) walks into the bare {@code id.equals} call,
 * which is the same trap the committed note ruling names and does not clear. {@code owner_id} IS in equals here and is
 * NOT in {@code Note}'s, and the difference is deliberate: for a note, ownership decides who may write a row and is not
 * part of what the row says; for a tag the owner IS half of what the tag is, because the same word under two accounts
 * is two rows by ruling.
 *
 * WHAT THIS MAPPING CANNOT PROVE OFFLINE, said rather than discovered at a boot. Nothing in {@code ./mvnw -o test}
 * opens a persistence unit - 0 {@code @SpringBootTest} and 0 {@code @DataJpaTest} in {@code backend/src/test} - so
 * whether Hibernate accepts this mapping against the applied tables is read at the boot, which is the owner's restart.
 * The offline substitute this repository has for that gap is a name-for-name and type-for-type comparison against the
 * SQL text that made the tables, and that is
 * {@code model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest}.
 */
@Entity
@Table(name = "tag")
public class Tag {

    @Id
    @GeneratedValue
    private UUID id;

    @Column(name = "owner_id", length = 255, nullable = false)
    private String ownerId;

    @Column(name = "name", length = 64, nullable = false)
    private String name;

    @Column(name = "color_day", length = 7)
    private String colorDay;

    @Column(name = "color_night", length = 7)
    private String colorNight;

    @Column(name = "active", nullable = false)
    private Boolean active = true;

    @Column(name = "create_date", insertable = false, updatable = false)
    @Generated(event = EventType.INSERT)
    private LocalDateTime createDate;

    /**
     * P8 line 899 (2026-11-10, the owner's word on this hand's proposal, verbatim "Restore yes, using the revision
     * scheme too, uniform technique"): THE ROW'S OWN WRITE COUNTER, the third one in this schema.
     *
     * It arrived by SQL before it arrived here, in that order and for the reason {@code service/TagService}'s header
     * names: {@code setup/sql/p8_32_revisionOnTags.SQL} put {@code bigint NOT NULL DEFAULT 0} on {@code public.tag} and
     * the owner ran it by his own hand, and {@code ddl-auto: validate} reads a mapped field against a real column at
     * the boot. Mapping it first would have made every {@code @SpringBootTest} of this suite fail to start.
     *
     * WHY {@code = 0L} IN THE FIELD DECLARATION, which is the same choice {@code model/Note} and
     * {@code model/NoteNode} make and for the same reason: the column is NOT NULL with a database default of 0, so a
     * row this application builds in Java and hands to the INSERT needs the same starting number the table hands a row
     * it fills on its own. Every tag row this database already held came in at 0 when the column was added, which is
     * what makes the first guarded write of an old tag an ordinary write and not a refusal.
     *
     * WHAT IT IS FOR is the guard, not the value: {@code service/RevisionGuard} compares the number a write names
     * against the number the row carries, {@code TagRepository}'s four guarded statements carry the expected number
     * into their own WHERE so Postgres refuses the write that raced, and {@code TagService} refuses with the same two
     * sentences every note and folder write refuses with. What it does NOT do is versioning - the history tables keep
     * their own {@code version_id} link, and this counter is not that.
     */
    @Column(name = "revision", nullable = false)
    private Long revision = 0L;

    public Tag() {
        // default constructor required by JPA
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }

    public String getName() {
        return name;
    }

    /** The tag's word. THE NORMALISATION IS NOT DONE HERE - see {@code service/TagService#requireName}, which uppercases
     *  and trims on the way in and is the only writer this application has of this field. A mapping that quietly
     *  normalised would hide the rule from the one place a reader can go to read it. */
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

    /** Not a write path. The column is {@code insertable = false} and {@code updatable = false}; the setter exists
     *  because the framework fills a mapped field through it after the INSERT. Nothing of this application moves a
     *  creation date, which {@code model/CreateDateComesFromTheDatabaseTest} pins for {@code Note} and
     *  {@code NoteNode} and this file's test names as un-pinned for {@code Tag}. */
    public void setCreateDate(LocalDateTime createDate) {
        this.createDate = createDate;
    }

    public Long getRevision() {
        return revision;
    }

    /** Not a write path of its own, and it is important that it is not. No caller of this application sets a tag's
     *  counter directly: {@code TagService} reads the stored value to compare against, and the guarded statements of
     *  {@code TagRepository} write the new one ({@code :expected + 1}, added in Java so a test can read the number that
     *  will be written). The setter exists because a mapped field is filled through it when a row is read back. */
    public void setRevision(Long revision) {
        this.revision = revision;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || getClass() != o.getClass()) {
            return false;
        }

        Tag tag = (Tag) o;

        return id.equals(tag.id)
                && ownerId.equals(tag.ownerId)
                && name.equals(tag.name)
                && Objects.equals(colorDay, tag.colorDay)
                && Objects.equals(colorNight, tag.colorNight)
                && Objects.equals(active, tag.active)
                && Objects.equals(createDate, tag.createDate)
                && Objects.equals(revision, tag.revision);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, ownerId, name, colorDay, colorNight, active, createDate, revision);
    }
}
