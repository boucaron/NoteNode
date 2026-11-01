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
