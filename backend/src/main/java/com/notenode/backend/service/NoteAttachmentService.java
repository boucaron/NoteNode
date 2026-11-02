package com.notenode.backend.service;

import jakarta.transaction.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import com.notenode.backend.repository.NoteAttachmentRepository;
import com.notenode.backend.model.NoteAttachment;
import com.notenode.backend.model.NoteAttachmentKey;
/**
 * P5.1 ASK 10 commit 2 (2026-11-02, docs/P5.1-PLAN.md section 22 ASK 10, rulings A1, A2, A3, A5, A6): THE HAND-OFF
 * BETWEEN A REQUEST AND THE FILE TABLE NOW CARRIES WHO ASKED.
 *
 * WHAT THIS CLASS USED TO BE ABLE TO DO: answer `findById(String)` for a hash anybody named, and hand back whatever
 * row it found - including a row that belonged to another account. With the identifier moved to a pair (ruling A2),
 * that method cannot exist: a hash is no longer an identifier, it is half of one. Every call site of it is re-pointed
 * here, and the two reads that replace it are named for what they answer -
 * {@link #findOwnedBySignature(String, String)} (the caller's own row, which is the only row any answer of this
 * application is written from) and {@link #findRowOfAnyAccount(String)} (the 403-versus-404 question, and nothing
 * else - see its own note and the header of {@code repository/NoteAttachmentRepository}).
 *
 * WHAT WAS DELIBERATELY LEFT UNGUARDED IN COMMIT 2 AND IS GUARDED HERE: {@link #softDelete(String, String)} and
 * {@link #restore(String, String)} used to mark the row whoever asked for, whichever account owned it. ASK 10 commit 3
 * (ruling A7, the owner's word "a") closes that: your own row - the usual 200 answer, unchanged; someone else's row -
 * refused 403 by {@code service/OwnershipGuard}, "This file belongs to another account: the soft delete was refused."
 * and "… the restore was refused."; nobody's row - the 404 and the sentence "Attachment not found" the two addresses
 * have always answered, unchanged. THE TWO OTHER HALVES COMMIT 2 NAMED AS OPEN ARE CLOSED TOO, each in its own commit:
 * {@code AttachmentManagerService#uploadAndRegisterAttachment} (the upload rule, commit 4 - ruling A8 "a row owned by the
 * caller" and A8b "a row you already marked STAYS marked") and this file's own {@code findExistingSignatures(Collection,
 * String)} (commit 5, your words "It should be I have this file"), which now carries the caller so a link a
 * note SAVE writes is a link to a file row the note's own account can see - see {@code
 * NoteAttachmentLinkService#syncNote} for what that costs a save. NOTHING on this table is unguarded after commit 5
 * except the two reads the rulings themselves say name no caller: {@code findRowOfAnyAccount} (the 403-versus-404
 * question) and {@code findFirstBySha256SignatureOrderByOwnerIdAsc} (the same question, one row).
 */
@Service
public class NoteAttachmentService {

    private final NoteAttachmentRepository repository;

    public NoteAttachmentService(NoteAttachmentRepository repository) {
        this.repository = repository;
    }


    // Create or update (needs transaction). The owner half of a NEW row is written by the upload path out of the
    // caller the credentials named - `AttachmentManagerService#uploadAndRegisterAttachment`, ASK 10 commit 4 - and the
    // column itself is `updatable = false`, so an existing row cannot be moved between accounts by any write here.
    @Transactional
    public NoteAttachment save(NoteAttachment attachment) {
        return repository.save(attachment);
    }


    /**
     * ASK 10 commit 2 (rulings A1, A3, A5): the caller's own row for one hash, marked ones included - see
     * {@code NoteAttachmentRepository#findBySha256SignatureAndOwnerId} for why a marked row is not filtered out here.
     *
     * WHY THIS CLASS DOES NOT BUILD A {@link NoteAttachmentKey}. The repository's inherited reads take a key object;
     * the declared reads take the two values a request actually carries. Keeping the pair assembly out of here is
     * what keeps "who owns this row" a fact the SQL answers, and not something a service decides after the fact.
     */
    public Optional<NoteAttachment> findOwnedBySignature(String sha256Signature, String caller) {
        return repository.findBySha256SignatureAndOwnerId(sha256Signature, caller);
    }

    /**
     * ASK 10 commit 2 (ruling A5): does ANY account hold these bytes. Asked only after {@link
     * #findOwnedBySignature(String, String)} answered nothing, and only to choose between 403 and 404. The row it
     * returns is handed to {@code service/OwnershipGuard}, which refuses it; no answer of this application is built
     * out of it.
     */
    public Optional<NoteAttachment> findRowOfAnyAccount(String sha256Signature) {
        return repository.findFirstBySha256SignatureOrderByOwnerIdAsc(sha256Signature);
    }


    /**
     * P5.10 (2026-10-29, docs/P5-PLAN.md section 6 row 3): the list is one page of it, and ASK 10 commit 2 made it one
     * page of THE CALLER'S rows (ruling A5: "the list is filtered by owner, no 403 for a list that names nothing").
     * The order, the filter and the count belong to the query in {@code
     * NoteAttachmentRepository#findAllActive}; this class hands the page through unchanged and adds no filter of its
     * own - a service method that re-filters a page it just received is a second place the same rule lives, and row 5
     * commit 3 put this filter in the statement for the reason that file writes down.
     */
    public Page<NoteAttachment> findAllActive(Pageable pageable, String caller) {
        return repository.findAllActive(pageable, caller);
    }

    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the same page, asked for ONE note. ASK 10 commit 2 added
     * the caller (ruling A3, "Reading 1": the link table decides which note shows which file and stops deciding
     * permission; the file row's own owner is the permission). Handed through unchanged for the reason {@link
     * #findAllActive(Pageable, String)} already gives.
     */
    public Page<NoteAttachment> findAllActiveForNote(UUID noteId, Pageable pageable, String caller) {
        return repository.findAllActiveForNote(noteId, caller, pageable);
    }

    
    /**
     * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): of the hashes one note's text names, WHICH ONES this
     * database has a row for. ONE read for the whole set - one `SELECT DISTINCT` over the collection - rather than one
     * lookup per link, because a note that carries ten pictures should cost this application one read, not ten. ASK 10
     * commit 2 moved it off the inherited `findAllById`, which a two-column key left no usable form of.
     *
     * NO FILTER ON `is_deleted`, and that is a decision rather than an omission: a link to a file that is marked
     * deleted is still a link to a file this database has. The pair is what a restore of that file needs in order to
     * show up in that note's list again; dropping it at mark time would lose a fact no ruling authorises losing. The
     * list reads filter deleted files (`findAllActive` and `findAllActiveForNote` both do); the pairing does not.
     *
     * THE READ NOW CARRIES ITS CALLER - ASK 10 COMMIT 5, your words of 2026-11-02 "It should be I have this file" -
     * which is the half this row used to leave open, said rather than buried: ~~NO CALLER IN THIS READ EITHER, it
     * answers "some account has this file", which is what it has answered since row 7~~. It answers "does THIS account
     * hold a row for these bytes" now, and the commit that could carry it was the one that carries the caller into the
     * link write - a change to what a note SAVE writes is a write rule and does not ride a read rule (D18, ruling A12
     * "cut ok", and your "Yes, ok you are right" on that sequencing). WHAT CHANGES IN A NOTE SAVE: a link naming a hash
     * the CALLER has no row for - another account's file, or nobody's - is skipped and logged exactly like a hash this
     * database has never heard of, and the save still goes through (row 7's ruling stands: the text is the user's). The
     * interim this closes is named in the same files: while it stood, a saved note could pair itself with a hash whose
     * only row belonged to another account, and such a link showed nothing in the owner-filtered list and downloaded 403.
     * Measured before and after, not assumed: `C:/msys64/tmp/p6_r211_attach_backfill_dryrun_out.txt` reads 0 links whose
     * note's owner differs from the owner the attribution rule picks (7 links over 3 notes, all `notenodedemo`'s), so no
     * row of this database moves into that case.
     *
     * THE EMPTY-CASE GUARD is not cosmetics. A `SELECT ... IN :signatures` over an empty collection is the kind of
     * statement a driver is entitled to refuse, and a note with no attachment link in its text is the ordinary case in
     * this application, so the ordinary case is answered here without ever reaching a query. (It survived the move off
     * `findAllById` for exactly the reason it was written.)
     */
    public Set<String> findExistingSignatures(Collection<String> sha256Signatures, String caller) {
        if (sha256Signatures == null || sha256Signatures.isEmpty()) {
            return Set.of();
        }

        Set<String> found = new LinkedHashSet<>();
        for (String signature : repository.findStoredSignatures(sha256Signatures, caller)) {
            found.add(signature);
        }

        return found;
    }

    /**
     * P5.1 ASK 10 COMMIT 3 (2026-11-02, ruling A7, the owner's word "a"): MARK YOUR OWN FILE, AND NOBODY ELSE'S.
     *
     * THREE ANSWERS AND ONE ORDER, the same order every guarded write of this application keeps - ownership first, so a
     * caller who does not own a file is refused 403 and is not told whether it is marked, hidden or standing:
     *  1. the caller owns a row: mark it, answer true, and the address answers its unchanged 200 "Attachment soft
     *     deleted". A row the caller already marked answers true too - re-marking the same row is the same fact written
     *     twice, not a refusal, and nothing about the row changes. That half is not a new ruling: it is what
     *     {@code softDelete} has always answered, named here because the next commit (ruling A8b, "a row you own that
     *     you already marked deleted STAYS marked") stands on it.
     *  2. the caller owns no row and SOME account holds those bytes: {@link OwnershipGuard#requiredAttachment} refuses -
     *     403, the action named, the stored owner not named. Nothing is written, and no {@code is_deleted} of anybody's
     *     row moves.
     *  3. the caller owns no row and NO account holds them: false, which the address answers as its 404 with its own
     *     words "Attachment not found" (ruling A7: "nobody's -> 404 with today's sentence unchanged").
     *
     * WHY THE GUARD LIVES HERE AND NOT IN THE CONTROLLER, although the download address guards itself: this method runs
     * inside a transaction and the row it judges is the row it is about to write. A controller that read the row, asked
     * the guard and then called a mark method would load the same row twice - once outside the transaction to decide and
     * once inside it to write - and a row loaded twice can change between the two. The download has no such problem: it
     * writes nothing.
     *
     * THE COMMIT-2 INTERIM THIS METHOD CLOSES, said rather than buried: until this commit this method marked the row of
     * whichever account owned it, which is the answer ruling A7 refuses.
     *
     * @param sha256Signature the hash the caller named
     * @param callerLogin     the login {@link CallerLogin} read out of the credentials; null matches no row, and a
     *                        nameless caller is answered the absence rather than somebody else's file
     * @return true when a row the CALLER owns was marked
     * @throws com.notenode.backend.exception.ForeignRowException when the bytes are held and the row is not the
     *         caller's (403)
     */
    @Transactional
    public boolean softDelete(String sha256Signature, String callerLogin) {
        return mark(sha256Signature, callerLogin, true, "soft delete");
    }

    /**
     * ASK 10 COMMIT 3, the twin of {@link #softDelete(String, String)} (ruling A7 again, the same three answers and the
     * same order): bringing back your own file answers its unchanged 200 "Attachment restored"; somebody else's row is
     * refused 403 with "This file belongs to another account: the restore was refused."; nobody's row answers the
     * unchanged 404 "Attachment not found". A row the caller owns that was never marked answers true exactly as it did
     * before - restoring an unmarked row is the same fact written twice - and the verb stays PATCH, which is P5.6's
     * ruling (one action, one spelling) and is not this commit's to revisit.
     */
    @Transactional
    public boolean restore(String sha256Signature, String callerLogin) {
        return mark(sha256Signature, callerLogin, false, "restore");
    }

    /**
     * THE ONE MARK, spelled once for both directions - the same reason {@code OwnershipGuard} and {@code RevisionGuard}
     * spell their refusals once: two methods that each carry their own copy of "load, judge, mark, save" drift, and the
     * judgement here is the one this phase is about.
     *
     * WHY THE {@code save} TRAVELS EVEN THOUGH ONLY ONE COLUMN MOVES: this is a detached-entity service - the repository
     * it is handed is not inside a persistence context this class owns - and {@code @Transactional} here joins the
     * caller's transaction, so the mutation is written back rather than relied on from a dirty-check.
     */
    private boolean mark(String sha256Signature, String callerLogin, boolean deleted, String action) {
        NoteAttachment row = repository.findBySha256SignatureAndOwnerId(sha256Signature, callerLogin).orElse(null);

        if (row == null) {
            // Not the caller's. Is it ANYBODY'S? That question is answered by a refusal that hands nothing back out of
            // the row it loaded, and it is asked only on the empty answer - a case the caller owns is never answered by
            // asking who else has it.
            repository.findFirstBySha256SignatureOrderByOwnerIdAsc(sha256Signature)
                    .ifPresent(rowOfSomebodyElses -> OwnershipGuard.requiredAttachment(rowOfSomebodyElses, callerLogin,
                            action));
            return false;
        }

        row.setIsDeleted(deleted);
        repository.save(row);
        return true;
    }

    // Hard delete - are you sure ? Still uncalled: the ruling of 2026-10-25 ("nothing is physically removed") and
    // your word on row 7 of 2026-10-30 ("So no purge") leave no path in this application that removes a file row, and
    // row 7 added no purge and no scheduled job.
    //
    // ASK 10 commit 2 re-pointed its ARGUMENT and nothing else: with the key a pair, a hard delete has to name the
    // pair - which is the honest shape of the thing it would do, and one more reason this stays uncalled. It is kept
    // rather than removed because deleting an un-called method is a decision about the purge question, and the purge
    // question is the owner's to rule, not this commit's to close by subtraction.
    @Transactional
    public void deleteById(NoteAttachmentKey key) {
        repository.deleteById(key);
    }

}
