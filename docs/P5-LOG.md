# P5 - Data & API correctness: the record

> **Trimmed 2026-10-25 on the user's ruling: "once something is done, tested ok, we don't want any bloat - only the current
> set of things to do now and in the future", plus what a task needs to be done.** So: closed rungs are one line each, an
> open rung is told in full, and every narrative about a finished rung - its pair readings, its restart, its browser batch,
> its live-facts snapshot, its answer batches, its measurement slips - is **deleted**, not struck through, not marked. That
> overrides the phase's old keep-and-mark habit (G36 / G50 / G40) for finished work; the ruling is the user's.
> **Nothing is lost:** the whole previous file (1397 lines, 243 KB) stands unchanged in git at commit `53fc52d`.
> Work sheet, recipes, limits, remaining rungs: [`P5-PLAN.md`](P5-PLAN.md). Phase map: [`MASTER_PLAN.md`](MASTER_PLAN.md)
> sec 9 / sec 13. Gotchas: [`HANDOFF.md`](HANDOFF.md) sec 1 (**G1-G61**). P4's record: [`P4-LOG.md`](P4-LOG.md).

## 1. Closed rungs - one line each

| Rung | Closed by | Commits / artefacts |
|---|---|---|
| **`P5.0`** - the two hand-offs: `D-28` `src/utils/dateUtils.ts` day handling, `D-29` the History dialog's own formatter | code + pair + gates + chain link + the user's browser batch `A)`; candidates `D-28` / `D-29` closed by the user's `1. Yes` | `70cdc59` `f0ce3cb` `71d7d06`; pair `71d7d06`; chain links `11521fbb -> 998fecc4`; the gap it left is named in sec 6 |
| **`P5.8`** - note-title validation, the first 400, the SPA 255-character cap, `parent` kept nullable | code, pair taken twice, record, browser batch `"A. Browser pass ok"`, restart `14844 -> 31612` | `11b8532` `53c9ef2` `35aa73e` `4f47cba` `737c16e`; pairs `5fb1905` + `86dab44`; backend's first tests (32); chain link `998fecc4 -> f5241a11` (+64 B, A/B both ways) |
| **`P5.14`** - the protected root (candidate `D-30`, ordered by the user, outside sec 9's table) | five code commits, one applied migration, three pairs, restart `31612 -> 30112`, browser batch `"All the browser tests are ok"`, record; `D-30` closed by the user's own words "So D30 is closed" | `606e77e` `e0d2d06` `ac385ea` `a1ba6f7` `9fc08e2`; `setup/sql/p5_14_fileOrphanNotesUnderTheRoot.SQL` (written first, applied second, `UPDATE 1`); pairs `0746643` `205a41d` `ecc77b4`; `src/features/tree/rootRules.ts`; two chain links, and the tip since then is `0657c6d9...` |
| **`P5.12`** - upload hardening | the user's answer `3` ("row it CLOSED on the record, commit it, then stop"), 2026-10-24 21:14 | `0d42dd4` (upload read ONCE into a temp file, hashed on the way, stored from it), `a7f3668` (app cap `1000MB`, container `1100MB` / `1105MB`, 413 decided mid-stream, 415 on the declared type), `9d45982` (13 mocked tests, backend suite 42 -> 55), pair `0c3acae`, restart `30112 -> 3736`, live checks L1-L3, browser half answered as a batch the user corrected themselves |

**`P5.1` `P5.2` `P5.3` `P5.4` `P5.5` `P5.6` `P5.7` `P5.10` `P5.11` `P5.13` are UNSTARTED** - order and needs in `P5-PLAN.md` sec 4.

## 2. The open rung - `P5.9`, one error shape for every API error

`@RestControllerAdvice` = `backend/src/main/java/.../web/ApiProblemAdvice.java`, **no selectors on the annotation** (a
measurement: a selector-bearing advice short-circuits on a null handler type and was proved dead for the container case in
`P5.12`). One RFC-9457 `ProblemDetail` for every error, the old sentences kept verbatim in `detail`. Ruling behind it:
**D3 = B**. Status: six code commits landed, record written, **not closed** - no pair commit, no browser half, no
confirmed restart of the process that serves.

| Commit | What changed | Test count after | What it proves / what it does not |
|---|---|---|---|
| `6a76703` `C1` | advice born (116 lines); the validation 400 finally carries the field reasons in `detail` + an `errors` array (before: 11 of 16 harness probes answered 400 with no content type and 0 bytes); `setControllerAdvice` added to three harness files; 10 pins re-pointed, 2 tests added | 55 -> **57** | Not live until the process runs these classes. `title` / `status` / `instance` left as the framework produces them - no ruling named them |
| `db3a300` `C2` | the hand-written 401 / 404 / 400 / 409 / 500 bodies of `AuthController` `NoteAttachmentController` `NoteController` `NoteNodeController` are THROWN (`ResponseStatusException`) and answered by the one advice; `AuthControllerTest` born (182 lines); `UnauthorizedException` (zero call sites since `P1`) got a call site AND a mapping | -> **62** | Measured: without a mapping a throw of it escapes as `ServletException` with no body. The handler signature is a measurement too - carrying `HttpHeaders` / `HttpStatusCode` answered `Could not resolve parameter [1]`; why the inherited handlers may carry them and this one may not is **unexplained** |
| `0168593` `C3` | the two upload refusals say the user's own sentences: S1 `"The file is larger than this app allows."` and T1 `"The file type it declared is not accepted."`, `title` kept as `"Upload refused"`, no `type` property | 62 (no new test; pins renamed `SIZE_BODY` -> `SIZE_PROBLEM`, `TYPE_BODY` -> `TYPE_PROBLEM`) | Mechanism, status codes and the numbers 1000 / 1100 / 1105 MB from `P5.12` untouched |
| `03d1fd6` `C4` | the note-delete swallow: `false` now means ONLY "row absent", a storage failure throws `StorageFailureException` (born, 33 lines) -> **500**; the controller throws its 404 instead of writing a String body | -> **63** | RED first (2 failures + 1 error) proved the defect. The 500 status is this writing's choice inside ruling D3 - one word from the user moves it. Neighbouring `renameNoteTitle` swallow named, not fixed |
| `9fc4b12` `C5` | same on the node/folder side; `DELETE /notenodes/{id}`'s four answers (200 / 400 / 404 / 409) now share one shape | -> **65** | A red take that did not behave as expected: the new 500 test was green before any main code of this commit existed, because a selector-free advice reaches every controller - only the 404 half was actually red |
| `87618dd` `C6` | the download blanket `catch (Exception e)` that answered 404 `"File not found or has been deleted."` for everything: an absent row now throws 404 with that sentence verbatim (measured 404 / `application/problem+json` / **181 B**), a storage failure answers 500 (**215 B**); `detail` = `"Download failed: "` + the exception's own message | -> **67** (`NoteAttachmentControllerTest` 14 -> 16) | Tests written first and measured RED: the old code answered an absence and a storage failure byte for byte the same, 404 / `text/plain;charset=ISO-8859-1` / 35 B. `"Download failed: "` is **this writing's wording**, not a ruling |
| `53fc52d` | the record | docs only | - |

**Pair read of 2026-10-25** (read-only, no `--save`, no new baseline file, `docs/baseline` still 159 tracked files): read
against the rung's committed pair `docs/baseline/auth-shapes-20261024-p5.12.txt` - shapes half `git diff --no-index` exit 1
with THREE hunks, probe lines alone TWO; **`/check-auth` (401 / 52 B / `d2e8196e8cd1a875`) and `/attachments/download/00000000-0000-0000-0000-000000000000` (404 / 35 B / `cd7c75629e13e4ff`) - the two lines this rung is ruled to move - read UNMOVED**
because the process at the time (3736) pre-dated `C1`, so **no move was claimed**. Two lines did move and both are already
recorded data, not this rung: `/attachments/list` 916 -> **1 652 B / `dfb908da0492237d`** (the user's own walk, three new
attachments) and `/notes/sorted` 2 358 -> **2 611 B / `6b04dbdd00044155`** (10 rows both sides, one row replaced). Anonymous
half: 11 status lines, exit 0, zero hunks, eleven `401`. **Re-run this read now that :8085 answers from pid 11184.**

**Protected fixtures to re-prove at every pair** (read, never written): `/notesHistory/dba2c8c7-367e-4f2e-89e0-5cadc7988825`
**963 B / `3333fe863490ae5d`** (3 rows), `/notenodes/active` **970 B / `9f4bc70fca0b73d0`**, `/notes/parent/c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` **611 B / `24c27c4a4a2e5aec`**.

## 3. Live facts (measured 2026-10-25 11:05)

| | |
|---|---|
| HEAD | `53fc52d` on `p5/data-api-correctness`, tree clean, 360 tracked files, 159 in `docs/baseline` |
| Counts | 207 / 88 / 56 rev-lists on the three version tags, 31 P5 commits, `master..HEAD` 47, `HEAD..master` 0, 12 tags unmoved, **0 remotes** |
| Gates (last measured, on `87618dd`) | five frontend gates 0 / 0 / 0 / 0 / 0 = **30 test files / 557 tests**, lint output 39 B (npm header only); gate 6 `./mvnw -o test` exit 0 = **67 tests** |
| dist tip | `0657c6d99c5355db88908f2a9f987b47f8e9e72a4bf1ee29e0b6b4ea44eb408c`, 7 assets, 1 315 940 B, manifest 7/7 OK. No `P5.9` commit moved it, so none claims a chain link (G44 / G42 / G51) |
| Stack | postgres 7460 - minio 3916 - keycloak 17300 - **:8085 = pid 11184 java, started 25/10/2026 10:07:02** (the record's 3736 is gone; nothing in this repo's history restarted it) - :5173 = 22496 node - **:8080 = 22804 `python.exe`, foreign, never touch (G3)** |
| Backend suite across the phase | 32 (`P5.8`) -> 42 (`P5.14`) -> 55 (`P5.12`) -> 57 -> 62 -> 63 -> 65 -> 67 (`P5.9`). Frontend suite 557 since `P5.14` commit 4 |

## 4. What `P5.9` still owes before it can be closed (each is an ask, the user's answer alone)

1. **The restart question, re-asked**: is pid 11184 running the `P5.9` classes? Prove it before claiming anything is live
   (`javap` / the process's own classpath, recipe in `P5-PLAN.md` sec 5). If not, ask for the word to restart - told first,
   **never `./mvnw clean`**, and a `JSESSIONID` dies with it.
2. **The two oversize probes** - `1 153 433 601 B` and two parts of `590 000 000 B`: whether an advice is reached at all for a
   container refusal. Today that half is bytecode plus a log reading, not a measurement.
3. **Whether the rung gets its own saved pair commit** - `P5.12`'s identical question was answered `leave it`.
4. **The browser half** (G46, only the user can answer): what the SPA shows now that refusals arrive as `ProblemDetail` - the
   SPA reads **no** error body anywhere in its non-test source - and the 409 on `DELETE /notenodes/{id}` as the browser
   really sees it, owed since 2026-10-23.

## 5. Rulings that still bind (they outlive the rung that produced them)

| Ruling | Words | Effect |
|---|---|---|
| **D3** | `B` - one RFC-9457 `ProblemDetail` for every error | binds `P5.9` `P5.3` `P5.10` `P5.1` |
| live SQL against postgres 7460 | **YES**, with the limit: any SQL is written into a `setup/sql/` file **before** it is applied; `ddl-auto: validate` stands; Flyway is a `P6.1` decision | binds `P5.13` `P5.5` `P5.7` `P5.11` `P5.4` |
| backend restart | **YES**, at a rung's END, the user told first, no `./mvnw clean` | binds every rung that ships backend code |
| upload numbers and their ORDER | app cap `1000MB` = 1 048 576 000 B (the SPA's own `UPLOAD_MAX_BYTES`), container `1100MB` file / `1105MB` request, MB read as 1 048 576 B, and **Boot's numbers may never equal the app's cap** or the app's 413 is dead code | binds anything touching uploads |
| MIME | mirror the SPA's `accept` list, enforce the **declared** type, content sniffing deferred and named as not-done | binds `P5.11` |
| `F11` (client-supplied dates) | "the date of creation or update should be set in the backend" + `A` (leave stored rows) + `D` (leave it pinned, no rung) | binds `P5.6` (its verbs) and `P5.1` |
| `D-31` / `F10` (selection never cleared) | `D` - nothing is done; deferred to `P5.1` | binds `P5.1`, and a second root makes BOTH roots deletable |
| the root invariant | a tree always has at least one active root; the LAST active root cannot be deleted (409); a note can never be written with a NULL parent - it is filed on the oldest active root | binds `P5.6` `P5.3` `P5.1` |
| protected things | node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a`, note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`, `setup/dumps/`, `:8080` / pid 22804 | read at most, never written or touched |
| commit messages | "Make short description in commits, and generate plain english easy to read/understand" (2026-10-25). Old long messages are history and are **not amended** (G43) | binds every future commit |

## 6. Left open on purpose by the closed rungs (not folded into any rung)

- Why the `1100MB` refusal has an **empty body** and the `1105MB` envelope has Tomcat's 447 B HTML - measured twice, explained zero times.
- The ~2 GB of temp disk one **refused** 1 GB upload costs.
- The `file.getSize()` DISAGREE question `9d45982` raised; nobody answered it.
- Whether the same ~500 MB file was retried; any duration for the "super slow" success (`"super slow"` is a word, not a measurement); whether a console line exists for the `.zip` and over-1 GB refusals.
- Whether the 4 pre-existing attachments still **download** (only the list was ever read).
- Whether the slow ~500 MB success is a candidate, a rung, or nothing - the user's ruling, explicitly not given in the `3`.
- `P5.0` closed **without** a positive browser witness of the day shift: the ask's item 6 asked for a write and the measurement says the write never happened, so the day fix stands on its unit test plus a browser no-regression.
- `P5.8` item 8's exact History date-cell text; `content`'s maximum; finding `F8`'s lying comment; the eleven standing asks.
- `P5.12`'s pair `0c3acae` stands, on the user's `leave it`, and it reflects the OLD process AND sits behind the live attachment data. That hole is kept open on purpose.

## 7. Process facts a new session must not re-derive

- `logs/` is gitignored and is now **empty**: the old record cites ~500 `logs/p5_*` files that no longer exist. Decide the discipline (keep logs, or stop citing them) - see `P5-PLAN.md` sec 3 row 15. Scratch files also live in `C:/msys64/tmp` under `p5_*`.
- `jq -c '.[]'` and `jq -r '.[].id'` **SEGFAULT** on this box (jq-1.8.2, `/c/msys64/usr/bin/jq`, exit 139). Working recipes: `jq -Sc .`, `jq -r '.[] | tostring | length'`, `jq -r '.[] | [.id, ...] | @tsv`. A per-row byte count taken through `wc -c` carries the trailing newline - use `tostring | length`.
- `spring-boot:run` writes its classpath as ONE line with doubled backslashes, and `grep -c` counts LINES; `spring-boot-starter-validation` is a POM aggregator and is never a jar.
- `/api` is the **Vite proxy's** prefix, not the backend's context path (`scripts/shapes.sh` `BASE_URL=http://localhost:8085`).
- `StandaloneMockMvcBuilder` does not pick up an advice by itself (`setControllerAdvice` is required) and has no multipart-resolver hook, so **the container guard at 1100 / 1105 MB cannot be pinned by a mocked test** - only the live stack can.
- Gate exits must be measured **without pipes** (G39), and a dist tip only from the directory holding `dist/` (G42).
