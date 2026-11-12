package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import javax.sql.DataSource;

import org.hibernate.resource.jdbc.spi.StatementInspector;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import com.notenode.backend.model.NoteAttachmentLink;
import com.notenode.backend.model.NoteAttachmentLinkKey;

/**
 * DOOR A, OPENED 2026-11-12. THE FIRST TEST IN THIS SUITE THAT TALKS TO A REAL POSTGRESQL.
 *
 * WHY THIS FILE EXISTS. Every other repository test here is a mock: a re-read of `backend/src/test` answers
 * 0 USE of `@SpringBootTest` and 0 USE of `@DataJpaTest` (the 26 and 23 grep hits are comments, plus one
 * assertion string at `TagNoteTagAndTheirKeyAreEqualOverEveryFieldTheyCallTheirOwnTest:655`), and
 * `./mvnw -o test` never opens a persistence unit. That is why `NoteAttachmentLinkServiceTest` can pin WHICH
 * statements `syncNote` asks for and WHICH numbers it returns while pinning nothing about what a database does
 * with them. The whole of WP-DB-2 rests on one fact this suite has never touched: `note_attachment` carries
 * `PRIMARY KEY (note_id, sha256_signature)` (`p5_18_attachmentLinksOnNotes.SQL:86-99`), so a pair the table
 * already holds CANNOT be inserted again -- which is exactly why `deleteAllForNote` left and three statements
 * arrived. `docs/DB-SECURITY-PLAN.md` calls this door DOOR A and `docs/LEFTOVERS-PLAN.md` `L1` calls its unpaid
 * KPI half "1 Testcontainers suite". This file is that suite.
 *
 * THREE RUN FACTS CAME WITH OPENING THE DOOR, AND THEY ARE WRITTEN HERE BECAUSE THEY ARE ITS PRICE.
 *  1. `new PostgreSQLContainer<>("postgres:16")` ALONE DOES NOT START under this machine's podman. The first run
 *     failed at container start: `Status 500 ... crun: cannot stat `<id>`/_data`: No such file or directory`,
 *     because the `postgres` image declares a volume and podman's Docker-compatible API reached for an anonymous
 *     volume the rootless store had not laid down. `withTmpFs("/var/lib/postgresql/data")` is what made it start,
 *     and it is the honest shape for a test database anyway: 0 volume outlives this class.
 *  2. The container's own user is NOT `postgres`; it is Testcontainers' default, so the membership grant below
 *     reads `POSTGRES.getUsername()` instead of a typed name. The first attempt wrote `GRANT ... TO postgres` and
 *     PostgreSQL answered `ERROR: role "postgres" does not exist`.
 *  3. The `postgres:16` tag delivered **PostgreSQL 16.15** while this project's live server reads **16.8**: the
 *     pin is the MAJOR, and the minor drift stands as a finding for its own ask.
 *
 * WHAT IT RUNS AGAINST. A `postgres:16` container started by Testcontainers, on the major the owner pinned on
 * 2026-11-12 (`ASK 169`, "yes") to match the live server his own `psql` read as **16.8**
 * (`logs/wp_db_run_order_20261111.md`, STEP 2). The container is the project's own throwaway: its database name,
 * user and password are Testcontainers' defaults, written nowhere in this file, and the container is destroyed
 * when the class finishes. **0 connection to the live `notenode` database is made here, and none can be made
 * here**: the datasource URLs below come from the container, not from `application.yaml`, and
 * `spring.profiles.active` is pinned away from `dev` so the git-ignored `application-dev.yaml` is not even
 * selected by this run.
 *
 * WHAT THIS FILE CANNOT PROVE, SAID BEFORE IT IS BELIEVED.
 *  - The tables are Hibernate's own DDL of the committed mapping (`ddl-auto: create-drop`), NOT `setup/sql`.
 *    Mapping-versus-SQL is pinned elsewhere and stands: `AppliedSqlColumns` plus
 *    `AttachmentLinkColumnsMatchTheSqlFilesThatWereAppliedTest` compare this entity's four fields against
 *    `p5_18_attachmentLinksOnNotes.SQL` and `attachmentActiveFlag.SQL`. What this file adds is behaviour on top
 *    of that mapping, not a second schema reading. It therefore tests no FK, no trigger, no history table and no
 *    `gen_random_uuid()` default -- the mapping declares none of them.
 *  - The narrow role built in the last row is a COPY OF THE SHAPE of `setup/sql/appRole.SQL` (SELECT, INSERT,
 *    UPDATE and no DELETE), created in the container by this test. It is not the live `notenode_app` role and it
 *    says nothing about that role's other grants.
 *  - It runs only when a container API is reachable. Without one Testcontainers skips it with its own named
 *    reason (`disabledWithoutDocker`), and `ASK 172` ruled "B", so `backend/pom.xml` excludes every
 *    `*UnderTestcontainersTest` from the default run: the offline gate and its 911 tests stay container-free.
 *    The ruled way to run it is `-Pcontainer-tests` with `DOCKER_HOST`, `TESTCONTAINERS_HOST_OVERRIDE` and
 *    `TESTCONTAINERS_RYUK_DISABLED` supplied on the command line -- no runtime address lives in this file.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
@TestPropertySource(properties = {
        "spring.profiles.active=containerTest",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.session_factory.statement_inspector="
                + "com.notenode.backend.repository.AttachmentPairAgainstARealPostgresUnderTestcontainersTest$RecordedStatements"
})
class AttachmentPairAgainstARealPostgresUnderTestcontainersTest {

    /** 64 hex characters, the width `sha256_signature` declares (`p5_18:91`, mapping `length = 64`). */
    private static final String SHA_A = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa01";
    private static final String SHA_B = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa02";
    private static final String SHA_NEW = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa03";

    private static final String ROLE_WITHOUT_DELETE = "door_a_no_delete";

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16")
            .withTmpFs(java.util.Map.of("/var/lib/postgresql/data", "rw"));

    @Autowired
    private NoteAttachmentLinkRepository linkRepository;

    @Autowired
    private DataSource dataSource;

    @Autowired
    private jakarta.persistence.EntityManager entityManager;

    @DynamicPropertySource
    static void pointEveryReadAndWriteAtTheContainer(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    /**
     * THE CONSTRAINT THE WHOLE WORKSTREAM RESTS ON, READ OFF THE DATABASE ITSELF. Two statements of the same pair
     * are sent over plain JDBC, with nothing between them: no JPA session, no merge, no Hibernate. The second one
     * must be refused, and refused with the identity SQLState PostgreSQL gives a unique-key refusal -- **23505**,
     * `unique_violation`. The row count behind it answers ONE, because the refusal is the key refusing a second
     * row and not the application noticing first.
     */
    @Test
    void theRealPrimaryKeyRefusesTheSecondInsertOfTheSamePairAndAnswersSqlState23505() throws SQLException {
        UUID noteId = UUID.randomUUID();
        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
            int first = statement.executeUpdate("INSERT INTO note_attachment (note_id, sha256_signature, created_at, active)"
                    + " VALUES ('" + noteId + "', '" + SHA_A + "', now(), true)");
            assertEquals(1, first, "the first write of the pair must land");

            SQLException refusal = assertThrows(SQLException.class,
                    () -> statement.executeUpdate("INSERT INTO note_attachment (note_id, sha256_signature, created_at, active)"
                            + " VALUES ('" + noteId + "', '" + SHA_A + "', now(), true)"),
                    "the pair the key already holds must not be writable a second time");
            assertEquals("23505", refusal.getSQLState(),
                    "the refusal must come from the database as unique_violation, not from the application");

            try (ResultSet count = statement.executeQuery(
                    "SELECT count(*) FROM note_attachment WHERE note_id = '" + noteId + "'")) {
                count.next();
                assertEquals(1, count.getInt(1), "a refused write adds no row");
            }
        }
    }

    /**
     * THE FACT NO MOCK COULD EVER PIN: WHAT HIBERNATE ACTUALLY ISSUES FOR A PAIR THE TABLE ALREADY HOLDS AND THE
     * SESSION HAS FORGOTTEN. The pair is written, then the persistence context is EMPTYED by hand -- the same
     * clearing the shipped `deactivateAllForNote` / `reactivateNamedForNote` carry as
     * `clearAutomatically = true`, which is why the service keeps plain Java values instead of entities
     * (`NoteAttachmentLinkService` step 1). A transient `NoteAttachmentLink` carrying that same pair is then
     * handed to `saveAndFlush`, the call `syncNote`'s `saveAll` makes. What PostgreSQL receives is recorded here:
     * **one UPDATE keyed by `(note_id, sha256_signature)`, no SELECT first, no INSERT at all** -- the key is never
     * asked to refuse anything, the row is changed in place, and the note still holds one pair. That is the
     * behaviour the marked sync leans on and the deleted wipe-and-reinsert sync never had to face, and it is why
     * `saveAll` over a pair the table already holds is not the crash a naked INSERT would be.
     */
    @Test
    void handingHibernateATransientCopyOfAPairTheRealTableAlreadyHoldsUpdatesItInPlaceAndNeverInsertsIt() {
        UUID noteId = UUID.randomUUID();
        linkRepository.saveAndFlush(new NoteAttachmentLink(noteId, SHA_A, OffsetDateTime.now()));

        entityManager.clear();
        RecordedStatements.clear();
        NoteAttachmentLink copy = new NoteAttachmentLink(noteId, SHA_A, OffsetDateTime.now());
        linkRepository.saveAndFlush(copy);
        List<String> issued = RecordedStatements.statements();

        long inserts = issued.stream().filter(sql -> sql.toLowerCase().startsWith("insert into note_attachment"))
                .count();
        long updates = issued.stream().filter(sql -> sql.toLowerCase().startsWith("update note_attachment"))
                .count();

        assertEquals(0, inserts,
                "a pair the real table already holds must not arrive a second time as a new row: " + issued);
        assertEquals(1, updates, "the pair already held is UPDATED in place, exactly once: " + issued);
        assertEquals(1, linkRepository.findByNoteId(noteId).size(), "one pair, not two");

        NoteAttachmentLink held = linkRepository.findById(new NoteAttachmentLinkKey(noteId, SHA_A)).orElseThrow();
        assertNotNull(held.getCreatedAt(), "the surviving row keeps its own created_at column");
        assertTrue(held.isActive(), "a pair written active is read back active");
    }

    /**
     * THE THREE SHIPPED STATEMENTS, RUN IN ORDER AGAINST A REAL POSTGRES, WITH THEIR REAL ROW COUNTS.
     * `findByNoteId` then `deactivateAllForNote` then `reactivateNamedForNote` -- the trio that replaced
     * `deleteAllForNote` -- over two pairs, reviving one of them. The measured answer is the shape WP-DB-2 was
     * designed to produce: two rows MARKED, one pair REVIVED, **two UPDATE statements and zero INSERT** between
     * the marks and the revive, and both pairs still in the table afterwards, one active and one marked. Nothing
     * is removed, because under the owner's `T1` ruling a marked pair is kept (`docs/DB-SECURITY-PLAN.md`
     * section 1 and section 5).
     */
    @Test
    void theThreeStatementsThatReplacedTheDeleteRunAgainstARealPostgresInTheirRuledOrder() {
        UUID noteId = UUID.randomUUID();
        RecordedStatements.clear();
        linkRepository.saveAll(List.of(
                new NoteAttachmentLink(noteId, SHA_A, OffsetDateTime.now()),
                new NoteAttachmentLink(noteId, SHA_B, OffsetDateTime.now())));
        linkRepository.flush();
        List<String> arrival = RecordedStatements.statements();
        assertEquals(2, arrival.stream().filter(sql -> sql.toLowerCase().startsWith("insert into note_attachment"))
                .count(), "a pair the table has never held DOES arrive as an INSERT: " + arrival);
        assertEquals(2, linkRepository.findByNoteId(noteId).size(), "two pairs start live");

        RecordedStatements.clear();
        int marked = linkRepository.deactivateAllForNote(noteId);
        int revived = linkRepository.reactivateNamedForNote(noteId, Set.of(SHA_A));
        List<String> issued = RecordedStatements.statements();

        assertEquals(2, marked, "both pairs of this note are marked by the blanket UPDATE");
        assertEquals(1, revived, "only the named pair is revived");

        long updates = issued.stream().filter(sql -> sql.toLowerCase().startsWith("update note_attachment"))
                .count();
        long inserts = issued.stream().filter(sql -> sql.toLowerCase().startsWith("insert into note_attachment"))
                .count();
        assertEquals(2, updates, "the trio is two UPDATE statements in this window: " + issued);
        assertEquals(0, inserts, "marking and reviving writes no new pair: " + issued);

        List<NoteAttachmentLink> after = linkRepository.findByNoteId(noteId);
        assertEquals(2, after.size(), "T1 keeps marked rows: both pairs are still in the table");
        assertEquals(1, after.stream().filter(NoteAttachmentLink::isActive).count(), "one live pair, one marked pair");
    }

    /**
     * THE SECURITY HALF, PROVEN BY A REFUSAL INSTEAD OF BY A GRANT READING. A role is created in the container in
     * the shape `setup/sql/appRole.SQL` grants -- USAGE on the schema, SELECT, INSERT and UPDATE on the tables,
     * and deliberately NO DELETE -- and the same connection then `SET LOCAL ROLE` to it, so the statements that
     * follow are checked against that role's privileges and not against the container's superuser. The read is
     * allowed. The DELETE is refused with **42501**, `insufficient_privilege`. That is LONG-TERM 2 of
     * `docs/DB-SECURITY-PLAN.md` read as behaviour: a database that refuses the delete, not a convention that
     * avoids it. `SET LOCAL ROLE` is chosen over a second login so that 0 password value is written in this file:
     * PostgreSQL 15 and later check privileges against the CURRENT role, which is what makes the refusal real.
     */
    @Test
    void theRealDatabaseRefusesADeleteForARoleThatHoldsOnlySelectInsertAndUpdate() throws SQLException {
        UUID noteId = UUID.randomUUID();
        try (Connection connection = dataSource.getConnection()) {
            connection.setAutoCommit(false);
            try (Statement statement = connection.createStatement()) {
                statement.executeUpdate("INSERT INTO note_attachment (note_id, sha256_signature, created_at, active)"
                        + " VALUES ('" + noteId + "', '" + SHA_NEW + "', now(), true)");

                statement.execute("CREATE ROLE " + ROLE_WITHOUT_DELETE + " NOLOGIN");
                statement.execute("GRANT " + ROLE_WITHOUT_DELETE + " TO " + POSTGRES.getUsername());
                statement.execute("GRANT USAGE ON SCHEMA public TO " + ROLE_WITHOUT_DELETE);
                statement.execute("GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO " + ROLE_WITHOUT_DELETE);

                statement.execute("SET LOCAL ROLE " + ROLE_WITHOUT_DELETE);

                try (ResultSet readable = statement.executeQuery(
                        "SELECT count(*) FROM note_attachment WHERE note_id = '" + noteId + "'")) {
                    readable.next();
                    assertEquals(1, readable.getInt(1),
                            "the read half of this role's grant list must work, or the refusal below proves nothing");
                }

                SQLException refusal = assertThrows(SQLException.class,
                        () -> statement.executeUpdate("DELETE FROM note_attachment WHERE note_id = '" + noteId + "'"),
                        "a role with no DELETE grant must be refused by the database, not by convention");
                assertEquals("42501", refusal.getSQLState(),
                        "the refusal must be PostgreSQL's insufficient_privilege: " + refusal.getMessage());
            } finally {
                connection.rollback();
            }
        }
    }

    /** Statements Hibernate issued, collected for the two rows above. `ASK 172`'s "B" keeps this class out of the
     * default run, so this recorder stays a test-only device and never sits in front of a production session. */
    public static class RecordedStatements implements StatementInspector {

        private static final List<String> SEEN = new ArrayList<>();

        @Override
        public String inspect(String sql) {
            SEEN.add(sql);
            return sql;
        }

        static void clear() {
            SEEN.clear();
        }

        static List<String> statements() {
            return new ArrayList<>(SEEN);
        }
    }
}
