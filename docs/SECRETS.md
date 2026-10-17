# Secrets & credential handling

P0 (repo hygiene) moved every credential out of tracked files. This file records **what was
exposed**, **what to rotate**, and **what still sits in git history**.

## 1. Current state after P0

| Credential | Where it used to be | Where it is now |
|---|---|---|
| PostgreSQL app role `notenode` | `backend/src/main/resources/application.yaml`, `setup/sql/user.SQL` | `backend/src/main/resources/application-dev.yaml` (**git-ignored**) + `NOTENODE_DB_PASSWORD` env var for the bootstrap script |
| Keycloak client secret (`notenode_backend`) | `application.yaml` | `application-dev.yaml` (ignored) / `NOTENODE_KEYCLOAK_CLIENT_SECRET` |
| MinIO access + secret key | `application.yaml` | `application-dev.yaml` (ignored) / `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY` |
| OWASP dependency-check NVD API key | `backend/pom.xml` | `NVD_API_KEY` env var (auto-activated Maven profile) or `-Denv.NVD_API_KEY=...` |
| Keycloak DB role | `setup/sql/userKeycloak.SQL` | `KEYCLOAK_DB_PASSWORD` env var consumed by `scriptKeycloak.bat` |
| Postgres container password | `setup/docker/postgresql.dockerfile` | `-e POSTGRES_PASSWORD=...` at run time (nothing baked into the image) |
| Keycloak admin password | documented as `set KEYCLOAK_ADMIN_PASSWORD=changeme` in `backend/README.md` | documented as "supply your own", no literal value in the repo |
| LAN hosts (`192.168.178.32`) in `application.yaml`, `WebConfig.java`, `vite.config.ts` | tracked source | `application-dev.yaml` (ignored) + `notenode.cors.allowed-origins` property + `VITE_BACKEND_URL` in `.env.local` (ignored) |

Audit command (should print nothing outside ignored files):

```bash
grep -rn "changeme\|notenodeminio\|REDACTED-KEYCLOAK-CLIENT-SECRET-A\|keycloakPassword\|d72e3ab0-696e\|192\.168\.178\.32" \
  --exclude-dir=node_modules --exclude-dir=target --exclude-dir=.git . | grep -v "REPO_ANALYSIS\|MASTER_PLAN\|SECRETS"
```

## 2. Rotation checklist (these values are **already public in git history**)

Even though they are now in ignored files, the old values remain in commits since 2024-12-15.
Treat them as burned.

| # | What to rotate | How |
|---|---|---|
| 1 | Postgres role `notenode` | `psql -U postgres -d postgres -c "ALTER ROLE notenode WITH PASSWORD '<new>'";` then update `application-dev.yaml` (or `NOTENODE_DB_PASSWORD`) |
| 2 | Keycloak client secret | Keycloak Admin → Realm `notenode` → Clients → `notenode_backend` → Credentials → **Regenerate secret**; update `application-dev.yaml` |
| 3 | MinIO root credentials | regenerate `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` used to start MinIO (`minio server MYDATADIR` with new env), update `application-dev.yaml`. Longer term: give the backend its own MinIO user limited to `notenodebucket` instead of root |
| 4 | NVD API key | revoke/reissue on the NVD portal, then export as `NVD_API_KEY` (CI secret in P6) |
| 5 | Keycloak admin + Keycloak DB role | `kc.bat` admin credentials + `ALTER ROLE keycloak WITH PASSWORD '<new>';` |
| 6 | Database dumps in history | see §3 |

⚠️ Nothing is exposed **publicly today**: this repository has **no git remote configured**
(`git remote -v` is empty). The urgency rises the moment a remote/public mirror is added.

## 3. Dumps that are already in history

```
setup/dumps/notenode_backup.tar   (old versions: 87 KB, 74 KB, 65 KB)  commits 3156282, dc605eb, b6335d6
setup/dumps/keycloak_backup.tar   (556 KB)                             commit b6335d6
```

They contain real notes and Keycloak user rows. Working-tree copies (41 MB) are now untracked.
Before publishing this repo (or when a remote is added), decide:

| Option | Command | Consequence |
|---|---|---|
| Rewrite history (recommended before going public) | `git filter-repo --path setup/dumps --invert-paths` (install: `pip install git-filter-repo`) | rewrites every commit SHA → force-push, everyone re-clones. **Do it before P1 so the phase tags stay meaningful** |
| Keep history private | do nothing, keep the repo private | the 2025 dumps stay readable to anyone with repo access |

## 4. Rules going forward

1. Credentials live in `application-dev.yaml`, `.env.local`, or environment variables — never in
   `application.yaml`, `pom.xml`, `*.SQL`, `*.bat`, or docs.
2. Templates are committed as `*.example` / `.env.example` with `CHANGE_ME` placeholders.
3. `git push` is preceded by the audit command of §1 when a config file changed.
4. Any credential that appears in a diff is rotated, not just removed.
5. From P6 on, CI reads secrets from repository secrets — never from the working tree.
