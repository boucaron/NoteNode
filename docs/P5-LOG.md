# P5 - Data & API correctness: what is DONE (the record, not the work sheet)

> Written 2026-10-23 at the close of rung `P5.0`'s CODE AND PAIR half. One row per rung, added the moment a rung closes.
> The live work sheet - what is still to do, the binding rules, the exact gate/pair recipes - is
> [`P5-PLAN.md`](P5-PLAN.md). The gotcha authority is [`HANDOFF.md`](HANDOFF.md) sec 1 (**G1-G61**). The phase map is
> [`MASTER_PLAN.md`](MASTER_PLAN.md) sec 9 / sec 13. P4's record: [`P4-LOG.md`](P4-LOG.md).
> **This file records DONE work. A rung that is not closed is written as not closed, with the reason.**

## 0. Live facts at this writing (every number re-taken here, none inherited - G40)

Branch `p5/data-api-correctness` (cut from `master`'s tip at the P5 open; P5-D2), HEAD `71d7d06`, `git status
--porcelain` **EMPTY**, `git ls-files` **332** (`325 i/lf w/lf` + `4 i/lf w/crlf` + `2 i/-text w/-text` + `1 i/none
w/none`), `git rev-list --count v0.2.1..HEAD` **163**, `v0.3.0-frontend-split..HEAD` **44**,
`v0.3.1-typescript7-strict..HEAD` **12**, `git tag -l` **12**, `git describe --tags HEAD` =
`v0.3.1-typescript7-strict-12-g71d7d06`, `git remote -v` **empty** (nothing has ever been pushed, R5 stays an ask).
Gates on the tree this commit family ends at, five, NO pipes, from `frontend/notenode-app`
(`logs/p5_b8_tc.txt` / `_lint.txt` / `_fmt.txt` / `_build.txt` / `_test.txt`, exits `logs/p5_b8_exits.txt`): **0 / 0
errors 0 warnings (39 B = the npm header only) / 0 / 0 / 0 = 29 test files / 547 tests**. dist tip read FROM
`frontend/notenode-app` (G42) =
`998fecc4ebfaed3b8bd1dad474d11df5533e6b0880269ccb57f28f8ad87df4bb` (7 assets; manifest
`logs/dist_manifest_p5_b5_committed.txt` re-checked **7/7 OK** with `sha256sum -c` FROM the directory holding `dist/`,
`logs/p5_b5_g51.txt`, G51). Stack read only, nothing started or stopped (`logs/p5_b6_stack.txt`): postgres **7460** -
minio **3916** - keycloak **17300** - **backend 14844 :8085, still NEVER restarted** - vite **24788** - :8080 foreign
**22804** left alone (G3).

## 1. The rows

| Rung | Commit(s) | Gates on that committed tree | Pair | What shipped / what moved |
|---|---|---|---|---|
| **`P5` open** | `e6a99c7` (docs only) | inherited from `47da459`, re-taken then (`logs/p5_c0_*`): 0/0/0/0/0 = 29 files / **544** tests | none owed (G44) | `docs/P5-PLAN.md` written BEFORE any P5 code; the four calls P5-D1..P5-D4 named as reversible; the asks written to `logs/p5_ask_20261023.txt` |
| **`P5.0a` - D-28 code half** | `70cdc59` | `logs/p5_a1_*`: 0 / 0 errors 0 warnings / 0 / 0 / 0 = 29 files / **547** tests (+3 `it`s, none dropped) | the rung owes ONE pair, taken at `71d7d06` | `src/utils/dateUtils.ts` 29 lines: the UTC round trip is GONE, the local calendar day is read with `getFullYear/getMonth/getDate`; the falsy guard unchanged; an unparseable value STILL throws `RangeError` with `Invalid time value`, now spelled (`Number.isNaN(date.getTime())`) instead of implicit. `src/utils/dateUtils.test.ts` 4 `it`s -> 7: two cases RE-POINTED on purpose, the D-28 defect pinned (00:30 / 01:59:59.999999 / 02:30 / 23:29 keep their day), the `Date`-object case, the `RangeError` class+message pin, a source-shape pin that the ISO reader is gone (needle built from pieces, G50), and a CONTROL case against `Intl.DateTimeFormat('en-CA', ...)` (the D-8 precedent: a pin that is not the function compared with itself) |
| **`P5.0b` - D-29 own cleanup commit** | `f0ce3cb` | `logs/p5_b5_*` + `logs/p5_b5_exits.txt`: 0 / 0 errors 0 warnings (39 B) / 0 / 0 / 0 = 29 files / **547** tests | the same rung pair | 3 paths, 45 insertions / 33 deletions (`git diff --numstat` and `--shortstat`, both read): `HistoryDialog.vue` 236 -> 238 (the uncalled `formatShortDate` deleted WITH its `setup()` return entry, G39's TS18004 rule; 0 occurrences of the name, 0 of the UTC reader, 3 of `formatDetailDate`, `formatDetailDate` itself untouched); `useHistory.test.ts` 820 -> 828 (two pins RE-POINTED not deleted: `const formatShortDate =` 1 -> 0, the UTC-reader pin 1 -> 0 with the needle built from pieces, G50); `useHistoryPanel.ts` 209 -> 211 (its comment re-pointed WITHOUT spelling the current formatter's name, because this test file counts that name in it - G36) |
| **`P5.0` capture pair** | `71d7d06` | gates re-taken after it too (`logs/p5_b8_*`), all five exit 0; dist tip MEASURED UNCHANGED at `998fecc4...` so this commit claims NO chain link (G44) | `docs/baseline/smoke-20261023-p5.0-anonymous.txt` (13 lines) + `docs/baseline/auth-shapes-20261023-p5.0-bearer.txt` (36 lines) | Read against `c5e1a61`'s pair with `git diff --no-index` (G55, `logs/p5_b6_pair_diff.txt`): BOTH halves exit **1** with exactly **ONE** hunk on line 1, the header line only (the shape header carries this run's label too). **NO probe moved, so NOTHING on this rung is DATA** (G27 / G56). Both protected fixtures re-proved byte-identical: `/notes/parent/c0b38e2c...` **217 B / `219af245476f2fe0`**, `/notesHistory/dba2c8c7...` **963 B / `3333fe863490ae5d`** |

## 2. The dist chain this phase has so far (measured, not assumed, G42 / G41 / G51)

`bc5ec599455058afa260d8203c151bc0d34e221cf47846163075e38bc562febf` (the tip P4 handed over)
-> `11521fbbea14fb47796c929184c5b00ede1b2d61babcac4681048e06fd28bfc1` at `70cdc59` (A/B both ways, `logs/p5_a1_ab.txt`)
-> `998fecc4ebfaed3b8bd1dad474d11df5533e6b0880269ccb57f28f8ad87df4bb` at `f0ce3cb`.

At `f0ce3cb` the A/B ran twice over (`logs/p5_b2_ab.txt`, `logs/p5_b3_ab2.txt`): the three paths stashed away so the tree
equals `70cdc59` re-built `11521fbb` **EXACTLY**; the committed tree re-built `998fecc4` TWICE (determinism). Asset byte
lengths measured in both directions: `index-DgAwUiMB.js` **778 776 B** -> `index-DjfGYOGb.js` **778 717 B** = **-59 B**,
and `index-BAeq9Hqv.css` renamed to `index-CTEbnBAw.css` at the SAME 256 590 B - **no CSS neutrality is claimed from a
renamed chunk** (G41). A THIRD tip `336722418f230c287f9e05db7e6f7dee24c19cf9ce57ab25d0de6c104d11ea11` was read once on an
intermediate version of the three paths and is **SUPERSEDED**: it is not the tip any commit moves.

## 3. What this phase's own writing got WRONG, named rather than smoothed over

* **`P5-PLAN.md` finding F6 undercounts.** It says "Two shipped COMMENTS name the function D-29 removes". Counting them
  off `70cdc59` answers **SEVEN**: `HistoryDialog.vue:39`, `:134`, `:154-155`, `useHistoryPanel.ts:44`,
  `useHistory.test.ts:518`, `:647`, `:655` (the last asserting it "is still declared"). All seven are re-pointed inside
  `f0ce3cb`; the plan's row stays as written and this row is the correction. F5 (the two pins, `useHistory.test.ts:679`
  and `:682`) was checked and is **accurate**.
* **A committed message pointed at a file that did not exist then.** `70cdc59`'s message says D-28's browser half is asked
  in `logs/p5_browser_ask_d28.txt`; that file was NOT written before `70cdc59` was committed. It exists now (34 lines,
  non-ascii 0, written before `f0ce3cb`), so the reference is honoured going forward - and the committed message is NOT
  amended (G43).
* **This session's first draft of the `P5.0b` message was wrong in three numbers** and is kept on disk rather than
  deleted: `logs/msg_p5_0b_d29_draft1_superseded.txt` says "two shipped comments" (seven), `816 -> 828` (it is
  `820 -> 828`), `211 -> 211` for the panel (it is `209 -> 211`), `778 570 B -> 778 717 B (+147 B)` (a number never
  measured - the vite reporter's `kB` line is not a byte count; measured: `778 776 B -> 778 717 B = -59 B`), and it said
  its post-commit gates would land in `logs/p5_b1_*`, which had already been used for a pre-commit A/B. The committed
  message (`logs/msg_p5_0b_d29.txt`) was corrected BEFORE the commit; nothing was amended after it (G43). Two gate
  families taken on an intermediate version of the three paths - `logs/p5_b0_*` and `logs/p5_b2_*` - and the A/B
  `logs/p5_b1_*` are SUPERSEDED by `logs/p5_b4_*` (before) and `logs/p5_b5_*` (after the commit).
* **The browser ask can only prove a NO-REGRESSION today, and that is written in the ask itself.** A read-only Bearer
  probe (`/notenodes/active` 6 rows, `/notes/sorted` 9 rows, `logs/p5_ask_evidence_nodes.tsv` /
  `logs/p5_ask_evidence_notes.tsv`, nothing written, backend 14844 not restarted) shows NO live row written before 02:00
  local - the only window in which D-28 changed a printed day. So the fix is pinned by unit test, and item 6 of the ask
  (write a row before 02:00, which is a WRITE and therefore the user's alone) is the only way a browser could ever see it.

## 4. What is NOT closed here

* **Rung `P5.0` is NOT closed.** Its code half exists (`70cdc59` + `f0ce3cb`), its pair exists (`71d7d06`), its gates are
  green on every committed tree, its chain link is measured with the A/B both ways - and its **browser items are ASKED
  and UNANSWERED** (`logs/p5_browser_ask_d28.txt`, 6 numbered items; only the user answers, G46).
* **Candidate `D-28` and candidate `D-29` are NOT closed by this writing** - closing a candidate is the user's call (the
  D-14 precedent).
* **Findings F1 (raw naive field printed as the hover title in both tables), F2 (FOUR call sites, not two), F3 (the util
  and the dialog's copy disagree on a falsy input), F4 (a green suite pinned the defect - now re-pointed, see `P5.0a`),
  F7 (backend has ZERO tests, `src/test` does not exist)** are RECORDED, not fixed. F1/F2/F3 are untouched code facts;
  F4 was answered by `70cdc59`; F7 belongs to `P6.5`.
* **`P5.1 - P5.13` are UNSTARTED**, and which of them can run at all is tabled in `P5-PLAN.md` sec C. **`MASTER_PLAN`
  sec 9 cannot be signed off while ask (i) live SQL, ask (ii) the backend restart and ruling D3 are unanswered** -
  written in `P5-PLAN.md` sec F on purpose.
* **No gotcha was issued in P5** (G1-G61 stands; whether the `P4.9-auditfix` process gap becomes G62 is still the user's
  answer). **No tag was created or moved** (12 tags, `v0.3.0-frontend-split` on `bb0e4c3`,
  `v0.3.1-typescript7-strict` on `81c5abb`, neither moved). Nothing was installed, nothing was audited, no SQL was run,
  no process was started or restarted, `setup/dumps/` untouched, node `c0b38e2c...` and note `dba2c8c7...` untouched.
