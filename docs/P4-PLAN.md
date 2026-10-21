# P4 — split `Browse.vue`: the working plan (condensed 2026-10-21, third pass)

> **Live work sheet for P4 -- everything in here is still to do or still binding.** Nothing DONE is recorded here any
> more: the done side lives **only** in [`P4-LOG.md`](P4-LOG.md) -- §1 one row per step (commits · the five gates · the
> capture pair and whether a probe moved as **DATA** · the `any` count left · what shipped), §0 the phase paragraph,
> §2 what the plan asked for vs what shipped, §3 the `P4.4` tree-defect brief, §4 the closed defects + the rulings,
> §5 the dist chain, §6 the render-probe results, §7 the measurement history that used to sit in §A.
>
> **What this pass deleted:** the eleven superseded RESUME-HERE / WORKING STATE blocks, the superseded §J resume
> prompt, and the done-side narration that duplicated `P4-LOG.md` §1 / §4 / §5 (line-count history, dist chains,
> per-step browser reports, the done rows of §E.1, the §I outcome table). 1 671 lines / 214 KB -> **479 lines / 57 KB**.
> Nothing binding was deleted: every decision, convention, gate recipe and gotcha that the remaining steps touch is still
> here. Full text of what was removed: `git show 170e2ed:docs/P4-PLAN.md` (1 445 lines, the committed version) and the
> git-ignored `logs/P4-PLAN.precondense-20261021c.md` (the uncommitted working version immediately before this pass).
> Move ledger: [`PHASE_RECORDS.md`](PHASE_RECORDS.md) §2.
> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) + §1 (all gotchas **G1-G54**),
> [baseline/smoke-ui.md](baseline/smoke-ui.md) (the 22-step walk),
> `baseline/diff-20261017-p2-verification.txt` (7 P2 checkpoints) + `diff-20261017-p3-verification.txt` §5 (7 P3
> click-throughs).

---

**RESUME-HERE (written 2026-10-21 at the `P4.collapse-2d+2e+2f` DOCS CLOSE, trimmed at this condense pass: that batch is
CLOSED end to end, nothing is in flight. Read THIS block -- there is only one.)**

**STATE.** Branch `p4/split-browse`, HEAD = the `2d+2e+2f` **DOCS commit** (read it with `git rev-parse --short HEAD`, G40 --
its hash is deliberately not written here, because writing it is what changes it). The batch's code commit is **`5ee0860`**,
its capture pair **`b38a678`**. Post-tag count **105** (measured **104** at `b38a678`, +1 for the docs commit;
`git rev-list --count v0.2.1..HEAD`, never quote a number from a doc). Tree **clean**: the whole `2d+2e+2f` docs close is
committed, and every code and capture path of the batch is committed. Gates on the COMMITTED tree, no pipes
(`logs/g2def_c_tc.txt` / `_lint.txt` /
batch is committed. Gates on the COMMITTED tree, no pipes (`logs/g2def_c_tc.txt` / `_lint.txt` / `_fmt.txt` / `_build.txt` /
`_test.txt`): **0 / 0 errors 0 warnings / 0 / 0 / 0 = 27 files / 511 tests**, plus two more green builds from the A/B
(`logs/g2def_abA_build.txt` / `g2def_abB_build.txt` / `g2def_abB2_build.txt`). Greps re-taken 2026-10-21 at this pass:
over-250 non-test **2** (`useSearch.ts` **321**, `useLayoutPanels.ts` **266**, both D20 by name) + `BrowseView.vue` **746** =
the collapse target, not a budget case; axios only `src/api/client.ts:1` + `src/api/client.test.ts:2`; PrimeVue
import-shaped **0**; bare `: any` **7** (comments and test needles only), quoted spelling `": any"` **0**; scope proof vs
`master` over `backend setup scripts frontend/notenode-app/package-lock.json` **EMPTY**; G32 vditor css `30a06e30fc9bfb...`
/ 48 552 B / 70 `callout` lines. dist tip is read from `P4-LOG.md` §5 (never copied here twice, G42). Stack re-read at the
docs close (`scripts/stack.sh status` -- always re-read it, never trust a recorded pid): PG **7460 :5432** · MinIO **17484
:9000** · Keycloak **10696 :8081** · **backend 14436 :8085, the same process every 2026-10-20 / 2026-10-21 capture pair was
taken on, NEVER restart it** · **Vite 19516 :5173**, churned 23012 -> 19516 since the `2g` close, a NEW process, named not
explained away, re-probed `GET :5173/` **200** + `GET :5173/api/check-auth` (`Accept: application/json`) **401** + a direct
`GET :8085/check-auth` **401** (G18 / G44 / G30 / G40) · :8080 foreign **16784** (G3). Nothing installed, G30 never
triggered; `npm audit` both scopes still owed at Stage 6.

**THE DOCS CLOSE IS LANDED** (the `2d+2e+2f` docs commit: this file (third condense pass), `P4-LOG.md` (§1 row + §4 D-17
ruling + §5 link), `HANDOFF.md` (§0.1 eighth stack re-read, §0.2 P4 row, §0.3 R8 + R4 rows, gotcha **G54** in §1.3 + §1's
header at **G1-G54**), `README.md` and `PHASE_RECORDS.md` §2.3.** Nothing was installed, no capture pair was taken for a
docs-only commit (nothing rendered, nothing requested). **Nothing is owed before the next CODE step (`2h`).**

**CLOSED WITH THAT BATCH (`5ee0860` + pair `b38a678`).** `P4.collapse-2d` + `2e` + `2f` as ONE batch: the eleven dialogs left
`BrowseView.vue` into `src/components/BrowseNoteDialogs.vue` **78** / `BrowseNodeDialogs.vue` **67** /
`BrowseOtherDialogs.vue` **68**, typed by NEW `src/features/browse/browseDialogModels.ts` **127** (three interfaces of
**15 / 11 / 14** members, three `UnwrapNestedRefs` aliases, **zero** refs), NEW `BrowseDialogs.test.ts` **410 / 19 tests**,
nine test files re-pointed, `client.test.ts`'s hand list 19 -> **22**. **Candidate D-17 was RULED IN (option (c))** -- a D25
child's ONE `model` prop is typed to the surface that child RENDERS -- enforcement measured with a deliberate `TS2339`. The
**`client.test.ts` counting question is ANSWERED: option 2, the `import.meta.glob` count**, landing as its OWN commit. The
browser check was asked as eleven numbered items before any commit of the batch existed and came back as ONE pass --
**"Tests are ok"** (its itemised version is owed to Stage 6). Records: `P4-LOG.md` §1 row + §5 chain link + §4
D-17 ruling; `HANDOFF.md` §0.1 / 0.2 / 0.3 (**owed, see above**); new gotcha **G54**. A mis-dated heading in an earlier
block was named and corrected rather than smoothed (G40).

**NEXT, in this fixed order (`MASTER_PLAN` §8.2 -- do not reorder).**
1. **`2h`** -- the view's remaining script mass into composables **<= 250 each**, nothing into `DesktopLayout.vue` **244** /
   `MobileLayout.vue` **210** (D25). Shape re-measured on the COMMITTED **746** tree (`logs/measure_view_2g.py`):
   `<template>` **1-70**, `<script setup lang="ts">` **72-688** = **235 code + 339 comment-only + 42 blank**, `<style
   scoped>` **690-746** (57). **template + style = 127 = the floor**, so `2h` must land the whole script block at **<= 73
   lines**: the **comment mass is the blocker, not the code** -- the 339 comment-only lines travel with the code they
   explain or leave the SFC, and `2h` claims no neutrality either way (G41). Ask its browser check as numbered items BEFORE
   its commit (ask, never answer), one capture pair, five gates no pipes, one `P4-LOG.md` §1 row.
2. **the chrome's own D-17 narrowing** -- its OWN commit (D18, no fix rides a refactor): `BrowseChrome.vue` receives **17**
   members, binds **10**, reads **13** `model.` sites.
3. **`client.test.ts` -> the glob** -- its OWN commit, never a ride on anything: replace the hand-typed 22-entry
   `outsideApi` list + `toHaveLength(22)` with one eager raw `import.meta.glob` over `src` minus `src/api/**` minus
   `*.test.*`, plus the NAMED exception list for the files whose `const url = '/api/...'` literals are dialog text (measured
   **five** on the 746 tree: `useBrowseTreeWiring.ts`, `useMarkdownEditor.ts`, `useHistoryPanel.ts`,
   `useNoteNewAndDeleteDialogs.ts`, `useNoteRenameAndMoveDialogs.ts`).
4. **Stage 6** -- §E.2 greps + five gates no pipes + **`npm audit` both scopes** (owed since `P4.6` / `P4.7`, nothing was
   installed, G30) + G32 + the scope proof + the **per-step, evidence-backed 22-step walk** with its **SEVEN** named
   intentional changes + the `P4.7` cells 2-7 + the itemised walks `2b` / `2c` / `2g` / `2d+2e+2f` owe (all four came back as
   ONE pass each) + the keyboard cells + the `q-select` cells; the post-walk pair becomes **DATA** and is the P5 reference.
5. **Stage 7** -- docs first, `git merge-tree --write-tree --messages master p4/split-browse`, `git checkout master && git
   merge --no-ff -F logs/msg_p4merge.txt`, `git diff --stat` empty, post-merge gates + pair, THEN **ask** about the tag
   **`v0.3.0-frontend-split`** (annotated, ON the merge commit).
6. **Stage 8** -- `p4.9/typescript7-strict`, own branch, AFTER the merge.

**DO NOT RE-ASK:** D-5, D-13, D-15, D-16, **D19-D27** (the `client.test.ts` counting question is answered -- option 2, its
execution owed as its own commit, do not re-ask it either), **D-17** (answered: option (c); the chrome half is scheduled as
its own commit), every budget question, the `q-select` decision, the browser checks of `2a` / `2b` / `2c` / `2g` /
`2d+2e+2f`. **RECORDED, NOT ASKED** (take it up after the collapse): does the sidebar drag have ANY caller -- `sidebarWidth`
/ `startResize` / `onResize` / `stopResize` answer **0** in both layouts and in `BrowseChrome.vue`.
**STILL ASKED, and only these:** the browser check owed BEFORE each remaining structural commit (`2h` first), the Stage 6
per-step walk, the `P4.7` cells 2-7, and the tag.
**STANDING RULES:** never restart backend **14436**; never delete node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note
`dba2c8c7-367e-4f2e-89e0-5cadc7988825`; ASCII only in commit messages; five gates no pipes; one capture pair + one browser
check per BATCH; no fix rides a refactor (D18); **G50 / G52 / G54 needle rules** -- a test file may not spell the needle it
counts in the source it counts (`2d`-`2f` tripped that shape three times); **D24's rule stands: a named exception is OFFERED
AND REFUSED** -- if a new file would cross 250 lines the answer is a smaller file.

---

## A. Now (measured 2026-10-21 on the COMMITTED `b38a678` tree; greps re-taken at this condense pass)

| Item | Value |
|---|---|
| Branch | **`p4/split-browse`** (cut from the `master` tip `f1c163d`, stayed on ever since -- G25), one worktree, **no remote**, nothing ever pushed; tree **clean** since the `2d+2e+2f` docs commit; one worktree, **no remote**, nothing ever pushed |
| Phase boundary | annotated tag **`v0.2.1` -> `1d8cecb`** (P3 `--no-ff` merge). Post-tag commits: **count with `git rev-list --count v0.2.1..HEAD`, never copy a number** (G40); it answered **104** at `b38a678` |
| Other tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4`; **no tag** for the P1.1 graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| Stack (`scripts/stack.sh status` -- re-read it, never trust a recorded pid) | PG **7460 :5432** · MinIO **17484 :9000** · Keycloak **10696 :8081** · **backend 14436 :8085 -- NEVER restart it** (a restart kills the `JSESSIONID` and forces a fresh browser login) · **Vite 19516 :5173** (pid churns every read, G44: no capture path goes through Vite; re-probe `/` **200** + `GET :5173/api/check-auth` with `Accept: application/json` **401** before every browser ask; stop it before any `npm install/uninstall/ci`, G30) · :8080 foreign **16784** (G3) |
| Gates (no pipes, `logs/g2def_c_*.txt`) | typecheck **0** · lint **0 errors / 0 warnings** (`@typescript-eslint/no-explicit-any` is `error`, `vue/no-mutating-props` is `error` with D27's `shallowOnly`) · build **0** · format:check **0** · `npm test` **0 = 27 files / 511 tests** · `npm audit` NOT re-run -- nothing was installed (G30), **both scopes owed at Stage 6** |
| dist tree hash chain | read the tip from [`P4-LOG.md`](P4-LOG.md) §5 (G42: never copy it here twice, always measure `find dist -type f \| sort \| xargs sha256sum \| sha256sum` **from `frontend/notenode-app`**) |
| `BrowseView.vue` (was `Browse.vue` until `P4.collapse-1` `077c369`) | **746** lines. Shape (`logs/measure_view_2g.py`, block-comment-aware): `<template>` **1-70**, `<script setup lang="ts">` **72-688** = **235 code + 339 comment-only + 42 blank**, `<style scoped>` **690-746** (57) -> **template + style = 127 = the floor**; `2h` must therefore land the script block at **<= 73 lines**. **There is no returned object left to range** -- `2g` deleted it, so G39's `TS18004` cannot fire in this file any more. Every older range in this file's history (953 / 845 / 812 / 731 trees, `806-892`, `698-784`, `103-164`, `56-118`) is STALE (G40) |
| line-count budget | **D20**: the <= 250 budget is **non-test source only** (`*.test.ts` exempt). Accepted **by name**, no split owed: `useSearch.ts` **321**, `useLayoutPanels.ts` **266**. Today's over-250 non-test set is exactly those two + `BrowseView.vue` 746 (the **collapse target, not a budget case**). Files with **no headroom**: `vditorConfig.ts` 249, `useMarkdownEditor.ts` 249, `DesktopLayout.vue` **244** (6 lines), `useNoteRenameAndMoveDialogs.ts` 238, `useBrowseTreeWiring.ts` 218, `treeOps.ts` 210, `MobileLayout.vue` **210**. Do not "accept by name" as a shortcut (D22 / D23 / D24 all answered such questions with a cut or a new component) |
| axios outside `src/api` | **ZERO.** `grep -rn "from 'axios'" frontend/notenode-app/src` answers exactly `src/api/client.ts:1` and `src/api/client.test.ts:2` (the test file is allowed and is how the gate is matched; G36: it builds its literals from pieces) |
| `any` | **0 explicit `any`**, `no-explicit-any` is `error` since `4bff192` (D9). `grep -rn ": any" src` now answers **7** -- comments and test needles only; the quoted spelling `": any"` answers **0**. What `P4.9` (Stage 8) still owns: the strictness `strict` does not cover (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, maybe `noPropertyAccessFromIndexSignature`) |
| vditor | stays **3.11.3 patched**: `node_modules/vditor/dist/index.css` = `30a06e30fc9bfb...`, 48 552 B, 70 `callout` lines (pristine would be `4fbb55fe1e479d9e` / 48 432 B). Verify after any `npm ci`; **do not upgrade (P7.4)** -- G32 |
| node / npm | node 24.21.0, npm 11.19.0; `allowScripts` in `package.json` = `{"postinstall-postinstall@2.1.0": true}` (D10); `@parcel/watcher` stays **unapproved** and that is honest (D12b) |

**Homes already built (what `2h` can move into / reuse, all inside the budget):** `features/browse/`
(`useBrowseModel.ts` **199** = the `BrowseModel` facade + `useBrowseTreeWiring.ts` **218** + `browseDialogModels.ts` **127**),
`features/note/**` (`useNoteDialogs.ts` composer + `useNoteRenameAndMoveDialogs.ts` 238 + `useNoteNewAndDeleteDialogs.ts`
203 + `useNoteRowSelection.ts` 124 + `useUnsavedChangesGuard.ts` 82 + `noteEditorPort.ts` 41), `features/node/**`
(`useNodeDialogs.ts` composer + `useNewNodeDialog.ts` 109 + `useNodeRenameAndDeleteDialogs.ts` 178),
`features/editor/` (`useMarkdownEditor.ts` 249 + `vditorConfig.ts` 249 -- `desktopToolbar()` / `mobileToolbar()` +
`editorTheme()`) + `stores/editorStore.ts` 53, `features/history/` (`useHistory.ts` 65 + `useHistoryPanel.ts` 199 +
`useHistoryPreview.ts` 154 + `HistoryDialog.vue` 192), `features/attachments/` (`useAttachments.ts` 153 +
`AttachmentDialog.vue` 97), `features/tree/` (`treeOps.ts` 210 + `expandKeys.ts` 80), `features/navigation/`
(`useLayoutPanels.ts` 266, D20 + `useShortcuts.ts` 140), `features/search/useSearch.ts` 321 (D20), `features/ui/useMenu.ts`
207, `stores/` (`treeStore.ts` 151 + `notesStore.ts` 95 + `uiStore.ts` 37), `components/` (`BrowseChrome.vue` 135 + the
three dialog group components + `DesktopLayout.vue` 244 / `MobileLayout.vue` 210 / `SearchBar.vue` 208 / `MenuList.vue` /
`AboutDialog.vue` / `NetworkErrorDialog.vue`), `api/` (`client.ts` + `endpoints/**`, `NoteService.searchNotes / saveNote /
renameNote / moveNote / notesHistory`).

---

## B. Decisions settled by the user -- authority, do not re-litigate, do not re-ask

Naming caution: **D17** (prettier config, below) is **not** candidate **D-17** (the over-broad `model` prop) -- they are
different things with confusable names.

| # | Decision | Meaning for the REMAINING P4 |
|---|---|---|
| **D8** | prettier sweep first, own formatting-only commit (done) | every later P4 diff is a pure move |
| **D9** | the `any` warnings are cleared **by each PR that owns the code**; the last one flipped `no-explicit-any` to `error` (done) | every new file writes typed code; 0/0 lint **with the rule armed** is the proof |
| **D13** | the itemised 22-step walk ran **before** the split (done, Stage 0) | it is the record the §8.3 exit gate diffs against |
| **D18** | fixes at the **front** of the branch, one commit per defect, **no fix rides inside a refactor commit** | governs `2h`, the chrome narrowing and the glob commit: a defect found mid-step is either fixed in its OWN commit or recorded as a candidate and deferred (that is how D-14, D-16 and the chrome half of D-17 are handled) |
| **D19** | **D-5 = record and defer, do NOT hot-fix it**; what it demanded was the **walk** | D-5 is CLOSED (`P4-LOG.md` §4); what remains is re-walking step 12 **on both paths** inside Stage 6 -- a gate step, not a defect |
| **D10 / D12 / D12b** | install-scripts approved for `postinstall-postinstall`; `jwt-decode` dropped; vite 8's `peerOptional sass` chain **stays** and is **no longer debt** | **no** `sass` / `@parcel/watcher` / `node-addon-api` cleanup, **no** `.npmrc` -- never re-open |
| *(tests)* | Vitest installed, harness proven before split code | every extraction adds a unit test for whatever became pure |
| **D16** | `src/api/client.ts` = `axios.create({ baseURL: '/api', withCredentials: true })`, **no 401 interceptor**, no absolute `VITE_BACKEND_URL` | done; interceptor + absolute base stay in P6/P7.6; P4 stays behaviour-preserving |
| **P4.0d** | `src/mappers` stays where it is | done |
| **D17** | `.prettierrc.json` = `{"singleQuote": true, "printWidth": 120}` | done; `format:check` must stay 0 |
| **D11** | dev-only `braces@3.0.3` accepted | re-check at P6; name it in the tag message |
| **D4** | `baseline/v0.1.1-boot3.5.16` (`b132439`) and `wip/auth-session` (`1be4f45`) are **never merged in P4** | -- |
| **branch + tag** | stay on `p4/split-browse`; **ask the user before any tag** | `v0.3.0-frontend-split` (annotated) on the **merge commit**, message naming what is open (R1 OWASP/NVD, D3/D6/D11, `SECRETS.md` §2, P4.9, P5 unstarted, candidate D-14, the Stage 6 evidence gaps); record it in HANDOFF §0.1 + §2 and `MASTER_PLAN` §8.4 + §13 |
| **P4.9** | **deferred**: TS 5.9.3 -> 7.0.2 + the strictness `strict` does not cover + `any` -> error | Stage 8, its own branch **after** the merge |
| **D20** | the <= 250 line budget is **non-test only**; `useSearch.ts` 321 and `useLayoutPanels.ts` 266 accepted **by name** | §E.2's grep excludes `*.test.ts`; no new file may "accept by name" |
| **D21** | **D-11 = stay silent** -- a note whose `parentNotenodeId` is `null` gets **no Notify, no dialog, no message** | a `console` diagnostic may stay (developer-facing); do not invent user-facing copy |
| **D22** | the `treeOps.ts` 268-line case answered **split, not exception** (`P4.4d` -> `expandKeys.ts`, 268 -> 210) | precedent: an over-budget file gets cut, not excused |
| **D23** | the `useNoteDialogs.ts` 393 / `useNodeDialogs.ts` 262 pair answered **SPLIT** (composer + halves, `P4.5b`) | same precedent; do not "accept by name" as a shortcut |
| **D24** | the COLLAPSE question (953 -> <= 200) answered **(a) NEW COMPONENT(S)** -- a named exception was **offered and REFUSED** | template weight leaves the view into components; wiring leaves into composables each <= 250; **the two `.vditor--dark` copies and other dead CSS are recorded, not removed** (D18 + invisible to every gate, G41) |
| **D25** | **which template block becomes which component: shape (B)** -- chrome + the dialogs split BY FEATURE (shapes (A) one `BrowseDialogs.vue` and (C) `<BrowseWorkspace>` were presented and **rejected**) | Built: `BrowseChrome.vue` (chrome), `BrowseNoteDialogs.vue` (note group), `BrowseNodeDialogs.vue` (node group), `BrowseOtherDialogs.vue` (About / NetworkError / History / Attachment). **Weight may NOT be pushed into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210** |
| **D26** | **boundary style: ONE `reactive` model object as a single prop**, not explicit props (explicit props land the view at ~212 > 200; the model at ~192) -- done as `features/browse/useBrowseModel.ts` **199** | Two rules, not polish: **(1)** a **named exported interface** (`BrowseModel`, **17 members**) built by ONE composable <= 250 -- no `Record<string, unknown>`, no `any`; **(2)** a **façade, not a state layer** -- it only repacks what `useLayoutPanels` / `useNoteDialogs` / `useNodeDialogs` / `useAttachments` / `useHistory` / `useShortcuts` / `storeToRefs` already own: **no new refs, no second source of truth**. `reactive` unwraps nested refs on property access, so `model.x = $event` still writes through |
| **D27** | `vue/no-mutating-props` stays **`error` app-wide**, narrowed with the rule's OWN option `shallowOnly: true` in `eslint.config.mjs` -- NOT an inline disable, NOT a downgrade | Measured: default options = 3 errors (all in the chrome), `shallowOnly` = 0/0 app-wide, a real prop reassignment still errors. An `eslint-disable-next-line` before a tag **does not work** (the report lands on an attribute line inside a multi-line tag); a block disable/enable pair **does** but adds lines + a reformat. `BrowseChrome.test.ts` pins that the config names the option **once** and the shipped templates carry **0** `eslint-disable`. **Do not add a lint override without asking** |
| **D-17** (RULED IN 2026-10-21, **option (c)**) | a D25 child's ONE `model` prop is typed to **the surface that child RENDERS**, never to the whole model | `BrowseModel` **stays 17 members** (the chrome's view) and is **not** grown to 53; the three dialog children are typed to their own measured surfaces **15 / 11 / 14** by `features/browse/browseDialogModels.ts` (three interfaces + three `UnwrapNestedRefs` aliases + **zero** refs + **zero** handlers), built in the view by reference out of the owners. Enforcement measured: an added `model.newNoteInput` read in `BrowseNoteDialogs.vue` answered **TS2339** and was reverted. It does **not** re-open D25 / D26 / D27 and every **opener stays in the view** -- the children render, the view acts. **Its open half: the chrome's own breadth (17 handed / 10 bound / 13 `model.` reads) is its OWN commit, after `2h`, before Stage 6** |
| **`client.test.ts` counting** (ANSWERED 2026-10-21, **option 2: the glob**) | the hand-typed `outsideApi` list becomes **one eager raw `import.meta.glob`** over `src` minus `src/api/**` minus `*.test.*`, plus a **NAMED** exception list for the files whose `const url = '/api/...'` literals are dialog text (five, named in the resume block) | **Execution is owed as its OWN commit, after `2h`, before Stage 6, never a ride** (D18). It replaces the 22-entry list + `toHaveLength(22)` (the list grew 16 -> 17 -> 18 -> 19 -> 22 through the collapse; ~62 non-test files exist outside `src/api`, `from 'axios'` answers 0 across them). `.vue?raw` already works in that file, vitest 5 runs on the Vite pipeline, `node:fs` is NOT available (no `@types/node`). Until it lands the rule in that file's own comment holds: **every new file joins the hand list** |

---

## C. Out of scope (do not drift)

- **No P5 work** (ownership/tenancy, soft delete, PATCH semantics, pagination, ProblemDetail, `@Version`).
- No TS 7 / `strict` work (Stage 8), **no vditor 4**, no MinIO 9, no Vitest component/E2E tests (P6.5 owns Playwright).
- **`backend/**`, `setup/**`, `scripts/**`, `setup/dumps/**` stay untouched** -- that is the scope proof: `git diff --stat
  master p4/split-browse -- backend setup scripts` must be **empty**. Do not add a line-count gate script to `scripts/`;
  use the §E.2 one-liner.
- No AI assistant features (the panel stays "Not implemented yet").
- Do not restart the backend: if it ever does, the old `JSESSIONID` is dead -> fresh browser login before any authenticated
  re-check.

---

## D. Branch, commit and capture conventions

| Rule | Detail |
|---|---|
| Branch | stay on `p4/split-browse` for the whole phase (G25); scratch runs go in a throw-away worktree, never by branch-hopping |
| Commit shape | one logical commit per extraction + a separate `test(baseline):` commit for its captures. Never mix formatting / dependency / behaviour changes |
| Prefixes | `refactor(frontend): P4.x ...` · `test(frontend): ...` · `chore(frontend):` (formatting) · `chore(deps):` · `test(baseline):` · `docs(handoff+log+plan):` / `docs(plan):` |
| Commit messages | written under the git-ignored **`logs/`**, `head -1`'d first, ASCII only, committed with `git commit -F logs/...` -- **never `/tmp`** (G43: a stale `/tmp/msg1.txt` once produced the wrong message with every gate green) |
| Gate block | after each code step **and after each amend** (G40): typecheck 0 · lint 0 errors / 0 warnings · build 0 · format:check 0 · `npm test` 0 · one anonymous + one Bearer capture pair, each diff **header line only** |
| Captures | `--save` diffed against `--save` only (G34); label via `SHAPE_LABEL=`; canonical hashes only within one harness (G26) |
| Docs | a `docs(handoff+plan):` commit every 2-3 steps appends the `P4-LOG.md` §1 row (and updates HANDOFF §0.2 scoreboard + §0.3 R8 when the picture changes); the phase-closing docs commit updates HANDOFF §0.1 + 0.2 + 0.3 + its §2/3 pointers, `P4-LOG.md` §0-1, `MASTER_PLAN` §8.4 + 13, and this file |
| Merge | `git merge-tree --write-tree --messages master p4/split-browse` (expect exit 0, no conflict messages, merge tree == branch tree) -> `git checkout master && git merge --no-ff p4/split-browse -F logs/msg_p4merge.txt` -> `git diff --stat master p4/split-browse` **empty**, `git status` clean, `git ls-files --eol` spot-check (`*.patch` still LF, G29) |
| **The rule that governs every remaining step** | a change to how a request or a rendered thing is built is **invisible** to typecheck / lint / build / format / the backend capture pair -> **get the browser check (or a test that composes the thing) BEFORE committing**, then the capture pair, then commit, then re-measure gates + dist, then fill the `P4-LOG.md` §1 row |

---

## E. The remaining steps (order is fixed, `MASTER_PLAN` §8.2 -- do not reorder)

> Everything already done is **not** listed here: it is [`P4-LOG.md`](P4-LOG.md) §1 (one row per step) with the closed
> defects in §4 and the dist chain in §5.

### E.1 the view COLLAPSE -- what is left of it

Built so far by the collapse: `useBrowseModel.ts` **199** (the D26 façade), `useBrowseTreeWiring.ts` **218** (the tree/notes
JOIN + the mount hook), `BrowseChrome.vue` **135** (the chrome), `<script setup lang="ts">` (`2g` deleted `defineComponent`,
`setup()`, the registration list, the `name` option and the setup return block), and the three dialog group components typed
by `browseDialogModels.ts` **127** (`2d+2e+2f`). `BrowseView.vue` **746**. What is left:

| Step | What moves out | Where it goes | Watch out for |
|---|---|---|---|
| **`2h` -- THE ONLY STEP THAT CAN REACH `BrowseView <= 200`** | the whole remaining script block: **235 code lines + 339 comment-only lines + 42 blank** (template 1-70 and style 690-746 = **127 = the floor**, so the script block must fall to **<= 73 lines**) | NEW composables in the packages they belong to (`features/browse/**` first), **each <= 250** (D20; a file that would cross 250 gets split, D22 / D23 / D24 precedent). **Nothing into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210** (D25) | The **comments are the blocker, not the code**: each explanation travels **with** the code it explains or leaves the SFC -- and either way `2h` claims **no neutrality** (G41: SFC scope ids are content-derived, so the dist link is a **baseline**, not a proof). Keep `P4.fix-1`'s **`{ deep: true }`** history watcher pin intact (the row **objects**, not the array identity, are what `HistoryDialog` watches) and do not disturb the content baseline: `resetContentBaseline` may only re-set on the **first** build of an editor (pinned in `useMarkdownEditor.test.ts`, same rule as `P4.fix-2`) or walk step 12's guard stops firing. Dialogs reach the editor **only** through `noteEditorPort.ts`. The guard mechanism (deferred write: not writing the proposed selection **is** the un-tick; `QTable` keeps no selection state of its own) is recorded in `P4-LOG.md` §6. **G39's `TS18004` cannot fire in this file** (no return block) but a handler deleted from a composable still referenced by the template is the same class of error -- typecheck after every move. New/changed test needles follow **G50 / G52 / G54** (import-shaped or call-shaped, tag-and-attribute spellings, find blocks by SHAPE not by a literal tag, never a component-name fragment). Ask the **browser check as numbered items BEFORE the commit** (ask, never answer), then ONE capture pair (diff exit 1, ONE hunk, header line only; a moved probe is **DATA**, G27), five gates no pipes, ONE `P4-LOG.md` §1 row + §5 link with the A/B re-run |
| **the chrome's D-17 narrowing** | the type of `BrowseChrome.vue`'s prop: it receives **17** members, **binds 10**, reads **13** `model.` sites | its OWN commit (D18), **after `2h`, before Stage 6** | Type it to the surface the chrome actually renders (the option-(c) rule already applied to the three dialog children). Do not re-open D25 / D26 / D27; do not touch `BrowseModel`'s 17 members (other children read them); no lint override (D27) |
| **`client.test.ts` -> the glob** | the hand-typed 22-entry `outsideApi` list + `toHaveLength(22)` | its OWN commit, **after the chrome, before Stage 6** | One eager raw `import.meta.glob(..., { eager: true })` over `src` minus `src/api/**` minus `*.test.*` + the **named** five-file exception list (`const url = '/api/...'` literals that are dialog text). `node:fs` unavailable (no `@types/node`); `.vue?raw` already works. Keep the assertion meaningful: the count must still be **0** for `from 'axios'` across the globbed set, and the gate literal must not be spelled in full (G36 / G54 -- build it from pieces) |

**Dead-but-kept things the collapse must not silently "clean up"** (D18: recorded, not fixed; invisible to every gate,
G41): the two `.vditor--dark` copies (`BrowseView.vue`'s scoped one + `features/history/HistoryDialog.vue`'s), the dead
`p{}` / `.header-image` / `.my-app-dark` / `.my-app-day` rules in the view's style block, and `formatShortDate`
(dead but historically returned). **Style rules that can actually match moved markup must TRAVEL with it** (`button {}`
reaches `q-btn` roots in the chrome; `:deep(.q-item__section--side > .q-icon)` reaches `MenuList`).

**Recorded 2026-10-20, not asked, take it up after the collapse:** the sidebar drag has no caller -- `sidebarWidth` /
`startResize` / `onResize` / `stopResize` answer **0** in `DesktopLayout.vue`, `MobileLayout.vue` and `BrowseChrome.vue`;
`2g` left the four names declared by `useLayoutPanels` and fixed nothing (D18).

### E.2 Stage 6 -- P4 exit gate (`MASTER_PLAN` §8.3, measured, no pipes)

```bash
# line-count gate (D20): BrowseView <= 200; no NON-TEST source file > 250.
# *.test.ts are excluded by the find - if a test file ever shows up in this output the grep is wrong.
# Measured 2026-10-21 on the COMMITTED b38a678 tree: the over-250 non-test set is EXACTLY TWO - useSearch.ts 321 and
# useLayoutPanels.ts 266 (the two D20 files accepted BY NAME) - plus BrowseView.vue 746, which is the COLLAPSE TARGET,
# not a budget case. Every other file is inside: 249 / 249 / 244 / 238 / 218 / 210 / 210 ... (see §A).
# BrowseView headroom today: template 70 + style 57 = 127 floor, so 2h must land the script block at <= 73 lines.
# Nothing may be pushed into DesktopLayout.vue 244 / MobileLayout.vue 210 (D25).
find frontend/notenode-app/src \( -name '*.vue' -o -name '*.ts' \) ! -name '*.test.ts' | xargs wc -l | sort -n | tail -15
# axios gate: only inside src/api/** (the answer today is exactly client.ts + client.test.ts)
grep -rn "from 'axios'" frontend/notenode-app/src
# PrimeVue gate (P3's, still must hold; G36: never put the literal pattern in a comment or in an assertion)
grep -rn "pi pi-" frontend/notenode-app/src ; grep -rn "primevue" frontend/notenode-app/src frontend/notenode-app/package.json
# warnings gate
npm run lint >/tmp/lint.txt 2>&1; echo "exit=$?"; tail -3 /tmp/lint.txt     # 0 errors / 0 warnings
npm test ; npm run typecheck ; npm run build ; npm run format:check
# audits, both scopes (owed since P4.6 / P4.7 - nothing was installed, so G30 never triggered, G31/G33: name the scope)
npm audit --omit=dev ; npm audit
# G32: the patched vditor css must still be the loaded one
sha256sum frontend/notenode-app/node_modules/vditor/dist/index.css   # 30a06e30fc9bfb..., 48 552 B, 70 callout lines
git diff --stat master p4/split-browse -- backend setup scripts frontend/notenode-app/package-lock.json   # must be EMPTY (G40)
```

**Behaviour gate:** a **second, per-step, evidence-backed** 22-step walk (`ui-walk-...-p4-acceptance.txt`) against
`ui-walk-20261017-p4-pre.txt` -> **zero behavioural diff** (that pre-P4 walk is itself the "v0.1.0-baseline + P3 fixes"
reference; do not re-derive its own diff -- see `baseline/README.md`). **Must be run per step with evidence, with Vite up**
-- the 19 Stage-0 OK cells are a *user batch acceptance* (see the walk sheet's "Evidence level" section), so they are not
evidence. **SEVEN named intentional changes** to expect instead of regressions: **step 11** (D-1, passes for the first time
once `P4.4`'s single `treeStore` exists), **step 13 twice** -- `P4.fix-1` (checkbox **and** row click render the history
preview) and `P4.7a` **D-13** (every click route in that table now also **SELECTS** the row it touched, so the old
"unchecking leaves the preview on the entry last rendered" sentence is unreachable), **step 20** (`P4.fix-2`: the editor
follows the active layout), **step 19/20's assistant panel** (`P4.fix-3`: legible in **both** themes, desktop **and**
mobile), **step 12 on both paths** (click the row **and** tick the checkbox: since `P4.5a` both feed the same guard and a
tick now **LOADS** the note -- the old "click the row, not the checkbox" workaround is retired in `smoke-ui.md` step 12;
Discard **and** Cancel on each path, then un-tick once), **the keyboard** (`P4.8`'s check was one pass, not per-key), and
**the `q-select` search dropdown** (`P4.search-1`: arrows walk the list, Enter picks, **Tab picks only a highlighted row**
-- the highlight starts at -1 and `disable-tab-selection` is not set, `QSelect.js:824-829` + `:837-840` -- Esc keeps the
typed text, what the no-matches popup looks like, the caret Quasar adds, the text surviving blur, a pick still ticking the
checkbox (D-8) and still opening the note).

**Cells owed by earlier one-pass checks -- Stage 6 must itemise them (G46 rung):** the **`P4.7` cells 2-7** (the history
**date cell** -- in a cell or loose text, see candidate **D-14** --, ticking a history entry changing the preview **and** a
row click still doing so, **Close** closing, **"List Attachments"** opening with 2 rows + a row click marking one +
**`Insert`** writing an **IMAGE link for an image and a plain link otherwise**, **Day/Night re-theming BOTH live
editors** (the main one and the history preview), `/api/notesHistory/{id}` answering **200 through the Vite proxy** -- its
transport half was measured by a Bearer `GET :5173/api/notesHistory/{dba2c8c7...}` -> 200, the rendered half is still the
browser's), **the keyboard** (`Alt+W` save, `Alt+N` / `Alt+D` / `Alt+R` dialogs, `Alt+X` / `Alt+C` / `Alt+V` reaching the
app's clipboard stubs, **`Cmd+X` / `Cmd+C` / `Cmd+V` still working INSIDE the live Vditor editor (G37)**, `AltGr` firing
nothing, `F2` renaming -- the 25 unit tests cover the handler, not the live wiring), and the **itemised versions of the
`P4.collapse-2b` / `2c` / `2g` / `2d+2e+2f` checks** (each returned ONE pass: 2b "1. User: () 2. ok 3. ok 4. silent 5. ok",
2c "All tests are ok", 2g "Ok all for the checks", 2d-f "Tests are ok").

Vitest must cover `treeOps`, the `useSearch` mapping and `vditorConfig` -- **all in place** (`treeOps.test.ts` 345 +
`expandKeys.test.ts` 124, `useSearch.test.ts` 829, `vditorConfig.test.ts` 426 -- needs `vi.mock('quasar')`, G49), plus
`useHistory.test.ts` 694 (the D-13 routes + the deep-watcher pin), `useAttachments.test.ts` 432,
`useShortcuts.test.ts` 460, `useBrowseTreeWiring.test.ts` 418, `useBrowseModel.test.ts` 583,
`BrowseChrome.test.ts` 378, `BrowseDialogs.test.ts` 410. File sizes re-measured at this condense pass (G40); the count that
matters is the gate line: **27 files / 511 tests**.

**Walk hygiene (protects the frozen probe fixtures):** scratch data under a **new** node named `P4WALK`, scratch bodies
contain the word **`p4walk`** (not "documentation"), and **do not delete node
`c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`** -- those are the `scripts/shapes.sh`
probe fixtures (`/notes/parent/{id}`, `/notesHistory/{id}`) and the anonymous smoke fixture
`/notes/search?query=documentation`. Steps 5/6/11/14/15/16 **write data** -> expect `/notenodes/active`, `/notes/sorted`,
`/notes/parent/{c0b38e2c...}`, `/notesHistory/{dba2c8c7...}` and `/attachments/list` to move: **data drift, not a
regression** (G27). If a fixture UUID became invalid, re-point with `SHAPE_NODE_UUID=... SHAPE_NOTE_UUID=...` and say so in
the file.

**Then the post-acceptance capture pair** (that walk **writes data** -> the pair becomes the reference handed to P5; the
pair it diffs against is the newest one, `b38a678`'s `2d+2e+2f` pair -- `P4-LOG.md` §1 names every pair and the only one
that moved a probe as DATA in the collapse is `2a`'s, `/notes/sorted` 1 260 -> 1 265 B).

**Candidate D-14 (open, evidence-gated, not a defect):** `HistoryDialog`'s `body-cell-createDate` slot renders **no
`<q-td>`/`<td>`** (2 `<td>` for 2 rows vs 4 without the slot, measured by the §F.6 probe). Open it **only if** Stage 6's
step-13 walk says the date cell looks wrong -- and then as its OWN commit (D18).

### E.3 Stage 7 -- close the phase

Docs commit first (HANDOFF §0.1 repo rows, §0.2 scoreboard P4 row, §0.3 R8 + the open defects / candidates,
`P4-LOG.md` §0-1 -- the P4 phase record -- new gotchas in HANDOFF §1 if any, `MASTER_PLAN` §8.4 + §13, this
file's index and resume block) -> `git merge-tree --write-tree --messages master p4/split-browse` dry run -> `git checkout
master && git merge --no-ff p4/split-browse -F logs/msg_p4merge.txt` -> `git diff --stat master p4/split-browse` **empty** +
`git status` clean + `git ls-files --eol` spot-check -> re-measure **every** gate on the merged tree + a post-merge capture
pair -> **ask the user about `v0.3.0-frontend-split`**; if yes, annotate it **on the merge commit** (message naming what is
open: R1 OWASP gate 1 / NVD, D3 / D6 / D11, `SECRETS.md` §2, P4.9, P5 unstarted, candidate D-14, the Stage 6 evidence
gaps) and record it in HANDOFF §0.1 + §2, `P4-LOG.md` §0 and here. Post-tag commits are then counted with
`git log --oneline v0.3.0-frontend-split..master` (G40).

### E.4 Stage 8 -- after P4 is merged (not on the P4 branch)

`p4.9/typescript7-strict`: TS 5.9.3 -> **7.0.2**, plus the strictness `strict` does not cover
(`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, maybe `noPropertyAccessFromIndexSignature`) and rewriting
`no-explicit-any`'s reason block in `eslint.config.mjs`. One commit per file cluster, same gates, `npm run lint` stays 0/0.
Then P5 (never started).

---

## F. Gate recipes (copy-paste, exact)

**F.1 Frontend gate block** (from `frontend/notenode-app`; exit codes measured **without pipes**, G39):
```bash
npm run typecheck >/tmp/tc.txt 2>&1; echo "typecheck exit=$?"; tail -5 /tmp/tc.txt
npm run lint     >/tmp/lint.txt 2>&1; echo "lint exit=$?"; tail -3 /tmp/lint.txt
npm run build    >/tmp/b.txt  2>&1; echo "build exit=$?"; tail -3 /tmp/b.txt
npm run format:check >/tmp/f.txt 2>&1; echo "format exit=$?"; tail -2 /tmp/f.txt
npm test         >/tmp/t.txt  2>&1; echo "test exit=$?"; tail -5 /tmp/t.txt
find dist -type f | sort | xargs sha256sum | sha256sum     # dist chain, FROM THIS DIRECTORY ONLY (G42)
```

**F.2 Backend capture pair** (from the **repo root**; both read-only; only `--save` vs `--save` may be diffed, G34).
`shapes.sh` takes `SHAPE_LABEL=`, **`smoke.sh` has no label** -- it always writes `docs/baseline/smoke-<date>.txt`, so rename
it immediately after `--save`:
```bash
scripts/stack.sh status
SHAPE_LABEL=p4.2h-bearer scripts/shapes.sh --token "$(cat /tmp/access_token)" --save
scripts/smoke.sh --save && mv docs/baseline/smoke-$(date +%Y%m%d).txt docs/baseline/smoke-$(date +%Y%m%d)-p4.2h-anonymous.txt
git diff --no-index docs/baseline/smoke-<previous>-anonymous.txt docs/baseline/smoke-$(date +%Y%m%d)-p4.2h-anonymous.txt
```
**Pass condition: diff exit 1 with exactly one hunk, on line 1** (the timestamp; for `shapes.sh` the label is in that header
line too). Byte-identical files -> exit 0 (that happened once, at the P1.1 re-capture). Anything else: explain it as **code
or as data** (G27) before continuing. A `client_credentials` token lives **300 s** -- fetch it, then probe immediately.

**F.3 Fresh Bearer token** (secret lives in the git-ignored `backend/src/main/resources/application-dev.yaml`, **never
printed**, `expires_in 300`):
```bash
SECRET=$(sed -n 's/^[[:space:]]*client-secret:[[:space:]]*//p' backend/src/main/resources/application-dev.yaml | head -1)
curl -s -X POST http://localhost:8081/realms/notenode/protocol/openid-connect/token \
  -d "grant_type=client_credentials" -u "notenode_backend:${SECRET}" | jq -r .access_token > /tmp/access_token
wc -c /tmp/access_token          # never cat the token into a log or a capture file
unset SECRET
```

**F.4 Session-cookie variant** (only if Bearer is not enough; the cookie is `JSESSIONID` and it **dies with the backend
process**): copy from DevTools into the ignored `logs/jsessionid.txt`, then
`scripts/shapes.sh --cookie "JSESSIONID=$(cat logs/jsessionid.txt)" --save`.

**F.5 OSV substitute** (gate-1 substitute only -- never write "the vulnerability scan passed" without naming the tool, G23):
`cd backend && ./mvnw dependency:list -DincludeScope=runtime -DoutputFile=/tmp/deps.txt` then
`python scripts/osv-scan.py /tmp/deps.txt`. **Not needed for a frontend-only step**; run it once at the phase close.
**Never** run `./mvnw clean verify` without `NVD_API_KEY`.

**F.6 Quasar render probe (no browser, no new dependency)** -- use it whenever the claim is about *what a Quasar component
renders* (a class, an `aria-` attribute, whether a node is in the DOM at all), which no gate can see:
```bash
# scratch file under frontend/notenode-app/, deleted straight after the run, never committed
# quasar/dist/quasar.client.js needs these globals before it will load in plain node:
#   window (navigator/location/screen.orientation{type}/matchMedia/getComputedStyle/localStorage),
#   document (+ location, head/body/documentElement), CSS.supports, getComputedStyle on globalThis,
#   XMLHttpRequest/HTMLElement/FileList/ResizeObserver/MutationObserver/... as empty classes
# then: createSSRApp({ render: () => h(QTree, { nodes, nodeKey: 'key', selected, ... }) }).use(Quasar,
#       { plugins: { Lang } }) and await renderToString(app)  -> read the class list out of the HTML string
```
**Recipe fixes found the hard way (each one either crashed the run or silently produced a meaningless reading):** (1)
`document` must carry **`location.href`** -- `quasar.client.js:153 getPlatform` runs
`document.location.href.includes("-extension://")` at import time, a bare stub dies there; (2)
`window.screen.orientation.addEventListener` must exist (Quasar's `screen` plugin reads it) -- an empty function is enough;
(3) on **node 24 `globalThis.navigator` is a getter-only accessor** -- assigning throws, install the stub with
`Object.defineProperty(globalThis, 'navigator', { value: {...}, configurable: true })`; (4) `renderToString` **must be
awaited** -- otherwise what you grep is a Promise and every count reads 0; (5) `plugins: { Lang }` is **required for a
table**: `QTable` builds its tick column from `$q.lang.table.selectRow` (`quasar.client.js:24858`); `plugins: {}` was enough
for `QTree` and gives a table with **no checkbox column at all** (which is how a "0 checkboxes" reading becomes a false
result). Never import bare `quasar` (it resolves to the SSR build and demands an `ssrContext`): import
`quasar/dist/quasar.client.js` (**G45**). What the probe proved historically is in [`P4-LOG.md`](P4-LOG.md) §6.

**What this probe CANNOT do (G46).** It reads **props -> rendered DOM**. It cannot observe a component **reacting to its own
prop change**: (a) an SFC compiled by `@vitejs/plugin-vue` in an SSR pass wraps `setup()` with `useSSRContext()` =
`inject(Symbol("v-scx"))` (`@vue/runtime-core` 3.5.44 `:843`), so calling a real SFC's `setup()` outside a render pass
throws; (b) inside `renderToString` the setup runs but **no watcher is registered** -- `doWatch` ends with
`if (isInSSRComponentSetup) { ... else if (runsImmediately) watchHandle() }` (`:947-953`), so flipping `modelValue`
afterwards changes nothing. For that class of claim the honest ladder is: **a unit test that composes the real data + the
real expression (`treeStore.test.ts` is the model), then a browser check** -- and say which rung the record stands on.

---

## R. P4 rulebook (the gotchas that can bite the remaining steps; HANDOFF §1 is their authority and holds the full text)

| # | Rule |
|---|---|
| **G25/G17** | Stay on `p4/split-browse` for the whole phase; no branch-hopping before a merge; scratch runs in a throw-away worktree. Dry-run every merge with `git merge-tree --write-tree --messages` |
| **G30** | **Stop Vite before any `npm install`/`uninstall`/`ci`**; restart it and verify `/` 200 + `GET :5173/api/check-auth` (`Accept: application/json`) -> **401** (a 200-with-HTML means the proxy broke). `stack.sh` deliberately does not manage Vite -- killing it needs the user's go |
| **G31/G33** | Read versions from `package-lock.json`, not `package.json`. An audit line must name its scope: `npm audit --omit=dev` **and** full `npm audit` |
| **G32** | Never re-apply an old vditor patch wholesale: the patched css must be `30a06e30fc9bfb...` / 48 552 B / 70 callout lines |
| **G34/G26/G21** | Harness output is comparable only `--save` vs `--save`; canonical hashes only within one harness (`shapes.sh` <-> `shapes.sh`); never conclude "payload changed" from a raw byte diff -- compare `code` / `bytes` / canonical hash / key set |
| **G27** | Payload captures are data-sensitive: a UI walk writes data -> re-capture; prove code-vs-data with an A/B, not with a raw diff |
| **G39** | Measure a gate's exit code **without a pipe**. `TS18004` (a handler deleted but still listed in a setup return block) cannot fire in `BrowseView.vue` any more -- `2g` deleted that block -- but keep typechecking after every move |
| **G40** | Name the endpoints **and the scope** of every diff stat (`git diff --shortstat <a> <b> -- frontend`), and **re-measure every gate after any amend**; re-measure time-sensitive numbers rather than quoting a doc |
| **G41** | A formatting / content change is **never** bundle-neutral (Vite SFC scope ids and CSS-module class names are content-derived). The dist hash proves neutrality for **dependency** windows only; era boundary at `P4.0`; a renamed chunk means changed bytes; **no claim about CSS** |
| **G42** | `find dist -type f \| sort \| xargs sha256sum \| sha256sum` hashes `sha256sum`'s output **including its path column** -> the value depends on the **working directory**. Always run it from `frontend/notenode-app` and name the directory |
| **G43** | `git commit -F` reads whatever the message file **already contains**; `/tmp` is shared and full of stale `msg*.txt`, and MSYS `/tmp` is not where a tool put it. Commit-message files live in the git-ignored `logs/`, named for the step, `head -1`'d first, ASCII checked |
| **G36** | Acceptance greps must not match their own comment **nor their own test assertion** (it fired twice in `P4.3`: a comment quoting the PrimeIcons grep, then `toContain("import axios from 'axios';")` matching the Stage-6 axios gate from outside `src/api`). Build such literals from pieces and name the gotcha |
| **G38** | A dependency can be kept alive by commented-out code -- name the grep that proves it is unused |
| **G18/G3** | Anonymous probes answer **401** with `Accept: application/json` and **302** with `text/html`; **8080 is a foreign server**, NoteNode is **8085** |
| **G7/G22** | Never delete or move anything in `setup/dumps/` (PG 17.5 archives this box cannot restore) |
| **G16** | If any `application.yaml` oauth2 block is ever touched, `client.provider` stays **nested under `client:`** and the app is booted once (not expected in P4) |
| **G11** | `JAVA_HOME` is not set in MSYS shells; `scripts/stack.sh` handles it, a hand-run `./mvnw` needs the export |
| **G44** | `/api` is the **Vite proxy's** prefix, not the backend's: `vite.config.ts` rewrites `/api` away, `scripts/shapes.sh` probes `:8085/<path>`. A hand-run probe must ask `http://localhost:8085/notes/search?...`; asking `/api/notes/search` answers **404** and looks like a missing endpoint |
| **G45** | A Quasar component's rendered output can be read as **data** with no browser and no new dependency (§F.6). Bare `quasar` resolves to the SSR build and refuses to install without an `ssrContext` |
| **G46** | That probe proves **props -> rendered DOM**, never **a component reacting to its own prop change**; claims of the "the dialog now opens prefilled" kind need a unit test that composes the real model + the real expression **and then a browser check** -- say which rung the record stands on |
| **G47** | A block comment **closes at the first `*/` it contains**, and a glob like `features/*` + `...Dialog.vue` contains one. Such a glob lives only in a `//` line comment, or the header **names** the gotcha instead of quoting the glob (it cascaded ~40 syntax errors through a file that reads fine at a glance) |
| **G48** | Four test-side traps (non-`async` confirm handlers needing a **macrotask** flush; `patchRow` mutating a shared fixture; no `alert` in the Vitest `node` environment -> `vi.stubGlobal`; Pinia's reactive proxies -> compare identity through `toRaw`), plus the `new RegExp(literal)` trap: a literal carrying `$` `(` `)` matches **nothing**, so `?raw` source pins count with **`split`** |
| **G49** | In a Vitest **`node`**-environment test `quasar` resolves to the build where `Notify.install()` never ran: `Notify` exists but **`Notify.create` is `undefined`**, so any test asserting a Notify copy needs `vi.mock('quasar', ...)` supplying a fake `Notify.create`. Same family: a scratch verifier that measures a **string literal as written in the source** reports the **quoted** length, not the **content** length; only the content length is comparable across files |
| **G50** | A `?raw` source pin built from a **bare text needle** is defeated by the shipped header comments that quote the thing they removed (`count(src, 'v-model:selected')` counted my own explanations and failed 4 tests on correct files). Needles must be **import-shaped or call-shaped**: `v-model:selected="` -> 0, `from '../../stores/` -> 0. Sibling of G36 |
| **G51** | A snapshot is trustworthy only after `sha256sum -c` **from the directory that holds `dist`** for a `*path` manifest (the `*` must be stripped before re-checking against the working tree; stderr/STDOUT interleave when the check is piped through `tail`). `cd ../../..` from `frontend/notenode-app` **overshoots out of the repo** -- `frontend/notenode-app` -> repo root is `../..` (a `P4.7` snapshot's first copy landed in `.../boucaron/logs/`); the `2d+2e+2f` manifest re-checked **7/7 OK from `frontend/notenode-app`** and **x7 failures from the repo root** |
| **G52** | A `?raw` pin that slices a file by a **LITERAL tag** silently becomes garbage when that tag is renamed: `useLayoutPanels.test.ts` sliced with `indexOf('<script lang="ts">')`, `2g` renamed it to `<script setup lang="ts">`, `indexOf` answered **-1**, the slice started at the END of the file and four assertions matched an empty string on a correct file (the mirror case is worse -- a "0 occurrences" pin under such a slice **passes vacuously**). Find the block by **SHAPE** and **pin the spelling** |
| **G53** | A scratch splice script's own account of what it changed is **not evidence**: `logs/step2g.py` kept all fourteen `components:` member lines and appended a second `</script>` while the plan said the block was deleted; `vue-tsc` caught it (`TS1109`), and since `build` is `vue-tsc -b && vite build` it would have failed `build` before vite ever ran, leaving `dist/` holding the previous step's artefacts. Re-measure the file after any scripted edit before believing the description of it |
| **G54** | A needle that is a **SUBSTRING of a name you just created** matches the thing you moved: `count(viewTemplate, 'NoteDialog')` answers the four `<XxxNoteDialog` tags **and** the new `<BrowseNoteDialogs` tag **and** the view's own move comment - one pin failing on a correct file for three reasons at once. Rule: pin a **tag-and-attribute** spelling (`<RenameNoteDialog ` / `:title="model.renameNoteInput"`), never a component-name fragment, once the phase has started naming components after those dialogs. Two siblings of the same run: a boundary file's OWN header spelling the `= ref(` its test counts, and a test file spelling the literal `from 'axios'` in a needle list, which makes the Stage-6 axios gate answer 5 files instead of 2 - that one is **G36 re-hit**, fix it the way `client.test.ts` and `useAttachments.test.ts` already do (`['from', "'axios'"].join(' ')`) and name the gotcha. Hit three times in the `2d+2e+2f` batch, 2026-10-21. **Full text in HANDOFF §1.3** |

---

## I. Running log -- everything DONE lives in [`P4-LOG.md`](P4-LOG.md)

Nothing done is recorded here (that is what the 2026-10-18 and 2026-10-21 condense passes both did -- the move ledger is
[`PHASE_RECORDS.md`](PHASE_RECORDS.md) §2). `P4-LOG.md` holds, verbatim: **§1** one row per step (commits · five gates
· the capture pair and whether a probe moved as **DATA** · the `any` count left · what shipped), **§0** the phase
paragraph, **§2** what the plan asked for vs what shipped, **§3** the `P4.4` tree-defect brief, **§4** the closed
defects + the rulings (D-1 D-2 D-3 D-4 D-5 D-6 D-7 D-8 D-9 D-10 D-11 D-12 D-13 D-15, candidates D-14 / D-16 / D-17, the
`client.test.ts` ruling, retired/re-pointed needles), **§5** the full dist chain + every A/B, **§6** the render-probe
results, **§7** the old §A measurement history.

**Step names, in order, so the log can be read** (details only in `P4-LOG.md` §1): Stage 0 walk · Stage 1 cut (branch
from `f1c163d`) · `P4.0` prettier · `P4.0b` deps · `P4.0c` vitest harness · `P4.fix-1` D-2 · `P4.fix-2` D-3 · `P4.0d`
`services -> api/endpoints` · `P4.0e` one client · `P4.1` menus · `P4.2` layout panels · `P4.fix-3` D-4 · `P4.3` search (+ `P4.3a`
D-6, `P4.3b` D-8) · `P4.fix-4` D-9 · `P4.4` tree+notes (+ `P4.4a` D-7, `P4.4b` D-10, `P4.4c` D-12, `P4.4d` the D22 split) ·
`P4.5` the 7 dialogs + handlers + the ONE guard · `P4.5a` D-5 · `P4.5b` the D23 split · `P4.6` the editor · `P4.7` history +
attachments (move) · `P4.7a` D-13 · `P4.8` the keyboard · `P4.collapse-1` the `git mv` · `P4.fix-5` D-15 · `P4.search-1` the
`q-select` · `P4.collapse-2a` the tree/notes wiring · `2b` the model facade · `2c` the chrome · `2g` `<script setup>` ·
**`2d`+`2e`+`2f` the eleven dialogs in three components (last landed: code `5ee0860` + pair `b38a678`)**.

### Still open / still owed (live)

- **The `2d+2e+2f` docs close is COMMITTED** (the docs commit: `P4-PLAN.md` this pass, `P4-LOG.md`, `HANDOFF.md`
  (§0.1 / §0.2 / §0.3 + gotcha **G54** in §1.3, header **G1-G54**), `README.md`, `PHASE_RECORDS.md` §2.3). No capture pair was
  taken (docs-only). Nothing is owed before `2h`.
- **The next CODE step is `2h`**, and its browser check is **asked as numbered items BEFORE its commit** (ask, never answer).
  Then the chrome's D-17 narrowing commit, then the `client.test.ts` glob commit -- each its OWN commit (D18).
- **Evidence gaps, not defects** (no P4 defect is open): the **Stage 6 per-step evidence-backed 22-step walk** (Vite up, the
  **SEVEN** intentional changes), the **`P4.7` cells 2-7**, the **keyboard cells**, the **`q-select` cells**, and the
  **itemised versions of the `2b` / `2c` / `2g` / `2d+2e+2f` browser checks** -- each landed as ONE pass (2b was the only one
  reported per item: "1. User: () 2. ok 3. ok 4. silent 5. ok"), so Stage 6 owes the per-cell version (G46).
  **Answered, do not re-ask:** `2a` (six yeses, item by item), `2b`, `2c`, `2g`, `2d+2e+2f`, `P4.8`, `P4.search-1`, D-5, D-13,
  D-15, D-16, the `q-select` decision, every budget question.
- **Candidates (recorded, deferred, do NOT re-ask in P4):** **D-14** (the history date cell renders no `<q-td>`/`<td>`,
  measured; opened only if Stage 6's step-13 walk says it looks wrong), **D-16** (the About dialog renders `User:  ()` -- no
  `setUserMetadata` call site on `master` / `v0.2.1`, its writer died in `5dd05d1` 2026-05-13, `/check-auth` carries no
  claims; the user deferred it to the Keycloak retrieval work), **D-17's chrome half** (ruled IN for the dialog children, its
  own commit scheduled after `2h`), the **sidebar-drag no-caller** finding (recorded, not asked).
- **The tag `v0.3.0-frontend-split`** at Stage 7 -- ask first, annotated, on the merge commit.
- **Not evidence:** the Stage-0 "19 OK" batch, the `P4.1` / `P4.2` / `P4.6` user passes (one-word reports). Outside P4: **R1**
  OWASP gate 1 (needs `NVD_API_KEY` -- never start a keyless NVD download), backend **D3 / D6**, `SECRETS.md` §2 rotation.
