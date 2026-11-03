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
- `setup/dumps/` dumps can be restored into a container **only with a matching major version**: the
  dumps on this machine are archive **version 1.16 (PostgreSQL 17)**, so the `postgres:16` image above
  cannot read them. For those files use `docker run … postgres:17` (or install PostgreSQL 17 locally);
  for the tracked `setup/sql/createSchema.SQL` (a plain-SQL dump of 16.6) either major works.

## Restore

⚠️ **Version first.** Every dump currently sitting in `setup/dumps/` was produced by **pg_dump 17.5**
(archive version **1.16**), while this machine runs PostgreSQL **16.8** — the 16.x `pg_restore` refuses
them with `error: unsupported version (1.16) in file header`, and the 16.x `psql` does not know
`\restrict`, which the dump's own `restore.sql` uses. So: install PostgreSQL **17** and restore with
17 tools (gotcha **G22**). Loading a 17 dump into a 16 server is an unsupported downgrade — the
`CREATE DATABASE … LOCALE_PROVIDER = libc LOCALE = …` line alone is PG17-only syntax.

```bat
REM 0. stop whatever connects to the database first (the NoteNode backend holds a session)
REM 1. the dumps named *_backup are tar bundles of pg_dump -Fd (toc.dat + <oid>.dat + restore.sql):
REM    pg_restore cannot read them from stdin, extract them first
tar -xf setup\dumps\nodenode_backup -C C:\temp\nbdir

REM 2. the target ROLE must exist before the restore: the dump re-issues GRANT ... TO notenode
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5432 -U postgres -c "CREATE ROLE notenode LOGIN PASSWORD '<from application-dev.yaml>'"

REM 3. restore into an existing database. NO -C : the dump contains DROP DATABASE notenode,
REM    and -C would execute it against whatever you point at
"C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5432 -U postgres -d notenode -j 4 -v --no-owner C:\temp\nbdir

REM 4. the custom-format dumps (notenode_backup_14052026.tar -> header "PGDMP") restore directly:
"C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5432 -U postgres -d notenode -v --no-owner setup\dumps\notenode_backup_14052026.tar
"C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5432 -U postgres -d keycloak  -v --no-owner setup\dumps\keycloak_backup

REM 5. verify
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5432 -U postgres -d notenode -c "\dt+" -c "select count(*) from note;" -c "select count(*) from notenode_attachments;"
```

A rehearsal into a scratch database is safer than a live cutover: create an empty `notenode_restore`
database and pass `-d notenode_restore` (no `-C`) — the objects land in the copy and the live
`notenode` database is untouched. Rehearsing on a second cluster/port (e.g. 5433) also leaves `scripts/stack.sh`
and `docs/baseline/` untouched — restoring the real `notenode` database replaces the small fixture set
that every `docs/baseline` byte length and hash was computed from, so **re-run the baseline captures
afterwards**.

## Backups

`dumps/backup.bat` produces tar archives **on purpose into this folder**, and `.gitignore` keeps
them out of the repository (a 41 MB `pg_dump` committed to git bloats history permanently, and it
contains real notes + Keycloak users).

⚠️ Old dumps **are** present in git history (`setup/dumps/*.tar`, commits `3156282`, `dc605eb`,
`b6335d6`). They are small (65–88 KB notenode, 556 KB keycloak) but they are real data: see
[`docs/SECRETS.md`](../docs/SECRETS.md) for what to do before this repo ever gets a public remote.

## `sql/keycloakSchema.SQL` is PARKED: it is not for this schema

Ruled 2026-11-03, P5.2 ASK 11 (the owner's answer `1`). Appended as a new section; nothing above
this line was rewritten.

The file `sql/keycloakSchema.SQL` (13 lines) creates a `users` table. It has **never been applied**
to this application's database, and it stays un-applied **by ruling, not by accident**.

Why: ownership here is decided from the caller's own credentials -- the name carried in the token
(`preferred_username`, falling back to the token's `sub`), read once per request and used to filter
every query. That is the design P5.1 landed and this phase re-measured live on the wire.

What to do with it:

- Do **not** run it while setting up or restoring this application.
- Do not assume `public.users` exists. It does not: measured 2026-11-03, 0 rows in
  `information_schema.tables` for that name.
- Do not treat it as work owed. Building that table later is a decision of its own, and it costs
  more than the file: a superuser hand to apply it (the `notenode` role holds no CREATE in
  `public`), new grants for `notenode`, and application code that writes and reads the table.
- Keeping the file rather than deleting it is part of the same ruling: it stays as the shape an
  earlier draft proposed, named here so nobody re-discovers it as news.
