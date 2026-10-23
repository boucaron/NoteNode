# Documentation index

| Document | Read it when… |
|---|---|
| [HANDOFF.md](HANDOFF.md) | **Start here if a session was interrupted**: §0 *state + what is left* (repo shape, scoreboard, the R-table of open items, **no open defect** — `D-5` and `D-13` CLOSED 2026-10-19, `P4-LOG.md` §4), §1 the gotchas **G1-G56** (their authority — every other doc points here), §2/§3 pointers to the records that used to live in this file |
| [MASTER_PLAN.md](MASTER_PLAN.md) | You want the phased plan: P0 hygiene → P1 Spring Boot 4 → P2 Quasar/toolchain → P3 PrimeVue cleanup → P4 split `Browse.vue` → P5 data/API correctness → P6 delivery & quality → P7 editor autonomy → P8 features (+ §13 gate table) |
| [P5-PLAN.md](P5-PLAN.md) | **You are working on P5 (data and API correctness)** -- the live work sheet, written 2026-10-23 before any P5 code and RE-POINTED at the `P5.0` code-and-pair close. RESUME-HERE block at the top; sec A the four calls this writing took on the user's "do all P5" (each reversible with one word); sec B findings F1-F7 recorded and NOT fixed (D18, with F5 confirmed and F6 corrected by measurement); sec C the rungs in order, `P5.0` CLOSED plus THE ADOPTED EXECUTION ORDER for `P5.8` -> `P5.1` (the user's ruling; `P5.9` sits at position 3 because of ruling D3 = B) with the pre-answer "BLOCKED" table kept below it as history; sec D the inherited rulebook; sec E the exact gate, pair, token and backend-build recipes; sec F what "P5 done" means and what cannot be signed off yet |
| [P5-LOG.md](P5-LOG.md) | You need what P5 has **already DONE** (record, not work sheet): sec 0 the live facts at this close, sec 1 one row per rung -- the two `P5.0` code commits and the rung's capture pair, with gates and pairs, sec 2 the dist chain `bc5ec599...` -> `11521fbb...` -> `998fecc4...` and its A/B readings, sec 3 **what this phase's own writing got wrong** and how each error was named and corrected, sec 3a the answers that closed the phase's opening asks (candidates D-28 and D-29 CLOSED, D3 = B, live SQL and the backend restart both YES), sec 4 what is NOT closed: the one unanswered browser item (it asked for a WRITE and the measurement says the write did not happen), `P5.8` - `P5.1` unstarted |
| [P4-PLAN.md](P4-PLAN.md) | **You are working on P4 (splitting `Browse.vue`)** — the live work sheet: everything in it is still to do or still binding. **The resume block at the top is what a new session reads** (§J is gone, 2026-10-21 third pass). §A state measured today, §B the settled decisions (D4 … **D27**, **D-17**, the `client.test.ts` ruling — do not re-ask them), §C scope, §D conventions, §E the remaining steps in fixed order (**`2h`** → Stage 8), §F the exact gate + capture recipes (§F.6 = the no-browser Quasar render probe, G45/G46), §R the P4 rulebook, §I a pointer to `P4-LOG.md` + the list of step names |
| [P4-LOG.md](P4-LOG.md) | You need what P4 has **already DONE** (condensed 2026-10-23, second pass): §0 the live facts of the close (merge commits, the two tags, the audit-fix state, the browser-pass answer, **the dist chain tip the next close inherits**, the named open asks), §1 one compact row per step (commits + pair, `npm test` at that step, what shipped), §4 the closed defects + the rulings that bind future work + **what P4 hands to P5 (D-28 / D-29)**, §5 the chain and its measurement rules, §6 what the render probe proved. **§2 / §3 / §7 are stubs naming what moved out and where the text is.** A record, not a work sheet |
| [PHASE_RECORDS.md](PHASE_RECORDS.md) | You need a **closed** phase's record (P0 · P1 + P1.1 · P2 · P3, verbatim) or the **condensation ledger** — what was moved out of the live docs, and where it went |
| [../REPO_ANALYSIS.md](../REPO_ANALYSIS.md) | You want the audit: features, API map, data model, stack, every gap found, evidence |
| [SECRETS.md](SECRETS.md) | You need the credential inventory, the rotation checklist, and what is still in git history |
| [baseline/README.md](baseline/README.md) | You want to run/record the smoke baseline (HTTP + UI) used to prove "no regression" |
| [baseline/smoke-ui.md](baseline/smoke-ui.md) | You are about to test the app manually after a phase |
| `scripts/stack.sh`, `scripts/smoke.sh`, `scripts/shapes.sh` | You are running the harness itself: stack up/down, anonymous status codes, authenticated payload shapes (the three are described in `baseline/README.md`) |
| [../setup/README.md](../setup/README.md) | You are bootstrapping Postgres / Keycloak / MinIO or the backup flow |
| [../backend/README.md](../backend/README.md) | You are configuring or building the Spring Boot backend (`mvnw`) |

**NAMED, NOT RETYPED (G40):** the `P4-PLAN.md` row above still opens "You are working on P4" and still says
"everything in it is still to do or still binding". P4 is CLOSED, MERGED and TWICE TAGGED and every step in that file is
DONE; the row carries arrow and section-symbol characters, so this pass adds THIS line instead of editing that one. The
live work sheet from 2026-10-23 on is `P5-PLAN.md`.

## Conventions

- Plans and audits are markdown tables, one row per fact, with the file/endpoint named as evidence.
- Every phase in `MASTER_PLAN.md` has an exit gate; a phase is not "done" until its gate passes.
- Behaviour-preserving phases (P3, P4) are validated against `baseline/`, never by eyeballing.
- **Docs are condensed, never trimmed blind.** When a working doc outgrows what a session can read,
  its completed half **moves to a record file** and the live doc keeps a pointer.
  Passes so far: `P4-PLAN.md` 900 → 294 and `HANDOFF.md` 624 → 156 (both condensed 2026-10-18, versions
  `git show a7202c3:docs/<file>`), then the same day the completed halves were **moved out** — `HANDOFF.md`
  46 → 33 KB and `P4-PLAN.md` 71 → 41 KB, the done content verbatim in `P4-LOG.md` + `PHASE_RECORDS.md`
  (before that move: `git show d4b5721:docs/<file>`), then `P4-PLAN.md` **1 671 → 479 lines / 214 → 57 KB** (condensed
  2026-10-21, third pass: the superseded resume blocks + the done-side narration out; ledger `PHASE_RECORDS.md` §2.3,
  before-version `git show 170e2ed:docs/P4-PLAN.md` + `logs/P4-PLAN.precondense-20261021c.md`), then `P4-LOG.md`
  **802 → 308 lines / 360 → 40 KB** (condensed 2026-10-23: rows that were up to 15 000 characters on ONE line, the
  per-rung hash-chain narration and the stale `P4-PLAN` §A measurement rows out; ledger `PHASE_RECORDS.md` §2.16,
  before-version `git show ad506f9:docs/P4-LOG.md` + `logs/P4-LOG.precondense-20261023a.md`); every move is listed in
  `PHASE_RECORDS.md` §2. Facts never live twice: the
  measurement belongs in `docs/baseline/`, the phase sign-off in `MASTER_PLAN` §4/§5/§6/§7.4, the
  gotchas in `HANDOFF` §1, the P4 step records in `P4-LOG` §1, the live plan in `P4-PLAN` §E. A pointer is not a
  second copy.
- **RE-MEASURED AT THE `P4-LOG.md` CONDENSE CLOSE (2026-10-23, G40), stated here rather than retyped into the line
  above it:** that line carries arrow characters, so editing it would put non-ascii on a MODIFIED line for no gain --
  the same rule `HANDOFF.md` sec 0.1's Tags row follows. The condensed file measures **323 lines / 42 316 B**
  (`grep -c ''` and `wc -c` on the file the pass left, re-read off the committed blob in `logs/p5_c0_sizes.txt`), not 308. Removals measured off the pre-condense copy
  (`logs/P4-LOG.precondense-20261023a.md`, 360 410 B = `git show ad506f9:docs/P4-LOG.md` byte for byte): old sec 1
  rows 90-137 = 243 698 B in 48 rows, longest single line 14 825 characters; sec 2 141-153 = 2 586 B; sec 3 155-169 =
  5 621 B; sec 5 342-756 = 52 480 B; sec 6 259-300 = 8 479 B; sec 7 789-802 = 5 023 B; old sec 0 18-79 = 13 997 B.
- Never write a count, a pid or a hash into a doc as if it were still true later (gotcha **G40**):
  re-measure it.
