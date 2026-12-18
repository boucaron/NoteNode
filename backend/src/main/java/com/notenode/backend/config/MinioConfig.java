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

    /**
     * NEW 18 Dec 2026 - ROW 2 OF THE OWNER-ORDERED BACKEND FIXES: THE TWO FIELDS THE DECOUPLING NEEDS, and what each
     * is for. `clientFromBean` is the client this class built, kept so a later attempt asks the SAME client the bean
     * built and not a second one. `bucketAnswered` is false until a bucket question has been ANSWERED - asked and
     * answered, not merely asked - and it is what makes the re-attempt lazy: one question while the answer is missing,
     * none after it arrives.
     *
     * WHAT THE BEAN DID BEFORE THIS, read whole first (`minioClient()` below, and `ensureBucketExists` at the bottom
     * of this file): the bucket question was asked INSIDE the bean factory and any failure was wrapped in a
     * `RuntimeException`, so an unreachable silo stopped the whole application from starting - a storage outage was
     * indistinguishable from a broken build, and every address of this backend, the ones that touch no object at all,
     * went down with it.
     *
     * WHAT IT DOES NOW, minimal and only that: the question is still asked at the same place and in the same way, but
     * the failure is no longer thrown. It is written ONCE as a WARN naming what could not be answered, and the client
     * is returned. `ensureBucketAvailable()` is the lazy re-attempt; its call site is `service/MinioService`, the one
     * class of this application that touches an object, so the question is re-asked where bucket presence actually
     * matters and never anywhere else.
     *
     * WHY THAT KEEPS EVERY REQUEST-LEVEL STATUS AS IT IS, taken from the paths rather than assumed: a missing bucket
     * or an unreachable silo already arrives at `NoteAttachmentController` as a thrown client call, and those paths
     * already answer it - `uploadAttachment` catches it as a 500 "Upload failed: ..." and `downloadAttachment` re-raises
     * it as `StorageFailureException`, which `ApiProblemAdvice` answers as 500. A failed re-attempt here THROWS
     * NOTHING, so the operation continues to the same client call and the same status it answers today; what changes
     * is that a bucket which appears later (a silo started after this application) is created on the next operation
     * instead of needing a restart.
     */
    private MinioClient clientFromBean;

    private volatile boolean bucketAnswered;

    @Bean
    public MinioClient minioClient() {
        MinioClient minioClient = MinioClient.builder()
                .endpoint(url)
                .credentials(accessKey, secretKey)
                .build();

        // 18 Dec 2026, row 2: the same question, the same place, 0 throw. See the two fields above.
        this.clientFromBean = minioClient;
        attemptBucketCheck("startup");
        return minioClient;
    }

    /**
     * THE LAZY RE-ATTEMPT, asked by `service/MinioService` ahead of an object operation and asked NO further once the
     * answer has come back. It never throws: a failure here is the same storage outage the operation itself is about
     * to report, and reporting it twice, one of them as a boot failure, is what row 2 closes.
     */
    public void ensureBucketAvailable() {
        if (bucketAnswered) {
            return;
        }
        attemptBucketCheck("request");
    }

    private void attemptBucketCheck(String when) {
        try {
            ensureBucketExists(clientFromBean, bucket);
            this.bucketAnswered = true;
        } catch (Exception storageDidNotAnswer) {
            // The shipped refusal of `ensureBucketExists`, caught instead of carried out of the bean factory.
            LOGGER.warn("MinioConfig {} bucket check failed - bucketName = {} - reason = {} ({}). The application is "
                            + "NOT stopped: the check is re-asked ahead of the next object operation.",
                    when, bucket, storageDidNotAnswer.getMessage(), storageDidNotAnswer.getClass().getName());
        }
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
