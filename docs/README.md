# Documentation index

| Document | Read it when… |
|---|---|
| [HANDOFF.md](HANDOFF.md) | **Start here if a session was interrupted**: §0 *state + what is left* (repo shape, scoreboard, the R-table of open items, **no open defect** — `D-5` and `D-13` CLOSED 2026-10-19, `P4-LOG.md` §4), §1 the gotchas **G1-G56** (their authority — every other doc points here), §2/§3 pointers to the records that used to live in this file |
| [MASTER_PLAN.md](MASTER_PLAN.md) | You want the phased plan: P0 hygiene → P1 Spring Boot 4 → P2 Quasar/toolchain → P3 PrimeVue cleanup → P4 split `Browse.vue` → P5 data/API correctness → P6 delivery & quality → P7 editor autonomy → P8 features (+ §13 gate table) |
| [P5-PLAN.md](P5-PLAN.md) | **You are working on P5 (the data and API fixes)** -- the only P5 document, and it holds only unfinished work, written in plain English so it can be read on its own: what to finish first and what it still needs, the open questions, the rules to keep, the commands to copy, the problems written down but not fixed, the nine pieces that have not started and the order they agreed to, and when the phase can be called finished |
| [P5.1-PLAN.md](P5.1-PLAN.md) | **You are starting the phase after P5** -- `P5.1` ownership and the login and account work it waits on. Written 2026-11-01 BEFORE any of its code: section 0 the re-read state (the merged `master`, the `p5.39merged` pair, the stack, the database read by the read-only runner, the Keycloak probes, the counted repositories), section 1 what the phase is for in one sentence, section 2 the eight rows in order, section 3 the ten ASKS each with its measured cost and its options, section 4 the commands, section 5 the rules carried over, section 6 what the phase may not do on its own, section 7 when it can be called finished |
| [P5.2-PLAN.md](P5.2-PLAN.md) | **You are starting the phase after P5.1** -- `P5.2` is OPENED on your word `a` to `MASTER_PLAN` sec 9.1's ASK `E2`, written 2026-11-02 ~20:0x **BEFORE any of its code** in the opening shape `P5` (`e6a99c7`) and `P5.1` (`2572839`) both used: section 0 the resume point with every number re-read (repo, the merged-tree gate, the `p5.1merged` pair, the stack, the database, nullability and the six foreign keys, the Keycloak probes, the frontend census), section 1 what the phase is for in one sentence, section 2 its **six rows** in order with what each needs from you first, section 3 the **twelve ASKS** each with its measured cost and its options, section 4 the commands, section 5 the rules carried over, section 6 what the phase may not do on its own, section 7 when it can be called finished, section 8 what is named so a later session does not re-open it. **Everything in it is an ASK: nothing in it is built, ruled, applied or closed** |
| [P6-PLAN.md](P6-PLAN.md) | **You are starting `P6` (delivery and quality)** -- OPENED 2026-11-03 ~22:0x on the owner's word `A` to ASK 19, written **BEFORE any of its code** in the opening shape `P5` (`e6a99c7`), `P5.1` (`2572839`) and `P5.2` (`f6ea82f`) used: section 0 the resume point with every number re-read (repo and tags, the standing gate reading and why none was re-taken at the opening, the `p5.2.x` pair, the native stack and the absence of Docker, the tab read without touching it, the database, the live schema's 7 tables / 8 foreign keys / 7 triggers, the frontend and backend size census, the toolchain and the local dependency cache), section 1 what the phase is for in one sentence, section 2 its **nine rows** each with the ground it was measured on, section 3 **ASK 20 ... ASK 28** each with its measured cost, its options and a recommendation attached, section 4 the commands, section 5 the rules carried over, section 6 what it may not do on its own, section 7 when it can be called finished, section 8 what is named so a later session does not re-open it. **Everything in it is an ASK: nothing in it is built, ruled, applied, installed or closed** |
| [ARCHITECTURE.md](ARCHITECTURE.md) | **You want the shape of the application as it is** -- written 2026-11-03 at `P6` row 2, **measured at that stop and not inherited**: the ASCII picture (SPA :5173 -> vite `/api` proxy -> Boot :8085 -> Postgres :5432 + MinIO :9000, Keycloak :8081, the `JSESSIONID` session), the two halves counted (73 main `.java` / 162 `src` files), the **address map read off the nine controllers**, the layer path a request takes with the **measured guard order** and the 403-before-404 fact, identity (and the CSRF comment that the live session contradicts -- ASK 22 is open on it), the live schema (7 tables, 8 foreign keys with their stored delete rules, 7 triggers by name, `public.users` absent), the two upload caps and which layer refuses first, the SPA's dev-proxy limit, and the **load-bearing rulings** a change must not quietly undo. Every count is dated: if yours disagrees, yours is right |
| [RUNBOOK.md](RUNBOOK.md) | **You are running the repository, not changing it** -- written 2026-11-03 at `P6` row 2: the processes and the pids that really hold them (postgres 7480 as a service, `minio.exe` 6648, `kc.bat` 22696, backend **2724 on 8085**, vite 22504, geckodriver 7908, **8080 = pid 23880 NOT NoteNode, G3**), status first, `scripts/gate.sh` and what a green answer does NOT mean, the endpoint pair (`shapes.sh` 16 addresses, `smoke.sh` 13, the token recipe, `--save` against `--save`, newest pair `p5.2.x`), who may read SQL and **who alone may write it**, the tab read without touching it, the record habits (scratch numbers, the ledger, staging by path, reading the deletion column before staging), **a table of what does not exist** with its measurement, and the order a real stop goes through. Gotchas themselves live in `HANDOFF.md` (to G62) -- this file points at them |
| `P5-LOG.md` (deleted 2026-10-25) | Work that is finished is no longer described in the working documents, on your word "remove anything that is done, I don't want any bloat". The finished pieces (the date fixes, the note-title checks, the upload limits, the protected top of the tree) are in the commit history. The last version of the old record: `git show 0e8c0d8:docs/P5-LOG.md` |
| [P4-PLAN.md](P4-PLAN.md) | **You are working on P4 (splitting `Browse.vue`)** — the live work sheet: everything in it is still to do or still binding. **The resume block at the top is what a new session reads** (§J is gone, 2026-10-21 third pass). §A state measured today, §B the settled decisions (D4 … **D27**, **D-17**, the `client.test.ts` ruling — do not re-ask them), §C scope, §D conventions, §E the remaining steps in fixed order (**`2h`** → Stage 8), §F the exact gate + capture recipes (§F.6 = the no-browser Quasar render probe, G45/G46), §R the P4 rulebook, §I a pointer to `P4-LOG.md` + the list of step names |
| [P4-LOG.md](P4-LOG.md) | You want to know what the finished P4 phase changed. P4 is merged and tagged and nothing in it is left to do, so this file is short and plain: what the phase actually did, the decisions from it that still bind today, how the build hash checks work here, what the no-browser render check can and cannot prove, and where all the removed detail lives (the commit history, the previous version of the file, and `PHASE_RECORDS.md`) |
| [PHASE_RECORDS.md](PHASE_RECORDS.md) | You need a **closed** phase's record (P0 · P1 + P1.1 · P2 · P3, verbatim) or the **condensation ledger** — what was moved out of the live docs, and where it went |
| [../REPO_ANALYSIS.md](../REPO_ANALYSIS.md) | You want the audit: features, API map, data model, stack, every gap found, evidence |
| [SECRETS.md](SECRETS.md) | You need the credential inventory, the rotation checklist, and what is still in git history |
| [baseline/README.md](baseline/README.md) | You want to run/record the smoke baseline (HTTP + UI) used to prove "no regression" |
| [baseline/smoke-ui.md](baseline/smoke-ui.md) | You are about to test the app manually after a phase |
| `scripts/stack.sh`, `scripts/smoke.sh`, `scripts/shapes.sh` | You are running the harness itself: stack up/down, anonymous status codes, authenticated payload shapes (the three are described in `baseline/README.md`) |
| [../setup/README.md](../setup/README.md) | You are bootstrapping Postgres / Keycloak / MinIO or the backup flow |
| [../backend/README.md](../backend/README.md) | You are configuring or building the Spring Boot backend (`mvnw`) |

**NAMED, NOT RETYPED (G40):** the `P4-PLAN.md` row above still opens "You are working on P4" and still says
"everything in it is still to do or still binding". P4 is CLOSED, MERGED and TWICE TAGGED and every step in that file is
DONE; the row carries arrow and section-symbol characters, so this pass adds THIS line instead of editing that one. The
live work sheet from 2026-10-23 on is `P5-PLAN.md`.

**ADDED 2026-11-01, the two lines above left exactly as written:** P5 is CLOSED, SIGNED OFF and MERGED (`962fc58`, tag
`v0.3.5-p5-signoff` on `3f0ce20` inside it, `docs/P5-PLAN.md` section 7 and section 5's tail carry the record), so the
live work sheet from 2026-11-01 on is **`P5.1-PLAN.md`** and `P5-PLAN.md` is the record of a landed phase -- read it for
its rules (section 3), its commands (section 4) and its handover (section 6 row 10), not for unfinished P5 work.

**ADDED 2026-11-02 ~19:5x, the three paragraphs above left exactly as written:** **P5.1 is CLOSED, SIGNED OFF ON THE
WORD `a` AND MERGED** (`c3131e9`, `--no-ff` after a clean `git merge-tree` dry run, 57 commits / 99 files /
+12574 −924; tag `v0.4.0-p5.1-signoff` annotated on `4a42eb0` inside its second parent; 17 tags, none moved; 0 remotes),
so **`P5.1-PLAN.md` is now the record of a landed phase** -- read it for its rules (section 5), its commands (section 4),
its rulings (sections 22-30) and its handover (**section 30's rows 7 and 8**: the fifteen browser entries, and
`MinioService.fileExists` uncalled with `useMarkdownEditor.ts` at 314 lines), not for unfinished P5.1 work. **No
next-phase plan is written yet**: `MASTER_PLAN.md` sec 9.1's landing block names what is handed on and asks whether it
opens a `P5.2` or rides into sec 10 `P6` (whose `P6.1` Flyway row has been waiting on that answer since ASK 3 was
answered "keep applying `setup/sql` by the owner's hand"). `P4-PLAN.md` and `P5-PLAN.md` stay as they were written.

**ADDED 2026-11-02 ~20:1x, the four paragraphs above left exactly as they were written:** that last paragraph's "**No
next-phase plan is written yet**" is SUPERSEDED by a file that now exists, and the paragraph is left as written rather
than edited (the rule that has run since P4: a correction is written forward). **`P5.2-PLAN.md` is OPENED and is the
live work sheet from this pass on** -- 141 lines / 26 969 B, sections 0-8, six rows, twelve ASKS -- and the work it opens
with is what `P5.1` handed open as its rows 7 and 8: the fifteen browser entries as `P5.2` row 1, then the four unread
readings (row 2), then row 8's two leftovers (row 3) -- and **`P5.1-PLAN.md` is now the record of a CLOSED phase**: read it for its rules
(section 5), its commands (section 4), its rulings (sections 22-30), its landing (section 31) and the gate re-taken on
the merged tree (section 32), not for unfinished P5.1 work. `P4-PLAN.md`, `P5-PLAN.md` and `P5.1-PLAN.md` are left
exactly as each was written; `MASTER_PLAN.md` sec 9.1's `ADDED FORWARD 2026-11-02 ~20:1x` block carries the opening and
sec 10 `P6` is untouched by it.

**ADDED 2026-11-04 ~20:4x, the five paragraphs above left exactly as they were written:** **`P6` IS SIGNED OFF ON THE OWNER'S WORD "Ok sign off now" AND TAGGED `v0.5.0-p6-signoff`** -- annotated, on `5f77ea2`, **19** tags and none of the older 18 moved, 0 remotes, the record in `docs/P6-PLAN.md` sections 20 (the closing word "Close." on rows 1-5), 21 (the sign-off act) and 22 (the tag). The index row for `P6-PLAN.md` above was written at the opening on 2026-11-03 and is left exactly as written; its last sentence ("Everything in it is an ASK: nothing in it is built, ruled, applied, installed or closed") is **superseded** by this paragraph rather than edited, and five rows have in fact landed.

**SO `P6-PLAN.md` IS THE RECORD OF A HALF-LANDED, SIGNED-OFF, TAGGED PHASE.** Read it for what landed -- section 20's five closed rows: the local gate runner `scripts/gate.sh` (157 lines), `docs/RUNBOOK.md` (152) and `docs/ARCHITECTURE.md` (150) with `docs/CHANGELOG.md` ruled parked, the security rulings (the false "stateless" sentence corrected, CSRF ruled off with the personal-and-intranet scope written into the source, rate limiting and CORS-to-configuration ruled not needed, the correlation-id response header exposed), the observability ruling (`CorrelationIdFilter.java` 102 lines + config + 8 tests, actuator and JSON log encoding refused) and the two files cut to exactly the 250-line aim -- and for the sign-off act (section 21: seven gate exits 0 at 545 backend and 1004 frontend tests, the backend restarted onto Boot 4.1.2 + minio 9.0.4 as pid **35948** with the filter running live, and the fresh `p6.x` capture pair saved and compared with `p5.2.x` at **zero payload blocks and zero status codes moved**).

**AND READ ROWS 6, 7, 8 AND 9 AS OPEN AND UNASKED.** ASKS 25 (tests), 26 (Flyway -- blocked by ASK 3's standing ruling that `setup/sql` is applied by the owner's hand only), 27 (OpenAPI to typed client) and 28 (containers) have never been put, so none is ruled. **`P6`'s exit gate in `MASTER_PLAN.md` sec 10 and sec 16 is NOT met as written**: hosted CI does not exist here (**0** remotes, `.github` absent), `docker` is not on PATH, Flyway was not adopted, there is no typed client and no Testcontainers, backend service coverage has never been measured, and **17** frontend files plus **10** backend main files are still over the 250-line aim (tallest `src/features/search/useSearch.ts` **345**, `NoteService.java` **1049**). What `P6` changed for the next phase is the ground it stands on -- 4.1.2, minio 9.0.4, a gate runner every commit now owes, and two documents -- not its gate. Still named and still owed: `docs/CHANGELOG.md` (absent when re-measured 2026-11-04), the two `setup/sql` findings (`note_history.parent_notenode_id` with no foreign key at `setup/sql/createSchema.SQL:106, 141, 174`; `setup/sql/p5_29_attachmentOwner.SQL`, 17,849 bytes, `6700e77`, unapplied), and `docs/SECRETS.md` section 2's six rotation rows (heading line 40, rows 47-52). `P4-PLAN.md`, `P5-PLAN.md`, `P5.1-PLAN.md` and `P5.2-PLAN.md` are left exactly as each was written.


## Conventions

- Plans and audits are markdown tables, one row per fact, with the file/endpoint named as evidence.
- Every phase in `MASTER_PLAN.md` has an exit gate; a phase is not "done" until its gate passes.
- Behaviour-preserving phases (P3, P4) are validated against `baseline/`, never by eyeballing.
- **Docs are condensed, never trimmed blind.** When a working doc outgrows what a session can read,
  its completed half **moves to a record file** and the live doc keeps a pointer.
  Passes so far: `P4-PLAN.md` 900 → 294 and `HANDOFF.md` 624 → 156 (both condensed 2026-10-18, versions
  `git show a7202c3:docs/<file>`), then the same day the completed halves were **moved out** — `HANDOFF.md`
  46 → 33 KB and `P4-PLAN.md` 71 → 41 KB, the done content verbatim in `P4-LOG.md` + `PHASE_RECORDS.md`
  (before that move: `git show d4b5721:docs/<file>`), then `P4-PLAN.md` **1 671 → 479 lines / 214 → 57 KB** (condensed
  2026-10-21, third pass: the superseded resume blocks + the done-side narration out; ledger `PHASE_RECORDS.md` §2.3,
  before-version `git show 170e2ed:docs/P4-PLAN.md` + `logs/P4-PLAN.precondense-20261021c.md`), then `P4-LOG.md`
  **802 → 308 lines / 360 → 40 KB** (condensed 2026-10-23: rows that were up to 15 000 characters on ONE line, the
  per-rung hash-chain narration and the stale `P4-PLAN` §A measurement rows out; ledger `PHASE_RECORDS.md` §2.16,
  before-version `git show ad506f9:docs/P4-LOG.md` + `logs/P4-LOG.precondense-20261023a.md`); every move is listed in
  `PHASE_RECORDS.md` §2. Facts never live twice: the
  measurement belongs in `docs/baseline/`, the phase sign-off in `MASTER_PLAN` §4/§5/§6/§7.4, the
  gotchas in `HANDOFF` §1, the P4 step records in `P4-LOG` §1, the live plan in `P4-PLAN` §E. A pointer is not a
  second copy.
- **RE-MEASURED AT THE `P4-LOG.md` CONDENSE CLOSE (2026-10-23, G40), stated here rather than retyped into the line
  above it:** that line carries arrow characters, so editing it would put non-ascii on a MODIFIED line for no gain --
  the same rule `HANDOFF.md` sec 0.1's Tags row follows. The condensed file measures **323 lines / 42 316 B**
  (`grep -c ''` and `wc -c` on the file the pass left, re-read off the committed blob in `logs/p5_c0_sizes.txt`), not 308. Removals measured off the pre-condense copy
  (`logs/P4-LOG.precondense-20261023a.md`, 360 410 B = `git show ad506f9:docs/P4-LOG.md` byte for byte): old sec 1
  rows 90-137 = 243 698 B in 48 rows, longest single line 14 825 characters; sec 2 141-153 = 2 586 B; sec 3 155-169 =
  5 621 B; sec 5 342-756 = 52 480 B; sec 6 259-300 = 8 479 B; sec 7 789-802 = 5 023 B; old sec 0 18-79 = 13 997 B.
- Never write a count, a pid or a hash into a doc as if it were still true later (gotcha **G40**):
  re-measure it.

---

**ADDED FORWARD 2026-11-03 ~21:3x -- the `P5.2` LANDING POINTER (the index row above is left exactly as it was written).**

The index row for `P5.2-PLAN.md` was written 2026-11-02 at the phase's opening and closes with "**Everything in it is an ASK: nothing in it is built, ruled, applied or closed**". That sentence is now history. By the rule at the top of this file it is named here rather than edited there.

As of 2026-11-03 `P5.2` is **signed off and tagged**: `v0.4.1-p5.2-signoff`, annotated, on `fbeeb81`, 18 tags and none of the older ones moved. Its **six rows are closed** on the owner's word, its **four browser readings (A, B, C, D) are taken** in the owner's own tabs with both logins typed by the owner, its **twelve numbered ASKS plus the three that came after them are answered**, and its gates and a fresh capture pair (`p5.2.x`, sixteen blocks, **moved blocks zero** against `p5.1merged`) are on file.

The facts are not repeated here -- **facts never live twice**: the sign-off block is in `MASTER_PLAN.md` sec 9.1's `ADDED FORWARD` block; the measurements are in `docs/baseline/`; the step-by-step record is `docs/P5.2-PLAN.md` sections 9-32 and the ruling ledger it points at. `docs/P5.2-PLAN.md` is now read as the record of a landed phase -- its rules (section 5), its commands (section 4) and its named leftovers (section 8 and the findings named along sections 13-32) still apply to the next phase. **`docs/P5.1-PLAN.md` stays as it was written; `docs/P5-PLAN.md` stays as it was written; `docs/P4-PLAN.md` stays as it was written.**

**Nothing of `P6` (sec 10) is opened, moved or scheduled by this landing.** The next entry opens only on the owner's word.

**ADDED FORWARD 2026-11-03 ~22:0x -- `P6` IS OPENED, ON THE OWNER'S WORD.** The sentence above stands as it was written: the landing act opened nothing. `P6` was opened at the next word -- ASK 19 ("open `MASTER_PLAN` sec 10 `P6`, or take up the named leftovers first") answered **`A`** -- and its opening plan is **`docs/P6-PLAN.md`**, written before any of its code, three docs paths staged by path (`docs/P6-PLAN.md` new, `docs/MASTER_PLAN.md` and this file each appended forward), no code, no gate owed.

`docs/P6-PLAN.md` is read as an opening: **nine rows and nine ASKS (20-28)**, every one with its cost measured at the opening stop, **nothing built, installed, ruled, applied or closed**. Two things it measures rather than asserts are worth knowing before any P6 commit: **this machine has no Docker and 0 remotes**, and **`~/.m2` / `node_modules` do not hold springdoc, actuator, flyway-core, a Testcontainers module, Playwright or `openapi-typescript`** -- so six of sec 10's eight items need a dependency fetch, and a fetch is its own ask. `docs/MASTER_PLAN.md` sec 10's own table is left exactly as written; the four sentences in it that today's measurement contradicts are named in `docs/P6-PLAN.md` section 8 and in `docs/MASTER_PLAN.md`'s own ADDED FORWARD block above the table. The `P5.2` landing pointer above stands, and `v0.4.1-p5.2-signoff` remains where `P5.2` stands.

**ADDED FORWARD 2026-11-04 ~22:3x -- `P7` IS OPENED, ON THE OWNER'S WORD "Open P7".** The sentence above stands exactly as it was written ("Nothing of `P6` (sec 10) is opened, moved or scheduled by this landing"): the landing act opened nothing, `P6` opened at the next word, and `P7` opens at this one. `docs/P7-PLAN.md` is its opening plan, written **before any of its code** in the shape `P5`, `P5.1`, `P5.2` and `P6` used -- section 0 the resume point with every number re-read at this stop (repo and tags, the gate records read as records, the native stack, the live constraint map re-taken, the **1,908**-line editor folder, the **23,816 KB** of local Vditor assets, the `unpkg.com` literal baked into the built bundle, the applied `vditor+3.11.3.patch`, the absent tools), section 1 the purpose in one sentence, section 2 **six rows** with the ground each was measured on, section 3 **ASK 39 ... ASK 44** each with its measured cost and a recommendation attached, sections 4-8 the commands, the carried rules, what the phase may not do alone, when it can be called finished, and what is named so it is not re-opened. **Everything in it is an ASK: nothing in it is built, ruled, applied, installed, purchased or closed.**

**TWO SENTENCES ELSEWHERE IN `docs/` ARE MEASURED FALSE AT THIS OPENING AND ARE NAMED, NOT EDITED**: `MASTER_PLAN` sec 11 `P7.3`'s "today the patch is silently ignored" (the patch **is** applied -- 4 of its 4 added lines are present in `node_modules/vditor/dist/index.css`), and `P7.5`'s "8.6.0 -> 9.0.3" (the pom holds **9.0.4**, landed in `P6`). The forward block carrying the full readings sits at the end of `docs/MASTER_PLAN.md`.


**ADDED FORWARD 2026-11-05 -- the `P7` LANDING POINTER (the `P7` opening paragraphs above are left exactly as they were written, including the 2026-11-04 sentence "Everything in it is an ASK: nothing in it is built, ruled, applied, installed, purchased or closed"; that sentence is now history and is named here rather than edited there).**

As of 2026-11-05 `P7` is **signed off on the owner's own words -- "Ok sign-off, external CDN is more tricky to do"** -- and **tagged**: **`v0.6.0-p7-signoff`**, annotated, on **`a6f7ed4`**, **20** tags standing with **none of the older 19 moved, renamed or deleted**, and **0 remotes** so nothing is pushed anywhere. Its row board is **CLOSED 1, 2, 3, 4, 5; PARKED 6**: the editor's helper files vendored and version-locked, the old editor patch and its mechanism removed, the editor at **4.0.1** matching the vendor's published bytes, attachments written through this stack's own object store on `:9000`, and the `/api` prefix closed as accepted-as-is because the host that would need it does not exist on this machine. Its receipt gate is **`logs/gate/20261105-180331`**: `GATE GREEN`, seven exits 0, backend **579** tests, frontend **50 files / 1004 tests**, dist **538 of 538 OK**, list hash **identical** to `logs/gate/20261105-113045`.

The facts are not repeated here -- **facts never live twice**: the sign-off block is in `docs/MASTER_PLAN.md`'s `ADDED FORWARD 2026-11-05` block at the end of that file; the step-by-step record is **`docs/P7-PLAN.md` sections 9-39** and the ruling ledger it points at; every measurement quoted at the tag is in the tag message, the plan sections and the gate records. **`ASK 1-88` are consumed or answered; `ASK 89` is the next free number.**

**`docs/P7-PLAN.md` is now read as the record of a landed, signed-off, tagged phase.** Its rules, its commands, and the findings named along its sections still apply to whatever comes next -- and **`ROW 6`'s park, with its five triggers, is the one row of this phase a later session may re-open only on the owner's word**, its checker `scripts/cdn-audit.py` left answering `exit 1` by design rather than relaxed to a green.

**Nothing of any next phase is opened, moved or scheduled by this landing.** The next entry in `MASTER_PLAN` opens only on the owner's word.
