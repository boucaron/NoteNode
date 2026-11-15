# deploy/ -- the container half of this stack, and what each command costs

Written 2026-11-15 at the owner's word verbatim **"do PB4"** (`docs/PUBLISH-PLAN.md` section 2 row **PB4**). Before this
file, `deploy/` had **0** README: a stranger met `compose.yaml` (726 lines / 62,371 B of it) with no map.

**Read this file for the shape and the costs. Read `docs/DEPLOY-PLAN.md` (47 sections, 565 lines, 360 KiB today) for the
rulings behind it.** Facts never live twice: no ruling is re-stated here, only pointed at.

**G40.** Every number below was re-taken by command at 15 Nov 2026 19:57 on one machine. If yours disagrees, yours is
right and this file has gone stale. 0 credential value is printed here -- `deploy/.env` is not in the repository (it is
git-ignored at `.gitignore:22`) and this file read no value out of `deploy/.env.example` either.

---

## 1. What is in this folder

| File | Tracked? | Lines / bytes | What it is |
|---|---|---|---|
| `compose.yaml` | yes | 726 / 62,371 | the stack: 6 services, 4 named volumes, 1 project name (`notenode`) |
| `Containerfile.backend` | yes | 167 / 14,775 | builds the app image from the jar this repository builds |
| `Containerfile.frontend` | yes | 58 / 4,527 | builds the static front host from the **already-built** `dist/` |
| `nginx.conf` | yes | 141 / 10,605 | the config that front host runs |
| `.env.example` | yes | 252 / 19,704 | the template: **20** active key lines + **10** commented-out key lines |
| `.env` | **NO** -- `.gitignore:22` | -- | the live file on one machine. It is not published and never should be |

## 2. The six services and their doors

Every published port is read from an environment name; the only literal default carrying an address is
`KC_PUBLIC_HOST` at `compose.yaml:313`, and the file itself says that address **moves when WSL restarts**.
`scripts/deploy.sh status` prints all six ports with who holds each one.

| Service | Published (default -> container) | Stands behind a profile? | Note |
|---|---|---|---|
| `postgres` | `${NOTENODE_DB_PORT:-5432}` -> 5432 | no | the application database |
| `silo` | `${SILO_PORT:-9000}` -> 9000 | no | the object store; its Console stays unpublished, exactly as the native stack leaves 9001 closed |
| `keycloak_db` | `${KC_DB_PORT:-5434}` -> 5432 | no | Keycloak's own database, kept separate so a restore can be run from either side |
| `keycloak` | `${KC_PORT:-8081}` -> 8080 | no | the issuer; 8443 and 9000 are exposed by the image and deliberately NOT published |
| `frontend_host` | `${FRONTEND_HOST_PORT:-8086}` -> 80 | **yes: `host`** | nginx serving the built `dist/` at `http://127.0.0.1:8086` |
| `backend` | `${BACKEND_HOST_PORT:-8087}` -> 8085 | **yes: `backend`** | the API door. It opens on 8087 and not on 8085 because 8085 belongs on this box to the NATIVE backend, and taking it would mean stopping a native process -- the owner's hand alone. A browser sign-in through 8087 is a second act with its own cost (`docs/DEPLOY-PLAN.md` section 30) |

**The four named volumes:** `notenode_db_data`, `notenode_objects`, `keycloak_data`, `silo_image_data`. All four are
declared in `compose.yaml` so a `down` cannot orphan them, and **no script in this repository ever removes one** (house
rule: soft delete only, never purge). `scripts/deploy.sh down -v` answers **REFUSED** with that reason printed.

**The two images, pinned by ARG name so you can override them without editing a file:**
`Containerfile.backend` -> `BACKEND_RUNTIME_IMAGE=docker.io/library/eclipse-temurin:17`;
`Containerfile.frontend` -> `FRONTEND_RUNTIME_IMAGE=docker.io/library/nginx:1.31.8-alpine`.

**`nginx.conf`, read off its own `location` blocks:** it listens on 80 inside its container with `server_name _`. THREE
blocks proxy to the app container -- `location /api/`, the one block `location ~ ^/(check-auth|logout|login|error)(/|$)`,
and `location ~ ^/oauth2/`. TWO serve the static front end out of `/usr/share/nginx/html`: `location /assets/`
(`try_files $uri =404`, cached immutable) and `location /` (`try_files $uri $uri/ /index.html`, `no-cache`). The trailing
slash on the `/api` `proxy_pass` is what strips `/api`, the nginx form of what the dev server's rewrite does. The proxy
target is the host name `notenode_backend`, and that name now comes from the stack network instead of from a machine
address: 0 IP is written in `compose.yaml` for it.

## 3. `scripts/preflight.sh` -- the cheap first command

`scripts/preflight.sh` prints what it found and then every named refusal. `scripts/preflight.sh --resolve` prints four
machine-readable lines and only when nothing was refused. It reads the machine: which container tool exists and on which
side of the WSL border it lives, the WSL distros, whether the images named in `deploy/.env` are present, and who holds
each port. **It starts nothing and writes nothing**, so a refusal costs 0 retry and 0 cleanup.

## 4. `scripts/deploy.sh` -- twelve verbs, and what each one costs

It never types `docker run` or `podman run`: it asks `scripts/preflight.sh --resolve` for the tool, the compose command
and the side of the border, and refuses when that answer is a refusal.

| Verb | What it does | Cost / limit |
|---|---|---|
| `preflight` | runs the report above | read-only |
| `status` | the resolved plan + who holds each of the six ports + `compose ps` | read-only |
| `up` | `compose up -d` for the **standing four** (`postgres`, `silo`, `keycloak_db`, `keycloak`) after preflight passes | puts 4 containers on the machine; reaches nothing behind a profile; a fresh volume boots empty |
| `up-host` | `--profile host up -d` for `frontend_host` alone | builds only if the image named there is absent |
| `down-host` | `--profile host down` for `frontend_host` alone | 0 volume touched (that service declares none) |
| `up-backend` | `--profile backend up -d --no-deps` for `backend`, then the same verb recreates `frontend_host` | nginx resolves its alias at its own start-up, which is why the two are one verb |
| `recreate-backend` | the same pairing plus `--force-recreate` on the app container | the heavier form |
| `stop-backend` | `--profile backend stop` for `backend` alone | measured form, not an inference |
| `down-backend` | **REFUSED**, reason printed | measured behaviour of the compose tool on this box, kept as a refusal instead of a surprise |
| `down` | `compose down` for the default profile | leaves all four named volumes AND `frontend_host` in place; `down -v` / `--volumes` / `--rmi` / `--remove-orphans` answer **REFUSED** |
| `seed` | **PRINTS** the SQL commands and runs 0 of them | the SQL is the owner's hand, his `psql`, his database (see `docs/SECRETS.md` for the credential gate: `setup/sql/script.bat` exits 1 when `NOTENODE_DB_PASSWORD` is empty, and again for `NOTENODE_APP_DB_PASSWORD`) |
| `help` | prints this script's own header | 0 |

**What `deploy.sh` never does** (its own header, in force): 0 install; 0 pull of its own choosing -- `scripts/preflight.sh`
refuses an absent image unless the owner wrote `ALLOW_PULL=1` in his git-ignored `deploy/.env`; 0 credential printed and
0 credential placed on a command line; 0 read of `backend/src/main/resources/application-dev.yaml`; 0 `psql`, 0 SQL
applied, 0 database read; 0 volume removed; 0 process killed except by asking the compose tool to stop the services this
stack declared; 0 restart of the native stack -- `scripts/stack.sh` stays the only thing that touches it, and preflight
refuses while a native holder stands on a port.

## 5. What this half needs that this box may not have

- **A container engine.** `docker` and `podman` both answer NOT on PATH on this machine at 15 Nov 2026 19:57. On this
  box the engine arrives through **WSL**, and `scripts/preflight.sh` is the command that names which side you are on.
- **A built `dist/`** for the front host: `frontend_host` serves files copied INTO its image; it builds nothing of the
  application itself. `scripts/gate.sh` (or `npm run build` in `frontend/notenode-app`) is the offline way to produce it.
- **Your own `deploy/.env`.** Copy the shape from `.env.example`, put your own values in it, and keep it out of git -- it
  already is, at `.gitignore:22`.
- **Free ports.** 8086 and 8087 are the two this half adds; 5432, 5434, 8081, 8085, 9000 and 5173 belong to the other
  halves of this stack. Who holds any of them right now is not written here -- `scripts/preflight.sh` and
  `scripts/deploy.sh status` name the holder, and preflight refuses while a native process stands on a port the container
  half wants.
- **The build context.** `.dockerignore` at the repository root (5,293 B, tracked) filters what the images see. It names
  `frontend/notenode-app/dist/` as ignored and re-includes it for the front image -- that re-include is the reason the
  front image can COPY the built `dist/` at all (measured today: 538 files, 25,312 KiB).

## 6. The order that costs least

```bash
scripts/preflight.sh            # read-only; a refusal here costs 0 cleanup
scripts/deploy.sh status        # read-only; names the tool, the plan and every port holder
scripts/deploy.sh up            # 4 containers up; 0 volume created is ever removed here
scripts/deploy.sh status        # read it again
scripts/deploy.sh up-host       # the static front host at http://127.0.0.1:8086
scripts/deploy.sh down          # containers down; the 4 named volumes stay
scripts/deploy.sh down-host     # stops frontend_host; 0 volume touched
```

`seed` is deliberately not in that list: it is printed text, and running any of it is the owner's act.

## 7. What is NOT here

No published Keycloak Console or 8443. No published object-store Console port. No volume-removal path in any script. No
host networking (`network_mode: "host"` was tried on the app service and removed on the owner's word). No machine address
hard-coded into `compose.yaml` for the backend alias. No CI and no git remote anywhere in this repository, so none of this
runs itself. And `deploy/README.md` was absent until this file.

**The index state of the tools, re-taken here rather than inherited:** `docs/README.md` carries **one** row naming
`scripts/stack.sh`, `scripts/smoke.sh` and `scripts/shapes.sh` (that row is at its line 21). It carries **no row** for
`deploy.sh`, `preflight.sh`, `api-contract.sh`, `sync-vditor-assets.sh`, `osv-scan.py`, `schema-freshness.py` or
`cdn-audit.py`; `grep -c` against `docs/README.md` answers 0 for `api-contract.sh`, `preflight.sh`, `osv-scan.py`,
`schema-freshness.py` and `sync-vditor-assets.sh`, and its prose mentions of `gate.sh`, `deploy.sh` and `cdn-audit.py`
are sentences inside other documents' rows, not rows of their own. Naming that gap is a finding; closing it is an act for
the owner's word, not this pass's.

## 8. What this file does NOT do

It rules nothing and starts nothing. It does not close a `MASTER_PLAN` row, a leftovers row, `P7` `ROW 6` (parked, its
checker still answering `exit 1` by design), or any row of `docs/PUBLISH-PLAN.md` beside **PB4**. It authorises no pull,
no install, no container start, no SQL, no login, no credential entry. It describes what the scripts do and never runs
them. -- 2026-11-15
