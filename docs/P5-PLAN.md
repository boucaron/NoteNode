# P5 - Data & API correctness: the working plan (written 2026-10-23, BEFORE any P5 code)

> **Live work sheet for P5. Read the RESUME-HERE block below first - there is only one.**
> Everything DONE in P5 goes to [`P5-LOG.md`](P5-LOG.md) (one row per rung) the moment a rung closes; this file keeps
> only what is still to do or still binding. Authority for the phase map: [`MASTER_PLAN.md`](MASTER_PLAN.md) sec 9
> (P5.1 - P5.13) and its gate table sec 13. Authority for every gotcha: [`HANDOFF.md`](HANDOFF.md) sec 1 (**G1-G61**).
> P4's record: [`P4-LOG.md`](P4-LOG.md); P4's rulebook and gate recipes: [`P4-PLAN.md`](P4-PLAN.md) sec F / sec R
> (reproduced below so a P5 session never has to read a closed phase).

**RESUME-HERE (rewritten 2026-10-23 AFTER THE BACKEND RESTART THE USER ASKED FOR - the commit carrying it follows a
baseline pair commit. `P5` IS OPEN. Rung `P5.8` IS CLOSED ON ITS CODE, ITS PAIR - TWICE TAKEN - ITS RECORD, ITS BROWSER
BATCH AND ITS RESTART (`11b8532` harness, `53c9ef2` dependency, `35aa73e` refactor alone, `4f47cba` the validation fix,
`737c16e` the SPA half, `5fb1905` the pair against the pre-rung process, `a8b7ac7` + `201ce1a` the records, `86dab44` the
pair re-taken against the rung's own code) AND ITS BROWSER HALF IS ANSWERED AS ONE BATCH - `"A. Browser pass ok"`,
verbatim in `logs/p5_f67_answers_20261023b.txt`, answering items 1-9 of `logs/p5_f38_browser_ask_p58.txt` together, with
item 8's EXACT History date-cell text not given. **THE RESTART IS DONE, AT THE USER'S WORD, IN ITS OWN TURN, AT THE RUNG'S
END: pid 14844 (`StartTime 22/10/2026 14:32:41`, the process that served since before P5 existed) -> pid **31612**
(`StartTime 23/10/2026 16:22:51`), `scripts/stack.sh stop backend` then `start backend`, no `clean` run anywhere, and the
new process is PROVEN write-free to carry the rung's classes - `javap` answers `NotBlank` / `Size` on the compiled DTO
(`logs/p5_f91_javap_notewriterequest.txt`) and its own argfile opens with `backend/target/classes` carrying
`spring-boot-validation` / `hibernate-validator` / `jakarta.validation-api` (`logs/p5_f85_start_backend.txt`). The chain
"same backend process since P1" IS BROKEN and is written as churn, not smoothed, and a `JSESSIONID` died with it - the
user must log in again. So the 400 is now shipped code, while its BODY is still a MockMvc claim until a browser or the
optional `curl` answers it: **browser items 10 and 11 of `logs/p5_f38_browser_ask_p58.txt` are walkable for the first
time, and only the user answers them (G46).** **NEW CANDIDATE `D-30` IS OPEN: "root items" cannot be shown, measured in `logs/p5_f68_rootitems_measurement.txt`
with a live row that proves it - note `05def414-8418-409a-b5c7-67e8a7d970ef` "RootNote", `parent_notenode_id` NULL,
reachable from the shipped SPA by NO click.** It came out of the user's own answer on `parent` ("Allow null, but we
should be able to show root items, i don't think it works check and fix it"), the CHECK is done and the FIX is not
written, because its shape is asked and not decided: `logs/p5_f69_ask_followup.txt` item 2 asks which of the read /
create / move halves, new endpoint or SPA-only read of `GET /notes/sorted`, where the user sees it, and where `D-30`
sits in the adopted order (it is in `MASTER_PLAN` sec 9 not at all). **UNTIL THAT ANSWER ARRIVES THE ORDER STANDS AS
WRITTEN AND `P5.12` (position 2) REMAINS THE NEXT RUNG TO EXECUTE, on the user's word**; `P5.9` (position 3) still has
the real 400-with-empty-body to fold into the one `ProblemDetail`. Everything DONE in P5 so far is in
[`P5-LOG.md`](P5-LOG.md) sec 1 / sec 2 / sec 3 / sec 3a / sec 3b / sec 3c / sec 4 / sec 4b - read that, not this block,
for what landed.)**

**STATE (every number re-taken in this writing, none copied out of a doc).** Branch `p5/data-api-correctness` (P5-D2),
HEAD `git rev-parse --short HEAD` (this file does not write its own close's hash, G40). `git status --porcelain` **EMPTY**.
`git ls-files` **342** (the two baseline files of the re-taken pair join the `i/lf w/lf` group: `335 i/lf w/lf` +
`4 i/lf w/crlf` + `2 i/-text w/-text` + `1 i/none w/none`),
`git rev-list --count v0.2.1..HEAD` **175**, `v0.3.0-frontend-split..HEAD` **56**,
`v0.3.1-typescript7-strict..HEAD` **24**, `git tag -l` **12** with `v0.3.0-frontend-split` on `bb0e4c3` and
`v0.3.1-typescript7-strict` on `81c5abb` and **NEITHER to be moved**, `git remote -v` empty (nothing has ever been
pushed) - re-taken in `logs/p5_f65_resume_state_20261023.txt`, confirmed identical to `logs/p5_f58_state_postdocs.txt`
(which is how this writing knew the tree had not moved since the `P5.8` record), then re-taken AGAIN after the pair commit
- the two baseline files it added are counted here, not copied.
Gates re-taken with NO pipes from `frontend/notenode-app` on the committed tree `86dab44` (the re-taken pair,
`logs/p5_f94_pairrestart_tc/lint/fmt/build/test.txt`): **0 / 0 errors 0 warnings
(39 B = the npm header only) / 0 / 0 / 0 = 29 test files / 548 tests** (547 before `737c16e`, +1 `it` from its new
describe 5, none dropped, renamed or softened), plus **gate 6 `./mvnw -o test` exit 0 = 32 tests, 0 failures**
(`logs/p5_f99_gate6_pairrestart.txt`) - gate 6 was adopted by the user's answer 6A and has been taken after every `P5.8`
commit, `86dab44` included (32 tests, 0 failures, BUILD SUCCESS; NO `clean` was run before, during or after the restart,
because a live backend serves out of `backend/target/`). dist tip read FROM `frontend/notenode-app` (G42) =
`f5241a110cc95dd9a84c3c159f75b96e56e1e992a5018f1326c2597a9a5783ef` (7 assets, `logs/p5_f100_disttip.txt`, and UNCHANGED
across `logs/p5_f61_disttip.txt`, `logs/p5_f64_disttip_resume.txt` and `logs/p5_f79_disttip.txt` - a docs commit, a
restart and a baseline pair commit all reach no bundled file; the tip last moved at `737c16e`, read from two builds of
its own tree: `998fecc4...` -> `f5241a11...`, `+64 B` on the renamed JS chunk, both directions measured,
`docs/P5-LOG.md` sec 2b); the 7-line manifest `logs/dist_manifest_p5_f96_paircommit.txt` re-checked **7/7 OK** with
`sha256sum -c` FROM `frontend/notenode-app` (G51, `logs/p5_f101_sha256c.txt`). **THE STALE-BY-ITS-OWN-COMMIT TRAP, NAMED
A FIFTH TIME (G40):** `3362ea0` quoted **332 / 163 / 44 / 12**, `6aaddfa` quoted **333 / 164 / 45 / 13**, `a8b7ac7` quoted
**340 / 172 / 53 / 21** and re-took **340 / 173 / 54 / 22** after itself (`logs/p5_f58_state_postdocs.txt`), `201ce1a`
quoted **340 / 173 / 54 / 22** and re-took **340 / 174 / 55 / 23** after itself (`logs/p5_f71_state_postdocs.txt`) - and
this block quotes **342 / 175 / 56 / 24** measured on the tree this writing starts from (`86dab44`, the pair commit that
added TWO tracked files, which is why the file count moved too), which the commit carrying it moves to
**342 / 176 / 57 / 25**: the re-take after it lands in `logs/p5_f103_*` rather than being predicted here. **STACK,
RE-TAKEN, AND THIS TIME SOMETHING MOVED BECAUSE THE USER ASKED IT TO:** before the restart
(`logs/p5_f81_stack_pre_restart.txt`, exit 0) postgres **7460** - minio **3916** - keycloak **17300** - **backend
14844 :8085** - vite **10004**; after it (`logs/p5_f86_stack_post_restart.txt`, exit 0) postgres **7460** - minio
**3916** - keycloak **17300** - **backend 31612 :8085, RESTARTED at 16:22:51 on the user's word, told first, a
`JSESSIONID` dying with it** - **vite 716 :5173** (it had already moved 10004 -> 716 between those two readings, the user
restarting their own dev server, named not smoothed) - :8080 foreign **22804** (G3, untouched).

**WHAT P5 OWNS.** The two defects P4 named and did not fix, and nothing else is owed to P4:
**D-28** `src/utils/dateUtils.ts` `formatShortDate` prints the PREVIOUS DAY for a naive local timestamp written before
02:00 local on this +0200 box (measured again at this open: `2025-04-01T00:30:00.085548` -> `2025-03-31`); and
**D-29** `src/features/history/HistoryDialog.vue`'s OWN `formatShortDate`, declared and returned and called by nothing in
its own markup (line 44 calls `formatDetailDate`) - **its own commit, or nothing** (D18).
**Both code halves now exist** (`70cdc59` + `f0ce3cb`, rows in `P5-LOG.md` sec 1) and so does the rung's pair
(`71d7d06`) and the user's browser batch (`A)`, items 1-5 OK as ONE batch). **NEITHER candidate is closed - closing one
is the user's call** (the D-14 precedent), and the rung closing does NOT close them.

---

## A. The four calls this writing made on the user's "do all P5" - each REVERSIBLE with one word

| # | Call taken | What it means | How to re-rule it |
|---|---|---|---|
| **P5-D1** | **Scope = the whole MASTER_PLAN sec 9**, executed in the order sec 9 itself orders it ("ordered by blast radius"), with the two hand-off defects as rung `P5.0` FIRST because they are the only two items P5 is *owed* by name | P5.1 - P5.13 are all in this plan | one word narrows P5 to `P5.0` alone |
| **P5-D2** | **A branch, named `p5/data-api-correctness`**, cut from `master`'s tip and stayed on (G25: no branch-hopping before a merge) | `master` stays where it is until the phase closes | one word moves P5 onto `master`, or renames the branch |
| **P5-D3** | **Order inside `P5.0`: D-28 first, then D-29**, one rung, **TWO commits** (D18: a fix and a cleanup never ride each other), ONE capture pair for the rung | the day fix lands before the dead-code cleanup | one word swaps them |
| **P5-D4** | **"Correct" for D-28 = read the local calendar day out of the value, and keep every other shipped behaviour exactly as it is** - no UTC round trip; the falsy guard (`null` / `undefined` / `''` -> `''`) stays; an unparseable value KEEPS throwing `RangeError` (measured: today it throws, and a fix that also changes that is two changes in one commit) | the naive-strings defect is fixed; the two cases `dateUtils.test.ts` today pins as UTC output (`2026-10-17T23:30:00Z` and a `Date` built from 23:30Z) are RE-POINTED, on purpose, and named in the commit message | one word re-rules it to (b) "naive strings only, offset-bearing inputs unchanged" or (c) "fix the API at the source" |

**THE ANSWERS THAT ARRIVED 2026-10-23 (verbatim in `logs/p5_asks_answered_20261023.txt`, rows in `P5-LOG.md` sec 3a) -
these are ANSWERED, do not re-ask them.** **(i)** live SQL against postgres **7460**: **YES** - written into a
`setup/sql/` file before it is applied, `ddl-auto: validate` stands, Flyway stays a `P6.1` decision. **(ii)** restarting
backend **14844**: **YES** - at the END of a rung, user told first, a `JSESSIONID` dies with it. **Ruling D3**: **option
B - one RFC-9457 `ProblemDetail` for every error**, which is a shipped-behaviour change and therefore owes the frontend a
follow-up and the user a browser ask. **Candidates `D-28` and `D-29`: CLOSED** by the user. **The rung order: adopted**
(sec C below).

**THE LATER BATCH THE SAME DAY (verbatim `logs/p5_f67_answers_20261023b.txt`, rows in `P5-LOG.md` sec 3b): four more
answers and one new candidate.** `P5.8` ask item 4 (the 400 body) is **ANSWERED = the take this writing offered, option
A**: Boot's default stands until `P5.9` lands the one `ProblemDetail`. `P5.8` ask item 3(c), `@NotNull` on `parent` at
create, is answered **THE OTHER WAY: ALLOW NULL**, so no enforcement lands and the shipped tests that keep accepting a
missing parent stand as written. `P5.8`'s browser ask is **ANSWERED AS ONE BATCH** for items 1-9. And the `parent` answer
came with a requirement attached, which opens candidate **`D-30`** (finding **`F9`**, measured in
`logs/p5_f68_rootitems_measurement.txt`): root items must be showable, and today they are not. **`P5.8` ask item 3(b),
content's maximum, is STILL unanswered** - the user's "already said" was searched for in the record and the record has no
such answer (`logs/p5_f67` names the search), so it is re-asked as one line rather than inferred. The restart was told in
its own turn, got no reply at first, and was then ORDERED by the user ("Restart the backend") and DONE at the rung's END:
pid 14844 -> pid 31612, recorded in `docs/P5-LOG.md` sec 1's restart row.

**What is STILL ASKED and is NOT decided here** (the user's alone, restated in `logs/p5_ask_20261023.txt` /
`logs/p5_ask_short_20261023.txt`): the six dev-side `npm audit` highs (`--force` offered, never run);
`@parcel/watcher@2.6.0`'s unrun, unapproved `node-gyp` postinstall; whether the `P4.9-auditfix` process gap becomes
**G62** (**G1-G61 stands** until that answer); **R1** `NVD_API_KEY` (never a keyless download); backend **D6 / D11**;
`SECRETS.md` sec 2 rotation; **R5** remote; **R6** the dumps. And two that this phase opens rather than closes, answered
only when their rung opens: whether `P5.3`'s trashed rows are ever purged on a schedule, and the **Keycloak realm role
mapping** `P5.2` needs (which is where D6 lives, and where locking the user's own account out is a real risk).

---

## B. Recorded, NOT candidates (asked, never fixed by this writing - D18)

| # | Finding, measured at this open | Where |
|---|---|---|
| **F1** | Both notes tables print the RAW naive field as the hover title (`:title="props.row.createDate"` - microseconds, no offset). `P4.d18` removed that raw print in HISTORY only; the tables keep it, and `useHistory.test.ts` pins it at 1 per layout | `DesktopLayout.vue:60`, `MobileLayout.vue:57` |
| **F2** | D-28 is **FOUR** markup call sites, not two: each layout also prints `formatShortDate` inside its name-column `q-tooltip` | `DesktopLayout.vue:60` + `:72`, `MobileLayout.vue:57` + `:69` |
| **F3** | The two shipped formatters disagree on a falsy input: the util returns `''`, the dialog's own evaluates `new Date(null)` and prints `1970-01-01` (measured). The dialog's header comment says so and says unifying them is a behaviour change | `dateUtils.ts:2-4`, `HistoryDialog.vue:134-139` |
| **F4** | **A green test suite today pins the defect.** `src/utils/dateUtils.test.ts` calls itself "behaviour DOCUMENTATION, not a wish list" and asserts `2026-10-17T23:30:00Z` -> `2026-10-17` and a `Date` built from 23:30Z -> `2026-10-17`, both of which read `2026-10-18` on this box once the UTC round trip is gone. Any D-28 fix re-points PASSING tests; whether that is allowed is the commit message's job, not a licence | `dateUtils.test.ts:23-28` |
| **F5** | A D-29 deletion breaks two source-text pins that exist to document the shipped shape: `const formatShortDate =` -> 1 and `toISOString` -> 1 (that uncalled function is the ONLY writer of `toISOString` in the file) - **re-checked at the `P5.0b` close and ACCURATE: both line numbers hold on the `70cdc59` tree** | `useHistory.test.ts:679`, `:682` |
| **F6** | Two shipped COMMENTS name the function D-29 removes (`HistoryDialog.vue`'s header comment, `useHistoryPanel.ts:44`) - they must be re-pointed in the same commit so no comment lies about a function that no longer exists (the G36 / G50 family) - **UNDERCOUNT, corrected by measurement: counting them off `70cdc59` answers SEVEN** - `HistoryDialog.vue:39`, `:134`, `:154-155`, `useHistoryPanel.ts:44`, `useHistory.test.ts:518`, `:647`, `:655` (the last asserting the function "is still declared"). All seven are re-pointed inside `f0ce3cb`; the correction lives in `P5-LOG.md` sec 3, this row stays as written so the error is visible | as named |
| **F7** | `backend/src/test` **did not exist**: the backend had ZERO tests while `spring-boot-starter-test` was already a declared dependency. `MASTER_PLAN` put the backend test harness in **P6.5**. **CLOSED BY `11b8532` at rung `P5.8`** - `backend/src/test` exists and answers **32 green tests** in three classes, so `P6.5` starts from a suite. THE OTHER HALF OF THIS ROW WAS WRONG AND IS CORRECTED BY MEASUREMENT: it promised "no install, no new dependency", and `53c9ef2` added `spring-boot-starter-validation` and fetched **8 artefacts from central** (5 new coordinates, `logs/p5_f18_mvnw_list_after_test.txt`, `dependency:list` 143 -> 148 lines). The harness commit itself added no dependency; the DEPENDENCY was its own commit (D18) and it did install | `backend/pom.xml`, `find src/test` -> no such directory (until `11b8532`) |
| **F8** | RECORDED, NOT FIXED (rung `P5.8` opened it, no rung was asked to close it). `frontend/notenode-app/src/api/endpoints/nodeService.ts:6` documents `/notenodes/active` as `NoteController#getAllActiveNodes`. Measured: the path belongs to **`NoteNodeController#getActiveNoteNodes`** (`NoteNodeController.java:59-61`), which delegates to `noteNodeService.getAllActiveNodesSortedByCreateDate()` - the comment names the WRONG CONTROLLER and a method that exists only on the service, spelled differently (the G36 / G50 family: a comment that lies about code) | `nodeService.ts:6`, `backend/.../NoteNodeController.java:59-61` |
| **F9 = candidate `D-30`** | MEASURED, NOT FIXED, and it is the user's own report ("we should be able to show root items, i don't think it works"). **It is TRUE, and a live row proves it**: note `05def414-8418-409a-b5c7-67e8a7d970ef` "RootNote" has `parent_notenode_id` NULL (read-only `GET /notes/sorted`, 9 rows, `logs/p5_f66_root_notes.tsv`) and the shipped SPA has NO path that lists a note whose parent is NULL - `getNotesByParent` is the only notes fetch there is (`noteService.ts:5-9`), and `onNodeSelect`'s own first branch turns "no key" into an EMPTY table (`useBrowseTreeWiring.ts:129-132`). THREE holes, not one (read / create / move), measured with line numbers in `logs/p5_f68_rootitems_measurement.txt`: the SPA refuses a root CREATE (`useNoteNewAndDeleteDialogs.ts:80-83`) and the API cannot express a move TO no parent (`NoteController.java:135` needs a uuid). The NODE half is FINE and is not the bug: a NULL-parent node reaches the root list (`treeOps.ts:74`) and the protected root node's notes load (`/notes/parent/c0b38e2c...`, 217 B). The one accidental path is the search jump, which is P4's **D-11** closed under ruling **D21** "stay silent" | `logs/p5_f68_rootitems_measurement.txt`, `useBrowseTreeWiring.ts:126-166`, `useNoteNewAndDeleteDialogs.ts:80-83`, `useNoteRenameAndMoveDialogs.ts:173-177`, `NoteController.java:31-35` + `:135`, `setup/sql/createSchema.SQL:255` + `:524` |

---

## C. The rungs, in the order they will be taken

**Rung `P5.0` - the two hand-offs (executable now, no backend, no DB, no install). CLOSED: `70cdc59`, `f0ce3cb`,
`71d7d06` and the user's browser batch `A)` - rows in `P5-LOG.md` sec 1. THE ONE HOLE IN IT, named: item 6 of
`logs/p5_browser_ask_d28.txt` asked for a WRITE (a row created before 02:00 local) and the measurement after the answer
reads `same 15 rows, still no row before 02:00` - so the DAY fix has NO positive browser witness and stands on its unit
test plus a browser no-regression.**
`P5.0a` D-28 in `src/utils/dateUtils.ts` + its test file re-pointed and the defect pinned; `P5.0b` D-29 in
`src/features/history/HistoryDialog.vue` + the two pins re-pointed + the two stale comments re-pointed. Exit gate for
the rung: five gates with NO pipes after **each** commit; a capture pair for the rung read with `git diff --no-index`
against `c5e1a61`'s pair; the dist tip re-read FROM `frontend/notenode-app` with a **chain link and an A/B in BOTH
directions** for every commit that changes a bundled file (D-28 changes one; D-29 removes a function that `setup()`
returns, so its bundle effect is MEASURED, not assumed); `logs/p5_*` for every reading; a `P5-LOG.md` row.
**A browser check is owed for what only a browser can see (the day a table cell prints) and ONLY THE USER ANSWERS IT
(G46)** - asked as numbered items written FIRST into `logs/`, one sentence counting as ONE batch.

**Rung `P5.1` - P5.13 - THE FIXED EXECUTION ORDER, adopted by the user 2026-10-23 (`5 I like your order, put it in the
associated plan, we will follow it after`) and re-shaped in ONE place by the `D3 = B` ruling.** Take them in THIS order,
one rung at a time, each with its own gate family, its own pair, its own record row and its own browser ask where a
browser is the only witness:

| # | Rung | In one line | What it needs |
|---|---|---|---|
| 1 | **`P5.8`** - **CLOSED ON CODE, PAIR (TWICE), RECORD, BROWSER BATCH AND RESTART** | a blank or oversized note title now answers **400** in the code AND in the process that is now running; the SPA refuses the 256th character; `content` is STILL unvalidated because that ask is still unanswered, and `parent` STAYS NULLABLE by the user's ruling | landed: `jakarta.validation` + `@Valid`, three request DTOs, `RenameObject` deleted, the SPA cap, **backend's FIRST tests (32, green)**, the rung's pair re-taken against its own code (`86dab44`) and the **RESTART** (14844 -> 31612) - the "no install" plan row is corrected by measurement (F7); what is still owed is browser items 10-11 and item 8's exact text, both the user's |
| 2 | **`P5.12`** | an upload reads its stream ONCE, has a max size and a MIME allow-list | code + mocked unit test; no schema |
| 3 | **`P5.9`** | ONE `@RestControllerAdvice` answering RFC-9457 `ProblemDetail` - the `D3 = B` ruling, moved here so the SPA follows error shapes ONCE | a shipped-behaviour change: frontend follow-up + a browser ask |
| 4 | **`P5.13`** | the history trigger chain targets only the NEWEST unchained row | `CREATE OR REPLACE TRIGGER` -> `setup/sql/` text written first, then applied (ask (i) answered YES) |
| 5 | **`P5.5`** | search stops treating operators/punctuation as magic; `websearch_to_tsquery` | query-building half is code+test; tsvector / `unaccent` half is SQL |
| 6 | **`P5.10`** | `Pageable` on four endpoints + `q-table` wiring | response-shape change (D3 answered), backend restart (answered) |
| 7 | **`P5.6`** | `PUT` / `PATCH` / `POST` verbs, `move` with cycle detection, `/notes/sorted` dropped or paged | SPA and backend must change in the SAME rung and the backend must be RESTARTED for it to be evidenced |
| 8 | **`P5.7`** | `@Version` + `ETag` / `If-Match` so two windows cannot overwrite each other | adds a COLUMN (ask (i) answered YES) |
| 9 | **`P5.3`** | delete becomes trash + restore on the existing `active` flag | new endpoints = payload shapes (D3 answered); **the scheduled purge is still UNASKED** |
| 10 | **`P5.11`** | a `note_attachment` join table | a new TABLE (ask (i) answered YES) |
| 11 | **`P5.4`** | history restore endpoint + `NoteNodeHistory` + `changed_by` | a table + two columns + a backend restart |
| 12 | **`P5.2`** | `@PreAuthorize` on the destructive endpoints | **Keycloak realm role mapping = D6**, and it can lock the user's own account out - ask before writing it |
| 13 | **`P5.1`** | ownership / tenancy: `owner_id` everywhere, every query filtered | the LARGEST blast radius in the repo; bound to the P6 Bearer epic (D16) - do it LAST, not early |

**`P5.8` (position 1) IS CLOSED ON ITS CODE, ITS PAIR TAKEN TWICE, ITS RECORD, ITS BROWSER BATCH AND ITS RESTART** - rows
in `P5-LOG.md` sec 1, sec 2b, sec 4b; its browser half is ANSWERED as one batch (`"A. Browser pass ok"`,
`logs/p5_f67_answers_20261023b.txt`) with two named residues: item 8's exact date-cell text, and items 10-11 which the
restart MADE WALKABLE and which only the user can answer (G46). **THE NEXT RUNG TO EXECUTE IS `P5.12` (position 2)**, and
one consequence of `P5.8` is
written here so `P5.9` does not discover it late: the validation 400 it must fold into the one `ProblemDetail` is, in the
harness, a 400 with NO content type and a 0-byte body (`logs/p5_f33_probe_400_shapes.txt`).

**AND ONE CANDIDATE THE USER OPENED THAT IS NOT IN THIS TABLE AT ALL: `D-30`, finding `F9`, "show root items"**
(`logs/p5_f68_rootitems_measurement.txt`, measured from the user's own words "Allow null, but we should be able to show
root items, i don't think it works check and fix it"). The `check` half is DONE. The `fix` half is NOT WRITTEN because
its shape is the user's and is asked in `logs/p5_f69_ask_followup.txt` item 2: which of the three holes it closes, new
backend endpoint (needs the restart to be evidenced at all) or a SPA-only reading of `GET /notes/sorted`, whether a root
item becomes a tree row (and if it does, the Move dialog reads the SAME tree model, so a synthetic key must be kept out
of `moveTargetKey` or it turns into `/notes/{id}/move/Root` and a 400), and where it sits in the order - before `P5.12`,
after it, or folded into `P5.6` / `P5.10`. **This writing does not pick. Until item 2 is answered the 13-position order
above is unchanged and `P5.12` stays the next rung.**

**The table below this block is the STATE OF THE ASKS AS WRITTEN at the P5 open** - its "BLOCKED" readings name asks that
have since been ANSWERED ((i), (ii), D3) and it is kept as the record of what was unknown then, not as the order of
work. The order above governs. A rung is still never quietly half-done: if a rung's own ask is unanswered, the rung waits.

| Rung | sec 9 item | Executable today? | Why / what it needs |
|---|---|---|---|
| **P5.5** | search quality (`websearch_to_tsquery`, no operator passthrough) | **partly** | the query-building half is code and is testable with a mocked repository; the tsvector / `unaccent` mapping half is SQL -> needs ask (i) |
| **P5.8** | `jakarta.validation` on DTOs + `@Valid` | **yes, additive** | no schema, no payload shape change; blank/oversized title becomes 400 - a NEW error body on a path that today accepts the value, which is D3 territory at the moment the shape of that body is decided |
| **P5.13** | trigger chain targets only the newest unchained row | **no, not alone** | it is a `CREATE OR REPLACE TRIGGER` change -> live SQL, ask (i); its `setup/sql` text can be written without being applied |
| **P5.12** | single-pass upload (no double `getInputStream()`), max size, MIME allow-list | **yes** | code + a mocked unit test; no schema |
| **P5.2** | `@PreAuthorize` on destructive endpoints | **ask first** | it can lock the user's own out: the role mapping is a Keycloak realm change and **D6** is already an open backend ask |
| **P5.6** | `PUT` / `PATCH` / `POST` verbs, `move` with cycle detection, drop or page `/notes/sorted` | **no while 14844 runs the old code** | a verb change makes the SPA and the RUNNING backend disagree; needs ask (ii) |
| **P5.9** | one `@RestControllerAdvice` RFC-9457 `ProblemDetail` | **no** | it is a payload-shape change, and **D3 is the user's unanswered ruling** |
| **P5.10** | `Pageable` on four endpoints + `q-table` wiring | **no** | response-shape change -> **D3**, plus ask (ii) |
| **P5.7** | `@Version` + `ETag` / `If-Match` | **no** | adds a column -> ask (i) |
| **P5.1** | ownership / tenancy (`owner_id` on `note` and `notenode`, every query filtered, `UserEntity` provisioning) | **no** | the largest blast radius in the repo, needs columns (ask (i)) and an authenticated principal, which is the P6 Bearer epic and is bound to **D3** / **D16** |
| **P5.3** | soft delete via the existing `active` flag + trash/restore | **partly** | the flag already exists and the handler change is code; `GET /trash` + restore are new endpoints (a new payload shape, **D3**) and a scheduled purge is a behaviour the user has not been asked about |
| **P5.4** | history restore endpoint + `NoteNodeHistory` + `changed_by` | **no** | needs a table and two columns -> ask (i) |
| **P5.11** | `note_attachment` join table | **no** | needs a table -> ask (i) |
| **P5.1 - P5.13 as a whole** | sec 9's "8-12 days" | - | **P5 cannot be signed off while asks (i) and (ii) are unanswered**; the plan says so rather than pretending a rung is done |

---

## D. The rulebook P5 runs on (inherited, not reinvented)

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

## E. Gate recipes (copy-paste, exact - the same block `P4-PLAN.md` sec F uses)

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

## F. What "P5 done" means, and what cannot be signed off yet

1. `P5.0` is closed when: both commits exist, gates are green on each committed tree, the pair is taken and read, the
   chain link (or the measured absence of one) is recorded with its A/B both ways, `P5-LOG.md` has the row, and the
   **browser answer for the day the tables print is the user's own** - not this writing's. **Read against that list at
   this close: MET - the two commits, gates 0 / 0 / 0 / 0 / 0 on each committed tree, the pair taken and read (both halves
   exit 1 with ONE hunk on line 1, no probe moved), the chain link `11521fbb...` -> `998fecc4...` recorded with its A/B
   run BOTH ways, `P5-LOG.md` holding the rows, AND the browser answer given by the user as ONE batch (`A)`:
   desktop table day, desktop hover day, mobile table and hover, the History date cell after the deletion, clean console.
   **So `P5.0` IS CLOSED - on a browser NO-REGRESSION, with item 6 (a WRITE) unanswered and no positive browser witness of
   the day shift, and with both candidates still the user's to close.**
2. `sec 9`'s remaining rungs are closed one at a time, each with its own gate family, its own record and its own
   browser ask where a browser is the only witness. **`P5.8` was closed that way on its code and pair - five commits,
   gates 0 / 0 / 0 / 0 / 0 with gate 6 (`./mvnw -o test`, adopted by answer 6A) after every one, a pair whose both halves
   exit 1 with ONE hunk on line 1, and one chain link read in both directions - and it is SINCE CLOSED FURTHER: the
   browser half answered as one batch, the restart done on the user's word, and the pair re-taken against the rung's own
   code (`86dab44`, both halves again exit 1 with ONE hunk on line 1, no probe moved). What is still not the writing's to
   claim is written in `P5-LOG.md` sec 4b rather than counted as done: browser items 10-11 and item 8's exact text.**
3. **`MASTER_PLAN` sec 9 WAS not sign-off-able while asks (i) live SQL, (ii) the backend restart and ruling D3 were
   unanswered - all three are ANSWERED 2026-10-23** ((i) YES, (ii) YES, D3 = B, the one `ProblemDetail`), and the fixed
   execution order above replaces the "blocked" readings written at the open. What still gates the phase: `P5.2`'s
   Keycloak role mapping (**D6**), `P5.3`'s unasked purge question, and the P6 Bearer dependency inside `P5.1`. That is
   written here so a later session does not discover it as a surprise.
4. A tag at the phase close is **asked, never created ahead of the merge** (the shape `v0.3.0-frontend-split` and
   `v0.3.1-typescript7-strict` took). Neither existing tag is moved.
