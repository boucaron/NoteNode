# NoteNode backend

Spring Boot 3.5 / Java 17 REST API (PostgreSQL + MinIO + Keycloak).

## One-time setup

```bat
REM 1. copy the config template and fill in your hosts + credentials (git-ignored)
copy src\main\resources\application-dev.yaml.example src\main\resources\application-dev.yaml
```

`application.yaml` contains only `${VAR:default}` placeholders — real credentials never go there.
Everything can also be supplied as environment variables:

| Variable | Used for | Default |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | active Spring profile | `dev` |
| `NOTENODE_DB_URL` / `NOTENODE_DB_USER` / `NOTENODE_DB_PASSWORD` | PostgreSQL | `jdbc:postgresql://localhost:5432/notenode`, `notenode`, *(empty)* |
| `NOTENODE_KEYCLOAK_ISSUER_URI` | Keycloak realm | `http://localhost:8081/realms/notenode` |
| `NOTENODE_KEYCLOAK_CLIENT_ID` / `NOTENODE_KEYCLOAK_CLIENT_SECRET` | OAuth2 client | `notenode_backend`, *(empty)* |
| `MINIO_URL` / `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` / `MINIO_BUCKET` | object storage | `http://localhost:9000`, *(empty)*, *(empty)*, `notenodebucket` |
| `NOTENODE_CORS_ALLOWED_ORIGINS` | comma-separated SPA origins | `http://localhost:5173` |
| `NOTENODE_SERVER_PORT` | HTTP port of this backend | `8085` — **8080 is deliberately not used**: on this machine it is owned by an unrelated OpenAI-compatible local server (`python.exe`) that answers 404 for everything |
| `NOTENODE_POST_LOGOUT_REDIRECT_URI` | post-logout landing URL | `http://localhost:8085/` |
| `NOTENODE_COOKIE_SECURE` | session cookie `Secure` flag | `false` (`true` behind TLS) |
| `NOTENODE_UPLOAD_MAX_FILE_SIZE` | **the app's own upload cap**: `NoteAttachmentController` counts the bytes it actually buffers and refuses at this number with **413** `"Upload refused: the file is larger than the maximum allowed size"`; the upload's **declared** type is also checked before a byte is read, against a list mirrored verbatim from the SPA's `UPLOAD_ACCEPT`, refusing **415** `"Upload refused: this file type is not accepted"` (content sniffing is not done) | `1000MB` = 1 048 576 000 bytes, exactly the SPA's `UPLOAD_MAX_BYTES` |
| `NOTENODE_MAX_FILE_SIZE` / `NOTENODE_MAX_REQUEST_SIZE` | the **container** (Spring multipart / Tomcat) guards around it - they must stay **above** `NOTENODE_UPLOAD_MAX_FILE_SIZE`: the container refuses before any controller exists, so setting them equal makes the app's own 413 unreachable dead code | `1100MB` / `1105MB` (`max-request-size` stays above `max-file-size` so the multipart framing cannot refuse first) |
| `NOTENODE_UPLOAD_TEMP_DIR` | the ONE directory a multipart upload is spooled in and buffered in (`spring.servlet.multipart.location`, used by `NoteAttachmentController` while it hashes and stores) | the JVM's own tmp, on this machine `C:\msys64\tmp` |
| `NVD_API_KEY` | optional, speeds up the OWASP dependency scan | *unset* |

## Build & run

```bat
mvnw clean install -DskipTests
mvnw spring-boot:run
```

`mvnw` (Maven Wrapper) is committed, so a local Maven install is not required. Verified with
Maven 3.9.9 + Temurin JDK 17. If you prefer your own Maven: `mvn clean install -DskipTests`.

The app listens on **`http://localhost:8085`** (`NOTENODE_SERVER_PORT`). Because the OIDC
`redirect-uri` is `{baseUrl}/login/oauth2/code/keycloak`, the Keycloak client `notenode_backend`
must allow `http://localhost:8085/*` in **Valid redirect URIs** and `http://localhost:8085` as a
**Web origin** — a realm configured for `:8080` will reject the login with
`redirect_uri` mismatch (same for the post-logout redirect).

```bat
REM override when you want another port, then point the smoke script at it:
mvnw spring-boot:run -Dspring-boot.run.arguments=--server.port=8090
..\scripts\smoke.sh                                  REM defaults to http://localhost:8085
BASE_URL=http://localhost:8090 ..\scripts\smoke.sh   REM explicit override
```

## Security scans

```bat
mvnw verify
set NVD_API_KEY=... && mvnw verify      REM recommended: without a key NVD downloads are rate limited
```

A `nvd-api-key` profile is activated automatically when `NVD_API_KEY` is present
(or `-Denv.NVD_API_KEY=...`). The key is never stored in the repository.

## Runtime dependencies

| Service | Default | Start |
|---|---|---|
| PostgreSQL 16 | `localhost:5432` | see [`../setup/README.md`](../setup/README.md) |
| MinIO | `localhost:9000` | `minio.exe server MYDATADIR` |
| Keycloak | `localhost:8081` | `kc.bat start-dev --http-port=8081` with `KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD` **set from your own secrets, not from a file** |
| NoteNode backend | `localhost:8085` | `mvnw spring-boot:run` — **not 8080**, that port belongs to an unrelated local server |

## Frontend

```bat
cd ..\frontend\notenode-app
npm install
npm run dev -- --host
```

---

## Added forward 2026-11-14 (A8) -- what this file under-reports, measured today

Everything above stands exactly as committed, including line 3 ("Spring Boot 3.5 / Java 17 REST API"), the recipe at line 34 (`mvnw clean install -DskipTests`) and the table at 69-70. Corrections are written here rather than typed over them (house rule; gotcha G40).

### What is stale, and what the command answers

| Line above | Answer today | How it was read |
|---|---|---|
| "Spring Boot **3.5** / Java 17" (line 3) | **Spring Boot 4.1.2**, `java.version` **17** | `backend/pom.xml`, the parent `<version>` line. 3.5.16 was the baseline (`v0.1.0-baseline`), **4.1.1** landed in `P1` (`v0.2.0-backend4`), **4.1.2** in `P6` (`v0.5.0-p6-signoff`); the bump's own reason is written in that pom's comment block |
| `mvnw clean install -DskipTests` (line 34) | **not the house way any more.** This repository's own discipline forbids `clean` and forbids `-A`. The shape in use is offline and incremental: `./mvnw -o test` then `./mvnw -o -DskipTests verify`, run through `bash scripts/gate.sh backend` | `scripts/gate.sh` (157 lines) and the gate records under `logs/gate/` (**156** folders, newest `20261114-232127`) |
| the env table at 17-24 | **it still holds**, and it grew | `backend/src/main/resources/application.yaml` is **154** lines today; `:84` `NOTENODE_DB_USER`, `:85` `NOTENODE_DB_PASSWORD`, `:104-105` the Keycloak client id and secret, `:114` and `:117` the issuer placeholder, `:120-123` the object-store block are all still `${VAR:default}` placeholders. **New since that table was written:** `:33` `timeout: ${NOTENODE_SESSION_TIMEOUT:2h}` (ruled "2 hours" by the owner, landed at `c472572`, measured alive at 1 h 53 m 53 s of quiet and dead at 4 h 30 m 54 s -- before it, 0 line of this file set a timeout and Spring's own 30-minute default stood) |
| "The app listens on `http://localhost:8085`" (line 41) | true **of the native half**, and it is now only one of two | the container half answers at its published door **8087** and, through the static host, at **8086** |
| Keycloak "Valid redirect URIs must allow `http://localhost:8085/*`" (line 43) | true, **and not sufficient** | the same client's rows also carry `http://localhost:8086/*` in `redirect_uris` and `http://localhost:8086` in `web_origins`, set at the owner's console; and the realm's own issuer is **no longer** `http://localhost:8081` -- Keycloak's discovery document answered `"issuer":"http://172.28.171.126:8081/realms/notenode"` at this stop, because `deploy/compose.yaml` pins `KC_HOSTNAME` through `KC_PUBLIC_HOST`, a value that moves with a WSL restart. The tracked placeholder is still `localhost:8081`; the value that runs lives in the git-ignored `deploy/.env` and `application-dev.yaml`, **0 byte of which was opened to write this** |
| the stack table at 69-70 (`minio.exe server MYDATADIR`, `kc.bat start-dev`) | **the native half only** | the container half brings its own `silo` and `keycloak` up through `deploy/compose.yaml`; `scripts/stack.sh` (235 lines) manages the native half and its `stop_component` guard checks the real holder of a port before it stops it |

### Three things this file does not mention that a backend change now has to know

1. **0 actuator, still.** `grep -n actuator backend/pom.xml` answers 4 hits and **all four are comments** saying actuator is 0 in the build and 0 in the shipped jar. `/actuator/health` answers **401**, not 404, because the security filter speaks before the router. The app container's health probe therefore hits **`/login`** with `curl -sf` (`ASK 214` row 2, landed at `bd207d2`): it reports healthy only when the application RENDERS a page.
2. **A container build exists.** `deploy/Containerfile.backend` copies `backend/target/*.jar`, so the jar the gate's own `verify` produces is the artifact; the build runs from the **repository root** (`podman build -f deploy/Containerfile.backend --tag localhost/notenode-backend:local .`) and `bash scripts/deploy.sh recreate-backend` then recreates the app container **together with** the static host, because `deploy/nginx.conf` resolves the `notenode_backend` alias once, at its own start-up. A recreate kills the app's live sessions, so a fresh browser login comes AFTER it.
3. **`JAVA_HOME` is not in an MSYS shell (gotcha G11).** `scripts/gate.sh` exports it itself at `:137-140` from a JDK parent directory. A hand that calls `./mvnw` directly in this shell gets `The JAVA_HOME environment variable is not defined correctly` and runs **0 test** -- that exact wall is recorded at `docs/DEPLOY-PLAN.md` section 42.

### What this section does not do

An append at the end of this file: 0 line above it was edited, moved or removed, including line 3, line 34 and the table at 69-70. It builds nothing and runs nothing: 0 `mvnw`, 0 gate run, 0 test, 0 jar, 0 image, 0 container, 0 dependency fetched, 0 SQL, 0 credential read or printed, 0 byte of any git-ignored config opened. No tag, branch, merge or push (23 tags, 0 at HEAD, 0 remotes). Docs path only, staged by that path and by that path alone, never `-A`. ASCII only, 0 CR.
