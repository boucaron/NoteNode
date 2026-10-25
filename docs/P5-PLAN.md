# P5 - Data & API correctness: the working plan

> **Rewritten 2026-10-25 on the user's ruling: no bloat - only the current set of things to do, now and in the future, plus
> the information a task needs to be done (the exact recipes, the numbers, the limits).** Everything describing a rung that
> is closed is gone from this file and lives in git at commit `53fc52d`. `P5-LOG.md` is the short record of closed rungs.
> Phase map: [`MASTER_PLAN.md`](MASTER_PLAN.md) sec 9 / sec 13. Gotchas: [`HANDOFF.md`](HANDOFF.md) sec 1 (**G1-G61**).

## 1. Where the branch stands (measured 2026-10-25 11:05 local)

| | |
|---|---|
| Branch / HEAD | `p5/data-api-correctness` at `53fc52d` - "P5.9 record: the rung is written down" |
| Tree | clean, 0 untracked, 0 stashes. 360 tracked files, 159 of them in `docs/baseline` |
| Commits | `v0.2.1..HEAD` 207 / `v0.3.0-frontend-split..HEAD` 88 / `v0.3.1-typescript7-strict..HEAD` 56 / P5 commits (`1f59048..HEAD`) 31 / `master..HEAD` 47 / `HEAD..master` **0** |
| Tags, remote | 12 tags, neither P4 tag moved (`v0.3.0-frontend-split` on `bb0e4c3`, `v0.3.1-typescript7-strict` on `81c5abb`). `git remote -v` answers **0 lines**: nothing pushed, nothing merged |
| Stack | postgres 7460 - minio 3916 - keycloak 17300 - **backend :8085 = pid 11184, java, started 25/10/2026 10:07:02** - vite :5173 = pid 22496, node, started 25/10/2026 09:37:25 - `:8080` = pid 22804 `python.exe`, **not NoteNode, never touch it** (G3) |
| **Change since the last record** | The record said backend was pid **3736** (started 24/10 14:17:31) and never restarted. **It is 11184 now.** Nobody in this repo's history restarted it, so the user (or the machine) did. **FIRST THING TO DO: prove whether 11184 carries the `P5.9` classes** (recipe in sec 5) - if it does, `P5.9`'s live checks and its pair read become possible and the restart ask is already answered |
| dist tip | Last measured `0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c`, 7 assets, 1 315 940 B. Re-read it with recipe **E.1** FROM `frontend/notenode-app` before claiming anything about it |

## 2. Do this now - rung `P5.9`, open, six code commits landed, not closed

`P5.9` = one `@RestControllerAdvice` (`web/ApiProblemAdvice.java`) answering RFC-9457 `ProblemDetail` for every API error.
Commits `6a76703` `db3a300` `0168593` `03d1fd6` `9fc4b12` `87618dd` (C1-C6) + the record `53fc52d`. Their detail is in
`P5-LOG.md` sec 2. Tests: backend 67 (`4 / 16 / 17 / 10 / 6 / 14`), frontend 30 files / 557 tests.

| Step | What to do | Whose decision |
|---|---|---|
| 1 | Ask whether 11184 is the restarted `P5.9` process; if not, ask for the word to restart (recipe **E.5**; **never `./mvnw clean`** - the process serves out of `backend/target/`, and a restart kills every `JSESSIONID`) | the user's word |
| 2 | Re-run the pair read (recipe **E.2**) once the process is known: the two probe lines this rung is ruled to move are `/check-auth` (401 / 52 B / `d2e8196e8cd1a875`) and `/attachments/download/00000000-0000-0000-0000-000000000000` (404 / 35 B / `cd7c75629e13e4ff`) - they read UNMOVED only because the old process was pre-`C1` | measurement, after step 1 |
| 3 | Ask for the word to re-send the two oversize probes: `1 153 433 601 B` (container file cap +1) and two parts of `590 000 000 B` (envelope). This is the only way to learn whether an advice is reached at all for a container refusal, and why one refusal has an empty body while the other returns Tomcat's 447 B HTML | the user's word |
| 4 | Ask whether the rung gets its own saved pair commit (`scripts/shapes.sh --save` + `scripts/smoke.sh --save`): the identical question in `P5.12` was answered `leave it` | the user's answer |
| 5 | Browser half - the user's alone (G46): what the SPA shows now that refusals arrive as `ProblemDetail` (the SPA reads **no** error body anywhere in its non-test source), and the 409 on `DELETE /notenodes/{id}` as the browser really sees it, owed since 2026-10-23 | the user's |
| 6 | Then, and only then, ask the user to close or not close the rung | the user's |

**Two wording choices this writing made inside the user's rulings, each replaceable by one word from the user:**
`detail` = `"Download failed: "` + the exception's own message (`87618dd`), and **500** as the status for a storage failure
(`exception/StorageFailureException.java`, `03d1fd6` / `9fc4b12` / `87618dd`).

## 3. Open questions and measured-but-unfixed things

| # | Thing | State |
|---|---|---|
| 1 | Why the `1100MB` container refusal answers with **no content type and 0 body** while the `1105MB` envelope answers with Tomcat's 447 B HTML page - the shape `P5.9` must fold | measured twice, explained zero times |
| 2 | A refused 1 GB upload costs ~2 GB of temp disk (the container spools the whole part at `file-size-threshold: 10MB`, then the app's own buffer grows in `C:/msys64/tmp`) | fix or accept: unanswered |
| 3 | `file.getSize()` DISAGREE question raised by `9d45982` | unanswered |
| 4 | The ~500 MB upload that succeeded "super slow" with only a forbidden cursor and an empty console - candidate, rung, or nothing? No duration measured | the user's ruling |
| 5 | Do the 4 pre-existing attachments still **download**? Only the list was ever read | unmeasured |
| 6 | Rename swallow on both ends: the service answers null, the client gets "not found or could not be updated" (`NoteService.renameNoteTitle`, `NoteNodeService`) | named, not fixed - not one of the three paths ruled for `P5.9` |
| 7 | `AttachmentManagerService.downloadAttachment` repeats the row lookup and throws `IllegalStateException("Attachment not found or has been deleted")`; since `C6` that path answers 500, pinned by a test | a shape the user may want changed |
| 8 | `MinioService.fileExists` - dead, zero callers | ruled untouched |
| 9 | `F1` both notes tables print the raw naive date as the hover title; `F2` four call sites not two; `F3` the two formatters disagree on a falsy input; `F8` `nodeService.ts:6` names the wrong controller | recorded, not fixed (sec 6) |
| 10 | `content`'s maximum (note content is still unvalidated); `P5.8` item 8's exact History date-cell text; the eleven standing asks (they were `logs/p5_f69_ask_followup.txt`) | unanswered |
| 11 | `F11` - the SPA posts `createDate` from the browser clock; ruled: the backend owns time, stored rows stay, no rung. Consequence: a note created 00:00-02:00 local is stored as the previous day. Pinned by tests, not fixed | ruled, unfixed |
| 12 | `D-31` / `F10` - the sidebar selection can never be cleared (`no-selection-unset` at `DesktopLayout.vue:24`, `MobileLayout.vue:24`), so "nothing selected is a ROOT" is unreachable, and a second root makes BOTH roots deletable. Ruled `D`: nothing is done, deferred to `P5.1` | ruled, unfixed |
| 13 | Why `ApiProblemAdvice`'s own handlers may not take `HttpHeaders` / `HttpStatusCode` while the inherited ones do (measured: `Could not resolve parameter [1]`) | measured, never explained |
| 14 | Three things that gate the whole phase: `P5.2`'s Keycloak realm role mapping (**D6**, can lock the user's own account out), `P5.3`'s never-asked purge schedule, the P6 Bearer dependency inside `P5.1` | unasked |
| 15 | `logs/` is gitignored and now **empty**, while the docs name hundreds of evidence files. Decide: keep a `logs/` discipline, or stop citing files that will not survive | new, needs a ruling |

## 4. What to do after `P5.9`, and what it needs

| # | Rung | In one line | Needs |
|---|---|---|---|
| ? | **`P5.13`** or **`P5.10`** | see the contradiction below - the user must pick | - |
| 5 | `P5.5` | search stops treating operators/punctuation as magic (`websearch_to_tsquery`) | code + test, then SQL (`setup/sql/` written first, applied second) |
| 6 | `P5.10` | `Pageable` on four endpoints + `q-table` wiring | response-shape change (D3 answered), restart (answered) |
| 7 | `P5.6` | `PUT` / `PATCH` / `POST` verbs, `move` with cycle detection, `/notes/sorted` dropped or paged | SPA and backend in the SAME rung + a restart to evidence it |
| 8 | `P5.7` | `@Version` + `ETag` / `If-Match` | adds a COLUMN |
| 9 | `P5.3` | delete becomes trash + restore on the existing `active` flag | new endpoints; the purge schedule must be asked |
| 10 | `P5.11` | a `note_attachment` join table | a new TABLE |
| 11 | `P5.4` | history restore endpoint + `NoteNodeHistory` + `changed_by` | a table + two columns + a restart |
| 12 | `P5.2` | `@PreAuthorize` on the destructive endpoints | **D6** Keycloak role mapping, ask before writing it |
| 13 | `P5.1` | ownership / tenancy: `owner_id` everywhere | largest blast radius, bound to P6's Bearer epic (D16), LAST |

> **Contradiction to resolve before starting anything:** this file's own 13-position table (kept in git `53fc52d`, sec C)
> puts `P5.9` at position 3 and **`P5.13` at position 4**, yet the last two records each wrote "the next position is
> `P5.10`". `P5.13` touches live SQL (`CREATE OR REPLACE TRIGGER`); `P5.10` changes response shapes and wants the restart.
> The order stands until the user re-rules it - **ask which one.**

**Rungs already closed (no detail kept here):** `P5.0` `P5.8` `P5.12` `P5.14` - one line each with their commits in
`P5-LOG.md` sec 1. Full text: git `53fc52d`.

## 5. The rulebook and the exact recipes (copy-paste, inherited not reinvented)


### 5a. The rulebook P5 runs on (inherited, not reinvented)

> The pid named below (`14844`) is the pid of 2026-10-23. The rule binds; the number does not. The live reading is sec 1.

* **NEVER** restart backend **14844 :8085** *without the user's word* - ask (ii) is answered YES (at a rung's END, told
  first, a `JSESSIONID` dies with it) and that word was given on 2026-10-23: **14844 -> 31612**, done in its own turn with
  no `clean` run (the "same process since P1" chain is broken and that churn is named, not smoothed). Never touch node
  `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`. Never delete or move anything in
  `setup/dumps/` (G7).
* **NEVER** `npm audit fix --force` without the user; **NEVER** install anything without asking (G30); **NEVER** approve
  an install script. Take a stack reading STRAIGHT before any install (the `P4.9-auditfix` gap, G53 family, is an open
  ask about whether it becomes G62 - **G1-G61 stands**).
* **Five gates with NO pipes** re-taken after EVERY commit from `frontend/notenode-app` (G39 / G40): `typecheck`,
  `lint`, `build`, `format:check`, `test`. `npm run typecheck | tail -5; echo "exit:$?"` reports **tail's** status -
  never do it.
* **The dist chain is read ONLY from `frontend/notenode-app`** (G42). `sha256sum -c` runs FROM the directory holding
  `dist/` with the `*` stripped, never `sed` the manifest (G51). A renamed chunk means changed bytes (G41). **A docs
  commit, a capture pair, a test file, a lint-config change and a tag reach no request path and no bundled file: they owe
  NO pair, NO chain link and NO A/B** (G44). A typecheck that is RED leaves `dist/` holding the previous step's
  artefacts, so no dist reading may be taken from a failed build (G53).
* **Commit messages are written FIRST in `logs/`**, ASCII 0, `head -1`'d before use, never amended after they are
  committed (G43 / G40). Docs commits stage **ONLY** their explicit docs paths and take no pair / no browser check / no
  chain line (G44).
* **NEVER** `./mvnw clean` while a rung is open on a RUNNING backend: **14844 :8085 runs out of `backend/target/`**, so a
  `clean` deletes the classes a live process is serving. `./mvnw -o test` / `test-compile` only (and the `P5.8` lesson:
  a stale `target/test-classes` left by a scratch probe can make a later run LOOK like a provider failure - name it and
  re-measure, do not clean). **NEVER** `./mvnw clean verify` without `NVD_API_KEY` (R1 / G8).
* **A fix never rides a refactor and a refactor never rides a fix** (D18). Every candidate id is bookkeeping by this
  writing and is renumbered on one word from the user.
* **Pair diffs are read with `git diff --no-index`** and the hunk count is named from THAT command (G55); DATA is named
  by **byte length + canonical hash**, never a timestamp (G56); harness output is comparable only `--save` vs `--save`
  and canonical hashes only within one harness (G34 / G26 / G21).
* **Browser evidence is the user's, never this writing's** (G46). An ask is written into a `logs/` FILE first; a
  per-number answer counts per item, one sentence counts as ONE batch. A no-browser render claim must say which rung it
  stands on: unit test composing the real data, then the browser (G45 / G46).
* **ASCII 0 in everything this writing adds**, and a MODIFIED line that carries non-ascii is **NAMED**, not retyped
  (the rule HANDOFF sec 0.1's Tags row follows, applied again at `47da459`).
* **Ask, never answer.**

---

### 5b. Gate recipes (copy-paste, exact)

```bash
# E.1 frontend gates, from frontend/notenode-app, exits measured WITHOUT pipes (G39)
npm run typecheck >../../logs/p5_X_tc.txt   2>&1; echo "typecheck exit=$?"
npm run lint      >../../logs/p5_X_lint.txt 2>&1; echo "lint exit=$?"
npm run build     >../../logs/p5_X_build.txt 2>&1; echo "build exit=$?"
npm run format:check >../../logs/p5_X_fmt.txt 2>&1; echo "format exit=$?"
npm test          >../../logs/p5_X_test.txt 2>&1; echo "test exit=$?"
find dist -type f | sort | xargs sha256sum | sha256sum          # FROM THIS DIRECTORY ONLY (G42)

# E.2 capture pair, from the repo root, both read-only, --save vs --save only (G34)
scripts/stack.sh status
SHAPE_LABEL=p5.0-bearer scripts/shapes.sh --token "$(cat /tmp/access_token)" --save
scripts/smoke.sh --save && mv docs/baseline/smoke-$(date +%Y%m%d).txt docs/baseline/smoke-$(date +%Y%m%d)-p5.0-anonymous.txt
git diff --no-index docs/baseline/smoke-20261023-p4.browser-anonymous.txt docs/baseline/smoke-<today>-p5.0-anonymous.txt

# E.3 fresh Bearer token (secret stays in the git-ignored application-dev.yaml, NEVER printed, expires_in 300)
SECRET=$(sed -n 's/^[[:space:]]*client-secret:[[:space:]]*//p' backend/src/main/resources/application-dev.yaml | head -1)
curl -s -X POST http://localhost:8081/realms/notenode/protocol/openid-connect/token \
  -d "grant_type=client_credentials" -u "notenode_backend:${SECRET}" | jq -r .access_token > /tmp/access_token
wc -c /tmp/access_token          # never cat the token into a log or a capture
unset SECRET

# E.4 backend build (JAVA_HOME is NOT set in MSYS shells, G11), compile/test only - NEVER a restart of 14844,
# and NEVER ./mvnw clean verify without NVD_API_KEY (R1 / G8)
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot"
cd backend && ./mvnw -q -DskipTests test-compile
```

**Pass condition for a pair** (`P4-PLAN.md` sec F.2, unchanged): diff exit **1** with exactly ONE hunk on line 1 (the
header; for `shapes.sh` the label is in that line too). Anything else is explained as **code or as data** (G27) before
continuing. The two protected fixtures (`/notes/parent/c0b38e2c...` 217 B / `219af245476f2fe0`,
`/notesHistory/dba2c8c7...` 963 B / `3333fe863490ae5d`) are re-proved byte-identical at every pair.

---


---

### 5c. Restart, and proving which classes the running process actually carries

```bash
# restart (only on the user's word, at the END of a rung, never a clean, a JSESSIONID dies with it)
scripts/stack.sh stop backend            # its own name guard checks the pid on 8085 is java.exe first
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot"
( cd backend && ./mvnw -o -DskipTests test-compile )     # "Nothing to compile" is the measurement that nothing needed it
scripts/stack.sh start backend           # then read the new pid and its CreationDate

# which pid owns the port, and when it started
netstat -ano -p tcp | grep 8085
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'ProcessId=<pid>' | Select ProcessId,Name,CreationDate"

# does that process carry the rung's classes? (never print the classpath, size it)
javap -p -cp backend/target/classes com.notenode.notenode.web.ApiProblemAdvice
ls -l --time-style=full-iso backend/target/classes/com/notenode/notenode/**/*.class | sort -k6 | tail -5
```

## 6. Recorded findings, not fixed (D18: recording is not fixing)

| # | Finding | Where |
|---|---|---|
| **F1** | Both notes tables print the RAW naive field as the hover title (`:title="props.row.createDate"` - microseconds, no offset). `P4.d18` removed that raw print in HISTORY only; the tables keep it, and `useHistory.test.ts` pins it at 1 per layout | `DesktopLayout.vue:60`, `MobileLayout.vue:57` |
| **F2** | D-28 is **FOUR** markup call sites, not two: each layout also prints `formatShortDate` inside its name-column `q-tooltip` | `DesktopLayout.vue:60` + `:72`, `MobileLayout.vue:57` + `:69` |
| **F3** | The two shipped formatters disagree on a falsy input: the util returns `''`, the dialog's own evaluates `new Date(null)` and prints `1970-01-01` (measured). The dialog's header comment says so and says unifying them is a behaviour change | `dateUtils.ts:2-4`, `HistoryDialog.vue:134-139` |
| **F8** | RECORDED, NOT FIXED (rung `P5.8` opened it, no rung was asked to close it). `frontend/notenode-app/src/api/endpoints/nodeService.ts:6` documents `/notenodes/active` as `NoteController#getAllActiveNodes`. Measured: the path belongs to **`NoteNodeController#getActiveNoteNodes`** (`NoteNodeController.java:59-61`), which delegates to `noteNodeService.getAllActiveNodesSortedByCreateDate()` - the comment names the WRONG CONTROLLER and a method that exists only on the service, spelled differently (the G36 / G50 family: a comment that lies about code) | `nodeService.ts:6`, `backend/.../NoteNodeController.java:59-61` |

---

## 7. The four opening decisions (each reversible with one word)


| # | Call taken | What it means | How to re-rule it |
|---|---|---|---|
| **P5-D1** | **Scope = the whole MASTER_PLAN sec 9**, executed in the order sec 9 itself orders it ("ordered by blast radius"), with the two hand-off defects as rung `P5.0` FIRST because they are the only two items P5 is *owed* by name | P5.1 - P5.13 are all in this plan | one word narrows P5 to `P5.0` alone |
| **P5-D2** | **A branch, named `p5/data-api-correctness`**, cut from `master`'s tip and stayed on (G25: no branch-hopping before a merge) | `master` stays where it is until the phase closes | one word moves P5 onto `master`, or renames the branch |
| **P5-D3** | **Order inside `P5.0`: D-28 first, then D-29**, one rung, **TWO commits** (D18: a fix and a cleanup never ride each other), ONE capture pair for the rung | the day fix lands before the dead-code cleanup | one word swaps them |
| **P5-D4** | **"Correct" for D-28 = read the local calendar day out of the value, and keep every other shipped behaviour exactly as it is** - no UTC round trip; the falsy guard (`null` / `undefined` / `''` -> `''`) stays; an unparseable value KEEPS throwing `RangeError` (measured: today it throws, and a fix that also changes that is two changes in one commit) | the naive-strings defect is fixed; the two cases `dateUtils.test.ts` today pins as UTC output (`2026-10-17T23:30:00Z` and a `Date` built from 23:30Z) are RE-POINTED, on purpose, and named in the commit message | one word re-rules it to (b) "naive strings only, offset-bearing inputs unchanged" or (c) "fix the API at the source" |


---

## 8. What "P5 done" means

1. Each rung closes one at a time: its own gate family re-taken with **no pipes** on each committed tree, gate 6
   (`./mvnw -o test`, no `clean`), its own capture pair read with `git diff --no-index` against the previous rung's pair,
   its own record row, and its own browser ask where a browser is the only witness. A pair passes when it exits **1 with
   exactly one hunk on line 1** (the header); anything else is explained as code or as data (G27) before continuing.
2. **Closing a rung or a candidate is the user's call, never this writing's** (the `D-14` / `D-28` / `D-29` / `D-30` precedent).
3. `MASTER_PLAN` sec 9 is not sign-off-able while `P5.2`'s Keycloak role mapping (**D6**), `P5.3`'s purge question and the
   P6 Bearer dependency inside `P5.1` are unanswered.
4. A tag at the phase close is **asked**, never created ahead of a merge. Neither existing tag moves. There is no remote
   yet (R5 is an unanswered ask), so nothing can be pushed.
