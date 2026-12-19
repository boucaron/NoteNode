package com.notenode.backend.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import javax.sql.DataSource;

import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.api.function.Executable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.images.builder.Transferable;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.MountableFile;

import com.notenode.backend.model.NoteNode;

/**
 * DOOR A, THE SECOND HALF, OPENED 2026-11-12 ON THE OWNER'S WORD VERBATIM "We fix that immediatly".
 *
 * WHAT THIS FILE IS FOR. `AttachmentPairAgainstARealPostgresUnderTestcontainersTest` (the first half of DOOR A, opened
 * the day before) builds its tables out of HIBERNATE'S OWN DDL (`ddl-auto: create-drop`) and says so in its own header:
 * "It therefore tests no FK, no trigger, no history table and no `gen_random_uuid()` default -- the mapping declares
 * none of them." Everything this application leans on that is NOT in the mapping -- the six history triggers, the two
 * tag refusals, the `search_vector` trigger and its GIN index, the recursive tree walk, the composite per-owner parent
 * keys `p5_28` wrote, the ten foreign keys, the NOT NULL half `p5_22` / `p5_24` / `p5_26` / `p5_27` / `p5_28` set --
 * has never once been run against a real Postgres by this suite. This file builds the schema the way the project
 * itself builds it: by running THIS REPOSITORY'S OWN `setup/sql` chain, in `setup/sql/script.bat`'s own order, into a
 * throwaway `postgres:16`, and then reading what that chain produced.
 *
 * THE LINE THAT MADE IT POSSIBLE, MEASURED OUTSIDE THIS FILE FIRST AND REPEATED HERE. The same chain was applied twice
 * to a disposable container before this class was written (`C:/msys64/tmp/p8_r1430_seed_probe.sh`, then
 * `.../p8_r1435_seed_probe2.sh`). The first take stopped at `psql:02-user.SQL:9: ERROR: database "notenode" does not
 * exist`, because that probe named its own database `notenode_scratch` while `setup/sql/user.SQL:9` is
 * `GRANT CONNECT ON DATABASE notenode TO notenode;` and `setup/sql/script.bat:17` creates that database FIRST. The
 * second take named the database `notenode` and answered 22 APPLY lines, 0 ERROR line, `ALL_FILES_APPLIED`.
 * `withDatabaseName("notenode")` below is that one line.
 *
 * WHAT THE CHAIN IS, TAKEN OUT OF THE OWNER'S OWN SCRIPT AND NOT INVENTED. `chainOrderOf` reads
 * `setup/sql/script.bat`, keeps the lines that start with `psql`, pulls each `-f <name>.SQL` out of them IN FILE ORDER
 * and refuses, by name, if the count is not the 22 it was when this file was written. A later hand that adds a step to
 * `script.bat` meets a named refusal here, and not a schema built in a different order from the owner's.
 *
 * WHAT LANDS IN THE CONTAINER, AND WHERE. The 22 files are copied under `/seed/sql/`, which the image's init
 * directory does NOT scan -- so nothing runs in Postgres' own alphabetical pass -- and ONE wrapper
 * `/docker-entrypoint-initdb.d/00-apply-project-sql.sh` walks `/seed/sql` in order and applies each file with
 * `psql -v ON_ERROR_STOP=1`, which is what `script.bat` does NOT carry (measured at `ASK 195`: 0 `ON_ERROR_STOP` in
 * that file, so run the owner's way a mistake prints a red line and still exits 0). Here a red line stops the
 * container and the run says so.
 *
 * 0 CREDENTIAL IS IN THIS FILE. `setup/sql/user.SQL:6` needs `:notenode_password` and `setup/sql/appRole.SQL:88`
 * needs `:notenode_app_password`. The wrapper makes both inside the container from `/dev/urandom` and prints neither.
 * The container's own superuser and its password are Testcontainers' defaults, read through `getUsername()` /
 * `getPassword()` and typed nowhere here. `spring.profiles.active` is pinned away from `dev`, so the git-ignored
 * `application-dev.yaml` is not even selected by this run, and 0 connection to either LIVE database (the native
 * postgres or the stack's seeded `notenode`) is made or possible from here.
 *
 * THE ONE NAME THIS FILE DOES TYPE IS THE ROLE NAME `postgres`, AND THE CHAIN TYPES IT FIRST. Run in
 * `script.bat`'s order, the chain carries **16 `... OWNER TO postgres` statements** (11 in `createSchema.SQL`, 2 in
 * `p8_30_tagsAndTheirLinks.SQL`, 2 in `p8_31_noteTagOwnerMatchAndTheFiveTagCap.SQL`, 1 in
 * `p8_34_activeFlagOnTagLinks.SQL`) and **2 `ALTER DEFAULT PRIVILEGES FOR ROLE postgres`** in `appRole.SQL` -- 18
 * statements naming that role, 0 comment lines counted. A container whose superuser is Testcontainers' default `test`
 * refuses the first of them with `role "postgres" does not exist`. `withUsername("postgres")` names the image's OWN
 * default superuser; it is a role name the SQL files already carry, and 0 password value comes with it.
 *
 * `ddl-auto` IS `validate` HERE, AND THAT IS THE POINT. The first half of DOOR A could not compare this suite's
 * mapping against the SQL that was actually applied. Here Hibernate refuses at boot if the chain's DDL and the
 * committed mapping disagree -- the same check the running application makes on every start (`application.yaml:106`
 * today; this header wrote `:70`, re-pointed 19 Dec 2026),
 * taken against a database this repository built itself.
 *
 * HOW IT RUNS, AND HOW IT STAYS OUT OF THE DEFAULT RUN. `ASK 172` ruled "B": `backend/pom.xml:423` (re-pointed 19
 * Dec 2026; this header wrote `:348`) excludes every
 * file whose name ends `UnderTestcontainersTest.java`, so the offline suite and the gate never see this file, and
 * `backend/pom.xml:505-520` (`-Pcontainer-tests`, re-pointed 19 Dec 2026; this header wrote `:424-438`) is what
 * lets it run. The ruled
 * recipe (ledger line 5007 -- a pointer that answers 0: `docs/RULING-LEDGER-2026-11-06.md` is 3,415 lines today and
 * 0 line of it carries that number, so it stands named and 0 re-pointed here) is
 * `podman system service --time=0 tcp://127.0.0.1:8889` inside `wsl.exe -d Ubuntu`, then `DOCKER_HOST`,
 * `TESTCONTAINERS_HOST_OVERRIDE` and `TESTCONTAINERS_RYUK_DISABLED` on the command line: 0 runtime address lives in
 * this file or in the POM. With no container API reachable `@Testcontainers(disabledWithoutDocker = true)` skips the
 * class with Testcontainers' own named reason.
 *
 * WHAT THIS FILE CANNOT PROVE, SAID BEFORE IT IS BELIEVED.
 *  - It proves the chain BUILDS the schema. It does not prove the LIVE database was built that way: `setup/sql` is the
 *    owner's to run and the two live databases are his to read.
 *  - It reads COUNTS and NAMES of catalog objects and 0 value out of any user row, and it reads only rows IT wrote
 *    under owners named `chain.*`, which no other test and no live account uses.
 *  - It adds NO new hand-written read. Every shipped read it calls is a method `src/main` already owns
 *    (`NoteRepository.searchNote`, `NoteNodeRepository.findAllActiveNodesSortedByCreateDate`,
 *    `NoteNodeRepository.countMovedFolderOnTheParentsAbove`), so the projection rule `NativeReadProjectionTest` holds
 *    over `src/main` is untouched by this file. Everything else is a catalog query or a deliberately refused write.
 *  - It runs its own JDBC with autocommit on, so a refusal aborts only itself. That also means its rows are COMMITTED
 *    and outlive one test method: which is why every count below is scoped to an identifier or a `chain.*` owner it
 *    made, and never to a table. The one test that reads the tables UNscoped -- the catalog read that proves the
 *    chain wrote 0 application row -- is pinned to run FIRST by `@Order(1)`, so no other test of this class can
 *    answer it.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@TestPropertySource(properties = {
        "spring.profiles.active=containerTest",
        "spring.jpa.hibernate.ddl-auto=validate"
})
class SetupSqlChainAgainstARealPostgresUnderTestcontainersTest {

    /** The database name `user.SQL:9` and `script.bat:17` both name. Testcontainers' own default would be `test`. */
    private static final String PROJECT_DATABASE_NAME = "notenode";

    /** The superuser role 18 statements of the chain name, measured out of the files. It is the image's own name. */
    private static final String CHAIN_SUPERUSER = "postgres";

    /** The count `setup/sql/script.bat` carried when this file was written. A different number is a named refusal. */
    private static final int CHAIN_FILE_COUNT = 22;

    private static final Pattern MINUS_F = Pattern.compile("-f\\s+([A-Za-z0-9_.]+\\.SQL)");

    @Container
    static final PostgreSQLContainer<?> POSTGRES = buildTheThrowawayFromTheProjectsOwnSql();

    @Autowired
    private DataSource dataSource;

    @Autowired
    private NoteRepository noteRepository;

    @Autowired
    private NoteNodeRepository noteNodeRepository;

    /** THE WRAPPER. Applied as `/docker-entrypoint-initdb.d/00-apply-project-sql.sh`. It names no password value and
     *  prints none: both psql variables are filled from `/dev/urandom` inside the container. `APPLY <file>` is what
     *  lets a reader count 22 and see which file a refusal stopped on. */
    private static final String WRAPPER = """
            #!/bin/bash
            set -euo pipefail
            PW=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \\n')
            for f in $(ls /seed/sql | sort); do
              echo "APPLY $f"
              psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" \\
                   -v notenode_password="$PW" -v notenode_app_password="$PW" -f "/seed/sql/$f"
            done
            echo "ALL_PROJECT_SQL_APPLIED"
            """;

    private static PostgreSQLContainer<?> buildTheThrowawayFromTheProjectsOwnSql() {
        Path setupSql = setupSqlDirectory();
        List<String> chain = chainOrderOf(setupSql);

        PostgreSQLContainer<?> container = new PostgreSQLContainer<>("postgres:16")
                .withDatabaseName(PROJECT_DATABASE_NAME)
                .withUsername(CHAIN_SUPERUSER)
                // `withTmpFs` is not decoration: the first half of DOOR A recorded `crun: cannot stat <id>/_data` when
                // the image's declared volume met podman's rootless Docker-compatible API. 0 volume outlives this class.
                .withTmpFs(java.util.Map.of("/var/lib/postgresql/data", "rw"))
                .withCopyToContainer(Transferable.of(WRAPPER), "/docker-entrypoint-initdb.d/00-apply-project-sql.sh");

        int step = 0;
        for (String fileName : chain) {
            step++;
            // The `NN-` prefix carries script.bat's own order into a directory the entrypoint does not auto-execute.
            // Each fluent call changes this container in place and hands the same object back.
            container.withCopyToContainer(MountableFile.forHostPath(setupSql.resolve(fileName)),
                    "/seed/sql/" + String.format("%02d-", step) + "-" + fileName);
        }
        return container;
    }

    /** Walk up from the directory the build runs in (`backend/`) until `setup/sql/script.bat` resolves, the same
     *  recipe `com.notenode.backend.AppliedSqlColumns` uses. A missing file is a named failure, never a quiet pass. */
    private static Path setupSqlDirectory() {
        Path start = Path.of(System.getProperty("user.dir")).toAbsolutePath();
        for (Path directory = start; directory != null; directory = directory.getParent()) {
            if (Files.isRegularFile(directory.resolve("setup/sql/script.bat"))) {
                return directory.resolve("setup/sql");
            }
        }
        throw new AssertionError("setup/sql/script.bat was not found by walking up from " + start
                + " - this class builds its database from this repository's own applied SQL and refuses to guess it");
    }

    /** The `-f <name>.SQL` names of `script.bat`, in the order the file writes them. */
    private static List<String> chainOrderOf(Path setupSql) {
        List<String> order = new ArrayList<>();
        try {
            for (String line : Files.readAllLines(setupSql.resolve("script.bat"), StandardCharsets.UTF_8)) {
                String trimmed = line.strip().replace("\r", "");
                if (!trimmed.startsWith("psql")) {
                    continue;
                }
                Matcher matcher = MINUS_F.matcher(trimmed);
                if (matcher.find()) {
                    order.add(matcher.group(1));
                }
            }
        } catch (IOException unreadable) {
            throw new AssertionError("setup/sql/script.bat could not be read: " + unreadable.getMessage(), unreadable);
        }
        assertEquals(CHAIN_FILE_COUNT, order.size(),
                "setup/sql/script.bat applies " + order.size() + " -f SQL files, and this class was written against "
                        + CHAIN_FILE_COUNT + ": " + order);
        for (String fileName : order) {
            assertTrue(Files.isRegularFile(setupSql.resolve(fileName)),
                    "script.bat names " + fileName + " but setup/sql does not hold it");
        }
        return order;
    }

    @DynamicPropertySource
    static void pointEveryReadAndWriteAtTheThrowaway(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    // ---------------------------------------------------------------------------------------------
    // HELPERS. Autocommit on purpose: every statement is its own transaction, so a refusal aborts only
    // itself and the count that follows it reads the truth. The values in every literal are identifiers
    // and `chain.*` names this class made, never a user's text; `quote` is there so a name with a quote
    // in it is still one value.
    //
    // WHY EVERY NOTE HERE NEEDS A FOLDER: `p5_28_perOwnerRoot.SQL:262` ends with
    // `ALTER TABLE public.note ALTER COLUMN parent_notenode_id SET NOT NULL`. A note with no folder is not
    // a legal row of this schema, so `rootOf` exists before `noteOf` can be called.
    // ---------------------------------------------------------------------------------------------

    private int execute(String sql) throws SQLException {
        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
            return statement.executeUpdate(sql);
        }
    }

    private long scalar(String sql) throws SQLException {
        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement();
                ResultSet rows = statement.executeQuery(sql)) {
            rows.next();
            return rows.getLong(1);
        }
    }

    private List<String> column(String sql) throws SQLException {
        List<String> answers = new ArrayList<>();
        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement();
                ResultSet rows = statement.executeQuery(sql)) {
            while (rows.next()) {
                answers.add(rows.getString(1));
            }
        }
        return answers;
    }

    private String oneValue(String sql) throws SQLException {
        List<String> answers = column(sql);
        assertEquals(1, answers.size(), "expected exactly one answer from: " + sql);
        return answers.get(0);
    }

    /** A refusal, measured the way every refusal in this file is measured: the SQLSTATE PostgreSQL answers with. */
    private String sqlStateOf(Executable write) {
        SQLException refusal = assertThrows(SQLException.class, write);
        return refusal.getSQLState();
    }

    /** ONE connection, ONE role switch. `SET ROLE` lives on a session, and every helper above opens its own, so the
     *  statement that must be checked against a role's own privileges needs its own connection: the container's
     *  superuser sets the role, runs the statement, and the role is reset in the same session whichever way the
     *  statement went. This is how `AttachmentPairAgainstARealPostgresUnderTestcontainersTest` proves a refusal too --
     *  a privilege read from the database is a claim, a `42501` is a fact. */
    private String sqlStateAsRole(String role, String sql) throws SQLException {
        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
            statement.execute("SET ROLE " + role);
            try {
                statement.executeUpdate(sql);
                return "NO_REFUSAL";
            } catch (SQLException refusal) {
                return refusal.getSQLState();
            } finally {
                statement.execute("RESET ROLE");
            }
        }
    }

    private String quote(String value) {
        return "'" + value.replace("'", "''") + "'";
    }

    /** A folder of this owner's with nothing above it -- the per-owner root `p5_28` ruled that every account has
     *  and that every other filing hangs from. */
    private String rootOf(String owner, String name) throws SQLException {
        return insertFolder(owner, name, null);
    }

    private String insertFolder(String owner, String name, UUID parentId) throws SQLException {
        UUID id = UUID.randomUUID();
        String parent = parentId == null ? "NULL" : "'" + parentId + "'";
        execute("INSERT INTO notenode (id, name, parent_id, owner_id, last_changed_by, last_changed_at) VALUES ('"
                + id + "', " + quote(name) + ", " + parent + ", " + quote(owner) + ", " + quote(owner) + ", now())");
        return id.toString();
    }

    /** A note filed under a folder of the SAME account -- the only filing this schema allows (see `noteOf` note). */
    private String noteOf(String owner, UUID folder, String title, String content) throws SQLException {
        UUID id = UUID.randomUUID();
        execute("INSERT INTO note (id, title, content, parent_notenode_id, owner_id, last_changed_by, last_changed_at)"
                + " VALUES ('" + id + "', " + quote(title) + ", " + quote(content) + ", '" + folder + "', "
                + quote(owner) + ", " + quote(owner) + ", now())");
        return id.toString();
    }

    private String insertTag(String owner, String name) throws SQLException {
        UUID id = UUID.randomUUID();
        execute("INSERT INTO tag (id, owner_id, name) VALUES ('" + id + "', " + quote(owner) + ", " + quote(name) + ")");
        return id.toString();
    }

    private long countRowsOf(String table, String where) throws SQLException {
        return scalar("SELECT count(*) FROM " + table + " WHERE " + where);
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 1. THE BUILD ITSELF, AND ITS CATALOG READ SIDE BY SIDE WITH THE FIGURES THE LEDGER CARRIES FOR
    // THE STACK'S OWN SEEDED `notenode`: 9 tables, 27 indexes, 23 routines, 9 triggers, 10 foreign keys.
    // ---------------------------------------------------------------------------------------------

    @Test
    @Order(1) // first, and only: this is the one row that reads the tables UNscoped, so it must run before a write
    void theProjectsOwnSqlChainBuildsTheSameSchemaShapeTheSeededStackContainerRuns() throws SQLException {
        assertEquals(9, scalar("SELECT count(*) FROM pg_tables WHERE schemaname='public'"), "nine tables");
        assertEquals(27, scalar("SELECT count(*) FROM pg_indexes WHERE schemaname='public'"),
                "constraint-backed plus written-by-name, and `search_idx` among them");
        assertEquals(23, scalar("SELECT count(*) FROM pg_proc WHERE pronamespace='public'::regnamespace"),
                "9 project routines plus 4 from unaccent plus 10 from uuid-ossp, which is the same split the"
                        + " ledger carries for the stack's seeded database");
        assertEquals(9, scalar("SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal"),
                "6 history triggers, 1 search trigger, 2 tag refusals");
        assertEquals(10, scalar("SELECT count(*) FROM pg_constraint WHERE contype='f'"
                + " AND connamespace='public'::regnamespace"), "ten foreign keys in public");
        assertEquals(10, scalar("SELECT count(*) FROM pg_constraint WHERE contype='f'"
                + " AND connamespace='public'::regnamespace AND convalidated"),
                "every one validated, on a database built from zero");
        assertEquals(7, scalar("SELECT count(*) FROM pg_constraint WHERE contype='c'"
                + " AND connamespace='public'::regnamespace"),
                "the six tag checks plus one more, and the 2 `c` rows of `information_schema` are not this schema's");
        assertEquals(9, scalar("SELECT count(*) FROM pg_constraint WHERE contype='p'"
                + " AND connamespace='public'::regnamespace"), "nine primary keys, one per table");
        assertEquals(2, scalar("SELECT count(*) FROM pg_constraint WHERE contype='u'"
                + " AND connamespace='public'::regnamespace"),
                "uq_tag_owner_name, and the (id, owner_id) key p5_28 wrote for the per-owner root");
        assertEquals(1, scalar("SELECT count(*) FROM pg_attribute WHERE atttypid='tsvector'::regtype AND attnum>0"),
                "note.search_vector and nothing else in public");
        assertEquals(0, scalar("SELECT count(*) FROM pg_sequences WHERE schemaname='public'"),
                "no sequence, no identity, no serial: every identifier of this schema is a uuid");

        assertEquals(List.of("note", "note_attachment", "note_history", "note_restore", "note_tag", "notenode",
                "notenode_attachments", "notenode_history", "tag"),
                column("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1"),
                "the same nine names the stack container's seeded database carries");

        assertEquals(List.of("plpgsql", "unaccent", "uuid-ossp"),
                column("SELECT extname FROM pg_extension ORDER BY 1"),
                "`createSchema.SQL:64` and `:81` install the last two, and 0 extension arrives unused");

        assertEquals(List.of("notenode canlogin=true", "notenode_app canlogin=true"),
                column("SELECT rolname||' canlogin='||rolcanlogin FROM pg_roles"
                        + " WHERE rolname IN ('notenode','notenode_app') ORDER BY rolname"),
                "user.SQL:6 creates the maintenance role and appRole.SQL:80-88 the runtime role, both loggable");

        assertEquals(0, scalar("SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal AND tgenabled <> 'O'"),
                "every trigger is live on a fresh build -- none arrives disabled");

        // The chain is schema-only: `p5_21_stampTheRowsNobodyEverStamped.SQL` had nothing to stamp on a database
        // built from zero, which is measured here rather than assumed.
        for (String table : column("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1")) {
            assertEquals(0, scalar("SELECT count(*) FROM " + table),
                    table + " is empty straight out of the chain: setup/sql writes 0 application row");
        }
    }

    @Test
    void theChainEndsByRefusingANoteWithNoFolderAndAWriteThatNamesNoWhen() throws SQLException {
        // The NOT NULL half the chain SETS, file by file: `p5_22` active, `p5_24:101-102` owner_id,
        // `p5_26:123-124` create_date, `p5_27:86-87` last_changed_at, `p5_28:262` parent_notenode_id. Read back out
        // of the built schema instead of out of the files.
        assertEquals("active,content,create_date,id,last_changed_at,owner_id,parent_notenode_id,revision,title",
                oneValue("SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns"
                        + " WHERE table_schema='public' AND table_name='note' AND is_nullable='NO'"),
                "nine of note's twelve columns are required, and `parent_notenode_id` is one of them"
                        + " -- a note with no folder is not a row this schema accepts");
        assertEquals("active,create_date,id,last_changed_at,name,owner_id,revision",
                oneValue("SELECT string_agg(column_name, ',' ORDER BY column_name) FROM information_schema.columns"
                        + " WHERE table_schema='public' AND table_name='notenode' AND is_nullable='NO'"),
                "seven of a folder's nine -- `parent_id` stays nullable, because a root has nothing above it");

        String owner = "chain.notnull.owner";
        UUID root = UUID.fromString(rootOf(owner, "the root"));

        assertEquals("23502", sqlStateOf(() -> execute("INSERT INTO note (title, content, parent_notenode_id,"
                + " owner_id, last_changed_at) VALUES ('no folder', 'body', NULL, " + quote(owner) + ", now())")),
                "p5_28:262's NOT NULL, refused as not_null_violation");
        assertEquals("23502", sqlStateOf(() -> execute("INSERT INTO notenode (name, parent_id, owner_id,"
                + " last_changed_at) VALUES ('no when', NULL, " + quote(owner) + ", NULL)")),
                "p5_27:87's NOT NULL: a write that does not name its WHEN is refused by the database and not by"
                        + " a convention of this application");
        assertEquals("23502", sqlStateOf(() -> execute("INSERT INTO notenode (name, parent_id, owner_id,"
                + " last_changed_at) VALUES ('no who... ', NULL, NULL, now())")),
                "and p5_24:102's owner_id the same way");

        assertEquals(0, countRowsOf("note", "owner_id = " + quote(owner)), "0 row written by the refusals");
        assertEquals(1, countRowsOf("notenode", "id = '" + root + "'"), "the one legal write of this test stands");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 2. THE PARENT KEYS. `createSchema.SQL:598 / :607 / :616` add them; `p5_28_perOwnerRoot.SQL:247-256`
    // then DROPS and REWRITES two of them as COMPOSITE `(parent ..., owner_id) -> notenode(id, owner_id)` with
    // `ON DELETE RESTRICT`. Read here as the whole chain leaves them, not as one file wrote them.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aFolderOrANoteFiledUnderAParentThatDoesNotExistIsRefusedAsForeignKeyViolation23503() throws SQLException {
        String stranger = UUID.randomUUID().toString();

        String folderOwner = "chain.parentkeys.folder";
        assertEquals("23503", sqlStateOf(() -> execute("INSERT INTO notenode (name, parent_id, owner_id,"
                        + " last_changed_at) VALUES ('nowhere-under-me', '" + stranger + "', " + quote(folderOwner)
                        + ", now())")),
                "notenode_parent_id_fkey (createSchema.SQL:616, rewritten by p5_28:256) refuses a parent that is"
                        + " not there");
        assertEquals(0, countRowsOf("notenode", "owner_id = " + quote(folderOwner)),
                "a refused write lands no row -- the refusal is the database saying no, not the application noticing");

        String noteOwner = "chain.parentkeys.note";
        UUID ownRoot = UUID.fromString(rootOf(noteOwner, "the note's own root"));
        assertEquals("23503", sqlStateOf(() -> execute("INSERT INTO note (title, content, parent_notenode_id,"
                        + " owner_id, last_changed_at) VALUES ('nowhere-under-me', 'body', '" + stranger + "', "
                        + quote(noteOwner) + ", now())")),
                "note_parent_notenode_id_fkey (createSchema.SQL:598, rewritten by p5_28:248) refuses it the same way");
        assertEquals(0, countRowsOf("note", "owner_id = " + quote(noteOwner) + " AND parent_notenode_id <> '"
                + ownRoot + "'"), "and it files nothing under any folder");

        assertEquals("23503", sqlStateOf(() -> execute("INSERT INTO notenode_history (notenode_id, name, parent_id,"
                        + " operation) VALUES ('" + UUID.randomUUID() + "', 'a-history-row', '" + stranger
                        + "', 'INSERT')")),
                "notenode_history_parent_id_fkey (createSchema.SQL:607) is the one parent key p5_28 left a plain one,"
                        + " and it refuses too");

        // The legal filing, next to the refusal: same shape, real parent, same owner.
        String legal = insertFolder(noteOwner, "under its own root", ownRoot);
        assertEquals(1, countRowsOf("notenode", "id = '" + legal + "'"),
                "the same insert with a parent that exists is accepted -- the refusal above is the missing parent");
    }

    @Test
    void theCompositeParentKeyP5_28WroteRefusesAFolderFiledUnderAnotherAccountsFolder() throws SQLException {
        String ownerA = "chain.ownerkey.a";
        String ownerB = "chain.ownerkey.b";
        UUID rootOfA = UUID.fromString(rootOf(ownerA, "a's root"));

        assertEquals("23503", sqlStateOf(() -> execute("INSERT INTO notenode (name, parent_id, owner_id,"
                        + " last_changed_at) VALUES ('b under a', '" + rootOfA + "', " + quote(ownerB) + ", now())")),
                "p5_28 turned the parent key into (parent_id, owner_id) -> notenode(id, owner_id): the parent AND its"
                        + " owner are ONE key, so filing under somebody else's folder is a foreign-key refusal even"
                        + " though that folder id really exists");
        assertEquals(0, countRowsOf("notenode", "owner_id = " + quote(ownerB)), "and it files nothing");

        assertEquals("23503", sqlStateOf(() -> execute("INSERT INTO note (title, content, parent_notenode_id,"
                        + " owner_id, last_changed_at) VALUES ('b note under a', 'body', '" + rootOfA + "', "
                        + quote(ownerB) + ", now())")),
                "note_parent_notenode_id_fkey carries the same pair, so a note cannot be filed under another"
                        + " account's folder either");

        String legal = insertFolder(ownerA, "a's child", rootOfA);
        assertEquals(1, countRowsOf("notenode", "id = '" + legal + "'"),
                "the same insert with the owner the parent belongs to is accepted -- the refusal is the PAIR, not a"
                        + " broken constraint");
    }

    @Test
    void aFolderANoteHangsOnCannotBeDeletedBecauseP5_28TurnedThatCascadeIntoARestrict() throws SQLException {
        String owner = "chain.restrict.owner";
        UUID folder = UUID.fromString(rootOf(owner, "the folder"));
        String noteId = noteOf(owner, folder, "hangs here", "body");

        assertEquals(1, countRowsOf("note", "id = '" + noteId + "'"), "the note hangs on the folder");

        assertEquals("23503", sqlStateOf(() -> execute("DELETE FROM notenode WHERE id = '" + folder + "'")),
                "createSchema.SQL:598 wrote this key ON DELETE CASCADE; p5_28_perOwnerRoot.SQL:247-249 dropped it and"
                        + " re-added it ON DELETE RESTRICT, so the folder cannot go while a note hangs on it");
        assertEquals(1, countRowsOf("note", "id = '" + noteId + "'"),
                "and nothing under it was taken either -- a refusal refuses, it does not partly cascade");

        execute("UPDATE notenode SET active = false WHERE id = '" + folder + "'");
        assertEquals(1, countRowsOf("notenode", "id = '" + folder + "' AND active = false"),
                "the write this application uses to take a folder out of the tree is a MARK, and the mark is allowed");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 3. THE KEYS `p5_18`, `p5_19` AND `p8_30` ADD, READ AS THE CHAIN LEAVES THEM -- which is not how any
    // one of those files leaves them on its own. `p5_18_attachmentLinksOnNotes.SQL` writes TWO keys on
    // `note_attachment` (`fk_note_attachment_note` at its line 94, `fk_note_attachment_signature` at its line 98)
    // and `p5_29_attachmentOwner.SQL:167` DROPS the second one when `notenode_attachments` takes its owner into its
    // own primary key. The chain therefore leaves `note_attachment` holding ONE foreign key, not two.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theAttachmentRestoreAndHistoryKeysRefuseTheRowTheyPointAt() throws SQLException {
        String stranger = UUID.randomUUID().toString();

        assertEquals("23503", sqlStateOf(() -> execute("INSERT INTO note_attachment (note_id, sha256_signature)"
                        + " VALUES ('" + stranger + "', '" + "a".repeat(64) + "')")),
                "fk_note_attachment_note (p5_18_attachmentLinksOnNotes.SQL:94) refuses a pair for a note that"
                        + " does not exist");
        assertEquals(0, scalar("SELECT count(*) FROM pg_constraint WHERE conname='fk_note_attachment_signature'"),
                "p5_18:98's second key is GONE: p5_29_attachmentOwner.SQL:167 drops it. A reading of p5_18 alone"
                        + " would be wrong about the schema the chain actually builds");

        assertEquals("23503", sqlStateOf(() -> execute("INSERT INTO note_restore (note_id, note_history_id,"
                        + " restored_by) VALUES ('" + stranger + "', '" + UUID.randomUUID() + "',"
                        + " 'chain.restore.actor')")),
                "fk_note_restore_note (p5_19_restoreVersionWhoAndWhen.SQL) refuses first");

        assertEquals("23503", sqlStateOf(() -> execute("INSERT INTO note_history (note_id, title, content, operation,"
                        + " version_id) VALUES ('" + UUID.randomUUID() + "', 'a row', 'body', 'INSERT', '" + stranger
                        + "')")),
                "fk_version (createSchema.SQL:580) is the history chain's own link, and a version that is not a row"
                        + " is refused by it");

        // The same two keys, with the real rows behind them: the chain's own history function wrote the version.
        String owner = "chain.history.owner";
        UUID root = UUID.fromString(rootOf(owner, "restore root"));
        String noteId = noteOf(owner, root, "restored note", "first body");
        String historyId = oneValue("SELECT id FROM note_history WHERE note_id = '" + noteId + "' LIMIT 1");
        execute("INSERT INTO note_restore (note_id, note_history_id, restored_by) VALUES ('" + noteId + "', '"
                + historyId + "', 'chain.restore.actor')");
        assertEquals(1, countRowsOf("note_restore", "note_id = '" + noteId + "'"),
                "the keys that refused strangers accept the pair they were written for");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 4. THE TWO TAG REFUSALS (`p8_31:162` and `p8_31:169`) AND THE ORDER `p8_31` writes down on purpose:
    // "the owner guard first, so a cross-account attempt is refused as a cross-account attempt and not reported as
    // a cap refusal by whichever trigger happened to run second". Measured here: the BEFORE trigger answers a
    // check_violation (23514) before `note_tag`'s own foreign keys are reached, so those two keys can never be seen
    // as a 23503 through a write to this table.
    // ---------------------------------------------------------------------------------------------

    @Test
    void aTagPutOnAnotherAccountsNoteIsRefusedByNameByTheOwnerGuardAndWritesNoRow() throws SQLException {
        String noteOwner = "chain.tagguard.noteowner";
        String tagOwner = "chain.tagguard.tagowner";
        String noteId = noteOf(noteOwner, UUID.fromString(rootOf(noteOwner, "guard root")),
                "somebody else's note", "body");
        String tagId = insertTag(tagOwner, "FOREIGN-TAG");

        SQLException refusal = assertThrows(SQLException.class, () -> execute("INSERT INTO note_tag (note_id, tag_id)"
                + " VALUES ('" + noteId + "', '" + tagId + "')"));

        assertEquals("23514", refusal.getSQLState(),
                "refuse_note_tag_across_accounts (p8_31:162) raises it with USING ERRCODE = 'check_violation'");
        assertTrue(refusal.getMessage().contains("A tag belongs to one account"),
                "and it names the account pair in the function's own words: " + refusal.getMessage());
        assertEquals(0, countRowsOf("note_tag", "note_id = '" + noteId + "'"),
                "BEFORE the row exists, so a refusal links nothing");
    }

    @Test
    void theFifthTagOnANoteIsAcceptedAndTheSixthIsRefusedByTheCapThatCountsTheOthers() throws SQLException {
        String owner = "chain.tagcap.owner";
        String noteId = noteOf(owner, UUID.fromString(rootOf(owner, "cap root")), "a tagged note", "body");

        for (int n = 1; n <= 5; n++) {
            String tagId = insertTag(owner, "TAG-" + n);
            assertEquals(1, execute("INSERT INTO note_tag (note_id, tag_id) VALUES ('" + noteId + "', '" + tagId
                    + "')"), "tag " + n + " is inside the cap the owner ruled (\"Caps agreed\")");
        }

        String sixth = insertTag(owner, "TAG-6");
        SQLException refusal = assertThrows(SQLException.class, () -> execute("INSERT INTO note_tag (note_id, tag_id)"
                + " VALUES ('" + noteId + "', '" + sixth + "')"));
        assertEquals("23514", refusal.getSQLState(), "refuse_sixth_tag_per_note (p8_31:169) raises it the same way");
        assertTrue(refusal.getMessage().contains("at most 5"), "in its own words: " + refusal.getMessage());
        assertEquals(5, countRowsOf("note_tag", "note_id = '" + noteId + "'"),
                "the note still carries five, because the refusal happens before the row exists");

        // The cap is a CAP and not a wall: the function counts the OTHER links, which is what makes re-choosing a
        // tag on the same note cost nothing.
        String replacing = insertTag(owner, "TAG-REPLACEMENT");
        String aTagToReplace = oneValue("SELECT tag_id FROM note_tag WHERE note_id = '" + noteId + "' LIMIT 1");
        assertEquals(1, execute("UPDATE note_tag SET tag_id = '" + replacing + "' WHERE note_id = '" + noteId
                + "' AND tag_id = '" + aTagToReplace + "'"),
                "five tags swapped for five tags is not a sixth tag");
        assertEquals(5, countRowsOf("note_tag", "note_id = '" + noteId + "'"));
    }

    @Test
    void noteTagsForeignKeysAreNeverReachedAsViolationsBecauseTheOwnerGuardRefusesTheRowFirst() throws SQLException {
        String owner = "chain.tagorder.owner";
        String noteId = noteOf(owner, UUID.fromString(rootOf(owner, "order root")), "a real note", "body");

        // A link naming a tag that does not exist. `fk_note_tag_tag` (p8_30) would call that a 23503. It never gets
        // the chance: the guard reads tag_owner / note_owner first, finds NULL, and answers 23514 with its own line.
        SQLException missingTag = assertThrows(SQLException.class, () -> execute("INSERT INTO note_tag (note_id,"
                + " tag_id) VALUES ('" + noteId + "', '" + UUID.randomUUID() + "')"));
        assertEquals("23514", missingTag.getSQLState(),
                "the guard and not the key: p8_31's trigger runs BEFORE the constraint is reached");
        assertTrue(missingTag.getMessage().contains("names a row that does not exist"),
                "and it names the real reason instead of a generic key refusal: " + missingTag.getMessage());

        String unusedTag = insertTag(owner, "UNUSED-TAG");
        SQLException missingNote = assertThrows(SQLException.class, () -> execute("INSERT INTO note_tag (note_id,"
                + " tag_id) VALUES ('" + UUID.randomUUID() + "', '" + unusedTag + "')"));
        assertEquals("23514", missingNote.getSQLState(), "the same guard, the other half");
        assertEquals(0, countRowsOf("note_tag", "note_id = " + quote(noteId)), "0 link written by either attempt");

        assertEquals(2, scalar("SELECT count(*) FROM pg_constraint WHERE conname IN ('fk_note_tag_note',"
                + " 'fk_note_tag_tag')"),
                "both keys ARE there (p8_30_tagsAndTheirLinks.SQL) -- this row is about which of them a writer"
                        + " can ever meet, not about whether they exist");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 5. THE SIX HISTORY TRIGGERS (`createSchema.SQL:523 / :531 / :539` on `note`,
    // `:547 / :555 / :563` on `notenode`) -- the only place this application keeps a version of a row it has
    // already changed.
    // ---------------------------------------------------------------------------------------------

    @Test
    void everyWriteOfANoteCarriesItsOwnIntoNoteHistoryWithItsOwnOperation() throws SQLException {
        String owner = "chain.history.note";
        UUID root = UUID.fromString(rootOf(owner, "history root"));
        String noteId = noteOf(owner, root, "first title", "first body");

        assertEquals(1, countRowsOf("note_history", "note_id = '" + noteId + "'"),
                "after_note_insert (createSchema.SQL:531) wrote one row, and Java asked for none");
        assertEquals(List.of("INSERT"),
                column("SELECT operation FROM note_history WHERE note_id = '" + noteId + "'"),
                "and it names the write it came from");

        execute("UPDATE note SET title = 'second title' WHERE id = '" + noteId + "'");
        assertEquals(1, countRowsOf("note_history", "note_id = '" + noteId + "' AND operation = 'UPDATE'"),
                "after_note_update (:539)");

        execute("DELETE FROM note WHERE id = '" + noteId + "'");
        assertEquals(1, countRowsOf("note_history", "note_id = '" + noteId + "' AND operation = 'DELETE'"),
                "after_note_delete (:523) -- and this is the only history a hard-deleted note keeps");
        assertEquals(0, countRowsOf("note", "id = '" + noteId + "'"),
                "the live row is gone: an AFTER trigger on a real DELETE, which is not the marking write this"
                        + " application uses day to day");
        assertEquals(3, countRowsOf("note_history", "note_id = '" + noteId + "'"),
                "three writes, three history rows, 0 lost");
    }

    @Test
    void everyWriteOfAFolderCarriesItsOwnIntoNotenodeHistoryWithItsOwnOperation() throws SQLException {
        String owner = "chain.history.folder";
        String folderId = rootOf(owner, "first name");
        assertEquals(1, countRowsOf("notenode_history", "notenode_id = '" + folderId + "'"),
                "after_notenode_insert (createSchema.SQL:555)");
        execute("UPDATE notenode SET name = 'renamed' WHERE id = '" + folderId + "'");
        assertEquals(1, countRowsOf("notenode_history", "notenode_id = '" + folderId + "' AND operation = 'UPDATE'"),
                "after_notenode_update (:563)");
        execute("DELETE FROM notenode WHERE id = '" + folderId + "'");
        assertEquals(1, countRowsOf("notenode_history", "notenode_id = '" + folderId + "' AND operation = 'DELETE'"),
                "after_notenode_delete (:547)");
        assertEquals(3, countRowsOf("notenode_history", "notenode_id = '" + folderId + "'"), "three writes, three rows");
    }

    @Test
    void theNineTriggersTheChainBuildsAreNamedHereAndNoneIsMissingFromTheShapeTheLedgerCarries()
            throws SQLException {
        assertEquals(List.of(
                "note . after_note_delete",
                "note . after_note_insert",
                "note . after_note_update",
                "note . notes_search_update",
                "note_tag . refuse_note_tag_across_accounts",
                "note_tag . refuse_sixth_tag_per_note",
                "notenode . after_notenode_delete",
                "notenode . after_notenode_insert",
                "notenode . after_notenode_update"),
                column("SELECT c.relname||' . '||t.tgname FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid"
                        + " WHERE NOT t.tgisinternal ORDER BY c.relname, t.tgname"),
                "the seven `createSchema.SQL` triggers (six history, one search) plus the two `p8_31` refusals = 9");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 6. FULL-TEXT SEARCH, END TO END AND READ THROUGH THE SHIPPED READ. `notes_search_update`
    // (`createSchema.SQL:571`) fills `search_vector` (`:332`) with `to_tsvector(NEW.lang, title || ' ' || content)`,
    // `search_idx` (`:515`) indexes it with GIN, and `NoteRepository:476-483` reads it with `@@ websearch_to_tsquery`,
    // `ts_rank` and `ts_headline`. 0 of that is in the JPA mapping.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theSearchTriggerFillsTheVectorTheMappingDoesNotWriteAndTheShippedSearchAnswersTheRowItJustWrote()
            throws SQLException {
        String owner = "chain.fts.owner";
        String otherOwner = "chain.fts.other";
        String noteWithTheWord = noteOf(owner, UUID.fromString(rootOf(owner, "fts root")),
                "quarterly budget review", "the word quuxneedle sits here");
        noteOf(owner, UUID.fromString(rootOf(owner, "fts root two")), "an unrelated note",
                "nothing of the searched word inside it");
        noteOf(otherOwner, UUID.fromString(rootOf(otherOwner, "other fts root")), "quarterly budget review",
                "the same word quuxneedle, another account");

        // 1. THE TRIGGER, READ OFF THE ROW. Java named no `search_vector` and the mapping does not carry the column
        //    at all (`Note.java:144-145` keeps it commented out), so anything in it came from `update_search_vector()`.
        String vector = oneValue("SELECT search_vector::text FROM note WHERE id = '" + noteWithTheWord + "'");
        assertTrue(vector.contains("quuxneedl"), "the trigger built it out of title and content: " + vector);

        // 2. THE SHIPPED READ, WHICH THIS SUITE HAS NEVER RUN FOR REAL.
        Page<Object[]> hits = noteRepository.searchNote("quuxneedle", PageRequest.of(0, 10), owner);
        assertEquals(1, hits.getTotalElements(),
                "one of this account's rows carries the word; the other two are cut by the same sentence"
                        + " (active, and the caller's own owner_id)");
        assertEquals(noteWithTheWord, hits.getContent().get(0)[0].toString(), "and it is the row that was written");
        String headline = hits.getContent().get(0)[7].toString();
        assertTrue(headline.contains("<b>quuxneedle</b>"),
                "ts_headline marked the hit inside the text it came from: " + headline);

        // 3. THE SAME READ, ASKED FOR A WORD NOTHING CARRIES.
        assertEquals(0, noteRepository.searchNote("nothinglikethisword", PageRequest.of(0, 10), owner)
                .getTotalElements(), "a search that matches nothing answers 0 and not an error");
    }

    @Test
    void theTwoExtensionsTheChainInstallsAreInstalledAndUnaccentActuallyStripsAnAccent() throws SQLException {
        // 0 non-ASCII byte is typed in this file, so the database builds the accented letter itself: chr(233) is the
        // e-acute of a word the plain `english` configuration would otherwise carry whole.
        assertEquals("cafe", oneValue("SELECT public.unaccent('caf' || chr(233))"),
                "unaccent is installed AND used: `createSchema.SQL:64` puts it in and it does its job");
        assertEquals(2, scalar("SELECT count(*) FROM pg_proc WHERE proname='unaccent'"),
                "the extension supplies two arities of it -- unaccent(text) and unaccent(regdictionary,text) --"
                        + " and the read above is the one-argument one");
        assertEquals("00000000-0000-0000-0000-000000000000", oneValue("SELECT public.uuid_nil()"),
                "uuid-ossp (`createSchema.SQL:81`) is live too, and it is what `note.id` and `notenode.id` default to");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 7. THE RECURSIVE TREE, RUN THROUGH THE SHIPPED READS: `NoteNodeRepository:74 / :85`
    // (`WITH RECURSIVE tree`) and `:292` (`move_guard`). 0 mock test has executed either statement for real.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theRecursiveWalkAnswersTheCallersOwnFoldersAndStopsAtAnotherAccountsChain() throws SQLException {
        String a = "chain.tree.a";
        String b = "chain.tree.b";
        UUID aRoot = UUID.fromString(rootOf(a, "a root"));
        UUID aChild = UUID.fromString(insertFolder(a, "a child", aRoot));
        insertFolder(a, "a grandchild", aChild);
        UUID bRoot = UUID.fromString(rootOf(b, "b root"));
        insertFolder(b, "b child", bRoot);

        Page<NoteNode> aTree = noteNodeRepository.findAllActiveNodesSortedByCreateDate(PageRequest.of(0, 50), a);
        assertEquals(3, aTree.getTotalElements(),
                "the walk reaches a root, its child and its grandchild -- the recursion and not a flat filter");
        List<String> names = aTree.getContent().stream().map(NoteNode::getName).collect(Collectors.toList());
        assertTrue(names.containsAll(List.of("a root", "a child", "a grandchild")), "every leg of a's tree: " + names);
        assertTrue(names.stream().noneMatch(n -> n.startsWith("b ")),
                "and nothing of b's chain, which sits in the same table of the same schema: " + names);
        assertTrue(aTree.getContent().stream().allMatch(n -> a.equals(n.getOwnerId())),
                "the caller predicate is in BOTH legs, the anchor and the recursion, which is what the comment above"
                        + " that statement says it must be");

        assertEquals(2, noteNodeRepository.findAllActiveNodesSortedByCreateDate(PageRequest.of(0, 50), b)
                .getTotalElements(), "the same read for b answers b's two and no more");

        // A marked folder leaves the walk and stays in the table -- the trash list, not a purge.
        execute("UPDATE notenode SET active = false WHERE id = '" + aChild + "'");
        assertEquals(1, noteNodeRepository.findAllActiveNodesSortedByCreateDate(PageRequest.of(0, 50), a)
                .getTotalElements(),
                "marking the middle leg cuts the whole leg below it out of the walk, which is why restoring a root"
                        + " is what makes a subtree reachable again");
        assertEquals(1, countRowsOf("notenode", "id = '" + aChild + "' AND active = false"),
                "and the marked row is still in the table");
    }

    @Test
    void theMoveGuardWalkCountsTheFolderThatWouldLandUnderItsOwnDescendantAndAnswersZeroForOneThatWouldNot()
            throws SQLException {
        String owner = "chain.moveguard.owner";
        UUID grandparent = UUID.fromString(rootOf(owner, "top"));
        UUID child = UUID.fromString(insertFolder(owner, "middle", grandparent));
        UUID grandchild = UUID.fromString(insertFolder(owner, "bottom", child));

        // Moving `grandparent` under `grandchild` would close a loop. The guard walks the parents above the target
        // and asks whether the folder being moved is one of them: 1 means "do not write this".
        assertEquals(1, noteNodeRepository.countMovedFolderOnTheParentsAbove(grandchild, grandparent, 10),
                "the moved folder IS on the chain above the new parent");

        // The legal direction -- a descendant under its own ancestor -- walks the same statement and answers 0,
        // because the moved folder is nowhere above the new parent.
        assertEquals(0, noteNodeRepository.countMovedFolderOnTheParentsAbove(grandparent, grandchild, 10),
                "the legal move is measured by the same walk, and it is not refused by it");

        UUID aside = UUID.fromString(insertFolder(owner, "elsewhere", null));
        assertEquals(0, noteNodeRepository.countMovedFolderOnTheParentsAbove(aside, grandchild, 10),
                "a folder that is nowhere on that chain is not a loop either");

        // The cap the statement carries (`:maxDepth`, named in `service/NoteNodeMoveService`) bounds the WALK and
        // not the rule: with a cap of 1 the chain two legs above is out of reach, so the loop goes unseen.
        assertEquals(0, noteNodeRepository.countMovedFolderOnTheParentsAbove(grandchild, grandparent, 1),
                "a bounded walk answers 0 for a chain deeper than the cap, which is the named behaviour of a cap");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 8. THE IDENTIFIERS THE DATABASE GIVES WHEN JAVA NAMES NONE. `createSchema.SQL:345` and `:381` carry
    // `gen_random_uuid()`, `:326` and `:365` carry `public.uuid_generate_v4()`. The mapping declares no generator for
    // either table, so every one of these defaults has been exercised here for the first time.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theIdentifiersComeFromTheDatabaseWhenJavaNamesNoneAndTwoDifferentGeneratorsBackThem() throws SQLException {
        String tagId = insertTag("chain.ids.owner", "AN-UNIDENTIFIED-TAG");
        assertNotNull(tagId, "tag.id defaulted");
        assertEquals(32, tagId.replace("-", "").length(), "it is a uuid the database made: " + tagId);

        String owner = "chain.ids.owner";
        UUID root = UUID.fromString(rootOf(owner, "ids root"));
        String noteId = noteOf(owner, root, "a note to restore", "body");
        String historyId = oneValue("SELECT id FROM note_history WHERE note_id = '" + noteId + "' LIMIT 1");
        execute("INSERT INTO note_restore (note_id, note_history_id, restored_by) VALUES ('" + noteId + "', '"
                + historyId + "', 'chain.ids.actor')");
        String restoreId = oneValue("SELECT id FROM note_restore WHERE note_id = '" + noteId + "'");
        assertNotEquals(historyId, restoreId, "two defaults, two different identifiers, 0 supplied by Java");

        assertEquals(List.of("note|uuid_generate_v4", "note_history|gen_random_uuid", "note_restore|gen_random_uuid",
                "notenode|uuid_generate_v4", "notenode_history|gen_random_uuid", "tag|gen_random_uuid"),
                column("SELECT table_name||'|'||replace(replace(column_default,'public.',''),'()','')"
                        + " FROM information_schema.columns"
                        + " WHERE table_schema='public' AND column_default LIKE '%uuid%' ORDER BY table_name"),
                "four defaults on pgcrypto's gen_random_uuid (the two history tables, note_restore, tag) and two on"
                        + " uuid-ossp's uuid_generate_v4 (note, notenode) -- 0 of them written by this file");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 9. THE PRIVILEGE CENSUS THE CHAIN LEAVES, AND LONG-TERM 2 PROVEN TWICE: once by reading the grants the
    // chain writes, once by asking the database to refuse the write. Changed on 2026-11-13 with the chain itself, on the
    // owner's word "Implement A3, then run A5".
    // ---------------------------------------------------------------------------------------------

    @Test
    void theRuntimeRoleTheChainBuildsHoldsNoDeleteAnywhereAndTheDatabaseRefusesItsOneDeleteAttempt() throws SQLException {
        // WHAT USED TO BE ASSERTED HERE, kept in the record because it is what the fix answered. Until 2026-11-13 this row
        // read `notenode|DELETE|9, notenode_app|DELETE|1`: `appRole.SQL:120` granted DELETE on `note_attachment`, and
        // `attachmentActiveFlag.SQL:204` wrote the removal as a COMMENT, so a from-zero build answered 1 while the stack's
        // seeded database had reached 0 only because the owner's own recorded statement was run on top of the chain
        // (ledger block `p6_r914`). The grants below are that same build, after the fix: `appRole.SQL` grants SELECT,
        // INSERT and UPDATE on this table like on the other eight, and `attachmentActiveFlag.SQL` section 5 runs the
        // `REVOKE` idempotently for databases the older chain already built.
        assertEquals(List.of("notenode|DELETE|9"),
                column("SELECT grantee||'|'||privilege_type||'|'||count(*)"
                        + " FROM information_schema.role_table_grants"
                        + " WHERE grantee IN ('notenode','notenode_app') AND privilege_type='DELETE'"
                        + " GROUP BY grantee, privilege_type ORDER BY grantee, privilege_type"),
                "the maintenance role holds DELETE on all nine -- that is `p5_16_purgeOrphanedHistory.SQL`'s hand, the"
                        + " owner's and not the application's -- and the runtime role holds NONE, which is LONG-TERM 2 of"
                        + " docs/DB-SECURITY-PLAN.md measured out of the chain itself");

        assertEquals(List.of("notenode_app|INSERT|9", "notenode_app|SELECT|9", "notenode_app|UPDATE|9"),
                column("SELECT grantee||'|'||privilege_type||'|'||count(*)"
                        + " FROM information_schema.role_table_grants"
                        + " WHERE grantee='notenode_app' AND privilege_type IN ('INSERT','SELECT','UPDATE')"
                        + " GROUP BY grantee, privilege_type ORDER BY privilege_type"),
                "read, insert and update on all nine: the WP-DB-1 half is there out of the box, and the exception that"
                        + " used to sit on `note_attachment` is gone from it");

        assertEquals(0, scalar("SELECT count(*) FROM information_schema.role_table_grants"
                        + " WHERE grantee='notenode_app' AND privilege_type='DELETE'"),
                "`appRole.SQL` census 5 (c), run against the database the chain built instead of against a live one");

        // THE SAME CLAIM, REFUSED INSTEAD OF READ. The role the chain created, the connection the chain's own superuser
        // makes, one DELETE against the table that used to be the exception -- and PostgreSQL answers `42501`,
        // insufficient_privilege. 0 row is touched by a statement the database never ran.
        assertEquals("42501",
                sqlStateAsRole("notenode_app",
                        "DELETE FROM public.note_attachment WHERE note_id = '00000000-0000-0000-0000-000000000000'"),
                "the refusal is the proof: the application's own identity cannot delete this row, and it is the database"
                        + " that says so, not a convention of this code");
        assertEquals(0, countRowsOf("note_attachment", "note_id = '00000000-0000-0000-0000-000000000000'"),
                "and the refused statement wrote nothing");
    }

    // ---------------------------------------------------------------------------------------------
    // ROW 10. WHAT `ddl-auto: validate` WAS FOR. If the chain's DDL and the committed mapping disagreed, Spring
    // would never have reached any test in this class: the persistence unit refuses at boot. Recorded as a row
    // instead of left as an accident of the file starting.
    // ---------------------------------------------------------------------------------------------

    @Test
    void theCommittedMappingBootsAgainstTheSchemaTheAppliedSqlBuiltRatherThanAgainstHibernatesOwnDdl()
            throws SQLException {
        // Getting here IS half the assertion: this class runs with `spring.jpa.hibernate.ddl-auto=validate` and 0
        // table was created by Hibernate. Re-read the shape the mapping needed and the chain supplied.
        assertEquals(12, scalar("SELECT count(*) FROM information_schema.columns"
                + " WHERE table_schema='public' AND table_name='note'"),
                "the twelve columns Note.java maps (its search_vector and lang stay commented out at :140-145)");
        assertEquals(9, scalar("SELECT count(*) FROM information_schema.columns"
                + " WHERE table_schema='public' AND table_name='notenode'"), "NoteNode.java's nine");
        assertEquals(8, scalar("SELECT count(*) FROM information_schema.columns"
                + " WHERE table_schema='public' AND table_name='tag'"), "Tag.java's eight");
        assertEquals(4, scalar("SELECT count(*) FROM information_schema.columns"
                + " WHERE table_schema='public' AND table_name='note_tag'"), "NoteTag.java's four");
        assertEquals(4, scalar("SELECT count(*) FROM information_schema.columns"
                + " WHERE table_schema='public' AND table_name='note_attachment'"),
                "NoteAttachmentLink.java's four, including the `active` flag attachmentActiveFlag.SQL added");
        assertTrue(POSTGRES.getJdbcUrl().contains("/" + PROJECT_DATABASE_NAME),
                "and every one of these reads went to the throwaway, whose database name is the project's own: "
                        + POSTGRES.getJdbcUrl());
    }
}
