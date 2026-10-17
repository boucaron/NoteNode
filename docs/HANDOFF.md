# P0 execution status / handoff

> Snapshot taken on **2026-10-17**, branch **`chore/repo-hygiene`** (based on `master`).
> Plan being executed: [MASTER_PLAN.md](MASTER_PLAN.md) §4 (P0 — repo hygiene & safety net).
> Audit that motivated it: [../REPO_ANALYSIS.md](../REPO_ANALYSIS.md).

---

## 1. Git state right now

| Item | Value |
|---|---|
| Current branch | `chore/repo-hygiene` |
| Baseline tag | **`v0.1.0-baseline`** (created, on `master` history) |
| Commits made on this branch | `20b90cb` chore(repo): .gitignore + Maven Wrapper + untrack DB dumps · `5c48ec8` chore(repo): .gitattributes · `3a3a073`→ shown as `3a3a07b` refactor(config): profiles + env placeholders |
| Merge into `master` | **NOT done yet** |
| Tag `v0.1.1` | **NOT created yet** |
| Remote | none configured (`git remote -v` empty) — nothing was ever pushed |
| Pre-existing tags | `BasicFrontEnd`, `BasicFrontEndWithBackend`, `PrimeVueLast`, `AddedNoteMenu`, `AddedKeycloakWithURLRedirection`, `AddedDBHistoryNoteNode` |

> **Updated later the same day (P0 closed, P1 opened):** `chore/repo-hygiene` merged into `master`
> with `--no-ff` → `933ecb5`, tagged **`v0.1.1`**; WIP parked on **`wip/auth-session`** (`1be4f45`);
> P1 running on **`p1/spring-boot-4.1.1`** (`87fdffa`, `56a3413`, `a406dab`, `dbfc59b`, `36e211f`).
> Remote is still **empty** — nothing has ever been pushed. `./mvnw` needs `JAVA_HOME` exported
> (new gotcha G11).

Local toolchain verified: JDK `C:\Program Files\Eclipse Adoptium\jdk-17.0.14.7-hotspot` (17.0.14),
Maven `C:\DEVJAVA\apache-maven-3.9.9-bin\apache-maven-3.9.9` (3.9.9), node 24.21.0, npm 11.19.0.
`backend/mvnw` installed (`distributionType=only-script`, Maven 3.9.9) and **`./mvnw -v` verified**,
**`./mvnw -DskipTests compile` verified green** after the Java config edits.

---

## 2. DONE ✅

| Plan item | What was actually done |
|---|---|
| **P0.1** baseline | `git tag -a v0.1.0-baseline` |
| **P0.2** `.gitignore` | root file added: build output, node_modules, `.env*`, `application-local.yaml`, `application-dev.yaml`, `setup/dumps/*` (with `!backup.bat`, `!README.md` exceptions), logs, `backend/output{,_tree}`, `*.~`, `**/.vscode/*` + `!.vscode/extensions.json`, dependency-check reports |
| **P0.3** purge noise | deleted on disk (all regenerable): `README.md~`, `LICENSE.md~`, `frontend/notenode-app/README.md~`, `src/main.ts~`, `vite.config.ts~`, `backend/output`, `backend/output_tree`, `backend/target/`, empty `NoteNode/` dir. **DB backups were NOT touched** (user decision) |
| **P0.5** secrets out of tracked files | `application.yaml` → `${VAR:default}` only; new `application-dev.yaml.example`; real `application-dev.yaml` **created on disk with the previous values** and git-ignored (stack keeps working unchanged); `pom.xml` NVD key removed → `nvd-api-key` profile activated by `NVD_API_KEY`; `backend/README.md` no longer prints `KEYCLOAK_ADMIN_PASSWORD=changeme` |
| **P0.8** config profiles / no LAN IP in tracked files | `application.yaml` (placeholders + `spring.profiles.active=dev` + fixed `logging:` which was wrongly nested under `spring:`), `WebConfig.java` reads `notenode.cors.allowed-origins`, `SecurityConfig.java` reads `notenode.auth.post-logout-redirect-uri`, `vite.config.ts` proxy target from `VITE_BACKEND_URL` + `.env.example`, Dockerfile has no baked password |
| **P0.10** docs baseline | `docs/README.md` (index), `docs/SECRETS.md`, `docs/baseline/README.md`, `docs/baseline/smoke-ui.md` (22-step manual checklist), `setup/README.md`, `setup/dumps/README.md`, rewritten `backend/README.md` (env var table + `mvnw`), rewritten `frontend/notenode-app/README.md`, root `README.md` Docs + Quick-start sections |
| extra: **P0.7** Maven Wrapper | `mvnw`, `mvnw.cmd`, `.mvn/wrapper/maven-wrapper.properties` committed |
| extra: `.gitattributes` | eol rules (see gotcha G2) |
| extra: SQL bootstrap de-secreted | `user.SQL` uses `:'notenode_password'`, `userKeycloak.SQL` uses `:'keycloak_db_password'`; `script.bat` / `scriptKeycloak.bat` (rewritten, CRLF) refuse to run when `NOTENODE_DB_PASSWORD` / `KEYCLOAK_DB_PASSWORD` is unset; `scriptKeycloak.bat` now exists (was untracked) |
| extra: Dockerfile fixed | no SQL bundled (initdb cannot supply psql variables, and the dump contains `OWNER TO postgres`), `POSTGRES_USER=postgres` required, `POSTGRES_PASSWORD` only at run time; old bugs: `COPY ./sql/*.sql` glob never matched the uppercase `.SQL` files, `notenodeadm` user mismatched the app role |
| extra: smoke harness | `scripts/smoke.sh` written (read-only, 11 GET probes, `--save`, `--auth --cookie "SESSION=..."`, `--list` endpoint inventory, detects "wrong service on the port") |

---

## 3. REMAINING ⬜ (finish P0, in this order)

> **Closure update (later the same day): R1 → R5 are DONE.**
> `chore/repo-hygiene` (10 commits) was merged into `master` with `--no-ff` → `933ecb5`,
> tagged **`v0.1.1`**. All four P0 gates passed (clean `git status`, ignore checks, secret audit
> empty on the tracked tree, `./mvnw -q -DskipTests compile` green). Extra commits beyond R1–R3:
> `chore(repo): .gitattributes — keep Dockerfile and *.example LF as well` and
> `chore(sql): renormalise setup/sql/*.SQL to LF` (line-ending only, `git diff -w` empty).
> **R6 (real smoke baseline) and R7 (credential rotation) are still open** — R6 is blocked on the
> stack not running (G4) and port 8080 being squatted by `python.exe` (G3). Details in
> [MASTER_PLAN.md](MASTER_PLAN.md) §4 “P0 sign-off”. The table below is kept as the original plan.

| # | Task | Detail / command |
|---|---|---|
| **R1** | Commit the 3 pending logical commits (files are already edited on disk, **unstaged**) | `chore(setup):` `setup/README.md`, `setup/dumps/README.md`, `setup/sql/{user.SQL,userKeycloak.SQL,script.bat,scriptKeycloak.bat}`, `setup/docker/postgresql.dockerfile` · `chore(frontend):` `vite.config.ts`, `.env.example`, `frontend/notenode-app/README.md` · `docs:` `README.md`, `REPO_ANALYSIS.md`, `docs/**`, `scripts/**` |
| **R2** | **Commit files that tracked code already imports** (repo cannot build without them) | `frontend/notenode-app/src/utils/dateUtils.ts` (imported by `DesktopLayout.vue:126` and `MobileLayout.vue:105` — not `HistoryDialog.vue`, which does not import it) → separate commit `fix(frontend): track src/utils/dateUtils.ts`. Also commit `frontend/notenode-app/public/vite.svg` (Vite public dir) and `frontend/notenode-app/.vscode/extensions.json` |
| **R3** | **P0.4** park WIP/broken files on a branch so `master` ends with nothing untracked | create `git branch wip/auth-session master`, `git checkout wip/auth-session`, add + commit: `backend/.../controller/LogController.java`, `backend/.../controller/MinioController.java`, `frontend/.../components/SessionTimeoutDialog.vue`, `frontend/.../services/cookieTools.ts`; then `git checkout chore/repo-hygiene` (they disappear from the working tree but live on the branch; recover one with `git checkout wip/auth-session -- <path>`) |
| **R4** | P0 exit gate checks | `git status --short` → clean (only ignored noise) · `git check-ignore backend/src/main/resources/application-dev.yaml setup/dumps/notenode_backup.tar` → both ignored · secret audit from `docs/SECRETS.md` §1 must return nothing outside `REPO_ANALYSIS/MASTER_PLAN/SECRETS` · `cd backend && ./mvnw -q -DskipTests compile` green |
| **R5** | Merge + tag | `git checkout master && git merge --no-ff chore/repo-hygiene -m "chore: P0 repo hygiene & safety net" && git tag -a v0.1.1 -m "P0 done"` |
| **R6** | **Capture the real smoke baseline** (blocked until the stack runs) | start Postgres + MinIO + Keycloak + backend (`8085`), then `scripts/smoke.sh --save`; see gotcha G3 (NoteNode no longer uses 8080). Also log the first run of `docs/baseline/smoke-ui.md` |
| **R7** | **Secrets rotation** (documentation exists, the act is still owed) | `docs/SECRETS.md` §2 checklist: Postgres role, Keycloak client secret, MinIO keys, NVD key, Keycloak admin/DB role. Optional: `git filter-repo --path setup/dumps --invert-paths` **before** P1 if the repo will ever get a remote |
| **R8** | P0 sign-off note | append a "P0 complete — commit …, gate results" line to `docs/MASTER_PLAN.md` §4 (or to `docs/README.md`) so P1 starts from a known state |

After R5 the plan continues with **P1 (Spring Boot 4.1.1)** and, in parallel, **P2 (Quasar 2.35.1 /
Vite 8.3.4 / @quasar/vite-plugin 2.0.2 / Pinia 4.1.0 / vditor 3.11.3)** — targets already pinned and
verified in `docs/MASTER_PLAN.md` §2.

---

## 4. Gotchas discovered (do not re-learn them the hard way)

| ID | Gotcha | Status / rule |
|---|---|---|
| **G1** | `core.ignorecase=true` on Windows: a `.gitignore` line `NoteNode/` **matched `backend/src/main/java/com/notenode`** and git refused to add the Java package files | fixed (pattern removed + warning comment added in `.gitignore`). Never add a case-ambiguous pattern that matches `notenode` |
| **G2** | `core.autocrlf=true` turns shell scripts into CRLF → `./mvnw` / `scripts/*.sh` break with `\r` errors in Git Bash/MSYS | fixed with `.gitattributes`: `mvnw`/`*.sh`/`*.SQL`/`*.yaml`/`*.java` = LF, `*.bat`/`*.cmd` = CRLF |
| **G3** | **port 8080 on this machine is occupied by `python.exe` (PID 6900, `BaseHTTP/0.6 Python/3.13.15`) answering 404 for everything** — it is an unrelated **OpenAI-compatible local server**, not NoteNode. `scripts/smoke.sh` detects it and exits 1 with "SUSPECT" | **resolved by moving NoteNode off 8080 to `8085`** (P1): `server.port=${NOTENODE_SERVER_PORT:8085}`, and `scripts/smoke.sh`, `VITE_BACKEND_URL`, CORS `allowed-origins` and `post-logout-redirect-uri` all default to 8085. The foreign server keeps 8080. Consequence: the Keycloak client `notenode_backend` must list `http://localhost:8085/*` (redirect URIs) + `http://localhost:8085` (web origin) |
| **G4** | No NoteNode runtime is up: nothing listening on 5432 / 8081 / 9000 / 5173 | start the stack before any baseline or P1 verification |
| **G5** | `user.SQL` / `userKeycloak.SQL` now **require** `-v notenode_password=…` / `-v keycloak_db_password=…`; running them by hand without it fails | run them through `script.bat` / `scriptKeycloak.bat` (which need `NOTENODE_DB_PASSWORD` / `KEYCLOAK_DB_PASSWORD`) |
| **G6** | `application.yaml` no longer contains the real LAN/credential values; they live in the **ignored** `backend/src/main/resources/application-dev.yaml` (already created on this machine) and `VITE_BACKEND_URL` in `.env.local` | a fresh clone must `cp application-dev.yaml.example application-dev.yaml` and `cp .env.example .env.local` |
| **G7** | DB dumps stay **on disk** in `setup/dumps/` but are **no longer tracked** (`git rm --cached`, user decision "do not remove the backups"); 2025-era dumps are still in history | see `docs/SECRETS.md` §3 |
| **G8** | OWASP plugin now reads the NVD key from the `nvd-api-key` profile (`NVD_API_KEY` or `-Denv.NVD_API_KEY=`); without a key the scan is slow/rate-limited | export `NVD_API_KEY` before `./mvnw verify` |
| **G9** | Root `README.md` was edited (Docs + Quick start sections, PrimeVue claim replaced by Quasar) but **not committed** | commit in R1 |
| **G10** | `spring.profiles.active` defaults to `dev`, and the `dev` profile file is ignored → on a machine without it the app starts with `localhost` defaults and **empty** DB/Keycloak/MinIO credentials | intentional; documented in `backend/README.md` and `setup/README.md` |

### 4.1 New gotchas from the P1 start (same day, after R1–R5)

| ID | Gotcha | Status / rule |
|---|---|---|
| **G11** | `JAVA_HOME` is **not defined** in Git Bash / MSYS shells → `./mvnw` dies with “The JAVA_HOME environment variable is not defined correctly” | `export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot"` before every `./mvnw` call (the wrapper converts it internally with `cygpath`); `./mvnw -v` then reports Maven 3.9.9 + Java 17.0.14 |
| **G12** | The Maven local repository is `C:\Users\admin\.m2\repository` — `/home/admin/.m2` only contains `wrapper/` | matters when you want to inspect resolved artefacts (e.g. reading `spring-configuration-metadata.json` out of the Boot 4.1.1 jars to audit `application.yaml` keys) |
| **G13** | Postgres **is** listening on 5432 (PID 7448; `psql` at `C:\Program Files\PostgreSQL\16\bin\psql.exe`), so G4 is only half true any more | Keycloak (8081), MinIO (9000) and Vite (5173) are still down but **installed**: `C:\Users\admin\Downloads\keycloak-26.0.7\keycloak-26.0.7\bin\kc.bat` (conf already `db=postgres`, `http-port=8081`) and `C:\Users\admin\Downloads\minio\minio.exe` (data dir `minio\storage` with `notenodebucket`). NoteNode now wants **8085**, not 8080 (G3) |
| **G14** | The live `notenode` DB contains only `note`, `note_history`, `notenode`, `notenode_history`: **`notenode_attachments` is missing**, so the backend aborts at `Schema validation: missing table [notenode_attachments]` (`ddl-auto: validate`) | bootstrap ran `createSchema.SQL` + `user.SQL` only. `script.bat` now also runs `attachmentsSchema.SQL` (`a406dab`); for the existing DB: `psql -U postgres -d notenode -f setup/sql/attachmentsSchema.SQL`. This is a data/schema gap, **not** a Spring Boot 4 regression. Still: never delete or move anything in `setup/dumps/` (G7) |
| **G15** | 64 tracked files were stored CRLF/mixed because they predate `.gitattributes` → every single-line edit showed a whole-file diff | fixed in `dbfc59b` (`chore(repo): renormalise …`, line-ending only) + `36e211f`. `wip/auth-session` (`1be4f45`) was cut **before** that commit, so merging it back later shows the same EOL-only churn — take the LF side |

---

## 5. Files created or modified in this session

**Created:** `.gitignore`, `.gitattributes`, `backend/mvnw`, `backend/mvnw.cmd`,
`backend/.mvn/wrapper/maven-wrapper.properties`, `backend/src/main/resources/application-dev.yaml.example`,
`backend/src/main/resources/application-dev.yaml` (ignored), `frontend/notenode-app/.env.example`,
`scripts/smoke.sh`, `docs/README.md`, `docs/SECRETS.md`, `docs/baseline/README.md`,
`docs/baseline/smoke-ui.md`, `docs/HANDOFF.md` (this file), `setup/README.md`, `setup/dumps/README.md`,
`setup/sql/scriptKeycloak.bat`, `REPO_ANALYSIS.md`, `docs/MASTER_PLAN.md`.

**Modified:** `backend/src/main/resources/application.yaml`, `backend/pom.xml`,
`backend/.../config/WebConfig.java`, `backend/.../config/SecurityConfig.java`, `backend/README.md`,
`frontend/notenode-app/vite.config.ts`, `frontend/notenode-app/README.md`, `setup/sql/user.SQL`,
`setup/sql/userKeycloak.SQL`, `setup/sql/script.bat`, `setup/docker/postgresql.dockerfile`, `README.md`.

**Deleted (regenerable only):** `README.md~`, `LICENSE.md~`, `frontend/notenode-app/README.md~`,
`frontend/notenode-app/src/main.ts~`, `frontend/notenode-app/vite.config.ts~`, `backend/output`,
`backend/output_tree`, `backend/target/`, empty `NoteNode/`.

**Untouched on purpose:** everything in `setup/dumps/` except the added `README.md` (and the
`backup.bat` line-ending check).
