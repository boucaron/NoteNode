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
| `NOTENODE_POST_LOGOUT_REDIRECT_URI` | post-logout landing URL | `http://localhost:8080/` |
| `NOTENODE_COOKIE_SECURE` | session cookie `Secure` flag | `false` (`true` behind TLS) |
| `NOTENODE_MAX_FILE_SIZE` / `NOTENODE_MAX_REQUEST_SIZE` | attachment upload limits | `256MB` |
| `NVD_API_KEY` | optional, speeds up the OWASP dependency scan | *unset* |

## Build & run

```bat
mvnw clean install -DskipTests
mvnw spring-boot:run
```

`mvnw` (Maven Wrapper) is committed, so a local Maven install is not required. Verified with
Maven 3.9.9 + Temurin JDK 17. If you prefer your own Maven: `mvn clean install -DskipTests`.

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

## Frontend

```bat
cd ..\frontend\notenode-app
npm install
npm run dev -- --host
```
