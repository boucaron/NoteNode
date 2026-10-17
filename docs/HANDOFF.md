# Execution status & handoff (P0 done · P1 in progress)

> §0 is the live resume point. The rest of this file is the **P0 snapshot taken on 2026-10-17** on
> branch `chore/repo-hygiene` (kept as history, with the corrections noted inline).
> Plan being executed: [MASTER_PLAN.md](MASTER_PLAN.md) §4 (P0) and §5 (P1 — Spring Boot 4.1.1).
> Audit that motivated it: [../REPO_ANALYSIS.md](../REPO_ANALYSIS.md).

---

## 0. RESUME POINT — **P1 CLOSED (merge `80769d0`, tag `v0.2.0-backend4`) and P1.1 patched on `p1.1/dependency-patch`** (2026-10-17) · next: the owed session-cookie re-capture (needs a fresh login), OWASP gate 1 when a key exists, then P2 **only on the user's go**

> **Read this section first.** It supersedes §1 and §3 for *current state* — those two tables are kept
> as the historical P0 snapshot. Everything below is reproducible with
> `git log --oneline v0.1.1..p1/spring-boot-4.1.1`.

### 0.1 Repo state

| Item | Value |
|---|---|
| HEAD | branch **`p1.1/dependency-patch`** (cut from `master` after the tag; carries the P1.1 `pom.xml` patch + its evidence), working tree **clean**, no remote |
| `master` | **`80769d0`** = the P1 merge (see §0.5; before it `03febdd` = `chore/repo-hygiene` merged `--no-ff` → `933ecb5`, tagged **`v0.1.1`**) + the P1 sign-off docs commit `bc370e9`; **P1.1 is not merged yet** |
| tag | **`v0.2.0-backend4`** → `80769d0` (annotated; the message records the two gates left open on purpose) |
| `p1/spring-boot-4.1.1` | `97b8bdb`, fully merged — `git diff p1/spring-boot-4.1.1 master` is **empty** (the merge tree == the branch tree) |
| baseline tag | `v0.1.0-baseline` = `89560d5` |
| parked WIP | branch **`wip/auth-session`** = `1be4f45` (`LogController`, `MinioController`, `SessionTimeoutDialog.vue`, `cookieTools.ts`) |
| baseline branch (new) | **`baseline/v0.1.1-boot3.5.16`** = `b132439` = `v0.1.1` + cherry-pick `0f6a43d`; the recipe that produced the Boot-3.5.16 side of the baseline pair |
| commits since `v0.1.1` | `git rev-list --count v0.1.1..v0.2.0-backend4` = **25** (24 branch commits + the merge commit; `git log --oneline v0.1.1..v0.2.0-backend4`): `87fdffa` Boot 4.1.1 · `56a3413` §5.3 cleanups · `a406dab` script.bat · `dbfc59b`+`36e211f`+`bc8d184` EOL · `c10a655`+`b6de46b`+`fd538df` docs · `63a3c14` port 8080→8085 · `f20c07a` §0 handoff · `0f6a43d` **oauth2 provider nesting fix** · `a283a2c` **stack.sh** · `b1b1544` anonymous+Bearer baseline pair · `3584539` §0 rewrite · `d110f1b` stack.sh guard fix · `f2ea771` Bearer pair docs · `a61a028` **shapes.sh** · `c022906` **session-cookie pair** · `f030894` gate-3 docs + G22 · `af3c24b` **osv-scan.py** (G23/G24) · the 16:57 authenticated **status-pair** capture `a3b1e69` · `97b8bdb` gate-4 acceptance · **`80769d0` the P1 merge** |
| remote | none (`git remote -v` empty) — nothing has ever been pushed |
| running stack | Postgres 5432 (pid 7448, service `postgresql-x64-16`, **server 16.8**) · MinIO 9000 (24984) · Keycloak 8081 (23732, `kc.bat start-dev`) · **backend 8085 = pid 31268 (Boot 4.1.1, Tomcat 11.0.27 after P1.1 — the frozen 20261017 baselines were measured on 11.0.24)** · Vite 5173 (17216) — started with `scripts/stack.sh start`, logs in ignored `logs/` · 8080 still the foreign server · worktrees: only this one (`git worktree list`) |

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
| New helper: **`scripts/stack.sh`** | `status` / `start` / `stop` / `logs` for MinIO + Keycloak + backend; auto-detects `JAVA_HOME` (G11); reads MinIO creds from the ignored dev yaml without printing them; refuses to kill a process whose image name does not match the port (G3, fixed in `d110f1b`: tasklist CSV field 2 is the image name) |
| **Keycloak client `notenode_backend` now knows 8085** (user edited it) — verified, not taken on trust | `redirect_uris` for that client = `http://localhost:8085/*` (was `http://localhost:8080/*`). `GET /oauth2/authorization/keycloak` → Keycloak **200 “Sign in to notenode”** login page with `redirect_uri=http://localhost:8085/login/oauth2/code/keycloak`; the old `400 Invalid parameter: redirect_uri` is gone |
| *(found earlier the same day, superseded by the next row)* the local client secret was stale | Keycloak's DB secret was `lZi3…` (`client.secret.creation.time` = 2025-04-01) while the ignored `application-dev.yaml` still had the burned `5O3S…` → `client_credentials` with the old value = `unauthorized_client: Invalid client credentials`: the OIDC redirect worked but the code-for-token exchange could not. **Fixed — see the RESOLVED row below** |
| **Authenticated (Bearer) gate-3 half DONE** — data payloads identical | `docs/baseline/auth-shapes-20261017-boot{3.5.16-v0.1.1,4.1.1-p1}.txt` + `diff-20261017-auth-…txt`: same status, byte length, `jq -S` canonical hash and JSON key sets for `/notenodes/active`, `/notes/sorted`, `/notes/parent/{real,zero}`, `/notesHistory/{real,zero}`, `/notes/search`, `/attachments/list`, `/attachments/download/{unknown sha}`. Real data returned (1 node `c0b38e2c…`, 2 notes, 5 history rows) → JPA + native queries + the attachments table all work under Boot 4. Two recorded differences: `/check-auth` on a **Bearer** request `302→401` (side effect of deleting `@RegisteredOAuth2AuthorizedClient` in `56a3413`; SPA unaffected) and Jackson 3 rendering (alphabetical key order, `Z` vs `+00:00`) |
| **⚠️ → ✅ RESOLVED (2026-10-17 15:43): the stale client secret that blocked local login** | Regenerated in Keycloak and pasted into the ignored `application-dev.yaml`; after `scripts/stack.sh stop backend && start backend`, `client_credentials` at `http://localhost:8081/realms/notenode/protocol/openid-connect/token` returns **HTTP 200** (the file now holds `lZi3…`, i.e. the realm value; the burned `5O3S…` is gone from the working tree). The user then logged in through the browser and `/browse` loaded → **G20 closed, §0.3 item A closed** |
| **P1 gate 3 authenticated half PASSED — session-cookie pair captured and diffed** | `docs/baseline/auth-shapes-20261017-boot{3.5.16-v0.1.1,4.1.1-p1}-authsession.txt` + `diff-20261017-authsession-boot3.5.16-vs-boot4.1.1.txt`, captured with real browser logins on both sides (the 3.5.16 side again via a throw-away worktree `../NoteNode-wt-3516`, removed afterwards). 11 probes: **same codes (`200`×7 + `404`×4), same byte lengths, same canonical sha256, same key sets**; one line of difference — the generic 404 body 114 → 109 bytes with an **identical** canonical hash (Jackson 3, G21). `/check-auth` is `200` on **both** runtimes with a session cookie → the `302→401` change is Bearer-only, i.e. the D3 footnote holds and the SPA contract is untouched. `smoke-20261017-authsession-boot3.5.16-v0.1.1.txt` keeps the authenticated status table |
| New harness: **`scripts/shapes.sh`** (`a61a028`) | authenticated payload probe: `code` + raw `bytes` + `canonical_sha256` + JSON `keys`, canonical = `jq -Sc .` with timestamps masked to `TS` (non-JSON bodies hashed as-is, `canonical=raw-text`); the method is written into the report header; GET-only; cookie/token never reaches a report |
| **Dependency vulnerability probe on both sides of the pair** — `scripts/osv-scan.py`, keyless | `docs/baseline/deps-osv-compare-20261017.txt` + `deps-osv-20261017-boot{4.1.1-p1,3.5.16-v0.1.1}.txt` + `deps-osv-20261017-boot4.1.1-p1-patched-tomcat-jackson.txt`. Boot 3.5.16 (what `master` runs today): 23 advisories affect the exact resolved versions, **14 HIGH/CRITICAL over 6 coordinates**. Boot 4.1.1: 21 / **16 over 6**. No advisory exists on the Boot 4 graph that is not already on the Boot 3.5.16 graph, and Boot 4.1.1 **removes** `spring-webmvc 6.2.19` (2 CRITICAL, fixed by the 7.0.9 it ships) and `postgresql 42.7.11` (HIGH → 42.7.13); the extra hits are the same 5 Jackson GHSA ids counted twice (`com.fasterxml.*` 2.21.5 **and** `tools.jackson.*` 3.1.5, both jars really on the classpath). → **the HIGH/CRITICAL findings are pre-existing on `master`, not a P1 regression** |
| **Patch set for P1.1 probed (pom.xml NOT modified)** | 4.1.1 is the newest 4.1.x GA on Central (only `4.2.0-M1/M2` after it) → patch per artefact via Boot's managed properties: `tomcat.version` (11.0.24 → 11.0.25 fixed, 11.0.27 newest patch), `jackson-bom.version` 3.1.5 → 3.1.7, `jackson-2-bom.version` 2.21.5 → 2.21.7, plus an explicit **`org.bouncycastle:bcprov-jdk18on` 1.86** override (it comes from `io.minio:minio` 8.6.0, it is not Boot-managed; OSV reports 0 findings for 1.85 and 1.86). Verified with command-line properties only: `-DskipTests compile` green, `dependency:list` shows 11.0.27 / 3.1.7 / 2.21.7 |
| **Gate 3 completed with the authenticated STATUS pair + a reproducibility re-capture (16:57)** | `smoke-20261017-authsession-boot4.1.1-p1.txt` (`scripts/smoke.sh --auth --save`, fresh browser login on the current 4.1.1 JVM) diffed against `smoke-20261017-authsession-boot3.5.16-v0.1.1.txt` → `diff` **exit 0**, empty: `200`×7 + `404`×4 on both runtimes (`diff-20261017-authsession-smoke-…txt`). The shapes probe was re-run in the same minute on a **different JVM and a different session** (the 15:47 cookie had died with the 15:56 restart — a stale `JSESSIONID` now provably answers `401`, same as anonymous) and reproduced every `bytes`/`canonical_sha256` exactly: `git diff` of that file = **1 line, the capture timestamp only** → the harness is reproducible, not a one-off snapshot |
| **Gate 4 is PARTIAL — ACCEPTED as such by the user (2026-10-17), tag carries the caveat** | The user’s report was “basic UI ok, super quick check” — a fast happy-path smoke after a real login, **no per-step report for steps 1–22** of `docs/baseline/smoke-ui.md`. Steps 5–21 (node CRUD, double-save skip, history dialog, upload + SHA dedup, attachments dialog, FTS search, dark mode/font, mobile, rich blocks) are **unverified on Boot 4.1.1**. Noted here so P2 does not mistake a real gap for a regression. **Decision: the user accepted this quick pass — "not a big deal, we will have to upgrade anyway" — so gate 4 closes as PARTIAL and the itemised walk is owed at the P2 checklist run, which `smoke-ui.md` requires anyway** |
| **P1.1 dependency patch round DONE on `p1.1/dependency-patch`** (2026-10-17, after the tag) | `pom.xml`: `tomcat.version 11.0.24→11.0.27`, `jackson-bom.version 3.1.5→3.1.7`, `jackson-2-bom.version 2.21.5→2.21.7`, `<bouncycastle.version>1.86` + explicit `org.bouncycastle:bcprov-jdk18on` (transitive from MinIO 8.6.0, not Boot-managed). `clean verify -Ddependency-check.skip=true` **BUILD SUCCESS**; `dependency:list` 118 runtime coordinates with exactly those versions; `osv-scan.py` **0 affecting / 0 HIGH-CRITICAL blocking** (was 21/16 over 6); backend restarted on `Starting Servlet engine: [Apache Tomcat/11.0.27]`, `Started CoreApplication in 3.144 s`; anonymous gate 3 identical (`smoke-20261017-boot4.1.1-p1-patched.txt`, exit 0 against both sides); **true A/B against the old graph** run from a throw-away worktree (`../NoteNode-wt-11024`, removed) → `auth-shapes-20261017-boot4.1.1-p1-{unpatched,patched}-bearer.txt` diff **empty (exit 0)**. Evidence + caveats: `docs/baseline/diff-20261017-p1.1-ab-tomcat-11.0.24-vs-11.0.27.txt`, `MASTER_PLAN.md` §5.6, new gotchas **G26**/**G27** |
| **B″ CLOSED — authenticated session-cookie half on the patched graph (17:17)** | Fresh login on Tomcat 11.0.27 (`/check-auth` 200 with the cookie, 401 anonymous). Status: `smoke-20261017-p1.1-authsession-boot4.1.1.txt` vs the frozen 3.5.16 table → **exit 0**. Payloads: `auth-shapes-20261017-boot4.1.1-p1.1-authsession.txt` → only the two data-drift probes moved (G27) vs the pre-patch capture, and **identical** (codes/bytes/hashes/keys) to the Bearer capture on the same process except `/check-auth` (D3). Write-up `diff-20261017-p1.1-authsession-recheck.txt` |
| Frontend baseline captured | `docs/baseline/frontend-typecheck-2026-10-17.txt`: `npm run build` **red** (44 `vue-tsc` errors, 11 files), `npx vite build` **green** (~0.8 s) |
| Local machine mapped | Postgres 16 **up**; Keycloak 26.0.7 + MinIO **installed and now started**; 8080 = unrelated OpenAI-compatible server (PID 6900), left alone |

### 0.3 REMAINING ⬜ — what is left, in order

| # | Task | Who | Status / detail |
|---|---|---|---|
| **A** | ~~Sync the Keycloak client secret into the ignored `application-dev.yaml`~~ | **user** | **DONE 2026-10-17 15:43** — regenerated in Keycloak, pasted by the user, verified with `client_credentials` (HTTP 200) and a real browser login. G20 closed |
| **B** | P1 gate 1 with the **real** OWASP run | agent, needs `NVD_API_KEY` | **DEFERRED by the user (no key available yet).** `./mvnw clean verify -Ddependency-check.skip=true` = **BUILD SUCCESS** (4.7 s, 81 MB boot jar, no test sources). Substituted today by the keyless OSV probe (see the DONE row below and gotcha **G23**). Keyless OWASP *is* possible — this machine reaches `services.nvd.nist.gov` — but the first run downloads the whole NVD feed and is rate limited |
| **B″ CLOSED — the authenticated session-cookie half re-captured on the patched graph (17:17)** | Fresh login on the Tomcat 11.0.27 backend, liveness gate `/check-auth` = **200** with the cookie / `401` anonymous. `smoke-20261017-p1.1-authsession-boot4.1.1.txt` vs the frozen Boot-3.5.16 status table → **diff exit 0** (`200`×7 + `404`×4). `auth-shapes-20261017-boot4.1.1-p1.1-authsession.txt` vs the pre-patch Boot-4 capture → only the two **data-drift** probes moved (G27); vs the Bearer capture on the same process → **identical** on all 10 probes (codes, bytes, canonical hashes, key sets), only `/check-auth` differs by design (`200`/30 B cookie vs `401`/52 B Bearer, D3). Write-up: `diff-20261017-p1.1-authsession-recheck.txt` |
| **B′** | ~~P1.1 dependency patch round~~ `tomcat 11.0.27`, `jackson-bom 3.1.7`, `jackson-2-bom 2.21.7`, `bcprov-jdk18on 1.86` | agent | **DONE 2026-10-17 on `p1.1/dependency-patch`, AFTER the tag (user decision)** — own commit, own re-verification: `clean verify -Ddependency-check.skip=true` BUILD SUCCESS, `dependency:list` confirms the four versions, `osv-scan.py` **0 affecting / 0 blocking** (`deps-osv-20261017-boot4.1.1-p1-patched-final.txt`), backend restarted on `Apache Tomcat/11.0.27`, anonymous gate 3 identical, and a true **A/B** (same harness + same data, 11.0.24 worktree vs 11.0.27) diffs **empty**. Full write-up: `MASTER_PLAN.md` §5.6 + `diff-20261017-p1.1-ab-tomcat-11.0.24-vs-11.0.27.txt`. **Not merged into `master` yet** (needs your go) |
| **B″** | ~~Session-cookie half of gate 3 re-captured on the patched graph~~ | agent + user | **CLOSED 2026-10-17 17:17** — fresh login, new label `boot4.1.1-p1.1-authsession`, status table diffs **exit 0** against Boot 3.5.16, payloads identical to the Bearer capture on the same process (only `/check-auth` differs by design) and only the two data-drift probes moved vs the pre-patch capture. See `diff-20261017-p1.1-authsession-recheck.txt` |
| **B‴** | Merge `p1.1/dependency-patch` (its tip commit) into `master` + decide a follow-up tag | agent, on your go | Everything is verified, the branch is **not** merged yet. `v0.2.0-backend4` marks the UNPATCHED graph on purpose; if you want the patched state tagged, name it (e.g. `v0.2.1-deps`) and say whether it belongs on the merge commit or on the patch commit itself |
| **C** | Authenticated **session-cookie** pass (gate 3) + gate 4 UI check | agent + user | **C-half 1 DONE (`c022906`)**, **C-half 2 DONE 2026-10-17 16:57**: the authenticated `smoke.sh --auth --save` status table is captured on Boot 4.1.1 and diffs **empty (exit 0)** against the 3.5.16 side, and the shapes probe reproduced byte-for-byte on a new JVM/session. **Still owed:** the itemised 22-step `docs/baseline/smoke-ui.md` report (gate 4) — only a quick basic pass has been reported so far, so gate 4 stays open; `smoke-ui.md` is re-run after P2/P3 anyway |
| **C′** | ~~Restore `setup/dumps/nodenode_backup` (42 MB) into Postgres~~ — **deferred by the user** | user + agent | Not a P1 task, but the finding is recorded: every dump in `setup/dumps/` is archive **version 1.16 = PostgreSQL 17** (`restore.sql` header: "Dumped from database version 17.5"), while this machine runs **16.8** and has no other Postgres → the local `pg_restore` refuses them (`unsupported version (1.16)`) and local `psql` does not know `\restrict`. See new gotcha **G22**. Restoring would also replace the fixture data every `docs/baseline` hash depends on → re-capture baselines after any restore |
| **D** | Close P1: `git checkout master && git merge --no-ff p1/spring-boot-4.1.1` + `git tag -a v0.2.0-backend4` | agent | **DONE 2026-10-17** (see §0.5 for the resulting state). `baseline/v0.1.1-boot3.5.16` (`b132439`) was **not** merged — it exists only to reproduce the Boot-3.5.16 baseline. The tag message records the two gates that are still open on purpose: OWASP gate 1 (no `NVD_API_KEY`) and the itemised 22-step UI walk (accepted as a quick basic pass) |
| **E** | P2 — **only when the user asks** | agent | Quasar 2.35.1 / Vite 8.3.4 / @quasar/vite-plugin 2.0.2 / Pinia 4.1.0 / vditor 3.11.3 + P2.6 `npm run typecheck`; starting number **44 errors**, must shrink, never grow |
| **F** | Still owed from P0 | user | `docs/SECRETS.md` §2 rotation list (item 2 is half-done: the realm secret was rotated 2025-04-01, the local file was never updated — see A); decide on `git filter-repo --path setup/dumps --invert-paths` before any remote exists (dumps stay on disk, untracked, never delete/move them, G7); decision **D4** (parked `LogController`/`MinioController` on `wip/auth-session`); decision **D6** (new public `/.well-known/oauth-protected-resource`); **D3** footnote (`/check-auth` Bearer contract changed 302→401) |

**Stack right now:** Postgres 5432 (7448, PG 16.8) · MinIO 9000 (24984) · Keycloak 8081 (23732) · **backend 8085 (31268, Boot 4.1.1 / Tomcat 11.0.27 after P1.1)** · Vite 5173 (17216) · 8080 foreign (6900). `scripts/stack.sh status|start|stop|logs`. The 3.5.16 worktree used for the authenticated pair is **gone**, and so is the P1.1 A/B worktree `../NoteNode-wt-11024` (`git worktree list` shows only this one); recreate either with the recipes in `docs/baseline/README.md`.

**How the two sides of every baseline are made** (do not try to re-run the old runtime by switching
branches in this worktree — it triggers the EOL churn of G17): `docs/baseline/README.md` §“How the
3.5.16 side of the pair was produced” — `git worktree add ../NoteNode-baseline-wt
baseline/v0.1.1-boot3.5.16`, copy `application-dev.yaml` into it, `SERVER_PORT=8085 ./mvnw
spring-boot:run`, probe, `git worktree remove --force`.


### 0.4 Resume prompt (paste this in a fresh session)

```text
Read docs/HANDOFF.md §0 (RESUME POINT) first, then docs/MASTER_PLAN.md §5.5 (P1 status) and §6 (P2).
State: P1 is CLOSED (master = 80769d0 merge of p1/spring-boot-4.1.1, annotated tag v0.2.0-backend4,
tree clean, no remote, nothing ever pushed) and P1.1 is DONE on branch p1.1/dependency-patch
(tomcat 11.0.27, jackson 3.1.7 / 2.21.7, bcprov-jdk18on 1.86 -> OSV 0 affecting / 0 blocking), NOT merged
into master yet.
Already done, do not redo: the stack (scripts/stack.sh: Postgres 16.8 on 5432, MinIO 9000, Keycloak
8081, backend 8085 = Boot 4.1.1 / Tomcat 11.0.24, Vite 5173), the regenerated Keycloak client secret
and the working browser login (G20), the config fix 0f6a43d, gate 3 on ALL THREE halves with both
status and payload comparisons (anonymous, Bearer via client_credentials, authenticated session
cookie - see docs/baseline/, diff exit 0 apart from the recorded differences), gate-1-minus-OWASP
(./mvnw clean verify -Ddependency-check.skip=true = BUILD SUCCESS), and the keyless dependency probe
on both sides (scripts/osv-scan.py -> docs/baseline/deps-osv-compare-20261017.txt: the HIGH/CRITICAL
findings are pre-existing on master, not caused by P1). NVD_API_KEY is not available - do not start an
OWASP download unless I hand you a key.
Open on purpose, do not hide them: OWASP gate 1 (needs a key), the itemised 22-step
docs/baseline/smoke-ui.md walk (gate 4 was accepted as a quick basic pass only), decisions D3 (the
/check-auth Bearer 302->401), D4 (parked LogController/MinioController on wip/auth-session), D6 (the
new public /.well-known/oauth-protected-resource), and docs/SECRETS.md §2 rotation item 2.
Next steps, in this order:
(1) Ask me whether to merge p1.1/dependency-patch (its own single commit) into master - everything is verified now,
    including the authenticated session-cookie half on the patched graph (HANDOFF 0.3 row B"), and whether
    the patched state should also get a tag (e.g. v0.2.1-deps).
    v0.2.0-backend4 marks the UNPATCHED graph on purpose, that is deliberate.
(2) OWASP gate 1 as soon as I hand you an NVD_API_KEY.
(3) P2 (Quasar 2.35.1 / Vite 8.3.4 / @quasar/vite-plugin 2.0.2 / Pinia 4.1.0 / vditor 3.11.3 + P2.6
    typecheck, starting number 44 errors, must shrink) ONLY when I ask.
Respect gotchas G1-G27, especially: scripts/stack.sh handles JAVA_HOME; never delete or move anything
in setup/dumps; mvnw and *.sh stay LF, *.bat CRLF; 8080 is a foreign server, NoteNode is 8085; run the
Boot 3.5.16 side of any baseline in a git worktree, never by checking out v0.1.1 in this worktree (EOL
churn, G17 - and G25: that churn also blocks `git merge`, here the merge commit was built with
`git commit-tree` + `git update-ref` instead); the oauth2 client provider must stay nested under client
(G16); compare authenticated payloads with scripts/shapes.sh (jq -Sc + masked timestamps) because
Jackson 3 reorders keys (G21); the local Postgres is 16.8 while every dump in setup/dumps is
PostgreSQL 17 era (G22); a JSESSIONID dies with the process that minted it, so any backend restart
needs a new login before an authenticated capture. Do not start P2 until I ask.
```

### 0.5 P1 closed — the merge of 2026-10-17, and how it had to be done

| Item | Value / command |
|---|---|
| Merge commit | **`80769d0`**, parents `03febdd` (= `v0.1.1` era `master`) + `97b8bdb` (tip of `p1/spring-boot-4.1.1`) |
| Tag | **`v0.2.0-backend4`** (annotated) → `80769d0`; the message names the two gates left open: OWASP gate 1 and the itemised UI walk |
| Fidelity check | `git diff --stat p1/spring-boot-4.1.1 master` = **empty** → the merge tree is exactly the branch tree (`master` was an ancestor of the branch: `git merge-base master p1/spring-boot-4.1.1` == `03febdd`), so a `--no-ff` merge can only produce that tree |
| Not merged, on purpose | `baseline/v0.1.1-boot3.5.16` (`b132439`) — `git merge-base --is-ancestor b132439 master` correctly **fails**; `wip/auth-session` (`1be4f45`) also still unmerged (decision **D4**) |
| **G25 — how the merge was made** | `git merge --no-ff` **aborted**: after `git checkout master`, 67 files showed as modified — pure EOL churn (G17: `git diff -w --stat` empty, insertions == deletions = 9663), and merge refuses a dirty tree. Fix that does not touch history: `NEW=$(git commit-tree 'p1/spring-boot-4.1.1^{tree}' -p $(git rev-parse master) -p $(git rev-parse p1/spring-boot-4.1.1) -F msg.txt); git update-ref refs/heads/master $NEW` — same two parents, same tree, working tree untouched — then `git checkout -f -q master` rewrites the working tree from the merged (renormalised, LF) tree and `git status` is **clean** again. Rule: **merge a phase before doing any branch-hopping in the worktree**, and never merge with EOL churn present. |
| Consequence for the tree | `master` now carries the renormalised LF blobs + `.gitattributes`, so the old churn is gone on `master`; `i/lf w/lf` for sources, `i/lf w/crlf` for `mvnw.cmd` / `script.bat` / `scriptKeycloak.bat` / `setup/dumps/backup.bat` |
| Still running | `scripts/stack.sh status`: Postgres 7448 · MinIO 24984 · Keycloak 23732 · backend **27472** (Boot 4.1.1, Tomcat **11.0.24** — the version the baselines were measured on) · Vite 17216 |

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
| **G20** | The Keycloak client secret in the **ignored** `application-dev.yaml` was stale (`5O3S…`) while the realm's real secret was `lZi3…` (rotated 2025-04-01). The OIDC redirect then looks fine and fails only at the **code-for-token exchange** (`invalid_client`, surfaced on `/login/oauth2/code/keycloak`) | **CLOSED 2026-10-17 15:43** — secret regenerated and pasted by the user, `client_credentials` now HTTP 200, browser login works. **Rule that survives the fix:** diagnose with `client_credentials` against `http://localhost:8081/realms/notenode/protocol/openid-connect/token` (`unauthorized_client: Invalid client credentials` = stale secret), and remember an auth failure *after* “the redirect URI is accepted” means **secret**, not port. After changing the secret you must **restart the backend** — Boot reads it at startup |
| **G22** | Everything in `setup/dumps/` is archive **version 1.16**, i.e. made by **pg_dump 17.5** against a **PostgreSQL 17.5** server (`restore.sql` header says so), while this machine has only `postgresql-x64-16` (server **16.8**) and `setup/sql/createSchema.SQL` is a **16.6** dump | `pg_restore --list` (16.8) refuses both the tar bundle and the extracted directory: `error: unsupported version (1.16) in file header`; `psql` 16.8 does not know `\restrict`, and the dump's own `CREATE DATABASE … LOCALE_PROVIDER = libc …` is PG17-only syntax. So those dumps are **not restoreable here without installing PostgreSQL 17** (then restore into a 17 server / scratch cluster, `-d <db>` **without `-C`** — the dump contains `DROP DATABASE notenode`). `nodenode_backup` (42 MB, today 09:53) is a *different*, much richer dataset (~79 notes, ~1734 note_history rows, ~41 nodes, ~13 attachments) than the live DB — restoring it invalidates every `docs/baseline` capture until they are re-run. Never delete or move anything there (G7) |
| **G23** | `scripts/osv-scan.py` is a **stopgap, not the gate**: OSV.dev ≠ NVD (different coverage), and its severity bands come from GitHub labels — `HIGH`+`CRITICAL` = CVSS ≥ 7, which is the same threshold as `failBuildOnCVSS=7` | Run it as `cd backend && ./mvnw dependency:list -DincludeScope=runtime -DoutputFile=/tmp/deps.txt` then `python scripts/osv-scan.py /tmp/deps.txt` (exit 1 = a HIGH/CRITICAL affects our exact version; 120 coordinates on the Boot 4 side, 104 on the 3.5.16 side, ~1 s each). Never write "the vulnerability scan passed" on the strength of this tool alone — always name which tool produced which result |
| **G24** | In the **3.5.16 worktree**, `./mvnw -o` (offline) fails on `dependency:list` with `PluginResolutionException` — that parent/plugin set is not cached in `~/.m2` the way the Boot 4 side is | Drop `-o`: this machine has internet (`repo.maven.apache.org` 200, `api.osv.dev` 200, `api.github.com` 200). `dependency:list` may write ANSI colour escapes into its output file — harmless for `osv-scan.py`, which cuts each line at `--` |
| **G21** | Jackson 3 (Boot 4) serialises JSON **alphabetically** where Jackson 2 used declaration order, and renders instants as `…Z` instead of `…+00:00`. A raw byte diff of two identical payloads therefore looks alarming (114 → 109 bytes on the 404 body) | compare with `jq -S` (canonical, key-sorted) + byte length + key sets — the method used by `docs/baseline/auth-shapes-*.txt`. Never conclude “payload changed” from a raw diff; check the frontend does not depend on key order |

### 4.3 Gotchas from closing P1 and from P1.1 (2026-10-17)

| ID | Gotcha | Status / rule |
|---|---|---|
| **G25** | `git merge --no-ff p1/spring-boot-4.1.1` **aborted** (`Merge with strategy ort failed` / `Please commit your changes or stash them`) because `git checkout master` restored the pre-renormalisation CRLF blobs: 67 files reported modified (`git diff -w --stat` empty, 9663 insertions == 9663 deletions → pure EOL churn, i.e. G17 biting the merge), and `git checkout -f -q master` did **not** clear it (`i/crlf w/crlf` against `attr/text eol=lf`) | **Rule: close a phase by merging first, branch-hopping never before a merge.** When the tree is already churned, build the merge commit without touching the working tree: `NEW=$(git commit-tree 'p1/spring-boot-4.1.1^{tree}' -p $(git rev-parse master) -p $(git rev-parse p1/spring-boot-4.1.1) -F msg.txt); git update-ref refs/heads/master $NEW; git tag -a v0.2.0-backend4 $NEW` — valid because `git merge-base master p1/spring-boot-4.1.1` == `master` (no master-only commits), so a `--no-ff` merge can only have the branch tree; verify with `git diff p1/spring-boot-4.1.1 master` (**empty**). `git checkout -f -q master` afterwards rewrites the working tree from the merged, renormalised tree → `git status` clean, `i/lf w/lf`. `wip/auth-session` will still show the same churn when it is ever merged back (G15): take the LF side |
| **G26** | The frozen **Bearer** shape pair (`auth-shapes-20261017-boot{3.5.16-v0.1.1,4.1.1-p1}.txt`, captured in `f2ea771` **before** `scripts/shapes.sh` existed) hashes the canonical body **without** the trailing newline that `jq -Sc` writes, and it recorded `location=` lines for 302s: `sha256("[]") = 4f53cda18c2baa0c…` there vs `sha256("[]\n") = 37517e5f3dc66819…` from `shapes.sh` | **Rule: canonical hashes may only be compared within one harness.** Across harnesses compare `code`, `bytes` and `keys` (they matched everywhere in the 20261017 Bearer pair). Proof recipe: `printf '[]' | sha256sum` vs `printf '[]\n' | sha256sum` |
| **G27** | `docs/baseline` payload captures are **data-sensitive**: the user’s quick UI check typed and saved a note (`test`, parent node `c0b38e2c…`), so at 17:12 `/notes/sorted` 384 → 577 B and `/notes/parent/{c0b38e2c…}` 217 → 410 B while every other probe stayed identical | Not a regression — data. Prove a payload change is not a code change with an **A/B**: same worktree, same rows, same harness, only the dependency graph differs (run the old graph from a throw-away `git worktree`, recipe in `diff-20261017-p1.1-ab-tomcat-11.0.24-vs-11.0.27.txt`). Re-capture **both** sides after any data change (a `setup/dumps` restore, a UI write, a future `smoke-write.sh` probe); `/notesHistory/{dba2c8c7…}` did not move because that is a different note than the edited one |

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
