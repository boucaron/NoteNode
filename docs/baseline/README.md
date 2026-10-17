# Baseline captures (P0)

These files define **what "unchanged" means**. Run them before and after a phase and diff.

| File | What it is |
|---|---|
| `smoke-ui.md` | manual UI checklist — run after P1, P2, P3 and every P4 step |
| `smoke-YYYYMMDD.txt` | HTTP probe output written by `scripts/smoke.sh --save` — **none exist yet**, see ⚠️ below |

## How to capture the HTTP baseline

```bash
# 1. start the stack (Postgres + MinIO + Keycloak + backend)
cd backend && mvnw spring-boot:run

# 2. from the repository root
scripts/smoke.sh            # quick look, no file written
scripts/smoke.sh --save     # writes docs/baseline/smoke-YYYYMMDD.txt
scripts/smoke.sh --auth --cookie "SESSION=<value from your browser>"   # authenticated pass
```

## ⚠️ State found during P0 (2026-10-17)

`scripts/smoke.sh` could **not** record a baseline: the NoteNode stack was not running.

- `localhost:8080` is held by an **unrelated process**: PID 6900 = `python.exe`, a
  `BaseHTTP/0.6 Python/3.13.15` server that answers HTTP 404 for everything.
- Nothing is listening on `5432` (PostgreSQL), `8081` (Keycloak), `9000` (MinIO) or `5173` (Vite).

Free the port (or pick another one) before the first real baseline run:

```bash
netstat -ano | grep ":8080"          # → PID
tasklist //FI "PID eq 6900"          # → what it is
# then, in backend/: mvnw spring-boot:run -Dspring-boot.run.arguments=--server.port=8085
# and probe it with:  BASE_URL=http://localhost:8085 scripts/smoke.sh --save
```

## Authenticated baseline

`/browse` requires a Keycloak session. To probe authenticated routes:

1. log in through the browser (`http://localhost:5173/browse` → Keycloak),
2. copy the `SESSION` cookie (DevTools → Application → Cookies),
3. `scripts/smoke.sh --auth --cookie "SESSION=..." --save`.
