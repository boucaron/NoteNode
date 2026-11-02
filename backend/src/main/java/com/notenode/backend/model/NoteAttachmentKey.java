package com.notenode.backend.model;

import java.io.Serializable;
import java.util.Objects;

/**
 * P5.1 ASK 10 commit 2 (2026-11-02, docs/P5.1-PLAN.md section 22 ASK 10 ruling A2, the owner's word "Option 2", and
 * {@code setup/sql/p5_29_attachmentOwner.SQL}): the PRIMARY KEY CLASS of {@link NoteAttachment}, which is the pair
 * (the bytes, the account that holds them) and nothing else.
 *
 * WHY IT EXISTS AT ALL. A stored file used to be identified by its SHA-256 alone, which made one set of bytes ONE row
 * shared by every account - and a shared row has no owner to ask, which is the whole reason the list and the download
 * could answer another account's files. Ruling A2 chose one row per owner per file, with the bytes still stored once
 * in MinIO, so the identifier of a row became two columns. {@code @IdClass} is how a two-column identifier is mapped;
 * the precedent in this backend is {@link NoteAttachmentLinkKey}, written for the (note, file) pair, and this class
 * follows it field for field.
 *
 * WHY THE FIELDS MIRROR THE ENTITY'S TWO @Id FIELDS NAME FOR NAME, and not the column names: {@code sha256Signature}
 * and {@code ownerId}, not {@code sha256_signature} and {@code owner_id}. A key class whose field names do not line up
 * with the entity's fails when the persistence unit is built - at boot, not in a test, because nothing in
 * {@code ./mvnw -o test} opens a persistence unit (no {@code @DataJpaTest} and no {@code @SpringBootTest} exists in
 * this suite). That is the same failure mode {@code repository/NoteAttachmentLinkRepository}'s header warns about.
 *
 * WHAT THE PAIR MEANS FOR EQUALS AND HASHCODE. Hibernate looks up an entity by its key, and a key that is equal to
 * another key is the same row. The two halves are the row: one signature with two owners is two rows, and the
 * database itself now refuses a third way of being the same pair ({@code notenode_attachments_pkey
 * (sha256_signature, owner_id)}, measured into {@code C:/msys64/tmp/p6_r210_attach_schema_before_out.txt} before
 * {@code p5_29} was written).
 *
 * WHY THE SIGNATURE IS NOT ENOUGH ON ITS OWN ANY MORE, said because it is the part a reader may assume: two accounts
 * can now hold the same 64 hex characters, and the only thing that tells their rows apart is the owner - which is
 * exactly the point of the ruling and the reason every read of this table gained a caller.
 */
public class NoteAttachmentKey implements Serializable {

    private static final long serialVersionUID = 1L;

    private String sha256Signature;
    private String ownerId;

    public NoteAttachmentKey() {
        // required, no-argument, by JPA
    }

    public NoteAttachmentKey(String sha256Signature, String ownerId) {
        this.sha256Signature = sha256Signature;
        this.ownerId = ownerId;
    }

    public String getSha256Signature() {
        return sha256Signature;
    }

    public void setSha256Signature(String sha256Signature) {
        this.sha256Signature = sha256Signature;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || getClass() != o.getClass()) {
            return false;
        }

        NoteAttachmentKey that = (NoteAttachmentKey) o;

        return Objects.equals(sha256Signature, that.sha256Signature) && Objects.equals(ownerId, that.ownerId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(sha256Signature, ownerId);
    }
}
