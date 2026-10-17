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
| LAN hosts (`192.168.178.x` — the last octet is deliberately not written in a tracked file) in `application.yaml`, `WebConfig.java`, `vite.config.ts` | tracked source | `application-dev.yaml` (ignored) + `notenode.cors.allowed-origins` property + `VITE_BACKEND_URL` in `.env.local` (ignored) |

### Audit commands

Run both before pushing. They look at the **tracked** tree only (`git grep`), which is what a
remote would see.

```bash
# A) any credential-looking literal in a tracked file - only the *.example CHANGE_ME
#    placeholders may remain
#    (this is the replacement for the old grep that used to paste the real secret here)
git grep -nIE "(client-secret|secret-key|access-key|password)[ ]*:[ ]*[^$ ]" -- . | grep -v CHANGE_ME \
  | grep -v '^scripts/stack.sh:'   # harness that READS the ignored dev yaml: names keys, never values

# B) the burned values of section 2, matched by PREFIX only - never write them in full here
git grep -nE "5O3SEjDENd|d72e3ab0-|notenodeminio|changeme|192\.168\.178\." -- . \
  | grep -vE "docs/(SECRETS|MASTER_PLAN|HANDOFF)\.md|REPO_ANALYSIS\.md"
```

Expected: **A prints nothing**, **B prints nothing** (after the four docs that legitimately name
the burned prefixes). The full values exist only in the ignored `application-dev.yaml` /
`.env.local`. Rule 6 of §4: a prefix is allowed in a doc, the full value is not.

## 2. Rotation checklist (these values are **already public in git history**)

Even though they are now in ignored files, the old values remain in commits since 2024-12-15.
Treat them as burned.

| # | What to rotate | How |
|---|---|---|
| 1 | Postgres role `notenode` | `psql -U postgres -d postgres -c "ALTER ROLE notenode WITH PASSWORD '<new>'";` then update `application-dev.yaml` (or `NOTENODE_DB_PASSWORD`) |
| 2 | Keycloak client secret | **DONE 2026-10-17.** Keycloak's DB had held a different secret (`lZi3…`, `client.secret.creation.time` = 2025-04-01) while the ignored `application-dev.yaml` still carried the burned `5O3S…`, which broke the OIDC code-for-token exchange (`invalid_client`, gotcha G20). The user regenerated it in Keycloak Admin → Realm `notenode` → Clients → `notenode_backend` → Credentials → **Regenerate secret**, pasted it into `application-dev.yaml` (`client-secret`), the backend was restarted (Boot reads the secret at startup) and `client_credentials` now returns a token; browser login verified. **The burned `5O3S…` is still in git history** — only history rewriting changes that (§3) |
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
3. `git push` is preceded by **both** audit commands of §1 whenever a config file changed.
4. Any credential that appears in a diff is rotated, not just removed.
5. From P6 on, CI reads secrets from repository secrets — never from the working tree.
6. Docs and plans may name a burned credential **by prefix only** (≤ 10 characters, written with an
   ellipsis, e.g. `5O3SEjDENd…`); the full value appears only in the ignored
   `application-dev.yaml` / `.env.local`. That is what lets the §1 greps run without their own
   pattern re-publishing the secret.
7. Harness code (`scripts/stack.sh`) may **name** the keys it reads out of the ignored dev yaml, but it
   must never contain or print a **value**. That is why audit A excludes that one file — the exclusion
   is documented here rather than hidden inside the script.
