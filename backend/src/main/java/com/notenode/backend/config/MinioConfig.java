package com.notenode.backend.config;

import io.minio.MinioClient;
import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;


import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Configuration
public class MinioConfig {

    private static final Logger LOGGER = LoggerFactory.getLogger(MinioConfig.class);


    @Value("${minio.url}")
    private String url;

    @Value("${minio.access-key}")
    private String accessKey;

    @Value("${minio.secret-key}")
    private String secretKey;

    @Value("${minio.bucket}")
    private String bucket;

    @Bean
    public MinioClient minioClient() {
        MinioClient minioClient = MinioClient.builder()
                .endpoint(url)
                .credentials(accessKey, secretKey)
                .build();

        ensureBucketExists(minioClient, bucket);    
        return minioClient;            
    }

    public String getBucketName() {
        return bucket;
    }

    private void ensureBucketExists(MinioClient minioClient, String bucketName) {
        try {
            boolean exists = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucketName).build());
            if (!exists) {
                LOGGER.info("MinioConfig setup create missing bucket");
                minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucketName).build());
            } 
            LOGGER.info("MinioConfig setup ok - bucketName = " + bucketName);
        } catch (Exception e) {
            throw new RuntimeException("Error checking or creating bucket: " + bucketName, e);
        }
    }
}
