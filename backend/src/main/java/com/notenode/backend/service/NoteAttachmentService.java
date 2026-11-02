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
 * WHAT IS DELIBERATELY STILL UNGUARDED IN THIS COMMIT, named rather than discovered later: {@link #softDelete(String)}
 * and {@link #restore(String)} still mark the row whoever asked for, whichever account owns it, and
 * {@code AttachmentManagerService#uploadAndRegisterAttachment} still reuses a row another account owns. Those are the
 * write rule (commit 3) and the upload rule (commit 4) of the shape the owner cut at ruling A12 - "cut ok", because a
 * shape-only commit would smuggle a refusal into a refactor (D18) - and each interim line below says which commit
 * closes it. Nothing here is a ruling: only the owner rules.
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
     * NO CALLER IN THIS READ EITHER, and it is the open half of this row rather than an oversight. It answers "some
     * account has this file", which is what it has answered since row 7. The owner's word of 2026-11-02 is that the
     * link write should ask "I have this file", and that is written in ASK 10's commit 5 - the one that carries the
     * caller into `NoteAttachmentLinkService#syncNote` - because a change to what a note SAVE writes is a write rule,
     * not a passenger in a read rule (D18, and the shape cut at ruling A12). The consequence of the interim: a saved
     * note can pair itself with a hash whose only row belongs to another account, and such a link shows nothing in the
     * owner-filtered list and downloads 403. Measured today, no row of this database is in that case
     * (`C:/msys64/tmp/p6_r211_attach_backfill_dryrun_out.txt`: 0 links whose note's owner differs from the owner the
     * attribution rule picks).
     *
     * THE EMPTY-CASE GUARD is not cosmetics. A `SELECT ... IN :signatures` over an empty collection is the kind of
     * statement a driver is entitled to refuse, and a note with no attachment link in its text is the ordinary case in
     * this application, so the ordinary case is answered here without ever reaching a query. (It survived the move off
     * `findAllById` for exactly the reason it was written.)
     */
    public Set<String> findExistingSignatures(Collection<String> sha256Signatures) {
        if (sha256Signatures == null || sha256Signatures.isEmpty()) {
            return Set.of();
        }

        Set<String> found = new LinkedHashSet<>();
        for (String signature : repository.findStoredSignatures(sha256Signatures)) {
            found.add(signature);
        }

        return found;
    }

    /**
     * ASK 10 commit 2, THE INTERIM HALF, said out loud: this marks the row of WHICHEVER ACCOUNT owns it, exactly as it
     * did before this commit, because ruling A7 ("your own row only; someone else's 403; nobody's 404") is the WRITE
     * rule and the write rule is the next commit of the shape the owner cut. The lookup moved here only because
     * `findById(String)` is gone with the one-column key - the behaviour did not move, and the sentence above is the
     * difference between "re-pointed" and "quietly inherited".
     */
    @Transactional
    public boolean softDelete(String sha256Signature) {
        return repository.findFirstBySha256SignatureOrderByOwnerIdAsc(sha256Signature).map(attachment -> {
            attachment.setIsDeleted(true);
            repository.save(attachment);
            return true;
        }).orElse(false);
    }

    /**
     * ASK 10 commit 2, the same interim half as {@link #softDelete(String)} above, for the same reason, closed by the
     * same next commit.
     */
    @Transactional
    public boolean restore(String sha256Signature) {
        return repository.findFirstBySha256SignatureOrderByOwnerIdAsc(sha256Signature).map(attachment -> {
            attachment.setIsDeleted(false);
            repository.save(attachment);
            return true;
        }).orElse(false);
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
