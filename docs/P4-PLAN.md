# P4 — split `Browse.vue`: the working plan (condensed 2026-10-18, second pass)

> **Live work sheet for P4 — everything in here is still to do or still binding.** Condensed twice on 2026-10-18:
> first 900 → 294 lines (`git show a7202c3:docs/P4-PLAN.md` = before that pass), then the DONE half was **moved,
> not deleted**, to [`P4-LOG.md`](P4-LOG.md) — the running log (§1), the phase paragraph (§0), what the plan asked
> for vs what shipped (§2), the `P4.4` tree-defect brief (§3), the closed defects (§4), the dist hash chain (§5),
> what the §F.6 render probe proved (§6) and the measurement history that used to sit in §A (§7). The version
> before this move is `git show d4b5721:docs/P4-PLAN.md` (also git-ignored `logs/P4-PLAN.precondense-20261018b.md`);
> the move ledger is [`PHASE_RECORDS.md`](PHASE_RECORDS.md) §2.
> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) + §1 (all gotchas G1-G53), [baseline/smoke-ui.md](baseline/smoke-ui.md)
> (the 22-step walk), [baseline/diff-20261017-p2-verification.txt](baseline/diff-20261017-p2-verification.txt)
> (7 P2-era checkpoints) + `diff-20261017-p3-verification.txt` §5 (7 P3 click-throughs), and [HANDOFF.md](HANDOFF.md) §1 now runs to **G53**.

**RESUME-HERE (written 2026-10-21d, the session ended out of context at the `2g` DOCS CLOSE - `2g` is CLOSED end to
end, nothing of it is in flight). HEAD `68dbc28` (the `2g` DOCS commit), count **101** (`git rev-list --count
v0.2.1..HEAD` - re-measure, G40), tree CLEAN, branch `p4/split-browse`, one worktree, no remote. Five gates green on
the committed tree (0 / 0-0 / 0 / 0 / 0 = 26 files / 492 tests), greps green, dist tip `2179dd93...` (A/B both ways,
`P4-LOG.md` sec 5), stack PG 7460 / MinIO 17484 / Keycloak 10696 / backend **14436 :8085 NEVER restart it** / Vite
**23012** :5173 (`GET /` 200 + `GET /api/check-auth` 401 - re-read `scripts/stack.sh status` before any browser ask),
:8080 foreign 16784. `BrowseView.vue` **731** = `<template>` 1-119 + `<script setup lang="ts">` 121-673 (**197** CODE
lines) + `<style scoped>` 675-731, template + style = **176** = the floor, no returned object left to range (G39 is
retired). Two new gotchas are in `HANDOFF.md` sec 1: **G52**, **G53** (the file runs to G53).

**DONE in P4 (full rows: `P4-LOG.md` sec 1 + sec 5):** Stages 0-5 + `P4.0`-`P4.0e`, `P4.1`, `P4.2`, `P4.3`+`P4.3a`+
`P4.3b`, `P4.fix-1`-`P4.fix-4`, `P4.4`+`P4.4a`-`P4.4d`, `P4.5`+`P4.5a`+`P4.5b`, `P4.6`, `P4.7`+`P4.7a`, `P4.8`,
`P4.fix-5` (D-15), `P4.search-1`, `P4.collapse-1`, `P4.collapse-2a`, `2b`, `2c`, **`2g`**. No P4 defect is open.

**REMAINING, in this fixed order (sec E):**
1. **`2d` + `2e` + `2f` as ONE batch** - `BrowseNoteDialogs.vue` / `BrowseNodeDialogs.vue` / `BrowseOtherDialogs.vue`
   (15 / 11 / 14 binding sites), ONE `model` prop each per D25 / D26, ONE new test file with three describes, ONE
   browser check ASKED as numbered items BEFORE the commit and asked to WRITE NOTHING, ONE capture pair, five gates no
   pipes, ONE `P4-LOG.md` sec 1 row + the docs half. **Re-measure the dialog ranges on the COMMITTED tree first** -
   today they sit at `<template>` **56-118** (About 58, NetworkError 60, Rename note 63-68, New note 71, Delete note 74,
   Move note 78-85, New node 88-93, Delete node 96, Rename node 99-104, History 107, Attachments 110-118) and their
   imports at **215-230**; the `103-164` / `108-131` / `133-150` / `152-164` spellings are STALE. **Candidate D-17 (the
   over-broad 17-member model prop) IS RULED IN THIS BATCH** - ask it, and a fix for it is its own commit (D18). Expect
   `client.test.ts`'s outside-`src/api` list to want +3 (it is 19) - see the open ask below.
2. **`2h`** - the **197** script CODE lines into composables <= 250 each; the only step that can reach **`BrowseView
   <= 200`** (floor 176). **Nothing into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210** (D25). Re-measure the shape
   on the post-batch tree before deciding the split.
3. **Stage 6** (sec E.2): the greps + five gates + **`npm audit` both scopes** (owed since `P4.6`, nothing installed,
   G30) + G32 + the **per-step, evidence-backed 22-step walk** vs `ui-walk-20261017-p4-pre.txt` with the **SEVEN** named
   intentional changes, incl. the cells nobody reported per-item (`P4.7` cells 2-7, the keyboard, the `q-select`
   dropdown, and the one-pass checks of `2b` / `2c` / `2g`) + candidate D-14; the post-walk pair becomes a **DATA** pair.
4. **Stage 7** (sec E.3): docs sign-off -> `git merge-tree --write-tree --messages master p4/split-browse` -> `git merge
   --no-ff -F logs/msg_p4merge.txt` -> re-measure every gate on the merged tree + a post-merge pair -> **ASK about the
   tag `v0.3.0-frontend-split`** (annotated, on the merge commit).
5. **Stage 8** (sec E.4, its own branch, never on the P4 branch): `p4.9/typescript7` - TS 5.9.3 -> 7.0.2 + the
   strictness `strict` does not cover. Then P5.

**ONE ask is open and nothing answers it:** may `client.test.ts`'s hand-maintained outside-`src/api` file list (**19**
today) become a directory-glob count? Do NOT touch that list without the answer; if yes it is its own commit, never a
ride. **RECORDED, NOT ASKED (take it up after the collapse):** does the sidebar drag have ANY caller - `sidebarWidth` /
`startResize` / `onResize` / `stopResize` answer **0** in `DesktopLayout.vue`, `MobileLayout.vue` and `BrowseChrome.vue`;
`2g` left the four names declared by `useLayoutPanels` and fixed nothing (D18). **Do NOT re-ask:** D-5, D-13, D-15,
D-16 (deferred to the Keycloak work), D19-D27, every budget question, the `q-select` decision, and the browser checks of
`2a` (six yeses), `2b`, `2c`, `2g` (one pass each). Never restart backend 14436; never delete node `c0b38e2c-b7fb-49f9-
a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`; ASCII only; five gates no pipes; one capture pair +
one browser check per BATCH; no fix rides a refactor (D18); G50 needles only.**

**THE `2c` CLOSE BLOCK (measured 2026-10-21a, mid-`P4.collapse-2g`) - SUPERSEDED BY THE `2g` BLOCK BELOW, kept as
history (G40). HEAD `8175537` (the `2c` DOCS commit), count **98**, and `2c` is
DONE + COMMITTED: code **`6535539`** (9 files, +987 / -150), pair **`55909b5`** (2 capture files, +49), docs
**`8175537`**, dist tip **`f151750856432229eb050978f54baabfc8e1e9e456a2b0c02331a3885a81d76a`** (A/B ran BOTH ways AFTER the
commits: the `2b` tree rebuilt **`f16e8c42b0a71e24...` EXACTLY**; the committed tree rebuilt `f1517508...` three times; the
mid-close number `e84fd75b...` is **SUPERSEDED**, cause measured in `P4-LOG.md` sec 5 - three `return`-block comment
spellings re-typed to ASCII renamed BOTH chunks at unchanged sizes, G41). `2c`'s browser check was ASKED as six items
BEFORE any commit and ANSWERED as **ONE pass, "All tests are ok"** - below `2a`'s six yeses; Stage 6 still owes the
itemised / per-cell walk. Full row: `P4-LOG.md` sec 1 + sec 5. **THE EIGHTH live state block (measured 2026-10-20e: gates
26 files / 492 tests green on the committed tree, greps green, dist tip, stack PG 7460 / MinIO 17484 / Keycloak 10696 /
backend 14436 :8085 / Vite 20904 :5173 probed `GET /` 200 + `GET /api/check-auth` 401, :8080 foreign 16784, count 98, tree
CLEAN) is verbatim in git-ignored `logs/P4-PLAN_block8_docs_close_verbatim.txt` - that is the state `2g` started from.**

**THE `2g` CLOSE BLOCK - THIS IS THE LIVE STATE TO PASTE (measured 2026-10-21c, at the `2g` DOCS CLOSE: CODE + PAIR +
DOCS ALL COMMITTED). HEAD before this docs commit is `b8defc6` (the `2g` PAIR commit), count **100** - it becomes **101**
when this docs commit lands, re-measure, do not copy (G40)** - and `2g` is DONE + COMMITTED + RECORDED: code
**`b4005b4`** (10 files, +620 / -573, all under `frontend/notenode-app`:
`src/views/BrowseView.vue` + nine re-pointed test files), pair **`b8defc6`** (2 capture files, +49:
`auth-shapes-20261021-p4.collapse2g-bearer.txt` + `smoke-20261021-p4.collapse2g-anonymous.txt`), dist tip
**`2179dd93193314d89092d167f7b136aa6748a9deeeae1b8e80f7c064676a611f`** (A/B ran BOTH ways AFTER the commits: the view
checked out of the committed tree **`8175537`** rebuilt **`f151750856432229...` EXACTLY** - the `2c` tip, chunks
`index-CAxauhXh.js` / `index-CuqHdwOk.css` back verbatim - and the committed view rebuilt `2179dd93...` twice, chunks
**`index-BS0s6MkG.js`** / **`index-qsucLJgo.css`**; the A/B was re-run AGAIN at the docs close, both ways, logs kept in
git-ignored `logs/g9_abA_build.txt` / `g9_abB_build.txt` / `g9_abB2_build.txt`; full A/B in `P4-LOG.md` sec 5). `2g`'s browser
check was ASKED as **ten** numbered items BEFORE any `2g` commit existed and ANSWERED as **ONE pass - "Ok all for the
checks"** - the same one-pass rung `2b` and `2c` closed on, BELOW `2a`'s itemised six yeses; **the ten items themselves were
never written down** (the ask lived in the chat, not in a file), so Stage 6 still owes the itemised / per-cell walk for `2b`,
`2c` AND `2g`. Full row: `P4-LOG.md` sec 1 + sec 5; two new gotchas came out of this step and are written in `HANDOFF.md` §1:
**G52** (a `?raw` helper that slices a file by a LITERAL tag returns garbage when the tag is renamed - `useLayoutPanels.test.ts`
sliced from -1 and four assertions matched an empty string on a correct file) and **G53** (the scratch splice kept all fourteen
component members and appended a second `</script>` while its own description said the block was gone - typecheck caught it). **THE NINTH live state block (measured 2026-10-21a: gates 26 files / 492 tests green
on the committed tree, greps green, dist `f1517508...` tip, stack PG 7460 / MinIO 17484 / Keycloak 10696 / backend
14436 :8085 / Vite 20904 :5173 probed `GET /` 200 + `GET /api/check-auth` 401, :8080 foreign 16784, count 98, tree CLEAN)
is verbatim in git-ignored `logs/P4-PLAN_block8_docs_close_verbatim.txt` - that is the state `2g` started from.**

**`P4.collapse-2g` STATE (measured on the COMMITTED tree `b8defc6`, G40 - every number below is a re-measurement, none
is quoted from a doc or from the pre-`2g` block).** `frontend/notenode-app/src/views/BrowseView.vue` **731** lines:
`<template>` **1-119** (119), **`<script setup lang="ts">` 121-673** (552 lines = **197** code + **315** comment-only +
**40** blank), `<style scoped>` **675-731** (57); **template + style = 176 = the floor**; the view answers **0** for
`return {`, **0** for `= ref(`, **0** for `= ref<`, **0** for `export default`, **0** for `onMounted(`, **0** for
`components: {`, **0** for `defineComponent`-as-a-call (`export default defineComponent({`). Method = git-ignored
`logs/measure_view_2g.py`, block-comment-aware - that classification is **NOT** the same accounting as the pre-`2g`
scratch number (`373` "script CODE lines"), the two are never compared line-for-line, and the pre-`2g` ranges
(`121-754`, `668-751`) are **STALE**: `<script setup>` has no returned object to range. What `2h` now has to move is
**197** script code lines, not 373 - the returned block (84 lines), the fourteen-entry registration list (14) and the
nine dead names are already gone.

**What `2g` was, and the two things its own splice broke (a fix never rides a refactor - these are this step's own
edit, D18).** The plan says the scratch script `logs/step2g.py` deleted "the whole `components: {...}` block". **It did
not:** it kept all fourteen member lines (`AboutDialog,` ... `BrowseChrome,`) while deleting the opener and the closer,
and it appended a second `</script>`. Both landed on this tree before anything was committed and both were measured,
not inferred: `vue-tsc` answered `src/views/BrowseView.vue(258,1): error TS1109: Expression expected` (and because
`build` is `vue-tsc -b && vite build` the same line would have killed `build` before vite ever ran, the trap `P4.8`
recorded). The stray `</script>` and the orphaned members are gone; the block's BrowseChrome note is kept as a comment;
`<script setup>` registers every component the view imports, so none of the fourteen is declared a second time.
**Nine names left with the returned block** (dead code left, NOTHING fixed, D18): three the script dropped
(`formatShortDate` - both layouts import their own copy from `src/utils/dateUtils.ts` and `HistoryDialog.vue` carries
its own; `closeDialogHistory` - `HistoryDialog.vue` renders its own Close handler and no binding in this view ever
reached the view's copy; `newNoteInput` - `NewNoteDialog` renders no title binding) and **six the compiler forced**,
which the plan did not predict: `sidebarWidth`, `startResize`, `onResize`, `stopResize` (from `useLayoutPanels`),
`loadNodeNodes` (from `useBrowseTreeWiring`), `cancelNewNote` (from `useNoteDialogs`) - all six were kept "used" only by
the returned object; `sidebarWidth` / `startResize` / `onResize` / `stopResize` answer **0** in `DesktopLayout.vue`,
`MobileLayout.vue` **and** `BrowseChrome.vue` (measured), so whether the sidebar drag has ANY caller is a question
recorded for after the collapse, not answered here; all six are still declared by the composable that owns them.
**One alias moved, not renamed:** the block carried `renameInput: renameNoteInput` and the shipped markup reads
`:title="renameInput"`, so the view now destructures `renameNoteInput: renameInput`; `useNoteDialogs` is untouched and
still owns the name, the markup is byte-identical, and nothing is renamed anywhere else. **`name: 'BrowseView'`** left
with `defineComponent` and nothing reaches a component name: `src/router/index.ts` imports the component and navigates
by the ROUTE, and `keep-alive` / `include=` / `$options.name` / `.componentName` answer **0** across `src`.

**Gates and greps, all re-measured on the COMMITTED tree (G40), all green:** typecheck 0 / lint 0 errors 0 warnings /
format:check 0 / npm test 0 = **26 files / 492 tests** (SAME count as `2c` - `2g` added no test file and removed none) /
build 0; dist chain `2179dd93...` computed FROM `frontend/notenode-app` (G42) with 7-asset manifest
`logs/dist_manifest_p4_collapse2g.txt` verified **7/7 OK** by `sha256sum -c` FROM `frontend/notenode-app` (G51).
Greps: over-250 non-test **2** (`useSearch.ts` **321**, `useLayoutPanels.ts` **266**, both D20 by name) + the view
**731** = the collapse target; axios only `src/api/client.ts:1` + `src/api/client.test.ts:2`; PrimeVue import-shaped
**0** (5 hits, all comments: `useNodeDialogs.ts:56`, `MoveNoteDialog.vue:46`, `useSearch.test.ts:356`,
`useSearch.ts:139`, `BrowseView.vue:148`); bare `: any` **7** (all comments / needles), quoted spelling `": any"` **0**;
scope proof vs `master` over `backend setup scripts frontend/notenode-app/package-lock.json` **EMPTY**; `git ls-files
--eol` sane (292 `i/lf w/lf`, 4 index-LF / worktree-CRLF all pinned `attr text eol=crlf`, 1 `i/none` = `public/vite.svg`,
2 `-text` = the two jpgs); G32 vditor css `30a06e30fc9bfb...` / 48 552 B / 70 `callout` lines.
Capture pair: **both** diffs **exit 1 with exactly ONE hunk, the header line only** - `no probe moved`, so **no probe is
DATA** (G27); both protected fixtures re-probed intact (`/notes/parent/c0b38e2c...` 200 / **217 B**,
`/notesHistory/dba2c8c7...` 200 / **963 B** / 9 keys). **Stack re-read four times at this close:** PG **7460** - MinIO
**17484** - Keycloak **10696** - backend **14436 :8085**, the same process every 2026-10-20 and 2026-10-21 capture was
taken on, **NEVER restart it** - Vite **23012 :5173**, churned from the `2c` close's 20904 and then **NOT** churned
between the read taken for the captures and the read taken for the pair commit (named either way, G40), probed
`GET :5173/` **200** + `GET :5173/api/check-auth` (`Accept: application/json`) **401**; :8080 foreign **16784** left
alone (G3); nothing installed, so G30 never triggered and `npm audit` both scopes is still owed at Stage 6.

**`2d` + `2e` + `2f` TODO (ONE batch), in this order:**
1. **Re-measure every dialog range on the COMMITTED 731 tree first** (G40). The plan's dialog ranges `103-164` /
   `108-131` / `133-150` / `152-164` belong to the 953 / 845 trees and are STALE twice over. Measured here: the eleven
   dialogs sit in the `<template>` at **56-118** under the `DIALOGS COME NEXT (PART 2)` comment - About **58**, network
   error **60**, Rename note **63-68**, New note **71**, Delete note **74**, Move note **78-85**, New node **88-93**,
   Delete node **96**, Rename node **99-104**, History **107**, Attachments **110-118** - and the eleven dialog imports
   sit at **215-230**. Decide which three dialogs become components in this batch (`2d` / `2e` / `2f`), for which
   surfaces, and re-measure again immediately before each edit.
2. **Candidate D-17 is RULED in this batch** (the over-broad 17-member model prop: every D25 child receives all 17 and
   needs a subset). Record or fix - ruling it is the ask; fixing it is its own commit if the answer is yes (D18).
3. Build the dialog components with ONE `model` prop per D25/D26 (or the narrowed prop set D-17's answer names), the
   markup moved out of the view's template, every Quasar tag the moved markup needs registered in the component that
   now renders it, and **no setup body** in a presentational component unless a measurement proves one is needed.
4. **NEW test file with three describes** (source-shape + prop pins, G50-shaped needles, `split` counts, G48), plus
   every `browseSource` pin the moved markup breaks - re-pointed, never deleted or softened. `useNoteDialogs.test.ts`
   and `useNodeDialogs.test.ts` read the view's destructurings today (`destructuresFrom` / `propsOf`): if a dialog stops
   being rendered in the view, its names stop being template bindings and those pins move to the component that owns
   them, one re-point each, recorded in `P4-LOG.md` sec 1. `client.test.ts`'s outside-`src/api` list grows by however
   many files this batch creates (19 today) - the file already records the rule `2c` set, and the open glob-count ask
   below is NOT answered by this ride.
5. **ONE browser check for the batch, ASKED as numbered items BEFORE any commit** (ask, never answer), asked to WRITE
   NOTHING; **ONE capture pair** for the batch; five gates no pipes from `frontend/notenode-app` (expect the test count
   to move only by the new file's tests - name the delta); greps; dist chain + manifest `logs/dist_manifest_p4_collapse2d2e2f.txt`
   + `sha256sum -c` 7/7 FROM `frontend/notenode-app`; **A/B BOTH ways AFTER the commits**; then ONE code commit + ONE
   pair commit + ONE `P4-LOG.md` sec 1 row + the docs half.
6. **Then `2h`** - the **197** script code lines into composables **<= 250** each (the only step that can reach
   **<= 200** total; **nothing into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210**, D25). Re-measure the shape again
   on the post-batch tree before deciding the split.
7. **Then Stage 6** (sec E.2 greps + five gates + `npm audit` both scopes owed since `P4.6` + G32 + the per-step 22-step
   walk vs `ui-walk-20261017-p4-pre.txt` with its SEVEN named intentional changes + the `P4.7` cells 2-7 + candidate
   D-14 + the `2b` / `2c` / `2g` itemised walk this batch's one-pass checks owed; the post-walk pair becomes a DATA
   pair), **Stage 7** (merge dry-run `git merge-tree --write-tree --messages master p4/split-browse` -> `merge --no-ff
   -F logs/msg_p4merge.txt` -> post-merge pair -> ASK about the tag `v0.3.0-frontend-split`), **Stage 8**
   (`p4.9/typescript7`, own branch).

**LIVE STATE at this docs close (measured 2026-10-21c):** branch `p4/split-browse`, HEAD **`b8defc6`** until this docs
commit lands, count **100** (`git rev-list --count v0.2.1..HEAD`), tree dirty in `docs/P4-PLAN.md` + `docs/P4-LOG.md` +
`docs/HANDOFF.md` only (these three blocks), **the five gates re-run on the COMMITTED tree with no pipes** (typecheck 0 /
lint 0 errors 0 warnings / format:check 0 / build 0 / `npm test` 0 = 26 files / 492 tests, git-ignored
`logs/g9_tc.txt` / `g9_lint.txt` / `g9_fmt.txt` / `g9_build.txt` / `g9_test.txt`), greps re-taken and unchanged, dist tip
`2179dd93...` with the **A/B re-run BOTH ways at this close** and the 7-asset manifest verified **7/7 OK with
`sha256sum -c` FROM `frontend/notenode-app`** (the same command from the repo root answers "No such file or directory" x7 -
G51's shape, re-demonstrated not asserted), **the pair diffs re-taken after the commits: both exit 1, exactly ONE hunk
(`@@ -1,4 +1,4 @@`), the header line only** (`logs/pairdiff_2g_smoke.txt` / `logs/pairdiff_2g_bearer.txt`), stack PG 7460 /
MinIO 17484 / Keycloak 10696 / backend **14436** :8085 (the same process every 2026-10-20 and 2026-10-21 capture has been
taken on, NEVER restart it) / Vite **23012** :5173 - it churned 20904 -> 23012 between the `2c` close and the `2g` captures
and did **NOT** churn again before this close, probed `GET :5173/` 200 + `GET :5173/api/check-auth` 401 + a direct
`GET :8085/api/check-auth` 401, :8080 foreign 16784, `npm audit` both scopes still owed at Stage 6.

**SUPERSEDED BY THE BLOCK ABOVE - the mid-`2g` WORKING STATE block (measured 2026-10-21a: `BrowseView.vue` was **718**
lines with TWO `</script>` lines and an orphaned component list, NOTHING green, NOTHING committed, no browser check
asked).** Kept as history (G40): every number in it describes the tree the scratch splice had just broken, and its
`812` / `121-754` / `668-751` / "373 script CODE lines" are the COMMITTED pre-`2g` tree, which is history too. Its
verbatim text is git-ignored **`logs/P4-PLAN.2g-workingstate-20261021a.txt`**; everything it planned was executed, two
things it planned wrongly were measured (see the block above), and the whole step is recorded in `P4-LOG.md` sec 1's
`2g` row + sec 5.

**ASKED AND STILL UNANSWERED (the only ask open): may `client.test.ts`'s hand-maintained
outside-`src/api` file list (**19** today) become a directory-glob count? Do NOT touch that list without the answer; if yes
it is its own commit, never a ride on a refactor.** ANSWERED, do not re-ask: the `2g` browser check (asked 2026-10-21 as
ten numbered items BEFORE any `2g` commit existed, answered as ONE pass - "Ok all for the checks"), `2c`'s browser check, D24, D25, D26, **D27**
(`vue/no-mutating-props` stays `error` app-wide, narrowed with the rule's own `shallowOnly: true`, in
`frontend/notenode-app/eslint.config.mjs` 62 -> 79), D-17 (RECORDED not fixed, ruled at the dialog step), D-5, D-13, D-15,
D-16 (DEFERRED to the Keycloak retrieval work), D20-D23, D19, D16-D18, every budget question, the `q-select` decision.

**Never restart the backend 14436. Never delete node c0b38e2c-b7fb-49f9-a55d-68e876a00d2a or note
dba2c8c7-367e-4f2e-89e0-5cadc7988825. ASCII only in anything written (house spelling `sec` / `...`). G50 needles only.
Five gates at every step, no pipes. One capture pair + one browser check per BATCH. No fix rides a refactor (D18).**

**SUPERSEDED BY THE BLOCK ABOVE - the mid-`2c` WORKING STATE block (measured 2026-10-20c: NOTHING of `2c` was committed
and its browser check was ASKED AND UNANSWERED).** Kept as history (G40): its numbers describe the PRE-commit tree - dist
`e84fd75b...` (now superseded by `f1517508...`, cause measured in `P4-LOG.md` sec 5), HEAD `9720151`, count **95**, gates
measured on the dirty tree. Its verbatim text is git-ignored `logs/P4-PLAN.2c-workingstate-20261020c.txt`, and everything
it measured is re-recorded in `P4-LOG.md` sec 1's `2c` row.

**SUPERSEDED BY THE BLOCK ABOVE - LIVE STATE BLOCK (2026-10-20, SIXTH stop: `P4.collapse-2b` DONE - code `90cd784`,
capture pair `3bb0103`, docs `9720151`). Kept as history (G40): every number below describes the tree at `3bb0103` -
`BrowseView.vue` **822**, its `return {...}` at **675-761 = 87 lines**, dist `f16e8c42...`, 25 files / 461 tests, count
**94** (it became **95** when `9720151` landed). Its docs half is now committed, and the `2c` step that followed it moved
the view to **812** with a different `return {...}` range - re-read the block above, not this one.**

**STATE as measured at this stop** (never quote a number from a doc, G40): branch `p4/split-browse`, HEAD **`3bb0103`**
(`test(baseline):` of `P4.collapse-2b`), code commit **`90cd784`** (6 files, +522 / -75, all under
`frontend/notenode-app/src`), count `git log --oneline v0.2.1..HEAD` = **94** measured right after the pair commit - it is
**95** the moment the pending docs commit lands, re-measure rather than copy. Tree dirty in **docs only**
(`docs/P4-LOG.md`, `docs/P4-PLAN.md`), nothing else - that is the uncommitted docs half of this step.
`BrowseView.vue` **822** lines; shape measured on the committed tree: template **1-165** (165, not one line moved),
`<script lang="ts">` **167-764**, `<style scoped>` **766-822** (57), `return {...}` at **675-761 = 87 lines** -
**`698-784` (the FIFTH block's range) and `806-892` are both STALE**. New file `src/features/browse/useBrowseModel.ts`
**112**; new test `src/features/browse/useBrowseModel.test.ts` **347 / 26 tests**.

**COMMITTED - `P4.collapse-2b`:** one exported named type (`interface BrowseModel`, 7 members = 5 refs + 2 handlers) +
ONE composable `useBrowseModel()`, decision **D26** (a facade, not a state layer). What moved VERBATIM out of the view:
the About pair (`user` + `aboutDialogVisible` + `showAboutDialog`, AS-IS - the empty user and candidate **D-16** included,
a move not a fix, D18), the network-error trio (the two refs `useBrowseTreeWiring` writes in its two `catch` blocks +
`showNetworkErrorDialog` with its optional argument) and `noteColumns` (ONE array, both layouts, its commented-out
`createDate` column travelling unrendered). **The view declares NO `ref` at all any more**: `= ref(` and `= ref<` both
answer **0** in `BrowseView.vue`, the facade declares **5** (`4` bare + `1` typed) - five moved, none added, D26's
"no new refs / no second source of truth" measured not claimed. No lifecycle hook, no `Notify`, no request import moved,
so the shipped mount order and the axios gate are untouched. **`reactive()` is deliberately NOT created yet** - nothing
consumes the model until `2c`; `useBrowseModel.test.ts` composes it and pins unwrapping + write-through +
`toRaw(view) === model`, naming **G46**'s rung (a wrapper test proves props->value, never a mounted component reacting).
**Two pins re-pointed, none deleted or softened:** `client.test.ts` (outside-`src/api` file list **17 -> 18**) and
`useNodeDialogs.test.ts` (the opener's declaration is read out of `useBrowseModel?raw`; its `toHaveLength(2)` of
`showNetworkError: showNetworkErrorDialog` and its `NetworkErrorDialog` import pin untouched).

**ITS BROWSER CHECK WAS ASKED BEFORE THE COMMIT AND ANSWERED AS ONE PASS - "All tests ok"** (About rendering, the
columns, the self-loading tree, a node click filling the table, row click AND checkbox tick, the network-error dialog
staying silent, nothing written). **It is NOT the item-by-item rung `P4.collapse-2a` came back on (six yeses) and it is
not per-cell evidence** - the gap belongs to Stage 6's per-step walk, named in `P4-LOG.md` `sec 1` rather than smoothed.

**PAIR AS MEASURED** (`3bb0103`, vs the `p4.collapse2a` pair): anonymous `smoke-20261020-p4.collapse2b-anonymous` -
exit 1, **ONE hunk, header line only**, all 11 GETs 401. Bearer `auth-shapes-20261020-p4.collapse2b-bearer` - exit 1,
**ONE hunk, header line only** (label + timestamp). **NO probe moved**: no code / bytes / canonical hash / key set changed
in any of the 11 probes, so **no probe is DATA** (G27) - no walk ran (the check was asked to write nothing) and a facade
move reaches no request (G44). Named: `/notenodes/active` 200 / 641 B / `ab32a70a831aad16` (no node written),
`/notes/sorted` 200 / 1 265 B / `334ce22f4cb5612b` (unchanged from the 2a pair), the search probe + both ghosts 200 / 2 B /
`[]`, `/attachments/list` 200 / 450 B, `/check-auth` 401. **Both protected fixtures intact** (`/notes/parent/c0b38e2c-...`
200 / 217 B, `/notesHistory/dba2c8c7-...` 200 / 963 B / 9 keys).

**Gates re-measured on the COMMITTED tree (no pipes, G39): typecheck 0 / lint 0 errors 0 warnings (`no-explicit-any` still
`error`) / build 0 / format:check 0 / npm test 0 = 25 files 461 tests** (24 f / 435 before; +1 f / +26 t, the 435
pre-existing ones measured green first). Greps: over-250 non-test still exactly **2** (`useSearch.ts` 321,
`useLayoutPanels.ts` 266, both D20) + `BrowseView.vue` **822** = the collapse target (the new file 112 is inside);
axios only `src/api/client.ts:1` + `client.test.ts:2`; PrimeVue **0**; the any count **7 -> 7** on HEAD and on this tree.
**MEASUREMENT NOTE a Stage-6 re-measurement will hit:** `sec A` writes that gate as the quoted spelling `": any"`, and the
quoted spelling answers **0** on HEAD as well as on this tree - the 7 is the count of the bare spelling `: any`
(comments + needles). Named, not restated quietly. Scope proof vs `master` over
`backend setup scripts frontend/notenode-app/package-lock.json` **EMPTY**; G32 vditor css `30a06e30fc9bfb...` / 48 552 B /
70 callout lines.

**dist tip `f16e8c42b0a71e24f3f0a21d3df32d84464f2f652f16f4c552675b8984ef1dfb`** (recorded in `P4-LOG.md` `sec 5`) - JS chunk
`index-dEwAekw2.js` 775 529 B -> **`index-DOBlTKz3.js` 775 832 B (+303)**, CSS chunk **renamed** `index-BIVdJbVV.css` ->
`index-m2fdrd61.css` at the **same 256 590 B** (renamed = changed bytes, G41, no claim about the CSS), 7 assets, the 7-file
manifest (`logs/dist_manifest_p4_collapse2b.txt`) verified `sha256sum -c` **from `frontend/notenode-app`** 7/7 (G51), and the
**A/B re-run AFTER the commits in BOTH directions**: the four re-written paths checked out from `fa98ed5` + the two new
files removed rebuilt **`8d0fa4d1391a088c...` EXACTLY**; restored, it rebuilt to `f16e8c42...` again.

**Stack re-read at this stop (`scripts/stack.sh status`):** PG **7460** :5432 - MinIO **17484** :9000 - Keycloak **10696**
:8081 - **backend 14436 :8085 - the same process all four 2026-10-20 capture pairs were taken on, NEVER restart it** -
**Vite CHURNED TWICE MORE 25232 -> 24136 -> 17196**, a NEW process, re-probed `GET :5173/` **200** and
`GET :5173/api/check-auth` (`Accept: application/json`) **401** (G30: nothing installed, no `npm install/uninstall/ci`) -
:8080 foreign **16784** (G3). **Re-read it before the next browser ask, it churns at every read.**

**NEXT - `P4.collapse-2c` (`BrowseChrome.vue`, the first of the four D25 components): ASK ITS BROWSER CHECK BEFORE
COMMITTING IT** (ask, never answer). Land the pending docs commit first, re-measure HEAD / count / gates. `2c` = chrome
`2-57` -> `src/components/BrowseChrome.vue`, **10** view bindings (`mobileMenuOpen`, `toggleSidebar`, `modeLabel`,
`modelItems`, `toggleAssistant`, `searchQuery`, `filteredSuggestions`, `getIcon`, `onAutocompleteSearch`,
`onAutocompleteSelect`), reading them through **ONE `reactive` model prop** (D26 option 1 - `reactive(model)` is built in
the view at this step, the child reads `model.x`, `model.x = $event` writes through: already pinned in
`useBrowseModel.test.ts`), each name the chrome needs arriving as a **dep** of `useBrowseModel`, never re-declared; its
**G50 test pair** (import-shaped / call-shaped needles, counts with `split`, G48). Then **2d** `BrowseNoteDialogs.vue`
(**15** binding sites, template `108-131`) -> `features/note/**`, **2e** `BrowseNodeDialogs.vue` (**11**, `133-150`) ->
`features/node/**`, **2f** `BrowseOtherDialogs.vue` (**14**, `103-106` + `152-164`) -> `features/history/**` +
`features/attachments/**`, each answering to one existing package, each with its own **G50 test pair** and **its own
browser check asked BEFORE its commit**, and the ~30 template pins in `useLayoutPanels.test.ts` / `treeStore.test.ts` /
`notesStore.test.ts` / `useHistory.test.ts` / `useSearch.test.ts` / `useAttachments.test.ts` / `useNodeDialogs.test.ts` /
`useNoteDialogs.test.ts` re-pointed as they move. **Then 2g:** delete the `return {...}` block - **675-761 = 87 lines on the
822-line tree, re-measure before cutting** - -> `<script setup>`, view target **<= 200** from **822** (template 165 + style
57 = 222 alone), **no weight into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210**; style rules travel with the markup
they can match (`button{}` -> the chrome, `:deep(.q-item__section--side > .q-icon)` -> MenuList; `p{}` / `.header-image` /
`.my-app-dark` / `.my-app-day` / `.vditor--dark` are dead here, not cleaned - D18, G41). Dead names to drop at the
`<script setup>` step: `formatShortDate`, `closeDialogHistory`, `newNoteInput`. Each step: browser check asked, pair,
commit, gates + dist re-measured, then docs.

**THEN Stage 6** (sec E.2 greps + five gates + `npm audit` BOTH scopes owed since `P4.6` + G32 re-verify + the per-step
evidence-backed 22-step walk vs `ui-walk-20261017-p4-pre.txt` with Vite up, expecting **SEVEN** intentional changes: step
11, step 13 twice (`P4.fix-1` + `P4.7a` D-13), step 20, the 19/20 assistant panel, step 12 on **both** paths, the keyboard
`Alt+W / Alt+N D R X C V / Cmd+X C V` inside the editor / `AltGr` / `F2`, and the `q-select` dropdown keyboard), the
`P4.7` cells 2-7 one cell at a time, candidate D-14; the post-walk pair becomes a **DATA** pair. **THEN Stage 7** (docs
commit -> `git merge-tree --write-tree --messages master p4/split-browse` -> `checkout master` + `merge --no-ff -F
logs/msg_p4merge.txt` -> diff empty + re-measure every gate + post-merge pair -> **ASK about the tag
`v0.3.0-frontend-split`**, annotated, ON the merge commit). **THEN Stage 8** (`p4.9/typescript7`, its own branch, after
the merge).

**ASKED AND UNANSWERED at this stop: NOTHING.** **ANSWERED, do NOT re-ask:** D24, D25, D26, D-5, D-13, D-15, D20, D21,
D22, D23, D19, D16-D18, the `P4.8` shortcut check, the `P4.collapse-2a` browser check, the `P4.collapse-2b` BASELINE
check ("1. User: () 2. ok 3. ok 4. silent 5. ok"), the `P4.collapse-2b` browser check (**"All tests ok"**, 2026-10-20 -
recorded as one pass, not itemised), **candidate D-16 - ruled DEFERRED to the Keycloak retrieval work, not a P4 fix**,
EVERY budget question, the `q-select` decision, whether the `:on-filter` binding-form defect got a number (it did not),
what saved a note body at 2026-10-18 ~19:54, the `afdef08b` / `5986ccb9` writes and the `473a0270` / `857348a5` `p4walk` /
`move` scratch pair (DATA, recorded, kept). **Never restart the backend. Never delete node
c0b38e2c-b7fb-49f9-a55d-68e876a00d2a or note dba2c8c7-367e-4f2e-89e0-5cadc7988825. ASCII only in anything you write**
(the house comments use a `sec`/`...` spelling; write `sec E.1` and `...`).

---

**SUPERSEDED BY THE BLOCK ABOVE - LIVE STATE BLOCK (2026-10-20, FIFTH stop: `P4.collapse-2a` DONE - code `f3e3845`,
capture pair `5c718fd`, docs `5f75b55` + `fa98ed5`). Kept as history: every number in it describes the tree at
`fa98ed5` - `BrowseView.vue` **845**, `return {...}` at **698-784**, dist `8d0fa4d1...`, 24 files / 435 tests, count 92
(G40).**

**STATE as measured at this stop** (never quote a number from a doc, G40): branch `p4/split-browse`, HEAD **`5c718fd`**
(`test(baseline):` of `P4.collapse-2a`), count `git log --oneline v0.2.1..HEAD` = **90** measured right before this docs
commit - it is **91** the moment this docs commit lands, re-measure rather than copy. Tree dirty in **docs only**
(`docs/P4-PLAN.md`, `docs/P4-LOG.md`, `docs/HANDOFF.md`), nothing else. `BrowseView.vue` **845** lines; shape measured on
the committed tree: template **1-165** (165), `<script lang="ts">` **167-787**, `<style scoped>` **789-845** (57), and the
`return {…}` block at **698-784 = 87 lines** - **`806-892` is the 953-tree range and is STALE, do not quote it**.

**COMMITTED - `P4.collapse-2a`:** `f3e3845`, 6 files, +710 / -151, all under `frontend/notenode-app/src`. The tree/notes
JOIN left the view VERBATIM into **`src/features/browse/useBrowseTreeWiring.ts`** (217, inside the D20 budget):
`handleRefresh`, `loadNodeNodes`, `onNodeSelect`, `onMoveNoteSelect`, `findAndSelectNode` **and `onMounted(handleRefresh)`**
(the P4.8 idiom - the mount hook travels with the handler it calls). The composable creates **NO state** (D26): it is
handed `storeToRefs(treeStore).roots`, the network-error dialog's two refs, the view's `showNetworkErrorDialog` (the
shipped catch still calls it with **no argument**) and `useNoteRowSelection`'s `onRowClick` - which is why it is called
after that composable. **Mount order held by CALL POSITION:** `useMarkdownEditor` -> `useBrowseTreeWiring` ->
`useShortcuts`. `BrowseView.vue` 953 -> **845**; nothing was dropped from its `return {…}` block, so G39's `TS18004` never
appeared; the view now registers **NO** lifecycle hook and imports no request module and no `Notify`. New test file
**`useBrowseTreeWiring.test.ts` 397 / 21 tests** (real stores, request modules `vi.mock`-ed G36, `onMounted` CAPTURED G46,
`Notify` faked G49). **Three pins re-pointed, none deleted or softened** (`client.test.ts` 16 -> 17 files outside `src/api`;
`treeStore.test.ts` reads the D-10 `revealNode` from the new file; `useShortcuts.test.ts` 0-in-view / 1+1-in-wiring **plus a
new call-order pin** editor < wiring < shortcuts). Full row: `P4-LOG.md` sec 1.

**ITS BROWSER CHECK WAS ASKED BEFORE THE COMMIT AND ANSWERED ITEM BY ITEM** - the first P4 structural check reported as a
list instead of one word. Asked as six numbered items, the report came back verbatim **"yes, yes, yes, yes, yes, yes"**:
`/browse` loads with the sidebar tree present, a node click fills the notes table, a NESTED node picked by click AND by a
search-dropdown pick comes out **expanded and selected** (D-10), `Node -> Refresh` re-loads the tree, the Move-note dialog
pick + Confirm still moves a note and re-opens, and a dropdown tree pick still ticks the checkbox (D-8). **Item (5) writes
data** - and the pair below names that write. Still not per-cell evidence, still below Stage 6's per-step rung.

**PAIR AS MEASURED** (`5c718fd`, vs the `p4.search1` pair): anonymous `smoke-20261020-p4.collapse2a-anonymous` - exit 1,
**ONE hunk, header line only**, all 11 GETs 401. Bearer `auth-shapes-20261020-p4.collapse2a-bearer` - exit 1, **TWO hunks**:
the header, then `@@ -8,7 +8,7 @@` `/notes/sorted` 200, key set identical, **1 260 -> 1 265 B**, canonical
`656d8771bf9ba67b` -> **`334ce22f4cb5612b`** = **DATA** (G27): this commit adds no request and no frontend refactor changes
bytes the backend renders; the data read back after the capture shows 6 notes / 4 nodes with none added or deleted and the
scratch note `473a0270-...` (`p4walk`) under node `857348a5-...` (`move`), with `/notenodes/active` byte-identical (641 B =
**no node written**, i.e. the walk reused the existing scratch instead of creating a `P4WALK` node - named, not hidden).
**Both protected fixtures untouched** (`/notes/parent/c0b38e2c-...` 200 / 217 B, `/notesHistory/dba2c8c7-...` 200 / 963 B /
9 keys), both ghosts 200 / 2 B / `[]`.

**Gates re-measured on the COMMITTED tree (no pipes, G39): typecheck 0 / lint 0 errors 0 warnings (`no-explicit-any` still
`error`) / build 0 / format:check 0 / npm test 0 = 24 files 435 tests** (23 f / 414 before). Greps: over-250 non-test still
exactly **2** (`useSearch.ts` 321, `useLayoutPanels.ts` 266, both D20) + `BrowseView.vue` **845** = the collapse target;
axios only `src/api/client.ts:1` + `client.test.ts:2`; PrimeVue **0**; `": any"` **7**, all comments/needles; scope proof vs
`master` over `backend setup scripts frontend/notenode-app/package-lock.json` **EMPTY**; G32 vditor css
`30a06e30fc9bfb...` / 48 552 B / 70 callout lines.

**dist tip `8d0fa4d1391a088ce08a2f9ed0f7f5c1180f86905d9d2cb4464894810d3c81b2` - NOW IN `P4-LOG.md` sec 5** with the A/B
re-run **AFTER the commits, both directions** (the four re-written paths checked out from `bf57293` + `src/features/browse/`
removed rebuilt **`97e5e08f...` EXACTLY**; restored, it rebuilt to `8d0fa4d1...` again): same 7 assets, JS chunk
`index-E0Tq3bd4.js` 775 057 B -> `index-dEwAekw2.js` **775 529 B** (+472), CSS chunk **renamed** `index-BIVdJbVV.css` ->
`index-DWn6PpH1.css` at the **same 256 590 B** (G41, renamed = changed bytes, no claim about the CSS), 7/7 manifest
`sha256sum -c` **from the directory that holds `dist`** (the G51 trap was hit again and is named).

**Stack re-read at this stop (`scripts/stack.sh status`):** PG **7460** :5432 - MinIO **17484** :9000 - Keycloak **10696**
:8081 - **backend 14436 :8085 - the same process all three 2026-10-20 capture pairs were taken on, NEVER restart it** -
**Vite CHURNED AGAIN 22740 -> 25232**, a NEW process, re-probed `GET /` **200** and `GET :5173/api/check-auth`
(`Accept: application/json`) **401** (G30: nothing was installed, no `npm install/uninstall/ci`) - :8080 foreign **16784**
(G3). **Re-read it before the next browser ask, it churns at every read.**

**`P4.collapse-2b` BASELINE CHECK ASKED AND ANSWERED 2026-10-20** (asked as 5 items before any 2b code existed, on Vite 25232 :5173 / backend 14436 :8085): the report was **"1. User: () 2. ok 3. ok 4. silent 5. ok"** - the notes-table columns render as today, a row click AND a checkbox tick still load a note (nothing was written by this pass), the network-error dialog stayed silent for the whole walk (its two `catch` copies are unit-pinned, browser-chasing them is off-limits), and the tree + table + both layout panels were intact. **Item 1 is a FINDING and it is named, measured and DEFERRED by the user: candidate D-16 - the About dialog renders `User:  ()`.** `setUserMetadata` has **no call site** on `master` or `v0.2.1` (only its declaration at `src/stores/userStore.ts:24`); the sole writer was deleted by `5dd05d1` (2026-05-13, "No Bearer needed") with the `claims -> userStore` mapping in `router/index.ts`; `AuthController` answers `/check-auth` with `Map.of("ok", …)` - no claims in the payload. **Pre-existing, not a P4 regression** (no P4 commit touched `userStore`). **Ruling: it is done later, when the user data is retrieved from Keycloak (P5/P6 auth, D3 + the P6 Bearer epic) - recorded, do NOT re-ask it in P4, and it does not block 2b: the About pair `user` / `aboutDialogVisible` / `showAboutDialog` moves in 2b AS-IS, empty user included, a move not a fix.**
**NEXT - `P4.collapse-2b`, the `BrowseModel` facade (ITS BASELINE BROWSER CHECK WAS ASKED AND IS ANSWERED - see the block above it; the next owed ask is the one BEFORE the `2c` component commit):**
**NEXT - `P4.collapse-2b`, the `BrowseModel` facade (ASK ITS BROWSER CHECK BEFORE COMMITTING IT - ask, never answer):**
one exported named type + **ONE** composable **<= 250**, **FACADE ONLY** (no new refs, no second source of truth, no `any`),
which first needs the state the facade may not own given homes: the About dialog pair (`user` + `aboutDialogVisible` +
`showAboutDialog`), the network-error dialog trio (`networkErrorDialogVisible` + `networkErrorDialogMessage` +
`showNetworkErrorDialog` - the trio `useBrowseTreeWiring` currently takes as three deps) and `noteColumns`. Dead names to
drop at the `<script setup>` step: `formatShortDate`, `closeDialogHistory`, `newNoteInput`. **Then 2c-2f:**
`BrowseChrome.vue` (10 bindings) / `BrowseNoteDialogs.vue` (15, template 108-131) / `BrowseNodeDialogs.vue` (11, 133-150) /
`BrowseOtherDialogs.vue` (14, 103-106 + 152-164), each answering to one existing package and each with its **G50 test pair**,
templates reading `model.x` (D26), the ~30 template pins in `useLayoutPanels.test.ts` / `treeStore.test.ts` /
`notesStore.test.ts` / `useHistory.test.ts` / `useSearch.test.ts` / `useAttachments.test.ts` / `useNodeDialogs.test.ts` /
`useNoteDialogs.test.ts` re-pointed as they move. **Then 2g:** delete the `return {…}` block - **698-784 = 87 lines on the
845-line tree, re-measure before cutting** - -> `<script setup>`, view target **<= 200** from **845** (template 165 + style
57 = 222 alone), **no weight into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210**; style rules travel with the markup
they can match (`button{}` -> the chrome, `:deep(.q-item__section--side > .q-icon)` -> MenuList; `p{}` / `.header-image` /
`.my-app-dark` / `.my-app-day` / `.vditor--dark` are dead here, not cleaned - D18, G41). **ASK FOR THE BROWSER CHECK BEFORE
EACH STRUCTURAL COMMIT** (ask, never answer), then pair + commit + docs + re-measure for each.

**THEN Stage 6** (sec E.2 greps + five gates + `npm audit` BOTH scopes owed since `P4.6` + G32 re-verify + the per-step
evidence-backed 22-step walk vs `ui-walk-20261017-p4-pre.txt` with Vite up, expecting **SEVEN** intentional changes: step
11, step 13 twice (`P4.fix-1` + `P4.7a` D-13), step 20, the 19/20 assistant panel, step 12 on **both** paths, the keyboard
`Alt+W / Alt+N D R X C V / Cmd+X C V` inside the editor / `AltGr` / `F2`, and the `q-select` dropdown keyboard), the
`P4.7` cells 2-7 one cell at a time, candidate D-14; the post-walk pair becomes a **DATA** pair). **THEN Stage 7** (docs
commit -> `git merge-tree --write-tree --messages master p4/split-browse` -> `checkout master` + `merge --no-ff -F
logs/msg_p4merge.txt` -> diff empty + re-measure every gate + post-merge pair -> **ASK about the tag
`v0.3.0-frontend-split`**, annotated, ON the merge commit). **THEN Stage 8** (`p4.9/typescript7`, its own branch, after the
merge).

**ASKED AND UNANSWERED at this stop: NOTHING - the `P4.collapse-2a` browser check came back as six yeses and is recorded.
The next thing owed by the user is the `P4.collapse-2b` browser check, before its commit, and one more before each
structural commit after it.** **ANSWERED, do NOT re-ask:** D24, D25, D26, D-5, D-13, D-15, D20, D21, D22, D23, D19, D16-D18,
the `P4.8` shortcut check, the `P4.collapse-2a` browser check, the `P4.collapse-2b` baseline check ("1. User: () 2. ok 3. ok 4. silent 5. ok"), **candidate D-16 - ruled DEFERRED to the Keycloak retrieval work, not a P4 fix**, EVERY budget question, the `q-select` decision, whether the
`:on-filter` binding-form defect got a number (it did not), what saved a note body at 2026-10-18 ~19:54, the `afdef08b` /
`5986ccb9` writes and the `473a0270` / `857348a5` `p4walk` / `move` scratch pair (DATA, recorded, kept). **Never restart the
backend. Never delete node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`. ASCII only
in anything you write.**

---

**SUPERSEDED BY THE BLOCK ABOVE - LIVE STATE BLOCK (2026-10-20, THIRD stop CLOSED: `P4.search-1` is committed AND its
docs are committed in the `docs(handoff+plan):` commit described below). Kept only as history: the collapse-2a block
above replaced it, and every number in this one describes the tree at `4b77e07` / `bf57293` (G40).**

**DONE AND COMMITTED - `P4.search-1`:** code **`3af8936`** (`refactor(frontend):`), capture pair **`4b77e07`**
(`test(baseline):`, `auth-shapes-20261020-p4.search1-bearer` + `smoke-20261020-p4.search1-anonymous`). Count measured
**87** at `4b77e07` (`git log --oneline v0.2.1..HEAD`, G40 — **this docs commit adds one more, so re-read it, never
quote it from a doc**), tree **DIRTY in docs only** (`docs/P4-PLAN.md`, `docs/P4-LOG.md`) **until** the
`docs(handoff+plan):` commit described below lands (`docs/P4-PLAN.md` + `docs/P4-LOG.md` + `docs/HANDOFF.md`); after it
the tree is **clean** and the scratch `logs/dbg_p4search1/` is gone (G51).
Gates as measured (no pipes, G39): **0 / 0 errors 0 warnings / 0 / 0 / 0 = 23 files / 414 tests** (412 at `P4.fix-5`,
+2 from the split `D-6` block). Greps: over-250 non-test **2** (`useSearch.ts` 321, `useLayoutPanels.ts` 266, both D20)
+ `BrowseView.vue` **953** = the collapse target; axios only `src/api/client.ts:1` + `client.test.ts:2`; PrimeVue imports
0; `": any"` 7, all comments/needles; scope proof vs `master` **empty**; G32 vditor css `30a06e30fc9bfb…` / 48 552 B /
70 callout lines. dist tip **`97e5e08fd70f14f2251280e6f6aa24a5f777da95620b67abae6d65187b919cc8`**
(`index-Pvnuw-9d.js` 775 038 -> `index-E0Tq3bd4.js` 775 057 B; CSS `index-BIVdJbVV.css` same name, 256 590 B) — **A/B ran
BOTH ways**: the two changed paths stashed rebuilt to **`456f3d5a3dcc232f…` EXACTLY** (the `P4.fix-5` link), restored
rebuilt to `97e5e08f…` again. **Both pair diffs: exit 1, ONE hunk (`@@ -1,4 +1,4 @@`), the header line only; NO probe
moved, so G27 is not invoked and no probe is DATA** (all 11 Bearer probes identical below line 1, fixtures 217 B /
963 B 9 keys, ghosts 2 B `[]`; all 11 anonymous GETs 401). Stack re-read at the capture: PG **7460** · MinIO **17484** ·
Keycloak **10696** · **backend 14436 :8085 — the same process as the `p4.fix-5` pair, never restarted, NEVER restart it**
· **Vite :5173 CHURNED 23932 -> 2812, a NEW process, named not explained away** (nothing in this step restarted it;
`stack.sh` records whoever holds the port; neither capture path goes through Vite, G44; re-read + re-probe `/` 200 and
`GET :5173/api/check-auth` with `Accept: application/json` -> 401 before any browser step, stop it before any npm
install/uninstall/ci, G30) · :8080 foreign **16784** (G3). **Vite churned AGAIN at the read taken right after the docs
commit: 2812 -> 22740, another NEW process, named and not explained away - re-read + re-probe `/` 200 and
`GET :5173/api/check-auth` with `Accept: application/json` -> 401 before the next browser step (G30).**
**What the step's own browser pass found and how it ended:** the first pass FAILED, verbatim **"Not working I type I see
on the right the spinner and nothing is shown"**, and after the first re-spelling was loaded, again verbatim **"Same
issue, nothing in the network tab"** — no request left the browser at all, which is why the reading looked for the
handler, not for the query (the full instrumented reading is in `P4-LOG.md` §4). `:on-filter` compiles to the **kebab**
vnode key, Vue's `emit()` looks a handler up in the **raw vnode props** (`@vue/runtime-core` :4570-4572), so QSelect's own
`emit('filter', value, done, abort)` (`QSelect.js:1295-1343`) found no handler — `filter()` still started (Vue camelizes
the kebab key into the DECLARED prop, `:1277` guard passed), the loading indicator was set (`:1283-1288`) and never
cleared, and `menu.value = true` — which lives INSIDE the done callback (`:1326-1335`) — was never reached: spinner, no
popup, no request. Fixed on the spot in the **event** form (the user picked it from two spellings, and chose **no defect
number**), re-measured: the served module now carries `onFilter: _ctx.onFilter`. The scratch `console.log`
instrumentation was reverted **byte-for-byte** from `logs/dbg_p4search1/SearchBar.vue.orig` (sha256
`4a7b2351e1b4c8e91d89c6c64674fb16b42dcab4d490fab5fd5f56d63ba81eb7`, re-verified with `sha256sum`) before the fix was
re-applied, and that scratch directory is deleted at this docs close (G51). The re-run then PASSED, verbatim **"It is
working fine, commit."** — one line, NOT the 10-item checklist: arrows walking, Enter, Tab picking only a highlighted
row, Esc keeping the text, what the no-matches popup looks like, the caret Quasar adds, text surviving blur, a pick
still ticking the checkbox (D-8) and a pick still opening the note are **not itemised** and go to Stage 6's per-step
walk.

**WHAT THE DOCS HALF OWED, AND WHAT THIS COMMIT LANDS (all five items are DONE here):**
1. `P4-LOG.md`: the §1 `P4.search-1` row (written at the previous stop), the §5 chain link `97e5e08f...` appended with
   the "CHAIN TIP" label moved off `456f3d5a...`, and §4's "PENDING" rung sentence replaced by the verbatim reports - the
   FAILED pass **"Not working I type I see on the right the spinner and nothing is shown"**, then **"Same issue, nothing
   in the network tab"**, then the instrumented reading (`onFilter CALLED` 0 times, `focus` / `keydown` / `onBlur` /
   `restoreText` fired, `filterAbort` fired, `.q-menu` 0, `optionsType array(0)`, every prop arrived incl. `onFilter` as
   a function in QSelect's DECLARED props), then the event-form fix, then the PASSING pass **"It is working fine,
   commit."** - with it said out loud that this is ONE line, NOT the 10-item checklist, and that arrows walking, Enter,
   Tab picking only a highlighted row, Esc keeping the text, what the no-matches popup looks like, the caret Quasar adds,
   text surviving blur, a pick still ticking the checkbox (D-8) and a pick still opening the note are **not itemised**
   and go to Stage 6's per-step walk.
2. `P4-PLAN.md`: the SECOND-stop block below RETIRED (kept verbatim as history, G40); **§A** (the count row's endpoints,
   gates 23 f / 414 t, the dist tip + its A/B, the stack row incl. Vite 2812 and the backend chain, `SearchBar.vue`
   199 -> **208**, `useSearch.test.ts` 803 -> **807**, and the stale "733" corrected in §A AND in §E.2), **§B**'s "still
   open" row **(0)** - ANSWERED (option 3: `q-select` inside `SearchBar`) and EXECUTED, do not re-ask - plus what that
   row still lists as open, **§I** (two new index rows, the `P4.collapse-1` pair row corrected - it landed as `8c0ce09`
   - and the "Still open / still owed" bullets, now naming this pass's rung and the `q-select` keyboard cells Stage 6
   owes), **§J** (superseded a third time: paste THIS block); **§E.2**'s Stage-6 change list taken from five to
   **SEVEN** so the live gate section matches §0.3 / §I.
3. `HANDOFF.md` **§0.1** (stack re-read, Vite churned, the backend chain), **§0.2**'s P4 row (`P4.collapse-1`,
   `P4.fix-5`, `P4.search-1` DONE; tests 410 -> **414**; the open-decision sentence replaced by "ANSWERED and EXECUTED
   2026-10-20"), **§0.3**'s R8 + R4 rows (R8: the next code step is the `P4.collapse-2` model facade, and Stage 6's
   **intentional changes are now SEVEN** - the 7th is the `q-select` keyboard behaviour: arrows walk the list, Enter
   picks, **Tab picks a highlighted row** unless `disable-tab-selection` is set, `QSelect.js:824-829` + `:837-840`, the
   highlight starts at -1 so Tab picks only after an arrow has highlighted; R4: the two answers this step took - the
   option-3 choice and "no defect number") and **§0.4** ("paste the LIVE block at the top of `P4-PLAN.md`", not §J).
4. The scratch `logs/dbg_p4search1/` is **removed** (it was git-ignored, G51). `SearchBar.vue` had been restored from it
   **byte-for-byte** before the fix was re-applied: sha256
   `4a7b2351e1b4c8e91d89c6c64674fb16b42dcab4d490fab5fd5f56d63ba81eb7`, re-verified with `sha256sum`.
5. This `docs(handoff+plan):` commit - message under git-ignored `logs/`, `head -1`'d first (G43), only
   `docs/P4-PLAN.md docs/P4-LOG.md docs/HANDOFF.md` added - and **every gate, grep, dist value and the scope proof
   re-measured after it** (G40).

**THEN `P4.collapse-2` (nothing re-openable): D25 = shape (B), D26 = ① ONE `reactive` MODEL PROP.** First code step = the
`BrowseModel` façade (one exported named type, ONE composable <= 250, façade only — no new refs, no second source of
truth, no `any`), then `BrowseChrome.vue` (10 bindings) / `BrowseNoteDialogs.vue` (15, template 108-131) /
`BrowseNodeDialogs.vue` (11, 133-150) / `BrowseOtherDialogs.vue` (14, 103-106 + 152-164), each with a G50 test pair; then
delete the `return {…}` at **806-892 = 87 lines** -> `<script setup>` (G39's `TS18004` lives exactly there; drop names
the template truly does not bind: `formatShortDate` 652, `closeDialogHistory`, `newNoteInput` — or eslint fires); view
target **<= 200** from **953** (template 165 + style 57 = 222 already exceed 200), **no weight into `DesktopLayout.vue`
244 / `MobileLayout.vue` 210**; style rules travel with the markup they can match (`button{}` -> the chrome,
`:deep(.q-item__section--side > .q-icon)` -> MenuList; `p{}` / `.header-image` / `.my-app-dark` / `.my-app-day` /
`.vditor--dark` are dead here, not cleaned — D18, G41). **Ask for the browser check BEFORE each structural commit**,
then pair, commit, docs. Then **Stage 6** (the 22-step per-step walk with evidence, `npm audit` both scopes owed since
`P4.6`, the **seven** intentional changes: step 11, step 13 twice, step 20, the 19/20 assistant panel, step 12 on both
paths, the keyboard, and the `q-select` keyboard behaviour; the `P4.7` cells 2-7; candidate D-14), **Stage 7** (docs
sign-off, `git merge-tree` dry run, `merge --no-ff`, re-measure, then **ASK about the tag** `v0.3.0-frontend-split`),
**Stage 8** (`p4.9/typescript7-strict`).
**ASKED AND UNANSWERED at this stop: nothing — the pass was answered.** **ANSWERED, do not re-ask:** D24, D25, D26,
D-5, D-13, D-15, D20, D21, D22, D23, D19, D16-D18, D8-D12/D12b, D4, every budget question, the search-dropdown keyboard
decision (option 3), whether the binding-form defect gets a number (**NO — fixed on the spot**), the 19:54 write, the
`afdef08b` / `5986ccb9` writes. **THE ONLY ASKS LEFT IN P4 (ask, never answer): the BROWSER CHECK owed BEFORE each
`P4.collapse-2` structural commit** (Vite **2812** :5173 and backend **14436** :8085 are UP, so each ask is doable
immediately), **the `P4.7` browser cells 2-7, one cell at a time**, **the Stage 6 22-step walk, per step, with
evidence, Vite up**, and **at Stage 7 the tag** `v0.3.0-frontend-split`.

---

**SUPERSEDED BY THE BLOCK ABOVE — IN FLIGHT (2026-10-20, SECOND out-of-context stop). LIVE STATE BLOCK -
the two paragraphs below it marked SUPERSEDED describe the draft half-way through `P4.search-1` and are kept only
as history. RETIRED 2026-10-20 AT THIS STOP'S CLOSE: the step it describes is COMMITTED (`3af8936` + pair `4b77e07`),
the browser pass it owed RAN and is recorded in `P4-LOG.md` §4, and every number in this block describes the tree at
THAT moment (G40) — read the LIVE block above, not this one.**

HEAD **`ff1af8a`**, branch `p4/split-browse`, count `git log --oneline v0.2.1..HEAD` = **85** (measured, G40).
**DIRTY, 4 files, nothing of `P4.search-1` committed yet:** `docs/P4-PLAN.md` (this block + the `P4.collapse-1`
rows), `docs/P4-LOG.md` (**§4 gained the needle retirement record**, see below),
`frontend/notenode-app/src/components/SearchBar.vue` (**rewritten: `q-input` + `q-menu` -> `q-select`**, 199 lines),
`frontend/notenode-app/src/features/search/useSearch.test.ts` (**three** source-text blocks re-pointed/retired,
803 lines).

**`P4.search-1` CODE IS DONE AND GATED - THE BROWSER PASS IS OWED BEFORE ANY COMMIT** (the rule that governs
every remaining step; the pass was ASKED and not answered when this stop happened). Gates, measured without pipes
from `frontend/notenode-app` (G39): **format:check 0 / typecheck 0 / lint 0 errors 0 warnings / build 0 / npm test
0 = 23 files / 414 tests** (412 before, +2 from the re-pointed D-6 block; the 412 pre-existing ones green
unchanged). Greps: over-250 non-test still exactly **2** (`useSearch.ts` 321, `useLayoutPanels.ts` 266, both D20)
+ `BrowseView.vue` **953** = the collapse target; axios only `src/api/client.ts:1` + `client.test.ts:2`; PrimeVue
empty; `": any"` 7 matches, all comments/needles; `git diff --stat master p4/split-browse -- backend setup scripts
frontend/notenode-app/package-lock.json` **empty**; G32 vditor css `30a06e30fc9bfb…` / 48 552 B / 70 callout lines.
dist (from `frontend/notenode-app`, G42): **`3c8b8f66304eb879ada12bf711fb839cfffe3a9afe02a501e2c811b1009b4e61`**
(`index-Pvnuw-9d.js` 775 038 B -> **`index-BX5sg8ID.js` 775 061 B**; CSS chunk **same name and same size**
`index-BIVdJbVV.css` 256 590 B - no style rule touched). **A/B ran BOTH ways** (the `P4.4d` recipe): the two changed
paths stashed -> rebuilt **`456f3d5a3dcc232f…` EXACTLY** (the `P4.fix-5` link), stash popped -> rebuilt
**`3c8b8f66…` again**, so the new link is the change, not drift. **Re-measure all of it after the commit (G40).**

**What the draft's three known problems became.** (1) `PropType` imported again - typecheck was RED on exactly
that. (2) The plan named **two** failing needles; the test run found a **THIRD** one (`P4.3`'s renderer pin
`<q-item v-for="o in filteredSuggestions" …>` + `:name="getIcon(o)"` + `:color="o.loaded ? 'positive' : ''"`).
All three are **re-pointed or retired with a record written in `P4-LOG` §4** ("Needles retired / re-pointed by
`P4.search-1`"), counted with `split` and with **tag-/import-/call-shaped needles only** (G50: the new
`SearchBar.vue` header comment quotes `q-input`, `q-menu`, `no-focus`, `updateInputValue` - a bare `no-focus`
counts 1 there). D-6's fact survives split: parent-owns-the-options pinned (1/1/1 + the emit order), "a pick
closes the dropdown" now a **citation** to quasar 2.35.1 `QSelect.js:627-634` (no test here drives a click;
component tests are P6.5's). D-15's four needles answer **0**; the guarantee moved into Quasar (`:1399-1400`
`noRefocus`+`noFocus`, `:641` refocus on a pick, `:413` rows are `tabindex: -1`) - **D-15 stays CLOSED on
`P4.fix-5`, this step neither re-opens it nor claims a new closure.** (3) typecheck then found a fourth thing the
plan did not name: `:on-filter` must match Quasar's declared `(inputValue, doneFn, abortFn)` (TS2322), and
`doneFn`'s callback is not optional in the type, so `update()` alone is TS2554 - the file passes a named no-op
(`NO_OPTIONS_TO_SET`).

**Three request-shaping facts measured in Quasar's own source and fixed in the component (no gate sees any of
them; named in the file header and in `P4-LOG` §4):** `showPopup()` calls `filter()` too (`QSelect.js:1724-1726`)
and a click in the control opens the popup (`:1926-1955`), so an unguarded emit would fire a FTS request the
`q-input` never fired (a click into an empty box would ask `/notes/search` with an empty query) ->
`if (val !== props.modelValue)` guards both emits; `updateInputValue(val)` with ONE argument re-fires
`filter(val)` (`:1271`), which re-opens the popup the pick just closed (`:1317-1338`) and fires a second search ->
every call in this file passes `noFiltering = true`; QSelect's focusout runs `resetInputValue()` (`:1921-1925`,
`:1742-1751`, keeps a label only with `fill-input`) which would empty the display text when focus leaves,
and `use-field` defers the focusout by `setTimeout(…, 0)` emitting `blur` **before** that reset
(`use-field.js:508-530`, `:525` then `:528`) -> the text is restored in a `nextTick` behind `@blur`. All three keep
shipped behaviour. Two inventions of the draft were **removed** to stay faithful: `dense` on the option `q-item`
(Quasar's own rows are not dense, `optionsDense` default false, `:111`) and `size="xs"` on the row icon.

**Stack re-read 2026-10-20 (`scripts/stack.sh status`, never trust a recorded pid):** PG **7460** :5432 · MinIO
**17484** :9000 · Keycloak **10696** :8081 · backend **14436** :8085 (**NEVER restart**) · Vite **:5173 pid 23932**
(churns - re-read and re-probe `/` 200 + `GET :5173/api/check-auth` with `Accept: application/json` -> 401 before a
browser pass; stop it before any npm install/uninstall/ci, G30) · :8080 foreign **16784** (G3).

**ORDER TO FINISH `P4.search-1` (nothing else may start before it lands):** **(a) ask the user for the browser
pass and wait for the report** - keep typing through the 300 ms pause; ArrowDown opens the list and arrows walk
it; Enter picks; Tab picks only a row an arrow has highlighted (`:824-829` + `:837-840`); Esc closes and keeps the
text; **what the popup looks like when there are no matches** (Quasar adds no row - `getAllOptions` returns void 0
at `:1107-1121`, no `no-option` slot and no `no-option-label` here - but the popup itself still opens: is the empty
box acceptable, or is it a defect?); the caret/dropdown arrow icon Quasar adds; the box keeping its text when focus
leaves; a pick still ticking the notes checkbox (**D-8**) and still opening the note; (b) code commit
`refactor(frontend): P4.search-1 …` with the message under git-ignored `logs/` (`head -1` first, G43),
`git add` only `SearchBar.vue` + `useSearch.test.ts`; (c) capture pair vs the `p4.fix5` pair (`SHAPE_LABEL=p4.search1-bearer`,
then `smoke.sh --save` + immediate rename; pass = **exit 1, ONE hunk, the header line only**; a moved probe is DATA,
G27 - the backend pid is a NEW process 14436, that fact is named in the pair, not explained away); (d) `docs(handoff+plan):`
commit carrying the `P4-LOG` **§1 row** + **§5 link** (`3c8b8f66…`, with the A/B as measured) + the §4 record already
written (**its "PENDING" rung sentence replaced by the verbatim browser report**), this file's §A/§B/§I/§J and
`HANDOFF` §0.1/§0.2/§0.3; (e) re-measure every gate after the commits (G40).

**THEN `P4.collapse-2` (nothing re-openable): D25 = shape (B), D26 = ① ONE `reactive` MODEL PROP.** First code
step = the model façade (`BrowseModel`, one exported named type, built by ONE composable <= 250, façade only - no
new refs, no second source of truth, no `any`), then the four components `BrowseChrome.vue` (10 bindings) /
`BrowseNoteDialogs.vue` (15, template 108-131) / `BrowseNodeDialogs.vue` (11, 133-150) / `BrowseOtherDialogs.vue`
(14, 103-106 + 152-164), each with a G50 test pair; then delete the `return {…}` at **806-892 = 87 lines** ->
`<script setup>` (G39's TS18004 lives exactly there; drop names the template truly does not bind: `formatShortDate`
652, `closeDialogHistory`, `newNoteInput` - or eslint fires). View target **<= 200** from 953; template 165 + style
57 = 222 already exceed 200; `DesktopLayout.vue` 244 / `MobileLayout.vue` 210 get NO weight. Style rules travel
with the markup they can match (`button{}` -> the chrome; `:deep(.q-item__section--side > .q-icon)` -> MenuList;
`p{}` / `.header-image` / `.my-app-dark` / `.my-app-day` / `.vditor--dark` are dead here, not cleaned - D18, G41).
**Ask for the browser check BEFORE each structural commit**, then pair, commit, docs. Then Stage 6 (the 22-step
per-step walk + `npm audit` both scopes + the seven intentional changes now: step 11, step 13 twice, step 20, the
19/20 assistant panel, step 12 on both paths, the keyboard, **and the new search `q-select` keyboard behaviour**),
then Stage 7 (ask about the tag), then Stage 8.

**ASKED AND UNANSWERED when this stop happened: the `P4.search-1` browser pass.** Everything else open in P4 is
still the same evidence debt (`P4.7` cells 2-7, Stage 6's per-step walk, the keyboard pass, candidate D-14) plus
the tag at Stage 7. **ANSWERED, do not re-ask:** D24, D25, D26, D-5, D-13, D-15, D20, D21, D22, D23, D19, D16-D18,
D8-D12/D12b, D4, every budget question, the 19:54 write, the `afdef08b` / `5986ccb9` writes.

---

**SUPERSEDED HISTORY BELOW (2026-10-20 first stop).** HEAD `ff1af8a`, branch
`p4/split-browse`. Committed and safe: `077c369` + pair `8c0ce09` (`P4.collapse-1`, the `git mv` half, docs `25051c6`);
`b4b8f49` (D25 shape B + D26 one reactive model prop recorded); `0d0ddf8` + pair `d053b08` (`P4.fix-5` = D-15 fixed:
`<q-menu ... no-focus>` + `ref="searchInput"` + `focus()` after a pick, gates 0 / 0-0 / 0 / 0 / 23 files 412 tests, dist
tip `456f3d5a3dcc232f...`, A/B both ways, chain extended in `P4-LOG` 5); `ff1af8a` (docs).

**SUPERSEDED - the draft, half-done at the first stop: `P4.search-1`.** The user chose **option 3 - `q-select` inside `SearchBar`** for
keyboard selection of the dropdown, and chose to do it **now, before `P4.collapse-2`**. `src/components/SearchBar.vue`
has been REWRITTEN (q-input + q-menu -> `q-select` with `use-input`, `hide-selected`, `input-debounce="300"`,
`option-label="label"`, `:on-filter="onFilter"`, a `v-slot:option` renderer keeping `getIcon` + the `loaded` colour, and
`onPick` emitting `select` then `updateInputValue(props.modelValue)` so the typed text survives a pick). Props and
emits are unchanged, so the chrome's 10 bindings and the 192-line model-prop arithmetic do not move. Three known
problems with that draft, all unresolved: **(1) `PropType` is used but not imported** - `npm run typecheck` fails now;
**(2) two existing test blocks will FAIL** - the D-6 needle quotes `<q-menu v-if="filteredSuggestions.length > 0"
v-model="suggestionsOpen" no-focus>` and the D-15 block quotes `ref="searchInput"`,
`const searchInput = ref<{ focus: () => void } | null>(null);` and `searchInput.value?.focus();` - all three strings
are gone with the q-input/q-menu pair, and under this repo's rule they must be **re-pointed or retired with a record in
`P4-LOG` 4**, not deleted; **(3) no gate has been run since the rewrite and no browser pass has been taken**, so
nothing may be committed yet. QSelect facts measured for it: arrows + Enter are Quasar's, Esc closes without clearing
the typed text (`QSelect.js:830-833`), **Tab SELECTS the highlighted row unless `disable-tab-selection` is set**
(`:145`, `:837`) - recorded as Stage 6 **intentional change 7**; with `on-filter` present Quasar does not filter the
`options` array itself (`:1277`, `:1685`, `:1823`), which is what keeps `useSearch` in charge; and
`onAutocompleteSearch()` takes no argument (`useSearch.ts:216`) so `update:modelValue` MUST be emitted before `search`.
Order to finish it: typecheck / lint / test / format -> re-point or retire those two needles + record it in `P4-LOG` 4 ->
the user's browser pass BEFORE committing (keep typing through the 300 ms pause; arrows walk the list; Enter picks;
Tab picks; Esc closes and keeps the text; no-matches shows nothing as it did before; a pick still ticks the notes
checkbox - D-8; a pick still opens the note) -> code commit `P4.search-1` -> capture pair (diff vs the
`p4.fix5` pair, pass = exit 1, ONE hunk, header line only) -> `P4-LOG` 1 row + 5 link -> this file and `HANDOFF`.

Stack (re-read, G40): PG 7460 :5432, MinIO 17484 :9000, Keycloak 10696 :8081, backend 14436 :8085 (NEVER restart),
Vite 10584 :5173, :8080 foreign 16784. Then the collapse (D25 = B: `BrowseChrome.vue` 10 bindings,
`BrowseNoteDialogs.vue` 15, `BrowseNodeDialogs.vue` 11, `BrowseOtherDialogs.vue` 14; D26 = one `reactive` model prop,
`BrowseModel` type built by one composable <= 250, facade only), then delete `return {...}` at 806-892 ->
`<script setup>`, then Stage 6 (seven intentional changes now, the keyboard pass, the P4.7 cells 2-7, `npm audit` both
scopes), Stage 7 (merge, then ASK about `v0.3.0-frontend-split`), Stage 8 (`p4.9/typescript7-strict`), P5.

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
| Phase boundary | annotated tag **`v0.2.1` → `1d8cecb`** (P3 `--no-ff` merge). Post-tag commits: **count with `git log --oneline v0.2.1..HEAD` (G40 — it answered **78** at `5845e3e`, **79** at `077c369`, **81** at `8c0ce09` once the docs commit `25051c6` and the pair landed 2026-10-20, **87** at the `P4.search-1` pair
`4b77e07`, **88** at its docs commit `bf57293`, **90** at the `P4.collapse-2a` pair `5c718fd` (re-measured 2026-10-20 at
the FIFTH stop; **91** from the moment this step's `docs(handoff+plan):` commit lands; **re-measured 2026-10-21 at the `2g` pair commit
`b8defc6`: 100**, and **101** from the moment the `2g` docs commit lands), never quote a number from a doc** |
| Other tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4`; **no tag** for the P1.1 graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| Stack (`scripts/stack.sh status` — re-read it, never trust a recorded pid) | Re-read at the `P4.8` close (2026-10-19): PG :5432 (**7448**) · MinIO :9000 (**24984**) · Keycloak :8081 (**23732**) · **backend :8085 (31268** — Boot 4.1.1 / Tomcat 11.0.27, the same process every 20261017 / 20261018 / **20261019** capture was taken on, **never restarted; do not restart it**) · **Vite :5173 UP** (pid churns every read — re-read at the `P4.collapse-1` close (2026-10-20): **21252**; re-probed `/` **200** and `GET :5173/api/check-auth` with `Accept: application/json` → **401**, so the proxy is intact; stop it before any `npm install/uninstall/ci`, G30) · :8080 foreign (**19180**), leave alone (G3). No `npm install/uninstall/ci` ran in `P4.7` or `P4.8`, so G30 never triggered; `npm audit` (**both scopes**) is **owed at Stage 6**. **Re-read again 2026-10-20 after `scripts/stack.sh start` — at that read everything except Postgres was DOWN:** PG :5432 **7460** · MinIO :9000 **17484** · Keycloak :8081 **10696** · backend :8085 **14436** (`Started CoreApplication in 3.656 s`, `GET :8085/api/check-auth` with `Accept: application/json` → **401**) · Vite :5173 **10584** · :8080 foreign **16784** (G3). **The recorded 31268 process is GONE and 14436 is a NEW process: the "never restarted" chain every 20261017 / 20261018 / 20261019 capture was taken on is BROKEN from 2026-10-20 — that is DATA (G27), not code, and it must be named in the next capture pair rather than explained away. **Re-read a THIRD time at the `P4.search-1` capture (2026-10-20) and again right after the docs commit: PG :5432 7460 · MinIO :9000 17484 · Keycloak :8081 10696 · backend :8085 14436 — UNCHANGED from the
previous read, i.e. the SAME process the `p4.fix-5` pair and the `P4.search-1` pair were both taken on, never restarted,
NEVER restart it (the broken 20261017-20261019 chain named above stays broken and is named in both 2026-10-20 pairs, not
explained away) · Vite :5173 CHURNED 23932 -> 2812 at the capture, a NEW process, named not explained away; **it churned AGAIN at the
read taken right after the docs commit, 2812 -> 22740, another NEW pid, re-probed `/` 200 and
`GET :5173/api/check-auth` -> 401** (nothing in this step
restarted it; `stack.sh` records whoever holds the port; neither capture path goes through Vite, G44; re-read and
re-probed `/` **200** and `GET :5173/api/check-auth` with `Accept: application/json` -> **401** before the browser pass;
stop it before any `npm install/uninstall/ci`, G30) · :8080 foreign 16784 (G3).** **Re-read a FOURTH time 2026-10-20 at the
`P4.collapse-2a` capture and again after the A/B: PG :5432 7460 · MinIO :9000 17484 · Keycloak :8081 10696 · backend :8085
14436 — STILL the same process the `p4.fix-5`, `P4.search-1` and `P4.collapse-2a` captures were all taken on, not restarted
since, NEVER restart it — · Vite churned a THIRD time in this session, 22740 -> 25232, another NEW process, re-probed `/`
**200** + `GET /api/check-auth` with `Accept: application/json` **401**, churn named and not explained away (G44: no capture
path goes through Vite; re-read + re-probe before every browser ask) · :8080 foreign 16784 (G3).** |
| Gates (measured 2026-10-19 **after `P4.8`'s two commits `cc7e0b6` + `70ea1d4`**, **re-measured 2026-10-20 at the
`P4.search-1` close and again after its docs commit**, no pipes) | typecheck **0** · lint **0 errors / 0 warnings** — `@typescript-eslint/no-explicit-any` is **`error`** since `4bff192` (D9 delivered: the last `any` is gone and the rule is armed, and 0/0 WITH it armed is the proof) · build **0** · format:check **0** · `npm test` **0** (**23 files / 410 tests**: 22 f / 385 t → **`P4.8` 23 f / 410 t**, the +1 file / +25 tests being `useShortcuts.test.ts`;
→ **`P4.search-1` 23 f / 414 t** (412 at `P4.fix-5`, **+2** from the split `D-6` block; no pre-existing test was changed
and all 412 were re-measured passing with the change in place); **the 385 pre-existing tests were re-measured passing UNCHANGED with the move in place**, before that file existed — the preservation proof) · `npm audit --omit=dev` **0** + full **6 HIGH** (`braces@3.0.3`, no fixed release — **D11 accepted**, re-check at P6) — **not re-run for `P4.7`**: nothing was installed (G30); it is owed at Stage 6, both scopes | **Re-measured 2026-10-20 at the `P4.collapse-2a` close, once before the commit and again
after both commits (G39/G40): typecheck **0** / lint **0 errors 0 warnings** (`no-explicit-any` still `error`) / build **0**
/ format:check **0** / `npm test` **0 = 24 files / 435 tests** (414 at `P4.search-1`: **+1 file / +21 tests** =
`useBrowseTreeWiring.test.ts`; the 414 pre-existing tests were re-measured green with the move in place = the preservation
proof); `npm audit` NOT re-run — nothing was installed (G30), still owed at Stage 6, both scopes |
| Gates, `P4.collapse-2g` (measured 2026-10-21 **on the COMMITTED tree `b8defc6`**, no pipes, git-ignored `logs/g9_tc.txt` / `g9_lint.txt` / `g9_fmt.txt` / `g9_build.txt` / `g9_test.txt`) | typecheck **0** / lint **0 errors 0 warnings** (`no-explicit-any` still `error`, `vue/no-mutating-props` still `error` with D27's `shallowOnly`) / build **0** / format:check **0** / `npm test` **0 = 26 files / 492 tests** - the SAME count `2c` left, because `2g` adds no test file and removes none, it re-points nine; `npm audit` NOT re-run, nothing was installed (G30), both scopes still owed at Stage 6 |
| dist tree hash chain (from `frontend/notenode-app`, G42) | chain tip **`8d0fa4d1391a088ce08a2f9ed0f7f5c1180f86905d9d2cb4464894810d3c81b2`** (`P4.collapse-2a` **`f3e3845`** + pair
**`5c718fd`**: `index-E0Tq3bd4.js` 775 057 B -> `index-dEwAekw2.js` **775 529 B**, +472 B, while the CSS chunk **renamed**
`index-BIVdJbVV.css` -> `index-DWn6PpH1.css` at the **same 256 590 B** — a renamed chunk means changed bytes (G41), no claim
made about the CSS either way; the **A/B was re-run AFTER the commits, both directions** — the four re-written paths checked
out from `bf57293` with `src/features/browse/` removed rebuilt **`97e5e08f…` EXACTLY**, the restored tree rebuilt
`8d0fa4d1…` again — and the 7-file manifest was verified 7/7 with `sha256sum -c` **from the directory that holds `dist`**
(G51: the trap was hit again and is named, not hidden); **one probe DID move in this step's pair and it is DATA**, see
`P4-LOG.md` §1 + §5), before it **`97e5e08fd70f14f2251280e6f6aa24a5f777da95620b67abae6d65187b919cc8`** (`P4.search-1` **`3af8936`** + pair
**`4b77e07`**: `index-Pvnuw-9d.js` 775 038 B -> `index-E0Tq3bd4.js` **775 057 B**, +19 B, while the CSS chunk kept BOTH
its name and its size (`index-BIVdJbVV.css`, 256 590 B) - a component change that authors no style rule; the A/B ran
BOTH ways: the two changed paths stashed rebuilt to `456f3d5a…` **exactly**, the restored tree rebuilt to `97e5e08f…`
again; re-read from `frontend/notenode-app` after the docs commit and unchanged, G40/G42), before it
**`456f3d5a3dcc232f…`** (`P4.fix-5` **`0d0ddf8`**, full `456f3d5a3dcc232fab39b6ccecbff0e99181cc3e364012054981f649b0de2818`; JS chunk `index-DhcDPEWA.js` 774 965 → `index-Pvnuw-9d.js` **775 038 B**, CSS chunk **unchanged name and size** `index-BIVdJbVV.css` 256 590 B — a renamed chunk means changed bytes (G41), no claim is made about the CSS either way; the A/B ran BOTH ways again: the two changed files stashed rebuilt to `3f58a599…` **exactly**, restored rebuilt to `456f3d5a…` again), before it **`3f58a599ae1b1630`** (`P4.collapse-1` rename, full `3f58a599ae1b1630b15b718c5269aff4a4da396f973eb64023e4c895f7941011`; assets `index-DhcDPEWA.js` 774 965 B + `index-BIVdJbVV.css` 256 590 B; the A/B ran BOTH ways — the stashed pre-rename tree rebuilt to `1c4730d0…` exactly, the restored tree rebuilt to `3f58a599…` again), before it **`1c4730d001be4681`** (`P4.8`, full `1c4730d001be46819553b8b38e063ad30dc7d15f4702695bcac97616173f7eda`), before it **`1faa2a8e692dda52`** (`P4.7a`, full `1faa2a8e692dda52ec4572fc23bf8937e88f368ca06813e23a35d2cd53cc46e0`), `bc2bf177f99c4f9b` (`P4.7` move) and `5d87ebf2032e5d32` (`P4.6`). The **A/B was re-run a third time** (the `P4.4d` / `P4.5b` / `P4.7` recipe): the three `P4.8` paths were stashed — the tree fell back to `Browse.vue` **985** with no `features/navigation/useShortcuts*` — and rebuilt to **`1faa2a8e…` exactly**; the stash was popped and the rebuild gave **`1c4730d0…` again**, so the build is deterministic **both ways** and the new link is the change, not drift. Builds ship 7 assets: `index-BgyQ10TK.js` 773 034 → `index-D1WToj_L.js` 774 561 → `index-BmeGDcoy.js` 774 731 → **`index-5TVG25Qc.js` 774 961 B**; the CSS chunk renamed three times (`index-D1m1ZpFp.css` → `index-CY6FKb6v.css` → `index-CBIrbbvP.css` → **`index-CYInVTVa.css`**) at the **same 256 590 B** each time — a renamed chunk means changed bytes, **no claim of byte-identical CSS** (G41). The new link is recorded as the **baseline**, not a neutrality proof, and its 7-file manifest was verified with `sha256sum -c` **from the repo root** (G51). **A trap this row owns:** `build` is `vue-tsc -b && vite build`, so while the new test file had a dead destructure the build failed **before vite** and `dist/` still held the `P4.7a` artefacts — `1faa2a8e…` is **not** a `P4.8` link and was not recorded as one. Full chain + the `P4.0` era boundary (`013c105859cc16bd` before / `dcbd16ce10f1ac80` after — **never compare across it**): [`P4-LOG.md`](P4-LOG.md) §5. Append one link per step, always from `frontend/notenode-app` |
| dist chain tip **2026-10-21** | **`2179dd93193314d89092d167f7b136aa6748a9deeeae1b8e80f7c064676a611f`** (`P4.collapse-2g` **`b4005b4`** + pair **`b8defc6`**): 7 assets, `index-CAxauhXh.js` 776 527 B -> **`index-BS0s6MkG.js` 773 535 B** (-2 992 B) while the CSS chunk **renamed** `index-CuqHdwOk.css` -> **`index-qsucLJgo.css`** at the **same 256 590 B** (G41, no neutrality claim, no claim about the CSS); **the A/B was re-run BOTH ways at the docs close 2026-10-21** - the ten paths checked out of `8175537` rebuilt **`f1517508...` EXACTLY** (chunks back verbatim, so the build is deterministic backwards) and the committed tree rebuilt `2179dd93...` twice running (forwards); manifest `logs/dist_manifest_p4_collapse2g.txt` re-checked **7/7 OK** with `sha256sum -c` **from `frontend/notenode-app`** (G51). Full text: [`P4-LOG.md`](P4-LOG.md) §5 |
| `BrowseView.vue` (was `Browse.vue` until `P4.collapse-1` `077c369`) | **731** lines as of `P4.collapse-2g` (re-measured 2026-10-21 on the COMMITTED `b8defc6` tree: `<template>` **1-119**, `<script setup lang="ts">` **121-673** = **197** code + **315** comment-only + **40** blank, `<style scoped>` **675-731** (57), template + style = **176** = the floor, and **there is NO returned object left to range** - G39's `TS18004` is retired). The numbers further below describe the **845** tree and are STALE (953 -> 845 at `2a` -> 822 at `2b` -> 812 at `2c` -> **731** at `2g`). Started 2 294; 1 799 at `P4.4d`; `P4.5` 1 402; `P4.5a` 1 406; `P4.5b` 1 414; `P4.6` 1 037; `P4.7` 985; `P4.8` 953; **`P4.collapse-2a` → 845**). **Measured for the collapse on the 845 tree (the 953-tree ranges below are kept as history only and are STALE):** template **`1-165`** (165 lines, **not one line changed by `P4.8`** — its −32 is all in the script), `<script lang="ts">` **`167-787`**, `<style scoped>` **`789-845`** (57), and the `return {…}` block at **`698-784 = 87 lines`** (same size, moved 108 lines earlier; `167-895` / `897-953` / `806-892` were the 953-tree ranges) — that block is what `<script setup>` deletes, and it is exactly where **G39's `TS18004`** lives. Template blocks, measured: chrome **2-57**, `<DesktopLayout>` **63-80**, `<MobileLayout>` **82-100**, the **eleven dialogs 103-164** (11 `<XxxDialog` opens: About 104, NetworkError 106, RenameNote 109, NewNote 117, DeleteNote 120, MoveNote 124, NewNode 134, DeleteNode 142, RenameNode 145, History 153, Attachment 156). Still in the view: the template, the `setup()` wiring + its `return {…}` and the two dead `formatShortDate` copies kept on purpose (`P4.7`); **the shortcuts are gone** — `P4.8` moved the stubs `:469-471`, `handleKeyDown` `:492-549`, `removeEventListener` `:552` and `addEventListener` `:558`. Next biggest **non-test**: `useSearch.ts` **321**, `useLayoutPanels.ts` **266** (both D20 by name), `useMarkdownEditor.ts` 249, `vditorConfig.ts` 249 (**no headroom** — `P4.7` respected that), `DesktopLayout.vue` **244** (6 lines of headroom: the collapse cannot push template weight into it), `useNoteRenameAndMoveDialogs.ts` 238, **`useBrowseTreeWiring.ts` 217 (NEW, `P4.collapse-2a`)**, `treeOps.ts` 210, `MobileLayout.vue` 210, `useMenu.ts` 207, `useNoteNewAndDeleteDialogs.ts` 203, **`useHistoryPanel.ts` 199**, **`HistoryDialog.vue` 183** (its ≤ 250 target met), `HelpPage.vue` 178, `useNodeRenameAndDeleteDialogs.ts` 178, **`useHistoryPreview.ts` 154**, **`useAttachments.ts` 153**, `treeStore.ts` 151, **`useShortcuts.ts` 140 (NEW, `P4.8`)**, `useNoteRowSelection.ts` 124, **`noteService.ts` 120**, `useNewNodeDialog.ts` 109, `useNoteDialogs.ts` 100 (composer), `useNodeDialogs.ts` 85 (composer), **`AttachmentDialog.vue` 97**, `useUnsavedChangesGuard.ts` 82, `expandKeys.ts` 80, **`useHistory.ts` 65**, `editorStore.ts` 53, `noteEditorPort.ts` 41 · **`SearchBar.vue` 199 -> 208** (`P4.search-1` rewrote it: the `q-input` + `q-menu` pair became
a `q-select`; still inside the 250 budget, so still not a budget case). Biggest **test** files (D20: exempt):
`useSearch.test.ts` **807** (803 on the `P4.fix-5` tree; **this row used to say 733 - stale**, corrected 2026-10-20), **`useHistory.test.ts` 667 (NEW)**, `treeStore.test.ts` 531, `useNoteRenameAndMoveDialogs.test.ts` 476, `useNoteRowSelection.test.ts` 467, `vditorConfig.test.ts` 426, **`useShortcuts.test.ts` 425 (NEW, 25 tests)**, `useAttachments.test.ts` 406 (NEW), `useNoteNewAndDeleteDialogs.test.ts` 399, **`client.test.ts` 358** (301 at `P4.6`), `treeOps.test.ts` 345, `notesStore.test.ts` 310; the rest ≤ 288. Every move that produced these numbers is a row of [`P4-LOG.md`](P4-LOG.md) §1 |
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
| **D27** (2026-10-20, `P4.collapse-2c`) | the lint question the first D25 component raised: `vue/no-mutating-props` stays **`error` app-wide** and is narrowed with the rule's OWN option `shallowOnly: true` - NOT an inline disable, NOT a rule downgrade, NOT a `vue/multi-word-...`-style exemption | Written where the rule lives, `frontend/notenode-app/eslint.config.mjs`, in that file's own style (every override carries its reason). Why it came up: `BrowseChrome.vue` is fed ONE `reactive` model prop (D26 option 1) and writes `model.x` in three places - the `lt-md` drawer toggle, the `q-drawer` `v-model`, the `SearchBar` `v-model` - which are writes to PROPERTIES of a reactive view the parent built, unwrapped onto the ref that owns them (`useBrowseModel.test.ts` pins identity + write-through + `toRaw`), not reassignments of the prop. **Measured, not assumed:** default options = **3 errors**, all three in that chrome; with `shallowOnly` = **0 errors / 0 warnings app-wide**, and a real prop reassignment still errors. The alternatives were measured too: an `eslint-disable-next-line` before a tag **does not work** (the report lands on an attribute line inside a multi-line tag; a comment inside a tag is a parse error), a block `eslint-disable` / `eslint-enable` pair **does** work (3 pairs -> 0 errors) but adds 6 lines to moved markup and prettier then asks for a reformat. Pinned by `BrowseChrome.test.ts`: the config names the option **once** and the shipped templates carry **0** `eslint-disable`. **What D27 does NOT answer is candidate D-17** (the prop is over-broad: every D25 child gets all 17 members and needs a subset - the chrome needs 10), ruled at the dialog step, D18. **Do not re-ask D27; do not add a lint override without asking** |
| **D24** (2026-10-19) | the COLLAPSE question (953 → ≤ 200) answered **(a) NEW COMPONENT(S)** — not a named exception | Executed in the collapse: `git mv src/views/Browse.vue src/views/BrowseView.vue` (route `/browse` unchanged, `router/index.ts:5` + `:26` re-pointed), delete the `return {…}` block (**806-892 = 87 lines / 82 entries**) → `<script setup>`, and MOVE THE TEMPLATE WEIGHT OUT into new component(s) — the two candidate blocks are the **eleven dialogs 103-164** (11 `<XxxDialog` opens: About 104, NetworkError 106, RenameNote 109, NewNote 117, DeleteNote 120, MoveNote 124, NewNode 134, DeleteNode 142, RenameNode 145, History 153, Attachment 156) (53 non-empty) and the **chrome 2-57** (51 non-empty); the ~500 lines of `setup()` wiring reach new composables (each ≤ 250, D20 budget). Shapes measured for it: template 1-165 (chrome 2-57 + `<DesktopLayout>` 63-80 + `<MobileLayout>` 82-100, 37 non-empty + eleven dialogs 103-164), script 167-895, style 897-953 = 57 lines / 8 rules (`p`, `button`, `.header-image`, `.full-width-input`, `.my-app-dark`, `.my-app-day`, `.vditor--dark`, `:deep(.q-item__section--side > .q-icon)`) — **re-measured:** the view owns **ONE** of the two recorded dead `.vditor--dark` copies (`:944`), its twin lives at `features/history/HistoryDialog.vue:188`, still NOT removed — D18, invisible to every gate, G41, setup 307-895 = 589 lines (502 without its `return {…}`): 37 `const` in the script, 30 of them top-level, 13 of those destructured from stores/composables and only 8 handlers defined locally. `DesktopLayout.vue` 244 (6 lines of headroom) / `MobileLayout.vue` 210 stay as they are: weight is NOT pushed into them. Small commits, `typecheck` after each, **G39's `TS18004`** = deleting a handler still listed in the return block. **Do not re-ask D24: option (b), a named exception, was offered and REFUSED** |
| still open | **(0) ANSWERED 2026-10-20 AND EXECUTED AS `P4.search-1` - DO NOT RE-ASK: keyboard selection of the
search dropdown.** The user named it while confirming `D-15` fixed ("the only joke now would be to map the Tab key
and/or the Arrow Down Key, if there are some entries to go in the dropdown") and chose **option 3: swap the
`q-input` + `q-menu` pair for `q-select` INSIDE `SearchBar.vue`**, done **now, before `P4.collapse-2`** - code
**`3af8936`**, capture pair **`4b77e07`**. `SearchBar`'s props and emits are UNCHANGED, so `BrowseView.vue:49-55`'s five
search bindings and the collapse arithmetic (D25 / D26) did not move. The other three spellings that were on the table
(hand-rolled `ArrowDown/ArrowUp/Enter` + an `active` class on the highlighted row, Tab **also** entering the list, or
parking it in P5+) are **rejected with the decision, not left open**. The measurements under it stay as the record of WHY
this was a decision and not a defect: `QMenu` maps **no key but Escape** (`QMenu.js:262 addEscapeKey`, `:447
onEscapeKey`), the app's rows were click-only (`SearchBar.vue:18` `@click="selectItem(o)"`, no keydown handler anywhere
in `src/**`), `q-select` was imported **nowhere** in `src` (grep: 0 hits) - so it was **new behaviour**, and the keyboard
is Quasar's own now. **This step's own browser pass found a defect in this step's own uncommitted code** (`:on-filter`
compiles to the kebab vnode key, Vue's `emit()` looks a handler up in the **raw vnode props**, `@vue/runtime-core`
:4570-4572, so QSelect's own `emit('filter', …)` found nothing: spinner, no popup, no request); the user picked the
**event** form from the two spellings offered and chose to open **no defect number** (fixed on the spot - answered, do
not re-ask either), and the re-run reported "It is working fine, commit." Full record: `P4-LOG.md` §4 + §1's row.
**D-15 CLOSED 2026-10-20** on the user's browser rung (`P4.fix-5` `0d0ddf8` + pair `d053b08`, chain tip `456f3d5a…`): "I type something existing, the list of suggestions is shown and the keyboard focus is lost from the search where I type" → "Ok better now". What that pass did **not** itemise — a pick still closing the dropdown, Esc, click-out, a pick still opening the note/node — is carried into the Stage 6 walk, whose list of **intentional changes is now SEVEN**
(was five, six after `P4.fix-5`, **seven** after `P4.search-1`: the 7th is the `q-select` keyboard behaviour - arrows
walk the list, Enter picks, **Tab picks only a highlighted row**). **(1)** **ANSWERED and CLOSED 2026-10-19: the `D-5` walk report** (decision **D19**) — asked 2026-10-18 ("OK"), during `P4.6` ("Ok") and during `P4.7` ("Ok") with **no per-path outcome**, then asked a 4th time and reported per path: **"Row path already tested OK. Checkbox path tested OK"** (22:15). Recorded CLOSED in `P4-LOG.md` §4; the post-walk pair `e5a4427` names its one moved probe as **DATA**; what remains of it is the step-12 re-walk inside Stage 6 (which writes data → another pair, G27). **(2)** ANSWERED, so it is not asked again: the note body saved in the browser at 2026-10-18 ~19:54 came from **another session** (`P4.5b`'s row names it **DATA**; neither the `P4.6` nor the `P4.7` pair moved that probe again). **(3)** the **`P4.7` browser cells 2-7** — the history date cell (in a cell or loose text), ticking a history entry changing the preview **and** a row click still doing so, Close closing, "List Attachments" opening with 2 rows + a row click marking one + `Insert` writing an **IMAGE link for an image and a plain link otherwise**, Day/Night re-theming **both** live editors, `/api/notesHistory/{id}` answering **200 through the Vite proxy** (G44) — came back as one "Ok the bug is fixed" pass, **never cell by cell**, so **Stage 6's per-step walk owes them** (`P4.7`'s pair proves that check wrote **no** data). **(4)** the **tag** `v0.3.0-frontend-split` at the merge (ask first, annotated, on the merge commit). **Closed since this row was last written: D-13** (`P4.7a` `88dda82`, 2026-10-19, closed on the user's one-pass browser rung — `P4-LOG.md` §4) **and D-5** (the 4th ask, 2026-10-19, both paths reported OK — `P4-LOG.md` §4). **No P4 defect is open any more; the open things left in P4 are EVIDENCE gaps, not defects:** the `P4.7` cells 2-7, the Stage 6 22-step per-step walk, and **candidate D-14** (the history date cell renders no `<q-td>`/`<td>`, measured, unfixed). **`P4.collapse-2a`'s browser
check is NOT one of those gaps - it landed 2026-10-20 ANSWERED ITEM BY ITEM (six yeses, its pair naming the Move-dialog write
as DATA, `f3e3845` + `5c718fd`): do not re-ask it. What IS owed is the `P4.collapse-2b` browser check before that commit and
one more before every structural commit after it.** Every line-budget question is **answered and executed** (D20 the two named files, D22 = the `treeOps` split, D23 = the composable split, `P4.6` 249/249/53 and `P4.7` 65/199/154/153 + 183 all inside the budget) — do not re-ask any of them. Outside P4: **R1** OWASP gate 1 (needs `NVD_API_KEY` — never start a keyless NVD download), backend **D3 / D6**, `SECRETS.md` §2 rotation |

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
| **final, part 2a DONE — `f3e3845` (`P4.collapse-2a`)** | the wiring half only: the tree/notes JOIN + `onMounted(handleRefresh)` | `src/features/browse/useBrowseTreeWiring.ts` **217** + `useBrowseTreeWiring.test.ts` **397 / 21 tests**; `BrowseView.vue` **953 -> 845** | **measured on the committed 845 tree, re-derive at the next step:** template `1-165`, script `167-787`, style `789-845` (57), `return {…}` at **698-784 = 87 lines**; dist tip **`8d0fa4d1…`**; the pair moved ONE probe as **DATA** |
| **final, parts 2b+ — `2a` `2b` `2c` and `2g` are DONE; what is left is `2d`+`2e`+`2f` as ONE batch, then `2h`** | the eleven dialogs into three feature components, then the remaining wiring into composables | `2g` (`b4005b4` + pair `b8defc6`, 2026-10-21) DELETED the `return {…}` block (84 lines), `defineComponent` + `setup()`, the 14-entry registration list and the `name` option — the view is `<script setup lang="ts">` now, there is no returned object left to range and **G39's `TS18004` cannot fire in this file any more**. Shape re-measured on the COMMITTED **731** tree: `<template>` **1-119** (the chrome left at `2c`; the **eleven dialogs sit at 56-118**, their imports at **215-230**) + `<script setup lang="ts">` **121-673** (**197** code + **315** comment-only + **40** blank) + `<style scoped>` **675-731** (57) = **template + style = 176 = the floor**, so **`2h` is the only step that can reach `BrowseView <= 200` from 731** | **Re-measure every dialog range on the 731 tree before each edit** — `103-164` / `108-131` / `133-150` / `152-164` belong to the 953 / 845 trees and are STALE (G40). **Candidate D-17 (the over-broad 17-member model prop) is RULED in the `2d`-`2f` batch**, not earlier, and a fix for it is its own commit (D18). **Nothing into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210** (D25). Per BATCH: its own browser check asked BEFORE the commit (ask, never answer), ONE capture pair, five gates no pipes, ONE `P4-LOG.md` sec 1 row | → **0** |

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
# BrowseView.vue is 731 today (2 294 at the start; 953 at P4.8, 845 at 2a, 822 at 2b, 812 at 2c, 731 at 2g): it is the
collapse target, not a budget case.
# P4.8's new file is 140 - inside the budget.
# The collapse's remaining headroom, re-measured 2026-10-21 on the 731 tree: template (119) + style (57) = 176 = the FLOOR,
# so only 2h can reach <= 200 (197 script CODE lines to move), and NOTHING may be pushed into DesktopLayout.vue 244 /
# MobileLayout.vue 210 (D25). See E.1's row.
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
(see the "Evidence level" section of the walk sheet), so they are not evidence. **SEVEN** named **intentional
changes** to expect instead of regressions (the list was **FIVE** until `P4.8`, **SIX** after `P4.fix-5`, **SEVEN** after
`P4.search-1`): **step 13** twice over - `P4.fix-1` (checkbox **and** row click render
the history preview) **and** `P4.7a` **D-13** (every click route in that table now also **SELECTS** the row it
touched, so the old "unchecking leaves the preview on the entry last rendered" sentence is no longer reachable) -
**step 20** (`P4.fix-2`: the editor follows the active layout), **step 19/20's assistant panel** (`P4.fix-3`: legible
in **both** themes — open the lightbulb in Day **and** Night, desktop **and** mobile), and **step 11** (D-1, expected
to pass for the first time once `P4.4`'s single `treeStore` exists). **The 6th is the keyboard** (`P4.8`'s own check was
one pass, not per-key itemised - see the paragraph below this one). **The 7th is the `q-select` search dropdown**
(`P4.search-1` `3af8936`, 2026-10-20: the `q-input` + `q-menu` pair is a `q-select` now, so the keyboard behaviour is
Quasar's own - arrows walk the list, Enter picks, **Tab picks only a highlighted row** (the highlight starts at -1 and
`disable-tab-selection` is not set, `QSelect.js:824-829` + `:837-840`), Esc keeps the typed text, what the no-matches
popup looks like, the caret Quasar adds, the text surviving blur, and a pick still ticking the checkbox (D-8) and still
opening the note. `P4.search-1`'s browser pass was ONE line ("It is working fine, commit.") after a first pass that
FAILED twice, so NONE of that is itemised anywhere else - it is Stage 6's to itemise, cell by cell).
**Step 12 must be walked on both paths** (click the row **and** tick the checkbox: since `P4.5a` both feed the
same guard, and a tick now **LOADS** the note — an intentional change, recorded in `smoke-ui.md` step 12, which
retired the old "click the row, not the checkbox" workaround). **D-5's own walk landed 2026-10-19** (both paths
reported OK, pair `e5a4427`), so this is no longer a separate debt — but Stage 6 re-walks step 12 on both paths as
one of its 22 steps, and it still has to Discard + Cancel on each path and un-tick once. Vitest must cover `treeOps`, the
`useSearch` mapping and `vditorConfig` — **all three are in place** (`treeOps.test.ts` 345 + `expandKeys.test.ts`,
`useSearch.test.ts` **807** (was 733 here, stale until 2026-10-20), **`vditorConfig.test.ts` 426 — `P4.6`, both toolbars + the upload hooks pinned as data; it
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
| **G52** | A `?raw` pin that slices a file by a **LITERAL tag** silently becomes garbage when that tag is renamed: `useLayoutPanels.test.ts` sliced with `indexOf('<script lang="ts">')` + `slice(i)`, `2g` renamed the tag to `<script setup lang="ts">`, `indexOf` answered **-1**, the slice started at the END of the file and four assertions matched an empty string on a correct file (the mirror case is worse - a "0 occurrences" pin under such a slice **passes vacuously**). Find the block by **SHAPE** and **pin the spelling** (1 `<script setup lang="ts">` / 0 `<script lang="ts">` / 0 `export default defineComponent({`). Hit on `2g` |
| **G53** | A scratch splice script's own account of what it changed is **not evidence**: `logs/step2g.py` kept all fourteen `components:` member lines and appended a second `</script>` while the plan said the block was deleted; `vue-tsc` caught it (`TS1109` at `BrowseView.vue(258,1)`), and since `build` is `vue-tsc -b && vite build` it would have failed `build` before vite ever ran, leaving `dist/` holding the previous step's artefacts (the `P4.8` trap again). Re-measure the file after any scripted edit before believing the description of it. Hit on `2g` |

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
| **`P4.collapse-1` (the `git mv` half)** | **`077c369`** + pair **`8c0ce09`** (`auth-shapes-20261020-p4.collapse1-bearer` + `smoke-20261020-p4.collapse1-anonymous`; **the pair IS landed** - this cell used to say it was "NOT landed yet", stale, corrected 2026-10-20) | `src/views/BrowseView.vue` (953 lines, unchanged shape), `router/index.ts` re-pointed, `name: 'Browse'` → `'BrowseView'`, 14 `?raw` pins + 1 loop label re-pointed, +18/−18 over 16 files; gates 0 / 0-0 / 0 / 0 / 0 (23 f / 410 t, no assertion touched); dist `1c4730d0…` → **`3f58a599…`** with the A/B in BOTH directions; both pair diffs **exit 1, ONE hunk, line 1 only**, no probe moved (no walk ran, a rename reaches no request, G44); **no browser pass taken** (nothing rendered differently) |
| **`P4.fix-5` (D-15)** — the suggestion dropdown stops taking the caret out of the search field (the regression `P4.3a`'s menu `v-model` introduced) | **`0d0ddf8`** + pair **`d053b08`** | `<q-menu … no-focus>` + `ref="searchInput"` + `focus()` after a pick, in `SearchBar.vue`; tests 410 → **412** (+2 needles, one `D-6` needle re-pointed); dist `3f58a599…` → **`456f3d5a…`** with the A/B both ways; **D-15 CLOSED** on the user's browser rung, 2026-10-20 |
| **`P4.search-1` (the dropdown becomes `q-select`, so keyboard selection is Quasar's own)** — the user's **option 3**, asked as a decision and executed **before** `P4.collapse-2` | **`3af8936`** + pair **`4b77e07`** | `SearchBar.vue` **199 → 208**: the `q-input` + `q-menu` pair became `q-select` (`use-input`, `hide-selected`, `input-debounce="300"`, `option-label="label"`, `:options="filteredSuggestions"`, the filter handler in the **EVENT** form, a `v-slot:option` that spreads Quasar's own `scope.itemProps`); props + emits UNCHANGED, so the view's five search bindings and the D25 / D26 arithmetic did not move; **three** source-text needles re-pointed or retired with the record in `P4-LOG.md` §4 (two `D-6`, two `D-15` and `P4.3`'s renderer pin - counted with `split`, G48/G50); tests 412 → **414**; `useSearch.test.ts` 803 → **807**; dist `456f3d5a…` → **`97e5e08f…`** with the A/B both ways; **the step's own browser pass found a defect in this step's own uncommitted code** (kebab vnode key vs `emit()`'s raw-props lookup), fixed **on the spot with no defect number**, re-run passed |
| **`P4.collapse-2a` (the first CODE step of the collapse)** — the tree/notes JOIN + its mount hook leave the view | **`f3e3845`** + pair **`5c718fd`** | `src/features/browse/useBrowseTreeWiring.ts` **217** + `useBrowseTreeWiring.test.ts` **397 / 21 tests**; `BrowseView.vue` **953 -> 845**; gates 0 / 0-0 / 0 / 0 / 0 (**24 f / 435 t**); dist -> **`8d0fa4d1…`** with the A/B re-run after the commits; the browser check asked BEFORE the commit and **answered item by item** (six yeses); **its pair names `/notes/sorted` 1 260 -> 1 265 B as DATA** |
| the collapse (**parts 2b+, = the rest of `P4.collapse-2`**) · Stage 6 · Stage 7 | — | **partly done** — §E.1 → §E.4; the component-shape question is **ASKED and ANSWERED (D25 = shape (B), D26 = ① ONE `reactive` model prop, both 2026-10-20)**, and **`2a` (`f3e3845` + `5c718fd`), `2b` (`90cd784` + `3bb0103`), `2c` (`6535539` + `55909b5`) and `2g` (`b4005b4` + pair `b8defc6`) are DONE**; what is left is `2d`+`2e`+`2f` -> `2h` in THE LEAN RE-ORDER (top block). `2g` deleted the `<script setup>` question itself: `defineComponent`, `setup()`, the component-registration list and the setup return block are GONE, so the block that used to need a range (**84 lines** on the 812-line tree; `698-784`, `806-892` and `668-751` are all STALE) no longer exists and gotcha G39's `TS18004` cannot fire in this file any more - which is why `2g` ran BEFORE the dialogs. Then the three dialog components as ONE step, then the remaining **197** script code lines into composables - **each structural commit preceded by its own browser check** |

### Still open / still owed (live)

- **`P4.collapse-2g` (2026-10-21, `b4005b4` + pair `b8defc6`): DONE, recorded, and its BROWSER CHECK IS ANSWERED - ten
  numbered items asked BEFORE any `2g` commit existed, ONE pass returned: "Ok all for the checks".** The rung is `2b` /
  `2c`'s, below `2a`'s six yeses. **What it is NOT:** the ten items were never written down (the ask lived in the chat, not
  in a file) and nothing was reported per cell, so Stage 6's per-step walk owes the itemised version of `2b`, `2c` AND `2g`
  (G46). Its pair moved **no probe** - both diffs re-taken after the commits read exit 1, ONE hunk, header line only - so
  **nothing in it is DATA** (G27). **ONE question this step RECORDED and did not answer (not an ask, take it up after the
  collapse):** does the sidebar drag have ANY caller - `sidebarWidth` / `startResize` / `onResize` / `stopResize` answer **0**
  in `DesktopLayout.vue`, `MobileLayout.vue` and `BrowseChrome.vue`; `2g` left the four names declared by `useLayoutPanels`
  and fixed nothing (D18). Two new gotchas are in `HANDOFF.md` §1 (**G52**, **G53**). The next CODE step is **`2d` + `2e` +
  `2f` as ONE batch**.
- **`P4.collapse-2c` (2026-10-20, `6535539` + pair `55909b5`): its BROWSER CHECK IS ANSWERED - "All tests are ok", ONE
  pass, not itemised** (asked as the six numbered items BEFORE any `2c` commit existed: sidebar toggle, mode chip, mobile
  drawer + its entries, the AI lightbulb, the search box filling and a pick loading, the button sizes; "write NOTHING" was
  said out loud, which is why the pair stayed a no-DATA pair). The rung is `2b`'s, below `2a`'s six yeses - Stage 6's
  per-step walk still owes the itemised / per-cell version.
- **ASKED AND STILL UNANSWERED (2026-10-20): the `client.test.ts` counting candidate.** Its outside-`src/api` file list is
  hand-maintained (**16 -> 17 -> 18 -> 19**), every new component costs a re-point, and `2d`+`2e`+`2f` would pay that tax
  three times - may it become a directory-glob count? **Asked, not decided; do not touch the list without the answer. If
  yes it is its own commit, not a ride on anything.**
- **Candidate D-17 - RECORDED 2026-10-20, NOT FIXED (D18): the D26 model prop is over-broad.** Measured on this tree:
  `BrowseModel` carries **17** members and `BrowseChrome.vue` - the first D25 child - binds **10** of them, so every child
  D26 hands the model to receives seven names it does not use, and `2d`-`2f` will hand it three more children (15 / 11 /
  14 binding sites). The measured fact behind it: `mobileMenuOpen` is declared ONCE (`useLayoutPanels.ts:122`) and its
  only two writers are both in the chrome - so the over-breadth is a prop-shape question, not a state-ownership one, and
  the state-ownership rule D26 exists to protect is intact. **Ruled at the dialog step (`2d`+`2e`+`2f` as one step), not
  earlier, and not as a lint change** - D27 already answered the lint half.

- **`P4.collapse-2b`'s baseline browser check (2026-10-20) — ASKED AND ANSWERED: "1. User: () 2. ok 3. ok 4. silent 5. ok".** Items 2-5 are the baseline the facade must not disturb (columns, row click + checkbox tick loading a note, the silent network-error dialog, tree + table + both panels). Item 1 became **candidate D-16** (the About dialog renders `User:  ()`): measured (no `setUserMetadata` call site on `master` / `v0.2.1`; its writer died in `5dd05d1` 2026-05-13; `/check-auth` carries no claims), **pre-existing, deferred by the user to the Keycloak retrieval work, do NOT re-ask it in P4** - the About pair still moves in 2b as-is.
- **`P4.collapse-2a` (2026-10-20, `f3e3845` + pair `5c718fd`) — DONE, and its browser check came back ITEM BY ITEM, which
  is worth recording because every earlier structural check was one word.** Asked as six numbered items before the commit,
  the report was **"yes, yes, yes, yes, yes, yes"**: the sidebar tree loads (the mount hook now lives in the composable), a
  node click fills the table, a nested pick comes out **expanded and selected** (D-10), `Node -> Refresh` works, the Move
  dialog still moves a note and re-opens, a dropdown tree pick still ticks the checkbox (D-8). **Item (5) writes data**, and
  the pair names it: `/notes/sorted` 1 260 -> **1 265 B**, canonical `656d8771bf9ba67b` -> **`334ce22f4cb5612b`**, key set
  identical = **DATA** (G27, `P4-LOG.md` §1). Both protected fixtures re-probed intact. **Answered, do NOT re-ask.** What it
  is NOT: per-cell evidence (no copy of any toast, no per-key or per-button outcome), so it sits on the same rung as
  `P4.8`'s one-pass check and **below** Stage 6's per-step rung. **The next thing owed by the user is the `P4.collapse-2b`
  browser check, BEFORE that commit, and one more before each structural commit after it.**

- **`P4.search-1` (2026-10-20, `3af8936` + pair `4b77e07`) — DONE, and its evidence rung is now a fact, not a promise.**
The step asked for its browser check **BEFORE** committing (the rule that governs every remaining step), the first pass
FAILED twice (verbatim reports in `P4-LOG.md` §4), the defect it exposed was fixed **on the spot, with no defect number
opened**, and the re-run passed: "It is working fine, commit." **What that report is NOT:** one line, not the 10-item
checklist - arrows walking the list, Enter, **Tab picking only a highlighted row**, Esc keeping the typed text, what the
no-matches popup looks like, the caret Quasar adds, the text surviving blur, a pick still ticking the checkbox (D-8) and
a pick still opening the note are **not itemised**, so **Stage 6 owes the `q-select` keyboard cells**: they are named
intentional change **7 of SEVEN**, alongside the keyboard cells `P4.8` already owes and the `P4.7` cells 2-7. **`D-15`
stays CLOSED** on `P4.fix-5` (`0d0ddf8` + pair `d053b08`): this step neither re-opened it nor claimed a new closure for
it, and no P4 defect is open.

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
itself — per step, with evidence, Vite up, expecting the **SEVEN** named intentional changes (steps 11, 13 twice —
`P4.fix-1` and `P4.7a` D-13 — 20, 19–20 assistant panel, step 12 on **both** paths, the keyboard, and the `q-select`
search dropdown) **and step 12 on both paths**, **and the keyboard** (`Alt+W`,
`Alt+N/D/R/X/C/V`, `Cmd+X/C/V` inside the editor, `AltGr`, `F2`) because `P4.8`'s own check was one pass, **and the
`q-select` dropdown** (`P4.search-1`: arrows walk, Enter picks, Tab picks only a highlighted row, Esc keeps the text,
the no-matches popup, the caret Quasar adds, text surviving blur, a pick still ticking the checkbox D-8 and still
opening the note) because that check was one line. **Answered,
do not re-ask:**
the `D-5` walk report (CLOSED 2026-10-19, both paths reported OK, pair `e5a4427`), the **`P4.8` shortcut check**
("Tests ok for the shortcuts commit", 2026-10-19, one pass), the **search-dropdown keyboard decision** (option 3,
`q-select` inside `SearchBar`, executed as `P4.search-1`) and **whether its binding-form defect gets a number (NO -
fixed on the spot)**, `D-15`, `D-13`, D24, D25, D26, every budget question,
what saved a note body at 2026-10-18 ~19:54 (another session), and everything `P4.6`'s / `P4.7`'s / `P4.8`'s capture
pairs already name as DATA. Then, outside P4: **R1** OWASP gate 1 (needs `NVD_API_KEY`), backend **D3 / D6**,
`SECRETS.md` §2 rotation.
- Not evidence yet: the Stage-0 "19 OK" batch, the `P4.1` / `P4.2` user passes, the five `P4.4` checks above, the
`P4.6` browser check (reported OK, not itemised) and the `P4.7` / `P4.7a` browser pass (one pass, "Ok the bug is
fixed", no per-cell outcome) → **Stage 6 must be per-step with evidence**.

---

## J. Resume prompt - **SUPERSEDED A SEVENTH TIME (2026-10-21d, the session ended out of context at the `2g` DOCS
CLOSE): paste the RESUME-HERE block at the top of this file** (the one headed "RESUME-HERE (written 2026-10-21d …)").
Everything below
describes the tree as it stood at earlier stops - `P4.search-1` is **`3af8936`** + pair **`4b77e07`**, `P4.collapse-2a` is
**`f3e3845`** + pair **`5c718fd`** - and it is kept verbatim as history (G40).

(the one to paste, pre-`P4.search-1` - **kept as history, do NOT paste it**)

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
