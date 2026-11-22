# NoteNode DEPLOY PLAN -- the container half, as it stands

Rewritten minimal on the owner's word of 22 Nov 2026 ("Same job for the DEPLOY-PLAN.md"), the same treatment `docs/ARCHITECTURE.md` got at `2129d41`, `docs/MASTER_PLAN.md` at `d1e37c2` and `docs/README.md` at `494ed61`. The 643-line / 386,260 B version -- sections 0-47: four competing plans, the four-plans analysis, seven stop-state records, the version audit, three citation-map blocks and every per-act roll-call -- stands whole at `docs/DEPLOY-PLAN.md` in commit `494ed61` and returns byte for byte with `git checkout 494ed61 -- docs/DEPLOY-PLAN.md`.

What lives here: what the container half IS, the rulings that shaped it, what each deploy verb costs, and what waits on the owner. Not here: the application's shape (`ARCHITECTURE.md`), the run recipes (`RUNBOOK.md`), credentials (`SECRETS.md`), the phase board (`MASTER_PLAN.md`), session state (`STATE.md`). Facts live once.

Numbers below were re-taken by command by this hand on 22 Nov 2026. **`podman` is on no PATH this hand reaches, so 0 container, image, volume or pid was read here** -- every such figure is named as quoted from `docs/STATE.md` and is his half to re-take. Re-take anything before leaning on it; 0 number is inherited.

## 1. The half, read off the tracked files

| Path | Lines | What it is |
|---|---|---|
| `deploy/compose.yaml` | 726 | Compose Spec, **no `version:` key**. **6 services** -- `postgres` `:140`, `silo` `:176`, `keycloak_db` `:221`, `keycloak` `:252`, `frontend_host` `:367`, `backend` `:478` -- **4 named volumes** `notenode_db_data` `notenode_objects` `keycloak_data` `silo_image_data` `:717-726`, **7 `profiles:` lines**, **6 `healthcheck:` blocks** |
| `deploy/nginx.conf` | 141 | Static host for the built `dist`, the `location /api/` that cuts the prefix, and the `check-auth / logout / login / error` proxy to the app |
| `deploy/Containerfile.backend` | 167 | OCI name on purpose -- a `Containerfile` is accepted by any builder |
| `deploy/Containerfile.frontend` | 58 | `dist` + `nginx.conf` COPYed at build time |
| `.dockerignore` | 94 | What never enters either image |
| `deploy/.env.example` | 271 | **20 uncommented `NAME=` lines** plus the commented rest, each with its own note. The file that actually runs, `deploy/.env`, is git-ignored at `.gitignore:22` -- **0 byte of it was read by this hand** |
| `scripts/deploy.sh` | 373 | The verbs, section 3 |
| `scripts/stack.sh` | 243 | The NATIVE half -- start / stop per component, with the `JAVA_HOME` auto-detect (G11) |
| `scripts/preflight.sh` | 411 | Build-side checks, and the standing door list at every run |
| `setup/docker/postgresql.dockerfile` | 21 | **21 lines, 0 `COPY` line, no `notenodeadm` anywhere in it** -- this file's old claim of a "COPY path mismatch, `notenodeadm` vs `notenode`" was measured false and is named here rather than kept |

**Images, named as the compose file names them:** `postgres:16` for both databases `:146 :227`, `${SILO_IMAGE:-pgsty/silo:RELEASE.2026-10-26T00-00-00Z}` `:180`, `${KC_IMAGE:-docker.io/keycloak/keycloak:26.8.2}` `:256` (the native install was Keycloak 26.0.7; the container image moved off it), and the two built here -- `localhost/notenode-backend:local`, `localhost/notenode-frontend:local`.

**Doors come from variables, not from literals:** `${NOTENODE_DB_PORT:-5432}:5432` `:156`, `${SILO_PORT:-9000}` `:190`, `${KC_DB_PORT:-5434}` `:239`, `${KC_PORT:-8081}:8080` `:325`, `${FRONTEND_HOST_PORT:-8086}:80` `:381`, `${BACKEND_HOST_PORT:-8087}:8085` `:565`. What runs on this box is the ignored `.env`'s answer. `docs/STATE.md` re-took it on 22 Nov 2026 at **5433 / 5434 / 8081 / 8086 / 8087 / 9100** for the container half against the native half's **5173 / 5432 / 8085 / 9000**, 0 shared number -- his ruling of 22 Nov, verbatim: **"We should have a set of ports for the container and another set for the native one without overlap"**, carried in commit `b8a7611` because the plan section it was written into (`docs/PUBLISH-PLAN.md` sec 70) has since been removed.

**The app container's probe, with 0 actuator:** `compose.yaml:707` `curl -sf -o /dev/null http://localhost:${NOTENODE_SERVER_PORT:-8085}/login`, interval 10 s, timeout 5 s, retries 6, start period 45 s. It was measured before it was written: inside the running container `GET /login` answers **200** with 0 session and 0 credential, while `/check-auth`, `/error`, `/api/notes` and `/actuator/health` all answer **401** -- 401 and not 404 because the security filter answers before the router, which is the proof that no actuator health endpoint exists in this build. `-sf` makes the probe mean something: it reports healthy only when the application RENDERS a page. `docs/STATE.md` re-took six containers, all `(healthy)`.

**Which database each half writes -- ruled and closed, his word verbatim:** **"It is fine the container one use the container one and the native app on my side use the other one, close that."** Read out: the browser on 5173 and the harness both write to the **container's own copy** (`compose.yaml:612` `jdbc:postgresql://postgres:5432/${NOTENODE_DB_NAME:-notenode}`), and the native app on 8085 keeps the database his ignored `application-dev.yaml` names.

## 2. The `/api` mapping, ruled once, with its warning

`frontend/notenode-app/vite.config.ts` (83 lines) carries **0 `rewrite` rule** -- `grep -n rewrite` answers 4 hits and all four are comments. That is the ruling: `/api` travels ONCE and is cut ONCE, by the half that owns a `location /api/`, which is the static host at 8086. The 405 that this stretch spent days chasing was the dev proxy cutting `/api` twice -- the request arrived with no prefix left, matched the SPA location, and every application read answered the web page (`200 text/html`), while a POST to a static file is a 405 from nginx. Fixed at `50070c7` (vite 62 -> 83, 21 added / 1 removed), and the harness answered **26 PASSED / 0 FAILED** -- its first fully green run of the stretch.

**THE WARNING, written where it bites, not only in a chat:** if `VITE_BACKEND_URL` is ever pointed at a raw application door -- native **8085** or the container's published **8087** -- those halves map their routes with **no** `/api` and this file must grow a `rewrite` back. The file's own `http://localhost:8085` fallback beside 0 `rewrite` is already that shape. Changing a standing default is a ruling, never a fix. Keycloak's allow-list was priced by its answers rather than assumed: `localhost:8085` 200, `localhost:8086` 200, `localhost:8087` **400**, `localhost:5173` **400**.

## 3. `scripts/deploy.sh` -- the verbs, and the one that refuses

| Verb | What it does |
|---|---|
| `status` | reads the stack, writes nothing |
| `up` / `down` | the whole stack / its removal |
| `up-host` / `down-host` | the static host alone. `down-host` was measured to remove `notenode_frontend_host_1` ALONE, because that service declares 0 `depends_on` edge |
| `up-backend` / `recreate-backend` | the app container with `--no-deps`, **and the host recreated in the same verb** -- see the pairing below |
| `stop-backend` | stops the app container and nothing else (measured: `stop backend` removes nothing) |
| `down-backend` | **REFUSED, exit 2, with the reason printed** |
| `seed` | **prints text only, and never runs.** `psql` is on no PATH this shell reaches; every line it prints is the owner's hand, his database, his order -- the order `setup/sql/script.bat` already writes, with the container's published port in place |

**Why `down-backend` refuses, measured and not inferred:** `podman-compose 1.5.0 down --help` was read on this box and offers 0 `--no-deps`, while `deploy/compose.yaml:581-586` hangs `depends_on: postgres / silo / keycloak` (each `condition: service_healthy`) on the `backend` service. The first draft of the verb therefore **removed the standing four containers beside the app**. 0 volume was touched and `scripts/deploy.sh up` brought them back at exit 0; that is also why `stop-backend` exists and why `down-host` keeps its shape.

**The pairing habit, and the wall behind it:** every recreate of `notenode_backend_1` recreates `notenode_frontend_host_1` in the same verb. `deploy/nginx.conf` carries 0 `resolver` line and no variable upstream, so nginx resolves the `notenode_backend` alias ONCE at its own start-up -- without the pairing, `8086/api/notes` answers **`000`**, no answer at all, until the host is recreated.

## 4. The two `Cache-Control` rules

Landed at `29237dd` (`deploy/nginx.conf` 118 -> 141, 23 added / 0 removed).

| Location | Header | Why |
|---|---|---|
| `/assets/` `:133` | `public, max-age=31536000, immutable` plus `try_files $uri =404` | the names under `dist/assets/` are content-hashed, so a year in a browser cache cannot name a stale file; `=404` closes a real door -- a missing asset now answers 404 instead of falling through as an HTML 200 |
| `/` `:138` | `no-cache` | `index.html` is NOT hashed and it is the entry that names today's bundle, so every load re-checks it. This is the half that closed the defect of a window that had already loaded the app running the PREVIOUS build after a rebuild. `dist/vditor/` stays on the re-check half on purpose: 531 vendored files with UNHASHED names |

Proof read off the host after the recreate: `/` 200 `no-cache`, `/browse` 200 `no-cache`, a hashed `.js` and `.css` 200 `immutable`, a made-up asset **404 with 0 cache header**, `/vditor/...` and `/vite.svg` 200 `no-cache`, and `/api/notes` 401 carrying the APPLICATION's own `no-cache, no-store, max-age=0, must-revalidate` -- 0 line of nginx in that last one.

## 5. Session lifetime -- ruled 2 h, bracketed, not pinned

`backend/src/main/resources/application.yaml:33` `timeout: ${NOTENODE_SESSION_TIMEOUT:2h}` (the file stands 154 lines; the line landed at `c472572`, and it governs the native half too because the ignored `application-dev.yaml` carries 0 `timeout` line -- counts only, 0 credential printed). Before it, Spring Boot's own 30-minute default ruled a box that had 0 timeout line anywhere, and the harness failed on that repeatedly.

The measurement is three harness runs and 0 request from this hand between them: a session made at 15:45 was still serving the whole signed-in half at 17:41 -- **1 h 53 m 53 s** of quiet, 21 passed / 5 failed with 0 401 and 0 refused-login line in the log -- and was gone by 22:13, **4 h 30 m 54 s** of quiet, 4 passed / 22 failed with all 22 the same dead-session line. The bracket is wide because the owner put the box to sleep during the wait. To pin it to 10 minutes: a fresh login, one run at 1 h 55 m, one run 2 h 05 m after that run. 0 measured proof of the 2 h exists yet for the NATIVE half's own sessions, and 0 actuator exists so no endpoint can read a lifetime at all.

## 6. Rulings this half already carries

1. **Containers planned, hosted CI not wanted** -- his words verbatim: **"I want you to plan the docker containers"** and **"I am not interested in CI at the moment"**. 0 `.github`, 0 remote, and 0 CI file previewed since.
2. **His three requirements**, still the frame of every act here: **"I don't want to hardcode things for either docker or podman"**, **"no docker desktop nanny pure scripts"**, **"a full deployable on docker/podman"**. No desktop app, no always-on manager, no sign-in wall, no updater, no GUI-only step -- every act is a script in this repository.
3. **The no-hardcode rules that came out of them.** Name the standard, not the tool (`compose.yaml` Compose Spec, `Containerfile`). Detect the runtime at run time and **refuse with a named reason** if none exists -- 0 `docker run` / `podman run` in a script body. 0 daemon socket and 0 `//./pipe/` literal. Host access through `extra_hosts: host.docker.internal:host-gateway` only where truly needed, and never a literal IP. Data in named volumes, never a bind-mount of a Windows path. Ports from `.env`, above 1024, 0 `--privileged`, 0 host networking, services addressed by service name inside the network. Pin by tag now, record digests once a runtime exists here. Healthchecks in the spec, never `sleep 20`. One Containerfile a hosted CI could build unchanged. Root-vs-rootless is a machine fact kept in `.env`, not in code.
4. **The app container's health probe was ruled without actuator** -- `ASK 214` row 2, **"Implement 2."**, landed `bd207d2`: 31 lines added to `compose.yaml` (695 -> 726), 0 dependency, 0 jar rebuilt, 0 line of `backend/`.
5. **The object store is the half that holds the bytes.** `compose.yaml:653` `MINIO_URL: ${BACKEND_OBJECT_STORE_URL:-http://silo:9000}` and `:665 :666` `MINIO_ACCESS_KEY: ${BACKEND_OBJECT_ACCESS_KEY:-}` / `MINIO_SECRET_KEY: ${BACKEND_OBJECT_SECRET_KEY:-}` with 0 default written -- moved at his word **"You should be able to grab the secret pair, do A2"**, which is an explicit crossing of "0 credential value read or printed", named in the commit rather than smoothed. The native store was measured at `C:/Users/admin/Downloads/silo/storage/notenodebucket` = **28 directories, 23 `part.*` payloads, 1,070,562,641 B**; `docs/STATE.md` re-read it at 28 entries today. The container's own bucket volume held 0 objects when last read -- which is "new app", not "broken app".
6. **The container Keycloak database role's password is his own value**, ruled verbatim: **"Put a basic password like 'REDACTED-2026-11-15-see-docs-SECRETS-md-sec2', anyone will rechange it anyway"**. Applied as `ALTER ROLE`, then proven from a NON-loopback address -- accepted with his value, **`FATAL: password authentication failed`** with a deliberately wrong one. Note for the next hand: inside that container `pg_hba.conf` is `trust` on loopback and `scram-sha-256` everywhere else, so a loopback test proves nothing about a password -- and that is also why publishing `5434` matters.
7. **The harness guard says "this machine", not "loopback only."** `ASK 211` ruled **"A"** and landed `5f8dc78`: the typed-host regexes are gone, `assertLoopbackOnly` became `assertStaysOnThisMachine`, and the one non-loopback host it accepts is read at run time from Keycloak's own realm document (`e2e/helpers/session.ts:88` asks `http://localhost:8081/realms/notenode/.well-known/openid-configuration`) instead of being typed in a test file. After a WSL restart the harness re-measures and 0 file needs editing. Today `grep -rn "localhost:8081" frontend/notenode-app/e2e` answers 7 -- **1 is that door the harness asks at, 6 are quoted history in comments**, which is the honest end of the "7 lines to fix" row this file carried.

## 7. Findings named, 0 repaired

- `deploy/compose.yaml:313` carries a machine address as a tracked default -- `KC_HOSTNAME: http://${KC_PUBLIC_HOST:-172.28.171.126}:${KC_PORT:-8081}` -- against rule 3's "never a literal IP", and that value moves with a WSL restart. `.env.example:218` carries the same address commented out.
- `podman-compose 1.5.0` cannot build `frontend_host` on this box (`Dockerfile not found in .../deploy/deploy/Containerfile.frontend` -- it resolves the compose `dockerfile:` line against the compose file's own directory) and `scripts/deploy.sh` carries **0 build verb**. The working shape so far is a `podman build -f deploy/Containerfile.frontend ...` line run by hand.
- `deploy/nginx.conf` serves `dist/vditor/.p7-vditor-sync.stamp` at 200 -- the sync script's own marker file, sitting inside the served tree. 0 secret, 0 user data in it.
- A recorded window in the host's own access log: one content-hashed asset answered **404 four times** while the same path answered **200** minutes later on the same host, with 0 5xx anywhere in that log. **0 cause was ever named.** It is kept because the new `=404` rule is what made such a window visible at all.
- `docs/SECRETS.md` section 2: **rows 1, 3, 4, 5, 6 of the rotation checklist are still open** (row 2 done). Its object-store rows are no longer missing -- `grep -c BACKEND_OBJECT docs/SECRETS.md` answers 5.

## 8. What waits on the owner alone

Every login and every browser act. Both live databases, all `setup/sql`, any `psql`, and every line `deploy.sh seed` prints. The `KC_DB_PASSWORD` rotation sheet and the two object-store keys. The realm export if `--import-realm` is ever wanted -- `setup/dumps/kc-export/` holds **0** files today, and an export carries client-secret material, so it would be git-ignored like `setup/dumps/`. The `users` table and auto-provisioning. **Postgres 16-vs-17**: the stack pulls `postgres:16` while the dumps in `setup/dumps/` are archive version 1.16 (pg_dump 17.5) and `pg_restore --list` answers `unsupported version (1.16)` on this box. The backend image carrying the ignored dev file (`localhost/notenode-backend:local`, measured 549 MB, superseded images standing untagged -- soft delete only, 0 image removed). `chrome-installed`. Tags, branches, merges, pushes, publishing.

And one open `ASK 214` remainder, unasked since 14 Nov 2026: of its eleven rows, **row 2 landed** (the health probe), **row 1 was ruled and closed** (which database), **row 6 has since been answered** (the two object-store names now have SECRETS rows), and **rows 3, 5, 7, 8, 9, 10, 11 stand** -- `silo_image_data` (declared, created, mounted, 0 entries when last read), `realm-notenode.json`, `P7.6` (the bare `'/api'` literals, left as ruled at `ASK 84`), the `users` table, Postgres 16-vs-17, the backend image, tags / branch / push. Whether the container half is meant to become the primary route at all -- with 0 registry, 0 pushed image and 0 hosted CI -- is his question, not this file's.

## 9. Where the dated record of this stretch reads

Sections 16-47 of the old file are the step record, whole at `git show 494ed61:docs/DEPLOY-PLAN.md`. The acts themselves read in git, each with its own subject: `9587314` (`scripts/deploy.sh` written, 196 lines), `21b7eec` (the record that opened `P6.3` as work, on his word "Ok start P6.3"), `d337a53` (ASK 208 "do B" -- the 5th service gets a named way in and out), `149d7da` (R5 taken, "Do all A steps"), `516203e` (option A run against the live object store, refused, reverted), `b453576` (A2, the object-store pair), `0eeec55` (the app container gets its door), `da2740f` (the `backend` service added to `deploy/compose.yaml`), `9b7eee1` (`.env.example` gains the four names that service needs, 149 -> 189 lines), `a9ba3ba` (`up-backend` / `recreate-backend` / `stop-backend` and the `down-backend` refusal), `5f8dc78` (the harness guard), `29237dd` (`Cache-Control`), `bd207d2` (the health probe), `50070c7` (the proxy fix), `c472572` (the 2 h session), `fa7aac8` (the record of that session), `b8a7611` (the two port sets, 22 Nov). Ask numbering is the owner's alone; the highest number named in a tracked `docs/` file today is `ASK 234`, and the git log names as far as `ASK 302`.
