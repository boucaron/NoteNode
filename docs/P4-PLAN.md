# P4 — split `Browse.vue`: the working plan and checklist (decisions settled 2026-10-17 21:03)

> **This file is the live work sheet for P4.** It exists so a new session does not have to re-read
> `docs/HANDOFF.md` §0.1/0.3/0.7/0.8 + §4. Read this file top-to-bottom, then §R (rulebook) is the
> only gotcha list you need for P4.
> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) and §4 (all 40 gotchas),
> [baseline/smoke-ui.md](baseline/smoke-ui.md) (the 22-step walk),
> [baseline/diff-20261017-p2-verification.txt](baseline/diff-20261017-p2-verification.txt) (the 7
> P2-era UI checkpoints).
> Status line (update it at every step): **`Stage 3 (deps window) + 3b (vitest harness) DONE - built output proven byte-identical (dist tree hash 013c105859cc16bd before == after) · Stage 0 (D13 walk) CLOSED 2026-10-17 21:4x: 19/22 OK + 3 FAIL (steps 11/13/20 = D-1/D-2/D-3, all pre-existing) - the 19 OK cells are a USER BATCH ACCEPTANCE, read the "Evidence level" section of ui-walk-20261017-p4-pre.txt before quoting them - the post-walk pair is taken and IS the P4 reference chain (3 probes moved, all data) - both probe fixtures survived - **Vite UP on 5173 (the pid churns: 30552 -> 17744 -> 18796, re-read `scripts/stack.sh status`, never trust a recorded pid)** - **P4.fix-1 (D-2) DONE and re-checked: `ae61b07` + `69083c7`, then the user re-walked step 13 alone (Vite up) and reported it OK** - **P4.fix-2 (D-3) DONE, MEASURED and RE-WALKED OK by the user (walk step 20, 23:1x, Vite up): `29cba0e` (Browse.vue rebuilds the editor when the active layout crosses 768px) + `9592c9d` (the `p4.fix2-anonymous`/`p4.fix2-bearer` pair); gates 0 / 0-28 / 0 / 0 / 0 on both, every capture line 1 only; a 23:19 pair proves the step-20 re-walk wrote no data** - **post-tag commit count: 22 at the 23:2x close, 28 at the 23:5x close of 2026-10-17, and it grows by two or three per step after that - always `git log --oneline v0.2.1..HEAD` (G40), never a number copied from here** - **D12b / D16 / the `src/mappers` question ANSWERED (§B)** - **D-2 AND D-3 NOW CLOSED on user evidence; the only FAIL left in the walk sheet is step 11 (D-1), fixed for real by P4.4's treeStore + treeOps (R5)** -> P4.0d **DONE `1b66a00`** (`git mv src/services → src/api/endpoints`, `src/mappers` stays; rename similarity 100/100/96/91/77 % and all 8 changed line pairs are import specifiers) -> P4.0e **DONE `939db0e`** (`src/api/client.ts` = `baseURL '/api'` + `withCredentials`, no interceptor; endpoints + router guard on it; `src/api/client.test.ts` proves the 8 composed paths so a `/api/api/` prefix bug cannot hide behind green gates; **the user browser-verified it before the commit was made**) -> P4.1 **DONE `31a614b` + the `p4.1` pair** (`src/features/ui/useMenu.ts` holds the 5 groups / 19 entries moved **verbatim**; `useMenu.test.ts` pins the 19 (group,label,icon,tooltip) tuples in order and which handler each command calls; `Browse.vue` 2165 → 2038; **the user's menu browser pass (bar AND drawer) came BEFORE the commit; the pair moved on the header line only, on both sides**) -> **P4.2 DONE `67f4d7a` + the `p4.2` pair** (the layout chrome — sidebar + its drag resize, the AI toggle, the mobile drawer + mode cycle, the mode chip, the font scale, day/night — moved to `src/features/navigation/useLayoutPanels.ts`, `isDark` moved to `src/stores/uiStore.ts` as the single source; `Browse.vue` 2038 → 1967; `npm test` 3 files / 15 tests → **4 files / 35 tests**; the user's 10-item browser pass came BEFORE the commit and the pair moved on the header line only, on both sides; that pass found **two new defects: D-4 the assistant panel is unreadable in dark mode and D-5 the notes-table checkbox path bypasses the Unsaved-Changes dialog**) -> **`P4.fix-3` DONE `7352039` + the `p4.fix3` pair** (D-4 **CLOSED on user evidence**: both layouts render `assistant-panel` and `App.vue`'s non-scoped block declares both sides of the contrast in both themes; **D-5 recorded, decision `D19` = option (A)** — deferred to `P4.4` + `P4.5`, workaround = click the row not the checkbox) -> **next: P4.3** (search) -> P4.4...P4.8...`**

---

## A. Starting point (verified on the tree 2026-10-17 20:5x, not copied from a doc)

| Item | Value |
|---|---|
| HEAD | `master` = `981b5e6`, tree clean, no remote, one worktree |
| Phase boundary | annotated tag `v0.2.1` → `1d8cecb` (parents `b6e7c8f` + `ac742fa`) = the P3 merge |
| Post-tag commits (`git log --oneline v0.2.1..master`) | 3: `76b3fe8` docs · `d96307a` comment-only `Home.vue` · `981b5e6` docs |
| Tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4` `v0.2.1`; none for `a5a72da` (P1.1) or `c13fb60` (P2) |
| Stack | PG 16.8 :5432 (7448) · MinIO :9000 (24984) · Keycloak :8081 (23732) · backend :8085 (31268, Boot 4.1.1 / Tomcat 11.0.27) · **Vite :5173 (26580)** · :8080 foreign (6900, leave alone) |
| Frontend gates (measured, no pipes) | `typecheck` **0** · `lint` **0 errors / 28 warnings** · `build` **green 1.04 s** · `prettier --check` **exit 1, 41 files** |
| `Browse.vue` | **2 294 lines** — template 1–208, `setup()` 312–~2137, manual `return {…}` at **2138**; largest other file `HistoryDialog.vue` 304 |
| axios today | `Browse.vue` ×6 calls, `HistoryDialog.vue` ×1, `router/index.ts` ×1, `services/*` ×5 → §8.1 "no axios outside `api/`" is unmet |
| `any` sites (28) | `Browse.vue` 13 · `treeService.ts` 3 · `MoveNoteDialog` 3 · `SearchBar` **3** · `SuggestionItem` 2 · `DesktopLayout` 2 · `MobileLayout` 2 (the reason block in `eslint.config.mjs` says SearchBar ×2 — that comment is off by one, fix it in the last `any` commit) |
| vditor patch state | `node_modules/vditor/dist/index.css` = `30a06e30fc9bfb…` 48 552 B, 70 `callout` lines → patched side verified today; pristine is `4fbb55fe1e479d9e` / 48 432 B |
| npm | node 24.21.0, npm 11.19.0; `npm install-scripts ls` lists 2 uncovered: `postinstall-postinstall@2.1.0` (postinstall: `node ./run.js`), `@parcel/watcher@2.6.0` (install: `node scripts/build-from-source.js`) |
| extraneous | `sass@1.105.2` `@parcel/watcher@2.6.0` `@parcel/watcher-win32-x64@2.6.0` `node-addon-api@7.1.1` (vite 8's optional `sass` peer chain, G35) |
| audits (both named, G33) | `npm audit --omit=dev` → **0** · full `npm audit` → **6 HIGH** (all `braces@3.0.3`, no fixed release, D11 accepted) |
| registry check (read-only) | `typescript 7.0.2` (we are on 5.9.3) · `vite 8.3.4` newest · `quasar 2.35.1` newest · `vitest 5.0.5`, engines `node ^22.12 \|\| ^24 \|\| >=26` ✓, and **`vitest@5.0.5` has no `vite` dependency** → installing it cannot fork the vite version (this was checked because Vitest ≤4 pulls its own vite) |

---

## B. Decisions settled by the user on 2026-10-17 (this is the authority — do not re-litigate)

| # | Decision | What it means in P4 |
|---|---|---|
| **D8** | **yes** — the prettier sweep runs **first, as its own formatting-only commit** (Stage 2, `P4.0`) | every later P4 diff is a pure move |
| **D13** | **run now** — the itemised 22-step `smoke-ui.md` walk happens **before the split**, on the merged P3 stack | Stage 0. It also produces the "before" record the §8.3 exit gate diffs against |
| **D9** | **clear** — the 28 `any` warnings are cleared **by each PR that owns the code** | a running count is logged in §H; the last `any` commit flips `@typescript-eslint/no-explicit-any` from `warn` to `error` and fixes the "SearchBar ×2" comment nit |
| **D12** | **drop** vite 8's optional `sass` peer (+ `@parcel/watcher*`, `node-addon-api`) | Stage 3, in the one stop-Vite window |
| *(jwt-decode)* | **drop** the unused `jwt-decode 4.0.0` | Stage 3, same window (G38: its only `src` mention is a comment at `router/index.ts:42`) |
| **D10** | **approve** the npm 11 install-scripts | Stage 3; `@parcel/watcher` approval becomes moot once D12 removes it → only `postinstall-postinstall` remains |
| *(tests)* | **yes, install Vitest** — the §8.3 exit gate needs `treeOps` / `useSearch` / `vditorConfig` unit tests | Stage 3 installs it in the same stop-Vite window; Stage 3b proves the runner with a test for existing `utils/dateUtils.ts` before any split code exists |
| **P4.9** | **deferred** — TS 5.9.3 → 7.0.2 + `strict` + `noImplicitAny` is **not** inside P4 | Stage 8, its own branch after P4 is merged. P4 must still end with **0** `any` warnings so the flip is free |
| **§8.1 `api/`** | **agreed** — `src/services/` → `src/api/endpoints/` via `git mv`, as a **move-only commit** | Stage 4 / `P4.0d`, before any extraction |
| **branch + tag** | cut `p4/split-browse` from `master` tip; **ask before any tag** | §8.3 names `v0.3.0-frontend-split`; when one is created, record it in HANDOFF §0.1 **and** §0.8/§0.9 and in `MASTER_PLAN` §8.4 + §13 |
| unchanged | **D11** accepted (dev-only `braces@3.0.3`, re-check at P6) · **D3/D6** backend items stay open · **D4** `wip/auth-session` stays parked · **R1** OWASP/NVD **not** started (no `NVD_API_KEY` → never start the keyless feed download) |
| new sub-decisions | **D16** and **D17** below — ask at the moment they come up, defaults are written | |
| **D12b** (new, from Stage 3) | **ANSWERED 2026-10-17 23:1x = option (4)** — vite 8's `peerOptional sass` chain stays, and **it is no longer tracked as debt** | measured: not in `package.json`, only in the lock; `npm uninstall sass` / `npm prune` do nothing; `omit=optional` also deletes `@rolldown/binding-win32-x64-msvc`. Options were **(3)** `.npmrc legacy-peer-deps=true` or **(4)** leave it and stop calling it debt. The agent recommended (4) and the user took it: (3) switches off peer auto-install project-wide (a permanent semantic change to every future install) to remove four packages nothing in `src` imports; (4)'s only cost is that `@parcel/watcher` stays listed in `npm install-scripts ls`, which is honest: it was never approved. **Consequence for every later step: no `sass` / `@parcel/watcher` / `node-addon-api` cleanup is planned, and no `.npmrc` is added** |
| Stage 1 + Stage 2 status | **DONE** — `p4/split-browse` cut from the `master` tip (`f1c163d`) and stayed on (G25); `P4.0` prettier = `f5e6ec8` + `f84aaa3` + `bfd11be`, **`D17` answered with the recommended default** | what came out: 43 files **+2 085 / −2 617**, `Browse.vue` 2 294 → 2 116, `format:check` green for the first time, lint still 0/28 — **but not bundle-neutral (G41)**; measurement: `baseline/format-20261017-p4.0.txt` |
| D16 status | **ANSWERED 2026-10-17 23:1x — the default is approved as written**, ready to run verbatim at `P4.0e` | `src/api/client.ts` = one `axios.create({ baseURL: '/api', withCredentials: true })`, no 401 interceptor, no absolute `VITE_BACKEND_URL` (both stay P6/P7.6, P4 stays behaviour-preserving) |
| P4.0d sub-question | **ANSWERED 2026-10-17 23:1x = leave `src/mappers` where it is** | only `src/services` → `src/api/endpoints` moves in the move-only commit; if §8.1's tree is ever read literally, moving `mappers` is its own later commit |
| **D19** (new, from the `P4.2` browser pass, 2026-10-18) | **ANSWERED 2026-10-18 = option (A) — record `D-5` now, do NOT hot-fix it** | the notes-table **checkbox** path (`@update:selectedNote`, `Browse.vue:73` / `:91`) reaches neither the unsaved-changes guard (`onRowClick` `:905`, `onRowClickFromSearch` `:885`, `:1095`) nor `loadRowContent`: no dialog, no note opened, only the highlight moves (no data risk — the editor keeps showing the note being edited). It is fixed where the code is already scheduled to move: **P4.4** (`notesStore` owns the notes selection) + **P4.5** (`useUnsavedChangesGuard()` wraps **both** paths). Option (B) — hot-fix in `Browse.vue` today — was rejected for the same reason the user rejected a `D-1` hotfix in **D18**: the next PRs would delete it. Workaround written into `docs/baseline/smoke-ui.md` step 12: **click the row, not the checkbox**. `D-4` (the assistant placeholder white-on-white in dark mode) needed no decision of this kind: it is a small self-contained styling defect that no later PR owns, so it got its own fix commit **`P4.fix-3`** — a fix never rides inside a refactor commit |

**D16 (default proposed, confirm at Stage 4/`P4.0e`)** — `src/api/client.ts` = one `axios.create({ baseURL: '/api', withCredentials: true })`, **no 401 interceptor and no absolute `VITE_BACKEND_URL` base yet**. Reason: an absolute base breaks the Vite dev proxy path and a 401 interceptor is a behaviour change; both belong to P6/P7.6 (the "/api-relative" item is already P7.6). P4 stays behaviour-preserving.

**D17 — ANSWERED 2026-10-17 22:0x: the recommended default was taken and executed in `P4.0` (`f5e6ec8`):** prettier had **no config file** in `frontend/notenode-app` (only `.prettierignore`, 5 patterns: `package-lock.json dist node_modules patches *.patch`), so defaults *would* have applied (double quotes, printWidth 80). Measured churn beforehand: **defaults ≈ 5 196 lines** vs **`singleQuote`+`printWidth 120` ≈ 4 779**. (`Browse.vue` alone ≈ 2 700 vs ≈ 2 419; `eslint.config.mjs` 37 vs 10). Executed: `.prettierrc.json` = `{"singleQuote": true, "printWidth": 120}`, added in that same formatting commit (`.prettierignore` untouched). Outcome: **43 files, +2 085 / −2 617 = 4 702 changed lines** against the 4 779 estimate; `singleQuote` matched the style `src/**` already uses, so the sweep converted **no** existing string quote; `Browse.vue` 2 294 → **2 116**; `eslint.config.mjs` cost 10 changed lines, not 37. **The cost found by measuring it: the sweep is not bundle-neutral** — new gotcha **G41**, full A/B in [`baseline/format-20261017-p4.0.txt`](baseline/format-20261017-p4.0.txt).

---

## C. Out of scope for P4 (do not drift)

- **Not merged, ever, in P4:** `baseline/v0.1.1-boot3.5.16` (`b132439`), `wip/auth-session` (`1be4f45`) — **D4**.
- **No P5 work** (ownership/tenancy, soft delete, PATCH semantics, pagination, ProblemDetail, `@Version`) — R9 in the plan and the user's instruction.
- **No TS 7 / `strict` / `noImplicitAny`** (Stage 8), **no vditor 4**, **no MinIO 9**, **no Vitest component/E2E tests** (P6.5 owns Playwright).
- **`backend/**`, `setup/**`, `scripts/**`, `setup/dumps/**` stay untouched** — that is what proves the phase scope: `git diff --stat master p4/split-browse -- backend setup scripts` must be **empty** (as it was for P3). Do **not** add a line-count gate script to `scripts/`; use the one-liner in §E.5 instead.
- No backend restart without need: pid 31268 is the process every 20261017 capture was taken on. If it restarts, the old `JSESSIONID` is dead → fresh browser login before any authenticated re-check.
- No AI assistant features (the panel stays "Not implemented yet").

---

## D. Branch, commit and capture conventions

| Rule | Detail |
|---|---|
| Branch | `git checkout -b p4/split-browse` from `master` tip, **stay on it** for the whole phase (G25: no branch-hopping before a merge) |
| Commit shape | one logical commit per extraction + a separate `test(baseline):` commit for its captures (the P3 shape). Never mix formatting, dependency and behaviour changes in one commit |
| Message prefixes | `refactor(frontend): P4.x …` · `test(frontend): P4.x …` · `chore(frontend): P4.0 …` (formatting) · `chore(deps): P4.0b …` · `test(baseline): …` · `docs(handoff+plan): …` |
| Every code step's gate | `npm run typecheck` → **exit 0** · `npm run lint` → **exit 0**, warnings ≤ the count in §H · `npm run build` → **exit 0** · `npm run format:check` → **exit 0** (true from Stage 2 on) · one anonymous + Bearer capture pair, each diff **header line only** |
| Exit codes | measured **without a pipe** (G39): `npm run typecheck >/tmp/tc.txt 2>&1; echo $?` or `set -o pipefail` |
| Captures | `--save` diffed against `--save` only (G34); labels via `SHAPE_LABEL=` (e.g. `p4.3-bearer`) → `docs/baseline/{smoke,auth-shapes}-<yyyymmdd>-<label>.txt` |
| Docs | a `docs(handoff+plan):` commit at each PR boundary updates this file's §I log; the phase-closing docs commit updates HANDOFF §0.1/0.2/0.3 + new §0.9 (P4 record) and `MASTER_PLAN` §8.4 + §13 |
| Merge | dry run first: `git merge-tree --write-tree --messages master p4/split-browse` (expect exit 0, no conflict messages, merge tree == branch tree), then `git checkout master && git merge --no-ff p4/split-browse -F /tmp/msg.txt`; afterwards `git diff --stat master p4/split-browse` **empty**, `git status` clean, `git ls-files --eol` spot-check (`*.patch` still LF, G29) |
| Tag | **only after asking the user**; `v0.3.0-frontend-split` (annotated) pointing at the **merge commit**, message naming what is still open (R1 OWASP/NVD, D3/D6/D11, `SECRETS.md` §2, P4.9 TS 7, P5 unstarted) |

---

## E. The step list

### Stage 0 — on `master`, **before the split exists**: close D13 (the itemised UI walk)

**0.1 Commit this plan** — `docs(handoff+plan): P4 working plan (decisions D8/D9/D10/D12/D13 settled)` + the HANDOFF §0.3 R4 row pointing at this file. No code.

**0.2 The 22-step walk** (user drives the browser, agent records) → `docs/baseline/ui-walk-20261017-p4-pre.txt`.
Preconditions: `scripts/stack.sh status` shows all five pids; `npm run dev` already up on 5173 (pid 26580); browser logged in — **if `/browse` answers 401, do a fresh Keycloak login** (a `JSESSIONID` dies with the backend process).
Record per step: `OK / FAIL / blocked-why + one line of evidence`. Steps and their P3-era deltas:

| # | Step | What changed since the checklist was written — check this specifically |
|---|---|---|
| 1 | `/` Home card + image + **Login** button | Login is no longer a router push: it calls `sessionStore.redirectToLogin(origin + '/browse')` (`57f116e`) |
| 2 | Login → backend OAuth2 → Keycloak page | the 3 s delay is gone (`VITE_LOGIN_REDIRECT_DELAY_MS`, default **0**) — the redirect must be immediate |
| 3 | land on `/browse`, tree loads, breadcrumb empty, editor shows | one router guard on `/api/check-auth` |
| 4 | click a node → notes table; empty node → empty table, no error dialog | `nodeSelected` guard is real now (was always-true) |
| 5 | **New node** (Node → New) → in tree, survives reload | — |
| 6 | **Rename / Delete node** | labels of `Node → Rename/Delete` now have tooltips (`77129ed`), no hotkey on purpose |
| 7 | **New note** (Alt+N) | the `currentNote.value` guards are real (P2) |
| 8 | type markdown, **Save** (Alt+W or 💾) → toast, survives reload | |
| 9 | save the **same** note twice → "still the same content - skipping", **no** extra `note_history` row | |
| 10 | **Rename note** (Alt+R / F2) | |
| 11 | **Move note** (Note → Move) → second tree, selection follows (`findAndSelectNode`) | |
| 12 | **Unsaved-changes guard**: edit → click another note → "Unsaved Changes / Discard" → Discard loads the other note | P2 removed the invalid `icon: 'warning'` key (checkpoint 3) |
| 13 | **History** dialog: newest-first, clicking a row renders read-only content | `HistoryDialog` has its own Vditor instance + own dark CSS |
| 14 | **Delete note** (Alt+D) → gone from table, history shows the DELETE row | |
| 15 | **Upload** (toolbar) → toast + `![name](/api/attachments/download/<sha>)` inserted, image renders | |
| 16 | upload the **same** file again → "File already exists, using existing entry", same SHA | |
| 17 | **Attachments dialog** → lists active attachments; select → link at cursor | |
| 18 | **Search**: tree + current notes filter instantly; FTS hits load the owning node then open the note | `getIcon` returns `folder` / `description` / `help_outline` glyphs (P3.1) |
| 19 | **Dark / day mode**, **font +/-/reset** | vditor 3.11.3 pins `#2F363D` for `.vditor--dark` upstream again, the app's own CSS pins the same value (checkpoint 1) — check editor, preview **and** history dialog |
| 20 | **Mobile** (< 768 px): drawer with menu groups, mode chip cycles Tree → Editor → (Assistant) | the drawer menu is now the **same** `MenuList variant="drawer"` as the bar (P3.3) and it renders `item.tooltip` |
| 21 | rich blocks: ```math (KaTeX), ```mermaid, ```graphviz, ```java render in preview | 3.11.3's **12** new `--callout-*` variables must be intact (checkpoint 2, patch side `30a06e30…`); KaTeX/Mermaid/Graphviz come from vditor's default CDN → needs internet (G24: this box has it) |
| 22 | menu tooltips render with shortcut text | fixed in P3 (`279bc8a` + `77129ed`): must be **19/19** entries, bar **and** drawer |

Plus the **7 P2-era checkpoints** from `diff-20261017-p2-verification.txt` §"Behaviour changes", re-read with the P3 deltas (they are the ones HANDOFF R2 says must be re-checked): vditor dark panel colour · callout colours · the two Unsaved-Changes dialogs · the real `currentNote.value` / `nodeSelected` guards · `Footer` (**deleted** in P3; `App.vue` 12–18 now only carries the comment explaining why, no commented-out template line remains) · `Login.vue` (**deleted** in P3 — the row is now "the Home Login button works", checkpoint 6 is closed as deleted) · the layout props (`editorClass`/`assistantClass` dropped, `:mobile-mode` no longer passed, `treeData`/`notesData`/`noteColumns` are `required: true`).
Also re-run the **7 P3 click-throughs** (they were 7/7 in `diff-20261017-p3-verification.txt` §5) as part of steps 1–3, 18, 20, 22 so the record is one continuous walk.

**Walk hygiene (this protects the frozen probe fixtures):** make scratch data under a **new** node named `P4WALK`, put the word **`p4walk`** (not "documentation") in the scratch note bodies, and **do not delete node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`** — those are the UUIDs `scripts/shapes.sh` probes (`/notes/parent/{id}`, `/notesHistory/{id}`) and the anonymous smoke fixture `/notes/search?query=documentation`. Steps 5/6/14/15/16 **do write data** → expect `/notenodes/active`, `/notes/sorted`, `/notes/parent/{c0b38e2c…}`, `/notesHistory/{dba2c8c7…}` and `/attachments/list` to move afterwards: that is **data drift, not a regression** (G27) — which is exactly why 0.3 exists.

**0.3 Post-walk capture pair = the new P4 reference chain:** `scripts/smoke.sh --save` → `smoke-20261017-p4-prewalk-anonymous.txt` … order: capture **immediately before** the walk (`…-p4-beforewalk-*`) and **immediately after** (`…-p4-pre-anonymous.txt` + `auth-shapes-20261017-p4-pre-bearer.txt` via a fresh `client_credentials` token, §F.3). Diff after-vs-before → record which probes moved and why (data). **From here to the merge, every step diffs against the previous capture in the chain, header line only.** Note in the record if a fixture UUID became invalid (a deleted note) — then re-point with `SHAPE_NODE_UUID=… SHAPE_NOTE_UUID=…` and say so in the file.

**0.4 Commit:** the walk record + both capture pairs + `docs(handoff+plan)` closing **D13** in HANDOFF §0.3 R2, the §13 UI-gate row in `MASTER_PLAN`, and this file's §I log row.

**0.5 `D18` — the three defects the walk found (all pre-existing, root causes in
[`ui-walk-20261017-p4-pre.txt`](baseline/ui-walk-20261017-p4-pre.txt) §Findings).** **D-1** the Move-note
dialog tree is a **second copy** built only by `loadNodeNodes()` (`Browse.vue:1024-1055`) while node
create/rename/delete patch only `treeData`/`nodeMap` (`:1669-1712`, `:1743-1757`, `TreeService.removeNode`
at `:1838-1855`) → new nodes missing, old labels, **deleted nodes still offered for a move**.
**D-2** `HistoryDialog` writes the preview only from `@row-click` (`:17`, `:250-257`) and has **no watcher
on `selectedHistoryEntry`** (`:16`), so the checkbox selection does nothing. **D-3** both layouts are
always mounted (`#vditor` `DesktopLayout.vue:91`, `#vditorMobile` `MobileLayout.vue:84`) but Vditor is
built **once** from the mount-time `$q.screen` snapshot (`Browse.vue:944-948`) → crossing 768 px shows an
empty editor and a frozen toolbar until a reload. Options **A / B / C** are written out in the walk sheet.
**The plan's lean (to confirm with the user):** put the fix commits at the **front of
`p4/split-browse`, before P4.1**, one commit per defect, each with the full gate block + a capture
pair, each written into `smoke-ui.md` as an intentional behaviour change — so a fix never rides inside
a refactor commit. **D-2** = a 3-line fix (one watcher on `selectedHistoryEntry`). **D-3** = the early
one, because mobile mode has to be testable for every later step: watch the active layout and re-init
Vditor into the other container (P4.2 owns "which layout is active", P4.6 then formalises it through
`useMarkdownEditor` / `vditorConfig`). **D-1 = do NOT hotfix**: the honest fix is one tree, not two, and
that is P4.4's `treeStore` + `treeOps.ts` (risk **R5**); hot-fixing it here would be deleted by that PR.
Until then, `Node → Refresh` is the workaround and it is written in `smoke-ui.md` step 11.

**D18 ANSWERED 2026-10-17 (the user: "ok agreed")** → exactly that shape: **`P4.fix-1` = D-2 (one watcher
in `HistoryDialog`) and `P4.fix-2` = D-3 (re-init Vditor when the active layout changes) as their own
commits at the front of `p4/split-browse`, before P4.1**, each with the full gate block + a capture pair,
each written into `smoke-ui.md` as an intentional behaviour change; **no hotfix for D-1** — it waits for
P4.4's `treeStore` / `treeOps`, and `Node → Refresh` is documented as the workaround until then.

### Stage 1 — cut the branch

`git checkout -b p4/split-browse` (from the Stage 0 tip). Confirm `git status` clean, `git worktree list` = one worktree.

### Stage 2 — `P4.0` the prettier sweep (**formatting only**, D8 = yes)

1. Ask **D17** (defaults vs `.prettierrc.json`, §B) — default: add `.prettierrc.json` `{"singleQuote": true, "printWidth": 120}`.
2. `npm run format` → then **verify no semantic change**: `git diff --stat` (expect ≈ 41 files, ≈ 4.8–5.2 k changed lines, `Browse.vue` ≈ 2.4–2.7 k), `git diff -w --stat` (small, whitespace-only differences shrink; a non-empty `-w` stat is expected because prettier re-wraps lines, so the proof of "formatting only" is **gates + no file renamed + no import changed** — grep `git diff -- package.json package-lock.json src/**/*.ts` for import/identifier changes), `npx vue-tsc -b --force` **exit 0**.
3. Gates: `format:check` exit 0 · `lint` exit 0 / 28 warnings / **0 errors** (if prettier creates lint errors, fix the **formatter config**, never by adding eslint overrides) · `typecheck` 0 · `build` green · capture pair → header line only.
4. Commit `chore(frontend): P4.0 prettier sweep - formatting only (41 files), .prettierrc added` + `test(baseline): P4.0 gate pair`.

### Stage 3 — `P4.0b` the one stop-Vite dependency window (D12 + jwt-decode + D10 + Vitest)

**Stop Vite first (G30)** — pid 26580: Ctrl+C in its terminal, or `taskkill //PID 26580 //F` **only with the user's go** (stack.sh deliberately does not manage it). `scripts/stack.sh status` then shows vite absent; backend 31268 stays up.

```bash
cd frontend/notenode-app
npm uninstall jwt-decode                            # DONE: -1 line package.json, -10 lines lock
npm uninstall sass; npm prune                       # INEFFECTIVE for the sass chain - it is a
                                                    # peerOptional of vite 8 recorded in the LOCK
                                                    # (see D12b in deps-20261017-p4.0b.txt)
npm install -D vitest@5.0.5 --save-exact            # exact pin (G31); vitest pulls no vite of its own
npm install-scripts approve postinstall-postinstall # D10 -> writes allowScripts into package.json
npm install-scripts ls                              # what is left flagged: @parcel/watcher only
npm ci                                              # proves the vditor patch survives a clean install
sha256sum node_modules/vditor/dist/index.css | cut -c1-14   # must be 30a06e30fc9bfb (48552 B, 70 callout lines)
grep -c callout node_modules/vditor/dist/index.css          # 70
find dist -type f | sort | xargs sha256sum | sha256sum      # the neutrality proof: compare before/after
npm run typecheck >/tmp/tc.txt 2>&1; echo "typecheck exit=$?"
npm run lint    >/tmp/lint.txt 2>&1; echo "lint exit=$?"; tail -3 /tmp/lint.txt
npm run build   >/tmp/b.txt  2>&1; echo "build exit=$?"; tail -3 /tmp/b.txt
npm test        >/tmp/t.txt  2>&1; echo "test exit=$?"; tail -3 /tmp/t.txt
npm audit --omit=dev; npm audit                  # both lines named (G33)
git diff --stat -- frontend/notenode-app/package.json frontend/notenode-app/package-lock.json
```
Then **restart Vite** and verify it is really serving: `/` 200, `GET http://localhost:5173/api/check-auth` with `Accept: application/json` → **401** (a 200-with-HTML means the proxy broke; a `SUSPECT` means you hit the wrong port, G3/G18) — plus the anonymous + Bearer capture pair (header line only, backend pid unchanged).
Commits: `chore(deps): P4.0b drop unused jwt-decode + vite 8's optional sass peer; add vitest` (package.json + lockfile only) and, if the approval state is worth recording, `test(baseline): P4.0b dependency + gate pair`.
`package.json` scripts to add in this commit: `"test": "vitest run"`, `"test:watch": "vitest"` (keep `typecheck`, `lint`, `format*` unchanged).

**Stage 3 executed 2026-10-17 21:2x — the full measurement is in
[`deps-20261017-p4.0b.txt`](baseline/deps-20261017-p4.0b.txt). Four things came out differently
than the plan assumed, and they are now the facts to work from:**

1. **`jwt-decode` is gone durably** (-1 line in `package.json`, -10 in the lock).
2. **`sass` / `@parcel/watcher` / `node-addon-api` could NOT be dropped the easy way**: they are not
   in `package.json` at all — they are `peerOptional sass@"^1.70.0" from vite@8.3.4` recorded **in
   `package-lock.json`** (`node_modules/sass` at :3975). `npm uninstall sass` and `npm prune` both do
   nothing. `omit=optional` would also delete **`@rolldown/binding-win32-x64-msvc`** (vite 8 needs it)
   → rejected. A scratch `npm ci` with `.npmrc legacy-peer-deps=true` drops exactly the sass chain,
   keeps the rolldown binding and `sass-embedded`, and reports no unmet peer — but it disables **all**
   peer auto-install for the project. **→ new decision D12b owed: (3) add `.npmrc legacy-peer-deps=true`,
   or (4) leave them and stop treating them as debt.** Nothing in the app depends on them (**G35**).
   **Agent recommendation (21:5x): (4)** — (3) is a permanent project-wide semantic change bought for
   four packages nothing in `src` imports; (4)'s only cost is that `@parcel/watcher` stays listed in
   `npm install-scripts ls`, which is honest (it was never approved).
3. **`allowScripts` is a tracked `package.json` field** — `npm install-scripts approve
   postinstall-postinstall` wrote `{"postinstall-postinstall@2.1.0": true}` into `package.json`
   (**D10** done for that package; `@parcel/watcher` is the only one still flagged, and it disappears
   for free if D12b picks option 3).
4. **The behaviour-neutrality proof for this window is a bundle hash, not a gate**: the whole `dist`
   tree hashed **`013c105859cc16bd` before the window and the same value after it** — so removing
   `jwt-decode` and adding `vitest` changed nothing in what the browser gets. Gates: typecheck 0,
   lint 0/28 (unchanged sites), build 796–870 ms, `npm test` 0 (1 file / 4 tests), audits **0
   (`--omit=dev`)** and **6 HIGH (full, D11 unchanged)**, `npm ci` re-applied the vditor patch
   (`vditor@3.11.3 ✔`, css `30a06e30fc9bfb…` / 48 552 B / 70 callout lines).
   The capture pair for this step moved on **3 of 11 Bearer probes and all three are data written by
   the walk** (`/notenodes/active` 148 → 311 B, `/notes/sorted` 577 → 879 B, `/attachments/list`
   `[]` → 218 B), while both fixture probes stayed identical — the hygiene rule worked (G27).

### Stage 3b — `P4.0c` prove the Vitest harness **before** any split code exists

`vitest.config.ts` (reuse `vite.config.ts` via `mergeConfig` + `test: { environment: 'node' }` — the Quasar sass plugin is not needed for pure-function tests; if it fights, use a standalone config and say why) + `src/utils/dateUtils.test.ts` (existing util, zero behaviour risk). Gate: `npm test` green + typecheck (test files must satisfy `tsconfig.app.json` — if `vitest/globals` types are needed, add them **explicitly**, no `any`) + lint 0. Commit `test(frontend): P4.0c vitest harness + first unit test (dateUtils)`.

### Stage 4 — `P4.0d/e` the `api/` layer (move-only, then the shared client)

- **`P4.0d` move-only:** `git mv src/services src/api/endpoints` (5 files) + rewrite import paths only — **the `src/mappers` question is ANSWERED: `src/mappers` stays where it is**, so there is no second `git mv` here. Gate + pair. Verify `git diff --stat -M` shows pure renames (100% similarity) for the moved files.
- **`P4.0e` client:** add `src/api/client.ts` per **D16** (`baseURL '/api'`, `withCredentials: true`, no interceptor) and switch the 5 endpoint modules to it — no URL string changes, no new headers. Commit `refactor(frontend): P4.0e one axios instance in src/api/client.ts (no behaviour change, no 401 interceptor yet)`.
- `Browse.vue`'s **5** remaining axios calls and `HistoryDialog.vue`'s 1 are **not** removed here — each one is absorbed by the extraction PR that owns it (P4.3 search, P4.4 notes, P4.5 dialogs, P4.7 history). Measured in `P4.0e`: **14 call sites / 13 distinct URLs = 7 endpoint paths + 5 `Browse.vue` + 1 `HistoryDialog` + the guard**; `Browse.vue`'s `/api/notenodes/active` string inside the tree-load error message is dialog **text**, not a request. The §8.3 "no axios outside `api/`" gate is proven at the end with `grep -rn "from 'axios'" src` → only `src/api/*` (the `router/index.ts` guard also moves onto the client in P4.0e).

### Stage 5 — `P4.1 … P4.8` the extractions (order is fixed, §8.2; do not reorder)

> **The line numbers in this table are the pre-split ones and they are already stale** — `P4.0` re-wrapped every
> file, `P4.1` removed the menu model, `P4.2` removed the layout chrome (`Browse.vue` is **1 967** lines now, not
> 2 294). Use them as *what to look for*, never as *where it is*: re-measure the line numbers on the current tree
> at each step, as `P4.1` did for `modelItems` (plan 384–700, measured 320–473).

| Step | Extract from `Browse.vue` | New home | Watch out for (measured in the tree today) | `any` sites expected to clear |
|---|---|---|---|---|
| **P4.1** | `modelItems` (384–~700) + the menu plumbing | `features/ui/useMenu.ts` (or `src/models/MenuModel.ts` + a `buildMenu()` factory); `MenuList.vue` stays as rendered | **the shortcut handler stays global for now** (P4.8 moves it); every one of the 19 entries must still carry its tooltip | 0 |
| **P4.2** | `showSidebar` / `sidebarWidth` / `startResize`/`onResize`/`stopResize` (362–382) / `toggleSidebar` / `toggleAssistant` / `mobileMode` / `mobileMenuOpen` / font handlers (673–722) + day-night | `features/navigation/useLayoutPanels.ts` + **`stores/uiStore.ts` owning `isDark`** | `isDark` is **also consumed by `HistoryDialog`** (which re-declares it) — one source, one direction; the resize listeners must be removed on unmount (they use `document.addEventListener`, 365–376) | 0 |
| **P4.3** | `searchQuery`, `fetchSearchResults` (1885), `findMatchingNodes` (1905), `filteredSuggestions`, `onAutocompleteSearch` (1952), `onAutocompleteSelect` (2001), `getIcon` (1957), `onRowClickFromSearch` (1134) | `features/search/useSearch.ts` + `SearchBar.vue` (already 87 lines) | the FTS flow "load parent node then open note" stays **one function**; the `pi pi-`-free icon names must survive (re-run `grep -rn "pi pi-" src` → 0, and **do not write a comment containing the literal pattern**, G36) | 5 (`SearchBar` 3, `SuggestionItem` 2) |
| **P4.4** | tree + notes loading: `loadNodeNodes` (1024), `onNodeSelect` (1060), `onNodeUnselect` (1098), `treeData`/`nodeMap`/`selectedKeys`, `moveNote*` (329–332, 1103), `findAndSelectNode` (2120), `updateNewNodeAppendChild` (1646), `updateTreeNodeField` (1743) | `stores/treeStore.ts` + `stores/notesStore.ts` + `features/tree/treeOps.ts` (**pure functions → unit tests in this same PR**) | **R5 / the real risk:** `nodeSelected` ↔ `nodeMap` ↔ `selectedKeys` ↔ `notesData`; **`onNodeSelect` is called from 3 places**; the QTable column typing (`QTreeNode`, `QTableColumn`) and the `align` literal widening. **Also half of D-5** (decision **D19**): the notes-table selection wiring — the two `@update:selectedNote="selectedNote = $event"` bindings and `selectedNote` itself — lands in `notesStore` here, which is where the checkbox path can finally be reconciled with the row-click path (`useLayoutPanels.test.ts` currently asserts those bindings still exist in the template) | 6 (`treeService` 3, `Browse` node/tree ones) |
| **P4.5** | the 8 dialogs + their confirm handlers (`handleNewNode`…`handleDeleteNote`, 1271–1645, `closeDialog*`) | `features/*/…Dialog.vue` + store actions + **`useUnsavedChangesGuard()`** shared (`hasContentChanged`) | keep the **unsaved-changes guard** identical (step 12 of the walk); `MoveNoteDialog`'s writable computed is already renamed `moveNoteSelectedModel` (P2). **And close D-5 here** (decision **D19** deferred it to this PR): `useUnsavedChangesGuard()` must wrap **both** paths — the three open-a-note call sites (`onRowClick`, `onRowClickFromSearch`, the history/attachment one) **and** the notes-table checkbox selection that currently bypasses the guard entirely | 5 (`MoveNoteDialog` 3, `Browse` dialog ones) |
| **P4.6** | `new Vditor(...)` (948+), the **two duplicated toolbar arrays (~120 lines inline SVG)**, save/rename/delete handlers, the upload `success` callback that inserts Markdown, `getVDitorContent` (647), `vditorContent` | `features/editor/useMarkdownEditor.ts` + `editorStore.ts` + `features/editor/vditorConfig.ts` (`desktopToolbar()` / `mobileToolbar()`) | the upload `success` handler signature (leading-underscore params are the eslint-blessed style); the patched CSS must still be the loaded one (`import 'vditor/dist/index.css'` → patched 3.11.3, `30a06e30…`); do **not** upgrade vditor (P7.4) | 3–4 |
| **P4.7** | history + attachments panels (`handleHistory` 728, `closeDialogHistory` 1879, `closeDialogAttachment` 2072, `onRowAttachmentClick` 2075) | `features/history/` + `features/attachments/` (dialogs already exist at 304 / 124 lines) | `HistoryDialog` **owns its own Vditor instance** → it must consume `vditorConfig.ts`, and its dark CSS duplicates `Browse`'s; its 304 lines must also land ≤ 250 | 2 |
| **P4.8** | `handleKeyDown` (733–~790) + the `addEventListener('keydown')` in `onMounted` (792–800) + the `handleCut/Copy/Paste` stubs (658–660) | `features/navigation/useShortcuts.ts`, mounted **once** in the view | **G37 must not regress:** the clipboard keys are **Alt-only** (`if (clipboardKey && !event.altKey) return;`) and `ctrlKey` stays out of the hotkey test (AltGr = ctrl+alt); `Cmd+W`/`Cmd+N` stay swallowed on purpose; no double-registration on HMR | 1–2 |
| **final** | collapse the view | `git mv src/views/Browse.vue src/views/BrowseView.vue` (route `/browse` unchanged) + delete the 60-line `return {…}` at 2138 → `<script setup>` composition only | **G39's `TS18004`**: deleting a handler that is still listed in the returned object. Do it in small commits, `typecheck` after each | remainder → **0** |

Per step: gates + capture pair (header only) + §I log row + the Vitest test for whatever became pure (`treeOps` in P4.4, the `useSearch` mapping in P4.3, `vditorConfig` in P4.6) + a `docs(handoff+plan):` touch every 2–3 steps.

### Stage 6 — P4 exit gate (§8.3, measured, no pipes)

```bash
# line-count gate: BrowseView <= 200, nothing > 250
find frontend/notenode-app/src -name '*.vue' -o -name '*.ts' | xargs wc -l | sort -n | tail -15
# axios gate: only inside src/api/**
grep -rn "from 'axios'" frontend/notenode-app/src
# PrimeVue gate (P3's, still must hold, G36: never put the literal pattern in a comment)
grep -rn "pi pi-" frontend/notenode-app/src ; grep -rn "primevue" frontend/notenode-app/src frontend/notenode-app/package.json
# warnings gate
npm run lint >/tmp/lint.txt 2>&1; echo "exit=$?"; tail -3 /tmp/lint.txt     # 0 errors / 0 warnings expected
npm test ; npm run typecheck ; npm run build ; npm run format:check
git diff --stat master p4/split-browse -- backend setup scripts frontend/notenode-app/package-lock.json   # scope named (G40)
```
**Behaviour gate:** the **second** 22-step walk (`ui-walk-…-p4-acceptance.txt`) against the Stage 0 record → **zero behavioural diff** vs the pre-P4 walk (the pre-P4 walk is itself the "v0.1.0-baseline + P3 fixes" reference; the diff vs `v0.1.0-baseline` is inherited from `docs/baseline/README.md`, do not re-derive it). **It must be run per-step with evidence, with Vite up** (the 19 Stage-0 OK cells are a user batch — see the walk sheet's "Evidence level" section), and it has three named intentional changes to expect instead of regressions: **step 13** (`P4.fix-1`, checkbox AND row click render the history preview), **step 20** (`P4.fix-2`, the editor follows the active layout) and **step 19/20's assistant panel** (`P4.fix-3`, legible in **both** themes — open it with the lightbulb in Day **and** Night mode, desktop and mobile). Two rows must be tested on **both** paths, because that is where the defects live: **step 12** (click the row **and** tick the checkbox: after P4.5 both must raise "Unsaved Changes / Discard"; today only the row does — D-5) and **step 11** (D-1, expected to pass for the first time once P4.4's single `treeStore` exists; until then `Node → Refresh`). Then the post-acceptance capture pair (the acceptance walk writes data too → the pair becomes the reference handed to P5).

### Stage 7 — close the phase

docs commit first (HANDOFF §0.1 rows, §0.2 P4 row, §0.3 R-table: D8/D9/D10/D12/D13 closed, new §0.9 P4 record, new gotchas if any — **G41 is now used by `P4.0`** (a formatting sweep is never bundle-neutral; see §R). The **G41 candidate predicted in §E Stage 0.3 — a walk step invalidating a `shapes.sh` fixture UUID — never happened**, so no gotcha was issued for it; both fixtures survived the walk, `MASTER_PLAN` §8.4 sign-off + §13 rows, this file's §I closed) → then `git merge-tree` dry run → `git merge --no-ff p4/split-browse -F /tmp/msg.txt` → re-measure every gate **on the merged tree** + a post-merge capture pair → **ask the user about `v0.3.0-frontend-split`**, and if yes create the annotated tag **on the merge commit** and immediately record it in HANDOFF **§0.1 and §0.8/§0.9** (and this file). Post-tag commits are then counted with `git log --oneline v0.3.0-frontend-split..master`, never with a hash copied into a doc (G40).

### Stage 8 — after P4 is merged (not part of the P4 branch)

`p4.9/typescript7-strict`: TS 5.9.3 → **7.0.2** and the flags that are **not already on** — measured
2026-10-17: `tsconfig.app.json` **already has `strict: true`** (so `noImplicitAny` is already on; the
28 warnings are *explicit* `any`, which `strict` permits) → what P4.9 actually adds is the major TS
bump plus the extra strictness `strict` does not cover (`noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`, maybe `noPropertyAccessFromIndexSignature`) **and** flipping
`@typescript-eslint/no-explicit-any` → `error` (its reason block in `eslint.config.mjs` gets rewritten:
the "28 sites" list and the SearchBar ×2 typo are replaced by "cleared during P4.1–P4.8"). Separate
commit per file-cluster, same gates, `npm run lint` must stay 0/0. Then P5 (never started in this plan).

---

## F. Gate recipes (copy-paste, exact)

**F.1 Frontend gate block** (run from `frontend/notenode-app`; exit codes measured without pipes, G39):
```bash
npm run typecheck >/tmp/tc.txt 2>&1; echo "typecheck exit=$?"; tail -5 /tmp/tc.txt
npm run lint     >/tmp/lint.txt 2>&1; echo "lint exit=$?"; tail -3 /tmp/lint.txt
npm run build    >/tmp/b.txt  2>&1; echo "build exit=$?"; tail -3 /tmp/b.txt
npm run format:check >/tmp/f.txt 2>&1; echo "format exit=$?"; tail -2 /tmp/f.txt
npm test         >/tmp/t.txt  2>&1; echo "test exit=$?"; tail -5 /tmp/t.txt
```

**F.2 Backend capture pair** (run from the **repository root**; both are read-only, `--save` writes into `docs/baseline/`, and only `--save` vs `--save` may be diffed, G34). The two harnesses differ in naming: `shapes.sh` takes `SHAPE_LABEL=`, **`smoke.sh` has no label** — it always writes `docs/baseline/smoke-<date>.txt`, so rename it immediately after `--save` (that is how the P3 `smoke-…-p3.1-anonymous.txt` names were made):
```bash
scripts/stack.sh status
SHAPE_LABEL=p4.3-bearer scripts/shapes.sh --token "$(cat /tmp/access_token)" --save
scripts/smoke.sh --save && mv docs/baseline/smoke-$(date +%Y%m%d).txt docs/baseline/smoke-$(date +%Y%m%d)-p4.3-anonymous.txt
git diff --no-index docs/baseline/smoke-20261017-<previous>-anonymous.txt docs/baseline/smoke-20261017-p4.3-anonymous.txt
```
Pass condition: **diff exit 1 with exactly one hunk, on line 1** (the timestamp; for `shapes.sh` the label is also in that header line). Two byte-identical files give diff exit 0 — the P1.1 re-capture was that case. Anything else = explain it as code or as data (G27) before continuing. A `client_credentials` token lives **300 s**: fetch it, then probe immediately.

**F.3 Fresh Bearer token** (client_credentials; the secret lives in the git-ignored
`backend/src/main/resources/application-dev.yaml`, **never printed**, `expires_in 300`):
```bash
SECRET=$(sed -n 's/^[[:space:]]*client-secret:[[:space:]]*//p' backend/src/main/resources/application-dev.yaml | head -1)
curl -s -X POST http://localhost:8081/realms/notenode/protocol/openid-connect/token \
  -d "grant_type=client_credentials" -u "notenode_backend:${SECRET}" | jq -r .access_token > /tmp/access_token
wc -c /tmp/access_token          # never cat the token into a log or a capture file
unset SECRET
```
Verified already: `application-dev.yaml:17` = `client-secret:` under `client:` (`client-id: notenode_backend` at :16, `provider:` **nested under `client:`** at :18 — G16 intact). Neither the secret nor the token may reach stdout or a capture file.

**F.4 Session-cookie variant** (only if the Bearer path is not enough; the cookie name is `JSESSIONID` and it **dies with the backend process**): copy from DevTools into the ignored `logs/jsessionid.txt`, then `scripts/shapes.sh --cookie "JSESSIONID=$(cat logs/jsessionid.txt)" --save`.

**F.5 OSV substitute** (gate 1 substitute only — never write "the vulnerability scan passed" without naming the tool, G23): `cd backend && ./mvnw dependency:list -DincludeScope=runtime -DoutputFile=/tmp/deps.txt` then `python scripts/osv-scan.py /tmp/deps.txt`. **Not needed for a frontend-only step** (the backend graph does not move); run it once at the phase close. **Never** run `./mvnw clean verify` without `NVD_API_KEY`.

---

## R. P4 rulebook (the gotchas that can bite P4, one line each — full text in HANDOFF §4)

| # | Rule |
|---|---|
| **G25/G17** | Stay on `p4/split-browse` for the whole phase; no branch-hopping before a merge; old-runtime runs go in a throw-away worktree. Dry-run every merge with `git merge-tree --write-tree --messages` |
| **G29** | `*.patch` / `*.diff` / `*.mjs` / `*.cjs` / `.prettierignore` stay **LF** — after adding `.prettierrc.json`/`vitest.config.ts` check `git ls-files --eol` |
| **G30** | **Stop Vite before any `npm install`/`uninstall`/`ci`** (pid 26580). Restart it and re-verify `/` 200 + `/api/...` 401 afterwards. This is why the dependency work is one window, Stage 3 |
| **G31** | Read versions from `package-lock.json`, not `package.json` |
| **G32** | Never re-apply an old patch wholesale: after Stage 3 verify the **patched** vditor css is `30a06e30fc9bfb…` / 48 552 B / 70 callout lines |
| **G33** | An audit line must name its scope: `npm audit --omit=dev` **and** full `npm audit` |
| **G34** | Harness exit codes/formats are only comparable `--save` vs `--save`; `shapes.sh` without `--save` exits 1 and that means nothing |
| **G26** | Canonical hashes compare only within one harness (`shapes.sh` ↔ `shapes.sh`) |
| **G27** | Payload captures are data-sensitive: the UI walk writes data → re-capture both sides; prove code-vs-data with an A/B, not with a raw diff |
| **G21** | Never conclude "payload changed" from a raw byte diff; compare `code` / `bytes` / canonical hash / key set |
| **G39** | Measure a gate's exit code without a pipe; the `TS18004` trap is exactly what happens when a handler is deleted but still listed in the 60-line `return {…}` |
| **G40** | Name the endpoints **and the scope** of every diff stat (`git diff --shortstat <a> <b> -- frontend`), re-measure after the last amend |
| **G41** (used — by `P4.0`, not by the walk) | A formatting sweep is **never** bundle-neutral, so the dist tree hash proves neutrality only for **dependency** windows: Vite's SFC scope ids and CSS-module class names are **content-derived** (they move whenever a file is re-wrapped) and prettier's Vue template whitespace changes Vue's **compiled static text strings** (12 text nodes lost a leading/trailing space in `P4.0`). The canonical dist hash now has an **era boundary**: `013c105859cc16bd` before `P4.0`, `dcbd16ce10f1ac80` from `P4.0` on — and reproducing either needs the git-ignored `.env.local`, because `VITE_*` is inlined into the bundle |
| **G42** | `find dist -type f \| sort \| xargs sha256sum \| sha256sum` hashes `sha256sum`'s **output including its path column** → the value depends on the **working directory**. From `frontend/notenode-app` (relative `dist`): `dcbd16ce10f1ac80` post-`P4.0`; from the repo root the same bytes: `0dbc26feae4315e6`. Always take it from `frontend/notenode-app` and name the directory (chain: `dcbd16ce10f1ac80` → `00d4bbecbcdaca1a` after `P4.fix-1` → `498f70558b30f532` after `P4.fix-2` → `fa7af6c0ecf59738` after `P4.0d` → `564f78d92e90c754` after `P4.0e` → `0f6a2e214778b87d` after `P4.1`) |
| **G43** (issued 2026-10-18, from `P4.1`) | `git commit -F /tmp/msgN.txt` reads whatever that file **already contains**. `/tmp` on this box is shared across sessions and full of old `msg_*.txt` / `msgN.txt` files (`ls /tmp/msg*` shows ~20), and MSYS `/tmp` is **not** where a tool writing `/tmp/x.txt` put it — so the `P4.1` commit landed with **`P4.fix-1`'s message** on the correct tree. No gate can see this: typecheck / lint / build / format / the capture pair were all green, `git status` was clean, and the diff was exactly right | Write commit-message files under the **git-ignored `logs/`** (ignored: `logs/` at `.gitignore:40`), named for the step (`logs/msg_p41.txt`), and `head -1` them before committing. If the message was wrong, `git commit --amend -F logs/…` then **re-measure every gate** (G40) — an amend changes the commit, and here it changed nothing else |
| **G36** | Acceptance greps must not match their own comment (`pi pi-`) |
| **G38** | A dependency can be kept alive by commented-out code — say which grep proved a package is unused |
| **G18/G3** | Anonymous probes answer **401** with `Accept: application/json` and **302** with `text/html`; 8080 is a foreign server, NoteNode is 8085 |
| **G7/G22** | Never delete or move anything in `setup/dumps/`; those dumps are PG 17.5 archives this box cannot restore |
| **G16** | If any `application.yaml` oauth2 block is ever touched, `client.provider` stays **nested under `client:`** and the app must be booted once (not expected in P4 — backend is out of scope) |
| **G11** | `JAVA_HOME` is not set in MSYS shells; `scripts/stack.sh` handles it, `./mvnw` by hand needs the export |

---

## I. Running log (fill this in as we go — it is the thing the next session reads first)

| Step | Commit | Gates (typecheck / lint / build / format / test) | Captures written (and diff vs previous) | `any` warnings left | Notes |
|---|---|---|---|---|---|
| 0.1 plan committed | `231a776` (docs only) | n/a — no code touched | — | 28 | HANDOFF R2/R4 + docs/README rows in the same commit |
| 0.3a **pre-walk** pair taken 21:10 (so the walk's "before" side is fresh) | next commit | `stack.sh status`: all five up, backend still pid **31268** | `smoke-20261017-p4-beforewalk-anonymous.txt` + `auth-shapes-20261017-p4-beforewalk-bearer.txt`, each vs its `postp3` side = **line 1 only** → today's data state == the P3-era state | 28 | token grant HTTP 200 / `expires_in 300`, secret never printed |
| 0.2 UI walk (D13 closed) | **this commit cluster** | n/a — no code changed | record sheet **complete**: `ui-walk-20261017-p4-pre.txt` = 22/22 rows + the 7 P2-era checkpoints + the post-walk table + a new "Evidence level" section | | **19 OK + 3 FAIL**; the 19 are `OK (user-reported batch)` — one sentence ("mostly ok for the UI part, not a problem"), no per-step evidence; steps 11/13/20 are the only rows with evidence **and** root causes |
| 0.2 walk — 3 FAILs recorded, root causes measured | `cb963ef` | n/a (no code changed) | findings section D-1 / D-2 / D-3 with `file:line` evidence | | steps 11, 13, 20; **all pre-existing**; nothing of P4 caused them |
| 0.3 pre/post-walk pairs | **this commit cluster** | `stack.sh status`: PG 7448 · MinIO 24984 · Keycloak 23732 · backend **31268** (not restarted) · vite **down** | pre side `e0580eb` · **post side now written**: `smoke-20261017-p4-pre-anonymous.txt` (diff vs beforewalk = **line 1 only**, 11/11 probes `401`) + `auth-shapes-20261017-p4-pre-bearer.txt` (diff = **2 hunks, 3 of 11 probes moved, all data**: `/notenodes/active` 148→311 B, `/notes/sorted` 577→879 B, `/attachments/list` 2→218 B; the other 8 identical) | 28 | **this pair is the P4 reference chain** — every step to the merge diffs against the previous capture, header line only. Both fixture probes intact → the fixture-UUID gotcha predicted in §E never happened (the **G41** number was later used by `P4.0`), no `SHAPE_*_UUID` re-point |
| 1 branch cut | `p4/split-browse` from the `master` tip (`f1c163d`); **stayed on it ever since** (G25) | clean tree before and after; `git worktree list` = one worktree (the scratch worktree used by the `P4.0` A/B was removed) | 14 commits since `v0.2.1` (`git log --oneline v0.2.1..HEAD`) | | |
| 2 `P4.0` prettier | **`f5e6ec8`** (sweep) + **`f84aaa3`** (captures + measurement) + **`bfd11be`** (docs) | typecheck **0** · lint **0 / 28** (identical sites; formatting cleared none of them) · build **0** · **`format:check` 0 — green for the first time** · test **0** (4 tests) | `smoke-20261017-p4.0-anonymous.txt` + `auth-shapes-20261017-p4.0-bearer.txt`, each vs the `p4-pre` side = **line 1 only** · `format-20261017-p4.0.txt` = the neutrality measurement | 28 | **D17: the recommended default.** `git diff -M --summary` empty, 106 module specifiers identical per file, `git diff --stat -- backend setup scripts` **empty**. **Not byte-neutral: `013c105859cc16bd` → `dcbd16ce10f1ac80` (G41)** |
| fix-1 `D-2` history selection watcher | **`ae61b07`** (watcher +18 lines + `smoke-ui.md` step 13 rewrite + walk-sheet mark) + **`69083c7`** (captures) | typecheck **0** · lint **0 / 28** (adds no `any`) · build **0** (791 ms) · format:check **0** · test **0** (1 file / 4 tests) | `smoke-20261017-p4.fix1-anonymous.txt` + `auth-shapes-20261017-p4.fix1-bearer.txt`, each vs its `p4.0` side = **exit 1, line 1 only** (11/11 probes unchanged, backend pid 31268 untouched) | 28 | agreed D18, before P4.1. **Re-checked after the commit: the user re-walked step 13 alone with Vite up (pid 30552) and reported it OK, including both sub-checks (row click unchanged, unchecking keeps the last entry)** — recorded in the walk sheet as `OK (user, per-step, post-fix)`, not as agent evidence; dist `dcbd16ce10f1ac80 → 00d4bbecbcdaca1a` (expected for a behaviour change, G41; that hash is only comparable when taken from `frontend/notenode-app`, G42) |
| fix-2 `D-3` editor re-init on layout change | **`29cba0e`** (Browse.vue: `buildEditor(…)` + `watch(computed(() => $q.screen.lt.md))` + `smoke-ui.md` step 20 rewrite) + **`9592c9d`** (captures + the step-13 re-check record) | typecheck **0** · lint **0 / 28** (adds no `any`) · build **0** (841 ms) · format:check **0** · test **0** (1 file / 4 tests) | `smoke-20261017-p4.fix2-anonymous.txt` + `auth-shapes-20261017-p4.fix2-bearer.txt`, each vs its `p4.fix1` side = **exit 1, line 1 only** (11/11 probes unchanged) | 28 | agreed D18, before P4.1. Diff scope `src/views/Browse.vue`: 115/66 lines, `git diff -w` = 53/5 (the rest is the indentation the move into the builder needs); Browse.vue 2116 → 2165. **Then RE-WALKED in a browser: the user walked step 20 alone (23:1x, Vite up on 5173) and reported it OK** — recorded in the walk sheet as `OK (user, per-step, post-fix)`. dist `00d4bbecbcdaca1a → 498f70558b30f532` |
| fix-1 sub-checks confirmed + **G42** issued (docs only, 23:3x) | **this commit** | n/a — no code touched, gates unchanged (0 / 0-28 / 0 / 0 / 0 on the last measured tree) | walk sheet step 13 now names both sub-checks; `HANDOFF` §0.2 got a P4.fix row and §4.6 got **G42**; this file got **§J.1**, the short resume prompt | 28 | step 13 sub-checks closed here; step 20 was still owed at this point (closed in the next row) |
| **fix-2 re-walked in a browser — walk step 20 OK** (docs + captures, 23:1x–23:2x) | **this commit** | re-measured §F.1 on this tree at 23:14: typecheck **0** · lint **0 / 28** · build **0** · format:check **0** · test **0** (1 file / 4 tests) · dist from `frontend/notenode-app` (G42) = **`498f70558b30f532…`**, i.e. the chain tip unchanged (no code changed) | **`smoke-20261017-p4.fix2walk-anonymous.txt`** + **`auth-shapes-20261017-p4.fix2walk-bearer.txt`** (token grant HTTP 200 / `expires_in 300`, secret never printed; backend still pid **31268**), each vs its `p4.fix2` side = **exit 1, one hunk, line 1 only** → **the step-20 re-walk wrote no data, the reference chain is unbroken** (G27 check done properly, not assumed) | 28 | The user re-walked **step 20 alone** with Vite up and reported **OK**: with an unsaved edit open, crossing 768 px down and back up left the editor **non-empty in both directions**, the **text survived** the rebuild, the **toolbar matched the layout**, **dark mode** survived, and clicking another note **still raised** "Unsaved Changes / Discard" → **D-3 closed on user evidence** (same evidence level as D-2). Walk sheet row 20 + its Findings status + the Evidence-level table updated; `smoke-ui.md` note now reads **D-1 open / D-2 closed / D-3 closed**. Vite pid churn noted (30552 → 17744 / 18796); `/` 200 and `/api/check-auth` 401 re-verified through the dev proxy (G18/G3) |
| 3 `P4.0b` deps | **`ed767f6`** | typecheck 0 · lint 0/28 · build 796–870 ms · test 0 · `npm ci` + patch ✓ | `smoke-20261017-p4.0b-anonymous.txt` (line 1 only), `auth-shapes-20261017-p4.0b-bearer.txt` (8/11 identical, 3 moved = **data from the walk**), `deps-20261017-p4.0b.txt` | 28 | Vite stopped for this window only (user stopped it); **dist tree hash unchanged `013c105859cc16bd`** = the neutrality proof; **D12b owed** (sass chain lives in the lockfile, not in `package.json`) |
| 3b `P4.0c` vitest harness | **`2e8c017`** | typecheck 0 · lint 0/28 · build 796 ms · **test 0 (1 file / 4 tests / 117 ms)** | — | 28 | `vitest.config.ts` + `src/utils/dateUtils.test.ts` + `tsconfig.node.json` include; harness proven before any split code exists; `format:check` now 43 files |
| 4 `P4.0d` `api/` move-only | **`1b66a00`** (move + import rewrites) + **this commit** (captures + this row) | typecheck **0** · lint **0 / 28** (clears none — the 3 `treeService` `any` sites are P4.4's) · build **0** · format:check **0** · test **0** (1 file / 4 tests) | `smoke-20261017-p4.0d-anonymous.txt` + `auth-shapes-20261017-p4.0d-bearer.txt`, each vs its `p4.fix2walk` side = **exit 1, one hunk, line 1 only** (11/11 anonymous `401`, 11/11 Bearer identical) | 28 | `git mv src/services → src/api/endpoints` (5 files); **`src/mappers` stays** (answered). Diff stat, scope named (G40) `frontend/notenode-app/src`: 6 files, 8 / 8. Rename similarity (`-M --summary`): noteService **100 %**, treeService **100 %**, nodeTreeService **96 %**, nodeService **91 %**, attachmentService **77 %** — **the plan's "100 % similarity for the moved files" is not attainable**: 3 of the 5 import `../models/...` themselves, so one level deeper they must read `../../models/...`. The move-only proof used instead: all **8** changed line pairs are import specifier lines, and `grep -rn "services" src` is empty. Only importer touched: `Browse.vue` (5 lines); no config file ever named `src/services`. dist `498f70558b30f532 → fa7af6c0ecf59738` (7 files, same names) — G41: the dist hash is a neutrality proof for **dependency** windows, not for a source move |
| 4 `P4.0e` shared client | **`939db0e`** (client + endpoints + guard + `client.test.ts`) + **this commit** (captures + this row) | typecheck **0** · lint **0 / 28** (clears none, adds none) · build **0** · format:check **0** · test **0** (**2 files / 11 tests**) | `smoke-20261017-p4.0e-anonymous.txt` = **line 1 only** vs its `p4.0d` side (11/11 `401`) · `auth-shapes-20261017-p4.0e-bearer.txt` = **one probe moved: `/notenodes/active` 311 → 474 B (`e0769a59…` → `e280d2ae…`), 10 of 11 identical** — **data**, the P4WALK scratch node the user created/renamed during the P4.0e browser check (live re-probe: 3 items / 474 B); both fixture probes unchanged (`/notes/parent/c0b38e2c…` 410 B, `/notesHistory/dba2c8c7…` 963 B) → **the first chain step that is not line-1-only, and the first one where the move is provably data, not code** (these probes curl 8085 directly, the SPA is not in the path) | 28 | **D16 executed as written.** The gate-blind failure mode of this step is `/api/api/...` (axios joins `baseURL` + relative path) — answered by `src/api/client.test.ts`: no-network adapter + axios's own `getUri()` → the 8 client paths equal the pre-client URIs, verbs preserved, `withCredentials` true on all 8, zero interceptors, plus a test that keeping the prefix really doubles it; and the untouched sites (5 `Browse.vue` + 1 `HistoryDialog`) are asserted from their own source text via Vite `?raw` (no `node:fs`: the project has no `@types/node`). **Browser evidence came first, per the user's rule:** the user ran the login round trip, tree load, notes-by-parent, node create/rename/delete, attachments dialog and the two untouched paths as controls, no `/api/api/` request seen — **only then was the commit made.** dist `564f78d92e90c754` (7 files, from `frontend/notenode-app`, G42) |
| 5 `P4.1` menus | **`31a614b`** (menu model → `src/features/ui/useMenu.ts` + `useMenu.test.ts` + `Browse.vue`) + **this commit** (captures + this row) | **re-measured after the commit** (§F.1, no pipes): typecheck **0** · lint **0 / 28** (clears none — P4.1 was never expected to, the plan gives it 0) · build **0** (824 ms) · format:check **0** · test **0** (**3 files / 15 tests**) | `smoke-20261017-p4.1-anonymous.txt` + `auth-shapes-20261017-p4.1-bearer.txt`, each vs its `p4.0e` side = **exit 1, one hunk, line 1 only** → 11/11 anonymous probes still `401`, 11/11 Bearer probes identical in `code` / `bytes` / `canonical_sha256` / key sets → **the user's menu pass wrote no data, the reference chain is unbroken** (G27 measured, not assumed; backend still pid 31268, token grant HTTP 200 / `expires_in 300`, secret never printed) | 28 | Menu model moved **verbatim**: 5 groups / 19 entries / 19 tooltips / all icons and the explanatory comments ("no shortcut on purpose", the Alt-only Edit stubs, the P3.2 Documentation note). `Browse.vue` now builds it as `const { modelItems } = useMenu({ …19 thunks… })` — the **thunks are load-bearing**: the menu is built at the top of `setup()` while the handlers are declared further down, so passing the functions directly would hit them before initialisation. `import type { MenuGroup }` left `Browse.vue` (the type stays in `src/models/MenuModel.ts` as the `useMenu` ↔ `MenuList.vue` contract). Plan said `modelItems` lived at 384–~700; **measured 320–473** (the plan's line numbers predate `P4.0`'s re-wrap). `useMenu.test.ts` is the preservation proof no gate can give: 19 tuples pinned in order, tooltip non-empty on every entry (walk step 22, bar AND drawer), every `command` called against recording handlers. **Evidence level: the browser pass is USER-REPORTED, given as one pass, not itemised per entry** — the agent saw no browser. dist `564f78d92e90c754 → 0f6a2e214778b87d` (7 files, from `frontend/notenode-app`, G42) — measured on the dirty tree **and again after the commit: identical**. New gotcha **G43** (the stale-`/tmp` commit-message file). Operationally: `git diff HEAD --stat -- backend setup scripts` **empty**, every touched/new file LF (G29), `Browse.vue`'s return object still lists `modelItems` so `TS18004` did not spring |
| 5 `P4.2` layout panels + `uiStore` | **`67f4d7a`** (move + `useLayoutPanels.test.ts`) + **this commit** (captures + this row) | re-measured **after** the commit (§F.1, no pipes): typecheck **0** · lint **0 / 28** (P4.2 owns none — clears none, adds none) · build **0** (804 ms) · format:check **0** · test **0** (**4 files / 35 tests**, was 3 files / 15) | `smoke-20261018-p4.2-anonymous.txt` + `auth-shapes-20261018-p4.2-bearer.txt` (first pair dated 20261018 — the date rolled over; token grant HTTP 200 / `expires_in 300`, secret never printed, token written to the git-ignored `logs/`), each vs its `p4.1` side = **exit 1, one hunk, line 1 only** → 11/11 anonymous probes still `401`, 11/11 Bearer probes identical in `code` / `bytes` / `canonical_sha256` / key sets → **the user's 10-item browser pass wrote no data, the chain is unbroken** (backend still pid 31268) | 28 | `src/features/navigation/useLayoutPanels.ts` (266 lines) + `src/stores/uiStore.ts` (37) + `useLayoutPanels.test.ts` (248) + `Browse.vue` 2038 → **1967**; scope `frontend/notenode-app/src` = **4 files, +601 / −121** (G40); `git diff HEAD --stat -- backend setup scripts` **empty**; all new text files LF (G29). **The user's browser pass ran BEFORE the commit** (sidebar, AI toggle, mode chip, mobile cycle, drawer, font scale + its floor, night/day incl. the history dialog, crossing 768 px while dark, the unsaved-changes guard, a tree click) and is recorded as **user-reported, itemised per item** — better evidence than the `P4.1` batch. dist from `frontend/notenode-app` (G42) `0f6a2e214778b87d → **4529ee71cf69283a**` (7 files), measured on the dirty tree **and again after the commit: identical** — a chain entry, not a neutrality claim (G41). Three measured facts: the resize trio `sidebarWidth`/`startResize`/`onResize`/`stopResize` is **dead on this tree** (nothing binds it; `DesktopLayout` sizes the sidebar with `col-3`/`col-5` and takes no width prop) and moved unchanged; the one intentional addition is `onUnmounted` removing the two `document` resize listeners (the plan asks for it by name); `Browse.vue`'s **scoped** style block still carries the two day/night class rules while the handlers put those classes on the document element — a scoped rule cannot match it, and that is a styling question after the split. **What the pass found (see §K): D-4** the assistant panel is `bg-grey-2` (`#f5f5f5`) while `body--dark` sets `color:#fff` → white on white, fixed in its own commit, **and D-5** the notes-table **checkbox** path (`@update:selectedNote`) never reaches the unsaved-changes guard, which lives on the row-click path (`onRowClick` / `onRowClickFromSearch`) — same family as D-2 |
| fix-3 `D-4` assistant contrast + `D-5` recorded | **`7352039`** (fix + `smoke-ui.md` steps 12/19/20 + the walk sheet's new Findings sections and evidence row) + **this commit** (captures + this row) | re-measured **after** the commit (§F.1, no pipes): typecheck **0** · lint **0 / 28** (a CSS fix touches no `any`) · build **0** (778 ms) · format:check **0** · test **0** (4 files / 35 tests) | `smoke-20261018-p4.fix3-anonymous.txt` + `auth-shapes-20261018-p4.fix3-bearer.txt`, each vs its `p4.2` side = **exit 1, one hunk, line 1 only** (11/11 anonymous `401`, 11/11 Bearer identical in `code` / `bytes` / `canonical_sha256` / key sets; backend still pid **31268**, vite pid 28564) | 28 | Found by the `P4.2` browser pass, root-caused from the **built CSS**: `.bg-grey-2{background:#f5f5f5 !important}` (declared at `DesktopLayout.vue:118` + `MobileLayout.vue:92`) against `body.body--dark{color:#fff;background:var(--q-dark-page)}` / `--q-dark-page:#121212`, with the panel's `<p>` tags carrying **no colour of their own** → `#fff` on `#f5f5f5` in dark mode only. Both layouts now render `class="assistant-panel …"` and `App.vue`'s **non-scoped** block declares both sides **once** (`.assistant-panel{background:#f5f5f5;color:#1d1d1d}` + `body.body--dark .assistant-panel{background:#1d1d1d;color:#f5f5f5}`): non-scoped because that is the only place that can key on `body.body--dark`, and once rather than per component because two scoped copies drift (the mistake P3.1 removed with `MenuList`). The `col-3`/`col-5` width logic is untouched. Proof it reached the bundle (CSS is invisible to every gate): the two rules appear verbatim in `dist/assets/index-*.css`. dist `4529ee71cf69283a → **687bf56df976d86d**` (7 files, identical measured before and after the commit). **Re-checked in the browser BEFORE the commit** (user): Night Mode + lightbulb → dark panel, light text, readable; Day Mode → unchanged light panel; the mobile `AI` panel in Night Mode → readable; the panel still widens when the sidebar is off → **D-4 CLOSED on user evidence**. **`D-5` recorded, not fixed: decision D19 = option (A)**, deferred to `P4.4` + `P4.5`, workaround = click the row not the checkbox |
| 5 `P4.3` search | | | | | |
| 5 P4.4 tree+notes+treeOps | | | | | R5 watch-list |
| 5 P4.5 dialogs + guard | | | | | |
| 5 P4.6 editor + vditorConfig | | | | | |
| 5 P4.7 history + attachments | | | | | |
| 5 P4.8 shortcuts | | | | | G37 re-check |
| final view collapse | | | | | expect 0 `any` |
| 6 exit gate | | | | 0 | 2nd walk = zero behavioural diff |
| 7 merge (+ tag?) | | | | | tag only after asking |
| 8 TS 7 (post-P4) | | | | | own branch |

---

## K. Cut-point — read the first block: it is the live resume point, everything below it is history (read this before §I)

### K.1 — the 2026-10-18 09:2x close: **`P4.2` + `P4.fix-3` DONE, the resume point is `P4.3`**

Branch `p4/split-browse`, one worktree, no remote, tree CLEAN. Stack (re-read `scripts/stack.sh status`, never
a pid copied from a doc): PG 7448 · MinIO 24984 · Keycloak 23732 · backend **31268, not restarted** · **Vite UP
on 5173** (pid churned again: 1568 → 6032 → 28564) · 8080 foreign 19180. Post-tag commits:
`git log --oneline v0.2.1..HEAD` = **36** at this close, and it is already stale by the commit that writes it
(G40). Gates here: typecheck **0** · lint **0 / 28** · build **0** · format:check **0** · test **0**
(**4 files / 35 tests**: dateUtils + `api/client.test.ts` + `features/ui/useMenu.test.ts` +
`features/navigation/useLayoutPanels.test.ts`) · `npm audit --omit=dev` **0**, full **6 HIGH** (D11).
dist chain tip from `frontend/notenode-app` (G42): … → `0f6a2e214778b87d` (post-`P4.1`) →
`4529ee71cf69283a` (post-`P4.2`) → **`687bf56df976d86d`** (post-`P4.fix-3`, 7 files).

**`P4.2` (layout panels + `uiStore`) is DONE — `67f4d7a` + the `p4.2` pair commit.** What shipped:
`src/features/navigation/useLayoutPanels.ts` owns `showSidebar` / `showAssistant` / `sidebarWidth` +
`startResize` / `onResize` / `stopResize` / `toggleSidebar` (desktop flip, mobile cycle) / `toggleAssistant` /
`mobileMenuOpen` / `mobileMode` / `modeLabel` / the font handlers / `dayMode` / `nightMode` (with Quasar's theme
call and the two document classes) **and `isMobileLayout` — "which layout is active", the decision D18 gives to
P4.2**, which the `P4.fix-2` watcher in `Browse.vue` now keys on (the watcher itself stays in the view until
`P4.6` moves it with the editor). `src/stores/uiStore.ts` declares `isDark` exactly once; the direction is
`uiStore` → `useLayoutPanels` (its only writer) → the `Browse.vue` template → `HistoryDialog`'s `isDark` **prop**
(unchanged — `P4.7` owns that file and its `P4.fix-1` deep watcher is asserted in a test so it cannot be dropped
silently). `Browse.vue` 2038 → **1967**. `useLayoutPanels.test.ts` (20 tests) pins the mode cycle as a closed
loop, the chip labels, the 300 / 150 sidebar clamp, the font step and its floor, and reads `Browse.vue`,
`uiStore.ts` and `HistoryDialog.vue` via `?raw` to prove the shape of the move (no moved name is still declared
in the view, every template binding is intact). 0 `any` here, as the plan predicted.

**The `P4.0e` rule held again: the browser pass came before the commit.** The user ran 10 items and reported
them per item (sidebar toggle, AI panel, mode chip, mobile cycle across 768 px, drawer, font +/−/reset and its
floor, night → day including the History dialog, crossing 768 px **while dark**, the unsaved-changes guard, a tree
click). That is itemised user evidence — stronger than the `P4.1` batch, weaker than a recorded walk; the Stage 6
acceptance walk still re-checks these steps itself.

**That pass found two new defects, and they are the two live decisions in this phase:**

- **D-4 (new, CLOSED by `P4.fix-3`): the assistant placeholder is unreadable in dark mode.** Cause, measured from
  the built CSS rather than guessed: `bg-grey-2` compiles to `background:#f5f5f5 !important` (`.bg-grey-2` in
  `dist/assets/index-*.css`), `Quasar` dark compiles to `body.body--dark{color:#fff;background:var(--q-dark-page)}`
  with `--q-dark-page:#121212`, and the panel's `<p>` tags carry **no colour of their own** — so the text colour
  follows the mode while the background is pinned light: **white text on a near-white panel**. Two sites declare
  it: `DesktopLayout.vue:118` and `MobileLayout.vue:92` (`grep -rn "bg-grey" src` → exactly those two plus nothing).
  It is **pre-existing** (the placeholder arrived in P3), not a `P4.2` regression. Fix: pin a colour that contrasts
  with the pinned background instead of inheriting the mode's.
- **D-5 (new, OPEN): the notes-table checkbox path bypasses the unsaved-changes guard.** Evidence: the guard lives
  on the three *open-a-note* paths — `onRowClick` (`Browse.vue:905`), `onRowClickFromSearch` (`:885`) and the
  history/attachment path (`:1095`) — while the QTable checkbox emits only `update:selectedNote`, which the
template answers with `selectedNote = $event` (`:73`, `:91`). Nothing loads content on that path and nothing asks,
  so with an unsaved edit open: **no dialog, no note loaded, only the selection highlight moves** (the editor keeps
  showing the note being edited, so `currentNote` and Save stay honest — the user's "the action is blocked").
  Same family as **D-2**: the checkbox and the row click are two paths that were never reconciled. Options as
  written for the user: **(A)** record it now, fix it where it is owned — `P4.4` wires the notes selection and
  `P4.5` builds `useUnsavedChangesGuard()`, so the guard can wrap both paths in one place (the `D-1` logic: do not
  hot-fix something the next PR rewrites); **(B)** hot-fix now, in `Browse.vue`, and delete it in `P4.4`/`P4.5`.
  **DECISION D19 — ANSWERED 2026-10-18 by the user: option (A).** `smoke-ui.md` step 12 now carries the
  workaround (**click the row, not the checkbox**) and the note that the acceptance walk must test **both** paths;
  `P4.4` owns the notes-selection wiring, `P4.5` owns the guard. `Browse.vue`'s guard call sites and its selection
  bindings are byte-identical across `P4.2` and `P4.fix-3`, so nothing so far has changed this behaviour.

**`P4.fix-3` (D-4) is DONE — `7352039` + the `p4.fix3` pair commit, line 1 only on both sides.** The assistant
placeholder (`DesktopLayout.vue` + `MobileLayout.vue`) no longer carries Quasar's near-white background utility;
both layouts render `class="assistant-panel …"` and `App.vue`'s **non-scoped** block declares both sides of the
contrast once, for both themes. Full root cause (measured out of `dist/assets/index-*.css`) and the re-check are
in the §I row of the same name. **D-4 is CLOSED on user evidence** (Night + Day, desktop + mobile AI panel).

**Older cut-point blocks below are history.**

**Branch `p4/split-browse`, one worktree, no remote, tree CLEAN** (`P4.1` is now committed, see the block
below). Stack unchanged (PG 7448 · MinIO 24984 · Keycloak 23732 · backend 31268, not restarted · **Vite UP
on 5173** (started by the user for the walk re-checks and the `P4.1` menu pass; **its pid is not stable** —
30552 for the step-13 re-check, then 17744 / 18796, then 10220 for the `P4.1` menu pass, then **1568** at
this close — the rule is not to quote one but to re-read `scripts/stack.sh status` every session;
stop it before any
`npm install`/`uninstall`/`ci`, G30) · 8080 foreign 6900).
**Count the post-tag commits with `git log --oneline v0.2.1..HEAD` (G40). The stable ones are 22 at the
23:2x close and 28 at the 23:5x close of 2026-10-17; every number written for a later close is already stale
by the commit that writes it, so recount - `P4.1` alone added three.**

**`P4.1` (menus) is DONE — `31a614b` + the `p4.1` capture pair commit. The resume point is now `P4.2`.**
What shipped: `src/features/ui/useMenu.ts`
(207 lines) = the **5 groups / 19 entries** menu model moved **verbatim** out of `Browse.vue` (labels,
icons, all 19 tooltips and the comments explaining the missing shortcuts, the Alt-only Edit stubs and the
P3.2 Documentation fix), plus `src/features/ui/useMenu.test.ts` (180 lines) which pins the 19
(group, label, icon, tooltip) tuples **in order**, requires a non-empty tooltip on every entry, and calls
every `command` to prove it reaches its own handler. `Browse.vue` went 2165 → **2038** lines: the inline
`modelItems` array (measured at **320–473**, not the plan's 384–~700 — those numbers predate `P4.0`'s
re-wrap) became `const { modelItems } = useMenu({ …19 thunks… })`, and `import type { MenuGroup }` left
the file (the type stays in `src/models/MenuModel.ts` as the `useMenu` ↔ `MenuList.vue` contract).
The **thunks are load-bearing**: the menu is built near the top of `setup()` while its handlers are
declared further down, so passing the functions directly would touch them before they are initialised —
this is exactly what the inline array did before. `handleKeyDown` stayed global (P4.8 moves it),
`MenuList.vue` untouched, 0 `any` cleared (P4.1 was never expected to clear any).
Measured (§F.1, no pipes) **and re-measured after the commit** (G40: gates move with an amend): typecheck
**0** · lint **0 / 28** · build **0** (824 ms) · format:check **0** · test **0** (**3 files / 15 tests**);
scope `frontend/notenode-app/src` = **3 files, +416 / −156**; `git diff HEAD --stat -- backend setup
scripts` **empty**; every touched/new file LF (`git ls-files --eol`, G29); dist from
`frontend/notenode-app` (G26/G42) `564f78d92e90c754 → 0f6a2e214778b87d` (7 files) — taken on the dirty tree
and again after the commit, **identical**, so the value stands as the new chain tip.
**The `P4.0e` rule was obeyed this time: the browser pass came first.** The user ran the menu pass (the 5
menus in the desktop bar AND the mobile drawer, the entries with their shortcut tooltips, one entry clicked
per group, the mobile mode chip and the drawer) and reported it **OK**; only then were the captures taken
and the commit made. Evidence level, recorded honestly: **user-reported, given as one pass, not itemised
per entry** — the agent saw no browser, so this is not per-step evidence, and the Stage 6 acceptance walk
still has to re-check step 22 item by item.
The pair: `smoke-20261017-p4.1-anonymous.txt` and `auth-shapes-20261017-p4.1-bearer.txt` each diff vs their
`p4.0e` side as **exit 1, one hunk, line 1 only** → 11/11 anonymous probes still `401`, 11/11 Bearer probes
identical in `code` / `bytes` / `canonical_sha256` / key sets, i.e. **the menu pass wrote no data and the
reference chain is unbroken** (the `p4.0e` step was the only chain step so far with a moved probe).
**New gotcha G43, learned the cheap way:** the first `git commit -F /tmp/msg1.txt` picked up a **stale
`/tmp/msg1.txt` left by an earlier session** (it held the `P4.fix-1` text) and produced a commit with the
wrong message on the right tree — no gate notices that, `git status` looked fine, and the diff was
correct. Fixed with `git commit --amend` and the gates re-measured afterwards (G40). **From now on:
commit-message files go under the git-ignored `logs/` (this one is `logs/msg_p41.txt`), never `/tmp`, and
`head -1` them before committing.**

**Where the DONE/REMAINING view lives:** the `docs(handoff+plan)` commit on this branch tip rewrote
`HANDOFF` §0.3 (its header, a new row **R8** = the P4 DONE/REMAINING list in the fixed order, R7 and the
"Stack right now" paragraph, plus the file title and the §0 heading) so a session that starts from HANDOFF —
not from this file — cannot come away with the P3-era picture ("P4 not started", "Vite DOWN"). Counts are no
longer written as "at this close" anywhere: only 22 (23:2x) and 28 (23:5x) of 2026-10-17 are stated as facts,
everything later is "recount with `git log --oneline v0.2.1..HEAD`" (G40).

**`P4.fix-1` (decision D18, defect D-2) is COMMITTED, MEASURED and was then re-walked OK by the user.**
Two commits: **`ae61b07`** `fix(frontend):` = the `watch(selectedHistoryEntry, …,
{ deep: true })` block in `HistoryDialog.vue` (+18 lines, placed after the `props.isDark` watcher and
before `return { … }`) **plus** the `smoke-ui.md` step-13 rewrite and the walk-sheet mark;
**`69083c7`** `test(baseline):` = the `p4.fix1-anonymous` / `p4.fix1-bearer` pair. Afterwards the user
re-walked **step 13 alone with Vite up** and reported it **OK** — recorded in the walk sheet as
`OK (user, per-step, post-fix)`, which is user evidence, not agent evidence (the agent never saw a
browser). The two sub-checks were named afterwards and the user confirmed both: the **row click still
behaves as the walk recorded it** and **unchecking the selection leaves the preview on the entry last
rendered** (the intended guard).

The watcher (the full text lives in `ae61b07`, `HistoryDialog.vue` just above `return { … }`):

```ts
    /* D-2 fix (P4.fix-1): the selection checkbox and the row click must converge on one path.
       Before this, only @row-click wrote the preview, so ticking the selection checkbox changed
       `selectedHistoryEntry` and left the preview showing the previous entry.
       `deep: true` is required: Quasar's QTable mutates the `selected` array in place (push/splice)
       and emits the *same* array reference, so a shallow watch on the ref never fires. */
    watch(
      selectedHistoryEntry,
      (entries) => {
        const entry = entries.length > 0 ? entries[entries.length - 1] : undefined;
        if (entry !== undefined) {
          console.log('selectedHistoryEntry watcher -> preview');
          vditorHistoryInstance.value?.setValue(entry.content);
          updateDarkMode();
        }
      },
      { deep: true },
    );
```

`deep: true` is the load-bearing part and the reason the defect survived review: `QTable` mutates the
`selected` array in place and re-emits the **same reference**, so a shallow watch never fires.
`onRowHistorySelect` was deliberately left untouched: the row-click path keeps working exactly as the
walk recorded it, and if Quasar also toggles the selection on a row click the watcher re-applies the
same content (idempotent). Unchecking leaves the preview on the last entry (the guard) — intended.
**Watch-out for `P4.7`** (it owns `HistoryDialog.vue`, 304 → ≤ 250 lines, and must consume
`vditorConfig.ts`): carry this watcher over — dropping it there silently re-opens D-2 and would make
the acceptance walk's step 13 look like a P4 regression.

**`P4.fix-2` (decision D18, defect D-3) is COMMITTED, MEASURED and was then re-walked OK by the user.**
Two commits: **`29cba0e`** `fix(frontend):` = `Browse.vue` 115/66 lines (`git diff -w` = 53/5; the rest
is the indentation the move requires, not a formatting sweep) + the `smoke-ui.md` step-20 rewrite;
**`9592c9d`** `test(baseline):` = the `p4.fix2-anonymous` / `p4.fix2-bearer` pair + the step-13 re-check
recorded in the walk sheet. Shape: the mount-time `new Vditor(…)` became
`buildEditor({ isMobile, initialValue, resetContentBaseline })` (still declared inside `onMounted`, so it
keeps closing over `desktopToolbar` / `mobileToolbar`, which are **not** rewritten here — P4.6 owns them),
and `watch(computed(() => $q.screen.lt.md), …)` now reads the live editor text, `destroy()`s the instance
in the container that just became hidden and builds a new one into the container that just became visible
with that layout's toolbar and `theme: isDark ? 'dark' : 'classic'`. Two load-bearing details:
`after()` re-baselines `vditorContent` **only on the first build** (otherwise a dirty editor would look
saved after a resize and step 12's "Unsaved Changes / Discard" guard would silently stop firing), and the
rebuilt instance starts from Vditor's defaults exactly like the manual reload did. Side effect of Vditor's
own `destroy()`: it drops the shared `#vditorIconScript` element and the new instance re-loads it
synchronously from the CDN (G24: this box has internet).

**Measured for `P4.fix-1`** (§F.1, exit codes without pipes, G39): typecheck **0** · lint **0 errors /
28 warnings** (the fix adds no `any`) · build **0** (791 ms) · `format:check` **0** · test **0** (1 file
/ 4 tests). Capture pair vs the `p4.0` side (scope `docs/baseline/`, G34): **both diff exit 1, one hunk,
line 1 only** — 11/11 anonymous probes still `401`, 11/11 Bearer probes identical in `code` / `bytes` /
`canonical_sha256` / key sets, so a frontend-only change moved no backend probe (backend pid 31268
untouched, no re-login needed). dist tree hash `dcbd16ce10f1ac80` → `00d4bbecbcdaca1a`.
**Measured for `P4.fix-2`** (same block): typecheck **0** · lint **0 / 28** · build **0** (841 ms) ·
`format:check` **0** · test **0**; pair vs the `p4.fix1` side = **line 1 only** again (the History dialog
only GETs, so the step-13 re-check wrote nothing); dist `00d4bbecbcdaca1a` → `498f70558b30f532`. Both
dist values are 7 files, reproducible, **post-P4.0 era (G41: expected to move for a behaviour change, NOT
a neutrality claim, never compared with the pre-P4.0 `013c105859cc16bd`)** — and the harness caveat found
while measuring them: that aggregate hashes the `sha256sum` **output including its path column**, so it is
only comparable when run from `frontend/notenode-app` with the relative `dist` prefix (the same bytes hash
`0dbc26feae4315e6` from the repo root) — that trap is now **gotcha G42** in `HANDOFF` §4.6 and §R below.

**Done by the user (the agent must not claim a browser result it has not seen — this is the user's
report, recorded as such):** walk **step 20 only**, re-walked with Vite up on 5173 and reported **OK**.
What was asked, and what was reported as holding: with an **unsaved** edit open, cross 768 px **down** and
**back up** → the editor is **not empty in either direction** (no reload), the text typed in is **still
there**, the toolbar is the one belonging to that layout, dark/day mode survived, and clicking another
note **still raises** "Unsaved Changes / Discard" (i.e. `after()` not re-baselining `vditorContent` held,
step 12's guard intact). **Step 20 is therefore recorded OK (user, per-step, post-fix) in
`ui-walk-20261017-p4-pre.txt` and D-3 is closed** on the same evidence level as D-2 — user-observed, not
agent-observed. **D-1 (step 11) remains FAIL**, by design: its real fix is P4.4's `treeStore` + `treeOps`
(R5), workaround `Node → Refresh`.

The re-walk's own data-neutrality was measured, not assumed: `smoke-20261017-p4.fix2walk-anonymous.txt`
+ `auth-shapes-20261017-p4.fix2walk-bearer.txt` (23:19) each diff **line 1 only** against their
`p4.fix2` side — 11/11 anonymous probes `401`, 11/11 Bearer probes identical in `code` / `bytes` /
`canonical_sha256` / key sets. So the Discard path wrote nothing and the P4 reference chain is unbroken.

**Owed by the user — all three were ANSWERED on 2026-10-17 23:1x:** **D12b** = leave vite 8's
`peerOptional sass` chain (option 4, no `.npmrc legacy-peer-deps=true`, no longer tracked as debt),
**D16** = the `src/api/client.ts` default approved as written, **P4.0d sub-question** = `src/mappers`
stays where it is. **Only the tag question is still open and it comes back at the merge.**

**2026-10-17 23:3x addendum (docs only):** the user confirmed the two step-13 sub-checks (row click still
behaves as recorded; unchecking keeps the preview on the last entry) — written into the walk sheet and
§I. The dist-hash working-directory trap was made a real gotcha: **G42** (`HANDOFF` §4.6 + §R here). No
code changed in this round; the thing that was still owed from the user — **the step-20-only re-walk** —
was then done (23:1x) and is recorded above, together with its no-data pair (23:19).

**`P4.0d` is DONE (2026-10-17 23:3x): `1b66a00`.** `git mv src/services → src/api/endpoints`, `src/mappers`
left where it is, 8 import-specifier line pairs and nothing else (`git diff --stat -M --cached --
frontend/notenode-app/src` = 6 files, 8 / 8; rename similarity 100 / 100 / 96 / 91 / 77 % — the plan's
"100 % similarity" expectation is recorded as **not attainable**, because 3 of the 5 service files import
`../models/...` themselves and must read `../../models/...` after the move). Gates 0 / 0-28 / 0 / 0 / 0;
capture pair vs the `p4.fix2walk` side = line 1 only; dist `498f70558b30f532 → fa7af6c0ecf59738`.
`src/api/` now exists; axios is still outside it (`Browse.vue`, `HistoryDialog.vue`, `router/index.ts`)
and each is removed by the PR that owns it.

**`P4.0e` is DONE (2026-10-17 23:3x–23:4x): `939db0e`, committed only AFTER the user's browser check.**
`src/api/client.ts` = `axios.create({ baseURL: '/api', withCredentials: true })` exactly as D16 was
approved (relative base, credentials default, **no 401 interceptor**); the 4 requesting endpoint modules
and the router guard moved onto it and now write **prefix-free** paths (axios joins base + path, so a kept
`/api` prefix would be requested as `/api/api/...`). `src/api/client.test.ts` is the evidence that this
did not break the requested URIs (8 paths composed by axios's own `getUri`, verbs, `withCredentials`, zero
interceptors, a doubling test, and the untouched `Browse.vue` / `HistoryDialog` sites read from their own
text via `?raw`). **Rule learned this step and worth keeping:** a frontend refactor that changes how a URL
is built is invisible to typecheck / lint / build / format / the backend capture pair — so from P4.1 on,
ask for the browser check (or a test that composes the URL) **before** committing.
Measured inventory, correcting the plan's "15 paths = 5 endpoints + 6 Browse + 2 HistoryDialog": it is
**14 call sites / 13 distinct URLs = 7 endpoint paths + 5 `Browse.vue` + 1 `HistoryDialog` + the guard**
(`Browse.vue:982`'s `/api/notenodes/active` is an error-dialog string, not a request).

**Remaining work, in the plan's fixed order:** **P4.2 … P4.8** in order, each with its gate block, one capture pair, the `any`
sites it owns (28 → 0) and the Vitest test for whatever becomes pure · the view collapse (`BrowseView`
≤ 200 lines, nothing > 250, no axios outside `src/api`, `TS18004` trap, `git mv src/views/Browse.vue
→ src/views/BrowseView.vue`) · **Stage 6 exit gate** = a **second, per-step, evidence-backed** 22-step
walk (`ui-walk-…-p4-acceptance.txt`) against `ui-walk-20261017-p4-pre.txt` + tests for `treeOps`, the
`useSearch` mapping and `vditorConfig` + the post-acceptance capture pair · Stage 7 docs sign-off →
`git merge-tree --write-tree --messages` dry run → `git merge --no-ff` → re-measure on the merged tree
+ post-merge pair → **ask before tagging `v0.3.0-frontend-split`** · Stage 8 `p4.9/typescript7-strict`
on its own branch **after** the merge.

## J. Resume prompt for the next session (paste this, or the **§J.1 short version** if the context is tight — not HANDOFF §0.4)

```text
Read docs/P4-PLAN.md - it is the live work sheet for P4: the settled decisions, the step list with
exact commands, the gate recipes, the P4 rulebook and the running log in section I. Only skim
docs/HANDOFF.md 0.1 / 0.3 and section 4 if a fact is missing there (HANDOFF's "Vite up 26580" and
"jwt-decode still installed" rows are superseded by a correction note at the top of HANDOFF 0).

State: branch **p4/split-browse** (cut from the master tip at Stage 1 and stayed on ever since, G25),
tree clean, no remote, nothing ever pushed. Phase boundary = annotated tag v0.2.1 = 1d8cecb (the P3
--no-ff merge, parents b6e7c8f + ac742fa); count the post-tag commits with
`git log --oneline v0.2.1..master`, never with a hash copied into a doc (G40). The P4 code that
exists so far is the P4.0 prettier sweep (formatting), the P4.fix-1 watcher in
src/components/HistoryDialog.vue and the P4.fix-2 editor rebuild in src/views/Browse.vue (both deliberate
behaviour changes, committed, gates green; BOTH have then been re-walked alone by the user with Vite up
and reported OK - walk step 13 (D-2) at 23:0x and walk step 20 (D-3) at 23:1x).
Commits since the tag: count them with `git log --oneline v0.2.1..master` (G40) - do not trust a hash
written in a doc. Measured on the branch: **22 at the 2026-10-17 23:2x close - always recount**. They are: the P3 closing docs x2 +
the comment-only Home.vue fix, the plan commit, the pre-walk pair + walk sheet, the 3 defect
root-causes, P4.0b deps, P4.0c vitest harness, the Stage 3/3b record, the Stage 0 closing pair (walk
record finished + post-walk capture pair), the P4.0 pair (prettier sweep + its neutrality measurement),
the P4.0 docs close and the two fix pairs (P4.fix-1: fix + baseline captures, P4.fix-2: fix + baseline
captures).
Stack: Postgres 16.8 5432 pid 7448 - MinIO 9000 24984 - Keycloak 8081 23732 - backend 8085 pid 31268
(Boot 4.1.1 / Tomcat 11.0.27, the process every 20261017 capture was taken on) - 8080 foreign 6900 -
**Vite 5173 is UP (started by the user for the walk re-checks; the pid churns - 30552, then 17744, then
18796 - so re-read scripts/stack.sh status instead of quoting one): stop it before any npm
install/uninstall/ci (G30).**
Gates today: typecheck 0 - lint 0 errors / 28 any-warnings - build green - npm test 0 (3 files, 15 tests:
dateUtils + src/api/client.test.ts + src/features/ui/useMenu.test.ts) - **format:check exit 0, green since P4.0** - npm audit --omit=dev 0, full 6 HIGH (D11) - OSV
substitute not re-run since the dep window.
The dependency window is DONE and proven: dist tree hash 013c105859cc16bd identical before and after
ed767f6, npm ci re-applied the vditor patch (css 30a06e30fc9bfb / 48552 B / 70 callout lines).
**Read G41 before using that hash again:** P4.0's prettier sweep moved it to dcbd16ce10f1ac80, because
Vite's SFC scope ids and CSS-module names are content-derived and 12 Vue template text nodes now
compile without a leading/trailing space. The dist hash is therefore a neutrality proof for DEPENDENCY
windows only, and the canonical has an era boundary: 013c105859cc16bd before P4.0, dcbd16ce10f1ac80
from P4.0 on. Reproducing either needs the git-ignored .env.local copied in (VITE_* is inlined).
Full measurement: docs/baseline/format-20261017-p4.0.txt. Section K of this file is the cut-point
record of the last session (what is written but not committed).
The UI walk (D13) is CLOSED in docs/baseline/ui-walk-20261017-p4-pre.txt: 19 OK + 3 FAIL. The 3 FAILs
are steps 11, 13 and 20 - three PRE-EXISTING defects, each root-caused with file:line evidence - D-1
two trees, only the main one is patched so the Move dialog goes stale (and still offers deleted
nodes), D-2 HistoryDialog writes the preview only from @row-click and has no watcher on
selectedHistoryEntry (code fixed by P4.fix-1: watch(selectedHistoryEntry, …, { deep: true }) - re-walked
OK by the user at 23:0x, so D-2 is CLOSED on user evidence), D-3 both layouts are always mounted but Vditor is created once from the
mount-time $q.screen snapshot so crossing 768 px shows an empty editor (code fixed by P4.fix-2 - re-walked
OK by the user at 23:1x, so D-3 is CLOSED on user evidence too). The only FAIL left on the sheet is step
11 (D-1). EVIDENCE LEVEL MATTERS: the
other 19 steps, the 7 P2-era checkpoints and the 7 P3 click-throughs were accepted in ONE BATCH from
the user ("it is mostly ok for the UI part, not a problem") while Vite was down - recorded as OK
(user-reported batch) with no per-step evidence - so the Stage 6 acceptance walk MUST be per-step,
with evidence, with Vite up. The post-walk pair IS the reference chain
(auth-shapes-20261017-p4-pre-bearer.txt + smoke-20261017-p4-pre-anonymous.txt): vs the pre-walk side
exactly 3 of 11 Bearer probes moved and all three are data the walk wrote (/notenodes/active 148 ->
311 B, /notes/sorted 577 -> 879 B, /attachments/list [] -> 218 B), the other 8 identical, and both
probe fixtures survived (the fixture-UUID gotcha never happened).
Ask me first about: **nothing today - D12b, D16 and the P4.0d sub-question were ANSWERED on 2026-10-17
23:1x**: D12b = leave vite 8's peerOptional sass chain (option 4; no .npmrc legacy-peer-deps, no cleanup
planned, it is no longer tracked as debt), D16 = src/api/client.ts keeps the relative /api base +
withCredentials and gets no 401 interceptor, P4.0d = src/mappers stays where it is. D17 was answered
earlier (taken in P4.0). **The only question left is the tag, and it comes back at the merge.**
Order from here: docs/P4-PLAN.md section K is the cut point - **P4.fix-1 (D-2) is DONE, MEASURED and
RE-CHECKED: ae61b07 + 69083c7, then the user re-walked walk step 13 alone with Vite up and reported it
OK, recorded as OK (user, per-step, post-fix), sub-checks included (row click unchanged, unchecking keeps
the last entry)** - **P4.fix-2 (D-3) is DONE, MEASURED and RE-CHECKED THE SAME WAY (29cba0e = Browse.vue
buildEditor + watch(computed(() => $q.screen.lt.md)) + the smoke-ui.md step 20 rewrite; 9592c9d = the
p4.fix2 pair, line 1 only; gates typecheck 0 - lint 0/28 - build 0 - format:check 0 - test 0; then the
user re-walked step 20 alone with Vite up and reported OK: unsaved edit open, crossed 768px down and back
up, editor not empty in both directions, text still there, right toolbar for the layout, dark mode kept,
and the Unsaved Changes / Discard guard still firing)** - a 23:19 pair
(smoke-20261017-p4.fix2walk-anonymous.txt + auth-shapes-20261017-p4.fix2walk-bearer.txt) proved that
re-walk wrote no data: each diffs line 1 only against its p4.fix2 side, so the reference chain is
unbroken -> P4.0d DONE 1b66a00 (git mv src/services -> src/api/endpoints move-only, src/mappers stayed,
6 files 8/8 and every changed pair is an import specifier; rename similarity 100/100/96/91/77 %, the
plan's 100 % expectation not attainable because 3 of the 5 files import ../models themselves; pair
p4.0d line 1 only; dist 498f70558b30f532 -> fa7af6c0ecf59738) and **P4.0e DONE 939db0e** (src/api/client.ts
= axios.create baseURL '/api' + withCredentials true, no 401 interceptor, no absolute VITE_BACKEND_URL -
D16 exactly as approved; the 4 requesting endpoints + the router guard now write PREFIX-FREE paths because
axios joins base + path; src/api/client.test.ts proves the 8 composed URIs are unchanged, the verbs, that
withCredentials is true on all 8 and that Browse.vue x5 / HistoryDialog x1 were NOT moved; the user
browser-checked it - login round trip, tree load, notes by parent, node create/rename/delete, attachments
dialog, POST /notes and /notes/search as controls, no /api/api/ seen - and only then was it committed;
pair p4.0e-anonymous = line 1 only, p4.0e-bearer = ONE probe moved (/notenodes/active 311 -> 474 B = DATA
from that browser check's scratch node, fixtures unchanged); dist -> 564f78d92e90c754) -> **lesson kept
from P4.0e: a change to how a URL is built is invisible to typecheck / lint / build / format / the backend
capture pair, so from P4.1 on get the browser check or a URL-composing test BEFORE committing** ->
P4.1 DONE 31a614b + d5b66af (the 5 groups / 19 entries moved VERBATIM out of Browse.vue into
src/features/ui/useMenu.ts, Browse.vue 2165 -> 2038, useMenu.test.ts pins the 19 (group,label,icon,tooltip)
tuples in order and proves each command reaches its own handler; the user's bar-AND-drawer menu pass came
BEFORE the commit and is recorded as one user-reported pass, not itemised; pair p4.1 line 1 only on both
sides = the menu pass wrote no data; dist -> 0f6a2e214778b87d; new gotcha G43, the stale /tmp commit-message
file) -> P4.2 to P4.8 in the plan's order, each PR with its gate block and one smoke+shapes capture pair diffing line 1 only,
each clearing the any-warnings it owns (28 -> 0) -> then the view collapse (BrowseView <= 200 lines,
nothing over 250, no axios outside src/api, watch the TS18004 trap) -> the exit gate with a SECOND
22-step walk showing zero behavioural diff versus this record plus tests for treeOps, the useSearch
mapping and vditorConfig -> docs sign-off -> git merge-tree dry run -> git merge --no-ff -> re-measure
on the merged tree -> ask me before tagging v0.3.0-frontend-split and record it in HANDOFF 0.1 and
0.8/0.9 plus MASTER_PLAN 8.4. P4.9 (TS 7.0.2 + the strictness strict does not cover + any->error) is
its own branch AFTER the merge - tsconfig.app.json already has strict:true, so noImplicitAny is on.
Do not start P5. Do not merge baseline/v0.1.1-boot3.5.16 or wip/auth-session (D4). Never touch
setup/dumps. OWASP gate 1 needs my NVD_API_KEY - never start a keyless feed download.
Rules: never redo what docs/baseline already proves; diff --save files against --save files only
(G34); canonical hashes only within one harness (G26); a JSESSIONID dies with the backend process so
an authenticated re-check needs a fresh browser login; payload captures are data-sensitive (G27);
measure gate exit codes without a pipe (G39); name the endpoints and the scope of every diff stat
(G40); acceptance greps must not match their own comment (G36); a dependency can be kept alive by
commented-out code (G38); stop Vite before npm install/uninstall/ci (G30); read versions from
package-lock.json (G31); npm audit must name its scope (G33); *.patch stays LF (G29); dry-run every
merge with git merge-tree --write-tree (G25); stay on the branch, no branch-hopping before a merge;
keep backend/setup/scripts untouched so the scope proof stays empty-diff; scripts/stack.sh handles
JAVA_HOME; leave backend pid 31268 alone unless a restart is truly needed.
```

## J.1 — SHORT resume prompt (use this one when the §J text does not fit in the context)

```text
Read docs/P4-PLAN.md: section K is the cut point, section I the running log, R the rulebook, F the gate
recipes. Branch p4/split-browse (stay on it, G25), NO REMOTE. Tree CLEAN. Count post-tag commits with
`git log --oneline v0.2.1..HEAD` (G40) - 28 at the 2026-10-17 23:5x close plus the P4.1 cluster, always recount.
DONE: Stage 0 (the 22-step walk: 19 OK + 3 FAIL = D-1/D-2/D-3, all pre-existing; the 19 OK are a USER
BATCH so the acceptance walk must be per-step with evidence), Stage 1 (branch cut), Stage 2 P4.0 prettier
(format:check green for the first time; NOT bundle-neutral = G41), P4.0b deps, P4.0c vitest harness,
P4.fix-1 (D-2: ae61b07 + 69083c7, a watch(selectedHistoryEntry, ..., { deep: true }) in HistoryDialog.vue;
walk step 13 was then re-walked by the user with Vite up and reported OK, sub-checks included) and
P4.fix-2 (D-3: 29cba0e + 9592c9d, Browse.vue's buildEditor + a watch on computed(() => $q.screen.lt.md)
rebuilds Vditor into the container of the active layout, carrying the live text, vditorContent NOT
re-baselined). **Both fixes have now been re-walked alone by the user with Vite up and reported OK** -
step 13 at 23:0x (sub-checks included: row click unchanged, unchecking keeps the last entry) and step 20
at 23:1x (unsaved edit open, crossed 768px down and back up: editor not empty in both directions, text
still there, right toolbar for the layout, dark mode kept, Unsaved Changes / Discard guard still firing) -
written into docs/baseline/ui-walk-20261017-p4-pre.txt as OK (user, per-step, post-fix) - so D-2 AND D-3
are CLOSED and the only FAIL left on the sheet is step 11 (D-1), P4.0d DONE (1b66a00 move + 4af900f pair,
rename similarity 100/100/96/91/77 % - the plan's "100 %" was not attainable because 3 of the 5 files
import ../models themselves - and all 8 changed pairs are import specifiers) and P4.0e DONE (939db0e
src/api/client.ts = axios.create baseURL '/api' + withCredentials, no 401 interceptor, no absolute
VITE_BACKEND_URL; the 4 requesting endpoints + the router guard now write PREFIX-FREE paths; the pair
5bd9daa moved 1 of 11 Bearer probes, /notenodes/active 311 -> 474 B, which is DATA from the browser check
that preceded the commit) and P4.1 DONE (31a614b + the p4.1 pair commit: src/features/ui/useMenu.ts holds
the 5 groups / 19 entries moved VERBATIM out of Browse.vue (labels, icons, all 19 tooltips, the comments
about the missing shortcuts, the Alt-only Edit stubs, the P3.2 Documentation note); src/features/ui/useMenu.test.ts
(180 lines) pins the 19 (group,label,icon,tooltip) tuples in order, requires a non-empty tooltip on every
entry and calls every command against recording handlers to prove it reaches its own handler; Browse.vue
2165 -> 2038 lines, the inline modelItems array (measured at 320-473, not the plan's 384-700 - those
predate P4.0's re-wrap) became `const { modelItems } = useMenu({ ...19 thunks... })` and the MenuGroup type
import left the file (the thunks are load-bearing: the menu is built near the top of setup() while the
handlers are declared further down); MenuList.vue untouched, handleKeyDown still global (P4.8 moves it),
0 any cleared (P4.1 owns none). **The browser pass came BEFORE the commit, as P4.0e required**: the user ran
the menu pass - 5 menus in the desktop bar AND the mobile drawer, entries with their shortcut tooltips, one
entry clicked per group, the mode chip and the drawer - and reported it OK; evidence level = USER-REPORTED,
one pass, not itemised per entry, so step 22 is re-checked item by item at Stage 6. The p4.1 pair (23:56)
moved on the **header line only on both sides** (11/11 anonymous 401, 11/11 Bearer identical in code / bytes
/ canonical_sha256 / key sets) = the menu pass wrote no data and the chain is unbroken. New gotcha **G43**:
the first `git commit -F /tmp/msg1.txt` read a STALE file left by an older session and put P4.fix-1's message
on this tree - no gate can see that; commit-message files now go under the git-ignored logs/ (logs/msg_p41.txt)
and are head -1'd first, and every gate was re-measured after the amend (G40)).
and P4.2 DONE (67f4d7a + the p4.2 pair: the layout chrome - showSidebar/showAssistant/sidebarWidth + the drag
resize handlers, toggleSidebar (desktop flip / mobile cycle), toggleAssistant, mobileMenuOpen, mobileMode,
modeLabel, the font handlers, dayMode/nightMode with Quasar's theme call and the two document classes, and
isMobileLayout = "which layout is active", the flag the P4.fix-2 watcher now keys on - moved to
src/features/navigation/useLayoutPanels.ts; isDark moved to src/stores/uiStore.ts as the single source while
HistoryDialog still READS it through its prop (one direction; P4.7 owns that file, and a test asserts its
P4.fix-1 deep watcher is still there); Browse.vue 2038 -> 1967; useLayoutPanels.test.ts = 20 tests (the mode
cycle as a closed loop, the chip labels, the 300/150 sidebar clamp, the font step and its floor) plus ?raw
proofs that the view declares none of the moved state and every template binding is intact; 0 any, as the plan
said; sidebarWidth/startResize/onResize/stopResize are DEAD on this tree - nothing binds them - and moved
unchanged; the one intentional addition is onUnmounted removing the two document resize listeners; Browse.vue's
scoped style block still carries the two day/night class rules, which a scoped rule cannot apply to the document
element; the user's 10-item browser pass ran BEFORE the commit and is itemised user evidence; pair p4.2 = line 1
only on both sides = the pass wrote no data) - and that pass found two NEW defects: **D-4 CLOSED by its own fix
commit `P4.fix-3` (7352039 + the p4.fix3 pair, line 1 only both sides; re-checked in the browser before the
commit: Night Mode + lightbulb = dark panel / light text, Day Mode unchanged, the mobile AI panel readable, the
panel still widens with the sidebar off)** (the assistant placeholder was white-on-white in dark mode: bg-grey-2
compiles to background:#f5f5f5 !important while body.body--dark sets color:#fff; declared at DesktopLayout.vue:118
and MobileLayout.vue:92; both layouts now use class="assistant-panel" and App.vue's non-scoped block declares
both sides once) and
**D-5 OPEN** (the notes-table CHECKBOX path - @update:selectedNote at Browse.vue:73 and :91 - never reaches the
unsaved-changes guard, which sits on the row-click paths at :905 / :885 / :1095: no dialog, no note loaded, only
the highlight moves; same family as D-2; **DECISION D19 ANSWERED 2026-10-18 = option A: fix it in P4.4/P4.5 where
it is owned**, workaround = click the row, not the checkbox, written into smoke-ui.md step 12).
Stack: PG 5432 pid 7448 - MinIO 9000 24984 - Keycloak 8081 23732 - backend 8085 pid 31268 (never restart
it) - 8080 foreign 6900 - Vite UP on 5173, pid churns (30552 -> 17744 -> 18796 -> 10220 -> 1568, re-read scripts/stack.sh
status; stop it before any npm install/uninstall/ci, G30).
Gates today (measured without pipes, G39): typecheck 0 - lint 0 errors / 28 any-warnings - build 0 -
format:check 0 - npm test 0 (4 files, 35 tests: dateUtils + src/api/client.test.ts +
src/features/ui/useMenu.test.ts + src/features/navigation/useLayoutPanels.test.ts) - npm audit --omit=dev
0, full 6 HIGH (D11 accepted).
dist tree hash chain, always taken from frontend/notenode-app (G42: that command hashes sha256sum's path
column, so the working directory is part of the harness): dcbd16ce10f1ac80 (post-P4.0) ->
00d4bbecbcdaca1a (post-P4.fix-1) -> 498f70558b30f532 (post-P4.fix-2) -> fa7af6c0ecf59738 (post-P4.0d) ->
564f78d92e90c754 (post-P4.0e) -> 0f6a2e214778b87d (post-P4.1, measured on the pre-commit tree AND again
after the commit: identical) -> 4529ee71cf69283a (post-P4.2, 7 files, also identical measured before and after
the commit) -> 687bf56df976d86d (post-P4.fix-3, 7 files, identical before and after the commit - this is the
chain tip);
a source move: G41 says the dist hash proves neutrality for DEPENDENCY windows only, so these are chain
entries, not neutrality claims. Never compare across the P4.0 era
boundary (G26/G41); the pre-P4.0 value 013c105859cc16bd is history only.
Order from here: **P4.3 is the next step** - nothing is staged or half-written, start clean on the branch
tip, and keep the rule that governs every step from here: a change to how a request or a rendered thing is
built is invisible to typecheck / lint / build / format / the backend capture pair, so get the browser check
(or a test that composes the thing) BEFORE committing, then take the capture pair (line 1 only, or name the
moved probe as DATA, G27), then commit, then re-measure gates + dist, then fill the section I row.
P4.2 (showSidebar/sidebarWidth/resize handlers/toggleSidebar/toggleAssistant/mobileMode/mobileMenuOpen
/font handlers/day-night -> features/navigation/useLayoutPanels.ts + stores/uiStore.ts owning isDark; isDark
is ALSO re-declared by HistoryDialog - one source, one direction; the document resize listeners must be
removed on unmount; 0 any) -> P4.3 search (5 any: SearchBar 3 + SuggestionItem 2; the FTS flow stays one
function; re-run grep -rn "pi pi-" src and never write that pattern in a comment, G36) -> P4.4 tree+notes+
treeOps (6 any; THE R5 RISK: nodeSelected <-> nodeMap <-> selectedKeys <-> notesData, onNodeSelect called
from 3 places; this is where D-1's second tree dies and the step-11 FAIL can finally be re-walked; Vitest
tests for treeOps in the same PR) -> P4.5 dialogs + useUnsavedChangesGuard (5 any) -> P4.6 editor +
vditorConfig (3-4 any; do NOT re-baseline vditorContent on rebuild; vditor stays 3.11.3 patched
30a06e30fc9bfb / 48552 B / 70 callout lines, G32) -> P4.7 history + attachments (2 any; HistoryDialog 305
-> <= 250 lines and it MUST carry the P4.fix-1 deep watcher - dropping it silently re-opens D-2) -> P4.8
shortcuts (1-2 any; G37: clipboard keys stay Alt-only, ctrlKey stays out, no double registration on HMR)
-> the final view collapse (BrowseView <= 200 lines, nothing over 250, no axios outside src/api - the only
axios left outside src/api today is Browse.vue x5 and HistoryDialog.vue x1, each removed by its owning PR -
git mv src/views/Browse.vue -> BrowseView.vue, watch the TS18004 trap: deleting a handler still listed in
the 60-line return object; the any-warnings fall 28 -> 0 across P4.3-P4.8 and the last commit flips
@typescript-eslint/no-explicit-any to error and fixes the "SearchBar x2" comment in eslint.config.mjs)
-> Stage 6 exit gate: a
SECOND per-step evidence-backed walk (ui-walk-...-p4-acceptance.txt) against ui-walk-20261017-p4-pre.txt
expecting zero behavioural diff except the two named intentional changes (steps 13 and 20) plus Vitest
tests for treeOps, the useSearch mapping and vditorConfig -> Stage 7 docs sign-off (HANDOFF 0.1/0.2/0.3 +
a new 0.9, MASTER_PLAN 8.4 + 13) -> git merge-tree --write-tree --messages dry run -> git merge --no-ff ->
re-measure every gate on the merged tree + a post-merge pair -> ask me before tagging
v0.3.0-frontend-split (annotated, on the merge commit) -> P4.9 (TS 5.9.3 -> 7.0.2 + the strictness strict
does not cover + any->error) on its own branch AFTER the merge; tsconfig.app.json already has strict:true.
Answered already, do not re-ask: D8 D9 D10 D11 D12 D12b (leave vite 8's peerOptional sass chain, no
.npmrc, it is not debt) D13 D16 (approved as written) D17 (taken in P4.0) D18 (fixes at the front of the
branch, no D-1 hotfix), D19 (D-5 = record and defer to P4.4 + P4.5, no hot-fix in Browse.vue; workaround click
the row not the checkbox) and the P4.0d sub-question (src/mappers stays). Still owed by me: the tag.
Open defects: D-1 = two trees, fixed for real by P4.4's treeStore + treeOps (R5), Node -> Refresh is the
workaround; D-2 CLOSED on user evidence; D-3 CLOSED on user evidence (step 20 re-walked OK 2026-10-17
23:1x; its no-data capture pair smoke-20261017-p4.fix2walk-anonymous + auth-shapes-20261017-p4.fix2walk-bearer
diff line 1 only); D-4 = the assistant placeholder unreadable in dark mode (bg-grey-2 pinned light against
body--dark color:#fff), found by the P4.2 browser pass, CLOSED by its own fix commit P4.fix-3 (7352039 + the
p4.fix3 pair) with a browser re-check before the commit - never inside a refactor commit; D-5 = the notes-table
checkbox selection bypasses the Unsaved-Changes dialog (no dialog, no note loaded, nothing lost), OPEN by
decision D19 = option A: its fix belongs to P4.4 (the notes selection wiring) + P4.5 (useUnsavedChangesGuard),
workaround = click the row not the checkbox (smoke-ui.md step 12).
The FAIL still on the walk sheet: step 11 (D-1).
Rules that still bite: stay on the branch; never redo what docs/baseline proves; --save vs --save only
(G34); hashes only within one harness (G26) and always from frontend/notenode-app (G42); payload captures
are data-sensitive (G27); gate exit codes without pipes (G39); name the scope of every diff stat (G40);
acceptance greps must not match their own comment (G36); a dependency can be kept alive by commented-out
code (G38); read versions from package-lock.json (G31); npm audit must name its scope (G33); *.patch stays
LF (G29); write commit-message files under the git-ignored logs/ and head -1 them first, never /tmp (G43);
re-measure every gate after any amend (G40); keep backend/setup/scripts untouched (the scope proof must stay
empty); never touch setup/dumps;
no P5; do not merge baseline/v0.1.1-boot3.5.16 or wip/auth-session; OWASP gate 1 needs my NVD_API_KEY -
never start a keyless feed download.
```
