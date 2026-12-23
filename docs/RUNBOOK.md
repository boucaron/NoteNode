# RUNBOOK -- how this repository is run, read and recorded

For a hand working inside this repository: the acts a session repeats, written once, in the order they are done, so nobody re-derives a recipe from memory.

Rewritten minimal 22 Nov 2026, at the stop after `fc2a99c`. The previous text (239 lines, sections 1-13, including four dated re-take sections) reads back at `git show a575c6d:docs/RUNBOOK.md`. Not here, because facts live once: the plan (`MASTER_PLAN.md`), the shape and the address map (`ARCHITECTURE.md`), credentials (`SECRETS.md`), the container half (`DEPLOY-PLAN.md`), the runtime database role (`DB-SECURITY-PLAN.md` -- left the tree 22 Dec 2026 at `eef38fb`; reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`; the landed role shape lives in `setup/README.md` and `setup/sql/appRole.SQL`), command costs (`RUN-EVERYTHING.md`), session state (`STATE.md`).

pids are momentary. Every pid, port and count below was read at this stop; re-take it, inherit nothing.

## 1. WHAT IS RUNNING (read, never assumed)

    bash scripts/stack.sh status        # reads only; starts nothing

What it answered at this stop: `postgres` pid 5472, `silo` 21896, `keycloak` **down** on the native side (its container half answers 8081 -- read it with `scripts/deploy.sh status`, or `podman ps` through WSL, neither reachable from this shell), `backend` 3176, `vite` 21728, `dist host` 13348 on 8086 held by `wslrelay.exe` (the container relay, not a native process), and port **8080 held by pid 7300 -- NOT NoteNode** (gotcha **G3**: leave it alone; NoteNode's own port is 8085).

Native ports: `5173` vite, `5432` postgres, `8085` backend, `9000` silo, `8081` Keycloak. The container half publishes a different set and the two never overlap -- his ruling of 22 Nov. `stack.sh start` / `stop` / `logs` manage silo, keycloak and backend; vite is `npm run dev` in `frontend/notenode-app` and PostgreSQL is a Windows service that `stack.sh` only checks.

## 2. STATUS FIRST, ALWAYS

    git status --porcelain -uall; git rev-parse --short HEAD; git rev-list --count HEAD
    git tag --points-at HEAD | wc -l; git remote -v

Remotes **0**, so nothing has ever been pushed and no hosted CI can run anything. `.pi/` stays untracked. A number is never inherited from a plan, a previous stop, or this file.

## 3. THE GATE -- `scripts/gate.sh` (157 lines)

    scripts/gate.sh            # all seven runs, then the census, then the dist read
    scripts/gate.sh frontend   # test, typecheck, lint, format:check, build
    scripts/gate.sh backend    # ./mvnw -o test, then ./mvnw -o -DskipTests verify
    scripts/gate.sh census     # counts and the dist read only -- runs nothing, builds nothing

What it never does: **no `clean`**; Maven always **`-o`**; never a pipe eating an exit code; the dist hash computed only from the folder holding `dist/`; it installs nothing, fetches nothing, restarts nothing, touches no browser, writes no SQL. Records land in `logs/gate/<stamp>/` and `logs/` is git-ignored, so a run leaves nothing in the tree. It exports `JAVA_HOME` when the shell lacks it (**G11**). It prints the census with its own sum check and the dist list with `sha256sum -c` counted file-for-file.

**A green gate means:** every exit 0, the census sum holding, the dist list verifying. **It does not mean the endpoint baseline matches** -- that is section 4, a different act, because those scripts talk to a running stack.

**When a gate is owed:** when a backend or frontend path is in the commit. It is also owed by a `.md` under `frontend/notenode-app`, because `format:check` reads every markdown file in that folder. A `docs/` or `scripts/` commit owes none -- `grep -c docs scripts/gate.sh` answers 0. Records today: **158**, newest `logs/gate/20261122-203430`.

## 4. THE BASELINE PAIR -- `scripts/shapes.sh` (151) and `scripts/smoke.sh` (179)

`scripts/shapes.sh --list` prints the **16** read addresses it probes; `--token` supplies the authenticated caller and `--save` writes a capture into `docs/baseline/`. `scripts/smoke.sh` is the anonymous half, read-only by design (it never creates, updates or deletes) and `--save` writes its capture too. `docs/baseline/` holds **113** tracked files; `docs/baseline/README.md` is how to run and record a capture.

Compare **`--save` against `--save` only**, and only pairs of the same block count. A good comparison exits 1 with the differences you can NAME -- each one explained as *the code changed it* or *the data changed it* before it is accepted. `shapes.sh` exits 1 without `--save` because its last line is a failed test: that is the script, not the application. The `notenode_backend` service account owns nothing in either table, so data changes are invisible to it by design -- a property of the harness, not a defect.

## 5. SQL -- who may read, who may write

**Writes:** his hand only, with `setup/sql/script.bat` or the single-file form:

    psql -U postgres -h localhost -p 5432 -d notenode -v ON_ERROR_STOP=1 -e -L LOGFILE -f FILE

A file written there is offered, never applied, by an assistant. `psql` is on no PATH this shell reaches (measured), and the read-only scratch runner this file used to name is gone from disk: `ls /c/msys64/tmp/p5_r*` answers 0 files. So a live query is the owner's act on this box, not a script any hand can call.

`setup/sql` holds **28 `.SQL` files, 5,020 lines**. `setup/sql/appRole.SQL` creates the second runtime role and grants it no DELETE -- see `setup/README.md` and `setup/sql/appRole.SQL` for the landed shape (the plan that drafted it, `docs/DB-SECURITY-PLAN.md`, left the tree 22 Dec 2026 at `eef38fb` and reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`).

**Soft delete only. No purge path exists and none may be built** (ruled 25 Oct 2026, re-ruled twice since). Measured at this stop: `grep -rn 'DELETE FROM' backend/src/main/java` answers **0**, and the word `purge` appears in **24** lines of `src/main`, every one a comment naming that ruling. Link rows are now marked, not removed.

## 6. THE BROWSER -- read, never driven

Identity without a browser act: read the cookie **names** out of the driver, then replay them outside the browser against the application's own identity address. **Typing a login is his act alone**; clicking, navigating, downloading and running script in the page are not this hand's. A browser reading is a reading, never a ruling. A restart kills the session cookie, so after any restart the session id, handle, page and identity are re-read -- never inherited.

## 7. RECORDS AND HABITS

- **Scratch:** untracked temp files under `/c/msys64/tmp`, named `pN_r<NNN>_<purpose>`, next free and never reused. Today `ls -d /c/msys64/tmp/p8_r*` answers **0 files** -- the family this session wrote is gone from disk.
- **The ledger:** `docs/RULING-LEDGER-2026-11-06.md`, **3,415** lines, tracked, one block per stop, appended only, never rewritten.
- **The index:** `docs/README.md`, **62** lines. A row is written when a document is opened, and it points rather than repeats.
- **Staging:** by path, never `-A`. Read `git diff --cached --numstat` before committing: an append proves it by answering 0 in the deletion column; a rewrite carries deletions and happens only when he names that one file.
- **A commit message is committed text and is never amended.** A correction is a new line beside the record it answers, or the next commit's message.
- **Baselines:** `docs/baseline/<kind>-<date>-<label>.txt`, with `-anonymous` on the anonymous half.
- `logs/` is git-ignored. ASCII only in new text, 0 CR. A refactor never rides a feature.

## 8. THE ORDER OF A STOP

1. Re-read the state (sections 1-2) and re-read every number being quoted.
2. Make one change, of one kind.
3. Run the gate if a code path is in it (section 3).
4. Take the baseline pair if any endpoint contract moved, and name every moved block (section 4).
5. Stage by path, commit with a message that carries the measured numbers, then read the counts again.
6. Write the record: the plan's next section, the ledger block, the scratch numbers. `docs/README.md` and `docs/MASTER_PLAN.md` change at a landing or a sign-off, not at a ruling.
7. Put one ask -- plain English, self-contained, with its cost and a recommendation. One at a time, in sequence. Only he rules, closes a row, types a login, applies `setup/sql`, or gives a tag, branch, merge or push.

## 9. WHAT DOES NOT EXIST HERE -- said once, so nobody hunts

| Absent | Measured as |
|---|---|
| `.github`, any CI | directory absent, 0 tracked workflow files, 0 remotes |
| `docker`, `podman`, `pg_dump`, `pg_restore`, `psql` on this PATH | each `command -v` answers nothing |
| Flyway, `db/migration`, any `V*__*` file | the word appears in `backend/pom.xml` only as a comment (`:235`); 0 migration files; `ddl-auto: validate` at `application.yaml:106` |
| actuator | the word appears in `backend/pom.xml` only inside comments (4 lines, each naming 0 actuator in the build); 0 actuator dependency |
| `CHANGELOG.md`, the phase plans (`P4`-`P8`), `PUBLISH-PLAN.md`, `PHASE_RECORDS.md`, `LEFTOVERS-PLAN.md` | out of the tree, each soft-deleted on his word; every one reads back with `git show <commit>:<path>` (`HANDOFF.md` is NOT one of these: it stands tracked at the root, added at `9b7dd8e`) |
| a realm export | 0 files; `setup/dumps/kc-export/` is empty |
| a purge path | see section 5 |

## 10. WHAT THE OLD TEXT GOT WRONG, READ AGAIN AT THIS STOP

The previous version of this file carried pids and processes from 3 Nov 2026 and four dated re-take sections (its 9-12) patching the drift. What is now measured false, in one line each: native **MinIO** on 9000 -> **silo** holds 9000; native **Keycloak 26.0.7** -> the native half is **down** and the container image `keycloak:26.8.2` answers 8081; "no compose file in the repository" -> `deploy/compose.yaml` 726 lines with two Containerfiles and `deploy/README.md` 152 lines; "Testcontainers 0 hits in the build" -> 3 test classes under `backend/src/test`, 5 jars in `~/.m2`, a surefire exclusion at `backend/pom.xml:348` cleared by the `container-tests` profile at `:424`; "`setup/sql` 21 files, 3,662 lines, `createSchema.SQL` 685 of them" -> 28 files, 5,020 lines, `createSchema.SQL` 653; `ddl-auto` at `application.yaml:70` -> `:90`; "the only delete statement in `src/main` is `NoteAttachmentLinkRepository:60`" -> that statement is gone and the answer is 0; the ledger as an untracked file in `/tmp` -> tracked at `docs/RULING-LEDGER-2026-11-06.md`; `docs/README.md` 98 lines -> 62. Its citations aimed at `docs/DEPLOY-PLAN.md` and `docs/DB-SECURITY-PLAN.md` line numbers that the rewrites removed are collected at `docs/STATE.md` section 6. (`DB-SECURITY-PLAN.md` itself left the tree 22 Dec 2026 at `eef38fb`; it reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`.)

## 11. THE COUNTS RE-TAKEN 22 DEC 2026, AT THE OWNER'S ORDER -- 0 LINE OF SECTIONS 1-10 EDITED; THIS SECTION CARRIES THE LIVE VALUES BESIDE THEM

Section 3's "Records today: **158**, newest `logs/gate/20261122-203430`" stands as committed. Live at this stop: `ls logs/gate | wc -l` answers **293** and `ls logs/gate | sort | tail -1` answers `20261222-201000`. The newest record is a backend-only run and it is green (`BUILD SUCCESS` in both its `backend-test.log` and its `backend-verify.log`). Named, not hidden: the run before it, `logs/gate/20261222-200213`, was NOT GREEN -- its `backend-test.log` ends in the stale-shell failure `cd: /c/DEVJAVA/jdk-21.0.13.10002-hotspot: No such file or directory`: the gate exports `JAVA_HOME` only when the shell lacks one (**G11**), and that shell carried one -- stale, pointing at a JDK directory no longer on disk. The backend-only re-run `logs/gate/20261222-200249` was green, and `20261222-201000` green again.

Other counts in this file, re-taken by command at this stop: `scripts/gate.sh` **163** lines (section 3's heading says 157); `setup/sql` **29** `.SQL` files, **5,145** lines (section 5 says 28 / 5,020); the ledger **3,445** lines and the index `docs/README.md` **87** lines (section 7 says 3,415 and 62 -- and the index's count moves as every block appended to it lands, this re-take among them, so take it by `wc -l`, never inherit it, the rule this file's own head states). Re-taken and still exact: `scripts/shapes.sh` 151, `scripts/smoke.sh` 179, `docs/baseline/` 113 tracked files, `DELETE FROM` 0 hits in `backend/src/main/java`, `purge` 24 lines in `src/main`. Left as momentary readings, per this file's own rule ("pids are momentary ... re-take it, inherit nothing"): the pids of section 1 and the scratch reading of section 7 -- `ls /c/msys64/tmp/p8_r*` answers 10 files today, another session's family, not this file's to re-take.
