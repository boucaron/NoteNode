# Execution status & handoff (P0 · P1 · P1.1 · P2 · **P3 all DONE, MERGED (`1d8cecb`) and tagged `v0.2.1`** · gate 4 **CLOSED: the itemised 22-step walk ran as P4 Stage 0 — 19 OK + 3 FAIL (D-1/D-2/D-3, all pre-existing), record in `docs/baseline/ui-walk-20261017-p4-pre.txt`** · the seven P3 browser click-throughs ran and passed 7/7 · **`P4.fix-1` (D-2) and `P4.fix-2` (D-3) COMMITTED on `p4/split-browse`, gates green, and both re-walked OK by the user (walk steps 13 and 20) — running log: `docs/P4-PLAN.md` §I (that file was **condensed 2026-10-18**: its §K cut-point blocks and long §J are gone, the full 900-line record is `git show a7202c3:docs/P4-PLAN.md`)** · **P4 `P4.0d` / `P4.0e` / `P4.1` / `P4.2` COMMITTED — `src/api/` exists with one shared axios client, the menu model lives in `src/features/ui/useMenu.ts`, the layout chrome lives in `src/features/navigation/useLayoutPanels.ts`, `isDark` lives in `src/stores/uiStore.ts`, `Browse.vue` is 1 967 lines, `npm test` is 4 files / 35 tests, resume point `P4.3`, two new defects found by the `P4.2` browser pass (**D-4** assistant panel white-on-white in dark mode, **CLOSED by its own fix commit `P4.fix-3` `7352039`**; **D-5** the notes-table checkbox bypasses the Unsaved-Changes dialog, **OPEN by decision D19 = option A: deferred to P4.4 + P4.5**, workaround = click the row not the checkbox), new gotcha G43)**)

> §0 is the live resume point. The rest of this file is the **P0 snapshot taken on 2026-10-17** on
> branch `chore/repo-hygiene` (kept as history, with the corrections noted inline).
> Plan being executed: [MASTER_PLAN.md](MASTER_PLAN.md) §4 (P0), §5 (P1 + P1.1), §6 (P2).
> Audit that motivated it: [../REPO_ANALYSIS.md](../REPO_ANALYSIS.md).

---

## 0. RESUME POINT — **P1 + P1.1 + P2 + P3 CLOSED and MERGED** (`80769d0`, `a5a72da`, `c13fb60`, **`1d8cecb`**) · tags: `v0.1.0-baseline`, `v0.1.1`, `v0.2.0-backend4` and **`v0.2.1` → `1d8cecb` (the P3 merge, annotated, created 2026-10-17 by the user)** — still no tag for the P1.1 or the P2 merge · gate 4 **CLOSED — the itemised 22-step walk ran as Stage 0 of P4 (19 OK + 3 FAIL, all three FAILs pre-existing and root-caused; 19 of the 22 rows are a single user batch acceptance, see `docs/baseline/ui-walk-20261017-p4-pre.txt`)** · OWASP gate 1 open · **P3 ran on `p3/quasar-cleanup` (14 commits, `14b36eb`…`ac742fa`), all three PRs done, the seven browser click-throughs passed 7/7 with the user, gate record in `docs/baseline/diff-20261017-p3-verification.txt`, merged `--no-ff` as `1d8cecb` and tagged — see §0.8. **P4 is RUNNING on `p4/split-browse`: Stages 0, 1, 2, 3, 3b, 4 + `P4.1` + `P4.2` DONE, resume point `P4.3` — see §0.3 row R8 and `docs/P4-PLAN.md` §A + §I + §J****

> **Read this section first.** It supersedes §1 and §3 for *current state* — those two tables are kept
> as the historical P0 snapshot. P1/P1.1 are reproducible with
> `git log --oneline v0.1.1..p1.1/dependency-patch`, P2 with `git log --oneline e32f9e0..p2/frontend-toolchain`.
>
> **P4-era correction (2026-10-17 21:3x), read before using any row below:** **Vite 5173 is DOWN**
> (the user stopped it for the one dependency window) and **`jwt-decode` is no longer installed**
> (`ed767f6`); **`vitest 5.0.5` now is**, with `allowScripts` recorded in `package.json`. Every row
> here that says "Vite up (26580)" or "`jwt-decode` is still installed because of G30" predates that
> window. The **live resume point for P4 is [P4-PLAN.md](P4-PLAN.md)** — its §J prompt is the one to
> paste, and its §I log says exactly which stages are done.
>
> **P4-era correction 2 (2026-10-17 23:1x, updated 23:2x):** **Vite is UP again on 5173** (the user
> started it for the walk re-checks; pid was **30552** for the step-13 re-check, observed as **17744 /
> 18796** later — treat pid claims as stale and re-read `scripts/stack.sh status`; stop Vite before any
> `npm install`/`uninstall`/`ci`, G30). **`P4.fix-1` and `P4.fix-2` are committed** on `p4/split-browse`:
> **both** have then been re-walked alone by the user with Vite up and reported **OK** — walk step 13
> (D-2) at 23:0x, walk step 20 (D-3) at 23:1x — so **D-2 and D-3 are closed on user evidence** and only
> **D-1 (step 11) stays open** until P4.4's single `treeStore`. **D12b, D16
> and the `src/mappers` sub-question are ANSWERED** (see §0.3 R4).
>
> **P4-era correction 3 (2026-10-18 00:0x):** **`P4.0d`, `P4.0e` and `P4.1` are COMMITTED** on
> `p4/split-browse` (`1b66a00`+`4af900f`, `939db0e`+`5bd9daa`, `31a614b`+`d5b66af`), tree **clean**,
> `src/api/` exists with one shared axios client, `Browse.vue` is **2 038** lines. Vite is still UP on 5173
> (**pid 10220 during the menu pass, 1568 at this close** — still not to be quoted later, G30). New gotcha **G43**: a stale
> `/tmp/msgN.txt` made `git commit -F` produce the wrong commit message with every gate green — commit
> messages now live in the git-ignored `logs/`. The **resume point is `P4.2`** (layout panels +
> `uiStore`): [P4-PLAN.md](P4-PLAN.md) §K (cut point) or its §J.1 short resume prompt. *(superseded by corrections 4 and 5 below; and the 2026-10-18 condensation of that file removed §K/§J.1 — the live pointers there are §A + §I + §J)*
>
> **P4-era correction 4 (2026-10-18 09:1x):** **`P4.2` is COMMITTED** (`67f4d7a` + the `p4.2` pair commit):
> `src/features/navigation/useLayoutPanels.ts` owns the sidebar / drag-resize / AI toggle / mobile drawer +
> mode cycle / mode chip / font scale / day-night handlers **and `isMobileLayout`** ("which layout is
> active", the flag the `P4.fix-2` watcher now keys on), and `src/stores/uiStore.ts` declares `isDark` **once**
> where `Browse.vue` had a `ref` and `HistoryDialog` re-declared it as a prop. `Browse.vue` **2 038 → 1 967**,
> `npm test` **4 files / 35 tests**, dist chain tip **`4529ee71cf69283a`**. The user's 10-item browser pass ran
> **before** the commit and the pair moved on the header line only, both sides. That pass found **two new
> defects**: **D-4** the assistant placeholder is white-on-white in dark mode (`bg-grey-2` compiles to
> `background:#f5f5f5 !important`, `body.body--dark` sets `color:#fff`, the panel's `<p>` has no colour of its
> own — `DesktopLayout.vue:118`, `MobileLayout.vue:92`), closed by its **own** fix commit, and **D-5** the notes
> table's **checkbox** path (`@update:selectedNote`) never reaches the unsaved-changes guard, which sits on the
> row-click paths — **open**, its fix belongs to `P4.4` + `P4.5` (workaround: click the row, not the checkbox).
> **The resume point is now `P4.3`** (search).
>
> **P4-era correction 5 (2026-10-18 09:2x):** **`P4.fix-3` is COMMITTED** (`7352039` + the `p4.fix3` pair, both
> sides line 1 only). **D-4 is CLOSED on user evidence**: the assistant placeholder no longer carries Quasar's
> near-white background utility (`DesktopLayout.vue` + `MobileLayout.vue` render `class="assistant-panel …"`),
> and `App.vue`'s **non-scoped** block declares both sides of the contrast once for both themes — a CSS claim is
> invisible to every gate, so the proof it landed is the two rules appearing verbatim in
> `dist/assets/index-*.css`. The user re-checked it in the browser **before** the commit (Night + Day, desktop +
> mobile `AI` panel). **D-5 got a decision: D19 = option (A)** — record it, do not hot-fix it; `P4.4` owns the
> notes selection wiring and `P4.5` owns `useUnsavedChangesGuard()`, so one guard can wrap **both** the row-click
> and the checkbox paths; the workaround (**click the row, not the checkbox**) is written into
> `docs/baseline/smoke-ui.md` step 12, and the acceptance walk must test both paths. dist chain tip:
> **`687bf56df976d86d`**. Post-tag commits **36** at this close (G40 — recount, never quote this number later).

### 0.1 Repo state

| Item | Value |
|---|---|
| HEAD | branch **`master`**, tree **clean**, no remote, nothing ever pushed. The **phase boundary is the annotated tag `v0.2.1` → `1d8cecb`** (the P3 `--no-ff` merge, parents `b6e7c8f` + `ac742fa`); on top of it sit post-tag commits — the P3 closing docs, the comment-only `Home.vue` fix, the P4 plan, the walk/defect records, P4.0b (deps) and P4.0c (vitest harness) and the Stage 0 closing commits; **count them with `git log --oneline v0.2.1..master`, never with a hash written here (gotcha G40)**. Phase branches kept: `p1/spring-boot-4.1.1`, `p1.1/dependency-patch`, `p2/frontend-toolchain`, `p3/quasar-cleanup` (`ac742fa`, fully merged); **`p4/split-browse` IS CUT (at P4 Stage 1 from the `master` tip) and P4 runs on it** |
| merge fidelity (P3) | `git diff --stat master p3/quasar-cleanup` = **empty** → merge tree == branch tree (`0702ac7f6aa7…`), dry run `git merge-tree --write-tree --messages` exit 0 with no conflict messages, `git status` clean before and after, no EOL churn. Whole merge `b6e7c8f..1d8cecb`: **31 files, +1102 / −350**; `frontend/**` alone **16 files, +504 / −344**; `git diff --stat master p3/quasar-cleanup -- backend setup scripts frontend/notenode-app/package.json frontend/notenode-app/package-lock.json` = **empty** (P3 touched no backend, no SQL, no harness, no dependency) |
| merge fidelity | `git diff --stat master p2/frontend-toolchain` = **empty** → the merge tree is exactly the branch tree; 34 files, 3498 insertions / 2542 deletions, and `git diff --stat master p2/frontend-toolchain -- backend setup scripts` = **empty** (P2 touched no backend, no SQL, no harness). `git merge-tree` dry runs before the merge all exited 0 with merge tree == branch tree (G25 plumbing not needed) |
| `master` | **`1d8cecb`** (P3 merge) ← `ac742fa` / `77129ed` (P3 walk record + tooltip fix) ← `d340965` (docs §0.8) ← **`b6e7c8f`** (docs: §0.7 P3 re-verification) ← `4421c20` ← **`c13fb60`** (P2 merge) ← `e32f9e0` ← `a5a72da` (P1.1 merge) ← `bc370e9` (P1 sign-off docs) ← **`80769d0`** (P1 merge, see §0.5) ← `03febdd` ← `933ecb5` (= `chore/repo-hygiene` merged `--no-ff`, tagged **`v0.1.1`**) |
| tag | **`v0.2.1` → `1d8cecb`** (annotated, 2026-10-17): the P3 merge. Its message names what is open at this tag — OWASP gate 1 (**R1**), the itemised 22-step UI walk (**D13**), `jwt-decode` unused (**G38/G30**), **D8 / D9 / D10 / D11 / D12**, backend **D3 / D6**, the `docs/SECRETS.md` §2 rotation list — and says `baseline/v0.1.1-boot3.5.16` and `wip/auth-session` are deliberately unmerged. Earlier: **`v0.2.0-backend4`** → `80769d0`, **`v0.1.1`** → `933ecb5`, **`v0.1.0-baseline`** → `89560d5`. Still **no tag** for the P1.1 patch graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| `p1.1/dependency-patch` | `151c987`, **fully merged** — `git diff master p1.1/dependency-patch` is **empty** |
| `p1/spring-boot-4.1.1` | `97b8bdb`, fully merged — `git diff p1/spring-boot-4.1.1 master` is **empty** (the merge tree == the branch tree) |
| baseline tag | `v0.1.0-baseline` = `89560d5` |
| `p2/frontend-toolchain` | `e577771`, **fully merged** (`c13fb60`) — cut from `e32f9e0` (`master` tip) with `git checkout -b`: **no branch-hopping happened during P2** (gotcha G25), the branch was simply stayed on |
| `p3/quasar-cleanup` | `ac742fa`, **fully merged** (`1d8cecb`) — cut from `b6e7c8f` (`master` tip) with `git checkout -b`, again no branch-hopping (G25). `git diff --stat master p3/quasar-cleanup` = **empty**. The 14 commits: `14b36eb` `58f19ed` `57f116e` `d48ac21` (PR-3.1 + capture) · `50b39c6` `02cda91` `4abe34f` (PR-3.2 + capture) · `279bc8a` `b0b5b11` `59e6b39` `ecbd99f` (PR-3.3 + capture) · `d340965` (docs §0.8) · `77129ed` (**the browser-walk fix**: the two Node menu entries that had no tooltip) · `ac742fa` (the walk record + the pre-merge and post-walk capture pairs) |
| parked WIP | branch **`wip/auth-session`** = `1be4f45` (`LogController`, `MinioController`, `SessionTimeoutDialog.vue`, `cookieTools.ts`) |
| baseline branch (new) | **`baseline/v0.1.1-boot3.5.16`** = `b132439` = `v0.1.1` + cherry-pick `0f6a43d`; the recipe that produced the Boot-3.5.16 side of the baseline pair |
| commits since `v0.1.1` | **61 at the tagged merge `1d8cecb`** (`git rev-list --count v0.1.1..v0.2.1`), 46 at `b6e7c8f` + the 14 P3 commits + the merge itself; **44 at `c13fb60`**, 28 on the old `master` (`git log --oneline v0.1.1..e32f9e0`) + the 14 P2 commits + `c13fb60`. Post-tag docs/fix commits add more — count with `git rev-list --count v0.1.1..master`, do not trust a number written here (G40). `master` side, 24 branch commits (from `87fdffa` Boot 4.1.1 to `97b8bdb` gate-4 acceptance, list in the previous version of this row) · `80769d0` P1 merge · `bc370e9` P1 sign-off docs · `151c987` **P1.1 patch round** · `a5a72da` **P1.1 merge** — the 24 branch commits, in order: `87fdffa` Boot 4.1.1 · `56a3413` §5.3 cleanups · `a406dab` script.bat · `dbfc59b`+`36e211f`+`bc8d184` EOL · `c10a655`+`b6de46b`+`fd538df` docs · `63a3c14` port 8080→8085 · `f20c07a` §0 handoff · `0f6a43d` **oauth2 provider nesting fix** · `a283a2c` **stack.sh** · `b1b1544` anonymous+Bearer baseline pair · `3584539` §0 rewrite · `d110f1b` stack.sh guard fix · `f2ea771` Bearer pair docs · `a61a028` **shapes.sh** · `c022906` **session-cookie pair** · `f030894` gate-3 docs + G22 · `af3c24b` **osv-scan.py** (G23/G24) · the 16:57 authenticated **status-pair** capture `a3b1e69` · `97b8bdb` gate-4 acceptance · **`80769d0` the P1 merge** | Breakdown: **28** on the old `master` (`git log --oneline v0.1.1..e32f9e0`) + the **14** P2 commits + `c13fb60` itself. `master` side, 24 branch commits (from `87fdffa` Boot 4.1.1 to `97b8bdb` gate-4 acceptance, list in the previous version of this row) · `80769d0` P1 merge · `bc370e9` P1 sign-off docs · `151c987` **P1.1 patch round** · `a5a72da` **P1.1 merge** — the 24 branch commits, in order: `87fdffa` Boot 4.1.1 · `56a3413` §5.3 cleanups · `a406dab` script.bat · `dbfc59b`+`36e211f`+`bc8d184` EOL · `c10a655`+`b6de46b`+`fd538df` docs · `63a3c14` port 8080→8085 · `f20c07a` §0 handoff · `0f6a43d` **oauth2 provider nesting fix** · `a283a2c` **stack.sh** · `b1b1544` anonymous+Bearer baseline pair · `3584539` §0 rewrite · `d110f1b` stack.sh guard fix · `f2ea771` Bearer pair docs · `a61a028` **shapes.sh** · `c022906` **session-cookie pair** · `f030894` gate-3 docs + G22 · `af3c24b` **osv-scan.py** (G23/G24) · the 16:57 authenticated **status-pair** capture `a3b1e69` · `97b8bdb` gate-4 acceptance · **`80769d0` the P1 merge** |
| remote | none (`git remote -v` empty) — nothing has ever been pushed |
| running stack | Postgres 5432 (pid 7448, service `postgresql-x64-16`, **server 16.8**) · MinIO 9000 (24984) · Keycloak 8081 (23732, `kc.bat start-dev`) · **backend 8085 = pid 31268 (Boot 4.1.1, Tomcat 11.0.27 — the same process every 20261017 capture was taken on)** · **Vite 5173 = UP, pid 26580** (it is what the P3 browser walk ran against, and it is why the unused `jwt-decode` is still in `package.json`: dropping it means `npm uninstall`, which needs Vite stopped, **G30**) · 8080 still the foreign server · worktrees: only this one (`git worktree list`) |

### 0.2 DONE ✅

| Item | Evidence |
|---|---|
| **P3 DONE and MERGED — `1d8cecb` (`--no-ff`), tagged `v0.2.1`** (2026-10-17) | `p3/quasar-cleanup` (14 commits, `14b36eb`…`ac742fa`) merged into `master` after a `git merge-tree --write-tree` dry run (exit 0, merge tree == branch tree). All three PRs, all gates re-measured (typecheck 0 · lint 0/28 · build green), four backend payload pairs each diffing to the header line, and **all seven browser click-throughs OK with the user** — the only defect found (2 of 19 menu entries without a tooltip) fixed in `77129ed` before the merge. Everything: `docs/baseline/diff-20261017-p3-verification.txt` + §0.8 |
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
| **Gate 4 re-run as a QUICK UI pass on the merged stack (2026-10-17 ~19:30) — ACCEPTED** | The user ran the UI after the merge and reported it OK: a happy-path pass on Boot 4.1.1 / Quasar 2.35.1 / Vite 8.3.4 / Pinia 4.1.0 / patched vditor 3.11.3, **again without the per-step 1–22 report**. Re-measured right after (19:33): `smoke-20261017-postuicheck-anonymous.txt` and `auth-shapes-20261017-postuicheck-bearer.txt` each diff against the post-merge pair with **the header line only** → the UI pass **wrote no data**, so the frozen payloads are still valid and no G27 re-capture is needed. Status is now: **gate 4 CLOSED as QUICK PASS (accepted twice by the user); the itemised walk is moved to the P4 acceptance step** (splitting `Browse.vue` is exactly when a broken flow would show up) — see **R2** and decision **D13** |
| **P1.1 dependency patch round DONE on `p1.1/dependency-patch`** (2026-10-17, after the tag) | `pom.xml`: `tomcat.version 11.0.24→11.0.27`, `jackson-bom.version 3.1.5→3.1.7`, `jackson-2-bom.version 2.21.5→2.21.7`, `<bouncycastle.version>1.86` + explicit `org.bouncycastle:bcprov-jdk18on` (transitive from MinIO 8.6.0, not Boot-managed). `clean verify -Ddependency-check.skip=true` **BUILD SUCCESS**; `dependency:list` 118 runtime coordinates with exactly those versions; `osv-scan.py` **0 affecting / 0 HIGH-CRITICAL blocking** (was 21/16 over 6); backend restarted on `Starting Servlet engine: [Apache Tomcat/11.0.27]`, `Started CoreApplication in 3.144 s`; anonymous gate 3 identical (`smoke-20261017-boot4.1.1-p1-patched.txt`, exit 0 against both sides); **true A/B against the old graph** run from a throw-away worktree (`../NoteNode-wt-11024`, removed) → `auth-shapes-20261017-boot4.1.1-p1-{unpatched,patched}-bearer.txt` diff **empty (exit 0)**. Evidence + caveats: `docs/baseline/diff-20261017-p1.1-ab-tomcat-11.0.24-vs-11.0.27.txt`, `MASTER_PLAN.md` §5.6, new gotchas **G26**/**G27** |
| **P1.1 merged into `master` — `a5a72da` (`--no-ff`), no new tag** (2026-10-17, user: “OWASP will be later, just merge”) | `git checkout master && git merge --no-ff p1.1/dependency-patch`. No EOL churn this time (`master` already carries the renormalised LF blobs, `git status` stayed clean — the G25 problem only exists on the pre-renormalisation side). `git diff --stat master p1.1/dependency-patch` **empty** after the merge; merge message lists the four versions and every re-verification result, including the tag decision (`v0.2.0-backend4` stays on the unpatched graph) |
| **B″ CLOSED — authenticated session-cookie half on the patched graph (17:17)** | Fresh login on Tomcat 11.0.27 (`/check-auth` 200 with the cookie, 401 anonymous). Status: `smoke-20261017-p1.1-authsession-boot4.1.1.txt` vs the frozen 3.5.16 table → **exit 0**. Payloads: `auth-shapes-20261017-boot4.1.1-p1.1-authsession.txt` → only the two data-drift probes moved (G27) vs the pre-patch capture, and **identical** (codes/bytes/hashes/keys) to the Bearer capture on the same process except `/check-auth` (D3). Write-up `diff-20261017-p1.1-authsession-recheck.txt` |
| Frontend baseline captured | `docs/baseline/frontend-typecheck-2026-10-17.txt`: `npm run build` **red** (44 `vue-tsc` errors, 11 files), `npx vite build` **green** (~0.8 s) |
| Local machine mapped | Postgres 16 **up**; Keycloak 26.0.7 + MinIO **installed and now started**; 8080 = unrelated OpenAI-compatible server (PID 6900), left alone |
| **P4 Stage 1 + Stage 2 DONE — branch cut and the prettier sweep** | `p4/split-browse` cut from the `master` tip and stayed on (G25). `P4.0` = `frontend/notenode-app/.prettierrc.json` (`singleQuote`, `printWidth 120`, decision **D17**) + 43 reformatted files, **+2 085 / −2 617**, `Browse.vue` 2 294 → 2 116 lines. Gates: typecheck 0 · lint 0 errors / **the same 28** `any` warnings · build 0 · **`format:check` 0 for the first time in the repo's history** · test 0. Proofs: `git diff -M --summary` empty, 106 module specifiers identical per file, `git diff --stat -- backend setup scripts` **empty**, capture pair vs the reference chain = **line 1 only** (`smoke-20261017-p4.0-anonymous.txt`, `auth-shapes-20261017-p4.0-bearer.txt`). **Honest caveat: the sweep is not bundle-neutral — new gotcha G41, full measurement in `docs/baseline/format-20261017-p4.0.txt`** |
| **P4 `P4.fix-1` (D-2) and `P4.fix-2` (D-3) DONE on `p4/split-browse` (2026-10-17 23:1x)** | Two behaviour-fix commits at the front of the branch, agreed as **D18**, each with the full gate block (**typecheck 0 · lint 0 errors / the same 28 `any` warnings · build 0 · `format:check` 0 · test 0**) and a capture pair that moved **on the header line only**: `ae61b07`+`69083c7` (a `watch(selectedHistoryEntry, …, { deep: true })` in `HistoryDialog.vue` — `deep` because QTable mutates `selected` in place and re-emits the same reference) and `29cba0e`+`9592c9d` (`Browse.vue` 115/66 lines, `git diff -w` 53/5: the mount-time `new Vditor(…)` became `buildEditor({ isMobile, initialValue, resetContentBaseline })` and a `watch(computed(() => $q.screen.lt.md))` rebuilds the editor into the container of the active layout, carrying the live text and NOT re-baselining `vditorContent`). Walk **step 13 was then re-walked by the user with Vite up (pid 30552) and reported OK**, sub-checks included (row click unchanged, unchecking keeps the last entry) and **walk step 20 was then re-walked too (23:1x, Vite up on 5173) and reported OK** — editor non-empty on both crossings of 768 px, the unsaved text carried, the layout's own toolbar, dark mode kept, and the "Unsaved Changes / Discard" guard still firing — so **D-2 and D-3 are closed on user evidence; only D-1 (step 11) stays FAIL**. A 23:19 follow-up pair (`p4.fix2walk-anonymous` + `p4.fix2walk-bearer`) proved that re-walk wrote no data: both diff **line 1 only** vs their `p4.fix2` sides. Both fixes are written into `docs/baseline/smoke-ui.md` as intentional behaviour changes. New gotcha **G42**. Scope proof still empty: `git diff --stat master p4/split-browse -- backend setup scripts` |
| **P4 Stage 4 DONE (`P4.0d` + `P4.0e`) and `P4.1` DONE (2026-10-17 23:3x → 2026-10-18 00:0x)** | `1b66a00`+`4af900f` = `git mv src/services → src/api/endpoints` (move-only; `src/mappers` **stays permanently**, it is not a deferred item; the plan's "100 % similarity" gate proved **not attainable** — 3 of the 5 files import `../models` themselves — measured 100/100/96/91/77 % with all 8 changed pairs being import specifiers) · `939db0e`+`5bd9daa` = `src/api/client.ts` per **D16** (`baseURL '/api'` + `withCredentials`, **no 401 interceptor**, no absolute `VITE_BACKEND_URL`), the 4 requesting endpoints + the router guard on it writing **prefix-free** paths, and `src/api/client.test.ts` proving the 8 composed URIs so the `/api/api/...` bug that **no gate can see** cannot hide · `31a614b` + the `p4.1` pair = the menu model moved **verbatim** out of `Browse.vue` into `src/features/ui/useMenu.ts` (5 groups / 19 entries / 19 tooltips / the comments explaining the missing shortcuts, the Alt-only Edit stubs and the P3.2 Documentation fix); `Browse.vue` 2165 → **2038**; `useMenu.test.ts` pins the 19 (group, label, icon, tooltip) tuples in order, requires a tooltip on every entry (walk step 22, bar AND drawer) and calls every `command` to prove it reaches its own handler; `MenuList.vue` untouched, `handleKeyDown` still global (P4.8 moves it), 0 `any` cleared (P4.1 owns none). Gates re-measured after the commit: **typecheck 0 · lint 0 errors / 28 `any` warnings · build 0 (824 ms) · `format:check` 0 · test 0 (3 files / 15 tests)**, dist `564f78d92e90c754 → 0f6a2e214778b87d` (identical pre-commit and post-commit). The pair moved **on the header line only, both sides** (11/11 anonymous `401`, 11/11 Bearer identical in `code` / `bytes` / `canonical_sha256` / key sets) → the menu pass wrote no data, the chain is unbroken. **The `P4.0e` rule held: the user ran the browser pass (bar AND drawer, tooltips, one entry per group, the mode chip) and reported OK before the commit** — recorded as user-reported, one pass, not itemised. New gotcha **G43** (a stale `/tmp` commit-message file put `P4.fix-1`'s text on the `P4.1` commit; fixed by amend, gates re-measured). Scope proof still empty: `git diff HEAD --stat -- backend setup scripts` |
| **P4 Stage 0 DONE — the itemised 22-step UI walk ran (D13 closed, gate 4 closed)** | `docs/baseline/ui-walk-20261017-p4-pre.txt`: **19 OK + 3 FAIL**. The 3 FAILs are steps **11 / 13 / 20**, all **pre-existing** (nothing of P4 caused them), each root-caused with `file:line` evidence: **D-1** two trees, only the main one is patched → the Move dialog goes stale and still offers deleted nodes; **D-2** `HistoryDialog` writes the preview only from `@row-click`, no watcher on `selectedHistoryEntry`; **D-3** both layouts are always mounted but Vditor is created once from the mount-time `$q.screen` snapshot → crossing 768 px shows an empty editor. **Evidence level: the other 19 steps + the 7 P2-era checkpoints + the 7 P3 click-throughs were accepted in one user batch ("mostly ok for the UI part, not a problem") with no per-step evidence** — so the P4 acceptance walk must be run per-step, with Vite up. Post-walk capture pair taken 21:44 → `smoke-20261017-p4-pre-anonymous.txt` (line 1 only) + `auth-shapes-20261017-p4-pre-bearer.txt` (3 of 11 probes moved, all data, G27; 8 identical; both fixture UUIDs intact → the fixture-UUID gotcha predicted in P4-PLAN never happened; the **G41** number was later used for the `P4.0` finding instead) |

### 0.3 REMAINING ⬜ — what is actually left (rewritten 2026-10-17, after the **P3 merge**)

> Everything that used to be in this table and is **not** listed below is **DONE** — see §0.2, §0.6
> and §0.8.
> P1, P1.1, P2 **and P3** are closed and merged; `master` = `1d8cecb` = the annotated tag `v0.2.1`.
> **P4 is RUNNING on `p4/split-browse`** (tree clean, no remote; post-tag commit count **drifts by the very
> commit that records it**, so `docs/P4-PLAN.md` §A keeps only the two closed counts — 22 at the 2026-10-17
> 23:2x close, 28 at the 23:5x close — and the rule is **always** `git log --oneline v0.2.1..HEAD`, G40):
> **Stages 0, 1, 2, 3, 3b, 4 + `P4.1` + `P4.2` + `P4.fix-1` `P4.fix-2` `P4.fix-3` are DONE**, the resume point is
> **`P4.3`**, and row **R8** below is the one-line DONE/REMAINING list. The step-by-step log is
> [P4-PLAN.md](P4-PLAN.md) §I (one row per DONE step; its last row names what remains) and its §J is the
> resume prompt. That file was **condensed 2026-10-18** (900 → 292 lines): §K and §J.1 no longer exist, the
> removed history is `git show a7202c3:docs/P4-PLAN.md`.

| # | Task | Who | Status / detail |
|---|---|---|---|
| **R1** | **OWASP gate 1** with the real NVD run | agent, needs `NVD_API_KEY` | **DEFERRED by the user 2026-10-17 (“OWASP will be later”)** — do **not** start the keyless download. Recipe when a key exists: `export NVD_API_KEY=…` then `cd backend && ./mvnw clean verify` (plugin 13.0.0, `failBuildOnCVSS=7`, the `nvd-api-key` profile picks the key up automatically). Current substitute = `scripts/osv-scan.py` (gotcha **G23**): on the merged graph **0 affecting / 0 HIGH-CRITICAL**, on the old 3.5.16 graph still 14 HIGH/CRITICAL — so if you ever claim “the vulnerability scan passed”, name the tool |
| **R2** | The **itemised 22-step** `docs/baseline/smoke-ui.md` report (gate 4) | user (agent records it) | **CLOSED as a QUICK PASS, twice** (once for `v0.2.0-backend4`, once on merged `master` at ~19:30 on the full P2 stack) — both times accepted by the user, both times **no per-step report**. The itemised 1–22 walk has therefore **never** been run item-by-step on Boot 4.1.1 / Hibernate 7.4.5 / Jackson 3 / Quasar 2.35.1 / Vite 8.3.4 / Pinia 4.1.0 / vue 3.5.44 / vditor 3.11.3 (patched); **steps 5–21 remain formally unverified**. Decision **D13**: it is moved to the **P4 acceptance step** (when `Browse.vue` is split, the UI contract is re-touched anyway) — say so explicitly if you want it done before P3 instead. `diff-20261017-p2-verification.txt` still lists the **7 behaviour changes** it must look at (vditor dark panel, new callout colours, the two `Unsaved Changes` dialogs, the now-real `currentNote` / `nodeSelected` guards, `Footer`, `Login.vue`, the layout props). When it does happen: fresh browser login (a `JSESSIONID` dies with the backend process) and it **writes data** → re-capture the payload pair afterwards (G27) — the 19:33 re-check proved the 20261017 captures are still valid until then | It was skipped for P2 as well, so it has never been run item-by-step on the **current** stack: Boot 4.1.1 / Hibernate 7.4.5 / Jackson 3 **+ Quasar 2.35.1 / Vite 8.3.4 / Pinia 4.1.0 / vue 3.5.44 / vditor 3.11.3 (patched)**. `diff-20261017-p2-verification.txt` lists the **7 behaviour changes** the walk must look at (vditor dark panel, new callout colours, the two `Unsaved Changes` dialogs, the now-real `currentNote` / `nodeSelected` guards, `Footer`, `Login.vue`, the layout props). Steps 5–21 are unverified. Needs a fresh browser login (a `JSESSIONID` dies with the backend process) and it **writes data** → re-capture the payload pair afterwards (G27). **New since P3:** the seven P3 click-throughs ran and passed 7/7 (`diff-20261017-p3-verification.txt` §5), which is not the 22-step walk; and P3 changed UI surfaces (menus are one new component, the Edit-menu tooltips changed, the cut/copy/paste shortcuts became Alt-only, `/help` exists, Home's Login button now goes to the backend, and `Node → Rename/Delete` tooltips were added in `77129ed`), so the 7 P2-era checkpoints need re-reading at the P4 acceptance step | **ANSWERED 2026-10-17 21:03 (D13): the itemised walk runs NOW, before the split, as Stage 0 of [P4-PLAN.md](P4-PLAN.md) — its record is the reference the P4 exit gate diffs against** · **CLOSED 21:44: it ran. 19 OK + 3 FAIL, record `docs/baseline/ui-walk-20261017-p4-pre.txt`. Caveat that must not be lost: 19 of the 22 rows are a single user batch acceptance with no per-step evidence (the agent saw none of them, and `stack.sh status` showed Vite down at the time of the report); only steps 11/13/20 have evidence and root causes. The post-walk capture pair moved exactly the three data-writing probe groups, which is the objective trace that the data-writing steps really ran. The Stage 6 acceptance walk therefore has to be per-step, with evidence, with Vite up** |
| **R3** | ~~Merge `p2/frontend-toolchain` into `master`~~ | agent | **DONE 2026-10-17 19:24** — `git checkout master && git merge --no-ff p2/frontend-toolchain -F msg.txt` → **`c13fb60`** (parents `e32f9e0` + `e577771`), `git diff --stat master p2/frontend-toolchain` **empty** afterwards, `git status` clean before and after (G25 did not bite: `master` already carries the renormalised LF tree). 34 files, +3498 / −2542, **no backend / SQL / script file touched**. Post-merge re-check 19:26–19:27 on `master`: typecheck 0 errors, build green 775 ms, lint 0/28, `vue-tsc` 5.9.3, patch file present, `smoke-20261017-postmerge-anonymous.txt` and `auth-shapes-20261017-postmerge-bearer.txt` each diff against the pre-merge pair with **the header line only**. **No tag created** — plan §13 calls it `v0.2.1`, ask me before tagging |
| **R4** | Decisions owed by the user | user | Backend side: **D3** (`/check-auth` on Bearer changed `302`→`401` in `56a3413`; SPA path unaffected — accept or restore), **D4** (`LogController` / `MinioController` parked on `wip/auth-session`; today they answer `404`), **D6** (Boot 4 opens `GET /.well-known/oauth-protected-resource` publicly — keep or lock down in `SecurityConfig`), and `docs/SECRETS.md` §2 rotation items still open. **New from P2:** **D7** `src/components/Footer.vue` is dead code (its only render site is `App.vue` line 13, commented out) — restore the footer or delete the component at P3.1 · **D8** the Prettier sweep (41 files) — suggested as its own formatting-only commit as P4.0, before P4.1 · **D9** 28 `@typescript-eslint/no-explicit-any` warnings are kept visible: clear them in P4/P5 as planned, or now · **D10** npm 11 leaves `postinstall-postinstall` (`postinstall: node ./run.js`) and `@parcel/watcher` (`install: node scripts/build-from-source.js`, a *transitive optional* dep — see **G35**) unapproved (`npm install-scripts approve …`); NoteNode's own `postinstall` hook runs regardless (proven by `npm ci`) — approve or leave as is · **new from the pre-merge check:** **D13** the itemised 22-step `smoke-ui.md` walk: accepted as a quick pass twice, moved to the P4 acceptance step, or run before P3 · **D14** `src/views/Login.vue` is orphaned dead code (no route, no import; `Home.vue` pushes `/login` which does not exist) — delete it or route it · **D15** `AppMenuBar.vue` + `MenuRenderer.vue` duplicate each other and render no `item.tooltip` — unify into one `MenuList.vue` or leave both · **D11** full `npm audit` = **6 HIGH, dev-only**, every one reaching `braces@3.0.3` (GHSA-vfj7-8cjw-p6xm / CVE-2026-93687, published 2026-09-18, **no fixed braces release exists**, newest is 3.0.3) via `@vue/eslint-config-typescript → fast-glob → micromatch → braces` and `patch-package → find-yarn-workspace-root → micromatch → braces`; `npm audit --omit=dev` = 0; `npm audit fix --force` would break the lint gate by downgrading `@vue/eslint-config-typescript` to 14.0.1 → accept now, re-check at P6/CI · **D12** drop vite 8's auto-installed optional `sass` peer (and with it the `@parcel/watcher` / `node-addon-api` native chain) — proven non-load-bearing: the build is green with `sass` removed (G35) | **ANSWERED 2026-10-17 21:03 (the user):** **D8** yes — prettier as its own formatting-only commit · **D9** clear, per extraction · **D10** approve the install-scripts · **D12** drop · `jwt-decode` drop · **Vitest** install yes · **P4.9** (TS 7 + `strict` + `noImplicitAny`) deferred to after the split · `src/services` → `src/api/endpoints` agreed. The working plan is **[P4-PLAN.md](P4-PLAN.md)** — read it instead of re-deriving this table · **STILL OWED after Stage 0 (ask again at the moment each one bites): D12b** (vite 8's `peerOptional sass` chain lives only in the lockfile; `npm uninstall sass`/`npm prune` do nothing; `omit=optional` would also delete `@rolldown/binding-win32-x64-msvc`; options are `.npmrc legacy-peer-deps=true` **or** leave it — the agent recommends **leave it**) · **D17** (`.prettierrc.json` `singleQuote`+`printWidth 120` = 4779 changed lines vs 5196 with prettier defaults; needed **before** Stage 2) · **D16** (`src/api/client.ts` keeps the relative `/api` base + `withCredentials`, no 401 interceptor; needed **before** Stage 4) · **any tag**: none issued — **ask again at the P4 merge (`v0.3.0-frontend-split`)** | **ANSWERED 2026-10-17 23:1x (the user):** **D12b** = **leave vite 8's `peerOptional sass` chain** (option 4, the agent's recommendation) — it lives only in `package-lock.json`, nothing in `src` imports it, `@parcel/watcher` stays honestly listed in `npm install-scripts ls`, and **it is no longer tracked as debt** (no `.npmrc legacy-peer-deps=true`: a project-wide semantic change bought for four packages nothing imports) · **D16** = the default **approved as written** — `src/api/client.ts` = one `axios.create({ baseURL: '/api', withCredentials: true })`, **no 401 interceptor, no absolute `VITE_BACKEND_URL`** (both belong to P6/P7.6; P4 stays behaviour-preserving) · **P4.0d sub-question** = `src/mappers` **stays where it is**, only `src/services` → `src/api/endpoints` moves (the plan's default). Still owed at the moment they bite: nothing until the merge, where **the tag question** comes back** |
| **R5** | Remote / history decision | user | `git remote -v` is still **empty**, nothing has ever been pushed. If a remote is ever added: `git filter-repo --path setup/dumps --invert-paths` first (burned values are in history), the dumps stay on disk untracked, never delete or move them (**G7**) |
| **R6** | `setup/dumps/` cannot be restored on this machine | user + agent | Deferred by the user. All four dumps are archive **version 1.16 = PostgreSQL 17.5**, this box has only **16.8** → `pg_restore: unsupported version (1.16)`, `psql` 16.8 has no `\restrict` (**G22**). `nodenode_backup` (42 MB) is the rich dataset. If it is ever restored (needs a PG 17 cluster), **every `docs/baseline` capture must be re-run** |
| **R7** | ~~P3 = the next phase~~ → **P3 DONE and MERGED (`1d8cecb`)**; **P4 is RUNNING on `p4/split-browse`** (Stage 0–4 + `P4.1` + `P4.2` done, resume point `P4.3` — see R8) | agent | P3 ran on `p3/quasar-cleanup` (14 commits) and merged `--no-ff` on 2026-10-17 — §0.8 and `docs/MASTER_PLAN.md` §7.4. After P4: P5 data/API correctness, P6 delivery+quality (tests, actuator, flyway), P7 vditor 4 / MinIO 9 spikes, P8 features. Gates and ordering in `docs/MASTER_PLAN.md` §13. **`Browse.vue` is 1 967 lines today** (2 294 at the P4 start) with one `MenuList`, one `getIcon`, the menu model in `src/features/ui/useMenu.ts` and the layout chrome in `src/features/navigation/useLayoutPanels.ts`; read §0.7 (what P3 actually changed) and `docs/baseline/ui-walk-20261017-p4-pre.txt` before touching it |
| **R8** | **P4 — finish the `Browse.vue` split** (the remaining PRs, the exit gate, the merge) | agent; **the user drives every browser check** | **DONE on `p4/split-browse`** (post-tag count by `git log --oneline v0.2.1..HEAD`, G40 — 28 at the 2026-10-17 23:5x close plus the `P4.1` cluster; tree clean; `Browse.vue` **2 294 → 1 967**, `src/api/` exists, `src/features/ui/useMenu.ts` + `src/features/navigation/useLayoutPanels.ts` + `src/stores/uiStore.ts` exist, `npm test` 4 files / 35 tests): Stage 0 the itemised 22-step walk (D13, gate 4) · Stage 1 the branch cut · `P4.0` prettier `f5e6ec8`+`f84aaa3` (`format:check` green for the first time; **not** bundle-neutral = **G41**) · `P4.0b` the one dependency window `ed767f6` (`jwt-decode` gone, `vitest 5.0.5` pinned, `postinstall-postinstall` approved, dist tree hash **unchanged `013c105859cc16bd`** = the only true neutrality proof) · `P4.0c` the vitest harness `2e8c017` · `P4.fix-1` **D-2** `ae61b07`+`69083c7` (walk step 13 re-walked OK by the user) · `P4.fix-2` **D-3** `29cba0e`+`9592c9d` (walk step 20 re-walked OK by the user) · `P4.0d` `src/services → src/api/endpoints` `1b66a00`+`4af900f` · `P4.0e` `src/api/client.ts` per **D16** `939db0e`+`5bd9daa` · `P4.1` the menu model → `src/features/ui/useMenu.ts` `31a614b`+`d5b66af`+`b3ab97b` · `P4.2` the layout chrome → `src/features/navigation/useLayoutPanels.ts` + `isDark` → `src/stores/uiStore.ts` `67f4d7a` + the `p4.2` pair (20 tests in `useLayoutPanels.test.ts`; the resize trio is **dead code** on this tree and moved unchanged; `onUnmounted` now removes the drag listeners; the user's 10-item browser pass came **before** the commit, itemised) · `P4.fix-3` **D-4** → `7352039` + the `p4.fix3` pair (the assistant placeholder's contrast declared once in `App.vue`'s non-scoped block for both themes; re-checked in the browser before the commit → **CLOSED on user evidence**). **Two new defects came out of that pass: D-4**, now CLOSED (`DesktopLayout.vue:118` + `MobileLayout.vue:92`: the Quasar near-white utility `#f5f5f5 !important` against `body.body--dark{color:#fff}`), fixed in its **own** commit, never inside a refactor commit, **and D-5** (the notes-table **checkbox** path emits only `@update:selectedNote` — `Browse.vue:73`/`:91` — so it reaches neither the guard nor the content loader; the guard lives on `onRowClick` `:905`, `onRowClickFromSearch` `:885`, `:1095`) **OPEN by decision D19 = option (A)**: owned by `P4.4` (notes selection) + `P4.5` (`useUnsavedChangesGuard`), workaround = click the row not the checkbox. **REMAINING, in this fixed order, one PR + one capture pair each:** **P4.3** `useSearch` + `SearchBar` (5 `any`) → **P4.4** `treeStore` / `notesStore` / `features/tree/treeOps.ts` **+ its unit tests** (6 `any`, **risk R5**; this is where **D-1 = walk step 11**, the last FAIL on the sheet, really dies, **and where the notes-table selection wiring moves onto `notesStore` - half of D-5**) → **P4.5** the 8 dialogs + `useUnsavedChangesGuard()` (5 `any`; **the guard must wrap BOTH the row-click and the checkbox paths - that closes D-5, deferred here by decision D19**) → **P4.6** `useMarkdownEditor` + `vditorConfig.ts` (3–4 `any`; vditor stays 3.11.3 patched `30a06e30…`, G32) → **P4.7** history + attachments (2 `any`; `HistoryDialog` 305 → ≤ 250 lines and it **must carry the `P4.fix-1` `deep: true` watcher** or D-2 silently reopens) → **P4.8** `useShortcuts.ts` (1–2 `any`; **G37** clipboard keys stay Alt-only) → **the view collapse** (`git mv src/views/Browse.vue → src/views/BrowseView.vue`, route unchanged, ≤ 200 lines, nothing over 250, no `axios` outside `src/api` — 5 `Browse.vue` sites + 1 `HistoryDialog` site left, each removed by its owning PR; the `TS18004` trap; then flip `@typescript-eslint/no-explicit-any` → `error` and fix the "SearchBar ×2" comment in `eslint.config.mjs`; `any` warnings 28 → **0**) → **Stage 6, the exit gate**: a **SECOND, per-step, evidence-backed** 22-step walk `ui-walk-…-p4-acceptance.txt` against `ui-walk-20261017-p4-pre.txt`, **zero behavioural diff** except the two named intentional changes (steps 13 and 20), with Vite up — plus `treeOps` / `useSearch` mapping / `vditorConfig` tests, the line-count + axios + `pi pi-` + `primevue` greps, lint 0/0 and the post-acceptance pair → **Stage 7**: docs sign-off (HANDOFF §0.1/0.2/0.3 + a new **§0.9** P4 record, `MASTER_PLAN` §8.4 + §13) → `git merge-tree --write-tree --messages` dry run → `git merge --no-ff p4/split-browse` → re-measure every gate on the merged tree + a post-merge pair → **ask the user before tagging `v0.3.0-frontend-split`** (annotated, on the merge commit). **Per step, always:** the §F.1 gate block measured without pipes + one `smoke`+`shapes` pair diffed line 1 only (or the moved probe named as DATA, G27) + **the user's browser check, or a test that composes the thing, BEFORE the commit** + a `logs/msg_*.txt` commit-message file (**G43**, never `/tmp`) + a §I row. Then **P4.9** (TS 5.9.3 → 7.0.2 + `noUncheckedIndexedAccess` / `exactOptionalPropertyTypes` + `any` → `error`, `strict` is **already on**) on its own branch **after** the merge. Full log: [P4-PLAN.md](P4-PLAN.md) §I (pre-condensation record: `git show a7202c3:docs/P4-PLAN.md`) |

**Stack right now** (re-checked 2026-10-18 09:1x with `scripts/stack.sh status`): Postgres 5432 (7448, PG 16.8) · MinIO 9000 (24984) · Keycloak 8081 (23732) · **backend 8085 (31268, Boot 4.1.1 / Tomcat 11.0.27 — the same process every 20261017 and 20261018 capture was taken on, including every P4 pair; never restart it without need, a `JSESSIONID` dies with it)** · **Vite 5173 UP** (the user started it for the walk re-checks, the `P4.1` menu pass and the `P4.2` pass; **the pid churns** — 30552 → 17744 / 18796 → 10220 → 1568 → 6032 → **28564** at this close, so re-read `scripts/stack.sh status` rather than quoting a pid, and **stop it before any `npm install`/`uninstall`/`ci`**, G30; `GET /` 200 and `GET /api/check-auth` 401 through the dev proxy were re-verified this session, G18/G3) · 8080 foreign (19180). **Start `npm run dev` in `frontend/notenode-app` before any browser step.** `scripts/stack.sh status|start|stop|logs`. `git worktree list` shows only this worktree — the 3.5.16 baseline worktree and the P1.1 A/B worktree (`../NoteNode-wt-11024`) were both removed; recipes live in `docs/baseline/README.md`.

**How the two sides of every baseline are made** (never by checking out the old runtime in this worktree — that is G17 churn): `docs/baseline/README.md` §“How the 3.5.16 side of the pair was produced”.

### 0.4 Resume prompt (paste this in a fresh session)

> **For P4 work use [P4-PLAN.md](P4-PLAN.md) §J instead** — the prompt below is the P3-era one, kept
> as history; the P4 §J prompt carries the current state (dependency window done, UI walk unfinished,
> Vite down).

> Short on purpose. Everything it points at lives in this file: §0.1 repo state, §0.2 done,
> §0.3 what is left, §0.7 what the P3 plan looked like after being checked against the tree,
> **§0.8 what P3 actually landed and how it merged**, §4 gotchas G1–G40.

```text
Read docs/HANDOFF.md sections 0.1, 0.3, 0.7, 0.8 and 4 (gotchas G1-G40), then docs/MASTER_PLAN.md
section 8 (P4, split Browse.vue) - section 7.4 of the plan is the P3 sign-off.
State: the phase boundary is the tag v0.2.1 = 1d8cecb, the P3 --no-ff merge (parents b6e7c8f +
ac742fa); P0 P1 P1.1 P2 were merged before it. master has post-tag docs/fix commits on top of it -
list them with git log --oneline v0.2.1..master rather than trusting a hash copied into a doc (G40).
Working tree clean, no remote, nothing ever pushed. Tags: v0.1.0-baseline, v0.1.1, v0.2.0-backend4,
v0.2.1 - still none for the P1.1 patch graph (a5a72da) or the P2 merge (c13fb60). Backend
Boot 4.1.1 / Tomcat 11.0.27 on 8085 (pid 31268), Vite 5173 up (pid 26580). Frontend Quasar 2.35.1 /
Vite 8.3.4 / Pinia 4.1.0 / vue 3.5.44 / patched vditor 3.11.3, typecheck 0 errors, build green, lint 0
errors with 28 documented any-warnings. P3: pi pi- grep is 0 in src and in the bundle, /help is a real
route, one MenuList.vue renders item.tooltip for all 19 menu entries, Footer.vue and Login.vue are
deleted, the clipboard keys are Alt-only so Cmd/Ctrl + X/C/V reach the editor. Gates: OWASP gate 1
needs my NVD_API_KEY - never start a keyless feed download; gate 4 is CLOSED as a QUICK UI pass, the
itemised smoke-ui.md walk is still owed (D13) and P3 changed UI surfaces, so re-read the 7 P2-era
checkpoints in diff-20261017-p2-verification.txt before calling gate 4 green.
Task: P4 - split Browse.vue (9 PRs, MASTER_PLAN 8), starting with the prettier sweep as its own
formatting-only commit if I say yes (D8). Ask me first about D13 (run the 22-step UI walk now or keep
it parked at the P4 acceptance step), D9 (the 28 any-warnings), D12 (drop vite 8's optional sass
peer), D10 (npm 11 install-scripts approvals) and whether to drop the now-unused jwt-decode - Vite has
to be stopped for that (G30). Ask me before any tag - v0.2.1 already marks the P3 merge, so the next
one would be P4's - and record the tag in HANDOFF 0.1 and 0.8 when one is created.
Do not merge baseline/v0.1.1-boot3.5.16 or wip/auth-session (D4), do not start P5.
Rules that keep burning me: never redo what docs/baseline already proves; smoke.sh / shapes.sh
diffs are valid only between two --save files (G34); canonical hashes compare only within one harness
(G26); a JSESSIONID dies with the backend process, so an authenticated re-check needs a fresh login;
payload captures are data-sensitive (G27); measure gate exit codes without a pipe (G39) and quote a
diff stat against fixed endpoints with its scope named (G40); the P3 acceptance grep must not match
its own comment (G36); a dependency can be kept alive by commented-out code (G38); stop Vite before
npm install or npm uninstall (G30); read versions from package-lock.json (G31); npm audit must name
its scope, --omit=dev or full (G33); *.patch stays LF (G29); oauth2 client.provider stays nested
under client (G16); run old runtimes in a throw-away worktree (G17); dry-run every merge with
git merge-tree --write-tree (G25); never delete or move anything in setup/dumps (G7, G22);
scripts/stack.sh handles JAVA_HOME.
```

### 0.5 The four merges of 2026-10-17 (P1, P1.1, P2, P3) and how they had to be done

| Item | Value / command |
|---|---|
| Merge commit | **`80769d0`**, parents `03febdd` (= `v0.1.1` era `master`) + `97b8bdb` (tip of `p1/spring-boot-4.1.1`) |
| Tag | **`v0.2.0-backend4`** (annotated) → `80769d0`; the message names the two gates left open: OWASP gate 1 and the itemised UI walk |
| Fidelity check | `git diff --stat p1/spring-boot-4.1.1 master` = **empty** → the merge tree is exactly the branch tree (`master` was an ancestor of the branch: `git merge-base master p1/spring-boot-4.1.1` == `03febdd`), so a `--no-ff` merge can only produce that tree |
| Not merged, on purpose | `baseline/v0.1.1-boot3.5.16` (`b132439`) — `git merge-base --is-ancestor b132439 master` correctly **fails**; `wip/auth-session` (`1be4f45`) also still unmerged (decision **D4**) |
| **G25 — how the merge was made** | `git merge --no-ff` **aborted**: after `git checkout master`, 67 files showed as modified — pure EOL churn (G17: `git diff -w --stat` empty, insertions == deletions = 9663), and merge refuses a dirty tree. Fix that does not touch history: `NEW=$(git commit-tree 'p1/spring-boot-4.1.1^{tree}' -p $(git rev-parse master) -p $(git rev-parse p1/spring-boot-4.1.1) -F msg.txt); git update-ref refs/heads/master $NEW` — same two parents, same tree, working tree untouched — then `git checkout -f -q master` rewrites the working tree from the merged (renormalised, LF) tree and `git status` is **clean** again. Rule: **merge a phase before doing any branch-hopping in the worktree**, and never merge with EOL churn present. |
| Consequence for the tree | `master` now carries the renormalised LF blobs + `.gitattributes`, so the old churn is gone on `master`; `i/lf w/lf` for sources, `i/lf w/crlf` for `mvnw.cmd` / `script.bat` / `scriptKeycloak.bat` / `setup/dumps/backup.bat` |
| **P1.1 merge (`a5a72da`)** | Done with the **normal** `git checkout master && git merge --no-ff p1.1/dependency-patch -F msg.txt` — `git status` stayed clean before and after, exactly as G25 predicts once the renormalised tree is on `master`. `git merge-base master p1.1/dependency-patch` was `bc370e9` (a real fast-forward was possible) but `--no-ff` was used for symmetry with P1: one merge commit per phase. Verified afterwards: `git diff --stat master p1.1/dependency-patch` empty. **Rule that survives both merges: the plumbing trick in the G25 row is only needed when the tree is already churned; keep `master` renormalised and ordinary merges work again.** |
| **P2 merge (`c13fb60`)** | The **plainest** of the three: `git checkout master && git merge --no-ff p2/frontend-toolchain -F /tmp/msg.txt` — merge-base was `e32f9e0` = `master` (fast-forward possible) but `--no-ff` used for the one-merge-commit-per-phase symmetry. `git status` clean before and after, no EOL churn, `git diff --stat master p2/frontend-toolchain` empty → merge tree == branch tree. The dry run (`git merge-tree --write-tree --messages`) predicted exactly this: exit 0, no conflicts, same tree — **do that dry run before any merge from now on, it costs nothing and touches nothing** |
| **P3 merge (`1d8cecb`)** | Same recipe, also uneventful: dry run `git merge-tree --write-tree --messages master p3/quasar-cleanup` → **exit 0, no conflict messages, merge tree == branch tree** (`0702ac7f6aa7…`), merge-base == `master` (`b6e7c8f`, a fast-forward was possible) but `--no-ff` used for the one-merge-commit-per-phase symmetry. `git checkout -q master` left `git status` **clean** (`i/lf w/lf`, the `*.patch` still LF, G29), then `git merge --no-ff p3/quasar-cleanup -F /tmp/msg.txt` → `1d8cecb`, `git diff --stat master p3/quasar-cleanup` **empty**, status clean after. Four phase merges in, G25 has never bitten on `master`. **Then tagged: annotated `v0.2.1` → `1d8cecb`** (the tag points at the merge, not at the docs tip; its message names the gates still open) |

### 0.6 P2 — frontend toolchain, **DONE and MERGED** (`p2/frontend-toolchain`, 14 commits → `c13fb60`) (2026-10-17)

| Item | Evidence |
|---|---|
| Fresh pre-P2 baseline pair (the 20261017 payload captures were **data-stale**, G27) | `smoke-20261017-p2-pre-anonymous.txt` + `auth-shapes-20261017-p2-pre-bearer.txt` (17:31) + `frontend-typecheck-20261017-p2-pre.txt` (44 errors). The pre-P2 Bearer capture turned out **byte-identical** to the 17:11 A/B capture apart from the timestamp → the current data state equals the post-UI-edit state |
| Versions (all exact pins now; `package.json` had carets that had **already drifted** in the lockfile — gotcha **G31**) | quasar 2.35.1 · @quasar/extras 2.1.0 · vite 8.3.4 · vue 3.5.44 · vue-router 5.4.0 · axios 1.20.0 · @vitejs/plugin-vue 6.0.10 · vue-tsc 3.3.13 · sass-embedded 1.105.2 · @quasar/vite-plugin 2.0.2 · pinia 4.1.0 · vditor 3.11.3 · TypeScript 5.9.3 (pinned, **not** 7) + new lint/patch tooling. Table: `frontend-deps-20261017-post-p2.txt`. ~~`npm audit` = 0 vulnerabilities~~ → **corrected at the pre-merge re-check: `npm audit --omit=dev` = 0, full `npm audit` = 6 HIGH, dev tooling only** (gotcha **G33**, decision **D11**) |
| Every install step verified separately | after each of the 4 bump commits: `vue-tsc -b --force` **44 → 44** and `npx vite build` green (730–805 ms) |
| P2.2 decision (`sassVariables`) | **restored**, `src/quasar-variables.sass` kept; needed the `loadPaths` fix (**G28**); dist proven identical (`aa5c3b7727778529`, `index-BRFGYcJD.css`) and auto-import verified through the dev server's transformed modules |
| P2.5 the vditor patch | the hand copy was **never tool-applied** (this session's first `npm i` restored the pristine CSS). Real intent recovered from the 3.11.1↔3.11.2 diff (dark-mode `--reset-color` + panel colour), re-applied **by hunk** on 3.11.3 and regenerated as `patches/vditor+3.11.3.patch`; the stale copy deleted (applying it whole would have deleted 3.11.3's **12** `--callout-*` variables — re-measured from the two published tarballs: 3.11.2 has **0**, 3.11.3 has 12 variables / 70 lines mentioning `callout`; the "20 variables · 52 lines" written during the run was wrong). patch-package 8.0.1 + postinstall-postinstall + `"postinstall": "patch-package"`, proven by `npm ci` → `vditor@3.11.3 ✔`, `30a06e30fc9bfb03` (48552 B patched vs `4fbb55fe1e479d9e` / 48432 B pristine), 12 callout variables + 70 callout lines intact |
| **typecheck 44 → 0** | `frontend-typecheck-20261017-post-p2.txt`; `npm run build` **green for the first time** (822 ms). Nothing grew: 44 → 44 → 44 → … → 11 → 2 → 0 |
| **lint added**: 77 → 38 → **0 errors**, 28 documented warnings | `frontend-lint-20261017-post-p2.txt` (per rule, per file, per site) + `eslint.config.mjs` (4 overrides, each with its reason written in the file) |
| Real bugs the lint run exposed | `currentNote !== undefined` (missing `.value`, 2× — the guard was a no-op and `currentNote.value.id` was reachable with `undefined`); an always-true `!nodeSelected` test; `vue/no-dupe-keys` in DesktopLayout / MobileLayout (`formatShortDate` prop shadowed by the imported util) and HistoryDialog (`selectedNote`, `isDark`); `MoveNoteDialog` writable computed named exactly like its prop (`no-mutating-props`) → renamed `moveNoteSelectedModel`; **28 dead Quasar component registrations + imports in `Browse.vue`**; `Footer` registered in `App.vue` while its only render site is commented out (decision **D7**) |
| P2.7 / P2.8 respected | no TypeScript 7 (pinned 5.9.3), no vditor 4 (`4.0.0` exists, stays a P7 spike) |
| Backend re-measured after P2 (not assumed) | `smoke-20261017-post-p2-anonymous.txt` and `auth-shapes-20261017-post-p2-bearer.txt` (17:59): each diff against the pre-P2 side = **the header timestamp only**. Write-up: `diff-20261017-p2-verification.txt` |
| **Pre-merge re-verification (19:05–19:15, the closing the interrupted session never made)** | `mvnw -DskipTests verify -Ddependency-check.skip=true` **BUILD SUCCESS** · OSV probe **0 / 0** on 118 coordinates · `scripts/smoke.sh --save` → `smoke-20261017-premerge-anonymous.txt` and `scripts/shapes.sh --token` (fresh `client_credentials` token, HTTP 200) → `auth-shapes-20261017-premerge-bearer.txt`, **both diff against the post-P2 captures with the header line only** (same backend pid 31268, so the data state is unchanged) · clean `npm ci` + patch proven · typecheck 0 · build green 805 ms · lint 0/28 · `format:check` 41 · `git merge-tree` exit 0, merge tree == branch tree. Full record: **`diff-20261017-premerge-verification.txt`** |
| Gate 4 (**UI**) still the open one | the user skipped the itemised `smoke-ui.md` walk for P2 too → see **R2**; the 7 behaviour changes it must check are listed in `diff-20261017-p2-verification.txt` |

---

### 0.7 Next phase: P3 — the plan **re-verified against the tree** (2026-10-17 19:35, on `master` after the P2 merge)

> `docs/MASTER_PLAN.md` §7 was written before P0–P2 ran. Several of its rows are **already done**,
> several are **blocked on a decision**, and two point at the wrong file. Work from this table.

| §7 item | Reality on the tree now | What that means for P3 |
|---|---|---|
| 3.1 `SessionTimeoutDialog.vue` — rewrite in Quasar or delete | **not in `master` at all** — parked on `wip/auth-session` (`1be4f45`) together with `cookieTools.ts` | **blocked on D4.** No heartbeat / countdown / `resetSession()` work until that branch is merged or deleted |
| 3.1 `cookieTools.ts` — delete | same branch, also absent from `master` | already true in practice |
| 3.1 `src/main.ts~` — delete | **deleted during P0** (the `*~` sweep) | row obsolete |
| 3.1 "remove the PrimeVue mention from the root README" | **already fixed in P0**: `README.md:127` reads "Quasar 2.x (UI kit; PrimeVue has been dropped)" | row obsolete |
| 3.1 `Browse.vue getIcon()` `pi pi-*` | **the only real remnant**: 4 hits in the whole of `src` — `Browse.vue:1914` (comment), `:1917 tree`, `:1918 note`, `:1922` fallback. `SearchBar` owns no icons: it receives them through `:get-icon="getIcon"` (`Browse.vue:61`, consumed at `SearchBar.vue:26`) | **one edit in `Browse.vue` fixes both sides.** Quasar names + a colour per type: `folder`, `description` (or `insert_drive_file`), `help_outline` |
| 3.1 acceptance `grep -rn "primevue\|pi pi-" src` → 0 hits | today: the 4 `pi pi-` hits **plus** three historical comments that merely *name* PrimeVue (`Browse.vue:213`, `Browse.vue:1582`, `frontend/notenode-app/README.md:3`) | **restated gate:** `grep -rn "pi pi-" frontend/notenode-app/src` → **0** and no `primevue` import or dependency anywhere. Explanatory comments about the PrimeVue era stay — they document why something changed |
| 3.2 "remove the 3-second `setTimeout` in the router guard" | **it is not in the guard.** The delay is `src/stores/session.ts:17-20`: `redirectToLogin()` wraps `window.location.href = ${BACKEND_URL}/check-auth?redirect=…` in `setTimeout(…, 3000)`. `router/index.ts` has **one** guard calling `/api/check-auth` with `withCredentials`, plus a large **commented-out cookie/JWT block** (`router/index.ts:33-60`) | make the delay configurable with default **0** in `session.ts`; delete the dead cookie/JWT comment block (the cookie design was abandoned for an http-only session, D5/G6) |
| 3.2 "`Login.vue` calls `sessionStore.resetSession()`" | **moot** — `Login.vue` is **orphaned dead code**: no `/login` route, no import anywhere in `src`; only `Home.vue:6` pushes `/login`, which falls through to the catch-all `NotFoundPage`. Its `onLogin()` fakes a 1 s delay and pushes `?redirect` | new decision **D14**: delete `Login.vue` (recommended) or give it a real route. It cannot authenticate either way — the real entry point is `${BACKEND_URL}/check-auth?redirect=…` |
| 3.2 `/help` route missing | real gap: routes are `/`, `/home`, `/browse` (`meta.requiresAuth`), `/:catchAll(.*)` | add a real `/help` (the root README already carries the KaTeX / Mermaid / Graphviz material) |
| 3.3 `Footer.vue` dead | real, and P2 made it fully unreferenced: `App.vue:13` is commented out and the registration was removed by lint (the reason is written in `App.vue:21-23`) | **D7** — delete it or restore the footer |
| 3.3 `item.tooltip` never rendered | real: `AppMenuBar.vue` (70 lines) and `MenuRenderer.vue` (100 lines) contain **no** `tooltip`; the only tooltips in the app are hard-coded `q-tooltip`s in `DesktopLayout` / `MobileLayout` (Alt+N/R/W/D/X/C/V, F2) | unify into one `MenuList.vue` (`variant: bar \| drawer`) that renders `item.tooltip` — decision **D15** |
| 3.3 `handleCut/Copy/Paste` | real: `Browse.vue:635-637` are `console.log` stubs wired to **both** the menu commands (`:444,450,456`) and the keyboard shortcuts (`:715-727`) | delete the menu entries **and** the shortcuts, or implement cut/copy/paste |
| 3.3 `editorClass` / `assistantClass` | real: declared in `DesktopLayout.vue:149-150` and `MobileLayout.vue:133-134`, read nowhere | drop the props |
| 3.3 `:mobile-mode` passed to `DesktopLayout` | real: `Browse.vue:70` and `Browse.vue:88`; `DesktopLayout` does not declare the prop | declare it or drop the binding |
| 3.3 assistant pane | untouched | keep it honest: a "not implemented" placeholder or hide the toggle — no AI in P3 |

**The three PRs, in this order.** Each one gated by `npm run typecheck` (0 errors), `npm run build`
(green), `npm run lint` (0 errors, ≤28 documented warnings) **plus** one
`scripts/smoke.sh --save` + `scripts/shapes.sh --token --save` pair proving the backend contract did
not move — these PRs must not write data, so the payload pair must diff to the header line only.

| PR | Content | Size | Needs from the user |
|---|---|---|---|
| **PR-3.1 — icons + dead-code sweep** | `Browse.vue` `iconMap` → Quasar icon names with a colour per type (the only PrimeVue remnant left in `src`); delete the orphaned `Login.vue` **or** route it (**D14**); delete `Footer.vue` **or** re-enable it (**D7**) | 1–2 commits, no behaviour risk | **D7**, **D14** |
| **PR-3.2 — auth / navigation honesty** | add `/help`; `redirectToLogin` delay configurable, default 0; strip the commented cookie/JWT block out of `router/index.ts`; keep exactly one guard on `/api/check-auth`; session heartbeat + countdown **only if D4 merges `wip/auth-session`** | 2–4 commits | **D4**, and whether `/help` is a page or a link to the README |
| **PR-3.3 — component cleanup** | one `MenuList.vue` (`variant: bar \| drawer`) rendering `item.tooltip` in a `q-tooltip`; drop `editorClass` / `assistantClass`; fix the `:mobile-mode` binding; cut/copy/paste implemented **or** removed together with its menu entries and shortcuts; assistant pane honest placeholder | 3–5 commits | **D15**, cut/copy/paste choice |

**P3 exit gate** (`MASTER_PLAN` §7, restated with the numbers that exist today):
`grep -rn "pi pi-" frontend/notenode-app/src` empty and no `primevue` import anywhere ·
`/`, `/home`, `/browse`, `/help`, `*` all resolve · the login round-trip through
`${BACKEND_URL}/check-auth?redirect=…` works end-to-end in a clean browser · menus show their
tooltips · `npm run typecheck` 0 errors · `npm run build` green · `npm run lint` 0 errors /
≤28 documented warnings · the anonymous + Bearer payload pair re-measured identical, or the drift
explained as data (G27).

**Decisions to settle before or during P3** (all cheap, none is code): **D4** merge or delete
`wip/auth-session` · **D7** `Footer.vue` · **D13** itemised UI walk now or at P4 · **D14**
`Login.vue` · **D15** unify the two menu components · plus the still-open **D3, D6, D8, D9, D10,
D11, D12** and the `docs/SECRETS.md` §2 rotation list.

**Answered by the user on 2026-10-17, before any edit:** **D7** delete · **D14** delete ·
**D15** unify · **D4** keep `wip/auth-session` parked (so no session-heartbeat / countdown work in
P3). **D13** is still open — and P3 changed UI surfaces, which makes it more relevant, not less. **Answered
during the P3 walk:** cut / copy / paste is **kept** (the user rejected removing the entries) and the
macOS clipboard bug was fixed instead by making the three keys Alt-only for the app (G37).

---

### 0.8 P3 — executed on `p3/quasar-cleanup` (2026-10-17) and **MERGED into `master` as `1d8cecb`**

Cut from `master` (`b6e7c8f`) with `git checkout -b`, no branch-hopping (G25). **14 commits = 9 code
commits + 5 baseline capture/record commits + 1 docs commit**; whole merge `b6e7c8f..1d8cecb` = **31
files, +1102 / −350**, of which `frontend/**` is **16 files, +504 / −344** and `docs/baseline/**` is
13 capture/record files; `git diff --stat master p3/quasar-cleanup -- backend
setup scripts frontend/notenode-app/package.json frontend/notenode-app/package-lock.json` = **empty**.
Full gate record: **`docs/baseline/diff-20261017-p3-verification.txt`** (and note its correction:
the "21 files, +656 / −337" first written here was `git diff --stat master 59e6b39`, i.e. measured
before the P3.3 capture commit — gotcha **G40**).

| PR | Commits | What landed |
|---|---|---|
| **PR-3.1** icons + dead code | `14b36eb` · `58f19ed` · `57f116e` (+ capture `d48ac21`) | `Browse.vue getIcon()` returns Quasar/Material ligature names `folder` / `description` / `help_outline` (gate grep `pi pi-` → **0 hits** in `src` and in the built bundle); **`Footer.vue` deleted (D7)** — it was unreferenced and its `mdi-github` icon needed the icon set `main.ts` does not import; **`Login.vue` deleted (D14)** and `Home.vue`'s Login button rewired to `sessionStore.redirectToLogin(origin + '/browse')` (verified backend-side: anonymous `GET /check-auth?redirect=…` = `302 → /oauth2/authorization/keycloak` with `Accept: text/html`, `401` with `Accept: application/json`) |
| **PR-3.2** auth / navigation honesty | `50b39c6` · `02cda91` (+ capture `4abe34f`) | `redirectToLogin` delay configurable, **default 0** (`VITE_LOGIN_REDIRECT_DELAY_MS` documents the old 3 s grace period); `router/index.ts` rewritten — **one** guard on `/api/check-auth`, the 28 lines of commented-out cookie/JWT code deleted (it was the last reference to `jwt-decode` in `src`); **`/help` is a route with `src/views/HelpPage.vue`**, static Quasar on purpose (no CDN dependency); `Browse.vue`'s "Help → Documentation" item finally has a `command` (it had label+icon+tooltip and nothing else) |
| **PR-3.3** components | `279bc8a` · `b0b5b11` · `59e6b39` (+ capture `ecbd99f`) · walk fix `77129ed` | **one `MenuList.vue`** (`variant: 'bar' \| 'drawer'`) + `src/models/MenuModel.ts`; `AppMenuBar.vue` and `MenuRenderer.vue` deleted (MenuRenderer's desktop branch was dead code); `item.tooltip` finally rendered in `q-tooltip`; **cut/copy/paste KEPT** per the user — instead the macOS bug is fixed: those three keys became **Alt-only** for the app, so `Cmd`/`Ctrl` + `X/C/V` reach the editor again (they were captured + `preventDefault()`ed); `editorClass` / `assistantClass` props dropped from both layouts; `:mobile-mode` removed from the `DesktopLayout` call (the prop does not exist — it was landing as a stray DOM attribute); the assistant panel says "Not implemented yet" instead of "I am your assistant!" · **`77129ed`** = the one defect the browser walk found: `Node → Rename` and `Node → Delete` were the only 2 of 19 menu entries with no `tooltip` in `Browse.vue modelItems` (`MenuList` renders one whenever the model supplies it), so they got "Rename a node" / "Delete a node" — no shortcut text, because `handleKeyDown()` wires only note actions and `Alt+R` / `Alt+D` are already notes' |

**Gates, every PR:** `npm run typecheck` exit 0 (0 errors) · `npm run lint` exit 0 (0 errors /
28 warnings, same sites as at the P2 exit) · `npm run build` green (722–800 ms) · and one
`scripts/smoke.sh --save` + `scripts/shapes.sh --token --save` pair diffed `--save`-vs-`--save`
against the previous side = **header line only** each time, on the same backend pid 31268 → the
backend contract and the data state did not move (G26/G27/G34).

**The seven browser click-throughs: RUN with the user, 7/7 OK** (`diff-20261017-p3-verification.txt`
§5, rewritten with the results): login round trip `Login` → Keycloak → `/browse` · `Help →
Documentation` → `/help` → Back · tooltips in bar **and** drawer (with the one gap above) ·
autocomplete folder / description glyphs · modifier + `C/V/X` working inside the editor while `Alt+C`
still logs · `/nope` → `NotFoundPage` · the assistant panel's honest text. The walk **wrote no
data**: the post-walk pair (`smoke-20261017-p3-postwalk-anonymous.txt`,
`auth-shapes-20261017-p3-postwalk-bearer.txt`) diffs against the pre-merge pair with line 1 only.
The clipboard item is recorded as **user-reported**: the user did not say which OS they tested on, so
the macOS half is not claimed as measured.

**Merged 2026-10-17:** dry run `git merge-tree --write-tree --messages master p3/quasar-cleanup` →
exit 0, no conflict messages, merge tree == branch tree (`0702ac7f6aa7…`); then
`git checkout master && git merge --no-ff p3/quasar-cleanup -F msg.txt` → **`1d8cecb`**. `git status`
clean before and after (no G25 churn), `git diff --stat master p3/quasar-cleanup` **empty**, gates
re-measured on the merged tree (typecheck 0 / lint 0-28 / build 734 ms / `pi pi-` 0 hits in `src`
and in the new bundle `dist/assets/index-PyKkRniO.js`) and a post-merge pair
(`smoke-20261017-postp3-anonymous.txt`, `auth-shapes-20261017-postp3-bearer.txt`) again diffs against
the post-walk side with **line 1 only**. **Tagged `v0.2.1`** (annotated → `1d8cecb`) after the user's
"ok tag"; the message names the gates still open (R1 OWASP/NVD, D13 the itemised UI walk, the unused
`jwt-decode`, D8 / D9 / D10 / D11 / D12, D3 / D6, `SECRETS.md` §2).

**Post-merge follow-ups on `master`, outside the tag** (the tag points at the merge commit, which is
the phase boundary; count them with `git log --oneline v0.2.1..master`): `76b3fe8` docs — this file's
§0 rewrite, `MASTER_PLAN` §7.4 + §13, `docs/baseline/README.md` rows, the record's new §8, and the new
gotcha **G40**; `d96307a` **comment-only** fix of `Home.vue goHelp()`, which still claimed "/help has
no route yet" although `02cda91` (PR-3.2) had registered the route two commits earlier — gates
re-measured after it (typecheck exit 0, lint exit 0 / 28 warnings, build green 695 ms); and the docs
commit that records the tag itself (no code).

**New open items P3 created:** `jwt-decode 4.0.0` is now an **unused dependency** (its only `src`
reference lived in the comment block deleted in `02cda91`, gotcha **G38**). Dropping it means
`npm uninstall`, which means stopping Vite first (**G30**) — deliberately not mixed into a
behaviour-preserving phase. Also **a stale comment**: `Home.vue goHelp()` still says "/help has no
route yet (the catch-all NotFoundPage answers it)" — written in `57f116e` (PR-3.1) and superseded by
`02cda91` (PR-3.2) two commits later; the code is right, only the comment is wrong (comment-only
follow-up owed, awaiting the user's word).
`baseline/v0.1.1-boot3.5.16` and `wip/auth-session` are still unmerged on purpose; **P4 has not
started**.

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
| **G26** | The frozen **Bearer** shape pair (`auth-shapes-20261017-boot{3.5.16-v0.1.1,4.1.1-p1}.txt`, captured in `f2ea771` **before** `scripts/shapes.sh` existed) hashes the canonical body **without** the trailing newline that `jq -Sc` writes, and it recorded `location=` lines for 302s: `sha256("[]") = 4f53cda18c2baa0c…` there vs `sha256("[]\n") = 37517e5f3dc66819…` from `shapes.sh` | **Rule: canonical hashes may only be compared within one harness.** Across harnesses compare `code`, `bytes` and `keys` (they matched everywhere in the 20261017 Bearer pair). Proof recipe: `printf '[]' \| sha256sum` vs `printf '[]\n' \| sha256sum` |
| **G27** | `docs/baseline` payload captures are **data-sensitive**: the user’s quick UI check typed and saved a note (`test`, parent node `c0b38e2c…`), so at 17:12 `/notes/sorted` 384 → 577 B and `/notes/parent/{c0b38e2c…}` 217 → 410 B while every other probe stayed identical | Not a regression — data. Prove a payload change is not a code change with an **A/B**: same worktree, same rows, same harness, only the dependency graph differs (run the old graph from a throw-away `git worktree`, recipe in `diff-20261017-p1.1-ab-tomcat-11.0.24-vs-11.0.27.txt`). Re-capture **both** sides after any data change (a `setup/dumps` restore, a UI write, a future `smoke-write.sh` probe); `/notesHistory/{dba2c8c7…}` did not move because that is a different note than the edited one |

---

### 4.4 Gotchas from P2 (frontend toolchain, 2026-10-17) — G33/G34/G35 were added at the pre-merge re-check (19:05–19:15)

| ID | Gotcha | Status / rule |
|---|---|---|
| **G28** | `@quasar/vite-plugin` 2.x with a **string** `sassVariables` makes the plugin compile Quasar's CSS from source (its default `true` aliases `quasar/src/css/index.sass` → the prebuilt `quasar/dist/quasar.css`). The injected `@import 'src/quasar-variables.sass', 'quasar/src/css/variables.sass'` is then resolved **relative to `node_modules/quasar/src/css/index.sass`**, and the build dies: `[sass] Error: Can't find stylesheet to import` | fixed in `vite.config.ts`: `css.preprocessorOptions.{sass,scss}.loadPaths: ['.']` (the Vite root). Rule: after touching `sassVariables`, run a build — the failure is a *build* error, not a config error. Equivalence was proven by hashing the whole `dist` tree before/after (`aa5c3b7727778529`) |
| **G29** | `core.autocrlf=true` wants to hand back `patches/vditor+3.11.3.patch` with CRLF (git warns: “LF will be replaced by CRLF the next time Git touches it”). A CRLF patch makes patch-package write a patched file with `\r` inside | `.gitattributes` now pins `*.patch`, `*.diff` (and `*.mjs` / `*.cjs` / `.prettierignore`) to `eol=lf`, same rule family as `mvnw` / `*.sh` (G2). Check `git ls-files --eol <file>` after adding any new tooling file |
| **G30** | A **running Vite dev server blocks a dependency upgrade** on Windows: `vite` / `rolldown` / `esbuild` binaries are locked while `npm install` replaces `node_modules` (`EBUSY` / `EPERM`) | stop the dev server before P2-style installs (`scripts/stack.sh` only *reports* 5173, it does not start or stop it). Restart it afterwards and re-check `/` 200 + `/api/...` proxy 401 |
| **G31** | `package.json` caret ranges had **already drifted** from what the repo claimed: it said `vite ^8.0.16` while the lockfile resolved **8.2.1**, `@vitejs/plugin-vue ^6.0.7` → 6.0.8, `typescript ^5.8.3` → **5.9.3**. Baseline notes written from `package.json` were therefore wrong (the pre-P2 typecheck snapshot has a correction line in it) | Read versions from **`package-lock.json`** (`npm ls --depth=0`, or diff two lockfiles), not from `package.json`. After P2 every dependency is an exact pin, so the two agree |
| **G32** | A `patches/<pkg>/...` directory is **not** patch-package format and nothing ever applies it: patch-package wants `patches/<pkg>+<version>.patch` + a `postinstall` hook. The stale vditor copy survived in git while a plain `npm i` silently restored pristine CSS | The patch is now real (`patches/vditor+3.11.3.patch`, `"postinstall": "patch-package"`, proven by `npm ci`). **Rule before upgrading any patched package**: diff the *new pristine* file against the patch first — here the old file would have deleted 3.11.3's **12** `--callout-*` variables (measured: 3.11.2 has none), i.e. a silent feature regression. Regenerate the patch by hunk, never re-use it wholesale |
| **G33** | `npm audit` **without `--omit=dev`** on the P2 dev tree reports **6 HIGH**, all rooted at `braces@3.0.3` — **GHSA-vfj7-8cjw-p6xm** / CVE-2026-93687 (stack-exhaustion DoS via deeply nested brace patterns, CVSS v3 High, **published 2026-09-18**, i.e. it already existed during P2) reached through `@vue/eslint-config-typescript → fast-glob → micromatch → braces` and `patch-package → find-yarn-workspace-root → micromatch → braces`. The P2 record claimed "0 vulnerabilities": that is the `--omit=dev` reading (or a stale advisory cache), never quote it alone. **No fixed `braces` exists** — OSV says `introduced 0 … last_affected 3.0.3` and 3.0.3 is the newest publish; `micromatch` 4.0.8 / `fast-glob` 3.3.3 are already newest; `npm audit fix --force` would downgrade `@vue/eslint-config-typescript` to 14.0.1 and break the lint gate | **Rule: write the frontend audit as two lines, `--omit=dev` and full, and name which one you mean.** Decision **D11**: accept as dev-only (the input is a hostile glob pattern in a build tool, not reachable from the app or its data), re-check at P6 when CI lands. Backend side unchanged: OSV 0/0, real OWASP/NVD still **R1** |
| **G34** | Harness exit codes and formats are not comparable across modes: `scripts/shapes.sh` ends with `[ "$SAVE" = 1 ] && echo …`, so **running it without `--save` exits 1** and that means nothing; and `scripts/smoke.sh` prints a *table* to stdout while `--save` writes the compact `GET <path> <code>` format, so a stdout capture diffed against a saved baseline differs over the whole file | Diff **`--save` against `--save`** only. For a quick look, capture stdout to `/tmp` and compare the codes by eye/`grep`, not with `diff` against a baseline file. `npm ci`/`npm audit` also exit 0 while printing warnings — read the report, not the code |
| **G35** | `npm ls --depth=0` labels `sass`, `@parcel/watcher`, `@parcel/watcher-win32-x64`, `node-addon-api` **extraneous even right after a clean `npm ci`**. They are vite 8's **optional** `sass` peer (`peerDependenciesMeta.sass.optional = true`, auto-installed by npm 11) plus `sass`'s own optional native watcher chain — not leftovers, and the source of npm 11's `@parcel/watcher` install-scripts warning in **D10** | Do not "clean up" node_modules by hand on the strength of that label. Proven by removal tests (both restored, build re-run): **green without `node_modules/sass`** (the declared `sass-embedded` is what the G28 `loadPaths` build compiles with) and green without `sass-embedded` (vite falls back to JS `sass`). Dropping the optional peer is housekeeping **D12**, not a fix |

### 4.5 Gotchas from P3 (PrimeVue → Quasar cleanup, 2026-10-17, branch `p3/quasar-cleanup` → merged `1d8cecb`)

| ID | Gotcha | Status / rule |
|---|---|---|
| **G36** | The P3.1 acceptance grep `grep -rn "pi pi-" src` **matches its own explanatory comment**: the comment written to explain that the PrimeIcons names were removed contained the literal `pi pi-*`, so the gate failed on the documentation of the fix | Historical comments that name the PrimeVue era are allowed (the restated gate in §0.7 says so), but they must be written **without the literal pattern** — say "PrimeIcons ligature names", never the `pi`-prefixed form. Re-measure the gate grep after writing the comment, not before |
| **G37** | `Browse.vue handleKeyDown()` tested `event.altKey \|\| event.metaKey` for every hotkey and called `preventDefault()`, so on **macOS** `Cmd+X/C/V` were captured by the app's Cut/Copy/Paste *console stubs* and the browser's own clipboard action was cancelled — a Mac user could not cut/copy/paste text inside the Vditor editor at all. `Ctrl` was never matched, so Windows looked fine | Rule: a window-level `keydown` that `preventDefault()`s on modifier keys shadows the editor and the clipboard. P3 fix (`b0b5b11`): clipboard keys are **Alt-only** for the app (`if (clipboardKey && !event.altKey) return;`), and `ctrlKey` is excluded from the hotkey test so an **AltGr** compose key (browsers report `ctrlKey` + `altKey`) cannot fire a hotkey by accident. Still swallowed on purpose today: `Cmd+W` / `Cmd+N` (close-tab / new-window) — not touched in P3 |
| **G38** | A dependency can be kept "in use" **only by commented-out code**: `jwt-decode 4.0.0` was in `package.json` because `router/index.ts` mentioned `jwtDecode(…)` inside a comment block. Deleting the comment made it unused, and the typecheck/lint gates do not report an unused *dependency* at all | When judging "is this dependency used", grep **comments too** (`grep -rn "jwt" src` including commented blocks), and say which grep produced the answer. Removal is an `npm uninstall` → Vite must be stopped first (**G30**), so it never belongs in a behaviour-preserving refactor commit |
| **G39** | `npm run typecheck \| tail -5; echo "exit:$?"` reports **tail's** status, not the command's — during P3.3 it printed `exit:0` above three real `TS18004` errors (`handleCopy`/`handlePaste`/`handleCut` shorthand properties left in the `setup()` return object after the handlers were deleted) | Measure a gate's exit code with the command writing to a file (`npm run typecheck >/tmp/tc.txt 2>&1; echo $?`) or `set -o pipefail`. Same family as **G34**: the artefact you look at is not the thing that decided the gate. The `TS18004` shape is the specific trap: deleting a function in a 2 295-line component does not remove it from that component's returned object |
| **G40** | A number quoted in a gate record can describe a **different state than the sentence around it**: §0.8 and this record first said "12 commits … 21 files, +656 / −337", which was `git diff --stat master 59e6b39` — taken **before** the P3.3 capture commit `ecbd99f` (+195 lines of captures and this file). Amending the commit that contains its own diff stat moves that stat again. Rule: **name the endpoints and the scope** of every diff stat — `git diff --shortstat b6e7c8f 1d8cecb` → whole merge **31 files, +1102 / −350**; `-- frontend` → **16 files, +504 / −344**; `-- docs/baseline` → **13 files, +523**; `-- . ':!docs/HANDOFF.md' ':!docs/MASTER_PLAN.md'` → 29 files, +1027 / −344 — and re-measure after the last amend | Same family as **G39**: check that the artefact you quote is still the thing you measured |

---

### 4.6 Gotchas from P4 so far (branch `p4/split-browse`, from `P4.0`, `P4.fix-1` and `P4.1`)

| # | What happened | Rule |
|---|---|---|
| **G41** | The Stage 3 neutrality proof ("`dist` tree hash identical before and after") **cannot be reused for a formatting sweep**. `P4.0` (prettier, 43 files, +2 085 / −2 617, all gates green, no file renamed, 106 module specifiers unchanged) moved the `dist` tree hash **`013c105859cc16bd` → `dcbd16ce10f1ac80`**. Two causes, both measured in a throw-away worktree: (1) Vite's **SFC scope ids and CSS-module class names are content-derived**, so re-wrapping a file renames its generated ids — after masking every `[A-Za-z0-9_-]{5,}` run the two CSS files are byte-identical, i.e. the CSS delta is *names only*; (2) prettier put **12 Vue template text nodes** (11 `<q-card-section …> Title </q-card-section>` dialog headings + the `Home.vue` paragraph) on one line, and Vue's whitespace handling then compiled them **without** the leading/trailing space they had before — that is the 4-byte shrink in the JS chunk. Second half of the gotcha: reproducing the recorded canonical at all needs the **git-ignored `.env.local`** copied into the scratch worktree, because `VITE_*` is inlined into the bundle | A dist hash is a neutrality proof for **dependency** windows only. For a formatting step, diff the **delta** (which files, which bytes, what kind of token) and say what the tokens are. The canonical now has an **era boundary** — `013c105859cc16bd` before `P4.0`, `dcbd16ce10f1ac80` from `P4.0` on — and the two are never compared (G26). Measurement: `docs/baseline/format-20261017-p4.0.txt` |
| **G42** (issued 2026-10-17, from `P4.fix-1`) | The `find dist -type f \| sort \| xargs sha256sum \| sha256sum` proof hashes the **`sha256sum` output, which includes its path column** — so the value depends on **where it is run from**. From `frontend/notenode-app` (relative `dist`) the post-`P4.0` tree gives `dcbd16ce10f1ac80`; from the repository root the **same bytes** give `0dbc26feae4315e6`. Found while measuring `P4.fix-1`, and it nearly produced a false "the harness broke" report | Name the working directory with every dist hash and always take it from `frontend/notenode-app` with the relative `dist` prefix — the directory the recorded canonicals came from (G26/G40 applied to this harness). Recorded chain: `dcbd16ce10f1ac80` (after `P4.0`) → `00d4bbecbcdaca1a` (after `P4.fix-1`) → `498f70558b30f532` (after `P4.fix-2`) → `fa7af6c0ecf59738` (after `P4.0d`) → `564f78d92e90c754` (after `P4.0e`) → `0f6a2e214778b87d` (after `P4.1`) |
| **G43** (issued 2026-10-18, from `P4.1`) | `git commit -F /tmp/msgN.txt` commits **whatever that file already contains**. `C:\msys64\tmp` is shared by every session on this box and is full of old `msg*.txt` files (`ls /tmp/msg*` lists ~20, the oldest from 2026-10-12), and it is **not** the `/tmp` a tool means when it is handed `/tmp/msgN.txt` — so the `P4.1` commit landed with **`P4.fix-1`'s message text** on the correct tree. Nothing in the gate block can see this: typecheck / lint / build / format / test were green, the capture pair was line-1-only, `git status` was clean and the diff was exactly right | Put commit-message files **under the git-ignored `logs/`** (`.gitignore:40`), named for the step (`logs/msg_p41.txt`), and `head -1` them before committing. If a message was wrong: `git commit --amend -F logs/…` (nothing is ever pushed here, so amending is free) and then **re-measure every gate**, because an amend changes the commit (G40) |

---

## 5. Files created or modified in this session

> §5 is the **P0** file list; **§5.1 is the P2 file list** (the interrupted session announced it
> and never wrote it).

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

### 5.1 Files created or modified in P2 (branch `p2/frontend-toolchain`, 14 commits)

**New tooling / config (`frontend/notenode-app/`):** `eslint.config.mjs` (4 documented overrides),
`.prettierignore`, `patches/vditor+3.11.3.patch` (replaces the deleted hand copy
`patches/vditor/dist/index.css`), `package.json` (`typecheck` / `lint` / `lint:fix` / `format` /
`format:check` scripts, `"postinstall": "patch-package"`, all deps exact-pinned incl. the final
`typescript 5.9.3` pin), `package-lock.json`, `vite.config.ts` (Quasar plugin 2.x options +
`css.preprocessorOptions.{sass,scss}.loadPaths: ['.']`, **G28**).

**Source files touched by the typecheck/lint fixes** (`git diff --name-only master
p2/frontend-toolchain` → 12 `src/**` + `vite.config.ts`): `src/main.ts`, `src/router/index.ts`,
`src/App.vue` (the dead `Footer` registration), `src/views/Browse.vue` (136 lines: 28 dead Quasar
registrations + imports removed, the `currentNote.value` / `nodeSelected` guards made real, the
`icon:'warning'` dialog keys dropped, layout props passed), `src/views/Login.vue` (no more
`sessionStore.resetSession()`, which never existed), `src/components/AttachmentDialog.vue`,
`HistoryDialog.vue`, `MoveNoteDialog.vue` (`moveNoteSelectedModel` writable computed),
`SearchBar.vue`, `DesktopLayout.vue`, `MobileLayout.vue` (shadowing `formatShortDate` prop gone,
`treeData` / `notesData` / `noteColumns` now `required: true`). **`src/components/Footer.vue` itself
is not touched — it is now unreferenced dead code (D7).**

**Harness / repo:** `.gitattributes` (`*.patch`, `*.diff`, `*.mjs`, `*.cjs`, `.prettierignore` →
`eol=lf`, **G29**).

**Captures written for P2 (`docs/baseline/`):** `frontend-typecheck-20261017-p2-pre.txt` (44 errors,
with the G31 lockfile-drift correction), `smoke-20261017-p2-pre-anonymous.txt`,
`auth-shapes-20261017-p2-pre-bearer.txt`, `frontend-typecheck-20261017-post-p2.txt` (0 errors),
`frontend-lint-20261017-post-p2.txt`, `frontend-deps-20261017-post-p2.txt`,
`smoke-20261017-post-p2-anonymous.txt`, `auth-shapes-20261017-post-p2-bearer.txt`,
`diff-20261017-p2-verification.txt`.

**Added by the pre-merge re-check (the closing commit):**
`diff-20261017-premerge-verification.txt`, `smoke-20261017-premerge-anonymous.txt`,
`auth-shapes-20261017-premerge-bearer.txt`; correction lines written into
`frontend-deps-20261017-post-p2.txt` and `diff-20261017-p2-verification.txt`; this file (§0.1,
§0.3, §0.4, §0.6, §4.4, §5.1) and `docs/MASTER_PLAN.md` §6.1 updated.

**Added after the merge (`c13fb60`, 19:24) and its post-merge re-check (19:26–19:27):**
`smoke-20261017-postmerge-anonymous.txt` and `auth-shapes-20261017-postmerge-bearer.txt` — each
diffs against its pre-merge side with **the header line only** (11× 401 anonymous; all 11
authenticated probes identical in `code` / `bytes` / `canonical_sha256` / key sets) → the merge moved
neither the backend contract nor the data state. This file's title, §0 header, §0.1, §0.3 (R3
closed), §0.4, §0.5 (now three merges) and §0.6 rewritten for the merged state; `MASTER_PLAN` §6.1
heading and the P2 exit-gate line updated.

**Added for the quick UI pass (19:33) and the P3 planning re-check (19:35):**
`smoke-20261017-postuicheck-anonymous.txt` + `auth-shapes-20261017-postuicheck-bearer.txt` (each
diffs against the post-merge pair with the header line only, i.e. the UI pass wrote no data) and the
new §0.7, which re-verifies every `MASTER_PLAN` §7 row against the tree.

**Still untouched on purpose:** everything in `setup/dumps/`, `backend/**`, `setup/**`,
`scripts/**` (P2 is frontend-only; proven by `git diff --stat master p2/frontend-toolchain --
backend setup scripts` being empty).

### 5.2 Files created or modified in P3 (branch `p3/quasar-cleanup`, 14 commits → merged `1d8cecb`)

**Frontend source (`git diff --name-only b6e7c8f 1d8cecb -- frontend` → 16 files, +504 / −344):**
new `src/components/MenuList.vue`, `src/models/MenuModel.ts`, `src/views/HelpPage.vue` · deleted
`src/components/Footer.vue` (D7), `src/views/Login.vue` (D14), `src/components/AppMenuBar.vue` and
`src/components/MenuRenderer.vue` (D15) · modified `src/views/Browse.vue` (`getIcon` icon names,
the menu model incl. the `77129ed` tooltips and the `Help → Documentation` command, the Alt-only
clipboard keys, the dropped `:mobile-mode` binding), `src/views/Home.vue` (Login rewired to
`sessionStore.redirectToLogin`), `src/router/index.ts` (one guard, `/help`, dead cookie/JWT block
deleted), `src/stores/session.ts` (configurable redirect delay, default 0), `src/App.vue`,
`src/components/DesktopLayout.vue` + `MobileLayout.vue` (`editorClass` / `assistantClass` gone,
assistant panel honest), `frontend/notenode-app/.env.example` (`VITE_LOGIN_REDIRECT_DELAY_MS`),
`frontend/notenode-app/README.md`.

**Captures written for P3 (`docs/baseline/`):** `frontend-typecheck-20261017-p3.1.txt`,
`frontend-lint-20261017-p3.1.txt`, and four gate pairs — per PR (`…-p3.1-…`, `…-p3.2-…`,
`…-p3.3-…`, each anonymous `smoke-` + Bearer `auth-shapes-`), then
`smoke-20261017-p3-premerge-anonymous.txt` + `auth-shapes-20261017-p3-premerge-bearer.txt` (branch
tip `77129ed`, 20:15), `smoke-20261017-p3-postwalk-anonymous.txt` +
`auth-shapes-20261017-p3-postwalk-bearer.txt` (after the browser walk, 20:22 → the walk wrote no
data, G27), and `smoke-20261017-postp3-anonymous.txt` + `auth-shapes-20261017-postp3-bearer.txt`
(post-merge on `master`, 20:24). Every one of them diffs against its reference side with **line 1
only**. Write-up: `diff-20261017-p3-verification.txt` (incl. §8, the merge result).

**Docs:** `docs/HANDOFF.md` (§0 title, §0.1 rows incl. the Vite-up correction and the 61-commit
count, §0.1 tag row for `v0.2.1`, §0.2 P3 row, §0.3 R2 / R7, §0.4 resume prompt rewritten for P4,
§0.5 fourth merge row, §0.8 rewritten as merged + tagged + the post-merge follow-ups, new gotcha
**G40**, this list) and `docs/MASTER_PLAN.md` (§7 heading, §7 status block, new **§7.4 P3 sign-off**,
§13 merge-recipe note + UI-gate line).

**Post-merge commits on `master`, outside the tag `v0.2.1`** (`git log --oneline v0.2.1..master`):
`76b3fe8` docs (all of the above + `docs/baseline/README.md` rows + the record's §8) and `d96307a`
**comment-only** `fix(frontend)`: `Home.vue goHelp()` no longer claims "/help has no route yet" —
that text predated `02cda91` (PR-3.2), which registered the route. Gates re-measured after it
(typecheck exit 0, lint exit 0 / 28 warnings, build green 695 ms).

**Still untouched on purpose after P3:** everything in `setup/dumps/`, `backend/**`, `setup/**`,
`scripts/**`, `package.json`, `package-lock.json` (proven by `git diff --stat master
p3/quasar-cleanup -- backend setup scripts frontend/notenode-app/package.json
frontend/notenode-app/package-lock.json` being empty).
