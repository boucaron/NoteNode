# Documentation index

| Document | Read it when… |
|---|---|
| [HANDOFF.md](HANDOFF.md) | **Start here if a session was interrupted**: §0 *RESUME POINT* (what is done / what is left, in order, with a paste-ready resume prompt), then the P0 snapshot and gotchas G1–G40 |
| [MASTER_PLAN.md](MASTER_PLAN.md) | You want the phased plan: P0 hygiene → P1 Spring Boot 4 → P2 Quasar/toolchain → P3 PrimeVue cleanup → P4 split `Browse.vue` → P5 data/API correctness → P6 delivery & quality → P7 editor autonomy → P8 features |
| [P4-PLAN.md](P4-PLAN.md) | **You are working on P4 (splitting `Browse.vue`)**: the settled decisions (D8/D9/D10/D12/D13 + Vitest + the `api/` rename + P4.9 deferred), the step list with the exact commands, the gate recipes and the P4 rulebook (only the gotchas that bite P4), plus the running log table |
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
