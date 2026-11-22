# STATE -- the resume point. Written 22 Nov 2026 17:5x.

Every number here was re-taken by command at this stop. Re-take one before you lean on it: a number is only as true as the command that took it, and 0 number is inherited.

## 1. The repo, taken by command

HEAD `2129d41` at **1,379** commits. `git status --porcelain -uall` **0 lines**. Tags **24**, **0** at HEAD (newest `v0.7.3-doc-review-and-pins`, **123** commits after it). Remotes **0**. Branches **13**. Tracked files **615**. Under `docs/` **125** files = **13** `.md` / **6,980** lines + **111** `baseline/*.txt` / **4,504** lines + `api/openapi.json` (51,378 B). `logs/gate` **157** folders, newest `20261122-172031` (GATE GREEN, 7 runs / 0 failed). Scratch last `/c/msys64/tmp/p8_r2020_commitmsg.txt`.

## 2. What this session did -- the docs cut, 6 commits, 8 paths out, 1 rewritten

| Commit | What left | Lines out |
|---|---|---|
| `a5cb2d1` | `docs/PUBLISH-PLAN.md` 1,636 / `docs/HANDOFF.md` 704 / `docs/P6-E2E-PLAN.md` 203 | 2,543 |
| `d4d3508` | `docs/P6-PLAN.md` 712 / `docs/P7-PLAN.md` 747 | 1,459 |
| `2b152bc` | `docs/PHASE_RECORDS.md` 715 | 715 |
| `ec59f15` | `docs/LEFTOVERS-PLAN.md` 511 | 511 |
| `ac411d6` | `docs/CHANGELOG.md` 392 | 392 |
| `2129d41` | `docs/ARCHITECTURE.md` REWRITTEN 271 / 41,940 B -> **96 lines / 12,366 B** | 238 out, 63 in |

**5,620 lines out. `docs/*.md` went 21 files / 12,775 lines -> 13 files / 6,980 lines.** 0 byte purged -- every removed file reads byte for byte in the commit named above it and returns by `git checkout <commit> -- docs/<name>` (`PUBLISH-PLAN`, `HANDOFF` and `P6-E2E-PLAN` last stand at `6f8a186`). 0 gate owed and 0 taken by any of it (`grep -c 'docs' scripts/gate.sh` answers **0**), 0 Playwright run, 0 code path, 0 test path touched.

## 3. ORDERED AND NOT DONE -- the next job, exactly where it stopped

`docs/MASTER_PLAN.md` (**1,122** lines) and `docs/DEPLOY-PLAN.md` (**643**) are to be rewritten minimal, the same treatment `docs/ARCHITECTURE.md` got at `2129d41`: concision, precision, minimalist. Both were **read and measured, 0 line moved**.

* `MASTER_PLAN` keep: intent and the rules that still bind (gate per phase, behaviour-preserving refactor, tag asked and never made in advance, no new feature without a row); the phase board as one table -- P0-P8 all landed, tags `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4` `v0.2.1` `v0.3.0-frontend-split` `v0.3.1-typescript7-strict` `v0.3.2-item26-move` `v0.3.3-item26-renameclearing` `v0.3.4-item26-createdate-equals` `v0.3.5-p5-signoff` `v0.4.0-p5.1-signoff` `v0.4.1-p5.2-signoff` `v0.5.0-p6-signoff` `v0.6.0-p7-signoff` `v0.7.0-p8-signoff` `v0.7.1-p8-close-out` `v0.7.2-p8-hardening` `v0.7.3-doc-review-and-pins`; how phases actually landed (`--no-ff` merge after a `git merge-tree --write-tree` dry run, branch kept, so a phase revert is one `git revert -m 1 <merge>`); the closed and ditched product rows (saved filters DITCHED, auto-save DITCHED, import half NOT DOING, italian NOT DOING, AI assistant DEFERRED, `P7` ROW 6 parked). Cut: sections 2, 4-9, 11-12, 14-18 (baseline-vs-target tables of superseded versions, per-phase work lists, sign-off narratives, the risk register as written, the two citation-finding sections).
* `DEPLOY-PLAN` keep: what the container half IS today (below), the no-hardcode rules in short form, the `/api` mapping ruling and its warning, the 2 h session ruling and its measured bracket, `deploy.sh` verbs with `down-backend` refused, the two `Cache-Control` rules, which database each half writes (his ruling, verbatim: "It is fine the container one use the container one and the native app on my side use the other one, close that."), and what waits on him. Cut: sections 0-15 (the four-plans analysis of 11 Nov, superseded by what landed), 16-44 (dated stop records), 45-47 plus the three CITATION MAP UPDATE blocks (version audits now carried by `docs/ARCHITECTURE.md`), and every per-act "0 OF WHAT IT DID" roll-call.
* Facts live once: shape and numbers -> `docs/ARCHITECTURE.md`; recipes and who holds each door -> `docs/RUNBOOK.md`; credentials -> `docs/SECRETS.md`. Neither rewritten file repeats them.

## 4. Measured at this stop for that job (re-take before relying on any of it)

`deploy/compose.yaml` 726 / `deploy/nginx.conf` 141 / `deploy/.env.example` 271 / `scripts/deploy.sh` 373 / `scripts/stack.sh` 243 / `scripts/preflight.sh` 411 / `.dockerignore` 94 / `deploy/Containerfile.backend` 167 / `deploy/Containerfile.frontend` 58 / `setup/docker/postgresql.dockerfile` 21 / `frontend/notenode-app/vite.config.ts` 83 / `backend/src/main/resources/application.yaml` 154. Compose declares **7 services** (`postgres` `silo` `keycloak_db` `keycloak` `frontend_host` `backend`, plus 4 named volumes `notenode_db_data` `notenode_objects` `keycloak_data` `silo_image_data`), **7** `profiles:` lines, **6** `healthcheck:` blocks. `podman ps` answers **6 containers, all (healthy)**: `notenode_postgres_1` and `notenode_keycloak_db_1` on `postgres:16`, `notenode_silo_1` on `pgsty/silo:RELEASE.2026-10-26T00-00-00Z`, **`notenode_keycloak_1` on `keycloak:26.8.2`** (the container image moved off 26.0.7 -- `docs/ARCHITECTURE.md` names no Keycloak version, so 0 line disagrees), `notenode_backend_1` on `localhost/notenode-backend:local`, `notenode_frontend_host_1` on `localhost/notenode-frontend:local`. Volumes **5** (the 4 named + the anonymous `e81242ef...`). Images **5**, sizes 565 / 477 / 89.4 / 459 / 170 MB. `deploy.sh` verbs: `status` `up` `down` `up-host` `down-host` `up-backend` `recreate-backend` `stop-backend` `seed`. `application.yaml:33` `timeout: ${NOTENODE_SESSION_TIMEOUT:2h}`. `deploy/nginx.conf:133` `public, max-age=31536000, immutable` and `:138` `no-cache`. Native object store `Downloads/silo/storage/notenodebucket` **28** entries.

## 5. Open items, whose hand named

**His alone:** every login; all `setup/sql`, any `psql`, both live databases (the harness's own scratch rows `ZZ E2E Note` and `ZZ E2E Guard` stand delete-marked and `ZZ E2E Note` grows one marker per run); the Keycloak rotation and the `KC_DB_PASSWORD` row; the Keycloak realm export (`setup/dumps/kc-export` empty); the `users` table ruling; the two object-store keys and the weak database passwords; `chrome-installed` (it opens his own Chrome); tags / branches / merges / pushes / publishing. **Mine if ordered:** the two rewrites of section 3; anything else that is a docs or code edit. **Ruled already, 0 re-ask:** container half writes the stack's copy database, native half writes his own; `down-backend` refused; CSRF off; soft delete only, no purge path; personal and intranet use only; setup/sql by his hand; 403 before 404; the 250-line aim is not a limit.

## 6. Findings named, 0 repaired

* **Dangling citations left by this cut:** 26 lines in 6 files still cite `PHASE_RECORDS`, 132 in 20 files cite `LEFTOVERS-PLAN` (98 of them inside `docs/RULING-LEDGER-2026-11-06.md`), 93 in 7 files cite `CHANGELOG`, 3 line-number citations aimed into `docs/ARCHITECTURE.md` land wrong after its rewrite (`docs/DEPLOY-PLAN.md:445` -> `:14` still right in shape; `docs/RULING-LEDGER-2026-11-06.md:1786` -> `:150` and `:2102` -> `:95` land past or beside a 96-line file). Full lists kept at `/c/msys64/tmp/p8_r2015_citations.txt` ... `p8_r2019_citations.txt`.
* **The quarantine folder is gone**: `/c/msys64/tmp/softdelete-20261122` measured **174,894,522 B / 3 files** at 17:4x this session and answers **"No such file or directory"** at 17:5x. 0 act by this hand -- his purge or his cleanup, said rather than assumed.
* **The last pure-history shelf is untouched:** `docs/RULING-LEDGER-2026-11-06.md` **3,415 lines / 1,353,333 B** and the **111** `docs/baseline/*.txt` captures **4,092 lines** (baseline dir 4,504 with its README) -- **112 files / 7,507 lines**, awaiting his word.
* **One code decision carried, unanswered:** the `focus()`-then-read-back caret route in `frontend/notenode-app/e2e/noteSave.spec.ts` -- 2 spots left in the old shape, `:490-491` and `:1318-1319` (inside `dirtyTheOpenNote`, called twice by the row titled 12; the row titled 13 types 0 character). Recommendation was LEAVE: both engines answer 27 / 0 with them as they are.
* **The 3 open counts named in the old record are unmeasured today:** the growing scratch note (`ZZ E2E Note` saved versions) needs his login or `psql`; the `preflight.sh` text-vs-tree gap is measured today at **411** lines.

## 7. Cadence, as ruled on 22 Nov 2026

A `.ts` or `.vue` edit under `frontend/notenode-app` owes `bash scripts/gate.sh` (never a `clean`, backend always `-o`) and the `chromium-bundled` half (~55 s). The `firefox-installed` half is owed by 0 commit: it is taken weekly (last taken 22 Nov 17:2x, **27 PASSED / 0 FAILED** in 17.0 m, so next due about **29 Nov**), or when `e2e/**.ts` or `playwright.config.ts` changes, or on his word. `chrome-installed` is his word alone. Harness: **27 tests in 9 spec files** per project, 3 projects, Playwright **1.65.1**, `retries` **0**, `workers` **1**.
