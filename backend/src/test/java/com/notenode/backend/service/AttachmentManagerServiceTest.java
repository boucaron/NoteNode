package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.time.OffsetDateTime;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;

import com.notenode.backend.dto.NoteAttachmentDTO;
import com.notenode.backend.exception.UnauthorizedException;
import com.notenode.backend.model.NoteAttachment;

/*
 * P5.1 ASK 10 COMMIT 4 (2026-11-02, docs/P5.1-PLAN.md section 22 ASK 10 rulings A8 and A8b, and section 24 item 2 for
 * the name refusal the plan says no ruling settles): THE ONE PATH THAT WRITES A FILE ROW, pinned at the class that
 * writes it.
 *
 * THE TWO RULINGS, in the owner's words:
 *  - A8: "upload ALWAYS WRITES A ROW OWNED BY THE CALLER, reuses the stored object when the bytes already exist, never
 *    hands out another account's row or another account's filename; `isDuplicated` keeps its meaning and its place in
 *    the body."
 *  - A8b, the owner's word "i": "a row you own that you already marked deleted STAYS marked when you re-upload those
 *    bytes" - restore stays a deliberate act.
 *
 * WHY A FILE OF ITS OWN, for the third rung running. `NoteAttachmentControllerTest` MOCKS `AttachmentManagerService`,
 * so a controller row can pin which method the upload address calls and with what - and cannot pin what that method
 * decides about WHOSE file row it answers or writes. A refusal or a reuse pinned only where a mock answers it is a rule
 * that lives in a mock; commit 3 wrote `NoteAttachmentServiceTest` for the marks and this file is the same decision for
 * the write.
 *
 * WHAT THIS FILE PINS AND WHAT IT CANNOT, said before any of it is read.
 *  - It pins WHICH QUESTION the upload path asks ("do I have this file?") and what it does with the answer, and it
 *    pins "never hands out another account's row or filename" in its strongest available form: this path is never
 *    allowed to ASK the any-account question at all, so there is no other account's row it could answer from.
 *    `repository/OwnerPredicateRuleTest` pins the SQL text of the reads, and the live half belongs to the after-reading
 *    on a restarted stack.
 *  - No SQL runs here (no `@DataJpaTest`, no `@SpringBootTest` anywhere in this suite) and no MinIO is contacted: the
 *    storage layer is a mock, so "the bytes are stored once" is pinned as WHICH STORAGE CALL is made with WHICH KEY
 *    (the hash), not as an object count in a bucket. A redundant write of identical bytes to the same key is what this
 *    commit chose, and `AttachmentManagerService`'s own header says why; skipping that write on the strength of another
 *    account's row is the alternative and it is a ruling, not a shortcut.
 *  - THE ROLLBACK HALF OF THIS PATH - the MinIO object removed when the row cannot be written - is NOT pinned here and
 *    is not pinned anywhere, before or after this commit. It is out of A8's and A8b's way, it is named as unpinned
 *    rather than quietly adopted as coverage, and it is a row for a rung that is about failure paths.
 *
 * THE FIXTURES ARE THE TWO REAL ACCOUNTS of this deployment again - `notenodedemo` and `notenodeallowed` - because the
 * readings this ruling was written against are theirs (`p6_r208_att_buckets_out.txt`: 7 file rows reachable only
 * through `notenodedemo`'s notes, 3 through no note at all, `notenodeallowed` holding 0 links and 0 files).
 */
class AttachmentManagerServiceTest {

    private static final String OWNER = "notenodedemo";
    private static final String OTHER_ACCOUNT = "notenodeallowed";

    /** The bucket the harness stands in for the configured one; the object KEY is the hash, which is the point. */
    private static final String BUCKET = "notenodebucket-test";

    /** A harness hash: 64 hex characters, the width `HexFormat.of().formatHex` produces and `sha256_signature` holds. */
    private static final String SHA =
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    private final MinioService storage = mock(MinioService.class);
    private final NoteAttachmentService attachments = mock(NoteAttachmentService.class);
    private final AttachmentManagerService service = new AttachmentManagerService(storage, attachments);

    private static InputStream bytes() {
        return new ByteArrayInputStream(new byte[] { 'p', 'i', 'x', 'e', 'l' });
    }

    private static NoteAttachment row(String owner, String filename, boolean marked) {
        return new NoteAttachment(SHA, owner, filename, 42L, "image/png",
                OffsetDateTime.parse("2026-11-02T12:00:00+01:00"), marked);
    }

    // ---------------------------------------------------------------------------------------------
    // 1. THE DUPE QUESTION IS "DO I HAVE THIS FILE" (ruling A8).
    // ---------------------------------------------------------------------------------------------

    /** A row the CALLER owns answers the upload as a duplicate of THEIR OWN file, and nothing is written - no row, no
     *  storage call. The any-account read is never asked: it is the read commit 2 named as the one that answers the
     *  403-versus-404 question of a download or a mark, and this path has no business asking it. */
    @Test
    void anUploadOfBytesTheCallerAlreadyHoldsAnswersTheirOwnRowAndWritesNothing() throws Exception {
        NoteAttachment mine = row(OWNER, "diagram.png", false);
        when(attachments.findOwnedBySignature(SHA, OWNER)).thenReturn(Optional.of(mine));

        NoteAttachmentDTO answer = service.uploadAndRegisterAttachment(BUCKET, SHA, bytes(), "diagram.png",
                "image/png", 42L, OWNER);

        assertTrue(answer.getIsDuplicated(), "isDuplicated keeps its place in the body, with its narrowed meaning");
        assertEquals("diagram.png", answer.getFilename(), "the caller's OWN filename, which used to be whoever's was");
        assertFalse(answer.getIsDeleted());

        verify(attachments, never()).findRowOfAnyAccount(anyString());
        verify(attachments, never()).save(any(NoteAttachment.class));
        verify(storage, never()).uploadFile(anyString(), anyString(), any(InputStream.class), anyString());
    }

    /** A file ANOTHER ACCOUNT holds is not handed back to the caller, and its filename is not either. The form this can
     *  take without a database is the strong one: the caller's own read answers empty, so the only row this path can
     *  write or answer is one owned by the caller and named by the caller's own request. */
    @Test
    void aFileAnotherAccountHoldsIsNotHandedBackAndNeitherIsItsFilename() throws Exception {
        when(attachments.findOwnedBySignature(SHA, OTHER_ACCOUNT)).thenReturn(Optional.empty());
        when(attachments.save(any(NoteAttachment.class))).thenAnswer(call -> call.getArgument(0));

        NoteAttachmentDTO answer = service.uploadAndRegisterAttachment(BUCKET, SHA, bytes(), "my-copy.png",
                "image/png", 42L, OTHER_ACCOUNT);

        assertFalse(answer.getIsDuplicated(), "these bytes are new to THIS caller, whatever another account holds");
        assertEquals("my-copy.png", answer.getFilename(),
                "the filename of the row written is the one this request carried");

        ArgumentCaptor<NoteAttachment> written = ArgumentCaptor.forClass(NoteAttachment.class);
        verify(attachments).save(written.capture());
        assertEquals(OTHER_ACCOUNT, written.getValue().getOwnerId());
        assertEquals("my-copy.png", written.getValue().getFilename());
        verify(attachments, never()).findRowOfAnyAccount(anyString());
    }

    /** THE ONE OBJECT, ONE KEY, TWO ROWS - the half of ruling A8 the words "reuses the stored object" point at. The
     *  storage key IS the hash, so a second account's upload of the same bytes writes the same key and no copy is made
     *  anywhere in this code; what it does instead of borrowing the first account's row is write its own. */
    @Test
    void aSecondAccountHoldingTheSameBytesGetsItsOwnRowOverTheSameObjectKey() throws Exception {
        when(attachments.findOwnedBySignature(SHA, OTHER_ACCOUNT)).thenReturn(Optional.empty());
        when(attachments.save(any(NoteAttachment.class))).thenAnswer(call -> call.getArgument(0));

        service.uploadAndRegisterAttachment(BUCKET, SHA, bytes(), "their-name.png", "image/png", 42L, OTHER_ACCOUNT);

        verify(storage).uploadFile(eq(BUCKET), eq(SHA), any(InputStream.class), any(String.class));
        ArgumentCaptor<NoteAttachment> written = ArgumentCaptor.forClass(NoteAttachment.class);
        verify(attachments).save(written.capture());
        assertEquals(SHA, written.getValue().getSha256Signature(), "the row's hash is the object's key");
        assertEquals(OTHER_ACCOUNT, written.getValue().getOwnerId());
    }

    // ---------------------------------------------------------------------------------------------
    // 2. RULING A8b, THE SHARP EDGE: A ROW YOU MARKED STAYS MARKED.
    // ---------------------------------------------------------------------------------------------

    /** THE STAYS OF A8b, each one pinned: the row stays marked, no new row is written, the object is not re-stored, and
     *  NOTHING UN-MARKS IT - not a save with `is_deleted false`, and not a call to the restore path. Un-marking a file
     *  because somebody happened to send its bytes again is a write nobody ruled; the two addresses that mark and
     *  un-mark are `DELETE /attachments/softdelete/{sha256}` and `PATCH /attachments/restore/{sha256}` (commit 3). */
    @Test
    void aRowYouAlreadyMarkedStaysMarkedWhenThoseBytesAreUploadedAgain() throws Exception {
        NoteAttachment marked = row(OWNER, "old-diagram.png", true);
        when(attachments.findOwnedBySignature(SHA, OWNER)).thenReturn(Optional.of(marked));

        NoteAttachmentDTO answer = service.uploadAndRegisterAttachment(BUCKET, SHA, bytes(), "old-diagram.png",
                "image/png", 42L, OWNER);

        assertTrue(answer.getIsDuplicated(), "the upload still says 'duplicate to you': you do hold these bytes");
        assertTrue(answer.getIsDeleted(), "and it says so WITH the mark on it - the row is answered as it stands");
        assertTrue(marked.getIsDeleted(), "the row itself was never un-marked by the upload");

        verify(attachments, never()).save(any(NoteAttachment.class));
        verify(attachments, never()).restore(anyString(), anyString());
        verify(attachments, never()).softDelete(anyString(), anyString());
        verify(storage, never()).uploadFile(anyString(), anyString(), any(InputStream.class), anyString());
    }

    // ---------------------------------------------------------------------------------------------
    // 3. THE NAME FIRST (the decision section 24 item 2 says no ruling settles, made here and named).
    // ---------------------------------------------------------------------------------------------

    /** A caller the credentials do not name is refused BEFORE a byte is stored and before a row is written - `CallerLogin
     *  .requireName`, 401 through `web/ApiProblemAdvice`, with its own sentence naming the subject ("file") and the
     *  action ("upload"). A row whose `owner_id` is NOT NULL has no honest answer for a caller nobody can name, and an
     *  owner invented from nothing would be the one thing ruling A1 forbids. */
    @Test
    void aCallerTheCredentialsDoNotNameIsRefusedBeforeAByteIsStoredOrARowIsWritten() throws Exception {
        UnauthorizedException refused = assertThrows(UnauthorizedException.class,
                () -> service.uploadAndRegisterAttachment(BUCKET, SHA, bytes(), "nameless.png", "image/png", 42L, null));

        assertEquals("A file upload records who made it: the credentials this request arrived with name no user.",
                refused.getMessage());

        verify(attachments, never()).findOwnedBySignature(anyString(), anyString());
        verify(attachments, never()).save(any(NoteAttachment.class));
        verify(storage, never()).uploadFile(anyString(), anyString(), any(InputStream.class), anyString());
    }

    /** A blank name is the same refusal as no name at all - the same gate `NoteService` and `NoteNodeService` run before
     *  every write of their who-columns, reached here because a file row's owner is a who-column too. */
    @Test
    void anEmptyNameIsRefusedTheSameWayAsNoNameAtAll() throws Exception {
        assertThrows(UnauthorizedException.class, () -> service.uploadAndRegisterAttachment(BUCKET, SHA, bytes(),
                "blank.png", "image/png", 42L, "   "));

        verify(storage, never()).uploadFile(anyString(), anyString(), any(InputStream.class), anyString());
    }

    // ---------------------------------------------------------------------------------------------
    // 4. A NEW ROW, AND THE ORDER THE THREE PIECES HAPPEN IN.
    // ---------------------------------------------------------------------------------------------

    /** A BRAND-NEW row, every value from where the rulings say it comes from: the owner out of the CREDENTIALS (the one
     *  write of `owner_id` on a new row in this application, on a column that is `updatable = false`, so no path here
     *  moves a file between accounts), the hash / filename / mime / size out of the REQUEST, `is_deleted` false, and a
     *  created_at the row is given. `isDuplicated` false, because to THIS caller these bytes are new. */
    @Test
    void aBrandNewRowWritesItsOwnerOutOfTheCredentialsAndNowhereElse() throws Exception {
        when(attachments.findOwnedBySignature(SHA, OWNER)).thenReturn(Optional.empty());
        when(attachments.save(any(NoteAttachment.class))).thenAnswer(call -> call.getArgument(0));

        NoteAttachmentDTO answer = service.uploadAndRegisterAttachment(BUCKET, SHA, bytes(), "sketch.png",
                "image/png", 4242L, OWNER);

        ArgumentCaptor<NoteAttachment> written = ArgumentCaptor.forClass(NoteAttachment.class);
        verify(attachments).save(written.capture());
        NoteAttachment row = written.getValue();
        assertEquals(OWNER, row.getOwnerId(), "the owner is the caller the credentials named, and nothing else");
        assertEquals(SHA, row.getSha256Signature());
        assertEquals("sketch.png", row.getFilename());
        assertEquals("image/png", row.getMimeType());
        assertEquals(Long.valueOf(4242L), row.getSizeBytes());
        assertFalse(row.getIsDeleted(), "a row this path writes is never born marked");
        assertNotNull(row.getCreatedAt());

        assertFalse(answer.getIsDuplicated());
        assertEquals("sketch.png", answer.getFilename());
    }

    /** THE ORDER, because three of these four pieces are writes: the caller's own row is asked BEFORE the object is
     *  stored (a caller who already holds those bytes costs this application nothing), the object is stored BEFORE the
     *  row is written (so the row this path writes names bytes that are actually there), and the row is written last.
     *  The name gate is ahead of all of them, pinned by the two rows above. */
    @Test
    void theOwnRowIsAskedBeforeTheObjectIsStoredAndTheRowIsWrittenLast() throws Exception {
        when(attachments.findOwnedBySignature(SHA, OWNER)).thenReturn(Optional.empty());
        when(attachments.save(any(NoteAttachment.class))).thenAnswer(call -> call.getArgument(0));

        service.uploadAndRegisterAttachment(BUCKET, SHA, bytes(), "ordered.png", "image/png", 42L, OWNER);

        InOrder order = inOrder(attachments, storage);
        order.verify(attachments).findOwnedBySignature(SHA, OWNER);
        order.verify(storage).uploadFile(eq(BUCKET), eq(SHA), any(InputStream.class), any(String.class));
        order.verify(attachments).save(any(NoteAttachment.class));
    }
}
