# P4 — split `Browse.vue`: the working plan (condensed 2026-10-18)

> **Live work sheet for P4.** Condensed 2026-10-18: everything DONE is one row in §I, everything still to do
> is written in full in §E. Nothing was deleted — the 900-line pre-condensation record (every measurement,
> every capture diff, every cut-point block, both old resume prompts) is preserved verbatim in git:
> `git show a7202c3:docs/P4-PLAN.md`. Raw evidence always lives in `docs/baseline/`.
> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) + §1 (all gotchas G1–G45), [baseline/smoke-ui.md](baseline/smoke-ui.md)
> (the 22-step walk), [baseline/diff-20261017-p2-verification.txt](baseline/diff-20261017-p2-verification.txt)
> (7 P2-era checkpoints) + `diff-20261017-p3-verification.txt` §5 (7 P3 click-throughs).

**Resume point: `P4.4` (the tree + notes wiring). `P4.3` (+ its two fixes) and `P4.fix-4` are committed; the tree is clean.**
Done: Stage 0, 1, 2, 3, 3b, 4 (`P4.0` `P4.0b` `P4.0c` `P4.0d` `P4.0e`), `P4.1`, `P4.2`,
`P4.fix-1` `P4.fix-2` `P4.fix-3`, **`P4.3` + `P4.3a` (D-6) + `P4.3b` (D-8)**, **`P4.fix-4` (D-9)**.
Remaining: **P4.4 → P4.8 → the view collapse → Stage 6 exit gate → Stage 7 merge (+ ask about the tag) →
Stage 8 (TS 7, own branch, after the merge).** §I says what shipped; "Still open" lists **D-1 / D-5 / D-7 /
D-10 / D-11**, and **all five are `P4.4`'s** — D-11's copy question was answered **D21: stay silent**.

---

## A. Now (measured 2026-10-18, gates re-run without pipes)

| Item | Value |
|---|---|
| Branch | **`p4/split-browse`** (cut from the `master` tip `f1c163d`, stayed on ever since — G25), tree **clean**, one worktree, **no remote**, nothing ever pushed |
| Phase boundary | annotated tag **`v0.2.1` → `1d8cecb`** (P3 `--no-ff` merge). Post-tag commits: **count with `git log --oneline v0.2.1..HEAD` (G40), never quote a number from a doc** |
| Other tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4`; **no tag** for the P1.1 graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| Stack (`scripts/stack.sh status` — re-read it, never trust a recorded pid) | PG 16.8 :5432 (7448) · MinIO :9000 (24984) · Keycloak :8081 (23732) · **backend :8085 (31268, Boot 4.1.1 / Tomcat 11.0.27 — the process every 20261017 capture was taken on; do not restart it)** · **Vite :5173 UP** (pid churns; stop it before any `npm install/uninstall/ci`, G30) · :8080 foreign (leave alone, G3) |
| Gates (today, no pipes) | typecheck **0** · lint **0 errors / 22 `any` warnings** · build **0** · format:check **0** · `npm test` **0** (**5 files / 70 tests**) · `npm audit --omit=dev` **0** + full **6 HIGH** (`braces@3.0.3`, no fixed release — **D11 accepted**, re-check at P6) |
| dist tree hash chain (from `frontend/notenode-app`, G42) | … → `4529ee71cf69283a` (`P4.2`) → `687bf56df976d86d` (`P4.fix-3`) → `749a007e04187249` (`P4.3` move alone — re-measured during the commit split and it matched the number §K had recorded for that same tree, which is what proves the split was clean) → `d4d0b63afb6c2ad6` (`P4.3a`) → `21c6e5ef686e56ba` (`P4.3b`) → **`da9c90b1c7320179`** (`P4.fix-4`) = chain tip. Era boundary at `P4.0`: `013c105859cc16bd` before, `dcbd16ce10f1ac80` after (G41) — **never compare across it** |
| `Browse.vue` | **1 837** lines (started 2 294; it was 1 967 at `P4.fix-3`). Next biggest **non-test**: `features/search/useSearch.ts` **324**, `HistoryDialog.vue` **305** (must land ≤ 250 in `P4.7`), `useLayoutPanels.ts` **266**, `useMenu.ts` 207. Biggest test file: `features/search/useSearch.test.ts` **699** |
| line-count budget | **DECIDED (D20)**: the ≤ 250 budget is for **non-test source only** — `*.test.ts` are exempt (`useSearch.test.ts` 699 and `useLayoutPanels.test.ts` 248 are not gate failures). The two non-test files already over 250 — `useSearch.ts` **324**, `useLayoutPanels.ts` **266** — are **accepted as they stand**, no split is owed before Stage 6. The gate is still real: `BrowseView ≤ 200`, every other non-test file ≤ 250, and **`HistoryDialog` still has to reach ≤ 250 in `P4.7`** (that number was decided earlier and D20 does not lift it). §E.2's one-liner now carries the exclusion so the gate cannot be "passed" by eyeballing a test file |
| axios outside `src/api` | `Browse.vue` 1 import (`:207`) + **4** call sites (`:968 :1040 :1139 :1215`) + `HistoryDialog.vue` 1 (`:131`) — `P4.3` removed the search one. Each remaining site is removed by the PR that owns it (P4.4 / P4.5 / P4.6 / P4.7). Gate proof at the end: `grep -rn "from 'axios'" src` → only `src/api/*` (that gate is already matched by its own test file, which is why `client.test.ts` builds the literal from pieces — G36) |
| `any` warnings (**22**, was 28) | `Browse.vue` **12** (`:269 :285 :810 :862 :925 :1299 :1330 :1340 :1425 :1494 :1546 :1625`) · `api/endpoints/treeService.ts` **3** · `MoveNoteDialog` **3** (`:52 :69 :72`) · `DesktopLayout` **2** (`:175 :179`) · `MobileLayout` **2** (`:154 :158`). `P4.3` cleared **6**: `SearchBar` 3 + `SuggestionItem` 2 + `Browse`'s `onAutocompleteSelect (value: any)`, which moved into the feature file and was typed there — that is why the count is 22, not the 23 §E.1 predicted. The `DesktopLayout` / `MobileLayout` four are the **notes-selection pass-throughs** (`onNoteSelected` / `onRowClick`) — **cleared by `P4.4`**, the PR that owns notes selection. `Browse.vue`'s 12 are split across P4.4/4.5/4.6/4.7/4.8 + the final collapse |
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
| still open | **only the tag question**, and it comes back at the merge. (The two questions §A used to carry are now **answered**: **D20** the line-count budget, **D21** D-11 stays silent.) Also owed: **R1** OWASP gate 1 (needs the user's `NVD_API_KEY` — never start a keyless NVD download), backend **D3 / D6** | |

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
| **P4.4** | tree + notes loading: `loadNodeNodes`, `onNodeSelect`, `onNodeUnselect`, `treeData`/`nodeMap`/`selectedKeys`, `moveNote*`, `findAndSelectNode`, `updateNewNodeAppendChild`, `updateTreeNodeField` | `stores/treeStore.ts` + `stores/notesStore.ts` + `features/tree/treeOps.ts` (**pure functions → unit tests in the same PR**) | **R5 / the real risk**: `nodeSelected` ↔ `nodeMap` ↔ `selectedKeys` ↔ `notesData`; **`onNodeSelect` is called from 3 places**; QTable column typing (`QTreeNode`, `QTableColumn`) and the `align` literal widening. **This is where D-1's second tree dies** (`MoveNoteDialog`'s tree is a copy built only by `loadNodeNodes()` while node CRUD patches only `treeData`/`nodeMap`) and step 11 can finally be re-walked. **Half of D-5**: the two `@update:selectedNote="selectedNote = $event"` bindings and `selectedNote` land in `notesStore` here (`useLayoutPanels.test.ts` asserts those bindings still exist in the template) | 6 (`treeService` 3 + `Browse` node/tree ones) **+ 4** (`DesktopLayout :166/:170`, `MobileLayout :145/:149` — unowned in the old table) |
| **P4.5** | the 8 dialogs + their confirm handlers (`handleNewNode`…`handleDeleteNote`, `closeDialog*`) | `features/*/…Dialog.vue` + store actions + **`useUnsavedChangesGuard()`** shared (`hasContentChanged`) | keep the **unsaved-changes guard** identical (walk step 12); `MoveNoteDialog`'s writable computed is already `moveNoteSelectedModel` (P2). **Close D-5 here**: the guard must wrap **both** paths — the three open-a-note call sites (`onRowClick`, `onRowClickFromSearch`, the history/attachment one) **and** the notes-table checkbox selection that bypasses it today | 5 (`MoveNoteDialog` 3 + `Browse` dialog ones) |
| **P4.6** | `new Vditor(…)` / `buildEditor`, the **two duplicated toolbar arrays (~120 lines inline SVG)**, save/rename/delete handlers, the upload `success` callback that inserts Markdown, `getVDitorContent`, `vditorContent` | `features/editor/useMarkdownEditor.ts` + `editorStore.ts` + `features/editor/vditorConfig.ts` (`desktopToolbar()` / `mobileToolbar()`) | the upload `success` signature (leading-underscore params are the eslint-blessed style); the patched CSS must still be the loaded one (G32); **do not re-baseline `vditorContent` on rebuild** — that silently kills step 12's guard; keep `P4.fix-2`'s layout watcher | 3–4 |
| **P4.7** | history + attachments panels (`handleHistory`, `closeDialogHistory`, `closeDialogAttachment`, `onRowAttachmentClick`) | `features/history/` + `features/attachments/` (dialogs exist at 305 / 97 lines) | `HistoryDialog` **owns its own Vditor instance** → must consume `vditorConfig.ts`; its dark CSS duplicates `Browse`'s; **305 → ≤ 250 lines**; **it MUST carry the `P4.fix-1` deep watcher** (`deep: true` is load-bearing: QTable mutates `selected` in place and re-emits the same reference) — dropping it silently re-opens D-2 and a test asserts it is there | 2 |
| **P4.8** | `handleKeyDown` + the `addEventListener('keydown')` in `onMounted` + the `handleCut/Copy/Paste` stubs | `features/navigation/useShortcuts.ts`, mounted **once** in the view | **G37 must not regress**: clipboard keys are **Alt-only** (`if (clipboardKey && !event.altKey) return;`), `ctrlKey` stays out of the hotkey test (AltGr = ctrl+alt), `Cmd+W`/`Cmd+N` stay swallowed on purpose, no double-registration on HMR | 1–2 |
| **final** | collapse the view | `git mv src/views/Browse.vue src/views/BrowseView.vue` (route `/browse` unchanged) + delete the ~60-line `return {…}` → `<script setup>` composition only | **G39's `TS18004`**: deleting a handler that is still listed in the returned object. Small commits, `typecheck` after each. Flip `@typescript-eslint/no-explicit-any` → **`error`** + fix the "SearchBar ×2" comment nit in `eslint.config.mjs` | → **0** |

**P4.4's brief grew — three defects the `P4.3` investigation found, all owned by `P4.4` and all fixed by the same thing: one tree model.**

| # | What is wrong | What it requires of `treeStore` / `notesStore` / `treeOps` |
|---|---|---|
| **D-1** | walk step 11: `MoveNoteDialog`'s tree is a second copy (`moveTree` / `moveMap`, built by `loadNodeNodes()` / `fetchNodeTrees()`) that node CRUD never patches, so it still offers deleted nodes | one model, two views — the dialog must read the same tree the sidebar reads |
| **D-7** | `toTreeNode()` / `fetchNodeTrees()` build nodes as `key/label/data/parentId/children` — **no top-level `id`** — so the search's tree branch calls `onNodeSelect(item.id)` with `undefined`, which empties `notesData` / `selectedNote`, and only then `selectNodeKey(item.id \| \| item.key)` highlights. Pinned as-is in `useSearch.test.ts` | key everything by `key` and let a feature ask for a node by key only — `onNodeSelect(undefined)` must become impossible |
| **D-11** | a note returned by `/notes/search` can have `parentNotenodeId` **`null`** (real row: `RootNote` `05def414`), and the tree holds only active nodes, so `findNodeById('')` finds nothing → the code logs `console.error('Node not found for', note)` and opens the note anyway: the tree is untouched and the note's row is not in the table, so **nothing at all is marked** | **decided D21: stay silent — no Notify, no dialog, no user-facing copy.** `P4.4`'s job is coherence, not messaging: the note still opens, the tree simply stays where it was, and `onNodeSelect` is never called with a bogus key. A `console` diagnostic may remain |
| **D-10** | a **programmatically** selected node is never *revealed*: `q-tree` has no `expanded` binding anywhere and no `default-expand-all`, and QTree renders a node's body only while expanded (`QTree.js:1487-1490`). Measured with the §F.6 probe: `selected='child-1'` with nothing expanded → the node is **not in the DOM at all**. Picking a nested note (real case: `p4walk`, whose parent node `move` sits under the collapsed root `NoteNode Documentation`) selects and loads it invisibly | own `expandedKeys` and reveal the selection (`revealNode(key)` walks `parentId` and merges the ancestors). **Bind it two-way**: when `props.expanded` is defined QTree *delegates* expansion to the parent (`localSetExpanded`, `QTree.js:1046-1085`: `shouldEmit = props.expanded !== void 0` — it emits and does not keep its own state), so a one-way `:expanded` would freeze the arrows. `v-model:expandedKeys` through both layouts. There is no scroll-into-view for a non-`virtual-scroll` tree (`scrollTo` is virtual-scroll-only, `QTree.js:1579`), so expansion is what makes it visible |

**Per step: gate block + capture pair (header line only) + §I row + the Vitest test for whatever became pure + a `docs(handoff+plan):` touch every 2–3 steps.

### E.2 Stage 6 — P4 exit gate (`MASTER_PLAN` §8.3, measured, no pipes)

```bash
# line-count gate (D20): BrowseView <= 200; no NON-TEST source file > 250.
# *.test.ts are excluded by the find - if a test file ever shows up in this output the grep is wrong.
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
| **`P4.4` … `P4.8`, final collapse, Stage 6, Stage 7** | — | — | — | 22 → **0** | see §E.1 → §E.4, and the `P4.4` brief under §E.1 (D-1 / D-7 / D-10) |

### Still open / still owed

- **D-1** (walk step 11, **the last FAIL on the sheet**): the Move-note dialog tree is a second copy node CRUD never patches (it still offers deleted nodes). Fixed for real by **`P4.4`**'s `treeStore` + `treeOps` (risk R5). Workaround: `Node → Refresh` (`smoke-ui.md` step 11).
- **D-5** (walk step 12): the notes-table **checkbox** path (`@update:selectedNote`, `Browse.vue:73` / `:91`) reaches neither the unsaved-changes guard (`onRowClick` `:905`, `onRowClickFromSearch` `:885`, the history/attachment one `:1095`) nor the content loader — no dialog, no note opened, only the highlight moves (nothing is lost). **Open by decision D19 = (A)**: `P4.4` + `P4.5`. Workaround: **click the row, not the checkbox**.
- **D-7** (found during the `P4.3` investigation, pinned as-is in `useSearch.test.ts`): `toTreeNode()` / `fetchNodeTrees()` give a tree node **no top-level `id`**, so picking a tree row from the dropdown calls `onNodeSelect(undefined)` — which empties `notesData` and `selectedNote` — and only then highlights the real key. **`P4.4`'s** (key everything by `key`).
- **D-10** (found by the same investigation, measured with the §F.6 probe): a **programmatically** selected node is never revealed, because `q-tree` has no `expanded` binding at all and QTree renders a node's body only while expanded — `selected='child-1'` with nothing expanded leaves the node **out of the DOM**. Live case: the FTS note `p4walk` whose parent node `move` sits under the collapsed root `NoteNode Documentation`. **`P4.4`'s**: own `expandedKeys` (two-way, `v-model`) + `revealNode(key)`.
- **D-11** (measured against the live data, **decided D21 = stay silent**, owned by **`P4.4`**): `/notes/search` returns notes whose `parentNotenodeId` is **null** (real row: `RootNote` `05def414`), and the tree contains only active nodes, so `findNodeById('')` finds nothing → the code logs `console.error('Node not found for', note)` and opens the note anyway: the tree is untouched and the note's row is not in the table, so **nothing at all is marked**. **No Notify, no dialog, no copy** — `P4.4` makes the path coherent (note opens, tree untouched, `onNodeSelect` never called with a bogus key) and adds no user-facing message.
- D-2, D-3, D-4, **D-6**, **D-8**, **D-9** **CLOSED on user browser evidence** (each by its own fix commit).
- Owed by the **user**: only the **tag** decision at Stage 7 and **R1** OWASP gate 1 (needs `NVD_API_KEY`). The §A line-count question is closed as **D20**, D-11's copy question as **D21**.
- Not evidence yet: the Stage-0 "19 OK" batch and the `P4.1` / `P4.2` user passes → **Stage 6 must be per-step with evidence**.

---

## J. Resume prompt (the one to paste)

```text
Read docs/P4-PLAN.md - it is the live work sheet for P4: §A current state, §B the settled decisions
(do not re-ask them), §C scope, §D conventions, §E the remaining steps in fixed order, §F the exact
gate/capture recipes, §R the rulebook, §I the running log (DONE rows are one line each). The full
900-line history of what was done is preserved in git: git show a7202c3:docs/P4-PLAN.md.

State: branch p4/split-browse, tree clean, no remote, one worktree. Count post-v0.2.1 commits with
`git log --oneline v0.2.1..HEAD` (G40) - never a number copied from a doc. Stack: re-read
`scripts/stack.sh status` every session (never quote a pid from a doc); backend 31268 must stay up
(the whole capture chain was taken on it), Vite is UP on 5173 but stop it before any
npm install/uninstall/ci (G30). Gates today: typecheck 0 - lint 0/22 any - build 0 - format:check 0 -
npm test 0 (5 files / 70 tests) - dist tree hash da9c90b1c7320179 (from frontend/notenode-app, G42).
Browse.vue is 1 837 lines; axios is still outside src/api in Browse.vue (4 call sites) and
HistoryDialog.vue x1, each removed by its owning PR.

NEXT STEP: P4.4 (tree + notes wiring) -> P4.5 -> P4.6 -> P4.7 -> P4.8 -> the final view collapse ->
Stage 6 exit gate -> Stage 7 merge (+ ask about the tag) -> Stage 8 on its own branch. The order is
fixed. P4.4 also owns four defects the P4.3 investigation found (read the P4.4 brief under E.1 - all four
are fixed by the same thing, one tree model):
D-1 (the Move-note dialog's second tree), D-7 (a tree node has no top-level id, so a tree pick calls
onNodeSelect(undefined)), D-10 (a programmatic selection is never revealed because q-tree has no expanded
binding - it must be v-model:expandedKeys, one-way would freeze the arrows) and D-11 (a note with a null
parent node marks nothing: DECIDED D21, stay silent - no Notify, just make the path coherent). P4.4 also
owns half of D-5 (selectedNote + the two @update:selectedNote bindings land in notesStore) and the four
Desktop/MobileLayout any pass-throughs. Line-count gate is DECIDED D20: BrowseView <= 200, no non-test
source file > 250, *.test.ts exempt, useSearch.ts 324 and useLayoutPanels.ts 266 accepted as they stand.
The rule that governs every one of them: a change to how a request or a rendered thing is built is
invisible to typecheck / lint / build / format / the backend capture pair, so get the browser check (or
a test that composes the thing) BEFORE committing, then the capture pair (diff = header line only, or
name a moved probe as DATA, G27), then commit, then re-measure gates + dist hash, then fill the §I row.

Defects: D-1 open (step 11, two trees, fixed by P4.4, workaround Node -> Refresh); D-5 open (step 12,
the notes-table checkbox bypasses the Unsaved-Changes dialog; by decision D19 it is fixed by P4.4 +
P4.5, workaround click the row not the checkbox); D-7, D-10 open and owned by P4.4; D-11 (an FTS note
with a null parent node updates nothing) is decided D21 - stay silent, no Notify; D-2, D-3, D-4, D-6, D-8,
D-9 CLOSED on user browser evidence.
The Stage 6 walk must be per-step with evidence with Vite up, must expect the four named intentional
changes (steps 11, 13, 20, 19/20 assistant panel) and must test step 12 on BOTH paths.

Ask the user before tagging v0.3.0-frontend-split. Do not start P5. Do not merge
baseline/v0.1.1-boot3.5.16 or wip/auth-session (D4). Never touch setup/dumps. Never start a keyless
NVD download (needs NVD_API_KEY). Keep backend/setup/scripts untouched so the scope diff stays empty.
```
