package com.notenode.backend.config;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.test.util.ReflectionTestUtils;

/*
 * NEW 18 Dec 2026 - ROW 2 OF THE OWNER-ORDERED BACKEND FIXES: A SILO THIS APPLICATION CANNOT REACH NO LONGER STOPS
 * THE APPLICATION. The shipped shape was `minioClient()` -> `ensureBucketExists` -> `throw new RuntimeException(...)`,
 * asked inside the bean factory, so an unreachable object store answered as a boot failure: 0 address of this backend
 * started, including the ones that never touch an object, and the outage looked like a broken build.
 *
 * WHAT THIS FILE PROVES, in the order the fix claims it:
 *  1. the bean does NOT throw. The configuration below is the one
 *     `StorageSetupAnswersEveryBucketQuestionItCanAnswerWithoutReachingStorageTest` measured at its own last run and
 *     re-used here on purpose: `minio.url` = `no-scheme-no-host-nothing`, which minio 9.0.4 ACCEPTS at build time and
 *     which fails at the moment storage is asked, with `java.net.UnknownHostException` underneath the shipped
 *     `RuntimeException`. A nonsense host name resolves to nothing on this machine, so 0 socket is opened, 0 credential
 *     is sent, and nothing on this stack - silo on :9000 included - is asked anything. The bean now returns a client.
 *  2. the failure is NAMED, once, at WARN, and the sentence names the bucket it could not check. Read off the appender
 *     attached to this class's own logback logger, not off a guess about the wording - `logback-classic 1.5.38` is on
 *     this suite's classpath through `spring-boot-starter-logging`, re-taken from `target/cp.txt` at this stop.
 *  3. the question is RE-ASKED lazily and stops being asked once it is answered - the lazy half of `ensureBucketAvailable`,
 *     over a mocked client in place of the shipped one, so the create it performs is a create on the mock and not a
 *     write to a live bucket.
 *
 * WHAT THIS FILE DOES NOT PROVE, said rather than left out of the count: nothing about a real MinIO. Whether the
 * bucket really exists, whether a create really lands, and whether the lazily-created bucket is usable by the next
 * upload are live-stack readings, and `StorageSetupAnswersEveryBucketQuestionItCanAnswerWithoutReachingStorageTest`
 * names the same limit at its own last row. The call site of the lazy re-attempt - `service/MinioService` - is proved
 * in `StorageOperationsAskTheBucketSetupOnlyUntilItIsAnsweredTest`, in the service package.
 */
class ABootTimeBucketCheckThatCannotBeAnsweredLeavesTheApplicationRunningTest {

    private static final String BUCKET = "notenodebucket";
    private static final String AN_ENDPOINT_THAT_IS_NOT_AN_ENDPOINT = "no-scheme-no-host-nothing";

    /** The four @Value slots of the shipped class, filled the way application.yaml fills them. 0 real credential: a
     *  client built from these values is never used against storage anywhere in this file. */
    private static MinioConfig configuredWithAnUnreachableEndpoint() {
        MinioConfig config = new MinioConfig();
        ReflectionTestUtils.setField(config, "url", AN_ENDPOINT_THAT_IS_NOT_AN_ENDPOINT);
        ReflectionTestUtils.setField(config, "accessKey", "not-a-key-never-used");
        ReflectionTestUtils.setField(config, "secretKey", "not-a-secret-never-used");
        ReflectionTestUtils.setField(config, "bucket", BUCKET);
        return config;
    }

    /** 1. THE BEAN NO LONGER THROWS, which is the whole of what row 2 asks for at boot. */
    @Test
    void aBootTimeBucketCheckThatCannotBeAnsweredStillBuildsTheClientAndThrowsNothing() {
        MinioClient client = assertDoesNotThrow(configuredWithAnUnreachableEndpoint()::minioClient,
                "row 2 of the owner-ordered fixes: an unreachable silo is a storage outage, not a boot failure");

        assertNotNull(client, "and the caller gets the client it asked for, so the application can start");
    }

    /** 2. THE FAILURE IS SAID OUT LOUD, once, at WARN, with the bucket named in the sentence. */
    @Test
    void theBootTimeFailureIsNamedOnceAtWarnAndNamesTheBucketItCouldNotCheck() {
        Logger appLogger = (Logger) LoggerFactory.getLogger(MinioConfig.class);
        ListAppender<ILoggingEvent> events = new ListAppender<>();
        events.start();
        appLogger.addAppender(events);
        try {
            assertDoesNotThrow(configuredWithAnUnreachableEndpoint()::minioClient);
        } finally {
            appLogger.detachAppender(events);
        }

        List<ILoggingEvent> warnLines = events.list.stream()
                .filter(event -> event.getLevel() == Level.WARN)
                .toList();

        assertEquals(1, warnLines.size(),
                "the startup failure is written ONCE, not once per attempted call: " + formatted(warnLines));
        assertTrue(warnLines.get(0).getFormattedMessage().contains(BUCKET),
                "and the one sentence names the bucket it could not check: " + warnLines.get(0).getFormattedMessage());
        assertTrue(warnLines.get(0).getFormattedMessage().contains("startup"),
                "and it says WHEN it failed, so a red start reads as a storage outage: "
                        + warnLines.get(0).getFormattedMessage());
        assertEquals(1, events.list.stream().filter(event -> event.getLevel() == Level.WARN).count(),
                "and 0 further WARN row is hiding in the appender behind the first one");
    }

    /** 3. THE RE-ATTEMPT IS LAZY AND IT ENDS: asked while the answer is missing, answered, then asked no more. */
    @Test
    void anUnansweredBootTimeCheckIsAskedAgainLaterAndStopsBeingAskedOnceStorageAnswers() throws Exception {
        MinioConfig config = configuredWithAnUnreachableEndpoint();
        MinioClient storage = mock(MinioClient.class);
        // The client the bean would have built, replaced by a mock that answers instead of failing.
        ReflectionTestUtils.setField(config, "clientFromBean", storage);
        when(storage.bucketExists(any(BucketExistsArgs.class)))
                .thenThrow(new RuntimeException("storage did not answer at boot"))
                .thenReturn(Boolean.FALSE);

        assertDoesNotThrow(config::ensureBucketAvailable, "a failed re-attempt throws nothing back to the caller");
        verify(storage, times(1)).bucketExists(any(BucketExistsArgs.class));

        assertDoesNotThrow(config::ensureBucketAvailable);
        verify(storage, times(2)).bucketExists(any(BucketExistsArgs.class));
        // The second question was ANSWERED - the bucket is missing - so the shipped create runs, on the mock.
        verify(storage, times(1)).makeBucket(any(MakeBucketArgs.class));

        assertDoesNotThrow(config::ensureBucketAvailable);
        verify(storage, times(2)).bucketExists(any(BucketExistsArgs.class));
        // Still 2: once the answer has come back, this setup asks its client nothing more.
    }

    private static String formatted(List<ILoggingEvent> events) {
        return events.stream().map(ILoggingEvent::getFormattedMessage).toList().toString();
    }
}
