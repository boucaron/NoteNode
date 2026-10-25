# P5 - Data & API correctness: the working plan

> **Trimmed 2026-10-25 (second pass) on the user's ruling: "remove anything that is done - no bloat".** Nothing finished
> is described here: no closed rung, no commit-by-commit table, no pair reading, no gate snapshot, no scoreboard of pids,
> hashes and test counts taken yesterday. `docs/P5-LOG.md` is **deleted** - it was the record of done work, and what was
> still alive in it (the rulings that bind, what closed rungs left open on purpose, the process facts a new session must
> not re-derive) moved here. Last version of both files: `git show 0e8c0d8:docs/P5-LOG.md` and
> `git show 0e8c0d8:docs/P5-PLAN.md`. Ledger: `PHASE_RECORDS.md` sec 2.17.
>
> **This is the only P5 doc, and it holds only what is still to do.** Rung definitions and acceptance criteria are NOT
> repeated here - they are [`MASTER_PLAN.md`](MASTER_PLAN.md) sec 9. Gotchas: [`HANDOFF.md`](HANDOFF.md) sec 1 (**G1-G61**).

## 1. What is open in P5

| | |
|---|---|
| Rung open now | **`P5.9`** (error contract): code landed, tests green, rung NOT closed - it owes six things, sec 2 |
| Next position, unanswered | `P5.13` or `P5.10` - the records contradict each other. Ask before starting, sec 5 |
| Rungs not started | `P5.1` `P5.2` `P5.3` `P5.4` `P5.5` `P5.6` `P5.7` `P5.10` `P5.11` `P5.13` (the adopted order is in sec 5) |
| Open questions / measured-but-unfixed | 17 rows, sec 3 |
| Findings recorded, not fixed | `F1` `F2` `F3` `F8`, sec 6 |
| Closed - described nowhere in the live docs | rungs `P5.0` `P5.8` `P5.12` `P5.14`, candidates `D-28` `D-29` `D-30` |

## 2. Do this now: rung `P5.9`, the one open rung

`P5.9` = one `@RestControllerAdvice` answering RFC-9457 `ProblemDetail` for every API error, old sentences kept verbatim
in `detail`. Ruling: **D3 = B**. Landed code: `backend/src/main/java/com/notenode/backend/web/ApiProblemAdvice.java`
(**no selectors on the annotation** - measured, not taste: a selector-bearing advice short-circuits when the handler type
is null, which is the case for a container refusal, so selectors make it dead there),
`.../exception/StorageFailureException.java`, and the refusals of `AuthController` `NoteController` `NoteNodeController`
`NoteAttachmentController` now thrown instead of returned. Two wordings are this writing's own choice, not rulings, each
reversible by one word: `detail` = `"Download failed: "` + the exception's message, and **500** for a storage failure.

| # | What `P5.9` still owes | Whose |
|---|---|---|
| 1 | Prove whether the process serving `:8085` carries the `P5.9` classes (**E.5**). If not, ask for the word to restart (**E.6**): rung's END only, user told first, **never `./mvnw clean`**, and a `JSESSIONID` dies with it | the user's word |
| 2 | Re-take the pair read (**E.2**) once the process is known. The two lines this rung is ruled to move are `/check-auth` and `/attachments/download/00000000-0000-0000-0000-000000000000`; they last read UNMOVED because the process that answered pre-dated the code | measurement after 1 |
| 3 | Ask to re-send the two oversize probes: `1 153 433 601 B` (container file cap +1) and two parts of `590 000 000 B` (envelope) - the only way to learn whether an advice is reached at all for a container refusal. Today that half is bytecode plus a log reading | the user's word |
| 4 | Ask whether the rung gets its own saved pair commit (`--save` on both harnesses). The same question in `P5.12` was answered `leave it` | the user's answer |
| 5 | Browser half, the user's alone (G46): what the SPA shows now that refusals arrive as `ProblemDetail` - the SPA reads **no** error body anywhere in its non-test source - and the 409 on `DELETE /notenodes/{id}` as the browser really sees it | the user's |
| 6 | Then, and only then, ask the user to close the rung or not | the user's |

## 3. Open questions and measured-but-unfixed things

| # | Thing | State |
|---|---|---|
| 1 | Why the `1100MB` container refusal answers with **no content type and an empty body** while the `1105MB` envelope answers with Tomcat's 447 B HTML - the shape `P5.9` must fold | measured twice, explained zero times |
| 2 | A refused 1 GB upload costs ~2 GB of temp disk (container spools the part at `file-size-threshold: 10MB`, then the app's own buffer grows in `C:/msys64/tmp`) | fix or accept: unanswered |
| 3 | Should the container's claim `file.getSize()` ever cause a refusal of its own? (the DISAGREE question a `P5.12` test raised) | unanswered |
| 4 | The ~500 MB upload that succeeded "super slow" with only a forbidden cursor and an empty console: candidate, rung or nothing? No duration was measured | the user's ruling |
| 5 | Do the 4 pre-existing attachments still **download**? Only the list was ever read | unmeasured |
| 6 | Rename swallow on both ends: the service answers null, the client gets "not found or could not be updated" (`NoteService.renameNoteTitle`, `NoteNodeService`) | named, not fixed - not a path `P5.9` was ruled to touch |
| 7 | `AttachmentManagerService.downloadAttachment` repeats the row lookup and throws `IllegalStateException("Attachment not found or has been deleted")`; since the advice landed that path answers 500, pinned by a test | a shape the user may want changed |
| 8 | `MinioService.fileExists` - dead, zero callers | ruled untouched |
| 9 | `content`'s maximum (note content is still unvalidated); `P5.8` item 8's exact History date-cell text; the eleven standing asks | unanswered |
| 10 | `F11` - the SPA posts `createDate` from the browser clock into a naive `LocalDateTime`. Ruled: the backend owns time, stored rows stay, no rung. Consequence: a note created 00:00-02:00 local is stored as the previous day | ruled, unfixed |
| 11 | `D-31` / `F10` - the sidebar selection can never be cleared (`no-selection-unset`, `DesktopLayout.vue:24`, `MobileLayout.vue:24`), so "nothing selected is a ROOT" is unreachable, and a second root makes BOTH roots deletable. Ruled `D`: nothing is done, deferred to `P5.1` | ruled, unfixed |
| 12 | Why `ApiProblemAdvice`'s own handlers may not take `HttpHeaders` / `HttpStatusCode` while the inherited ones do (measured: `Could not resolve parameter [1]`) | measured, never explained |
| 13 | Three things gate the whole phase: `P5.2`'s Keycloak realm role mapping (**D6**, can lock the user's own account out), `P5.3`'s never-asked purge schedule, the P6 Bearer dependency inside `P5.1` | unasked |
| 14 | `logs/` is gitignored and now **empty** while older docs name hundreds of evidence files. Keep a `logs/` discipline, or stop citing files that will not survive. Scratch files also live in `C:/msys64/tmp` under `p5_*` | needs a ruling |
| 15 | `P5.0` closed **without** a positive browser witness of the day shift: its ask asked for a write and the measurement says the write never happened, so the fix stands on its unit test plus a browser no-regression | kept open on purpose |
| 16 | `P5.12`'s saved pair reflects the pre-rung process and sits behind the live attachment data | kept open on purpose |
| 17 | `G44` names TWO different rules in this docs set: `HANDOFF.md` sec 1 (the authority, `docs/README.md`) uses it for "`/api` is the Vite proxy's prefix", while `P4-LOG.md` sec 5 uses it for "a docs commit, a capture pair, a test file or a tag reaches no request path and owes no chain link" - and it is the second meaning every P5 record cites. Named, not renumbered: renumbering a gotcha is the user's call | defect, named |

## 4. Rulings that still bind (they outlive the rung that produced them)

| Ruling | Words | Binds |
|---|---|---|
| `P5-D1` | scope = the whole `MASTER_PLAN` sec 9, run in sec 9's own order ("ordered by blast radius") | `P5.1` - `P5.13` |
| `P5-D2` | stay on the branch `p5/data-api-correctness`, cut from `master` (G25: no branch-hopping before a merge) | every commit until the phase closes |
| **D3** | `B` - one RFC-9457 `ProblemDetail` for every error | `P5.9` `P5.3` `P5.10` `P5.1` |
| live SQL against postgres | **YES**, with the limit: SQL is written into a `setup/sql/` file **before** it is applied; `ddl-auto: validate` stands; Flyway is a `P6.1` decision | `P5.4` `P5.5` `P5.7` `P5.11` `P5.13` |
| backend restart | **YES**, at a rung's END, the user told first, never `./mvnw clean` | every rung that ships backend code |
| upload numbers and their ORDER | app cap `1000MB` = 1 048 576 000 B (the SPA's own `UPLOAD_MAX_BYTES`), container `1100MB` file / `1105MB` request, MB read as 1 048 576 B, and **Boot's numbers may never equal the app's cap** or the app's 413 is dead code | anything touching uploads, `P5.11` |
| MIME | mirror the SPA's `accept` list, enforce the **declared** type, content sniffing deferred and named as not-done | `P5.11` |
| `F11` | "the date of creation or update should be set in the backend" + `A` (stored rows stay) + `D` (pinned, no rung) | `P5.1` `P5.6` |
| the root invariant | a tree always has at least one active root; the LAST active root cannot be deleted (409); a note is never written with a NULL parent - it is filed on the oldest active root | `P5.1` `P5.3` `P5.6` |
| `D-31` / `F10` | `D` - nothing is done, deferred to `P5.1` | `P5.1` |
| **D18** | a fix never rides a refactor and a refactor never rides a fix; recording is not fixing; candidate ids are this writing's bookkeeping and are renumbered on one word from the user | every rung |
| commit messages | "Make short description in commits, and generate plain english easy to read/understand" (2026-10-25); old messages are history and are **not amended** (G43) | every future commit |
| protected things | node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a`, note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`, `setup/dumps/`, `:8080` and its pid | read at most, never written or touched |
| **Ask, never answer** | closing a rung or a candidate is the user's call, never this writing's | everything |

## 5. After `P5.9`

Definitions and acceptance criteria of every rung are `MASTER_PLAN` sec 9 - not repeated here.

**The execution order the user adopted** (2026-10-23: "I like your order, put it in the associated plan, we will follow it
after"; full table `git show 53fc52d:docs/P5-PLAN.md` sec C): `P5.0` -> `P5.8` -> `P5.12` -> `P5.9` -> `P5.13` -> `P5.5`
-> `P5.10` -> `P5.6` -> `P5.7` -> `P5.3` -> `P5.11` -> `P5.4` -> `P5.2` -> `P5.1`, with `P5.14` (candidate `D-30`) taken
out of the table on the user's own order. Closed: `P5.0` `P5.8` `P5.12` `P5.14`. Open: `P5.9`.

* **Ask which comes next: `P5.13` (the order above puts it next) or `P5.10` (what the last two records wrote)?**
  `P5.13` touches live SQL (`CREATE OR REPLACE TRIGGER`); `P5.10` changes response shapes and wants the restart. The order
  stands until the user re-rules it.
* **Before `P5.2`, ask D6** (Keycloak realm role mapping - it can lock the user's own account out). **Before `P5.3`, ask
  the purge schedule.** `P5.1` is bound to P6's Bearer epic (D16) and goes LAST. `P5.4` `P5.5` `P5.7` `P5.11` `P5.13`
  each write SQL into `setup/sql/` before applying it (sec 4). `P5.6` needs SPA and backend in the SAME rung.

## 6. Findings recorded, not fixed (D18: recording is not fixing)

| # | Finding | Where |
|---|---|---|
| **F1** | Both notes tables print the RAW naive field as the hover title (`:title="props.row.createDate"` - microseconds, no offset). `P4.d18` removed that raw print in HISTORY only; the tables keep it, and `useHistory.test.ts` pins it at 1 per layout | `DesktopLayout.vue:60`, `MobileLayout.vue:57` |
| **F2** | D-28 is **FOUR** markup call sites, not two: each layout also prints `formatShortDate` inside its name-column `q-tooltip` | `DesktopLayout.vue:60` + `:72`, `MobileLayout.vue:57` + `:69` |
| **F3** | The two shipped formatters disagree on a falsy input: the util returns `''`, the dialog's own evaluates `new Date(null)` and prints `1970-01-01` (measured). The dialog's header comment says so and says unifying them is a behaviour change | `dateUtils.ts:2-4`, `HistoryDialog.vue:134-139` |
| **F8** | `frontend/notenode-app/src/api/endpoints/nodeService.ts:6` documents `/notenodes/active` as `NoteController#getAllActiveNodes`. Measured: the path belongs to **`NoteNodeController#getActiveNoteNodes`** (`NoteNodeController.java:59-61`), which delegates to `noteNodeService.getAllActiveNodesSortedByCreateDate()` - the comment names the WRONG CONTROLLER and a method that exists only on the service, spelled differently (G36 / G50: a comment that lies about code) | `nodeService.ts:6`, `backend/.../NoteNodeController.java:59-61` |

## 7. Live state: re-read it, never copy it forward (G40)

No pid, hash, count or size is written into this file: a sentence naming the size or the head of the thing it lives in
moves the number it quotes. Read these at the START of a rung, and re-read them before claiming anything about them.

| What | Recipe |
|---|---|
| Branch, tree, rev-list counts, tags, remote | **E.0** |
| Which pid owns which port and when it started (`:8080` is a FOREIGN `python.exe`, never touch it - G3) | **E.5** |
| Whether that process carries the classes you just wrote | **E.5** |
| Frontend gates + dist tip | **E.1** (exits without pipes G39; dist tip only from `frontend/notenode-app`, G42 / G51) |
| Backend suite | **E.4** (`./mvnw -o test`, never `clean` while a backend runs) |
| Capture pair, and the fixtures it re-proves byte-identical every time: `/notes/parent/c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` **611 B / `24c27c4a4a2e5aec`**, `/notesHistory/dba2c8c7-367e-4f2e-89e0-5cadc7988825` **963 B / `3333fe863490ae5d`** (3 rows), `/notenodes/active` **970 B / `9f4bc70fca0b73d0`** - read, never written | **E.2** |
| Dist chain tip | last written into `P5-LOG.md` (git `0e8c0d8`); re-read with **E.1** before claiming a link. A docs commit, a capture pair, a test file, a lint-config change and a tag reach no request path and no bundled file: they owe NO pair, NO chain link and NO A/B (`P4-LOG.md` sec 5's rule, cited there as G44 - see sec 3 row 17) |

## 8. The rulebook P5 runs on

Short on purpose: the long form of every one of these is a gotcha in `HANDOFF.md` sec 1 (G1-G61), which is the authority
for them (`docs/README.md`).

| Rule | Words |
|---|---|
| Backend restart | only on the user's word, at a rung's END, told first; a `JSESSIONID` dies with it |
| **NEVER `./mvnw clean` while a backend is running** | it serves out of `backend/target/`, so a `clean` deletes the classes a live process serves. `./mvnw -o test` / `test-compile` only. A stale `target/test-classes` left by a scratch probe can LOOK like a provider failure - name it and re-measure, do not clean. `clean verify` needs `NVD_API_KEY` (R1 / G8) |
| Installs | never without asking (G30), never `npm audit fix --force`, never approving an install script; take a stack reading STRAIGHT before any install (the `P4.9-auditfix` gap, G53 family, whether it becomes G62 is an open ask - **G1-G61 stands**) |
| Gates | five, with **NO pipes** (G39), from `frontend/notenode-app`, after EVERY commit (G40). A RED typecheck leaves `dist/` holding the previous build's artefacts: no dist reading from a failed build (G53) |
| Dist chain | read ONLY from `frontend/notenode-app` (G42); `sha256sum -c` FROM the directory holding `dist/`, `*` stripped, never `sed` the manifest (G51); a renamed chunk means changed bytes (G41) |
| Commit message | written FIRST in a scratch file, ASCII 0, `head -1`'d before use, never amended after landing (G43). A docs commit, a capture pair, a test file and a tag reach no request path and no bundled file: they owe no pair, no browser check, no chain line (`P4-LOG.md` sec 5, sec 3 row 17) |
| Pair reading | `git diff --no-index`, hunk count named from THAT command (G55); DATA named by byte length + canonical hash, never a timestamp (G56); comparable only `--save` vs `--save`, hashes only within one harness (G34 / G26 / G21) |
| Browser | the user's evidence only (G46); a no-browser render claim says which rung it stands on (G45) |
| Encoding | ASCII 0 in everything this writing adds; a MODIFIED line carrying non-ascii is NAMED, not retyped |
| D18 | a fix never rides a refactor and a refactor never rides a fix; recording is not fixing |

**Already measured on this box, so a new session does not re-derive them:** `jq -c '.[]'` and `jq -r '.[].id'` **SEGFAULT**
(jq-1.8.2, `/c/msys64/usr/bin/jq`, exit 139, also on valid JSON); working recipes `jq -Sc .`,
`jq -r '.[] | tostring | length'`, `jq -r '.[] | [.id, ...] | @tsv`; row bytes come from `tostring | length`, not `wc -c`,
which carries the trailing newline. `spring-boot:run` writes its classpath as ONE line with doubled backslashes and
`grep -c` counts LINES. `spring-boot-starter-validation` is a POM aggregator, never a jar. `/api` is the **Vite proxy's**
prefix, not the backend's context path (`scripts/shapes.sh` uses `BASE_URL=http://localhost:8085`).
`StandaloneMockMvcBuilder` does not pick up an advice by itself (`setControllerAdvice` is required) and has no
multipart-resolver hook, so **the container guard at 1100 / 1105 MB cannot be pinned by a mocked test** - only the live
stack can.

## 9. The exact recipes (copy-paste)

```bash
# E.0 state, from the repo root - never copied forward into a doc (G40)
git status --porcelain; git rev-parse --short HEAD; git ls-files | wc -l
git rev-list --count v0.2.1..HEAD; git rev-list --count v0.3.0-frontend-split..HEAD
git rev-list --count v0.3.1-typescript7-strict..HEAD; git rev-list --count 1f59048..HEAD
git rev-list --count master..HEAD; git rev-list --count HEAD..master; git tag -l; git remote -v

# E.1 frontend gates, from frontend/notenode-app, exits measured WITHOUT pipes (G39)
npm run typecheck >../../logs/p5_X_tc.txt   2>&1; echo "typecheck exit=$?"
npm run lint      >../../logs/p5_X_lint.txt 2>&1; echo "lint exit=$?"
npm run build     >../../logs/p5_X_build.txt 2>&1; echo "build exit=$?"
npm run format:check >../../logs/p5_X_fmt.txt 2>&1; echo "format exit=$?"
npm test          >../../logs/p5_X_test.txt 2>&1; echo "test exit=$?"
find dist -type f | sort | xargs sha256sum | sha256sum          # FROM THIS DIRECTORY ONLY (G42)

# E.2 capture pair, from the repo root, both read-only, --save vs --save only (G34)
scripts/stack.sh status
SHAPE_LABEL=p5.9 scripts/shapes.sh --token "$(cat /tmp/access_token)" --save
scripts/smoke.sh --save && mv docs/baseline/smoke-$(date +%Y%m%d).txt docs/baseline/smoke-$(date +%Y%m%d)-p5.9-anonymous.txt
git diff --no-index docs/baseline/auth-shapes-20261024-p5.12.txt docs/baseline/auth-shapes-<today>-p5.9.txt
# pass condition (P4-PLAN sec F.2, unchanged): exit 1 with exactly ONE hunk on line 1, the header.
# Anything else is explained as CODE or as DATA (G27) before continuing.

# E.3 fresh Bearer token (secret stays in the git-ignored application-dev.yaml, NEVER printed, expires_in 300)
SECRET=$(sed -n 's/^[[:space:]]*client-secret:[[:space:]]*//p' backend/src/main/resources/application-dev.yaml | head -1)
curl -s -X POST http://localhost:8081/realms/notenode/protocol/openid-connect/token \
  -d "grant_type=client_credentials" -u "notenode_backend:${SECRET}" | jq -r .access_token > /tmp/access_token
wc -c /tmp/access_token          # never cat the token into a log or a capture
unset SECRET

# E.4 backend build (JAVA_HOME is NOT set in MSYS shells, G11), compile/test only
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot"
cd backend && ./mvnw -q -DskipTests test-compile && ./mvnw -o test

# E.5 which pid owns the port, when it started, and whether it carries YOUR classes (never print the classpath, size it)
netstat -ano -p tcp | grep 8085
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'ProcessId=<pid>' | Select ProcessId,Name,CreationDate"
javap -p -cp backend/target/classes com.notenode.backend.web.ApiProblemAdvice
ls -l --time-style=full-iso backend/target/classes/com/notenode/backend/**/*.class | sort -k6 | tail -5

# E.6 restart - ONLY on the user's word, at the END of a rung, never a clean, a JSESSIONID dies with it
scripts/stack.sh stop backend            # its own name guard checks the pid on 8085 is java.exe first
export JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.14.7-hotspot"
( cd backend && ./mvnw -o -DskipTests test-compile )   # "Nothing to compile" is the measurement that nothing needed it
scripts/stack.sh start backend           # then read the new pid and its CreationDate with E.5
```

## 10. What "P5 done" means

1. Each rung closes one at a time: its own gate family re-taken with **no pipes** on each committed tree, gate 6
   (`./mvnw -o test`, no `clean`), its own capture pair read with `git diff --no-index` against the previous rung's pair,
   and its own browser ask where a browser is the only witness.
2. **Closing a rung or a candidate is the user's call** (`D-14` / `D-28` / `D-29` / `D-30` precedent).
3. `MASTER_PLAN` sec 9 is not sign-off-able while `P5.2`'s role mapping (**D6**), `P5.3`'s purge question and the P6
   Bearer dependency inside `P5.1` are unanswered.
4. A tag at the phase close is **asked**, never created ahead of a merge. Neither existing tag moves. There is no remote
   yet (R5, an unanswered ask), so nothing can be pushed.
5. A closed rung leaves its open residues in sec 3 and nothing else: no narrative, no pair reading, no measurement
   snapshot in the live docs. Git is the record (the user's ruling of 2026-10-25).
