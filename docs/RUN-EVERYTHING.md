# RUN-EVERYTHING -- what a command costs, before you type one

Written for a hand that has just cloned this repository and wants the price of each command before running it. `docs/RUNBOOK.md` is the page for a hand already working inside the repository.

Rewritten minimal 22 Nov 2026, at the stop after `df4d8e5`; the 163-line version reads back at `git show df4d8e5:docs/RUN-EVERYTHING.md` -- its dated self-corrections, its ASK numbering and its per-act roll-calls are in that history, not here. **Every number below was re-taken at this stop. If your measurement disagrees, yours is right and this file has gone stale.**

## 1. THE BOX, MEASURED AT THIS STOP

| Thing | Answer | Re-take it with |
|---|---|---|
| Shell / git | bash + git present | `git --version` |
| JDK | Temurin **21** at `/c/Program Files/Eclipse Adoptium/jdk-21.0.13.10002-hotspot` (jdk-17.0.14.7-hotspot also stands on disk; `backend/pom.xml:47` targets 21); `java` is **NOT on PATH** (MSYS shells do not carry `JAVA_HOME` -- gotcha G11 -- so `scripts/gate.sh` exports it, glob `jdk-21*`) | `command -v java` |
| Node / npm | node **v24.21.0**, npm **11.19.0** | `node -v`; `npm -v` |
| Python | `python` and `python3` both present | `command -v python3` |
| Container engine | `docker` **absent**, `podman` **absent** | `command -v docker` |
| Browser for the harness | the machine's own Chrome (`playwright.config.ts:80` sets `channel: 'chrome'`), so 0 download | read that line |
| Git host / CI | **0** remotes, 0 `.github/` path | `git remote -v` |

## 2. RUNS THAT NEED NOTHING -- no stack, no database, no browser, no network

**Never a `clean`** (a repository rule, not a preference: `scripts/gate.sh` header). `npm` runs against a local `node_modules`; Maven always carries `-o`.

`scripts/gate.sh` (163 lines) runs the checks, reads every exit directly rather than from the tail of a pipe, and writes only under `logs/gate/<stamp>/` -- git-ignored, so a run leaves nothing in the tree.

| Mode | What it runs |
|---|---|
| `scripts/gate.sh` (or `all`) | seven runs: five frontend + two backend, then the frontend census, then the dist file read |
| `scripts/gate.sh frontend` | `test` (vitest), `typecheck` (`vue-tsc -b --force`), `lint` (eslint), `format:check` (prettier), `build` (`vue-tsc -b && vite build`) |
| `scripts/gate.sh backend` | `./mvnw -o test` and `./mvnw -o -DskipTests verify` |
| `scripts/gate.sh census` | the counts and the dist read -- **runs nothing, builds nothing** |

**A green gate proves 0 behaviour baseline.** The baseline pair -- `scripts/smoke.sh` and `scripts/shapes.sh`, with the captures under `docs/baseline/` -- needs a running stack and is a separate act, as the gate header itself says.

| Command | What it does | What it writes |
|---|---|---|
| `scripts/api-contract.sh` (128 lines) `status` | sizes, hashes and counts of `docs/api/openapi.json` and `frontend/notenode-app/src/api/generated/api-types.ts` | nothing |
| `... check` | one guard test offline (`-Dtest=CommittedOpenApiContractStillNamesEveryOperationTheControllersDeclareTest`) -- 0 network, 0 database, 0 application context | `backend/target` and a log |
| `... gen` | regenerates `api-types.ts` from the committed spec with the pinned generator (`npx -y openapi-typescript@7.13.0`) -- **a network act** | 1 file |
| `scripts/sync-vditor-assets.sh` (77) | copies the editor's runtime assets out of `node_modules` into `public/`, so no asset URL points at a public CDN | the `public/` asset tree |
| `python scripts/cdn-audit.py` (294) | audits asset URLs in the built bundle. **Answers exit 1 on purpose** -- re-measured at this stop: exit 1, 0 write. Read it, do not "fix" it | nothing |
| `python scripts/schema-freshness.py` (387) | **needs the database up**: reads the live schema read-only and compares it with what `setup/sql` declares | nothing |

## 3. RUNS THAT NEED THIS BOX'S STACK (no login)

| Command | What it needs | Note |
|---|---|---|
| `scripts/stack.sh status` (277) | nothing -- it reads | names the pids holding silo `:9000`, Keycloak `:8081`, backend `:8085`; PostgreSQL `:5432` runs as a Windows service and this script only checks it |
| `scripts/stack.sh start` / `stop` / `logs` | the binaries on this box | starting puts processes on the machine -- a real act |
| `scripts/smoke.sh` (179) | the stack up | **read-only by design**: it never creates, updates or deletes, so it is safe against a live database. `--save` writes a capture into `docs/baseline/` |

## 4. RUNS THAT NEED A LOGIN, OR THE OWNER'S OWN BROWSER

**The browser harness: 27 declared tests in 9 spec files, run against 3 projects.** `npm run test:e2e` inside `frontend/notenode-app`. Its config commits to these things, each read off `playwright.config.ts` at this stop: **0 `webServer` block** (starting vite is the owner's act; if vite is down the run fails and says so, `baseURL: 'http://localhost:5173'` at `:69`), **`workers: 1`** `:65` and **`retries: 0`** `:66` (one writer against one live stack -- a retry against a real database turns a defect into a flake that passed on the second try), **`trace: 'off'`** `:71` and **`video: 'off'`** `:72` (either would carry a person's session; a screenshot is enough to read a red run), **`channel: 'chrome'`** `:80`. Signed-in flows load a storage-state file that the owner's own login run makes, named once in `e2e/helpers/session.ts` -- 0 credential is read anywhere -- **typing a login is never a script's act**. The e2e specs are not part of the gate: the gate's five frontend runs do not include `test:e2e`.

**`scripts/shapes.sh` (151)** needs the stack **and** a token (`--token`, or `TOKEN=`): the authenticated half -- payload shapes, byte lengths, body hashes, JSON key sets. The token is never written into the report.

**The live OpenAPI read.** An anonymous `curl http://localhost:8085/v3/api-docs` answers **401** (`scripts/api-contract.sh:16`), and `scripts/api-contract.sh read` prints the command without running it: the signed-in read is the owner opening that URL in his own browser.

## 5. RUNS THAT NEED A CONTAINER ENGINE -- THIS BOX ANSWERS 0

- **Testcontainers.** Three test classes under `backend/src/test` carry it (`grep -rl -i testcontainers backend/src/test` names them) and they are written to skip rather than fail when no container API is reachable. Today they cannot be promised.
- **The deploy half.** `deploy/` (compose + 2 Containerfiles + an nginx host) is driven by `scripts/deploy.sh` after `scripts/preflight.sh` (422) reads the machine and `deploy/.env` and **refuses with a named reason** for anything it cannot answer -- so a refusal costs 0 retry and 0 cleanup, because nothing was started. On this machine the engine arrives through WSL. `docs/DEPLOY-PLAN.md` owns that half.
- **Network fetches are their own ask, never a side effect:** `python scripts/osv-scan.py` (160) calls `https://api.osv.dev/v1/query`; `npm run gen:api` runs a pinned generator through `npx -y`.

## 6. RUNS ONLY THE OWNER MAY RUN

`setup/sql` -- applied by his hand alone; a stranger and an assistant read those files and write nothing. Any login, any credential: `docs/SECRETS.md` is the inventory and the rotation checklist, and nothing here reads a password out of a file or prints one. His browser tab is observed, never driven, never joined.

## 7. COPY-PASTE, WITH THE COST OF EACH LINE

```bash
scripts/gate.sh                 # 7 runs, offline, minutes; writes logs/gate/<stamp>/ only
scripts/gate.sh census          # counts and the dist read; runs NOTHING
scripts/api-contract.sh status  # read-only
scripts/api-contract.sh check   # 1 offline guard test; no database, no network
scripts/stack.sh status         # read-only: the pids and the ports
scripts/stack.sh start all      # PUTS PROCESSES ON THE MACHINE (silo 9000, Keycloak 8081, backend 8085)
scripts/smoke.sh                # needs the stack; read-only against a live database
scripts/shapes.sh               # needs the stack AND a token
npm run test:e2e                # (in frontend/notenode-app) needs the stack and vite; NOT part of the gate
python scripts/schema-freshness.py  # needs the database; reads it READ-ONLY
python scripts/cdn-audit.py     # answers exit 1 BY DESIGN
```

## 8. WHAT DOES NOT EXIST HERE -- SAID ONCE SO NOBODY HUNTS FOR IT

0 git remote, therefore no CI, no pull request, no hosted pipeline. 0 container engine on this PATH. No migration runner: Flyway appears in `backend/pom.xml` only as a comment (`:235`), and schema changes are hand-run `setup/sql` files. No one-command container start: `deploy/` is the container half, `scripts/stack.sh` is the native half, and `deploy/README.md` exists (210 lines).
