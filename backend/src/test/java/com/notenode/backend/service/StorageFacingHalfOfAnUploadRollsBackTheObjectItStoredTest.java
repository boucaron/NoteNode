package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.time.OffsetDateTime;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import com.notenode.backend.dto.NoteAttachmentDTO;
import com.notenode.backend.model.NoteAttachment;

import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.RemoveObjectArgs;

/*
 * ASK 92 ruled by the owner's words "Cover the whole thing now" (2026-11-05): THE STORAGE-FACING HALF OF
 * AttachmentManagerService IS EXECUTED FOR THE FIRST TIME - THE ROLL-BACK, THE REFUSALS, AND THE TWO METHODS
 * NOTHING CALLS. Row L1 of docs/LEFTOVERS-PLAN.md.
 *
 * WHAT WAS UNRUN, measured and not inherited. JaCoCo (plan sections 9-10, re-read at this act) gave
 * `AttachmentManagerService` **28 of 49 lines**, leaving 21 uncovered in three blocks: the whole catch half of the
 * upload (the database refused the row, so the object the storage layer had already stored is removed - and what
 * happens when THAT removal also fails), the download half, and the two mark methods. `NoteAttachmentService` had
 * seven lines unrun and `NoteAttachmentLinkService` one. Those are the lines this file reaches.
 *
 * CORRECTED AFTER THE RUN OF THIS FILE, and the wrong claim is left above rather than deleted (G19). The measured
 * answer is that this file reaches all 49 lines of `AttachmentManagerService` (was 28 of 49) but it reaches NEITHER
 * the seven lines of `NoteAttachmentService` nor the one of `NoteAttachmentLinkService.SyncResult` it first claimed:
 * this file MOCKS both of those classes, so `NoteAttachmentService` stays 20 of 27 (its unrun lines are the seven
 * `return repository....` bodies at 59, 72, 82, 95, 105, 239, 240) and `SyncResult.nothing()` stays 1 of 2 (line 122).
 * Those eight lines are named as a remainder in `docs/LEFTOVERS-PLAN.md` section 12 instead of being claimed here.
 *
 * WHY THE ROLL-BACK IS WORTH TESTING AND NOT READING. The upload stores bytes FIRST and writes the row SECOND. If
 * the row is refused, the application is left holding an object that no row names - the shipped code notices and
 * removes it, and then rethrows the ORIGINAL database failure so the caller still learns which half failed. Two
 * facts need proving by running them and not by trusting the comment: the object really is removed, and a FAILURE OF
 * THE REMOVAL does not replace the original failure. The second is the dangerous one - a cleanup that swallows the
 * reason would turn a database problem into a mystery.
 *
 * WHAT TRAVELS IN THROUGH MOCKS, and what that means for the claim. `MinioService`, `NoteAttachmentService` and
 * `MinioClient` are mocks here, so no MinIO is contacted (silo is on :9000, pid 34240, and this suite does not ask
 * it anything) and no row is written anywhere (`./mvnw -o test` never opens a persistence unit). What is real is the
 * code under test: this service's own order of operations, its own refusal sentences and its own choice of which
 * exception survives.
 */
class StorageFacingHalfOfAnUploadRollsBackTheObjectItStoredTest {

    private static final String CALLER = "notenodedemo";
    private static final String BUCKET = "notenodebucket";
    private static final String SIGNATURE = "c".repeat(64);

    private static NoteAttachment row(boolean deleted) {
        NoteAttachment attachment = new NoteAttachment(SIGNATURE, CALLER, "diagram.png", 1024L, "image/png",
                OffsetDateTime.parse("2026-11-05T10:15:00+01:00"), deleted);
        return attachment;
    }

    private static MinioService storageAnsweringNothing() throws Exception {
        MinioService minioService = mock(MinioService.class);
        when(minioService.getMinioClient()).thenReturn(mock(MinioClient.class));
        return minioService;
    }

    @Test
    void whenTheDatabaseRefusesTheRowTheObjectThatWasAlreadyStoredIsRemovedAndTheOriginalFailureSurvives()
            throws Exception {
        MinioService minioService = storageAnsweringNothing();
        MinioClient client = minioService.getMinioClient();
        NoteAttachmentService attachmentService = mock(NoteAttachmentService.class);
        when(attachmentService.findOwnedBySignature(anyString(), eq(CALLER))).thenReturn(Optional.empty());
        IllegalStateException databaseRefused = new IllegalStateException("the row was refused");
        when(attachmentService.save(any(NoteAttachment.class))).thenThrow(databaseRefused);

        AttachmentManagerService manager = new AttachmentManagerService(minioService, attachmentService);
        InputStream bytes = new ByteArrayInputStream("the bytes of the file".getBytes(java.nio.charset.StandardCharsets.UTF_8));

        IllegalStateException thrown = assertThrows(IllegalStateException.class,
                () -> manager.uploadAndRegisterAttachment(BUCKET, SIGNATURE, bytes, "diagram.png", "image/png", 21L,
                        CALLER));

        assertSame(databaseRefused, thrown,
                "the failure the caller is given is the DATABASE failure, not the roll-back and not a wrapper");
        verify(minioService).uploadFile(eq(BUCKET), eq(SIGNATURE), eq(bytes), eq("image/png"));
        verify(client).removeObject(any(RemoveObjectArgs.class));
        // The fact that matters: the stored object was taken back out. Nothing in this application can prove that by
        // reading the code, and a roll-back that never ran would leave an object no row names.
    }

    @Test
    void whenTheRollBackAlsoFailsTheCallerIsStillToldAboutTheDatabaseAndNotAboutTheCleanup() throws Exception {
        MinioService minioService = storageAnsweringNothing();
        MinioClient client = minioService.getMinioClient();
        // MEASURED AT THE FIRST COMPILE OF THIS FILE, not guessed (G19). Two findings: (1) `javap` over
        // minio-9.0.4.jar answers `public void removeObject(io.minio.RemoveObjectArgs)` - it returns void, so the
        // first draft's `when(client.removeObject(...))` was refused by the compiler with "'void' type not allowed
        // here"; the stub is written the doThrow way, which is the way a void method is stubbed. (2) The same javap
        // shows the method declares `throws io.minio.errors.MinioException` and nothing wider, so the first draft's
        // java.net.SocketException is a checked exception this method cannot throw - Mockito refuses it at the
        // stubbing, not the storage. The refusal written here is a MinioException subclass, which is what this method
        // is allowed to answer.
        Mockito.doThrow(new io.minio.errors.InternalException("storage would not take the removal either"))
                .when(client).removeObject(any(RemoveObjectArgs.class));

        NoteAttachmentService attachmentService = mock(NoteAttachmentService.class);
        when(attachmentService.findOwnedBySignature(anyString(), eq(CALLER))).thenReturn(Optional.empty());
        IllegalStateException databaseRefused = new IllegalStateException("the row was refused");
        when(attachmentService.save(any(NoteAttachment.class))).thenThrow(databaseRefused);

        AttachmentManagerService manager = new AttachmentManagerService(minioService, attachmentService);

        IllegalStateException thrown = assertThrows(IllegalStateException.class,
                () -> manager.uploadAndRegisterAttachment(BUCKET, SIGNATURE,
                        new ByteArrayInputStream("bytes".getBytes(java.nio.charset.StandardCharsets.UTF_8)),
                        "diagram.png", "image/png", 5L, CALLER));

        assertSame(databaseRefused, thrown,
                "a failed cleanup does not replace the original failure - the database answer is what survives");
        assertTrue(thrown.getMessage().contains("refused"));
        verify(client).removeObject(any(RemoveObjectArgs.class));
    }

    @Test
    void aDownloadHandsBackTheStorageAnswerForTheCallersOwnRowAndRefusesAFileThatIsNotTheirsOrIsMarked()
            throws Exception {
        MinioService minioService = mock(MinioService.class);
        InputStream stored = new ByteArrayInputStream("the stored bytes".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        when(minioService.downloadFile(BUCKET, SIGNATURE)).thenReturn(stored);

        NoteAttachmentService attachmentService = mock(NoteAttachmentService.class);
        when(attachmentService.findOwnedBySignature(SIGNATURE, CALLER)).thenReturn(Optional.of(row(false)));

        AttachmentManagerService manager = new AttachmentManagerService(minioService, attachmentService);
        InputStream handed = manager.downloadAttachment(BUCKET, SIGNATURE, CALLER);

        assertSame(stored, handed, "the caller is handed the storage answer for their own row");
        verify(minioService).downloadFile(BUCKET, SIGNATURE);

        // Nobody's row: the shipped sentence, which NoteAttachmentControllerTest already pins reaching a client as a
        // 500 rather than a 404. Repeated here because the refusal is written in THIS class.
        when(attachmentService.findOwnedBySignature(SIGNATURE, "someone-else")).thenReturn(Optional.empty());
        IllegalStateException absent = assertThrows(IllegalStateException.class,
                () -> manager.downloadAttachment(BUCKET, SIGNATURE, "someone-else"));
        assertEquals("Attachment not found or has been deleted", absent.getMessage());

        // A row the caller owns AND has marked: the filter refuses it in the same sentence, and storage is never
        // asked for it.
        NoteAttachmentService markingService = mock(NoteAttachmentService.class);
        when(markingService.findOwnedBySignature(SIGNATURE, CALLER)).thenReturn(Optional.of(row(true)));
        MinioService untouchedStorage = mock(MinioService.class);
        AttachmentManagerService markingManager = new AttachmentManagerService(untouchedStorage, markingService);
        IllegalStateException marked = assertThrows(IllegalStateException.class,
                () -> markingManager.downloadAttachment(BUCKET, SIGNATURE, CALLER));
        assertEquals("Attachment not found or has been deleted", marked.getMessage());
        Mockito.verifyNoInteractions(untouchedStorage);
    }

    @Test
    void theTwoMarkMethodsOfThisClassCarryTheCallerThroughToTheServiceAndNothingElseDecidesThem() {
        NoteAttachmentService attachmentService = mock(NoteAttachmentService.class);
        when(attachmentService.softDelete(SIGNATURE, CALLER)).thenReturn(Boolean.TRUE);
        when(attachmentService.restore(SIGNATURE, CALLER)).thenReturn(Boolean.FALSE);
        AttachmentManagerService manager = new AttachmentManagerService(mock(MinioService.class), attachmentService);

        // The shipped header of these two methods is blunt: NOTHING CALLS THEM. `NoteAttachmentController` has always
        // asked the service directly for both marks. They are kept as the storage-facing pair they have always been,
        // they are not deleted (deleting an uncalled path is the owner's ruling to make, not a test's to take), and
        // they now carry the caller so that a path that ever starts using them cannot do it without one. Running
        // them proves exactly that: the caller reaches the service, and this class decides nothing itself.
        assertTrue(manager.softDeleteAttachment(SIGNATURE, CALLER));
        verify(attachmentService).softDelete(SIGNATURE, CALLER);
        assertEquals(Boolean.FALSE, manager.restoreAttachment(SIGNATURE, CALLER));
        verify(attachmentService).restore(SIGNATURE, CALLER);
    }

    @Test
    void aRowThatIsAlreadyTheCallersOwnComesBackMarkedAsDuplicatedWithoutAnythingBeingWritten() throws Exception {
        MinioService minioService = mock(MinioService.class);
        NoteAttachmentService attachmentService = mock(NoteAttachmentService.class);
        when(attachmentService.findOwnedBySignature(SIGNATURE, CALLER)).thenReturn(Optional.of(row(false)));
        AttachmentManagerService manager = new AttachmentManagerService(minioService, attachmentService);

        NoteAttachmentDTO answer = manager.uploadAndRegisterAttachment(BUCKET, SIGNATURE,
                new ByteArrayInputStream("bytes".getBytes(java.nio.charset.StandardCharsets.UTF_8)), "diagram.png",
                "image/png", 5L, CALLER);

        assertNotNull(answer);
        assertEquals(Boolean.TRUE, answer.getIsDuplicated(), "ruling A8: the caller already holds these bytes");
        assertEquals(SIGNATURE, answer.getSha256Signature());
        Mockito.verifyNoInteractions(minioService);
        Mockito.verify(attachmentService, Mockito.never()).save(any(NoteAttachment.class));
        // Ruling A8's "reuses the stored object" half, proved in the direction a test can prove it: no second store,
        // no second row, and no un-mark of a row the caller marked.
    }
}
