# RUN-EVERYTHING -- what runs offline, what needs this box's stack, what needs the owner

Written 2026-11-15 at the owner's word verbatim **"PB3 do it"** (`docs/PUBLISH-PLAN.md` section 2 row **PB3**). It is
the page `docs/RUNBOOK.md` is not: `RUNBOOK.md` is written for a hand that already knows this repository and is working
inside it. This file is written for a stranger who has just cloned it and wants to know, before touching anything,
**what a command costs**.

**THE RULE THIS FILE FOLLOWS (gotcha G40).** Every number below was re-taken by command at 15 Nov 2026 17:42 on one
specific machine, and each is dated. If your measurement disagrees with a number here, yours is right and this file has
gone stale. The commands are printed beside the claims so you can re-take them in one line.

---

## 1. The box this was measured on

| Thing | Answer on this box | How to re-take it |
|---|---|---|
| Shell / git | bash + git present | `git --version` |
| JDK | **Temurin 17** at `/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot`, and `java` is **NOT on PATH** -- `scripts/gate.sh` exports `JAVA_HOME` itself (gotcha G11: MSYS shells do not carry it) | `ls "/c/Program Files/Eclipse Adoptium"`; `command -v java` |
| Node / npm | node **v24.21.0**, npm **11.19.0** | `node -v`; `npm -v` |
| Container engine | `docker` **NOT on PATH**, `podman` **NOT on PATH** (measured 15 Nov 2026 17:42) | `command -v docker`; `command -v podman` |
| Browser for the e2e harness | the machine's own **Chrome** -- `frontend/notenode-app/playwright.config.ts` sets `channel: 'chrome'`, so 0 browser download | see the config's own header |
| CI / git host | **0** remotes, no CI of any kind in this repository | `git remote -v` |

## 2. Runs that need NOTHING running (no stack, no database, no browser, no network)

This is the half a stranger can run on a first afternoon. Everything here is **offline by flag**: `npm run` against a
local `node_modules`, and Maven with `-o` (offline). **NEVER a `clean`** -- that is a repository rule, not a preference
(`scripts/gate.sh` header).

**The gate: `scripts/gate.sh`** -- seven runs, four modes, every exit read directly (never from the tail of a pipe),
logs landing in `logs/gate/<stamp>/` which is git-ignored so a run leaves nothing in the working tree.

| Mode | What it runs |
|---|---|
| `scripts/gate.sh` (or `all`) | the seven below, then the frontend census, then the dist file read |
| `scripts/gate.sh frontend` | the five frontend runs: `test` (`vitest run`), `typecheck` (`vue-tsc -b --force`), `lint` (`eslint .`), `format:check` (`prettier --check .`), `build` (`vue-tsc -b && vite build`) |
| `scripts/gate.sh backend` | the two backend runs: `./mvnw -o test`, `./mvnw -o -DskipTests verify` |
| `scripts/gate.sh census` | counts and the dist read only -- **runs nothing, builds nothing** |

Measured answers, from records already on file (this pass ran 0 gate, so the numbers are quoted from their records and
dated at the stop each record was taken):

| Record | What it answers |
|---|---|
| `logs/gate/20261115-134805` (15 Nov 2026 13:48, frontend mode) | `Test Files 65 passed (65)`, `Tests 1289 passed (1289)`, dist list **538** lines and **538** `: OK` |
| `logs/gate/20261113-171731` (13 Nov 2026 17:17, all seven) | backend `Tests run: 926, Failures: 0, Errors: 0, Skipped: 0` + `BUILD SUCCESS`, frontend `Test Files 65 passed (65)` / `Tests 1284 passed (1284)` |
| `backend/src/test` today | **75** test `.java` files against **93** main `.java` files (`find backend/src/test -name '*.java' \| wc -l`) |
| `frontend/notenode-app` today | **224** `.ts` / `.vue` files under `src` (`find frontend/notenode-app/src -type f \( -name '*.ts' -o -name '*.vue' \) \| wc -l`) |

**What a green gate does NOT prove.** It does not prove the behaviour baseline. The baseline pair (`scripts/shapes.sh`,
`scripts/smoke.sh`) talks to a running stack and is a separate act -- the gate's own header says so.

**Other offline runs**

| Command | What it does | What it writes |
|---|---|---|
| `scripts/api-contract.sh status` | sizes, hashes and counts of `docs/api/openapi.json` and `frontend/notenode-app/src/api/generated/api-types.ts` | 0 write |
| `scripts/api-contract.sh check` | runs one guard test: `./mvnw -o test -Dtest=CommittedOpenApiContractStillNamesEveryOperationTheControllersDeclareTest` -- 0 network, 0 database, 0 application context | 0 write outside `backend/target` and a log |
| `scripts/api-contract.sh gen` | regenerates `api-types.ts` from the committed `docs/api/openapi.json` with the pinned generator (`npx -y openapi-typescript@7.13.0`) | 1 file |
| `scripts/sync-vditor-assets.sh` | copies the editor's runtime assets out of `node_modules` into the app's own `public/` so no asset URL points at a public CDN | the `public/` asset tree |
| `python scripts/cdn-audit.py` | audits asset URLs. **It answers `exit 1` by design** on one string inside a dependency's shipped code -- `docs/P7-PLAN.md` `ROW 6` is parked and this checker is deliberately left red. Read it, do not "fix" it | 0 write |
| `python scripts/schema-freshness.py` | **needs the database up**: it reads the live schema READ-ONLY and compares it with what `setup/sql` declares (Flyway was parked; this is the cheap substitute for it) | 0 write |

## 3. Runs that need this box's stack (no login needed)

| Command | What it needs | Note |
|---|---|---|
| `scripts/stack.sh status` | nothing -- it reads | names the pids holding silo `:9000`, Keycloak `:8081`, backend `:8085`; PostgreSQL `:5432` is assumed to run as a Windows service and this script only checks it |
| `scripts/stack.sh start all` / `stop all` / `logs` | the binaries on this box | starting the stack is a real act: it puts processes on the machine |
| `scripts/smoke.sh` | the stack up | **read-only by design** -- it never creates, updates or deletes, so it is safe against a real database; `--save` writes into `docs/baseline/` |
| `scripts/shapes.sh` | the stack up **and a token** | the authenticated half: payload shapes, byte lengths, body hashes, JSON key sets. A token means a login, which is section 6 |

## 4. Runs that need a login, or the owner's own browser

**The browser harness: 9 spec files, 35 tests.** `ls frontend/notenode-app/e2e/*.spec.ts | wc -l` answers **9**;
`grep -c -E "^\s*test(\.\w+)?\(" frontend/notenode-app/e2e/*.spec.ts` sums to **35**. Run with `npm run test:e2e`
inside `frontend/notenode-app`. What its config commits to, in `frontend/notenode-app/playwright.config.ts`, read off
the file itself:

- **No `webServer` block, on purpose.** Starting vite is the owner's act. The harness drives the dev server he already
  runs and **it does not start one**; if vite is down the run FAILS and says so. `baseURL: 'http://localhost:5173'`.
- **`workers: 1`, `retries: 0`** -- one writer against one live stack (postgres - silo - keycloak - backend - vite). A
  parallel or retrying run against a real database turns a real defect into a flake that passed on the second try.
- **`trace: 'off'`, `video: 'off'`** -- a trace or a video would carry a person's session (headers, cookies). A
  screenshot on failure is enough to read a red run.
- **`channel: 'chrome'`** -- the machine's own Chrome, so 0 browser download. Choosing Playwright's own Chromium is
  `npx playwright install chromium`, and a download is its own fetch and its own ask.
- Signed-in flows read the environment names `E2E_USER` and `E2E_PASSWORD` through `e2e/helpers/session.ts`. **Typing a
  login is not a script's act** -- see section 6. `127.0.0.1:9224`, the owner's Firefox debug door, is named in that
  config only to say the harness never joins it.
- The e2e specs are **not** part of the gate: `scripts/gate.sh`'s five frontend runs are `test`, `typecheck`, `lint`,
  `format:check`, `build`. `test:e2e` is a separate act because it needs a live stack.

**The live OpenAPI read.** `curl http://localhost:8085/v3/api-docs` answers **401** to an anonymous caller (measured
2026-11-12, written in `scripts/api-contract.sh:16`). `scripts/api-contract.sh read` prints the command that re-reads
it and **RUNS NOTHING**: the signed-in read is the owner opening that URL in his own logged-in browser.

## 5. Runs that need a container engine -- and this box answers 0

- **The Testcontainers tests.** Three backend test classes carry Testcontainers, and the guard is in the code:
  `@Testcontainers(disabledWithoutDocker = true)` -- with no container API reachable Testcontainers skips the class
  with its own named reason instead of failing it. `grep -rl -i testcontainers backend/src/test` names them. On this
  box today (`docker` and `podman` both NOT on PATH) a fresh run cannot promise those classes execute.
- **The deploy half.** `deploy/` is compose + 2 Containerfiles + an nginx host, driven by `scripts/deploy.sh` and
  checked first by `scripts/preflight.sh`, which reads the machine and `deploy/.env` and **REFUSES WITH A NAMED REASON**
  for everything it cannot answer -- so a refusal there costs 0 retry and 0 cleanup, because nothing was started. Both
  need a container engine, and on this machine that arrives through WSL. The published host value
  `KC_PUBLIC_HOST` (`deploy/compose.yaml:313`, `http://${KC_PUBLIC_HOST:-172.28.171.126}:${KC_PORT:-8081}`) **moves when
  WSL restarts** -- it is an address of the moment, not a constant. `deploy/README.md` does not exist yet (it is row
  **PB4** of `docs/PUBLISH-PLAN.md`).
- **The network fetches.** `python scripts/osv-scan.py` calls `https://api.osv.dev/v1/query` (dependency advisories);
  `npm run gen:api` runs a pinned generator through `npx -y`. Both are network acts, and in this repository a fetch is
  its own ask, never a side effect of another job.

## 6. Runs nobody but the owner may run, in this repository as it stands today

- **`setup/sql`.** Applied by the owner's hand only -- a standing ruling (ASK 3), carried in `docs/RUNBOOK.md` section
  5 and `docs/LEFTOVERS-PLAN.md`. A stranger, and an assistant, read the SQL files and write nothing.
- **Any login, any credential.** `docs/SECRETS.md` is the inventory and the rotation checklist. Nothing in this
  repository reads a password from a file or prints one.
- **The owner's browser tab.** It is read as an observation, never driven, never joined.

## 7. Copy-paste, with the cost of each line

```bash
scripts/gate.sh                 # 7 runs, offline, minutes; writes logs/gate/<stamp>/ only
scripts/gate.sh census          # counts and dist read; runs NOTHING
scripts/api-contract.sh status  # read-only
scripts/api-contract.sh check   # 1 backend guard test, offline, no database, no network
scripts/stack.sh status         # read-only: names the pids and the ports
scripts/stack.sh start all      # PUTS PROCESSES ON THE MACHINE (silo 9000, Keycloak 8081, backend 8085)
scripts/smoke.sh                # needs the stack; read-only against a real database
scripts/shapes.sh               # needs the stack AND a token
npm run test:e2e                # (in frontend/notenode-app) needs the stack and vite; NOT part of the gate
python scripts/schema-freshness.py   # needs the database; reads it READ-ONLY
python scripts/cdn-audit.py     # answers exit 1 BY DESIGN while P7 ROW 6 stays parked
```

## 8. What does not exist here -- said once, so nobody hunts for it

**0** git remotes and therefore no CI, no pull request, no hosted pipeline. **0** container engine on PATH. **Flyway is
parked** and `setup/sql` is applied by the owner's hand, so there is no migration runner to call. There is no
Dockerfile-based one-command start: `deploy/` is the container half and `scripts/stack.sh` is the native half, and
`deploy/README.md` is still to be written. And `docs/` holds 47 `.md` files of which 41 are session records -- the split
and the reading order are in `docs/README.md` ("ASK 217 ANSWERED `a` -- THE PUBLIC SHELF AND THE RECORD SHELF").

## 9. What this file does NOT do

It opens nothing and rules nothing. It does not close any `MASTER_PLAN` row, any leftovers row, or any row of
`docs/PUBLISH-PLAN.md` beside **PB3**. It authorises no fetch, no install, no stack start, no SQL, no login, no gate
run, no browser act. It describes what the scripts do; it does not run them. -- 2026-11-15


## 10. TWO CLAIMS OF THIS FILE THAT WENT STALE THE SAME EVENING IT WAS WRITTEN, AND THE `docs/` COUNT -- NAMED 20 Nov 2026 20:5x ON THE OWNER'S WORD VERBATIM **"Do A fully"**. New text at the file end; 0 line of sections 1-9 was edited, moved or removed, and 0 number below was inherited.

**`deploy/README.md` EXISTS, AND THIS FILE SAID TWICE THAT IT DID NOT.** At `:110` -- "`deploy/README.md` does not exist yet (it is row **PB4** of `docs/PUBLISH-PLAN.md`)" -- and at `:145` -- "`deploy/README.md` is still to be written". It stands tracked today at **141 lines / 11,190 B**, made 15 Nov 2026 19:59 at `8aa184e` on the owner's word VERBATIM "do PB4", and that commit wrote it at 140 lines / 11,082 B. **The timing is the whole finding:** this file was measured at 15 Nov 2026 17:42 (its own `:8` says so), the README it calls absent landed **2 h 17 min later the same evening**, so both sentences were true at the moment they were written and stale before the day ended. PB4 is closed; the pointer at `:110` to `docs/PUBLISH-PLAN.md` row PB4 now reads as a closed row, not a to-do.

**THE `docs/` COUNT AT `:145` -- "47 `.md` files of which 41 are session records" -- re-taken today.** `git ls-files docs/ | grep -c '\.md$'` answers **21**: **19** top-level `docs/*.md`, plus `docs/baseline/README.md` and `docs/baseline/smoke-ui.md`. `git ls-files docs/ | wc -l` answers **132** = 21 `.md` + `docs/api/openapi.json` + **110** `docs/baseline/` capture files. **THE `docs/` COUNT AT `:145` -- "47 `.md` files of which 41 are session records" -- re-taken today, and it was already one off at the moment it was written.** At `6abc18d`, the commit that wrote this file (15 Nov 2026), `git ls-tree -r --name-only 6abc18d -- docs/ | grep -c '\.md$'` answers **48** `.md` and **286** tracked paths under `docs/`. Today `git ls-files docs/ | grep -c '\.md$'` answers **21** -- **19** top-level `docs/*.md` plus `docs/baseline/README.md` and `docs/baseline/smoke-ui.md` -- and `git ls-files docs/ | wc -l` answers **132** = 21 `.md` + `docs/api/openapi.json` + **110** `docs/baseline/` capture files. Comparing the two name lists directly: **29 `.md` gone, 2 `.md` added**, and `48 - 29 + 2 = 21`, exact. Gone: `P4-PLAN.md`, `P4-LOG.md`, `P5-PLAN.md`, `P5.1-PLAN.md`, `P5.2-PLAN.md` at `fd59e0d` (18 Nov), the 23-file `P5-ITEM26-STOP-*` family at `11e30c7` (18 Nov), `P8-PLAN.md` at `44d3614` (19 Nov) -- each a soft delete on the owner's word, none purged, every one readable back with `git show <commit>^:<path>`. Added: `docs/VDITOR-FEATURES.md` and `docs/VDITOR-TABLES.md`. The other **127** paths that left `docs/` in the same window are `docs/baseline/` capture files -- named here as a count, with 0 investigation run and 0 file touched. The pointer at `:146` to `docs/README.md` ("ASK 217 ANSWERED `a` -- THE PUBLIC SHELF AND THE RECORD SHELF") still leads to a real section, and that section's own 47 / 41 / 285-path figures are already named as stale by `docs/README.md`'s own 19 Nov block at its `:219` -- pointed at here, copied nowhere, because facts never live twice.

**WHAT STILL HOLDS, re-taken so nobody re-checks it for nothing.** Section 8's `:142` board: **0** git remotes and therefore no CI, no pull request, no hosted pipeline -- `git remote -v` answers 0 names and `git ls-files` matches 0 `.github/` path. **0 container engine on PATH** in this shell today: `docker --version` and `podman --version` both answer `command not found`. **Flyway parked**: 0 `artifactId` declaring it in `backend/pom.xml` and 0 migration file tracked. And every path this file's section 7 (`:127`-`:137`) tells a stranger to type exists -- `scripts/gate.sh`, `api-contract.sh`, `stack.sh`, `smoke.sh`, `shapes.sh`, `deploy.sh`, `preflight.sh`, `sync-vditor-assets.sh`, `osv-scan.py`, `schema-freshness.py`, `cdn-audit.py` (its `census` is an argument to `gate.sh`, not a file, and `gate.sh` stands 157 lines). Its two line citations land inside their files: `scripts/api-contract.sh:16` in a 128-line file, and `deploy/compose.yaml:313`, which reads `KC_HOSTNAME: http://${KC_PUBLIC_HOST:-172.28.171.126}:${KC_PORT:-8081}` today, matching what `:108`-`:111` says about it.

**ACTS OF THIS ACT, AND 0 OF WHAT IT DID.** 1 tracked path (`docs/RUN-EVERYTHING.md`), staged by that path alone and checked against `git diff --cached --name-only`, never `-A`; 1 commit; new text appended after line 152, so 0 line of sections 1-9 was edited, moved or removed -- proved after the write by comparing `head -n 152` of the file against `git show HEAD~1:docs/RUN-EVERYTHING.md`, byte for byte. **0 re-pin owed and 0 written:** `grep -rohE 'RUN-EVERYTHING\.md:[0-9]+' docs README.md deploy` answers **0** -- no file cites a line of this one -- and this file's own two outbound citations are untouched. 0 gate owed and 0 taken. 0 code, 0 dependency, 0 `npm` command, 0 network read, 0 registry query, 0 pin moved, 0 test, 0 build, 0 SQL, 0 database read or write, 0 credential value read or printed, 0 login typed, 0 browser act, 0 process or container started / stopped / restarted, 0 `clean`, 0 purge, 0 rename, 0 `git rm`, 0 tag / branch / merge / push, 0 history rewrite, 0 rotation. State re-taken at this stop, 0 inherited: `master` `8ce4226`, **1,317** commits, **24** tags / **0** at HEAD / **0** remotes / **13** branches, **621** tracked files, `docs/` **132** tracked, `logs/gate` **140** records newest `20261119-191730`, `git status --porcelain -uall` empty before this write. `docs/RULING-LEDGER-2026-11-06.md` and `docs/P7-PLAN.md` untouched and unopened. `.pi/` neither staged nor edited. ASCII only in the added text and in the commit message; 0 CR in the file. **`ASK 223` stands as the next free number and 0 ask is put by this act -- numbering is his word alone.**
