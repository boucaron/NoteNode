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
