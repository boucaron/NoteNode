package com.notenode.backend.service;

import io.minio.*;
import io.minio.errors.ErrorResponseException;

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
        minioClient.putObject(
            PutObjectArgs.builder()
                .bucket(bucket)
                .object(fileName)
                .stream(inputStream, -1, 10485760)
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


    /**
     * Checks if a file exists in MinIO.
     *
     * @param bucket     The bucket name
     * @param fileName   The file name
     * @param strictMode If true, throws an exception on unexpected errors; if false, only returns false on 404.
     * @return true if the file exists, false if not found
     */
    public boolean fileExists(String bucket, String fileName, boolean strictMode) {
        try {
            minioClient.statObject(
                StatObjectArgs.builder()
                    .bucket(bucket)
                    .object(fileName)
                    .build()
            );
            return true;
        } catch (ErrorResponseException e) {
            if (e.response().code() == 404) {
                return false;
            }
            if (strictMode) {
                throw new RuntimeException("Unexpected fileExists MinIO error: " + e.getMessage(), e);
            }
            return false; 
        } catch (Exception e) {            
                throw new RuntimeException("Unexpected fileExists error: " + e.getMessage(), e);                        
        }
    }
}
