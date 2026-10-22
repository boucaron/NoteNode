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
**Size re-measured AFTER every edit of this docs close, the ASCII pass included (G40): 534 lines / 66 KB** -- the number
written here is the POST-EDIT one; "529 lines / 65 KB" was that close's MID-EDIT measure and is superseded. This close
re-wrote the resume block, the sec A live rows, sec E.1's `2h` row (now DONE), sec E.2's measured comments and sec I, and
DELETED the "2h IS IN FLIGHT" block (15 lines, its working state superseded by `P4-LOG.md` sec 1 + sec 5 and the
git-ignored `logs/P4-2h-*.txt` notes, ledgered in `PHASE_RECORDS.md` sec 2.5).

**SIZE RE-MEASURED AFTER EVERY EDIT OF THE STAGE 6 CLOSE (2026-10-22, this writing, G40): 622 lines / 80 413 B (78 KB).**
That is the POST-EDIT number, `grep -c ''` and `wc -c` on the edited file; the 534 / 66 KB line above belongs to the `2h`
close and is kept as its record. This close re-wrote the resume block (the `2h`-era block DELETED, recoverable at
`git show efbe27d:docs/P4-PLAN.md`, its replacement kept in `logs/new_p4plan_resume_block.txt`), added the sec A
re-measurement note, marked sec E.2 CLOSED with its readings, and added the live bullet at the head of sec I. **(ONE
fragment of that close's writing is REPAIRED HERE rather than guessed at: the sentence above ended `**ONE` and went
nowhere. It is DELETED by this writing, not completed -- the dangling text is recoverable VERBATIM at
`git show 35a7437:docs/P4-PLAN.md`, G53 applied to a docs edit.)**
**NO line this close MODIFIED carries non-ascii, and the one non-ascii line inside the touched hunks is named rather
than left to be rediscovered:** the `sec E.2` heading (it cites `MASTER_PLAN` section 8.3 with a section-symbol
character) appears in the diff as unchanged CONTEXT - the hunk inserts AFTER it - so it is not a modification, and it was
not retyped. Every line this close ADDED is ASCII: `git diff -- docs/ | grep -E '^\+' | LC_ALL=C grep -c '[^ -~]'`
answers **0**; the ~108 lines the old resume block contributed are DELETED lines, and the text they replace is
byte-recoverable at `git show efbe27d:docs/P4-PLAN.md`.
**SIZE RE-MEASURED AFTER EVERY EDIT OF THE STAGE 7 MERGE + PAIR CLOSE (2026-10-22, this writing, G40): 704 lines / 89114 B (87 KB)** -- `grep -c ''` and `wc -c` on the edited file; the 622 / 80 413 B line above is the Stage 6
close's record and stays. This close re-wrote the resume block (the STAGE 6 CLOSE block DELETED, recoverable at
`git show 35a7437:docs/P4-PLAN.md`, its replacement kept in the git-ignored
`logs/new_p4plan_resume_block_stage7_20261022.txt`), added the sec A re-measurement note, added the executed-order
status to sec E.3, added the live bullet at the head of sec I, and repaired one dangling fragment of the Stage 6 close's
header paragraph (named in the line above it, not quietly retyped). `git diff -- docs/P4-PLAN.md` answers
**197 insertions / 115 deletions** and BOTH the added and the removed lines answer **0** for
`LC_ALL=C grep -c '[^ -~]'`; the file's own **50** non-ascii lines (the `sec E.2` heading's section symbol and the
quoted verbatim user reports further down) are untouched by this close.

**SIZE RE-MEASURED AFTER EVERY EDIT OF THE STAGE 7 TAG CLOSE (2026-10-22, later the same day, G40): 745 lines / 94 081 B
(92 KB)** -- `grep -c ''` and `wc -c` read off the EDITED file, the number written here being the POST-EDIT one; the 704
/ 89114 B line above is the merge + pair close's record and stays as its record, exactly as the 622 / 80 413 B line above
that stays Stage 6's. This close edited this file IN PLACE, not by replacement: the resume block (its header, the STATE
tag sentence, `NEXT` items 1 and 3, the four-asks paragraph, the DO-NOT-RE-ASK tail), sec E.3's status tail and sec I's
live bullet. The file's own non-ascii line count is UNCHANGED at **50**, and NEITHER the added NOR the removed lines of
this close carry non-ascii.

**SIZE RE-MEASURED AFTER EVERY EDIT OF THE SAME-DAY CORRECTION + ANSWERS CLOSE (2026-10-22, G40): 760 lines / 95 654 B
(93 KB)** -- `grep -c ''` and `wc -c` on the EDITED file, the number written here being the POST-EDIT one; the 745 /
94 081 B line above is the tag close's record and stays as its record. What this close added to THIS file: the ANSWERED
install paragraph in the resume block (TS 5.9.3 -> 7.0.2, `npm view` re-read rather than inherited, and G30's Vite-stop
prerequisite named as still ASKED because it is a process action), and `NEXT` item 2's matching note. The dist-tip
attribution fix itself landed in `docs/P4-LOG.md` sec 5, not here.

**SIZE OF THIS FILE AT THE `P4.9-stage8-flag` RUNG CLOSE (2026-10-22, G40): 979 lines, and the BYTE reading is taken off
the COMMITTED blob after the close commit lands (`git show HEAD:docs/P4-PLAN.md | wc -c`, logged to `logs/g2h_u*_size.txt`)
rather than from this paragraph's own draft -- a sentence that quotes the size of the file it lives in moves the number it
quotes, so the exact bytes are named from the commit, not from mid-writing. A first draft of this paragraph said
**118 820 B** while the file it measured was already 118 943 B -- named, not deleted (G40). The 760 / 95 654 B line above
is the same-day correction close's record and stays. This close edited this file IN PLACE: the resume block header, a new
WHERE-THE-WORK-STANDS-NOW paragraph naming what the paragraph under it superseded, `REMAINING` item (1) (now DONE, with
its execution record), the sec E.4 status tail and a new live bullet at the head of sec I. Every line this close ADDED
answers 0 for `LC_ALL=C grep -c '[^ -~]'`; the file's own non-ascii line count is UNCHANGED at 50.

**SIZE OF THIS FILE AT THE `P4.9-auditfix` CLOSE (2026-10-22, G40): 1 066 lines**, the line count read off the EDITED file with `grep -c ''` after this paragraph exists (the paragraph is part of what it counts, which is why the number is quoted in LINES and not in bytes: a sentence naming the size of the file it lives in moves the number it quotes). **The BYTE reading is taken off the COMMITTED blob after this close's commit lands -- `git show HEAD:docs/P4-PLAN.md | wc -c`, logged to `logs/g2h_w4_size.txt` -- not from this paragraph's own draft**, and the 979 / 760 / 745 / 704 / 622 / 534 lines above stay as the records of their own closes (G40). This close edited this file IN PLACE: the resume block (a NEW live block written above the `P4.9-auditfix`-RUNG block, which keeps its own words and gets the SUPERSEDED marker plus a line-by-line list of the four statements that went false) and this size line. Every line this close ADDED answers **0** for `LC_ALL=C grep -c '[^ -~]'`; the file's own non-ascii line count is **UNCHANGED at 50** (the `sec E.2` heading's section symbol and the quoted verbatim user reports further down, none of them touched).

> Authoritative sources stay: [MASTER_PLAN.md](MASTER_PLAN.md) §8 (architecture + §8.3 exit gate),
> [HANDOFF.md](HANDOFF.md) §0.1 (repo state) + §1 (all gotchas **G1-G56**),
> [baseline/smoke-ui.md](baseline/smoke-ui.md) (the 22-step walk),
> `baseline/diff-20261017-p2-verification.txt` (7 P2 checkpoints) + `diff-20261017-p3-verification.txt` §5 (7 P3
> click-throughs).

---

**SIZE OF THIS FILE AT THE `P4.9-browser` RUNG CLOSE (2026-10-23, G40): the LINE count is read off the EDITED file with `grep -c ''` after this paragraph exists, and it is quoted in LINES rather than bytes for the standing reason -- a sentence naming the size of the file it lives in moves the number it quotes. The BYTE reading is taken off the COMMITTED blob after this close's commit lands, `git show HEAD:docs/P4-PLAN.md | wc -c`, logged to `logs/g2h_w6_size.txt`, never from this paragraph's own draft.** The 1 066 / 984 / 979 / 760 / 745 / 704 / 622 / 534 lines above stay as the records of their own closes (G40). This close edited this file IN PLACE: a NEW live block written above the `P4.9-auditfix`-CLOSE block, which keeps its own words and gets the SUPERSEDED marker plus a line-by-line list of the statements that went false, plus this size line. Every line this close ADDED answers **0** for `LC_ALL=C grep -c '[^ -~]'`; the file's own non-ascii line count is re-taken after the edit into `logs/g2h_w6_size.txt`, and its non-ascii places remain what they have been since Stage 6 -- the `sec E.2` heading's section symbol and the quoted verbatim user reports further down, none of them touched.

**RESUME-HERE (written 2026-10-23 at the `P4.9-browser` RUNG CLOSE -- THE ONLY LIVE BLOCK. P4 IS CLOSED: ITS LAST EVIDENCE ASK IS ANSWERED, ITS LAST CAPTURE PAIR IS COMMITTED, AND NOTHING IS IN FLIGHT (`git status --porcelain` EMPTY). NOTHING IS LEFT OF P4. WHAT IS LEFT IN THE REPO IS A LIST OF ASKS THIS WRITING MAY NOT ANSWER, AND P5. Read THIS block -- there is only one.)**

**WHERE THE WORK STANDS AT THIS RUNG (2026-10-23, every number re-taken and none inherited, `logs/g2h_w5_pair_save.txt` + `logs/g2h_w5_exits.txt` + `logs/g2h_w5_audit_exits.txt` + `logs/g2h_w5_pair_diff_counts.txt` + the git readings this close re-takes into `logs/g2h_w6_*`).** Branch **`master`**, HEAD = **the newest commit** (read it with `git rev-parse --short HEAD`; this close's own hash is written into `logs/g2h_w6_gitstate.txt` rather than here, because writing it here is what changes it, G40; the newest one that IS stable history is the pair commit **`c5e1a61`**). History newest-first: **this docs close** -> **`c5e1a61`** (the browser-pass capture pair, 2 `docs/baseline/` files, +49, `SHAPE_LABEL=p4.browser-bearer`, token minted per sec F.3 with `wc -c /tmp/access_token` = **1 344 B** and never printed) -> **`acfd7d4`** (the `P4.9-auditfix` docs close) -> **`dff33b7`** -> **`ead78b0`** -> **`652c605`** -> **`924b77e`** -> **`81c5abb`** (the merge, carrying the tag).
**THE BROWSER PASS -- ANSWERED, BY THE USER ALONE (ask, never answer, G46).** The seven items of `PHASE_RECORDS.md` sec 2.13 were asked ONCE and plainly, written FIRST into `logs/g2h_w5_browser_ask.txt` (the ask lives in a FILE, the Stage 6 lesson), and the answer came as **ONE sentence, "All checks are OK."**, recorded VERBATIM in `logs/g2h_w5_browser_answer.txt` and counted as **ONE BATCH covering all seven items** -- the same rung as Stage 6's "Everything is ok, move on" and the `2b` / `2c` / `2g` / `2d+2e+2f` / `2h` / chrome / glob / d18 single passes. It is recorded as that rung, NOT as seven itemised yeses, and the file names what a batch sentence cannot evidence.
**THE PAIR -- TAKEN AND COMMITTED, AND IT MOVED PROBES, WHICH IS DATA (G27), FROM THE WALK AND NOT FROM A COMMIT** (HEAD was `acfd7d4` and `git status --porcelain` was empty when the probes ran). Named by BYTE LENGTH + CANONICAL HASH, never by a timestamp (G56): `/notenodes/active` **806 B / `d64c77536397254d` -> 970 B / `9f4bc70fca0b73d0`**, `/notes/sorted` **1807 B / `61dbe4264159b6a0` -> 2132 B / `64e96bde27ac1c41`**, `/attachments/list` **677 B / `3b0e38f9b6a3f912` -> 916 B / `72378ef136a926df`**. Read with `git diff --no-index` against `dff33b7`'s pair (G55): bearer half exit **1**, **TWO** hunks, 4 minus / 4 plus changed content lines = the header line + **THREE probe rows**; anonymous half exit **1**, **ONE** hunk, 1 / 1 = the header line only. Raw outputs in `logs/g2h_w5_pair_diff_shapes_raw.txt` / `_smoke_raw.txt`, counts read off THOSE with the `--- a/` / `+++ b/` lines EXCLUDED and the exclusion stated (`logs/g2h_w5_pair_diff_counts.txt`, G53). **BOTH PROTECTED FIXTURES BYTE-IDENTICAL for the sixth close running** (217 B / `219af245476f2fe0` / 6 keys and 963 B / 9 keys / `3333fe863490ae5d`, `logs/g2h_w5_pair_fixtures.txt`), both still **401** to anonymous reads, NEITHER deleted (G7 / G18). **THE MODIFIED LINE CARRYING NON-ASCII IS NAMED:** the anonymous half's changed header line is `scripts/smoke.sh`'s own output and carries two em-dash characters -- measured, `LC_ALL=C grep -c '[^ -~]'` answers **0** for each `shapes` capture and **1** for each `smoke` capture, new and previous alike; the harness writes them and nothing was retyped.
**`npm audit` RE-CHECKED because the user asked; NOTHING fixed and NOTHING installed:** `--omit=dev` **exit 0 / 0 vulnerabilities** (`logs/g2h_w5_audit_prod.txt`), full scope **exit 1 / 6 high** (`logs/g2h_w5_audit_all.txt`), UNCHANGED from `ead78b0`; `npm audit fix --force` STILL an ask and NEVER run; `allowScripts` still `postinstall-postinstall@2.1.0` only (`@parcel/watcher@2.6.0` unrun and unapproved, D10 / D12b / G61); `package.json` / `package-lock.json` answering **0 modified lines**, `ead78b0` still the newest commit touching the lockfile.
**GATES, NO PIPES (G39 / G40), FROM `frontend/notenode-app`, ON THE COMMITTED TREE AFTER `c5e1a61`:** `logs/g2h_w5_{tc,lint,fmt,build,test,exits}.txt` = **0 typecheck errors / 0 lint errors 0 warnings (39 B = the npm header only) / 0 format:check / 0 build / 0 test = 29 test files / 544 tests**. **dist tip UNCHANGED** at **`bc5ec599455058afa260d8203c151bc0d34e221cf47846163075e38bc562febf`** (`logs/g2h_w5_disttip.txt`, read FROM `frontend/notenode-app`, G42); manifest `logs/dist_manifest_p4_browser_paircommit.txt` (7 assets, 713 B) **byte-identical** to `logs/dist_manifest_p4_auditfix_paircommit.txt` and to `logs/dist_manifest_p4_auditfix_docs.txt` (`git diff --no-index` exit 0 each, `logs/g2h_w5_manifest_vs_paircommit.txt`); `sha256sum -c` **7/7 OK** exit 0 run FROM the directory holding `dist/` (`logs/g2h_w5_g51.txt`, G51) -- **so `c5e1a61` claims NO chain link and owes none** (G44), measured in `P4-LOG.md` sec 5. This docs close re-takes the same five gates into `logs/g2h_w6_*` (G40).
**COUNTS AT `c5e1a61`** (re-read, never inherited): `git ls-files` **329** (322 `i/lf w/lf` + 4 `i/lf w/crlf` + 2 `-text` + 1 `i/none`, both new captures `i/lf w/lf attr text eol=lf`), `git rev-list --count v0.2.1..HEAD` **157**, `v0.3.0-frontend-split..HEAD` **38**, `v0.3.1-typescript7-strict..HEAD` **6**, `git tag -l` **12** with `v0.3.1-typescript7-strict` on `81c5abb` and `v0.3.0-frontend-split` still on `bb0e4c3` alone -- **nothing moved**, `git describe --tags HEAD` = `v0.3.1-typescript7-strict-6-gc5e1a61`, `git diff --stat v0.3.0-frontend-split HEAD -- backend setup scripts` **0 bytes**, `git remote -v` empty, nothing ever pushed. This docs close adds one commit to those three counts and the re-take lives in `logs/g2h_w6_gitstate.txt`.
**STACK** (`logs/g2h_w5_stack.txt`, `logs/g2h_w5_stack_probes.txt`, re-taken straight before the pair inside `logs/g2h_w5_pair_save.txt`): postgres **7460** - minio **3916** - keycloak **17300** - **backend 14844 :8085, NEVER restarted here** - **Vite CHURNED TWICE ACROSS THIS RUNG AND IT IS NAMED, NOT EXPLAINED AWAY (G40)**: **24896** at the auditfix close, **NOTHING LISTENing on :5173** at 00:04 after the user stopped it (three probes answering **000**, curl exit 7), a **NEW pid 24788** holding `0.0.0.0:5173` and `[::]:5173` at 00:17 when the pair ran (`GET :5173/` answering **404 WITH** `Accept: application/json`, the P4.glob finding holding on yet another process) - pid **8308** still holds `[::1]:5174`, recorded not cleaned - :8080 foreign **22804** left alone (G3). **Nothing was started, stopped, killed or restarted by this writing**, and no pid written in this plan is a handle.

**WHAT IS LEFT, IN ORDER (nothing here is mine to answer):** **(1) P4: NOTHING.** No evidence ask is open -- the browser pass is ANSWERED, every capture pair this phase owed is taken and committed, every gate family is on disk, the dist chain is measured, the tag exists, `git status --porcelain` is empty, and the record lives in `P4-LOG.md` sec 1 + sec 5 and `PHASE_RECORDS.md` sec 2.15. **(2) THE ASKS, ALL THE USER'S TO ANSWER, NONE MINE:** (a) the **six dev-side `npm audit` highs** -- `npm audit fix --force` offered and NOT run (npm itself calls it breaking: `patch-package@6.0.7` / `@vue/eslint-config-typescript@14.0.1`); (b) **`@parcel/watcher@2.6.0`'s `node-gyp rebuild` postinstall**, still unrun and unapproved; (c) the auditfix rung's **PROCESS GAP** named under G53 (`npm audit fix` ran with Vite live and the rung took NO stack reading straight before it) -- whether it becomes a gotcha is the user's call, and **G1-G61 stands** until that answer; (d) **R1** OWASP gate 1 (`NVD_API_KEY`, never a keyless download), backend **D3 / D6 / D11**, `SECRETS.md` sec 2 rotation, **R5** remote, **R6** the dumps. **(3) P5, UNSTARTED**, owning **D-28** (`src/utils/dateUtils.ts`'s previous-day shift, measured: `2025-04-01T00:30:00.085548` prints `2025-03-31` on this +0200 box) and **D-29** (`HistoryDialog.vue`'s uncalled `formatShortDate`, its own commit or nothing, D18) -- P4 no longer blocks it, and whether P5 starts is the user's call, not a step this writing takes.
**STANDING RULES THAT BIND THE NEXT SESSION (unchanged):** **NEVER** restart backend **14844** :8085; never touch node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`; never `setup/dumps/` (G7); never `npm audit fix --force` without the user; never amend a committed message (G40 / G43); never read the dist chain from anywhere but `frontend/notenode-app` (G42); five gates with NO pipes re-taken after EVERY commit (G39 / G40); docs commits stage ONLY their explicit docs paths and take no pair / no browser check / no chain line (G44); pair diffs read with `git diff --no-index` (G55) and DATA named by byte length + canonical hash (G56); a per-number browser answer counts per item and one sentence counts as one batch (G46); **ask, never answer**.

**WHAT THIS CLOSE SUPERSEDES IN THE BLOCK BELOW IT, named line by line rather than quietly retyped (G40).** Three statements in it are now FALSE and stay where they were written: (a) its header's "What is left of P4 is ONE browser pass, asked and never answered" -- the pass is ANSWERED, as ONE batch, and `git status --porcelain` was already empty there and is empty now; (b) its item (1)'s "Vite is UP on :5173 (24896) ... the rung CAN run" -- the user stopped Vite, netstat read **nothing on :5173** at 00:04, and a **new pid 24788** held it at 00:17 when the pair ran; (c) its closing list, which still had the browser pass in the open column. Everything else in that block (the audit before/after readings, the three gate families `g2h_w1..w3`, the `dff33b7` pair reading, the tag readings on `81c5abb`, the G57-G61 issue, the whole `g2h_w4_*` family) is UNCHANGED because none of it went false.

**[SUPERSEDED BY THE BLOCK ABOVE IT -- kept as what was true at the `P4.9-auditfix` CLOSE, G40] RESUME-HERE (written 2026-10-22 at the `P4.9-auditfix` CLOSE -- THE ONLY LIVE BLOCK. P4 IS NOW A MERGED, TWICE-TAGGED PHASE: the audit fix is committed, its capture pair is committed, the tag `v0.3.1-typescript7-strict` EXISTS on the merge commit, and NOTHING is in flight. What is left of P4 is ONE browser pass, asked and never answered, plus a list of ASKS this writing may not answer. Read THIS block -- there is only one.)**

**WHERE THE WORK STANDS AT THIS CLOSE (2026-10-22, every number re-taken and none inherited, `logs/g2h_w3_gitstate.txt` + `logs/g2h_w4_tag.txt` + `logs/g2h_w4_gitstate.txt`).** Branch **`master`**, HEAD = **the newest commit** (read it with `git rev-parse --short HEAD` -- writing this close's own hash here is what changes it, so it is not written; the newest one that IS stable history is the audit-fix pair commit **`dff33b7`**). The history under it, newest first: **this docs close** -> **`dff33b7`** (the audit-fix capture pair, 2 files +49) -> **`ead78b0`** (`npm audit fix`: `follow-redirects 1.16.0 -> 1.16.1`, `frontend/notenode-app/package-lock.json` only, **3 / -3**, `package.json` NOT touched) -> **`652c605`** (the `P4.9-merge` docs close) -> **`924b77e`** (the post-merge pair) -> **`81c5abb`** (the `--no-ff` merge of `p4.9/typescript7-strict`, parents `3b9cc0d` + `f0e80c8`, dry-run tree `92ad7355...` == the branch tree, G25) **and `81c5abb` now CARRIES THE TAG**. **THE TAG: `v0.3.1-typescript7-strict`, ANNOTATED, ON `81c5abb` and on nothing else** -- tag object **`ca5f3cc`**, message written FIRST in `logs/msg_v031_tag.txt` (78 lines, `LC_ALL=C grep -c '[^ -~]'` = 0, `head -1`'d, subject 71 B, G43), creation proof `logs/g2h_w4_tag.txt`: `git cat-file -t v0.3.1-typescript7-strict` = **tag**, `git cat-file -t v0.3.1-typescript7-strict^{commit}` = **commit**, `git rev-parse v0.3.1-typescript7-strict^{commit}` = **`81c5abbe9277f91d3054b08f4aa3dd6e62b6c534`**, **`git tag -l` 11 -> 12**, `git describe --tags HEAD` = `v0.3.1-typescript7-strict-4-gdff33b7` at creation. **`v0.3.0-frontend-split` is UNMOVED**, still on `bb0e4c3` alone. Post-tag work counts as `git log --oneline v0.3.1-typescript7-strict..master` = **4** at the tag's creation (`924b77e`, `652c605`, `ead78b0`, `dff33b7`) and **5** counting this close's commit -- re-read, never inherited (G40). **Because the tag sits BELOW `ead78b0`, the tagged tree still carries `follow-redirects 1.16.0`** (`git show 81c5abb:frontend/notenode-app/package-lock.json`, lines 3160-3162, `logs/g2h_w4_tag_pre.txt`), and the tag message says so instead of letting a reader find it out later. Counts at `dff33b7` (`logs/g2h_w3_gitstate.txt`): **`git ls-files` 327** (320 `i/lf w/lf` + 4 `i/lf w/crlf` + 2 `-text` + 1 `i/none`, both new captures `i/lf w/lf attr text eol=lf`), `git rev-list --count v0.2.1..HEAD` **155**, `v0.3.0-frontend-split..HEAD` **36**, `git diff --stat v0.3.0-frontend-split HEAD -- backend setup scripts` **0 bytes**, `git remote -v` empty, nothing ever pushed. Gates **THREE times on this rung with NO pipes from `frontend/notenode-app`** (G39) -- `logs/g2h_w1_*` (before `ead78b0`), `logs/g2h_w2_*` (on its committed tree), `logs/g2h_w3_*` (on the committed tree after `dff33b7`) -- each answering **0 typecheck errors / 0 lint errors 0 warnings (39 B = the npm header only) / 0 format:check / 0 build / 0 test = 29 test files / 544 tests**, and this close re-takes them a FOURTH time into `logs/g2h_w4_*` (G40). dist tip read at all three and UNCHANGED at **`bc5ec599455058afa260d8203c151bc0d34e221cf47846163075e38bc562febf`**, manifests byte-identical rung-wide, `sha256sum -c` 7/7 OK twice (`logs/g2h_w2_g51.txt`, `logs/g2h_w3_g51.txt`, G51) -- **so `ead78b0`, `dff33b7` and this docs close each claim NO chain link and owe none**, measured in `P4-LOG.md` sec 5 (G44: `follow-redirects` is `axios`'s Node-side http adapter, the browser build never resolves it). **The pair (`dff33b7`) is header-line-only in BOTH halves against `924b77e`'s** -- one hunk, 2 changed content lines each, no probe moved, nothing is DATA (G27 / G55), both protected fixtures byte-identical for the fifth close running (217 B / `219af245476f2fe0` / 6 keys and 963 B / 9 keys / `3333fe863490ae5d`, G7). **Stack** (`logs/g2h_w4_stack.txt`): postgres **7460** - minio **3916** - keycloak **17300** - **backend 14844 :8085, NEVER restarted** - **Vite 24896 :5173** (churned 25184 -> 24896 across this rung, named not explained away; pid 8308 still holds `[::1]:5174`, recorded not cleaned) - :8080 foreign **22804** left alone (G3). Nothing was killed, nothing restarted, nothing installed beyond the one authorised package.

**WHAT IS LEFT, IN ORDER (nothing here is mine to answer):** **(1) THE BROWSER PASS, ASKED ONCE AND PLAINLY, AS THE SEVEN ITEMS OF `PHASE_RECORDS.md` sec 2.13 -- and ONLY THE USER ANSWERS THEM** (ask, never answer, G46). Vite is UP on :5173 (24896) and the backend is 14844, so the rung CAN run; the items are (a) create a CHILD note in the tree -- `treeStore.insertNode` now THROWS where it used to return `undefined` -- does the child appear and is it selected, (b) the same two levels down -- does the tree refresh in place, no error dialog, nothing duplicated, (c) open History with NOTHING selected -- `useHistoryPanel.loadHistory` now RETURNS, so: an empty panel and no console error, (d) with a note selected, open History and pick an older version -- does the preview change, (e) the guarded-route redirect round trip while signed out -- login page, then back where it started, (f) Help with a REPEATED query key `?redirect=a&redirect=b` -- vue-router hands an ARRAY, does the page render, (g) throughout, is the console clean. **A per-number answer counts per item; one sentence counts as one batch and is recorded as one batch.** "Browser pass on" was NOT an answer shape and is re-asked as exactly these seven items, once. **(2) THE SIX DEV-SIDE `npm audit` HIGHS** -- `--omit=dev` now answers **0 vulnerabilities** (fixed at `ead78b0`) while full scope answers **6 high**: braces -> micromatch -> fast-glob -> `@vue/eslint-config-typescript`, micromatch -> find-yarn-workspace-root -> patch-package. `npm audit fix --force` is OFFERED and **NOT RUN** -- it installs `@vue/eslint-config-typescript@14.0.1` and calls itself breaking -- so these six stay AN ASK. Beside them: `@parcel/watcher@2.6.0`'s `node-gyp rebuild` postinstall, still unrun and unapproved (`allowScripts` = `postinstall-postinstall@2.1.0` only, D10 / D12b). **(3) ONE PROCESS GAP OF THIS RUNG, NAMED (G53), ASKED NOT DECIDED:** `npm audit fix` ran with Vite live on :5173 and this rung took **no stack reading straight before the install** (`logs/g2h_w3_stack.txt` came after the pair commit), so G30's stop-Vite-first prerequisite was observed after the fact rather than verified before it -- whether that becomes a gotcha is the user's call. **(4) P5 UNSTARTED**, owning **D-28** (`dateUtils.ts`'s previous-day shift) and **D-29** (`HistoryDialog.vue`'s uncalled `formatShortDate`, its own commit or nothing, D18). **(5) STILL OPEN OUTSIDE P4, unchanged:** **R1** OWASP gate 1 (`NVD_API_KEY`, never a keyless download), backend **D3 / D6 / D11**, `SECRETS.md` sec 2 rotation, **R5** remote, **R6** the dumps. **NEVER** restart backend **14844** :8085, never touch node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`, never `setup/dumps/` (G7), never `npm audit fix --force` without the user, never amend a committed message (G40 / G43), never read the dist chain from anywhere but `frontend/notenode-app` (G42), five gates with NO pipes re-taken after EVERY commit (G39 / G40), docs commits stage ONLY their explicit docs paths and take no pair / no browser check / no chain line (G44).

**WHAT THIS CLOSE SUPERSEDES IN THE BLOCK BELOW IT, named line by line rather than quietly retyped (G40).** Four statements in it are now FALSE and stay where they were written: (a) its opening "IN FLIGHT RIGHT NOW: two untracked capture files are on disk and NOT committed" -- they were committed four commits earlier in the same rung, at `dff33b7`; (b) its `git tag -l` **11** and "THE TAG, NOT YET CREATED" -- the tag is created, `11 -> 12`, on `81c5abb` (item (3) of its own list, DONE); (c) its item (2) "GOTCHAS G57-G61 ... UNCOMMITTED, riding the docs close" -- they are committed by this close in `HANDOFF.md` sec 1.4, and G61 corrects the Stage 8 close's `@parcel/watcher` claim by measurement (`logs/g2h_w4_lockfile.txt`); (d) its "(4) ONE DOCS CLOSE ... Gates re-taken AFTER that commit into `logs/g2h_w4_*`" -- this writing is that close. Everything else in it (the audit before/after readings, the three gate families, the pair reading, the W1/W2/W3 file list, the Vite churn 25184 -> 24896, the `81c5abb` tag-target readings) is UNCHANGED because none of it went false.

**[SUPERSEDED BY THE BLOCK ABOVE IT -- kept as what was true at the `P4.9-auditfix` RUNG, G40]**
**RESUME-HERE (written 2026-10-22 at the `P4.9-auditfix` RUNG -- THE ONLY LIVE BLOCK. IN FLIGHT RIGHT NOW: two untracked
capture files are on disk and NOT committed -- `docs/baseline/auth-shapes-20261022-p4.auditfix-bearer.txt` (1 966 B) and
`docs/baseline/smoke-20261022-p4.auditfix-anonymous.txt` (492 B) -- everything else is committed and clean. Read THIS block
-- there is only one.)**

**WHERE THE WORK STANDS AT THIS RUNG (2026-10-22, every number re-taken, `logs/g2h_w1_*` + `logs/g2h_w2_*`).** Branch
`master`, HEAD **`ead78b0`** (read the newest with `git rev-parse --short HEAD`). Commits landed since the tag: `f0e80c8`
(the `P4.9-stage8-flag` docs close) -> **`81c5abb`** (`--no-ff` merge of `p4.9/typescript7-strict`, parents `3b9cc0d` +
`f0e80c8`, dry-run tree `92ad7355...` == the branch tree, G25 proof kept) -> **`924b77e`** (its post-merge pair, both halves
header-line-only against `9cfd0a0`'s pair) -> **`652c605`** (the `P4.9-merge` docs close) -> **`ead78b0`** (`npm audit fix`:
`follow-redirects 1.16.0 -> 1.16.1`, `package-lock.json` +3 / -3, `package.json` NOT touched, `npm audit --omit=dev` now
**exit 0 / 0 vulnerabilities**, `npm audit` still **exit 1 / 6 high**, all six dev-side: braces -> micromatch -> fast-glob ->
`@vue/eslint-config-typescript` and micromatch -> `find-yarn-workspace-root` -> `patch-package`; `npm audit fix --force` is
OFFERED and NOT RUN -- it installs `@vue/eslint-config-typescript@14.0.1` and calls itself breaking, so it is ASKED, not
taken; `@parcel/watcher@2.6.0`'s install script is still NOT run and NOT approved, D10 / D12b). Gates re-taken with NO pipes
BEFORE and AFTER `ead78b0` (`logs/g2h_w1_exits.txt`, `logs/g2h_w2_exits.txt`): **0 / 0 errors 0 warnings (39 B) / 0 / 0 / 0 =
29 files / 544 tests**. dist tip read at both: **`bc5ec599455058afa260d8203c151bc0d34e221cf47846163075e38bc562febf`,
UNCHANGED**, manifest byte-identical (`git diff --no-index` 0 bytes, `logs/g2h_w1_manifest_vs_docs.txt`,
`logs/g2h_w2_manifest_vs_docs.txt`), `sha256sum -c` 7/7 OK (`logs/g2h_w2_g51.txt`) -- **so `ead78b0` claims NO chain link and
owes none (G44: follow-redirects is the Node http adapter's dep, the browser build does not go through it).** The pair for
this batch is TAKEN but UNCOMMITTED (`logs/g2h_w2_pair_save.txt`, `SHAPE_LABEL=p4.auditfix-bearer`, token
`wc -c /tmp/access_token` = 1 344 B, never printed): read against `924b77e`'s pair, **both halves exit 1, ONE hunk
(`@@ -1,4 +1,4 @@`), 2 changed content lines = the header line only** (`logs/g2h_w2_pair_diff_shapes_raw.txt` /
`_smoke_raw.txt`, counts in `logs/g2h_w2_pair_diff_counts.txt`), so NOTHING is DATA (G27); the bearer file's 1 964 -> 1 966 B
is the two extra characters of the label `p4.auditfix-bearer` vs `p4.9merge-bearer`, visible in that one changed header line,
not a probe; both protected fixtures byte-identical (`217 B / 219af245476f2fe0` / 6 keys and `963 B / 9 keys /
3333fe863490ae5d`, G7, rows side by side in `logs/g2h_w2_pair_fixtures.txt`). Stack: postgres 7460 - minio 3916 - keycloak
17300 - **backend 14844 :8085 NEVER restarted** - **Vite 25184 :5173 UP** - :8080 foreign **22804** left alone (G3); nothing
killed, nothing restarted; `npm audit fix` DID change one installed package, which the user authorised.

**WHAT IS LEFT, IN ORDER (nothing here is mine to answer):** **(1) DONE 2026-10-22 at this close:** the pair is COMMITTED
as **`dff33b7`** (`logs/msg_p4_auditfix_pair.txt`, 51 lines, ASCII 0, `head -1`'d, ONLY the two `docs/baseline/` paths
staged) and the five gates were re-taken on the committed tree with NO pipes into **`logs/g2h_w3_*`** -- 0 / 0 errors 0
warnings (39 B) / 0 / 0 / 0 = 29 files / 544 tests, dist tip UNCHANGED at `bc5ec599...`, manifest byte-identical to the
rung's and to `924b77e`'s (`git diff --no-index` exit 0 each), `sha256sum -c` 7/7 OK, pair re-taken header-line-only (1
hunk / 2 content lines each half), both fixtures byte-identical, `git ls-files` **327**, `v0.2.1..HEAD` **155**,
`v0.3.0-frontend-split..HEAD` **36**, tags still **11**, Vite **churned 25184 -> 24896** (`logs/g2h_w3_stack.txt`, named
not explained away), backend **14844 untouched**. **(2) DONE IN THE WORKING TREE, UNCOMMITTED, riding the docs close:**
`docs/HANDOFF.md` sec 1 now reads **G1-G61**, a new subsection **1.4** carries **G57-G61**, and the dated-record note
under the heading names every earlier "G1-G56 stands" sentence instead of retyping it -- with ONE correction G61 makes by
measurement: `@parcel/watcher@2.6.0` was ALREADY in the lockfile at `3b9cc0d`, the `P4.9-stage8` close's "the install
added it" is FALSE and is named, not retyped; what is true is `hasInstallScript: true` with the script unrun and
unapproved. Full working state, every number and file name: the git-ignored
**`logs/P4-PLAN.auditfix-close-workingstate-20261022e.txt`**, which is what a resuming session reads next. **THE ASK ITEM
(2) ORIGINALLY POSED, KEPT AS THE RECORD OF THE ASK AND NOT RETYPED (G40):** the TS 7 install findings (7.0 ships no API -- exports are `.` plus `./unstable/*` only, which is what broke `vue-tsc` with
`ERR_PACKAGE_PATH_NOT_EXPORTED`; typescript-eslint refuses TS 7 outright, peer `>=4.8.4 <6.1.0`; the npm-alias recipe
`@typescript/native` = TS 7.0.2 for the CLI + `typescript` = `npm:@typescript/typescript6@6.0.2` for every programmatic API;
a 6.0.2 package that reports 6.0.3; the unapproved `@parcel/watcher` postinstall and the 8.71.2 -> 8.72.0 lockfile side
effect) become gotchas **G57-G61** in `HANDOFF.md` sec 1 (a new subsection; the header line "## 1. Gotchas - G1-G56" moves to
G1-G61 and every earlier sentence that says "G1-G56 stands" is then a DATED record, named as such, not retyped). Their facts
are already written in `P4-LOG.md` sec 1 / sec 5 and `PHASE_RECORDS.md` sec 2.11 / 2.12. **(3) THE TAG, NAME AGREED NOW as
`v0.3.1-typescript7-strict`, NOT YET CREATED**: annotated, ON the merge commit **`81c5abb`** -- never on a docs commit, never
ahead of `81c5abb`; message written FIRST in `logs/msg_v031_tag.txt` (ASCII 0), creation proof read with `git cat-file -t`,
`git rev-parse v0.3.1-typescript7-strict^{commit}`, `git tag -l` **11 -> 12** (G43 / G40). **(4) ONE DOCS CLOSE** for
(1)-(3): `P4-LOG.md` sec 1's new `P4.9-auditfix` row (no chain line, measured) + sec 5's paragraph saying why, `P4-PLAN.md`
this block superseded by the next one, `HANDOFF.md` sec 0.1 / 0.2 / 0.3 + the new gotchas, `PHASE_RECORDS.md` sec 2.14 ledging
`logs/g2h_w1_*` (audit before/after + gates + dist) and `logs/g2h_w2_*` (the pair), `MASTER_PLAN.md` sec 8.4. Gates re-taken
after that close into `logs/g2h_w4_*`. **(5) THE BROWSER PASS IS STILL NOT ANSWERED**: the user wrote "Browser pass on",
which is not one of the answer shapes this repo counts -- neither seven per-number answers nor one batch sentence -- so it is
RE-ASKED ONCE, plainly, and only then recorded; the seven items are in `PHASE_RECORDS.md` sec 2.13 (child-note insert =
`treeStore.insertNode` now THROWS; the same two levels down; History with NOTHING selected = `loadHistory` now RETURNS;
History on a selected note; the guarded-route redirect round trip; Help with `?redirect=a&redirect=b`, which vue-router hands
as an ARRAY; a clean console). A per-number answer counts per item; one sentence counts as one batch and is recorded as one
batch (G46). **(6) STILL OPEN, UNCHANGED:** the residual 6 dev-side highs needing `--force` (ASKED, not taken),
**P5 unstarted** owning **D-28** (the `dateUtils.ts` previous-day shift) and **D-29** (the uncalled
`HistoryDialog.vue` `formatShortDate`), R1 (`NVD_API_KEY`), D3 / D6 / D11, `SECRETS.md` sec 2 rotation, R5 remote, R6 dumps.
**NEVER** restart backend **14844**, never touch node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note
`dba2c8c7-367e-4f2e-89e0-5cadc7988825`, never `setup/dumps/` (G7), never amend a committed message (G40 / G43), never read the
dist chain from anywhere but `frontend/notenode-app` (G42).

**[SUPERSEDED BY THE BLOCK ABOVE IT -- kept as what was true at the `P4.9-merge` CLOSE, G40]**
**RESUME-HERE (written 2026-10-22 at the `P4.9-merge` CLOSE -- the only live block. STAGE 8 IS MERGED: `p4.9/typescript7-strict` came into `master` as merge commit `81c5abb`, its post-merge capture pair is `924b77e`, every gate on the committed tree is GREEN, NOTHING is in flight (`git status --porcelain` IS EMPTY), and only two things are left from P4: the BROWSER CHECK (asked as numbered items below, never answered by this writing) and THE TAG (ON `81c5abb`, its NAME not yet agreed). Read THIS block -- there is only one.)**

**WHERE THE WORK STANDS AT THE `P4.9-merge` CLOSE (2026-10-22, every number re-taken at this close, `logs/g2h_v1_proof.txt` + `logs/g2h_v3_gitstate.txt` + `logs/g2h_v3_exits.txt`).** HEAD = **the newest commit on `master`** (read it with `git rev-parse --short HEAD`; the newest one that IS stable history is the pair commit **`924b77e`**). Merge commit **`81c5abb`**, parents `3b9cc0d` (the `master` side) + `f0e80c8` (the branch tip = the `P4.9-stage8-flag` docs close); dry-run tree `92ad7355...` == the branch tree (G25), `git diff --stat master p4.9/typescript7-strict` EMPTY and `git rev-list --count master..p4.9/typescript7-strict` **0**. **`git ls-files` = 325** (318 `i/lf w/lf` + 4 `i/lf w/crlf` + 2 `-text` + 1 `i/none`; the two captures arrived at `924b77e`), **`v0.2.1..HEAD` = 152**, **`v0.3.0-frontend-split..HEAD` = 33**, `git tag -l` = **11** with `v0.3.0-frontend-split` still on `bb0e4c3` alone, `git remote -v` empty. Gates TWICE -- on the merged tree (`logs/g2h_v1_*`) and on the committed tree after the pair (`logs/g2h_v3_*`): **0 / 0 errors 0 warnings (39 B) / 0 / 0 / 0 = 29 files / 544 tests**. dist tip read at BOTH commits and **UNCHANGED at `bc5ec599...`** -- no chain line owed, measured, `logs/g2h_v1_disttip.txt` / `logs/g2h_v3_disttip.txt` / `logs/g2h_v3_manifest_vs_mergedtree.txt` (G42 / G44 / G51). **Vite is UP** on :5173 (pid **25184**, `logs/g2h_u1_stack.txt` then `logs/g2h_v2_stack.txt`, same pid) -- so Stage 8's browser check CAN run now and the numbered items are asked below rather than deferred.

**[SUPERSEDED BY THE TWO BLOCKS ABOVE -- kept as what was true at the `P4.9-stage8-flag` RUNG CLOSE, G40] RESUME-HERE (written 2026-10-22 at the `P4.9-stage8-flag` RUNG CLOSE**: RUNG (1) IS DONE, `noPropertyAccessFromIndexSignature` is ON in BOTH tsconfig projects, its 9 commits are in on `p4.9/typescript7-strict`, all five gates are GREEN on the committed tree, the capture pair Stage 8 owed is TAKEN, and NOTHING is merged.)**

**[SAME SUPERSESSION -- this paragraph describes the tree AT `9cfd0a0`, before the merge] WHERE THE WORK ACTUALLY STANDS NOW (2026-10-22, every number re-taken at this close, `logs/g2h_t10_gitstate.txt` +
`logs/g2h_t25_exits.txt` + `logs/g2h_t13_npais_rung.txt`).** HEAD = **the newest commit on `p4.9/typescript7-strict`**
(read it with `git rev-parse --short HEAD`; the newest one that IS stable history is `9cfd0a0`, the capture-pair
commit). **RUNG (1) = 9 commits `500467a .. 9cfd0a0`**: the flag ON in both projects (knowingly RED), clusters 12
(`HelpPage.vue`), 13 (`session.ts`), 14 (`router/index.ts`), 15 (`vite.config.ts`), 16 (the two test files, typecheck
GREEN), 17 (the needle re-point in `session.ts`'s comment), the `no-explicit-any` REASON block rewrite, and the
capture pair. Rung diff `cdf6e4a..HEAD`: **11 files, +115 / -16** (`git diff --shortstat`). Typecheck arc **8 -> 6 ->
4 -> 3 -> 2 -> 0** out of `logs/g2h_t1_tc.txt` .. `logs/g2h_t6_tc.txt`; five gates **0 / 0 errors 0 warnings (39 B) /
0 / 0 / 0 = 29 files / 544 tests** on the committed tree (`logs/g2h_t25_*`, re-taken after the A/B too in
`logs/g2h_t11_*`); dist link **`fa313974... -> bc5ec599...`** with its A/B both ways, written in `P4-LOG.md` sec 5.
**`git ls-files` = 323** (314+2 `i/lf w/lf` = 316, +4 `i/lf w/crlf` + 2 `-text` + 1 `i/none`; the two capture files
arrived at `9cfd0a0`), **`master..HEAD` = 26**, **`v0.2.1..HEAD` = 149**, **`v0.3.0-frontend-split..HEAD` = 30**,
**`3b9cc0d..HEAD` = 26**, `git describe --tags HEAD` = `v0.3.0-frontend-split-30-g<HEAD>`, `git tag -l` = **11** and
the tag still on `bb0e4c3` alone, `git remote -v` empty. **NOTHING IS MERGED YET.**
**WHAT THE THREE PARAGRAPHS BELOW THIS ONE SUPERSEDE, named rather than quietly retyped (G40).** The "WHERE THE WORK
ACTUALLY STANDS, written AFTER the docs close landed" paragraph and the `REMAINING` item (1) under it describe the
tree AT `2a412dd` / `cdf6e4a` and are KEPT as what was true then: the 15 / 138 / 19 counts, `git ls-files` **321**,
"Stage 8's code = 14 commits", dist tip `fa313974...`, item (1)'s "NOT yet done", and item (1)'s **7 errors /
5 non-test** split. THE CORRECTION THAT CAME OUT OF DOING IT: **7 was the `tsconfig.app.json` reading ALONE**
(`logs/g2h_t0_flag_apponly.txt`, exit 2); with the flag in BOTH projects the reading is **8 errors, 6 non-test**
(`logs/g2h_t1_tc.txt`), the extra site being **`vite.config.ts:10`** in `tsconfig.node.json`
(`logs/g2h_t0_node_flags.txt`) -- which is why the rung carried FOUR non-test clusters where this plan named three.

**[SUPERSEDED BY THE BLOCK ABOVE IT -- kept as the record of what was true at the `P4.9-stage8` DOCS CLOSE, G40] RESUME-HERE (written 2026-10-22 at the `P4.9-stage8` DOCS CLOSE**: Stage 8's FOURTEEN commits ARE IN on `p4.9/typescript7-strict`, the typecheck gate is GREEN at 0 errors, all five gates are green, and NOTHING is in flight: `git status --porcelain` IS EMPTY.)**

**[SAME SUPERSESSION -- this paragraph describes the tree AT `2a412dd`] WHERE THE WORK ACTUALLY STANDS, written AFTER that docs close landed (2026-10-22, `logs/g2h_s1_gitstate.txt` +
`logs/g2h_s2_gitstate.txt`), so a resuming session reads four lines instead of digging.** HEAD = **the newest DOCS commit
on `p4.9/typescript7-strict`** (read it with `git rev-parse --short HEAD` -- writing this close's own hash here is what
changes it, so it is not written; the last one that IS stable history is `2a412dd`, the `P4.9-stage8` docs close, and the
gate family taken after it is `logs/g2h_s2_*`: typecheck 0 errors / lint 0 with **39 B** / format 0 / build 0 / test 0 =
**29 files / 544 tests**, dist tip **UNCHANGED** at `fa313974...`). `git status --porcelain` = **0 lines**; Stage 8's code =
**14 commits `9af573f` .. `e9b4bc9`** (`git rev-list --count 3b9cc0d..e9b4bc9` = 14, and `git rev-list --count e9b4bc9..HEAD`
counts the docs closes -- re-read it, never inherit it, G40); **`master..HEAD` is 15 at `2a412dd` and every docs close after
it adds one -- NOTHING IS MERGED YET**; `v0.2.1..HEAD` = **138 at `2a412dd`**; `v0.3.0-frontend-split..HEAD` = **19 at
`2a412dd`**; `git ls-files` = **321**; `git tag -l` = **11**, the tag still on `bb0e4c3` alone.
**DONE:** TS 7.0.2 (`@typescript/native`) next to `typescript = npm:@typescript/typescript6@6.0.2`; `noUncheckedIndexedAccess`
+ `exactOptionalPropertyTypes` in both tsconfig projects; 67 typecheck errors -> **0**; lint 0 errors / 0 warnings at all 15
commits; 29 test files / 544 tests throughout; `no-explicit-any`'s REASON block rewritten; dist link
`8b724697... -> fa313974...` recorded in `P4-LOG.md` sec 5; the whole stage recorded in `P4-LOG.md` sec 1 + sec 5,
`HANDOFF.md` sec 0.1 / 0.2 / 0.3, `PHASE_RECORDS.md` sec 2.11, `MASTER_PLAN.md` sec 2.2 / sec 8.4.
**REMAINING, in the user's own answered order (1) -> (2) -> (3), then the two deferred asks:**
**(1) `noPropertyAccessFromIndexSignature` ON** -- answered "Yes", **DONE 2026-10-22, 8 commits + 1 pair commit**
(`500467a` the flag, knowingly RED and saying so -> `ff842fe` c12 `src/views/HelpPage.vue` 2 errors -> `30a4530` c13
`src/stores/session.ts` 2 -> `2734d6c` c14 `src/router/index.ts` 1 -> `fa33b34` c15 `vite.config.ts` 1 -> `73cac90`
c16 `src/features/tree/treeOps.test.ts` + `src/stores/treeStore.test.ts` 2, typecheck GREEN -> `d0e0ebe` c17, the
comment c13 wrote re-pointed because it spelled the `: any` literal the Stage-6 sweep counts (G36 re-hit: the count
moved 6 -> 7 and back) -> `7de6b06`, the `no-explicit-any` REASON block rewritten to say three flags are ON and to
carry the 7-vs-8 reading -> `9cfd0a0`, the capture pair Stage 8 owed). Five gates NO PIPES after EVERY one
(`logs/g2h_t1_*` .. `logs/g2h_t7_*`, `logs/g2h_t20..t25_*`); the dist link measured FROM `frontend/notenode-app` when
the build went green, with the A/B both ways and three `sha256sum -c` 7/7 re-checks (`logs/g2h_t7_g51.txt`,
`logs/g2h_t8_abA_g51.txt`, `logs/g2h_t9_abB_g51.txt`); it rode NO merge commit (D18) and no merge rode it. Two things
it recorded and did NOT fix (D18): `HelpPage.vue:32`'s `as string | undefined` cast (vue-router 5.4.0's `parseQuery`
gives a plain string for `?redirect=a` and an ARRAY for a repeated key -- measured in
`node_modules/vue-router/dist/vue-router.esm-browser.js:1693-1707`, left exactly as shipped), and the fact that the
c13 comment inflated the `": any"` sweep. **Its own measurement corrected the plan: 8 errors / 6 non-test, not 7 / 5**
(see the supersession paragraph above). **(2) THE MERGE** -- answered "Yes", **DONE 2026-10-22**: merge commit **`81c5abb`** (`--no-ff`, parents `3b9cc0d` + `f0e80c8`) + post-merge pair commit **`924b77e`**. Stage 7's order was followed exactly: docs sign-off
-> `git merge-tree --write-tree --messages master p4.9/typescript7-strict` -> `git checkout master && git merge --no-ff`
(message written FIRST in `logs/`, ASCII 0, `head -1`'d, G43) -> `git diff --stat master p4.9/typescript7-strict` = 0 bytes
(G25) + `git ls-files --eol` -> every gate on the MERGED tree -> ONE post-merge capture pair (`logs/msg_*`, token per
`P4-PLAN` sec F.3, never printed; `SHAPE_LABEL=... scripts/shapes.sh --token ... --save` + `scripts/smoke.sh --save` then
rename) read against `379b26a`'s pair with `git diff --no-index` (G55 / G56) -> committed-tree gates -> its docs close.
**(3) THE TAG** -- answered "Yes", LAST, annotated, ON the merge commit `81c5abb`, **NOT YET CREATED: its NAME is the one thing the answer never named, so the NAME is ASKED (one word closes it) and the tag is created only after that answer**, never ahead of the merge, never on a docs commit.
**STILL ASKED, DEFERRED, DO NOT ANSWER THEM YOURSELF:** Stage 8's **browser check** (six non-test runtime files changed;
`treeStore.insertNode` now throws; `useHistoryPanel.loadHistory` now returns on an empty selection) -- its **capture pair is
NO LONGER OWED** (taken for the rung at `9cfd0a0` and again post-merge at `924b77e`) -- **Vite is UP now, LISTENing on
:5173 as pid 25184 (`logs/g2h_u1_stack.txt`, `logs/g2h_v2_stack.txt`), so the browser rung CAN run; the numbered items are
asked in `PHASE_RECORDS.md` sec 2.13 and ONLY the user answers them, never this writing** -- and **whether the TS 7 install findings become G57+** (recorded in `P4-LOG.md` sec 1 / sec 5 and
`PHASE_RECORDS.md` sec 2.11; **G1-G56 stands**). **NEVER** restart backend **14844** :8085, never touch node
`c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`, never `setup/dumps/` (G7), never
install without asking (G30), never amend a committed message (G40 / G43). Then **P5**, unstarted, owning **D-28** and
**D-29**.

**WHAT THIS CLOSE SUPERSEDES IN THE STAGE 7 TAG-CLOSE TEXT BELOW, named line by line rather than quietly retyped (G40).**
Three statements below are now FALSE and stay where they were written so a reader can see what was true when: (a) the
opening words "Stage 8 (`p4.9/typescript7-strict`) ... is UNSTARTED" -- Stage 8 ran and is committed;
(b) NEXT-list item 2's "the Vite-stop answer is NOT [given], and G30 makes it a prerequisite of the install" -- the answer
was never given as a word because **the tree answered it**: `9af573f` records that Vite was ALREADY down before any
install ran (netstat: nothing LISTENING on :5173, pid 18096 gone, three `curl` probes answering `000` with exit 7), so
nothing was stopped, killed or restarted and G30 was satisfied by measurement, not by a licence; (c) the "STAGE 8's
INSTALL QUESTION IS ANSWERED ... TS 5.9.3 -> 7.0.2" paragraph's future tense -- it is executed, and `npm view typescript
version` = 7.0.2 was re-read rather than inherited. Everything else below (the merge, its proof, the pair, the gate
families, the four answers, the STANDING RULES) is still TRUE and is UNCHANGED.

**STATE AT THIS CLOSE, every number re-taken and none inherited (G40).** Branch **`p4.9/typescript7-strict`**, cut from
`master`'s tip `3b9cc0d` (`git merge-base master HEAD` = `3b9cc0d`); **14 CODE commits** run `3b9cc0d -> e9b4bc9`
(`git rev-list --count 3b9cc0d..e9b4bc9` = **14**, `logs/g2h_r17_gitstate.txt`), whole-branch diff **24 files,
+818 / -283**; this docs commit is the fifteenth on the branch, and a docs commit cannot count itself so every number
below is the reading taken BEFORE it was staged and is re-taken after it into `logs/g2h_s1_*` (G40).
`git rev-list --count v0.2.1..HEAD` = **137** (138 after this commit); `git log --oneline
v0.3.0-frontend-split..HEAD` = **18** (19 after this commit);
`git describe --tags HEAD` = `v0.3.0-frontend-split-18-ge9b4bc9`; `git tag -l` = **11**, newest still
`v0.3.0-frontend-split`, still ON `bb0e4c3` and on nothing else -- **Stage 8 created no tag and moved none**;
`master` has NOT absorbed Stage 8 yet (`git rev-list --count master..HEAD` = **14** code commits measured at the Stage 8
code close, **15** including this docs commit);
`git ls-files` = **321** with the unchanged EOL shape (314 `i/lf w/lf` + 4 `i/lf w/crlf` + 2 `-text` + 1 `i/none`);
`git remote -v` still empty, nothing has ever been pushed. Gates re-taken BY this close, no pipes from
`frontend/notenode-app` (G39, `logs/g2h_recheck_tc.txt` / `_lint.txt` / `_fmt.txt` / `_build.txt` / `_test.txt`, exit 0
each): **0 typecheck errors / 0 lint errors 0 warnings (39 B = the npm header only) / 0 format:check / 0 build / 0 test =
29 files / 544 tests**. dist tip re-taken FROM `frontend/notenode-app`: **the number `P4-LOG.md` sec 5 now carries for
`P4.9-stage8`** (G42: read it from the log's chain, never copied twice into a doc). Stack re-read
(`logs/g2h_r17_stack.txt`): postgres **7460** - minio **3916** - keycloak **17300** - **backend 14844 :8085 UNCHANGED,
NEVER restart it** - :8080 foreign **22804** left alone - **Vite DOWN: nothing LISTENING on :5173**, which is why Stage 8
owes a browser check it could not run. `npm audit` re-taken after the lockfile rewrite: **1 high** (`--omit=dev`) /
**7 high** (full), NOTHING fixed.

**WHAT Stage 8 IS, in one line, and what it ANSWERED.** `p4.9/typescript7-strict`: TypeScript **7.0.2 installed
side-by-side with the TS 6 API** (`@typescript/native` = `npm:typescript@7.0.2`, `typescript` =
`npm:@typescript/typescript6@6.0.2` -- TS 7.0 ships no API, and `vue-tsc` + `typescript-eslint` need one), plus
`noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` in BOTH tsconfig projects (67 errors -> **0**, eleven fix
clusters), plus `no-explicit-any`'s REASON block rewritten in `eslint.config.mjs`. Full record: `P4-LOG.md` sec 1's
`P4.9-stage8` row and sec 5's `P4.9-stage8` paragraph; `PHASE_RECORDS.md` sec 2.11.

**WHAT IS OPEN NOW, in the user's own order (three answers GIVEN 2026-10-22, execution owed; two left ASKED).**
1. **ANSWERED "Yes" -- the Stage 8 docs close: THIS COMMIT.** Docs-only, staging exactly `docs/P4-LOG.md`,
   `docs/P4-PLAN.md`, `docs/HANDOFF.md`, `docs/PHASE_RECORDS.md`, `docs/MASTER_PLAN.md`; it takes no pair, no browser
   check, no chain line and no A/B (G44) and adds no tracked file (`git ls-files` stays **321**).
2. **ANSWERED "Yes" -- `noPropertyAccessFromIndexSignature` goes ON.** NOT executed by this commit: it is the next rung,
   its own flag commit (knowingly RED) and its own fix clusters, measured against the reading already on disk
   (`logs/g2h_q5_flag_npais.txt`: **7** errors, **5** non-test = `src/views/HelpPage.vue:20` and `:32`,
   `src/stores/session.ts:4` and `:12`, `src/router/index.ts:47`; **2** test = `src/features/tree/treeOps.test.ts:330`,
   `src/stores/treeStore.test.ts:507`). It must NOT ride inside a merge commit (D18).
3. **ANSWERED "Yes" -- Stage 8 merges into `master` AND a tag is owed.** Run in Stage 7's order, not re-ordered: docs
   sign-off -> `git merge-tree --write-tree --messages master p4.9/typescript7-strict` dry run ->
   `git checkout master && git merge --no-ff` -> the G25 proof (`git diff --stat master p4.9/typescript7-strict` =
   0 bytes) -> every gate re-taken on the merged tree -> the post-merge capture pair diffed against `379b26a`'s with
   `git diff --no-index` (G55 / G56) -> the committed-tree gates -> its docs close -> **only then** the tag, annotated,
   ON the merge commit (the pattern that produced `v0.3.0-frontend-split`: never created ahead of the answer).
4. **STILL ASKED, deferred past this close: Stage 8's browser check and its capture pair.** Six non-test runtime files
   changed, two with behaviour that changes on a path no test reaches (`treeStore.insertNode` now THROWS, `useHistoryPanel.loadHistory`
   now RETURNS on an empty selection), no pair since `379b26a`, and the browser rung cannot run while nothing LISTENs on
   :5173. **Vite is not started by this writing** -- starting it is the user's call, never a process action taken here.
5. **STILL ASKED, deferred: whether the Stage 8 install findings become gotchas G57+** -- TS 7.0 ships no API (`vue-tsc`
   `ERR_PACKAGE_PATH_NOT_EXPORTED` on `typescript/lib/tsc`); `typescript-eslint` refuses TS 7.0 outright (peer
   `>=4.8.4 <6.1.0`); the npm-alias recipe is the fix; `@typescript/typescript6@6.0.2` reports Version 6.0.3;
   `@parcel/watcher@2.6.0`'s `node-gyp rebuild` postinstall NOT run and NOT approved. Recorded in `P4-LOG.md` sec 1 /
   sec 5 and `PHASE_RECORDS.md` sec 2.11 in the meantime; **G1-G56 stands** until the answer.
6. **STILL OPEN OUTSIDE P4, unchanged by any of this:** **P5** (unstarted -- it owns candidates **D-28** and **D-29**; P5
   cannot start before P4 is merged, which it is), `npm audit` (1 high / 7 high), **R1** OWASP gate 1 (`NVD_API_KEY`,
   never a keyless download), backend **D3 / D6 / D11**, `SECRETS.md` sec 2 rotation, **R5** remote, **R6** the dumps, and
   P4's named evidence gaps (Stage 6's batch rung, item 35 of that batch).

**HOW THIS BLOCK WAS EDITED, named rather than pretending it was written fresh:** the merge + pair close's block (the one
that ended with the tag UNASKED) was EDITED IN PLACE by the tag close instead of being replaced, because only its tag-
facing sentences went stale. Its pre-edit text is byte-recoverable at `git show db80ca5:docs/P4-PLAN.md`; every sentence
this close DELETED or CHANGED is named where it stood, and the DONE narration it carried (the dry run, the merge proof,
the pair reading, the gate families, the stack) is UNCHANGED because none of it went false -- with ONE phrase named as
belonging to the EARLIER close's state rather than to now: "the four unanswered asks" inside the WHAT-STAGE-7-HAS-DONE
paragraph was true when it was written and is superseded by the ANSWERS paragraph further down this block.

**STATE, every number re-taken at this close and none copied from a doc (G40).** Branch **`master`**; HEAD = this close's
DOCS commit (read it with `git rev-parse --short HEAD` -- writing the hash here is what changes it, so it is not
written). Under it sits **`379b26a`** = the post-merge CAPTURE PAIR commit (2 files, +49) and under that **`bb0e4c3`** =
the `--no-ff` **MERGE** of `p4/split-browse`, two parents read from `git log -1 --format='%H %P'` at the merge close:
`f1c163db9f41d53af8effd0104dc88c702c85877` (the `master` side, the P3 merge era tip) and `35a74376...` (the Stage 6 docs
close, the branch tip). `git rev-list --count v0.2.1..HEAD` = **120** measured AT the pair commit
(`logs/g2h_p2_commit_proof.txt`; 119 at the merge, +1 for `379b26a`) and **121 measured AFTER the post-merge docs commit
`db80ca5`** (`logs/g2h_p3_commit_proof.txt`) -- re-read the number at every close, never inherit it (G40). `git ls-files` = **321** (319 -> 321 by exactly the two capture paths) with the EOL shape
**314 `i/lf w/lf` + 4 `i/lf w/crlf` (pinned `attr text eol=crlf`) + 2 `-text` + 1 `i/none` = 321** and BOTH capture files
`i/lf w/lf` (`logs/g2h_p2_commit_proof.txt`). `git rev-list --count master..p4/split-browse` = **0** -- the branch is
fully contained and is NOT deleted, deleted branches are not this project's habit (`HANDOFF` sec 0.1). `git tag -l`
answers **11** since 2026-10-22, newest **`v0.3.0-frontend-split`**: the ANNOTATED tag the user was ASKED about and
answered ("Tag it"), created as `git tag -a -F logs/msg_v030_tag.txt v0.3.0-frontend-split bb0e4c3` -- tag object
`0da9dc6`, peeled to commit `bb0e4c3cbcf67b8079b12d56a2f25f061c658130` (ON the MERGE commit, NOT on the pair `379b26a`,
NOT on the docs close `db80ca5`), `git describe --tags HEAD` = `v0.3.0-frontend-split-2-gdb80ca5` at the moment of
creation, and `git log --oneline v0.3.0-frontend-split..master` answering **2** then (`logs/g2h_p4_tag.txt`) -- that pair
of commands, RE-READ and never inherited, is how post-tag work is counted from now on (G40).
`git remote -v` still empty, nothing has ever been pushed. The dist chain tip is READ from `P4-LOG.md` sec 5 (G42), never
copied from a shell into a doc.

**WHAT THE MERGE DID, AND THE PROOF (records `logs/g2h_o_*`).** Dry run first: `git merge-tree --write-tree --messages
master p4/split-browse` -> tree **`1af8b2a26efcd0e521731af0398f2e3398e7262b`**, exit **0**, NO conflict message
(`logs/g2h_o_merge_tree.txt`). Then `git checkout master` (exit 0, `logs/g2h_o_checkout_master.txt`) and
`git merge --no-ff p4/split-browse -F logs/msg_p4merge.txt` (exit **0**, message ~85 lines written FIRST in `logs/`, ASCII
0, `head -1`'d before use, G43; `logs/g2h_o_merge.txt`). **THE PROOF IS MET: `git diff --stat master p4/split-browse` =
EMPTY, 0 bytes** -- merge tree == branch tree (G25) -- with `git status` clean and `git ls-files --eol` at the same shape
as on the branch (`logs/g2h_o_proof.txt`, `logs/g2h_m3_eol.txt`). `npm audit` was NOT re-run by the merge and no install
happened, so G30 never triggered.

**THE POST-MERGE CAPTURE PAIR (`379b26a`), AND WHAT IT ACTUALLY READ.** Fresh `client_credentials` token per sec F.3
(`wc -c /tmp/access_token` = **1 344 B**, the secret and the token never printed and never written to a log or a capture
file). `SHAPE_LABEL=p4.merge-bearer scripts/shapes.sh --token ... --save` exit **0** ->
`docs/baseline/auth-shapes-20261022-p4.merge-bearer.txt` (**1 963 B**); `scripts/smoke.sh --save` exit **0** ->
`docs/baseline/smoke-20261022.txt` renamed to `docs/baseline/smoke-20261022-p4.merge-anonymous.txt` (**492 B**). Read
against **`060f6a2`**'s pair with `git diff --no-index` (G55): **BOTH halves exit 1 with exactly ONE hunk
(`@@ -1,4 +1,4 @@`) and the HEADER LINE ONLY** -- changed content lines 1 removed + 1 added in each half -- all **11**
anonymous GETs still **401**. `scripts/smoke.sh`'s own exit is 0; the exit 1 belongs to the DIFF (named, because "the
anonymous half is exit 1" is a sentence about the reading, not about the probe). **NO probe row moved, so NOTHING is
DATA (G27)**: `/notenodes/active` 200 / 806 B / `d64c77536397254d`, `/notes/sorted` 200 / 1 807 B / `61dbe4264159b6a0`,
`/attachments/list` 200 / 677 B / `3b0e38f9b6a3f912` -- the three rows `060f6a2` recorded as MOVED by Stage 6's walk are
STABLE here -- `/check-auth` 401 / 52 B / `d2e8196e8cd1a875`, both ZERO-uuid ghosts 200 / 2 B, `/attachments/download/
{ZERO}` 404 / 35 B, `/this-route-does-not-exist` 404 / 109 B. **BOTH PROTECTED FIXTURES INTACT** (G7):
`/notes/parent/c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` 200 / 217 B / `219af245476f2fe0` and
`/notesHistory/dba2c8c7-367e-4f2e-89e0-5cadc7988825` 200 / 963 B / 9 keys / `3333fe863490ae5d`, byte-identical to the
same rows in `060f6a2`'s capture. Diff logs `logs/g2h_p_pair_diff_shapes.txt` / `logs/g2h_p_pair_diff_smoke.txt`
(annotated) + `logs/g2h_p_pair_diff_shapes_raw.txt` / `logs/g2h_p_pair_diff_smoke_raw.txt` (diff output only, which is
what the hunk and changed-line counts are taken from) + `logs/g2h_p_pair_fixtures.txt`. **G55 RE-DEMONSTRATED:** on the
same two files plain `diff` answers **0** hunks and prints the `1c1` shape
(`logs/g2h_p_pair_diff_shapes_plandiff.txt`). **ONE MEASUREMENT DEFECT OF THIS CLOSE KEPT ON THE RECORD, not quietly
redone (G53 applied to a measurement):** the first changed-line count was taken over the ANNOTATED diff log and counted
that file's own echo lines -- it answered **6 / 5** where the raw diff output answers **2 / 2**; the wrong reading stays in
`logs/g2h_p_pair_fixtures.txt` with the clean re-take appended under it. **A DIRECT `GET :8085/check-auth` WITH THE FRESH
BEARER TOKEN ANSWERS 401** -- that is this endpoint's shipped reading in every capture since the D-24-era note, NOT a
token failure: the other ten authenticated probes answer 200 (eight) or 404 (two) with bodies.

**ITEM 35 OF THE STAGE 6 BATCH IS STILL UNANSWERED, and this pair does not answer it.** What the pair settles is the DATA
side only: nothing moved between `060f6a2` and `379b26a`. G56's limit is exactly why that is not an answer to the
question: `scripts/shapes.sh` masks every timestamp to `TS` before hashing, so a capture proves what CHANGED (row sets,
byte lengths, canonical hashes, both fixtures) and never that a save was or was not ISSUED -- a save of identical
content, or a write then a delete, reads exactly like nothing happened. No candidate, no phase and no fix is opened off
this pair; "what did the batch write" stays the user's.

**GATES AND GREPS ON THE MERGED AND COMMITTED TREES, NO PIPES, from `frontend/notenode-app` (G39).** Merged tree (the
merge close, `logs/g2h_p_*`, exits in `logs/g2h_p_exits.txt`): **0 / 0 errors 0 warnings (39 B = the npm header only) / 0
/ 0 / 0 = 29 files / 544 tests**, manifest `logs/dist_manifest_p4_merge.txt` re-checked **7/7 OK** with `sha256sum -c` run
FROM `frontend/notenode-app` (`logs/g2h_p_g51.txt`, G51). COMMITTED tree, after `379b26a` (this close,
`logs/g2h_p2_tc.txt` / `_lint.txt` (**39 B**) / `_fmt.txt` / `_build.txt` / `_test.txt`, exits in `logs/g2h_p2_exits.txt`
= **0 / 0 / 0 / 0 / 0 = 29 files / 544 tests**). **dist tip UNCHANGED** at the number `P4-LOG.md` sec 5 carries for
`889189d`, re-taken FROM `frontend/notenode-app` as `sha256sum < logs/dist_manifest_p4_paircommit.txt`
(`logs/g2h_p2_disttip.txt`), that manifest **byte-identical** to `logs/dist_manifest_p4_merge.txt` (`git diff
--no-index` exit 0) and re-checked **7/7 OK** (`logs/g2h_p2_g51.txt`, exit 0, G51) -- so `bb0e4c3` and `379b26a` each owe
**NO chain line**: the merge reproduces the branch tip exactly (G25) and the pair commit stages two `docs/baseline/`
captures, which reach no request path and no bundled file (G44). Greps were NOT re-swept by this close (no source file
moved since `889189d`; the readings stand from `logs/g2h_n_greps.txt`, quoted in sec A).

**STACK (`scripts/stack.sh status` + FIVE probes, re-read at this close, `logs/g2h_p_pair_stack.txt` /
`logs/g2h_p_pair_stack_probes.txt`):** postgres **7460** - minio **3916** - keycloak **17300** - **backend 14844 :8085,
UNCHANGED, NEVER restart it** - **Vite 18096 :5173**, the SAME pid the merge close recorded (named either way, no pid
written here is a handle, G40) - :8080 foreign **22804** left alone (G3). Probes: `GET :5173/` **200 WITHOUT** `Accept:
application/json` and **404 WITH** it on `localhost` AND `[::1]` (the header decides, not which process answers);
`GET :5173/api/check-auth` with that header **401**; direct `GET :8085/check-auth` **401**; and the pair's own bearer
probe of both fixture paths 200 while the anonymous smoke run answers 401 for all eleven -- both fixtures still closed to
anonymous reads and NEITHER deleted (G7 / G18 / G44). Nothing was killed, nothing restarted, nothing installed (G30).

**WHAT STAGE 7 HAS DONE, in the order it actually ran (named, not tidied).** `sec E.3` lists the phase docs commit
FIRST, and that item was satisfied by the **Stage 6 close `35a7437`** (it re-wrote this file's resume block, `HANDOFF`
sec 0.1 / 0.2, `P4-LOG` sec 1 / sec 5, `PHASE_RECORDS` sec 2.8, `MASTER_PLAN` sec 8.4) -- which is why the dry run could
follow it. Then: the dry run -> the merge `bb0e4c3` -> the proof -> the post-merge gate family `logs/g2h_p_*` -> the
post-merge capture pair + its pair commit `379b26a` + the committed-tree gates `logs/g2h_p2_*` -> **this post-merge DOCS
commit**, which `sec E.3` did not name and which this writing adds: the merge, the pair and the four unanswered asks have
to be recorded somewhere, and a docs commit takes no pair, no browser check and no chain line. **`README.md` is NOT
touched** (`grep -c 'G[0-9]' README.md` answers 0) and NO new gotcha is issued by this close: G55 / G56 did all the work
here and were already issued.

**NEXT, in this fixed order (`MASTER_PLAN` sec 8.2 / sec E.3 -- do not reorder).**
1. **THE TAG: ASKED, ANSWERED "Tag it" 2026-10-22, AND CREATED -- on `bb0e4c3`, exactly as this item demanded** (not on
   the pair commit, not on a docs commit). Annotated: tag object `0da9dc6`, message written FIRST in `logs/msg_v030_tag.txt`
   (49 lines, `LC_ALL=C grep -c '[^ -~]'` = 0, `head -1`'d before use, G43), proof in `logs/g2h_p4_tag.txt`. Its message
   names what is OPEN -- R1 OWASP gate 1 / `NVD_API_KEY`, D3 / D6 / D11, `SECRETS.md` sec 2 rotation, `P4.9`, P5 unstarted,
   the Stage 6 evidence gaps and item 35 -- and names the two candidates the answers OPENED (D-28, P5; D-29, cleanup) and
   the one they CLOSED (D-14 as a whole). Post-tag work counts as `git log --oneline v0.3.0-frontend-split..master`.
2. **Stage 8** -- `p4.9/typescript7-strict`, its OWN branch cut from `master` AFTER the tag close: TS 5.9.3 -> 7 plus the
   strictness `strict` does not cover, one commit per file cluster, `npm run lint` stays 0 / 0 (sec E.4). **The install
   answer is given ("Yes", 2026-10-22); the Vite-stop answer is NOT, and G30 makes it a prerequisite of the install.**
   **SUPERSEDED BY EXECUTION 2026-10-22 (G40 -- this row is kept as it was written, and the sentence above is the sentence
   that went false): Stage 8 IS COMMITTED, 14 commits `9af573f` .. `e9b4bc9`, and the Vite-stop prerequisite was met by
   the tree rather than by stopping anything (Vite was already down before the install, `9af573f`'s netstat + three
   `curl` probes answering `000` / exit 7). Records: the resume block, `P4-LOG.md` sec 1's `P4.9-stage8` row.**
3. The three asks the Stage 6 batch did not answer: **ASKED one at a time, and ANSWERED 2026-10-22** -- the verbatim
   answers are the paragraph below and the records are `P4-LOG.md` sec 4 + `HANDOFF` sec 0.2. No Stage 8 commit may act on
   any of them without quoting the ruling it is acting on (D18).

**DO NOT RE-ASK:** D-5, D-13, D-15, D-16, D19-D27, D-17 (answered: option (c); its chrome half is COMMITTED at
`2007a20`), the `client.test.ts` COUNTING question (option 2, executed as `b25c536`), every budget question, the
`q-select` DECISION, the `:5173` two-holders question (closed: "There are no 2 vite processes, don't worry"), restarting
the stack, the A vs A2 docs shape, the `D-18` rulings, the G55 / G56 issuing (answered "A", they are ISSUED in `HANDOFF`
sec 1, **G1-G56**), the browser checks of `2a` / `2b` / `2c` / `2g` / `2d+2e+2f` / `2h` / `chrome` / `glob` / `d18`,
`P4.7` cells 2-7, the Stage 6 walk steps 1-22, the keyboard cells, the q-select cells, the eight itemised versions and
the **35-item batch as a whole** (answered "Everything is ok, move on" -- the batch rung, named), and the four 2026-10-22
answers (the tag -> created on `bb0e4c3`; `dateUtils.ts` -> candidate D-28 in P5; `HistoryDialog.vue`'s uncalled
`formatShortDate` -> cleanup candidate D-29; **D-14 closed as a whole**). Also closed by this close, so do not re-measure
it blind: the dry run, the merge, the merge proof and the merged-tree gate family `logs/g2h_p_*`, the pair and its diff
readings, and the gate families `logs/g2h_p2_*` / `logs/g2h_p3_*`.
**EVERY ONE OF THE FOUR IS ANSWERED SINCE 2026-10-22, so NONE of them is an open ask any more** -- the answers verbatim,
and what each one DID: (1) the tag `v0.3.0-frontend-split` on `bb0e4c3`: **"Tag it"** -> CREATED, annotated, on the merge
commit. (2) `src/utils/dateUtils.ts`'s `formatShortDate` previous-day shift (a naive local timestamp pushed through UTC
before cutting at the date; measured `2025-04-01T00:30:00.085548` prints `2025-03-31` on this +0200 box; BOTH notes tables
print through it): **"P5"** -> it IS a candidate now, id **D-28**, phase **P5** -- not P4.9, not a Stage 8 side effect,
and not a fix riding any refactor (D18). (3) `HistoryDialog.vue`'s own `formatShortDate` -- uncalled by its own markup
(line 44 calls `formatDetailDate`), still declared (line 139) and still returned (line 217), 3 occurrences: **"Cleanup"**
-> it is candidate **D-29**, a cleanup, and "cleanup" is NOT a licence to drop it inside someone else's commit: its own
commit or nothing (D18). (4) candidate **D-14**: **"Yes"** -> **CLOSED AS A WHOLE**, not only its history half (the half
`889189d` closed by putting a real `<q-td>` in the slot, the rest closed by the user's answer). **WHAT IS STILL AN ASK,
unchanged by any of this:** whether to act on `npm audit` at all (1 high `--omit=dev` / 7 high, `follow-redirects` 1.16.0
-- a fix touches `package-lock.json`, which the P4 scope proof forbids). **STAGE 8's INSTALL QUESTION IS ANSWERED
2026-10-22: "Yes"** -- `npm install` on the new branch `p4.9/typescript7-strict` may touch `package.json` +
`package-lock.json`, TS 5.9.3 -> **7.0.2**, and `npm view typescript version` answering **7.0.2** (with `npm view
typescript dist-tags` answering `latest = 7.0.2`, `rc = 7.0.1-rc`, `next = 7.1.0-dev.20261022.1`) is the re-read that keeps
the plan's target number from being inherited (G40). The P4 scope proof no longer binds it because Stage 8 is NOT the P4
branch. **G30 still binds the ORDER, and it is a process action, so it stays ASKED: Vite must be stopped BEFORE any
`npm install` and re-probed after it** (`GET :5173/` 200 without `Accept: application/json`, `/api/check-auth` 401 with it)
-- an install answer is not a licence to kill a process. `npm audit` (1 high / 7 high) is still its own separate question
and this answer fixes nothing of it.
**RECORDED, NOT ASKED:** does the sidebar drag have ANY caller (`sidebarWidth` / `startResize` / `onResize` / `stopResize`
answer 0 in both layouts and in `BrowseChrome.vue`); the four superseded committed-message numbers (`889189d`'s
"722 -> 815" and "+138 / -1" answer 816 and +139 / -1; `b25c536`'s "19 imports stay"; `f15a189`'s wording defect) --
**no committed message is ever amended** (G40 / G43); the changed-line-count defect of this pair close named above;
`npm audit` at both scopes (1 high / 7 high) measured at the Stage 6 close and NOT fixed, because a fix touches
`package-lock.json`, which the scope proof forbids -- that too is a decision to ASK for, not one to take.
**STANDING RULES:** ASCII only in what is written and in commit messages (`LC_ALL=C grep -c '[^ -~]'` = 0; a MODIFIED
line may carry non-ascii and is then NAMED -- the changed line in this close's smoke half is `scripts/smoke.sh`'s own
header line, which carries two em dashes in every smoke capture since P0 and is not mine to retype); five gates with NO
PIPES from `frontend/notenode-app` with redirects into `logs/` (G39), re-measured after EACH commit (G40); one capture
pair + one browser check per BATCH, the browser check ASKED as numbered items BEFORE committing (ask, never answer); docs
commits stage ONLY their explicit docs paths and take no pair, no browser check and no chain line; no fix rides a
refactor (D18); dist chain only from `frontend/notenode-app` (G42) with the previous link READ from `P4-LOG.md` sec 5;
`sha256sum -c` run FROM the directory holding `dist`, msys already prints `hash *path`, do NOT sed it (G51); messages
written FIRST in `logs/` then `head -1`'d (G43); G50 / G52 / G54 needle rules and the lineCount trap
(`split('\n').length` answers 251 for a 250-line file and 237 for a 236-line file; `wc -l` / `grep -c ''` is the
reading); pair diffs READ with `git diff --no-index` (G55) and DATA named by byte length + canonical hash because
`shapes.sh` masks timestamps (G56); G44 -- a `docs/`-only or test-only commit reaches no request path, so it owes no
chain line; D24 -- a named exception is offered and REFUSED, a file that would cross 250 lines is split instead; NEVER
restart backend **14844**; NEVER delete node `c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note
`dba2c8c7-367e-4f2e-89e0-5cadc7988825`; NEVER install anything without asking (G30).

**SUPERSESSION, named rather than quietly overwritten.** The resume block this one replaces (the STAGE 6 CLOSE block
written 2026-10-22 at `35a7437`: its STATE / GATES-AND-GREPS / STACK / WHAT-STAGE-6-DELIVERED / WHAT-THE-ANSWER-DID-NOT-
DECIDE paragraphs, its seven-item NEXT list and its DO-NOT-RE-ASK / STILL-ASKED / RECORDED / STANDING-RULES paragraphs)
is DELETED by this writing. It is recoverable VERBATIM at `git show 35a7437:docs/P4-PLAN.md`, its replacement text is
kept in the git-ignored `logs/new_p4plan_resume_block_stage7_20261022.txt` (the file this block was spliced from), and
everything the deleted block described as DONE is already a `P4-LOG.md` sec 1 row (`P4.walk-6`, and the new `P4.merge`
row) plus `PHASE_RECORDS.md` sec 2.7 / 2.8 / 2.9. Nothing binding was deleted: the decisions in sec B, the conventions
in sec D, the gate recipes in sec F, the rulebook in sec R and the remaining steps in sec E are all still here. The
Stage 6 walk's own artifact -- `logs/p4walk_record.txt` -- is UNCHANGED by this close and is still the record of which
rung each cell closed on.

---

## A. Now (re-measured 2026-10-21 at the `P4.collapse-2h` DOCS CLOSE on the COMMITTED tree; greps re-taken at this close)

**RE-MEASURED 2026-10-22 AT THE STAGE 6 CLOSE, on the COMMITTED tree, no pipes (`logs/g2h_n_*`):** five gates **0 / 0
errors 0 warnings (39 B of npm header only) / 0 / 0 / 0 = 29 files / 544 tests**; over-250 non-test still EXACTLY the
two D20 files (`useSearch.ts` 321, `useLayoutPanels.ts` 266); `BrowseView.vue` **173**; `useBrowseComposition.ts` still
**AT 250, 0 headroom**; `HistoryDialog.vue` **236** (`P4.d18`), `useHistory.test.ts` **816**, `src/utils/dateUtils.ts`
**7**; axios `src/api/client.ts:1` only in non-test `src`; `pi pi-` **0**; case-sensitive `primevue` **0** (case-
insensitive **4**, all comments); bare `: any` **6**; the sweep **45 + 24 = 69**; G32 unchanged; scope proof EMPTY
(0 bytes); `npm audit` both scopes **1 high** / **7 high**, nothing fixed. **WHICH ROWS BELOW ARE STALE (G40, named not
quietly kept):** the Stack row (backend is **14844**, not 14436; Vite is a fresh pid at every read, re-read
`scripts/stack.sh status`), the Gates row (it stops at 540 tests and says `npm audit` was not re-run - both audits HAVE
now been re-run at the Stage 6 close, `logs/g2h_n_audit_prod.txt` / `logs/g2h_n_audit_all.txt`), and the `HistoryDialog.vue`
**192** in the "Homes already built" list below (it is **236** since `889189d`). Everything else in the table was
re-taken or is unchanged.

**RE-MEASURED 2026-10-22 AT THE STAGE 7 MERGE + PAIR CLOSE.** The gate family moved twice and both readings agree: the
MERGED tree (`bb0e4c3`, `logs/g2h_p_*`, exits `logs/g2h_p_exits.txt`) and the COMMITTED tree after the pair commit
`379b26a` (`logs/g2h_p2_*`, exits `logs/g2h_p2_exits.txt`) both answer **0 / 0 errors 0 warnings (39 B of npm header only)
/ 0 / 0 / 0 = 29 files / 544 tests**. **Greps were NOT re-swept by this close and the readings above stand as measured at
the Stage 6 close** (G40, named rather than implied): no source file has moved since `889189d` -- the merge brings the
branch's tree across unchanged (`git diff --stat master p4/split-browse` = 0 bytes) and `379b26a` stages two
`docs/baseline/` captures. `git ls-files` is now **321**, not 319, because of exactly those two capture files; the EOL
shape moved 312 -> 314 `i/lf w/lf` with the rest unchanged (`logs/g2h_p2_commit_proof.txt`). The Stack row below is stale
in the same way it was at the last close: re-read `scripts/stack.sh status`, and note this close's read found **Vite
18096 the SAME pid** the merge close recorded (named, not claimed to be permanent).

**RE-MEASURED 2026-10-22 AT THE `P4.9-stage8` DOCS CLOSE, on the COMMITTED tree, no pipes (G39,
`logs/g2h_recheck_tc.txt` / `_lint.txt` / `_fmt.txt` / `_build.txt` / `_test.txt`): 0 / 0 errors 0 warnings (39 B of npm
header only) / 0 / 0 / 0 = 29 files / 544 tests -- the SAME 544 that carried the merge, on a tree where 24 files moved and
the TypeScript line changed twice.** Greps re-taken (`logs/g2h_r14_greps.txt`): over-250 non-test **EXACTLY 2** (`useSearch.ts` 321,
`useLayoutPanels.ts` 266), `useBrowseComposition.ts` **AT 250, 0 headroom**, `BrowseView.vue` **173**, `dateUtils.ts` 11
(was 7), `treeStore.ts` 163, `useHistoryPanel.ts` 209 (was 199), `useAttachments.ts` 161, `useMarkdownEditor.ts` 249,
`useNoteRenameAndMoveDialogs.ts` 241, `HistoryDialog.vue` 236; axios still `src/api/client.ts:1` only in non-test `src`;
`pi pi-` **0**; `: any` **6** (2 comments + 4 needles, **0 type annotations**) / wider any-spelling **11**. `npm audit`
re-taken AFTER the lockfile rewrite this stage caused: **1 high** `--omit=dev` / **7 high** full, nothing fixed. **WHICH
ROWS OF THE TABLE BELOW ARE NOW STALE ON TWO COUNTS EACH (G40, named rather than retyped -- the table is NOT rewritten):**
the **Branch** row (it says `p4/split-browse`; HEAD is on `p4.9/typescript7-strict`, cut from `master`'s `3b9cc0d`), the
**Gates** row (it stops at 544 tests measured pre-Stage-8 and cites `logs/g2h_r_*`, which are the `2h`-era readings), the
**node / npm** row (`typescript` is now an ALIAS -- `npm:@typescript/typescript6@6.0.2`, with `@typescript/native` =
`npm:typescript@7.0.2` -- and `@parcel/watcher` arrived as a real dependency at 2.6.0 with its install script NOT run and
NOT approved, so "stays unapproved" is now a statement about a package that is actually installed), and the **Stack** row
(it names a Vite pid; there is NO Vite process -- nothing LISTENs on :5173).

| Item | Value |
|---|---|
| Branch | **`p4/split-browse`** (cut from the `master` tip `f1c163d`, stayed on ever since -- G25), one worktree, **no remote**, nothing ever pushed; tree **clean** since the `2h` docs commit |
| Phase boundary | annotated tag **`v0.2.1` -> `1d8cecb`** (P3 `--no-ff` merge). Post-tag commits: **count with `git rev-list --count v0.2.1..HEAD`, never copy a number** (G40); it answered **107** at the 2h pair `6890793` |
| Other tags | `v0.1.0-baseline` `v0.1.1` `v0.2.0-backend4`; **no tag** for the P1.1 graph (`a5a72da`) or the P2 merge (`c13fb60`) |
| Stack (`scripts/stack.sh status` -- re-read it, never trust a recorded pid) | PG **7460 :5432** -- MinIO **17484 :9000** -- Keycloak **10696 :8081** -- **backend 14436 :8085 -- NEVER restart it** (a restart kills the `JSESSIONID` and forces a fresh browser login) -- **Vite 24704 :5173** (pid churns every read, G44: churned **19516 -> 24704** since the `2d+2e+2f` close, named not explained away; no capture path goes through Vite; re-probe `/` **200** + `GET :5173/api/check-auth` with `Accept: application/json` **401** before every browser ask; stop it before any `npm install/uninstall/ci`, G30) -- :8080 foreign **16784** (G3) |
| Gates (no pipes, `logs/g2h_r_tc.txt` / `g2h_r_lint.txt` / `g2h_r_fmt.txt` / `g2h_r_build.txt` / `g2h_r_test.txt`) | typecheck **0** -- lint **0 errors / 0 warnings** (`@typescript-eslint/no-explicit-any` is `error`, `vue/no-mutating-props` is `error` with D27's `shallowOnly`) -- build **0** -- format:check **0** -- `npm test` **0 = 29 files / 540 tests** -- `npm audit` NOT re-run -- nothing was installed (G30), **both scopes owed at Stage 6** |
| dist tree hash chain | read the tip from [`P4-LOG.md`](P4-LOG.md) §5 (G42: never copy it here twice, always measure `find dist -type f \| sort \| xargs sha256sum \| sha256sum` **from `frontend/notenode-app`**) |
| `BrowseView.vue` (was `Browse.vue` until `P4.collapse-1` `077c369`) | **173** lines -- **the `<= 200` collapse gate is MET, 27 lines of headroom, and the file is NO LONGER the collapse target.** Shape (`logs/measure_view_2g.py`, block-comment-aware, re-run at this close): `<template>` **1-72** (72), `<script setup lang="ts">` **74-115** = **28 code + 12 comment-only + 1 blank**, `<style scoped>` **117-173** (57) -> **template + style = 129**. **0 non-ascii lines**; it answers **0** for `= ref(` / `= ref<` / `= reactive({` / `computed(` / `watch(` / `return {` / `components: {` / `export default` / `onMounted(` / `onUnmounted(` / `addEventListener(` / `axios` / `/api/` / `Notify(`, and the ONE `setup()` a probe finds is a **COMMENT** line (`setup() {` answers 0, G50). Every pre-`2h` range in this file's history (953 / 845 / 822 / 812 / 746 / 731 trees) is **STALE** (G40) |
| line-count budget | **D20**: the <= 250 budget is **non-test source only** (`*.test.ts` exempt). Accepted **by name**, no split owed: `useSearch.ts` **321**, `useLayoutPanels.ts` **266**. Today's over-250 non-test set is **EXACTLY those two** -- `BrowseView.vue` left it at `2h`. **`useBrowseComposition.ts` sits AT the cap (250, 0 headroom)**; a later step that needs room there opens a NEW file, it does not cross 250 (D24: a named exception is offered and REFUSED). Files with **no headroom**: `useBrowseComposition.ts` **250**, `vditorConfig.ts` 249, `useMarkdownEditor.ts` 249, `DesktopLayout.vue` **244** (6 lines), `useNoteRenameAndMoveDialogs.ts` 238, `useBrowseTreeWiring.ts` 218, `treeOps.ts` 210, `MobileLayout.vue` **210**, `useBrowseDialogViews.ts` 210. Do not "accept by name" as a shortcut (D22 / D23 / D24 all answered such questions with a cut or a new component) |
| axios outside `src/api` | **ZERO.** `grep -rn "from 'axios'" frontend/notenode-app/src` answers exactly `src/api/client.ts:1` and `src/api/client.test.ts:2` (the test file is allowed and is how the gate is matched; G36: it builds its literals from pieces) |
| `any` | **0 explicit `any`**, `no-explicit-any` is `error` since `4bff192` (D9). `grep -rn ": any" src` now answers **6** -- comments and test needles only (it was **7** on the `2d+2e+2f` tree; the line that left is `BrowseView.vue:532`, `catch (error: any)` narration that moved with the script block, verbatim in the 2h snapshot). The quoted spelling `": any"` answers **0**. What `P4.9` (Stage 8) still owns: the strictness `strict` does not cover (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, maybe `noPropertyAccessFromIndexSignature`) |
| vditor | stays **3.11.3 patched**: `node_modules/vditor/dist/index.css` = `30a06e30fc9bfb...`, 48 552 B, 70 `callout` lines (pristine would be `4fbb55fe1e479d9e` / 48 432 B). Verify after any `npm ci`; **do not upgrade (P7.4)** -- G32 |
| node / npm | node 24.21.0, npm 11.19.0; `allowScripts` in `package.json` = `{"postinstall-postinstall@2.1.0": true}` (D10); `@parcel/watcher` stays **unapproved** and that is honest (D12b) |

**Homes already built (what a later step can move into / reuse, all inside the budget):** `features/browse/`
(`useBrowseModel.ts` **199** = the `BrowseModel` facade + `useBrowseTreeWiring.ts` **218** + `browseDialogModels.ts`
**127** + **`useBrowseComposition.ts` 250 (AT the cap)** + **`useBrowseDialogViews.ts` 210**),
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
| **D18** | fixes at the **front** of the branch, one commit per defect, **no fix rides inside a refactor commit** | governs the two remaining commits (the chrome narrowing, the glob) and governed `2h`: a defect found mid-step is either fixed in its OWN commit or recorded as a candidate and deferred (that is how D-14, D-16 and the chrome half of D-17 are handled). `2h`'s own leftover -- a `quasarImportLine` helper its re-point had orphaned in `useLayoutPanels.test.ts` -- was fixed in the commit that stopped using it: finishing the step, not a fix riding a refactor |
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
| **D24** | the COLLAPSE question (953 -> <= 200) answered **(a) NEW COMPONENT(S)** -- a named exception was **offered and REFUSED** | template weight leaves the view into components; wiring leaves into composables each <= 250; **the two `.vditor--dark` copies and other dead CSS are recorded, not removed** (D18 + invisible to every gate, G41). **LANDED at `2h`: `BrowseView.vue` 173, 27 lines of headroom.** `useBrowseComposition.ts` sits **AT** the 250 cap, so any later step that needs room there opens a NEW file -- the exception is offered and refused again |
| **D25** | **which template block becomes which component: shape (B)** -- chrome + the dialogs split BY FEATURE (shapes (A) one `BrowseDialogs.vue` and (C) `<BrowseWorkspace>` were presented and **rejected**) | Built: `BrowseChrome.vue` (chrome), `BrowseNoteDialogs.vue` (note group), `BrowseNodeDialogs.vue` (node group), `BrowseOtherDialogs.vue` (About / NetworkError / History / Attachment). **Weight may NOT be pushed into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210** |
| **D26** | **boundary style: ONE `reactive` model object as a single prop**, not explicit props (explicit props land the view at ~212 > 200; the model at ~192) -- done as `features/browse/useBrowseModel.ts` **199** | Two rules, not polish: **(1)** a **named exported interface** (`BrowseModel`, **17 members**) built by ONE composable <= 250 -- no `Record<string, unknown>`, no `any`; **(2)** a **façade, not a state layer** -- it only repacks what `useLayoutPanels` / `useNoteDialogs` / `useNodeDialogs` / `useAttachments` / `useHistory` / `useShortcuts` / `storeToRefs` already own: **no new refs, no second source of truth**. `reactive` unwraps nested refs on property access, so `model.x = $event` still writes through |
| **D27** | `vue/no-mutating-props` stays **`error` app-wide**, narrowed with the rule's OWN option `shallowOnly: true` in `eslint.config.mjs` -- NOT an inline disable, NOT a downgrade | Measured: default options = 3 errors (all in the chrome), `shallowOnly` = 0/0 app-wide, a real prop reassignment still errors. An `eslint-disable-next-line` before a tag **does not work** (the report lands on an attribute line inside a multi-line tag); a block disable/enable pair **does** but adds lines + a reformat. `BrowseChrome.test.ts` pins that the config names the option **once** and the shipped templates carry **0** `eslint-disable`. **Do not add a lint override without asking** |
| **D-17** (RULED IN 2026-10-21, **option (c)**) | a D25 child's ONE `model` prop is typed to **the surface that child RENDERS**, never to the whole model | `BrowseModel` **stays 17 members** (the chrome's view) and is **not** grown to 53; the three dialog children are typed to their own measured surfaces **15 / 11 / 14** by `features/browse/browseDialogModels.ts` (three interfaces + three `UnwrapNestedRefs` aliases + **zero** refs + **zero** handlers), built in the view by reference out of the owners. Enforcement measured: an added `model.newNoteInput` read in `BrowseNoteDialogs.vue` answered **TS2339** and was reverted. It does **not** re-open D25 / D26 / D27 and every **opener stays in the view** -- the children render, the view acts. **Its open half: the chrome's own breadth (17 handed / 10 bound / 13 `model.` reads) is its OWN commit -- it is the NEXT step now that `2h` has landed, and it comes before Stage 6** |
| **`client.test.ts` counting** (ANSWERED 2026-10-21, **option 2: the glob**) | the hand-typed `outsideApi` list becomes **one eager raw `import.meta.glob`** over `src` minus `src/api/**` minus `*.test.*`, plus a **NAMED** exception list for the files whose `const url = '/api/...'` literals are dialog text (five, named in the resume block) | **EXECUTED as its OWN commit -- `b25c536` + pair `9aea7af` (2026-10-22)**, after the chrome's, before Stage 6, riding nothing (D18). It replaced the **24-entry** list + **`toHaveLength(24)`** (re-measured at the 2h docs close; the list had grown 16 -> 17 -> 18 -> 19 -> 22 -> **24** through the collapse, `2h` adding `compositionSource` + `dialogViewsSource`) with a sweep that reads **69** files on this tree -- measured three times, never remembered (`logs/g2h_i_globset.txt`, `logs/g2h_i_globkeys.txt`, and re-taken at its docs close as `logs/g2h_k_globset.txt`); the decision's own measurement stays on the record: **~62** non-test files existed outside `src/api` with `from 'axios'` answering 0 across them. `.vue?raw` already worked in that file, vitest 5 runs it on the Vite pipeline, `node:fs` is NOT available (no `@types/node`). **The rule "every new file joins the hand list" is GONE with the list: a new file is inside the sweep automatically** -- the file the chrome's commit added is read by it with no entry written anywhere. Record: `P4-LOG.md` sec 1's `P4.glob` row |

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
by `browseDialogModels.ts` **127** (`2d+2e+2f`), **and LAST the composition the view's setup body moved into --
`useBrowseComposition.ts` 250 (AT the D20 cap) -- with the four dialog state owners and the three narrowed model views in
`useBrowseDialogViews.ts` 210 (`2h`, `1852330` + pair `6890793`). `BrowseView.vue` **173** -- the `<= 200` gate is MET.
What WAS LEFT of the collapse was TWO narrowing steps, not a mass move -- **BOTH ARE NOW DONE**: the chrome's at
`2007a20` + pair `f15a189` (docs close `9b953bb`), the `client.test.ts` sweep at `b25c536` + pair `9aea7af` (its own docs
close, this writing). **What is left of P4 is Stage 6, not a code step.**

| Step | What moves out | Where it goes | Watch out for |
|---|---|---|---|
| **`2h` -- DONE (`1852330` + pair `6890793`, 2026-10-21): THE LAST ROW OF THE COLLAPSE** | the whole remaining script block of the **746** tree (**235 code + 339 comment-only + 42 blank**) -- `BrowseView.vue` **746 -> 173**, `<script setup>` now **74-115** = **28 code + 12 comment + 1 blank**, so the **`<= 200` gate is MET with 27 lines of headroom** | NEW `src/features/browse/useBrowseComposition.ts` **250** (the D20 cap EXACTLY, **0 headroom**: the twelve owner calls in the shipped mount order, one Vue-sourced line, `const model = reactive(browseModel);`) + NEW `src/features/browse/useBrowseDialogViews.ts` **210** (the four dialog state owners + the three `reactive` model views **15 / 11 / 14**). **Nothing went into `DesktopLayout.vue` 244 / `MobileLayout.vue` 210** (D25, re-measured) | **The step's own record is `P4-LOG.md` sec 1 (the row) + sec 5 (the dist link + the A/B BOTH ways)** -- it names the 18-item working-tree browser check (ONE pass, "All ok, commit."), the mount order, the 18-name bundle == the 35 measured binding sites, the SIXTEEN re-pointed test files + the TWO new ones (**376** / **353** lines), the two measurement traps and the `useLayoutPanels.test.ts` leftover this step had to fix. The **narration that left the view is POINTED AT, not paraphrased**: `logs/p4_2h_snap/BrowseView.pre2h-20261021.vue`, **746 lines**, sha256 `14a92f7c1927816c3cdd904daa761acdba0fae1eeec0d4bba01088aa3704d80d` (git-ignored, ledgered in `PHASE_RECORDS.md` sec 2.5). **G41 held: no neutrality claimed** -- dist `c520a32c...` -> `7fce1829...`, JS 776 350 B -> **777 854 B (+1 504 B)**, the CSS chunk renamed at the **same 256 590 B**. **What is STILL true for the two remaining steps:** keep `P4.fix-1`'s **`{ deep: true }`** history watcher pin intact (the row **objects**, not the array identity, are what `HistoryDialog` watches); `resetContentBaseline` may only re-set on the **first** build of an editor (pinned in `useMarkdownEditor.test.ts`, same rule as `P4.fix-2`) or walk step 12's guard stops firing; dialogs reach the editor **only** through `noteEditorPort.ts`; the guard mechanism (deferred write: not writing the proposed selection **is** the un-tick; `QTable` keeps no selection state of its own) is recorded in `P4-LOG.md` sec 6; needles follow **G50 / G52 / G54**; a handler deleted from a composable still referenced by the template is the same class of error as G39's `TS18004` -- typecheck after every move; each structural step asks its **browser check as numbered items BEFORE it exists** (ask, never answer), takes ONE capture pair (diff exit 1, ONE hunk, header line only; a moved probe is **DATA**, G27), runs the five gates no pipes, and lands ONE `P4-LOG.md` sec 1 row + sec 5 link with the A/B re-run |
| **the chrome's D-17 narrowing -- DONE (`2007a20` + pair `f15a189`, 2026-10-22): its ONE `model` prop is typed to the **10** names the chrome RENDERS, not the 17-member view; `useBrowseModel.ts` UNTOUCHED at 17 members** | the type of `BrowseChrome.vue`'s prop: it receives **17** members, **binds 10**, reads **13** `model.` sites | its OWN commit (D18), **after `2h`, before Stage 6** | Type it to the surface the chrome actually renders (the option-(c) rule already applied to the three dialog children). Do not re-open D25 / D26 / D27; do not touch `BrowseModel`'s 17 members (other children read them); no lint override (D27) |
| **`client.test.ts` -> the glob -- DONE (`b25c536` + pair `9aea7af`, 2026-10-22): the hand list is GONE, ONE eager raw sweep reads **69** files** | the hand-typed **24-entry** `outsideApi` list + `toHaveLength(24)` (re-measured on the COMMITTED chrome tree at 24 entries, lines 380-403, its pin at 414; this file said 22 at `2d+2e+2f` and `2h` added the 23rd + 24th) | its OWN commit (D18), landed **after the chrome, before Stage 6** exactly as ruled | **The step's own record is `P4-LOG.md` sec 1's `P4.glob` row**: the four patterns `'../**/*.ts'`, `'../**/*.vue'`, `'!../api/**'`, `'!../**/*.test.ts'` with `eager: true` + `query: '?raw'` + `import: 'default'` (the positives match everything, the two bangs make it mean "non-test, outside `src/api`"); **69 measured three times, never remembered** (out-of-band `os.walk`, the scratch probe since DELETED, and re-taken at the docs close); **5 imports deleted in the commit that stopped reading them** (the array was their only reader; keeping them was TS6133 + `no-unused-vars` red); the **named five-file / 6-occurrence** dialog-text exception list pinned BOTH ways, each named path proved to be a string the sweep really read; the teeth measured with a scratch `dateUtils.ts` probe (exit 1 / 2 failures -> restored from `logs/g2h_i_dateUtils_backup.ts` -> 13 passed); `../router/index.ts` named as the ONE file outside `src/api` that reaches the shared client (D16); every needle built from pieces (G36 / G54), the patterns kept out of `/* */` headers (G47). **This step carries NO chain line and NO A/B of its own and the reason is measured: its tip is the SAME `d9c8da0744d7c6f4...` on FIVE trees** (`logs/g2h_f_dist_tip.txt`, `logs/g2h_g2_disttip.txt`, `logs/g2h_i2_disttip.txt`, `logs/g2h_j_abB_tip.txt`, `logs/g2h_k_disttip.txt`) -- a test file is not in the bundle (G41 / G42), which is a reason, not a neutrality claim |
| **`P4.d18` -- DONE (`889189d` + pair `060f6a2` + its OWN docs close, 2026-10-22): the History date cell prints `YYYY-MM-DD HH:MM:SS` on ONE line, no popup, no hover attribute** | a USER REQUEST that came out of Stage 6's `P4.7` cell 2 ("... a tooltip on the date, with the date up to the second, ... but only for the history"), ruled a code commit INSIDE P4 before Stage 7 (answer **A**) - the only P4 step that is neither a move nor a refactor | its OWN commit (D18), landing after the glob and inside Stage 6 | **Its record is `P4-LOG.md` sec 1's `P4.d18` row + sec 4's D-18 entry + sec 5's chain link.** Four shapes were tried and three died to this step's own browser pass (the popup with Quasar's default placement, the same popup anchored right at 8 px, the notes tables' plain hover attribute; gate families `logs/g2h_l_*` / `_l2_` / `_l3_` / `_l4_`, the working-state file `logs/P4-PLAN.d18-workingstate-20261022a.txt`, the rejected tree byte-recoverable in `logs/p4_d18_TREE_T_titleattr_at_e5230b5.diff`); what shipped is the user's own proposal, variant **V2** of seven offered. `HistoryDialog.vue` **192 -> 236** (inside the 250 budget), `useHistory.test.ts` **722 -> 816**, **+139 / -1**, **2 new `it`s** re-pointing the pins rather than deleting them, **542 -> 544** tests, all five gates **0** on the dirty tree (`logs/g2h_m_*`) and on the COMMITTED tree (`logs/g2h_m2_*`). **The chain moved `d9c8da07...` -> `8b724697...`** (JS +247 B, CSS renamed at the same 256 590 B) with the A/B run BOTH ways. **Its pair is the first P4 pair that MOVED PROBES - `/notenodes/active` 641 -> 806 B, `/notes/sorted` 1 265 -> 1 807 B, `/attachments/list` 450 -> 677 B - and that IS DATA (G27), attributed to the walk's scratch writes and not to this commit (G44: no request path in the diff)**, both fixtures byte-identical. **What this step measured and did NOT fix (D18):** `src/utils/dateUtils.ts`'s `formatShortDate` - which both notes tables print through - shifts a naive local timestamp through UTC before cutting at the date, so a row written before 02:00 local renders the PREVIOUS DAY on this +0200 box (`2025-04-01T00:30:00.085548` -> `2025-03-31`); the History cell stopped being a victim and the notes tables still are, and **whether that becomes a candidate is an ASK, not a decision of this step**. **G55 / G56 were ISSUED by this close** (ruled "A" at the Stage 6 open): `HANDOFF.md` sec 1 |

**Dead-but-kept things the collapse did NOT "clean up"** (D18: recorded, not fixed; invisible to every gate, G41), all
re-checked at the 2h close: the two `.vditor--dark` copies (`BrowseView.vue:164` + `features/history/HistoryDialog.vue`,
both still there), the dead `p{}` / `.header-image` (`BrowseView.vue:129`) / `.my-app-dark` (`:142`) / `.my-app-day`
(`:152`) rules -- they survived in the view's own `<style scoped>` **117-173** -- `formatShortDate` (dead but
historically returned), and `useLayoutPanels`' `sidebarWidth` / `startResize` / `onResize` / `stopResize` plus the three
`console.log` clipboard stubs (`useShortcuts.ts:61-63`), all still declared and all still called nowhere they could
matter.

**Recorded 2026-10-20, NEVER asked, and it TRAVELS WITH the chrome's narrowing commit:** the sidebar drag has no caller
-- `sidebarWidth` / `startResize` / `onResize` / `stopResize` answer **0** in `DesktopLayout.vue`, `MobileLayout.vue` and
`BrowseChrome.vue`; `2g` left the four names declared by `useLayoutPanels` and fixed nothing (D18), and `2h` moved the
**narration** only -- it now sits in `useBrowseComposition.ts`'s comment at **166-171** (`2h` destructures none of the
four). Taking it up means a FIX, which is its own commit with its own evidence, not a ride on the chrome's type change.

### E.2 Stage 6 -- P4 exit gate (`MASTER_PLAN` §8.3, measured, no pipes)

**STAGE 6 IS CLOSED (2026-10-22, the `P4.walk-6` docs commit). WHAT WAS MEASURED:** the greps below were re-taken
(`logs/g2h_n_greps.txt`) and the five gates re-run with NO pipes on the COMMITTED tree (`logs/g2h_n_tc.txt` `_lint.txt`
`_fmt.txt` `_build.txt` `_test.txt`) = **0 / 0 errors 0 warnings / 0 / 0 / 0 = 29 files / 544 tests**; `npm audit` was
re-taken BOTH scopes (**1 high** `--omit=dev`, **7 high** full, NOTHING fixed - a fix touches `package-lock.json`, which
the scope proof forbids); G32 re-checked unchanged; the scope proof vs `master` re-taken **EMPTY (0 bytes)**.
**WHAT THE WALK DELIVERED, AND ON WHICH RUNG:** steps 1-3 reported PER STEP, steps 4-22 accepted as ONE batch
("The whole ui works fine it will answer your other questions"), `P4.7` cells 2 / 3 (asked as two questions, both
"1. Yes 2. One") / 4 ("Yes & yes") closed PER QUESTION, and everything else - cells 5 / 6 / 7, the keyboard cells, the
q-select cells and the itemised versions of `2b` / `2c` / `2g` / `2d+2e+2f` / `2h` / `chrome` / `glob` / `d18` - asked as
a 35-item numbered list written FIRST in `logs/p4walk_batch_20261022.txt` and answered with ONE sentence ("Everything is
ok, move on"), which is the batch rung and not a per-cell one. The rung is stated in `docs/HANDOFF.md` sec 0.2 and in
`logs/p4walk_record.txt`; it is not smoothed. Record: `P4-LOG.md` sec 1's `P4.walk-6` row.

```bash
# line-count gate (D20): BrowseView <= 200; no NON-TEST source file > 250.
# *.test.ts are excluded by the find - if a test file ever shows up in this output the grep is wrong.
# Measured 2026-10-21 at the 2h DOCS CLOSE on the COMMITTED tree (`logs/g2h_r_greps.txt`): the over-250 non-test set is
# EXACTLY TWO - useSearch.ts 321 and useLayoutPanels.ts 266 (the two D20 files accepted BY NAME). BrowseView.vue is NO
# LONGER in that set: 2h landed it at 173 (template 1-72 + style 117-173 = 129), so the <= 200 gate is MET and the
# collapse target is gone. The next files under the cap are 250 (useBrowseComposition.ts, AT the cap, 0 headroom) /
# 249 / 249 / 244 / 238 / 218 / 210 / 210 / 210 ... (see sec A).
# Nothing may be pushed into DesktopLayout.vue 244 / MobileLayout.vue 210 (D25), and nothing may be pushed over 250 (D24).
find frontend/notenode-app/src \( -name '*.vue' -o -name '*.ts' \) ! -name '*.test.ts' | xargs wc -l | sort -n | tail -15
# axios gate: only inside src/api/**. Re-taken at the 2h docs close (logs/g2h_r_greps.txt): the answer is exactly
# src/api/client.ts:1 + src/api/client.test.ts:2 - unchanged since P4.7.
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

**Cells owed by earlier one-pass checks -- Stage 6 must itemise them (G46 rung):** the **`P4.7` cells 3-7** (cell **2** is **CLOSED** - "The history is Ok", and it is the cell that opened **`D-18`**, now COMMITTED, so the history **date cell** -- in a cell or loose text, see candidate **D-14** -- got its answer from that commit rather than from a walk), ticking a history entry changing the preview **and** a
row click still doing so, **Close** closing, **"List Attachments"** opening with 2 rows + a row click marking one +
**`Insert`** writing an **IMAGE link for an image and a plain link otherwise**, **Day/Night re-theming BOTH live
editors** (the main one and the history preview), `/api/notesHistory/{id}` answering **200 through the Vite proxy** -- its
transport half was measured by a Bearer `GET :5173/api/notesHistory/{dba2c8c7...}` -> 200, the rendered half is still the
browser's), **the keyboard** (`Alt+W` save, `Alt+N` / `Alt+D` / `Alt+R` dialogs, `Alt+X` / `Alt+C` / `Alt+V` reaching the
app's clipboard stubs, **`Cmd+X` / `Cmd+C` / `Cmd+V` still working INSIDE the live Vditor editor (G37)**, `AltGr` firing
nothing, `F2` renaming -- the 25 unit tests cover the handler, not the live wiring), and the **itemised versions of the
`P4.collapse-2b` / `2c` / `2g` / `2d+2e+2f` / `2h` checks** (each returned ONE pass: 2b "1. User: () 2. ok 3. ok 4. silent
5. ok", 2c "All tests are ok", 2g "Ok all for the checks", 2d-f "Tests are ok", **2h "All ok, commit."** -- asked as 18
numbered items against the WORKING TREE, so it is the strongest of those five rungs and still not per-cell).

Vitest must cover `treeOps`, the `useSearch` mapping and `vditorConfig` -- **all in place** (`treeOps.test.ts` 345 +
`expandKeys.test.ts` 124, `useSearch.test.ts` **847**, `vditorConfig.test.ts` 426 -- needs `vi.mock('quasar')`, G49), plus
`useHistory.test.ts` **722** (the D-13 routes + the deep-watcher pin), `useAttachments.test.ts` **462**,
`useShortcuts.test.ts` **524**, `useBrowseTreeWiring.test.ts` **471**, `useBrowseModel.test.ts` **694**,
`BrowseChrome.test.ts` **392**, `BrowseDialogs.test.ts` **509**, and the TWO files `2h` added:
**`useBrowseComposition.test.ts` 376 / 15 tests** and **`useBrowseDialogViews.test.ts` 353 / 14 tests** (source-shape rung
only, G46: `package.json` answers 0 for any mount harness). **Test-file length is NOT budgeted (D20 is source-only).**
File sizes re-measured at the 2h docs close (G40); the count that matters is the gate line: **29 files / 540 tests**.

**Walk hygiene (protects the frozen probe fixtures):** scratch data under a **new** node named `P4WALK`, scratch bodies
contain the word **`p4walk`** (not "documentation"), and **do not delete node
`c0b38e2c-b7fb-49f9-a55d-68e876a00d2a` or note `dba2c8c7-367e-4f2e-89e0-5cadc7988825`** -- those are the `scripts/shapes.sh`
probe fixtures (`/notes/parent/{id}`, `/notesHistory/{id}`) and the anonymous smoke fixture
`/notes/search?query=documentation`. Steps 5/6/11/14/15/16 **write data** -> expect `/notenodes/active`, `/notes/sorted`,
`/notes/parent/{c0b38e2c...}`, `/notesHistory/{dba2c8c7...}` and `/attachments/list` to move: **data drift, not a
regression** (G27). If a fixture UUID became invalid, re-point with `SHAPE_NODE_UUID=... SHAPE_NOTE_UUID=...` and say so in
the file.

**Then the post-acceptance capture pair** (that walk **writes data** -> the pair becomes the reference handed to P5; the
pair it diffs against is the newest one, **`6890793`'s `2h` pair** -- `P4-LOG.md` sec 1 names every pair and the only one
that moved a probe as DATA in the collapse is `2a`'s, `/notes/sorted` 1 260 -> 1 265 B, a value the SIX consecutive bearer
captures `2a` / `2b` / `2c` / `2g` / `2d+2e+2f` / `2h` all read IDENTICALLY).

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

**STATUS AT THE STAGE 7 MERGE + PAIR CLOSE (2026-10-22, this writing) -- everything up to the tag QUESTION is DONE, and
the tag does not exist.** Item by item against the list above: the **docs commit first** is satisfied by the Stage 6 close
`35a7437` (it re-wrote the `HANDOFF` sec 0.1 / 0.2 rows, `P4-LOG.md` sec 1 row + sec 5, this file's resume block + sec A +
sec E.2 + sec I, `PHASE_RECORDS.md` sec 2.8 and `MASTER_PLAN.md` sec 8.4), which is why the dry run could follow it
instead of another docs commit; the **dry run** answered tree `1af8b2a26efcd0e521731af0398f2e3398e7262b`, exit 0, no
conflict message; the **merge** landed `bb0e4c3` with its message written FIRST in `logs/msg_p4merge.txt`; the **proof** is
MET (`git diff --stat master p4/split-browse` = 0 bytes, `git status` clean, the EOL shape unchanged); the **gate
re-measurement** ran twice with no pipes (`logs/g2h_p_*`, then `logs/g2h_p2_*` after the pair commit, both 29 files /
544 tests) with the dist tip UNCHANGED and the manifest 7/7 OK from `frontend/notenode-app`; the **post-merge capture
pair** landed as its own commit `379b26a` and BOTH halves read header-line-only with NO probe moved. Two things this
section did NOT predict and this writing therefore adds rather than pretends were planned: (i) a **post-merge DOCS
commit** -- the merge, the pair and the four unanswered asks need a record, and a docs commit owes no pair, no browser
check and no chain line; (ii) the pair commit is a **commit of its own** before that docs commit, so `git ls-files` moved
319 -> 321 at `379b26a` and not at the docs commit. The tag sentence this close wrote -- "NOT DONE, because it is a QUESTION and not a step" -- is **KEPT as the question as
it was actually asked** and NOT rewritten into a plan that looks prophetic. **STATUS AT THE TAG CLOSE, later the same
day (2026-10-22): the question was ANSWERED ("Tag it") and the tag EXISTS** -- annotated, ON `bb0e4c3` and on nothing
else (tag object `0da9dc6`, peeled commit `bb0e4c3cbcf67b8079b12d56a2f25f061c658130`, message `logs/msg_v030_tag.txt`,
proof `logs/g2h_p4_tag.txt`), which is the exact shape this section asked for. `git tag -l` now answers **11** and
`git log --oneline v0.3.0-frontend-split..master` is the post-tag counter, re-read at every close. The four questions
Stage 7 ended with are ALL answered the same day; their records are `P4-LOG.md` sec 4, `HANDOFF` sec 0.2 and the resume
block at the head of this file. **STAGE 7 IS CLOSED.** Stage 8 (`p4.9/typescript7-strict`, its own branch) is the only P4
work left, and its install question is ASKED before anything is installed (G30).

### E.4 Stage 8 -- after P4 is merged (not on the P4 branch)

`p4.9/typescript7-strict`: TS 5.9.3 -> **7.0.2**, plus the strictness `strict` does not cover
(`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, maybe `noPropertyAccessFromIndexSignature`) and rewriting
`no-explicit-any`'s reason block in `eslint.config.mjs`. One commit per file cluster, same gates, `npm run lint` stays 0/0.
Then P5 (never started).

**CLOSED AS A CODE STEP 2026-10-22 (the `P4.9-stage8` docs close): 14 commits `9af573f` .. `e9b4bc9`; five gates green at
every one of them; typecheck 67 errors -> 0; lint 0 errors 0 warnings (39 B = the npm header only) throughout; 29 test
files / 544 tests unchanged.** TS 7.0.2 is aliased as `@typescript/native` and `typescript` is
`npm:@typescript/typescript6@6.0.2`, because TS 7.0 ships no API and `vue-tsc` + `typescript-eslint` need one. Two of the
three flags are ON in both tsconfig projects; `noPropertyAccessFromIndexSignature` was MEASURED (7 errors, 5 non-test,
`logs/g2h_q5_flag_npais.txt`) and is **now ANSWERED "Yes" -- owed its own flag commit and its own fix clusters, and it
rides no merge commit (D18)**. What this stage does NOT close: its **browser check** and its **capture pair** (deferred by
the user; Vite is down), the `npm audit` decision (1 high / 7 high, re-taken after the lockfile rewrite, nothing fixed),
the merge into `master` and its tag (both ANSWERED "Yes", run in Stage 7's order), and whether the TS 7 install findings
become **G57+** (ASKED, deferred).

**THE THIRD FLAG LANDED 2026-10-22 (the `P4.9-stage8-flag` rung close): 9 commits `500467a .. 9cfd0a0`, five gates
GREEN at the end (0 / 0 errors 0 warnings 39 B / 0 / 0 / 0 = 29 files / 544 tests), typecheck arc 8 -> 0, and the
capture pair Stage 8 owed is TAKEN (`9cfd0a0`, both halves header-line-only, NO probe moved, nothing is DATA).**
`noPropertyAccessFromIndexSignature` is ON in `tsconfig.app.json:26` AND `tsconfig.node.json:24`. The plan's 7-error
reading was the app project ALONE; the honest reading at the flag commit is 8 (see the resume block's supersession
paragraph). What Stage 8 still does NOT close: its **browser check** (Vite is still down -- `scripts/stack.sh status`
answers `vite down`, `logs/g2h_t12_stack.txt`), the `npm audit` decision, the merge, the tag, and **G57+**.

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

> Rows added 2026-10-22: **`P4.chrome-D17`** (`2007a20` + pair `f15a189`, chain tip `d9c8da0744d7c6f4...`, A/B run BOTH ways at its docs close `9b953bb`, see `P4-LOG.md` sec 5) and **`P4.glob`** (`b25c536` + pair `9aea7af`), **SCORED AT ITS OWN DOCS CLOSE by this writing** -- the user's **A2** ruling held: one docs commit per step, the chrome's first, this one second. The glob row carries **no chain line and no A/B of its own**, and the reason is measured rather than asserted: its tip is the SAME `d9c8da0744d7c6f4...` on FIVE trees (`logs/g2h_f_dist_tip.txt`, `logs/g2h_g2_disttip.txt`, `logs/g2h_i2_disttip.txt`, `logs/g2h_j_abB_tip.txt` and `logs/g2h_k_disttip.txt`, re-taken at this close) -- the only path `b25c536` touches is a TEST file, which is not in the bundle.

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
`2d`+`2e`+`2f` the eleven dialogs in three components -- **`2h` -- DONE -- the setup BODY into `useBrowseComposition.ts`
250 + `useBrowseDialogViews.ts` 210, `BrowseView.vue` 746 -> 173 (code `1852330` + pair `6890793`) -- **`P4.chrome-D17`
-- DONE -- the chrome's ONE `model` prop typed to the TEN names it renders (`2007a20` + pair `f15a189` + docs close
`9b953bb`) -- `P4.glob` -- DONE -- `client.test.ts`'s 24-entry hand list into ONE eager raw 69-file sweep (`b25c536` +
pair `9aea7af` + its own docs close, this writing)**.

### Still open / still owed (live)

- **RUNG (1) IS DONE (2026-10-22, the `P4.9-stage8-flag` rung close): `noPropertyAccessFromIndexSignature` is ON in
  BOTH tsconfig projects, in 9 commits `500467a .. 9cfd0a0`, and Stage 8's capture pair is FINALLY TAKEN.** The
  flag commit is knowingly RED, five clusters clear **8 -> 0** typecheck errors, cluster 17 re-points a comment this
  rung wrote (G36: it spelled the `": any"` needle the Stage-6 sweep counts and moved 6 -> 7), `7de6b06` rewrites the
  `no-explicit-any` REASON block that had described the flag as off, and `9cfd0a0` lands the pair (`docs/baseline/
  auth-shapes-20261022-p4.stage8flag-bearer.txt` 1 968 B + `smoke-20261022-p4.stage8flag-anonymous.txt` 492 B), read
  against `379b26a`'s pair: BOTH halves exit 1, ONE hunk, header line only, **NO probe moved -> nothing is DATA**,
  both protected fixtures byte-identical (`217 B / 219af245476f2fe0`, `963 B / 9 keys / 3333fe863490ae5d`). Gates on
  the committed tree **0 / 0 (39 B) / 0 / 0 / 0 = 29 files / 544 tests**; dist link `fa313974... -> bc5ec599...`
  (`P4-LOG.md` sec 5). **STILL OWED AND STILL ASKED: Stage 8's BROWSER CHECK** (Vite down, starting it is the user's
  call), **the merge and the tag** (both answered "Yes", run in Stage 7's order), **whether the TS 7 install findings
  become G57+**, and `npm audit` (1 high / 7 high, nothing fixed). Full row: `P4-LOG.md` sec 1's new
  `P4.9-stage8-flag` row + sec 5's new chain paragraph; `PHASE_RECORDS.md` sec 2.12.
- **STAGE 8 IS CLOSED AS A CODE STEP (2026-10-22, the `P4.9-stage8` docs close), AND IT IS NOT MERGED YET.** 14 commits
  `9af573f` .. `e9b4bc9` on `p4.9/typescript7-strict` (cut from `master`'s tip `3b9cc0d`): TS **7.0.2** aliased as
  `@typescript/native` next to `typescript = npm:@typescript/typescript6@6.0.2`, `noUncheckedIndexedAccess` +
  `exactOptionalPropertyTypes` in BOTH tsconfig projects, 67 typecheck errors cleared in eleven clusters to **0**, and
  `no-explicit-any`'s REASON block rewritten. Five gates green at every commit; re-taken at this close:
  **0 / 0 errors 0 warnings (39 B) / 0 / 0 / 0 = 29 files / 544 tests**, dist tip **moved once** (read it from `P4-LOG.md`
  sec 5, G42), `git ls-files` **321**, `git rev-list --count v0.2.1..HEAD` **137**, tags still **11** and
  `v0.3.0-frontend-split` still on `bb0e4c3` only. **Three answers were GIVEN 2026-10-22 and are owed execution:** the
  docs close (this commit), `noPropertyAccessFromIndexSignature` ON (measured: 7 errors, 5 non-test -- its own flag commit
  + fix clusters, riding no merge, D18), and the Stage 8 merge into `master` WITH its tag (Stage 7's order, tag last, on
  the merge commit). **Two asks are still open, deferred by the user:** Stage 8's browser check + capture pair (six
  runtime files changed, `treeStore.insertNode` now throws, `useHistoryPanel.loadHistory` now returns on an empty
  selection; no pair since `379b26a`; Vite DOWN so the browser rung cannot run -- Vite is not started here), and whether
  the TS 7 install findings become **G57+** (G1-G56 stands until the answer). Full row: `P4-LOG.md` sec 1 + sec 5;
  `PHASE_RECORDS.md` sec 2.11.

- **STAGE 7 IS CLOSED (2026-10-22): P4 IS MERGED **AND TAGGED**. `bb0e4c3` = the `--no-ff` merge of
  `p4/split-browse` into `master`, proof MET (`git diff --stat master p4/split-browse` = 0 bytes, merge tree == branch
  tree, G25), branch contained (`git rev-list --count master..p4/split-browse` = 0) and NOT deleted. Its post-merge
  capture pair is `379b26a`: BOTH halves exit 1 with ONE hunk, the header line only, **NO probe moved** -- the three rows
  the `d18` pair moved (`/notenodes/active` 806 B, `/notes/sorted` 1 807 B, `/attachments/list` 677 B) are STABLE, both
  protected fixtures byte-identical (217 B / `219af245476f2fe0`, 963 B / 9 keys / `3333fe863490ae5d`). Gates re-measured
  on the merged tree AND on the committed tree, no pipes: 29 files / 544 tests both times; dist tip UNCHANGED, so neither
  commit owes a chain line (G25 / G44). **`v0.3.0-frontend-split` EXISTS since 2026-10-22 -- annotated, ON `bb0e4c3` and
  on nothing else** (tag object `0da9dc6`, `git tag -l` = **11**, created only after the user answered "Tag it"). The four
  asks Stage 6's batch left unanswered are ANSWERED the same day: the tag created; `dateUtils.ts`'s previous-day shift =
  candidate **D-28**, phase **P5**; `HistoryDialog.vue`'s uncalled `formatShortDate` = cleanup candidate **D-29**;
  **candidate D-14 CLOSED as a whole**. Stage 8 (`p4.9/typescript7-strict`, its own branch) is the ONLY P4 work left and is
  UNSTARTED. The full live state is the resume block at the head of this file.

- **STAGE 6 IS CLOSED (2026-10-22, `P4.walk-6`, a docs-only close: no code commit, no pair commit).** The walk, the
  `P4.7` cells, the keyboard cells, the q-select cells and the eight itemised versions are all CLOSED AS ASKED; their
  evidence rungs are named in `docs/HANDOFF.md` sec 0.2 and in `logs/p4walk_record.txt` (steps 1-3 per step, steps 4-22
  one batch, cells 2 / 3 / 4 per question, everything else one batch sentence). `npm audit` both scopes, G32 and the
  scope proof are DONE as measurements and **nothing was fixed** (a fix touches `package-lock.json`, which the scope
  proof forbids). No new capture pair was taken: the ask that decides whether one is owed ("did this batch write
  anything") came back unanswered, so `060f6a2`'s pair stays the newest on disk and Stage 7's post-merge pair reads
  against it. **WHAT IS LEFT IS ONLY STAGE 7 AND STAGE 8**, plus FOUR asks the batch did not answer: the tag; whether
  `dateUtils.ts`'s previous-day shift becomes a candidate and in which phase; whether `HistoryDialog.vue`'s uncalled
  `formatShortDate` stays as shipped; and whether candidate **D-14** is closed as a whole. The bullets below stay as the
  record of how each of those questions got here.

- **The `2h` docs close is COMMITTED** (this file + `P4-LOG.md` sec 1 row and sec 5 link + `HANDOFF.md` sec 0.1 / 0.2 /
  0.3 + `PHASE_RECORDS.md` new sec 2.5 ledger; `README.md` NOT touched -- it carries no G-count, measured). No capture pair
  was taken (docs-only). `git ls-files` stays **312**.
- **THE COLLAPSE AND ITS TWO NARROWING STEPS ARE CLOSED**: `2h` (`1852330` + pair `6890793` + its docs close), the
  chrome's D-17 narrowing (`2007a20` + pair `f15a189` + docs close `9b953bb`) and the `client.test.ts` glob
  (`b25c536` + pair `9aea7af` + docs close `e5230b5`). **There was NO STRUCTURAL code step left in P4 - and one NON-structural
  one landed after it: `P4.d18` (`889189d` + pair `060f6a2` + its own docs close), a user-requested display change inside ONE
  history cell, ruled INSIDE P4 before Stage 7 (answer "A"), riding nothing (D18).** What is left is Stage 6 (the
  sec E.2 greps re-taken, five gates no pipes, `npm audit` BOTH scopes, G32, the scope proof vs `master`, the 22-step
  walk ASKED PER STEP, the `P4.7` cells 3-7 ONE per question, the itemised walks `2b` / `2c` / `2g` / `2d+2e+2f` / `2h`
  / `chrome` / `glob` **and `d18`**, the keyboard and `q-select` cells), **and its post-walk capture pair is DONE: `060f6a2`
  is it** - diffed against `9aea7af`'s pair, THREE probes moved, therefore **DATA** (G27), attributed to the walk's scratch
  writes; whether the remaining cells owe ANOTHER pair is an ASK at the point they write something, not a decision recorded
  here. Stage 7 (docs first, `git merge-tree --write-tree --messages master p4/split-browse`, `git checkout master &&
  git merge --no-ff -F logs/msg_p4merge.txt`, post-merge gates + pair, and ONLY THEN the tag asked about) and Stage 8
  (`p4.9/typescript7-strict`, its own branch). **The question this block used to call "owed BEFORE Stage 6's walk" is CLOSED
  by the user: how to resolve :5173 being held by TWO Vite processes - the answer given was "There are no 2 vite processes,
  don't worry", nothing was killed and nothing was restarted, and Vite has since churned twice more (11852 -> 29260 -> 6816),
  which is NAMED, not re-asked (G40).**
- **Evidence gaps, not defects** (no P4 defect is open): the **Stage 6 per-step evidence-backed 22-step walk** (Vite up, the
  **SEVEN** intentional changes), the **`P4.7` cells 3-7** (**ONE cell per question**), the **keyboard cells**, the
  **`q-select` cells**, and the **itemised versions of the `2b` / `2c` / `2g` / `2d+2e+2f` / `2h` / `chrome` / `glob` / `d18`**
  browser checks -- each landed as ONE pass (2b was the only one reported per item: "1. User: () 2. ok 3. ok 4. silent 5. ok";
  `chrome` came back "Browser check OK" and `glob` "Ok all up, all checks working", each after a six-item ask), so Stage 6
  owes the per-cell version (G46).
  **Answered, do not re-ask:** `2a` (six yeses, item by item), `2b`, `2c`, `2g`, `2d+2e+2f`, **`2h` ("All ok, commit.",
  18 items against the working tree)**, `chrome` (6 items, "Browser check OK"), `glob` (6 items, "Ok all up, all checks
  working"), **`d18` (7 items against the working tree, answered with the window-width threshold named: "Ok it was something
  else, I was probably on a threshold due to the width of the window. It is fine commit and move to the other item")**, **`P4.7`
  cell 2 ("The history is Ok")**, the **`D-18` rulings** (inside P4, mechanism + verbatim content, the repositioning remedy,
  the plain-attribute try, the V2 choice), the **`:5173` two-holders question**, the **G55 / G56 issuing** ("A"), `P4.8`, `P4.search-1`, D-5, D-13,
  D-15, D-16, the `q-select` decision, every budget question.
- **Candidates (recorded, deferred, do NOT re-ask in P4):** **D-14** (the history date cell renders no `<q-td>`/`<td>`,
  measured; **its HISTORY half stopped existing with `889189d`**, which put a real `<q-td>` in that slot - recorded as a
  side effect, not claimed as a fix, and whether the candidate as a whole is CLOSED is the user's call at its own cell), **D-16** (the About dialog renders `User:  ()` -- no
  `setUserMetadata` call site on `master` / `v0.2.1`, its writer died in `5dd05d1` 2026-05-13, `/check-auth` carries no
  claims; the user deferred it to the Keycloak retrieval work), **D-17's chrome half -- DONE (`2007a20`, option (c), the
  enforcement measured with a deliberate TS2339)**, the **sidebar-drag no-caller** finding (recorded, not asked; it
  travelled WITH `2007a20` -- in its commit message and in `browseChromeModel.ts`'s header -- and is still not taken up,
  see sec E.1).
- **The tag `v0.3.0-frontend-split`** at Stage 7 -- ask first, annotated, on the merge commit.
- **Not evidence:** the Stage-0 "19 OK" batch, the `P4.1` / `P4.2` / `P4.6` user passes (one-word reports). Outside P4: **R1**
  OWASP gate 1 (needs `NVD_API_KEY` -- never start a keyless NVD download), backend **D3 / D6**, `SECRETS.md` §2 rotation.
