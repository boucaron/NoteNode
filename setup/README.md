# setup/ -- database, storage and identity bootstrap

This folder holds the **manual** bootstrap of NoteNode's runtime dependencies. It is deliberately
Windows/`.bat` based, because that is how the native half of this machine runs.

The container half has its own home now: `deploy/compose.yaml` plus `scripts/deploy.sh` and
`scripts/preflight.sh` (podman, reached through WSL on this box). Nothing in `setup/` is superseded by it --
the compose stack brings up its own `postgres:16`, its own `keycloak` and its own object store -- but a
bring-up there reads the same credential contract this folder documents -- `deploy/.env.example` asks for
`NOTENODE_DB_PASSWORD`, `NOTENODE_APP_DB_PASSWORD` and `KC_DB_PASSWORD`, and refuses rather than guessing when
one of them is empty -- and the SQL in this folder is still applied **by hand, by the owner only**.

## Layout

| Path | Tracked | Purpose |
|---|---|---|
| `sql/createSchema.SQL` | yes | Full schema: tables, indexes, triggers, history chain functions, grants |
| `sql/attachmentsSchema.SQL` | yes | `notenode_attachments` -- the metadata row the object store's bytes are described by |
| `sql/user.SQL` | yes | Creates the `notenode` app role -- **password comes from `NOTENODE_DB_PASSWORD`** |
| `sql/appRole.SQL` | yes | Creates the SECOND runtime role, `notenode_app`: CONNECT + schema USAGE, SELECT/INSERT/UPDATE on the tables, DELETE held on `public.note_attachment` only, and `ALTER DEFAULT PRIVILEGES ... WITHOUT DELETE` so a table built later cannot re-widen it. It grants table by table, so every table must already exist |
| `sql/attachmentActiveFlag.SQL` | yes | Gives `public.note_attachment` its `active boolean NOT NULL DEFAULT true` column: an inactive pair is the design (soft delete only, no purge, no reverse read) |
| `sql/p5_*.SQL` / `sql/p8_*.SQL` | yes | The applied chain, in the order each file's own header rules it -- not numeric order: `p5_26` is applied **before** `p5_24`, and `p5_27` last of that group; then `p8_30 -> p8_31 -> p8_32 -> p8_33 -> p8_34`. `p5_13` / `p5_15` are already inside `createSchema.SQL`; `p5_14` / `p5_16` are row repairs and stay out of the bootstrap on purpose (`p5_16` is a DELETE purge, and a purge has no place in a build script) |
| `sql/p8_35_historyParentFolderKey.SQL` | yes | **The owner applies it by hand only, outside the runner** (it was in neither the chain above nor `script.bat`). Adds the `NOT VALID` foreign key `note_history.parent_notenode_id -> notenode(id)`. A fresh bootstrap through `script.bat` does NOT carry this key; validation does NOT need it, so the runner stands as it is. (The cell's full static determination and application record: Appendix.) |
| `sql/userKeycloak.SQL` | yes | Creates the `keycloak` role -- **password comes from `KEYCLOAK_DB_PASSWORD`** |
| `sql/script.bat` / `sql/scriptKeycloak.bat` | yes | Bootstrap runners; they refuse to run when their environment variable is missing |
| `sql/keycloakSchema.SQL` | yes | **PARKED -- see the last section.** Never applied, and it stays un-applied by ruling |
| `docker/postgresql.dockerfile` | yes | Postgres 16 image -- build it with **`setup/` as the build context** (see below) |
| `dumps/backup.bat` | yes | `pg_dump` helper |
| `dumps/README.md` | yes | The honest inventory of the dump files that are on disk today, and which of them the local tools can read |
| `dumps/*.tar`, `dumps/*.dump`, the loose dump bundles, `dumps/kc-export/` | **NO** (git-ignored) | Your real database backups and the Keycloak realm export folder. They stay on disk; they are not versioned (`kc-export` is an empty directory today -- no realm file has ever been exported into it by this repository) |

## Bootstrap order (fresh machine)

The `.bat` helpers use relative `-f` paths, so **run them from `setup\sql`**:

```bat
cd setup\sql

REM 1. notenode database + schema + the two application roles.
REM    Both variables are required: script.bat refuses with a named reason when either is missing,
REM    so no default credential can be created by accident.
set NOTENODE_DB_PASSWORD=<strong-password>
set NOTENODE_APP_DB_PASSWORD=<strong-password>
script.bat

REM 2. keycloak database + role
set KEYCLOAK_DB_PASSWORD=<strong-password>
scriptKeycloak.bat
```

`script.bat` is not three lines any more. It applies, in order: `createSchema.SQL`, `user.SQL`,
`attachmentsSchema.SQL`, `p5_18`, `p5_19`, `p5_20`, `p5_21`, `p5_22`, `p5_17`, `p5_23`, `p5_26`, `p5_24`,
`p5_27`, `p5_28`, `p5_29`, the whole `p8_30 -> p8_34` tag chain, then `appRole.SQL`, then
`attachmentActiveFlag.SQL`, and finally a connect as `notenode`. Read each file's own header before running
this folder's runner: the order comes from those headers and not from preference.

The runner STOPS at `p8_34`: `p8_35_historyParentFolderKey.SQL` stands outside it -- the owner applies it by hand, and a
fresh bootstrap through `script.bat` does not carry that foreign key (`ddl-auto: validate` passes without
it, so the runner stands as it is; the static determination and the application record: Appendix).

Two cautions the runner cannot take for you:

- **On a database that already exists, `appRole.SQL` is the wrong tool to re-run.** Its `ALTER ROLE ...
  PASSWORD` line turns a second run into a **password rotation**. To apply it to a live database, run that
  file once on its own. The same is true of `attachmentActiveFlag.SQL`: a live `ALTER` is applied
  deliberately, not as a side effect of re-running a build script.
- **A freshly applied chain and a restarted application belong together.** `application.yaml` runs
  `ddl-auto: validate`: a column the Java model maps and the database does not have refuses the boot, so the
  column first and the code after.

Then configure the application (**from the repository root**):

```bat
copy backend\src\main\resources\application-dev.yaml.example backend\src\main\resources\application-dev.yaml
copy frontend\notenode-app\.env.example frontend\notenode-app\.env.local
REM fill both with your hosts + credentials (both files are git-ignored)
```

## Postgres container

The image deliberately **bundles no SQL**: initdb cannot supply the psql variables that `user.SQL` needs, and
`createSchema.SQL` (a `pg_dump`) contains `OWNER TO postgres` statements. So the image starts a clean cluster
and you bootstrap it from the host, exactly like the manual flow.

```bat
docker build -f docker/postgresql.dockerfile -t notenode-postgres setup\docker
docker run -d --name notenode-postgres -p 5432:5432 -e POSTGRES_PASSWORD=<strong-password> notenode-postgres

REM bootstrap (run from setup\sql, against the published port 5432).
REM The three files the older shape of this recipe listed (createSchema, user, attachmentsSchema) are NOT
REM enough to boot the application: application.yaml runs ddl-auto: validate, so every table and mapped
REM column the code expects must exist. The published port is 5432, so the runner applies as-is -- stop
REM whatever on the host holds 5432 first:
set NOTENODE_DB_PASSWORD=<strong-password>
set NOTENODE_APP_DB_PASSWORD=<strong-password>
script.bat
REM (p8_35 is applied by hand by the owner here too: script.bat does not carry it -- see the Layout table.)
```

`docker` is not on the PATH of the shell this repository is developed in; on this machine the container half
runs on **podman through WSL**, and the tracked stack brings `postgres:16` up itself through
`deploy/compose.yaml` (`bash scripts/deploy.sh up`). The commands above are the manual route for a machine
that does have `docker`.

Notes:
- `POSTGRES_USER=postgres` is required (the dump re-assigns ownership to `postgres`).
- The application connects as `notenode` (created by `user.SQL`) or as `notenode_app` (created by
  `appRole.SQL`) -- the admin and application accounts are intentionally different, and `appRole.SQL` exists to
  give the running application a role that holds no DELETE.
- A dump restored into a container needs a **matching major version** -- see the next section.

## Restore

**Version first, every time.** Every dump currently sitting in `setup/dumps/` is listed in
[`dumps/README.md`](dumps/README.md), and they are not the same generation:

| Dump on disk | `pg_dump` archive version | Restorable with this machine's PostgreSQL 16 tools? |
|---|---|---|
| `notenode_live_20261112.dump` (2026-11-12) | **1.15** | **yes** -- it came from the 16 line |
| `nodenode_backup` (tar bundle of `pg_dump -Fd`), `notenode_backup_14052026.tar` | **1.16** (PostgreSQL 17 era) | **no** -- the 16.x `pg_restore` refuses them with `error: unsupported version (1.16) in file header`, and the 16.x `psql` does not know `\restrict`, which the bundle's own `restore.sql` uses. |

The keycloak dumps -- `keycloak_live_20261112.dump`, `keycloak_backup`, `keycloak_backup_14052026.tar` -- are not on
disk as of 23 Dec 2026 (`dumps/README.md` listed the two backups until the `78baac7` re-take corrected it); this
table is re-taken against `ls setup/dumps`.

1.16 is the **PostgreSQL 17** archive format. Loading a 17 dump into a 16 server is an unsupported downgrade --
the `CREATE DATABASE ... LOCALE_PROVIDER = libc LOCALE = ...` line alone is PG17-only syntax. Install PostgreSQL
**17** and restore the 1.16 files with 17 tools.

**Nothing Postgres is on the PATH here.** `psql`, `pg_dump` and `pg_restore` live at
`C:\Program Files\PostgreSQL\16\bin` (the 16 line installed on this machine, used by full path in every recipe
below), and the 17 tools have to be installed before the 1.16 files can be touched.

```bat
REM 0. stop whatever connects to the database first (the NoteNode backend holds a session)
REM 1. the bundles named *_backup are tar bundles of pg_dump -Fd (toc.dat + <oid>.dat + restore.sql):
REM    pg_restore cannot read them from stdin, extract them first
tar -xf setup\dumps\nodenode_backup -C C:\temp\nbdir

REM 2. the target ROLE must exist before the restore: the dump re-issues GRANT ... TO notenode
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5432 -U postgres -c "CREATE ROLE notenode LOGIN PASSWORD '<from application-dev.yaml>'"

REM 3. restore into an existing database. NO -C : the dump contains DROP DATABASE notenode,
REM    and -C would execute it against whatever you point at
"C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5432 -U postgres -d notenode -j 4 -v --no-owner C:\temp\nbdir

REM 4. the custom-format dumps (PGDMP header) restore directly -- the 2026-11-12 dump with the 16 tools,
REM    the 2026-05-14 tar with the 17 tools:
"C:\Program Files\PostgreSQL\16\bin\pg_restore.exe" -h localhost -p 5432 -U postgres -d notenode -v --no-owner setup\dumps\notenode_live_20261112.dump
"C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5432 -U postgres -d notenode -v --no-owner setup\dumps\notenode_backup_14052026.tar

REM 5. verify
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5432 -U postgres -d notenode -c "\dt+" -c "select count(*) from note;" -c "select count(*) from notenode_attachments;"
```

A rehearsal into a scratch database is safer than a live cutover: create an empty `notenode_restore`
database and pass `-d notenode_restore` (no `-C`) -- the objects land in the copy and the live
`notenode` database is untouched. Rehearsing on a second cluster/port (e.g. 5433) also leaves `scripts/stack.sh`
and `docs/baseline/` untouched -- restoring the real `notenode` database replaces the small fixture set
that every `docs/baseline` byte length and hash was computed from, so **re-run the baseline captures
afterwards**.

A dated measurement note qualifies which dump files go straight to `pg_restore` and which must be
extracted first: see Appendix -- dump-format measurement note (2026-11-15).

## Backups

`dumps/backup.bat` produces tar archives **on purpose into this folder**, and `.gitignore` keeps them
out of the repository (a 41 MB `pg_dump` committed to git bloats history permanently, and it contains real
notes + Keycloak users). Note what it writes: `-F t` tar files named `*_backup.tar`, which is **not** the shape
of the directory-format bundles and custom-format dumps that already sit in that folder -- `setup/dumps/README.md`
names each file and what it really is.

Old dumps are **not** present in this repository's git history, and they are not on disk today either: this
line used to say they exist in git history (`setup/dumps/*.tar`, commits `3156282`, `dc605eb`, `b6335d6`), and
re-measured, that claim does not hold -- none of the three commits resolves in this repository's object
database (`git cat-file -e`), and no commit on any ref ever tracked a dump under `setup/dumps/` (`git log
--all --name-only -- setup/dumps/` touches only `README.md` and `backup.bat`). The small 2025 dumps the old
claim described (65-88 KB notenode, 556 KB keycloak) were real data; what is on disk today is listed in
[`dumps/README.md`](dumps/README.md), git-ignored like all of it -- still real data: see
[`docs/SECRETS.md`](../docs/SECRETS.md) for what to do before this repo ever gets a public remote.

## `sql/keycloakSchema.SQL` is PARKED: it is not for this schema

Ruled 2026-11-03: the owner answered `1` to a question put in the project's plan records; the records that held
the question have since left the tree, and the ruling stands.

The file `sql/keycloakSchema.SQL` (13 lines) creates a `users` table. It has **never been applied**
to this application's database, and it stays un-applied **by ruling, not by accident**.

Why: ownership here is decided from the caller's own credentials -- the name carried in the token
(`preferred_username`, falling back to the token's `sub`), read once per request and used to filter
every query. That is the design an earlier phase of the project plan landed, and this setup re-measured it live on the wire.

What to do with it:

- Do **not** run it while setting up or restoring this application.
- Do not assume `public.users` exists. It does not: measured 2026-11-03, no rows in
  `information_schema.tables` for that name.
- Do not treat it as work owed. Building that table later is a decision of its own, and it costs
  more than the file: a superuser hand to apply it (the `notenode` role holds no CREATE in
  `public`), new grants for `notenode`, and application code that writes and reads the table.
- Keeping the file rather than deleting it is part of the same ruling: it stays as the shape an
  earlier draft proposed, named here so nobody re-discovers it as news.

# Appendix -- audit & record history (moved verbatim, not deleted)

Moved out of the operational path at the readability pass; the blocks below stand byte for byte as they were written, 0 line edited in the move (house rule: dated records are immutable).

## The p8_35 Layout cell and the runner note (moved verbatim)

The Layout-table cell as it stood, 0 line edited in the move:

| `sql/p8_35_historyParentFolderKey.SQL` | yes | **Owner-hand only, outside the runner** (named at the public-remote review; it was in neither the chain above nor `script.bat`). Adds the `NOT VALID` foreign key `note_history.parent_notenode_id -> notenode(id)`. Applied 25 Nov 2026 by the owner's own `psql` on BOTH live databases (native 5432 and container 5433 -- the file's own header carries the measurements and the owner's word "Ok A"). A fresh bootstrap through `script.bat` therefore does NOT carry this key. Statically determined at the dangling-citation review: validation does NOT need it -- the column `parent_notenode_id` is created by `createSchema.SQL`, `NoteHistory.java:28-29` maps it as a plain `@Column` UUID (0 relationship, so 0 mapping depends on the key), and Hibernate's `ddl-auto: validate` (`application.yaml:106`) checks mapped tables and columns, NOT foreign-key constraints -- the repository's own `SetupSqlChainAgainstARealPostgresUnderTestcontainersTest` builds a database from `script.bat`'s chain alone and boots with `ddl-auto=validate` (its ROW 10), so the chain boots clean without p8_35. The runner stands as it is; the difference a fresh bootstrap carries is exactly this one key -- data integrity on new writes on the live databases, 0 bootstrap correctness |

The "Bootstrap order" note as it stood:

The runner STOPS at `p8_34`: `p8_35_historyParentFolderKey.SQL` stands outside it -- owner-hand, already
applied by hand on 25 Nov 2026 to both live databases, and a fresh bootstrap through `script.bat` does not
carry that foreign key (see the Layout table row for the static determination: `ddl-auto: validate` passes
without it, so the runner stands as it is).

## A note on this file

Updated in place on the owner's word of 2026-11-15 ("Update the stale items"). What this file used to say --
that `docker-compose` was still a future phase replacing this bootstrap, that `attachmentsSchema.SQL` was the
"MinIO side", and that **every** dump in `setup/dumps/` is a PostgreSQL 17 (archive 1.16) file -- is removed
from here and not purged: every line reads back with `git log -p --follow setup/README.md`. The dump
generations above were re-taken at this stop by reading each file's own `PGDMP` header bytes.

## One more measurement, written beside the two blocks above it (2026-11-15, the same pass -- the sentence in the note above over-reaches, and it is named rather than retyped)

The note above says the dump generations were re-taken "by reading each file's own `PGDMP` header bytes". That is true of **three** files and false of three others, so the readings are spelled out here:

| File | First bytes, read by `od` / `head -c 8` | Format | What this hand measured, and what it did not |
|---|---|---|---|
| `notenode_live_20261112.dump` | `P G D M P` then `1 . 15` | custom (`PGDMP`), archive **1.15** | header read here |
| `keycloak_live_20261112.dump` | `P G D M P` then `1 . 15` | custom (`PGDMP`), archive **1.15** | header read here |
| `notenode_backup_14052026.tar` | `P G D M P` then `1 . 16` | custom (`PGDMP`), archive **1.16** | header read here |
| `nodenode_backup` | `t o c . d a t` | **tar bundle**, no `PGDMP` header at the front | format read here; its 1.16 is this repository's own record (`dumps/README.md`, and the `ASK 168` reading in `docs/P8-PLAN.md`), 0 header claim made here |
| `keycloak_backup` | `t o c . d a t` | **tar bundle**, no `PGDMP` header | same as the row above |
| `keycloak_backup_14052026.tar` | `t o c . d a t` | **tar bundle**, no `PGDMP` header | same as the row above; `md5sum` answers `b7af63ec...` for `keycloak_backup` and `a56725c8...` for `keycloak_backup_14052026.tar` -- the same 557,056 bytes, 0 identical content, so one is not a copy of the other |

**What that changes in the recipe above, which is left exactly as it was written.** Only the three `PGDMP` files go to `pg_restore` straight from their path: the 1.15 pair with the 16 tools, `notenode_backup_14052026.tar` with the 17 tools. The three tar bundles do not: extract one with `tar -xf` first (step 3's shape) and point `pg_restore` at the **extracted directory**. The step 4 line above that hands a `*_backup` tar path to `pg_restore` is the older wording this repository carried; it is named here, not edited there.

## Readability pass: the operational-path clauses moved out (moved verbatim)

The operational-path text as the previous readability pass left it, 0 line edited in this move; the plain replacements stand in the file body above.

The opening paragraph's closing clause, as it stood: "the SQL in this folder is still applied **by the owner's hand only**".

The Layout-table p8_35 cell's provenance clause, as it stood: "**Owner-hand only, outside the runner** (named at the public-remote review; it was in neither the chain above nor `script.bat`)." (The cell's full record stands in the appendix section above, unchanged.)

The keycloakSchema section's ruling lines, as they stood: "Ruled 2026-11-03, P5.2 ASK 11 (the owner's answer `1`)." and "That is the design P5.1 landed and this phase re-measured live on the wire."

The restore table's 1.16 row, as it stood, closed with: "Gotcha **G22**".

## Readability pass 2 (de-jargon): the operational clauses moved out (moved verbatim)

Moved out of the operational path at the final de-jargon pass; the blocks below stand byte for byte as the file body carried them before the move, 0 line edited (house rule: dated records are immutable).

The Layout-table p8_35 cell's opening clause, as it stood:

**Owner-hand only, outside the runner** (it was in neither the chain above nor `script.bat`).

The "Bootstrap order" runner note, as it stood:

The runner STOPS at `p8_34`: `p8_35_historyParentFolderKey.SQL` stands outside it -- owner-hand, and a
fresh bootstrap through `script.bat` does not carry that foreign key (`ddl-auto: validate` passes without
it, so the runner stands as it is; the static determination and the application record: Appendix).

The Postgres-container recipe's REM line, as it stood:

REM (p8_35 stays owner-hand here too: script.bat does not carry it -- see the Layout table.)

The keycloakSchema section's ruling and design lines, as they stood:

Ruled 2026-11-03: the owner answered `1` to P5.2 ASK 11, a question in the project's plan records.

That is the design phase P5.1 of the project plan landed and this phase re-measured live on the wire.
