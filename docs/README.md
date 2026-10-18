# Documentation index

| Document | Read it when… |
|---|---|
| [HANDOFF.md](HANDOFF.md) | **Start here if a session was interrupted**: §0 *state + what is left* (repo shape, scoreboard, the R-table of open items, open defects), §1 the gotchas **G1–G45** (their authority — every other doc points here), §2 one record per finished phase, §3 what was condensed away and where it is |
| [MASTER_PLAN.md](MASTER_PLAN.md) | You want the phased plan: P0 hygiene → P1 Spring Boot 4 → P2 Quasar/toolchain → P3 PrimeVue cleanup → P4 split `Browse.vue` → P5 data/API correctness → P6 delivery & quality → P7 editor autonomy → P8 features (+ §13 gate table) |
| [P4-PLAN.md](P4-PLAN.md) | **You are working on P4 (splitting `Browse.vue`)**: §A state measured today, §B the settled decisions D8–D19, §C scope, §E the remaining steps in fixed order, §F the exact gate + capture recipes (§F.6 = the no-browser Quasar render probe, G45), §R the P4 rulebook, §I the running log, **§J the resume prompt to paste** |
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
  its completed half collapses to one row per step and the removed text stays reachable in git
  (`P4-PLAN.md` 900 → 294 lines and `HANDOFF.md` 624 → 154, both condensed 2026-10-18;
  the pre-condensation versions are `git show a7202c3:docs/<file>`). Facts never live twice: the
  measurement belongs in `docs/baseline/`, the phase sign-off in `MASTER_PLAN` §4/§5/§6/§7.4, the
  gotchas in `HANDOFF` §1.
- Never write a count, a pid or a hash into a doc as if it were still true later (gotcha **G40**):
  re-measure it.
