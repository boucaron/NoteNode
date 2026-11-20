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

### 2.7 The `Stage 6 open + the 22-step walk + P4.d18` working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

Three commits and one docs close: `889189d` (code) + `060f6a2` (pair) + this docs commit. **This is the first P4 close whose PAIR moved probes, so the DATA evidence lives here, not in a paragraph**: the two capture files `docs/baseline/auth-shapes-20261022-p4.d18-bearer.txt` (1 961 B) + `docs/baseline/smoke-20261022-p4.d18-anonymous.txt` (492 B) and the two diff readings `logs/g2h_m2_pair_diff_shapes.txt` / `logs/g2h_m2_pair_diff_smoke.txt` (hunks **2 / 1** on `git diff --no-index`) against the plain-`diff` reading `logs/g2h_m2_pair_diff_shapes_plandiff.txt` (**0** hunks, **8** changed lines) - the pair that ISSUES **G55** and **G56** by example.

* **the three REJECTED shapes of `D-18`, gate families `g2h_l_*` (25 files across `_l_`, `_l2_`, `_l3_`, `_l4_`)** - the popup with Quasar's default placement (`g2h_l_test.txt` 29 f / 544 t, `g2h_l_disttip.txt` = `dd1ef77c1e719962...`), the same popup anchored right at 8 px (`g2h_l2_fmt.txt` = **format:check exit 1, the file flagged**, then `g2h_l3_*` all 0 - **no dist tip was ever read for this variant and none is invented anywhere**), the notes tables' plain hover attribute (`g2h_l4_*` all 0, `g2h_l4_disttip.txt` = `61234ed24685332...`, `g2h_l4_g51.txt` 7/7) - and the rejected tree kept BYTE-RECOVERABLE as `logs/p4_d18_TREE_T_titleattr_at_e5230b5.diff` (9 217 B, `git apply` from the repo root reproduces it exactly), because leaving a rejected shape only in a session's memory is how the next session inherits the wrong thing;
* **the working-state authority for the in-flight step**: `logs/P4-PLAN.d18-workingstate-20261022a.txt` (**227** lines: the three variants' exact markup and pins, every gate reading, the two dist tips read, the Quasar source measurements - `QTable.js:500-513`, `use-portal.js:118-127`, `private.config/nodes.js:10-27`, `engine/core.js:347-350`, `engine/core.js:88-160`, `quasar.css:6056-6064`, `1719-1724`, `1731-1734`, `11045-11047` - the timestamp formats each endpoint answers, the `formatShortDate` UTC finding, the baseline needle counts, and the order of what to do next), plus `logs/resume_p4_stage6_d18.txt` (the short prompt that points at it);
* **the walk record**: `logs/p4walk_record.txt` (the 22-step sheet, steps 1-3 reported PER STEP, steps 4-22 accepted as ONE batch - the rung NAMED, not smoothed - and the scratch question asked as ONE question and answered "Ok all done"), `logs/g2h_w1_open.txt` (the stack + probes at the walk open), `logs/p4walk_g55_g56_ruling.txt` (the **G55 / G56** ruling, answer "A", and the exact writing surface it ruled: two rows after `**G54**`, and `G1-G54` -> `G1-G56` at `HANDOFF.md:3`, `HANDOFF.md:278`, `P4-PLAN.md:22`, `docs/README.md:5`, root `README.md` NOT in that set because `grep -c 'G[0-9]' README.md` answers 0);
* **`D-18` itself, family `g2h_m_*` (11 files dirty-tree gates + 13 committed-tree + 10 A/B-and-close readings = 34)**: `g2h_m_test.txt` / `_tc.txt` / `_lint.txt` 39 B / `_fmt.txt` / `_build.txt` (the dirty tree, 29 f / 544 t), `g2h_m_fmt_one.txt` (prettier checking the two files alone) and `g2h_m_prettier_write.txt` (the ONE reflow of my own `it` title), `g2h_m2_*` (the committed tree, the greps with the BROKEN python reading left in and superseded, the stack `g2h_m2_stack.txt`, the probes `g2h_m2_probes.txt`), `g2h_m3_abA_*` / `g2h_m3_abB_*` (the A/B BOTH ways, `e5230b5` -> `d9c8da07...` EXACTLY and HEAD -> `8b724697...`, with the checkout records kept), `g2h_m3_eol.txt` (**319** tracked = 312 `i/lf w/lf` + 4 `w/crlf` + 2 `-text` + 1 `i/none`), `g2h_m3_scope.txt` (**EMPTY**, 0 bytes - and the wrong-pathspec reading of the same command, which answers 7 481 B, named in `HANDOFF.md` sec 0.2 rather than quietly dropped);
* manifests, all `hash *path`, all re-checked **7/7 OK with `sha256sum -c` FROM `frontend/notenode-app`** (G51): `logs/dist_manifest_p4_d18.txt` (dirty tree), `logs/dist_manifest_p4_d18_committed.txt`, `logs/g2h_m3_abA_dist.txt` (the PREVIOUS tree, whose hashes are the chrome's), `logs/g2h_m3_abB_dist.txt` - three of them byte-identical to each other - with `logs/g2h_m_g51.txt` and `logs/g2h_m2_g51.txt`; the pair-run captures `logs/g2h_m_pair_shapes_run.txt` / `logs/g2h_m_pair_smoke_run.txt`;
* messages, each written FIRST, ASCII 0 and `head -1`'d (G43): `logs/msg_p4_d18.txt` (**83** lines) and `logs/msg_p4_d18_pair.txt` (**62**); **TWO numbers the code message carries are superseded by measurement and that message was NOT amended** (G40): it says "722 -> 815" and "+138 / -1", the committed tree answers **816** (`grep -c ''`) and **+139 / -1** (`git show --stat`);
* at this close: `git rev-list --count v0.2.1..HEAD` **114 -> 116** (code + pair), `git ls-files` **317 -> 319** (the two capture files), `git status --porcelain` EMPTY before staging and after each commit, the docs commit staging ONLY its named docs paths with **no capture pair and no browser check**, no commit amended, `README.md` untouched (`grep -c 'G[0-9]' README.md` = 0), and the new gotchas **G55 / G56** landing in `HANDOFF.md` sec 1 with the G-count moved at its four named places.

### 2.8 The `Stage 6 close` working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

One docs commit and NOTHING else: `P4.walk-6` is an EVIDENCE close, it has no code commit and it took no capture pair. What it generated lives in `logs/` and is ledgered by NAME (G40 / G46 / G53).

* **the running walk record**: `logs/p4walk_record.txt` - the 22-step sheet plus three later appendings: `P4.7` **cell 3** closed as TWO questions (route 1 the checkbox, route 2 the row body, both answered verbatim "1. Yes 2. One"), **cell 4** closed ("Yes & yes"), and the **rung ruling** (the user's "can we speed up" asked back as A / B / C, answered **A** = full batch, with the per-number-counts-per-item / one-sentence-counts-as-a-batch rule written DOWN before the ask was sent);
* **the batch ask itself, filed BEFORE it was sent** (the fix for the G46 defect that `2c` / `2g` / `2d+2e+2f`'s numbering "lived in the chat, not in a file"): `logs/p4walk_batch_20261022.txt` (**85** lines, `LC_ALL=C grep -c '[^ -~]'` = 0, group A cells 5-7, group B the keyboard, group C the q-select, group D the eight itemised step versions, group E the three recorded-not-fixed candidate asks, group F the pair question, plus the standing limits of a batch answer) - and the ANSWER to all 35 items is ONE sentence, quoted verbatim in `P4-LOG.md` sec 1's `P4.walk-6` row and in `HANDOFF.md` sec 0.2, with the rung it lands on named there;
* **the three asks that came back UNANSWERED, and the fact that nothing changed because of it**: the `src/utils/dateUtils.ts` `formatShortDate` previous-day shift (7-line file, re-read at this close; the measured shift is in `logs/P4-PLAN.d18-workingstate-20261022a.txt` and in `889189d`'s message - **no candidate id, no phase**), `HistoryDialog.vue`'s own uncalled `formatShortDate` (3 occurrences re-taken in `logs/g2h_n_greps.txt`: comment line 134, declaration line 139, returned name line 217, markup calling `formatDetailDate` at line 44 - **kept as shipped, D18**), and candidate **D-14** (its HISTORY half stopped existing with `889189d`; whether the candidate is closed as a whole is still the user's call);
* **the Stage 6 close measurement family `g2h_n_*`** (13 files): `g2h_n_tc.txt` / `_lint.txt` (**39 B**, the npm header only) / `_fmt.txt` / `_build.txt` / `_test.txt` (29 files / 544 tests) with the exits kept separately in `g2h_n_exits.txt` (all five `exit=0`, no pipes anywhere, G39), `g2h_n_greps.txt` (the over-250 set, the key lengths, the axios sites, `pi pi-` 0, the **case-sensitive 0 vs case-INsensitive 4** `primevue` pair - both recorded, not just the flattering one - `: any` 6, the 45 + 24 = 69 sweep, G32, the **0-byte** scope proof, and the `formatShortDate` occurrence counts), `g2h_n_stack_probes.txt` (PG 7460 - MinIO 3916 - Keycloak 17300 - backend **14844, not restarted** - **Vite 18096**, churned again, named - :8080 foreign 22804; the five probes including `GET :5173/` **200 without** / **404 with** `Accept: application/json` on all three addresses), `g2h_n_audit_prod.txt` (exit 1, **1 high**) and `g2h_n_audit_all.txt` (exit 1, **7 high**) - **nothing fixed**, a fix touches `package-lock.json` which the scope proof forbids, `g2h_n_disttip.txt` (tip **UNCHANGED** at `8b724697...`, a sixth tree), `g2h_n_g51.txt` (**7/7 OK**, `sha256sum -c` FROM `frontend/notenode-app`, G51) with the manifest `logs/dist_manifest_p4_walkdocs.txt`, and `g2h_n_g51_self.txt`;
* **the message of this close**, written FIRST, ASCII 0 and `head -1`'d (G43): `logs/msg_p4_walk_docs.txt` (**112** lines) - it carries the verbatim user reports, the batch sentence, the three unanswered asks and every measurement named above; `logs/new_p4plan_resume_block.txt` is the text that replaced the `P4.collapse-2h`-era resume block in `docs/P4-PLAN.md` (the deleted text is recoverable VERBATIM at `git show efbe27d:docs/P4-PLAN.md`, which is what makes a deletion like that acceptable rather than a loss);
* **a docs-edit defect of THIS close, kept as evidence because it is the only trace of it (G53, applied to a docs edit for the third time)**: one edit briefly REPLACED the `HANDOFF.md` sec 0.3 heading instead of inserting before it, dropping its two non-ascii characters (`\u2b1c` and an em dash). It was restored from `git show HEAD:docs/HANDOFF.md` (byte-verified against the committed bytes with `hexdump -C`), after which `git diff` for `HANDOFF.md` reads **6 insertions, 0 deletions** - the heading line is untouched and no MODIFIED line carries non-ascii in this close. `git diff` of the added lines, `LC_ALL=C grep -c '[^ -~]'`, answers **0**.

### 2.9 The `Stage 7 merge + post-merge pair` working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

Two commits and one docs close: **`bb0e4c3`** (the `--no-ff` MERGE of `p4/split-browse` into `master`) + **`379b26a`** (its
post-merge capture pair, 2 files, +49) + this docs commit. **The tag `v0.3.0-frontend-split` is NOT in this ledger because
it was never created** -- `git tag -l` answers 10 with `v0.2.1` newest, and the tag remains an ASK (annotated, ON
`bb0e4c3`). No code path, no test, no `package-lock.json` and no `README.md` is touched by any of it.

* **the merge family `logs/g2h_o_*`**: `g2h_o_merge_tree.txt` (the dry run `git merge-tree --write-tree --messages master
  p4/split-browse` -> tree `1af8b2a26efcd0e521731af0398f2e3398e7262b`, exit 0, no conflict message),
  `g2h_o_checkout_master.txt` (exit 0), `g2h_o_merge.txt` (the merge output + `merge exit=0`), `g2h_o_proof.txt` (the G25
  proof block: `git diff --stat master p4/split-browse` EMPTY 0 bytes, `git status` clean, the `git ls-files --eol` shape,
  `git rev-list --count master..p4/split-browse` = 0, the merge commit's own parents re-read from
  `git log -1 --format='%H %P'` per G40); the merge message `logs/msg_p4merge.txt` (~85 lines, ASCII 0, `head -1`'d, G43);
  the merged-tree gate family **`logs/g2h_p_*`** (`_tc` / `_lint` **39 B** / `_fmt` / `_build` / `_test`, exits in
  `g2h_p_exits.txt` = 0/0/0/0/0 = **29 files / 544 tests**), `g2h_p_disttip.txt`, `g2h_p_g51.txt` (7/7), `g2h_p_stack_probes.txt`
  and the manifest `logs/dist_manifest_p4_merge.txt` (7 assets, `hash *path`, nothing sed-ed);
* **the pair family `logs/g2h_p_pair_*`**: `g2h_p_pair_stack.txt` / `g2h_p_pair_stack_probes.txt` (the stack + the five
  probes re-read straight before the captures -- Vite **18096 unchanged across this whole close**, named either way, G40),
  `g2h_p_pair_shapes_run.txt` (`SHAPE_LABEL=p4.merge-bearer`, `shapes.sh` exit 0) and `g2h_p_pair_smoke_run.txt`
  (`smoke.sh` exit 0, all 11 anonymous GETs 401), the two diff reads `g2h_p_pair_diff_shapes.txt` /
  `g2h_p_pair_diff_smoke.txt` (annotated) and `g2h_p_pair_diff_shapes_raw.txt` / `g2h_p_pair_diff_smoke_raw.txt` (the diff
  output ALONE, which is what the hunk counts 1 / 1 and the changed-line counts 2 / 2 are taken from),
  `g2h_p_pair_diff_shapes_plandiff.txt` (**G55's counter-example on a third pair**: plain `diff` answers 0 hunks and the
  `1c1` shape), and `g2h_p_pair_fixtures.txt` (the two protected fixtures read out of the NEW capture, the 9-key count, the
  byte sizes of all four files, and **a measurement defect of this close kept rather than redone**: the first changed-line
  count was taken over the annotated log and answered 6 / 5 where the raw diff answers 2 / 2, with the clean re-take
  appended under it);
* **the committed-tree family `logs/g2h_p2_*`**: `_tc` / `_lint` (**39 B**, the npm header only) / `_fmt` / `_build` /
  `_test` with exits in `g2h_p2_exits.txt` (**0 / 0 / 0 / 0 / 0 = 29 files / 544 tests**, no pipes anywhere, G39),
  `g2h_p2_commit_proof.txt` (the pair commit read from `git log -1 --format='%H %P'`, `git show --stat`, `git ls-files`
  **321** and the EOL shape 314 + 4 + 2 + 1, `git status` EMPTY, `git rev-list --count v0.2.1..HEAD` **120**,
  `git tag -l` = **10** / newest `v0.2.1`), `g2h_p2_disttip.txt` (the tip UNCHANGED on the committed tree),
  `g2h_p2_g51.txt` (**7/7 OK**, `sha256sum -c` FROM `frontend/notenode-app`, exit 0, G51) with the manifest
  `logs/dist_manifest_p4_paircommit.txt` -- **byte-identical to `logs/dist_manifest_p4_merge.txt`** (`git diff --no-index`
  exit 0) and to the two `P4.d18` manifests before them, plus `g2h_p2_stack_probes.txt` (the stack status AND the five
  probes re-taken AFTER the pair commit - postgres 7460 - minio 3916 - keycloak 17300 - backend **14844** :8085 - Vite
  **18096** :5173, :8080 foreign **22804** left alone (G3), `:5173/` 200 WITHOUT / 404 WITH `Accept: application/json` on
  both `localhost` and `[::1]`, proxy `check-auth` 401, direct :8085 `check-auth` 401 - the SAME reading as
  `g2h_p_pair_stack.txt` + `g2h_p_pair_stack_probes.txt` taken BEFORE the captures, so the family is now listed COMPLETE,
  which it was not before this line was added); the pair commit's staged-file list `logs/g2h_p_staged_pair.txt`
  (exactly the two capture paths) and its commit record `logs/g2h_p_pair_commit.txt`;
* **messages**, each written FIRST in `logs/`, `LC_ALL=C grep -c '[^ -~]'` = 0 and `head -1`'d (G43):
  `logs/msg_p4_merge_pair.txt` (**71** lines). **No committed message is amended**, and the four superseded numbers of
  earlier commits (`889189d`, `b25c536`, `f15a189`) stay on record as they were (sec 2.7 / 2.8);
* **the capture files themselves, now TRACKED** (this is what moved `git ls-files` **319 -> 321**):
  `docs/baseline/auth-shapes-20261022-p4.merge-bearer.txt` (**1 963 B**) and
  `docs/baseline/smoke-20261022-p4.merge-anonymous.txt` (**492 B**), both `i/lf w/lf`. The bearer half's non-ascii count is
  **0**; the smoke half's is **1**, and that one line is `scripts/smoke.sh`'s own header line, which carries two em dashes
  in EVERY smoke capture since P0 -- pre-existing, generated by the script, NAMED rather than retyped (the pair message
  says so in ASCII). `060f6a2`'s pair stays on disk untouched as the diff target, exactly as every earlier pair did;
* **the working-state authority of the in-flight step**, superseded by this close: `logs/P4-PLAN.p4merge-workingstate-20261022b.txt`
  (its sec 3 is the order this close ran: token + captures -> read the pair -> pair commit + gates -> docs commit -> THEN ask
  about the tag -> Stage 8), plus `logs/resume_p4_merge_pair.txt` (the short prompt that points at it) and
  `logs/P4-PLAN.pre-stage7-20261022.md` (the byte-exact copy of `docs/P4-PLAN.md` taken BEFORE this close spliced its new
  resume block, kept so a splice like that is auditable rather than trusted);
* **the docs close itself**: `docs/HANDOFF.md` sec 0.1 (the stack re-read paragraph, + a named STALE note about this file's
  own sec 0.1 heading and about the sec 0.2 P4 row / sec 0.3 `R8` row / sec 0.4 resume pointer still describing the
  pre-merge state) + sec 0.2 (the new `UPDATE ... STAGE 7 MERGE + PAIR CLOSE` paragraph), `docs/P4-LOG.md` sec 0 (the
  MERGED paragraph) + sec 1 (the new `P4.merge` row) + sec 5 (the new `P4.merge` + `379b26a` no-chain-line paragraph),
  `docs/P4-PLAN.md` (the resume block re-written -- the STAGE 6 CLOSE block DELETED, recoverable VERBATIM at
  `git show 35a7437:docs/P4-PLAN.md`, its replacement kept in `logs/new_p4plan_resume_block_stage7_20261022.txt`, the file
  the splice was made from -- plus the sec A re-measurement note, the sec E.3 executed-order status, the sec I live bullet,
  and **a repair of the Stage 6 close's dangling `**ONE` fragment, DELETED rather than guessed at**, G53 applied to a docs
  edit for the fourth time). `docs/MASTER_PLAN.md` and root `README.md` are NOT touched by this close
  (`grep -c 'G[0-9]' README.md` answers 0, no new gotcha is owed);
* **counts of this close (measured, not arithmetic, G40)**: `git rev-list --count v0.2.1..HEAD` **119 -> 120** at the pair
  commit, `git ls-files` **319 -> 321** at the same commit, `git status --porcelain` EMPTY at the merge, at the pair commit
  and before this docs commit, `git diff --numstat` for this docs commit = **HANDOFF +73 / -0, P4-LOG +29 / -0, P4-PLAN
  +197 / -115, PHASE_RECORDS +71 / -0 (this entry)**, and the ADDED and REMOVED lines of all four files answer **0** for
  `LC_ALL=C grep -c '[^ -~]'`.

### 2.10 The `Stage 7 tag close` working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

* **the tag itself**: `v0.3.0-frontend-split` -- ANNOTATED tag object
  `0da9dc61d6fe0a28ec82f74ff2f5aac65af8da00`, peeled to commit `bb0e4c3cbcf67b8079b12d56a2f25f061c658130` (the Stage 7
  `--no-ff` merge), created ONLY after the user answered the tag question ("Tag it"), never before it. Message written
  FIRST in `logs/msg_v030_tag.txt` (49 lines, `LC_ALL=C grep -c '[^ -~]'` = 0, `head -1`'d, G43); creation proof
  `logs/g2h_p4_tag.txt` (`git cat-file -t` = `tag`; `git tag -l` **10 -> 11**; `git describe --tags HEAD` =
  `v0.3.0-frontend-split-2-gdb80ca5` AT creation; `git log --oneline v0.3.0-frontend-split..master` = **2** AT creation;
  `git rev-list --count v0.2.1..HEAD` UNCHANGED at **121** across the tagging, because a tag is not a commit;
  `git status` EMPTY; `git ls-files` **321**). **Post-tag work counts as `git log --oneline
  v0.3.0-frontend-split..master`, re-read at every close and never inherited (G40).**
* **the re-measurement family `logs/g2h_p3_*`** (taken AFTER the post-merge docs commit `db80ca5`, no pipes, G39, FROM
  `frontend/notenode-app`): `_tc` / `_lint` (**39 B**, the npm header only) / `_fmt` / `_build` / `_test` + `_exits.txt`
  (**0 / 0 / 0 / 0 / 0 = 29 files / 544 tests**), `_disttip.txt` (the tip UNCHANGED), `_g51.txt` (**7/7 OK**, exit 0, G51)
  with the manifest `logs/dist_manifest_p4_docs.txt` (**byte-identical** to `logs/dist_manifest_p4_paircommit.txt`,
  `git diff --no-index` exit 0), `_commit_proof.txt`, `_stack.txt` + `_stack_probes.txt` (the FOURTH identical stack
  reading in a row: postgres 7460 - minio 3916 - keycloak 17300 - backend **14844** :8085 - Vite **18096** :5173, :8080
  foreign **22804** left alone, G3), `_measure_pre.txt` / `_status_pre.txt` / `_numstat_pre.txt` / `_staged.txt` (the
  before-staging reads of the docs close), `_commit.txt` and `_summary.txt` (the index of this family, carrying the two
  named nits: a committed `%B` that greps **114** lines where the message FILE is **113**, and `git show --stat` printing
  **312** for `P4-PLAN` where numstat prints **197 / 115**).
* **the four answers**, each recorded where it acts: the tag -> created as above; `src/utils/dateUtils.ts`'s
  `formatShortDate` previous-day shift (measured `2025-04-01T00:30:00.085548` -> `2025-03-31` on this +0200 box, both notes
  tables print through it) -> candidate **D-28**, phase **P5**; `HistoryDialog.vue`'s uncalled own `formatShortDate` ->
  cleanup candidate **D-29** (its own commit or nothing, D18); candidate **D-14** -> **CLOSED AS A WHOLE**. The ids D-28 /
  D-29 are this writing's bookkeeping (D-18 is the highest candidate id used so far, the decision series occupies
  D19-D27); **the rulings are the user's, the numbers are the writing's.**
* **the message of this close**: `logs/msg_p4_tag_docs.txt`, written FIRST, ASCII 0, `head -1`'d (G43). Its numstat lives
  in that message and in `git show --stat` -- **it is NOT copied into this ledger entry**, because an entry that quotes the
  numbers of its own file cannot be measured without moving them (G40's self-reference trap, named rather than fed).
* **docs touched by this close**: `docs/P4-PLAN.md` (resume block edited **IN PLACE**, not replaced -- plus sec E.3's
  status tail, sec I's live bullet and a NEW size paragraph; the pre-edit text is byte-recoverable at
  `git show db80ca5:docs/P4-PLAN.md`, and the one phrase the close left standing as an earlier close's STATE is named in
  the block's own header), `docs/P4-LOG.md` (sec 0 tag paragraph, sec 1's new `P4.tag` row, sec 4's D-14 closure + D-28 /
  D-29 openings + the id-bookkeeping note, sec 5's new `P4.tag` no-chain-line paragraph), `docs/HANDOFF.md` (sec 0.1's new
  ASCII-only tag ROW beside the `Tags` row, whose own line carries arrow characters and is NOT retyped; sec 0.2's
  tag-close UPDATE paragraph; sec 0.3's answered-asks paragraph; sec 2's ASCII-only merged-and-tagged paragraph),
  `docs/MASTER_PLAN.md` (sec 8.4's merged-and-tagged paragraph, sec 13's ASCII-only landing-shape paragraph) and this
  entry. Root `README.md` is NOT touched (`grep -c 'G[0-9]' README.md` answers 0) and **no new gotcha is issued** --
  G1-G56 stands.
* **what this close did NOT do**: no code commit, no pair commit, no browser check, no chain line, no A/B, no amend, no
  install (G30 never triggered), no process touched, no candidate opened beyond the two the user's answers opened, nothing
  re-asked from the DO-NOT-RE-ASK list. **SUPERSEDED, LATER THE SAME DAY (2026-10-22): the phase of D-29 WAS ruled -- it
  rides P5 beside D-28** (read from "Yes" to "P5 beside D-28?", recorded in `P4-LOG.md` sec 4), and **one line of
  `docs/P4-LOG.md` sec 5 written by the close above was CORRECTED in a later docs commit**: the `P4.tag` chain paragraph
  attributed `logs/dist_manifest_p4_docs.txt` / `logs/g2h_p3_disttip.txt` to the tag close's own docs commit when they are
  the readings taken after `db80ca5`, and it omitted the tag close's own reading (`logs/dist_manifest_p4_tagdocs.txt`,
  `logs/g2h_p4_disttip.txt`). The number and the UNCHANGED verdict were right; the attribution was not. The correction is
  named inside the row, the wrong wording stays readable at `git show 35ec781:docs/P4-LOG.md`, and nothing was amended.
  **Stage 8 (`p4.9/typescript7-strict`, its own branch) is next and UNSTARTED**, and its install question is ASKED before
  anything is installed.

### 2.11 The `Stage 8 (TS 7.0.2 + the strict flags)` working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

* **the branch and its arc**: `p4.9/typescript7-strict`, cut from `master`'s tip `3b9cc0d`, **14 commits `9af573f` ..
  `e9b4bc9`**, whole-branch numstat **24 files, +818 / -283** (`logs/g2h_r17_gitstate.txt`, which also holds the commit
  chain, `git rev-list --count v0.2.1..HEAD` = **137**, `3b9cc0d..HEAD` = **14**, `v0.3.0-frontend-split..HEAD` = **18**,
  `git ls-files` = **321** with the shape 314 / 4 / 2 / 1, `git tag -l` = **11**, the tag peeled to
  `bb0e4c3cbcf67b8079b12d56a2f25f061c658130`, `git describe --tags HEAD`, `git status` = **0 lines** and the per-commit
  `git show --stat` of all fourteen). The typecheck arc lives in `logs/g2h_q6_tc.txt` (67) and
  `logs/g2h_r1_tc.txt` .. `logs/g2h_r11_tc.txt` (66, 65, 64, 63, 62, 60, 42, 27, 14, 2, 0) and each cluster's five exits
  in the matching `logs/g2h_r<N>_exits.txt`.
* **the install family `logs/g2h_q*`**: `g2h_q_install.txt` (attempt 1, 62 lines, 11 `npm warn ERESOLVE overriding peer
  dependency`) + `g2h_q_exits.txt` (typecheck RED `ERR_PACKAGE_PATH_NOT_EXPORTED`, lint RED `typescript-eslint does not
  support TS 7.0`, format:check GREEN, test GREEN, build RED before vite) + `g2h_q2_*` (attempt 2, the alias shape: 26
  lines, no ERESOLVE, postinstall running `patch-package`) + `g2h_q2_disttip.txt` (the tip UNCHANGED at `8b724697...`) +
  `g2h_q2_g51.txt` (7/7 OK) + `g2h_q5_flag_nia.txt` (62) / `g2h_q5_flag_eopt.txt` (5) / `g2h_q5_flag_npais.txt` (7 -- the
  third flag, MEASURED and NOT added, and the measurement the "Yes" answer now acts on) + `g2h_q5_node_flags.txt` +
  `g2h_q6_tc.txt` / `_build.txt` / `_exits.txt` (the flag commit) + `logs/g2h_q_ts7_announcement.html` (the TS 7
  announcement read, whose "Running Side-by-Side with TypeScript 6.0" section is the recipe this step used rather than
  inventing one) + `logs/dist_manifest_p4_ts7.txt` / `_committed.txt` (both tip at the OLD `8b724697...`).
* **the dist family for this stage**: `logs/g2h_r12_disttip.txt` (committed cluster-11 tree, `fa313974...`),
  `logs/g2h_r12_g51.txt` (7/7 OK), `logs/g2h_r13_ab{A,B}_{dist,tip,g51,build,checkout}.txt` and the re-take
  `logs/g2h_r13b_ab{A,B}_{dist,tip,g51,build,checkout}.txt` + `logs/g2h_r13b_ab_diff.txt` (the A/B, both directions) +
  `logs/g2h_r16_disttip.txt` and `logs/dist_manifest_p4_ts7_final.txt` / `_eslintcfg.txt` + `logs/dist_manifest_p4_ts7.txt`.
  **The `r13` `_g51` readings answered `FAILED open or read` on every line and the `r13b` re-take is the valid one; both
  stay on disk (G40 / G53), and the `r13` / `r13b` `_checkout` files are ZERO BYTES because `git checkout` writes its
  "Note: switching to ..." line to stderr -- what each direction checked out is NOT recoverable from them, only from the
  tips and the per-asset lists.** `logs/g2h_q3_manifest_diff.txt`, `logs/g2h_q4_ab_diff.txt` and
  `logs/g2h_r13_manifest_vs_final.txt` are zero bytes for the OPPOSITE reason: `git diff --no-index` found no difference
  (exit 0), which IS the reading. The two shapes of "empty" are named apart rather than averaged.
* **the greps and the stack**: `logs/g2h_r14_greps.txt` (the over-250 sweep, the `: any` 6 / wide 11 split, axios, `pi
  pi-`, `primevue`, the tsconfig flag lines) + `logs/g2h_r17_stack.txt` (the netstat table with **no :5173 row at all**,
  backend **14844** :8085 untouched, the `:5173` probes answering `000` / curl exit 7 and `:8085/check-auth` answering 401)
  + `logs/g2h_r15_diff.txt` (the REASON-block diff, including the one REMOVED line that carried a section-sign, quoted
  rather than amended away, which is why `eslint.config.mjs` answers 0 non-ascii lines where it answered 1).
* **the docs close's own re-measurement family `logs/g2h_recheck_*`** (taken by THIS close, no pipes, G39, FROM
  `frontend/notenode-app`): `_tc` (exit 0, `grep -c 'error TS'` = 0) / `_lint` (exit 0, **39 B**) / `_fmt` / `_build` /
  `_test` (exit 0, **29 files / 544 tests**) + `_disttip.txt` (the tip re-taken a third time on this content) +
  `_g51.txt` (**7/7 OK**, exit 0) + `logs/dist_manifest_recheck.txt` (byte-identical to
  `logs/dist_manifest_p4_ts7_eslintcfg.txt`, `git diff --no-index` exit 0) + `_audit_prod.txt` (1 high) /
  `_audit_all.txt` (7 high) + the `npm ls typescript vue-tsc` reading that now exits **0** where `9af573f` recorded
  ELSPROBLEMS. Commit-message files of this stage live here too: `logs/msg_p4_eslint_reason.txt` and the
  `head -1` / staged-numstat reads `logs/g2h_r1_staged.txt` .. `logs/g2h_r15_staged.txt`, `logs/g2h_r*_commit.txt`.
* **docs touched by this close**: `docs/P4-LOG.md` (sec 1's new `P4.9-stage8` row, sec 5's two new chain lines and its
  new `P4.9-stage8` paragraph), `docs/P4-PLAN.md` (the resume block: a NEW Stage 8 block prepended and the STAGE 7
  tag-close text kept below it with the three sentences that went false NAMED in the new header; NEXT-list item 2's
  supersession tail; sec A's re-measured paragraph + the four rows named stale; sec E.4's closed-as-a-code-step tail;
  sec I's new live bullet), `docs/HANDOFF.md` (sec 0.1's stack-and-install UPDATE, sec 0.2's Stage 8 UPDATE, sec 0.3's
  four-thing remaining list), `docs/MASTER_PLAN.md` (the dependency-table note + sec 8.4's Stage 8 paragraph) and this
  entry. Root `README.md` is NOT touched (`grep -c 'G[0-9]' README.md` answers 0). **No new gotcha is issued by this
  close: G1-G56 stands** -- the TS 7 install findings are recorded here and in `P4-LOG.md` sec 1 / sec 5, and whether
  they become **G57+** is ASKED, the answer deferred by the user.
* **what this close did NOT do**: no code commit (the fourteen are already committed and none is amended), no pair, no
  browser check, no chain line of its own, no A/B of its own, no install, no process touched (Vite stays DOWN and stays
  that way -- starting it is the user's call), no tag created or moved, no candidate opened or closed, and NOTHING merged:
  `git rev-list --count master..HEAD` = **14** at this close. The answers the user gave 2026-10-22 ("Yes" to the docs
  close, "Yes" to `noPropertyAccessFromIndexSignature`, "Yes" to the merge + tag) are recorded here as ANSWERED, and the
  flag rung and the merge rung are owed as separate commits in the order named in `P4-PLAN.md`'s resume block (D18: the
  flag rides no merge commit).

### 2.12 The `P4.9-stage8-flag` rung working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

* **the rung and its arc**: `p4.9/typescript7-strict`, **9 commits `500467a .. 9cfd0a0`** (flag, clusters 12-17, the
  `no-explicit-any` REASON block, the capture pair), rung diff `cdf6e4a..HEAD` = **11 files, +115 / -16** of which the two
  `docs/baseline/` captures are +49. `logs/g2h_t10_gitstate.txt` (31 lines) holds the whole git reading re-taken at the
  pair commit: `git ls-files` = **323** with the shape **316 `i/lf w/lf` + 4 `i/lf w/crlf` + 2 `-text` + 1 `i/none`**,
  `master..HEAD` = 26, `v0.2.1..HEAD` = 149, `v0.3.0-frontend-split..HEAD` = 30, `3b9cc0d..HEAD` = 26, `git tag -l` = 11
  (tag on `bb0e4c3` alone), `git describe --tags HEAD`, `git remote -v` empty, `git status --porcelain` 0 lines. **154 log
  files match `logs/g2h_t*`** (`ls logs | grep -c '^g2h_t'`, re-taken at this close). The typecheck arc **8 -> 6 -> 4 -> 3
  -> 2 -> 0** is `grep -c 'error TS'` over `logs/g2h_t1_tc.txt` .. `logs/g2h_t6_tc.txt`, and each commit's five exits sit
  in the matching `logs/g2h_t<N>_exits.txt`.
* **the measurement that corrected the plan**: `logs/g2h_t0_flag_npais.txt` (12 L) + `logs/g2h_t0_flag_apponly.txt`
  (**7** errors, exit 2 -- `tsconfig.app.json` ALONE, the reading `logs/g2h_q5_flag_npais.txt` carried and `P4-PLAN` sec
  E.4 repeated) + `logs/g2h_t0_node_flags.txt` (**1** error, exit 1 -- `vite.config.ts(10,29)`, `tsconfig.node.json`) +
  `logs/g2h_t1_tc.txt` (**8**, the flag commit's true reading). `logs/g2h_t0_*` is also the pre-rung gate family: all five
  gates exit 0 and `logs/g2h_t0_disttip.txt` answers the OLD tip `fa313974...`.
* **the per-commit gate families `g2h_t1_*` .. `g2h_t7_*`, `g2h_t20_*` .. `g2h_t23_*`, `g2h_t25_*`**: `_tc` / `_lint` (39 B
  = the npm header only, every single time) / `_fmt` / `_build` / `_test` (29 files / 544 tests, every single time) /
  `_exits`, plus `_staged` + `_commit` for each of the 9 commits. `logs/g2h_t5_tc.txt` is the one reading where `vue-tsc -b`
  exits **2** rather than 1 -- re-taken twice in `logs/g2h_t5_tc_repeat.txt` (the two remaining TS4111 lines) and
  `logs/g2h_t5_tc_repeat2.txt`; the count, not the exit code, is what the row quotes (G53). `logs/g2h_t13_npais_rung.txt`
  (48 lines) is a MID-rung re-measurement and its commit list stops at 6 commits -- it predates cluster 17, the REASON
  block and the pair, so it is a rung snapshot, not the close's count.
* **the dist family**: eight manifests, all 7-asset and all **713 B** (`logs/dist_manifest_p4_npais_baseline.txt` = the
  pre-rung tree `fa313974...`, `_wip`, `_committed`, `_repoint`, `_eslint`, `_abA`, `_abB`, `_paircommit`) -- the count
  `P4-LOG.md` sec 5 first wrote as "five" and this close corrects by `ls`. Tips in `logs/g2h_t{0,6,7,11,20,21,22,23,25}_disttip.txt`:
  one `fa313974...` (pre-rung, `t0`) and eight identical `bc5ec599...`. `logs/g2h_t7_manifest_diff.txt` (13 lines, 2
  changed asset pairs) + `logs/g2h_t7_manifest_stripped.txt` and the four `sha256sum -c` re-checks
  `logs/g2h_t7_g51.txt`, `logs/g2h_t8_abA_g51.txt`, `logs/g2h_t9_abB_g51.txt`, `logs/g2h_t25_g51.txt` (7/7 OK, exit 0, run
  FROM `frontend/notenode-app`, G42 / G51). **THE A/B**: direction A `logs/g2h_t8_abA_{checkout,build,tip,manifest_stripped,g51}.txt`
  + `logs/g2h_t8_abA_vs_baseline.txt` (**0 bytes**, `git diff --no-index` exit 0 -- no difference IS the reading, spelled in
  `logs/g2h_t8_abA_vs_baseline_exit.txt`); direction B `logs/g2h_t9_abB_{checkout,build,tip,manifest_stripped,g51}.txt` +
  `logs/g2h_t10_abB_vs_committed.txt` (**0 bytes**, exit 0, spelled in its `_exit` twin). Two more zero-byte readings of the
  same kind: `logs/g2h_t7_manifest_wip_vs_committed.txt` (no `_exit` twin; the 0-byte file is itself the reading) and
  `logs/g2h_t25_manifest_vs_eslint.txt` (+ `_exit`, exit 0) -- the pair commit changed no bundled byte. Unlike Stage 8's
  `r13` family, `logs/g2h_t8_abA_checkout.txt` is **963 B / 18 lines** and `logs/g2h_t9_abB_checkout.txt` 473 B: what each
  direction checked out IS readable from them (G40 names the difference rather than averaging it).
* **the greps, the stack, the pair**: `logs/g2h_t12_greps.txt` (72 lines: the over-250 sweep, the `: any` **6** / wide **11**
  split taken AFTER cluster 17 re-pointed the needle, axios, `pi pi-` 0, `primevue` 0, the touched-file line counts, the
  G32 re-check at `30a06e30fc9bfb...` / 48 552 B / 70 callout lines, and the `git diff master HEAD -- backend setup scripts`
  scope proof of 0 bytes) -- **its `session.ts` line count reads 50 because the sweep ran at 22:38, ten minutes BEFORE
  cluster 17 (`d0e0ebe`, 22:48) added the two comment lines that make the committed file 52**; the log is right and the tree
  is right and the flattening that hid it is named here. `logs/g2h_t12_stack.txt` (7 lines) is `scripts/stack.sh status`
  answering **`vite down`** with backend **14844 :8085** untouched and :8080 held by foreign **22804** (G3) -- the reason the
  browser check stays OPEN (G30). The pair: `logs/g2h_t24_shapes_save.txt` (37 lines, `--save`), `logs/g2h_t24_smoke_save.txt`
  (19 lines), `logs/g2h_t24_pair_diff_shapes_raw.txt` (10) / `_smoke_raw.txt` (10) -- the RAW diffs, hunk and changed-line
  counts taken off these and not off the annotated copy `logs/g2h_t24_pair_fixtures.txt` (37 lines), which spells out exit
  1 / 1 hunk / 2 changed content lines per half (G55), and `logs/g2h_t24_staged.txt` + `logs/g2h_t24_commit.txt`.
* **commit-message files of this rung**: the nine `logs/msg_npais_*.txt` -- `msg_npais_flag.txt`,
  `_c12_helppage`, `_c13_session`, `_c14_router`, `_c15_viteconfig`, `_c16_tests`, `_c17_needle`, `_c18_eslint`,
  `_pair` -- each written FIRST, ASCII-only, `head -1`'d (G43).
* **docs touched by this close**: `docs/P4-LOG.md` (sec 1's new `P4.9-stage8-flag` row + sec 5's two new chain lines and its
  new `P4.9-stage8-flag` paragraph), `docs/P4-PLAN.md` (the resume block header, the new WHERE-THE-WORK-STANDS-NOW
  paragraph with the three paragraphs it supersedes NAMED, `REMAINING` item (1) rewritten as DONE with its execution
  record, sec A's re-measured size paragraph, sec E.4's status tail, sec I's new live bullet), `docs/HANDOFF.md` (the sec
  0.x `P4.9-stage8-flag` UPDATE) and this entry. Root `README.md` is NOT touched (`grep -c 'G[0-9]' README.md` answers 0).
  **No new gotcha is issued: G1-G56 stands** -- the G57+ question stays ASKED. Three defects of this close's own writing
  are kept on the record rather than retyped away (G40 / G53): "five manifests" where the files are eight, the `session.ts`
  44 -> 52 flattening, and the plan's **7-error / 5-non-test** NPAIS reading that was the app project alone.
* **what this close did NOT do**: no code commit (the nine are committed and none is amended), no merge --
  `git rev-list --count master..HEAD` = **26**, no tag created or moved, no install (`npm audit` NOT re-taken; the 1 high /
  7 high reading stands from the Stage 8 close and is still the user's open question), no process touched (Vite stays DOWN,
  starting it is the user's call, G30), no candidate opened or closed (D18; D-28 / D-29 stand as ruled), no lint override
  (D27), and NO browser check -- `treeStore.insertNode` throwing and `useHistoryPanel.loadHistory` returning on an empty
  selection remain UNPROVEN in a browser. Still owed and still ASKED, in the user's answered order: **the merge into
  `master`** (`git merge-tree` dry run -> `--no-ff` -> G25 proof -> gates on the merged tree -> ONE post-merge pair),
  **the tag LAST and ON the merge commit**, the **browser check**, and **G57+**.

### 2.13 The `P4.9-merge` close working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

* **the rung**: `p4.9/typescript7-strict` -> `master` as merge commit **`81c5abb`** (parents `3b9cc0d` + `f0e80c8`) plus
  post-merge pair commit **`924b77e`**. `logs/g2h_v1_premerge.txt` (pre-merge state, master tip, merge-base),
  `logs/g2h_v1_merge_tree.txt` (dry run, tree `92ad7355...`, exit 0, no conflict line), `logs/g2h_v1_checkout.txt`,
  `logs/g2h_v1_merge.txt`, `logs/g2h_v1_parents.txt` and the G25 proof `logs/g2h_v1_proof.txt` (diff 0 bytes, both trees
  `92ad7355...`, `git status` 0 lines, `master..p4.9/typescript7-strict` = 0, the EOL shape, the scope proof 0 bytes, the
  counts, `git describe`). Gates TWICE: `logs/g2h_v1_{tc,lint,fmt,build,test,exits}.txt` on the MERGED tree and
  `logs/g2h_v3_{tc,lint,fmt,build,test,exits}.txt` on the COMMITTED tree after `924b77e` -- both **0 / 0 errors 0 warnings
  (lint 39 B) / 0 / 0 / 0 = 29 files / 544 tests**. Git reading after the pair: `logs/g2h_v3_gitstate.txt` (325 tracked
  files, 318 / 4 / 2 / 1 EOL shape, 152 and 33 rev-list counts, 11 tags, the tag peeled to `bb0e4c3cbc`, remote empty).
* **the pair family**: `logs/g2h_v2_pair_save.txt` (the token mint with `wc -c` only, `shapes.sh --save` exit 0,
  `smoke.sh --save` exit 0 and its rename), `logs/g2h_v2_pair_diff_shapes_raw.txt` and `_smoke_raw.txt` (the RAW
  `git diff --no-index` outputs, the counts read off THESE), `logs/g2h_v2_pair_diff_counts.txt` (exit 1 / 1 hunk / 2
  changed content lines per half), `logs/g2h_v2_pair_fixtures.txt` (the two protected fixtures printed side by side with
  the previous capture's rows, plus every row of the new bearer capture), `logs/g2h_v2_stack.txt` (the stack + netstat +
  three probes: `:5173/` 200, `:5173/api/check-auth` 401, `:8085/check-auth` 401 -- **Vite pid 25184 UP, the same pid at
  `logs/g2h_u1_stack.txt` and here**), `logs/g2h_v2_staged.txt`, `logs/g2h_v2_commit.txt`. Commit messages written FIRST:
  `logs/msg_p49_merge.txt` (33 lines, ASCII 0) and `logs/msg_p49_merge_pair.txt` (33 lines, ASCII 0).
* **the dist family of this close**: `logs/dist_manifest_p4_9merge_mergedtree.txt` and
  `logs/dist_manifest_p4_9merge_paircommit.txt` (both 7-asset, 713 B), `logs/g2h_v1_disttip.txt` and
  `logs/g2h_v3_disttip.txt` (both `bc5ec599455058af...`, read FROM `frontend/notenode-app`, G42),
  `logs/g2h_v3_manifest_vs_mergedtree.txt` (**0 bytes** -- `git diff --no-index` exit 0, "no difference" IS the reading,
  which is why neither commit owes a chain line, G44), `logs/g2h_v1_g51.txt` and `logs/g2h_v3_g51.txt` (7/7 OK, exit 0).
  **NO A/B was run at this close and none was owed:** the A/B that established this tip ran in both directions at the
  `P4.9-stage8-flag` close (`logs/g2h_t8_abA_*`, `logs/g2h_t9_abB_*`), recorded in sec 2.12.
* **the grep re-take `logs/g2h_v3_greps.txt`** (not owed -- no source file moved -- and it found a defect in the earlier
  sweep): the `logs/g2h_t12_greps.txt` sweep lists **11** files at >= 210 lines while this one lists **12**, the extra being
  `src/components/MobileLayout.vue` at 210; its `total 8126` against this close's `8128` is the 2 lines cluster 17 added to
  `session.ts` AFTER that sweep ran. The over-250 count is UNCHANGED at exactly 2 either way. G32 re-checked unchanged;
  `pi pi-` 0, `primevue` 0, `: any` 6 / wider 11, axios in `src/api/client.ts` only, README `G[0-9]` count 0.
* **the `P4.9-stage8-flag` docs-close family `logs/g2h_u1_*`** (15 files, the close that preceded the merge): gates +
  `_gitstate.txt` + `_size.txt` (committed-blob sizes of the four docs files, which is how the self-referential size
  sentence in `P4-PLAN.md` sec A is handled) + `_disttip.txt` / `_g51.txt` / `_manifest_vs_paircommit.txt` (0 bytes: the
  docs close reaches no bundled byte) + `_stack.txt` / `_stack_probes.txt` (**this is where Vite was found UP**, after
  `logs/g2h_t12_stack.txt` had recorded it down) + `_staged.txt` / `_commit.txt`.
* **THE BROWSER CHECK Stage 8 owes -- ASKED as numbered items, and ONLY the user answers them** (ask, never answer, G46's
  batch limit stated before the ask: a batch sentence cannot stand for a specific interaction). Vite is UP on :5173 (pid
  25184) and the backend is 14844 :8085, NEVER restarted for this. The items, from the two behaviour changes Stage 8
  shipped plus the paths its clusters touched: **(1)** create a CHILD note in the tree (the "new node" path,
  `treeStore.insertNode` now THROWS instead of returning `undefined` on the arm that no test reaches) -- does the new child
  appear in the tree, and is it the one selected? **(2)** do the same two levels down -- does the tree refresh in place,
  with no error dialog and nothing duplicated? **(3)** open the History panel with NOTHING selected
  (`useHistoryPanel.loadHistory` now RETURNS instead of throwing a TypeError on `.id`) -- an idle/empty panel, and no
  console error? **(4)** with a note selected, open History and pick an older version -- does the preview change? **(5)**
  go to a guarded route while signed out (`router/index.ts`'s `requiresAuth` is now a DECLARED boolean via the
  `RouteMeta` augmentation) -- does it land on the login page and, after signing in, back where it started? **(6)** open
  Help with a REPEATED query key (`?redirect=a&redirect=b`) -- does the page render, since vue-router hands that as an
  ARRAY? **(7)** throughout, is the browser console clean? A per-number answer counts per item; one sentence counts as one
  batch and is recorded as one batch.
* **docs touched by this close**: `docs/P4-LOG.md` (sec 1's new `P4.9-merge` row + sec 5's two new chain lines and its new
  `P4.9-merge` paragraph + the escaped inline pipes that made sec 1's `P4.9-stage8-flag` row render as extra cells),
  `docs/P4-PLAN.md` (the new live resume block + the two blocks it supersedes NAMED, `REMAINING` item (2) rewritten as
  DONE, item (3) rewritten as owed with its NAME still open, the "STILL ASKED" paragraph corrected to Vite-UP),
  `docs/HANDOFF.md` (the sec 0.1 stack reading, the sec 0.2 merge UPDATE, the sec 0.3 remaining list) and this entry.
  Root `README.md` is NOT touched (`grep -c 'G[0-9]' README.md` answers 0, re-taken in `logs/g2h_v3_greps.txt`).
  **No new gotcha is issued: G1-G56 stands**; the G57+ question stays ASKED. Two defects are kept on the record rather
  than retyped (G40): the incomplete `logs/g2h_t12_greps.txt` sweep named above, and the `P4-PLAN` instruction to read
  this close's pair against `379b26a` when the correct baseline is the newer `9cfd0a0` pair.
* **what this close did NOT do**: no source file touched, no candidate opened or closed (D18), no lint override (D27), no
  install and no `npm audit` re-take, no process killed or restarted (backend 14844 :8085 untouched, :8080's foreign
  22804 left alone, Vite left running because the user started it), no tag created or moved (11 tags, `v0.3.0-frontend-split`
  still on `bb0e4c3` alone), no chain line claimed for `81c5abb` or `924b77e` (measured, sec 5), nothing amended, and NO
  browser answer given -- the items above are asked. Still owed after this close: the browser pass, the tag with its name
  agreed (ON `81c5abb`), and its own docs close; then **P5**, unstarted, owning **D-28** and **D-29**.

### 2.14 The `P4.9-auditfix` close working records (git-ignored `logs/`, 2026-10-22) - POINTED AT, NEVER PARAPHRASED

* **the rung**: `ead78b0` (`npm audit fix`: `follow-redirects 1.16.0 -> 1.16.1`, `package-lock.json` only, 3 / -3) +
  `dff33b7` (its capture pair, 2 files +49) + the annotated tag **`v0.3.1-typescript7-strict` ON the merge commit
  `81c5abb`** + this docs close. Post-tag work counts as `git log --oneline v0.3.1-typescript7-strict..master`.
* **`logs/g2h_w1_*` - the audits (both scopes, before and after) + the gates BEFORE `ead78b0` + the dist reading on that
  tree**: `g2h_w1_audit_prod_before.txt` (1 high), `g2h_w1_audit_all_before.txt` (7 high),
  `g2h_w1_auditfix_dryrun.txt` (`npm audit fix --dry-run`-style reading: `change follow-redirects 1.16.0 => 1.16.1`),
  `g2h_w1_auditfix.txt` (the fix itself + the standing `npm warn install-scripts` line for `@parcel/watcher@2.6.0`),
  `g2h_w1_audit_prod_after.txt` (**found 0 vulnerabilities**), `g2h_w1_audit_all_after.txt` (**6 high**, all dev-side, the
  `--force` offer named as npm's own breaking-change label), `g2h_w1_staged.txt`, `g2h_w1_commit.txt`, and the gate family
  `g2h_w1_{tc,lint,fmt,build,test,exits}.txt` (0 / 0 errors 0 warnings at 39 B / 0 / 0 / 0 = 29 files / 544 tests) with
  `g2h_w1_disttip.txt` and `g2h_w1_manifest_vs_docs.txt` (a 0-byte diff output, which IS the reading).
  **ONE NAMING COLLISION LEFT ON THE RECORD (G40, not smoothed):** this family's prefix was already used at the `P4.d18`
  close for `logs/g2h_w1_open.txt` (that close's Stage 6-open stack reading, Vite 29260). It is a DIFFERENT rung's file
  sharing the `g2h_w1_` prefix - read its content, not its prefix, to tell which close wrote it.
* **`logs/g2h_w2_*` - the pair AT the rung (taken on the `ead78b0` tree)**: `g2h_w2_pair_save.txt` (the token mint with
  `wc -c` only, `SHAPE_LABEL=p4.auditfix-bearer`, `shapes.sh --save` exit 0, `smoke.sh --save` exit 0 and its rename),
  `g2h_w2_pair_diff_shapes_raw.txt` / `g2h_w2_pair_diff_smoke_raw.txt` (the RAW `git diff --no-index` outputs, the counts
  read off THESE), `g2h_w2_pair_diff_counts.txt` (exit 1 / 1 hunk / 2 changed content lines per half),
  `g2h_w2_pair_fixtures.txt` (both protected fixtures side by side with `924b77e`'s rows), the second gate family
  `g2h_w2_{tc,lint,fmt,build,test,exits}.txt` (same 0 / 0 (39 B) / 0 / 0 / 0 = 29 / 544), `g2h_w2_disttip.txt`
  (`bc5ec599...`), `g2h_w2_manifest_vs_docs.txt` (0 bytes) and `g2h_w2_g51.txt` (`sha256sum -c` 7/7 OK, run FROM
  `frontend/notenode-app`, G51).
* **`logs/g2h_w3_*` - the PAIR COMMIT and everything measured on the committed tree after it**: `g2h_w3_status_before.txt`,
  `g2h_w3_staged.txt` (ONLY the two `docs/baseline/` paths; `docs/P4-PLAN.md` deliberately left unstaged),
  `g2h_w3_commit.txt`, the third gate family `g2h_w3_{tc,lint,fmt,build,test,exits}.txt` (0 / 0 (39 B) / 0 / 0 / 0 =
  29 files / 544 tests), `g2h_w3_disttip.txt` / `g2h_w3_manifest_vs_docs.txt` (`vs_committed exit=0`,
  `vs_9merge_paircommit exit=0`) / `g2h_w3_g51.txt` (7/7 OK), the **pair RE-TAKEN** `g2h_w3_pair_{shapes,smoke}_raw.txt` +
  `g2h_w3_pair_diff_counts.txt` + `g2h_w3_pair_exits.txt` + `g2h_w3_pair_fixtures.txt` (G40: a re-take, not a copy),
  `g2h_w3_stack.txt` (postgres 7460 - minio 3916 - keycloak 17300 - **backend 14844 :8085, never restarted** - Vite
  **24896**, churned 25184 -> 24896 - :8080 foreign 22804, G3) and `g2h_w3_gitstate.txt` (327 tracked files, the 320 / 4 /
  2 / 1 EOL shape, 155 and 36 rev-list counts, **11 tags at that reading**, `v0.3.0-frontend-split` peeled to
  `bb0e4c3cbc`, remote empty, `git diff --stat v0.3.0-frontend-split HEAD -- backend setup scripts` = 0 bytes, the two
  captures `i/lf w/lf attr text eol=lf`).
* **the tag family `logs/g2h_w4_tag*.txt` + the pre-close readings**: `g2h_w4_tag_measurements.txt` (what the commit the
  tag sits ON carries, read off `81c5abb` itself: full hash, parents `3b9cc0d0...` + `f0e80c8d...`, tree `92ad73551569...`, 323
  files in that tree, `BrowseView.vue` 173 lines, the THREE flags at app 23/24/26 and node 21/22/24, the two npm aliases at
  `package.json:30` / `:40`, `follow-redirects` still **1.16.0** in that tree's lockfile, `v0.3.0-frontend-split..81c5abb`
  = 32, that tree's gates from `g2h_v1_exits.txt` and its tip from `g2h_v1_disttip.txt`), `g2h_w4_tag_pre.txt` (THE SAME
  READINGS TAKEN AGAIN before the tag, G40 - plus the follow-redirects lines 3160-3162 spelled out),
  `logs/msg_v031_tag.txt` + `g2h_w4_tag_msg.txt` (the message FILE checked BEFORE the tag: 78 lines, non-ascii 0, subject
  71 B), and `g2h_w4_tag.txt` (THE CREATION PROOF: `git cat-file -t` = **tag**, `git cat-file -t ...^{commit}` = **commit**,
  `git rev-parse v0.3.1-typescript7-strict^{commit}` = `81c5abbe9277f91d3054b08f4aa3dd6e62b6c534`, `git tag -l`
  **11 -> 12**, tag object `ca5f3ccec8d5a7132bda5ce86e52cfc8ad789330`, `git describe --tags HEAD` =
  `v0.3.1-typescript7-strict-4-gdff33b7`, `git log --oneline v0.3.1-typescript7-strict..master` = **4** at creation, the
  tag's own message body re-read at **0** non-ascii). **THREE FAILED OR WRONG READINGS ARE KEPT IN THAT FILE with the
  re-takes appended under them (G53):** `git for-each-ref --format=%(ref:short)...` (bad field name in this git - the field
  is `%(refname:short)`), `git cat-file -tag` (not a switch - it is `git cat-file tag <name>`), and a `tail -n +7` that
  silently ate the tag message's SUBJECT line and produced a 77 that the file first mis-explained - the tag object is 4
  headers + 1 blank + the message **starting at line 6**, so the correct slice is `tail -n +6`, which is **byte-identical**
  to `logs/msg_v031_tag.txt` (`git diff --no-index` exit 0, 0-byte diff, same sha256 `8e406d98c3158744...`). An earlier
  process-substitution form of that diff FAILED outright (`Could not access /proc/.../fd/63`) and its exit 1 is that failure,
  not a content difference - named in the same file.
* **`logs/g2h_w4_lockfile.txt`** - the measurement behind gotcha **G61** and behind the correction of this phase's own
  Stage 8 claim: `@parcel/watcher@2.6.0` sits at `package-lock.json:402` AT `3b9cc0d` with `"hasInstallScript": true` at
  line 406 (so "the install added it" is FALSE), while `typescript-eslint` / `@typescript-eslint/parser` /
  `@typescript-eslint/typescript-estree` are **8.71.2** top-level at `3b9cc0d` and **8.72.0** nested under
  `node_modules/@vue/eslint-config-typescript/...` at HEAD (`npm ls` re-run into the same file after a
  process-substitution form of the grep failed, named).
* **`logs/g2h_w4_stack.txt`** - `scripts/stack.sh status` + `netstat -ano` + five probes + the two `Accept:` variants, read
  at this docs close: backend **14844 :8085 UNCHANGED, never restarted**, Vite **24896**, :8080 foreign 22804, pid 8308
  still LISTENing on `[::1]:5174`, `:5173/` 200 without / 404 with `Accept: application/json`, `:5173/api/check-auth` 401,
  direct `:8085/check-auth` 401, both protected fixtures **401 anonymous** (G7 / G18 / G44). **This file also names the
  rung's process gap: there is NO stack reading taken straight before `npm audit fix`**, so G30's stop-Vite-first
  prerequisite was observed after the fact only - whether that becomes a gotcha is an ASK.
* **`logs/g2h_w4_{tc,lint,fmt,build,test,exits,disttip,g51,manifest_vs_docs,gitstate,staged,commit,size}.txt`** - the five
  gates re-taken with NO pipes from `frontend/notenode-app` AFTER this docs close (G39 / G40), plus the dist reading, the
  `sha256sum -c` re-check, the manifest comparison, the git reading (ls-files, the EOL shape, the rev-list counts, **12
  tags**, `git describe`, remote) and the committed-blob sizes of the five docs files this close stages - the last being how
  the self-referential size sentence of `P4-PLAN.md` sec A is handled (`git show HEAD:docs/<file> | wc -c` rather than a
  mid-writing guess).
* **commit messages written FIRST in `logs/`, all ASCII 0, all `head -1`'d (G43)**: `logs/msg_p49_audit.txt` (`ead78b0`),
  `logs/msg_p4_auditfix_pair.txt` (`dff33b7`, 51 lines), `logs/msg_v031_tag.txt` (the tag, 78 lines
) and
  `logs/msg_p49_auditfix_docs.txt` (this docs close).
* **docs touched by this close**: `docs/P4-LOG.md` (sec 1's new `P4.9-auditfix` row; sec 5's two new chain lines - one of
  them marking **NO NEW LINK** for `ead78b0` + `dff33b7` - and its new `P4.9-auditfix` paragraph explaining WHY no chain
  link is owed, measured three ways), `docs/P4-PLAN.md` (this close's live resume block replacing the `P4.9-auditfix`-rung
  block, which is superseded and NAMED, with every number re-taken), `docs/HANDOFF.md` (sec 0.1's new stack + install
  paragraph and its two new table rows, sec 0.2's auditfix UPDATE, sec 0.3's four-item remaining list, **sec 1.4 carrying
  the new gotchas G57-G61** with the heading moved from G1-G56 to G1-G61 and every earlier "G1-G56 stands" sentence named
  as a dated record instead of retyped), `docs/MASTER_PLAN.md` (sec 8.4's new paragraph) and this entry. Root `README.md`
  is NOT touched (`grep -c 'G[0-9]' README.md` answers 0).
* **what this close did NOT do**: no source file touched, no test touched, no candidate opened or closed (D18), no lint
  override (D27), no `npm audit fix --force` (ASKED, not taken), no install beyond the one authorised package, no
  `@parcel/watcher` approval, no pair of its own (a docs close takes none, G44), no chain line claimed for `ead78b0`,
  `dff33b7` or this commit (measured, sec 5 of `P4-LOG.md`), no tag moved (`v0.3.0-frontend-split` still on `bb0e4c3`
  alone), nothing amended (G40 / G43), no process killed, restarted or started (backend 14844 :8085 untouched, :8080's
  22804 left alone, Vite left as the user left it), and **NO browser answer given** - the seven items of sec 2.13 are
  re-asked plainly and only the user answers them (G46). Still open after this close: the browser pass, the six dev-side
  highs, `@parcel/watcher`'s install script, **R1** / D3 / D6 / D11 / `SECRETS.md` sec 2 / **R5** / **R6**, and **P5**,
  unstarted, owning **D-28** and **D-29**.

### 2.15 The `P4.9-browser` rung -- the BROWSER PASS ANSWERED and its capture pair (git-ignored `logs/`, 2026-10-23) - POINTED AT, NEVER PARAPHRASED

* **THE ANSWER, VERBATIM, from the user alone** (ask, never answer, G46): asked as the seven numbered items of sec 2.13 and
  written out FIRST into `logs/g2h_w5_browser_ask.txt` -- the ask lives in a FILE, which is the lesson Stage 6 learned when
  an ask lived only in the chat -- and answered in **ONE sentence: "All checks are OK."** Recorded verbatim in
  `logs/g2h_w5_browser_answer.txt`. **It counts as ONE BATCH covering all seven items**, the same rung as Stage 6's
  "Everything is ok, move on" and the `2b` / `2c` / `2g` / `2d+2e+2f` / `2h` / chrome / glob / d18 single passes -- named as
  that rung, NOT dressed up as seven per-item yeses, and `logs/g2h_w5_browser_answer.txt` states what a batch sentence
  cannot evidence.
* **the pair** (`logs/g2h_w5_pair_save.txt`: the stack read straight before it, the token minted per `P4-PLAN` sec F.3 with
  `wc -c /tmp/access_token` = **1 344 B** and never printed, `SHAPE_LABEL=p4.browser-bearer`, `shapes.sh --save` exit **0**,
  `smoke.sh --save` exit **0**, then its rename to `smoke-20261023-p4.browser-anonymous.txt`): the RAW `git diff --no-index`
  halves in `logs/g2h_w5_pair_diff_shapes_raw.txt` / `_smoke_raw.txt`, counts read off THOSE in
  `logs/g2h_w5_pair_diff_counts.txt` (bearer exit 1 / **TWO hunks** / 4 minus + 4 plus = the header line + **THREE probe
  rows**; anonymous exit 1 / **ONE hunk** / 1 + 1 = the header line only), fixtures side by side in
  `logs/g2h_w5_pair_fixtures.txt`. **THIS PAIR IS NOT HEADER-LINE-ONLY: IT MOVED PROBES AND THAT IS DATA (G27)** --
  `/notenodes/active` 806 B / `d64c77536397254d` -> **970 B / `9f4bc70fca0b73d0`**, `/notes/sorted` 1807 B /
  `61dbe4264159b6a0` -> **2132 B / `64e96bde27ac1c41`**, `/attachments/list` 677 B / `3b0e38f9b6a3f912` -> **916 B /
  `72378ef136a926df`** -- attributed to the WALK, with G56's limit named: a pair proves what the data IS, never which step
  wrote it and never that no save was issued. Both protected fixtures byte-identical for the **sixth** close running (G7).
  Commit **`c5e1a61`**, message FIRST in `logs/msg_p4_browser_pair.txt` (56 lines, ASCII 0, `head -1`'d), staging ONLY the
  two `docs/baseline/` paths (`logs/g2h_w5_staged.txt`, `logs/g2h_w5_commit.txt`).
* **the non-ascii named rather than left to be rediscovered:** the changed header line of the anonymous half is
  `scripts/smoke.sh`'s own output and carries two em-dash characters; measured -- `LC_ALL=C grep -c '[^ -~]'` answers **0**
  for both `shapes` captures (new and previous) and **1** for both `smoke` captures.
* **the audit re-check the user asked for:** `logs/g2h_w5_audit_prod.txt` (`npm audit --omit=dev`) = **exit 0 / 0
  vulnerabilities**, `logs/g2h_w5_audit_all.txt` (full scope) = **exit 1 / 6 high**, summary in `logs/g2h_w5_audit_exits.txt`
  -- UNCHANGED from `ead78b0` / `dff33b7` / `acfd7d4`, `npm audit fix --force` NOT run and still an ask, `allowScripts` still
  `postinstall-postinstall@2.1.0` only, and `package.json` / `package-lock.json` answering **0 modified lines** with
  `ead78b0` still the newest commit touching the lockfile.
* **the stack, read twice at this rung** (`logs/g2h_w5_stack.txt`, `logs/g2h_w5_stack_probes.txt`, and again straight before
  the pair inside `logs/g2h_w5_pair_save.txt`): postgres **7460** - minio **3916** - keycloak **17300** - **backend 14844
  :8085, NEVER restarted** - **Vite churned ACROSS this rung and it is NAMED, not explained away (G40)**: **24896** at the
  auditfix close, **NOTHING LISTENing on :5173** at 00:04 after the user stopped it (three probes answering **000** with curl
  exit 7), and a **NEW pid 24788** on :5173 at 00:17 when the pair ran (`:5173/` answering **404 WITH**
  `Accept: application/json`, the P4.glob finding holding on yet another process) -- nothing was started, stopped, killed or
  restarted by this writing; pid **8308** still holds `[::1]:5174`, recorded not cleaned; :8080 stays with foreign **22804**
  (G3).
* **the gates and the dist family of this rung:** `logs/g2h_w5_{tc,lint,fmt,build,test,exits}.txt` on the COMMITTED tree
  after `c5e1a61`, no pipes, from `frontend/notenode-app` = **0 / 0 errors 0 warnings (39 B) / 0 / 0 / 0 = 29 files / 544
  tests**; `logs/g2h_w5_disttip.txt` (`bc5ec599455058af...`, UNCHANGED, G42), `logs/dist_manifest_p4_browser_paircommit.txt`
  (7 assets, 713 B) with `logs/g2h_w5_manifest_vs_paircommit.txt` (exit 0 against BOTH auditfix-rung manifests) and
  `logs/g2h_w5_g51.txt` (7/7 OK, exit 0, G51) -- so `c5e1a61` claims **no chain link and owes none** (G44), recorded in
  `P4-LOG.md` sec 5.
* **what this rung did NOT do:** no source or test file touched, no candidate opened or closed (D18), no lint override (D27),
  no `npm audit fix --force`, no install, no `@parcel/watcher` approval, no tag created or moved, nothing amended (G40 /
  G43), no process started or stopped, and no browser answer supplied by this writing (G46). **STILL OPEN AFTER THIS RUNG:**
  the six dev-side audit highs, `@parcel/watcher`'s install script, the auditfix rung's process gap (no stack read straight
  before the install -- G53, whether it becomes a gotcha is the user's call), **R1** (`NVD_API_KEY`) / backend **D3 / D6 /
  D11** / `SECRETS.md` sec 2 rotation / **R5** remote / **R6** dumps, and **P5**, unstarted, owning **D-28** and **D-29**.
  **No P4 evidence ask is open any more.**

### 2.16 The `P4-LOG.md` condense (2026-10-23, docs-only) — the DONE record condensed, POINTED AT, NEVER PARAPHRASED

* **What was condensed:** `docs/P4-LOG.md` **802 lines / 360 410 B → 308 lines / ~40 KB** (a few table rows were
  12 000-15 000 characters on ONE line). No code, no test, no capture, no `package.json` / `package-lock.json`, no
  install, no process touched, **no chain link claimed and none owed** (G44: a docs commit reaches no request path and
  no bundled file). Gates not re-taken for this docs step (G39 applies to code steps; the tip inherited from §5 stands
  and is re-read at the next code close, G40).
* **The pre-condense text, in full:** `git show ad506f9:docs/P4-LOG.md` and the git-ignored
  `logs/P4-LOG.precondense-20261023a.md` (byte copy, 360 410 B). Nothing was rewritten — it was moved. The ranges that
  left the live file are named inside it: `§2` = lines 141-153, `§3` = 155-169, `§5`'s per-rung narration = 342-756,
  `§6`'s needle narration = 259-300, `§7` = 789-802, the old `§0` phase paragraphs = 18-79, `§1`'s full rows = 90-137.
* **Why the section NUMBERS 0-7 were kept:** `P4-PLAN.md`, `HANDOFF.md` and this file point at `P4-LOG` §1 / §4 / §5 by
  number. A section that became a stub says so in place rather than being deleted, so every pointer still resolves.
* **What stayed live in `P4-LOG.md`:** §0 (the merges, the two tags, the audit-fix state, the browser-pass answer, the
  chain tip, the named open asks), §1 (one compact row per step: commits + pair, `npm test` at that step, what
  shipped), §4 (closed defects one row each; the rulings that bind future work — D-17 option (c), D-16 deferred; and the
  P5 hand-off D-28 / D-29), §5 (the chain, the tip `bc5ec599…`, and the G41 / G42 / G44 / G51 / G53 / A-B / DATA rules),
  §6 (what the §F.6 probe proved, G45 / G46, and the `P4.search-1` needles that were re-pointed not deleted).
* **EVERY NUMBER IN THE TWO BULLETS ABOVE IS RE-MEASURED HERE, stated rather than retyped into them (G40):** the two
  bullets carry arrow characters, and editing them would put non-ascii on a MODIFIED line for no gain -- the same rule
  `HANDOFF.md` sec 0.1's Tags row follows. Measured off `logs/P4-LOG.precondense-20261023a.md` (360 410 B, proved equal
  to `git show ad506f9:docs/P4-LOG.md` byte for byte) with `sed -n` ranges and `wc -c`: **the condensed file is 323
  lines / 42 316 B, not 308 lines** (re-read off the committed blob in `logs/p5_c0_sizes.txt`, because a sentence naming
  the size of the file it lives in moves the number it quotes); old sec 1 rows 90-137 = **243 698 B** in 48 rows, longest single line **14 825**
  characters (line 126); old sec 2 141-153 = **2 586 B**; old sec 3 155-169 = **5 621 B**; old sec 5 342-756 =
  **52 480 B** (which supersedes `P4-LOG.md` sec 5's "~57 KB" rounding); old sec 6 259-300 = **8 479 B** and old sec 7
  789-802 = **5 023 B**, together **13 502 B** (which supersedes `P4-LOG.md` sec 8's "7 KB" for those two rows);
  old sec 0 18-79 = **13 997 B**. Nothing else in the two bullets went false, and nothing was rewritten.
* **What was dropped as not useful forward:** the stale `P4-PLAN` §A measurement rows (`Browse.vue` line counts, the
  `any` breakdowns, the axios `:NNN` call-site inventory, the D20 budget breakdown) — every number there describes a tree
  that no longer exists, and **G40**'s answer to a stale number is to re-measure it. Those files are the ones a re-read
  should NOT spend context on: the live measurement lives in `P4-PLAN` §A / §E.2 and in `baseline/`.

### 2.17 P5's documents were stripped of finished work (2026-10-25, documents only)

* Your words: "remove anything that is done, I don't want any bloat", then the correction "I said plain english and
  self content".
* `docs/P5-LOG.md` deleted: 109 lines / 14 755 B, last version `git show 0e8c0d8:docs/P5-LOG.md`. It held nothing but
  finished work - a row per closed piece, the error-work commit table, snapshot readings, lists of process ids and
  build hashes.
* `docs/P5-PLAN.md` is now the only P5 document: plain English, readable on its own, holding only unfinished work -
  what to finish first, the open questions, the rules, the commands to copy, the problems written down and not fixed,
  the pieces that have not started. The two P5 files went 35 122 B down to 20 215 B in one file.
* Out, not moved: every description of a closed piece, and every process id, build hash, asset count, commit count,
  test count and line count copied from an older day - all of those measured a tree that had already moved.
* Kept, because it still binds or still waits: the decisions that outlive the piece that made them, the questions the
  closed pieces left behind, and what this machine has already been measured doing (the `jq` crash and the recipes that
  work instead, the one-line classpath, `/api` being the dev server's prefix, mocked backend tests needing
  `setControllerAdvice` and having no upload resolver).
* Two errors fixed while moving text: a `javap` command named the package `com.notenode.notenode.web`, which does not
  exist (the file is `com.notenode.backend.web.ApiProblemAdvice`), and an old byte value for a test fixture was quoted
  where the saved snapshot says 611 bytes / `24c27c4a4a2e5aec`.
* One fault named, not fixed: the label `G44` is used for two different rules, one in `HANDOFF.md` and one in
  `P4-LOG.md`. Renaming a label is your call, so none was renamed.
* Nothing else was touched: no code, no test, no SQL, no snapshot, no build run, no gate run, no restart, no clean, no
  install, no tag created or moved, nothing pushed, nothing merged, no commit rewritten, no process started or stopped,
  nothing in `setup/dumps/` moved, no secret printed.

### 2.18 P4's record file was cut down to what still matters (2026-10-25, documents only)

* Same ruling as 2.17, applied to the smallest of the remaining big files first, on your instruction "do it first on the
  smallest file".
* `docs/P4-LOG.md` went from 323 lines / 42 316 B to 93 lines / 6 220 B. Full previous text: `git show 619b615:docs/P4-LOG.md`.
* Out: the 48-row step table, the closed-defect table, the build hash chain listing, the render-check results, the
  old measurement tables, and the file's own condensation ledger. All of it describes work that is finished, merged and
  tagged.
* Kept: what the phase did in plain words, the two merges and their tags, the decisions from P4 that still bind today
  (the narrowed component `model` property, the deferred About-dialog user name, cleanup needing its own commit,
  problem labels being bookkeeping), the build-hash rules, and what the no-browser render check can and cannot prove.
* Section numbers 0 to 8 were kept, with a short line where a long section used to be, because `HANDOFF.md`,
  `P4-PLAN.md` and this file point at `P4-LOG` sections 1, 4 and 5 by number. A pointer must still land somewhere.
* One stale number removed rather than carried: the file used to name the build hash `bc5ec599455058af...` as "the tip
  the next close inherits". The current tip measured during P5 is a different value, and the rule that matters is to
  read it again, not to inherit it.
* Two rows of the table in `docs/README.md` (the two P5 rows, and the P4-LOG row) were rewritten in plain words. Those
  lines used to carry section symbols, so this file's non-ASCII line count went from 16 to 15. The other 15 lines are
  untouched on purpose, following the rule that a line carrying a non-ASCII character is named rather than retyped.
* Nothing else touched: no code, no test, no snapshot, no build run, no restart, no install, no tag created or moved,
  nothing pushed, no commit rewritten, no process started or stopped, nothing in `setup/dumps/` moved, no secret printed.

### 2.19 Citation re-pin ahead of the `docs/P4-PLAN.md` condense (19 Nov 2026, documents only) - THE ONE LINE CITATION IN THIS FILE IS RE-POINTED BEFORE THAT FILE IS CUT. Sections 2.1-2.18 above stand exactly as committed: 0 committed line of this file was edited, moved or removed, and the row carrying the citation is named here instead of being typed over.

**WHAT THIS FILE CITES, re-taken at this stop, 0 inherited (G40).** `git grep -nE 'P4-PLAN\.md:[0-9]+' -- .` answers **2 occurrences in 2 paths**: line 133 of this file and `docs/SECRETS.md:107`. A first pass written `P4[.]PLAN[.]md:[0-9]+` answered **0** and was re-run with the file name spelled plainly, because the name carries a hyphen -- `docs/PUBLISH-PLAN.md` section 21 lesson (d): a citation pass that answers 0 is a pattern bug until proven otherwise. The rest of the inventory, re-taken the same way: **264 lines in 82 tracked paths** name `P4-PLAN` by file name, **166 of those lines in 75 paths** name it by a section shape (`sec E.2`, `sec F.2`, `sec F.3`, `sec A`, `sec B`, `sec R` and the rest), and **0 bare `:NNNN` continuation** names this file -- the pass over `:(22|875)` produced one hit, `docs/ARCHITECTURE.md:60`, and that `:22` names `frontend/notenode-app/package.json`, not this file. A condensation that moves 0 heading moves 0 section-shape citation, and this stop moves 0 heading.

**THE POINTER THIS FILE CARRIES IS DATED, MEASURED, AND IT IS NAMED HERE AND NOT RETYPED THERE.** Row 133 records the writing surface of the G55 / G56 ruling of 2026-10-22, in its own words: "two rows after `**G54**`, and `G1-G54` -> `G1-G56` at `HANDOFF.md:3`, `HANDOFF.md:278`, `P4-PLAN.md:22`, `docs/README.md:5`". Measured against the version that close committed: at `git show efbe27d:docs/P4-PLAN.md` line 22 stands the gotcha-authority line of the head blockquote -- the line that reads "HANDOFF.md sec 0.1 (repo state) + sec 1 (all gotchas G1-G56)", the one non-ASCII character in it being the section symbol that row 133 itself quotes, named here and not retyped. Six later closes inserted size records above it, so **today line 22 of `docs/P4-PLAN.md` is a different statement** -- the STAGE 6 CLOSE size record of 22 Oct 2026 -- and it is not the sentence row 133 means. That is not a broken pointer and it is not repaired by retyping row 133: G40 says a stale number is named, not amended, and this block is that naming.

**THE RE-PIN: a section shape, plus the line it becomes.** The sentence row 133 names lives in the blockquote at the head of `docs/P4-PLAN.md` that opens "Authoritative sources stay:", below the file title and above the file's first `---` divider; inside it the gotcha-authority line stands at **line 74 today**, and it stands at **line 74 in the condensed file too**, unmoved -- because this stop's cut lands at 427, 821-824 and 1041-1043, all of them below it. Read `P4-PLAN.md:22` in row 133 as: that head blockquote, and the gotcha-authority line inside it, at line 74 before the cut and line 74 after it. `docs/P4-PLAN.md` line 22 itself is untouched by this stop, stays at 22, and keeps its own words.

**THE OTHER CITATION, named here for the cross-check.** `docs/SECRETS.md:107` cites `docs/P4-PLAN.md:875`, the first line of the `sec F.3` "Fresh Bearer token" command block -- the `client-secret` recipe line that audit A counts as one of six plan files quoting the recipe. It moves to **869**. `docs/SECRETS.md` carries its own re-pin block, new text at its own end, in this same commit. Both files quote the RECIPE: 0 credential value was read, printed or moved by this writing, and the rotation of the Keycloak client secret stays the owner's hand alone.

**STATE AT THIS STOP (re-taken, 0 inherited, G40).** 19 Nov 2026 -- HEAD `f17c1fc` before this block lands; `git log --oneline -4` answers `f17c1fc`, `820746d`, `acdfc98`, `61b75f4`; `git rev-list --count HEAD` 1,279; 24 tags / 0 at HEAD / 0 remotes / 13 branches / 678 tracked files; `docs/` 189 tracked and 7,007,442 B, re-taken by summing every tracked file under `docs/` (a docs total is re-taken, never copied); 48 top-level `docs/*.md`; `docs/baseline/` 140 files; 136 gate records on disk, newest `logs/gate/20261116-214925`; `git status --porcelain` empty; 0 gate owed by a docs path and 0 taken (`grep -c 'docs' scripts/gate.sh` answers 0). `docs/P4-PLAN.md` 1,083 lines / 151,419 B before the cut; this file 690 lines before this block; `docs/SECRETS.md` 161 lines before its block.

**ACTS OF THIS RECORD.** 2 docs paths staged, `docs/PHASE_RECORDS.md` and `docs/SECRETS.md`, each by its own path, never `-A`. New text at each file end only: 0 committed line of any file edited, moved or removed. 0 gate owed and 0 taken, re-measured not inherited. 0 code, 0 test, 0 build, 0 SQL, 0 database read or write, 0 credential value read or printed, 0 login typed, 0 browser act, 0 container or process touched, 0 script run against the stack, 0 run, 0 clean, 0 purge, 0 rename, 0 tag / branch / merge / push, 0 history rewrite, 0 rotation. `docs/RULING-LEDGER-2026-11-06.md` and `docs/P7-PLAN.md` untouched, standing out of reach until the object-store key is rotated. `.pi/` neither staged nor edited. ASCII only in the added lines, 0 CRLF and 0 lone CR. **ASK 223 is the next free number and 0 ask is put by this record.**


### 2.20 The one markdown link in this file that leads to a file no longer in the tree, and the sentence under it (finding F12) -- NAMED 20 Nov 2026 21:1x ON THE OWNER'S WORD VERBATIM **"Do A fully"**. New text at the file end; 0 line above it was edited, moved or removed.

* **THE LINK, BY LINE, QUOTED AS IT STANDS AT `:8`.** "> The P4 record lives in [`P4-LOG.md`](P4-LOG.md) (P4 is still running). Nothing new is decided here;" It is the **1** answer of `grep -noE '\]\((P4-PLAN|P4-LOG)\.md\)' docs/PHASE_RECORDS.md`, and it sits in the blockquote at the head of the file -- the first thing a reader of this file meets.
* **THE TARGET IS OUT OF THE TREE, SOFT DELETED AND NEVER PURGED.** `docs/P4-LOG.md` went at **`fd59e0d`** (18 Nov 2026, "THE 5 CLOSED-AND-TAGGED PHASE RECORDS REMOVED") and reads back whole at `git show fd59e0d^:docs/P4-LOG.md`. The sentence's own bracket, "(P4 is still running)", was true when this line was written -- the `P4` run log opens 17 Oct 2026 (`f5e6ec8`, `f84aaa3`, `bfd11be` and their neighbours) and this file was made from it on 18 Oct 2026 at `b2ee2da` -- and `P4` closed on 22 Oct 2026 at `v0.3.0-frontend-split` and `v0.3.1-typescript7-strict`. This file already carries that closure in three places and they are pointed at, not copied: **`2.16`** (`:612`, the `P4-LOG.md` condense of 23 Oct), **`2.18`** (`:670`, "P4's record file was cut down to what still matters", 25 Oct) and **`2.19`** (`:692`, the citation re-pin that ran *ahead of* the `docs/P4-PLAN.md` condense on 19 Nov).
* **THE SENTENCE UNDER IT, WHICH IS NOT A LINK AND IS STILL THE ONE A STRANGER COULD ACT ON.** `:9` reads "> live state is `HANDOFF.md` [sec 0], live P4 work is `P4-PLAN.md`." (the bracket stands for the section-sign character that line prints as committed; 0 character of it is retyped) `P4-PLAN.md` is not a markdown link, so it counts 0 of the **14** dead-link occurrences found across `docs/` (11 in `docs/HANDOFF.md`, 2 in `docs/MASTER_PLAN.md`, 1 here) -- and it names a file that left the tree at the same `fd59e0d`. `HANDOFF.md` sec 0 stands and is live. Read `:9` as: live state is `docs/HANDOFF.md`; the live `P4` record no longer exists as a path, and its history is in the commits, which is what `2.19` of this file already says.
* **HOW THE LINK SHOULD BE READ.** 0 link is repaired here and 0 link is deleted here -- committed dated text is never rewritten by a hand, and this line is 18 Oct text. It is a pointer into history: `git show fd59e0d^:docs/P4-LOG.md`, or any commit between 18 Oct and 18 Nov 2026, opens the record it names.
* **ONE COUNT NAMED AND NOT CORRECTED, AND IT IS NOT ONE OF THE ROWS THE OWNER TOOK.** `:687` (written 25 Oct 2026 by `5096fe4`) says "this file's non-ASCII line count went from 16 to 15". `LC_ALL=C grep -c '[^ -~]' docs/PHASE_RECORDS.md` answers **59** at `5096fe4` itself and **59** today, of which 46 lines carry a section sign and 22 carry the em-dash; 15 was never this file's whole-file answer, whatever narrower measure it came from. It is recorded here as a finding, **0 line of `:686`-`:688` is edited, and 0 ruling is implied** -- the house rule beside it, "a line carrying a non-ASCII character is named rather than retyped", stands untouched.

**ACTS OF THIS ACT, AND 0 OF WHAT IT DID.** 1 tracked path (`docs/PHASE_RECORDS.md`), staged by that path alone and checked against `git diff --cached --name-only`, never `-A`; 1 commit; new text appended after line 704, so 0 committed line was edited, moved or removed -- proved after the write by comparing `head -n 704` of the file against `git show HEAD~1:docs/PHASE_RECORDS.md`, byte for byte. **0 re-pin owed and 0 written**, re-taken: `grep -rohE 'docs/PHASE_RECORDS\.md:[0-9]+' docs README.md deploy frontend` answers **10** citations naming **2** targets (`:133` nine times, `:694` once), both far above the append point, so 0 moved -- and the `:133` family is exactly the citation this file's own `2.19` re-pinned on 19 Nov ahead of the `P4-PLAN.md` condense. 0 gate owed and 0 taken (`grep -c 'docs' scripts/gate.sh` answers 0). 0 phase closed, 0 row opened or closed, nothing signed off. 0 code, 0 dependency, 0 `npm` command, 0 network read, 0 registry query, 0 pin moved, 0 test, 0 build, 0 SQL, 0 database read or write, 0 credential value read or printed, 0 login typed, 0 browser act, 0 process or container started / stopped / restarted, 0 `clean`, 0 purge, 0 rename, 0 `git rm`, 0 tag / branch / merge / push, 0 history rewrite, 0 rotation. State re-taken at this stop, 0 inherited: `master` `6bc6251`, **1,321** commits, **24** tags / **0** at HEAD / **0** remotes / **13** branches, **621** tracked files, `docs/` **132** tracked = **21** `.md`, `logs/gate` **140** records newest `20261119-191730`, `git status --porcelain -uall` empty before this write. `docs/RULING-LEDGER-2026-11-06.md` and `docs/P7-PLAN.md` untouched and unopened. `.pi/` neither staged nor edited. **ASCII only in the added text and in the commit message; 0 CR in the added text; the file above keeps its own 59 non-ASCII lines, standing unchanged.** **`ASK 223` stands as the next free number and 0 ask is put by this act -- numbering is his word alone.**
