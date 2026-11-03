package com.notenode.backend.service;

import io.minio.*;

import org.springframework.stereotype.Service;
import java.io.InputStream;

@Service
public class MinioService {
    private final MinioClient minioClient;

    public MinioService(MinioClient minioClient) {
        this.minioClient = minioClient;
    }

    public MinioClient getMinioClient() {
        return minioClient;
    }

    public void uploadFile(String bucket, String fileName, InputStream inputStream, String contentType) throws Exception {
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
        return minioClient.getObject(GetObjectArgs.builder()
                .bucket(bucket)
                .object(fileName)
                .build());
    }

}
