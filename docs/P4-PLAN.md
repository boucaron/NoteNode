# P4 — split `Browse.vue`: the working plan (condensed 2026-10-18)

> **Live work sheet for P4.** Condensed 2026-10-18: everything DONE is one row in §I, everything still to do
> is written in full in §E. Nothing was deleted — the 900-line pre-condensation record (every measurement,
> every capture diff, every cut-point block, both old resume prompts) is preserved verbatim in git:
> `git show a7202c3:docs/P4-PLAN.md`. Raw evidence always lives in `docs/baseline/`.
> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) + §1 (all gotchas G1–G46), [baseline/smoke-ui.md](baseline/smoke-ui.md)
> (the 22-step walk), [baseline/diff-20261017-p2-verification.txt](baseline/diff-20261017-p2-verification.txt)
> (7 P2-era checkpoints) + `diff-20261017-p3-verification.txt` §5 (7 P3 click-throughs).

**Resume point: `P4.5` (the 8 dialogs + their confirm handlers + `useUnsavedChangesGuard()`, which closes D-5).
`P4.4` and its three fixes (`P4.4a` `P4.4b` `P4.4c`) plus `P4.4d` (the §B line-budget split) are committed; the tree is clean.**
Done: Stage 0, 1, 2, 3, 3b, 4 (`P4.0` `P4.0b` `P4.0c` `P4.0d` `P4.0e`), `P4.1`, `P4.2`, `P4.fix-1` `P4.fix-2`
`P4.fix-3`, `P4.3` + `P4.3a` (D-6) + `P4.3b` (D-8), `P4.fix-4` (D-9), **`P4.4` (the move, `26f4f70` + its pair
`5a65635`) + `P4.4a` (D-7) + `P4.4b` (D-10) + `P4.4c` (D-12) + their shared pair `e1bd155` + **`P4.4d` (the line-budget split, `9493f83` + its pair `f6897e4`)**.
Remaining: **P4.5 → P4.8 → the view collapse → Stage 6 exit gate → Stage 7 merge (+ ask about the tag) →
Stage 8 (TS 7, own branch, after the merge).** §I says what shipped. **`D-1`, `D-7`, `D-10` and `D-12` are now
CLOSED on user browser evidence** — the five checks landed on 2026-10-18 (step 11 = delete a node, the Move-note
dialog offers only live nodes · a dropdown tree pick loads that node's notes · a nested pick appears expanded and
selected with the arrows still working · the Rename-node dialog opens prefilled and with the new name after a
rename · the sidebar selection is still highlighted). The only defect still open is **D-5**, whose guard half
`P4.5` owns; **D-11 stays closed on code evidence** because **D21 decided it stays silent**.
**No decision is owed by the user today.** The `treeOps.ts` 268-line question is ANSWERED (split, not a D22
accepting 268) and executed as `P4.4d`; the only question left in this phase is the **tag** at Stage 7.

---

## A. Now (measured 2026-10-18, gates re-run without pipes)

| Item | Value |
|---|---|
| Branch | **`p4/split-browse`** (cut from the `master` tip `f1c163d`, stayed on ever since — G25), tree **clean**, one worktree, **no remote**, nothing ever pushed |
| Phase boundary | annotated tag **`v0.2.1` → `1d8cecb`** (P3 `--no-ff` merge). Post-tag commits: **count with `git log --oneline v0.2.1..HEAD` (G40), never quote a number from a doc** |
| Other tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4`; **no tag** for the P1.1 graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| Stack (`scripts/stack.sh status` — re-read it, never trust a recorded pid) | Re-read 2026-10-18: PG 16.8 :5432 (7448) · MinIO :9000 (24984) · Keycloak :8081 (23732) · **backend :8085 (31268, Boot 4.1.1 / Tomcat 11.0.27 — the process every 20261017 AND 20261018 capture was taken on; do not restart it)** · **Vite :5173 UP** (26204 that day; pid churns; stop it before any `npm install/uninstall/ci`, G30) · :8080 foreign (leave alone, G3) |
| Gates (today, no pipes) | typecheck **0** · lint **0 errors / 3 `any` warnings** · build **0** · format:check **0** · `npm test` **0** (**9 files / 168 tests**, was 8f/168t: `P4.4d` added `expandKeys.test.ts`, not a test) · `npm audit --omit=dev` **0** + full **6 HIGH** (`braces@3.0.3`, no fixed release — **D11 accepted**, re-check at P6) |
| dist tree hash chain (from `frontend/notenode-app`, G42) | … → `4529ee71cf69283a` (`P4.2`) → `687bf56df976d86d` (`P4.fix-3`) → `749a007e04187249` (`P4.3` move alone — re-measured during the commit split and it matched the number §K had recorded for that same tree, which is what proves the split was clean) → `d4d0b63afb6c2ad6` (`P4.3a`) → `21c6e5ef686e56ba` (`P4.3b`) → `da9c90b1c7320179` (`P4.fix-4`) → `d88c9c7ee9f8c1e2` (`P4.4` move alone) → `13257985a64d07fd` (`P4.4a`) → `3ea7a87c25b8b84d` (`P4.4b`) → `9b0d5a498d9d3a91` (`P4.4c`) → **`136024f336ef00b3`** (`P4.4d`) = chain tip. Era boundary at `P4.0`: `013c105859cc16bd` before, `dcbd16ce10f1ac80` after (G41) — **never compare across it** |
| `Browse.vue` | **1 799** lines (started 2 294; 1 837 after `P4.fix-4`; the `P4.4` move took it to 1 780). Next biggest **non-test**: `features/search/useSearch.ts` **336**, `HistoryDialog.vue` **305** (must land ≤ 250 in `P4.7`), `useLayoutPanels.ts` **266**, `DesktopLayout.vue` 225, `features/tree/treeOps.ts` **210** (268 before `P4.4d` — see the budget row) with its split-off half `features/tree/expandKeys.ts` **80**, `useMenu.ts` 207, `MobileLayout.vue` 197, `treeStore.ts` 151. Biggest **test** files (D20: exempt): `useSearch.test.ts` **723**, `treeStore.test.ts` **515**, `treeOps.test.ts` 436 |
| line-count budget | **DECIDED (D20)**: the ≤ 250 budget is for **non-test source only** — `*.test.ts` are exempt. The two files over 250 that D20 named and accepted — `useSearch.ts` (324 then, **336** now) and `useLayoutPanels.ts` **266** — are accepted as they stand, no split owed before Stage 6. The gate is still real: `BrowseView ≤ 200`, every other non-test file ≤ 250, and **`HistoryDialog` still has to reach ≤ 250 in `P4.7`** (D20 does not lift that). **ANSWERED — asked 2026-10-18, answered the same day, executed as `P4.4d`: `treeOps.ts` was 268 lines** (`P4.4b` grew it 200 → 268 by adding `ancestorKeys` + `mergeKeys`, and D20 accepted only the two files it named by name, so this one was not covered). The answer was **split it**, not "record D22 accepting 268": the pair + its doc comments + its two `describe` blocks + its fixtures moved verbatim to `features/tree/expandKeys.ts` (**80**) and `expandKeys.test.ts` (**124**); `treeOps.ts` 268 → **210**, `treeOps.test.ts` 436 → **345**, `treeStore.ts` 157 → 151 (one import line). Zero behaviour change, `npm test` still **168** tests. **The line-count gate is therefore clean as far as this budget goes**: the only non-test files still over 250 are the two D20 accepted **by name** (`useSearch.ts` 336, `useLayoutPanels.ts` 266) and `HistoryDialog.vue` 305, which carries its own ≤ 250 target owned by `P4.7` |
| axios outside `src/api` | `Browse.vue` 1 import (`:221`) + **4** call sites (`:1002` POST create-note, `:1074` PATCH `/notes/{id}/rename`, `:1177` PATCH `/notes/{id}/move/{parentId}`, `:1253` POST create-note from the save path) + `HistoryDialog.vue` import `:49` + 1 call site (`:131`). **`P4.4` removed none of them** — the tree request it moved (`GET /notenodes/active`) already went through `NodeService`, and these four are note writes, which belong to the dialog / editor PRs. Each remaining site is removed by the PR that owns it (**P4.5** the note dialogs, **P4.6** the editor save, **P4.7** `HistoryDialog`). Gate proof at the end: `grep -rn "from 'axios'" src` → only `src/api/*` (today it also lists `client.test.ts`, which is allowed: the gate is matched by its own test file, and that file builds the literals from pieces — G36) |
| `any` warnings (**3**, was 28 → 22 after `P4.3`) | All three are in `Browse.vue`: **`:959` `loadRowContent = (rowData: any)`** (owned by `P4.5`/`P4.7`, the note-row handlers) and **`:1334` + `:1591` `catch (error: any)`** (owned by `P4.5` / `P4.7`). `P4.4` cleared **19**: `api/endpoints/treeService.ts` 3 and `nodeTreeService.ts` with the deleted files, `MoveNoteDialog` 3 (the collection-shaped props), `DesktopLayout` 2 + `MobileLayout` 2 (the notes-selection pass-throughs `onNoteSelected` / `onRowClick`), and 9 in `Browse.vue` (the two tree-node maps, `onNodeUnselect`, the breadcrumb pair and two `catch (error: any)`). `P4.4a` typed `SuggestionItem`'s tree branch and `useSearch`'s deps; `P4.4b` and `P4.4c` added none. Last `any` commit flips the eslint rule to `error` (D9) |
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

## C. Out of scope (do not drift)

- **No P5 work** (ownership/tenancy, soft delete, PATCH semantics, pagination, ProblemDetail, `@Version`).
- No TS 7 / `strict` work (Stage 8), **no vditor 4**, no MinIO 9, no Vitest component/E2E tests (P6.5 owns Playwright).
- **`backend/**`, `setup/**`, `scripts/**`, `setup/dumps/**` stay untouched** — that is the scope proof: `git diff --stat master p4/split-browse -- backend setup scripts` must be **empty**. Do not add a line-count gate script to `scripts/`; use the §E.2 one-liner.
- No AI assistant features (the panel stays "Not implemented yet").
- Do not restart the backend: if it does restart, the old `JSESSIONID` is dead → fresh browser login before any authenticated re-check.

---

## D. Branch, commit and capture conventions

| Rule | Detail |
|---|---|
| Branch | stay on `p4/split-browse` for the whole phase (G25); scratch runs go in a throw-away worktree, never by branch-hopping |
| Commit shape | one logical commit per extraction + a separate `test(baseline):` commit for its captures. Never mix formatting / dependency / behaviour changes |
| Prefixes | `refactor(frontend): P4.x …` · `test(frontend): …` · `chore(frontend):` (formatting) · `chore(deps):` · `test(baseline):` · `docs(handoff+plan):` |
| Commit messages | write them under the **git-ignored `logs/`** (`logs/msg_p43.txt`), `head -1` them first, commit with `git commit -F logs/…` — **never `/tmp`** (G43: a stale `/tmp/msg1.txt` once produced the wrong message with every gate green) |
| Gate block | after each code step **and after each amend** (G40): typecheck 0 · lint 0 errors / ≤ the §I `any` count · build 0 · format:check 0 · `npm test` 0 · one anonymous + one Bearer capture pair, each diff **header line only** |
| Captures | `--save` diffed against `--save` only (G34); label via `SHAPE_LABEL=`; canonical hashes only within one harness (G26) |
| Docs | a `docs(handoff+plan):` commit every 2–3 steps updates §I (and HANDOFF §0.3 R8 when the picture changes); the phase-closing docs commit updates HANDOFF §0.1 + §0.2 + §0.3 + §2 (the phase record) and `MASTER_PLAN` §8.4 + §13 |
| Merge | `git merge-tree --write-tree --messages master p4/split-browse` (expect exit 0, no conflict messages, merge tree == branch tree) → `git checkout master && git merge --no-ff p4/split-browse -F logs/msg_p4merge.txt` → then `git diff --stat master p4/split-browse` **empty**, `git status` clean, `git ls-files --eol` spot-check (`*.patch` still LF, G29) |
| **Rule that governs every remaining step** | a change to how a request or a rendered thing is built is **invisible** to typecheck / lint / build / format / the backend capture pair → **get the browser check (or a test that composes the thing) BEFORE committing**, then the capture pair, then commit, then re-measure gates + dist, then fill the §I row |

---

## E. The remaining steps (order is fixed, `MASTER_PLAN` §8.2 — do not reorder)

> What is **already done** is not listed here — it is one row per step in §I (Stages 0–4, `P4.1`, `P4.2`, `P4.fix-1/2/3`).

### E.1 `P4.3 … P4.8` the extractions + the view collapse

> The line numbers below are **stale by design** (`P4.0` re-wrapped everything, later steps removed code;
> `Browse.vue` is 1 967 lines, not 2 294). Use them as *what to look for*, never as *where it is* — re-measure
> on the current tree at each step (`P4.1` did: plan 384–700, measured 320–473).

| Step | Extract from `Browse.vue` | New home | Watch out for | `any` |
|---|---|---|---|---|
| **P4.3** ✅ **DONE** (`b5fbc12` move · `33371e1` D-6 · `bf77263` D-8) — the row is kept only as the record of what was to be extracted, §I says what shipped | search: `searchQuery`, `fetchSearchResults`, `findMatchingNodes`, `filteredSuggestions`, `onAutocompleteSearch`, `onAutocompleteSelect`, `getIcon`, `onRowClickFromSearch` (measured today: 264, 1590, 1608, 1650, 1651, 1699, 1656, 884; template `:50-54`; axios `:1593`) | `features/search/useSearch.ts` + `SearchBar.vue` (80 lines) | the FTS flow "load parent node then open note" stays **one function**; the `pi pi-`-free icon names must survive (`grep -rn "pi pi-" src` → 0, and never write that pattern in a comment, G36); `getIcon` returns `folder` / `description` / `help_outline` | 5 (`SearchBar` 3, `SuggestionItem` 2) |
| **P4.4** ✅ **DONE** (`26f4f70` move · `5a65635` pair · `69b9b37` D-7 · `20eb14a` D-10 · `42ef678` D-12 · `e1bd155` pair) — the row is kept as the record of what was to be moved; §I says what shipped | tree + notes loading: `loadNodeNodes`, `onNodeSelect`, `onNodeUnselect`, `treeData`/`nodeMap`/`selectedKeys`, `moveNote*`, `findAndSelectNode`, `updateNewNodeAppendChild`, `updateTreeNodeField` | `stores/treeStore.ts` + `stores/notesStore.ts` + `features/tree/treeOps.ts` (**pure functions → unit tests in the same PR**) | **R5 / the real risk**: `nodeSelected` ↔ `nodeMap` ↔ `selectedKeys` ↔ `notesData`; **`onNodeSelect` is called from 3 places**; QTable column typing (`QTreeNode`, `QTableColumn`) and the `align` literal widening. **This is where D-1's second tree dies** (`MoveNoteDialog`'s tree is a copy built only by `loadNodeNodes()` while node CRUD patches only `treeData`/`nodeMap`) and step 11 can finally be re-walked. **Half of D-5**: the two `@update:selectedNote="selectedNote = $event"` bindings and `selectedNote` land in `notesStore` here (`useLayoutPanels.test.ts` asserts those bindings still exist in the template) | 6 (`treeService` 3 + `Browse` node/tree ones) **+ 4** (`DesktopLayout :166/:170`, `MobileLayout :145/:149` — unowned in the old table) |
| **P4.5** | the 8 dialogs + their confirm handlers (`handleNewNode`…`handleDeleteNote`, `closeDialog*`) | `features/*/…Dialog.vue` + store actions + **`useUnsavedChangesGuard()`** shared (`hasContentChanged`) | keep the **unsaved-changes guard** identical (walk step 12); `MoveNoteDialog`'s writable computed is already `moveNoteSelectedModel` (P2). **Close D-5 here**: the guard must wrap **both** paths — the three open-a-note call sites (`onRowClick`, `onRowClickFromSearch`, the history/attachment one) **and** the notes-table checkbox selection that bypasses it today | 5 (`MoveNoteDialog` 3 + `Browse` dialog ones) |
| **P4.6** | `new Vditor(…)` / `buildEditor`, the **two duplicated toolbar arrays (~120 lines inline SVG)**, save/rename/delete handlers, the upload `success` callback that inserts Markdown, `getVDitorContent`, `vditorContent` | `features/editor/useMarkdownEditor.ts` + `editorStore.ts` + `features/editor/vditorConfig.ts` (`desktopToolbar()` / `mobileToolbar()`) | the upload `success` signature (leading-underscore params are the eslint-blessed style); the patched CSS must still be the loaded one (G32); **do not re-baseline `vditorContent` on rebuild** — that silently kills step 12's guard; keep `P4.fix-2`'s layout watcher | 3–4 |
| **P4.7** | history + attachments panels (`handleHistory`, `closeDialogHistory`, `closeDialogAttachment`, `onRowAttachmentClick`) | `features/history/` + `features/attachments/` (dialogs exist at 305 / 97 lines) | `HistoryDialog` **owns its own Vditor instance** → must consume `vditorConfig.ts`; its dark CSS duplicates `Browse`'s; **305 → ≤ 250 lines**; **it MUST carry the `P4.fix-1` deep watcher** (`deep: true` is load-bearing: QTable mutates `selected` in place and re-emits the same reference) — dropping it silently re-opens D-2 and a test asserts it is there | 2 |
| **P4.8** | `handleKeyDown` + the `addEventListener('keydown')` in `onMounted` + the `handleCut/Copy/Paste` stubs | `features/navigation/useShortcuts.ts`, mounted **once** in the view | **G37 must not regress**: clipboard keys are **Alt-only** (`if (clipboardKey && !event.altKey) return;`), `ctrlKey` stays out of the hotkey test (AltGr = ctrl+alt), `Cmd+W`/`Cmd+N` stay swallowed on purpose, no double-registration on HMR | 1–2 |
| **final** | collapse the view | `git mv src/views/Browse.vue src/views/BrowseView.vue` (route `/browse` unchanged) + delete the ~60-line `return {…}` → `<script setup>` composition only | **G39's `TS18004`**: deleting a handler that is still listed in the returned object. Small commits, `typecheck` after each. Flip `@typescript-eslint/no-explicit-any` → **`error`** + fix the "SearchBar ×2" comment nit in `eslint.config.mjs` | → **0** |

**P4.4's brief grew — three defects the `P4.3` investigation found, all owned by `P4.4` and all fixed by the same thing: one tree model — plus a fourth (`D-12`) the model itself found.**

| # | What is wrong | What it requires of `treeStore` / `notesStore` / `treeOps` |
|---|---|---|
| **D-1** | walk step 11: `MoveNoteDialog`'s tree is a second copy (`moveTree` / `moveMap`, built by `loadNodeNodes()` / `fetchNodeTrees()`) that node CRUD never patches, so it still offers deleted nodes | one model, two views — the dialog must read the same tree the sidebar reads |
| **D-7** | `toTreeNode()` / `fetchNodeTrees()` build nodes as `key/label/data/parentId/children` — **no top-level `id`** — so the search's tree branch calls `onNodeSelect(item.id)` with `undefined`, which empties `notesData` / `selectedNote`, and only then `selectNodeKey(item.id \| \| item.key)` highlights. Pinned as-is in `useSearch.test.ts` | key everything by `key` and let a feature ask for a node by key only — `onNodeSelect(undefined)` must become impossible |
| **D-11** | a note returned by `/notes/search` can have `parentNotenodeId` **`null`** (real row: `RootNote` `05def414`), and the tree holds only active nodes, so `findNodeById('')` finds nothing → the code logs `console.error('Node not found for', note)` and opens the note anyway: the tree is untouched and the note's row is not in the table, so **nothing at all is marked** | **decided D21: stay silent — no Notify, no dialog, no user-facing copy.** `P4.4`'s job is coherence, not messaging: the note still opens, the tree simply stays where it was, and `onNodeSelect` is never called with a bogus key. A `console` diagnostic may remain |
| **D-10** | a **programmatically** selected node is never *revealed*: `q-tree` has no `expanded` binding anywhere and no `default-expand-all`, and QTree renders a node's body only while expanded (`QTree.js:1487-1490`). Measured with the §F.6 probe: `selected='child-1'` with nothing expanded → the node is **not in the DOM at all**. Picking a nested note (real case: `p4walk`, whose parent node `move` sits under the collapsed root `NoteNode Documentation`) selects and loads it invisibly | own `expandedKeys` and reveal the selection (`revealNode(key)` walks `parentId` and merges the ancestors). **Bind it two-way**: when `props.expanded` is defined QTree *delegates* expansion to the parent (`localSetExpanded`, `QTree.js:1046-1085`: `shouldEmit = props.expanded !== void 0` — it emits and does not keep its own state), so a one-way `:expanded` would freeze the arrows. `v-model:expandedKeys` through both layouts. There is no scroll-into-view for a non-`virtual-scroll` tree (`scrollTo` is virtual-scroll-only, `QTree.js:1579`), so expansion is what makes it visible |
| **D-12** (found by the typed model, not by the walk) | the **Rename-node dialog has never opened prefilled**: `handleRenameNode` fed the dialog a literal empty string, and it could not have fed it anything else — a tree node carries `label` + `data.name` and has **never** carried a top-level `name`, so reading `.name` off it was `undefined` and the dialog's own prefill (`watch(modelValue)` → `props.title ?? ''`, which has always worked) fell back to empty. `QTreeNode`'s `Record<string, any>` index signature is why that compiled for its whole life — the same index signature that hid D-7 | one line: feed the dialog `nodeSelected.value.label`. `label` is the name (`toTreeNode()` copies `NoteNode.name` into it) and it stays current because `renameNodeInTree` writes `label` **and** `data.name` on the object the tree and the index share by identity |

**Status of these five after `P4.4` (code side, measured on the tree) — and their evidence status after `P4.4d`, which is where they all stand now:** **D-1** fixed by the move (`MoveNoteDialog` now takes `:tree-data` = `treeStore.roots` + `:move-target-key` + one `@selected`; `nodeTreeService.ts` and `treeService.ts` are deleted, `client.test.ts` still composes the same URI list) — **CLOSED 2026-10-18: the user walked step 11 (delete a node, then Move-note) and the dialog offered only live nodes**. **D-7** fixed by `P4.4a` (`AppTreeNode` in `SuggestionItem`, the tree branch calls `onNodeSelect(node.key)` then `treeStore.selectNodeKey(node.key)`, `findNodeById` deleted in favour of `treeOps.findNodeByKey`, the old pin flipped to `['onNodeSelect:root-1','selectNodeKey:root-1']`) — **CLOSED 2026-10-18: the user picked a tree row out of the dropdown and that node's notes loaded**. **D-10** fixed by `P4.4b` (`ancestorKeys` / `mergeKeys` — both in `features/tree/expandKeys.ts` since `P4.4d` — / `expandedKeys` / `setExpandedKeys` / `revealNode`, two-way in both layouts, proven first with the §F.6 probe, 5 cases incl. the D-9 regression control) — **CLOSED 2026-10-18: a nested pick appeared expanded AND selected, and the expand/collapse arrows still worked**. **D-11** made coherent by `P4.4a` (a `null`-parent note opens, its row is selected, no `selectNodeKey`/`onNodeSelect` call, no Notify — pinned by a test case): under **D21** there is nothing user-visible to look at, so it is **closed on code evidence**. **D-12** fixed by `P4.4c` — **CLOSED 2026-10-18: the Rename-node dialog opened prefilled with the node's name, and showed the new name after a rename** (G46's ladder was followed: a composing unit test first, then the browser check). The fifth check, **D-9 must not regress**, also passed: the sidebar selection is still highlighted.

**Per step: gate block + capture pair (header line only) + §I row + the Vitest test for whatever became pure + a `docs(handoff+plan):` touch every 2–3 steps.

### E.2 Stage 6 — P4 exit gate (`MASTER_PLAN` §8.3, measured, no pipes)

```bash
# line-count gate (D20): BrowseView <= 200; no NON-TEST source file > 250.
# *.test.ts are excluded by the find - if a test file ever shows up in this output the grep is wrong.
# TODAY (measured after P4.4d) the only non-test files over 250 are useSearch.ts 336 and useLayoutPanels.ts 266 -
# the two D20 accepted by NAME - plus HistoryDialog.vue 305, which has its own <= 250 target owned by P4.7.
# treeOps.ts is back to 210: the D22 answer (split, not accept) was executed in P4.4d, so no decision is pending
# on this gate any more.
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

docs commit first (HANDOFF §0.1 repo rows, §0.2 scoreboard P4 row, §0.3 R8 + the open defects, §2's **P4
phase record**, new gotchas in §1 if any, `MASTER_PLAN` §8.4 + §13, this file's §I closed) → `git merge-tree` dry run → `git merge --no-ff` →
re-measure **every** gate on the merged tree + a post-merge capture pair → **ask the user about
`v0.3.0-frontend-split`**; if yes, annotate it **on the merge commit** and record it in HANDOFF §0.1 +
§2 and here. Post-tag commits are then counted with `git log --oneline v0.3.0-frontend-split..master`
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
What it proved for D-9: `selected: ['root']` renders no `q-tree__node--selected` and no
`text-primary` and `aria-selected="false"`, `selected: 'root'` renders all three. What it proved for
D-10: `selected: 'child-1'` with nothing expanded does not render the node at all; adding
`expanded: ['root-1']` renders it, selected. `QTable` proved `selected` is matched by **row key**, so a
different object with the same `id` marks the row and an id that is not in the table marks nothing.
Never import bare `quasar` here (it resolves to the SSR build and demands an `ssrContext`): import
`quasar/dist/quasar.client.js`. Recorded as G45.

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

## I. Running log — the DONE side (one row per step; all gates measured without pipes)

| Step | Commit(s) | Gates (tc / lint / build / fmt / test) | Capture pair vs the previous link | `any` left | What actually shipped |
|---|---|---|---|---|---|
| Stage 0 (plan + 22-step walk + before/after pairs) | `231a776` … `cb963ef` … Stage-0 pair commit | n/a (no code) | walk sheet **`ui-walk-20261017-p4-pre.txt`** = **19 OK / 3 FAIL** (steps 11/13/20); `smoke-…-p4-beforewalk-anonymous` + `…-p4-pre-anonymous` + `auth-shapes-…-p4-pre-bearer`: 3 of 11 Bearer probes moved, **all three are walk data**; both fixtures survived | 28 | **D13 CLOSED**; the post-walk pair **IS** the P4 reference chain; the 3 FAILs are pre-existing **D-1 / D-2 / D-3**; **the 19 OK are a user batch, not per-step evidence** |
| Stage 1 branch cut | `p4/split-browse` from `f1c163d` | clean before/after, 1 worktree | — | 28 | stayed on it (G25) |
| `P4.0` prettier | `f5e6ec8` + `f84aaa3` + `bfd11be` | 0 / 0-28 / 0 / **0 first time** / — | line 1 only | 28 | 43 files +2 085 / −2 617, `Browse.vue` 2 294 → 2 116, `.prettierrc.json` added; **not bundle-neutral → G41**; measurement `baseline/format-20261017-p4.0.txt` |
| `P4.0b` dependency window | `ed767f6` | 0 / 0-28 / 0 / — / 0 (1f/4t) | 3 of 11 Bearer probes moved = **walk data** (G27) | 28 | `jwt-decode` gone; `sass` chain **could not** be dropped cleanly (peerOptional in the lock) → **D12b = option 4**; vitest 5.0.5 exact-pinned (pulls no vite of its own); `allowScripts` written; `npm ci` re-applied the vditor patch; dist **identical** `013c105859cc16bd` (the only true neutrality proof); `baseline/deps-20261017-p4.0b.txt` |
| `P4.0c` vitest harness | `2e8c017` | 0 / 0-28 / 0 / — / 0 (1f/4t) | — | 28 | `vitest.config.ts` + `src/utils/dateUtils.test.ts` — runner proven before any split code |
| `P4.fix-1` (D-2) | `ae61b07` + `69083c7` | 0 / 0-28 / 0 / 0 / 0 | **line 1 only on both** | 28 | `watch(selectedHistoryEntry, …, { deep: true })` in `HistoryDialog.vue` (`deep` is load-bearing: QTable mutates `selected` in place and re-emits the same reference) + `smoke-ui.md` step 13. **Re-walked by the user (step 13, Vite up, sub-checks) → D-2 CLOSED on user evidence** |
| `P4.fix-2` (D-3) | `29cba0e` + `9592c9d` | 0 / 0-28 / 0 / 0 / 0 | **line 1 only on both** (+ a separate 23:19 pair proving the re-walk wrote no data) | 28 | `buildEditor({ isMobile, initialValue, resetContentBaseline })` + `watch(computed(() => $q.screen.lt.md))`: destroy in the container that hid, rebuild in the one that appeared, with that layout's toolbar; **`after()` re-baselines `vditorContent` only on the first build** (otherwise step 12's guard stops firing). **Re-walked by the user (step 20) → D-3 CLOSED** |
| `P4.0d` `api/` move | `1b66a00` + `4af900f` | 0 / 0-28 / 0 / 0 / 0 | line 1 only | 28 | `git mv src/services → src/api/endpoints`; 8 changed line pairs, all import specifiers; rename similarity 100/100/96/91/77 % — **the "100 %" expectation is not attainable** (3 of 5 files import `../models` themselves); `src/mappers` stays |
| `P4.0e` shared client | `939db0e` + `5bd9daa` | 0 / 0-28 / 0 / 0 / 0 (2f/11t) | anonymous line 1 only; **Bearer: 1 probe moved (`/notenodes/active` 311 → 474 B) = DATA** from the browser check | 28 | `src/api/client.ts` per D16; the 4 requesting endpoints + the router guard now write **prefix-free** paths (axios joins base + path → a kept `/api` would become `/api/api/…`); `client.test.ts` composes the 8 URIs. **Rule learned: the browser check came BEFORE the commit** — a URL-building change is invisible to every gate |
| `P4.1` menus | `31a614b` + `d5b66af` | 0 / 0-28 / 0 / 0 / 0 (3f/15t) | **line 1 only on both** | 28 | `features/ui/useMenu.ts` (207 lines): 5 groups / 19 entries moved **verbatim** (all 19 tooltips kept); `useMenu.test.ts` pins the tuples in order + proves each command reaches its handler; `Browse.vue` 2 165 → 2 038. The **thunks are load-bearing** (the menu is built near the top of `setup()`, its handlers are declared further down). User menu pass (bar **and** drawer) before the commit — **user-reported, one pass, not itemised**. **G43 issued here** |
| `P4.2` layout panels + `uiStore` | `67f4d7a` + `8617b9f` | 0 / 0-28 / 0 / 0 / 0 (**4f/35t**) | **line 1 only on both** | 28 | `features/navigation/useLayoutPanels.ts` (266 lines) owns sidebar + drag resize, AI toggle, mobile drawer + mode cycle, mode chip, font scale, day/night **and `isMobileLayout`** ("which layout is active", the flag `P4.fix-2`'s watcher now keys on); `isDark` declared **once** in `stores/uiStore.ts` (direction: uiStore → useLayoutPanels → template → `HistoryDialog`'s **prop**); `Browse.vue` 2 038 → **1 967**; 20 tests incl. `?raw` proofs the view declares none of the moved state and every binding survives; `onUnmounted` removes the two document resize listeners (the only intentional addition); `sidebarWidth`/resize handlers are **dead code on this tree** and moved unchanged. **That pass found D-4 and D-5** |
| `P4.fix-3` (D-4) + **D19** | `7352039` + `a7202c3` | 0 / 0-28 / 0 / 0 / 0 (4f/35t) | **line 1 only on both** | 28 | The assistant placeholder no longer carries Quasar's near-white background utility; both layouts render `class="assistant-panel …"` and `App.vue`'s **non-scoped** block declares both sides of the contrast once, for both themes (CSS is invisible to every gate — the proof it landed is the two rules verbatim in `dist/assets/index-*.css`). Root cause was measured from the built CSS: `.bg-grey-2{background:#f5f5f5 !important}` vs `body.body--dark{color:#fff}`, `<p>` with no colour of its own. **Re-checked in the browser before the commit (Night + Day, desktop + mobile) → D-4 CLOSED.** **D19 = option (A)** for D-5: record, do not hot-fix |
| **`P4.3` search → `features/search/useSearch.ts`** (move + `P4.3a` D-6 + `P4.3b` D-8) | `b5fbc12` + `fe283cf` (pair) + `33371e1` + `bf77263` + `061ab03` (pair) | 0 / 0-22 / 0 / 0 / 0 (**5 files / 70 tests**) | **line 1 only on both** for the move pair, and again for the one pair covering both fixes (`p4.3ab`) | 28 → **22** | The move: `searchQuery`, `fetchSearchResults`, `findMatchingNodes`, `buildSuggestions`, `matchNotesByTitle`, `findNodeById`, `filteredSuggestions`, `onAutocompleteSearch`, `onAutocompleteSelect`, `getIcon`, `onRowClickFromSearch` → `useSearch.ts` (324) + `useSearch.test.ts` (699, **31 tests**). The FTS request moved to `NoteService.searchNotes(query)` on the shared client, `client.test.ts` composes **9** URIs and proves `/api/notes/search?query=…` is unchanged. `SuggestionItem` became a discriminated union (`item: QTreeNode \| Note`) — that plus the moved handler typing cleared 6 `any`. `Browse.vue` 1 967 → 1 828 (1 837 after `P4.fix-4`). **Split proof:** the move-only tree was rebuilt during the split and its dist hash came out `749a007e04187249`, the exact number §K had measured for the pure move. **D-6** (`SearchBar.vue` only): the `q-menu` had no model at all, now `v-model="suggestionsOpen"` — `auto-close` rejected because the menu mounts under `v-if` and `useModelToggle` runs `processModelChange(modelValue)` on mount. **D-8** (`useSearch.ts` only): `onAutocompleteSelect` is `async` and awaits the owning-node load before selecting the row, so `onNodeSelect`'s selection-clearing tail cannot wipe it — pinned by a `lateNodeLoad` fake **and a control test proving the guard is not a tautology**. Two quirks pinned as-is, not fixed: a node match stops the descent, and **D-7**. `any` 22 not 23 because `Browse`'s `onAutocompleteSelect (value: any)` moved and was typed. **G36 fired twice in one step** — a comment quoting the PrimeIcons grep, then a *test assertion* quoting the axios gate — now a G36 extension |
| **`P4.fix-4`** (D-9, user-reported: "the selection is no more visible") | `1299f98` + `cfb66f4` (pair) | 0 / 0-22 / 0 / 0 / 0 (5f/70t) | **line 1 only on both** | 22 | Root cause proven, not guessed: QTree's `v-model:selected` is **one node key** (`QTree.js:434` builds the selected set as `[props.selected]`; `:596 / :1237 / :1347` render it), and the app had passed `string[] \| null` since the PrimeVue migration `52b43c8` (`{ key: true }`, later `[]` + `push`) with the layouts wrapping the key back into `[key]` — so no node was ever marked: no highlight, `aria-selected` always false, unset unreachable. Proof = a `vue/server-renderer` render of QTree with both shapes (§F.6, G45). `Browse.selectedKey: string \| null`; both layouts take `selectedKey` and emit it unwrapped; **`no-selection-unset`** added because with a correct key a second click would emit `null` (`:1694`) → `onNodeSelect(null)` → the notes table empties, which the broken shape accidentally prevented (`:1695-1697` emits nothing); `MobileLayout`'s tree gets `selected-color="primary"` (only Desktop had it, so a selected mobile node fell back to Quasar's `#9e9e9e` label on a grey/dark panel); the dead `selection="single"` (a QTable prop, not a QTree one) removed. Plus a marker in `App.vue`'s non-scoped block for both themes — proof in the built CSS: `.q-tree__node--selected>.q-tree__node-header{box-shadow:inset 3px 0 0 var(--q-primary);background:#1976d224}` + the `body.body--dark` pair. **Closed on user browser evidence** |
| **`P4.4` (move)** — the tree and the notes list leave `Browse.vue`: one model, two views | `26f4f70` + `5a65635` (pair) | 0 / 0-**3** / 0 / 0 / 0 (**8 files / 140 tests**, was 5f/70t) | **line 1 only on both** (all 11 Bearer probes byte-identical) — the pair says out loud that a backend probe cannot see which module issues `GET /notenodes/active` or who builds the tree out of the answer; what proves the move is the 70 new tests | 22 → **3** | `models/TreeNode.ts` (`AppTreeNode` as a **type alias**, because `QTreeNode` ends in `Record<string, any>` and TS only synthesises an implicit index signature for aliases — so one array feeds `<q-tree>` with no cast and the model is unassignable to anything else), `features/tree/treeOps.ts` (`buildTree` / `findNodeByKey` / `insertNodeIntoTree` / `removeNodeFromTree` / `renameNodeInTree`, pure), `stores/treeStore.ts` (roots / index / selectedKey / moveTargetKey + loadTree / selectNodeKey / selectMoveTarget / insertNode / renameNodeLabel / removeNode), `stores/notesStore.ts` (rows / selected + applyLoadedNotes / setSelected / clearSelected / selectRow / prependRow / patchRow / removeRow / findRow — **no requests in a store**), `mappers/nodeMapper.ts` retyped (`toTreeNode` throws if `id` is null), both layouts (`AppTreeNode[]`, `onNoteSelected(selection: Note[])`, `onRowClick(event, row, index)`), `MoveNoteDialog` (`:tree-data` + `:move-target-key` + `:selected`/`@selected` — the collection-shaped `v-model:moveNoteSelectedKeys` and its 3 `any` props gone), `Browse.vue` wired with `storeToRefs` (`roots: treeData`, `selectedKey`, `selectedNode: nodeSelected`, `moveTargetKey`, `rows: notesData`, `selected: selectedNote`), `loadNodeNodes` → `NodeService.listActiveNodes` + `treeStore.loadTree`, `onNodeSelect` reduced to key-as-id. **Deleted: `api/endpoints/nodeTreeService.ts`** (its second tree build — the body of D-1) and `api/endpoints/treeService.ts`, which held 3 of the 22 `any`). `client.test.ts`'s URI list unchanged (`/api/notenodes/active` still composed; the `'/api/notenodes/active'` string that survives in `Browse.vue` is a **dialog message**, not a request, and stays). `Browse.vue` 1 837 → **1 780**. It also recorded **D-12** and deliberately did **not** fix it (D18: a fix never rides inside a refactor commit) |
| **`P4.4a` (D-7)** — a tree node has ONE handle, `key` | `69b9b37` | 0 / 0-3 / 0 / 0 / 0 (8 files / **141** tests) | covered by the pair below | 3 | `models/SuggestionItem.ts`: the tree arm is `AppTreeNode`, not `QTreeNode`. `useSearch.ts`: deps typed `Ref<AppTreeNode[]>`, the tree branch calls `onNodeSelect(node.key)` then `selectNodeKey(node.key)` — order unchanged, `node.id \|\| node.key` gone, so `onNodeSelect(undefined)` is **unrepresentable**; **`findNodeById` DELETED**, the FTS branch now asks `treeOps.findNodeByKey` (one lookup, in the module that owns trees). Test side: the D-7 pin flipped to `['onNodeSelect:root-1', 'selectNodeKey:root-1']`, fixtures became full `AppTreeNode` (real `NoteNode` in `data`) built by one `treeNode()` helper, a new **D-11** case (a note with a `null` parent opens, its row is selected, **no** `selectNodeKey` / `onNodeSelect` call, no Notify — D21 respected), and source-text pins that `useSearch` neither defines a lookup nor borrows a member off a node (built from pieces, G36). `useSearch.ts` 324 → **336**, `useSearch.test.ts` 702 → **723** |
| **`P4.4b` (D-10)** — a programmatic selection is REVEALED, expansion is two-way | `20eb14a` | 0 / 0-3 / 0 / 0 / 0 (8 files / **163** tests) | covered by the pair below | 3 | **Proven before committing with the §F.6 render probe** (scratch, deleted, G45), 5 cases on a real 3-level shape: unexpanded → the selected node is **not in the document** (`q-tree__node--selected`: 0, `q-tree__children`: 0); `expanded:['root-1']` → rendered + selected; no-selection + expanded → rendered, **not** selected (the D-9 control, still green); expanded all the way → the grandchild appears; `selected:['child-1']` (the array shape) → 0 markers, the D-9 regression control, still red. Then: `treeOps.ancestorKeys` (walks `parentId` through the index, O(depth); unknown key → `[]`, orphan with a missing parent → `[]` — it is already rendered as a root; a hand-built `parentId` cycle terminates via a seen set) + `treeOps.mergeKeys` (order kept, new keys appended, always a NEW array). `treeStore.expandedKeys` (never null — QTree builds a `Set` out of the prop, `QTree.js:253-255`), `setExpandedKeys` (the delegated half, verbatim), `revealNode` = `mergeKeys(expandedKeys, ancestorKeys(index, key))` — **ancestors only, never the node's own key** (probe case D: a reveal must not silently open a subtree the user keeps collapsed); `loadTree` keeps it, `removeNode` drops the deleted key. **Two-way because QTree delegates**: `localSetExpanded` (`QTree.js:1046-1086`) starts `const shouldEmit = props.expanded !== void 0` — passing `:expanded` REMOVES QTree's own memory, so a one-way binding freezes the arrows. Both layouts bind the pair and re-emit a copy; `Browse.vue` answers `@update:expandedKeys="expandedKeys = $event"` twice for two layouts and calls `revealNode(key)` in `onNodeSelect`. **The Move-note dialog's tree is deliberately NOT bound** — a second QTree over the same array, sharing one `expandedKeys` would make a click in one tree move the other. `treeOps.ts` 200 → **268** (see the §A budget row: **this is the file whose size is now a decision**), `treeStore.ts` 119 → 157, `Browse.vue` 1 780 → 1 794, `DesktopLayout` 203 → 225, `MobileLayout` 179 → 197 |
| **`P4.4c` (D-12)** — the Rename-node dialog is fed the label a tree node really has | `42ef678` + `e1bd155` (the pair covering `P4.4a`+`P4.4b`+`P4.4c`) | 0 / 0-3 / 0 / 0 / 0 (8 files / **168** tests) | **line 1 only on both** (`…-p4.4-bearer` / `smoke-…-p4.4-anonymous` → `…-p4.4abc-bearer` / `smoke-…-p4.4abc-anonymous`), all 11 probes byte-identical, both fixtures intact | 3 | One line: `renameNodeInput.value = nodeSelected.value.label;` — the move commit had reproduced the broken literal `''` on purpose, with a comment naming this commit (D18). `label` is the name (`toTreeNode` copies `NoteNode.name` into it) and it stays current because `renameNodeInTree` writes `label` **and** `data.name` on the object the tree and the index share by identity. `treeStore.test.ts` +5 tests: a node has `label` + `data.name` and `'name' in node` is **false**; exactly one `renameNodeInput.value = …` in the whole file and it is the label one; no `nodeSelected.value.name` anywhere; `RenameNodeDialog`'s own prefill unchanged (the fix is only the value fed to it); guard → prefill → open, sliced from the handler; a rename changes what will be prefilled next time. **The §F.6 probe was attempted first and could not compose this claim — recorded as G46.** `Browse.vue` 1 794 → 1 799, `treeStore.test.ts` 449 → 515 |
| **`P4.4d` (decision **D22**) — the D-10 expansion pair leaves `treeOps.ts`** | `9493f83` + `f6897e4` (the pair) | 0 / 0-3 / 0 / 0 / 0 (**9 files / 168 tests**: one more file, the **same 168 tests**) | anonymous **line 1 only**; **Bearer: 3 probes moved and all three are WALK DATA** (G27) — `/notenodes/active` 474 → 641 B (a node appeared), `/notes/sorted` 879 B unchanged but its canonical hash moved (the note `test` `8e72362d…` now carries parent `23b05c7f…` = the node renamed `test2Ren`: a **move**, same byte length because a UUID replaced a UUID), `/notes/parent/{c0b38e2c…}` 410 → 217 B (that node's list went two rows → one). Every status code identical, every other probe byte-identical, and a read-only re-probe re proved both fixtures: `c0b38e2c…` still active, `dba2c8c7…` "Quick Tutorial" still under it, `/notesHistory/{dba2c8c7…}` 200 / 963 B / 9 keys, `p4walk` still under `move`. Attribution is **data**, not code: `shapes.sh` probes :8085 with no browser and no Vite in the path (G44) and `P4.4d` touched `src/features/tree/**` + one import line in `treeStore.ts` | 3 | The §B question answered **the other way**: no exception granted, **split**. `ancestorKeys` + `mergeKeys` and their doc comments moved **verbatim** to `features/tree/expandKeys.ts` (**80**), their two `describe` blocks and the forest their fixtures build to `expandKeys.test.ts` (**124**); `treeOps.ts` 268 → **210** (back inside the D20 budget), `treeOps.test.ts` 436 → **345**, `treeStore.ts` 157 → 151. `treeOps.ts` keeps a header note naming the new home, and `treeStore.revealNode` (the only caller) composes the same two functions. No assertion renamed, softened or dropped; `treeStore.test.ts` untouched — it already pinned the store half of D-10. **A/B measured for the dist delta:** the tree at HEAD (`c8fcba1`) was stashed and rebuilt and came out `9b0d5a498d9d3a91` exactly — the number `P4.4c` recorded — so the build is deterministic and `136024f336ef00b3` is this split, not drift; the dist list is the same 7 assets, the CSS name unchanged, only the app JS chunk hash moved (`index-Dm_p4iH4.js` → `index-C2yykQD3.js`), which is what extracting a module does to a content-derived chunk name (G41/G42) |
| **`P4.4`'s five browser checks — the user, 2026-10-18, Vite up on 5173, tree at `c8fcba1`** | no code commit (evidence only) | gates unchanged | **the `P4.4d` pair above is the pair taken after these checks** — which is exactly why three Bearer probes moved, and why they are named as DATA rather than diffed away | 3 | **D-1 CLOSED** (step 11: after a delete the Move-note dialog offers only live nodes) · **D-7 CLOSED** (a tree row picked from the search dropdown loads that node's notes) · **D-10 CLOSED** (a nested pick appears **expanded and selected**, and the expand/collapse arrows still work — the half a one-way `:expanded` would have frozen) · **D-12 CLOSED** (the Rename-node dialog opens prefilled, and with the **new** name after a rename) · **D-9 did not regress** (the sidebar selection is still highlighted after `P4.4b`'s second binding to the same QTree). Evidence rung, stated out loud: **a user browser report, one pass per check, no captured artifact** — the same rung D-2 / D-3 / D-4 closed on, and below the rung Stage 6's per-step walk has to reach. The data the checks wrote is named by read-only probes: a node renamed to `test2Ren` (no `test2` left), note `test` `8e72362d…` re-parented onto it, the Documentation node down to `Quick Tutorial` alone |
| **`P4.5` … `P4.8`, final collapse, Stage 6, Stage 7** | — | — | — | 3 → **0** | see §E.1 → §E.4. `P4.5` also closes **D-5** (its guard half — now the ONLY open defect) and the `Browse.vue:959` `loadRowContent (rowData: any)`; `P4.7` owns the two `catch (error: any)` and `HistoryDialog` → ≤ 250 |

### Still open / still owed

- **D-5** (walk step 12) — **the only defect still open.** Half landed in `P4.4`: `notesStore.selected` and both `@update:selectedNote="selectedNote = $event"` bindings are on the store now (`Browse.vue:75` / `:95`), and the pin that those two bindings still exist moved to its right owner, `notesStore.test.ts` (it used to sit in `useLayoutPanels.test.ts`). The **guard half is `P4.5`**: `useUnsavedChangesGuard()` has to wrap the three open-a-note call sites **and** the checkbox path that bypasses it today. Workaround unchanged: **click the row, not the checkbox** (`smoke-ui.md` step 12). Open by decision **D19 = (A)** — and `P4.5` may not call it CLOSED without step 12 walked on **both** paths.
- **D-1** (walk step 11 — the last FAIL on the Stage-0 sheet) — **CLOSED 2026-10-18 on the user's walk**: delete a node, open Move-note, only live nodes offered. Code side (`26f4f70`): `MoveNoteDialog` renders `treeStore.roots` (`:tree-data` + `:move-target-key` + one `@selected`), the second tree (`moveTree` / `moveMap` in `nodeTreeService.ts`) is deleted, and `treeStore.removeNode` clears `moveTargetKey` when the node being deleted *is* the target.
- **D-7** — **CLOSED 2026-10-18: a tree row picked from the search dropdown loaded that node's notes.** Code side (`P4.4a`): `onNodeSelect(undefined)` is unrepresentable (`SuggestionItem` carries `AppTreeNode`; the tree branch calls `onNodeSelect(node.key)` then `selectNodeKey(node.key)`), the old pin is flipped, and `useSearch` borrows `treeOps.findNodeByKey` instead of owning a second traversal.
- **D-10** — **CLOSED 2026-10-18: a nested pick appeared expanded AND selected and the expand/collapse arrows still worked.** Code side (`P4.4b`): `expandedKeys` + `revealNode` (ancestors only) + two-way `:expanded` / `@update:expandedKeys` through both layouts; `ancestorKeys` / `mergeKeys` live in `features/tree/expandKeys.ts` since `P4.4d`. The §F.6 probe proved what QTree renders for each props shape; the arrows are the half a one-way `:expanded` would have broken.
- **D-12** (found by `P4.4`'s typed model, not by the walk) — **CLOSED 2026-10-18: the Rename-node dialog opens prefilled, and with the new name after a rename.** Fed `nodeSelected.value.label` (`P4.4c`). **G46**'s ladder was followed and it is worth saying out loud why: the render probe cannot compose a "it now opens prefilled" claim, so a unit test that composes the real model + the real expression came first, and the browser check is what closed it.
- **D-9 did not regress** — `P4.4b` added a second binding to the very QTree `P4.fix-4` had just fixed; the user re-checked the sidebar highlight on 2026-10-18 and it is still there, on top of the probe control (an array `selected` renders 0 markers) and the shape pins.
- **D-2, D-3, D-4, D-6, D-8, D-9** closed earlier on user browser evidence, each by its own fix commit. **D-11 closed on code evidence** — `P4.4a` pins the path (a null-parent note opens, its row is selected, no `selectNodeKey`, no `onNodeSelect`, no Notify, no dialog, no copy) and **D21** decided it stays silent, so there is nothing user-visible left to look at. That is the honest ceiling for that one.
- Owed by the **user** now: **(1)** the **tag** `v0.3.0-frontend-split` at Stage 7 (ask first, annotated, on the merge commit); **(2)** the Stage 6 acceptance walk itself — per step, with evidence, Vite up, expecting the four named intentional changes (steps 11 / 13 / 20 / 19–20 assistant panel) and testing step 12 on **both** paths. Then, outside P4: **R1** OWASP gate 1 (needs `NVD_API_KEY`), backend **D3 / D6**, `SECRETS.md` §2 rotation. **Nothing else is owed**: the `treeOps.ts` 268-line question is answered (**D22** — split, executed as `P4.4d`) and the five `P4.4` browser checks are done.
- Not evidence yet: the Stage-0 "19 OK" batch, the `P4.1` / `P4.2` user passes, and the five `P4.4` checks above (each a one-pass user report with no captured artifact) → **Stage 6 must be per-step with evidence**.

---

## J. Resume prompt (the one to paste)

```text
Read docs/P4-PLAN.md - it is the live work sheet for P4: §A current state, §B the settled decisions
(do not re-ask them), §C scope, §E the remaining steps in fixed order, §F the exact gate/capture recipes,
§R the rulebook, §I the running log (DONE rows are one line each). The full history of what was done is
preserved in git: git show a7202c3:docs/P4-PLAN.md.

State: branch p4/split-browse, tree clean, no remote, one worktree. Count post-v0.2.1 commits with
`git log --oneline v0.2.1..HEAD` (G40) - never a number copied from a doc. Stack: re-read
`scripts/stack.sh status` every session (never quote a pid from a doc); backend 31268 must stay up (the whole
capture chain, 20261017 + 20261018, was taken on it), Vite is UP on 5173 but stop it before any npm
install/uninstall/ci (G30). Gates today: typecheck 0 - lint 0/3 any (all three are Browse.vue :959
loadRowContent and :1334 + :1591 catch (error: any), owned by P4.5 and P4.7) - build 0 - format:check 0 -
npm test 0 (9 files / 168 tests) - dist tree hash 136024f336ef00b3 (from frontend/notenode-app, G42).
Browse.vue is 1 799 lines; axios is still outside src/api in Browse.vue (4 call sites, all note writes: create
x2, rename, move) and HistoryDialog.vue x1, each removed by its owning PR (P4.5 / P4.6 / P4.7). Line-count
gate is clean: the only non-test files over 250 are useSearch.ts 336 and useLayoutPanels.ts 266 (the two D20
accepted BY NAME) and HistoryDialog.vue 305, which has its own <= 250 target owned by P4.7.

NEXT STEP: P4.5 (the dialogs + their confirm handlers + useUnsavedChangesGuard, which closes D-5 - now the
ONLY open defect) -> P4.6 (editor + vditorConfig) -> P4.7 (history + attachments, HistoryDialog 305 -> <= 250)
-> P4.8 (shortcuts, G37) -> the final view collapse (BrowseView <= 200) -> Stage 6 exit gate -> Stage 7 merge
(+ ask about the tag) -> Stage 8 on its own branch. The order is fixed.
P4.4 is DONE (26f4f70 move + 5a65635 pair, 69b9b37 D-7, 20eb14a D-10, 42ef678 D-12, e1bd155 pair) and so is
P4.4d (9493f83 + its pair f6897e4): one tree model (models/TreeNode.ts AppTreeNode + features/tree/treeOps.ts
+ features/tree/expandKeys.ts + stores/treeStore.ts + stores/notesStore.ts), nodeTreeService.ts and
treeService.ts deleted, 168 tests. Read the P4.4 brief under §E.1 and its "Status of these five" paragraph.

NOTHING IS OWED BY THE USER RIGHT EXCEPT THE TAG AT STAGE 7 (ask first, annotated, on the merge commit) and the
Stage 6 acceptance walk (per step, with evidence, Vite up, four named intentional changes: steps 11, 13, 20,
19/20 assistant panel; step 12 tested on BOTH paths). The treeOps.ts 268-line question was answered (D22: no
exception, split - done as P4.4d: ancestorKeys + mergeKeys moved verbatim to features/tree/expandKeys.ts 80
lines + expandKeys.test.ts 124, treeOps.ts 268 -> 210, treeOps.test.ts 436 -> 345, treeStore.ts 157 -> 151,
npm test still 168). The five P4.4 browser checks ran on 2026-10-18 and CLOSED D-1, D-7, D-10 and D-12, and
D-9 did not regress (the sidebar highlight is still there).

Defects: D-5 half landed (notesStore.selected + both @update:selectedNote bindings, pinned by
notesStore.test.ts), the guard half is P4.5, open by decision D19, workaround click the row not the checkbox -
and P4.5 may not call it closed without step 12 walked on both paths. D-11 closed on code evidence only: D21
decided it stays silent, so there is nothing user-visible to verify. D-1, D-2, D-3, D-4, D-6, D-7, D-8, D-9,
D-10, D-12 CLOSED on user browser evidence; the P4.4 five were one-pass user reports with no captured
artifact, which is why Stage 6 still has to run per step.
The P4.5 guard design has code evidence already: Quasar's table-row-selection.js builds the rendered selection
as computed(() -> new Set(props.selected.map(getRowKey))) and QTable keeps no selection state of its own, so on
Cancel the previous array can be written back into notesStore.selected and the checkbox really un-ticks; and
QTable.js emits rowClick only - it never toggles selection on a row click - which is why the row path (guarded)
and the checkbox path (@update:selected, unguarded today) are genuinely separate.

The rule that governs every remaining step: a change to how a request or a rendered thing is built is
invisible to typecheck / lint / build / format / the backend capture pair, so get the browser check (or a test
that composes the thing) BEFORE committing, then the capture pair (diff = header line only, or name a moved
probe as DATA, G27), then commit, then re-measure gates + dist hash, then fill the §I row. Note G46: the §F.6
render probe reads props -> rendered DOM only; it cannot show a component reacting to its own prop change.
```
