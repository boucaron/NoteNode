# Closed-phase records — P0 · P1 + P1.1 · P2 · P3

> **Moved out of [`HANDOFF.md`](HANDOFF.md) §2 on 2026-10-18** so the live handoff keeps only the current state.
> The blocks below are verbatim from `HANDOFF.md` §2 as it stood at commit **`d4b5721`**
> (`git show d4b5721:docs/HANDOFF.md`, or the git-ignored `logs/HANDOFF.precondense-20261018b.md`).
> They are **sign-off records, not plans** — the authority for each phase's gate result is `MASTER_PLAN.md`
> §4 (P0) §5 (P1/P1.1) §6 (P2) §7.4 (P3), and the raw measurements are in [`baseline/`](baseline/).
> The P4 record lives in [`P4-LOG.md`](P4-LOG.md) (P4 is still running). Nothing new is decided here;
> live state is `HANDOFF.md` §0, live P4 work is `P4-PLAN.md`.

---

## 1. The four closed phases (verbatim)

**P0 — repo hygiene & safety net** (`chore/repo-hygiene`, 10 commits → `933ecb5`, tag `v0.1.1`). `.gitignore` + `.gitattributes` + Maven Wrapper committed · untracked the DB dumps and every credential (`application.yaml` is `${VAR:default}` only; the real values live in the ignored `application-dev.yaml`, `SECRETS.md` documents them) · `pom.xml` NVD key moved to the `nvd-api-key` profile · SQL bootstrap de-secreted (`:'notenode_password'`, the `.bat` wrappers refuse to run without the env vars) · Dockerfile fixed · docs baseline written (`docs/README.md`, `SECRETS.md`, `baseline/README.md`, `baseline/smoke-ui.md`, `setup/README.md`, rewritten `backend/` + `frontend/` READMEs) · `scripts/smoke.sh` written · WIP parked on `wip/auth-session` so `master` had nothing untracked. **All four P0 gates passed.** Not done then: credential **rotation** (still owed, `SECRETS.md` §2).

**P1 + P1.1 — backend on Spring Boot 4.1.1** (24 commits → `80769d0`, tag `v0.2.0-backend4`; patch round `151c987` → `a5a72da`). Boot 4.1.1 (Spring Framework 7.0.9 / Security 7.1.1 / Hibernate 7.4.5 / Tomcat → 11.0.27, Jackson 3.1.7 / 2.21.7, explicit BouncyCastle 1.86), port 8080 → **8085**, `Home.vue`/cookie dead code removed, `script.bat` applies `attachmentsSchema.SQL`, the `spring.security.oauth2` nesting bug fixed (`0f6a43d`, G16), `scripts/stack.sh` + `scripts/shapes.sh` + `scripts/osv-scan.py` written. **Gate 3 (anonymous + authenticated payloads) PASSED against a real Boot 3.5.16 side-by-side baseline**: every status code identical, every probe identical in `code`/`bytes`/canonical hash/key sets, the only differences being documented transport changes (G19) and Jackson 3 rendering (G21). OSV: 23/14 affected on the old graph vs 21/16 on Boot 4 → the HIGH/CRITICAL findings were **pre-existing, not a P1 regression**; after P1.1: **0 / 0**. No new tag for the P1.1 merge (user's decision).

**P2 — frontend toolchain** (`p2/frontend-toolchain`, 14 commits → `c13fb60`, no tag). Quasar 2.35.1 / Vite 8.3.4 / Pinia 4.1.0 / vue 3.5.44 / vue-tsc 3.3.13 / TS pinned **5.9.3** (no TS 7 — P4.9) / vditor 3.11.3 **patched by hunk** as `patches/vditor+3.11.3.patch` + `"postinstall": "patch-package"`, proven by `npm ci` (`30a06e30fc9bfb…`, 48 552 B, 70 `callout` lines). **`npm run build` green for the first time; typecheck 44 → 0; lint added, 77 → 0 errors / 28 documented `any` warnings** (`eslint.config.mjs`, 4 overrides each with its reason). The lint run exposed real bugs: `currentNote !== undefined` without `.value` (twice, a no-op guard), an always-true `!nodeSelected` test, prop shadowing (`formatShortDate`, `selectedNote`, `isDark`), `no-mutating-props` in `MoveNoteDialog` (→ `moveNoteSelectedModel`), 28 dead component registrations. Backend re-measured after P2 and before the merge: identical (header line only), backend pid unchanged.

**P3 — PrimeVue → Quasar cleanup** (`p3/quasar-cleanup`, 14 commits → `1d8cecb`, tag `v0.2.1`). Three PRs: (1) `getIcon()` returns `folder` / `description` / `help_outline`, `grep -rn "pi pi-" src` → **0** in `src` and in the bundle, `Footer.vue` deleted (D7), `Login.vue` deleted (D14) and Home's Login button rewired to `sessionStore.redirectToLogin(origin + '/browse')`; (2) login redirect delay configurable with default **0**, `router/index.ts` rewritten to **one** guard on `/api/check-auth` with the dead cookie/JWT block deleted, **`/help` is a real route** (`HelpPage.vue`, static Quasar, no CDN); (3) **one `MenuList.vue`** (`variant: 'bar' | 'drawer'`) + `models/MenuModel.ts`, `AppMenuBar.vue`/`MenuRenderer.vue` deleted, `item.tooltip` actually rendered in a `q-tooltip` (all 19 entries after the `77129ed` fix), cut/copy/paste **kept** with the Alt-only fix instead (G37), `editorClass`/`assistantClass` dropped, `:mobile-mode` binding removed, assistant panel says "Not implemented yet". Every PR gated with typecheck 0 / lint 0-28 / build green / one capture pair diffing **header line only**; **the seven browser click-throughs ran 7/7**. Post-merge on `master`: `76b3fe8` docs, `d96307a` comment-only `Home.vue` fix, then the tag.

---

## 2. Condensation ledger — what was moved out of `HANDOFF.md`, and where it is

### 2.1 Moved 2026-10-18 (this file + `P4-LOG.md`)

| Removed from | Where it went |
|---|---|
| `HANDOFF.md` §2 blocks **P0 · P1+P1.1 · P2 · P3** | §1 above, verbatim |
| `HANDOFF.md` §2 block **P4 so far** | `P4-LOG.md` §0, verbatim |
| `HANDOFF.md` §0.3 **R4**'s "answered decisions" enumeration (a third copy of `P4-PLAN.md` §B) | not duplicated any more — `P4-PLAN.md` §B is its only home; the closed `D-*` prose went to `P4-LOG.md` §4 |
| `HANDOFF.md` §0.3 open-defects paragraph, closed half (**D-1 D-2 D-3 D-4 D-6 D-7 D-8 D-9 D-10 D-11 D-12** + how each closed) | `P4-LOG.md` §4 (the closed-defect records are also reproduced in the `P4-PLAN.md` §I rows = `P4-LOG.md` §1) |
| `HANDOFF.md` §1 **G42**'s full dist hash chain (and `P4-PLAN.md` §A's copy of it) | `P4-LOG.md` §5, one chain, one list |
| `HANDOFF.md` §3 (the previous condensation ledger) | §2.2 below, verbatim |
| `P4-PLAN.md` §I running log (all DONE rows) | `P4-LOG.md` §1, verbatim |
| `P4-PLAN.md` §E.1 DONE rows (`P4.3`, `P4.4`) + the `P4.4` brief table + "Status of these five" | `P4-LOG.md` §2 and §3, verbatim |
| `P4-PLAN.md` "Still open / still owed" closed bullets (D-1 D-7 D-10 D-12 D-9 D-2…D-11) | `P4-LOG.md` §4, verbatim |
| `P4-PLAN.md` §F.6's historical probe results (D-9 / D-10 / QTable row key) | `P4-LOG.md` §6, verbatim — the recipe and the G46 limits stay in §F.6 |

What was **not** allowed to move: the live state tables (`HANDOFF` §0.1/§0.2, `P4-PLAN` §A), the settled decisions
(`P4-PLAN` §B — they still bind the remaining steps), the gotchas (`HANDOFF` §1), the recipes (`P4-PLAN` §F), the
rulebook (§R), the open items (the `P4.7` browser cells 2-7, the Stage 6 walk, the tag question, R1/R2/R5/R6 — **no P4 defect is open**: `D-13` closed 2026-10-19 by `88dda82` and `D-5` closed 2026-10-19 on the walk report, `P4-LOG.md` §4) and every gate command.

### 2.2 Condensed 2026-10-18 (first pass, verbatim from the old `HANDOFF.md` §3)

| Removed (old §) | Where it lives |
|---|---|
| Old §0.1/§0.2 tables (the P3-era snapshot with 40+ rows of per-capture detail: pre-walk pairs, gate-3 pairs, the P1.1 A/B, the merge-fidelity rows, the "commits since v0.1.1" enumeration — which duplicated its own commit list inside one cell) | `git show a7202c3:docs/HANDOFF.md`; the underlying measurements are in `docs/baseline/*.txt` and `MASTER_PLAN` §5.4–§5.6 / §6.1 / §7.4 |
| Old §0.3 rows R2/R4 as they grew — three generations of the same text pasted into one row, extra table cells, and the closed D-list | §0.2 scoreboard + the **R4** row here (answered list compressed to one line each) + `P4-PLAN.md` §B, which is the authority for D8–D19 |
| Old §0.4 the P3-era resume prompt (it still asked about D13 / D9 / D12 / D10 / `jwt-decode`, all answered, and claimed Vite pid 26580) | `P4-PLAN.md` §J — the only resume prompt now |
| Old §0.5 "the four merges and how they had to be done" (the `commit-tree` plumbing walk-through, per-merge dry-run outputs) | compressed into gotcha **G25** + the §0.1 "fully merged" row; per-merge diff stats in `docs/baseline/diff-20261017-*-verification.txt` |
| Old §0.6 (P2 measurement table), §0.7 (the P3 plan re-verified against the tree — every row of it is now done), §0.8 (the P3 execution record) | §2 here, plus `MASTER_PLAN` §6/§7 + `baseline/diff-20261017-p2-verification.txt` and `…-p3-verification.txt` |
| Old §1 / §2 / §3 (the P0 git snapshot, P0 DONE list, P0 R1–R8 plan) | §2 P0 block + `MASTER_PLAN` §4 "P0 sign-off" |
| Old §5 / §5.1 / §5.2 file lists per phase | reconstructable: `git diff --name-only <merge-base> <merge>` — the same commands are quoted inside §2 |

### 2.3 Condensed 2026-10-21 (`P4-PLAN.md` third pass — the DONE half of the collapse era)

| Removed from `P4-PLAN.md` | Where it lives |
|---|---|
| The eleven superseded `RESUME-HERE` / `WORKING STATE` blocks (2026-10-20 first stop → the `2g` close, ~87 KB of the file) | `git show 170e2ed:docs/P4-PLAN.md` + the git-ignored `logs/P4-PLAN.precondense-20261021c.md`; their outcomes are already `P4-LOG.md` §1 rows + §4 |
| §J "Resume prompt", superseded an eighth time | same two sources. The live resume block at the top of `P4-PLAN.md` is now the **only** one |
| §A's historical chains (the per-step test counts, the superseded dist chain, the 953 / 845 / 812 / 731-tree line ranges, the six stack re-reads) | `P4-LOG.md` §1 / §5 / §7 |
| §E.1's DONE rows (`P4.5` … `P4.8`, `P4.collapse-1`, `2a`, `2b`, `2c`, `2g`, `2d+2e+2f`), the `P4.4` five-defect recap, the `P4.5` guard-design quote | `P4-LOG.md` §1 + §2 + §3, and §6 for the guard mechanism / probe cases |
| §I's per-step outcome table and the closed bullets of "Still open / still owed" (D-5, D-13, D-15, the budget rulings, the landed browser checks) | `P4-LOG.md` §1 + §4; §I is now a pointer + the list of step names |

**What was NOT allowed to move:** the live resume block, the §A live rows, the settled decisions (§B), the scope list (§C),
the conventions (§D), the remaining steps (§E), the gate recipes (§F), the rulebook (§R — **G54** included, and its full text was
copied verbatim into `HANDOFF.md` §1.3 by this same close) and the live open items. The numbers quoted in §A / §E were **re-measured on the COMMITTED
`b38a678` tree during this pass** (G40): `BrowseView.vue` 746 (template 1-70, script 72-688 = 235 code + 339 comment-only +
42 blank, style 690-746, floor 127), over-250 non-test **2**, 27 test files / 511 tests, axios 2 files, PrimeVue 0, `: any`
7 (comments + needles). **Size: 1 671 lines / 214 KB → 479 lines / 57 KB.**

### 2.4 Older archives

- `P4-PLAN.md` 900 → 294 lines and `HANDOFF.md` 624 → 154 lines, both condensed 2026-10-18; pre-condensation versions `git show a7202c3:docs/<file>`.
- Local (git-ignored) scratch copies of the pre-move versions: `logs/P4-PLAN.precondense.md`, `logs/P4-PLAN.precondense-20261018b.md`, `logs/HANDOFF.precondense-20261018b.md`.

### 2.5 The `P4.collapse-2h` working records (git-ignored `logs/`, 2026-10-21) -- POINTED AT, NEVER PARAPHRASED

`2h` is committed as code **`1852330`** (21 paths) + capture pair **`6890793`** (2 files) + this close's docs commit; its
step record is `P4-LOG.md` sec 1 (the row) and sec 5 (the dist link, the A/B BOTH ways, the chunk arithmetic). What the
step generated on the way and is NOT in git lives in `logs/` and is ledgered here by NAME so a later session can open the
source instead of trusting a summary (G40 / G46 / G53).

| What | Where (all git-ignored) | Measured at this close |
|---|---|---|
| **THE PRE-MOVE VIEW, VERBATIM** -- every P4 comment `BrowseView.vue` carried before `2h` moved its setup body, including the `catch (error: any)` narration at line 532 and the sidebar-drag note | `logs/p4_2h_snap/BrowseView.pre2h-20261021.vue` (the ONLY file in that directory) | `wc -l` = **746**; `sha256sum` = **`14a92f7c1927816c3cdd904daa761acdba0fae1eeec0d4bba01088aa3704d80d`**; re-read at this docs close (`logs/g2h_d_snap.txt`) and matching the value `P4-LOG.md` sec 1 quotes |
| The step's own working notes, four of them, superseded by the committed row + this ledger (kept, not deleted, not rewritten) | `logs/P4-2h-resume-prompt.txt` **40** / `logs/P4-2h-inflight-20261021.txt` **393** (sessions 1-2) / `logs/P4-2h-inflight-20261022.txt` **238** (session 3) / `logs/P4-2h-inflight-20261022c.txt` **218** (session 4, the code-half close) / `logs/P4-2h-docs-inflight-20261022a.txt` **162** (this docs close's own resume record) | line counts re-read at this close; the box clock `date` answers **2026-10-21** while three of these files are named 20261022 -- named, not smoothed |
| The two measurement scripts `2h` added and this close re-ran FROM THE REPO ROOT | `logs/measure_view_2g.py` (107 lines) -> `logs/g2h_d_view.txt` (35 lines of output); `logs/measure_2h_needles.py` (285 lines) -> `logs/g2h_d_needles.txt` (**261** lines, same shape as the code close's `logs/g2h_rmeas_needles.txt`, **261**) | view 173 / template 1-72 / script 74-115 = 28 code + 12 comment + 1 blank / style 117-173 / template+style 129 / 0 non-ascii / the single `setup()` is a COMMENT line (`setup() {` = 0, G50) |
| Gates measured BEFORE any commit of the step | `logs/g2h_pre_*` (**5** files: the pre-2h typecheck / lint / format / build / test read on the committed `6956cdf` tree = 0 / 0-0 / 0 / 0 / 0 = 27 files / 511 tests) | superseded by the committed-tree read below |
| Gates + greps + dist + `prettier --write` output on the DIRTY tree, before any commit | `logs/g2h_c_*` (**11** files, incl. `g2h_c_fmt_write.txt` / `g2h_c_fmt_write2.txt` and the repo-root `sha256sum -c` failure `g2h_c_g51_check.txt`, G51) | kept as the record of what the dirty tree looked like |
| The A/B, BOTH ways | `logs/g2h_ab*` (**15** files: `g2h_ab_stash_push.txt` / `_pop.txt`, `g2h_ab_status_before.txt` / `_after.txt`, `g2h_ab{A,B,B2}_build.txt` / `_dist.txt` / `_tip.txt`, + the pair-diff reads) | A -> `c520a32c...` exactly; B -> `7fce1829...` twice |
| Gates + greps re-measured ON THE COMMITTED TREE at the code close | `logs/g2h_r_*` (**12** files: `_tc` `_lint` `_fmt` `_build` `_test` `_dist` `_dist_tip` `_g51_app` `_greps` `_greps2` `_eol` `_eol_312`) | 0 / 0-0 / 0 / 0 / 0 = 29 files / 540 tests, tip `7fce1829...` |
| Gates + greps re-measured ON THE COMMITTED TREE AT THIS DOCS CLOSE (the G40 re-measurement this ledger was written from) | `logs/g2h_d_*` (**22** files: `_stack` `_probes` `_test` `_tc` `_lint` `_fmt` `_build` `_view` `_needles` `_wc` `_greps` `_greps2` `_url_literals` `_testsizes` `_tohavelist` `_dead` `_snap` `_scope` `_dist` `_dist_all` `_dist_tip` `_g51_app`) | stack PG 7460 - MinIO 17484 - Keycloak 10696 - backend **14436** - Vite **24704**; five probes 200 / 401 / 401 / 401 / 401; gates 0 x5, 29 files / 540 tests; over-250 non-test EXACTLY 2; `: any` 6; `pi pi-` 0; the `outsideApi` hand list **24** entries / `toHaveLength(24)`; the five `const url = '/api/...'` exception files (6 occurrences); the dist chain tip reproduced a **FOURTH** time = `7fce1829089f968d6bb170529dc387d276c813565349405e00b26c5dc472e159`, `sha256sum -c` **7/7 OK** from `frontend/notenode-app` |
| The capture pair's own logs | `logs/g2h_pair_*` (**4**: the two `--save` runs + the two `git diff --no-index` reads with `grep -c '^@@'` = 1 / 1) | the capture FILES themselves are tracked: `docs/baseline/smoke-20261021-p4.2h-anonymous.txt` + `docs/baseline/auth-shapes-20261021-p4.2h-bearer.txt`, committed with `6890793` |
| Commit logs + the commit messages, each `head -1`'d before committing (G43) | `logs/g2h_commit_code.txt`, `logs/g2h_commit_pair.txt`, `logs/msg_p4_2h.txt` (**155** lines), `logs/msg_p4_2h_pair.txt` (**63** lines), and `logs/msg_p4_2h_docs.txt` written for THIS docs commit | `LC_ALL=C grep -c '[^ -~]'` = 0 on each message before it was used |
| The dist manifest `2h` produced (7 lines, `hash *path` -- msys `sha256sum` already prints that shape, do NOT sed it) | `logs/dist_manifest_p4_2h.txt` | re-checked **7/7 OK** with `sha256sum -c` run FROM `frontend/notenode-app` at this docs close (G51) |
| Intermediate `npm test` / typecheck reads from the middle of the step (the 36 source-shape pins that were red at resume and were re-pointed one file at a time) | `logs/g2h_rt*.txt` (**22**), `logs/g2h_tc1.txt`, `logs/g2h_test*.txt` (**4**) | 26 files, kept because they are the only trace of the intermediate red states |
| A mid-edit fix in the DOCS half itself: the `P4-PLAN.md` edit that briefly produced a DUPLICATED `sec E.1` table header and left the stale `2h` row in place, removed with `sed -i '248,251d'` and verified by re-reading the region | `logs/P4-PLAN.beforefix_dupedit.txt` (the file as it briefly was) | **G53's lesson applied to a docs edit**: the description of an edit is not evidence, re-read the file |

**What was NOT allowed to move, and did not:** the two capture files (diffed, not rewritten); the protected fixtures
`c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` (200 / 217 B / `219af245476f2fe0`) and `dba2c8c7-367e-4f2e-89e0-5cadc7988825`
(200 / 963 B / 9 keys / `3333fe863490ae5d`); backend **14436 :8085** (never restarted); `README.md` (`grep -c 'G[0-9]'
README.md` answers **0** -- no G-count to update, and `2h` issued no new gotcha); `git ls-files` (**312** before this docs
commit and after it -- a docs commit adds no file); no capture pair and no browser check were taken for a docs-only
commit; and the committed code commit `1852330` / pair `6890793` were NOT amended -- this close adds its OWN commit.

### 2.6 The `P4.chrome-D17` + `P4.glob` working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

Four commits, TWO docs closes (the user's **A2**: one docs commit per step): `2007a20` + `f15a189` (chrome, docs close
`9b953bb`) and `b25c536` + `9aea7af` (glob, its OWN docs close being this writing).

* the chrome step, family `g2h_f_*` (19 files, the session that wrote the code and took the pair) and family `g2h_g*` / `g2h_g2_*` (the next session's open re-measurement, the committed-tree gates, the re-taken pair diffs and the dist tip) - including the TS2339 enforcement pair `g2h_f_tc_real.txt` / `g2h_f_tc2339.txt` / `g2h_f_tc.txt` with `g2h_f_chrome_backup.vue`, and `logs/g2h_f_dist_tip.txt`;
* messages, each written FIRST and `head -1`'d (G43): `logs/msg_p4_chrome.txt` (124 lines after its dist paragraph was fixed BEFORE the commit), `logs/msg_p4_chrome_pair.txt` (72), `logs/msg_p4_glob.txt` (128), `logs/msg_p4_glob_pair.txt` (76);
* `logs/dist_manifest_p4_chrome.txt` (7 assets, `hash *path`), re-checked 7/7 OK FROM `frontend/notenode-app` three times (`g2h_g2_g51.txt`, `g2h_i2_g51.txt`, `logs/g2h_i3_g51.txt`);
* the glob step, family `g2h_i*`: the out-of-band file-set measurement `g2h_i_globset.txt` (69 files) and `g2h_i_globset2.txt`, the scratch probe's captured answer `g2h_i_globprobe2.txt` + `g2h_i_globkeys.txt` (69 keys) - **the scratch itself, `src/api/scratch_glob_probe.test.ts`, was DELETED after the run and never committed**, same for `src/utils/dateUtils.ts`'s two probe lines (restored from `logs/g2h_i_dateUtils_backup.ts`, `git diff` EMPTY) - plus `g2h_i_probe.txt` (exit 1, 2 failures), `g2h_i_probe_reverted.txt` (13 passed), `g2h_i_pair_diff_*.txt`, `g2h_i2_greps.txt`, `g2h_i2_disttip.txt`;
* the close records: `logs/P4-chrome-inflight-20261022a.txt` (the chrome's inflight log, sec 0-4), `logs/P4-chrome-codehalf-close-20261022a.txt` (the code half's close, sec 0-8 including the stack restart and the `14436 -> 14844` finding), the A/B builds `logs/g2h_j_abA_build.txt` / `g2h_j_abB_build.txt` with `g2h_j_abA_dist.txt` / `g2h_j_abB_dist.txt` / `g2h_j_abA_tip.txt` / `g2h_j_abB_tip.txt`, and the scratch measurement scripts `logs/globset_probe.py` / `logs/globset_probe2.py`;
* `git ls-files` at this close: **317** tracked (310 `i/lf w/lf` + 4 `w/crlf` + 2 `-text` + 1 `i/none`); `git rev-list --count v0.2.1..HEAD` **112** before this docs commit; `README.md` answers **0** for `G[0-9]` (no G-count to update, and G55 / G56 were ASKED and UNANSWERED so no gotcha is issued); no capture pair and no browser check were taken for this docs-only commit; and the four code commits were NOT amended.
* the `P4.glob` **DOCS CLOSE** (the commit this entry is part of), family `g2h_k_*` (**15** files, re-countable with `ls logs/ | grep -c '^g2h_k'`) - the five gates re-measured with NO pipes from `frontend/notenode-app` (`g2h_k_tc.txt`, `g2h_k_lint.txt` = **39 bytes** = the npm header only, `g2h_k_fmt.txt`, `g2h_k_build.txt`, `g2h_k_test.txt` = **29 files / 542 tests**), the dist tip re-taken (`g2h_k_disttip.txt`, **UNCHANGED** at `d9c8da0744d7c6f4...`, the FIFTH tree carrying that number, which is why this step owes no chain line and no A/B), the G51 re-check taken twice (`g2h_k_g51_head.txt` at the session open, `g2h_k_g51.txt` after the build, both 7/7 OK from `frontend/notenode-app`), the sweep's 69 re-taken out-of-band (`g2h_k_globset.txt`, python `os.walk` with the same two exclusions - the third independent reading after `g2h_i_globset.txt` and `g2h_i_globkeys.txt`), the greps (`g2h_k_greps.txt`), the probes (`g2h_k_probes.txt`) and the probe that explains them (`g2h_k_vite_probe.txt`: `GET :5173/` answers **404 WITH** `Accept: application/json` and **200 WITHOUT** it on `localhost`, `127.0.0.1` and `[::1]` alike - the finding that supersedes the previous session's "404 = the stale Vite answers for /" reading; BOTH holders of :5173 answer 200 to a browser Accept; nothing killed, nothing restarted);
* its message, written FIRST and `head -1`'d (G43): `logs/msg_p4_glob_docs.txt` (**80** lines, `LC_ALL=C grep -c '[^ -~]'` answers **0**), first line captured in `logs/g2h_k_msg_head1.txt`;
* a DOCS-EDIT NEAR-MISS, kept as evidence because it is the only trace of it: `logs/g2h_k_handoff_head.txt` is the `git show HEAD:docs/HANDOFF.md` copy used to **restore the chrome's sec 0.3 paragraph VERBATIM** after an edit briefly OVERWROTE it instead of appending to it - **G53's lesson applied to a docs edit a second time: the description of an edit is not evidence, re-read the file**;
* two measurements taken at this close supersede numbers written in `b25c536`'s own message (G40): `client.test.ts` went **34 -> 29** import statements and **26 -> 21** `?raw` source imports (26 distinct before, 21 distinct now), where that message says "19 imports stay"; and the five deleted imports' occurrences, measured on the pre-commit copy `logs/g2h_k_clienttest_pre.txt` - each bound **variable** name appears **2** times there (import line + array entry at 397-401) and **0** after, while each file NAME appears **once** (`BrowseChrome` **4** times, 3 of them in COMMENTS) because the array held camelCase variables, not paths, where that message says "2 occurrences each" - **the committed message was NOT amended**, the docs carry the measured readings (see the `P4.glob` row in `P4-LOG.md` sec 1);
* at the glob's docs close: `git rev-list --count v0.2.1..HEAD` **113 -> 114** by that commit, `git ls-files` **317** before and after it in the SAME EOL shape, `git status --porcelain` EMPTY before staging, the staged paths the five docs files only, no capture pair and no browser check for a docs-only commit, no new gotcha issued (G55 / G56 still ASKED and UNANSWERED), `README.md` untouched, and the four code commits still NOT amended.
