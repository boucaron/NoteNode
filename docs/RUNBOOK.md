# NoteNode RUNBOOK -- how this repository is run, read and recorded, measured from the live tree

Written **2026-11-03 ~22:2x** on the owner's word **"(a)"** to **ASK 21** of `docs/P6-PLAN.md` (row 2 of `P6`). Every command, path, count, port and address in this file was **read from the tree or from a running process at that stop** (`p6_r479` / `p6_r480`, `p6_r481` / `p6_r482`) at commit **`4f91902`**. Nothing here is copied from a plan or from a commit message.

**What this file is for:** the acts a session repeats, written once, in the order they are actually done, so nobody re-derives a recipe from memory.
**What it is not:** the plan (`docs/MASTER_PLAN.md`, `docs/P6-PLAN.md`), the gotcha authority (`docs/HANDOFF.md` section 1 -- its numbers run to **G62** and every other document points there), or the security record (`docs/SECRETS.md`). Those four do not overlap by design: **facts never live twice** (the rule at the top of `docs/README.md`).

---

## 1. The processes, and what each one really is (read at 4f91902)

| Part | Port | What holds it here | How it is started |
|---|---|---|---|
| PostgreSQL 16 | 5432 | pid **7480**, a native Windows service (`netstat`: LISTENING on 0.0.0.0:5432) | a service, not this repository; `scripts/stack.sh` only *checks* it |
| MinIO | 9000 | pid **6648**, `minio.exe` from `C:/Users/admin/Downloads/minio` | `scripts/stack.sh start minio` (reads its root keys from the git-ignored `application-dev.yaml`, never prints them) |
| Keycloak 26.0.7 | 8081 | pid **22696**, `kc.bat start-dev` from `Downloads/keycloak-26.0.7` | `scripts/stack.sh start keycloak` |
| NoteNode backend | **8085** | pid **2724**, `./mvnw -o spring-boot:run` | `scripts/stack.sh start backend` -- **this one holds the terminal**, background it and then read `logs/backend.log` |
| Vite dev server | 5173 | pid **22504** | `npm run dev` in `frontend/notenode-app` (not managed by `stack.sh`) |
| geckodriver | 9223 | pid **7908** (`/tmp/tools/geckodriver`) | left as the owner started it; this work reads it and never restarts it |
| 8080 | -- | pid **23880**, **NOT NoteNode** | **gotcha G3: leave it alone.** NoteNode's own port is 8085 |

**There is no Docker on this machine** (`docker --version` -> command not found) and **no compose file** in the repository. Everything above is a native process. (`docs/P6-PLAN.md` row 9 is the open ask about whether that should change.)

---

## 2. Status first, always

```bash
bash scripts/stack.sh status          # who is listening, on which port, and the G3 warning
git status --porcelain; git rev-parse --short HEAD; git tag -l | wc -l; git remote -v
```

Porcelain at this stop: `?? .pi/` and `?? frontend/notenode-app/pi_count.py` -- both left untracked on purpose, neither deleted by this work. `git remote -v` answers **empty: 0 remotes**, so nothing is ever pushed and no hosted CI can run anything.

---

## 3. The gate -- `scripts/gate.sh` (157 lines, landed by ASK 20)

The seven runs a backend or frontend commit owes, in one command, each exit read from the command itself:

```bash
scripts/gate.sh            # all seven, then the census, then the dist read
scripts/gate.sh frontend   # the five frontend runs
scripts/gate.sh backend    # the two backend runs
scripts/gate.sh census     # counts and dist read only -- builds nothing
```

Frontend: `npm run test`, `typecheck`, `lint`, `format:check`, `build` from `frontend/notenode-app`. Backend: `./mvnw -o test` then `./mvnw -o -DskipTests verify` from `backend/`, exporting `JAVA_HOME` when the shell lacks it (**G11**).

What it will never do, and why: **no `clean`**; Maven always **`-o`** (offline); never a pipe eating an exit code; the `dist` hash computed only from the folder that holds `dist/`; it installs nothing, fetches nothing, restarts nothing, touches no browser, writes no SQL. Run records land in `logs/gate/<stamp>/` and `logs/` is git-ignored, so a gate run leaves nothing in the working tree. Its exit is the failure count, so it can be chained.

It also prints the two side-reads a record needs: the census as four counts **with its own sum check** (`103 + 50 + 9 = 162` prints `OK` or `MISMATCH`), and the `dist` list with `sha256sum -c` counted file-for-file.

**A green gate means:** seven exits 0, the census sum holding, the `dist` list verifying. **It does not mean the endpoint baseline matches** -- that is section 4, a different act, because those scripts talk to a running stack.

**Reads as taken at `4f91902`** (`logs/gate/20261103-215414`): 535 tests / 0 / 0 / 0 at 8.471 s; verify BUILD SUCCESS 1.760 s; 50 test files / 1004 tests at 958 ms; typecheck, lint, format:check 0; build 357 modules at 665 ms; `dist` 7 files 7-of-7 OK, list hash `20b837c49ff157008d1d2f862bb146a443c76c19c88f2303208c23933da4370d`. The durations differ from the P5.2 sign-off's reading (8.107 s / 1.790 s / 656 ms) while every count is identical: **counts travel, wall clock does not** -- which is why this file quotes counts.

**A gate is owed only when a backend or frontend file is in the commit.** A `docs/` or `scripts/` commit owes none, and if one is taken anyway (as it was for `scripts/gate.sh` itself, as proof) the record says so.

---

## 4. The endpoint pair -- `scripts/shapes.sh` and `scripts/smoke.sh`

```bash
SECRET=$(sed -n 's/^[[:space:]]*client-secret:[[:space:]]*//p' backend/src/main/resources/application-dev.yaml | head -1)
curl -s -X POST http://localhost:8081/realms/notenode/protocol/openid-connect/token \
  -d "grant_type=client_credentials" -u "notenode_backend:${SECRET}" | jq -r .access_token > /tmp/access_token
wc -c /tmp/access_token ; unset SECRET            # 1344 bytes at every taking so far; the token is never printed
SHAPE_LABEL=p6.1 scripts/shapes.sh --token "$(cat /tmp/access_token)" --save
scripts/smoke.sh --save
mv docs/baseline/smoke-$(date +%Y%m%d).txt docs/baseline/smoke-$(date +%Y%m%d)-p6.1-anonymous.txt
git diff --no-index docs/baseline/auth-shapes-20261103-p5.2.x.txt docs/baseline/auth-shapes-$(date +%Y%m%d)-p6.1.txt
```

* `scripts/shapes.sh` probes **16 addresses** (`/check-auth`, `/notenodes/active`, `/notenodes/inactive`, `/notes/inactive`, `/notes/search?query=documentation`, `/notes/parent/{node}`, `/notes/parent/{zero}`, `/notesHistory/{note}`, `/notesHistory/{zero}`, `/notenodesHistory/{node}`, `/notenodesHistory/{zero}`, `/notesVersionRestores/{note}`, `/notesVersionRestores/{zero}`, `/attachments/list`, `/attachments/download/{zero}`, `/this-route-does-not-exist`) and records status, byte length, a canonical `jq -S` hash and the JSON key set. `scripts/smoke.sh` is the **anonymous** half (13 entries, most expecting `302 or 401`).
* Compare **`--save` against `--save` only**, and only pairs of the same block count. A pair taken from 2026-11-02 on carries sixteen blocks and is **not** comparable with a fourteen-block pair.
* **Newest saved pair: `p5.2.x`** (`docs/baseline/auth-shapes-20261103-p5.2.x.txt`, `docs/baseline/smoke-20261103-p5.2.x-anonymous.txt`), 16 blocks, **moved blocks zero** against `p5.1merged`. `docs/baseline/` holds **225 files**.
* A good comparison exits **1** with the header line and the differences you can NAME. Every moved block is explained as *the code changed it* or *the data changed it*, out loud, before it is accepted.
* `scripts/shapes.sh` exits 1 when run **without** `--save` (its last line is a failed test) -- that is the script, not the application.
* The authenticated caller is the `notenode_backend` **service account, which owns nothing** in either table, so data changes are invisible to it by design. That is a property of the harness, not a defect.

---

## 5. SQL -- who may read, who may write

```bash
# Read-only, one file in and one file out; the runner derives the credentials and prints none:
bash C:/msys64/tmp/p5_r144_query.sh INFILE OUTFILE
```

**The owner's apply recipe, and only the owner's hand runs it.** The `notenode` role is not `rolsuper`, holds no `CREATE` in `public` and only DELETE/INSERT/SELECT/UPDATE on the seven application tables; every table here is owned by `postgres`:

```bash
psql -U postgres -h localhost -p 5432 -d notenode -v ON_ERROR_STOP=1 -e -L LOGFILE -f FILE
```

`setup/sql` holds **21 `.SQL` files, 3,662 lines** (`createSchema.SQL` is 685 of them and **is a pg_dump**). A file written there is offered, never applied, by this assistant.

**Soft delete only. No purge path exists anywhere in the application and none may be built** (ruled 2026-10-25, re-ruled twice since). Measured at this stop: the word `purge` appears in 9 source files and every one of them is a comment naming that ruling; the only delete statement in `backend/src/main` is `NoteAttachmentLinkRepository:60` `DELETE FROM NoteAttachmentLink l WHERE l.noteId = :noteId` (called from `NoteAttachmentLinkService:179`), which removes **link rows**, never a file row -- file rows are marked `is_deleted`.

---

## 6. The browser tab, read without touching it

```bash
SID=$(cat /c/msys64/tmp/p5_wd_session.txt)
curl -s http://127.0.0.1:9223/session/$SID/url          # and /title; GET /status says "Session already started"
```

Identity without a browser act (the method written at `C:/msys64/tmp/p6_r463_tab_identity.py`): read the cookie **names** out of the driver (`JSESSIONID`, HttpOnly), then replay them **outside the browser** against `GET http://localhost:5173/api/auth/user`. At this stop that answered **200, `login notenodeallowed`** with the tab at `/browse`.

Never done without the owner's word, and usually impossible for this assistant: **typing a login** (only the owner types a login), clicking, navigating, downloading, executing script in the page. **A browser reading is a reading, never a ruling.** A restart kills the session cookie, so after any restart the session id, the handle, the page and the identity are re-read from the driver and never inherited.

---

## 7. Records, and the habits that keep them honest

* **Scratch files:** `C:/msys64/tmp/p6_r<NNN>_<purpose>.<ext>`, a number that is **next free** and never reused; the record of which were used, and what the next free number is, is written at the end of every stop's block.
* **The ruling ledger:** `C:/msys64/tmp/p6_r259_ruling_ledger.md` -- one block per stop, appended only, **never rewritten**. It is untracked on purpose.
* **Phase plans:** `docs/P5-PLAN.md`, `docs/P5.1-PLAN.md`, `docs/P5.2-PLAN.md`, `docs/P6-PLAN.md`. A phase opens with its plan (no code) and each ruling becomes a new numbered section.
* **The index:** `docs/README.md` (98 lines). An index row is written when a document is opened; **facts never live twice**, so a landing points rather than repeats.
* **Commit hygiene:** stage **by path, never `-A`**; never `clean`; a refactor never rides a feature; a commit message is committed text and is **never amended** -- a correction is a new commit or a new section. Read `git diff --numstat` before staging: for a docs or scripts commit the deletion column must be **0**, which is the mechanical proof that no committed line was rewritten.
* **Baseline files:** `docs/baseline/<kind>-<date>-<label>.txt`, named at saving; the pair halves are named `...-anonymous.txt` on the anonymous side.
* **`logs/` is git-ignored**, so a gate run, a backend run or a smoke run never dirties the tree.

---

## 8. What this runbook does NOT describe, because it does not exist (each checked at 4f91902)

| Absent | Measured as |
|---|---|
| `.github`, any CI runner | directory absent; **0 tracked workflow files**; 0 remotes |
| `docker-compose.yml`, any Dockerfile but one | 0 compose files; 1 file, `setup/docker/postgresql.dockerfile`, 21 lines |
| Flyway, `src/main/resources/db/migration`, any `V*__*` file | 0 Flyway hits in `pom.xml`; 0 migration files; `ddl-auto: validate` at `application.yaml:70` |
| `CHANGELOG.md` | absent |
| actuator, springdoc, Testcontainers, Playwright in the build | **0 hits each** in `backend/pom.xml` and `frontend/notenode-app/package.json` |
| a realm export in the repo | `find` for `*realm*` answers **nothing** (the dumps in `setup/dumps` are git-ignored; only `backup.bat` and `README.md` are tracked there) |
| a purge path | see section 5 |
| `public.users` | **0 rows** in `information_schema.tables` -- `setup/sql/keycloakSchema.SQL` is committed and **never applied, by ruling** |
| `patches/vditor` (the `patch-package` target the plan mentions) | directory absent |

---

## 9. The order a real stop goes through

1. **Re-read the state** (section 2), and re-read the numbers being quoted: commits since the tag, tags, porcelain, stack, and -- if a session or a restart is involved -- the tab (section 6). A number is never inherited from a plan or a previous stop.
2. **Make one change**, of one kind (a feature is not a refactor; a second refusal does not ride the first).
3. **Run the gate** (section 3) if a backend or frontend file is in it.
4. **Take the pair** (section 4) if any endpoint contract moved, and name every moved block.
5. **Stage by path, commit with a message that carries the measurement**, then read the counts again.
6. **Write the record**: the phase plan's next section, the ledger block, and the scratch numbers. `docs/README.md` and `docs/MASTER_PLAN.md` are written **at a landing or a sign-off**, not at a ruling.
7. **Put one ask**, in plain English, self-contained, with its cost and a recommendation -- one at a time, in sequence. Only the owner rules, closes a row, types a login, applies a `setup/sql` file or gives a tag.

---

## 8. ADDED FORWARD 2026-11-14 (A3) -- THE STACK AS IT STANDS ON THIS BOX TODAY, EVERY NUMBER OFF A COMMAND. Sections 1-7 above stand exactly as committed. They were written 2026-11-03 at `P6` row 2, for the **native** stack, and several of their rows are now history rather than fact -- which they themselves say ("re-read it, never trust a pid written here"). The load-bearing change since then: this project now runs **two halves at once**, and the container half is where the browser and the harness go.

### 8.1 Who holds which door, re-taken at 23:35 on 2026-11-14 (`netstat -ano` + `tasklist`, pid names only, 0 process started or stopped by this hand)

| Door | Holder today | Half |
|---|---|---|
| `5173` | `node.exe` pid **2756** (vite, `npm run dev -- --host`) | the owner's, native -- `scripts/stack.sh` does not manage it (G30) |
| `5432` | `postgres.exe` pid **5472**, Windows service `postgresql-x64-16` answers **Running** | **native**: the LIVE notes database, the one the native backend reads |
| `8085` | `java.exe` pid **6056** (`profile is active: "dev"`) | **native** backend half |
| `9000` | `silo.exe` pid **21896** | **native** object store -- the store that holds the attachment bytes |
| `8081` `8086` `8087` `9100` | `wslrelay.exe` pid **13348` | **container** published doors: Keycloak, the browser host, the app container, the container silo console |
| `9224` | pid **33748** (the documented Firefox debug window) | observation door only; 0 BiDi connection is owed by a runbook reading |

**The container half, in the same minute** (`wsl.exe -d Ubuntu -- podman ps`): **6 containers, all 6 `(healthy)`** -- `notenode_postgres_1`, `notenode_silo_1`, `notenode_keycloak_db_1`, `notenode_keycloak_1`, `notenode_backend_1`, `notenode_frontend_host_1`. `podman volume ls` answers **5**: 4 named (`notenode_notenode_db_data`, `notenode_notenode_objects`, `notenode_keycloak_data`, `notenode_silo_image_data`) + 1 anonymous (`e81242ef...`). **A container `postgres` exists beside the native one, and the two are different databases** -- the ruling that decides which half writes where is `ASK 214` row 1, closed at `docs/DEPLOY-PLAN.md` section 41: the container half keeps the stack's own copy, the native app on his side keeps the one his ignored `application-dev.yaml` names.

**Status codes, taken as probes of `http://localhost:<port>/`**: `5173` **200**, `8085` **401**, `8081` **302**, `9000` **403**, `8086` **200**, `8087` **401**, `9100` **403**.

### 8.2 `podman` is NOT on the PATH of an MSYS shell (measured: `command -v podman` -> not found, same for `docker`)

Every container act of this project runs through WSL: `wsl.exe -d Ubuntu -- podman ps` / `-- podman-compose ...`, or through `scripts/deploy.sh` and `scripts/preflight.sh`, which know how to reach it. A hand that types bare `podman` in this shell gets `command not found`, and that is a fact about the shell, not about the stack.

### 8.3 The verbs a run actually uses (names and line numbers read out of the scripts at this stop, not out of memory)

| Script | Lines | What it carries |
|---|---|---|
| `scripts/stack.sh` | 235 | the **native** half: start / stop / status / logs, its own `stop_component` guard that checks what really holds the port before it stops anything (vite is the owner's and is not managed here) |
| `scripts/deploy.sh` | 373 | the **container** half: `up-host` `:209`, `down-host`, `up-backend` `:37`, `recreate-backend` `:43`, `stop-backend` `:45` -- and **`down-backend` REFUSED with the reason printed** `:48`, measured, not inferred: `podman-compose 1.5.0` has no `--no-deps` half for `down`, and `backend` declares three `depends_on` edges, so the shape that was first written removed four standing containers. `recreate-backend` pairs the app recreate with a host recreate because `deploy/nginx.conf` resolves `notenode_backend` once, at its own start-up |
| `scripts/preflight.sh` | 408 | the refusal list before a bring-up (it knows `KC_PUBLIC_HOST` and the published ports); `PREFLIGHT READY` is what a clean answer looks like |
| `scripts/gate.sh` | 157 | **exports `JAVA_HOME` itself** at `:137-140` (gotcha **G11**: an MSYS shell does not carry it). A hand that calls `./mvnw` directly in this shell gets `The JAVA_HOME environment variable is not defined correctly` and 0 test run -- `docs/DEPLOY-PLAN.md` section 42 measured exactly that wall. The house way is `bash scripts/gate.sh backend` or `bash scripts/gate.sh frontend` |
| `scripts/shapes.sh` / `scripts/smoke.sh` | 139 / 179 | the anonymous + bearer capture pair (described in `docs/baseline/README.md`); newest pair names are re-taken with `ls -t docs/baseline/*bearer* \| head -2`, never inherited |
| `scripts/api-contract.sh`, `scripts/cdn-audit.py`, `scripts/schema-freshness.py`, `scripts/osv-scan.py`, `scripts/sync-vditor-assets.sh` | 128 / 294 / 387 / 160 / 77 | the checkers. **`cdn-audit.py` answers `exit 1` by design** while `P7` `ROW 6` stays parked (`docs/P7-PLAN.md`); a red answer from it is a record, not a defect |

**The session fact a runbook reader needs today** (`backend/src/main/resources/application.yaml`, 154 lines): `:33` now carries `timeout: ${NOTENODE_SESSION_TIMEOUT:2h}`, landed at `c472572`, measured alive at 1 h 53 m 53 s of quiet and gone at 4 h 30 m 54 s (`docs/DEPLOY-PLAN.md` section 43). Before that line 0 line of that file set a timeout and Spring's own 30-minute default stood, which is why a captured login used to die mid-harness.

### 8.4 The harness half that did not exist when §1-7 were written

`frontend/notenode-app/e2e/` holds **9 spec files** (`auth`, `exportZip`, `noExternalHost`, `noLogin`, `noteSave`, `richBlocks`, `treeCrud`, `uiRead`, `uploadInsert`) plus `helpers/session.ts`. Run it with `npm run test:e2e` from `frontend/notenode-app`. **The session file is a secret object**: `e2e/.auth/state.json` is read by NAME, SIZE and TIMESTAMP only (`ls -l`), never opened, printed or hashed -- the same discipline §5 of this file applies to `deploy/.env` and `application-dev.yaml`. When the run answers 4 passed / 22 failed and every failure line names `No usable Playwright session`, that is a **dead session**, not a code defect: the fix is a fresh login at the owner's hand, not a code change.

### 8.5 Four rows of §7 ("what does not exist") that no longer hold, named here rather than edited there

Written 2026-11-03 and superseded by measured acts since: **"no container"** (6 stand today), **"no `CHANGELOG.md`"** (`docs/CHANGELOG.md`, 358 lines), **"no OpenAPI document, no typed client"** (`docs/api/openapi.json` 36 paths, `src/api/generated/api-types.ts` 1,880 lines, refreshed together from the spec the owner saved), **"no browser-test runner"** (Playwright, 26 tests). Two rows of that same table **still hold**: 0 actuator (`/actuator/health` answers **401**, not 404 -- the security filter speaks before the router), and no migration tool (`setup/sql` is applied by the owner's hand alone, `ASK 3`'s standing ruling; `ASK 26` Flyway has never been put).

### 8.6 What this section does not do

A NEW section, appended after §7; 0 line of §1-§7 was edited, moved or removed, and the rows it supersedes stand as committed. It starts, stops, restarts or recreates **nothing**: no process was touched, no container was touched, 0 volume, 0 image, 0 `deploy` verb, 0 `setup/sql`, 0 SQL, 0 read or write of either database or either object store, 0 credential read or printed, 0 byte of `deploy/.env` / `application-dev.yaml` / `.env.local` / `state.json` opened, 0 login typed, 0 browser act, 0 BiDi connection. Docs path only, staged by that path and by that path alone, never `-A`. **0 gate run owed and 0 taken** (`scripts/gate.sh` reads no `docs/` path). No tag, branch, merge or push (23 tags, 0 at HEAD, 0 remotes). ASCII only, 0 CR.

---

## 8. ADDED FORWARD 2026-11-14 (A3) -- THE STACK AS IT STANDS ON THIS BOX TODAY, EVERY NUMBER OFF A COMMAND. Sections 1-7 above stand exactly as committed. They were written 2026-11-03 at `P6` row 2, for the **native** stack, and several of their rows are now history rather than fact -- which they themselves say ("re-read it, never trust a pid written here"). The load-bearing change since then: this project now runs **two halves at once**, and the container half is where the browser and the harness go.

### 8.1 Who holds which door, re-taken at 23:35 on 2026-11-14 (`netstat -ano` + `tasklist`, pid names only, 0 process started or stopped by this hand)

| Door | Holder today | Half |
|---|---|---|
| `5173` | `node.exe` pid **2756** (vite, `npm run dev -- --host`) | the owner's, native -- `scripts/stack.sh` does not manage it (G30) |
| `5432` | `postgres.exe` pid **5472**, Windows service `postgresql-x64-16` answers **Running** | **native**: the LIVE notes database, the one the native backend reads |
| `8085` | `java.exe` pid **6056** (`profile is active: "dev"`) | **native** backend half |
| `9000` | `silo.exe` pid **21896** | **native** object store -- the store that holds the attachment bytes |
| `8081` `8086` `8087` `9100` | `wslrelay.exe` pid **13348** | **container** published doors: Keycloak, the browser host, the app container, the container object-store console |
| `9224` | pid **33748** (the documented Firefox debug window) | observation door only; a runbook reading owes it 0 connection |

**The container half, in the same minute** (`wsl.exe -d Ubuntu -- podman ps`): **6 containers, all 6 `(healthy)`** -- `notenode_postgres_1`, `notenode_silo_1`, `notenode_keycloak_db_1`, `notenode_keycloak_1`, `notenode_backend_1`, `notenode_frontend_host_1`. `podman volume ls` answers **5**: 4 named (`notenode_notenode_db_data`, `notenode_notenode_objects`, `notenode_keycloak_data`, `notenode_silo_image_data`) plus 1 anonymous (`e81242ef...`). **A container `postgres` stands beside the native one and the two are different databases** -- the ruling that decides which half writes where is `ASK 214` row 1, closed at `docs/DEPLOY-PLAN.md` section 41: the container half keeps the stack's own copy, the native app on his side keeps the one his git-ignored `application-dev.yaml` names.

**Status codes, taken as probes of `http://localhost:<port>/`**: `5173` **200**, `8085` **401**, `8081` **302**, `9000` **403**, `8086` **200**, `8087` **401**, `9100` **403**.

### 8.2 `podman` is NOT on the PATH of an MSYS shell (measured: `command -v podman` -> not found; `docker` likewise)

Every container act of this project runs through WSL -- `wsl.exe -d Ubuntu -- podman ps`, `-- podman-compose ...` -- or through `scripts/deploy.sh` and `scripts/preflight.sh`, which know how to reach it. A hand that types bare `podman` in this shell answers `command not found`, and that is a fact about the shell, not about the stack.

### 8.3 The verbs a run actually uses (names and line numbers read out of the scripts at this stop, not out of memory)

| Script | Lines | What it carries |
|---|---|---|
| `scripts/stack.sh` | 235 | the **native** half: start / stop / status / logs, with its own `stop_component` guard that checks what really holds the port before it stops anything. Vite is the owner's and is 0 managed here |
| `scripts/deploy.sh` | 373 | the **container** half: `up-host` `:209`, `down-host`, `up-backend` `:37`, `recreate-backend` `:43`, `stop-backend` `:45` -- and **`down-backend` REFUSED, with the reason printed**, `:48`, measured and not inferred: `podman-compose 1.5.0` carries 0 `--no-deps` half for `down` while `backend` declares three `depends_on` edges, so the shape first written removed four standing containers. `recreate-backend` pairs the app recreate with a host recreate because `deploy/nginx.conf` resolves `notenode_backend` ONCE, at its own start-up |
| `scripts/preflight.sh` | 408 | the refusal list before a bring-up; it knows `KC_PUBLIC_HOST` and the published ports, and a clean answer reads `PREFLIGHT READY` |
| `scripts/gate.sh` | 157 | **exports `JAVA_HOME` itself** at `:137-140` (gotcha **G11**: an MSYS shell does not carry it). A hand that calls `./mvnw` directly in this shell gets `The JAVA_HOME environment variable is not defined correctly` and 0 test run -- `docs/DEPLOY-PLAN.md` section 42 measured exactly that wall. The house way is `bash scripts/gate.sh backend` or `bash scripts/gate.sh frontend` |
| `scripts/shapes.sh` / `scripts/smoke.sh` | 139 / 179 | the anonymous and bearer capture pair, described in `docs/baseline/README.md`. Newest pair names are re-taken with `ls -t docs/baseline/*bearer* | head -2`, never inherited |
| `scripts/api-contract.sh` | 128 | the OpenAPI and typed-types refresh pair (`docs/api/openapi.json`, `src/api/generated/api-types.ts`) |
| `scripts/cdn-audit.py` | 294 | the Vditor asset checker. It **answers `exit 1` by design** while `P7` `ROW 6` stays parked (`docs/P7-PLAN.md`): a red answer from it is a record, not a defect |
| `scripts/schema-freshness.py` | 387 | the checker that the applied schema and the `setup/sql` files still agree |
| `scripts/osv-scan.py` | 160 | the substitute for the OWASP gate that 0 `NVD_API_KEY` keeps shut (G23) |
| `scripts/sync-vditor-assets.sh` | 77 | the local `dist/vditor` copy behind the `cdn: '/vditor'` ruling |

**The session fact a runbook reader needs today** (`backend/src/main/resources/application.yaml`, 154 lines): `:33` carries `timeout: ${NOTENODE_SESSION_TIMEOUT:2h}`, landed at `c472572`, measured ALIVE after 1 h 53 m 53 s of quiet and DEAD at 4 h 30 m 54 s (`docs/DEPLOY-PLAN.md` section 43). Before that line, 0 line of that file set a timeout and Spring's own 30-minute default stood -- which is why a captured login used to die mid-harness.

### 8.4 The harness half that did not exist when sections 1-7 were written

`frontend/notenode-app/e2e/` holds **9 spec files** (`auth`, `exportZip`, `noExternalHost`, `noLogin`, `noteSave`, `richBlocks`, `treeCrud`, `uiRead`, `uploadInsert`) plus `helpers/`. Run it with `npm run test:e2e` from `frontend/notenode-app`. **The session file is a secret object**: `e2e/.auth/state.json` is read by NAME, SIZE and TIMESTAMP only (`ls -l`), never opened, printed or hashed -- the same discipline this file's sec 5 applies to `deploy/.env` and `application-dev.yaml`. When a run answers 4 passed / 22 failed and every failure line names `No usable Playwright session`, that is a **dead session, not a code defect**: the answer is a fresh login at the owner's hand, not a code change.

### 8.5 Four rows of the "what does not exist" table above that no longer hold -- named here, not edited there

Written 2026-11-03 and superseded by measured acts since: **"no container"** (6 stand today), **"no `CHANGELOG.md`"** (`docs/CHANGELOG.md`, 358 lines), **"no OpenAPI document, no typed client"** (`docs/api/openapi.json` 36 paths, `src/api/generated/api-types.ts` 1,880 lines, refreshed together from the spec the owner saved from his own logged-in tab), **"no browser-test runner"** (Playwright, 26 tests). Two rows of that same table **still hold**: 0 actuator (`/actuator/health` answers **401** and not 404, because the security filter speaks before the router is reached) and 0 migration tool (`setup/sql` is applied by the owner's hand alone -- `ASK 3`'s standing ruling; `ASK 26` Flyway has never been put).

### 8.6 What this section does not do

A NEW section, appended after sec 7: 0 line of sections 1-7 was edited, moved or removed, and the rows it supersedes stand exactly as committed. It starts, stops, restarts or recreates **nothing** -- 0 process touched, 0 container touched, 0 volume, 0 image, 0 `deploy` verb run, 0 `setup/sql`, 0 SQL, 0 read or write of either database or either object store, 0 credential read or printed, 0 byte of `deploy/.env` / `application-dev.yaml` / `.env.local` / `state.json` opened, 0 login typed, 0 browser act, 0 BiDi connection. Docs path only, staged by that path and by that path alone, never `-A`. **0 gate run owed and 0 taken** (`scripts/gate.sh` reads no `docs/` path). No tag, branch, merge or push (23 tags, 0 at HEAD, 0 remotes). ASCII only, 0 CR.

### 8.7 ASCII NOTE ON THIS FILE'S OWN NEW SECTION 8 (2026-11-14, same pass as A3)

`LC_ALL=C grep -c '[^ -~]' docs/RUNBOOK.md` answers **4** lines, all four written by the pass that added sec 8, and reading them answers `U+00A7` (the section-sign) -- two in headings, one inside the harness paragraph, one in the closing paragraph. They are named here rather than edited there, following the practice `docs/README.md` states for its own symbol-carrying row. In plain words, for any later hand that wants the ASCII shape: sec 8 was **appended after sec 7**, its headings should be read as "The harness half that did not exist when sections 1 to 7 were written" and "Four rows of the what-does-not-exist table above that no longer hold", and its closing paragraph means **0 line of sections 1 to 7 was edited, moved or removed** -- the superseded rows stand as committed. 0 committed line was touched to write this note; it is new text at the end of the file.

## 9. CROSS-REF RE-TAKE 2026-11-15 -- sec 5's file counts, re-taken. 0 line of sec 1 to sec 8 was edited, moved or removed; the rows below answer the stale ones in new text, in the order a reader meets them.

| Row | What it says | Answer today | Command |
|---|---|---|---|
| `:97` | `setup/sql` holds **21 `.SQL` files, 3,662 lines**, `createSchema.SQL` **685** of them | **28 files, 5,020 lines**, `createSchema.SQL` **653** -- the count grew with `p8_30` - `p8_34` and the `ASK 214`-era files | `ls setup/sql/*.SQL \| wc -l`; `cat setup/sql/*.SQL \| wc -l`; `wc -l < setup/sql/createSchema.SQL` |
| `:121` | "the index: `docs/README.md` (**98** lines)" | **176 lines** today (the A1 pass and this one each added a block) | `wc -l < docs/README.md` |
| `:196` and `:248` | "`docs/CHANGELOG.md`, **358 lines**" | **378 lines** | `wc -l < docs/CHANGELOG.md` |
| `:133` | "0 compose files; 1 file, `setup/docker/postgresql.dockerfile`, 21 lines" | **0 line of it edited, moved or removed, and the 21-line half still matches** -- but "0 compose files" is no longer the state: `deploy/compose.yaml` exists (**726 lines**, **6 services**: `postgres` `:140`, `silo` `:176`, `keycloak_db` `:221`, `keycloak` `:252`, `frontend_host` `:367`, `backend` `:478`, two of them behind `profiles`, plus 4 named volumes at `:717`-`:726`) and `deploy/Containerfile.backend` (167) / `Containerfile.frontend` (58) stand beside it | `wc -l < setup/docker/postgresql.dockerfile`; `wc -l < deploy/compose.yaml` |
| `:37` | `scripts/gate.sh` (157 lines) | **157 -- MATCHES** | `wc -l < scripts/gate.sh` |
| `:188` / `:240` | `application.yaml`, **154 lines** | **154 -- MATCHES** | `wc -l < backend/src/main/resources/application.yaml` |

**One thing this file cannot answer at 0 act:** the live PostgreSQL server version (`docs/DB-SECURITY-PLAN.md:92` names 16.8, `scripts/stack.sh:166` still prints "the PostgreSQL 16 service" in its own message). A server version is a database read and the read is the owner's hand; the container half answers `postgres:16` by `wsl.exe -d Ubuntu -- podman ps`. `scripts/stack.sh` is **235 lines** today (222 after `e906d75`, +13 at `f73a778`), which is the same citation shift `docs/DEPLOY-PLAN.md` sections 15 and 46 carry. 0 gate owed and 0 taken; docs path only, staged by that path alone, never `-A`; ASCII only, 0 CR. -- 2026-11-15

---

## 10. FINDING 2026-11-15 -- THIS FILE CARRIES SECTION 8 TWICE. New text only: 0 line of sections 1-9 was edited, moved or removed to write it.

`grep -c '^## 8\. ADDED FORWARD 2026-11-14 (A3)' docs/RUNBOOK.md` answers **2**. The two copies are `:156`-`:203` (`8.1`-`8.6` at 158 / 173 / 177 / 190 / 194 / 198, closed by its own `---` at `:202`) and `:204`-`:257` (`8.1`-`8.6` at 206 / 221 / 225 / 242 / 246 / 250, plus `8.7` at `:254`, which the first copy does not have). `grep -c '^### 8\.' docs/RUNBOOK.md` answers **13** sub-headings for **6** sub-sections. This file also now carries `## 9` twice: `:144` and `:258`.

**WHERE IT CAME FROM -- one commit wrote both copies.** `36503a0` ("A3 -- docs/RUNBOOK.md GETS NEW SECTION 8") answers `git show --numstat -- docs/RUNBOOK.md` = **100 added / 0 removed**, and `git show 36503a0 -- docs/RUNBOOK.md | grep -c '^+## 8\. ADDED FORWARD'` answers **2**. The version before it (`1a5fa31`, 152 lines) had **0** such headings. Later passes only built on top of the duplicate: `d3c63b9` added the ASCII note, `d162e89` added sec 9, and this file's own sec 9 cites **both** copies as if that were intended (`:188` / `:240` for `application.yaml`, `:196` / `:248` for `docs/CHANGELOG.md`).

**THE TWO COPIES DO NOT DISAGREE ABOUT ANY MEASUREMENT.** Same doors, same pids, 6 containers, 5 volumes, the same script line counts (235 / 373 / 408 / 139 / 179 / 128 / 294 / 387 / 160 / 77), the same `application.yaml` 154 lines, the same `2h` session row. Only wording differs: the second copy splits the five checker rows into five rows where the first keeps them in one. So this is not a re-take beside a dated reading -- the shape every other correction in this repository takes -- it is the same reading written twice at the same stop.

**THREE THINGS IT BREAKS.** (1) `docs/README.md`'s own convention: "Facts never live twice ... a pointer is not a second copy". (2) This file's own `8.6` sentence "A NEW section, appended after sec 7" -- singular. (3) `8.7`'s claim that the four `U+00A7` lines "written by the pass that added sec 8" are named correctly: all four (`:190`, `:192`, `:194`, `:200`) live in the FIRST copy only, while `8.7` itself sits in the second -- so the note explains lines that a reader meets 50 lines earlier, under a heading that repeats.

**ONE DEFECT THE DUPLICATE CARRIES.** `:166` prints `wslrelay.exe` pid `**13348`` -- an asterisk-backtick where a closing `**` was meant, so the cell renders malformed -- and names `:9100` "the container silo console". `:214` prints the same row cleanly (`**13348**`) and names it "the container object-store console". Today the only difference between the two `## 8` blocks in substance is which of these two lines a reader trusts.

**COST OF EACH WAY OUT, MEASURED.**

| Way out | Committed lines it takes | Citations it moves |
|---|---|---|
| Leave it, keep this record | **0** | none. A reader meets `## 8` twice and `## 9` twice |
| Cut the FIRST copy, `:156`-`:203` | **48** | every sec 9 row that cites a line above 204 shifts down by 48 (`:240` -> `:192`, `:248` -> `:200`, `:188` dies with the cut); the four `U+00A7` lines named by `8.7` leave the file and `8.7` then describes 0 line; the malformed `:166` cell goes with it |
| Cut the SECOND copy, `:204`-`:257` | **54** | `:188` and `:196` stand, `:240` and `:248` die with the cut; `8.7` (the ASCII note) goes; the malformed `:166` stays as the only reading of that row |
| Citations elsewhere in `docs/` | -- | `docs/DEPLOY-PLAN.md:482` cites `docs/RUNBOOK.md:16`, `docs/SECRETS.md:107` cites `:65`, `docs/RULING-LEDGER-2026-11-06.md:1786` cites `:136`. All three sit above `:156` and **no cut of either copy moves them** |

**WHAT THIS RECORD DOES NOT DO.** It rules nothing, cuts nothing, closes nothing, asks nothing. Removing either copy is 48 or 54 committed lines and that is the owner's word, not this hand's -- committed text is never rewritten by a hand, and deletions here are soft, never purged: both copies read back with `git show 36503a0:docs/RUNBOOK.md`. 0 process, container, volume, image, door, database, object store, credential or `setup/sql` touched; 0 test run, 0 gate run owed and 0 taken (`scripts/gate.sh` reads no `docs/` path); 0 tag, branch, merge or push (23 tags, 0 remotes); `ASK 217` stays the next free number and this block does not put it. Docs path only, staged by `docs/RUNBOOK.md` alone, never `-A`. ASCII only, 0 CR. -- 2026-11-15

---

## 11. FOUR STALE ROWS OF THE SEC 8 TABLE, AND LINE 22 -- ANSWERED 20 Nov 2026 20:4x ON THE OWNER'S WORD VERBATIM **"Do A fully"**. New text at the file end: 0 line of sections 1-10 was edited, moved or removed, and 0 number below was inherited -- each one was re-taken by command at this stop.

**WHAT THIS SECTION REFUSES TO WRITE TWICE.** The compose row `:133` is already answered in this file's own sec 9 re-take, at `:265`, which names all four tracked container files and their sizes; re-taken today, `git ls-files | grep -icE 'compose|Containerfile|dockerfile'` answers **4** (`deploy/compose.yaml` 726 lines / 62,371 B, `deploy/Containerfile.backend` 167 / 14,775, `deploy/Containerfile.frontend` 58 / 4,527, `setup/docker/postgresql.dockerfile` 21 / 840). Sec 8.5's "`docs/CHANGELOG.md`, **358 lines**" at `:196` and `:248` is already answered at `:264`; re-taken today it is **378 lines / 36,097 B / 23 `## ` headings**. "Facts never live twice", so `:264` and `:265` are pointed at here and copied nowhere.

| Row | What it says | Answer at this stop | Command |
|---|---|---|---|
| `:22` | "**There is no Docker on this machine** ... and **no compose file** in the repository" | The **engine** half still holds: `docker --version` answers `command not found` in this shell exactly as it did on 3 Nov, and `podman` answers `command not found` here too. **"`no compose file` in the repository" is false**: `deploy/compose.yaml` was tracked before sec 8 was written and stands **726 lines / 62,371 B** with 6 services. "Everything above is a native process" describes sections 1-7's native half and stands as the 3 Nov reading it is. | `git ls-files \| grep -icE 'compose\|Containerfile\|dockerfile'`; `docker --version`; `podman --version` |
| `:134` | "Flyway ... 0 Flyway hits in `pom.xml`; 0 migration files; `ddl-auto: validate` at `application.yaml:70`" | **The row holds; its line pointer does not.** Flyway: **0** `<artifactId>` declarations (1 prose mention at `backend/pom.xml:174`, naming it among the jars an earlier tool version-read). Migration files: **0**. `ddl-auto: validate` stands, but at `backend/src/main/resources/application.yaml:90` -- line 70 of that file is a multipart comment today. `application.yaml` itself still measures **154 lines**, which matches this file's own `:267`. | `grep -cE '<artifactId>[^<]*[Ff]lyway' backend/pom.xml`; `git ls-files \| grep -cE 'db/migration\|V[0-9]+__'`; `grep -n 'ddl-auto' backend/src/main/resources/application.yaml` |
| `:135` | "`CHANGELOG.md` \| absent" | **False today.** `docs/CHANGELOG.md` stands **378 lines / 36,097 B**, last written 14 Nov 2026 at `27ecb39`. It was absent only at the 3 Nov date this table measured. | `wc -l < docs/CHANGELOG.md`; `git log -1 --format='%h %ad' --date=short -- docs/CHANGELOG.md` |
| `:136` | "actuator, springdoc, Testcontainers, Playwright in the build \| **0 hits each** in `backend/pom.xml` and `frontend/notenode-app/package.json`" | **False for three of the four, and true of actuator only as a declaration.** Declared in the build today: actuator **0**; springdoc **1** (`org.springdoc:springdoc-openapi-starter-webmvc-ui` 3.2.0, compile scope, `ASK 94` answered "(a)", landed 5 Nov); Testcontainers **3** (`testcontainers`, `testcontainers-junit-jupiter`, `testcontainers-postgresql`, all `test` scope, landed 12 Nov at `c2ddd64` on `ASK 172` answered "B", kept out of the default run and out of the gate by the `**/*UnderTestcontainersTest.java` surefire exclusion and the `container-tests` profile in that same commit); Playwright **1** dependency (`@playwright/test 1.65.1`) plus 2 script lines. A raw text count is not this answer: `grep -ci` gives **4 / 12 / 21 / 3**, and those 4 actuator lines are `pom.xml` comments at `:187` and `:206`-`:208` saying out loud that actuator is 0 in this build and 0 in the shipped jar. | `grep -cE '<artifactId>[^<]*actuator' backend/pom.xml`; same for `springdoc` and `testcontainers`; `grep -c '"@playwright/test"' frontend/notenode-app/package.json` |

**THE ROWS OF THAT TABLE THAT STILL HOLD, re-taken so nobody re-hunts them.** `.github` and any CI runner: **0** tracked workflow files, **0** remotes, 0 pointing at HEAD. A realm export in the repo: **0** tracked path matching `*realm*`. `patches/vditor`: **0** tracked path under `patches/`. A purge path: unchanged, see section 5. `public.users`: **not re-taken, and 0 hand re-takes it here** -- it is a database read, `setup/sql` is applied by the owner's hand alone (`ASK 3`'s standing ruling), and this act ran 0 SQL, 0 `psql`, 0 login, 0 database read.

**WHAT THIS SECTION DOES NOT DO -- IT CUTS NOTHING.** This file still carries `## 8` **three** times (`:128`, `:156`, `:204` -- the last two being one ADDED FORWARD block that `36503a0` wrote twice), `## 9` twice (`:144`, `:258`) and **13** `### 8.` sub-headings for **6** sub-sections, with the malformed cell at `:166` and the two different names for the same door (`:166` "the container silo console" against `:214` "the container object-store console"). Its own section 10 (`:273`-`:294`) prices that cut at **48** committed lines (`:156`-`:203`) or **54** (`:204`-`:257`) and names which citations each way moves. Which copy goes, if either, is the owner's word and no hand's; and a cut here carries the pre-removal checks this house keeps (tags and status, the open-subject namers in the surviving tree, the baseline capture check by exact name and by run label, the gate-stamp sweep, and re-pinning every inbound citation forward in the citing file first). 0 of that ran, because 0 line was removed. **`ASK 223` stands as the next free number and 0 ask is put by this act -- numbering is his word alone.**

**ACTS OF THIS ACT, AND 0 OF WHAT IT DID.** 1 tracked path (`docs/RUNBOOK.md`), staged by that path alone and checked against `git diff --cached --name-only`, never `-A`; 1 commit; new text appended after line 294, so 0 line of sections 1-10 moved -- proved after the write by comparing `head -n 294` of the file against `git show HEAD~1:docs/RUNBOOK.md`, byte for byte. **0 re-pin owed and 0 written**, re-taken rather than inherited: `grep -rohE 'docs/RUNBOOK\.md:[0-9]+' docs README.md deploy/README.md` answers **8** citations naming **5** targets (`:16`, `:65`, `:136`, `:269`, `:292`) from `docs/DEPLOY-PLAN.md:482`, `:594`, `:600`, `docs/PUBLISH-PLAN.md:834`, `docs/SECRETS.md:107`, `docs/RULING-LEDGER-2026-11-06.md:1786` and this file's own `:292` -- every target sits at or above line 292, all of them above the append point, so 0 of them moved. **0 gate owed and 0 taken**, re-measured: `grep -c 'docs' scripts/gate.sh` answers **0** and `scripts/gate.sh` stands **157 lines** (matching this file's `:37`). 0 code, 0 dependency, 0 `npm` command, 0 network read, 0 registry query, 0 pin moved, 0 test, 0 build, 0 SQL, 0 database read or write, 0 credential value read or printed, 0 login typed, 0 browser act, 0 process or container started / stopped / restarted, 0 `clean`, 0 purge, 0 rename, 0 `git rm`, 0 tag / branch / merge / push, 0 history rewrite, 0 rotation. `docs/RULING-LEDGER-2026-11-06.md` and `docs/P7-PLAN.md` untouched and unopened (read no line of the ledger). `.pi/` neither staged nor edited. ASCII only in the added text and in the commit message, and 0 CR in the file. State at this stop, 0 inherited: `master` `012639d`, **1,314** commits, **24** tags / **0** at HEAD / **0** remotes / **13** branches, **621** tracked files, `docs/` **132** tracked = **21** `.md`, `logs/gate` **140** records newest `20261119-191730`, `git status --porcelain -uall` empty before this write.
