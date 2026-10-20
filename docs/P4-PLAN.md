# P4 — split `Browse.vue`: the working plan (condensed 2026-10-18, second pass)

> **Live work sheet for P4 — everything in here is still to do or still binding.** Condensed twice on 2026-10-18:
> first 900 → 294 lines (`git show a7202c3:docs/P4-PLAN.md` = before that pass), then the DONE half was **moved,
> not deleted**, to [`P4-LOG.md`](P4-LOG.md) — the running log (§1), the phase paragraph (§0), what the plan asked
> for vs what shipped (§2), the `P4.4` tree-defect brief (§3), the closed defects (§4), the dist hash chain (§5),
> what the §F.6 render probe proved (§6) and the measurement history that used to sit in §A (§7). The version
> before this move is `git show d4b5721:docs/P4-PLAN.md` (also git-ignored `logs/P4-PLAN.precondense-20261018b.md`);
> the move ledger is [`PHASE_RECORDS.md`](PHASE_RECORDS.md) §2.
> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) + §1 (all gotchas G1–G51), [baseline/smoke-ui.md](baseline/smoke-ui.md)
> (the 22-step walk), [baseline/diff-20261017-p2-verification.txt](baseline/diff-20261017-p2-verification.txt)
> (7 P2-era checkpoints) + `diff-20261017-p3-verification.txt` §5 (7 P3 click-throughs), and [HANDOFF.md](HANDOFF.md) §1 now runs to **G51**.

**Resume point: the view COLLAPSE, mid-flight. `P4.collapse-1` (the `git mv` half of §E.1's "final" row) is COMMITTED
as `077c369` and its capture pair is COMMITTED too — `25051c6` (docs) then **`8c0ce09`** (the pair, both diffs measured
exit 1, ONE hunk, line 1 only, no probe moved); the tree is clean at **81** commits since `v0.2.1`.**
**Decision D24 = (a) NEW COMPONENT(S)** is taken (a named exception was offered and refused — do not re-ask), and the
sub-choice it left open — **which template block becomes which component** — is **ANSWERED 2026-10-20: D25 = shape (B)**,
chrome → `BrowseChrome.vue` and the eleven dialogs split **by feature** into `BrowseNoteDialogs.vue` / `BrowseNodeDialogs.vue` /
`BrowseOtherDialogs.vue`; the boundary-style follow-up is **ANSWERED too: D26 = ① ONE `reactive` MODEL PROP** (named
exported type, façade over the existing stores/composables, view ≈ 192 ≤ 200). **Do not re-ask D25 or D26.** The `<script setup>` conversion (deleting the 87-line `return {…}`), the new components
and the new composables are all still to do, and a browser pass is owed BEFORE each of those commits.** **`P4.8` is DONE** — `cc7e0b6` + pair **`70ea1d4`**: the
keyboard left `Browse.vue` (**stubs `:469-471`, `handleKeyDown` `:492-549`, `removeEventListener` `:552`,
`addEventListener` `:558` on the 985-line tree**) into **`features/navigation/useShortcuts.ts` 140 lines**, mounted
**once** and called at the **END** of `setup()` (Vue runs mounted hooks in registration order, so the listener is
still attached *after* the tree load — the load-bearing decision), `Browse.vue` **985 → 953**, `npm test` **23 files /
410 tests**, dist tip **`1c4730d0…`** with the `P4.4d`/`P4.5b`/`P4.7` A/B re-run (the pre-move tree re-built to
`1faa2a8e…` exactly), and **G37 held** on the user's browser pass taken BEFORE the commit (`Alt+W` saved,
`Alt+N/D/R/X/C/V` fired, `Cmd+X/C/V` still worked inside the live Vditor editor, `AltGr` fired nothing, `F2` renamed
— **one pass, not per-key itemised**, so Stage 6 owes the keyboard too). Collapse shape re-measured on the **953**
tree: template **1-165** (165, **not one line changed by `P4.8`**), script **167-895**, style **897-953** (57),
`return {…}` **806-892 = 87 lines** — template + style = **222 > 200** before a single `setup()` line, while
`DesktopLayout.vue` is **244** (6 lines of headroom) and `MobileLayout.vue` **210**. Everything through
**`P4.7` + `P4.7a` + `P4.8`** is committed and the tree is clean: Stages 0 · 1 · 2 · 3 · 3b · 4 (`P4.0` `P4.0b` `P4.0c` `P4.0d` `P4.0e`), `P4.1`, `P4.2`,
`P4.fix-1/2/3`, `P4.3` + `P4.3a` (D-6) + `P4.3b` (D-8), `P4.fix-4` (D-9), `P4.4` + `P4.4a` (D-7) + `P4.4b` (D-10)
+ `P4.4c` (D-12) + `P4.4d` (**D22**), `P4.4`'s five browser checks (closed **D-1 D-7 D-10 D-12**, re-checked
**D-9**), `P4.5` `6734b28` + `P4.5a` `0655fd5` + pair `a97cc02`, `P4.5b` `8f28fea` + pair `299b5cc`, and
**`P4.6` `11a4eac` + pair `1316bed`** (the editor → `features/editor/useMarkdownEditor.ts` 249 +
`vditorConfig.ts` 249 + `stores/editorStore.ts` 53; `noteEditorPort.ts` implemented; `Browse.vue`'s last `axios`
import + call site removed; `Browse.vue` 1 414 → 1 037) and **`P4.7` `4bff192` + `P4.7a` `88dda82` + pair
`f398b72`** (the history + attachments panels → `features/history/**` `useHistory.ts` 65 / `useHistoryPanel.ts` 199 /
`useHistoryPreview.ts` 154 and `features/attachments/**` `useAttachments.ts` 153, the two dialogs `git mv`-ed,
`HistoryDialog.vue` 305 → **183**, `Browse.vue` 1 037 → **985**, the last raw-`axios` site and the last explicit
`any` both gone, `no-explicit-any` now **`error`**, D9; and `P4.7a` closed **D-13**) and **`P4.8` `cc7e0b6` + pair
`70ea1d4`** (the keyboard → `features/navigation/useShortcuts.ts` **140** + `useShortcuts.test.ts` 425 / **25 tests**,
`Browse.vue` **985 → 953**, dist `1faa2a8e…` → **`1c4730d0…`** with the A/B re-run, **G37 held** on the user's
browser pass). One-line index in §I below;
the full record is [`P4-LOG.md`](P4-LOG.md) §0–§1.
**D-5 IS CLOSED** (2026-10-19, on the **4th** ask). All three code halves had landed (`P4.4` the store + bindings,
`P4.5` the merged guard, `P4.5a` the checkbox path fed by `@update:selected` on both layouts); what **D19** still
required was walk step 12 in the browser on **both** paths, and that report landed 2026-10-19 22:15 — **"Row path
already tested OK. Checkbox path tested OK"** — the first answer that named the paths instead of agreeing to run
them. Its post-walk capture pair is **`e5a4427`**, whose single moved probe (`/notes/sorted` 882 → 1 070 B) is named
**DATA** with evidence: a new note row `afdef08b-1de1-4f81-b971-d678f1c6c7c4` (`empty`), INSERT 22:15:23 + UPDATE
22:15:27, i.e. written by the browser a minute before the capture, with **no code changed** in that window. The rung,
said out loud: **one pass, per-path but not per-button detail, no artifact beyond the pair** — the rung D-1 / D-2 /
D-3 / D-4 / D-7 / D-10 / D-12 / D-13 closed on — and **Stage 6's per-step walk re-walks step 12 on both paths anyway**. (**D-11** stays closed on code evidence because **D21** decided it stays
silent.) **D-13 IS CLOSED** (2026-10-19, `P4.7a` `88dda82`, on the user's one-pass browser report —
`P4-LOG.md` §4), and the `P4.7` browser **cells 2-7 were never reported cell by cell**, so Stage 6 owes them.
**Remaining: the view collapse → Stage 6 exit gate → Stage 7 merge (+ ask about the tag) →
Stage 8 (TS 7, own branch, after the merge).**
**Two things are still owed by the user** (the `P4.7` cells 2-7, which Stage 6's walk covers, **and the tag**),
**four are ANSWERED** (the `D-5` walk report, the `P4.8` shortcut check, the 19:54 write, the COLLAPSE question =
**D24**). The agent does not answer any of them:**
**(1)** **ANSWERED 2026-10-19 — do not re-ask:** the **`D-5` walk report**. Asked three times with no per-path
result, it finally came as "row path OK / checkbox path OK", is recorded **CLOSED** in `P4-LOG.md` §4 with its pair
`e5a4427`, and all that is left of it is re-walking step 12 on both paths **inside** Stage 6's 22-step walk (which
writes data → another fresh pair, G27); **(2)** the **`P4.7` browser
cells 2-7** (the history date cell, the attachment dialog's rows + `Insert`, Day/Night re-theming **both** live
editors, `/api/notesHistory/{id}` = 200 through the Vite proxy) — **Stage 6's per-step walk covers them**; **(3)**
**ANSWERED 2026-10-19 — do not re-ask:** the **COLLAPSE question**, answered **D24 = (a) NEW COMPONENT(S)** (§B row);
the **named exception** was offered and **REFUSED**, so the `953 → ≤ 200` gap is to be closed with **new components**,
not with an exception; **(4)** the **tag** `v0.3.0-frontend-split` at Stage 7. **ANSWERED 2026-10-19 — do not re-ask:** the
**`P4.8` shortcut browser check** ("Tests ok for the shortcuts commit", **one pass, not per-key itemised** — which is
why Stage 6 must cover the keyboard too).

---

## A. Now (measured 2026-10-18, gates re-run without pipes)

| Item | Value |
|---|---|
| Branch | **`p4/split-browse`** (cut from the `master` tip `f1c163d`, stayed on ever since — G25), tree **clean**, one worktree, **no remote**, nothing ever pushed |
| Phase boundary | annotated tag **`v0.2.1` → `1d8cecb`** (P3 `--no-ff` merge). Post-tag commits: **count with `git log --oneline v0.2.1..HEAD` (G40 — it answered **78** at `5845e3e`, **79** at `077c369`, **81** at `8c0ce09` once the docs commit `25051c6` and the pair landed 2026-10-20), never quote a number from a doc** |
| Other tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4`; **no tag** for the P1.1 graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| Stack (`scripts/stack.sh status` — re-read it, never trust a recorded pid) | Re-read at the `P4.8` close (2026-10-19): PG :5432 (**7448**) · MinIO :9000 (**24984**) · Keycloak :8081 (**23732**) · **backend :8085 (31268** — Boot 4.1.1 / Tomcat 11.0.27, the same process every 20261017 / 20261018 / **20261019** capture was taken on, **never restarted; do not restart it**) · **Vite :5173 UP** (pid churns every read — re-read at the `P4.collapse-1` close (2026-10-20): **21252**; re-probed `/` **200** and `GET :5173/api/check-auth` with `Accept: application/json` → **401**, so the proxy is intact; stop it before any `npm install/uninstall/ci`, G30) · :8080 foreign (**19180**), leave alone (G3). No `npm install/uninstall/ci` ran in `P4.7` or `P4.8`, so G30 never triggered; `npm audit` (**both scopes**) is **owed at Stage 6**. **Re-read again 2026-10-20 after `scripts/stack.sh start` — at that read everything except Postgres was DOWN:** PG :5432 **7460** · MinIO :9000 **17484** · Keycloak :8081 **10696** · backend :8085 **14436** (`Started CoreApplication in 3.656 s`, `GET :8085/api/check-auth` with `Accept: application/json` → **401**) · Vite :5173 **10584** · :8080 foreign **16784** (G3). **The recorded 31268 process is GONE and 14436 is a NEW process: the "never restarted" chain every 20261017 / 20261018 / 20261019 capture was taken on is BROKEN from 2026-10-20 — that is DATA (G27), not code, and it must be named in the next capture pair rather than explained away** |
| Gates (measured 2026-10-19 **after `P4.8`'s two commits `cc7e0b6` + `70ea1d4`**, no pipes) | typecheck **0** · lint **0 errors / 0 warnings** — `@typescript-eslint/no-explicit-any` is **`error`** since `4bff192` (D9 delivered: the last `any` is gone and the rule is armed, and 0/0 WITH it armed is the proof) · build **0** · format:check **0** · `npm test` **0** (**23 files / 410 tests**: 22 f / 385 t → **`P4.8` 23 f / 410 t**, the +1 file / +25 tests being `useShortcuts.test.ts`; **the 385 pre-existing tests were re-measured passing UNCHANGED with the move in place**, before that file existed — the preservation proof) · `npm audit --omit=dev` **0** + full **6 HIGH** (`braces@3.0.3`, no fixed release — **D11 accepted**, re-check at P6) — **not re-run for `P4.7`**: nothing was installed (G30); it is owed at Stage 6, both scopes |
| dist tree hash chain (from `frontend/notenode-app`, G42) | chain tip **`456f3d5a3dcc232f…`** (`P4.fix-5` **`0d0ddf8`**, full `456f3d5a3dcc232fab39b6ccecbff0e99181cc3e364012054981f649b0de2818`; JS chunk `index-DhcDPEWA.js` 774 965 → `index-Pvnuw-9d.js` **775 038 B**, CSS chunk **unchanged name and size** `index-BIVdJbVV.css` 256 590 B — a renamed chunk means changed bytes (G41), no claim is made about the CSS either way; the A/B ran BOTH ways again: the two changed files stashed rebuilt to `3f58a599…` **exactly**, restored rebuilt to `456f3d5a…` again), before it **`3f58a599ae1b1630`** (`P4.collapse-1` rename, full `3f58a599ae1b1630b15b718c5269aff4a4da396f973eb64023e4c895f7941011`; assets `index-DhcDPEWA.js` 774 965 B + `index-BIVdJbVV.css` 256 590 B; the A/B ran BOTH ways — the stashed pre-rename tree rebuilt to `1c4730d0…` exactly, the restored tree rebuilt to `3f58a599…` again), before it **`1c4730d001be4681`** (`P4.8`, full `1c4730d001be46819553b8b38e063ad30dc7d15f4702695bcac97616173f7eda`), before it **`1faa2a8e692dda52`** (`P4.7a`, full `1faa2a8e692dda52ec4572fc23bf8937e88f368ca06813e23a35d2cd53cc46e0`), `bc2bf177f99c4f9b` (`P4.7` move) and `5d87ebf2032e5d32` (`P4.6`). The **A/B was re-run a third time** (the `P4.4d` / `P4.5b` / `P4.7` recipe): the three `P4.8` paths were stashed — the tree fell back to `Browse.vue` **985** with no `features/navigation/useShortcuts*` — and rebuilt to **`1faa2a8e…` exactly**; the stash was popped and the rebuild gave **`1c4730d0…` again**, so the build is deterministic **both ways** and the new link is the change, not drift. Builds ship 7 assets: `index-BgyQ10TK.js` 773 034 → `index-D1WToj_L.js` 774 561 → `index-BmeGDcoy.js` 774 731 → **`index-5TVG25Qc.js` 774 961 B**; the CSS chunk renamed three times (`index-D1m1ZpFp.css` → `index-CY6FKb6v.css` → `index-CBIrbbvP.css` → **`index-CYInVTVa.css`**) at the **same 256 590 B** each time — a renamed chunk means changed bytes, **no claim of byte-identical CSS** (G41). The new link is recorded as the **baseline**, not a neutrality proof, and its 7-file manifest was verified with `sha256sum -c` **from the repo root** (G51). **A trap this row owns:** `build` is `vue-tsc -b && vite build`, so while the new test file had a dead destructure the build failed **before vite** and `dist/` still held the `P4.7a` artefacts — `1faa2a8e…` is **not** a `P4.8` link and was not recorded as one. Full chain + the `P4.0` era boundary (`013c105859cc16bd` before / `dcbd16ce10f1ac80` after — **never compare across it**): [`P4-LOG.md`](P4-LOG.md) §5. Append one link per step, always from `frontend/notenode-app` |
| `BrowseView.vue` (was `Browse.vue` until `P4.collapse-1` `077c369`) | **953** lines (started 2 294; 1 799 at `P4.4d`; `P4.5` 1 402; `P4.5a` 1 406; `P4.5b` 1 414; `P4.6` 1 037; `P4.7` 985; **`P4.8` → 953**). **Measured for the collapse on the 953 tree:** template **`1-165`** (165 lines, **not one line changed by `P4.8`** — its −32 is all in the script), `<script lang="ts">` **`167-895`**, `<style scoped>` **`897-953`** (57), and the `return {…}` block at **`806-892` = 87 lines** (same size, moved 32 lines earlier) — that block is what `<script setup>` deletes, and it is exactly where **G39's `TS18004`** lives. Template blocks, measured: chrome **2-57**, `<DesktopLayout>` **63-80**, `<MobileLayout>` **82-100**, the **eleven dialogs 103-164** (11 `<XxxDialog` opens: About 104, NetworkError 106, RenameNote 109, NewNote 117, DeleteNote 120, MoveNote 124, NewNode 134, DeleteNode 142, RenameNode 145, History 153, Attachment 156). Still in the view: the template, the `setup()` wiring + its `return {…}` and the two dead `formatShortDate` copies kept on purpose (`P4.7`); **the shortcuts are gone** — `P4.8` moved the stubs `:469-471`, `handleKeyDown` `:492-549`, `removeEventListener` `:552` and `addEventListener` `:558`. Next biggest **non-test**: `useSearch.ts` **321**, `useLayoutPanels.ts` **266** (both D20 by name), `useMarkdownEditor.ts` 249, `vditorConfig.ts` 249 (**no headroom** — `P4.7` respected that), `DesktopLayout.vue` **244** (6 lines of headroom: the collapse cannot push template weight into it), `useNoteRenameAndMoveDialogs.ts` 238, `treeOps.ts` 210, `MobileLayout.vue` 210, `useMenu.ts` 207, `useNoteNewAndDeleteDialogs.ts` 203, **`useHistoryPanel.ts` 199**, **`HistoryDialog.vue` 183** (its ≤ 250 target met), `HelpPage.vue` 178, `useNodeRenameAndDeleteDialogs.ts` 178, **`useHistoryPreview.ts` 154**, **`useAttachments.ts` 153**, `treeStore.ts` 151, **`useShortcuts.ts` 140 (NEW, `P4.8`)**, `useNoteRowSelection.ts` 124, **`noteService.ts` 120**, `useNewNodeDialog.ts` 109, `useNoteDialogs.ts` 100 (composer), `useNodeDialogs.ts` 85 (composer), **`AttachmentDialog.vue` 97**, `useUnsavedChangesGuard.ts` 82, `expandKeys.ts` 80, **`useHistory.ts` 65**, `editorStore.ts` 53, `noteEditorPort.ts` 41. Biggest **test** files (D20: exempt): `useSearch.test.ts` 733, **`useHistory.test.ts` 667 (NEW)**, `treeStore.test.ts` 531, `useNoteRenameAndMoveDialogs.test.ts` 476, `useNoteRowSelection.test.ts` 467, `vditorConfig.test.ts` 426, **`useShortcuts.test.ts` 425 (NEW, 25 tests)**, `useAttachments.test.ts` 406 (NEW), `useNoteNewAndDeleteDialogs.test.ts` 399, **`client.test.ts` 358** (301 at `P4.6`), `treeOps.test.ts` 345, `notesStore.test.ts` 310; the rest ≤ 288. Every move that produced these numbers is a row of [`P4-LOG.md`](P4-LOG.md) §1 |
| line-count budget | **DECIDED (D20)**: the ≤ 250 budget is **non-test source only** (`*.test.ts` exempt). Accepted **by name**, no split owed: `useSearch.ts` **321** and `useLayoutPanels.ts` **266**. `treeOps.ts` is 210 because **D22** answered "split, not accept" (`P4.4d`). The `P4.5` pair 393 / 262 was answered by **D23 = SPLIT** and executed as `P4.5b`. `HistoryDialog.vue`'s **own** ≤ 250 target was met by `P4.7` (305 → **183**), so **§E.2's grep now lists exactly TWO** over-250 non-test files — the two D20 ones — while `Browse.vue` **953** is the **collapse target, not a budget case**. `P4.7`'s new files (65 / 143→199 / 154 / 153) and **`P4.8`'s (140)** are all inside the budget and the two 249-line `P4.6` files were not touched. **What the collapse has to work with:** **953 → ≤ 200** while the two layouts are already **244 / 210**, so template weight **cannot** simply be pushed into them — measure which template blocks the layouts own **before** deciding what the view still renders (`P4.7` removed 52 lines, `P4.8` 32; the `return {…}` block is **87** of what remains; template 165 + style 57 = **222 > 200** on their own — and **D24 answered that question 2026-10-19: (a) NEW COMPONENT(S)**, a named exception offered and REFUSED, so the template weight leaves the view into new component(s) and the ~500 lines of `setup()` wiring reach new composables each ≤ 250) |
| axios outside `src/api` | **ZERO since `P4.7`.** `grep -rn "from 'axios'" frontend/notenode-app/src` answers exactly `src/api/client.ts:1` and `src/api/client.test.ts:2` — the test file is allowed and is how the gate is matched (G36: that file builds its literals from pieces). The last site was `HistoryDialog.vue` (import `:49`, call site `:131`, `GET /api/notesHistory/{id}`), now `NoteService.notesHistory(string | null)` on the shared `apiClient`. `client.test.ts` composes **13** URIs (was 12; `/api/notesHistory/note-1` joined the list, method `get`), asserts `withCredentials` on all 13, measures its axios-count over **16** non-`src/api` sources and answers **0**, and names the file that composes the history request now. Earlier removals: `P4.5` the four note-dialog write sites, `P4.6` `POST /notes` from the save path, `P4.7` `GET /notesHistory/{id}`. Gate proof at the end is unchanged |
| `any` warnings (**0 left**, rule armed) | **None.** `Browse.vue:784` `catch (error: any)` in `showAttachmentDialog` was the last one; `P4.7` cleared it by **dropping the annotation** — the handler never needed it, `useUnknownInCatchVariables` is already on through `strict: true`. `@typescript-eslint/no-explicit-any` is therefore **`error`** in `eslint.config.mjs` since `4bff192` (**D9**), and its stale "SearchBar ×2" reason block is corrected to **×3** — `SearchBar.vue` carries `PropType<any[]>`, `PropType<(item: any) => string>` and `(item: any)`; the ×2 came from greping the literal `: any`, which misses the `PropType<any[]>` spelling (G36's family). Count 28 → 22 (`P4.3`) → 3 (`P4.4`) → 1 (`P4.5`) → **0** (`P4.7`); `grep -rn ": any" src` now matches **comments and test needles only**. Who cleared what: [`P4-LOG.md`](P4-LOG.md) §7. What `P4.9` (Stage 8) still owns: the strictness `strict` does not cover (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, maybe `noPropertyAccessFromIndexSignature`) |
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
| **D19** | **D-5 = record and defer, do NOT hot-fix it** | `P4.4` owned the notes-selection wiring, `P4.5` owned `useUnsavedChangesGuard()`, `P4.5a` fed the checkbox path (`0655fd5`) — the code half is DONE and this decision is **not re-opened**. The workaround "click the row, not the checkbox" is **retired** (`smoke-ui.md` step 12): **a tick now LOADS the note.** What D19 still demands is the **walk**: step 12 on **both** paths, Discard and Cancel on each, before D-5 may be called CLOSED — **that demand is MET 2026-10-19** (both paths reported OK on the 4th ask, pair `e5a4427`), so **D-5 is CLOSED** (`P4-LOG.md` §4); what is left of it is the same walk re-run **inside** Stage 6's 22 steps, which is a step of the acceptance gate, not a defect |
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
| **D22** (2026-10-18) | the `treeOps.ts` 268-line case is answered **the other way: no exception granted — split it**. `treeOps.ts` grew 200 → 268 in `P4.4b` and is not one of the two files D20 accepted by name, so the honest options were a named exception or a cut; the user chose the cut | Executed as `P4.4d`: `ancestorKeys` + `mergeKeys` (+ their doc comments, + their two `describe` blocks, + the fixtures they use) → `features/tree/expandKeys.ts` / `expandKeys.test.ts`, verbatim, behaviour unchanged. `treeOps.ts` 268 → 210. **What D22 covers and what it does not:** it decided the `treeOps.ts` case and nothing else. Over budget today: the two files **D20** named by name (`useSearch.ts` 321, `useLayoutPanels.ts` 266), `HistoryDialog` 305 (`P4.7`'s own target) and the two NEW `P4.5` composables (`useNoteDialogs.ts` 393 / `useNodeDialogs.ts` 262) — that last pair is a separate question, **unanswered**, see the "still open" row. Do not re-open D20 or D22 |
| **D23** (2026-10-18) | the line-budget question `P4.5` raised — `useNoteDialogs.ts` **393** / `useNodeDialogs.ts` **262** — answered **option (b): SPLIT, not accept by name** (the user chose it; the options had been accept by name / split / defer) | **EXECUTED as `P4.5b`** (`8f28fea` + capture pair `299b5cc`), in the `P4.4d` shape: a **pure move** — code + doc comments + the matching `describe` blocks and fixtures cut verbatim into new files in the same `features/note/**` / `features/node/**` packages, all landing ≤ 250, `Browse.vue`'s wiring diff **0** (the composers kept their names and their deps interfaces verbatim → G39's `TS18004` never appeared), the `?raw` source pins **re-pointed** (`client.test.ts`, `useUnsavedChangesGuard.test.ts`, `treeStore.test.ts`), no assertion renamed/softened/dropped, every `P4.5` quirk still pinned exactly as pinned, dist link `a385be0389558ffc`. Record: `P4-LOG.md` §1 + §5. **Do not re-ask D23 and do not "accept by name" as a shortcut** |
| **D25** (2026-10-20) | **D24's sub-choice — which template block becomes which component — answered shape (B): chrome + the dialogs split BY FEATURE.** Asked as ONE question with the numbers measured at `077c369` and re-measured on the 953-line tree; shapes **(A)** one `BrowseDialogs.vue` (39/40 bindings in one component) and **(C)** `<BrowseWorkspace>` (10 + 12/13 with the eleven dialogs staying in the view) were presented and **rejected** | **Four** new components, each answering to exactly one existing package: `BrowseChrome.vue` (chrome 2-57, **10** view bindings — `mobileMenuOpen`, `toggleSidebar`, `modeLabel`, `modelItems`, `toggleAssistant`, `searchQuery`, `filteredSuggestions`, `getIcon`, `onAutocompleteSearch`, `onAutocompleteSelect`), `BrowseNoteDialogs.vue` (Rename 109 / New 117 / Delete 120 / Move 124 = **15** binding sites, template 108-131) → `features/note/**`, `BrowseNodeDialogs.vue` (New 134 / Delete 142 / Rename 145 = **11**, template 133-150) → `features/node/**`, `BrowseOtherDialogs.vue` (About 104 / NetworkError 106 / History 153 / Attachment 156 = **14**, template 103-106 + 152-164) → `features/history/**` + `features/attachments/**`. **Re-measured 2026-10-20:** the eleven dialogs are **40 binding sites**, not §E.1's **39** "distinct" at `077c369` — the difference is `treeData` (`MoveNoteDialog :tree-data`), the very array the two layouts render: shared state, not a dialog-owned binding. Costs 2 extra components + 2 extra test files over shape (A) (G50), bought for the smallest per-component surface (10 / 11 / 14 / 15) and the widest margin against `BrowseView ≤ 200`. **Do not re-ask D24 or D25** |
| **D26** (2026-10-20) | the **boundary style** D25 left open: **① ONE `reactive` model object passed as a single prop**, NOT explicit props (measured: explicit props land the view at ≈ **212 > 200**, the model at ≈ **192**) | Two rules are part of the decision, not polish. **(1) Named type, not an inferred blob:** one exported interface (e.g. `BrowseModel`) built by **one** composable ≤ 250 lines (D20 budget) — no `Record<string, unknown>`, no `any` (D9 armed: `no-explicit-any` is `error`). **(2) Façade, not a state layer:** it only repacks what `useLayoutPanels` / `useNoteDialogs` / `useNodeDialogs` / `useAttachments` / `useHistory` / `useShortcuts` / `storeToRefs` already own — **no new refs, no second source of truth**, which keeps P5's data-correctness job separate from P4's size job. `reactive` unwraps the nested refs on property access, so `model.x = $event` still writes through, and `DesktopLayout.vue` **244** (6 lines headroom) / `MobileLayout.vue` **210** keep their current prop APIs — weight still may NOT be pushed into them. Long-term reason for ① over ②: under ① a new dialog binding costs the view **nothing**, and P5's store churn lands in one file instead of 40 prop lines. **Do not re-ask D26** |
| **D24** (2026-10-19) | the COLLAPSE question (953 → ≤ 200) answered **(a) NEW COMPONENT(S)** — not a named exception | Executed in the collapse: `git mv src/views/Browse.vue src/views/BrowseView.vue` (route `/browse` unchanged, `router/index.ts:5` + `:26` re-pointed), delete the `return {…}` block (**806-892 = 87 lines / 82 entries**) → `<script setup>`, and MOVE THE TEMPLATE WEIGHT OUT into new component(s) — the two candidate blocks are the **eleven dialogs 103-164** (11 `<XxxDialog` opens: About 104, NetworkError 106, RenameNote 109, NewNote 117, DeleteNote 120, MoveNote 124, NewNode 134, DeleteNode 142, RenameNode 145, History 153, Attachment 156) (53 non-empty) and the **chrome 2-57** (51 non-empty); the ~500 lines of `setup()` wiring reach new composables (each ≤ 250, D20 budget). Shapes measured for it: template 1-165 (chrome 2-57 + `<DesktopLayout>` 63-80 + `<MobileLayout>` 82-100, 37 non-empty + eleven dialogs 103-164), script 167-895, style 897-953 = 57 lines / 8 rules (`p`, `button`, `.header-image`, `.full-width-input`, `.my-app-dark`, `.my-app-day`, `.vditor--dark`, `:deep(.q-item__section--side > .q-icon)`) — **re-measured:** the view owns **ONE** of the two recorded dead `.vditor--dark` copies (`:944`), its twin lives at `features/history/HistoryDialog.vue:188`, still NOT removed — D18, invisible to every gate, G41, setup 307-895 = 589 lines (502 without its `return {…}`): 37 `const` in the script, 30 of them top-level, 13 of those destructured from stores/composables and only 8 handlers defined locally. `DesktopLayout.vue` 244 (6 lines of headroom) / `MobileLayout.vue` 210 stay as they are: weight is NOT pushed into them. Small commits, `typecheck` after each, **G39's `TS18004`** = deleting a handler still listed in the return block. **Do not re-ask D24: option (b), a named exception, was offered and REFUSED** |
| still open | **(0) NEW 2026-10-20, ASKED AND UNANSWERED: keyboard selection of the search dropdown.** The user named it while confirming `D-15` fixed ("the only joke now would be to map the Tab key and/or the Arrow Down Key, if there are some entries to go in the dropdown"). Measured, so the options are not guesses: `QMenu` maps **no key but Escape** (`QMenu.js:262 addEscapeKey`, `:447 onEscapeKey`) — it does no arrow/Tab item navigation for arbitrary `q-item`s; the app's rows are click-only (`SearchBar.vue:18` `@click="selectItem(o)"`, no keydown handler anywhere in `src/**`); `q-select` (Quasar's own keyboard-navigable autocomplete: arrows, Enter, `use-input`) is imported **nowhere** in `src` (grep: 0 hits). So this is **new behaviour, not a defect** — it is a decision, asked as such: hand-rolled `ArrowDown/ArrowUp/Enter` (+ an `active` class on the highlighted row) in `SearchBar`, or Tab **also** entering the list (which costs the app its normal tab order — an accessibility change, not a bug fix), or swap the `q-input`+`q-menu` pair for `q-select`, or park it in P5+ and keep P4 behaviour-preserving. **D-15 CLOSED 2026-10-20** on the user's browser rung (`P4.fix-5` `0d0ddf8` + pair `d053b08`, chain tip `456f3d5a…`): "I type something existing, the list of suggestions is shown and the keyboard focus is lost from the search where I type" → "Ok better now". What that pass did **not** itemise — a pick still closing the dropdown, Esc, click-out, a pick still opening the note/node — is carried into the Stage 6 walk, whose list of **intentional changes is now SIX** (was five). **(1)** **ANSWERED and CLOSED 2026-10-19: the `D-5` walk report** (decision **D19**) — asked 2026-10-18 ("OK"), during `P4.6` ("Ok") and during `P4.7` ("Ok") with **no per-path outcome**, then asked a 4th time and reported per path: **"Row path already tested OK. Checkbox path tested OK"** (22:15). Recorded CLOSED in `P4-LOG.md` §4; the post-walk pair `e5a4427` names its one moved probe as **DATA**; what remains of it is the step-12 re-walk inside Stage 6 (which writes data → another pair, G27). **(2)** ANSWERED, so it is not asked again: the note body saved in the browser at 2026-10-18 ~19:54 came from **another session** (`P4.5b`'s row names it **DATA**; neither the `P4.6` nor the `P4.7` pair moved that probe again). **(3)** the **`P4.7` browser cells 2-7** — the history date cell (in a cell or loose text), ticking a history entry changing the preview **and** a row click still doing so, Close closing, "List Attachments" opening with 2 rows + a row click marking one + `Insert` writing an **IMAGE link for an image and a plain link otherwise**, Day/Night re-theming **both** live editors, `/api/notesHistory/{id}` answering **200 through the Vite proxy** (G44) — came back as one "Ok the bug is fixed" pass, **never cell by cell**, so **Stage 6's per-step walk owes them** (`P4.7`'s pair proves that check wrote **no** data). **(4)** the **tag** `v0.3.0-frontend-split` at the merge (ask first, annotated, on the merge commit). **Closed since this row was last written: D-13** (`P4.7a` `88dda82`, 2026-10-19, closed on the user's one-pass browser rung — `P4-LOG.md` §4) **and D-5** (the 4th ask, 2026-10-19, both paths reported OK — `P4-LOG.md` §4). **No P4 defect is open any more; the open things left in P4 are EVIDENCE gaps, not defects:** the `P4.7` cells 2-7, the Stage 6 22-step per-step walk, and **candidate D-14** (the history date cell renders no `<q-td>`/`<td>`, measured, unfixed). Every line-budget question is **answered and executed** (D20 the two named files, D22 = the `treeOps` split, D23 = the composable split, `P4.6` 249/249/53 and `P4.7` 65/199/154/153 + 183 all inside the budget) — do not re-ask any of them. Outside P4: **R1** OWASP gate 1 (needs `NVD_API_KEY` — never start a keyless NVD download), backend **D3 / D6**, `SECRETS.md` §2 rotation |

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

### E.1 the view COLLAPSE (`P4.8` is DONE and left this section)

> **`P4.5`, `P4.5a`, `P4.5b`, `P4.6`, `P4.7`, `P4.7a` and `P4.8` are DONE and are no longer rows here** — commits
> `6734b28` (the move: the 7 dialogs + 19 handlers + the ONE guard), `0655fd5` (`P4.5a`, D-5's checkbox half) +
> pair `a97cc02`, `8f28fea` (`P4.5b`, the **D23** split) + pair `299b5cc`, `11a4eac` (`P4.6`, the editor) + pair
> `1316bed`, and `4bff192` (`P4.7`, the pure move) + `88dda82` (`P4.7a`, **D-13**) + pair `f398b72`, and
> **`cc7e0b6`** (`P4.8`, the keyboard) + pair **`70ea1d4`**; the record is
> `P4-LOG.md` §1. Their shipped homes: `features/note/**` (`useUnsavedChangesGuard.ts` 82, `noteEditorPort.ts` 41,
> **`useNoteDialogs.ts` 100 = the composer** + `useNoteRenameAndMoveDialogs.ts` 238 +
> `useNoteNewAndDeleteDialogs.ts` 203, `useNoteRowSelection.ts` 124), `features/node/**` (**`useNodeDialogs.ts` 85 =
> the composer** + `useNewNodeDialog.ts` 109 + `useNodeRenameAndDeleteDialogs.ts` 178), **`features/editor/**`
> (`useMarkdownEditor.ts` 249 + `vditorConfig.ts` 249 — `desktopToolbar()` / `mobileToolbar()` + the upload hooks)**
> + `stores/editorStore.ts` 53 (`currentNote` + `contentBaseline`; the live Vditor instance is a ref inside the
> composable), **`features/history/**` (`useHistory.ts` 65 = the view's half + `useHistoryPanel.ts` 199 = the
> dialog's state and its request + `useHistoryPreview.ts` 154 = its own Vditor preview, consuming
> `editorTheme()` + `HistoryDialog.vue` 183 = a renderer) and `features/attachments/**` (`useAttachments.ts` 153 +
> `AttachmentDialog.vue` 97)**, plus **`features/navigation/useShortcuts.ts` 140** (`ShortcutDeps` = `newNote` /
> `deleteNote` / `renameNote` / `saveNote`, `P4.8`), plus `NoteService.saveNote / renameNote / moveNote / notesHistory`.
>
> **What `P4.7` + `P4.7a` + `P4.8` settled, so the collapse can build on it:** the axios gate answers **0 outside
> `src/api`**; `no-explicit-any` is **`error`** and the app has **0** explicit `any`; `Browse.vue` is **953** lines
> and holds **no** history/attachment state **and no keyboard** — only the template, the `setup()` wiring + its
> `return {…}` and the two `formatShortDate` copies `P4.7` kept on purpose; the history dialog's
> `{ deep: true }` watcher is still there (pinned), `P4.fix-1`'s rule intact; **`HistoryDialog` now shares
> `features/editor/vditorConfig.ts`'s `editorTheme()` instead of re-declaring a theme**, and its `historyToolbar()`
> lives in `useHistoryPreview.ts` as data. The two `.vditor--dark` copies `P4.7`'s row named are **dead AND
> redundant** (recorded in `P4-LOG.md` §1 + §4, deliberately not removed — D18 + invisible to every gate, G41).

> The line numbers quoted in the DONE rows now living in `P4-LOG.md` §2 are **stale by design** (`P4.0` re-wrapped
> everything, later steps removed code; `Browse.vue` is **953** lines, not 2 294, not 1 967, not 1 799, not 1 414,
> not 1 037 and not 985). Use them as *what to look for*, never as *where it is* — re-measure on the current tree at
> each step (`P4.1` did: plan 384–700, measured 320–473). The `P4.8` row that used to sit below **was** re-measured
> on the 985-line tree at the `P4.7` close and **was** executed on the 953-line tree (`cc7e0b6`).

> **`P4.8` is DONE — `cc7e0b6` + pair `70ea1d4`, so it is no longer a row here either** (`P4-LOG.md` §1 has the full
> row). What shipped: the three clipboard stubs (`:469-471` + their `:474` comment), `handleKeyDown` (`:492-549`,
> its `clipboardKey` test `:502`, the Alt-only return `:503`, `appHotkey` `:509`, the seven cases, the `else` → `F2`
> tail) and the `removeEventListener` `:552` / `addEventListener` `:558` pair → **`features/navigation/useShortcuts.ts`
> 140**, mounted **once** and called at the **END** of `setup()` — because Vue runs mounted hooks in **registration**
> order and the shipped `onMounted` ran `handleRefresh()` **before** `addEventListener`, so calling it at the top
> would have attached the listener before the tree load. `ShortcutDeps` is the **one named deviation** (the four note
> handlers were reached by closure). **G37 held** (`Alt`-only clipboard test, `!ctrlKey` for AltGr, `Cmd+N`/`Cmd+W`
> still swallowed), **G39's `TS18004` never appeared** (the `return {…}` block still lists `handleCopy,` /
> `handlePaste,` / `handleCut,`, which now come from the destructuring; the three menu thunks are unchanged and stay
> deferred), 25 new tests, the 385 pre-existing ones unchanged, `Browse.vue` **985 → 953**.

| Step | Extract from `Browse.vue` | New home | Watch out for | `any` |
|---|---|---|---|---|
> **THE SUB-CHOICE D24 LEFT OPEN — ANSWERED 2026-10-20: D25 = shape (B) and D26 = boundary ① one `reactive` model prop**
> (see §B; neither is re-openable). The numbers below are what the answer was taken with. Numbers taken at
> `077c369`: **chrome 2-57** = 51 non-empty with comments / 42 without, 3 component opens (`MenuList` ×2, `SearchBar`),
> **10** view bindings (`mobileMenuOpen`, `toggleSidebar`, `modeLabel`, `modelItems`, `toggleAssistant`, `searchQuery`,
> `filteredSuggestions`, `getIcon`, `onAutocompleteSearch`, `onAutocompleteSelect`); **`<DesktopLayout>` 59-80** = 21
> non-empty, **12** bindings; **`<MobileLayout>` 82-100** = 19 non-empty, **13** bindings (the two layouts are **244** /
> **210** — weight may not be pushed into them); **the eleven dialogs 101-164** = 54 non-empty with comments / 41
> without, **11** dialog opens, **39** distinct view bindings; `<style scoped>` 897-953 = 57 lines / 8 rules (the view
> owns ONE dead `.vditor--dark` at `:944`, its twin is `features/history/HistoryDialog.vue:188`); the composable wiring
> the view must still call is **13 destructurings ≈ 81 names** (18 `useLayoutPanels`, 18 `useNoteDialogs`, 14
> `useNodeDialogs`, 8 `useAttachments`, 7 `useMarkdownEditor`, 5 `useSearch`, 4+4 `storeToRefs`, 3 `useHistory`, 3
> `useShortcuts`, 2 `useNoteRowSelection`, 1 `useMenu`, 1 `guard`) + 8 local handlers (`showAboutDialog` 460,
> `showNetworkErrorDialog` 470, `handleRefresh` 493, `loadNodeNodes` 515, `onNodeSelect` 558, `onMoveNoteSelect` 603,
> `formatShortDate` 652 — dead but still returned, `findAndSelectNode` 722). **The arithmetic that makes the boundary
> style a question, not a detail:** passing those names one-per-line keeps the view at ≈ **212** lines (> 200), while
> handing the NEW components one `reactive` model object (reactive unwraps the nested refs on property access, so
> `model.x = $event` still writes through) keeps the layouts' existing prop API intact and lands the view ≈ **192**.
> Three candidate shapes, all measured: **(A)** `BrowseChrome.vue` (10 bindings) + ONE `BrowseDialogs.vue` (39); **(B)**
> dialogs split by feature — note 4 / node 3 / About+NetworkError+History+Attachment 4; **(C)** chrome + BOTH layout
> binding blocks into one new `<BrowseWorkspace>` (10 + 12/13), the eleven dialogs staying in the view. **(B) is CHOSEN 2026-10-20 (D25)**; (A) and (C) were presented and rejected. **D26: ① one
> `reactive` model object (≈ 192), not explicit props (≈ 212 > 200).** Re-measured on the 953-line tree: the eleven dialogs
> are **40** binding sites — note group **15** (108-131), node group **11** (133-150), other group **14** (103-106 + 152-164)
> — against §E.1's **39** "distinct": the difference is `treeData`, shared with both layouts.

| **final, part 1 DONE — `077c369` (`P4.collapse-1`)** | the `git mv` half only | `git mv src/views/Browse.vue src/views/BrowseView.vue` done (route `/browse` unchanged, `router/index.ts:5` + `:26` re-pointed, `name: 'Browse'` → `'BrowseView'`, 14 `?raw` pins + one loop label re-pointed, +18/−18 over 16 files); **the pair is committed separately and is still PENDING** (`logs/msg_p4_collapse1_pair.txt`) | **measured, re-derive at the next step:** 953 lines unchanged; `return {…}` still at **806-892 = 87 lines / 82 entries**; new dist tip `3f58a599…` |
| **final, parts 2+** | `<script setup>` + the new components + the new composables | delete the `return {…}` block — **`806-892` = 87 lines on the 953-line tree** — → `<script setup>` composition only | **G39's `TS18004`**: deleting a handler that is still listed in the returned object. Small commits, `typecheck` after each. **`BrowseView ≤ 200` is the whole remaining gap** from **953**, and the shape is re-measured on the 953 tree: template **`1-165`** (165 lines, chrome `2-57` + `<DesktopLayout>` `63-80` + `<MobileLayout>` `82-100` + the **eleven dialogs `103-164`** (11 opens)) + `<style scoped>` **`897-953`** (57) = **222 > 200 on their own**, so **the collapse must move template blocks out of the view** — while `DesktopLayout.vue` is **244** (6 lines of headroom) and `MobileLayout.vue` **210**, i.e. the weight cannot simply be pushed into them. **Measure which template blocks the layouts own before deciding what the view still renders.** **D24 IS TAKEN (2026-10-19): (a) NEW COMPONENT(S)** — a named exception was offered and REFUSED, so the two candidate blocks (**eleven dialogs 103-164** = 11 opens / 53 non-empty, **chrome 2-57** = 51 non-empty) leave into new component(s) and the ~500 lines of wiring (30 top-level `const`: 13 destructured from stores/composables, 8 handlers defined locally) reach new composables each ≤ 250 — **do not re-ask D24** | → **0** |

**`P4.4`'s brief grew — the four tree defects it owned (D-1 D-7 D-11 D-10) plus the one its own typed model found
(D-12).** All five are closed. The brief (what each defect was and what it required of `treeStore` / `notesStore` /
`treeOps`) is [`P4-LOG.md`](P4-LOG.md) §3 and the closure records are §4. Only two things from that story still
bind the remaining steps: **D21** — a `null`-parent search hit stays **silent** (no Notify, no dialog, no copy) —
and **D18** — a fix never rides inside a refactor commit.

**`P4.5`'s guard design** (verbatim from the resume prompt that preceded it; it **shipped** in `P4.5a` as the
**deferred-write** form — see the `P4.5a` row of `P4-LOG.md` §1 before re-deriving anything from it):

```text
The P4.5 guard design has code evidence already: Quasar's table-row-selection.js builds the rendered selection
as computed(() -> new Set(props.selected.map(getRowKey))) and QTable keeps no selection state of its own, so on
Cancel the previous array can be written back into notesStore.selected and the checkbox really un-ticks; and
QTable.js emits rowClick only - it never toggles selection on a row click - which is why the row path (guarded)
and the checkbox path (@update:selected, unguarded today) are genuinely separate.
```

**What that design became, and what still binds the remaining steps:** the write lives **inside** the guarded
action (`previous` is captured before `guard()` runs), so while the dialog is up the store still holds the old
selection and the table keeps rendering the old tick — **not writing the proposed selection IS the un-tick**
(probe case A). `onDiscardRejected`'s write-back is **belt-and-braces, not the mechanism**: `QTable` keeps no
selection state of its own (probe case E), so the write-back is only what makes the restored tick *render*. An
**empty payload is an un-tick, not an action** — it writes straight through, unguarded. Two consequences bind
`P4.7`: it **must keep `P4.fix-1`'s `{ deep: true }` watcher** (the row **objects**, not the array identity, are
what `HistoryDialog` watches — probe case D), and it must not disturb the content baseline: `P4.6` moved
`currentNote` + `contentBaseline` into `stores/editorStore.ts` and pinned, in
`features/editor/useMarkdownEditor.test.ts`, both the `resetContentBaseline` `true`/`false` arguments and the
`if (resetContentBaseline)` guard — **the baseline may only be re-set on the FIRST build of an editor, or walk
step 12's guard stops firing** (the same rule `P4.fix-2` recorded). `noteEditorPort.ts` is implemented; the
`P4.7` dialogs reach the editor only through that port.

**Per step: gate block + capture pair (header line only) + the `P4-LOG.md` §1 row + the Vitest test for whatever
became pure + a `docs(handoff+plan):` touch every 2–3 steps.**

### E.2 Stage 6 — P4 exit gate (`MASTER_PLAN` §8.3, measured, no pipes)

```bash
# line-count gate (D20): BrowseView <= 200; no NON-TEST source file > 250.
# *.test.ts are excluded by the find - if a test file ever shows up in this output the grep is wrong.
# TODAY (measured 2026-10-19 on the P4.7 tree) the non-test files over 250 are EXACTLY TWO: useSearch.ts 321 and
# useLayoutPanels.ts 266 - the two D20 files accepted BY NAME. HistoryDialog.vue is 183 since P4.7 (its own
# <= 250 target met) and P4.7's new files are 65 / 199 / 154 / 153, all inside. Before P4.5b this grep listed
# five: these plus the two P4.5 composables (useNoteDialogs.ts 393 / useNodeDialogs.ts 262), which D23 answered
# with SPLIT and P4.5b EXECUTED (100 + 238 + 203 and 85 + 109 + 178 - all six inside the budget). treeOps.ts is
# 210 since P4.4d answered D22 with a split; P4.6 came in UNDER the budget (useMarkdownEditor.ts 249,
# vditorConfig.ts 249, editorStore.ts 53) and P4.7 did not touch those two - they are the files with NO headroom.
# Browse.vue is 953 today (985 at P4.7, 1 037 at P4.6, 1 414 at P4.5b): it is the collapse target, not a budget case.
# P4.8's new file is 140 - inside the budget.
# The collapse's own headroom is the open question: template (165) + style (57) = 222 already exceed 200, and
# DesktopLayout.vue is 244 / MobileLayout.vue 210, so the weight has nowhere obvious to go (see E.1's row).
find frontend/notenode-app/src \( -name '*.vue' -o -name '*.ts' \) ! -name '*.test.ts' | xargs wc -l | sort -n | tail -15
# axios gate: only inside src/api/** (since P4.7 the answer is exactly client.ts + client.test.ts)
grep -rn "from 'axios'" frontend/notenode-app/src
# PrimeVue gate (P3's, still must hold; G36: never put the literal pattern in a comment)
grep -rn "pi pi-" frontend/notenode-app/src ; grep -rn "primevue" frontend/notenode-app/src frontend/notenode-app/package.json
# warnings gate
npm run lint >/tmp/lint.txt 2>&1; echo "exit=$?"; tail -3 /tmp/lint.txt     # 0 errors / 0 warnings
npm test ; npm run typecheck ; npm run build ; npm run format:check
# audits, both scopes (owed since P4.7 - nothing was installed there, so no re-audit was run at that step, G30)
npm audit --omit=dev ; npm audit
# G32: the patched vditor css must still be the loaded one
sha256sum frontend/notenode-app/node_modules/vditor/dist/index.css   # 30a06e30fc9bfb..., 48 552 B, 70 callout lines
git diff --stat master p4/split-browse -- backend setup scripts frontend/notenode-app/package-lock.json   # must be EMPTY (G40)
```

**Behaviour gate:** a **second, per-step, evidence-backed** 22-step walk (`ui-walk-…-p4-acceptance.txt`)
against `ui-walk-20261017-p4-pre.txt` → **zero behavioural diff** (that pre-P4 walk is itself the
"v0.1.0-baseline + P3 fixes" reference; do not re-derive its own diff — see `baseline/README.md`).
**Must be run per step with evidence, with Vite up** — the 19 Stage-0 OK cells are a *user batch acceptance*
(see the "Evidence level" section of the walk sheet), so they are not evidence. **Five** named **intentional
changes** to expect instead of regressions: **step 13** twice over - `P4.fix-1` (checkbox **and** row click render
the history preview) **and** `P4.7a` **D-13** (every click route in that table now also **SELECTS** the row it
touched, so the old "unchecking leaves the preview on the entry last rendered" sentence is no longer reachable) -
**step 20** (`P4.fix-2`: the editor follows the active layout), **step 19/20's assistant panel** (`P4.fix-3`: legible
in **both** themes — open the lightbulb in Day **and** Night, desktop **and** mobile), and **step 11** (D-1, expected
to pass for the first time once `P4.4`'s single `treeStore` exists).
**Step 12 must be walked on both paths** (click the row **and** tick the checkbox: since `P4.5a` both feed the
same guard, and a tick now **LOADS** the note — an intentional change, recorded in `smoke-ui.md` step 12, which
retired the old "click the row, not the checkbox" workaround). **D-5's own walk landed 2026-10-19** (both paths
reported OK, pair `e5a4427`), so this is no longer a separate debt — but Stage 6 re-walks step 12 on both paths as
one of its 22 steps, and it still has to Discard + Cancel on each path and un-tick once. Vitest must cover `treeOps`, the
`useSearch` mapping and `vditorConfig` — **all three are in place** (`treeOps.test.ts` 345 + `expandKeys.test.ts`,
`useSearch.test.ts` 733, **`vditorConfig.test.ts` 426 — `P4.6`, both toolbars + the upload hooks pinned as data; it
needs `vi.mock('quasar')`, G49**), and `P4.7` added `useHistory.test.ts` 667 (37 tests, the D-13 routes + the deep
watcher pin) and `useAttachments.test.ts` 406 (25 tests), and `P4.8` added **`useShortcuts.test.ts` 425 (25 tests)**.
**What Stage 6 must additionally cover, because `P4.7`'s
browser check never reported it cell by cell:** the history **date cell** (in a cell or loose text — §F.6 measured
that the slot emits no `<q-td>`/`<td>`, candidate **D-14**), ticking a history entry changing the preview **and** a
row click still doing so, **Close** closing, **"List Attachments"** opening with 2 rows + a row click marking one +
**`Insert`** writing an **IMAGE link for an image and a plain link otherwise**, **Day/Night re-theming BOTH live
editors** (the main one and the history preview), and `/api/notesHistory/{id}` answering **200 through the Vite
proxy** (G44: the proxy prefix is Vite's, `shapes.sh` probes `:8085` directly — the transport half of THAT cell was
measured 2026-10-19 by a Bearer `GET :5173/api/notesHistory/{dba2c8c7…}` → **200**, named in `P4-LOG.md` §1's `P4.8`
row; the rendered half is still the browser's). **And the keyboard, because `P4.8`'s check was one pass and not
per-key itemised:** `Alt+W` save, `Alt+N` / `Alt+D` / `Alt+R` dialogs, `Alt+X` / `Alt+C` / `Alt+V` reaching the app's
clipboard stubs, **`Cmd+X` / `Cmd+C` / `Cmd+V` still working INSIDE the live Vditor editor (G37)**, `AltGr` firing
nothing, `F2` renaming (the 25 unit tests cover the handler's behaviour, not the live wiring).
Then the post-acceptance capture pair (that walk **writes data** → the pair becomes the reference handed to P5;
the **current** reference is the **`P4.8` pair `70ea1d4`**, `auth-shapes-20261019-p4.8-bearer` +
`smoke-20261019-p4.8-anonymous`, whose one moved probe is named DATA with exact arithmetic).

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
#       { plugins: { Lang } }) and await renderToString(app)  -> read the class list out of the HTML string
```

**Recipe fixes found the hard way on `P4.5a` (none of them were in the block above; each one either crashed the run or silently produced a meaningless reading):**
 (1) `document` must carry **`location.href`** — `quasar.client.js:153 getPlatform` runs
 `document.location.href.includes("-extension://")` at import time, a bare stub dies there;
 (2) `window.screen.orientation.addEventListener` must exist (Quasar's `screen` plugin reads it), an empty
 function is enough;
 (3) on **node 24 `globalThis.navigator` is a getter-only accessor** — assigning to it throws, install the stub
 with `Object.defineProperty(globalThis, 'navigator', { value: {…}, configurable: true })`;
 (4) `renderToString` **must be awaited** — otherwise what you grep is a Promise and every count reads 0;
 (5) `plugins: { Lang }` is **required for a table**: `QTable` builds its tick column from
 `$q.lang.table.selectRow` (`quasar.client.js:24858`); `plugins: {}` was enough for `QTree` and gives a table with
 no checkbox column at all (which is how a "0 checkboxes" reading becomes a false result).

(The probe's own numbers from that run are in [`P4-LOG.md`](P4-LOG.md) §6.)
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
| **G47** | A block comment **closes at the first `*/` it contains**, and a glob like `features/*` + `…Dialog.vue` contains one. Such a glob lives only in a `//` line comment, or the header **names** the gotcha instead of quoting the glob (§1 G47 — it cascaded ~40 syntax errors through a file that reads fine at a glance) |
| **G48** | Four test-side traps (non-`async` confirm handlers needing a **macrotask** flush; `patchRow` mutating a shared fixture; no `alert` in the Vitest `node` environment → `vi.stubGlobal`; Pinia's reactive proxies → compare identity through `toRaw`), plus the `new RegExp(literal)` trap: a literal carrying `$` `(` `)` matches **nothing**, so `?raw` source pins count with **`split`** |
| **G49** | In a Vitest **`node`**-environment test, `quasar` resolves to the build where `Notify.install()` never ran: `Notify` exists but **`Notify.create` is `undefined`**, so any test that asserts a Notify copy needs `vi.mock('quasar', …)` supplying a fake `Notify.create` (this is what `vditorConfig.test.ts` does). Same family: a scratch verifier that measures a **string literal as written in the source** reports the **quoted** length, not the **content** length — the four `P4.6` SVG glyphs measured 368 / 2267 / 631 / 634 in the splice scripts and **366 / 2265 / 629 / 632** in content; only the second is comparable across files. Full text in HANDOFF §1.3 |
| **G50** | A `?raw` source pin built from a **bare text needle** is defeated by the shipped header comments that quote the thing they removed: `count(src, 'v-model:selected')` and `count(src, 'notesStore')` counted my own explanations and failed 4 tests on correct files. Needles must be **import-shaped or call-shaped** — `v-model:selected="` → 0, `from '../../stores/` → 0. Same family as G36 (a gate grep must not match its own comment, nor its own assertion). Learned on `P4.7a` |
| **G51** | A snapshot is trustworthy only after `sha256sum -c` **from the REPO ROOT** (a manifest written as `hash *path` needs the `*` stripped before it is re-checked against the working tree, and stderr/STDOUT interleave when the check is piped through `tail`). `cd ../../..` from `frontend/notenode-app` **overshoots out of the repo** — `frontend/notenode-app` → repo root is `../..`; a `P4.7` snapshot's first copy landed in `…/boucaron/logs/` and the stray directory had to be removed |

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
| `P4.5` the 7 dialogs + their handlers + the ONE guard · `P4.5a` **D-5** | `6734b28` · `0655fd5` + pair `a97cc02` | `features/note/**` (`useUnsavedChangesGuard.ts` + `noteEditorPort.ts` + `useNoteDialogs.ts` + `useNoteRowSelection.ts`) · `features/node/**` (`useNodeDialogs.ts`) · `NoteService` note writes — **D-5: both paths fed the guard** (browser evidence **landed 2026-10-19**, both paths reported OK, pair `e5a4427` → **CLOSED**, `P4-LOG.md` §4) |
| `P4.5b` the **D23** split — a composer + two halves per feature | `8f28fea` + pair `299b5cc` | `features/note/useNoteRenameAndMoveDialogs.ts` + `useNoteNewAndDeleteDialogs.ts` + `features/node/useNewNodeDialog.ts` + `useNodeRenameAndDeleteDialogs.ts` (4 new test files, 13 composer pins, `Browse.vue` wiring diff 0) |
| **`P4.6` the editor** — `new Vditor(…)`, the two duplicated toolbars, the save + upload hooks, the content baseline | **`11a4eac`** + pair **`1316bed`** | `features/editor/useMarkdownEditor.ts` 249 + `features/editor/vditorConfig.ts` 249 + `stores/editorStore.ts` 53 + 3 new test files (932 lines); `noteEditorPort.ts` **implemented**; `Browse.vue` 1 414 → **1 037**; `Browse.vue`'s last `axios` import + call site **gone** |
| **`P4.7` (move) + `P4.7a` (D-13)** — the history + attachments panels leave `Browse.vue`; `HistoryDialog` 305 → **183**; the app's last raw-`axios` site and its last explicit `any` both gone; `no-explicit-any` `warn` → **`error`** (D9); a history row click now **SELECTS** | `4bff192` + `88dda82` + pair **`f398b72`** | `features/history/` (`useHistory.ts` 65 + `useHistoryPanel.ts` 199 + `useHistoryPreview.ts` 154, its own Vditor consuming `editorTheme()` + `HistoryDialog.vue` 183 as a renderer) + `features/attachments/` (`useAttachments.ts` 153 + `AttachmentDialog.vue` 97) + `NoteService.notesHistory(string \| null)` + 2 new test files (1 073 lines, 62 tests); `Browse.vue` 1 037 → **985**; dist `bc2bf177…` → `1faa2a8e…` with the A/B re-run; **D-13 CLOSED** on the user's browser rung, and **D-5 CLOSED 2026-10-19** (its own walk report, pair `e5a4427` — `P4-LOG.md` §4) |
| **`P4.8` (the keyboard)** — the three clipboard stubs, the whole `handleKeyDown` switch and the **one** `keydown` listener + its removal leave `Browse.vue`, mounted **once**, called at the **END** of `setup()` so the mount order is the shipped one | `cc7e0b6` + pair **`70ea1d4`** | `features/navigation/useShortcuts.ts` **140** (`ShortcutDeps`: `newNote` / `deleteNote` / `renameNote` — `Alt+R` **and** `F2` — `saveNote`) + `useShortcuts.test.ts` **425 / 25 tests** (behaviour + `preventDefault` + the three stub strings + `AltGr` + `F2` vs `Alt+F2` + the deps order, with `onMounted`/`onUnmounted` captured so the add and the remove are **the same function object**); `Browse.vue` **985 → 953**; gates 0 / 0-0 / 0 / 0 / 0, **23 files / 410 tests** (the 385 pre-existing ones measured unchanged first); dist `1faa2a8e…` → **`1c4730d0…`** with the A/B re-run (the pre-move tree rebuilt to `1faa2a8e…` exactly); **G37 held** on the user's browser pass, **G39's `TS18004` never appeared**, `any` stays **0**, axios outside `src/api` stays **0** |
| **`P4.collapse-1` (the `git mv` half)** | **`077c369`** + pair files `auth-shapes-20261020-p4.collapse1-bearer` + `smoke-20261020-p4.collapse1-anonymous` (**the pair commit is NOT landed yet** — `git add docs/baseline/*p4.collapse1*` + `git commit -F logs/msg_p4_collapse1_pair.txt`) | `src/views/BrowseView.vue` (953 lines, unchanged shape), `router/index.ts` re-pointed, `name: 'Browse'` → `'BrowseView'`, 14 `?raw` pins + 1 loop label re-pointed, +18/−18 over 16 files; gates 0 / 0-0 / 0 / 0 / 0 (23 f / 410 t, no assertion touched); dist `1c4730d0…` → **`3f58a599…`** with the A/B in BOTH directions; both pair diffs **exit 1, ONE hunk, line 1 only**, no probe moved (no walk ran, a rename reaches no request, G44); **no browser pass taken** (nothing rendered differently) |
| the collapse (parts 2+) · Stage 6 · Stage 7 | — | **not done** — §E.1 → §E.4; the component-shape question is **unasked** |

### Still open / still owed (live)

- **D-5 (walk step 12) — CLOSED 2026-10-19, on the 4th ask.** It was the last open defect of P4, and it had been open
on **evidence**, not on code: the code landed in `P4.4` / `P4.5` / `P4.5a`, and what D19 wanted was the walk. What was
reported then, verbatim: **"Row path already tested OK. Checkbox path tested OK"** (2026-10-19 22:15). Its full
closure record is `P4-LOG.md` §4 and its capture pair is `e5a4427`; the walk sheet (`smoke-ui.md` step 12) now names
the report. **Stage 6 still re-walks step 12 on both paths** — that is a step of the acceptance walk, not a defect.
The three code halves that landed:
halves have landed: `P4.4` (`notesStore.selected` + the two `@update:selectedNote` bindings, their pin in
`notesStore.test.ts`), `P4.5` (the three copies of the guard merged into `features/note/useUnsavedChangesGuard.ts`,
which wraps all three open-a-note call sites), `P4.5a` (`@update:selected` bound on both layouts' `<q-table>` →
`onNoteSelected` → `Browse.vue`'s `onTableSelection`, which feeds the same guard and defers the write — `0655fd5`).
`P4.6`, `P4.7` and `P4.7a` changed **no guard code** and none of them closed D-5 (the D-13 fix touches the
**history** table's selection, a different table, and a test asserts the notes table's opposite rule is untouched).
The `smoke-ui.md` step 12 workaround **"click the row, not the checkbox" stays retired**: a tick now LOADS the note
(intentional change, same step), and un-ticking became reachable — `showHistory` returns on an empty selection, so
after an un-tick the History button does nothing until something is selected again. **The rung this closure stands on
(said out loud, G46):** one browser pass by the user, reported **per path** but not per button, no screenshot or
log — the same rung D-1 / D-2 / D-3 / D-4 / D-7 / D-10 / D-12 / D-13 closed on, and **below** the rung Stage 6's
per-step walk reaches. The walk **wrote data**, as warned, and the pair names it: `/notes/sorted` 882 → 1 070 B, key
set identical, a 5th row `afdef08b-1de1-4f81-b971-d678f1c6c7c4` (`empty`, parent `23b05c7f…`, content 2 chars) whose
`notesHistory` rows are INSERT 2026-10-19T22:15:23.835816 (content 0) + UPDATE 22:15:27.024012 (content 2) — **DATA**,
not CODE (G27): nothing in `frontend/**` changed between `75cdd44` and the capture, Vite pid 20100 and backend pid
31268 were not restarted.
- **Every line-budget question is ANSWERED and EXECUTED** — D20 (the two files it named by name: `useSearch.ts` 321,
`useLayoutPanels.ts` 266), D22 (`treeOps.ts` 268 → 210 by SPLIT, `P4.4d`), D23 (`useNoteDialogs.ts` 393 → composer
**100** + **238** + **203**; `useNodeDialogs.ts` 262 → composer **85** + **109** + **178**, `P4.5b`), `P4.6` (249 /
249 / 53, under the budget) and `P4.7` (65 / 199 / 154 / 153 + `HistoryDialog.vue` 305 → **183**, its own ≤ 250
target met). **§E.2's grep now lists exactly TWO over-250 non-test files** plus the 985-line `Browse.vue`, which is
the collapse target. Do not re-ask any of them, and do not "accept by name" as a shortcut.
- **D-13 CLOSED 2026-10-19** (`P4.7a` `88dda82`, on the user's one-pass browser report "Ok the bug is fixed" — the
same rung D-1 / D-2 / D-7 / D-10 / D-12 closed on; `P4-LOG.md` §4). Its report described a "disabled" checkbox that
§F.6 proved does not exist; what was missing was the selection write. **One measured side-finding stayed open as a
candidate, not a defect:** `HistoryDialog`'s `body-cell-createDate` slot renders **no `<q-td>`/`<td>`** (2 `<td>` for
2 rows vs 4 without the slot) — **candidate D-14** if Stage 6's step-13 walk says the date cell looks wrong. The two
`.vditor--dark` copies are **dead AND redundant** (both app copies scoped, vditor's own unscoped rule already sets
`#2f363d`) — **recorded, not fixed** (D18), because CSS is invisible to every gate (G41).
- **CLOSED SINCE THIS ROW WAS LAST WRITTEN: D-5** (walk step 12, 2026-10-19, the 4th ask, both paths reported OK —
`P4-LOG.md` §4). Owed by the **user** now: **(1)** the **`P4.7` browser
cells 2-7**, never reported cell by cell (the history date cell; a history tick changing the preview and a row click
still doing so; Close; "List Attachments" with 2 rows + a row click marking one + `Insert` writing an IMAGE link for
an image and a plain link otherwise; Day/Night re-theming **both** live editors; `/api/notesHistory/{id}` = **200**
through the Vite proxy, G44 — its transport half was measured 2026-10-19 by a Bearer curl through `:5173` → 200) —
**Stage 6's per-step walk covers them**; **(2)** **ANSWERED 2026-10-19 — do not re-ask — the COLLAPSE question:
D24 = (a) NEW COMPONENT(S)**, the named exception offered and REFUSED (the numbers it was asked with: template 165 +
style 57 = 222, `DesktopLayout.vue` 244 / `MobileLayout.vue` 210);
**(3)** the **tag**
`v0.3.0-frontend-split` at Stage 7 (ask first, annotated, on the merge commit); **(4)** the Stage 6 acceptance walk
itself — per step, with evidence, Vite up, expecting the **five** named intentional changes (steps 11, 13 twice —
`P4.fix-1` and `P4.7a` D-13 — 20, 19–20 assistant panel) **and step 12 on both paths**, **and the keyboard** (`Alt+W`,
`Alt+N/D/R/X/C/V`, `Cmd+X/C/V` inside the editor, `AltGr`, `F2`) because `P4.8`'s own check was one pass. **Answered,
do not re-ask:**
the `D-5` walk report (CLOSED 2026-10-19, both paths reported OK, pair `e5a4427`), the **`P4.8` shortcut check**
("Tests ok for the shortcuts commit", 2026-10-19, one pass),
what saved a note body at 2026-10-18 ~19:54 (another session), and everything `P4.6`'s / `P4.7`'s / `P4.8`'s capture
pairs already name as DATA. Then, outside P4: **R1** OWASP gate 1 (needs `NVD_API_KEY`), backend **D3 / D6**,
`SECRETS.md` §2 rotation.
- Not evidence yet: the Stage-0 "19 OK" batch, the `P4.1` / `P4.2` user passes, the five `P4.4` checks above, the
`P4.6` browser check (reported OK, not itemised) and the `P4.7` / `P4.7a` browser pass (one pass, "Ok the bug is
fixed", no per-cell outcome) → **Stage 6 must be per-step with evidence**.

---

## J. Resume prompt (the one to paste)

```text
Read docs/P4-PLAN.md (live work sheet) + docs/P4-LOG.md (DONE record). Re-measure anything time-sensitive (G40),
re-read scripts/stack.sh status.

STATE: branch `p4/split-browse`, tree clean (`docs/P4-PLAN.md` is DIRTY on purpose — it holds the `P4.collapse-1` records:
commit IT first as `docs(handoff+plan): P4.collapse-1 recorded ...` , G43: `head -1` a `logs/` message file, check non-ASCII
survived; no capture pair for a docs-only commit). Count with `git log --oneline v0.2.1..HEAD` (**84** at `d053b08`). HEAD =
d053b08 test(baseline): P4.fix-5 capture pair (code 0d0ddf8 before it, docs b4b8f49 before that); tree clean.
**DONE, not pending: the collapse-1 pair (8c0ce09) AND the P4.fix-5 pair are both committed** (docs/baseline/
auth-shapes-20261020-p4.collapse1-bearer.txt + smoke-20261020-p4.collapse1-anonymous.txt, and
auth-shapes-20261020-p4.fix5-bearer.txt + smoke-20261020-p4.fix5-anonymous.txt; each pair measured exit 1, ONE hunk,
the header line only, no probe moved). Gates 0 / 0-0 / 0 / 0 / 0, **23 files / 412 tests** (410 before `P4.fix-5`, +2); dist tip
456f3d5a3dcc232fab39b6ccecbff0e99181cc3e364012054981f649b0de2818 (from frontend/notenode-app, G42; A/B both ways: the
fix stashed rebuilt to 3f58a599... exactly, restored rebuilt to 456f3d5a... again). Stack re-read 2026-10-20 (scripts/stack.sh start ran; everything except Postgres was DOWN): PG 7460 :5432 - MinIO 17484
:9000 - Keycloak 10696 :8081 - backend 14436 :8085 (Started CoreApplication in 3.656 s, /api/check-auth -> 401; NEVER restart) - Vite 10584 :5173 (pid churns: re-read, re-probe / -> 200 and
/api/check-auth with Accept: application/json -> 401; stop it before any npm install/uninstall/ci, G30) - :8080 foreign
19180 (G3). axios outside src/api 0; explicit any 0; over-250 non-test = 2 (useSearch.ts 321, useLayoutPanels.ts 266,
both D20) + BrowseView.vue 953 = the collapse target. npm audit BOTH scopes still owed at Stage 6. No P4 defect open
(D-5 CLOSED pair e5a4427, D-13 CLOSED 88dda82); open things are EVIDENCE gaps (P4.7 cells 2-7, Stage 6's per-step
22-step walk, the keyboard pass) + candidate D-14.

NEXT: the rest of the COLLAPSE. D24 = (a) NEW COMPONENT(S) is TAKEN (a named exception was offered and REFUSED - do
not re-ask, do not accept anything "by name"). **ANSWERED 2026-10-20 - DO NOT RE-ASK. D25 = shape (B)**: chrome -> BrowseChrome.vue (10 bindings); the eleven dialogs
split BY FEATURE into BrowseNoteDialogs.vue (15 bindings, template 108-131), BrowseNodeDialogs.vue (11, 133-150),
BrowseOtherDialogs.vue (14, 103-106 + 152-164). **D26 = boundary (1): ONE reactive MODEL PROP** - a named exported type
(e.g. BrowseModel) built by one composable <= 250, a facade over the existing stores/composables, no new refs, no second
source of truth; view ~192 <= 200. Shapes (A) and (C) and explicit props (~212) were presented and rejected, so the first
code step is the model facade, then the four components, then a G50 test pair for each. Then, in order: delete the return {...}
block (806-892 = 87 lines / 82 entries) -> <script setup> (G39 TS18004 lives exactly there; drop names the template
truly does not bind - formatShortDate 652, closeDialogHistory, newNoteInput - or eslint no-unused-vars fires), move the
template weight out, move the wiring (13 destructurings ~81 names + 8 local handlers) into new composables each <= 250.
Do NOT push weight into DesktopLayout.vue 244 / MobileLayout.vue 210. The 57-line scoped style block (8 rules; ONE dead
.vditor--dark at :944, twin at features/history/HistoryDialog.vue:188) is NOT cleaned in the collapse (D18, G41) but
rules must TRAVEL with the markup they can actually match (button{} matches q-btn roots in the chrome;
:deep(.q-item__section--side > .q-icon) reaches MenuList; p{}/.header-image/.my-app-dark/.my-app-day/.vditor--dark are
dead here). Small commits, typecheck after each, new components need tests (G50: import-shaped/call-shaped needles,
count with split, slice blocks). **Get the browser check BEFORE committing each structural commit** (this governs every
remaining step), then the capture pair (diff vs the p4.collapse1 pair: pass = exit 1 ONE hunk line 1 only; a moved
probe is DATA, G27), then code commit, then pair commit, then P4-LOG section 1 row + section 5 link (re-run the A/B),
then P4-PLAN / HANDOFF updates.
Then Stage 6 (E.2 greps, five gates, npm audit both scopes, G32 30a06e30... 48 552 B 70 callout lines, scope proof,
per-step evidence-backed 22-step walk vs ui-walk-20261017-p4-pre.txt expecting FIVE intentional changes - step 11, step
13 TWICE (P4.fix-1 + P4.7a D-13), step 20, the 19/20 assistant panel - step 12 on BOTH paths, the P4.7 cells 2-7, and
the keyboard: Alt+W, Alt+N/D/R/X/C/V, Cmd+X/C/V inside the editor (G37), AltGr, F2) -> fresh pair = the P5 reference.
Then Stage 7 (docs commit first, git merge-tree --write-tree --messages master p4/split-browse, checkout master &&
merge --no-ff -F logs/msg_p4merge.txt, diff --stat empty, ls-files --eol, re-measure every gate + post-merge pair, THEN
ASK about tag v0.3.0-frontend-split: annotated, ON the merge commit, message naming R1 OWASP/NVD, D3/D6/D11,
SECRETS.md 2, P4.9, P5, candidate D-14 and the Stage 6 evidence gaps - NOT D-5, NOT D-13). Then Stage 8
p4.9/typescript7-strict, own branch, AFTER the merge. Order fixed (MASTER_PLAN 8.2).

ASK (never answer): the BROWSER CHECK owed BEFORE each remaining structural commit (Vite 10584 :5173 and backend 14436
:8085 are UP now, so it is doable immediately); the P4.7 browser
cells 2-7 one cell per question; the Stage 6 22-step walk, per step; at Stage 7 the tag. **ANSWERED, do not re-ask: the
component shape (D25 = B) and the boundary style (D26 = one reactive model).** Do NOT re-ask D24, D25, D26, D-5, D-13, D20, D21, D22, D23, D19, D16-D18,
D8-D12/D12b, D4, any budget question, the 19:54 write, the afdef08b/5986ccb9 writes. Outside P4: R1 OWASP (needs
NVD_API_KEY, never a keyless NVD download), backend D3/D6, SECRETS.md 2. Never delete node
c0b38e2c-b7fb-49f9-a55d-68e876a00d2a or note dba2c8c7-367e-4f2e-89e0-5cadc7988825; never restart the backend.
```
