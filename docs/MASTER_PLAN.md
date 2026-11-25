# NoteNode MASTER PLAN

Rewritten minimal on the owner's word of 22 Nov 2026 ("I want it minimalist, concise, precise, simple, you remove as much as possible the noise and stuff that is done"). The text this replaces -- 1,122 lines / 181,293 B, sections 1-18, every sign-off block and every dated addendum -- stands whole at `docs/MASTER_PLAN.md` in commit `0512fb8` and returns byte for byte with `git checkout 0512fb8 -- docs/MASTER_PLAN.md`.

What lives in this file: the plan, the phase board, the rules a next phase runs under, the rulings a change may not quietly undo, and what is still open with whose hand holds it. What does NOT live here: version tables of superseded pins, per-phase work lists, sign-off narratives, gate readings, and any measurement. Shape and numbers -> `docs/ARCHITECTURE.md`. Recipes and who holds each door -> `docs/RUNBOOK.md`. Credentials -> `docs/SECRETS.md`. The container stretch and the harness -> `docs/DEPLOY-PLAN.md`. Session state -> `docs/STATE.md`. Facts live once.

Every number below was taken by command on 22 Nov 2026 in this hand, before this commit, unless the line says the number is quoted from the file it came from. Re-take it before leaning on it: a number is only as true as the command beside it, and 0 number is inherited.

## 1. The plan, in one line

Take a single-user PoC -- no tests, no CI, secrets in the tree, a 2,295-line `Browse.vue` -- to a maintainable v1 through gated phases P0-P8, then land a container half. All eight phases are closed, signed off and tagged. **0 phase of this plan is unstarted, and no next phase opens without the owner's word.**

State at this stop, each re-taken: `master` `0512fb8`, **1,380** commits, **24** tags and **0** at HEAD (newest `v0.7.3-doc-review-and-pins`, 15 Nov 2026, **127** commits behind it), **0** remotes so nothing is pushed, **13** branches, **616** tracked files, **126** under `docs/`. `logs/gate` **157** folders, newest `logs/gate/20261122-172031` = GATE GREEN, backend **926** tests 0 failed / 0 errors / 0 skipped, frontend **66** files **1,295** tests, dist **538** files 538-of-538 OK.

## 2. The phase board

| Phase | What it closed | How it landed | Tag -> commit |
|---|---|---|---|
| P0 | Repo hygiene and the safety net: `.gitignore`, secrets out of the tracked tree, `mvnw`, the smoke harness, WIP parked on a branch | `chore/repo-hygiene`, 10 commits, `--no-ff` -> `933ecb5` (17 Oct) | `v0.1.0-baseline` -> `89560d5` (the baseline), `v0.1.1` -> `933ecb5` |
| P1 | Backend 3.5.16 -> Spring Boot **4.1.1**: `starter-web` -> `starter-webmvc`, the resource-server starter, dependency-check 13.0.0, the unused properties deleted, the code cleanups. Boot 4 changed no endpoint contract: the anonymous, Bearer and session-cookie pairs all diffed to the header line | `p1/spring-boot-4.1.1` -> `80769d0` (17 Oct) | `v0.2.0-backend4` -> `80769d0` |
| P1.1 | The dependency patch round, deliberately landed AFTER the phase tag: tomcat 11.0.27, jackson 3.1.7 / 2.21.7, bcprov 1.86 | `p1.1/dependency-patch` -> `a5a72da` (17 Oct) | 0 tag |
| P2 | Frontend toolchain: quasar, vite, `@quasar/vite-plugin` 2, pinia 4, sass, vue-tsc. **44 typecheck errors -> 0** and **77 lint errors -> 0**; the lint run found real bugs (a missing `.value` twice, an always-true test, three dupe keys, a mutating-props write, 28 dead component registrations) | `p2/frontend-toolchain`, 14 commits -> `c13fb60` (17 Oct) | 0 tag |
| P3 | PrimeVue -> Quasar finished: `pi pi-` 0 hits in `src` and in the bundle, `/help` a real page, one `MenuList.vue` that renders tooltips, the fake `Login.vue` and `Footer.vue` deleted, the assistant panel honest about being empty, the clipboard keys reach Vditor again | `p3/quasar-cleanup`, 14 commits -> `1d8cecb` (17 Oct) | `v0.2.1` -> `1d8cecb` |
| P4 | `Browse.vue` 2,295 lines -> **`BrowseView.vue` 173** plus `features/` + `stores/` + `api/`; the **first tests this project ever ran** (11 -> 544); TypeScript 7 next to the TS 6 API under an npm alias | `p4/split-browse` -> `bb0e4c3`, then `p4.9/typescript7-strict` -> `81c5abb` (22 Oct) | `v0.3.0-frontend-split` -> `bb0e4c3`, `v0.3.1-typescript7-strict` -> `81c5abb` |
| P5 | Data and API correctness: the history chain, search through `websearch_to_tsquery`, paging, real verbs (PUT/PATCH/POST), no silent overwrite, the recycle bin, attachment links, restoring a saved version, permissions, validation, one `ProblemDetail` shape, single-pass upload with a declared-type refusal | `p5/data-api-correctness`, 207 commits -> `962fc58` (1 Nov) | `v0.3.5-p5-signoff` -> `3f0ce20`, inside that merge; plus `v0.3.2-item26-move`, `v0.3.3-item26-renameclearing`, `v0.3.4-item26-createdate-equals` |
| P5.1 | Ownership: `owner_id` on `note`, `notenode` and `notenode_attachments`, the caller read off the OIDC claims, a nameless write refused at 401, 403-before-404 as a ruled design, the per-owner root, the two `New` entries greyed over a folder they cannot file under, a folder picker inside both create dialogs | `p5.1/ownership-and-login`, 57 commits, 99 files, +12,574 / -924 -> `c3131e9` (2 Nov) | `v0.4.0-p5.1-signoff` -> `4a42eb0` |
| P5.2 | The handed rows: the marked-row rules ruled as ONE decision and pinned in tests, the four readings nobody had taken taken live, `MinioService.fileExists` deleted (69 -> 38 lines), the two schema weakenings left named not fixed | 0 branch opened: six rows closed on the owner's word, 3 Nov | `v0.4.1-p5.2-signoff` -> `fbeeb81` |
| P6 | Delivery and quality: `scripts/gate.sh` as the only CI this repository has, `docs/RUNBOOK.md` and `docs/ARCHITECTURE.md`, the security rulings (CSRF off with the scope written into the source, rate limiting and CORS-to-configuration ruled not needed), the correlation-id filter, actuator refused rather than deferred, two oversized files cut to the 250-line aim, Boot 4.1.1 -> **4.1.2** and `io.minio:minio` 8.6.0 -> **9.0.4** | signed off 4 Nov with **4 of its 9 rows never asked** (tests, Flyway, typed client, containers) | `v0.5.0-p6-signoff` -> `5f77ea2` |
| P7 | Editor autonomy: Vditor's assets vendored as a version-locked, git-ignored build-time copy behind `cdn: '/vditor'` and `scripts/sync-vditor-assets.sh`; the patch mechanism that was silently rewriting an installed `node_modules` file deleted whole; vditor 3.11.3 -> **4.0.1**; the attachment URL half accepted as-is; **1 row left PARKED** | signed off 5 Nov on the owner's own wording "external CDN is more tricky to do" | `v0.6.0-p7-signoff` -> `a6f7ed4` |
| P8 | Product features: markdown export of a note and ZIP export of a folder with its attachments and a manifest; the history `Diff` view; i18n hand-rolled at **9 locales** (en, fr, de, es, pt-BR, zh-CN, ru, ja, ko-KR); tags end to end (SQL by his hand, 12 backend classes, the picker and manager, 8 colour pairs); night face at boot | closed, signed off and finished on the owner's word, 6-10 Nov | `v0.7.0-p8-signoff` -> `2a3848c`, then `v0.7.1-p8-close-out` -> `e62acfe`, `v0.7.2-p8-hardening` -> `0afd287`, `v0.7.3-doc-review-and-pins` -> `5210667` |
| after P8 | The container half: `deploy/compose.yaml` + `deploy/nginx.conf` + `scripts/deploy.sh`, six containers answering `(healthy)` -- that reading is `docs/STATE.md`'s (`podman ps`, 6 of 6 healthy, 22 Nov 17:5x); `podman` is not on this hand's PATH, so 0 container was re-read here, the `/api` proxy fix, the session timeout ruled **2 h**, the two `Cache-Control` rules, the two non-overlapping port sets; and the browser harness, **27 tests in 9 spec files per project, 3 projects** | **127** commits, 0 tag, 15-22 Nov -- the work sheet is `docs/DEPLOY-PLAN.md` | 0 tag |

**How a phase actually lands.** 0 phase was squash-merged. Each one is a `git merge --no-ff` into `master` after a `git merge-tree --write-tree --messages` dry run answering 0 conflict line, proved after the merge by `git diff --stat master <branch>` = 0 bytes; the branch is KEPT, so a whole-phase revert stays one `git revert -m 1 <merge>`.

## 3. Rules the next phase runs under

1. **A phase is done when its exit gate passes**, not when its work is claimed. A gate reading is a command with an exit code and a dated record, never an adjective.
2. **The gate is `bash scripts/gate.sh`** -- 5 frontend runs and 2 backend runs, backend always `-o` and never `clean`, one `logs/gate/<stamp>/` folder per pass. What a green answer does NOT mean is `docs/RUNBOOK.md` section 3.
3. **A refactor is behaviour-preserving.** A contract change is named in the same step, and a new address, status code or response header owes a capture pair beside `scripts/shapes.sh` / `scripts/smoke.sh`.
4. **One `--no-ff` merge per phase**, after the dry run, branch kept (section 2's rule).
5. **A tag is asked for and never made in advance; a tag already made is never moved, renamed or deleted.** Naming so far: `<semver>-<phase>-signoff`, the annotated message naming what is still open.
6. **0 new product feature without a row here first**, and a landed feature sits behind a named key in `src/flags.ts` -- the flag mechanism is chosen per feature, never inherited.
7. **Only the owner's hand**: every login and browser act, all SQL (`setup/sql`, any `psql`, both live databases), the rotations and the realm export, tags / branches / merges / pushes / publishing, and any dependency or network fetch that no standing ruling already covers.
8. **A dependency fetch is its own ask**, never a side effect of a fix.
9. **Commits**: stage by path, never `-A`; ASCII-only new text; 0 `clean`; 0 `git rm` of a tracked path unless he names it; soft delete only, and a purge is his act or his authorization, never a hand's own reading.

## 4. Rulings a later change may not quietly undo

| Ruling | Its shape today |
|---|---|
| Soft delete only | Marking, never removal. `grep -rn 'DELETE FROM' backend/src/main/java` answers **0**. No purge path exists and none may be built (ruled 25 Oct 2026) |
| Ownership before existence | A foreign row answers **403** naming the action, an absent row **404**; `OwnershipGuard` sits before `RevisionGuard`. Ruled KEEP as a design, not a leak |
| CSRF is off, by ruling | And the sentence "this application is stateless" is false: the live browser caller is a `JSESSIONID` session. Scope ruled **personal and intranet use only** |
| SQL by his hand | `setup/sql/*.SQL` is applied only by the owner, so **Flyway was never adopted**; `scripts/schema-freshness.py` is the read-only check beside it |
| Two databases, two halves | His word, verbatim: "It is fine the container one use the container one and the native app on my side use the other one, close that." |
| `scripts/deploy.sh` refuses `down-backend` | Because `down` on this box cascades through `depends_on` |
| The 250-line aim is an aim | `scripts/gate.sh` names the tallest files and does not fail on them. 0 hand may treat a split as owed |
| Actuator refused, not deferred | `grep -c spring-boot-starter-actuator backend/pom.xml` answers **0** outside comments. So does OWASP: dependency-check sits parked on `<phase>none</phase>`, and `scripts/osv-scan.py` is its substitute |
| Marked rows are visible rules, not bugs | A marked folder is absent from the tree until its own parent opens; one account never sees another account's marked row |

## 5. Product rows -- landed, ditched, deferred

| Row | State |
|---|---|
| Markdown export / folder ZIP export | **LANDED**, read live in the owner's own tabs |
| Markdown / tree IMPORT | **NOT DOING** |
| Tags | **LANDED AND CLOSED IN FULL** (10 Nov 2026). Nothing in it may be re-opened |
| Saved filters | **DITCHED**, his words "Filters are not saved period." It cost 0 file and deleted 0 code: `grep -rniE "saved.?filter"` over `src`, `backend/src` and `package.json` answers 1 hit and it is a comment |
| Auto-save + drafts | **DITCHED** |
| History diff view | **LANDED** |
| i18n | **LANDED at 9 locales**, hand-rolled -- `vue-i18n` was ruled out, 0 fetch. Italian **NOT DOING** |
| Real AI assistant | **DEFERRED**; the pane says there is nothing behind it |
| Cross-node search scope, multi-device / PWA | **DEFERRED** |
| Vditor offline assets | **LANDED**, version-locked. The "no external CDN" assertion row is **PARKED**: `python scripts/cdn-audit.py` answers **exit 1 by design** on one string inside Vditor's own shipped code whose bytes this app already owns locally |

## 6. What is open, and whose hand holds it

| Item | Measured state, 22 Nov 2026 | Hand |
|---|---|---|
| Hosted CI | 0 remotes, `.github` absent. The only CI is the local gate | His -- adding a remote or a push is his act |
| A coverage threshold | jacoco IS armed (`prepare-agent` + `report` at verify, `backend/pom.xml`) with **no `check` goal and no threshold**. Newest csv: service lines **1,263 / 1,264** covered, all main classes **2,614 / 2,622** (`backend/target/site/jacoco/jacoco.csv`, written by `logs/gate/20261122-172031`) | His -- whether a failing threshold is wanted |
| OWASP gate | Parked on `<phase>none</phase>`; needs `NVD_API_KEY` to un-park | His |
| Migrations | Flyway 0 dependency (its only pom hit is a comment). 0 `V*__*` file exists | His ruling, unchanged |
| Credential rotation | `docs/SECRETS.md` section 2: row 2 DONE, rows **1, 3, 4, 5, 6** open | His |
| Realm export | `setup/dumps/kc-export/` holds **0** files | His |
| The `users` table | Named in `setup/sql/keycloakSchema.SQL`, that file **unapplied**, and the question **unruled** -- ownership arrives through the OIDC claims instead | His |
| Two schema findings | `note_history.parent_notenode_id` carries no foreign key; `setup/sql/p5_29_attachmentOwner.SQL` was last recorded unapplied. Only his `psql` can read today's truth | His |
| okhttp / okio pins | The pom holds **4.12.0 / 3.9.0** while minio 9.0.4 asks okhttp 5.5.1; measured satisfied link by link, named, never ruled | Either, once he rules it |
| `@parcel/watcher` postinstall | Still unapproved | His |
| P7's parked row | The no-external-host assertion and its five triggers | His |
| Dangling citations left by the 22 Nov docs cut | In `docs/*.md`: **26** lines cite `PHASE_RECORDS`, **128** cite `LEFTOVERS-PLAN`, **117** cite `CHANGELOG`. A named row, not a quiet sweep | Mine if he orders it |
| The history shelf | `docs/RULING-LEDGER-2026-11-06.md` **3,415** lines / 1,353,333 B and **111** `docs/baseline/*.txt` captures. Untouched, awaiting his word | His |

Ask numbering is his alone. The highest number named in a tracked `docs/` file today is **`ASK 234`** (`grep -rhoE 'ASK [0-9]+' docs/*.md`); the git log names as far as **`ASK 302`**, and `ASK 300` and `ASK 302` stood put and unanswered at the last stop that record wrote (`6f8a186`).

## 7. Where the history is, if a later hand needs it

* A phase's record is its **tag annotation** plus its merge commit, and the phase branch is kept -- `git log v0.4.0-p5.1-signoff..v0.4.1-p5.2-signoff` is a phase's whole story in one line.
* Removed plan files read whole in git and are never purged: `git show 94821af:docs/P8-PLAN.md`, `git show fd59e0d^:docs/P4-LOG.md`, `git show 6f8a186:docs/PUBLISH-PLAN.md`, `git show 2b152bc^:docs/PHASE_RECORDS.md`, `git checkout <commit> -- docs/<name>` brings one back.
* Rulings, row by row: `docs/RULING-LEDGER-2026-11-06.md`. Gate passes: `logs/gate/<stamp>/` (**157** folders). Endpoint baselines: `docs/baseline/` (**111** captures). Session resume point: `docs/STATE.md`.

## 8. SECTION 6'S ROWS THAT STOPPED BEING TRUE, CORRECTED FORWARD -- 0 COMMITTED LINE REWRITTEN -- 25 Nov 2026 20:5x. Sections 1 to 7 stand exactly as written, and rows `:86`, `:87`, `:88` and `:91` read word for word as committed.

- **WHY A NEW SECTION AND 0 AN EDIT OF THOSE ROWS.** The house rule a later hand runs under: committed text is never rewritten, and a correction is a new block that says what is true from this stop forward. Read this section beside `:86` to `:91`, never instead of them. The whole session that measured it is `docs/STATE.md` sections 41 and 42.
- **`:86` THE `users` TABLE -- CLOSED, AND IT WAS RULED 2 Nov 2026.** The row's "the question **unruled**" is 0 true today. `docs/RULING-LEDGER-2026-11-06.md:1383` and `:1418` record his word "1": ownership through the caller's own credentials IS the design, and `setup/sql/keycloakSchema.SQL` (13 lines) is **PARKED** -- 0 applied, 0 deleted, 0 option to delete taken. `setup/README.md:25` and `:163-167` already say the same. Proven live on **both** databases on 25 Nov 2026 by his own `psql`: `to_regclass('public.users')` answers empty and each schema holds **9** tables. 0 item of this row stands open.
- **`:87` THE TWO SCHEMA FINDINGS -- BOTH CLOSED ON 25 Nov 2026, ON BOTH DATABASES.** (a) `p5_29_attachmentOwner.SQL` **IS applied**: `owner_id` `character varying` `is_nullable = NO`, its column comment present, `notenode_attachments_pkey` present, and `fk_note_attachment_signature` **absent** with `note_attachment` holding only `fk_note_attachment_note` + `pk_note_attachment` -- measured today on `5432` (PostgreSQL 16.8) and on `5433` (PostgreSQL 16.15), which matches the ledger's own correction at `:2347` and `:2363` and contradicts this row. (b) The missing parent key is **written and applied**: `setup/sql/p8_35_historyParentFolderKey.SQL` (125 lines, committed at `5d4e4ad`, applied by his own two `psql` runs) puts `note_history_parent_notenode_id_fkey FOREIGN KEY (parent_notenode_id) REFERENCES notenode(id)` live on both sides as `NOT VALID`, matching `notenode_history_parent_id_fkey` at `confdeltype 'a'` exactly as `setup/sql/createSchema.SQL:607` writes it. It is `NOT VALID` because a measured read found **6** history rows naming a folder neither database holds -- one folder `f4b5247f-4c70-4101-acaf-2b6ec502bd69`, 2 notes, all inside 26 Oct 2026 21:45:22 to 21:45:41, the same 6 rows on both sides, 0 cause recorded, 0 row repaired. **0 item of this row stands open**; what is parked is a later ruling, 0 a chore: a `VALIDATE CONSTRAINT` would refuse until those 6 are dealt with, and an index beside the new key is a separate decision.
- **`:88` okhttp / okio -- HALF MOVED BY HIS WORD TODAY.** The pom now holds **4.12.1 / 3.9.0** (`backend/pom.xml:177`, `:183`), not 4.12.0 / 3.9.0: he ordered the okhttp patch and the `tomcat.version` outpace of Boot at `:50` on 25 Nov (`docs/STATE.md` section 40). The `5.5.1` question and the `okio 3.9.0` against Central `3.18.2` question both stay **unruled**, exactly as this row says.
- **`:91` THE DANGLING CITATIONS, RE-MEASURED 25 Nov 2026.** Today the counts are **5** lines naming `PHASE_RECORDS` in **4** files, **107** naming `LEFTOVERS-PLAN` in **5** files, **68** naming `CHANGELOG` in **8** files -- against this row's 26 / 128 / 117. The sweep is 0 taken and stays "mine if he orders it". Beside it, `:92` re-taken and 0 moved: the ledger **3,415** lines, **111** `docs/baseline/*.txt` captures, **4,092** lines.
- **`SEC 1`'S `:13` NUMBERS ARE SELF-DATING AND 0 REWRITTEN.** They read "at this stop" for 22 Nov and stand as written. Today's re-take, for a hand that wants a current number rather than the 22 Nov one: HEAD `e19bf09` / **1,440** commits, tags **24** with **0** at HEAD, **0** remotes, **13** branches, **618** tracked files, `logs/gate` **174** folders newest `20261125-195734`, `logs/schema` **14** newest `20261104-205405`.
- **STILL OPEN IN SECTION 6, 0 of it closed by this section:** hosted CI (0 remote), the coverage threshold, the OWASP gate parked on `<phase>none</phase>`, Flyway, the credential-rotation rows, the realm export (`setup/dumps/kc-export` 0 entries), `@parcel/watcher` postinstall 0 approved, P7's parked no-external-host assertion (`python scripts/cdn-audit.py` re-run 25 Nov: **exit 1 by design**), and the two history shelves awaiting his word.
- **0 ACT for this landing:** 1 tracked path written (`docs/MASTER_PLAN.md`, with this file's own record in `docs/STATE.md`), staged by its own path, 0 `-A`; 0 committed line rewritten in any file; 0 `psql`, 0 `setup/sql` file applied, 0 write to either live database, 0 rotation, 0 credential value read / printed / named / copied, 0 code / config / setup / deploy path written, 0 dependency named or moved, 0 gate owed and 0 taken (0 code path moved; `grep -c 'setup\|docs/' scripts/gate.sh` answers **0**), 0 harness run, 0 browser act, 0 container verb, 0 build, 0 vite act, 0 `clean`, 0 purge, 0 `git rm`, 0 write to `docs/api/openapi.json`, 0 tag / branch / merge / push. Checks on this file: 0 CR byte, 0 non-ASCII byte.
