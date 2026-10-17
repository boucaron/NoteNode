# Execution status & handoff (P0 done · P1 in progress)

> §0 is the live resume point. The rest of this file is the **P0 snapshot taken on 2026-10-17** on
> branch `chore/repo-hygiene` (kept as history, with the corrections noted inline).
> Plan being executed: [MASTER_PLAN.md](MASTER_PLAN.md) §4 (P0) and §5 (P1 — Spring Boot 4.1.1).
> Audit that motivated it: [../REPO_ANALYSIS.md](../REPO_ANALYSIS.md).

---

## 0. RESUME POINT — end of the P1 finishing session (2026-10-17, afternoon)

> **Read this section first.** It supersedes §1 and §3 for *current state* — those two tables are kept
> as the historical P0 snapshot. Everything below is reproducible with
> `git log --oneline v0.1.1..p1/spring-boot-4.1.1`.

### 0.1 Repo state

| Item | Value |
|---|---|
| HEAD | branch **`p1/spring-boot-4.1.1`** @ `b1b1544`, working tree **clean** |
| `master` | `03febdd`; `chore/repo-hygiene` merged `--no-ff` → `933ecb5`, tagged **`v0.1.1`** |
| baseline tag | `v0.1.0-baseline` = `89560d5` |
| parked WIP | branch **`wip/auth-session`** = `1be4f45` (`LogController`, `MinioController`, `SessionTimeoutDialog.vue`, `cookieTools.ts`) |
| baseline branch (new) | **`baseline/v0.1.1-boot3.5.16`** = `b132439` = `v0.1.1` + cherry-pick `0f6a43d`; the recipe that produced the Boot-3.5.16 side of the baseline pair |
| commits since `v0.1.1` | 15 (`87fdffa` Boot 4.1.1 · `56a3413` §5.3 cleanups · `a406dab` script.bat · `dbfc59b`+`36e211f`+`bc8d184` EOL · `c10a655`+`b6de46b`+`fd538df` docs · `63a3c14` port 8080→8085 · `f20c07a` §0 handoff · `0f6a43d` **oauth2 provider nesting fix** · `b1b1544` **baseline pair** · `a283a2c` **scripts/stack.sh**) |
| remote | none (`git remote -v` empty) — nothing has ever been pushed |
| running stack | Postgres 5432 (pid 7448, service) · MinIO 9000 · Keycloak 8081 (`kc.bat start-dev`) · backend 8085 — started with `scripts/stack.sh start`, logs in ignored `logs/` · 8080 still the foreign server · 5173 (Vite) down |

### 0.2 DONE ✅

| Item | Evidence |
|---|---|
| **P0 fully committed & merged** (R1–R5, R8) | `933ecb5` + tag `v0.1.1`; gate results in `docs/MASTER_PLAN.md` §4 “P0 sign-off” |
| WIP parked so `master` has nothing untracked (P0.4) | `wip/auth-session` |
| Secret audit made self-clean | `fd538df`: the audit grep no longer pastes the real Keycloak secret; burned values are named by **prefix only** (new §4 rule 6 in `docs/SECRETS.md`); LAN host masked to `192.168.178.x` in tracked docs |
| Backend on Spring Boot **4.1.1** | `87fdffa`; `./mvnw -DskipTests compile` green; tree = SF 7.0.9 / Security 7.1.1 / Hibernate 7.4.5 / Tomcat 11; no `application.yaml` key needed renaming (audited against the 4.1.1 `spring-configuration-metadata.json`) |
| §5.3 cleanups, behaviour-preserving | `56a3413` (AuthController cookie dead-code removed, `permitAll("/unauthenticated")` deleted, `/notes/sorted` log → DEBUG) |
| Port 8080 abandoned → **8085** | `63a3c14`; verified: `spring-boot:run` logs `Tomcat initialized with port 8085 (http)` |
| `script.bat` now applies `attachmentsSchema.SQL` | `a406dab` |
| Line endings consistent with `.gitattributes` | `dbfc59b` (64 files, `git diff -w` empty) + `36e211f` + `bc8d184`; only `mvnw.cmd` + 3 `.bat` stay CRLF (G15/G17) |
| **`notenode_attachments` exists in the live DB** — step 1 of the old §0.3 needed no password at all | `\dt` = `note`, `note_history`, `notenode`, `notenode_attachments`, `notenode_history`; index `idx_notenode_attachments_is_deleted` present; `SELECT/INSERT/UPDATE/DELETE` granted to role `notenode`; `select count(*)` runs as `notenode` (0 rows). G14 is closed |
| **Real blocker found and fixed: a P0 config regression**, not a Boot-4 one | `0f6a43d` — `spring.security.oauth2.client.provider` had been re-nested next to `client:` during the P0 placeholder rewrite (invalid key `spring.security.oauth2.provider`), so Boot died with `Provider ID must be specified for client registration 'keycloak'`. `v0.1.0-baseline` had it correct; `v0.1.1` needed the same cherry-pick (`b132439`) to boot at all → proof it is not a Boot-4 regression. Fixed in `application.yaml`, `application-dev.yaml.example` and (indentation only) the ignored `application-dev.yaml`, which also got `issuer-uri` → `http://localhost:8081/realms/notenode` (the stale LAN host is unreachable and Boot resolves the issuer **eagerly** at startup) |
| **Backend boots on Boot 4.1.1** | `Tomcat initialized with port 8085 (http)` / `Tomcat 11.0.24` / `Started CoreApplication in 3.3 s`; Hibernate `validate` passes all 5 entity mappings; `dependency:tree` = SF 7.0.9, Security 7.1.1, Hibernate 7.4.5, postgresql 42.7.13, MinIO 8.6.0 (+ okhttp 4.12.0 / okio 3.9.0 pins, still needed) |
| Stack is up: Postgres + **MinIO 9000** + **Keycloak 8081** + **backend 8085** | Keycloak 26.0.7 joined the existing `keycloak` DB with **no schema clash** (`databasechangelog` tops out at `26.0.6-34013`); MinIO started with the root credentials read from the ignored `application-dev.yaml` (never printed) |
| **P1 gate 3 (anonymous) PASSED — baseline captured and diffed** | `docs/baseline/smoke-20261017-boot3.5.16-v0.1.1.txt` (Boot 3.5.16, run in a throw-away worktree with `SERVER_PORT=8085`) vs `smoke-20261017-boot4.1.1-p1.txt`: **every status code identical**; `diff-20261017-boot3.5.16-vs-boot4.1.1.txt` shows only the timestamp line + 3 transport differences (RFC 9728 `resource_metadata`, new public `/.well-known/oauth-protected-resource`, PKCE `code_challenge=S256`) — details in `docs/baseline/README.md` |
| Deeper transport pair | `docs/baseline/transport-20261017-boot3.5.16-v0.1.1.txt` + `-boot4.1.1-p1.txt` (22 GETs × `Accept: application/json` / `text/html`, status + headers + first 200 body bytes, session/state/nonce masked, reproducible byte-for-byte) |
| New helper: **`scripts/stack.sh`** | `status` / `start` / `stop` / `logs` for MinIO + Keycloak + backend; auto-detects `JAVA_HOME` (G11); reads MinIO creds from the ignored dev yaml without printing them; refuses to kill a process whose image name does not match the port (G3) |
| Frontend baseline captured | `docs/baseline/frontend-typecheck-2026-10-17.txt`: `npm run build` **red** (44 `vue-tsc` errors, 11 files), `npx vite build` **green** (~0.8 s) |
| Local machine mapped | Postgres 16 **up**; Keycloak 26.0.7 + MinIO **installed and now started**; 8080 = unrelated OpenAI-compatible server (PID 6900), left alone |

### 0.3 REMAINING ⬜ — the three gates that still need something from the user

Everything that could be done without a credential **is done**. What is left needs one of three
things from the user, all listed at the bottom of this section.

| # | Task | Who | Status / detail |
|---|---|---|---|
| ~~1~~ | ~~Create `notenode_attachments`~~ | — | **DONE, no password needed** — the table, its index and its grants are already in the live DB (see §0.2). G14 closed. The `postgres` superuser password is now only needed for `docs/SECRETS.md` §2 item 1 (`ALTER ROLE notenode`) |
| ~~2~~ | ~~Start MinIO + Keycloak~~ | — | **DONE** — `scripts/stack.sh start` does it in one command; Keycloak 26.0.7 accepted the existing schema (no migration clash) |
| **3** | **Teach Keycloak the new port** | **user** (admin UI, or give the agent the realm-`master` admin password) | realm `notenode` → client `notenode_backend` → Valid redirect URIs add `http://localhost:8085/*`, Web origins add `http://localhost:8085`. Today Keycloak answers **HTTP 400 `Invalid parameter: redirect_uri`** for `redirect_uri=http://localhost:8085/login/oauth2/code/keycloak`; the `redirect_uris` table still holds only `http://localhost:8080/*` for that client. An admin user `admin` exists in realm `master` (2 password credentials in the DB), so the agent could do it over the Admin REST API **if** given the password — otherwise do it in the UI |
| **4** | **Authenticated baseline** (the anonymous half of gate 3 is already done) | agent, needs 3 + a browser session | after login: `scripts/smoke.sh --auth --cookie "JSESSIONID=<from DevTools>" --save` — note the cookie name is **`JSESSIONID`**, not `SESSION` (no spring-session dependency) |
| **5** | **P1 gate 1: `./mvnw -q clean verify`** | agent, needs `NVD_API_KEY` | there is **no OWASP NVD cache on this machine** (`~/.m2/repository/org/owasp/` has plugin jars only, no `dependency-check-data`), so a keyless run would download the whole NVD feed and get rate-limited. Supply `NVD_API_KEY` (G8) — paste it, or point the agent at an untracked file that holds it |
| **6** | P1 gate 4: browser round-trip | user (+ agent for the Vite server) | start `npm run dev` (5173) and walk the 22 steps of `docs/baseline/smoke-ui.md`: tree + notes + attachments + history. Depends on 3 |
| **7** | **Close P1**: `git checkout master && git merge --no-ff p1/spring-boot-4.1.1` + `git tag -a v0.2.0-backend4` | agent | **not before 5 and 6 pass** (plan rule: a phase is done only when its gate passes) |
| **8** | P2 — **only when the user asks** | agent | Quasar 2.35.1 / Vite 8.3.4 / @quasar/vite-plugin 2.0.2 / Pinia 4.1.0 / vditor 3.11.3 + P2.6 `npm run typecheck`; starting number **44 errors**, must shrink, never grow |
| **9** | Still owed from P0 | user | R7 rotate the burned credentials (`docs/SECRETS.md` §2, 5 items); decide on `git filter-repo --path setup/dumps --invert-paths` **before** any remote is added (dumps stay on disk, untracked — never delete/move them, G7); settle decision **D4** (keep or delete `LogController`/`MinioController`, parked on `wip/auth-session`); new decision **D6** — keep or lock down the new public `/.well-known/oauth-protected-resource` endpoint (see `docs/baseline/README.md`) |

**What the agent needs from the user to finish P1:** (a) `NVD_API_KEY`, (b) the Keycloak
realm-`master` admin password **or** the two client edits done by hand in the admin UI, (c) a logged-in
`JSESSIONID` cookie for the authenticated pass, plus the browser run of step 6.

Start/stop the stack while working: `scripts/stack.sh status|start|stop|logs`.

### 0.4 Resume prompt (paste this in a fresh session)

```text
Read docs/HANDOFF.md §0 (RESUME POINT) first, then docs/MASTER_PLAN.md §5.5.
I am on branch p1/spring-boot-4.1.1 (P0 merged to master as v0.1.1). The attachments table, the
stack (Postgres 5432 / MinIO 9000 / Keycloak 8081 / backend 8085 via scripts/stack.sh) and the
anonymous baseline pair in docs/baseline are already done - do not redo them. Finish P1:
(1) run ./mvnw -q clean verify with the NVD_API_KEY I supply, (2) add http://localhost:8085/* and
the web origin to the Keycloak client notenode_backend (I give you the admin password or do it
myself), (3) authenticated pass scripts/smoke.sh --auth --cookie "JSESSIONID=..." --save plus the
22-step docs/baseline/smoke-ui.md in the browser, (4) then merge p1/spring-boot-4.1.1 into master
--no-ff and tag v0.2.0-backend4. Respect gotchas G1-G17 (JAVA_HOME auto-detected by scripts/stack.sh;
never delete or move anything in setup/dumps; keep mvnw and *.sh LF and *.bat CRLF; 8080 belongs to an
unrelated server - NoteNode is on 8085; the oauth2 client provider must stay nested under client).
Do not start P2 until I ask.
```

---

## 1. Git state right now — *historical snapshot from the middle of P0; §0 is the current state*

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

## 3. REMAINING ⬜ (finish P0, in this order) — *historical P0 plan; for what is actually left see §0.3*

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

### 4.2 Gotchas from finishing P1 (same day, afternoon)

| ID | Gotcha | Status / rule |
|---|---|---|
| **G16** | The P0 “secrets out of the tree” rewrite moved `provider:` from under `client:` to the same level, creating the invalid key `spring.security.oauth2.provider.*`. Boot binds unknown keys silently, so nothing complained until the registration had no provider and was not a `CommonOAuth2Provider`: `IllegalStateException: Provider ID must be specified for client registration 'keycloak'` | fixed in `0f6a43d` (`client.provider` re-nested). **Rule:** after any edit of the `spring.security.oauth2.*` block, boot the app once — YAML indentation errors in that block are invisible in the config metadata audit. Also remember Boot resolves `provider.<id>.issuer-uri` **eagerly** at startup, so an unreachable issuer (old LAN IP) fails the boot with `Unable to resolve Configuration with the provided Issuer` |
| **G17** | Checking out a branch that predates the EOL renormalisation (`v0.1.1`, `wip/auth-session`) makes `git status` report ~64 “modified” files and **blocks the next checkout** (“local changes would be overwritten”) | it is pure EOL churn: prove it with `git diff -w --stat` (empty) and `git diff --stat` (insertions == deletions), then leave with `git checkout -f -q <branch>`. Better: do the old-runtime run in a **`git worktree`** (`docs/baseline/README.md` recipe) so the P1 tree is never touched; a worktree also copies none of the untracked `setup/dumps/` files |
| **G18** | `scripts/smoke.sh` anonymous probes answer **401**, never 302, because `Accept: application/json` hits the resource-server bearer entry point; the same URL answers **302 → `/oauth2/authorization/keycloak`** with `Accept: text/html` | expected on both Boot 3.5.16 and 4.1.1. The login redirect only appears for browser-shaped requests — when a manual UI check “does not redirect”, check the `Accept` header first. `/oauth2/authorization/keycloak` (not `/login/oauth2/...`) is the URL that actually starts the Keycloak flow on Boot 4 |
| **G19** | Boot 4.1.1 / Spring Security 7 opens `GET /.well-known/oauth-protected-resource` **publicly** (200 JSON) and adds `resource_metadata=` to `WWW-Authenticate`, plus PKCE (`code_challenge`, `S256`) in the authorize request | recorded in `docs/baseline/README.md`; status codes unchanged, so P1 gate 3 passes. Decision **D6** (keep / lock down) is a P6 item — do not silently “fix” it during P1 |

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
