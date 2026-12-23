# NoteNode backend

Spring Boot 4.2.1 / Java 21 REST API (PostgreSQL + Silo object store + Keycloak). (labels corrected 19 Dec 2026 and re-taken 23 Dec 2026 -- `backend/pom.xml:36` reads 4.2.1, `:47` reads 21)

## One-time setup

```bat
REM 1. copy the config template and fill in your hosts + credentials (git-ignored)
copy src\main\resources\application-dev.yaml.example src\main\resources\application-dev.yaml
```

`application.yaml` contains only `${VAR:default}` placeholders -- real credentials never go there.
Everything can also be supplied as environment variables:

| Variable | Used for | Default |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | active Spring profile | `dev` |
| `NOTENODE_DB_URL` / `NOTENODE_DB_USER` / `NOTENODE_DB_PASSWORD` | PostgreSQL | `jdbc:postgresql://localhost:5432/notenode`, `notenode`, *(empty)* |
| `NOTENODE_KEYCLOAK_ISSUER_URI` | Keycloak realm | `http://localhost:8081/realms/notenode` |
| `NOTENODE_KEYCLOAK_CLIENT_ID` / `NOTENODE_KEYCLOAK_CLIENT_SECRET` | OAuth2 client | `notenode_backend`, *(empty)* |
| `MINIO_URL` / `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` / `MINIO_BUCKET` | object storage | `http://localhost:9000`, *(empty)*, *(empty)*, `notenodebucket` |
| `NOTENODE_CORS_ALLOWED_ORIGINS` | comma-separated SPA origins | `http://localhost:5173` |
| `NOTENODE_SERVER_PORT` | HTTP port of this backend | `8085` -- **8080 is deliberately not used**: on this machine it is owned by an unrelated OpenAI-compatible local server (`python.exe`) that answers 404 for everything |
| `NOTENODE_SESSION_TIMEOUT` | idle lifetime of a signed-in session of THIS application | `2h` (ruled by the owner on 2026-11-14; before that line existed no line of this file set a timeout and Spring Boot's own 30-minute default stood). Keycloak's own login session and token lifetimes live in the realm, not here |
| `NOTENODE_POST_LOGOUT_REDIRECT_URI` | post-logout landing URL | `http://localhost:8085/` |
| `NOTENODE_COOKIE_SECURE` | session cookie `Secure` flag | `false` (`true` behind TLS) |
| `NOTENODE_UPLOAD_MAX_FILE_SIZE` | **the app's own upload cap**: `NoteAttachmentController` counts the bytes it actually buffers and refuses at this number with **413** `"Upload refused: the file is larger than the maximum allowed size"`; the upload's **declared** type is also checked before a byte is read, against a list mirrored verbatim from the SPA's `UPLOAD_ACCEPT`, refusing **415** `"Upload refused: this file type is not accepted"` (content sniffing is not done) | `1000MB` = 1 048 576 000 bytes, exactly the SPA's `UPLOAD_MAX_BYTES` |
| `NOTENODE_MAX_FILE_SIZE` / `NOTENODE_MAX_REQUEST_SIZE` | the **container** (Spring multipart / Tomcat) guards around it -- they must stay **above** `NOTENODE_UPLOAD_MAX_FILE_SIZE`: the container refuses before any controller exists, so setting them equal makes the app's own 413 unreachable dead code | `1100MB` / `1105MB` (`max-request-size` stays above `max-file-size` so the multipart framing cannot refuse first) |
| `NOTENODE_UPLOAD_TEMP_DIR` | the ONE directory a multipart upload is spooled in and buffered in (`spring.servlet.multipart.location`, used by `NoteAttachmentController` while it hashes and stores) | the JVM's own tmp, on this machine `C:\msys64\tmp` |
| `NOTENODE_LOG_LEVEL_SECURITY` / `NOTENODE_LOG_LEVEL_APP` | log level of `org.springframework.security` / `com.notenode.backend` | `INFO` / `INFO` |
| `NVD_API_KEY` | optional, speeds up the OWASP dependency scan **when that scan is un-parked** (see Security scans) | *unset* |

## Build & run

```bat
REM the house shape: offline and incremental -- this repository never runs a 'clean'
mvnw -o test
mvnw -o -DskipTests verify

REM run it
mvnw spring-boot:run
```

`mvnw` (Maven Wrapper) is committed, so a local Maven install is not required. Verified with
Maven 3.9.9 + Temurin JDK 21.

`bash scripts/gate.sh backend` (from the repository root) runs both of those commands, reads every exit
directly, and writes the run under `logs/gate/` (git-ignored). The old recipe this file used to print,
`mvnw clean install -DskipTests`, is not what this repository does: a `clean` is not run here.

**`JAVA_HOME` is not set in an MSYS / bash shell** (gotcha G11). A direct `./mvnw` in that shell answers
`The JAVA_HOME environment variable is not defined correctly` and runs 0 test; `scripts/gate.sh` and
`scripts/stack.sh` export it themselves from a JDK parent directory.

The app listens on **`http://localhost:8085`** (`NOTENODE_SERVER_PORT`). Because the OIDC
`redirect-uri` is `{baseUrl}/login/oauth2/code/keycloak`, the Keycloak client `notenode_backend`
must allow `http://localhost:8085/*` in **Valid redirect URIs** and `http://localhost:8085` as a
**Web origin** -- a realm configured for another port will reject the login with a `redirect_uri`
mismatch (same for the post-logout redirect). Editing those client rows is a human act in the Keycloak
console; no script in this repository does it.

```bat
REM override when you want another port, then point the smoke script at it:
mvnw spring-boot:run -Dspring-boot.run.arguments=--server.port=8090
..\scripts\smoke.sh                                  REM defaults to http://localhost:8085
BASE_URL=http://localhost:8090 ..\scripts\smoke.sh   REM explicit override
```

## Security, coverage and API description

- **OWASP `dependency-check-maven` is PARKED.** Its execution's phase is `none`, so `mvnw verify` runs 0
  scan. Put the phase back to `verify` and the scan runs again with the same configuration
  (`failBuildOnCVSS 7`, `format ALL`, the .NET / nuspec / nexus analyzers off). A `nvd-api-key` profile
  activates automatically when `NVD_API_KEY` (or `-Denv.NVD_API_KEY=...`) is present; the key is never
  stored in the repository, and without it the NVD downloads are rate limited.
- **JaCoCo 0.8.12 measures and enforces nothing.** `prepare-agent` runs before the tests and `report`
  writes `backend/target/site/jacoco` at `verify`. There is no `check` goal and no threshold: a coverage
  rule that can fail a build was ruled out, not inherited.
- **springdoc 3.2.0 describes the API**: `/v3/api-docs` and `/swagger-ui/**`. They are not anonymous --
  `SecurityConfig` permits only `/login/**` and answers `anyRequest().hasAuthority(...)`, so both land
  behind the same gate as every other address. The written shape this project keeps is
  `docs/api/openapi.json`, and `scripts/api-contract.sh` / `npm run gen:api` regenerate the typed client
  from it.
- **0 actuator**, in the build and in the shipped jar. `/actuator/health` answers **401**, not 404,
  because the security filter speaks before the router. The container's health probe therefore curls
  `/login` with `curl -sf`: it reports healthy only when the application RENDERS a page, not when a port
  merely accepts a connection.

## Runtime dependencies

| Service | Default | Start |
|---|---|---|
| PostgreSQL 16 | `localhost:5432` | native: see [`../setup/README.md`](../setup/README.md). Container: `bash scripts/deploy.sh up` |
| Object store -- **Silo** (a S3-compatible MinIO fork) | `localhost:9000` | native: `bash scripts/stack.sh start silo` (it runs this machine's `silo.exe`; `minio` is still accepted as an alias). Container: the `silo` service of `deploy/compose.yaml`, brought up by the same `deploy.sh up` |
| Keycloak **26.0.7** | `localhost:8081` | container: brought up by `deploy.sh up`. Native: `kc.bat start-dev --http-port=8081` with `KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD` **set from your own secrets, not from a file** -- on this box the container owns 8081 and the native start is the owner's hand |
| NoteNode backend | `localhost:8085` native | `mvnw spring-boot:run` -- **not 8080**, that port belongs to an unrelated local server. Container: `bash scripts/deploy.sh up-backend`, published at **8087**, and reached through the static host at **8086** |

Two names worth knowing before you change this half: the application's own configuration is still spelled
`minio:` and the Java client in `pom.xml` is still `io.minio:minio` 9.0.4 -- **the object-store server moved
to Silo, the client did not**. Silo preserves the S3 API, the `MINIO_*` variables, the `/minio/*` routes and
the `.minio.sys` storage format, which is why the code keeps its `Minio*` names.

## Building the container image

```bash
# from the repository root; the Containerfile copies backend/target/*.jar -- the jar the gate's own verify produces
podman build -f deploy/Containerfile.backend --tag localhost/notenode-backend:local .
bash scripts/deploy.sh recreate-backend     # recreates the app container AND the static host together
```

The host is recreated in the same act because `deploy/nginx.conf` resolves the `notenode_backend` alias once,
at its own start-up. A recreate ends every session the application holds, so a fresh browser login comes
**after** it, never before. `bash scripts/deploy.sh down-backend` is refused by the script itself: `down`
cascades through `depends_on`. `podman` is not on the PATH of an MSYS shell here; `scripts/deploy.sh` and
`scripts/preflight.sh` know how to reach it through WSL.

## Frontend

```bat
cd ..\frontend\notenode-app
npm install
npm run dev -- --host
```

## A note on this file

Updated in place on the owner's word of 2026-11-15 ("Update the stale items"). What this file used to say --
"Spring Boot 3.5 / Java 17", `PostgreSQL + MinIO + Keycloak`, and the `mvnw clean install -DskipTests`
recipe -- is removed from here and not purged: every line reads back with `git log -p --follow
backend/README.md`, and the measurement behind each correction is written in `docs/DEPLOY-PLAN.md` sections
46.6 and 46.7. Version numbers are deliberately pointed at the file that owns them (`pom.xml`) rather than
copied into this page.
