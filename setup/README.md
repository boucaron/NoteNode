# setup/ — database, storage and identity bootstrap

This folder holds the **manual** bootstrap of NoteNode's runtime dependencies.
It is deliberately Windows/`.bat` based (the current dev machine); P6.3 of
[`docs/MASTER_PLAN.md`](../docs/MASTER_PLAN.md) replaces it with `docker-compose`.

## Layout

| Path | Tracked | Purpose |
|---|---|---|
| `sql/createSchema.SQL` | yes | Full schema: tables, indexes, triggers, history chain functions, grants |
| `sql/attachmentsSchema.SQL` | yes | `notenode_attachments` metadata table (MinIO side) |
| `sql/user.SQL` | yes | Creates the `notenode` app role — **password comes from `NOTENODE_DB_PASSWORD`** |
| `sql/userKeycloak.SQL` | yes | Creates the `keycloak` role — **password comes from `KEYCLOAK_DB_PASSWORD`** |
| `sql/script.bat` / `sql/scriptKeycloak.bat` | yes | Bootstrap runners; they refuse to run when the env var is missing |
| `docker/postgresql.dockerfile` | yes | Postgres 16 image — build it with **`setup/` as the build context** (see below) |
| `dumps/backup.bat` | yes | `pg_dump` helper |
| `dumps/*.tar` and the loose dump files | **NO** (git-ignored) | Your real database backups — they stay on disk, they are simply not versioned any more |

## Bootstrap order (fresh machine)

The `.bat` helpers use relative `-f` paths, so **run them from `setup\sql`**:

```bat
cd setup\sql

REM 1. notenode database + schema + app role
set NOTENODE_DB_PASSWORD=<strong-password>
script.bat

REM 2. keycloak database + role
set KEYCLOAK_DB_PASSWORD=<strong-password>
scriptKeycloak.bat

REM 3. attachments table (only if you did not restore a full dump)
psql -U postgres -h localhost -p 5432 -d notenode -f attachmentsSchema.SQL
```

Then configure the application (**from the repository root**):

```bat
copy backend\src\main\resources\application-dev.yaml.example backend\src\main\resources\application-dev.yaml
copy frontend\notenode-app\.env.example frontend\notenode-app\.env.local
REM fill both with your hosts + credentials (both files are git-ignored)
```

## Postgres container

The image deliberately **bundles no SQL**: initdb cannot supply the psql variables that
`user.SQL` needs, and `createSchema.SQL` (a `pg_dump`) contains `OWNER TO postgres` statements.
So the image starts a clean cluster and you bootstrap it from the host, exactly like the manual flow.

```bat
docker build -f docker/postgresql.dockerfile -t notenode-postgres setup\docker
docker run -d --name notenode-postgres -p 5432:5432 -e POSTGRES_PASSWORD=<strong-password> notenode-postgres

REM bootstrap (run from setup\sql, against the published port)
set NOTENODE_DB_PASSWORD=<strong-password>
psql -h localhost -U postgres -d notenode -f createSchema.SQL
psql -h localhost -U postgres -d notenode -v notenode_password="%NOTENODE_DB_PASSWORD%" -f user.SQL
psql -h localhost -U postgres -d notenode -f attachmentsSchema.SQL
```

Notes:
- `POSTGRES_USER=postgres` is required (the dump re-assigns ownership to `postgres`).
- The application connects as `notenode` (created by `user.SQL`) — the admin and app accounts are
  intentionally different.
- `setup/dumps/notenode_backup.tar` can be restored into the container with
  `docker exec -i notenode-postgres pg_restore -U postgres -d notenode --clean --if-exists < notenode_backup.tar`.

## Backups

`dumps/backup.bat` produces tar archives **on purpose into this folder**, and `.gitignore` keeps
them out of the repository (a 41 MB `pg_dump` committed to git bloats history permanently, and it
contains real notes + Keycloak users).

⚠️ Old dumps **are** present in git history (`setup/dumps/*.tar`, commits `3156282`, `dc605eb`,
`b6335d6`). They are small (65–88 KB notenode, 556 KB keycloak) but they are real data: see
[`docs/SECRETS.md`](../docs/SECRETS.md) for what to do before this repo ever gets a public remote.

## Restore

```bat
pg_restore -h localhost -U postgres -d notenode --clean --if-exists setup\dumps\notenode_backup.tar
pg_restore -h localhost -U postgres -d keycloak  --clean --if-exists setup\dumps\keycloak_backup.tar
```
