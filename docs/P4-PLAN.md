# P4 — split `Browse.vue`: the working plan (condensed 2026-10-18, second pass)

> **Live work sheet for P4 — everything in here is still to do or still binding.** Condensed twice on 2026-10-18:
> first 900 → 294 lines (`git show a7202c3:docs/P4-PLAN.md` = before that pass), then the DONE half was **moved,
> not deleted**, to [`P4-LOG.md`](P4-LOG.md) — the running log (§1), the phase paragraph (§0), what the plan asked
> for vs what shipped (§2), the `P4.4` tree-defect brief (§3), the closed defects (§4), the dist hash chain (§5),
> what the §F.6 render probe proved (§6) and the measurement history that used to sit in §A (§7). The version
> before this move is `git show d4b5721:docs/P4-PLAN.md` (also git-ignored `logs/P4-PLAN.precondense-20261018b.md`);
> the move ledger is [`PHASE_RECORDS.md`](PHASE_RECORDS.md) §2.
> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) + §1 (all gotchas G1–G49), [baseline/smoke-ui.md](baseline/smoke-ui.md)
> (the 22-step walk), [baseline/diff-20261017-p2-verification.txt](baseline/diff-20261017-p2-verification.txt)
> (7 P2-era checkpoints) + `diff-20261017-p3-verification.txt` §5 (7 P3 click-throughs).

**Resume point: `P4.7`** — the **history + attachments** panels leave `Browse.vue`: `handleHistory` (`:505`),
`showHistory` (`:723`), `closeDialogHistory` (`:737`), `attachmentDialogVisible` (`:773`),
`showAttachmentDialog` (`:774` — its `catch (error: any)` at **`:784` is the last `any` in the app**),
`onRowAttachmentClick`, `insertDialogAttachment` (`:799`), `closeDialogAttachment` and the
`attachments` (`:413`) / `selectedAttachment` (`:414`) / `attachmentsColumns` (`:435`) state →
`features/history/` + `features/attachments/`. `HistoryDialog.vue` **305 → ≤ 250**; it owns **the app's last raw
`axios` site** (import `:49`, call site `:131`) — clearing it is what makes the §E.2 axios gate answer **0**
outside `src/api` — it **MUST keep `P4.fix-1`'s `{ deep: true }` watcher**, it **must consume
`features/editor/vditorConfig.ts`** rather than re-declare a Vditor setup, and its commit flips
`@typescript-eslint/no-explicit-any` `warn` → **`error`** (D9). Everything through **`P4.6`** is committed and the
tree is clean: Stages 0 · 1 · 2 · 3 · 3b · 4 (`P4.0` `P4.0b` `P4.0c` `P4.0d` `P4.0e`), `P4.1`, `P4.2`,
`P4.fix-1/2/3`, `P4.3` + `P4.3a` (D-6) + `P4.3b` (D-8), `P4.fix-4` (D-9), `P4.4` + `P4.4a` (D-7) + `P4.4b` (D-10)
+ `P4.4c` (D-12) + `P4.4d` (**D22**), `P4.4`'s five browser checks (closed **D-1 D-7 D-10 D-12**, re-checked
**D-9**), `P4.5` `6734b28` + `P4.5a` `0655fd5` + pair `a97cc02`, `P4.5b` `8f28fea` + pair `299b5cc`, and
**`P4.6` `11a4eac` + pair `1316bed`** (the editor → `features/editor/useMarkdownEditor.ts` 249 +
`vditorConfig.ts` 249 + `stores/editorStore.ts` 53; `noteEditorPort.ts` implemented; `Browse.vue`'s last `axios`
import + call site removed; `Browse.vue` 1 414 → **1 037**). One-line index in §I below; the full record is
[`P4-LOG.md`](P4-LOG.md) §0–§1.
**D-5 is NOT CLOSED.** All three of its code halves have landed (`P4.4` the store + bindings, `P4.5` the merged
guard, `P4.5a` the checkbox path fed by `@update:selected` on both layouts), but **D19** requires walk step 12 in
the browser on **both** paths. The user was asked again during `P4.6` and the answer came back **"Ok" with no
per-path outcome**, so `P4-LOG.md` §1 still records it as "both paths fed the guard, browser evidence pending".
(**D-11** stays closed on code evidence because **D21** decided it stays silent.)
**Remaining: `P4.7` → `P4.8` → the view collapse → Stage 6 exit gate → Stage 7 merge (+ ask about the tag) →
Stage 8 (TS 7, own branch, after the merge).**
**Three things are owed by the user, and the agent does not answer any of them:** **(1)** the **`D-5` walk
report** — asked twice, answered "OK" / "Ok" both times with **no per-path result**, so `D-5` stays open and the
walk must be re-asked **for its OUTCOME, not for permission** (row click + checkbox tick, Discard + Cancel on
each, plus an un-tick, plus the 7 dialogs and History after a row click — and a fresh capture pair after it, G27);
**(2)** **what saved a note body in the browser at 2026-10-18 ~19:54** (see §B "still open"); **(3)** the **tag**
`v0.3.0-frontend-split` at Stage 7.

---

## A. Now (measured 2026-10-18, gates re-run without pipes)

| Item | Value |
|---|---|
| Branch | **`p4/split-browse`** (cut from the `master` tip `f1c163d`, stayed on ever since — G25), tree **clean**, one worktree, **no remote**, nothing ever pushed |
| Phase boundary | annotated tag **`v0.2.1` → `1d8cecb`** (P3 `--no-ff` merge). Post-tag commits: **count with `git log --oneline v0.2.1..HEAD` (G40), never quote a number from a doc** |
| Other tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4`; **no tag** for the P1.1 graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| Stack (`scripts/stack.sh status` — re-read it, never trust a recorded pid) | Re-read again at the `P4.6` close: PG 16.8 :5432 (7448) · MinIO :9000 (24984) · Keycloak :8081 (23732) · **backend :8085 (31268, Boot 4.1.1 / Tomcat 11.0.27 — the same process every 20261017 AND 20261018 capture was taken on, never restarted; do not restart it)** · **Vite :5173 UP** (pid churns every session — re-read it, re-probed: `/` **200** and `GET :5173/api/check-auth` with `Accept: application/json` → **401**, so the proxy is intact; stop it before any `npm install/uninstall/ci`, G30) · :8080 foreign (leave alone, G3) |
| Gates (today, no pipes) | typecheck **0** · lint **0 errors / 1 `any` warning** (the one survivor: **`Browse.vue:784`** `catch (error: any)` in `showAttachmentDialog`, owned by **`P4.7`** — `P4.5` measured it at `:1140`, `P4.5a` at `:1143`, `P4.5b` at `:1151`, `P4.6` at **`:784`** because the file lost 377 lines: pure drift, G40) · build **0** · format:check **0** · `npm test` **0** (**20 files / 322 tests**; was 9f/168t at `P4.4d`, 12f/245t at `P4.5`, 13f/265t at `P4.5a`, 17f/270t at `P4.5b` — `P4.6` added 3 files / +52 tests: `vditorConfig.test.ts` 426, `useMarkdownEditor.test.ts` 268, `editorStore.test.ts` 138) · `npm audit --omit=dev` **0** + full **6 HIGH** (`braces@3.0.3`, no fixed release — **D11 accepted**, re-check at P6) — **not re-run for `P4.6`**: no dependency changed, nothing was installed (G30); it is owed at Stage 6 |
| dist tree hash chain (from `frontend/notenode-app`, G42) | chain tip **`5d87ebf2032e5d32`** (`P4.6`, full `5d87ebf2032e5d32e87cffca2fb06dfd596211937d887d57533e363fad50c500`; before it `a385be0389558ffc` = `P4.5b`, `d9a40b6d5cfb842f` = `P4.5a`, `94a80b747511c481` = the `P4.5` move-half tree, `136024f336ef00b3` = `P4.4d`). The tip **moved on `P4.6` too, as expected** (G41: three modules entered the graph — `useMarkdownEditor.ts`, `vditorConfig.ts`, `editorStore.ts` — while `Browse.vue` shrank by 377 lines): same 7 assets, `index-2IBk2TT2.js` 775 094 B → **`index-BgyQ10TK.js` 773 034 B**, CSS chunk re-emitted at the **same length under a new name** (`index-CMKbntHZ.css` → `index-D1m1ZpFp.css`, 256 590 B) — **no claim of byte-identical CSS is made**. **No A/B was re-run for this link** and the reason is stated in `P4-LOG.md` §5: an A/B is owed when a delta must be *attributed*; the next one is due the moment a step changes the **dependency** graph. Full chain + the `P4.0` era boundary (`013c105859cc16bd` before / `dcbd16ce10f1ac80` after — **never compare across it**): [`P4-LOG.md`](P4-LOG.md) §5. Append one link per step, always from `frontend/notenode-app` |
| `Browse.vue` | **1 037** lines (started 2 294; 1 799 at `P4.4d`; `P4.5` → 1 402; `P4.5a` → 1 406; `P4.5b` → 1 414 (+8 **comments only**); **`P4.6` → 1 037**, −377 = the largest single drop of the phase). What is still in it: the template, the `setup()` wiring + its `return {…}`, the Alt+W shortcut (`P4.8`'s) and the history/attachment handlers + the attachment state (`P4.7`'s). Next biggest **non-test**: `features/search/useSearch.ts` **321** (D20 by name), `components/HistoryDialog.vue` **305** (must land ≤ 250 in `P4.7`), `features/navigation/useLayoutPanels.ts` **266** (D20 by name), `features/editor/useMarkdownEditor.ts` **249** (NEW), `features/editor/vditorConfig.ts` **249** (NEW), `components/DesktopLayout.vue` 244, `features/note/useNoteRenameAndMoveDialogs.ts` 238, `features/tree/treeOps.ts` 210, `components/MobileLayout.vue` 210, `features/ui/useMenu.ts` 207, `features/note/useNoteNewAndDeleteDialogs.ts` 203, `views/HelpPage.vue` 178, `features/node/useNodeRenameAndDeleteDialogs.ts` 178, `stores/treeStore.ts` 151, `features/note/useNoteRowSelection.ts` 124, `features/node/useNewNodeDialog.ts` 109, `features/note/useNoteDialogs.ts` 100 (the composer), `features/node/useNodeDialogs.ts` 85 (the composer), `features/note/useUnsavedChangesGuard.ts` 82, `features/tree/expandKeys.ts` 80, `components/AttachmentDialog.vue` 97, `features/note/noteEditorPort.ts` 41, `stores/editorStore.ts` **53** (NEW). Biggest **test** files (D20: exempt): `useSearch.test.ts` **733**, `treeStore.test.ts` 531, `useNoteRenameAndMoveDialogs.test.ts` 476, `useNoteRowSelection.test.ts` 467, **`vditorConfig.test.ts` 426** (NEW), `useNoteNewAndDeleteDialogs.test.ts` 399, `treeOps.test.ts` 345, `notesStore.test.ts` 310, `client.test.ts` **301**; the other 11 are ≤ 288, among them **`useMarkdownEditor.test.ts` 268** and **`editorStore.test.ts` 138** (both NEW). Every move that produced these numbers is a row of `P4-LOG.md` §1 |
| line-count budget | **DECIDED (D20)**: the ≤ 250 budget is **non-test source only** (`*.test.ts` exempt). Accepted **by name** under D20, no split owed: `useSearch.ts` **321** (336 at `P4.4d`) and `useLayoutPanels.ts` **266**. `treeOps.ts` is 210 because **D22** answered "split, not accept" (`P4.4d`). `HistoryDialog.vue` **305** carries its **own** ≤ 250 target owned by `P4.7`. **`P4.5`'s two over-budget composables — ANSWERED by D23 (option (b) = SPLIT) and EXECUTED as `P4.5b`**: `useNoteDialogs.ts` 393 → a 100-line composer + `useNoteRenameAndMoveDialogs.ts` 238 + `useNoteNewAndDeleteDialogs.ts` 203; `useNodeDialogs.ts` 262 → an 85-line composer + `useNewNodeDialog.ts` 109 + `useNodeRenameAndDeleteDialogs.ts` 178. **`P4.6` came in under the budget on purpose**: `useMarkdownEditor.ts` **249** and `vditorConfig.ts` **249**, both built by asserted line-range cuts whose doc blocks were trimmed to fit — they are now the two files closest to the ceiling, so `P4.7` must not "borrow" from them. **The §E.2 grep still lists THREE over-250 non-test files** (`useSearch.ts` 321, `useLayoutPanels.ts` 266, `HistoryDialog.vue` 305) instead of five. The gate itself is still real: `BrowseView ≤ 200`, every other non-test file ≤ 250 |
| axios outside `src/api` | **1 import left outside `src/api`, 1 call site**: `HistoryDialog.vue` import **`:49`** + its call site **`:131`** (**`P4.7`'s**). `P4.6` removed `Browse.vue`'s last import (`:235`) and its last call site (`:1023`, the editor save) — the save now goes through `NoteService.saveNote` on the shared `apiClient`. `client.test.ts` composes **12** URIs — the count did **not** grow, because `NoteService.saveNote` has been in that list since `P4.5`: `P4.6` added no request, it removed a raw call site — and the test names exactly what is left: `src/api/**` + `HistoryDialog.vue` (`P4.7`); its axios-count is measured over **11** sources (`:293`) and answers **1** (`:294`), with the survivor named. Earlier removals: `P4.5` the four note-dialog write sites (`POST /notes` ×2, `PATCH /notes/{id}/rename`, `PATCH /notes/{id}/move/{parentId}`), `P4.6` `POST /notes` from the save path. Gate proof at the end unchanged: `grep -rn "from 'axios'" src` → only `src/api/*` (it also lists `client.test.ts`, allowed: the gate is matched by its own test file, and that file builds the literals from pieces — G36). Earlier steps' contributions: `P4-LOG.md` §7 |
| `any` warnings (**1** left) | **`Browse.vue:784`** `catch (error: any)` in `showAttachmentDialog` — owned by **`P4.7`**, whose commit flips `@typescript-eslint/no-explicit-any` `warn` → **`error`** and fixes the stale "SearchBar ×2" comment in `eslint.config.mjs` (it is ×3) — **D9**. Cleared by `P4.5`: `loadRowContent (rowData: any)` and the dialogs' `catch (error: any)` pair. Count 28 → 22 (`P4.3`) → 3 (`P4.4`) → **1** (`P4.5`), and it has stayed **1** through `P4.5a` / `P4.5b` / `P4.6` — the line number moved `:1140` → `:1143` → `:1151` → **`:784`** purely because the file grew and then lost 377 lines (G40). `P4.6` deliberately did **not** clear it (it is `P4.7`'s: it sits in the attachment dialog `P4.7` owns). Who cleared what: `P4-LOG.md` §7 |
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
| **D19** | **D-5 = record and defer, do NOT hot-fix it** | `P4.4` owned the notes-selection wiring, `P4.5` owned `useUnsavedChangesGuard()`, `P4.5a` fed the checkbox path (`0655fd5`) — the code half is DONE and this decision is **not re-opened**. The workaround "click the row, not the checkbox" is **retired** (`smoke-ui.md` step 12): **a tick now LOADS the note.** What D19 still demands is the **walk**: step 12 on **both** paths, Discard and Cancel on each, before D-5 may be called CLOSED |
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
| still open | **(1)** the **`D-5` walk report** (decision **D19**): asked 2026-10-18, answered **"OK"**; asked again during `P4.6`, answered **"Ok"** — **both times no per-path outcome was reported**, so `P4-LOG.md` §1 keeps "both paths fed the guard, browser evidence pending" and the next ask must request the **RESULT row by row** (then a fresh capture pair: the walk writes data, G27). **(2)** still unanswered, from the `P4.5b` capture pair: what **saved a note body in the browser at 2026-10-18 ~19:54** (note `8e72362d…` / `test`, `content` 7 → 9 chars) — the Bearer `/notes/sorted` probe moved because of it (DATA, G27); `P4.6`'s pair did **not** move it again, so the write is already baked into the current reference. Ask what ran; if it was the `D-5` walk, its report is owed too. **(3)** a new one, from the `P4.6` capture pair: the Bearer **`/attachments/list`** probe moved 218 → 450 B because the `P4.6` browser check **uploaded an attachment** (`CC3D_ToolpathHierarchyNew.png`, 626 503 B, 20:58:41Z) — named **DATA** in `1316bed`, no question needed, but it is worth knowing that the reference chain now contains **2** attachment rows. **(4)** the **tag** `v0.3.0-frontend-split` at the merge (ask first, annotated, on the merge commit). **The budget question is ANSWERED (D23 = split) AND EXECUTED (`P4.5b`).** So are **D20** (the two files it named by name), **D21** (D-11 stays silent), **D22** (the `treeOps.ts` split, executed as `P4.4d`) and `P4.6`'s shape (it came in **under** the ≤ 250 budget at 249 / 249 / 53, so it raised no question). Outside P4: **R1** OWASP gate 1 (needs `NVD_API_KEY` — never start a keyless NVD download), backend **D3 / D6**, `SECRETS.md` §2 rotation |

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

### E.1 `P4.7 … P4.8` the last two extractions + the view collapse

> **`P4.5`, `P4.5a`, `P4.5b` and `P4.6` are DONE and are no longer rows here** — commits `6734b28` (the move: the 7
> dialogs + 19 handlers + the ONE guard), `0655fd5` (`P4.5a`, D-5's checkbox half) + pair `a97cc02`, `8f28fea`
> (`P4.5b`, the **D23** split) + pair `299b5cc`, and `11a4eac` (`P4.6`, the editor) + pair `1316bed`; the record is
> `P4-LOG.md` §1. Their shipped homes: `features/note/**` (`useUnsavedChangesGuard.ts` 82, `noteEditorPort.ts` 41,
> **`useNoteDialogs.ts` 100 = the composer** + `useNoteRenameAndMoveDialogs.ts` 238 +
> `useNoteNewAndDeleteDialogs.ts` 203, `useNoteRowSelection.ts` 124), `features/node/**` (**`useNodeDialogs.ts` 85 =
> the composer** + `useNewNodeDialog.ts` 109 + `useNodeRenameAndDeleteDialogs.ts` 178), **`features/editor/**`
> (`useMarkdownEditor.ts` 249 + `vditorConfig.ts` 249 — `desktopToolbar()` / `mobileToolbar()` + the upload hooks)
> + `stores/editorStore.ts` 53** (`currentNote` + `contentBaseline`; the live Vditor instance is a ref inside the
> composable), plus `NoteService.saveNote / renameNote / moveNote`.
>
> **What `P4.6` settled, so `P4.7` can build on it:** the app has **one** Vditor-building module
> (`features/editor/useMarkdownEditor.ts`) and **one** toolbar/upload configuration
> (`features/editor/vditorConfig.ts`) — `HistoryDialog.vue`, which owns its own Vditor instance, must now
> **consume `vditorConfig.ts`** instead of re-declaring toolbars/dark CSS; and `Browse.vue` has **no `axios` at
> all**, so after `P4.7` the axios gate answers 0 outside `src/api`.

> The line numbers quoted in the DONE rows now living in `P4-LOG.md` §2 are **stale by design** (`P4.0` re-wrapped
> everything, later steps removed code; `Browse.vue` is **1 414** lines, not 2 294, not 1 967 and not 1 799). Use
> them as *what to look for*, never as *where it is* — re-measure on the current tree at each step (`P4.1` did:
> plan 384–700, measured 320–473).

> The line numbers quoted in the DONE rows now living in `P4-LOG.md` §2 are **stale by design** (`P4.0` re-wrapped
> everything, later steps removed code; `Browse.vue` is **1 037** lines, not 2 294, not 1 967, not 1 799 and not
> 1 414). Use them as *what to look for*, never as *where it is* — re-measure on the current tree at each step
> (`P4.1` did: plan 384–700, measured 320–473). The numbers in the `P4.7` row below **were** measured on the
> `P4.6` tree, and re-measure them again before cutting (G40).

| Step | Extract from `Browse.vue` | New home | Watch out for | `any` |
|---|---|---|---|---|
| **P4.7** | measured on the `P4.6` tree: `handleHistory` `:505`, `historyDialogVisible` `:722`, `showHistory` `:723`, `closeDialogHistory` `:737`, `attachmentDialogVisible` `:773`, `showAttachmentDialog` `:774` (**its `catch (error: any)` is `:784`**), `onRowAttachmentClick`, `insertDialogAttachment` `:799`, `closeDialogAttachment`, plus the attachment state `attachments` `:413` / `selectedAttachment` `:414` / `attachmentsColumns` `:435-…` (a ~25-line `QTableColumn[]` living in the view) and the two dialog imports `:251-252` | `features/history/` + `features/attachments/` (dialogs exist at **305** / **97** lines) | `HistoryDialog` **owns its own Vditor instance** → it must **consume `features/editor/vditorConfig.ts`** (`P4.6` created it); its dark CSS duplicates `Browse`'s; **305 → ≤ 250 lines**; **it MUST carry the `P4.fix-1` deep watcher** (`deep: true` is load-bearing: QTable mutates `selected` in place and re-emits the same reference) — dropping it silently re-opens D-2 and a test asserts it is there; it is the **last raw-axios site** (`HistoryDialog.vue:49` + `:131`, `GET /api/notesHistory/{id}`) so moving it onto `NoteService` is what makes the Stage-6 axios gate answer 0 outside `src/api`; **this is also the commit that flips `@typescript-eslint/no-explicit-any` `warn` → `error` and fixes the stale "SearchBar ×2" comment in `eslint.config.mjs` (D9)** — do it in this commit, not in the collapse | **1 → 0** (the whole app: `Browse.vue:784` + nothing else) |
| **P4.8** | `handleKeyDown` (`:510`) + the `addEventListener('keydown')` in `onMounted` (`:576`) + its `removeEventListener` (`:570`) + the `handleCut/Copy/Paste` stubs (`:485-487`) | `features/navigation/useShortcuts.ts`, mounted **once** in the view | **G37 must not regress**: clipboard keys are **Alt-only** (`if (clipboardKey && !event.altKey) return;`), `ctrlKey` stays out of the hotkey test (AltGr = ctrl+alt), `Cmd+W`/`Cmd+N` stay swallowed on purpose, no double-registration on HMR | 1–2 (re-measure: the app currently has **1**, and it is `P4.7`'s) |
| **final** | collapse the view | `git mv src/views/Browse.vue src/views/BrowseView.vue` (route `/browse` unchanged) + delete the ~60-line `return {…}` → `<script setup>` composition only | **G39's `TS18004`**: deleting a handler that is still listed in the returned object. Small commits, `typecheck` after each. `P4.6` already removed 377 lines, so **`BrowseView ≤ 200` is now the whole remaining gap** from 1 037 → the collapse has to remove the wiring **and** the template weight: measure which template blocks the layouts own before deciding what the view still renders | → **0** |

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
# TODAY (measured on the P4.6 tree) the non-test files over 250 are EXACTLY THREE: useSearch.ts 321 and
# useLayoutPanels.ts 266 (the two D20 accepted by NAME), HistoryDialog.vue 305 (its own <= 250 target, owned by
# P4.7 -> with P4.7 done this grep must list TWO). Before P4.5b it listed five: the same three plus the two P4.5
# composables (useNoteDialogs.ts 393 / useNodeDialogs.ts 262), which D23 answered with SPLIT and P4.5b EXECUTED
# (100 + 238 + 203 and 85 + 109 + 178 - all six inside the budget). treeOps.ts is 210 since P4.4d answered D22
# with a split; P4.6 came in UNDER the budget (useMarkdownEditor.ts 249, vditorConfig.ts 249, editorStore.ts 53),
# so nothing was added to this list - and those two 249-line files are now the ones with no headroom: P4.7 may
# move code INTO features/history/ and features/attachments/, not into them.
# Browse.vue is 1 037 today (was 1 414): it is the collapse target, not a budget case.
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
**Step 12 must be walked on both paths** (click the row **and** tick the checkbox: since `P4.5a` both feed the
same guard, and a tick now **LOADS** the note — an intentional change, recorded in `smoke-ui.md` step 12, which
retired the old "click the row, not the checkbox" workaround). That walk is **already owed for D-5** (D19) and is
not waiting for Stage 6: Discard + Cancel on each path, plus an un-tick. Vitest must cover `treeOps`, the
`useSearch` mapping and `vditorConfig` — **`vditorConfig` is DONE (`P4.6`, `vditorConfig.test.ts` 426 lines,
both toolbars + the upload hooks pinned as data; it needs `vi.mock('quasar')`, G49)**, so what is left of that
list is the `treeOps` / `expandKeys` and `useSearch` mapping pins, which are also already in place.
Then the post-acceptance capture pair (that walk **writes data** → the pair becomes the reference handed to P5;
the **current** reference is the `P4.6` pair `1316bed`).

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
| `P4.5` the 7 dialogs + their handlers + the ONE guard · `P4.5a` **D-5** | `6734b28` · `0655fd5` + pair `a97cc02` | `features/note/**` (`useUnsavedChangesGuard.ts` + `noteEditorPort.ts` + `useNoteDialogs.ts` + `useNoteRowSelection.ts`) · `features/node/**` (`useNodeDialogs.ts`) · `NoteService` note writes — **D-5: both paths now feed the guard, browser evidence pending** |
| `P4.5b` the **D23** split — a composer + two halves per feature | `8f28fea` + pair `299b5cc` | `features/note/useNoteRenameAndMoveDialogs.ts` + `useNoteNewAndDeleteDialogs.ts` + `features/node/useNewNodeDialog.ts` + `useNodeRenameAndDeleteDialogs.ts` (4 new test files, 13 composer pins, `Browse.vue` wiring diff 0) |
| **`P4.6` the editor** — `new Vditor(…)`, the two duplicated toolbars, the save + upload hooks, the content baseline | **`11a4eac`** + pair **`1316bed`** | `features/editor/useMarkdownEditor.ts` 249 + `features/editor/vditorConfig.ts` 249 + `stores/editorStore.ts` 53 + 3 new test files (932 lines); `noteEditorPort.ts` **implemented**; `Browse.vue` 1 414 → **1 037**; `Browse.vue`'s last `axios` import + call site **gone** |
| `P4.7` … `P4.8` · the collapse · Stage 6 · Stage 7 | — | **not done** — §E.1 → §E.4 |

### Still open / still owed (live)

- **D-5** (walk step 12) — **the only defect still open, and it is open on EVIDENCE, not on code.** All three
code halves have landed: `P4.4` (`notesStore.selected` + the two `@update:selectedNote` bindings, their pin now in
`notesStore.test.ts`), `P4.5` (the three copies of the guard merged into `features/note/useUnsavedChangesGuard.ts`,
which wraps all three open-a-note call sites), `P4.5a` (`@update:selected` bound on both layouts' `<q-table>` →
`onNoteSelected` → `Browse.vue`'s `onTableSelection`, which feeds the same guard and defers the write —
`0655fd5`). `P4.6` changed **no guard code** and neither closes D-5 nor claims it closed. The `smoke-ui.md` step 12
workaround **"click the row, not the checkbox" is RETIRED**: a tick now LOADS the note (intentional change, same
step), and un-ticking became reachable — `showHistory` returns on an empty selection, so after an un-tick the
History button does nothing until something is selected again. **What is owed (D19 = (A))**: step 12 walked in the
browser on **both** paths — row click Discard + Cancel; checkbox tick Discard (the tick must APPEAR and the note
must load) + Cancel (the tick must NOT appear and nothing may load); plus an un-tick. The user was asked **twice**
(once before `P4.5b`, once during `P4.6`) and answered **"OK" / "Ok" both times with no per-path result**, so
`P4-LOG.md` §1 still keeps D-5 as "both paths fed the guard, browser evidence pending" and the next ask must be for
the **report itself**. The walk **writes data** (G27 → a fresh capture pair after it).
- **The line budget of the two composables `P4.5` created — ANSWERED (D23 = option (b), SPLIT) and
**EXECUTED as `P4.5b`** (`8f28fea` + pair `299b5cc`): `useNoteDialogs.ts` 393 → composer **100** +
`useNoteRenameAndMoveDialogs.ts` **238** + `useNoteNewAndDeleteDialogs.ts` **203**; `useNodeDialogs.ts` 262 →
composer **85** + `useNewNodeDialog.ts` **109** + `useNodeRenameAndDeleteDialogs.ts` **178** — a pure move, all
seven moved `describe` blocks byte-verbatim, `Browse.vue`'s destructured 18 + 14 names untouched. Do not re-ask
it and do not retroactively "accept it by name": the §E.2 grep now lists three over-250 non-test files.
- Owed by the **user** now: **(1)** the **outcome of the `D-5` walk** — asked twice, answered "OK" / "Ok" with no
per-path result reported, so `D-5` is still open and the next session must ask for the report itself (row click
Discard/Cancel, tick Discard/Cancel, un-tick, the 7 dialogs, History after a row click) and then take the post-walk
capture pair (the walk writes data, G27); **(2)** **what saved a note body in the browser at 2026-10-18 ~19:54** —
the `P4.5b` Bearer capture moved `/notes/sorted` because note `8e72362d…` (`test`) gained an `UPDATE` (`content`
7 → 9 chars): if that was the `D-5` walk, its report is what (1) is owed; **(3)** the **tag**
`v0.3.0-frontend-split` at Stage 7 (ask first, annotated, on the merge commit); **(4)** the Stage 6 acceptance walk
itself — per step, with evidence, Vite up, expecting the four named intentional changes (steps 11 / 13 / 20 /
19–20 assistant panel) **and step 12 on both paths**. Nothing else is owed from `P4.6`: its capture pair moved one
probe (`/attachments/list`, the check's own upload) and that is **named DATA in `1316bed`**, not a question.
Then, outside P4: **R1** OWASP gate 1
(needs `NVD_API_KEY`), backend **D3 / D6**, `SECRETS.md` §2 rotation. Nothing else is owed: the budget question
is **answered (D23 = split) AND EXECUTED (`P4.5b`)**, the `treeOps.ts` 268-line question is answered (**D22**,
executed as `P4.4d`) and the five `P4.4` browser checks are done.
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
count post-v0.2.1 commits with `git log --oneline v0.2.1..HEAD` (re-measure it every time, G40). Stack: re-read
`scripts/stack.sh status` every session and never quote a pid from a doc; do NOT restart the backend - the whole
20261017 + 20261018 capture chain was taken on that process and a JSESSIONID dies with it; Vite is UP on 5173
(pid churns, re-read it; re-probed at the P4.6 close: / 200 and GET /api/check-auth with Accept: application/json
-> 401) but stop it before any npm install/uninstall/ci (G30). Gates today, measured without pipes from
frontend/notenode-app: typecheck 0 - lint 0 errors / 1 any warning (the last one: **Browse.vue:784** catch
(error: any) in showAttachmentDialog, owned by P4.7, whose commit flips the rule to error, D9; it has been the
SAME warning since P4.5 and only its line number moves: :1140 -> :1143 -> :1151 -> :784, G40) - build 0 -
format:check 0 - npm test 0 (**20 files / 322 tests**, was 17/270 at P4.5b) - dist tree hash
5d87ebf2032e5d32e87cffca2fb06dfd596211937d887d57533e363fad50c500 taken from frontend/notenode-app (G42; it moved
on P4.6 as expected, G41: three modules entered the graph while Browse.vue lost 377 lines; index-2IBk2TT2.js
775094 B -> index-BgyQ10TK.js 773034 B, the CSS chunk re-emitted at the same length under a new name; no A/B was
needed and P4-LOG 5 says why - the new baseline, not a neutrality proof). Browse.vue is **1 037** lines (1 414 at
P4.5b; P4.6 took 377 out). axios outside src/api is now **ONE file**: HistoryDialog.vue import :49 with its call
site :131 (P4.7); Browse.vue has none since P4.6. Over the <= 250 non-test budget: useSearch.ts 321 and
useLayoutPanels.ts 266 (the two D20 accepted BY NAME) and HistoryDialog.vue 305 (its own target, P4.7) - exactly
THREE. useMarkdownEditor.ts and vditorConfig.ts are 249 each: they have NO headroom, P4.7 moves code into
features/history/ and features/attachments/, never into them. G32 re-verified on this tree: the patched vditor css
is still the loaded one (30a06e30fc9bfb03..., 48552 B, 70 callout lines).

NEXT STEP: P4.7 (the history + attachments panels leave Browse.vue: handleHistory :505, historyDialogVisible :722,
showHistory :723, closeDialogHistory :737, attachmentDialogVisible :773, showAttachmentDialog :774 with its catch
(error: any) at :784, onRowAttachmentClick, insertDialogAttachment :799, closeDialogAttachment, plus the attachment
state attachments :413 / selectedAttachment :414 / attachmentsColumns :435 and the two dialog imports :251-252 ->
features/history/ + features/attachments/. HistoryDialog.vue 305 -> <= 250; it owns its own Vditor instance so it
MUST consume features/editor/vditorConfig.ts (P4.6 built it) instead of re-declaring toolbars/dark CSS; it MUST
keep P4.fix-1's { deep: true } watcher or D-2 silently re-opens (a test asserts it is there); it is the app's LAST
raw-axios site (GET /api/notesHistory/{id} at HistoryDialog.vue:131) and moving it onto NoteService is what makes
the Stage-6 axios gate answer 0 outside src/api; and THIS is the commit that flips @typescript-eslint/no-explicit-any
warn -> error plus fixes the stale "SearchBar x2" comment in eslint.config.mjs (D9) - not the collapse. Pin the
deep watcher and the moved request in tests; the content baseline must not be re-baselined on a rebuild or walk
step 12's guard dies (P4.6 pinned resetContentBaseline true/false in useMarkdownEditor.test.ts) -> P4.8 (shortcuts:
handleKeyDown :510, the keydown listener in onMounted :576, the handleCut/Copy/Paste stubs :485-487 ->
features/navigation/useShortcuts.ts, G37 Alt-only must not regress) -> the final view collapse (BrowseView <= 200,
git mv Browse.vue BrowseView.vue, delete the return {...} - G39's TS18004; the gap is now 1037 -> 200) -> Stage 6
exit gate -> Stage 7 merge (+ ask about the tag) -> Stage 8 on its own branch. The order is fixed (MASTER_PLAN 8.2).

ASK THE USER THREE THINGS, do not answer any of them for them: (1) the OUTCOME of the D-5 acceptance walk - it has
been asked TWICE (before P4.5b, and during P4.6) and both times the answer was "OK" / "Ok" with NO per-path report,
so D-5 is still open (code landed in 0655fd5, decision D19 wants the browser evidence). Ask for the REPORT row by
row, not for permission: step 12 on BOTH paths - row click Discard then Cancel; checkbox tick Discard (the tick
must APPEAR and the note must load) then Cancel (the tick must NOT appear and nothing may load); plus an un-tick
(no dialog, highlight clears, the editor keeps its text, Save still saves, History then does nothing) - plus the 7
dialogs and History after a row click. WARN that a tick now LOADS the note (intended) and that the walk WRITES
data, so a fresh capture pair is due afterwards and moved probes are DATA, not regressions (G27). (2) **what saved
a note body in the browser at 2026-10-18 around 19:54**: the P4.5b Bearer capture moved /notes/sorted (879 -> 882 B)
because note 8e72362d... (title "test") gained a notesHistory UPDATE at 19:54:39 with its content 7 -> 9 chars -
named DATA in commit 299b5cc; P4.6's pair did not move that probe again. If that was the D-5 walk, then (1) is its
report. (3) later, the tag v0.3.0-frontend-split at Stage 7 (ask first, annotated, on the merge commit) and the
Stage 6 acceptance walk (per step, with evidence, Vite up, four named intentional changes: steps 11, 13, 20,
19/20 assistant panel; step 12 on BOTH paths). The line-budget questions are ALL answered and executed (D20 the two
named files, D22 = the treeOps split, D23 = the composable split, and P4.6 came in under the budget at 249/249/53)
- do not re-ask any of them. Outside P4: R1 OWASP gate 1 (needs NVD_API_KEY), backend D3 / D6, SECRETS.md section 2
rotation.

The rule that governs every remaining step: a change to how a request or a rendered thing is built is invisible
to typecheck / lint / build / format / the backend capture pair, so get the browser check (or a test that
composes the thing) BEFORE committing, then the capture pair (diff = header line only, or name a moved probe as
DATA, G27), then commit, then re-measure gates + dist hash, then fill the P4-LOG row. Note G46: the F.6 render
probe reads props -> rendered DOM only; it cannot show a component reacting to its own prop change, so a claim
of the "it now opens prefilled" kind needs a unit test that composes the real model and the real expression and
then a browser check - and say which rung the record is standing on. Note G49 for the P4.7 tests: in a node-env
Vitest run quasar's Notify.create is undefined, so a Notify assertion needs vi.mock('quasar').
```
