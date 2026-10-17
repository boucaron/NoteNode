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
| `keycloak_backup` (557 KB) | same shape: tar bundle of a directory dump of `keycloak`, also 17.5-era |
| `notenode_backup_14052026.tar` (318 KB) | `pg_dump` **custom** format (`PGDMP`, version 1.16), 14 May 2026 snapshot — **not** a copy of `nodenode_backup` (different md5, 100× smaller) |
| `keycloak_backup_14052026.tar` (557 KB) | 14 May 2026 snapshot of `keycloak` — also a distinct md5, not a duplicate |

⚠️ **Nothing here can be restored with the PostgreSQL 16.8 tools on this machine**: `pg_restore --list`
reports `error: unsupported version (1.16) in file header` for all four (1.16 = PostgreSQL 17), and
`psql` 16.8 does not understand `\restrict`, which the dump's own `restore.sql` uses. Restoring them
means installing PostgreSQL 17 first — see gotcha **G22** in [`docs/HANDOFF.md`](../../docs/HANDOFF.md)
and the correct command line in [`../README.md`](../README.md) §Restore. Restoring would also replace
the fixture data every capture in `docs/baseline/` is computed from → re-run the baselines afterwards.

Create a new dump: `backup.bat` (note: it produces **tar** archives named `*_backup.tar` with `-F t`,
which is *not* how the files above were made).

⚠️ Small dumps from 2025 (`65–88 KB` notenode, `556 KB` keycloak) already exist in git history.
Rotation/handling guidance: [`../../docs/SECRETS.md`](../../docs/SECRETS.md).
