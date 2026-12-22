# Documentation index

Rewritten minimal on the owner's word of 22 Nov 2026 ("commit. Update the README.md"), the same treatment `docs/ARCHITECTURE.md` got at `2129d41` and `docs/MASTER_PLAN.md` got at `d1e37c2`. The 256-line / 62,325 B version this replaces -- index rows for eight files that have since left the tree, a Conventions block, the `ASK 217` public-shelf block and its three citation re-takes -- stands whole at `docs/README.md` in commit `d1e37c2` and returns byte for byte with `git checkout d1e37c2 -- docs/README.md`.

**This index names each document and when to open it. It does not repeat what any of them measured -- facts live once.** Every line count below was taken by `wc -l` on 22 Nov 2026; re-take it, never inherit it.

## 1. The shelf -- 12 files

| File | Lines | Open it when... |
|---|---|---|
| `STATE.md` | 104 | **A session was interrupted -- start here.** The resume point: repo state, what the last session did, what is ordered and not done, whose hand holds each open item, what a frontend edit owes, plus section 8 -- the rulings taken after the file was re-taken, appended as new blocks, 0 committed line rewritten, and section 10 -- Spring Boot 4.2.0 landed on the owner's word, 24 Nov 2026. Re-taken 22 Nov 2026 23:1x; the previous resume point reads whole at `git show faa3139:docs/STATE.md` |
| `MASTER_PLAN.md` | 100 | You want the plan: P0-P8 all closed and tagged, how a phase lands, the rules a next phase runs under, the rulings a change may not quietly undo, the landed / NOT DOING / DITCHED / DEFERRED product rows, and what is still open |
| `ARCHITECTURE.md` | 96 | You want the shape as it is: the two halves and their non-overlapping ports, the address map read off the 11 controllers, the layer path with the guard order, identity and the session cookie, the 9 tables, the two upload caps, and the section on what this application does not have |
| `RUNBOOK.md` | 93 | You are **running** the repository, not changing it: the processes and who owns them, status first, `scripts/gate.sh` and what a green answer does NOT mean, the endpoint pair, who may read SQL and who alone may write it, the record habits |
| `RUN-EVERYTHING.md` | 87 | You cloned this repository and want the price of each command before running one -- what runs offline, what needs this box's stack, what needs the owner's own hand |
| `DEPLOY-PLAN.md` | 91 | You are working the container half (`deploy/`, `scripts/deploy.sh`, `deploy/nginx.conf`, the two port sets, the 2 h session) or the browser harness. Rewritten minimal 22 Nov 2026; its 643-line version reads whole at `git show 494ed61:docs/DEPLOY-PLAN.md` |
| `DB-SECURITY-PLAN.md` | 72 | You want the database-role question: what the runtime role may and may not do, the target shape (that role holds 0 `DELETE`), what already landed, and what still waits on the owner |
| `SPRINGBOOT-42-MIGRATION-PLAN.md` | 273 | You want the Spring Boot 4.1.2 -> 4.2.0 migration worked: what the bump moves (read off Boot's own BOMs) and what it leaves alone, the hole in the offline gate (0 `@SpringBootTest`, 0 persistence unit outside the two container classes), the measured red answer of 22 Nov 2026 -- 926 tests, **83 failures, one cause**: Framework 7.1.0 no longer writes `instance` in the error body; section 10 (24 Nov) prints the 400 / 401 / 403 / 405 bodies side by side at both versions and names the two `spring-webmvc` classes that stopped stamping it; section 11 (24 Nov) lands route (b) -- one `ApiProblemAdvice` override, gate green 7 of 7 with 926 backend tests, the bump standing in the tree |
| `SECRETS.md` | 124 | You need the credential inventory, where each credential lives today, and the rotation checklist -- **5 of its 6 rows still open**. Rewritten minimal 22 Nov 2026; its 171-line version reads whole at `git show 765d0e3:docs/SECRETS.md` |
| `RULING-LEDGER-2026-11-06.md` | 3,415 | You need **one** ruling, read in its order. Nobody reads this shelf end to end and it is not meant to be |
| `VDITOR-FEATURES.md` | 170 | You want the editor's behaviour read off the installed `vditor` 4.0.1 source instead of off vditor's own documentation: what this app actually turns on, the shortcut behind it, the issues found, a `file:line` beside every claim, and the owner's two rulings of 22 Nov 2026 -- vditor is an outside project, its bugs are notes here (F1 closed), and vditor's localStorage cache stays as it is (F6 closed). Rewritten minimal 22 Nov 2026; its 208-line version reads whole at `git show 871f966:docs/VDITOR-FEATURES.md` |
| `VDITOR-TABLES.md` | 112 | The same reading for tables -- the 26 shortcuts, the saved-markdown shape measured against the shipped parser, findings T1-T9, and what 0 fix this file applies. Rewritten minimal 22 Nov 2026; its 143-line version reads whole at `git show 611a421:docs/VDITOR-TABLES.md` |
| `README.md` | -- | You are looking for which of the above to open |

## 2. The other shelves

- **`docs/baseline/` -- 113 tracked files.** `README.md` how to run and record a capture, `smoke-ui.md` the manual walk, **111** `*.txt` status and payload-shape captures. A capture is the proof behind any claim of "no regression".
- **`docs/api/openapi.json`** -- the committed spec, **36 paths / 27 schemas** re-taken at this stop. Its generated client is `frontend/notenode-app/src/api/generated/api-types.ts`; `scripts/api-contract.sh` refreshes the pair, and a backend test pins that the spec still names every operation the controllers declare.
- **Root `README.md`** (266 lines), `backend/README.md`, `setup/README.md`, `deploy/README.md`, `setup/dumps/README.md` -- how to build and bootstrap each half. **Named, not repaired:** the root file's own Docs table still points at `docs/CHANGELOG.md` and `docs/HANDOFF.md`, both removed 22 Nov 2026.
- **`scripts/`** -- `gate.sh` `stack.sh` `deploy.sh` `preflight.sh` `smoke.sh` `shapes.sh` `osv-scan.py` `schema-freshness.py` `cdn-audit.py` `sync-vditor-assets.sh` `api-contract.sh`.

## 3. Conventions a docs pass follows

- **Facts live once.** A pointer is not a second copy. A measurement belongs in `docs/baseline/` or in a gate record, not retyped into three documents.
- **A phase is done when its exit gate passes** (`MASTER_PLAN.md` section 3), and behaviour-preserving work is proved against `docs/baseline/`, never by eyeballing.
- **Never write a count, a pid or a hash into a doc as if it stayed true later** (gotcha **G40**). Take it by command and date it.
- **A docs cut is the owner's word.** Files leave by soft delete, 0 byte purged, and the commit holding each whole version is named in section 4.
- **Rewriting committed text is his naming too**; otherwise new text goes beside the old line. This file, `ARCHITECTURE.md`, `MASTER_PLAN.md`, `DEPLOY-PLAN.md` and `DB-SECURITY-PLAN.md` were each rewritten because he named that one file.
- ASCII in new text, 0 CR. Stage by path, never `-A`. A docs-only commit owes 0 gate run (`grep -c docs scripts/gate.sh` answers **0**).

## 4. What left the tree, and where it reads whole

`git show <commit>^:docs/<name>` prints it, `git checkout <commit>^ -- docs/<name>` brings it back. 0 byte purged, so 0 of this is lost. The eight removed 22 Nov 2026 are the docs cut `docs/STATE.md` section 2 lists.

| Path | Lines | Left at | Why it left |
|---|---|---|---|
| `PUBLISH-PLAN.md` | 1,636 | `a5cb2d1` | its rows PB1-PB5 landed |
| `HANDOFF.md` | 704 | `a5cb2d1` | the gotchas and the resume point moved out of it first, then it went |
| `P6-E2E-PLAN.md` | 203 | `a5cb2d1` | the harness it opened runs from `frontend/notenode-app/e2e/` |
| `P6-PLAN.md` | 712 | `d4d3508` | `P6` is closed and tagged (`v0.5.0-p6-signoff`) |
| `P7-PLAN.md` | 747 | `d4d3508` | `P7` is closed and tagged (`v0.6.0-p7-signoff`) |
| `PHASE_RECORDS.md` | 715 | `2b152bc` | the closed-phase records it held |
| `LEFTOVERS-PLAN.md` | 511 | `ec59f15` | the `L1`-`L16` queue it opened |
| `CHANGELOG.md` | 392 | `ac411d6` | removed by his word. Every tag still stands and its annotation carries its own entry |
| `P8-PLAN.md` | 1,301 | `44d3614` | `P8` closed and tagged, four tags |
| `P5-PLAN.md` | 6,273 | `fd59e0d` | the five closed-and-tagged phase records, in one act |
| `P5.1-PLAN.md` | 2,709 | `fd59e0d` | same act |
| `P5.2-PLAN.md` | 751 | `fd59e0d` | same act |
| `P4-PLAN.md` | 1,074 | `fd59e0d` | same act |
| `P4-LOG.md` | 93 | `fd59e0d` | same act |
| `P5-ITEM26-STOP-20261101-1550.md` | -- | `11e30c7` | the item-26 stop-record family, removed with `fcc30d8` |

Ask numbering is the owner's alone. The highest number named in a tracked `docs/` file today is **`ASK 234`** (`grep -rhoE 'ASK [0-9]+' docs/*.md`).

## 5. THE SECTION 1 ROW COUNTS, RE-TAKEN 26 Nov 2026 18:4x AT THE OWNER'S WORD -- 0 ROW OF SECTION 1 EDITED, THIS BLOCK SAYS WHAT THE SHELF MEASURES TODAY

Section 1's table measured the shelf on 22 Nov 2026 and every row tells the reader to re-take it. Re-taken by `wc -l` at this stop. The rows stand as committed; this block is what a reader should hold in mind beside them.

| File | Section 1 says | Today | What moved |
|---|---|---|---|
| `STATE.md` | 104 | **433** | sections 30 to 45 appended since that row was written -- the file now runs to section **45**, so its row's "section 8 ... section 10" is 0 longer the whole tail |
| `DEPLOY-PLAN.md` | 91 | **197** | sections 12 to 20: the `KC_HOSTNAME` address default, the two `deploy.sh` build verbs, the sync marker kept out of the image, the Postgres 16 reading, the image carrying 0 ignored dev file, the access-log window, and the three `0.0.0.0` doors probed across a network boundary and ruled **HELD** |
| `DB-SECURITY-PLAN.md` | 72 | **196** | sections 11 to 19, ending with the native wide-role matrix read by the owner's own `psql` on 5432 (14 rows printed, the census line answering 0) |
| `MASTER_PLAN.md` | 100 | **111** | section 8 (25 Nov), correcting section 6 rows `:86`, `:87`, `:88` and `:91` forward |
| `SECRETS.md` | 124 | **134** | 10 lines added since the row was taken; 0 cause chased here |
| `SPRINGBOOT-42-MIGRATION-PLAN.md` | 273 | **284** | 11 lines added since the row was taken; 0 cause chased here |
| `ARCHITECTURE.md` `RUNBOOK.md` `RUN-EVERYTHING.md` `VDITOR-FEATURES.md` `VDITOR-TABLES.md` `RULING-LEDGER-2026-11-06.md` | 96, 93, 87, 170, 112, 3,415 | **96, 93, 87, 170, 112, 3,415** | exact today |

- **The shelf is 13 `.md` files**: the 12 of section 1's rows plus this index. `docs/api/openapi.json` re-taken at this stop: **36 paths / 27 schemas**. `docs/baseline/`: **113** tracked files, **111** of them `.txt`.
- **The reading ladder lives in the root `README.md`, 0 copy here.** Re-ordered 26 Nov 2026 at the owner's word: it now opens with **Start here** at `:24` and the quickstart at `:54`, and Start here carries the five facts a newcomer otherwise learns the hard way plus a 5-level order for this shelf. The audit and the two landed variants (B then E) are `docs/STATE.md` sections 45 and 46.
- **Ask numbering stays the owner's alone.** Section 4's last line claims the highest ASK number named in a tracked `docs/` file is **`ASK 234`**, taken 22 Nov 2026. Re-run at this stop, `grep -rhoE 'ASK [0-9]+' docs/*.md` answers **302** (with `300` beside it), which matches what `docs/MASTER_PLAN.md` section 6 says about the git log. The 22 Nov line stands as committed; this line is the re-take.

- **THE ONE NUMBER THAT MOVED WHILE THIS SECTION WAS BEING WRITTEN.** The `STATE.md` row above reads **433** / sections to 45, which is what `wc -l` answered when the count was taken; appending this file's own re-take block and then the record block for it took `docs/STATE.md` to **444** lines / **46** sections at the same commit. The row stands as measured; this line says the number moved under it, and `wc -l docs/STATE.md` is the only way to know today's value (gotcha G40).

- **`P8-PLAN.md` IS BACK IN THE TREE, 19 DEC 2026, ON THE OWNER'S ORDERED WORD ABOUT `REMAINS` ROW 2i -- AND THE ROW AT `:55` STANDS EXACTLY AS COMMITTED.** That row (`1,301` lines, `44d3614`, "`P8` closed and tagged, four tags") is a tombstone and 0 line of it was edited; this correction lives in new text at this file's tail. The plan was restored 19 Dec 2026 byte-exact from `git show 44d3614^:docs/P8-PLAN.md` (blob `8dbbc22c1e714736abacf26494b878547e783da3`, `cmp` IDENTICAL to the `git show 94821af:docs/P8-PLAN.md` that `docs/MASTER_PLAN.md:99` cites, both 1,301 lines / 1,189,444 B) and now measures 1,309 lines, its own new section 132 recording the act at its tail. WHY: the 19 Nov removal was a CLEANUP on his word VERBATIM "Ok can you cleanup P8-PLAN.md?" and not a ruling that the plan's content was closed, absorbed or superseded -- so the file comes back whole rather than a pointer map being written elsewhere. Census re-taken at this stop: before 131 tracked files / 396 lines naming `P8-PLAN` (132 and 397 counting `HANDOFF.md`), after 132 / 629 (133 and 630 counting `HANDOFF.md`). 0 pointer was rewritten anywhere; the `git show` route at `docs/MASTER_PLAN.md:99` and this file's `:55` row both stand as committed.
- **THE CENSUS FIGURE IN THE BULLET ABOVE IS RE-TAKEN IN NEW TEXT, 19 DEC 2026.** It reads 132 files / 629 lines (132 and 630 counting HANDOFF.md); that was measured before this bullet existed. Re-taken by command after both new-text blocks landed: 132 tracked files (133 counting HANDOFF.md) and 632 lines naming P8-PLAN (633 counting HANDOFF.md). Line counts re-taken too: docs/P8-PLAN.md stands at 1,310 lines today (1,309 as committed at b2d233b) and this file at 86 (85 as committed there). The row at :55 and commit b2d233b stand exactly as committed.
- **THE "TODAY" FIGURES OF SECTION 5 AND OF THE 19 DEC BULLETS, RE-TAKEN 22 DEC 2026 AT THE OWNER'S ORDER -- 0 LINE OF ANY BLOCK ABOVE EDITED; THIS BLOCK IS THE RE-TAKE.** Section 5's table measured 26 Nov 2026 and every row tells the reader to re-take it. Live at this stop, by `wc -l` and the commands named: `docs/STATE.md` **583** lines running to section **53** (the 26 Nov block says 444 / 46, and its own "THE ONE NUMBER THAT MOVED" line already warned the figure moves); `docs/DB-SECURITY-PLAN.md` **209** (says 196); the ledger **3,445** (says 3,415); the root `README.md` **344** lines (section 2 says 266); `docs/P8-PLAN.md` **1,347** (the 19 Dec bullet says 1,310); and the shelf is **14** `.md` files, not 13 -- `P8-PLAN.md`, restored 19 Dec, is the fourteenth. Re-taken and still exact: `DEPLOY-PLAN.md` 197, `MASTER_PLAN.md` 111, `SECRETS.md` 134, `SPRINGBOOT-42-MIGRATION-PLAN.md` 284, `ARCHITECTURE.md` 96, `RUN-EVERYTHING.md` 87, `VDITOR-FEATURES.md` 170, `VDITOR-TABLES.md` 112, `docs/baseline/` 113 tracked / 111 `.txt`, `docs/api/openapi.json` 36 paths / 27 schemas, and the ASK re-take answering **302**. Two self-referential moves, named the way section 5 names its own: `RUNBOOK.md`'s 93 grows today -- it carries its own re-take block (section 11) appended the same day -- and this file stood at 86 as the 19 Dec bullet measured it and stands higher as this bullet lands. `wc -l` on each file is the only way to know today's value; no count in this index is inherited (gotcha G40). The 19 Dec census bullets (132 tracked files / 632 lines naming P8-PLAN) are a dated record of that stop's act and stand as committed; not re-taken here.
- **THE DANGLING-CITATION SWEEP OF THE 22 NOV REMOVALS, ORDERED AND TAKEN 22 DEC 2026 -- 0 LINE OF ANY BLOCK ABOVE EDITED; THIS BULLET IS THE BLOCK.** The owner ordered the sweep of `docs/MASTER_PLAN.md:91` ("Mine if he orders it"). Measured today, `grep -c` over `docs/*.md` (baseline excluded): **240** lines name `CHANGELOG.md` (180 outside the ledger), **165** name `LEFTOVERS-PLAN.md` (62 outside), **7** name `PHASE_RECORDS.md`. The movement on the two big names since the 25 Nov figures (`docs/MASTER_PLAN.md:108`: 68 / 107 / 5) is this shelf's own `P8-PLAN.md` restoration of 19 Dec -- 170 + 56 lines, now under its section 134 -- beside rewrites elsewhere. All three left 22 Nov 2026 on his word: `ac411d6` (CHANGELOG, 392 lines), `ec59f15` (LEFTOVERS-PLAN, 511), `2b152bc` (PHASE_RECORDS, 715); section 4's table at `:52`-`:54` above is the deletion record itself, and each file reads whole with `git show <removal-commit>^:docs/<name>`. What a reader uses instead: the tag annotations for CHANGELOG entries (any entry re-derivable by `git log --oneline <older-tag>..<newer-tag>`), `ec59f15`'s own body for the final `L1`-`L16` board with the live rows in `MASTER_PLAN.md` section 6, and `MASTER_PLAN.md` section 7 for the phase records. The `:29` bullet above says the root `README.md`'s Docs table "still points at" `docs/CHANGELOG.md` and `docs/HANDOFF.md`: that was the 22 Nov record of the cut, and the table was re-pointed the same day (root `README.md:286`) -- the bullet stands as committed, this line says what is true now. The rest of the hits are named, 0 edit owed: `RUNBOOK.md:87` and `ARCHITECTURE.md:96` already record the deletions accurately; `VDITOR-FEATURES.md:5` / `VDITOR-TABLES.md:7` are false positives (vditor's own package ships 0 CHANGELOG); the ledger (60 + 103 lines) and `docs/baseline/README.md:356` are read-only by house rule. Blocks landed: `MASTER_PLAN.md` section 9, `P8-PLAN.md` section 134, `STATE.md` section 54, this bullet.
