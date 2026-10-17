# Baseline captures (P0)

These files define **what "unchanged" means**. Run them before and after a phase and diff.

| File | What it is |
|---|---|
| `smoke-ui.md` | manual UI checklist — run after P1, P2, P3 and every P4 step |
| `smoke-YYYYMMDD.txt` | HTTP probe output written by `scripts/smoke.sh --save` — **none exist yet**, see ⚠️ below |
| `frontend-typecheck-2026-10-17.txt` | `vue-tsc -b` error list **as it stands today** (44 errors, 11 files) — P2's starting point, must shrink to 0 and never grow |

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

- `localhost:8080` is held by an **unrelated process**: PID 6900 = `python.exe`, an OpenAI-compatible
  local server (`BaseHTTP/0.6 Python/3.13.15`) that answers HTTP 404 for everything.
- Nothing is listening on `5432` (PostgreSQL), `8081` (Keycloak), `9000` (MinIO) or `5173` (Vite).

**Decision (taken during P1): NoteNode moves off 8080 and listens on `8085`.** `server.port` is now
`${NOTENODE_SERVER_PORT:8085}` in `application.yaml`, `scripts/smoke.sh` defaults to
`http://localhost:8085`, and `VITE_BACKEND_URL` / CORS / post-logout defaults all say `8085`.
The foreign server on 8080 is left alone.

```bash
netstat -ano | grep ":8085"          # the NoteNode backend must be here
tasklist //FI "PID eq 6900"          # the thing that owns 8080 (not ours)
cd backend && ./mvnw spring-boot:run                        # 8085 by default
scripts/smoke.sh --save                                     # BASE_URL defaults to :8085
BASE_URL=http://localhost:8090 scripts/smoke.sh --save       # if you override NOTENODE_SERVER_PORT
```

> Keycloak side effect: the OIDC redirect is `{baseUrl}/login/oauth2/code/keycloak`, so the client
> `notenode_backend` needs `http://localhost:8085/*` as a **Valid redirect URI** and
> `http://localhost:8085` as a **Web origin**. A realm still configured for `:8080` rejects the login.

### Update from the P1 run (same day)

- `5432` **is** listening now (PID 7448, PostgreSQL 16, `psql` at `C:\Program Files\PostgreSQL\16\bin`);
  the server has databases `notenode`, `keycloak`, `postgres`.
- `8081` (Keycloak), `9000` (MinIO) and `5173` (Vite) are still down, and `8080` is still PID 6900.
  Both dependencies **are installed on this machine**, they are just not started:
  `C:\Users\admin\Downloads\keycloak-26.0.7\keycloak-26.0.7\bin\kc.bat` (its `conf/keycloak.conf`
  already says `db=postgres`, `http-port=8081`) and `C:\Users\admin\Downloads\minio\minio.exe`
  (data dir `minio\storage`, which already contains `notenodebucket`).
- The backend cannot boot yet for a **data** reason: the live `notenode` database has only
  `note`, `note_history`, `notenode`, `notenode_history` — `notenode_attachments` is missing, so
  Hibernate aborts with `Schema validation: missing table [notenode_attachments]`.
  Fix with `psql -U postgres -d notenode -f setup/sql/attachmentsSchema.SQL` (or re-run
  `setup/sql/script.bat`, which now applies it too).

## Frontend baseline (P2 starting point, 2026-10-17)

```bash
cd frontend/notenode-app
npm run build      # vue-tsc -b && vite build  -> EXIT 2 (44 type errors)
npx vite build     # GREEN on its own: dist/ built in ~0.8 s
```

So today the frontend **bundles** but does **not typecheck** (Browse.vue 21, HistoryDialog.vue 9,
DesktopLayout/MobileLayout 3 each, router 2, AttachmentDialog 2, App.vue / main.ts / SearchBar.vue /
Login.vue 1 each). `Login.vue` even calls `sessionStore.resetSession()`, which the session store does
not expose. P2 may not add errors on top of this list; P2.6 (`npm run typecheck`) turns the red build
into a gate, and P3 must fix the `Login.vue` / session-store hole.

## Authenticated baseline

`/browse` requires a Keycloak session. To probe authenticated routes:

1. log in through the browser (`http://localhost:5173/browse` → Keycloak),
2. copy the `SESSION` cookie (DevTools → Application → Cookies),
3. `scripts/smoke.sh --auth --cookie "SESSION=..." --save`.
