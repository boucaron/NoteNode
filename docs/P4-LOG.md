# P4 — the DONE record (condensed 2026-10-23, second pass)

> **P4 is closed, merged and tagged.** This file is a RECORD, not a work sheet: nothing in it is still to do.
> The live plan is [`P4-PLAN.md`](P4-PLAN.md); the live state is [`HANDOFF.md`](HANDOFF.md) §0.
>
> **What this pass did.** The 802-line / 360 KB version of this file (some rows were 12 000–15 000 characters on ONE
> line) was condensed 2026-10-23: the per-step narration, the per-rung hash-chain measurement logs and the stale
> `P4-PLAN` §A measurement rows moved OUT. Nothing was rewritten — it was moved. Full pre-condense text:
> `git show ad506f9:docs/P4-LOG.md` and the git-ignored `logs/P4-LOG.precondense-20261023a.md`; ledger
> [`PHASE_RECORDS.md`](PHASE_RECORDS.md) §2.16.
>
> **The section numbers 0–7 are deliberately unchanged** — `P4-PLAN.md`, `HANDOFF.md` and `PHASE_RECORDS.md` point at
> `P4-LOG` §1 / §4 / §5 by number, and a pointer must still resolve. A section that became a stub says so in place.
>
> **G40 still governs every number below:** it describes the tree at the step the row names. Re-measure anything you
> intend to rely on.

---

## 0. Where P4 stands (the only live facts in this file)

- **Stage 7 (2026-10-22):** `p4/split-browse` merged into `master` with `--no-ff` → merge commit
  **`bb0e4c3cbcf67b8079b12d56a2f25f061c658130`** (parents `f1c163d…` + `35a7437…`), post-merge capture pair commit
  `379b26a`, docs close `db80ca5`. G25 proof was MET (`git diff --stat master p4/split-browse` empty, `git status`
  clean, `git rev-list --count master..p4/split-browse` = 0 — the branch is contained, not deleted).
- **Tag 1:** **`v0.3.0-frontend-split`**, annotated, ON `bb0e4c3` and on nothing else (tag object `0da9dc6`,
  `git cat-file -t` = `tag`). It is not `379b26a` and not the docs close.
- **Stage 8 / P4.9 (2026-10-22):** TypeScript 7.0.2 next to the TS 6 API + `noPropertyAccessFromIndexSignature`,
  landed on `p4.9/typescript7-strict`, merged `--no-ff` → **`81c5abb`** (dry run `92ad735…` == the branch tip's tree),
  post-merge pair `924b77e`. **Tag 2: `v0.3.1-typescript7-strict`, annotated ON `81c5abb`** (tag object `ca5f3cc`).
- **`npm audit fix`** (`ead78b0`, pair `dff33b7`): `follow-redirects` 1.16.0 → 1.16.1 — the ONE production high is
  gone (`--omit=dev` = 0 vulnerabilities). `follow-redirects` is axios's Node-side http adapter and the browser build
  never resolves it, which is why that rung claims **no chain link** (G44). **The dev-side highs are STILL AN OPEN ASK;
  `npm audit fix --force` was offered and NOT run.**
- **Browser pass ANSWERED 2026-10-23** (pair `c5e1a61`): seven items asked once, in a file
  (`logs/g2h_w5_browser_ask.txt`), answered as ONE batch sentence — **"All checks are OK."** That pair MOVED THREE
  PROBES, and the movement is **DATA from the walk, not from a commit** (G27 / G56): `/notenodes/active` 806 B → 970 B,
  `/notes/sorted` 1 807 B → 2 132 B, `/attachments/list` 677 B → 916 B.
- **Chain tip the next close inherits: `bc5ec599455058afa260d8203c151bc0d34e221cf47846163075e38bc562febf`**
  (measured FROM `frontend/notenode-app`, G42; unchanged across `P4.9-merge`, `P4.9-auditfix` and `P4.9-browser` — see §5).
- **No P4 defect and no P4 candidate is open.** `D-5` and `D-13` closed 2026-10-19; candidate `D-14` CLOSED as a whole
  2026-10-22 on the user's own "Yes"; candidate `D-18` (the History date to the second) closed by `889189d`.
  `no-explicit-any` is `error` app-wide since `P4.7`.
- **What is left for the future, with its phase named:** **P5** owns **D-28** (`dateUtils.ts` previous-day shift) and
  **D-29** (`HistoryDialog.vue`'s uncalled `formatShortDate`) — see §4. Outside P4: **R1** OWASP gate 1 (`NVD_API_KEY`),
  backend **D3 / D6 / D11**, `SECRETS.md` §2 rotation, **R5** remote, **R6** the `setup/dumps/` restore, the dev-side
  `npm audit` highs, and the `@parcel/watcher` postinstall approval (G61).
- **A stale sentence is named, not rewritten (G40):** the older phase paragraph in the pre-condense copy still listed
  "candidate D-14" among the open things in P4. It is a verbatim record of its own close; its staleness is stated here.

---

## 1. Running log — one row per P4 step

**Gate rule for the whole table:** every step's five gates (typecheck / lint / build / format:check / test) were
measured WITHOUT pipes from `frontend/notenode-app` (G39) and came back **0 / 0 errors 0 warnings / 0 / 0** unless the
row says otherwise. The RED readings on the record are the `P4.9-stage8-flag` flag commit and clusters 12-15 (typecheck
red, `vue-tsc -b && vite build` never reached the vite half, so no dist reading was taken — G53) and the first plain
TS-7 install, which broke two gates (named in the `P4.9-stage8` row).
Per-step gate files are the `logs/g2*` working records listed in `PHASE_RECORDS.md` §2.5–§2.15.
`npm test` is given as **files / tests at that step** (G40: it is the count of THAT tree).

| Step | Commit + its capture pair | `npm test` | What shipped / what it settled |
|---|---|---|---|
| Stage 0 (plan + 22-step walk + pairs) | `231a776` … `cb963ef` | — (no code) | Walk sheet `ui-walk-20261017-p4-pre.txt` = 19 OK / 3 FAIL (steps 11 / 13 / 20 = **D-1 / D-2 / D-3**). **D13 CLOSED**; the post-walk pair IS P4's reference chain; the 19 OK are a user batch, not per-step evidence |
| Stage 1 branch cut | `p4/split-browse` from `f1c163d` | — | Stayed on the branch (G25) |
| `P4.0` prettier | `f5e6ec8` + `f84aaa3` + `bfd11be` | — | 43 files +2 085 / −2 617, `Browse.vue` 2 294 → 2 116, `.prettierrc.json` added, `format:check` green for the first time; **NOT bundle-neutral → G41** |
| `P4.0b` dependency window | `ed767f6` (on `master`, pre-cut) | 1f / 4t | `jwt-decode` dropped, `vitest 5.0.5` exact-pinned, `postinstall-postinstall` approved, `allowScripts` written, `npm ci` re-applied the vditor patch; **dist unchanged = the phase's one true neutrality proof** |
| `P4.0c` Vitest harness | `2e8c017` (on `master`) | 1f / 4t | `vitest.config.ts` + `src/utils/dateUtils.test.ts` — runner proven before any split code |
| `P4.fix-1` (D-2) | `ae61b07` + `69083c7` | — | `watch(selectedHistoryEntry, …, { deep: true })` in `HistoryDialog.vue` (`deep` is load-bearing: QTable mutates `selected` in place and re-emits the same reference); step 13 re-walked → **D-2 CLOSED** |
| `P4.fix-2` (D-3) | `29cba0e` + `9592c9d` | — | `buildEditor()` + `watch(computed(() => $q.screen.lt.md))`; `after()` re-baselines `vditorContent` **only on the first build** so the Unsaved-Changes guard keeps firing; step 20 re-walked → **D-3 CLOSED** |
| `P4.0d` `api/` move | `1b66a00` + `4af900f` | — | `git mv src/services → src/api/endpoints`; rename similarity 100/100/96/91/77 % — the plan's "100 %" was not attainable (3 of 5 files import `../models`) |
| `P4.0e` one axios client | `939db0e` + `5bd9daa` | 2f / 11t | `src/api/client.ts` per **D16**; endpoints + router guard write **prefix-free** paths (a kept `/api` would become `/api/api/…`); `client.test.ts` composes the 8 URIs. Rule learned: **the browser check came BEFORE the commit** |
| `P4.1` menu model | `31a614b` + `d5b66af` | 3f / 15t | `features/ui/useMenu.ts` (207): 5 groups / 19 entries moved verbatim, thunks load-bearing. **G43 issued here** |
| `P4.2` layout panels + `uiStore` | `67f4d7a` + `8617b9f` | 4f / 35t | `features/navigation/useLayoutPanels.ts` (266) owns sidebar/drag, AI toggle, drawer, mode chip, font scale, day/night and `isMobileLayout`; `isDark` declared once in `stores/uiStore.ts`. **That pass found D-4 and D-5** |
| `P4.fix-3` (D-4) + **D19** | `7352039` + `a7202c3` | 4f / 35t | Assistant placeholder contrast declared once in `App.vue`'s **non-scoped** block for both themes; CSS is invisible to every gate (G41), proof = the two rules in the built CSS. **D19 = option A** for D-5: record, do not hot-fix |
| `P4.3` search (+ `P4.3a` D-6, `P4.3b` D-8) | `b5fbc12` + pair `fe283cf` + `33371e1` + `bf77263` + pair `061ab03` | 5f / 70t | `features/search/useSearch.ts` + `useSearch.test.ts` (31 tests) + `NoteService.searchNotes` on the shared client; `SearchBar`'s `q-menu` got a model (`suggestionsOpen`); `onAutocompleteSelect` awaits the owning-node load before selecting the row. **G36 fired twice in one step** |
| `P4.fix-4` (D-9) | `1299f98` + `cfb66f4` | 5f / 70t | Root cause proven, not guessed: QTree's `v-model:selected` is **one node key** (`QTree.js:434`) and the app had passed an array since the PrimeVue migration `52b43c8`; both layouts now pass the key unwrapped, `no-selection-unset`, marker rules in `App.vue`. **Proven with the `vue/server-renderer` probe → G45** |
| `P4.4` (move) | `26f4f70` + pair `5a65635` | 8f / 140t | `models/TreeNode.ts` (`AppTreeNode` as a **type alias**), `features/tree/treeOps.ts`, `stores/treeStore.ts`, `stores/notesStore.ts`, `MoveNoteDialog` rewired, both layouts; `api/endpoints/nodeTreeService.ts` + `treeService.ts` **deleted** (the second tree was **D-1**); recorded **D-12** and deliberately did not fix it (D18) |
| `P4.4a` (D-7) | `69b9b37` | 8f / 141t | Key-only handles: `findNodeById` deleted → `treeOps.findNodeByKey`; `SuggestionItem`'s tree arm is `AppTreeNode`, so `onNodeSelect(undefined)` is unrepresentable |
| `P4.4b` (D-10) | `20eb14a` | 8f / 163t | `ancestorKeys` / `mergeKeys` / `expandedKeys` / `setExpandedKeys` / `revealNode`; expansion is **two-way** because `localSetExpanded` delegates whenever `props.expanded !== void 0` (`QTree.js:1046-1086`) — a one-way `:expanded` freezes the arrows. **Proven first with the §F.6 probe** (5 cases, 2 D-9 regression controls) |
| `P4.4c` (D-12) | `42ef678` + pair `e1bd155` (the pair covering `4a`+`4b`+`4c`) | 8f / 168t | The Rename dialog is fed `nodeSelected.value.label` — a tree node has `label` + `data.name` and never a top-level `name`. **G46 issued when the probe could not compose the claim** |
| `P4.4d` (**D22** split) | `9493f83` + pair `f6897e4` | 9f / 168t (same 168 tests, one more file) | `ancestorKeys` + `mergeKeys` moved verbatim to `features/tree/expandKeys.ts` (80) + `expandKeys.test.ts` (124); `treeOps.ts` 268 → 210. A/B re-run: the pre-split tree rebuilt to the previous tip **exactly**, so the new link is the split, not drift |
| `P4.4`'s five browser checks (2026-10-18, tree `c8fcba1`) | no code commit — evidence only | gates unchanged | **Closed D-1 / D-7 / D-10 / D-12**, D-9 re-checked clean. The pair taken right after them (`P4.4d`) names three probes as **walk DATA** (`/notenodes/active` 474 → 641, `/notes/sorted` same bytes new hash, `/notes/parent/{c0b38e2c…}` 410 → 217), both fixtures re-proved intact |
| `P4.5` (7 dialogs + the ONE guard) | `6734b28` (23 files, +2 616 / −629); pair joint with `P4.5a` (`a97cc02`) | 12f / 245t | The 7 dialogs `git mv`-ed to `features/note/` + `features/node/`; **`useUnsavedChangesGuard.ts`** 82 = the ONE guard; the three copies merged |
| `P4.5a` (D-5) | `0655fd5` (8 files, +632 / −26) + pair `a97cc02` | 13f / 265t | The notes-table checkbox route was dead code since `a265e6e` (never bound); `@update:selected` now bound on both layouts' `<q-table>` → `onTableSelection`, fed to the same guard with the write **deferred**; a tick now **opens** the note |
| `P4.5b` (**D23** split) | `8f28fea` + pair `299b5cc` | 17f / 270t | Each dialog folder = ONE composer + TWO halves, all six files ≤ 250, `Browse.vue`'s wiring diff **0** |
| `P4.6` (the editor) | `11a4eac` (10 files, +1 479 / −433) + pair `1316bed` | 20f / 322t | `features/editor/useMarkdownEditor.ts` 249 + `vditorConfig.ts` 249 (`desktopToolbar()` / `mobileToolbar()`) + `stores/editorStore.ts` 53; implements the `noteEditorPort.ts` contract `P4.5` declared without touching one note-handler body; the view's last `axios` import and call site gone → the axios gate answered **1** file outside `src/api` |
| `P4.7` (history + attachments) | `4bff192` (16 files, +1 874 / −455); pair joint with `P4.7a` (`f398b72`) | 22f / 377t | `features/history/**` (`useHistory` 65, `useHistoryPanel` 143, `useHistoryPreview` 154) + `features/attachments/**` (`useAttachments` 153); `HistoryDialog.vue` 305 → 183, `AttachmentDialog.vue` 97; the app's last raw-`axios` site moved onto `NoteService.notesHistory(string \| null)`; its last explicit `any` dropped → **`no-explicit-any` flips to `error` (D9)** |
| `P4.7a` (D-13) | `88dda82` (4 files, +199 / −20) + pair `f398b72` | 22f / 385t | A history-row click now SELECTS that row: both click routes converge on `selectHistoryRow`; the checkbox route moves from `v-model:selected` to `:selected` + `@update:selected`. **D-13 closed on the user's browser report**; the `P4.7` cells 2-7 were never reported cell by cell → Stage 6's walk owed them |
| `D-5` closure (the user's step-12 walk report, 2026-10-19, tree `75cdd44`) | no code commit — evidence only + pair `e5a4427` | gates unchanged | Report verbatim: **"Row path already tested OK. Checkbox path tested OK"** — the 4th ask, the first that NAMED the paths. Its pair moved ONE probe (`/notes/sorted` 882 → 1 070 B) named **DATA**: a 5th note row appeared while no code changed; what wrote it is ANSWERED (the user's New-note dialog), recorded, kept, not deleted |
| `P4.8` (the keyboard) | `cc7e0b6` + pair `70ea1d4` | 23f / 410t | The clipboard stubs, the whole `handleKeyDown` switch and the single `keydown` registration + removal → `features/navigation/useShortcuts.ts` **140**, mounted **once**, called at the **end** of `setup()`; `Browse.vue` 985 → 953. **G37 held** on one browser pass (`Alt+W` saved, `Alt+N/D/R/X/C/V` fired, `Cmd+X/C/V` still worked in Vditor, `AltGr` fired nothing, `F2` renamed) — not per-key itemised, so Stage 6 owed it too |
| `P4.collapse-1` (`git mv` half) | `077c369` + docs `25051c6` + pair `8c0ce09` | 23f / 410 | `Browse.vue` → `BrowseView.vue`, route `/browse` unchanged, `router/index.ts` + the `name` option re-pointed, 14 `?raw` pins follow the rename; both pair diffs line-1-only, no probe moved |
| `P4.fix-5` (D-15) | `0d0ddf8` + `d053b08` | 23f / 412 | The suggestion dropdown no longer takes the caret out of the search field: `<q-menu … no-focus>` (`QMenu.js:195-197`) + `ref="searchInput"`; closed on the user's browser rung 2026-10-20 |
| `P4.search-1` (`q-select`) | `3af8936` + pair `4b77e07` | 23f / 414 | The user's **option 3**: `SearchBar.vue` 199 → 208, `q-input` + `q-menu` replaced by `q-select` (`use-input`, `hide-selected`, `input-debounce="300"`). Its own browser pass found a defect on the way (`onFilter` never fired): `emit()` reads the raw vnode props while the DECLARED prop is camelized (`@vue/runtime-core` :4570-4572 vs the `:1277` guard) — fixed in the **event** form, no defect number opened (the user's call) |
| `P4.collapse-2a` | `f3e3845` + pair `5c718fd` | 24f / 435 | The tree/notes JOIN leaves the view verbatim → `features/browse/useBrowseTreeWiring.ts` **217** + its test 397 / 21 tests (`treeStore` + `notesStore` real, request modules `vi.mock`-ed); the pair names the Move-dialog write as **DATA** |
| `P4.collapse-2b` | `90cd784` + pair `3bb0103` | 25f / 461 | The model façade: `features/browse/useBrowseModel.ts` **112** (`BrowseModel` interface + `useBrowseModel()`) + its test 347 / 26 tests. The About pair moves **as-is, empty user included** — a move, not a fix (D-16) |
| `P4.collapse-2c` | `6535539` + pair `55909b5` | 26f / 492 | The first D25 component: `src/components/BrowseChrome.vue` **135**, fed **ONE `reactive` model prop** (D25 shape B + **D26 = ①**); its G50 test pair 365 lines / 22 tests; `useBrowseModel.ts` 112 → 199 |
| `P4.collapse-2g` (LEAN RE-ORDER step 1) | `b4005b4` + pair `b8defc6` | 26f / 492 | `BrowseView.vue` 812 → 731 and becomes `<script setup lang="ts">`: `defineComponent`, `setup()`, the 14-entry `components` list, the `name` option and nine dead names deleted. **G39's `TS18004` retired** for the rest of the collapse |
| `P4.collapse-2d` + `2e` + `2f` (ONE batch) | `5ee0860` (15 files, +1 067 / −130) + pair `b38a678` | 27f / 511 | The eleven dialogs leave the view in THREE feature components, each fed ONE prop typed to the surface THAT component renders — **candidate D-17 RULED IN, option (c)**; the binding sites measured 15 / 11 / 14; an added `model.newNoteInput` read answered **TS2339** and was reverted (the enforcement is a measurement, not a claim) |
| `P4.collapse-2h` (LAST row of the view collapse) | `1852330` (21 paths) + pair `6890793` | 29f / 540 | The setup BODY leaves the view → `useBrowseComposition.ts` (**250**, at the D20 cap, 0 headroom) and `useBrowseDialogViews.ts` (**210**); `BrowseView.vue` **746 → 173**, which **MEETS** the ≤ 200 gate the collapse was opened for (27 lines of headroom) |
| `P4.chrome-D17` | `2007a20` (3 paths) + pair `f15a189` | 29f / 541 | The chrome's OWN D-17 narrowing: NEW `src/features/browse/browseChromeModel.ts` **85** = `BrowseChromeModel` with the **10** names the chrome renders (not the whole 17-member `BrowseModel`); its own commit, per D18 |
| `P4.glob` | `b25c536` (1 path, +104 / −69) + pair `9aea7af` | 29f / 542 | The `client.test.ts` counting ruling EXECUTED: the hand-typed 24-entry axios list becomes **ONE eager raw `import.meta.glob` over `src`** minus `src/api/**` minus `*.test.*`, plus the NAMED exception list for the files whose `const url = '/api/…'` literals are dialog text |
| `P4.d18` | `889189d` (2 paths) + pair `060f6a2` | 29f / 544 | The History date cell prints the timestamp **to the second on ONE line** — no popup, no hover attribute. Opened by Stage 6's `P4.7` cell 2 as a USER REQUEST, ruled a code commit INSIDE P4 before Stage 7 (answer "A"); it is the one P4 step that is neither a move nor a refactor: it changes what one cell PRINTS. Three earlier shapes (Quasar popup, right-edge reposition, the plain hover attribute) were killed by three user reports, verbatim in the pre-condense copy |
| `P4.walk-6` (STAGE 6 CLOSED) | no code commit, no pair commit — an EVIDENCE step; tree `efbe27d` | 29f / 544 re-taken on the committed tree | The 22-step acceptance walk, the `P4.7` cells, the keyboard cells, the `q-select` cells and the eight itemised versions. Running record: `logs/p4walk_record.txt` (git-ignored), which also holds the A / B / C ruling. Item 35 of the batch went unanswered, so **no pair** for that batch |
| `P4.merge` (STAGE 7) | `bb0e4c3` + pair `379b26a` | gates re-taken on the MERGED tree **and** after the pair commit | Dry run `git merge-tree --write-tree --messages` answered tree `1af8b2a…` exit 0, no conflict; G25 proof MET; **no chain link is owed by a merge whose tree equals the branch tip** (G44) |
| `P4.tag` (STAGE 7 CLOSED) | tag object `0da9dc6` ON `bb0e4c3` | gates re-taken after the docs close | `v0.3.0-frontend-split` created (annotated, message first written in `logs/msg_v030_tag.txt`, G43) + the four answers: "Tag it", "P5" → **D-28**, "Cleanup" → **D-29**, "Yes" → **D-14 CLOSED as a whole**. A tag reaches no request path and no bundled file → **no chain line, no A/B** (G44 / G42) |
| `P4.9-stage8` (STAGE 8) | 14 commits `9af573f` … `e9b4bc9` on `p4.9/typescript7-strict` | five gates re-taken after EVERY one of the 14 commits | TS 7.0.2 running next to the TS 6 API (7.0 ships no API), the two strict flags `strict` does not cover, eleven fix clusters, the `no-explicit-any` REASON block. The plain install broke two gates and both failures are on the record (`vue-tsc` 3.3.13 `ERR_PACKAGE_PATH_NOT_EXPORTED` on `typescript/lib/tsc`). Install findings (npm alias recipe, a 6.0.2 package reporting 6.0.3, the unapproved `@parcel/watcher` postinstall) are recorded in `PHASE_RECORDS.md` §2.11 → they became **G57-G61** at the audit-fix close |
| `P4.9-stage8-flag` | 9 commits `500467a` … `9cfd0a0` | five gates after EVERY one of the 9 commits; **the flag commit + clusters 12-15 are knowingly RED** | `noPropertyAccessFromIndexSignature` ON in BOTH tsconfig projects, four non-test clusters + one test cluster + one re-point cluster, the REASON-block rewrite, and the capture pair Stage 8 owed |
| `P4.9-merge` (STAGE 8 merged) | `81c5abb` (dry run `92ad735…` == the branch tip's tree) + pair `924b77e` | TWICE: merged tree, then committed tree | Proof + gates on the merged tree + the post-merge pair + the committed-tree re-take; the manifests are byte-identical and `sha256sum -c` answers 7/7 OK both times (G51). **No chain link owed** (G44) |
| `P4.9-auditfix` | `ead78b0` (`package-lock.json` only, 3 lines) + pair `dff33b7`; tag object `ca5f3cc` ON `81c5abb` | THREE readings on the rung | `npm audit fix` under the user's authorisation: `follow-redirects` 1.16.0 → 1.16.1; `--omit=dev` **0 vulnerabilities**, full scope 6 high and **`--force` NOT run**; `v0.3.1-typescript7-strict` tagged; **G57-G61 issued**, with G61 correcting this phase's own `@parcel/watcher` claim by measurement. No chain link claimed for any of it |
| `P4.9-browser` | pair commit `c5e1a61` | on the committed tree after `c5e1a61` | The browser pass ANSWERED ("All checks are OK.", ask in `logs/g2h_w5_browser_ask.txt`, answer in `logs/g2h_w5_browser_answer.txt`); its pair moved three probes = **DATA from the walk** (see §0); the `npm audit` re-check the user asked for is recorded; **no chain link claimed** — the tip is measured unchanged |

---

## 2. What the plan asked for vs what shipped — MOVED OUT 2026-10-23

The old §2 was the DONE rows of `P4-PLAN.md` §E.1 — extraction briefs written before the steps ran, with line numbers
stale by design ("use them as *what to look for*, never as *where it is*"). Every one of them is superseded by §1, which
records what actually shipped. The rows are not re-quoted here; they are `git show ad506f9:docs/P4-LOG.md` lines 141-153.

## 3. `P4.4`'s brief grew — the four tree defects it owned — MOVED OUT 2026-10-23

Same reasoning: the brief (D-1 / D-7 / D-10 / D-11 / D-12) is a pre-fix investigation and every one of those defects is
closed with its code half and its evidence rung recorded in §4. Pre-condense text: `git show ad506f9:docs/P4-LOG.md`
lines 155-169.

---

## 4. Closed defects, candidates, and what P4 hands to P5

**No P4 defect and no P4 candidate is open.** What this section carries forward is the P5 hand-off, the rulings that
bind future work, and the honest evidence rung each closure stood on.

### 4.1 Closed defects — one row each

| Id | What was wrong | How it closed | Code half |
|---|---|---|---|
| **D-1** | walk step 11: `MoveNoteDialog`'s tree was a second copy (`moveTree` / `moveMap`) that node CRUD never patched | CLOSED 2026-10-18 on the user's walk (delete a node → Move-note offers only live nodes) | `26f4f70`: the dialog renders `treeStore.roots` (`:tree-data` + `:move-target-key` + one `@selected`), the second tree is deleted, `removeNode` clears `moveTargetKey` when the deleted node IS the target |
| **D-2** | history dialog selection went stale | CLOSED on the user's step-13 re-walk | `ae61b07` + `69083c7`, `{ deep: true }` |
| **D-3** | editor not rebuilt on layout change | CLOSED on the user's step-20 re-walk | `29cba0e` + `9592c9d` |
| **D-4** | assistant placeholder unreadable in Day theme | CLOSED in the browser (Night + Day, desktop + mobile) | `7352039` + `a7202c3`; contrast declared once, non-scoped, both themes |
| **D-5** | walk step 12: the **checkbox** path bypassed the unsaved-changes guard while the row path did not | CLOSED 2026-10-19 on the **4th** ask, report verbatim **"Row path already tested OK. Checkbox path tested OK"** — the first answer that NAMED the paths (D19: agreeing to run a walk is not reporting one). Evidence only, pair `e5a4427` | code landed earlier (`P4.4` bindings, `P4.5` guard merge, `P4.5a` `0655fd5` `@update:selected` → `onTableSelection`, write deferred); `P4.6` / `P4.7` / `P4.7a` changed no guard code, which is why the closure has no commit of its own. `smoke-ui.md` step 12 names the report and the "click the row, not the checkbox" workaround **stays retired** |
| **D-6** | `SearchBar`'s `q-menu` had no model | CLOSED on the user's browser evidence | `33371e1` (`v-model="suggestionsOpen"`; `auto-close` rejected — the menu mounts under `v-if`); the needles were later re-pointed by `P4.search-1` (§6) |
| **D-7** | a tree row picked from the search dropdown called `onNodeSelect(item.id)` on a node that has no top-level `id` | CLOSED 2026-10-18 (a pick loads that node's notes) | `69b9b37`: `SuggestionItem` carries `AppTreeNode`; the tree branch calls `onNodeSelect(node.key)` then `selectNodeKey(node.key)`; `useSearch` borrows `treeOps.findNodeByKey` |
| **D-8** | a dropdown pick could be wiped by `onNodeSelect`'s selection-clearing tail | CLOSED on the user's browser evidence | `bf77263`: await the owning-node load before selecting the row; pinned by a `lateNodeLoad` fake **plus a control test proving the guard is not a tautology** |
| **D-9** | the tree selection marker was gone (user-reported: "the selection is no more visible") | CLOSED on user browser evidence; **re-checked clean after `P4.4b`** added a second binding to the same QTree | `1299f98` + `cfb66f4`: the key is passed unwrapped in both layouts (`QTree.js:434`); probe proof = **G45** |
| **D-10** | a programmatically selected node was never *revealed* (no `expanded` binding anywhere) | CLOSED 2026-10-18 (a nested pick appears expanded AND selected and the arrows still work) | `20eb14a`: `expandedKeys` + `revealNode` (ancestors only), **two-way** `:expanded` / `@update:expandedKeys` in both layouts; `ancestorKeys` / `mergeKeys` live in `features/tree/expandKeys.ts` since `P4.4d` |
| **D-11** | a note with `parentNotenodeId: null` produced a bogus lookup | CLOSED **on code evidence only** — **D21** decided it stays silent, so there is nothing user-visible left to look at | `P4.4a` pins the path: it opens, its row is selected, no `selectNodeKey`, no `onNodeSelect`, no Notify, no dialog, no copy |
| **D-12** | the Rename-node dialog had NEVER opened prefilled (found by the typed model, not by the walk) | CLOSED 2026-10-18 (opens prefilled, and with the new name after a rename) | `42ef678`: fed `nodeSelected.value.label`. **G46's ladder was followed and it is worth saying why:** the render probe cannot compose an "it now opens prefilled" claim, so a unit test composing the real model + the real expression came first, and the browser check is what closed it |
| **D-13** | user-reported during the `P4.7` check: in History the checkbox "should be always enabled" | CLOSED 2026-10-19 on the user's one-pass report "Ok the bug is fixed". The §F.6 probe run before the fix showed NOTHING in that table renders a disabled control (` disabled` 0, `aria-disabled` 0, `q-field--disabled` 0, every box root `tabindex="0"`, and a `disable:true` control that DOES read `tabindex="-1"`) — what was missing was the SELECTION | `88dda82`: both click routes converge on `selectHistoryRow`; the checkbox route goes `:selected` + `@update:selected="onHistorySelected"`; the row is deliberately RE-ASSERTED when QTable sends its own empty payload (a history selection is a picker) while the NOTES table keeps the opposite rule (`P4.5a` / D-5), pinned by a test. `{ deep: true }` from `P4.fix-1` stays |
| **D-14** (candidate) | `HistoryDialog`'s `body-cell-createDate` slot rendered **no `<q-td>`/`<td>`** (2 `<td>` for 2 rows vs 4 with the slot removed, while both notes tables DO wrap their cells) | **CLOSED AS A WHOLE 2026-10-22 on the user's own "Yes"** — the History half stopped existing at `889189d` (the slot emits a real cell; `quasar QTable.js:500-513` is why a `<q-td>` is needed at all), the rest was the user's call. NO code change is owed by a closure by ruling (D18) | — |
| **D-15** | the suggestion dropdown took the caret out of the search field | CLOSED 2026-10-20 on the user's browser rung | `0d0ddf8` + `d053b08`: `<q-menu … no-focus>` (`QMenu.js:195-197`) + `ref="searchInput"` |
| **D-18** (candidate, 2026-10-22) | Stage 6's `P4.7` cell 2 asked for the History date to the second | OPENED as a USER REQUEST, ruled a CODE COMMIT INSIDE P4 before Stage 7 (answer **"A"**), CLOSED by `889189d` + pair `060f6a2`. Four shapes were tried; the first three (Quasar popup, right-edge reposition, the plain hover attribute) were killed by three user reports; the fourth was the user's own proposal — **"display directly the detailed date and no tooltip"** (V2, inline date + time to the second, one line) | `889189d` (2 paths) + its own docs close |

### 4.2 Ruled, and binding on future work (do not re-litigate)

- **D-17 option (c)** (RULED 2026-10-21 at the `2d+2e+2f` batch, finished at `P4.chrome-D17`): **a D25 child's ONE
  `model` prop is typed to THE SURFACE THAT CHILD RENDERS, never to the whole model.** `BrowseModel` stays 17 members;
  it is NOT grown to 53; the three dialog children are typed to their own measured surfaces (15 / 11 / 14) built by
  reference out of the owners, and `browseDialogModels.ts` declares ZERO refs and zero handlers. Enforcement is a
  measurement: an added `model.newNoteInput` read answered **TS2339** and was reverted. D25 shape (B), D26 ①, D26
  rule 2 and D27 are NOT re-opened; `vue/no-mutating-props` stays `error` app-wide with `shallowOnly: true`
  (`frontend/notenode-app/eslint.config.mjs`, pinned by `BrowseChrome.test.ts`).
- **D-16 (RECORDED 2026-10-20, DELIBERATELY DEFERRED — do NOT re-ask it in P4):** the About dialog renders
  `User:  ()`. `setUserMetadata` has **no call site anywhere** on `master` or on `v0.2.1` (one `git grep` hit: its own
  declaration, `src/stores/userStore.ts:24`) — the single writer was deleted by `5dd05d1` (2026-05-13, "No Bearer
  needed") and `AuthController` answers `/check-auth` with `Map.of("ok", …)`, no claims in the payload. So it is
  **pre-existing, not a P4 regression**, and a fix needs a **backend** payload change (P1's payload-shape rule **D3**
  + the P6 Bearer epic), which P4's scope proof forbade. **The user's ruling: done later, when the user data is
  actually retrieved from Keycloak.**
- **Candidate ids are bookkeeping, not authority:** `D-18` was the highest candidate id used and the DECISION series
  already occupies D19-D27, so `D-28` / `D-29` were taken as the next free ids past both series. One word from the user
  renumbers them; the rulings are the user's, the numbers are this writing's.

### 4.3 Handed to P5 — recorded, NOT fixed

- **D-28** (`src/utils/dateUtils.ts` — phase **P5**, from the user's answer "P5"; not fixed inside any other commit):
  `formatShortDate` (a 7-line file) sends a naive local timestamp through a UTC round trip before cutting at the date,
  so on this +0200 box a row written before 02:00 local prints the **PREVIOUS DAY** — measured in node here,
  `2025-04-01T00:30:00.085548` prints `2025-03-31`. **BOTH notes tables print through it** (`DesktopLayout.vue` /
  `MobileLayout.vue`); the History cell stopped being a victim at `889189d`, which got its own local-reading
  `formatDetailDate`. Measured at `P4.d18`, answered the same day as the tag close: it is a candidate and its phase is
  **P5** — not P4.9, not a Stage 8 side effect.
- **D-29** (`HistoryDialog.vue`'s OWN `formatShortDate` — cleanup candidate, phase **P5**, riding beside D-28): uncalled
  by its own markup (line 44 calls `formatDetailDate`), still declared (line 139) and still returned (line 217) —
  **3 occurrences** measured (134 comment, 139 declaration, 217 returned name). A cleanup candidate means **its own
  commit, or nothing**: "cleanup" is not a licence to delete a shipped function inside a refactor (D18). Line numbers
  are stale by G40 — re-measure them at the commit.
- **The dev-side `npm audit` highs** (full-scope `npm audit` still answers 6 high; `--force` offered, NOT run) and the
  **`@parcel/watcher` postinstall approval** (G61) are still ASKS, not answers.

---

## 5. dist tree hash chain — the tip, the links, and the rules

Taken with `find dist -type f | sort | xargs sha256sum | sha256sum` **from `frontend/notenode-app`** (the same bytes
from the repo root give a different number — G42). Measurement rule = **G42**, era-boundary rule = **G41** (a renamed
chunk means changed bytes; never claim byte-identical CSS from a renamed chunk).

```
013c105859cc16bd  pre-P4.0 (before the prettier sweep)
dcbd16ce10f1ac80  post-P4.0        00d4bbecbcdaca1a  498f70558b30f532  fa7af6c0ecf59738  564f78d92e90c754  0f6a2e214778b87d
4529ee71cf69283a  P4.2             687bf56df976d86d  P4.fix-3
749a007e04187249  P4.3 move alone  d4d0b63afb6c2ad6  P4.3a   21c6e5ef686e56ba  P4.3b   da9c90b1c7320179  P4.fix-4
d88c9c7ee9f8c1e2  P4.4 move alone  13257985a64d07fd  P4.4a   3ea7a87c25b8b84d  P4.4b   9b0d5a498d9d3a91  P4.4c
136024f336ef00b3  P4.4d
94a80b747511c481  P4.5 move      d9a40b6d5cfb842f  P4.5a      a385be0389558ffc  P4.5b      5d87ebf2032e5d32  P4.6
bc2bf177f99c4f9b  P4.7 move      1faa2a8e692dda52  P4.7a (D-13)
1c4730d001be4681  P4.8 keyboard
3f58a599ae1b1630  P4.collapse-1 (the git mv)   456f3d5a3dcc232f  P4.fix-5 (D-15)
97e5e08fd70f14f2  P4.search-1 (q-select)
8d0fa4d1391a088c  P4.collapse-2a        f16e8c42b0a71e24  P4.collapse-2b
f151750856432229  P4.collapse-2c (BrowseChrome.vue, COMMITTED)      [mid-close reading e84fd75be22dd403 SUPERSEDED]
2179dd93193314d8  P4.collapse-2g (<script setup>)
c520a32cadacb841  P4.collapse-2d+2e+2f (the eleven dialogs in three components)
7fce1829089f968d  P4.collapse-2h (the setup BODY in two new files)
d9c8da0744d7c6f4  P4.chrome-D17 (the chrome's model prop narrowed to 10 names)
8b72469739aa17e4  P4.d18 (the History date cell to the second)
8b72469739aa17e4  P4.9-stage8 INSTALL tree (TS 7.0.2 + typescript6 API, both chunks unchanged)  = NO NEW LINK
fa313974a1f4bb44  P4.9-stage8 (11 fix clusters + the two strict flags land in the bundle)
bc5ec599455058af  P4.9-stage8-flag (the third flag + clusters 12-17: JS chunk renamed, CSS chunk byte-identical)
bc5ec599455058af  P4.9-merge (`81c5abb` + pair `924b77e`; merged tree `92ad7355156924587a81cd690c0acf0d3522f91e`
                              == the branch tip's tree)  = CARRIED UNCHANGED
bc5ec599455058af  P4.9-auditfix (`ead78b0` + pair `dff33b7`; `package-lock.json` ONLY)  = CARRIED UNCHANGED
bc5ec599455058af  P4.9-browser (pair `c5e1a61`; the pair MOVED THREE PROBES = DATA from the walk, not from a commit)
                  = CARRIED UNCHANGED  == CURRENT CHAIN TIP
```

**The chain tip the next close inherits is
`bc5ec599455058afa260d8203c151bc0d34e221cf47846163075e38bc562febf`** — the full 40-char form, read from
`frontend/notenode-app`, re-read at every close and never inherited (G40).

**The rules this chain ran on (unchanged, they bind the next phase's closes, not just P4's):**

- **G42** — the tree hash is taken from `frontend/notenode-app`. From the repo root the same bytes give another number.
- **G41** — a renamed chunk means changed bytes. No style rule authored ≠ bundle-neutral; never claim identical CSS.
- **G44** — a docs commit, a capture pair, a lint-config change, a test file or a TAG reaches no request path and no
  bundled file: it owes **no chain link and no A/B** (a merge whose tree equals the branch tip's tree owes none either).
- **G53** — a reading cannot be taken from a build that failed. `vue-tsc` runs before `vite`, so a RED typecheck leaves
  `dist/` holding the previous step's artefacts: that number belongs to the previous step, not to this one.
- **G51** — `sha256sum -c` on a 7-asset manifest is run **from `frontend/notenode-app`**; from the repo root the same
  manifest answers "No such file or directory" ×7.
- **A/B rule** — every new link is attributable, not assumed: the step's paths are stashed/restored, both trees rebuilt,
  and BOTH previous tips must come back **exactly** (determinism in both directions). Examples on the record: `P4.4d`,
  `P4.5b`, `P4.8`, `P4.7`, and the `P4.9-stage8-flag` rung (A → `fa313974…` exactly, B → `bc5ec599…`).
- **DATA rule (G27 / G56)** — when a capture pair moves a probe, the movement is named by byte length and canonical
  hash and attributed: from the WALK (a user browser action) or from the COMMIT. Which pairs moved probes is recorded in
  §1's rows and in `PHASE_RECORDS.md` §2.13-§2.15.

**What was removed from this section 2026-10-23:** the per-rung measurement narration (manifest listings, every
`logs/g2*` reading, the A/B transcripts, the per-asset byte tables) — ~57 KB. Each rung's working records are listed in
`PHASE_RECORDS.md` §2.5-§2.15 and they are the authority for those numbers; the prose is `git show
ad506f9:docs/P4-LOG.md` lines 342-756. One thing that removal must not lose: a §5 line written at the Stage 7 tag close
was **wrong about which commit a dist-tip reading had been taken after**, was corrected in the next docs commit and
named inside the row rather than amended (G40 / G43) — it is readable at `git show 35ec781:docs/P4-LOG.md`.

---

## 6. The §F.6 Quasar render probe — what it proved (results only; the recipe stays in `P4-PLAN.md` §F.6)

- **D-9:** `selected: ['root']` renders no `q-tree__node--selected`, no `text-primary`, `aria-selected="false"`;
  `selected: 'root'` renders all three.
- **D-10:** `selected: 'child-1'` with nothing expanded does not render the node at all; adding `expanded: ['root-1']`
  renders it, selected.
- **QTable:** `selected` is matched by **row key** — a different object with the same `id` marks the row; an id not in
  the table marks nothing.
- **The `P4.5a` run (7 cases)** settled the D-5 fix: `selected: []` renders **0** `q-checkbox__inner--truthy` and all
  boxes `aria-checked="false"` — the tick a user clicked renders nothing, so *not writing the proposed selection is
  itself the un-tick*; QTable keeps **no selection state of its own** without the `selected` prop (so a write-back is
  belt-and-braces, not the mechanism); supplying `onRowClick` takes `cursor-pointer` 3 → 6 and marks **nothing** (a row
  click is an emit only, and `QCheckbox` stops propagation). Recorded as **G45**. Never import bare `quasar` here — it
  resolves to the SSR build and demands an `ssrContext`; import `quasar/dist/quasar.client.js`.
- **Its limits are G46** and live in `P4-PLAN.md` §F.6 / §R. They are what made `D-12` close on a unit test plus the
  browser rather than on the probe.

### Needles retired / re-pointed by `P4.search-1` (2026-10-20) — recorded, not deleted

1. **D-6's two pins** — the `<q-menu v-if=… v-model="suggestionsOpen" no-focus>` shape and the `suggestionsOpen` ref.
2. **D-15's two pins** — `ref="searchInput"` + the `searchInput` ref + `searchInput.value?.focus()`.
3. **The `P4.3` renderer pin** — the `<q-item v-for=… >` suggestion-row markup and its icon/color bindings.

All three were re-pointed to the `q-select` shape, not dropped: **G50** (a test may not quote a needle's own subject in
a comment) and **G52** apply. What the step also changes and no gate can see — three request-shaping facts measured in
Quasar's source — plus the failed browser pass ("nothing in the network tab", `onFilter` CALLED 0 times, `.q-menu` 0 in
the document, every prop arriving as a function in QSelect's DECLARED props: the break was the EMIT lookup, not the
wiring) is in the pre-condense copy, lines 259-300.

---

## 7. Measurement history that used to sit in `P4-PLAN.md` §A — MOVED OUT 2026-10-23

`Browse.vue`'s line counts at each step, the `any`-warning breakdowns, the axios call-site inventory with its `:NNN`
line numbers, the D20 line-budget breakdown and the earlier dist-chain restatements: every one of them describes a tree
that no longer exists, and G40 says exactly what to do with a number you intend to rely on — **re-measure it**. The
live measurements belong in `P4-PLAN.md` §A / §E.2 recipes and in `baseline/`. Pre-condense text: `git show
ad506f9:docs/P4-LOG.md` lines 789-802.

---

## 8. What moved out of this file, and where it is (condensation ledger for THIS pass)

| Removed 2026-10-23 | Was | Now |
|---|---|---|
| old §0 phase paragraphs (the "P4 so far" narrative, the merge paragraph, the tag-close paragraph) | ~13.8 KB of prose duplicating §1's rows | §0's facts, compact; full text `git show ad506f9:docs/P4-LOG.md` lines 18-79 / `logs/P4-LOG.precondense-20261023a.md` |
| §1's per-row narration | 243 KB in 48 rows, single lines up to 14 825 characters | §1's compact rows (commits, gates, `npm test`, what shipped); full rows in the same `git show` / `logs/` copy; evidence files named in `PHASE_RECORDS.md` §2.5-§2.15 |
| old §2 (extraction briefs) and old §3 (`P4.4`'s defect brief) | 8 KB, superseded by §1 and §4 | stubs in place, text in the same `git show` |
| §4's narrative + the `P4.search-1` needle narration | 26 KB | §4.1-§4.3 tables + §6 stub |
| §5's per-rung measurement narration | 57 KB | the chain block + the rules + `PHASE_RECORDS.md` §2.5-§2.15 |
| §6's case-by-case transcripts, §7's stale §A measurement rows | 7 KB | condensed / stub with re-measure instruction |

Ledger entry for this pass: `PHASE_RECORDS.md` §2.16.

**TWO FIGURES IN THE TABLE ABOVE ARE RE-MEASURED HERE, stated rather than retyped into the rows (G40 -- the rows carry
arrow characters, so editing them would put non-ascii on a MODIFIED line for no gain).** Removals measured off
`logs/P4-LOG.precondense-20261023a.md` with `sed -n <range> | wc -c`: sec 5 lines 342-756 = **52 480 B**, which
supersedes the "~57 KB" in sec 5 above; sec 6's lines 259-300 = **8 479 B** and sec 7's lines 789-802 = **5 023 B**,
together **13 502 B**, which supersedes the "7 KB" in the last row above. The other rows' figures stand as written:
243 698 B (sec 1's 48 rows, longest single line 14 825 characters), 2 586 B (sec 2), 5 621 B (sec 3), 13 997 B (old sec 0).
**Why no line/byte count of THIS file is written in this paragraph:** a sentence naming the size of the file it lives in
moves the number it quotes, so this file's post-close size is read off the COMMITTED blob
(`git show HEAD:docs/P4-LOG.md`, logged to `logs/p5_c0_sizes.txt`) and the number is carried in `PHASE_RECORDS.md`
sec 2.16 and `docs/README.md`, which is the one place each fact lives.
