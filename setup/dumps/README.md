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

| File on disk | Meaning |
|---|---|
| `notenode_backup.tar` | current full dump of the `notenode` database (41 MB) |
| `keycloak_backup.tar` | current full dump of the `keycloak` database |
| `*_14052026.tar` | dated snapshots produced by an older run of `backup.bat` |
| `notenode_backup`, `keycloak_backup` | untracked duplicates of the same dumps |

Create a new dump: `backup.bat`
Restore: see [`../README.md`](../README.md).

⚠️ Small dumps from 2025 (`65–88 KB` notenode, `556 KB` keycloak) already exist in git history.
Rotation/handling guidance: [`../../docs/SECRETS.md`](../../docs/SECRETS.md).
