# Documentation index

| Document | Read it when… |
|---|---|
| [HANDOFF.md](HANDOFF.md) | **Start here if a session was interrupted**: §0 *state + what is left* (repo shape, scoreboard, the R-table of open items, **no open defect** — `D-5` and `D-13` CLOSED 2026-10-19, `P4-LOG.md` §4), §1 the gotchas **G1-G54** (their authority — every other doc points here), §2/§3 pointers to the records that used to live in this file |
| [MASTER_PLAN.md](MASTER_PLAN.md) | You want the phased plan: P0 hygiene → P1 Spring Boot 4 → P2 Quasar/toolchain → P3 PrimeVue cleanup → P4 split `Browse.vue` → P5 data/API correctness → P6 delivery & quality → P7 editor autonomy → P8 features (+ §13 gate table) |
| [P4-PLAN.md](P4-PLAN.md) | **You are working on P4 (splitting `Browse.vue`)** — the live work sheet: everything in it is still to do or still binding. **The resume block at the top is what a new session reads** (§J is gone, 2026-10-21 third pass). §A state measured today, §B the settled decisions (D4 … **D27**, **D-17**, the `client.test.ts` ruling — do not re-ask them), §C scope, §D conventions, §E the remaining steps in fixed order (**`2h`** → Stage 8), §F the exact gate + capture recipes (§F.6 = the no-browser Quasar render probe, G45/G46), §R the P4 rulebook, §I a pointer to `P4-LOG.md` + the list of step names |
| [P4-LOG.md](P4-LOG.md) | You need what P4 has **already DONE**: §1 the running log (one row per step — commits, five gates, the capture pair, `any` left, what shipped), §0 the phase paragraph, §2 plan asked vs shipped, §3 the `P4.4` tree-defect brief, §4 the closed defects, §5 the dist hash chain, §6 what the render probe proved, §7 the measurement history moved out of `P4-PLAN` §A. A record, not a work sheet |
| [PHASE_RECORDS.md](PHASE_RECORDS.md) | You need a **closed** phase's record (P0 · P1 + P1.1 · P2 · P3, verbatim) or the **condensation ledger** — what was moved out of the live docs, and where it went |
| [../REPO_ANALYSIS.md](../REPO_ANALYSIS.md) | You want the audit: features, API map, data model, stack, every gap found, evidence |
| [SECRETS.md](SECRETS.md) | You need the credential inventory, the rotation checklist, and what is still in git history |
| [baseline/README.md](baseline/README.md) | You want to run/record the smoke baseline (HTTP + UI) used to prove "no regression" |
| [baseline/smoke-ui.md](baseline/smoke-ui.md) | You are about to test the app manually after a phase |
| `scripts/stack.sh`, `scripts/smoke.sh`, `scripts/shapes.sh` | You are running the harness itself: stack up/down, anonymous status codes, authenticated payload shapes (the three are described in `baseline/README.md`) |
| [../setup/README.md](../setup/README.md) | You are bootstrapping Postgres / Keycloak / MinIO or the backup flow |
| [../backend/README.md](../backend/README.md) | You are configuring or building the Spring Boot backend (`mvnw`) |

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
  before-version `git show 170e2ed:docs/P4-PLAN.md` + `logs/P4-PLAN.precondense-20261021c.md`); every move is listed in
  `PHASE_RECORDS.md` §2. Facts never live twice: the
  measurement belongs in `docs/baseline/`, the phase sign-off in `MASTER_PLAN` §4/§5/§6/§7.4, the
  gotchas in `HANDOFF` §1, the P4 step records in `P4-LOG` §1, the live plan in `P4-PLAN` §E. A pointer is not a
  second copy.
- Never write a count, a pid or a hash into a doc as if it were still true later (gotcha **G40**):
  re-measure it.
