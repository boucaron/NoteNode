# setup/dumps — local database backups

Everything in this folder **except `backup.bat` and this file** is git-ignored:

```
setup/dumps/*
!setup/dumps/backup.bat
!setup/dumps/README.md
```

Reason: a `pg_dump` of the NoteNode database contains **real notes and Keycloak users**, and a
41 MB tar committed to git stays in history forever. Keep the backups here on disk, back them up
out-of-band, and never commit them.

| File on disk (these are the **actual** names) | What it really is |
|---|---|
| `nodenode_backup` (42 MB, **name is a typo of `notenode_…`**) | tar bundle of a **directory-format** `pg_dump -Fd` of `notenode` (`toc.dat`, `4978…4982.dat`, `restore.sql`) — **made by pg_dump 17.5 from a PostgreSQL 17.5 server**, so archive version **1.16**. Contents: ~79 notes, ~1734 `note_history` rows, ~41 nodes, ~13 attachments — **much richer than the current live DB**, which is the `createSchema.SQL` bootstrap + demo data |
| `notenode_backup_14052026.tar` (318 KB) | `pg_dump` **custom** format (`PGDMP`, version 1.16), 14 May 2026 snapshot — **not** a copy of `nodenode_backup` (different md5, 100× smaller) |
| `notenode_live_20261112.dump` (92 KB) | `pg_dump` **custom** format (`PGDMP`, archive version 1.15) snapshot of the **live** `notenode` database, taken 12 Nov 2026 from a PostgreSQL 16.8 server; unlike the two 1.16 bundles, this machine's 16.8 `pg_restore` reads it (measured, recorded in [`../../docs/STATE.md`](../../docs/STATE.md)) |
| `kc-export/` (directory, empty) | the Keycloak realm-export destination; nothing has ever been exported into it |

Two Keycloak dumps (`keycloak_backup` and `keycloak_backup_14052026.tar`, both 557 KB) are no longer
on disk; this table listed them until this re-take. Nothing in this repository records when or why
they went away -- `docs/SECRETS.md` and `docs/STATE.md` note the same disappearance.

⚠️ **The two PostgreSQL 17-era bundles cannot be restored with the PostgreSQL 16.8 tools on this
machine**: `pg_restore --list` reports `error: unsupported version (1.16) in file header` for both
(`nodenode_backup` and `notenode_backup_14052026.tar`; 1.16 = PostgreSQL 17), and `psql` 16.8 does
not understand `\restrict`, which the bundle's own `restore.sql` uses. Restoring them means
installing PostgreSQL 17 first -- gotcha **G22** (its list left the tree with `docs/HANDOFF.md` at
`69d8cc7`) and the correct command line both read in the Restore section of [`../README.md`](../README.md). Restoring
would also replace the fixture data every capture in `docs/baseline/` is computed from -> re-run
the baselines afterwards. `notenode_live_20261112.dump` is the exception: archive 1.15 from a 16.8
server, which this machine's 16.8 `pg_restore` reads without complaint.

Create a new dump: `backup.bat` (note: it produces **tar** archives named `*_backup.tar` with `-F t`,
which is *not* how the files above were made).

⚠️ Small dumps from 2025 (`65–88 KB` notenode, `556 KB` keycloak) are NOT in this repository's git history,
and they are not on disk today either (the table above lists what is). This line used to say they already exist
in git history; re-measured, that claim does not hold: no commit on any ref ever tracked a dump under
`setup/dumps/` (`git log --all --name-only -- setup/dumps` touches only `README.md` and `backup.bat`), and the
three commits cited elsewhere for the claim (`b6335d6`, `3156282`, `dc605eb`) do not resolve in this repository's
object database (`git cat-file -e`).
Rotation/handling guidance: [`../../docs/SECRETS.md`](../../docs/SECRETS.md).
