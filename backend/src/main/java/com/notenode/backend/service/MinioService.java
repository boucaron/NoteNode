package com.notenode.backend.service;

import com.notenode.backend.config.MinioConfig;

import io.minio.*;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.io.InputStream;

@Service
public class MinioService {
    private final MinioClient minioClient;

    /**
     * NEW 18 Dec 2026 - ROW 2 OF THE OWNER-ORDERED BACKEND FIXES (`config/MinioConfig`): the bucket question, asked
     * HERE because this is the one class of this application that touches an object, and because `MinioConfig` can no
     * longer insist on being answered while the application is still starting. It is a no-op for the shape a test or a
     * hand-built service uses (the one-argument constructor below) and it asks nothing once the answer has come back,
     * so it adds 0 storage verb to a healthy stack and 0 status to a request.
     */
    private final Runnable bucketCheckBeforeUse;

    /** The shape this class has always had from the outside: a client and nothing asked before a call. */
    public MinioService(MinioClient minioClient) {
        this(minioClient, () -> {
        });
    }

    /** The shape Spring builds: the client from `MinioConfig`, and that same setup asked to re-try its bucket check
     *  until it is answered. Chosen explicitly, so a class with two constructors cannot leave the container guessing. */
    @Autowired
    public MinioService(MinioClient minioClient, MinioConfig bucketSetup) {
        this(minioClient, bucketSetup::ensureBucketAvailable);
    }

    private MinioService(MinioClient minioClient, Runnable bucketCheckBeforeUse) {
        this.minioClient = minioClient;
        this.bucketCheckBeforeUse = bucketCheckBeforeUse;
    }

    public MinioClient getMinioClient() {
        return minioClient;
    }

    public void uploadFile(String bucket, String fileName, InputStream inputStream, String contentType) throws Exception {
        // 18 Dec 2026, row 2: asked BEFORE the write, for the reason written on the field above.
        bucketCheckBeforeUse.run();

        // THE ONE SOURCE CHANGE THIS BUMP OWED, and it is a signature change, not a behaviour change:
        // minio 8.6.0 declared PutObjectArgs.Builder.stream(InputStream, long, long) and minio 9.0.4
        // declares stream(InputStream, java.lang.Long, java.lang.Long) - javap over both published jars,
        // and 9.0.4 carries no primitive overload. Java boxes int to Integer and never to Long, so the
        // old `.stream(inputStream, -1, 10485760)` does not compile against 9.0.4. The two numbers are
        // the same values they have always been: objectSize -1 means "size unknown, work it out from
        // the stream", partSize 10485760 means a 10 MiB part. Nothing about the upload moved.
        minioClient.putObject(
            PutObjectArgs.builder()
                .bucket(bucket)
                .object(fileName)
                .stream(inputStream, -1L, 10485760L)
                .contentType(contentType)
                .build()
        );
    }

    public InputStream downloadFile(String bucket, String fileName) throws Exception {
        // 18 Dec 2026, row 2: the same question ahead of the read.
        bucketCheckBeforeUse.run();
        return minioClient.getObject(GetObjectArgs.builder()
                .bucket(bucket)
                .object(fileName)
                .build());
    }

}
