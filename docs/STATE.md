# STATE -- the resume point. Re-taken 22 Nov 2026 23:1x at the owner's word, verbatim: "you are out of context, write what is done, what remains in the appropriate file. don't do anything else, no babble, no side job."

Every number here was re-taken by command at this stop. Re-take one before you lean on it: a number is only as true as the command that took it, and 0 number is inherited (G40). The previous resume point reads whole at `git show faa3139:docs/STATE.md`.

## 1. The repo, taken by command

HEAD `faa3139` at **1,399** commits. `git status --porcelain -uall` **0 lines**. Tags **24**, **0** at HEAD (newest `v0.7.3-doc-review-and-pins`, **146** commits after it). Remotes **0**. Branches **13**. Tracked files **616**. Under `docs/` **12** top-level `.md` (each one's length in section 3) + `baseline/` **111** `.txt` (**4,092** lines) + `api/openapi.json`. `logs/gate` **159** folders, newest `20261122-224502` (GATE GREEN, 5 frontend runs / 0 failed, vitest 1,295 passed, dist 538 of 538 OK). Scratch: `ls /c/msys64/tmp | grep -ci "p8_r\|p5_r"` answers **0** -- the old scratch families are gone from disk, 0 act by this hand. The four probe files this session wrote sit OUTSIDE the repository: `/c/msys64/tmp/vd_table_probe_recheck*.mjs` (**4** files, untracked, uncommitted).

## 2. What this session did -- 3 commits, 3 files rewritten, 0 pending

Each was one named file he ordered, each staged by its own path, never `-A`. His words, verbatim, in order: "rewrite docs/VDITOR-FEATURES.md minimalist ... remove the noise and the stuff that is done; then re-pin docs/README.md's index row for it and commit by path" -- "Ok do next item" -- "ok continue".

| Commit | Path rewritten | Lines | Paths in the commit |
|---|---|---|---|
| `765d0e3` | `docs/VDITOR-FEATURES.md` 208 / 27,655 B -> **148** / 24,308 B | 110 added / 170 removed | 3 (index row, STATE, the file) |
| `611a421` | `docs/SECRETS.md` 171 / 24,595 B -> **117** / 17,945 B | 78 added / 132 removed | 4 (+ `docs/DEPLOY-PLAN.md` section 9 pointer re-pinned `SECRETS.md` 5.3 -> 2) |
| `faa3139` | `docs/VDITOR-TABLES.md` 143 / 17,735 B -> **112** / 16,735 B | 79 added / 110 removed | 3 |

**0 gate owed and 0 taken** by any of it (`grep -c 'docs' scripts/gate.sh` answers **0**), 0 Playwright run, 0 browser act, 0 code path, 0 test path, 0 SQL, 0 credential read or printed, 0 container touched, 0 purge, 0 `git rm`, 0 tag / branch / merge / push. Added lines: 0 non-ASCII, 0 CR. 0 byte purged -- every superseded version reads whole at the commit named in its own header line and returns with `git checkout <commit> -- docs/<name>`.

## 3. DONE -- the docs cut is landed. 0 rewrite is pending

Top-level `docs/*.md`, `wc -l` at this stop: `README.md` **62**, `DB-SECURITY-PLAN.md` **63**, `STATE.md` (this file), `RUN-EVERYTHING.md` **87**, `DEPLOY-PLAN.md` **91**, `RUNBOOK.md` **93**, `ARCHITECTURE.md` **96**, `MASTER_PLAN.md` **100**, `VDITOR-TABLES.md` **112**, `SECRETS.md` **117**, `VDITOR-FEATURES.md` **148**, `RULING-LEDGER-2026-11-06.md` **3,415**. **10 files rewritten minimal since 21 Nov** (`ARCHITECTURE` `MASTER_PLAN` `README` `DEPLOY-PLAN` `DB-SECURITY-PLAN` `RUN-EVERYTHING` `RUNBOOK` `VDITOR-FEATURES` `SECRETS` `VDITOR-TABLES`) and **8 removed on 22 Nov 2026** (`PUBLISH-PLAN` `HANDOFF` `P6-E2E-PLAN` `P6-PLAN` `P7-PLAN` `PHASE_RECORDS` `LEFTOVERS-PLAN` `CHANGELOG`; the whole cut, older removals included, with the commit holding each whole version, is `docs/README.md` section 4).

Facts live once, and 0 of these repeats another: shape and numbers -> `ARCHITECTURE.md`; recipes and who holds each door -> `RUNBOOK.md`; credentials and the rotation checklist -> `SECRETS.md`; the container half -> `DEPLOY-PLAN.md`; the runtime database role -> `DB-SECURITY-PLAN.md`; the phase board and how a phase lands -> `MASTER_PLAN.md`; the editor's behaviour -> `VDITOR-FEATURES.md` + `VDITOR-TABLES.md`.

## 4. The container side, read off tracked files

`deploy/compose.yaml` **726** lines, **6** services (`postgres` `:140` `silo` `:176` `keycloak_db` `:221` `keycloak` `:252` `frontend_host` `:367` `backend` `:478`), **7** `profiles:` lines, **6** `healthcheck:` blocks, the named-volume block at `:713`. `scripts/deploy.sh` **373** lines, **10** verbs (`status` `up` `down` `up-host` `down-host` `up-backend` `recreate-backend` `stop-backend` `down-backend` `seed`, at `:162`-`:323`). `scripts/preflight.sh` **411** lines. The full file table, the images, the port variables and the probe live in `docs/DEPLOY-PLAN.md` section 1 -- 0 copy here. **Carried, NOT re-taken, unread by this hand:** `podman` and `docker` are on no PATH this shell reaches, so the running containers, volumes, image sizes, Keycloak `26.8.2`, the native object store's entries and the Keycloak realm state are the 22 Nov 17:5x record. `podman ps` is his half.

## 5. Open items, whose hand holds them

**His alone:** every login and browser act; all `setup/sql`, any `psql`, both live databases (the harness's scratch rows `ZZ E2E Note` and `ZZ E2E Guard` stand delete-marked, `ZZ E2E Note` still grows one marker per run); the Keycloak rotation and the `KC_DB_PASSWORD` row (`ASK 196` "Option 3", scheduled, not done); the realm export (`setup/dumps/kc-export` answers **0** entries); the `users` table ruling; the two object-store keys and the weak database passwords; the two owed `SECRETS.md` rows (`NOTENODE_APP_DB_PASSWORD`, the `BACKEND_OBJECT_*` pair -- `ASK 214` row 6); `chrome-installed`; tags / branches / merges / pushes; and the two shelves he has not spoken on: `docs/RULING-LEDGER-2026-11-06.md` **3,415** lines and `docs/baseline/` **111** captures (**4,092** lines).

**His ruling needed on three named questions:** `tab: '\t'` for vditor's `sv` mode (`VDITOR-FEATURES.md` **F1** -- one app-side line, split view only); vditor's localStorage cache, ON today and never touched by this app (`VDITOR-FEATURES.md` **F6** -- `cache: { enable: false }`, or `clearCache()` on row switch, or `disabledCache()` for a read-only row); and widening `SECRETS.md` section 3's audit A so it can see the equals form `deploy/.env` uses.

**Open in `docs/DB-SECURITY-PLAN.md` section 4:** the live census on both databases (`psql`, his hand); `deploy/compose.yaml:613` defaulting `NOTENODE_DB_USER` to `notenode`, the role that HOLDS DELETE; `setup/sql/user.SQL:21` re-widening `notenode` forward; the unfiltered `note_attachment` read at `NoteAttachmentRepository.java:135-136` and `:141-142`; `L4` Flyway deferred.

**Open in `docs/DEPLOY-PLAN.md` section 8:** the literal `KC_PUBLIC_HOST` address at `compose.yaml:313`; `podman-compose` unable to build `frontend_host` here and `deploy.sh` carrying 0 build verb; the served `dist/vditor/.p7-vditor-sync.stamp`; Postgres 16-vs-17 (`pg_restore` absent from this PATH); the backend image carrying the ignored dev file; the unexplained 404-then-200 window in the host access log.

**Unasked code decision, recommendation LEAVE:** the `focus()`-then-read-back caret route in `frontend/notenode-app/e2e/noteSave.spec.ts` (`:490-491`, `:1318-1319`). Both engines answer 27 / 0 with it as it stands.

**Ruled already, 0 re-ask:** container half writes the stack's copy database, native half writes his own; `down-backend` refused; CSRF off; soft delete only, 0 purge path; personal and intranet use only; `setup/sql` by his hand; 403 before 404; the 250-line aim is not a limit.

## 6. Findings named, 0 repaired

- **Both `SECRETS.md` push audits print today**, and the file now says so: A 10 raw / **3** after its own filters, B 19 raw / **8** after its exclusion list, 0 of them a credential value; B's exclusion list still names `docs/HANDOFF.md`, which left the tree on 22 Nov 2026, and 0 exclusion for the ledger lines or the test origins it does hit. `scripts/deploy.sh:346` still prints "docs/SECRETS.md (86 lines)" against a file that is **117** -- a script line, not this hand's to touch unasked.
- **Two vditor table measurements came out worse than the 15 Nov record** and `VDITOR-TABLES.md` now states them as measured (M) today against the shipped `lute.min.js`: a pipe typed into a **body** cell with 0 backslash is saved unescaped and re-opens shifted with the row's last cell **gone**; a pipe typed into a **header** cell saves unescaped and the block **stops being a table** -- it re-opens as a `<p>`, 0 cells. `patches/` answers "No such file or directory": 0 patch path exists in the tree.
- **The `(M)` probes of 15 Nov are gone** from `/c/msys64/tmp` ("No such file or directory") and were replaced by four new ones this session (named in section 1). The `(M)` rows in both vditor files rest on those probes: re-run them before trusting a row across a vditor bump.
- **`setup/dumps/` re-taken:** **5** files, **42,667,105 B**, `kc-export/` 0 entries, only `README.md` and `backup.bat` tracked. The three `keycloak_*` dump files the 15 Nov record named answer **0** today; 0 hand here removed them, and the `softdelete-20261122` quarantine folder vanished the same day, also with 0 act by this hand.
- **Drifted line-number citations into rewritten docs** are mapped, not chased: `docs/DEPLOY-PLAN.md` section 10 is the drift map, and the ledger's "SECRETS.md section 2 row N (line 40 / 47-52 / 49)" cites land on different lines of the rewritten file. The ledger is his shelf and stands as written.
- **Citations into files that left the tree** were removed from the three rewritten files rather than repeated (`P4-PLAN` `P5-PLAN` `P6-PLAN` `P7-PLAN` `P8-PLAN` `PUBLISH-PLAN` `HANDOFF`); each still reads whole at the commit `docs/README.md` section 4 names.

## 7. Cadence, as ruled on 22 Nov 2026

A `.ts` or `.vue` edit under `frontend/notenode-app` owes `bash scripts/gate.sh` (never a `clean`, backend always `-o`) and the `chromium-bundled` half (~55 s). The `firefox-installed` half is owed by 0 commit: taken weekly (last **27 PASSED / 0 FAILED** in 17.0 m at 22 Nov 17:2x, so next due about **29 Nov**), or when `e2e/**.ts` or `playwright.config.ts` changes, or on his word. `chrome-installed` is his word alone. Harness, re-taken at this stop: **9** `e2e/*.spec.ts`, **27** `test(` calls, Playwright **1.65.1**, 3 projects, `retries` 0, `workers` 1.

## 8. RULINGS TAKEN AFTER THIS FILE WAS WRITTEN -- 22 Nov 2026 23:2x

- **F1 (`tab: '\t'` for vditor's `sv`) IS RULED AND CLOSED**, by the owner's word verbatim: "We don't address any bug in vditor, it is a different outside project, write notes of your finding in the appropriate document and just close it." 0 `src/` line written, 0 option added, 0 gate run (a `docs/` path is read by none of them), 0 code commit. The note stands in `docs/VDITOR-FEATURES.md` **section 8** (148 -> **160** lines) with its `file:line` proof re-taken at that stop. **The same word frames every vditor row:** the `F` rows of that file and the `T` rows of `docs/VDITOR-TABLES.md` are notes about an outside project, 0 fix candidate for this hand.
- Section 5's "three named questions" therefore counts **two** from now on: vditor's localStorage cache (`F6` -- what this app asks of its own options), and widening `SECRETS.md` section 3's audit A to the equals form. Lengths this act moved, re-taken after the edits: `docs/VDITOR-FEATURES.md` **160**, `docs/README.md` **62** (index row re-pinned `148 -> 160`), this file **61**; the section 3 and section 5 numbers above stand as written and are superseded here, per the house rule that a correction is a new block.
- **F6 (vditor's localStorage cache) IS RULED AND CLOSED**, by the owner's word verbatim: "Yes leave it." The 2-line app-side switch-off was priced (`useMarkdownEditor.ts:150-193` + `useHistoryPreview.ts:147-180`, gate owed) and 0 of it was done: 0 `src/` line, 0 option, 0 gate run, 0 Playwright run. The note stands in `docs/VDITOR-FEATURES.md` **section 9** with two findings it re-took: the third cache key `vditorvditorHistory` (3 mounted instances today, 0 `destroy()` in `useHistoryPreview.ts`), and `disabled()` closing typing but not the cache. **One named question of section 5 is left open: widening `SECRETS.md` section 3's audit A to the equals form.** Lengths re-taken after this act: `docs/VDITOR-FEATURES.md` **170**, this file **62**, `docs/README.md` **62** with two index rows re-pinned (`VDITOR-FEATURES.md 160 -> 170`, `STATE.md 56 -> 62`).
