package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.InputStream;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import io.minio.GetObjectArgs;
import io.minio.GetObjectResponse;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;

/*
 * P6 ASK 36 "(a)" (2026-11-04, docs/P6-PLAN.md section 30): MinioService, the ONE class of the fifteen testable
 * classes in this package that had no file of its own. Same shape as every other service test here - Mockito over
 * the real service with the collaborator mocked, no Spring context, no database, no live MinIO server, no network,
 * no new dependency.
 *
 * WHY THIS FILE EXISTS AT ALL. src/main/java/.../service/ holds 17 files: 15 testable classes plus the two records
 * MoveOutcome and RestoreOutcome. src/test/java/.../service/ holds 15 files, and the one class with no test is this
 * 45-line wrapper. It is small, but it is the ONLY place in this application that talks to MinIO, and until now the
 * one fact that mattered about it - what it sends - was proved nowhere: the attachment addresses are pinned at the
 * controller and service layers above it, and the bytes themselves were only ever seen by hand at the browser.
 *
 * WHY MOCKITO AND NOT A HAND-WRITTEN SUBCLASS, and the measurement that changed the plan. The ask named a
 * hand-written recording subclass of MinioClient, because "mockito" greps 0 times in backend/pom.xml. That grep is
 * true and its conclusion was wrong: mockito is not DECLARED here, it ARRIVES with spring-boot-starter-test, and 22
 * test files in this tree already import org.mockito. javap over the published minio-9.0.4.jar also showed
 * MinioClient has no public constructor (private MinioClient(MinioAsyncClient), protected MinioClient(MinioClient)),
 * so the subclass route needed a client built from the public builder - a client pointed at a real endpoint - to make
 * an object that never makes a request. The existing shape needs neither. Nothing in this file contacts :9000, and
 * no bucket, object or byte is read or written anywhere outside this JVM.
 *
 * WHAT IS PINNED.
 *  - uploadFile makes EXACTLY ONE putObject call, with one args object, and never calls getObject (no peek-first,
 *    no stat-then-write, no retry loop hidden in the service);
 *  - the bucket name and the object name travel through unchanged, character for character - this wrapper adds no
 *    prefix, no folder, no rename and no lower-casing;
 *  - the InputStream handed in is THE SAME OBJECT the args carry, not a copy and not a re-read;
 *  - the content type travels through unchanged;
 *  - the two stream numbers are exactly -1 and 10485760, boxed as Long. That boxing is the whole reason this file
 *    quotes them: minio 9.0.4 declares stream(InputStream, Long, Long) with no primitive overload, which is the ONE
 *    source change the 8.6.0 -> 9.0.4 bump owed (recorded in MinioService's own comment and in docs/P6-PLAN.md
 *    section 17). A future edit that writes -1 and 10485760 as ints does not compile; a future edit that writes
 *    different NUMBERS compiles happily and changes uploads. This rung is what stops the second one silently;
 *  - downloadFile passes the bucket and the object name through unchanged, calls getObject exactly once, and hands
 *    back THE VERY OBJECT the client produced - unwrapped, unbuffered, uncopied - as an InputStream, which is this
 *    wrapper's own declared return type. That type is not assumed here: the first run of this file refused to compile
 *    a GetObjectResponse variable against it, and the compiler said so (logs/gate/20261104-213132).
 *  - getMinioClient answers the injected instance, which is how the attachment services above reach the client when
 *    they need a call this wrapper does not expose;
 *  - a failure at the client is NOT swallowed here: it arrives at the caller as it left the client. This wrapper has
 *    no try/catch, and that is a rule worth pinning on the class that owns the only storage call in the application.
 *
 * WHAT THIS FILE DOES NOT PROVE. Nothing about the MinIO server, which is running here (pid 6648, :9000) and is
 * deliberately not contacted: not that the bucket exists, not that an object lands, not that a byte is stored right,
 * not that a download streams to a browser. Not the caller's error translation - what a MinioException
 * becomes over HTTP is pinned in web/ApiProblemAdviceTest and in the attachment controller tests. Not the
 * note_attachment / notenode_attachments rows a write leaves behind: those are NoteAttachmentService and
 * NoteAttachmentLinkService's own files. A green run here says the wrapper sends what it is given and returns what
 * it is given back, which is all this 45-line class is responsible for.
 */
/*
 * DATED NOTE, 18 Dec 2026 - ROW 2 OF THE OWNER-ORDERED BACKEND FIXES. The wording above stands exactly as committed.
 * `MinioService` grew a second constructor - the one Spring builds, `MinioService(MinioClient, MinioConfig)` - and a
 * storage call in that shape asks the bucket question first while the answer is missing. 0 row of THIS file moved:
 * every row here builds the service with the ONE-argument constructor, whose hook is a no-op, so the rule this file
 * pins ("EXACTLY ONE putObject call ... no peek-first, no stat-then-write, no retry loop hidden in the service")
 * holds literally for the shape it tests. The wired shape, and the fact that its asking stops once the answer has
 * come back, is proved in `StorageOperationsAskTheBucketSetupOnlyUntilItIsAnsweredTest`, beside this file.
 */
class MinioServiceTest {

    private static final String BUCKET = "notenode-files";
    private static final String OBJECT =
        "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
    private static final String CONTENT_TYPE = "image/png";

    private final MinioClient client = mock(MinioClient.class);
    private final MinioService service = new MinioService(client);

    private static InputStream bytes() {
        return new ByteArrayInputStream("a small stand-in for an uploaded file".getBytes());
    }

    @Test
    void uploadHandsTheClientExactlyOnePutObjectCallAndNeverARead() throws Exception {
        service.uploadFile(BUCKET, OBJECT, bytes(), CONTENT_TYPE);

        ArgumentCaptor<PutObjectArgs> sent = ArgumentCaptor.forClass(PutObjectArgs.class);
        verify(client, times(1)).putObject(sent.capture());
        verify(client, never()).getObject(any(GetObjectArgs.class));
    }

    @Test
    void uploadPassesTheBucketAndTheObjectNameThroughUnchanged() throws Exception {
        service.uploadFile(BUCKET, OBJECT, bytes(), CONTENT_TYPE);

        ArgumentCaptor<PutObjectArgs> sent = ArgumentCaptor.forClass(PutObjectArgs.class);
        verify(client).putObject(sent.capture());
        assertEquals(BUCKET, sent.getValue().bucket());
        assertEquals(OBJECT, sent.getValue().object());
    }

    @Test
    void uploadCarriesTheVeryInputStreamItWasGivenRatherThanACopyOfIt() throws Exception {
        InputStream given = bytes();

        service.uploadFile(BUCKET, OBJECT, given, CONTENT_TYPE);

        ArgumentCaptor<PutObjectArgs> sent = ArgumentCaptor.forClass(PutObjectArgs.class);
        verify(client).putObject(sent.capture());
        assertSame(given, sent.getValue().stream());
    }

    @Test
    void uploadCarriesTheContentTypeUnchanged() throws Exception {
        service.uploadFile(BUCKET, OBJECT, bytes(), CONTENT_TYPE);

        ArgumentCaptor<PutObjectArgs> sent = ArgumentCaptor.forClass(PutObjectArgs.class);
        verify(client).putObject(sent.capture());
        assertNotNull(sent.getValue().contentType());
        assertEquals(CONTENT_TYPE, sent.getValue().contentType().toString());
    }

    @Test
    void uploadSendsSizeUnknownAndA10MiBPartWhichIsWhatTheMinio9BumpForcedToBox() throws Exception {
        service.uploadFile(BUCKET, OBJECT, bytes(), CONTENT_TYPE);

        ArgumentCaptor<PutObjectArgs> sent = ArgumentCaptor.forClass(PutObjectArgs.class);
        verify(client).putObject(sent.capture());
        // objectSize -1 means "unknown, work it out from the stream"; partSize 10485760 is a 10 MiB part.
        // Both are Long here because minio 9.0.4 declares stream(InputStream, Long, Long) and carries no
        // primitive overload - the one source line the 8.6.0 -> 9.0.4 bump had to change.
        assertEquals(Long.valueOf(-1L), sent.getValue().objectSize());
        assertEquals(10485760L, sent.getValue().partSize());
    }

    @Test
    void downloadPassesTheBucketAndTheObjectNameThroughUnchangedAndReadsOnce() throws Exception {
        GetObjectResponse answer = mock(GetObjectResponse.class);
        when(client.getObject(any(GetObjectArgs.class))).thenReturn(answer);

        service.downloadFile(BUCKET, OBJECT);

        ArgumentCaptor<GetObjectArgs> sent = ArgumentCaptor.forClass(GetObjectArgs.class);
        verify(client, times(1)).getObject(sent.capture());
        assertEquals(BUCKET, sent.getValue().bucket());
        assertEquals(OBJECT, sent.getValue().object());
    }

    @Test
    void downloadHandsBackTheExactObjectTheClientProducedWithoutWrappingOrCopyingIt() throws Exception {
        GetObjectResponse answer = mock(GetObjectResponse.class);
        when(client.getObject(any(GetObjectArgs.class))).thenReturn(answer);

        // Measured by the first run of this file, not assumed: this wrapper's declared return type is InputStream,
        // and what it hands back is the very object the client produced (GetObjectResponse IS an InputStream).
        InputStream back = service.downloadFile(BUCKET, OBJECT);

        assertSame(answer, back);
    }

    @Test
    void getMinioClientAnswersTheInjectedClientAndNotAnotherOne() {
        assertSame(client, service.getMinioClient());
    }

    @Test
    void aClientFailureAtUploadIsNotSwallowedByThisService() throws Exception {
        when(client.putObject(any(PutObjectArgs.class))).thenThrow(new IllegalStateException("minio refused the write"));

        IllegalStateException back = assertThrows(IllegalStateException.class,
            () -> service.uploadFile(BUCKET, OBJECT, bytes(), CONTENT_TYPE));

        assertEquals("minio refused the write", back.getMessage());
    }

    @Test
    void aClientFailureAtDownloadIsNotSwallowedByThisService() throws Exception {
        when(client.getObject(any(GetObjectArgs.class))).thenThrow(new IllegalStateException("minio refused the read"));

        IllegalStateException back = assertThrows(IllegalStateException.class,
            () -> service.downloadFile(BUCKET, OBJECT));

        assertEquals("minio refused the read", back.getMessage());
        verify(client, never()).putObject(any(PutObjectArgs.class));
    }
}
