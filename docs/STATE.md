# STATE -- the resume point. Written 22 Nov 2026 17:5x; sections 1-3 and 5-6 re-taken at the stop after `36696a9`.

Every number here was re-taken by command at this stop. Re-take one before you lean on it: a number is only as true as the command that took it, and 0 number is inherited.

## 1. The repo, taken by command

HEAD `36696a9` at **1,395** commits (the count before the commit this act makes). `git status --porcelain -uall` **0 lines** before this write. Tags **24**, **0** at HEAD (newest `v0.7.3-doc-review-and-pins`, **135** commits after it). Remotes **0**. Branches **13**. Tracked files **616**. Under `docs/` **126** tracked files = **12** top-level `.md` (**each one's length is printed in `docs/README.md` section 1**) + **111** `baseline/*.txt` (**4,092** lines) + `api/openapi.json` (51,378 B). `logs/gate` **159** folders, newest `20261122-224502` (GATE GREEN, 5 frontend runs / 0 failed, vitest 1,295 passed, dist 538 of 538 OK, list hash `78876f7a1f6654e215df2bb6ea2c33d3e77fece552a8337afc2b593b3420012e`). Scratch: `ls -d /c/msys64/tmp/p8_r*` and `ls /c/msys64/tmp/p5_r*` both answer **0 files** -- the scratch families are gone from disk, 0 act by this hand.

## 2. What this session did -- the cut first: 6 commits, 8 paths out, 1 rewritten

| Commit | What left | Lines out |
|---|---|---|
| `a5cb2d1` | `docs/PUBLISH-PLAN.md` 1,636 / `docs/HANDOFF.md` 704 / `docs/P6-E2E-PLAN.md` 203 | 2,543 |
| `d4d3508` | `docs/P6-PLAN.md` 712 / `docs/P7-PLAN.md` 747 | 1,459 |
| `2b152bc` | `docs/PHASE_RECORDS.md` 715 | 715 |
| `ec59f15` | `docs/LEFTOVERS-PLAN.md` 511 | 511 |
| `ac411d6` | `docs/CHANGELOG.md` 392 | 392 |
| `2129d41` | `docs/ARCHITECTURE.md` REWRITTEN 271 / 41,940 B -> **96 lines / 12,366 B** | 238 out, 63 in |

**5,620 lines out. `docs/*.md` went 21 files / 12,775 lines -> 13 files / 6,980 lines.** 0 byte purged -- every removed file reads byte for byte in the commit named above it and returns by `git checkout <commit> -- docs/<name>` (`PUBLISH-PLAN`, `HANDOFF` and `P6-E2E-PLAN` last stand at `6f8a186`). 0 gate owed and 0 taken by any of it (`grep -c 'docs' scripts/gate.sh` answers **0**), 0 Playwright run, 0 code path, 0 test path touched.

## 3. DONE -- 7 rewrites and 5 removals, every one ordered by name

Each was one named file he ordered, each staged by its own path. "Was" is read out of the commit before the rewrite; "Now" is `wc -l` at this stop. **`2129d41..HEAD` answers 16 commits.**

| Rewritten | Was (lines / B) | Now (lines) | Commit |
|---|---|---|---|
| `docs/ARCHITECTURE.md` | 271 / 41,940 | **96** (one line re-worded later at `35bc840`) | `2129d41` |
| `docs/MASTER_PLAN.md` | 1,122 / 181,293 | **100** | `d1e37c2` |
| `docs/README.md` | 256 / 62,325 | **62** | `494ed61` |
| `docs/DEPLOY-PLAN.md` | 643 / 386,260 | **91** | `63e2c86`, `cbc3d4e`, `df4d8e5` |
| `docs/DB-SECURITY-PLAN.md` | 118 / 33,825 | **63** | `aabac1e`, `7144084`, `fc2a99c` |
| `docs/RUN-EVERYTHING.md` | 163 / 18,039 | **87** | `278e49d` |
| `docs/RUNBOOK.md` | 239 (at `a575c6d`) | **93** | `36696a9` |

Beside the rewrites, in the order they landed: root `README.md` two sentences (`0d98aef`), `docs/ARCHITECTURE.md` section 10 fixed (`35bc840`), the drifted citations answered where they stand (`6f85279`, `a575c6d`), and `docs/README.md`'s own index rows re-pinned each time a rewrite moved a length.

Facts live once, and none of these six repeats another: shape and numbers -> `docs/ARCHITECTURE.md`; recipes and who holds each door -> `docs/RUNBOOK.md`; credentials and the rotation checklist -> `docs/SECRETS.md`; the container half -> `docs/DEPLOY-PLAN.md`; the runtime database role -> `docs/DB-SECURITY-PLAN.md`; the phase board, the tags and how a phase lands (`git merge --no-ff` after a `git merge-tree --write-tree` dry run, so a phase revert is one `git revert -m 1 <merge>`) -> `docs/MASTER_PLAN.md`.

## 4. The container side, whose hand read it

* **Re-taken by this hand at this stop, from tracked files:** `deploy/compose.yaml` 726 lines, **6** services (`postgres` `silo` `keycloak_db` `keycloak` `frontend_host` `backend`) and **4** named volumes, **7** `profiles:` lines, **6** `healthcheck:` blocks; `scripts/deploy.sh` 373 lines and **10** verbs (`status` `up` `down` `up-host` `down-host` `up-backend` `recreate-backend` `stop-backend` `down-backend` `seed`). The full file table, the images, the port variables and the probe live in `docs/DEPLOY-PLAN.md` section 1 -- 0 copy of them sits here.
* **Carried, NOT re-taken here, and unread by this hand:** everything the container itself answers. `podman` and `docker` are on no PATH this shell reaches, so the **6 containers all (healthy)**, the **5** volumes (4 named + 1 anonymous), the **5** image sizes (565 / 477 / 89.4 / 459 / 170 MB), the Keycloak image `26.8.2`, the native object store's **28** entries and the `e81242ef...` volume id are the 22 Nov 17:5x reading, kept as the record of that stop. `podman ps` is his half (through `wsl.exe -d Ubuntu`), not a read this hand can take.

## 5. Open items, whose hand named

**His alone:** every login; all `setup/sql`, any `psql`, both live databases (the harness's own scratch rows `ZZ E2E Note` and `ZZ E2E Guard` stand delete-marked and `ZZ E2E Note` grows one marker per run); the Keycloak rotation and the `KC_DB_PASSWORD` row; the Keycloak realm export (`setup/dumps/kc-export` empty); the `users` table ruling; the two object-store keys and the weak database passwords; `chrome-installed` (it opens his own Chrome); tags / branches / merges / pushes / publishing. **Mine if ordered:** anything else that is a docs or code edit. **The docs cut is landed -- 0 rewrite is pending.** What is left in this house, in the order a reader would take it:

* **Docs still long:** `docs/VDITOR-FEATURES.md` **148** and `docs/SECRETS.md` **117** (both rewritten minimal 22 Nov 2026 22:5x / 23:0x, from 208 and 171; the old text reads whole at `git show 871f966:docs/VDITOR-FEATURES.md` and `git show 765d0e3:docs/SECRETS.md`)and `docs/VDITOR-TABLES.md` **112** (rewritten minimal 22 Nov 2026 23:2x, from 143; `git show 611a421:docs/VDITOR-TABLES.md`) (then `docs/RULING-LEDGER-2026-11-06.md` **3,415**, pure history, awaiting his word -- see section 6). Every other top-level `docs/*.md` stands at or below 100.
* **Open in `docs/DB-SECURITY-PLAN.md` section 4:** the live census on both databases (`psql`, his hand); `deploy/compose.yaml:613` defaulting `NOTENODE_DB_USER` to `notenode`, the role that HOLDS DELETE; `setup/sql/user.SQL:21` re-widening `notenode` forward; the unfiltered `note_attachment` read at `NoteAttachmentRepository.java:135-136` and `:141-142`; 0 `notenode_app` **rotation** row in `docs/SECRETS.md` (the name is inventoried in its section 1, the row is owed); `L4` Flyway deferred.
* **Open in `docs/DEPLOY-PLAN.md` section 8:** the literal `KC_PUBLIC_HOST` IP at `compose.yaml:313`; `podman-compose` unable to build `frontend_host` here and `deploy.sh` carrying 0 build verb; the served `dist/vditor/.p7-vditor-sync.stamp`; Postgres 16-vs-17 (`pg_restore` absent from this PATH); the backend image carrying the ignored dev file; the unexplained 404-then-200 window in the host access log.
* **Unasked code decision:** the `focus()`-then-read-back caret route in `noteSave.spec.ts` (`:490-491`, `:1318-1319`), recommendation LEAVE.

**Ruled already, 0 re-ask:** container half writes the stack's copy database, native half writes his own; `down-backend` refused; CSRF off; soft delete only, no purge path; personal and intranet use only; setup/sql by his hand; 403 before 404; the 250-line aim is not a limit.

## 6. Findings named, 0 repaired

* **Citations aimed at files that left or were rewritten, re-taken 22 Nov at the stop after `fc2a99c`** (`grep -rh` over `docs/`, whole-line counts): `PHASE_RECORDS` **8** lines in **6** files, `LEFTOVERS-PLAN` **108** lines in **5** files, `CHANGELOG` **68** lines in **7** files. **The line-number aims at the two rewritten plans have fallen to 4 mentions on 2 lines** -- `frontend/notenode-app/README.md:89` and `:93` naming `docs/DEPLOY-PLAN.md:482`, and this bullet naming `docs/DEPLOY-PLAN.md:445` and `docs/DB-SECURITY-PLAN.md:92`. Every aim `docs/RUNBOOK.md` used to carry (its old `:167`, `:190`, `:211`, `:229`) left with the sections its rewrite cut, and the answers those four lines needed now stand inside that rewrite, in its section 10. **A line that NAMES a drifted aim while mapping it is not itself an aim** -- what counts is a pointer a reader is told to follow. The map itself is `docs/DEPLOY-PLAN.md` section 10; it was section 9 when this bullet was first written, and `frontend/notenode-app/README.md` was re-pinned to the number it carries today. **One finding stands:** line **51** of `frontend/notenode-app/README.md` -- the target the old `DEPLOY-PLAN.md:482` row named -- is a **blank line** in a file measuring **93** lines; named, 0 repaired. Citations into `docs/ARCHITECTURE.md` from the ledger (`:1786` -> `:150`, `:2102` -> `:95`) still land past or beside a 96-line file.
* **The quarantine folder is gone**: `/c/msys64/tmp/softdelete-20261122` measured **174,894,522 B / 3 files** at 17:4x this session and answers **"No such file or directory"** at 17:5x. 0 act by this hand -- his purge or his cleanup, said rather than assumed.
* **The last pure-history shelf is untouched:** `docs/RULING-LEDGER-2026-11-06.md` **3,415 lines / 1,353,333 B** and the **111** `docs/baseline/*.txt` captures **4,092 lines** (baseline dir 4,504 with its README) -- **112 files / 7,507 lines**, awaiting his word.
* **One code decision carried, unanswered:** the `focus()`-then-read-back caret route in `frontend/notenode-app/e2e/noteSave.spec.ts` -- 2 spots left in the old shape, `:490-491` and `:1318-1319` (inside `dirtyTheOpenNote`, called twice by the row titled 12; the row titled 13 types 0 character). Recommendation was LEAVE: both engines answer 27 / 0 with them as they are.
* **The 3 open counts named in the old record are unmeasured today:** the growing scratch note (`ZZ E2E Note` saved versions) needs his login or `psql`; the `preflight.sh` text-vs-tree gap is measured today at **411** lines.

## 7. Cadence, as ruled on 22 Nov 2026

A `.ts` or `.vue` edit under `frontend/notenode-app` owes `bash scripts/gate.sh` (never a `clean`, backend always `-o`) and the `chromium-bundled` half (~55 s). The `firefox-installed` half is owed by 0 commit: it is taken weekly (last taken 22 Nov 17:2x, **27 PASSED / 0 FAILED** in 17.0 m, so next due about **29 Nov**), or when `e2e/**.ts` or `playwright.config.ts` changes, or on his word. `chrome-installed` is his word alone. Harness: **27 tests in 9 spec files** per project, 3 projects, Playwright **1.65.1**, `retries` **0**, `workers` **1**.
