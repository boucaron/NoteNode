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
