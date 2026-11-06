# P8 - Product features. Opening plan, written BEFORE any of its code.

Opened 2026-11-06 on the owner's word **"(a), close the ask"** -- the answer to **`ASK 111`**, which asked what should happen to this phase: open it, keep it deferred, or close it. **"(a)"** is the act of opening it, and this file is that act: `docs/P8-PLAN.md` written, before any code. **"close the ask"** closes **the question `ASK 111` asked** -- `ASK 111` was a question and not a numbered leftover row, so **no leftover row is closed by this word**, and it is not a sign-off, not a tag, not permission for a feature, a fetch, a gate run or a schema change. `MASTER_PLAN` sec 12 (lines **894-905**) is re-measured and priced here and is **not** rewritten. The leftovers plan's line **63** ("It may not open `P8`") is left exactly as it was committed; it is superseded for this one named act by the owner's own word, and nothing else. **Nothing in this file is built, installed, ruled, applied or closed. Every numbered item in section 3 is an ASK, and NO ASK is put by this opening.**

## 0. If a session stops here -- the resume point, EVERY NUMBER RE-READ AT THIS STOP

- **Repo.** `master` **`f8266b2`** before this file is committed; **125 / 150** commits since `v0.4.0-p5.1-signoff` (**25** left, **24** after the commit carrying this plan); **957** commits in all; tags **20**, newest `v0.6.0-p7-signoff` (annotated on `a6f7ed4`, 2026-11-05); remotes **0**; `git status --porcelain` **1** (`?? .pi/` only) before this file exists, **2** while it is uncommitted; staged **0**. `docs/MASTER_PLAN.md` **1,052** lines; `docs/LEFTOVERS-PLAN.md` **470** / **34** headers; `docs/CHANGELOG.md` **150** / **17**; `docs/RULING-LEDGER-2026-11-06.md` **3,415** / **1,353,333** bytes; tracked markdown `git ls-files '*.md' | xargs wc -l` **25,781** before this file. The working draft of this plan is `C:/msys64/tmp/p7_r358_p8_plan_draft.txt` (**103** lines); this landed file replaces it as the record.
- **Gate.** **44** records, newest `logs/gate/20261106-143645` (frontend, five exits 0). Frontend today: **50** test files under `frontend/notenode-app/src`, census **106 + 50 + 10 = 166**. Backend today: **58** test files, **683** tests, JaCoCo lines **1,721 / 1,726 = 99.7 %**, branches **580 / 584 = 99.3 %**, nothing armed (no `check` goal, no threshold). **No gate is owed by this file and none was run for it.**
- **Stack (read-only `scripts/stack.sh status`, nothing launched).** postgres **7480** - silo **34240** (`C:\Users\admin\Downloads\silo\silo.exe`) - keycloak **11784** - backend **32448** - vite **26512** (the owner's start) - `:8080` **26560** foreign (G3).
- **Numbering.** Consumed `ASK 1`-`ASK 111` (`ASK 111` consumed as **"(a)"** at this stop). **`ASK 112` IS THE NEXT FREE NUMBER AND IS NOT PUT** -- not by this file, not by any line of it. Section 3 lists the asks this phase will need **unnumbered**, so no number is spent here.

## 1. What this phase is for, in plain terms

`P8` is the last phase in `MASTER_PLAN`'s order (lines **100** and **123**: `... P6 -> P7 -> P8`). It is not a fix phase and not a hardening phase: it adds things a user can see and use. Line **19** held it shut ("No new features until `P7`"); `P7` is signed off and tagged, so that gate has fired. What it does **not** do is revisit `P4`-`P7`: every feature here is built on the tree, the login and ownership model, `@Version` optimistic locking, the history tables and the delivery gates that already exist. **The standing risk is `R9`** (line **974**): scope creep -- `P8` features leaking back into `P4`/`P5`. The defence line 974 names is the phase exit gates plus the "no new features until P7" rule; the rule has fired, so what remains is the exit gates plus section 6 of this plan.

## 2. The rows, in the order this plan recommends, and what each needs from you first

`MASTER_PLAN` sec 12's table (lines **896-905**) re-read at this stop. Status after your 2026-11-06 rulings:

| Row | `MASTER_PLAN` line | Status | Order in this plan |
|---|---|---|---|
| Auto-save + drafts | **900** | **DITCHED (not-doing)** | out |
| Real AI assistant | **903** | **DEFERRED** | out of this phase |
| Cross-node search scope | **904** | **DEFERRED** | out of this phase |
| Multi-device UX | **905** | **DEFERRED** | out of this phase |
| Diff view for history | **901** | LIVE, unruled | **R8.1 -- first** |
| Markdown export / import | **898** | LIVE, unruled | **R8.2 -- second** |
| i18n | **902** | LIVE, unruled | **R8.3 -- third** |
| Tags & saved filters | **899** | LIVE, unruled | **R8.4 -- last** |

**Why this order:** cheapest and least entangled first, and the one row that needs your own hand (`setup/sql`) last.

- **R8.1 Diff view for history (line 901).** `note_history` already exists and is already read: `backend/src/main/java/com/notenode/backend/controller/NoteHistoryController.java` line **56** `@GetMapping("/notesHistory/{noteId}")` returning `Page<NoteHistory>`; the frontend already renders history with its own Vditor preview (`src/features/history/useHistoryPreview.ts` **162** lines, `useHistoryPanel.ts` **250**, `useHistoryTableRoutes.ts` **135**, `useVersionRestore.ts` **219**, `useRestoreRecord.ts` **118**; the feature is **15 files / 4,816 lines**). The work: pick two history rows, compute a unified diff, render it in the history dialog. **No new table, no fetch, and no backend change if the existing paged read already carries both rows' content** -- which is a read to take, not a guess to make.
- **R8.2 Markdown export / import (line 898).** Single-note export first (the app already holds the note's Markdown and has `vditor` 4.0.1 in `dependencies`), subtree second, ZIP last: **no zip library in `package.json`** (`jszip`, `fflate` 0 hits), so the ZIP half is a **fetch**, and every fetch is its own ask. Import preserves tree structure, which is the risky half -- it writes into the tree, touching `NoteController` (**491** lines) and `NoteNodeController` (**292**), needing backend tests plus the two backend gate runs and a coverage re-measure.
- **R8.3 i18n (line 902).** `vue-i18n` measures **0** entries in `frontend/notenode-app/package.json`; dependencies today are **7** (`@quasar/extras`, `axios`, `pinia`, `quasar`, `vditor`, `vue`, `vue-router`), devDependencies **13**. This row **cannot start without a fetch**, which is its own ask with its own `package.json` / `package-lock.json` write. Its scope is wide, not deep (UI strings plus Quasar's locale, FR/EN), and it lands on the two files `L6` named as too long -- `useSearch.ts` **345**, `HistoryDialog.vue` **342** -- which is a reason to do it after the cheaper rows.
- **R8.4 Tags & saved filters (line 899).** The only row needing **new tables**: `tag` + `note_tag`, measured absent (`grep -ric 'note_tag' setup/sql/*.SQL` answers **0**). `setup/sql/` carries 20+ numbered migrations (`createSchema.SQL`, `p5_13_...` through `p5_29_...`) whose writing belongs to you under `ASK 3`'s standing ruling. So this row's first half is your SQL, not this session's code: a migration you type, then backend model / repository / controller work with backend gate runs and a JaCoCo re-measure, then the frontend half with a frontend gate.

**The mechanism that does not exist yet, named at the opening.** Line **98** promises "feature-flagged, one per release". Measured: **no feature-flag mechanism in this tree** -- 0 hits for `VITE_FEATURE`, `featureFlag` or `FEATURE_` in `frontend/notenode-app/src`; the only env files are `.env.example` and `.env.local`, carrying `VITE_BACKEND_URL` and the commented `VITE_LOGIN_REDIRECT_DELAY_MS`. So `P8`'s first decision is not a feature but **how a feature gets a flag** (a small `src/flags.ts` reading `import.meta.env`, or per-feature env keys, or route-level gating) -- yours to rule, because it changes how every later row ships, and because "one per release" means a **tag per feature**, which is your act, the same shape as `v0.1.0-baseline` ... `v0.6.0-p7-signoff`.

## 3. The ASKS this phase needs, each with its measured cost -- NONE PUT, NONE NUMBERED

`ASK 112` is the next free number and **is not put by this opening**. Each line below is an ask waiting to be put, one at a time:

| # | Ask | Needs from you first | Measured cost |
|---|---|---|---|
| 1 | Feature-flag mechanism: choose it, then build it | your ruling on which shape | 1 commit; frontend gate **44 -> 45** if it lands in `src` |
| 2 | R8.1 measure-first: read what `Page<NoteHistory>` actually ships | nothing | 0 commits, reads only |
| 3 | R8.1 diff view: render a unified diff in the history dialog | nothing | frontend gate **44 -> 45**, tests added |
| 4 | R8.2 export, single note | nothing | frontend gate **44 -> 45** |
| 5 | R8.2 export, subtree | nothing yet measured | probably backend: two gate runs plus a coverage re-measure |
| 6 | R8.2 import (ZIP / tree-preserving) | a **fetch** for a zip library | a network ask, dependency-file writes, backend gate |
| 7 | R8.3 i18n | a **fetch** for `vue-i18n` | a network ask, `package.json` + `package-lock.json`, frontend gate |
| 8 | R8.4 tags: the `tag` + `note_tag` migration | **your `setup/sql` typing** (`ASK 3`) | SQL is yours; then backend gate runs + JaCoCo re-measure |
| 9 | R8.4 tags: the backend and frontend halves | ask 8 landed first | backend gate **and** frontend gate, tests both sides |
| 10 | Sign-off and tags (`v0.7.0-p8-signoff`, per-feature tags) | your act alone | tags, not commits; **0** remotes, nothing pushed |

**Budget warning, measured not assumed: 24 commits remain** in the 150-commit frame counted from `v0.4.0-p5.1-signoff`. Ten asks and four rows do not fit in 24 commits if each row owes code plus tests plus a gate. **Whether `P8` runs inside this frame or gets its own frame is a ruling this plan cannot make** -- it is yours, and it is the first thing worth ruling after the flag mechanism.

## 4. Commands (copy and paste) -- re-read at this opening, not copied blindly

```bash
# Current state. Never copy these numbers into a document: they move with every commit (G40).
git status --porcelain                              # expect ?? .pi/ only
git log --oneline v0.4.0-p5.1-signoff..HEAD | wc -l # 125 / 150 measured at this opening
git log --oneline | wc -l                           # 957
git tag | wc -l                                     # 20
git remote -v                                       # empty: 0 remotes
ls logs/gate | wc -l                                # 44
bash scripts/stack.sh status                        # read-only; vite 26512 is the owner's start

# Frontend checks (from frontend/notenode-app), exits read directly, no pipes.
npm run test && npm run typecheck && npm run lint && npm run format:check && npm run build

# Backend: offline only, NEVER a clean.
./mvnw -o test
./mvnw -o -DskipTests verify

# A whole gate run -- this is what a row owes when it touches src or a dependency file.
bash scripts/gate.sh frontend                       # records 44 -> 45
bash scripts/gate.sh backend

# New dependency: the local cache does not hold vue-i18n or a zip library, so those need a
# run WITHOUT -o (network) or npm i -- and each one is its own ask, never slipped in beside a row.
```

## 5. Rules this phase carries, unchanged

Re-read before acting (`G40`); never inherit a number, pid, hash, sha256 or gate count. Stage by path, never `-A`, never commit `.pi/`, never edit `.pi/APPEND_SYSTEM.md`. Committed text is never rewritten -- corrections go in NEW text or a NEW block. No `clean`, no purge, nothing removed, no `git rm`; soft delete only. A change that cannot move a gate run owes none; a change that can owes it, and the number is read from the record, not assumed. A network run (a fetch, an `npm i`) is its own ask. No browser act, cookie read or login. No `psql`, no `setup/sql`, no SQL -- those are your hands (`ASK 3`'s standing ruling). Nothing launched, killed or restarted (vite **26512** is yours). No tag, branch, merge or push (**0** remotes). ASCII only. One ask at a time, no side jobs, no previews of later asks. **Only the owner rules, closes a row, opens or signs off a phase, makes or moves a tag, deletes from disk, enters a login, or commits `.pi/` itself.**

## 6. What this phase may not do on its own

It may not close a row, close `P8`, sign anything off or make a tag. It may not write SQL or a migration. It may not fetch a dependency without being named. It may not re-open what earlier phases closed: the nine closed leftover rows (`L1`, `L2`, `L3`, `L6`, `L13`, `L10`, `L8`, `L7`, `L14`), candidates `(e)` `(f)`, `P6`'s coverage posture (nothing armed), `P7`'s parked `ROW 6` (= `L16`), or `MASTER_PLAN`'s committed rows. It may not un-ditch line **900** or un-defer **903 / 904 / 905**, and it may not delete the ditched row from `MASTER_PLAN` -- your rulings live in NEW text (`docs/LEFTOVERS-PLAN.md` section 32), and `MASTER_PLAN`'s lines stay as committed. It may not put `ASK 112` or any later number without your word.

## 7. When this phase can be called finished

Not before: every LIVE row is landed and gated, or explicitly parked by your word with its numbers written down; each landed feature has a flag mechanism that was **chosen**, not inherited; each landed feature has tests a gate actually ran (records counted from `logs/gate`, not assumed); `docs/MASTER_PLAN.md` carries `P8`'s landing block in NEW text (the P5 / P5.1 / P5.2 / P6 / P7 shape); and the sign-off tag exists -- which is your act. **A phase is not finished because its plan was opened, and this file is an opening, not a finish.**

## 8. Named at the opening, so a later session does not re-open what is closed

Nine leftovers rows are CLOSED (`L1`, `L2`, `L3`, `L6`, `L13`, `L10`, `L8`, `L7`, `L14`) plus candidates `(e)`, `(f)`, `ASK 110`'s question and now `ASK 111`'s question. `L4`, `L5` **BLOCKED** (`ASK 3`). `L9`, `L11` **UNRESERVED**. `L12`, `L15` **NEVER RESERVED**. `L16` **PARKED** (`P7`'s `ROW 6`, `scripts/cdn-audit.py`, `R4` red). Still open and untouched: the `@parcel/watcher 2.6.0` install-scripts approval (nothing to approve on this machine), the cause of the old vite pid dying, `dist_read` stale in gate record `20261106-141605`. `MASTER_PLAN` lines **991**, **993**, **994** name `P8` debts and line **98** still says "autosave" -- all stale-as-committed against your 2026-11-06 rulings, and left as written.

## 9. What this opening could NOT price (stated, not smoothed over)

1. **R8.1's backend half is unmeasured** -- whether `Page<NoteHistory>` already ships the content of both chosen history rows is a read, not a guess, and the read has not been taken.
2. **R8.3's size is named, not priced** -- no count of UI strings exists anywhere in this repository.
3. **The flag mechanism is unchosen and therefore unpriced.**
4. **`P8` has no commit frame of its own** -- 24 commits remain in the frame this repository's running count uses, and this opening does not decide whether that is `P8`'s budget or the leftovers queue's remainder.
5. **No ask is put and no number consumed here**: `ASK 112` is next free and untouched, so nothing in section 3 can be executed until you put it.
