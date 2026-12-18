package com.notenode.backend.service;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.InputStream;

import io.minio.BucketExistsArgs;
import io.minio.GetObjectArgs;
import io.minio.GetObjectResponse;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.notenode.backend.config.MinioConfig;

/*
 * NEW 18 Dec 2026 - ROW 2 OF THE OWNER-ORDERED BACKEND FIXES: WHERE THE BUCKET QUESTION IS RE-ASKED.
 * `config/MinioConfig` stopped throwing at boot (proved in `ABootTimeBucketCheckThatCannotBeAnsweredLeavesTheApplicationRunningTest`,
 * config package). The other half of that fix is a re-attempt, and this class is the place it can be proved: this is
 * the one class of the application that touches an object - `AttachmentManagerService` reaches MinIO through it and
 * `NoteAttachmentController` reaches `AttachmentManagerService` - so bucket presence matters exactly here and nowhere
 * else, and a call that needs the bucket is the honest moment to ask for it.
 *
 * THE THREE THINGS THIS FILE KEEPS APART, one row each:
 *  1. THE SHAPE SPRING BUILDS (`new MinioService(client, minioConfig)`), the row that carries the real wiring: the
 *     setup is asked, and it is asked ONCE while its answer is missing, not once per operation.
 *  2. THE SHAPE A TEST OR A HAND-BUILT SERVICE BUILDS (`new MinioService(client)`), which is what `MinioServiceTest`
 *     uses: the hook is a no-op there, so that file's pinned rule - one `putObject`, never a read, "no peek-first, no
 *     stat-then-write, no retry loop hidden in the service" - still holds literally for that shape, and this row is
 *     what says so instead of leaving it to be assumed.
 *  3. THE END OF THE ASKING: once the answer has come back, 0 further question on either verb. A healthy stack pays
 *     one bucket question per process, not one per upload.
 *
 * WHY THE STATUS OF A REQUEST CANNOT MOVE HERE. A failed re-attempt is a WARN inside `MinioConfig` and throws nothing
 * (proved in the config file above), so the operation goes on to the same client call it always made, and a bucket
 * that is not there or a silo that is not reachable is still reported by `NoteAttachmentController` as it is today -
 * 500 "Upload failed: ..." on the upload half, `StorageFailureException` (500) on the download half. What this file
 * can show offline is the ADDITION and only the addition: `makeBucket` running at the operation instead of at a boot
 * that no longer runs. 0 MinIO is contacted here, and no status of any address is measured or claimed.
 */
class StorageOperationsAskTheBucketSetupOnlyUntilItIsAnsweredTest {

    private static final String BUCKET = "notenodebucket";
    private static final String OBJECT =
            "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";

    private static InputStream bytes() {
        return new ByteArrayInputStream("a small stand-in for an uploaded file".getBytes());
    }

    /** A `MinioConfig` configured the way application.yaml configures it, with its storage question answered by the
     *  SAME mock the service under test holds - so every MinIO verb this run produces is on one verifiable mock. */
    private static MinioConfig setupAskingThe(MinioClient storage) {
        MinioConfig config = new MinioConfig();
        ReflectionTestUtils.setField(config, "url", "http://minio.invalid-never-contacted:9000");
        ReflectionTestUtils.setField(config, "accessKey", "not-a-key-never-used");
        ReflectionTestUtils.setField(config, "secretKey", "not-a-secret-never-used");
        ReflectionTestUtils.setField(config, "bucket", BUCKET);
        ReflectionTestUtils.setField(config, "clientFromBean", storage);
        return config;
    }

    @Test
    void theWiredShapeAsksTheSetupOnceWhileTheBucketAnswerIsMissingAndNotOncePerOperation() throws Exception {
        MinioClient storage = mock(MinioClient.class);
        when(storage.bucketExists(any(BucketExistsArgs.class))).thenReturn(Boolean.TRUE);
        MinioService service = new MinioService(storage, setupAskingThe(storage));

        service.uploadFile(BUCKET, OBJECT, bytes(), "image/png");
        GetObjectResponse answer = mock(GetObjectResponse.class);
        when(storage.getObject(any(GetObjectArgs.class))).thenReturn(answer);
        service.downloadFile(BUCKET, OBJECT);
        service.uploadFile(BUCKET, OBJECT, bytes(), "image/png");

        verify(storage, times(1)).bucketExists(any(BucketExistsArgs.class));
        verify(storage, times(2)).putObject(any(PutObjectArgs.class));
        verify(storage, times(1)).getObject(any(GetObjectArgs.class));
        verify(storage, never()).makeBucket(any(MakeBucketArgs.class));
    }

    @Test
    void aBucketThatTurnsOutToBeMissingIsCreatedAtTheOperationThatNeededIt() throws Exception {
        MinioClient storage = mock(MinioClient.class);
        when(storage.bucketExists(any(BucketExistsArgs.class))).thenReturn(Boolean.FALSE);
        MinioService service = new MinioService(storage, setupAskingThe(storage));

        service.uploadFile(BUCKET, OBJECT, bytes(), "image/png");

        // The shipped create, running where the bucket is actually needed instead of at a boot that no longer blocks.
        verify(storage, times(1)).makeBucket(any(MakeBucketArgs.class));
        verify(storage, times(1)).putObject(any(PutObjectArgs.class));
    }

    @Test
    void theOneArgumentShapeAsksNothingAtAllBeforeItsStorageCall() throws Exception {
        MinioClient storage = mock(MinioClient.class);
        MinioService service = new MinioService(storage);

        service.uploadFile(BUCKET, OBJECT, bytes(), "image/png");
        service.downloadFile(BUCKET, OBJECT);

        verify(storage, never()).bucketExists(any(BucketExistsArgs.class));
        verify(storage, never()).makeBucket(any(MakeBucketArgs.class));
        verify(storage, times(1)).putObject(any(PutObjectArgs.class));
    }

    @Test
    void aSetupThatHasAlreadyAnsweredIsNotAskedAgainByALaterOperation() throws Exception {
        MinioClient storage = mock(MinioClient.class);
        when(storage.bucketExists(any(BucketExistsArgs.class))).thenReturn(Boolean.FALSE);
        MinioService service = new MinioService(storage, setupAskingThe(storage));

        service.uploadFile(BUCKET, OBJECT, bytes(), "image/png");
        service.uploadFile(BUCKET, OBJECT, bytes(), "image/png");
        service.downloadFile(BUCKET, OBJECT);

        verify(storage, times(1)).bucketExists(any(BucketExistsArgs.class));
        verify(storage, times(1)).makeBucket(any(MakeBucketArgs.class));
    }

    /** The wiring itself, read rather than assumed: the hook is that SAME setup's own re-attempt. */
    @Test
    void theWiredShapeHoldsTheClientItWasGivenAndTheSetupItWasGiven() {
        MinioClient storage = mock(MinioClient.class);
        MinioConfig config = setupAskingThe(storage);

        assertSame(storage, new MinioService(storage, config).getMinioClient());
        assertNotNull(config.getBucketName());
    }
}
