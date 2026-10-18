# P4 — split `Browse.vue`: the working plan (condensed 2026-10-18, second pass)

> **Live work sheet for P4 — everything in here is still to do or still binding.** Condensed twice on 2026-10-18:
> first 900 → 294 lines (`git show a7202c3:docs/P4-PLAN.md` = before that pass), then the DONE half was **moved,
> not deleted**, to [`P4-LOG.md`](P4-LOG.md) — the running log (§1), the phase paragraph (§0), what the plan asked
> for vs what shipped (§2), the `P4.4` tree-defect brief (§3), the closed defects (§4), the dist hash chain (§5),
> what the §F.6 render probe proved (§6) and the measurement history that used to sit in §A (§7). The version
> before this move is `git show d4b5721:docs/P4-PLAN.md` (also git-ignored `logs/P4-PLAN.precondense-20261018b.md`);
> the move ledger is [`PHASE_RECORDS.md`](PHASE_RECORDS.md) §2.
> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) + §1 (all gotchas G1–G46), [baseline/smoke-ui.md](baseline/smoke-ui.md)
> (the 22-step walk), [baseline/diff-20261017-p2-verification.txt](baseline/diff-20261017-p2-verification.txt)
> (7 P2-era checkpoints) + `diff-20261017-p3-verification.txt` §5 (7 P3 click-throughs).

**Resume point: `P4.5`** — the 8 dialogs + their confirm handlers + `useUnsavedChangesGuard()`, which closes **D-5**,
the **only defect still open** (**D-11** stays closed on code evidence because **D21** decided it stays silent).
Everything through **`P4.4d`** is committed and the tree is clean: Stages 0 · 1 · 2 · 3 · 3b · 4 (`P4.0` `P4.0b`
`P4.0c` `P4.0d` `P4.0e`), `P4.1`, `P4.2`, `P4.fix-1/2/3`, `P4.3` + `P4.3a` (D-6) + `P4.3b` (D-8), `P4.fix-4` (D-9),
`P4.4` + `P4.4a` (D-7) + `P4.4b` (D-10) + `P4.4c` (D-12) + `P4.4d` (the line-budget split, **D22**), and `P4.4`'s
five browser checks — which closed **D-1 D-7 D-10 D-12** and re-checked **D-9** (each one pass, no captured
artifact, so Stage 6 still has to be per-step). One-line index in §I below; the full record is
[`P4-LOG.md`](P4-LOG.md) §0–§1.
**Remaining: `P4.5` → `P4.6` → `P4.7` → `P4.8` → the view collapse → Stage 6 exit gate → Stage 7 merge (+ ask about
the tag) → Stage 8 (TS 7, own branch, after the merge).**
**No decision is owed by the user today** — every P4-internal question is answered (§B); the only one left in this
phase is the **tag** at Stage 7.

---

## A. Now (measured 2026-10-18, gates re-run without pipes)

| Item | Value |
|---|---|
| Branch | **`p4/split-browse`** (cut from the `master` tip `f1c163d`, stayed on ever since — G25), tree **clean**, one worktree, **no remote**, nothing ever pushed |
| Phase boundary | annotated tag **`v0.2.1` → `1d8cecb`** (P3 `--no-ff` merge). Post-tag commits: **count with `git log --oneline v0.2.1..HEAD` (G40), never quote a number from a doc** |
| Other tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4`; **no tag** for the P1.1 graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| Stack (`scripts/stack.sh status` — re-read it, never trust a recorded pid) | Re-read 2026-10-18: PG 16.8 :5432 (7448) · MinIO :9000 (24984) · Keycloak :8081 (23732) · **backend :8085 (31268, Boot 4.1.1 / Tomcat 11.0.27 — the process every 20261017 AND 20261018 capture was taken on; do not restart it)** · **Vite :5173 UP** (26204 that day; pid churns; stop it before any `npm install/uninstall/ci`, G30) · :8080 foreign (leave alone, G3) |
| Gates (today, no pipes) | typecheck **0** · lint **0 errors / 3 `any` warnings** · build **0** · format:check **0** · `npm test` **0** (**9 files / 168 tests**, was 8f/168t: `P4.4d` added `expandKeys.test.ts`, not a test) · `npm audit --omit=dev` **0** + full **6 HIGH** (`braces@3.0.3`, no fixed release — **D11 accepted**, re-check at P6) |
| dist tree hash chain (from `frontend/notenode-app`, G42) | chain tip **`136024f336ef00b3`** (`P4.4d`). The full chain + the `P4.0` era boundary (`013c105859cc16bd` before / `dcbd16ce10f1ac80` after, G41 — **never compare across it**) is one list in [`P4-LOG.md`](P4-LOG.md) §5; append one link per step and always name the directory |
| `Browse.vue` | **1 799** lines (started 2 294). Next biggest **non-test**: `features/search/useSearch.ts` **336**, `HistoryDialog.vue` **305** (must land ≤ 250 in `P4.7`), `features/navigation/useLayoutPanels.ts` **266**, `DesktopLayout.vue` 225, `features/tree/treeOps.ts` **210** (with its `P4.4d` split-off half `features/tree/expandKeys.ts` 80), `useMenu.ts` 207, `MobileLayout.vue` 197, `treeStore.ts` 151. Biggest **test** files (D20: exempt): `useSearch.test.ts` **723**, `treeStore.test.ts` **515**, `treeOps.test.ts` 345. Every move that produced these numbers is a row of `P4-LOG.md` §1 |
| line-count budget | **DECIDED (D20)**: the ≤ 250 budget is **non-test source only** (`*.test.ts` exempt). Live status: the gate is clean except for what it deliberately accepts — `useSearch.ts` 336 and `useLayoutPanels.ts` 266, named in **D20**, no split owed — plus `HistoryDialog.vue` 305, which carries its **own** ≤ 250 target owned by `P4.7`. `treeOps.ts` is 210 because **D22** answered "split, not accept" and `P4.4d` executed it — see §B, do not re-open D20 or D22. The gate itself is still real: `BrowseView ≤ 200`, every other non-test file ≤ 250 |
| axios outside `src/api` | `Browse.vue` import `:221` + **4** call sites (`:1002` POST create-note, `:1074` PATCH `/notes/{id}/rename`, `:1177` PATCH `/notes/{id}/move/{parentId}`, `:1253` POST create-note from the save path) + `HistoryDialog.vue` import `:49` + call site `:131`. Each is removed by the PR that owns it: **`P4.5`** the note dialogs, **`P4.6`** the editor save, **`P4.7`** `HistoryDialog`. Gate proof at the end: `grep -rn "from 'axios'" src` → only `src/api/*` (today it also lists `client.test.ts`, which is allowed: the gate is matched by its own test file, and that file builds the literals from pieces — G36). What earlier steps did and did not remove from this row: `P4-LOG.md` §7 |
| `any` warnings (**3** left) | All three are in `Browse.vue`: **`:959` `loadRowContent = (rowData: any)`** (owned by `P4.5`/`P4.7`, the note-row handlers) and **`:1334` + `:1591` `catch (error: any)`** (owned by `P4.5` / `P4.7`). The last `any` commit flips `@typescript-eslint/no-explicit-any` `warn` → **`error`** and fixes the stale "SearchBar ×2" comment in `eslint.config.mjs` (it is ×3) — **D9**. Who cleared what on the way 28 → 22 → 3: `P4-LOG.md` §7 |
| vditor | stays **3.11.3 patched**: `node_modules/vditor/dist/index.css` = `30a06e30fc9bfb…`, 48 552 B, 70 `callout` lines (pristine would be `4fbb55fe1e479d9e` / 48 432 B). Verified after `npm ci`; **do not upgrade (P7.4)** — G32 |
| node / npm | node 24.21.0, npm 11.19.0; `allowScripts` in `package.json` = `{"postinstall-postinstall@2.1.0": true}` (D10); `@parcel/watcher` stays **unapproved** and that is honest (D12b) |

---

## B. Decisions settled by the user — authority, do not re-litigate, do not re-ask

| # | Decision | Meaning for the remaining P4 |
|---|---|---|
| **D8** | prettier sweep first, own formatting-only commit (**done**, `P4.0`) | every later P4 diff is a pure move |
| **D9** | the 28 `any` warnings are cleared **by each PR that owns the code** | last `any` commit flips `@typescript-eslint/no-explicit-any` `warn` → **`error`** and fixes the stale "SearchBar ×2" comment in `eslint.config.mjs` (it is ×3) |
| **D13** | the itemised 22-step walk ran **before** the split (**done**, Stage 0) | it is the record the §8.3 exit gate diffs against |
| **D18** | fixes at the **front** of the branch, one commit per defect, **no D-1 hotfix** (**done**: `P4.fix-1` `P4.fix-2` `P4.fix-3`) | a fix never rides inside a refactor commit |
| **D19** | **D-5 = record and defer, do NOT hot-fix it** | `P4.4` owns the notes-selection wiring, `P4.5` owns `useUnsavedChangesGuard()`; workaround = **click the row, not the checkbox** (`smoke-ui.md` step 12) |
| **D10 / D12 / D12b** | install-scripts approved for `postinstall-postinstall`; `jwt-decode` dropped; vite 8's `peerOptional sass` chain **stays** and is **no longer tracked as debt** (option 4) | **no** `sass` / `@parcel/watcher` / `node-addon-api` cleanup, **no `.npmrc`** — never re-open this |
| *(tests)* | Vitest installed, harness proven before split code | each PR adds a unit test for whatever became pure (`treeOps` P4.4, `useSearch` mapping P4.3, `vditorConfig` P4.6) |
| **D16** | `src/api/client.ts` = `axios.create({ baseURL: '/api', withCredentials: true })`, **no 401 interceptor**, no absolute `VITE_BACKEND_URL` | done as approved; interceptor + absolute base stay in P6/P7.6. P4 stays behaviour-preserving |
| **P4.0d sub-question** | `src/mappers` stays where it is | done |
| **D17** | `.prettierrc.json` = `{"singleQuote": true, "printWidth": 120}` (default taken) | done in `P4.0` |
| **D11** | dev-only `braces@3.0.3` accepted | re-check at P6 |
| **D4** | `baseline/v0.1.1-boot3.5.16` (`b132439`) and `wip/auth-session` (`1be4f45`) are **never merged in P4** | |
| **branch + tag** | stay on `p4/split-browse`; **ask the user before any tag** | `v0.3.0-frontend-split` (annotated) on the **merge commit**, message naming what is open (R1 OWASP/NVD, D3/D6/D11, `SECRETS.md` §2, P4.9, P5 unstarted); record it in HANDOFF §0.1 + §2 and `MASTER_PLAN` §8.4 + §13 |
| **P4.9** | **deferred**: TS 5.9.3 → 7.0.2 + the strictness `strict` does not cover + `any` → error | Stage 8, its own branch **after** the merge. `tsconfig.app.json` already has `strict: true`, so `noImplicitAny` is already on |
| **D20** | the ≤ 250 line budget is **non-test only**; `*.test.ts` are exempt, and `useSearch.ts` 324 / `useLayoutPanels.ts` 266 are accepted **without splitting** | §E.2's grep excludes `*.test.ts`. `HistoryDialog`'s own ≤ 250 target (a `P4.7` decision) is untouched |
| **D21** | **D-11 = stay silent** — a note whose `parentNotenodeId` is `null` gets **no Notify, no dialog, no message** | `P4.4` must make the path coherent (the note still opens; the tree is simply untouched) but must **not** invent user-facing copy. A `console` diagnostic may stay — it is developer-facing, not user-facing. Do not re-ask this |
| **D22** (2026-10-18) | the `treeOps.ts` 268-line case is answered **the other way: no exception granted — split it**. `treeOps.ts` grew 200 → 268 in `P4.4b` and is not one of the two files D20 accepted by name, so the honest options were a named exception or a cut; the user chose the cut | Executed as `P4.4d`: `ancestorKeys` + `mergeKeys` (+ their doc comments, + their two `describe` blocks, + the fixtures they use) → `features/tree/expandKeys.ts` / `expandKeys.test.ts`, verbatim, behaviour unchanged. `treeOps.ts` 268 → 210. **No file is over budget except the two D20 named on purpose (336 / 266) and `HistoryDialog` 305, which `P4.7` owns.** Do not re-open D20 or D22 |
| still open | **only the tag question**, and it comes back at the merge. Every P4-internal question is now **answered**: **D20** the line-count budget, **D21** D-11 stays silent, **D22** the `treeOps.ts` 268 case (split, done as `P4.4d`). Also owed, but outside P4's own decisions: **R1** OWASP gate 1 (needs the user's `NVD_API_KEY` — never start a keyless NVD download), backend **D3 / D6**, `SECRETS.md` §2 rotation | |

---

---

## C. Out of scope (do not drift)

- **No P5 work** (ownership/tenancy, soft delete, PATCH semantics, pagination, ProblemDetail, `@Version`).
- No TS 7 / `strict` work (Stage 8), **no vditor 4**, no MinIO 9, no Vitest component/E2E tests (P6.5 owns Playwright).
- **`backend/**`, `setup/**`, `scripts/**`, `setup/dumps/**` stay untouched** — that is the scope proof: `git diff --stat master p4/split-browse -- backend setup scripts` must be **empty**. Do not add a line-count gate script to `scripts/`; use the §E.2 one-liner.
- No AI assistant features (the panel stays "Not implemented yet").
- Do not restart the backend: if it does restart, the old `JSESSIONID` is dead → fresh browser login before any authenticated re-check.

---

---

## D. Branch, commit and capture conventions

| Rule | Detail |
|---|---|
| Branch | stay on `p4/split-browse` for the whole phase (G25); scratch runs go in a throw-away worktree, never by branch-hopping |
| Commit shape | one logical commit per extraction + a separate `test(baseline):` commit for its captures. Never mix formatting / dependency / behaviour changes |
| Prefixes | `refactor(frontend): P4.x …` · `test(frontend): …` · `chore(frontend):` (formatting) · `chore(deps):` · `test(baseline):` · `docs(handoff+plan):` |
| Commit messages | write them under the **git-ignored `logs/`** (`logs/msg_p43.txt`), `head -1` them first, commit with `git commit -F logs/…` — **never `/tmp`** (G43: a stale `/tmp/msg1.txt` once produced the wrong message with every gate green) |
| Gate block | after each code step **and after each amend** (G40): typecheck 0 · lint 0 errors / ≤ the `P4-LOG.md` §1 `any` count · build 0 · format:check 0 · `npm test` 0 · one anonymous + one Bearer capture pair, each diff **header line only** |
| Captures | `--save` diffed against `--save` only (G34); label via `SHAPE_LABEL=`; canonical hashes only within one harness (G26) |
| Docs | a `docs(handoff+plan):` commit every 2–3 steps appends the `P4-LOG.md` §1 row (and updates HANDOFF §0.2 scoreboard + §0.3 R8 when the picture changes); the phase-closing docs commit updates HANDOFF §0.1 + §0.2 + §0.3 + its §2/§3 pointers, `P4-LOG.md` §0–§1 (the P4 phase record) and `MASTER_PLAN` §8.4 + §13 |
| Merge | `git merge-tree --write-tree --messages master p4/split-browse` (expect exit 0, no conflict messages, merge tree == branch tree) → `git checkout master && git merge --no-ff p4/split-browse -F logs/msg_p4merge.txt` → then `git diff --stat master p4/split-browse` **empty**, `git status` clean, `git ls-files --eol` spot-check (`*.patch` still LF, G29) |
| **Rule that governs every remaining step** | a change to how a request or a rendered thing is built is **invisible** to typecheck / lint / build / format / the backend capture pair → **get the browser check (or a test that composes the thing) BEFORE committing**, then the capture pair, then commit, then re-measure gates + dist, then fill the `P4-LOG.md` §1 row |

---

## E. The remaining steps (order is fixed, `MASTER_PLAN` §8.2 — do not reorder)

> What is **already done** is not listed here at all: it is [`P4-LOG.md`](P4-LOG.md) §1 (one row per step: commits,
> the five gates, the capture pair, the `any` count left, what shipped) plus the one-line index in §I below.

### E.1 `P4.5 … P4.8` the extractions + the view collapse

> The line numbers quoted in the DONE rows now living in `P4-LOG.md` §2 are **stale by design** (`P4.0` re-wrapped
> everything, later steps removed code; `Browse.vue` is **1 799** lines, not 2 294 and not 1 967). Use them as
> *what to look for*, never as *where it is* — re-measure on the current tree at each step (`P4.1` did: plan
> 384–700, measured 320–473).

| Step | Extract from `Browse.vue` | New home | Watch out for | `any` |
|---|---|---|---|---|
| **P4.5** | the 8 dialogs + their confirm handlers (`handleNewNode`…`handleDeleteNote`, `closeDialog*`) | `features/*/…Dialog.vue` + store actions + **`useUnsavedChangesGuard()`** shared (`hasContentChanged`) | keep the **unsaved-changes guard** identical (walk step 12); `MoveNoteDialog`'s writable computed is already `moveNoteSelectedModel` (P2). **Close D-5 here**: the guard must wrap **both** paths — the three open-a-note call sites (`onRowClick`, `onRowClickFromSearch`, the history/attachment one) **and** the notes-table checkbox selection that bypasses it today | 5 (`MoveNoteDialog` 3 + `Browse` dialog ones) |
| **P4.6** | `new Vditor(…)` / `buildEditor`, the **two duplicated toolbar arrays (~120 lines inline SVG)**, save/rename/delete handlers, the upload `success` callback that inserts Markdown, `getVDitorContent`, `vditorContent` | `features/editor/useMarkdownEditor.ts` + `editorStore.ts` + `features/editor/vditorConfig.ts` (`desktopToolbar()` / `mobileToolbar()`) | the upload `success` signature (leading-underscore params are the eslint-blessed style); the patched CSS must still be the loaded one (G32); **do not re-baseline `vditorContent` on rebuild** — that silently kills step 12's guard; keep `P4.fix-2`'s layout watcher | 3–4 |
| **P4.7** | history + attachments panels (`handleHistory`, `closeDialogHistory`, `closeDialogAttachment`, `onRowAttachmentClick`) | `features/history/` + `features/attachments/` (dialogs exist at 305 / 97 lines) | `HistoryDialog` **owns its own Vditor instance** → must consume `vditorConfig.ts`; its dark CSS duplicates `Browse`'s; **305 → ≤ 250 lines**; **it MUST carry the `P4.fix-1` deep watcher** (`deep: true` is load-bearing: QTable mutates `selected` in place and re-emits the same reference) — dropping it silently re-opens D-2 and a test asserts it is there | 2 |
| **P4.8** | `handleKeyDown` + the `addEventListener('keydown')` in `onMounted` + the `handleCut/Copy/Paste` stubs | `features/navigation/useShortcuts.ts`, mounted **once** in the view | **G37 must not regress**: clipboard keys are **Alt-only** (`if (clipboardKey && !event.altKey) return;`), `ctrlKey` stays out of the hotkey test (AltGr = ctrl+alt), `Cmd+W`/`Cmd+N` stay swallowed on purpose, no double-registration on HMR | 1–2 |
| **final** | collapse the view | `git mv src/views/Browse.vue src/views/BrowseView.vue` (route `/browse` unchanged) + delete the ~60-line `return {…}` → `<script setup>` composition only | **G39's `TS18004`**: deleting a handler that is still listed in the returned object. Small commits, `typecheck` after each. Flip `@typescript-eslint/no-explicit-any` → **`error`** + fix the "SearchBar ×2" comment nit in `eslint.config.mjs` | → **0** |

**`P4.4`'s brief grew — the four tree defects it owned (D-1 D-7 D-11 D-10) plus the one its own typed model found
(D-12).** All five are closed. The brief (what each defect was and what it required of `treeStore` / `notesStore` /
`treeOps`) is [`P4-LOG.md`](P4-LOG.md) §3 and the closure records are §4. Only two things from that story still
bind the remaining steps: **D21** — a `null`-parent search hit stays **silent** (no Notify, no dialog, no copy) —
and **D18** — a fix never rides inside a refactor commit.

**`P4.5`'s guard design already has code evidence** (verbatim from the previous resume prompt; start from it, do
not re-derive it):

```text
The P4.5 guard design has code evidence already: Quasar's table-row-selection.js builds the rendered selection
as computed(() -> new Set(props.selected.map(getRowKey))) and QTable keeps no selection state of its own, so on
Cancel the previous array can be written back into notesStore.selected and the checkbox really un-ticks; and
QTable.js emits rowClick only - it never toggles selection on a row click - which is why the row path (guarded)
and the checkbox path (@update:selected, unguarded today) are genuinely separate.
```

**Per step: gate block + capture pair (header line only) + the `P4-LOG.md` §1 row + the Vitest test for whatever
became pure + a `docs(handoff+plan):` touch every 2–3 steps.**

### E.2 Stage 6 — P4 exit gate (`MASTER_PLAN` §8.3, measured, no pipes)

```bash
# line-count gate (D20): BrowseView <= 200; no NON-TEST source file > 250.
# *.test.ts are excluded by the find - if a test file ever shows up in this output the grep is wrong.
# TODAY the only non-test files over 250 are useSearch.ts 336 and useLayoutPanels.ts 266 - the two D20 accepted by
# NAME - plus HistoryDialog.vue 305, which has its own <= 250 target owned by P4.7. Nothing is pending on this
# gate: treeOps.ts is 210 since P4.4d answered D22 with a split.
find frontend/notenode-app/src \( -name '*.vue' -o -name '*.ts' \) ! -name '*.test.ts' | xargs wc -l | sort -n | tail -15
# axios gate: only inside src/api/**
grep -rn "from 'axios'" frontend/notenode-app/src
# PrimeVue gate (P3's, still must hold; G36: never put the literal pattern in a comment)
grep -rn "pi pi-" frontend/notenode-app/src ; grep -rn "primevue" frontend/notenode-app/src frontend/notenode-app/package.json
# warnings gate
npm run lint >/tmp/lint.txt 2>&1; echo "exit=$?"; tail -3 /tmp/lint.txt     # 0 errors / 0 warnings
npm test ; npm run typecheck ; npm run build ; npm run format:check
git diff --stat master p4/split-browse -- backend setup scripts frontend/notenode-app/package-lock.json   # must be EMPTY (G40)
```

**Behaviour gate:** a **second, per-step, evidence-backed** 22-step walk (`ui-walk-…-p4-acceptance.txt`)
against `ui-walk-20261017-p4-pre.txt` → **zero behavioural diff** (that pre-P4 walk is itself the
"v0.1.0-baseline + P3 fixes" reference; do not re-derive its own diff — see `baseline/README.md`).
**Must be run per step with evidence, with Vite up** — the 19 Stage-0 OK cells are a *user batch acceptance*
(see the "Evidence level" section of the walk sheet), so they are not evidence. Four named **intentional
changes** to expect instead of regressions: **step 13** (`P4.fix-1`: checkbox **and** row click render the
history preview), **step 20** (`P4.fix-2`: the editor follows the active layout), **step 19/20's assistant
panel** (`P4.fix-3`: legible in **both** themes — open the lightbulb in Day **and** Night, desktop **and**
mobile), and **step 11** (D-1, expected to pass for the first time once `P4.4`'s single `treeStore` exists).
**Step 12 must be tested on both paths** (click the row **and** tick the checkbox: after `P4.5` both must
raise "Unsaved Changes / Discard"; today only the row does — D-5). Vitest must cover `treeOps`, the
`useSearch` mapping and `vditorConfig`. Then the post-acceptance capture pair (that walk **writes data** →
the pair becomes the reference handed to P5).

**Walk hygiene (protects the frozen probe fixtures):** scratch data under a **new** node named `P4WALK`,
scratch bodies contain the word **`p4walk`** (not "documentation"), and **do not delete node
`c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`** — those are the
`scripts/shapes.sh` probe fixtures (`/notes/parent/{id}`, `/notesHistory/{id}`) and the anonymous smoke
fixture `/notes/search?query=documentation`. Steps 5/6/11/14/15/16 **write data** → expect `/notenodes/active`,
`/notes/sorted`, `/notes/parent/{c0b38e2c…}`, `/notesHistory/{dba2c8c7…}` and `/attachments/list` to move:
**data drift, not a regression** (G27). If a fixture UUID became invalid, re-point with
`SHAPE_NODE_UUID=… SHAPE_NOTE_UUID=…` and say so in the file.

### E.3 Stage 7 — close the phase

docs commit first (HANDOFF §0.1 repo rows, §0.2 scoreboard P4 row, §0.3 R8 + the open defects, `P4-LOG.md` §0–§1
— the P4 phase record — new gotchas in HANDOFF §1 if any, `MASTER_PLAN` §8.4 + §13, this file's §I index and
resume header updated) → `git merge-tree` dry run → `git merge --no-ff` → re-measure **every** gate on the merged
tree + a post-merge capture pair → **ask the user about `v0.3.0-frontend-split`**; if yes, annotate it **on the
merge commit** and record it in HANDOFF §0.1 + §2, `P4-LOG.md` §0 and here. Post-tag commits are then counted with `git log --oneline v0.3.0-frontend-split..master`
(G40).

### E.4 Stage 8 — after P4 is merged (not on the P4 branch)

`p4.9/typescript7-strict`: TS 5.9.3 → **7.0.2**, plus the strictness `strict` does not cover
(`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, maybe `noPropertyAccessFromIndexSignature`) and
`no-explicit-any` → `error` (its reason block in `eslint.config.mjs` rewritten). One commit per file cluster,
same gates, `npm run lint` stays 0/0. Then P5 (never started).

---

## F. Gate recipes (copy-paste, exact)

**F.1 Frontend gate block** (from `frontend/notenode-app`; exit codes measured without pipes, G39):
```bash
npm run typecheck >/tmp/tc.txt 2>&1; echo "typecheck exit=$?"; tail -5 /tmp/tc.txt
npm run lint     >/tmp/lint.txt 2>&1; echo "lint exit=$?"; tail -3 /tmp/lint.txt
npm run build    >/tmp/b.txt  2>&1; echo "build exit=$?"; tail -3 /tmp/b.txt
npm run format:check >/tmp/f.txt 2>&1; echo "format exit=$?"; tail -2 /tmp/f.txt
npm test         >/tmp/t.txt  2>&1; echo "test exit=$?"; tail -5 /tmp/t.txt
find dist -type f | sort | xargs sha256sum | sha256sum     # dist chain, FROM THIS DIRECTORY ONLY (G42)
```

**F.2 Backend capture pair** (from the **repo root**; both read-only; only `--save` vs `--save` may be diffed,
G34). Naming differs: `shapes.sh` takes `SHAPE_LABEL=`, **`smoke.sh` has no label** — it always writes
`docs/baseline/smoke-<date>.txt`, so rename it immediately after `--save`:
```bash
scripts/stack.sh status
SHAPE_LABEL=p4.3-bearer scripts/shapes.sh --token "$(cat /tmp/access_token)" --save
scripts/smoke.sh --save && mv docs/baseline/smoke-$(date +%Y%m%d).txt docs/baseline/smoke-$(date +%Y%m%d)-p4.3-anonymous.txt
git diff --no-index docs/baseline/smoke-<previous>-anonymous.txt docs/baseline/smoke-$(date +%Y%m%d)-p4.3-anonymous.txt
```
**Pass condition: diff exit 1 with exactly one hunk, on line 1** (the timestamp; for `shapes.sh` the label is
in that header line too). Byte-identical files → exit 0 (that happened once, at the P1.1 re-capture).
Anything else: explain it as **code or as data** (G27) before continuing. A `client_credentials` token lives
**300 s** — fetch it, then probe immediately.

**F.3 Fresh Bearer token** (secret lives in the git-ignored `backend/src/main/resources/application-dev.yaml`,
**never printed**, `expires_in 300`):
```bash
SECRET=$(sed -n 's/^[[:space:]]*client-secret:[[:space:]]*//p' backend/src/main/resources/application-dev.yaml | head -1)
curl -s -X POST http://localhost:8081/realms/notenode/protocol/openid-connect/token \
  -d "grant_type=client_credentials" -u "notenode_backend:${SECRET}" | jq -r .access_token > /tmp/access_token
wc -c /tmp/access_token          # never cat the token into a log or a capture file
unset SECRET
```

**F.4 Session-cookie variant** (only if Bearer is not enough; the cookie is `JSESSIONID` and it **dies with the
backend process**): copy from DevTools into the ignored `logs/jsessionid.txt`, then
`scripts/shapes.sh --cookie "JSESSIONID=$(cat logs/jsessionid.txt)" --save`.

**F.5 OSV substitute** (gate-1 substitute only — never write "the vulnerability scan passed" without naming the
tool, G23): `cd backend && ./mvnw dependency:list -DincludeScope=runtime -DoutputFile=/tmp/deps.txt` then
`python scripts/osv-scan.py /tmp/deps.txt`. **Not needed for a frontend-only step**; run it once at the phase
close. **Never** run `./mvnw clean verify` without `NVD_API_KEY`.

**F.6 Quasar render probe (no browser, no new dependency)** — use it whenever the claim is about
*what a Quasar component renders* (a class, an `aria-` attribute, whether a node is in the DOM at all),
which no gate can see:
```bash
# scratch file under frontend/notenode-app/, deleted straight after the run, never committed
# quasar/dist/quasar.client.js needs these globals before it will load in plain node:
#   window (navigator/location/screen.orientation{type}/matchMedia/getComputedStyle/localStorage),
#   document (+ location, head/body/documentElement), CSS.supports, getComputedStyle on globalThis,
#   XMLHttpRequest/HTMLElement/FileList/ResizeObserver/MutationObserver/... as empty classes
# then: createSSRApp({ render: () => h(QTree, { nodes, nodeKey: 'key', selected, ... }) }).use(Quasar,
#       { plugins: {} }) and renderToString(app)  -> read the class list out of the HTML string
```
What the probe **proved** (D-9 / D-10 / the `QTable` row-key answer) is history and lives in
[`P4-LOG.md`](P4-LOG.md) §6. Never import bare `quasar` here (it resolves to the SSR build and demands an
`ssrContext`): import `quasar/dist/quasar.client.js`. Recorded as **G45**.

**What this probe CANNOT do (learned the hard way on `P4.4c`, recorded as G46).** It reads **props → rendered
DOM**, which is why it settled D-9, D-10 and the QTable row-key question. It cannot observe a component
**reacting to its own prop change**, which is what a "the dialog now opens prefilled" claim is:
 (a) a component compiled by `@vitejs/plugin-vue` in an SSR pass wraps `setup()` with
 `useSSRContext()` — which is only `inject(Symbol("v-scx"))` (`@vue/runtime-core` 3.5.44 `:843`) — so calling a
 real SFC's `setup()` from a test outside a render pass throws (`Cannot read properties of undefined (reading
 'modules')`), and
 (b) inside `renderToString` the setup runs but **no watcher is registered**: `doWatch` ends with
 `if (isInSSRComponentSetup) { if (ssrCleanup) … else if (runsImmediately) watchHandle() }` (`:947-953`), so
 flipping `modelValue` afterwards changes nothing and the prefill never happens.
For that class of claim the honest ladder is: **a unit test that composes the real data + the real expression
(`treeStore.test.ts` does exactly this for D-12), then a browser check**. Say which rung you are standing on.

---

## R. P4 rulebook (the gotchas that can bite the remaining steps; full text in HANDOFF §1)

| # | Rule |
|---|---|
| **G25/G17** | Stay on `p4/split-browse` for the whole phase; no branch-hopping before a merge; scratch runs in a throw-away worktree. Dry-run every merge with `git merge-tree --write-tree --messages` |
| **G30** | **Stop Vite before any `npm install`/`uninstall`/`ci`**; restart it and verify `/` 200 + `GET :5173/api/check-auth` (`Accept: application/json`) → **401** (a 200-with-HTML means the proxy broke). `stack.sh` deliberately does not manage Vite — killing it needs the user's go |
| **G31/G33** | Read versions from `package-lock.json`, not `package.json`. An audit line must name its scope: `npm audit --omit=dev` **and** full `npm audit` |
| **G32** | Never re-apply an old vditor patch wholesale: the patched css must be `30a06e30fc9bfb…` / 48 552 B / 70 callout lines |
| **G34/G26/G21** | Harness output is comparable only `--save` vs `--save`; canonical hashes only within one harness (`shapes.sh` ↔ `shapes.sh`); never conclude "payload changed" from a raw byte diff — compare `code` / `bytes` / canonical hash / key set |
| **G27** | Payload captures are data-sensitive: a UI walk writes data → re-capture; prove code-vs-data with an A/B, not with a raw diff |
| **G39** | Measure a gate's exit code **without a pipe**. The `TS18004` trap is exactly what happens when a handler is deleted but still listed in the 60-line `return {…}` (final collapse) |
| **G40** | Name the endpoints **and the scope** of every diff stat (`git diff --shortstat <a> <b> -- frontend`), and **re-measure every gate after any amend** |
| **G41** | A formatting sweep is **never** bundle-neutral (Vite SFC scope ids and CSS-module class names are content-derived; prettier's Vue template whitespace changes compiled static text strings). The dist hash proves neutrality for **dependency** windows only; era boundary at `P4.0` |
| **G42** | `find dist -type f \| sort \| xargs sha256sum \| sha256sum` hashes `sha256sum`'s output **including its path column** → the value depends on the **working directory**. Always run it from `frontend/notenode-app` and name the directory |
| **G43** | `git commit -F` reads whatever the message file **already contains**; `/tmp` is shared and full of stale `msg*.txt`, and MSYS `/tmp` is not where a tool put it. Commit-message files live in the git-ignored `logs/`, named for the step, and are `head -1`'d first |
| **G36** | Acceptance greps must not match their own comment — **nor their own test assertion** (it fired twice in `P4.3`: a comment quoting the PrimeIcons grep, then `toContain("import axios from 'axios';")` matching the Stage-6 axios gate from outside `src/api`). Build such literals from pieces and name the gotcha |
| **G38** | A dependency can be kept alive by commented-out code — name the grep that proves it is unused |
| **G18/G3** | Anonymous probes answer **401** with `Accept: application/json` and **302** with `text/html`; **8080 is a foreign server**, NoteNode is **8085** |
| **G7/G22** | Never delete or move anything in `setup/dumps/` (PG 17.5 archives this box cannot restore) |
| **G16** | If any `application.yaml` oauth2 block is ever touched, `client.provider` stays **nested under `client:`** and the app is booted once (not expected in P4) |
| **G11** | `JAVA_HOME` is not set in MSYS shells; `scripts/stack.sh` handles it, a hand-run `./mvnw` needs the export |
| **G44** | `/api` is the **Vite proxy's** prefix, not the backend's: `vite.config.ts` rewrites `/api` away, `scripts/shapes.sh` probes `:8085/<path>`. A hand-run probe must ask `http://localhost:8085/notes/search?...`; asking `/api/notes/search` answers **404** and looks like a missing endpoint |
| **G45** | A Quasar component's rendered output can be read as **data** with no browser and no new dependency: `vue/server-renderer` + `quasar/dist/quasar.client.js` in plain node, with the DOM globals stubbed (see §F.6). Bare `quasar` resolves to the SSR build and refuses to install without an `ssrContext`. This is how D-9 and D-10 were proven |
| **G46** | That probe has a hard limit: it proves **props → rendered DOM**, never **a component reacting to its own prop change**. An SSR-compiled SFC's `setup()` needs the injected `ssrContext` (`useSSRContext()` = `inject(Symbol("v-scx"))`), and `doWatch` refuses to register a watcher while `isInSSRComponentSetup` is true, so a `modelValue` flip after `renderToString` is invisible. Claims of the "the dialog now opens prefilled" kind (D-12) need a unit test that composes the real model + the real expression **and then a browser check** — say which rung the record is standing on |

---

## I. Running log — the DONE side moved to [`P4-LOG.md`](P4-LOG.md)

The full log is there, verbatim: §1 one row per step (commits · five gates · the capture pair and whether a probe
moved as **DATA** · the `any` count left · what shipped), §0 the phase paragraph, §2 what the plan asked for vs
what shipped, §3 the `P4.4` tree-defect brief, §4 the closed defects, §5 the dist chain, §6 the render-probe
results, §7 the measurement history that used to sit in §A. Nothing was rewritten or deleted.

Index — what exists, and where its row is. The outcome detail is **only** in `P4-LOG.md` §1; this table is a map,
not a second record of it:

| Done step | Commits | What it produced (new home) |
|---|---|---|
| Stage 0 walk · Stage 1 cut | `231a776` … `cb963ef` · cut from `f1c163d` | the walk sheet + the P4 reference capture chain · the branch |
| `P4.0` prettier | `f5e6ec8` `f84aaa3` `bfd11be` | formatting only — and **G41** |
| `P4.0b` deps · `P4.0c` vitest harness | `ed767f6` · `2e8c017` (both on `master`) | the dependency window · the test runner |
| `P4.fix-1` D-2 · `P4.fix-2` D-3 · `P4.fix-3` D-4 | `ae61b07` `69083c7` · `29cba0e` `9592c9d` · `7352039` `a7202c3` | the three front-of-branch fixes (D18), each its own commit |
| `P4.0d` `services → api/endpoints` · `P4.0e` one client | `1b66a00` `4af900f` · `939db0e` `5bd9daa` | `src/api/endpoints/**` · `src/api/client.ts` |
| `P4.1` menus | `31a614b` `d5b66af` | `features/ui/useMenu.ts` |
| `P4.2` layout panels | `67f4d7a` `8617b9f` | `features/navigation/useLayoutPanels.ts` + `stores/uiStore.ts` |
| `P4.3` search + `P4.3a` D-6 + `P4.3b` D-8 | `b5fbc12` `fe283cf` `33371e1` `bf77263` `061ab03` | `features/search/useSearch.ts` + its tests + `NoteService.searchNotes` |
| `P4.fix-4` D-9 | `1299f98` `cfb66f4` | the QTree selection shape, corrected |
| `P4.4` the tree+notes move | `26f4f70` `5a65635` | `models/TreeNode.ts` + `features/tree/treeOps.ts` + `stores/treeStore.ts` + `stores/notesStore.ts` + `expandKeys.ts` |
| `P4.4a` D-7 · `P4.4b` D-10 · `P4.4c` D-12 | `69b9b37` · `20eb14a` · `42ef678` + pair `e1bd155` | the three tree fixes |
| `P4.4d` the **D22** split | `9493f83` + pair `f6897e4` | `features/tree/expandKeys.ts` + its test file |
| `P4.4`'s five browser checks | no commit — evidence only | closed D-1 D-7 D-10 D-12, D-9 re-checked |
| `P4.5` … `P4.8`, collapse, Stage 6, Stage 7 | — | **not done** — §E.1 → §E.4 |

### Still open / still owed (live)

- **D-5** (walk step 12) — **the only defect still open.** Half landed in `P4.4`: `notesStore.selected` and both `@update:selectedNote="selectedNote = $event"` bindings are on the store now (`Browse.vue:75` / `:95`), and the pin that those two bindings still exist moved to its right owner, `notesStore.test.ts` (it used to sit in `useLayoutPanels.test.ts`). The **guard half is `P4.5`**: `useUnsavedChangesGuard()` has to wrap the three open-a-note call sites **and** the checkbox path that bypasses it today. Workaround unchanged: **click the row, not the checkbox** (`smoke-ui.md` step 12). Open by decision **D19 = (A)** — and `P4.5` may not call it CLOSED without step 12 walked on **both** paths.
- Owed by the **user** now: **(1)** the **tag** `v0.3.0-frontend-split` at Stage 7 (ask first, annotated, on the merge commit); **(2)** the Stage 6 acceptance walk itself — per step, with evidence, Vite up, expecting the four named intentional changes (steps 11 / 13 / 20 / 19–20 assistant panel) and testing step 12 on **both** paths. Then, outside P4: **R1** OWASP gate 1 (needs `NVD_API_KEY`), backend **D3 / D6**, `SECRETS.md` §2 rotation. **Nothing else is owed**: the `treeOps.ts` 268-line question is answered (**D22** — split, executed as `P4.4d`) and the five `P4.4` browser checks are done.
- Not evidence yet: the Stage-0 "19 OK" batch, the `P4.1` / `P4.2` user passes, and the five `P4.4` checks above (each a one-pass user report with no captured artifact) → **Stage 6 must be per-step with evidence**.

---

## J. Resume prompt (the one to paste)

```text
Read docs/P4-PLAN.md - it is the live work sheet for P4: section A state measured today, B the settled decisions
(do not re-ask them), C scope, D conventions, E the remaining steps in fixed order, F the exact gate and capture
recipes (F.6 = the no-browser Quasar render probe, G45/G46), R the rulebook, I a one-line index of what is done.
The DONE half is no longer in this file: the full running log, the closed defects, the dist hash chain and the
measurement history are docs/P4-LOG.md, and the P0-P3 records are docs/PHASE_RECORDS.md.

State (re-measure anything time-sensitive, G40): branch p4/split-browse, tree clean, no remote, one worktree;
count post-v0.2.1 commits with `git log --oneline v0.2.1..HEAD`. Stack: re-read `scripts/stack.sh status` every
session and never quote a pid from a doc; do not restart the backend - the whole 20261017 + 20261018 capture
chain was taken on that process and a JSESSIONID dies with it; Vite is UP on 5173 but stop it before any npm
install/uninstall/ci (G30). Gates today: typecheck 0 - lint 0 errors / 3 any warnings (Browse.vue :959
loadRowContent and :1334 + :1591 catch (error: any), owned by P4.5 and P4.7) - build 0 - format:check 0 - npm
test 0 (9 files / 168 tests) - dist tree hash 136024f336ef00b3 taken from frontend/notenode-app (G42).
Browse.vue is 1 799 lines. axios is still outside src/api: Browse.vue (4 note-write call sites: create x2,
rename, move) and HistoryDialog.vue x1, each removed by its owning PR (P4.5 / P4.6 / P4.7). The line-count gate
is clean: the only non-test files over 250 are useSearch.ts 336 and useLayoutPanels.ts 266 (the two D20 accepted
BY NAME) plus HistoryDialog.vue 305, which has its own <= 250 target owned by P4.7.

NEXT STEP: P4.5 (the 8 dialogs + their confirm handlers + useUnsavedChangesGuard, which closes D-5 - the ONLY
open defect) -> P4.6 (editor + vditorConfig) -> P4.7 (history + attachments, HistoryDialog 305 -> <= 250, it
must keep P4.fix-1's deep watcher) -> P4.8 (shortcuts, G37 must not regress) -> the final view collapse
(BrowseView <= 200, git mv Browse.vue BrowseView.vue, delete the return {...}, flip no-explicit-any to error) ->
Stage 6 exit gate -> Stage 7 merge (+ ask about the tag) -> Stage 8 on its own branch. The order is fixed
(MASTER_PLAN 8.2).

OWED BY THE USER: the tag v0.3.0-frontend-split at Stage 7 (ask first, annotated, on the merge commit) and the
Stage 6 acceptance walk (per step, with evidence, Vite up, four named intentional changes: steps 11, 13, 20,
19/20 assistant panel; step 12 tested on BOTH paths). Nothing else is owed - every P4 decision is answered (see
section B) and every step through P4.4d is committed (see P4-LOG section 1). Outside P4: R1 OWASP gate 1 (needs
NVD_API_KEY), backend D3 / D6, SECRETS.md section 2 rotation.

The rule that governs every remaining step: a change to how a request or a rendered thing is built is invisible
to typecheck / lint / build / format / the backend capture pair, so get the browser check (or a test that
composes the thing) BEFORE committing, then the capture pair (diff = header line only, or name a moved probe as
DATA, G27), then commit, then re-measure gates + dist hash, then fill the P4-LOG row. Note G46: the F.6 render
probe reads props -> rendered DOM only; it cannot show a component reacting to its own prop change, so a claim
of the "it now opens prefilled" kind needs a unit test that composes the real model and the real expression and
then a browser check - and say which rung the record is standing on.
```
