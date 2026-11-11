package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.notenode.backend.model.NoteAttachmentLink;
import com.notenode.backend.repository.NoteAttachmentLinkRepository;

/*
 * P5.11 (2026-10-30, docs/P5-PLAN.md section 6 row 7): the pairing rule of this piece, pinned where it is written -
 * plain Mockito over the real service with its two collaborators mocked, the same harness
 * `service/NoteServiceTest` runs (no Spring context, no database, no live stack).
 *
 * WHAT A MOCK CANNOT CARRY, said here so no reading of this file claims it. Three facts of row 7 are NOT proven by
 * these rows and are not claimed here: that the table exists, that its two foreign keys hold, and that the pair is
 * really written to Postgres. A mocked repository asserts which statements the service asks for and with what values;
 * the statements themselves are parsed when the application boots (`repository/NoteAttachmentLinkRepository` carries
 * that header), and the database half is a live reading this piece does not invent.
 *
 * WHAT IS PINNED, and why each one is a rule of row 7 rather than a preference of this file: the ONE spelling a link
 * has, both with and without the proxy prefix; that a hash of the wrong length is not a link; that a link naming a file
 * the caller holds no row for is SKIPPED and not refused; that the sync is a FULL re-write of one note's set and
 * not an addition; that no file row is ever touched by any of it; and that the whole set costs ONE read of the
 * attachment table however many pictures the note carries.
 *
 * P5.1 ASK 10 COMMIT 5 (2026-11-02, docs/P5.1-PLAN.md section 24 item 3, your ruling "It should be I have this file"):
 * EVERY ROW OF THIS HARNESS IS NOW ASKED FOR AN ACCOUNT, because the read this service makes to decide which links to
 * write became caller-scoped. THE RULING THAT WAS NOT CHANGED is the skip: row 7's design stands, the links stay DERIVED
 * from the note's text (your words of the same day, "the reread is not a problem it is fast, forget my previous rule" -
 * withdrawn, so no explicit mapping and no new row of the plan are written), and what changed is only WHOSE file rows the
 * derivation may pair with. THE SKIP BUCKET WIDENED and the sentence in the service moved with it: the warn used to say
 * the database "does not have" that file, and since the read asks "does THIS account hold a row" the true sentence is
 * that the note's own account holds no row for it - which covers another account's file too, and is why the row below
 * renamed itself instead of quietly keeping a narrower name.
 *
 * WHAT THE MARKED SYNC OF 2026-11-11 (WP-DB-2, the owner's word `T1` and his count ruling TWELVE) ADDS HERE, in NEW
 * text while every sentence above it stands as the claim of the stage it was written in. The sync these rows drive is no
 * longer TWO statements (`deleteAllForNote`, then `saveAll` over everything the text names) but THREE: read this note's
 * own row set, mark all of it, revive the pairs the text still names, insert only the pairs that are new. THE SENTENCE
 * ABOVE THAT PINS "the whole set costs ONE read of the attachment table" STILL HOLDS EXACTLY - the attachment table is
 * still read once - and the sentence did not foresee that the sync would need a second read of a DIFFERENT table, its
 * own link rows, which is what a marked set requires and what `findByNoteId` is for. THE ROW NAMES THAT SPOKE OF
 * REMOVING now speak of MARKING, and they keep their names for the same reason the row above kept its own: the name
 * `aLinkTheTextDroppedIsRemovedAndNotRewritten` is still the claim it pins (the pair is not rewritten and no new row
 * arrives), only the verb has changed its meaning - removed from the note's active set, not removed from the table. That
 * is written here rather than left for a later hand to guess, because a name that survives a redefinition is how a
 * reader is misled. And `SyncResult`'s three numbers changed meaning under the same names, which is why each row below
 * re-reads its own three.
 */
class NoteAttachmentLinkServiceTest {

    private static final UUID NOTE_ID = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
    private static final UUID OTHER_NOTE = UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd");

    /** Two synthetic SHA-256 hex strings: 64 characters each, the width `HexFormat.of().formatHex` produces. */
    private static final String SHA_A =
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    private static final String SHA_B =
            "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

    /**
     * THE THIRD SIGNATURE, added by the marked sync of 2026-11-11 (WP-DB-2, `docs/DB-SECURITY-PLAN.md`). The harness
     * needs a pair a note HELD and its new text does NOT name, to tell "taken off" apart from "touched by a blanket
     * mark". It is derived from `SHA_A` on purpose: 64 characters, lower-case hex, one digit away from a hash this file
     * already uses, and never named by any content string below - so a row that holds it is a row the text dropped.
     */
    private static final String SHA_C = SHA_A.substring(0, 63) + "1";

    /**
     * P5.1 ASK 10 COMMIT 5 (2026-11-02, your ruling "It should be I have this file"): THE SYNC IS ASKED FOR AN ACCOUNT,
     * so the harness names one. It is one of the TWO REAL ACCOUNTS of this deployment - `notenodedemo`, the account that
     * owns every note and every file row of this database today (`p6_r208_att_buckets_out.txt`: 7 file rows reachable only
     * through its notes, 3 reachable through no note at all, `notenodeallowed` holding 0 links and 0 files) - because the
     * pair these rows describe is the pair the live data is in: the note saving and the account holding the file are the
     * same account, and the case the new half refuses (a note of one account pairing with a file row of another) is the
     * case `p6_r211_attach_backfill_dryrun_out.txt` measured as ZERO copies today.
     */
    private static final String CALLER = "notenodedemo";

    /** The other real account, used by the rows below that pin the caller half of the read rather than its answer. */
    private static final String ANOTHER_ACCOUNT = "notenodeallowed";

    private final NoteAttachmentLinkRepository links = mock(NoteAttachmentLinkRepository.class);
    private final NoteAttachmentService attachments = mock(NoteAttachmentService.class);
    private final NoteAttachmentLinkService service = new NoteAttachmentLinkService(links, attachments);

    private static String linkOf(String signature) {
        return "![picture](/api/attachments/download/" + signature + ")";
    }

    /**
     * A ROW of the link table as this harness stands for it - the shape `findByNoteId` answers with, which the shipped
     * sync never needed because it had no read. `active` is the fourth field of 2026-11-11 and the one field a link row
     * may change; `true` means this note carries this file, `false` means its text stopped naming it and the pair is
     * kept (the owner's word `T1`). It is built here through the entity's own constructor and its own setter, because
     * the constructor of `NoteAttachmentLink` initialises the flag to `true` and a harness that wants a MARKED row has
     * to say so out loud.
     */
    private static NoteAttachmentLink linkRow(String signature, boolean active) {
        NoteAttachmentLink held = new NoteAttachmentLink(NOTE_ID, signature, OffsetDateTime.now());
        held.setActive(active);
        return held;
    }

    // ---------------------------------------------------------------------------------------------
    // THE SPELLING, pinned as data.
    // ---------------------------------------------------------------------------------------------

    /** The spelling this application writes: `markdownLinkFor` and `insertDialogAttachment` both put
     *  `/api/attachments/download/<64 hex>` into the editor's text, and the live note rows read on 2026-10-30 carry
     *  exactly that - 7 links across 3 notes, every one spelled with the proxy prefix. */
    @Test
    void aLinkInTheSpellingThisApplicationWritesIsFound() {
        assertEquals(Set.of(SHA_A), NoteAttachmentLinkService.signaturesOf("before " + linkOf(SHA_A) + " after"));
    }

    /** The proxy prefix is OPTIONAL: `/api` is the Vite proxy's spelling (gotcha G44), and a hand-typed
     *  `/attachments/download/<sha>` names the same file through the backend's own mapping. Both mean one link. */
    @Test
    void aLinkWithOrWithoutTheProxyPrefixIsTheSameLink() {
        assertEquals(Set.of(SHA_A, SHA_B), NoteAttachmentLinkService.signaturesOf(
                "[a](/api/attachments/download/" + SHA_A + ") and [b](/attachments/download/" + SHA_B + ")"));
    }
    /** A SHA-256 hex string is lower-case from `HexFormat.of()`, and `sha256_signature` is a plain varchar: an
     *  upper-cased copy of the same hash would match no row and would break the foreign key. The value this
     *  application pairs on is lower-cased, whatever the text carried. */
    @Test
    void aHashTypedInUpperCaseIsPairedInLowerCase() {
        assertEquals(Set.of(SHA_A),
                NoteAttachmentLinkService.signaturesOf("](/api/attachments/download/" + SHA_A.toUpperCase() + ")"));
    }

    /** `{64}` with a lookahead behind it: a run of 65 hex characters is not a link plus a stray character, and a run
     *  of 63 is not a link that lost a digit. Both are text, and this method leaves text alone. */
    @Test
    void aHashOfTheWrongLengthIsNotALink() {
        assertEquals(Set.of(), NoteAttachmentLinkService.signaturesOf("/attachments/download/" + SHA_A + "0"));
        assertEquals(Set.of(), NoteAttachmentLinkService.signaturesOf(
                "/attachments/download/" + SHA_A.substring(0, 63)));
    }

    /** Markdown carries many things that are not this application's files: an external URL, a bare filename, a relative
     *  path, an image whose target is another host. Nothing here is rewritten and nothing here is paired.
     *
     *  THIS ROW WAS THE RED THAT WROTE THE RULE. The first version of `LINK_PATTERN` matched BOTH
     *  `](./attachments/download/<64 hex>)` and `https://example.com/attachments/download/<64 hex>`, because a slash in
     *  the middle of a path is still a slash. The pattern now asks that the slash START a path - no letter, digit, dot,
     *  underscore or slash in front of it - and the two cases above answer `no` for the right reason: neither is this
     *  application's download path. The spellings this application really writes (`](/api/attachments/download/...)`,
     *  from `markdownLinkFor` and `insertDialogAttachment`, and the 7 links read out of the live note rows on 2026-10-30)
     *  follow `]`, `(` or a space and are untouched by the lookbehind. */
    @Test
    void anythingElseTheTextCarriesIsLeftAlone() {
        assertEquals(Set.of(), NoteAttachmentLinkService.signaturesOf(
                "![outside](https://example.com/attachments/download/" + SHA_A + ") "
                        + "![local](./attachments/download/" + SHA_A + ") [file](notes.pdf)"));
    }

    /** One note that mentions the same file twice gets ONE pair: the primary key of `note_attachment` IS the pair, and
     *  a second row of it is the same fact written twice. */
    @Test
    void theSameFileNamedTwiceIsOneLink() {
        assertEquals(Set.of(SHA_A), NoteAttachmentLinkService.signaturesOf(linkOf(SHA_A) + linkOf(SHA_A)));
        assertEquals(1, NoteAttachmentLinkService.signaturesOf(
                "![a](/api/attachments/download/" + SHA_A + ") ![a again](/api/attachments/download/"
                        + SHA_A.toLowerCase() + ")").size());
    }

    /** `NoteWriteRequest.content` carries no annotation of its own, so a body may hand this path a null. An empty set
     *  is the answer; a NullPointerException inside a note save is not. */
    @Test
    void aNoteWithNoContentCarriesNoLinks() {
        assertEquals(Set.of(), NoteAttachmentLinkService.signaturesOf(null));
        assertEquals(Set.of(), NoteAttachmentLinkService.signaturesOf(""));
    }

    // ---------------------------------------------------------------------------------------------
    // THE SYNC, pinned as behaviour.
    // ---------------------------------------------------------------------------------------------

    /** THE FULL RE-SYNC, both halves: the note's old links go first, and the links its text now carries are written.
     *  Measured on the live data of 2026-10-30 the same shape is what the backfill of
     *  `setup/sql/p5_18_attachmentLinksOnNotes.SQL` writes: 7 pairs over 3 notes, 7 distinct files. */
    @Test
    void aSaveRemovesTheOldLinksOfThisNoteAndWritesTheLinksItsTextNowCarries() {
        // THE MARKED FORM OF 2026-11-11: this note HELD one active pair (`SHA_C`) that its new text does not name, and it
        // names two pairs (`SHA_A`, `SHA_B`) this table has never held for it. So one pair is taken off and two are
        // written new - and the pair taken off is KEPT, marked, not deleted (`T1`).
        when(links.findByNoteId(NOTE_ID)).thenReturn(List.of(linkRow(SHA_C, true)));
        when(links.deactivateAllForNote(NOTE_ID)).thenReturn(1);
        when(attachments.findExistingSignatures(any(), eq(CALLER))).thenReturn(Set.of(SHA_A, SHA_B));

        NoteAttachmentLinkService.SyncResult result = service.syncNote(NOTE_ID, linkOf(SHA_A) + linkOf(SHA_B), CALLER);

        assertEquals(1, result.removed());
        assertEquals(2, result.written());
        assertEquals(0, result.skipped());

        verify(links).findByNoteId(NOTE_ID);
        verify(links).deactivateAllForNote(NOTE_ID);
        verify(links, never()).reactivateNamedForNote(eq(NOTE_ID), any());
        ArgumentCaptor<List<NoteAttachmentLink>> rows = ArgumentCaptor.forClass(List.class);
        verify(links).saveAll(rows.capture());

        List<NoteAttachmentLink> written = rows.getValue();
        assertEquals(2, written.size());
        assertEquals(NOTE_ID, written.get(0).getNoteId());
        assertEquals(SHA_A, written.get(0).getSha256Signature());
        assertEquals(SHA_B, written.get(1).getSha256Signature());
        assertTrue(written.get(0).getCreatedAt() != null, "the pair carries its own moment");
    }

    /** A link that goes away loses its row: the re-sync writes what the text carries and nothing else, so a note whose
     *  new content no longer names the file has no pair for it. Without this half the table would lie about a picture
     *  the user can see is gone from their note. */
    @Test
    void aLinkTheTextDroppedIsRemovedAndNotRewritten() {
        // The note held THREE active pairs and its new text names none of them. `removed` is the three it WAS carrying
        // actively - NOT the row count of the blanket mark, which under `T1` counts rows that were already marked and is
        // therefore no longer an honest answer to "how many links did this save take off".
        when(links.findByNoteId(NOTE_ID)).thenReturn(List.of(linkRow(SHA_A, true), linkRow(SHA_B, true),
                linkRow(SHA_C, true)));
        when(links.deactivateAllForNote(NOTE_ID)).thenReturn(3);

        NoteAttachmentLinkService.SyncResult result = service.syncNote(NOTE_ID, "a plain note with no picture at all", CALLER);

        assertEquals(3, result.removed(), "the three links this note carried actively are taken off by the text that stopped naming them");
        assertEquals(0, result.written());
        assertEquals(0, result.skipped());
        verify(links, never()).saveAll(any());
        verify(links, never()).reactivateNamedForNote(eq(NOTE_ID), any());
    }

    /** A link naming a file this database has never heard of is SKIPPED, loudly, and the note is saved anyway: the text
     *  is the user's and the file simply is not here. Writing the row would name a file nobody can show, and refusing the
     *  save would make a note unsavable because of a picture.
     *
     *  ASK 10 COMMIT 5 WIDENED THIS BUCKET and the row keeps its name while saying so: the bucket is no longer "a file the
     *  database does not have" but "a file the note's OWN account holds no row for", which includes another account's
     *  file. THE ANSWER IS THE SAME ANSWER - skipped, logged, the save counted - and the warn sentence in the service moved
     *  to match, which is the reversal the commit names. */
    @Test
    void aLinkNamingAFileThisDatabaseDoesNotHaveIsSkippedAndTheSaveStillCounts() {
        when(links.deactivateAllForNote(NOTE_ID)).thenReturn(0);
        when(attachments.findExistingSignatures(any(), eq(CALLER))).thenReturn(Set.of());

        NoteAttachmentLinkService.SyncResult result = service.syncNote(NOTE_ID, linkOf(SHA_A), CALLER);

        assertEquals(0, result.written());
        assertEquals(1, result.skipped(), "the skipped link is a number this application can log, not a hole");
        verify(links, never()).saveAll(any());
    }

    /** Half a note's links known, half not: the known ones are paired and the unknown ones are counted as skipped. */
    @Test
    void aKnownLinkIsWrittenWhileAnUnknownOneIsOnlyCounted() {
        when(links.deactivateAllForNote(NOTE_ID)).thenReturn(0);
        when(attachments.findExistingSignatures(any(), eq(CALLER))).thenReturn(Set.of(SHA_A));

        NoteAttachmentLinkService.SyncResult result = service.syncNote(NOTE_ID, linkOf(SHA_A) + linkOf(SHA_B), CALLER);

        assertEquals(1, result.written());
        assertEquals(1, result.skipped());
        ArgumentCaptor<List<NoteAttachmentLink>> rows = ArgumentCaptor.forClass(List.class);
        verify(links).saveAll(rows.capture());
        assertEquals(List.of(SHA_A), rows.getValue().stream().map(NoteAttachmentLink::getSha256Signature).toList());
    }

    /** THE PAIRING IS ASKED FOR AN ACCOUNT (P5.1 ASK 10 COMMIT 5, your ruling "It should be I have this file", docs
     *  /P5.1-PLAN.md section 24 item 3). THE DISTINCTION THIS ROW EXISTS TO PIN is the one the ruling is made of: this
     *  service asks its pairing read WITH the login it was handed, and it never asks the question it used to ask - the
     *  unscoped "does any account hold these bytes", and above all not with a null on it. WHAT A MOCKED SERVICE CAN AND
     *  CANNOT SHOW is said rather than blurred: the mock cannot show a database choosing rows, so the scoped ANSWER is
     *  pinned by the statement's own text in `repository/OwnerPredicateRuleTest` (`findStoredSignatures` gained
     *  `AND a.ownerId = :caller`) and read live in the after-reading. What this row pins is WHICH LOGIN TRAVELS, and that
     *  a hash only another account holds arrives here as an absent hash - skipped, counted, and the save still through,
     *  which is row 7's ruling kept rather than a new one. */
    @Test
    void thePairingIsAskedForTheCallerAndNeverForAnyAccountAtAll() {
        when(links.deactivateAllForNote(NOTE_ID)).thenReturn(0);
        when(attachments.findExistingSignatures(any(), eq(CALLER))).thenReturn(Set.of(SHA_A));

        NoteAttachmentLinkService.SyncResult result = service.syncNote(NOTE_ID, linkOf(SHA_A) + linkOf(SHA_B), CALLER);

        assertEquals(1, result.written(), "the file this account holds a row for is paired");
        assertEquals(1, result.skipped(), "and the one it holds no row for is skipped, whoever else holds it");

        verify(attachments, times(1)).findExistingSignatures(any(), eq(CALLER));
        verify(attachments, never()).findExistingSignatures(any(), eq(ANOTHER_ACCOUNT));
        verify(attachments, never()).findExistingSignatures(any(), isNull());
    }

    /** ONE read of the attachment table for the whole set, whatever the number of pictures - and no other call. A
     *  `findById` per link would be ten reads for a ten-picture note, and `NoteAttachmentService` has writes on it that
     *  this piece has no business making. ASK 10 COMMIT 5 made the one read this piece is allowed to make CARRY ITS
     *  CALLER, which is the difference between "the file table holds these bytes" and "I hold these bytes". */
    @Test
    void theWholeSetIsAskedInOneReadAndNoFileRowIsTouched() {
        when(attachments.findExistingSignatures(any(), eq(CALLER))).thenReturn(Set.of(SHA_A, SHA_B));

        service.syncNote(NOTE_ID, linkOf(SHA_A) + linkOf(SHA_B), CALLER);

        ArgumentCaptor<Collection<String>> asked = ArgumentCaptor.forClass(Collection.class);
        verify(attachments, times(1)).findExistingSignatures(asked.capture(), eq(CALLER));
        assertEquals(Set.of(SHA_A, SHA_B), Set.copyOf(asked.getValue()));

        verify(attachments, never()).findRowOfAnyAccount(anyString());
        verify(attachments, never()).findOwnedBySignature(anyString(), anyString());
        // ASK 10 COMMIT 2 (2026-11-02), the half of this row that had to move and is named here rather than left in a
        // diff: the read this service used to be forbidden from making - `findById(String)` - is GONE from
        // `NoteAttachmentService`, because with the file table keyed by (hash, owner) a hash alone is not an identifier.
        // The claim "this service reads no file row and touches no file row" survives it, pinned against the two reads
        // that replaced the one: the caller's own lookup, and the any-account lookup. `deleteById` moved the same way -
        // its argument is a key pair now, and it is still uncalled (this application has no purge).
        // ASK 10 COMMIT 3 (2026-11-02, ruling A7), the last two lines of this row: `softDelete` and `restore` now take
        // the caller beside the hash, because they refuse a file another account owns. The claim this row makes is
        // unchanged - this service asks for neither mark - only the shape of the pin moves with the method.
        verify(attachments, never()).save(any());
        verify(attachments, never()).softDelete(anyString(), anyString());
        verify(attachments, never()).restore(anyString(), anyString());
        verify(attachments, never()).deleteById(any(com.notenode.backend.model.NoteAttachmentKey.class));
    }


    /** A note with no links asks no read of the attachment table at all: the empty set is answered before a query is
     *  composed, because `findAllById` over an empty collection is the kind of statement a driver may refuse. */
    @Test
    void aNoteWithNoLinksAsksNothingOfTheAttachmentTable() {
        service.syncNote(NOTE_ID, "no picture here", CALLER);

        verify(attachments, never()).findExistingSignatures(any(), eq(CALLER));
    }

    /** THE ONE FACT THE MARKED NOTE RULE DEPENDS ON, pinned at the only layer that can pin it without a database: this
     *  service has no method that touches a file row and no method that a note delete or restore calls. Marking a note
     *  marks nothing else (the measured fact of item 22), and your answer 3 (a) - "the link is still available because
     *  it can be reused in other notes" - holds because the only writer of these rows is a note SAVE. */
    @Test
    void aLinkOfAnotherNoteIsNeverTouchedByThisNoteRewritingItsOwn() {
        when(links.deactivateAllForNote(NOTE_ID)).thenReturn(0);
        when(attachments.findExistingSignatures(any(), eq(CALLER))).thenReturn(Set.of(SHA_A));

        service.syncNote(NOTE_ID, linkOf(SHA_A), CALLER);

        // The whole statement set of this act, not only the write it replaced: a read, a blanket mark and a revive are
        // each asked for THIS note's key and never for another note's.
        verify(links, never()).findByNoteId(OTHER_NOTE);
        verify(links, never()).deactivateAllForNote(OTHER_NOTE);
        verify(links, never()).reactivateNamedForNote(eq(OTHER_NOTE), any());
        verify(links, times(1)).findByNoteId(NOTE_ID);
        verify(links, times(1)).deactivateAllForNote(NOTE_ID);
    }

    /** THE ROW THIS ACT EXISTS TO WRITE, named in `docs/DB-SECURITY-PLAN.md` section 4 and not written anywhere in this
     *  repository until 2026-11-11: SAVE THE SAME NOTE TWICE AND ITS LINK COUNT IS THE SAME BOTH TIMES. The shipped
     *  DELETE-then-insert-all sync could not express this claim at all - it removed every pair of the note and rewrote
     *  them, so a save had no way to tell a pair it revived from a pair it wrote, and a pair it silently dropped showed
     *  up as nothing. Under the owner's word `T1` a pair the text stops naming is MARKED and KEPT, and a pair named
     *  again is REVIVED in place because `PRIMARY KEY (note_id, sha256_signature)` (`p5_18:91`) already holds it. This
     *  row pins the arithmetic of that cycle and 0 row written twice.
     *
     *  HOW A MOCKED SUITE CAN SAY ANYTHING ABOUT IT: the four stubs below stand for the TABLE and answer each call the
     *  way a Postgres statement answers it, which is the only way the three numbers of `SyncResult` can be tested
     *  against each other instead of against a statement's row count. `deactivateAllForNote` matches EVERY row of this
     *  note, rows already marked included - which is exactly why the service refuses to call that number `removed`.
     *  `reactivateNamedForNote` matches EVERY row naming one of the pairs it is handed, rows already active included -
     *  which is why the service subtracts the pairs that were active and stayed active before it calls anything
     *  `written`. `saveAll` puts new rows in, and its call count is what "written twice" would look like.
     *
     *  WHAT THIS ROW CANNOT SHOW, said rather than promised: that Hibernate issues an UPDATE for a pair the key already
     *  holds instead of an INSERT the key refuses. Every repository in this suite is a mock and there is no
     *  `@SpringBootTest` or `@DataJpaTest` in it; that fact needs a real database under test - DOOR A of
     *  `docs/DB-SECURITY-PLAN.md` section 6, ruled "4 after" this workstream - and until it opens the live net for it is
     *  the Playwright harness (`e2e/uploadInsert.spec.ts`, three tests, on a backend running as `notenode_app`). */
    @Test
    void savingTheSameNoteTwiceKeepsTheSamePairCountAndRevivesAMarkedPairInsteadOfWritingItTwice() {
        List<NoteAttachmentLink> table = new ArrayList<>();

        doAnswer(invocation -> List.copyOf(table)).when(links).findByNoteId(NOTE_ID);
        doAnswer(invocation -> {
            for (NoteAttachmentLink every : table) {
                every.setActive(false);
            }
            return table.size();
        }).when(links).deactivateAllForNote(NOTE_ID);
        doAnswer(invocation -> {
            Set<String> names = invocation.getArgument(1);
            int matched = 0;
            for (NoteAttachmentLink every : table) {
                if (names.contains(every.getSha256Signature())) {
                    every.setActive(true);
                    matched++;
                }
            }
            return matched;
        }).when(links).reactivateNamedForNote(eq(NOTE_ID), any());
        doAnswer(invocation -> {
            Iterable<NoteAttachmentLink> rows = invocation.getArgument(0);
            for (NoteAttachmentLink row : rows) {
                table.add(row);
            }
            return List.copyOf(table);
        }).when(links).saveAll(any());
        when(attachments.findExistingSignatures(any(), eq(CALLER))).thenReturn(Set.of(SHA_A, SHA_B));

        String both = linkOf(SHA_A) + linkOf(SHA_B);

        // SAVE ONE: nothing held, so both pairs are new. `marked` answers 0 because the note holds no row yet.
        NoteAttachmentLinkService.SyncResult first = service.syncNote(NOTE_ID, both, CALLER);
        assertEquals(0, first.removed());
        assertEquals(2, first.written(), "two pairs this table had never held for this note");
        assertEquals(0, first.skipped());
        assertEquals(2, table.size());

        // SAVE THE SAME NOTE, SAME TEXT: the count does not move, 0 pair is written, 0 pair is taken off - and the
        // blanket mark still touched 2 rows, which is the number this application deliberately does NOT report.
        NoteAttachmentLinkService.SyncResult second = service.syncNote(NOTE_ID, both, CALLER);
        assertEquals(0, second.removed(), "the text named what the note already carried, so nothing was taken off");
        assertEquals(0, second.written(), "a pair that was active and stayed active is neither removed nor written");
        assertEquals(0, second.skipped());
        assertEquals(2, table.size(), "the same note saved twice carries the same two pairs");

        // THE TEXT DROPS ONE PAIR: it is MARKED and KEPT (`T1`), so the table still holds two rows and one of them is off.
        NoteAttachmentLinkService.SyncResult dropped = service.syncNote(NOTE_ID, linkOf(SHA_A), CALLER);
        assertEquals(1, dropped.removed(), "the pair the text stopped naming");
        assertEquals(0, dropped.written());
        assertEquals(2, table.size(), "0 row removed - the pair is kept, marked");
        assertEquals(1, table.stream().filter(NoteAttachmentLink::isActive).count(), "one active, one marked");

        // AND NAMED AGAIN: the held pair is REVIVED, counted as written, and `saveAll` is still called exactly ONCE for
        // the whole cycle. A second insert of that pair is the failure this row exists to catch: the pair key would
        // refuse it on a live database.
        NoteAttachmentLinkService.SyncResult revived = service.syncNote(NOTE_ID, both, CALLER);
        assertEquals(0, revived.removed(), "the note was carrying one pair actively and still names it");
        assertEquals(1, revived.written(), "the marked pair came back, and it came back as a REVIVAL, not as a new row");
        assertEquals(0, revived.skipped());
        assertEquals(2, table.size(), "still two rows - 0 pair written twice");
        assertEquals(2, table.stream().filter(NoteAttachmentLink::isActive).count(), "both pairs active again");

        verify(links, times(4)).findByNoteId(NOTE_ID);
        verify(links, times(4)).deactivateAllForNote(NOTE_ID);
        verify(links, times(3)).reactivateNamedForNote(eq(NOTE_ID), any());
        verify(links, times(1)).saveAll(any());
    }
}
