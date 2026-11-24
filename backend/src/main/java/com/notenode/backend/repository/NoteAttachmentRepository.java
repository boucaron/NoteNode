package com.notenode.backend.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.model.NoteAttachmentKey;

/**
 * P5.1 ASK 10 commit 2 (2026-11-02, docs/P5.1-PLAN.md section 22 ASK 10 rulings A1, A2, A5, A6, the owner's words
 * "Yes follow recommendation" / "Option 2" / "Reading 1" / "a"): THE READS OF THE FILE TABLE NOW CARRY THEIR CALLER.
 *
 * WHAT MOVED, in one sentence: the repository used to be {@code JpaRepository<NoteAttachment, String>} - a row named
 * by its hash alone - and every read of it answered every account's rows. The identifier is a pair now
 * ({@link NoteAttachmentKey}, from ruling A2), so the inherited reads of {@code JpaRepository} cannot be asked with a
 * hash any more, and the declared reads gained the predicate every note and folder read of this application has
 * carried since row 5 commit 3: {@code AND <alias>.owner_id = :caller}.
 *
 * WHY THE INHERITED READS ARE NOT A DEBATE HERE. {@code findById(String)}, {@code findAllById(Collection<String>)} and
 * {@code deleteById(String)} were the shape of a one-column key. With a two-column key they take a
 * {@link NoteAttachmentKey}, which no caller of this class can build out of a request: a request names a hash and the
 * credentials name the account, and the two are combined by the reads declared below, not by a service assembling a
 * key object. That is why this file declares four reads where it used to declare two - and why the two inherited
 * reads this class still uses are gone from it.
 *
 * THE ONE READ HERE THAT NAMES NO CALLER, and why it is not the hole it looks like:
 * {@link #findRowOfAnyAccount}. It answers one question and nothing else - "does ANY account hold these bytes?" - and
 * it is used only to decide which refusal a caller gets when the caller's own read came back empty: 403 when the
 * answer is yes (ruling A5: "the download answers 403 when the file exists and is not yours, 404 when it is not
 * there"), 404 when it is no. It is the same cross-account existence oracle the note paths already answer (403
 * foreign, 404 absent, measured in {@code C:/msys64/tmp/p6_r203_out.txt} and named as ask B2 of docs/P5.1-PLAN.md
 * section 23), it hands over no column of the foreign row - the caller of it refuses before anything is read out of
 * it - and ruling A5 was accepted with that consequence named out loud. No list, no page and no body of this
 * application is answered from it.
 *
 * THE SAME WARNING EVERY DECLARED STATEMENT IN THIS BACKEND CARRIES, repeated here because this commit is the one
 * that changes what the boot checks: a declared query is PARSED WHEN THE APPLICATION BOOTS, not when a test runs, and
 * nothing in {@code ./mvnw -o test} opens a persistence unit. So the statements below are green in this suite and only
 * prove their text; what proves they MATCH is (i) the boot of a backend restarted against a table that has the
 * {@code owner_id} column - which needs {@code setup/sql/p5_29_attachmentOwner.SQL} applied by the owner's hand - and
 * (ii) the live two-account reading that follows it. A JPQL that names {@code a.owner} instead of {@code a.ownerId} is
 * green here and stops the boot there, which is the failure mode
 * {@code repository/OwnerPredicateRuleTest}'s attribute-checking row exists to catch.
 */
public interface NoteAttachmentRepository extends JpaRepository<NoteAttachment, NoteAttachmentKey> {

    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the attachment list is paged, and paging forces an order to
     * be written down. The read that used to sit here - the same filter, no page - named no order at all, so the
     * database was free to answer the rows in whatever sequence its scan produced. Asking for "rows 50 to 99" of a
     * list that has no agreed sequence is how a row ends up on two pages or on neither, so this read states its
     * sequence: the signature that is also the row's identifier, ascending. It is a total order over a primary key, it
     * costs no new index, and it is the same tie-break every other paged read of this application now carries.
     *
     * THE COUNT QUERY, spelled out as it is on every other paged read here: the filter, asked for one number, so the
     * total that travels beside a page is a sentence in this file and not a rewrite of the page above it. It is written
     * as a query and not as a derived `countBy...` method for one reason - the filter is the SAME two words in both
     * statements, and a reader can compare them side by side.
     *
     * P5.1 ASK 10 commit 2 (2026-11-02, ruling A5, the owner's word "a" of the pair "the list is filtered by owner (no
     * 403 for a list that names nothing)"): THE LIST IS NOW THE CALLER'S OWN. Before this commit a request for
     * `GET /attachments/list` answered every account's active file rows - measured live as 200 with all 10 rows of
     * this database, read as `notenodeallowed` in `C:/msys64/tmp/p6_r209_out.txt`. The filter is the predicate, in
     * both halves, exactly as the note list and the folder tree carry theirs; no refusal is raised for a list, which
     * is what ruling A5 chose over 403-on-the-list and what keeps a pager that asks for a page it has no rows on an
     * ordinary empty page.
     *
     * THE ORDER KEY GREW ITS SECOND HALF, and that is said rather than slipped past: the identifier this order names
     * is now a pair, so the order names the pair. It changes no row this read can answer - the filter already pins one
     * owner, and a signature appears at most once per owner - and it is the order the primary key itself is in. ASK 9
     * (the fifteen marked-row rulings, `NULLS LAST` among them) is still open and no `NULLS` clause is added here.
     */
    @Query(value = "SELECT a FROM NoteAttachment a WHERE a.isDeleted = FALSE AND a.ownerId = :caller "
            + "ORDER BY a.sha256Signature ASC, a.ownerId ASC",
            countQuery = "SELECT count(a) FROM NoteAttachment a WHERE a.isDeleted = FALSE AND a.ownerId = :caller")
    Page<NoteAttachment> findAllActive(Pageable pageable, @Param("caller") String caller);

    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7, your answer 4): the SAME LIST, asked for ONE NOTE - the
     * `noteId` filter `GET /attachments/list` grew, and the reason no new address arrived. Your words: "No change, i
     * would say we will had a filter for the attachments used in the given note, and the user can search all his
     * attachments too."
     *
     * WHY THIS ONE IS A NATIVE STATEMENT AND ITS NEIGHBOUR IS NOT. The pair table joins two entity types that have no
     * mapped association between them - `NoteAttachment` is keyed by a file hash, `NoteAttachmentLink` by a note
     * identifier and that same hash - and a JPQL join across an unmapped pair is a thing this file refuses to be unsure
     * about. A `WHERE ... IN (SELECT ... FROM NoteAttachmentLink ...)` over a subquery needs no association and means
     * exactly one thing: the file rows whose signature is paired with this note. And a native statement can be READ
     * AGAINST THE LIVE DATABASE as plain SQL, which a JPQL statement cannot: this text was run through
     * `C:/msys64/tmp/p24_psql.sh` on 2026-10-30 (read-only, a WITH clause standing in for the table that
     * `p5_18_attachmentLinksOnNotes.SQL` creates, so the read wrote nothing) and answered the rows the pairing says it
     * should answer. JPQL would have had to wait for a boot to be believed.
     *
     * WHY `CAST(:noteId AS uuid)`. In a native statement the parameter's type is whatever the driver sends, and this
     * application's role has read the note identifier as a `uuid` column through JPQL until now - never through raw
     * SQL. Casting the PARAMETER and not the column makes the comparison `uuid = uuid` whatever the driver decides to
     * send, and it leaves the index on `note_attachment.note_id` (the primary key's leading column) usable, because
     * nothing was cast on the column side.
     *
     * THE ORDER AND THE COUNT, both spelled the way {@link #findAllActive} spells them and for the same reasons: a
     * paged read has to name a total order, the signature is that order, and the total is a sentence of its own over
     * the same filter rather than a rewrite of the page. A reader comparing the two statements should find the note
     * filter as the ONLY difference between them.
     *
     * WHAT A MARKED NOTE STILL GETS (your answer 3 (a): "the link is still available because it can be reused in other
     * notes"): there is NO note-active filter here, deliberately. A marked note keeps its link rows, it opens read-only
     * in the browser, and its pictures have to keep rendering - a filter on `n.active` would answer an empty list for
     * exactly the note whose attachments a restore is about to need. The file's own `is_deleted` filter stays, because
     * that is what the unfiltered list filters on too.
     *
     * P5.1 ASK 10 commit 2, THE CALLER HALF (ruling A3, the owner's word "Reading 1": the permission test is
     * ownership of the FILE ROW, and the link table "keeps deciding which note shows which file and stops deciding
     * permission"). The link subquery is untouched - it is still the thing that decides which of the caller's file rows
     * THIS note shows - and the new predicate judges the file side, so a `noteId` naming another account's note can no
     * longer answer that note's files. Measured before this file existed: `?noteId=` naming `notenodedemo`'s
     * `1f5c5d2c-…` answered 200 with five of its rows, and `473a0270-…` with one, as `notenodeallowed`
     * (`C:/msys64/tmp/p6_r209_out.txt`). The refusal for such a `noteId` is written at the controller - 404, ruling
     * A6 - and this statement is what makes a foreign `noteId` that gets past it answer nothing.
     *
     * WHY THE PREDICATE IS ON THE FILE ROW AND NOT ON A NOTE JOIN: ruling A3. A file the caller owns, linked by no
     * note, is still the caller's file, and a file another account owns is not the caller's however many of the
     * caller's notes name it.
     *
     * THE LINK FLAG IS FILTERED NOW, IN BOTH HALVES (24 Nov 2026, the owner's word "Fix it" on the ASK that read
     * `docs/DB-SECURITY-PLAN.md` section 4 item 4). Each half of this statement now ends its link subquery with
     * `AND l.active = TRUE` beside `WHERE l.note_id = CAST(:noteId AS uuid))` -- in the page and in its count.
     * WHAT THAT MEANS IN PLAIN WORDS: `NoteAttachmentLinkService.syncNote` marks every link of the note off
     * (`linkRepository.deactivateAllForNote`, called at `:217`) and revives only the pairs the note's own markdown
     * still names, so a row left marked off means THIS NOTE NO LONGER NAMES THAT FILE. Until this line the flag
     * decided nothing about what a note displayed, which is the exact sentence item 4 was written to name. 0 file
     * row is deleted by it and 0 grant is involved: `notenode_app` holds DELETE on 0 table on either database.
     *
     * WHAT IS NOT FILTERED, AND WHY THAT IS NOT AN OVERSIGHT. The paragraph above this one, naming the NOTE's own
     * flag, stands word for word: a delete-marked note still keeps its attachments listed, because a restore is
     * about to need them. `NoteAttachmentLinkRepository.findByNoteId` stays deliberately unfiltered for the reason
     * its own comment gives: it is how the sync learns which pairs the key `(note_id, sha256_signature)` has already
     * taken, and a filtered copy of it would re-insert a marked pair instead of reviving it.
     */
    @Query(value = "SELECT a.* FROM public.notenode_attachments a "
            + "WHERE a.is_deleted = FALSE "
            + "AND a.owner_id = :caller "
            + "AND a.sha256_signature IN (SELECT l.sha256_signature FROM public.note_attachment l "
            + "WHERE l.note_id = CAST(:noteId AS uuid) AND l.active = TRUE) "
            + "ORDER BY a.sha256_signature ASC, a.owner_id ASC",
            countQuery = "SELECT count(*) FROM public.notenode_attachments a "
            + "WHERE a.is_deleted = FALSE "
            + "AND a.owner_id = :caller "
            + "AND a.sha256_signature IN (SELECT l.sha256_signature FROM public.note_attachment l "
            + "WHERE l.note_id = CAST(:noteId AS uuid) AND l.active = TRUE)",
            nativeQuery = true)
    Page<NoteAttachment> findAllActiveForNote(@Param("noteId") UUID noteId, @Param("caller") String caller,
            Pageable pageable);

    /**
     * P5.1 ASK 10 commit 2 (rulings A1, A3, A5): THE CALLER'S OWN ROW FOR ONE HASH, marked ones included.
     *
     * THE ONLY SHAPE A REQUEST CAN ASK FOR. A request names a hash in the path and the credentials name an account, so
     * a lookup is a hash plus a caller - which is one half of the key plus the other half read off the credentials,
     * not a key object a service assembles. A derived query is the honest spelling of that: two arguments, no
     * statement to write, and the pair is unique by the primary key `p5_29` puts on the table, so one row or none.
     *
     * WHY A MARKED ROW IS NOT FILTERED OUT HERE, although the list filters it: the two answers this read feeds are
     * different questions. "You own this file and you marked it" is a 404 about a file that exists and is yours
     * (ruling A5, "404 kept for a marked one"), while "nobody you own this" is a 403 or a 404 depending on whether the
     * bytes are held at all. A filter here would collapse the first into the second and a refusal could not tell them
     * apart. The active check belongs at the site that answers it.
     */
    Optional<NoteAttachment> findBySha256SignatureAndOwnerId(String sha256Signature, String ownerId);

    /**
     * P5.1 ASK 10 commit 2 (ruling A5): "DO ANY ACCOUNTS HOLD THESE BYTES", and it is asked only after the caller's
     * own read came back empty. It exists to choose between 403 and 404 and for nothing else - see this file's header.
     *
     * WHY IT ORDERs AND LIMITS TO ONE. The key is (signature, owner), so one signature can now match several rows -
     * one per account holding those bytes. Reading them all would be a list of other people's rows in a service
     * method's hands, and this read is not allowed to hand anybody anything. `OrderByOwnerIdAsc` makes the one row it
     * picks the same row every time (the owner is the only remaining difference between the candidates), and
     * `findFirst` keeps it a single row. Whatever it returns is judged by `service/OwnershipGuard` and refused; the
     * row is never described, converted or written out.
     */
    Optional<NoteAttachment> findFirstBySha256SignatureOrderByOwnerIdAsc(String sha256Signature);

    /**
     * P5.1 ASK 10 commit 2 (2026-11-02): WHICH OF THE HASHES ONE NOTE'S TEXT NAMES the database holds a row for, one
     * read for the whole set. It REPLACES the inherited `findAllById(Collection<String>)` {@code
     * NoteAttachmentService#findExistingSignatures} used to ask: with a two-column key there is no collection of
     * identifiers to hand it, and loading whole rows to learn which hashes exist loads every column of rows whose
     * only job here is to say "there".
     *
     * WHAT THIS READ FILTERS, and the one sentence in this file that used to say it did not. **IT USED TO CARRY NO
     * CALLER (kept struck through and marked rather than retyped, G40): ~~NO CALLER, NO `owner_id` - it keeps the answer
     * the read has given since row 7, "some account has this file"~~. ASK 10 COMMIT 5 closes that, on your ruling of
     * 2026-11-02 - "It should be I have this file" - and on the sequencing you accepted with it (a change to what a note
     * SAVE WRITES is a write rule, so it does not ride the read rule: D18 and ruling A12, "cut ok"). THE READ NOW NAMES
     * ITS CALLER like every other filtered read of this application, and the question it answers changed with the clause:
     * not "does ANY account hold these bytes" but "does THIS account hold a row for these bytes". The consequence for a
     * note SAVE is written in `service/NoteAttachmentLinkService#syncNote`: a link naming a hash the caller has no row
     * for is skipped and logged exactly like a hash the database has never heard of, and the save goes through (row 7's
     * ruling stands). WHAT THAT COSTS, measured and not guessed: `C:/msys64/tmp/p6_r211_attach_backfill_dryrun_out.txt`
     * reads 0 links whose note's owner differs from the owner the attribution rule picks - 7 links over 3 notes, all
     * `notenodedemo`'s - so no row of this database moves into that case, and the after-reading should read the same.
     * THE NAMED LOSS BESIDE IT, said again because it is this ruling's price and not an oversight: `p5_29` drops
     * `fk_note_attachment_signature` (ruling A10, "not super clean but go for a" - a single-column foreign key cannot
     * reference a two-column primary key), so a hand-written INSERT into `note_attachment` naming a hash nobody holds is
     * no longer stopped by the database. The application never performs that write, and this read is the rule that says
     * so.
     *
     * WHY `DISTINCT`. Several accounts can hold the same hash - which is ruling A2's shape - and the answer this read
     * feeds is a SET of hashes. With the caller in the WHERE the duplicates this guards against are the rows of one
     * account, and the answer stays a set of hashes rather than a list that repeats them.
     */
    @Query("SELECT DISTINCT a.sha256Signature FROM NoteAttachment a WHERE a.sha256Signature IN :signatures"
            + " AND a.ownerId = :caller")
    List<String> findStoredSignatures(@Param("signatures") Collection<String> signatures,
            @Param("caller") String caller);
}
