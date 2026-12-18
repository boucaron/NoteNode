package com.notenode.backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;

import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.test.util.ReflectionTestUtils;

/*
 * ASK 92 ruled by the owner's words "Cover the whole thing now" (2026-11-05): THE STORAGE SETUP HALF OF THE BACKEND
 * IS EXECUTED FOR THE FIRST TIME - UP TO THE LINE WHERE THE SHIPPED CODE WOULD CONTACT STORAGE, AND NO FURTHER.
 * Row L1 of docs/LEFTOVERS-PLAN.md.
 *
 * WHY IT WAS ZERO. `MinioConfig` measured **0 of 18 lines and 0 of 2 branches** in the JaCoCo baseline (plan section
 * 9) and still **0 of 18** after `ASK 91` (section 10) - the only class in `config` the filter-chain test did not
 * reach. Its uncovered code is the whole of its purpose: build a MinIO client, ask whether the bucket exists, create
 * it when it does not, and refuse loudly when the question cannot be answered. Nothing about that is reachable
 * without a storage endpoint, and a storage endpoint is part of the live stack: silo is running on `:9000` (pid
 * 34240) right now, and the honest rule of this session is that a test does not contact it - checking a bucket is a
 * read of live storage and creating one is a WRITE to it, which is an act on the owner's word and not a side effect
 * of a test run.
 *
 * SO THIS FILE PROVES THE DECISIONS AND NOT THE CONNECTION. `ensureBucketExists` is the shipped private method and it
 * is called here through `ReflectionTestUtils`, with a MOCKED `MinioClient` standing where the real one would be. All
 * three of its answers are therefore executed: the bucket is there (nothing is created), the bucket is missing (it is
 * created), and the question cannot be answered (the refusal the shipped code writes, with the bucket name in it).
 * `getBucketName` is the accessor every reader of the bucket name goes through. The bean method `minioClient()` is
 * run only over a configuration that cannot be a storage endpoint at all, so that its first half - the client
 * builder - is executed and the refusal is the shipped one. What remains uncovered after this file is named in its
 * last test, in the open, instead of being quietly left out of the count: the two lines that RETURN a client after
 * a successful storage answer, and the call that ASKS storage the question, need a reachable MinIO and belong to a
 * live-stack reading the owner authorises, not to this suite.
 */
/*
 * DATED AMENDMENT, 18 Dec 2026 - ROW 2 OF THE OWNER-ORDERED BACKEND FIXES (`config/MinioConfig`). The wording above
 * stands exactly as committed and this block records what moved beside it (G40 / G50: a committed record is not
 * retyped). `minioClient()` no longer hands the shipped `RuntimeException` to its caller: the bucket question is still
 * asked in the same place and `ensureBucketExists` still throws it, but `MinioConfig.attemptBucketCheck`
 * catches it, writes ONE WARN naming the bucket, and returns the client - which is what the re-pointed row below now
 * pins. The class also carries a lazy re-attempt, `ensureBucketAvailable`, whose call site is proved in
 * `service/StorageOperationsAskTheBucketSetupOnlyUntilItIsAnsweredTest`. The two lines this file's last row names as
 * unreachable offline - the `return` after storage ANSWERED, and the shipped client's own `bucketExists` call - stay
 * unreachable for the same reason it gives; the first of them is now reached on the UNANSWERED path as well.
 */
class StorageSetupAnswersEveryBucketQuestionItCanAnswerWithoutReachingStorageTest {

    private static final String BUCKET = "notenodebucket";

    private static MinioConfig configuredTheWayTheYamlConfiguresIt() {
        MinioConfig config = new MinioConfig();
        // The four @Value slots of the shipped class, filled the way application.yaml fills them (minio.url,
        // minio.access-key, minio.secret-key, minio.bucket). No secret is written here: the values are placeholders
        // that never leave this process, because no client built in this file is ever used against storage.
        ReflectionTestUtils.setField(config, "url", "http://minio.invalid-never-contacted:9000");
        ReflectionTestUtils.setField(config, "accessKey", "not-a-key-never-used");
        ReflectionTestUtils.setField(config, "secretKey", "not-a-secret-never-used");
        ReflectionTestUtils.setField(config, "bucket", BUCKET);
        return config;
    }

    @Test
    void anExistingBucketIsLeftAloneAMissingBucketIsCreatedAndEitherWayTheSetupSaysWhichOneItFound() throws Exception {
        MinioClient existing = mock(MinioClient.class);
        when(existing.bucketExists(any(BucketExistsArgs.class))).thenReturn(Boolean.TRUE);

        ReflectionTestUtils.invokeMethod(configuredTheWayTheYamlConfiguresIt(), "ensureBucketExists", existing, BUCKET);

        verify(existing).bucketExists(any(BucketExistsArgs.class));
        verify(existing, never()).makeBucket(any(MakeBucketArgs.class));
        // The branch JaCoCo measured as never taken: the exists answer true, so nothing is created.

        MinioClient missing = mock(MinioClient.class);
        when(missing.bucketExists(any(BucketExistsArgs.class))).thenReturn(Boolean.FALSE);

        ReflectionTestUtils.invokeMethod(configuredTheWayTheYamlConfiguresIt(), "ensureBucketExists", missing, BUCKET);

        verify(missing).bucketExists(any(BucketExistsArgs.class));
        verify(missing).makeBucket(any(MakeBucketArgs.class));
        // The other half of the same branch: the bucket is not there, so the setup creates it. That write goes to the
        // mock here; against the shipped stack it is a write to MinIO, which is why the mock stands in.
    }

    @Test
    void aBucketQuestionThatCannotBeAnsweredIsRefusedWithTheBucketNameInTheSentenceItRefuses() throws Exception {
        // MEASURED AT THE FIRST COMPILE OF THIS FILE (G19): `javap` over minio-9.0.4.jar answers
        // `public boolean bucketExists(io.minio.BucketExistsArgs) throws io.minio.errors.MinioException`, so naming
        // that method inside `when(...)` is a call to a method that declares a checked exception - the compiler
        // refused this method with "unreported exception io.minio.errors.MinioException; must be caught or declared
        // to be thrown" until the test method declared it. The mock never throws it; the refusal asserted below is
        // the shipped RuntimeException that MinioConfig writes around any failure.
        MinioClient unreachable = mock(MinioClient.class);
        when(unreachable.bucketExists(any(BucketExistsArgs.class)))
                .thenThrow(new RuntimeException("storage did not answer"));

        RuntimeException refusal = assertThrows(RuntimeException.class, () -> ReflectionTestUtils
                .invokeMethod(configuredTheWayTheYamlConfiguresIt(), "ensureBucketExists", unreachable, BUCKET));

        assertTrue(refusal.getMessage().contains(BUCKET),
                "the shipped refusal names the bucket it could not check or create: " + refusal.getMessage());
        assertTrue(refusal.getCause() != null, "and it keeps the reason underneath it");
    }

    @Test
    void theBucketNameEveryReaderUsesComesOutOfTheConfigurationAndNotOutOfAnywhereElse() {
        assertEquals(BUCKET, configuredTheWayTheYamlConfiguresIt().getBucketName(),
                "one place spells the bucket name; the upload, the download and the removal all read it from here");
    }

    @Test
    void aConfigurationThatCouldNeverBeAStorageEndpointBuildsTheClientAndRefusesNothingToItsCaller() throws Exception {
        MinioConfig misconfigured = new MinioConfig();
        ReflectionTestUtils.setField(misconfigured, "url", "no-scheme-no-host-nothing");
        ReflectionTestUtils.setField(misconfigured, "accessKey", "not-a-key-never-used");
        ReflectionTestUtils.setField(misconfigured, "secretKey", "not-a-secret-never-used");
        ReflectionTestUtils.setField(misconfigured, "bucket", BUCKET);

        // MEASURED AT THE FIRST RUN OF THIS FILE, and the first draft of this line was WRONG (G19). The draft asserted
        // `IllegalArgumentException`, on the guess that MinIO's builder refuses an endpoint string that is not an
        // endpoint; the run answered "Unexpected exception type thrown, expected: <java.lang.IllegalArgumentException>
        // but was: <java.lang.RuntimeException>" (log p7_r122). The measured answer, in order: minio 9.0.4 ACCEPTS the
        // string, the bean runs on to `ensureBucketExists`, `MinioClient.bucketExists` fails, and what reaches the
        // caller is the shipped refusal - RuntimeException "Error checking or creating bucket: notenodebucket"
        // (MinioConfig line 57), caused by IllegalStateException caused by java.net.UnknownHostException: No such host
        // is known (no-scheme-no-host-nothing). Two things follow, and both are worth saying rather than pinning a
        // tidier shape: (1) `MinioConfig` has NO guard of its own on `minio.url` - a wrong endpoint is discovered when
        // storage is asked and not when the client is built, which is why a mis-set url arrives as a boot failure; and
        // (2) NOTHING EXTERNAL WAS CONTACTED to measure this - the host name resolves to nothing on this machine, so
        // no socket was opened and nothing on this stack, silo on :9000 (pid 34240) included, was asked anything.
        // RE-POINTED 18 Dec 2026, ROW 2 OF THE OWNER-ORDERED BACKEND FIXES - the measurement the commented block
        // above took stands as committed, and this is what the same run answers after the fix: minio 9.0.4 still
        // ACCEPTS the string, the bean still runs on to the bucket question, `MinioClient.bucketExists` still fails
        // with the same `UnknownHostException` underneath, and what reaches the CALLER is now nothing at all - the
        // shipped `RuntimeException` is caught inside `MinioConfig` and written as one WARN. The shipped refusal
        // itself is still thrown by `ensureBucketExists`, and the row above this one still pins it.
        MinioClient client = assertDoesNotThrow(misconfigured::minioClient,
                "row 2: an unreachable storage is a WARN, not a boot failure - the application starts");
        assertNotNull(client, "and the caller gets the client it asked for");
    }

    @Test
    void whatThisFileDeliberatelyDoesNotCoverIsNamedHereRatherThanLeftOutOfTheCount() {
        // TWO things in MinioConfig stay uncovered after this file, and both for the same reason: they need a
        // reachable MinIO. (1) `return minioClient;` - the normal end of the bean, which is only reached after
        // ensureBucketExists has been ANSWERED by storage. (2) The `minioClient.bucketExists(...)` call made on the
        // SHIPPED client rather than a mock. Silo is running on :9000 (pid 34240) at this stop; asking it the
        // question is a read of live storage and, when the bucket is missing, a write to it - an act on the owner's
        // word, never a side effect of ./mvnw -o test. The number in plan section 12 says so in the open.
        //
        // THE MEASURED RESULT OF THIS FILE ON MinioConfig, read out of target/site/jacoco/jacoco.csv after
        // ./mvnw -o verify at this act (it replaced the guess this draft first carried, and the first draft's own
        // claim about the two lines needed correcting): 16 of its 18 LINES and 2 of its 2 BRANCHES, where plan
        // sections 9 and 10 measured 0 of 18 and 0 of 2. The two that stay are line 40
        // `ensureBucketExists(minioClient, bucket)` on the SHIPPED client - the test above DOES run that call, and
        // JaCoCo counts a line whose call threw as not executed - and line 41 `return minioClient;`, reached only
        // when storage ANSWERS.
        //
        // WHAT THIS TEST ASSERTS INSTEAD OF A PLACEHOLDER, because "recorded rather than hidden" must say something
        // measurable: the shipped class guards NOTHING of its own, which is why those two lines cannot be reached
        // offline. Measured over `MinioConfig.class.getDeclaredMethods()`: exactly ONE method carries @Bean, and it is
        // `minioClient`; NO method of the class validates its configuration; and a `MinioConfig` that has not been
        // configured names no bucket at all. A wrong `minio.url` is therefore discovered by `MinioClient` when
        // storage is asked - as the test above measured, an UnknownHostException inside the shipped RuntimeException -
        // and not by this class before it.
        List<Method> beanMethods = Arrays.stream(MinioConfig.class.getDeclaredMethods())
                .filter(method -> method.isAnnotationPresent(Bean.class))
                .toList();
        assertEquals(1, beanMethods.size(), "MinioConfig declares exactly one @Bean method");
        assertEquals("minioClient", beanMethods.get(0).getName(),
                "and it is the client - the bucket name and the private ensureBucketExists beside it are not beans");
        assertTrue(Arrays.stream(MinioConfig.class.getDeclaredMethods())
                .noneMatch(method -> method.getName().toLowerCase().contains("validat")),
                "measured: the class carries no guard of its own, so nothing can refuse a bad endpoint before storage is asked");
        assertTrue(new MinioConfig().getBucketName() == null,
                "and an unconfigured MinioConfig names no bucket: the name arrives from minio.bucket in the YAML and nowhere else");
    }
}
