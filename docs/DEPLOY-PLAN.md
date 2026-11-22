# DEPLOY PLAN -- the container half

Rewritten minimal 2026-11-22, at `7144084`. The old 643-line / 386,260 B version (sections 0-47: four competing plans, the analysis, the stop records, the version audit, the citation maps, every per-act roll-call) reads back whole at `git show 494ed61:docs/DEPLOY-PLAN.md`; the dated acts read in `git log` beside each path.

What lives here: what the container half IS, the rulings that bind it, what each verb costs, what waits on the owner. Not here: the application's shape (`ARCHITECTURE.md`), the run recipes (`RUNBOOK.md`), credentials (`SECRETS.md`), the phase board (`MASTER_PLAN.md`), session state (`STATE.md`). Facts live once.

`docker` and `podman` are on no PATH this hand reaches -- both `command -v` answer nothing -- so **0 container, image, volume or pid is claimed below**. The running side is read at run time with `scripts/deploy.sh status`. Every number below was re-taken from a tracked file at this stop; inherit none of them.

## 1. THE FILES

| Path | Lines | What it is |
|---|---|---|
| `deploy/compose.yaml` | 726 | Compose Spec, no `version:` key. **6 services** -- `postgres` `:140`, `silo` `:176`, `keycloak_db` `:221`, `keycloak` `:252`, `frontend_host` `:367`, `backend` `:478` -- **4 named volumes** `:717-726`, 7 `profiles:` lines, 6 `healthcheck:` blocks |
| `deploy/nginx.conf` | 141 | Static host for the built `dist`: cuts the `/api` prefix, proxies `check-auth / logout / login / error` to the app |
| `deploy/Containerfile.backend` | 167 | OCI name on purpose -- a `Containerfile` is accepted by any builder |
| `deploy/Containerfile.frontend` | 58 | `dist` + `nginx.conf` COPYed at build time |
| `.dockerignore` | 94 | What never enters either image |
| `deploy/.env.example` | 271 | 20 uncommented `NAME=` lines, each with its own note. The file that runs, `deploy/.env`, is git-ignored by the `.env` pattern at `.gitignore:22`; 0 byte of it was read here |
| `scripts/deploy.sh` | 373 | The verbs, section 4 |
| `scripts/stack.sh` | 243 | The NATIVE half: start / stop per component, `JAVA_HOME` auto-detect |
| `scripts/preflight.sh` | 411 | Build-side checks and the standing door list |
| `setup/docker/postgresql.dockerfile` | 21 | 0 `COPY` line, 0 `notenodeadm` in it -- this file's old "COPY path mismatch, `notenodeadm` vs `notenode`" claim was measured false |

**Images, as the file names them:** `postgres:16` for both databases (`:146`, `:227`), `${SILO_IMAGE:-pgsty/silo:RELEASE.2026-10-26T00-00-00Z}` (`:180`), `${KC_IMAGE:-docker.io/keycloak/keycloak:26.8.2}` (`:256`), plus the two built here -- `localhost/notenode-backend:local`, `localhost/notenode-frontend:local`.

**Every door is a variable with a default:** `${NOTENODE_DB_PORT:-5432}` `:156`, `${SILO_PORT:-9000}` `:190`, `${KC_DB_PORT:-5434}` `:239`, `${KC_PORT:-8081}:8080` `:325`, `${FRONTEND_HOST_PORT:-8086}:80` `:381`, `${BACKEND_HOST_PORT:-8087}:8085` `:565`. What runs on a box is the ignored `.env`'s answer.

**Two port sets, container and native, never overlapping** -- his word, 22 Nov 2026: "We should have a set of ports for the container and another set for the native one without overlap." The live numbers are read at run time, never carried between stops.

**The app container's probe, with 0 actuator:** `:707-711` -- `curl -sf -o /dev/null http://localhost:${NOTENODE_SERVER_PORT:-8085}/login`, interval 10 s, timeout 5 s, retries 6, start period 45 s. It was measured before it was written: inside the running container `GET /login` answers 200 with 0 session and 0 credential, while `/check-auth`, `/error`, `/api/notes` and `/actuator/health` all answer 401 -- 401 and not 404 because the security filter answers before the router, which is the proof that no actuator endpoint exists in this build. `-sf` makes the probe mean something: healthy only when the application RENDERS a page.

**Which database each half writes -- ruled and closed**, his word: "It is fine the container one use the container one and the native app on my side use the other one, close that." The container app reads `jdbc:postgresql://postgres:5432/${NOTENODE_DB_NAME:-notenode}` (`:612`); the native app keeps the database its ignored `application-dev.yaml` names.

## 2. THE `/api` MAPPING, RULED ONCE, WITH ITS WARNING

`frontend/notenode-app/vite.config.ts` (83 lines) carries **0 `rewrite` rule** -- `grep -n rewrite` answers 4 hits and all four are comments. `/api` travels ONCE and is cut ONCE, by the half that owns a `location /api/`: the static host at 8086. The 405 this stretch spent days chasing was the dev proxy cutting `/api` twice -- the request arrived with no prefix left, matched the SPA location, every application read answered the web page (`200 text/html`), and a POST to a static file is a 405 from nginx.

**THE WARNING, written where it bites:** if `VITE_BACKEND_URL` is ever pointed at a raw application door -- native 8085 or the container's published 8087 -- those halves map their routes with **no** `/api`, and this file must grow a `rewrite` back. The file's own `http://localhost:8085` fallback beside 0 `rewrite` is already that shape. Changing a standing default is a ruling, never a fix.

## 3. THE VERBS OF `scripts/deploy.sh`, AND THE ONE THAT REFUSES

| Verb | What it does |
|---|---|
| `status` | reads the stack, writes nothing |
| `up` / `down` | the whole stack / its removal (named volumes stay) |
| `up-host` / `down-host` | the static host alone; `down-host` removes `notenode_frontend_host_1` ALONE -- that service declares 0 `depends_on` edge |
| `up-backend` / `recreate-backend` | the app container with `--no-deps`, and the host recreated in the same verb |
| `stop-backend` | stops the app container and nothing else |
| `down-backend` | **REFUSED, exit 2, with the reason printed** |
| `seed` | **prints text only, and never runs.** `psql` is on no PATH this shell reaches; every line it prints is the owner's hand |

**Why `down-backend` refuses, measured:** `podman-compose 1.5.0 down --help` offers 0 `--no-deps`, while `compose.yaml:581-586` hangs `depends_on: postgres / silo / keycloak` (each `condition: service_healthy`) on `backend`. The first draft of the verb therefore removed the standing four containers beside the app. 0 volume was touched and `up` brought them back at exit 0 -- which is also why `stop-backend` exists.

**Why every backend recreate takes the host with it:** `deploy/nginx.conf` carries 0 `resolver` line and no variable upstream, so nginx resolves the `notenode_backend` alias ONCE at its own start-up. Without the pairing, `8086/api/notes` answers `000` -- no answer at all -- until the host is recreated.

## 4. THE TWO `Cache-Control` RULES

| Location | Header | Why |
|---|---|---|
| `/assets/` `:133` | `public, max-age=31536000, immutable` plus `try_files $uri =404` | names under `dist/assets/` are content-hashed, so a year in a browser cache cannot name a stale file; `=404` closes a door -- a missing asset answers 404 instead of falling through as an HTML 200 |
| `/` `:138` | `no-cache` | `index.html` is NOT hashed and it names today's bundle, so every load re-checks it. `dist/vditor/` stays on the re-check half on purpose: 531 vendored files with UNHASHED names |

`/api/notes` answers carrying the APPLICATION's own `no-cache, no-store, max-age=0, must-revalidate` -- 0 line of nginx in that one.

## 5. SESSION LIFETIME -- RULED 2 h, BRACKETED, NOT PINNED

`backend/src/main/resources/application.yaml:33` `timeout: ${NOTENODE_SESSION_TIMEOUT:2h}` (file 154 lines). It governs the native half too: the ignored `application-dev.yaml` carries 0 `timeout` line. Before it, Spring Boot's own 30-minute default ruled a box that had 0 timeout line anywhere, and the harness failed on that repeatedly.

The bracket stands from three harness runs: a session made at 15:45 was still serving the signed-in half 1 h 53 m later, and was gone 4 h 30 m after it. The bracket is wide because the owner put the box to sleep during the wait. To pin it: a fresh login, one harness run at 1 h 55 m, another 2 h 05 m after that. 0 measured proof of the 2 h exists yet for the NATIVE half's own sessions, and with 0 actuator no endpoint can read a lifetime at all. There is no `NOTENODE_SESSION_TIMEOUT` row in `deploy/.env.example` or `compose.yaml` -- on purpose.

## 6. RULINGS THIS HALF CARRIES

1. **Containers planned, hosted CI not wanted** -- "I want you to plan the docker containers", "I am not interested in CI at the moment". 0 `.github`, 0 remote, 0 CI file previewed since.
2. **His three requirements frame every act here:** "I don't want to hardcode things for either docker or podman", "no docker desktop nanny pure scripts", "a full deployable on docker/podman". No desktop app, no always-on manager, no sign-in wall, no updater, no GUI-only step -- every act is a script in this repository.
3. **The no-hardcode rules that came out of them.** Name the standard, not the tool (`compose.yaml` is Compose Spec, `Containerfile`). Detect the runtime at run time and refuse with a named reason if none exists; 0 `docker run` / `podman run` in a script body. 0 daemon socket and 0 `//./pipe/` literal. `extra_hosts: host.docker.internal:host-gateway` only where truly needed, never a literal IP. Data in named volumes, never a bind-mount of a Windows path. Ports from `.env`, above 1024. 0 `--privileged`, 0 host networking, services addressed by service name. Pin by tag now, record digests once a runtime exists here. Healthchecks in the spec, never `sleep 20`. One Containerfile a hosted CI could build unchanged. Root-vs-rootless is a machine fact kept in `.env`, not in code.
4. **The health probe was ruled without actuator** -- landed `bd207d2`: 31 lines added to `compose.yaml` (695 -> 726), 0 dependency, 0 jar rebuilt, 0 line of `backend/`.
5. **The object store is the half that holds the bytes.** `compose.yaml:653` `MINIO_URL: ${BACKEND_OBJECT_STORE_URL:-http://silo:9000}`, `:665` / `:666` `MINIO_ACCESS_KEY: ${BACKEND_OBJECT_ACCESS_KEY:-}` and `MINIO_SECRET_KEY: ${BACKEND_OBJECT_SECRET_KEY:-}` with 0 default written. The pair was taken by his explicit word -- "You should be able to grab the secret pair, do A2" -- an intentional crossing of "0 credential value read or printed", named in the commit rather than smoothed. How many bytes either store holds is a container-side reading, not a claim of this file.
6. **The container Keycloak database role's password is his own value** -- "Put a basic password like 'REDACTED-2026-11-15-see-docs-SECRETS-md-sec2', anyone will rechange it anyway". Applied as `ALTER ROLE`, then proven from a NON-loopback address: accepted with his value, `FATAL: password authentication failed` with a deliberately wrong one. For the next hand: inside that container `pg_hba.conf` is `trust` on loopback and `scram-sha-256` everywhere else, so a loopback test proves nothing about a password -- which is also why publishing `5434` matters.
7. **The harness guard says "this machine", not "loopback only"** -- landed `5f8dc78`: the typed-host regexes are gone, `assertLoopbackOnly` became `assertStaysOnThisMachine`, and the one non-loopback host it accepts is read at run time from Keycloak's own discovery document (`e2e/helpers/session.ts:88`). Today `grep -rn "localhost:8081" frontend/notenode-app/e2e` answers 7: 1 is that door, 6 are quoted history in comments.

## 7. FINDINGS NAMED, 0 REPAIRED

- `compose.yaml:313` carries a machine address as a tracked default -- `KC_HOSTNAME: http://${KC_PUBLIC_HOST:-172.28.171.126}:${KC_PORT:-8081}` -- against rule 3's "never a literal IP", and that value moves with a WSL restart. `.env.example:218` and `:271` carry the same address commented out.
- `podman-compose 1.5.0` cannot build `frontend_host` on this box (`Dockerfile not found in .../deploy/deploy/Containerfile.frontend` -- it resolves the compose `dockerfile:` line against the compose file's own directory) and `scripts/deploy.sh` carries **0 build verb** (its only `build` hits are comments at `:29` and `:334`). The working shape so far is a `podman build -f deploy/Containerfile.frontend ...` line run by hand.
- `deploy/nginx.conf` serves `dist/vditor/.p7-vditor-sync.stamp` at 200 -- the sync script's own marker, inside the served tree (53 B on disk). 0 secret, 0 user data in it.
- One window in the host's own access log: a content-hashed asset answered 404 four times while the same path answered 200 minutes later on the same host, 0 5xx anywhere in that log. **0 cause was ever named.** Kept because the `=404` rule is what made such a window visible at all.
- **Postgres 16 vs 17.** The stack pulls `postgres:16`, while the dump `setup/dumps/notenode_live_20261112.dump` carries archive version **1.16** -- its `PGDMP` header reads `01 0f 00 00`, taken off the file at this stop -- which this box's older `pg_restore` refused when that was last measured. The check needs `pg_dump` / `pg_restore`, and neither is on a PATH this hand reaches, so the version question stays open and its reading is the owner's.
- The backend image carries the ignored dev file (`localhost/notenode-backend:local`), with superseded images standing untagged. Soft delete only: 0 image removed, and the sizes are his reading to take.

## 8. WHAT WAITS ON THE OWNER ALONE

Every login and every browser act. Both live databases, all `setup/sql`, any `psql`, and every line `deploy.sh seed` prints. The `KC_DB_PASSWORD` rotation sheet and the two object-store keys -- the rotation checklist itself lives in `docs/SECRETS.md` section 5.3 and is not copied here. The realm export if `--import-realm` is ever wanted (`setup/dumps/kc-export/` holds 0 entries today, and an export carries client-secret material, so it would be git-ignored like `setup/dumps/`). The `users` table and auto-provisioning. `chrome-installed`. Tags, branches, merges, pushes, publishing.

And the question this file cannot answer: **whether the container half is meant to become the primary route at all**, with 0 registry, 0 pushed image and 0 hosted CI.

## 9. THE POINTERS THAT DRIFTED, AND WHERE A READER LANDS TODAY

Nine citations, on five lines, name a line number of this file or of `docs/DB-SECURITY-PLAN.md` that no longer exists. Every one drifted from a rewrite the owner ordered -- this file 643 -> 97 at `63e2c86`, `docs/DB-SECURITY-PLAN.md` 118 -> 66 at `aabac1e` -- and from nothing else. 0 citing line was edited: each sits inside a dated record this house keeps as written (**G40**). The map is written here so a reader who follows a stale number still lands somewhere true.

| Where the stale number stands | What it named | What reads true today |
|---|---|---|
| `docs/RUNBOOK.md:190` (`:482`), `:211` (`:482`, `:594`, `:600`), `:229` (`:594`, `:600`) and `frontend/notenode-app/README.md:89` (`:482`) | this file's three CITATION MAP blocks -- its own inbound-citation rows | 0 such block survives in this file; `63e2c86` dropped them, and no rewrite since has brought one back. The lines they quoted still read in their own files: `docs/RUNBOOK.md:16` (the Keycloak row), `:65` (the client-secret recipe), `:136` (the absent-dependencies row) were each read at this stop |
| `docs/RUNBOOK.md:167` and `:229` (`DB-SECURITY-PLAN.md:92`) | that plan's old measurements block, the one naming PostgreSQL 16.8 | the fact reads at `setup/sql/p8_34_activeFlagOnTagLinks.SQL:47` -- "16.8, read off the boot log of 2026-11-10", line read whole at this stop |

**ONE OF THEM LANDS ON A BLANK LINE, AND THAT IS A FINDING, NOT A SLIP.** The old `DEPLOY-PLAN.md:482` row claimed `frontend/notenode-app/README.md:51` as its target. That file stands **91** lines and its line **51** is **empty** (`sed -n '51p' ... | cat -A` answers `$`). Named here, 0 repaired, 0 line of that file touched -- it sits under `frontend/notenode-app`, where editing a `.md` owes a gate run this act does not owe.

`docs/README.md` prints this file's true length and `docs/STATE.md` carries the re-taken count of every dangling citation. Both were updated by the same ordered act that produced this section.
