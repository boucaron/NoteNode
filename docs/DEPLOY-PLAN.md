# DEPLOY PLAN -- the container half

What the container half is, the rulings that bind it, what each verb costs, and what waits on the owner. Rewritten minimal 22 Nov 2026, at the stop after `a575c6d`; the 643-line / 386,260 B version reads back at `git show 494ed61:docs/DEPLOY-PLAN.md`, and the dated acts read in `git log` beside each path.

Not here, because facts live once: the application's shape (`ARCHITECTURE.md`), run recipes and who holds each door (`RUNBOOK.md`), credentials and the rotation checklist (`SECRETS.md`), session state (`STATE.md`), the phase board (`MASTER_PLAN.md`).

`docker`, `podman`, `pg_dump` and `pg_restore` are on no PATH this hand reaches, so 0 container, image, volume, pid or restore result is claimed below -- the running side is read with `scripts/deploy.sh status`, by his hand. Every number here was re-taken from a tracked file at this stop; inherit none.

## 1. THE FILES

| Path | Lines | What it is |
|---|---|---|
| `deploy/compose.yaml` | 726 | Compose Spec, no `version:` key. **6 services** -- `postgres` `:140`, `silo` `:176`, `keycloak_db` `:221`, `keycloak` `:252`, `frontend_host` `:367`, `backend` `:478` -- **4 named volumes** `:717 :718 :722 :726`, 7 `profiles:` lines, 6 `healthcheck:` blocks |
| `deploy/nginx.conf` | 141 | Static host for the built `dist`: cuts `/api` (`:59`), proxies `check-auth / logout / login / error` (`:95`), sets the two cache rules (`:133`, `:138`) |
| `deploy/Containerfile.backend` | 167 | OCI name on purpose -- a `Containerfile` is accepted by any builder |
| `deploy/Containerfile.frontend` | 58 | `dist` + `nginx.conf` COPYed at build time |
| `.dockerignore` | 94 | What never enters either image |
| `deploy/.env.example` | 271 | 20 uncommented `NAME=` lines, each noted. `deploy/.env` (the file that runs) is git-ignored by the `.env` pattern at `.gitignore:22`; 0 byte of it was read here |
| `scripts/deploy.sh` | 373 | The verbs, section 4. 0 build verb |
| `scripts/stack.sh` | 243 | The NATIVE half: start / stop per component, `JAVA_HOME` auto-detect |
| `scripts/preflight.sh` | 411 | Build-side checks and the standing door list |
| `setup/docker/postgresql.dockerfile` | 21 | 0 `COPY` line, 0 `notenodeadm` in it -- this file's old "COPY path mismatch" claim measured false |

## 2. THE SHAPE

**Images, as the file names them:** `postgres:16` twice (`:146`, `:227`), `${SILO_IMAGE:-pgsty/silo:RELEASE.2026-10-26T00-00-00Z}` (`:180`), `${KC_IMAGE:-docker.io/keycloak/keycloak:26.8.2}` (`:256`), and the two built here (`localhost/notenode-backend:local`, `localhost/notenode-frontend:local`).

**Every door is a variable with a default:** `5432` `:156`, `9000` `:190`, `5434` `:239`, `8081` `:325`, `8086` `:381`, `8087` `:565`. What runs on a box is the ignored `.env`'s answer. **Container and native ports never overlap** -- his word, 22 Nov: "We should have a set of ports for the container and another set for the native one without overlap."

**The app probe, and 0 actuator:** `:707-711` curls `http://localhost:${NOTENODE_SERVER_PORT:-8085}/login` with `-sf`, interval 10 s, timeout 5 s, retries 6, start period 45 s. It reports healthy only when the application RENDERS a page. No actuator health endpoint exists in this build (`/actuator/health` answers 401, not 404 -- the security filter speaks before the router), and 0 dependency was added for the probe.

**Which database each half writes -- ruled and closed:** "It is fine the container one use the container one and the native app on my side use the other one, close that." The container app reads `jdbc:postgresql://postgres:5432/${NOTENODE_DB_NAME:-notenode}` (`:612`); the native app reads what its ignored `application-dev.yaml` names.

## 3. THE `/api` MAPPING, RULED ONCE

`frontend/notenode-app/vite.config.ts` (83 lines) carries **0 `rewrite` rule** -- `grep -n rewrite` answers 4 hits, all four comments. `/api` travels ONCE and is cut ONCE, by the half that owns a `location /api/`: the static host at 8086. A dev proxy cutting it twice is what once made every application read answer the web page and turned a POST into a 405.

**THE WARNING:** if `VITE_BACKEND_URL` is ever pointed at a raw application door -- native 8085, or the container's published 8087 -- those halves map their routes with **no** `/api` and this file must grow a `rewrite` back. The file's own `http://localhost:8085` fallback beside 0 `rewrite` is already that shape. Changing a standing default is a ruling, never a fix.

## 4. THE VERBS OF `scripts/deploy.sh`

| Verb | What it does |
|---|---|
| `status` | reads the stack, writes nothing |
| `up` / `down` | the whole stack / its removal (named volumes stay) |
| `up-host` / `down-host` | the static host alone; `down-host` removes `notenode_frontend_host_1` only -- it declares 0 `depends_on` |
| `up-backend` / `recreate-backend` | the app container with `--no-deps`, and the host recreated in the same verb |
| `stop-backend` | stops the app container and nothing else |
| `down-backend` | **REFUSED, exit 2, with the reason printed** |
| `seed` | **prints text only, never runs** -- `psql` is on no PATH here; every printed line is the owner's hand |

`down-backend` refuses because `podman-compose 1.5.0` offers no `--no-deps` for `down` while `compose.yaml:581-586` hangs `postgres / silo / keycloak` (each `condition: service_healthy`) on `backend`: the verb would take the standing four containers with it. And every backend recreate takes the host with it because `nginx.conf` has 0 `resolver` and no variable upstream -- nginx resolves the `notenode_backend` alias once, at its own start-up -- so without the pairing `8086/api/notes` answers `000`.

## 5. THE TWO CACHE RULES

| Location | Header | Why |
|---|---|---|
| `/assets/` `:133` | `public, max-age=31536000, immutable`, plus `try_files $uri =404` | those names are content-hashed, so a year in a cache cannot name a stale file; `=404` stops a missing asset falling through as an HTML 200 |
| `/` `:138` | `no-cache` | `index.html` is unhashed and names today's bundle. `dist/vditor/` stays here too: 531 vendored files with unhashed names |

`/api/notes` answers with the application's own `no-cache, no-store, max-age=0, must-revalidate` -- 0 line of nginx in that one.

## 6. SESSION LIFETIME -- RULED 2 h, NOT PINNED

`backend/src/main/resources/application.yaml:33` `timeout: ${NOTENODE_SESSION_TIMEOUT:2h}` (file 154 lines), and it governs the native half too: the ignored `application-dev.yaml` carries 0 `timeout` line. There is no `NOTENODE_SESSION_TIMEOUT` name in `deploy/.env.example` or `compose.yaml` -- on purpose. The old 30-minute Spring default ruled this box until that line landed, and the harness failed on it repeatedly. Today the lifetime is bounded only by observation: a session still served the signed-in half 1 h 53 m after it was made and was gone 4 h 30 m after it. To pin it: fresh login, one harness run at 1 h 55 m, another 2 h 05 m later. With 0 actuator, no endpoint can read a lifetime.

## 7. RULINGS THAT BIND

1. **Containers planned, hosted CI not wanted:** "I want you to plan the docker containers", "I am not interested in CI at the moment". 0 `.github`, 0 remote, 0 CI file previewed since.
2. **His three requirements:** no hardcoding for either docker or podman; no docker-desktop nanny, pure scripts; a full deployable on docker/podman. Every act is a script in this repository.
3. **The no-hardcode rules they produced.** Name the standard, not the tool. Detect the runtime at run time and refuse with a named reason. 0 `docker run` / `podman run` in a script body, 0 daemon socket, 0 `//./pipe/` literal, 0 literal IP, 0 `--privileged`, 0 host networking. `extra_hosts: host.docker.internal:host-gateway` only where needed. Data in named volumes, never a bind-mount of a Windows path. Ports from `.env`, above 1024. Services addressed by service name. Pin by tag now, digests when a runtime exists here. Healthchecks in the spec, never `sleep 20`. One Containerfile a hosted CI could build unchanged. Root-vs-rootless is a machine fact kept in `.env`.
4. **The object store holds the bytes:** `compose.yaml:653` `MINIO_URL: ${BACKEND_OBJECT_STORE_URL:-http://silo:9000}`, `:665` / `:666` the access and secret keys with 0 default written. Their names are inventoried in `docs/SECRETS.md`; how many bytes either store holds is a container-side reading, not a claim of this file.
5. **A loopback test proves nothing about a database password:** inside the Keycloak container `pg_hba.conf` is `trust` on loopback and `scram-sha-256` everywhere else. That is why publishing `5434` matters, and why a password claim must come from a non-loopback address.
6. **The harness guard says "this machine", not "loopback only":** `assertStaysOnThisMachine` replaces `assertLoopbackOnly`, and the one non-loopback host it accepts is read at run time from Keycloak's own discovery document (`e2e/helpers/session.ts:88`). `grep -rn "localhost:8081" frontend/notenode-app/e2e` answers 7: 1 is that door, 6 are quoted history in comments.

## 8. FINDINGS NAMED, 0 REPAIRED

- `compose.yaml:313` carries a machine address as a tracked default (`KC_HOSTNAME: http://${KC_PUBLIC_HOST:-172.28.171.126}:${KC_PORT:-8081}`) against rule 3's "0 literal IP", and it moves with a WSL restart. `.env.example:218` and `:271` carry the same address commented out.
- `podman-compose 1.5.0` cannot build `frontend_host` here (`Dockerfile not found in .../deploy/deploy/Containerfile.frontend` -- it resolves the compose `dockerfile:` line against the compose file's own directory) and `scripts/deploy.sh` has no build verb: its two `build` hits are comments at `:29` and `:334`. Working shape so far: a hand-run `podman build -f deploy/Containerfile.frontend ...`.
- `deploy/nginx.conf` serves `dist/vditor/.p7-vditor-sync.stamp` (53 B, on disk) -- the sync script's own marker inside the served tree. 0 secret, 0 user data in it.
- Postgres 16 vs 17: the stack pulls `postgres:16` while `setup/dumps/notenode_live_20261112.dump` carries archive version **1.16** (`PGDMP` + `01 0f 00 00`, read off its header), which this box's older `pg_restore` refused. Both tools are absent from this PATH, so the question stays open at his hand.
- The backend image carries the ignored dev file, with superseded images standing untagged. Soft delete only: 0 image removed; the sizes are his reading.
- One window in the host's own access log: a content-hashed asset answered 404 four times and 200 minutes later on the same host, 0 5xx in that log. 0 cause named.

## 9. WHAT WAITS ON THE OWNER ALONE

Every login and browser act. Both live databases, all `setup/sql`, any `psql`, and every line `deploy.sh seed` prints. The `KC_DB_PASSWORD` rotation and the two object-store keys -- the checklist itself is `docs/SECRETS.md` section 2, not copied here. A realm export if `--import-realm` is ever wanted (`setup/dumps/kc-export/` holds 0 entries today and an export carries client-secret material). The `users` table and auto-provisioning. Tags, branches, merges, pushes. And the question this file cannot answer: **whether the container half is meant to become the primary route at all**, with 0 registry, 0 pushed image and 0 hosted CI.

## 10. DRIFTED POINTERS

Some lines of `docs/STATE.md` and `frontend/notenode-app/README.md` still quote a line number of this file or of `docs/DB-SECURITY-PLAN.md` that no longer exists; both files were cut. They stand as written (dated text is not rewritten in this house unless he names that file), each answered beside itself. The count and the map are recorded at `docs/STATE.md` section 6, and 0 copy is kept here.

## 11. FINDINGS NAMED AFTER SECTION 8 -- THE THREE DOORS THAT BIND EVERY INTERFACE, AND THE DEV DOOR THAT CANNOT FINISH A LOGIN, 24 Nov 2026. A new block; sections 1 to 10 stand exactly as written, and this file's section 8 keeps 0 new bullet.

- **Taken at the owner's ask "what is the security status on the app server ?", with status probes only** -- 0 credential typed or read, 0 login, 0 write, 0 container verb, 0 firewall act.
- **The binding, read off `netstat` at that stop.** On `0.0.0.0`, which is every interface of this box: `5432` (the native database), `8085` (the native backend), `9000` (the object store). On `127.0.0.1` only, which is loopback: the six published container doors `5433`, `5434`, `8081`, `8086`, `8087`, `9100`.
- **Reached from this box's own LAN address** (`192.168.178.56`, the adapter that is not WSL; the WSL adapter address is `172.28.160.1`): `http://192.168.178.56:8085/login` -> **200**, `5432` -> **TCP connection opens**, `9000` -> **opens**, `8086` -> **000**. What this does NOT say: whether a machine outside this box gets through those three. That is a Windows Firewall question and it is **0 measured here**. The asymmetry itself -- native half open on every interface, container half loopback-only -- is the finding, and 0 ruling has been taken on it.
- **THE DEV DOOR CANNOT FINISH A LOGIN, measured the hard way today.** `http://localhost:5173/check-auth` and `http://localhost:5173/oauth2/authorization/keycloak` each answer **200 with vite's own index page, 1 hop, 0 further redirect** (probed twice, same each time), because `vite.config.ts:55-58` proxies `'/api'` and nothing else. A login hop aimed at the dev origin therefore comes back as the app itself, the guard fails again, the app hops again -- the owner watched that loop in a live window. The backend halves are 0 at fault: `8085/check-auth?redirect=/browse` and `8086/...` each reach Keycloak's authorize page in 2 hops (cookie jar, 0 credential). Closing the dev door means a proxy rule for `/oauth2/...` (and the return path), which is the option priced at the caret-era ASK on 24 Nov and declined there in favour of naming JSON in the request -- that half landed as `Accept: application/json` in `frontend/notenode-app/src/api/client.ts` and is what the 27 green rows now rest on. `docs/STATE.md` sections 18, 21 and 22 carry the measurements in order.
- **0 repair, 0 ruling taken by this block.** 0 line of `vite.config.ts`, `deploy/compose.yaml`, `deploy/nginx.conf` or any `deploy/Containerfile*` moved.

## 12. SECTION 8 ROW 1 RULED -- "fix it", 0 LANDED AT THIS STOP, 24 Nov 2026. A new block; sections 1 to 11 stand exactly as written, and section 8's row 1 is 0 closed by it.

- **The owner's word, verbatim: "fix it"**, answering the ASK that read section 8 row 1 (`KC_HOSTNAME` carries a WSL machine address as a tracked default). THE RULING IS TAKEN; 0 line of 0 file was written for it -- the session ran out of context at the measurement step. This block is the hand-off so the next hand re-takes 0 number and 0 re-asks the ruling.
- **What the ruling asks for, with the measurements already taken.** (1) `deploy/compose.yaml` **767** lines; `:313` VERBATIM `      KC_HOSTNAME: http://${KC_PUBLIC_HOST:-172.28.171.126}:${KC_PORT:-8081}` -- the address default comes off, `KC_PORT`'s default stays, and the ruling plus the reason goes in comment lines above it. (2) `scripts/preflight.sh` **411** lines: a refusal when `KC_PUBLIC_HOST` is empty, inserted inside the `else` of the env-file block, after the seed-name `note` loop's `done` and before the `fi` (that loop closes at `:204`, `fi` at `:205`, `DB_PORT=` at `:207`), in the shape already written at `:195`-`:200`. 0 check for this name exists today: `grep -c 'KC_' scripts/preflight.sh` answers **10** and all ten are ports and `KC_DB_PASSWORD`. (3) `deploy/.env.example`: a note beside the commented `#KC_PUBLIC_HOST=172.28.171.126` at `:218`, and the pair at `:263`-`:265`, which quotes the old default, becomes **STALE** -- it stands exactly as committed and is answered beside itself by the new note, per the no-rewrite rule.
- **Measured, and it keeps the change small.** `deploy/.env:155` carries the name (1 line; 0 value printed, 0 value needed for this change), so the fix moves 0 byte of what runs on this box today. The standing `notenode_keycloak_1` (Up 3 days, healthy) keeps the env it was started with until the owner recreates it, and every container verb is his alone.
- **What the next hand can prove by itself, and what it cannot.** It may re-run `bash scripts/preflight.sh` (0 file written, 0 container started; last verdict taken at this stop: `PREFLIGHT READY, 0 refusal`) and it may read the new block's source. It CANNOT prove the new refusal from this shell without editing the git-ignored `deploy/.env`, because `preflight.sh` fixes `ENV_FILE="$REPO_ROOT/deploy/.env"` at `:36` -- so either the owner tests it with a scratch file, or the proof stays "code read plus a READY run". `podman` is on 0 PATH in this shell, so 0 `podman-compose config` expansion is available to this hand. **0 gate is owed** (`grep -c 'setup\|docs/' scripts/gate.sh` answers 0).
- **When it lands:** close section 8 row 1 in a new block, add a `docs/STATE.md` section, stage by path (`deploy/compose.yaml`, `scripts/preflight.sh`, `deploy/.env.example`), and 0 tag / branch / merge / push -- those stay his approval.

## 13. SECTION 8 ROW 1 CLOSED -- THE ADDRESS DEFAULT CAME OFF `KC_HOSTNAME`, AND BOTH HALVES OF THE NEW REFUSAL WERE PROVEN, 24 Nov 2026. A new block; sections 1 to 12 stand exactly as written, and this block is the landing section 12 asked for.

- **The owner's word, verbatim: "fix it"** (taken 24 Nov 2026 at the ASK that read section 8 row 1). The ruling was written with 0 work landed; **this block lands it and CLOSES row 1 on that word.** 0 number was inherited from section 12: every count below was re-taken from the file it names.
- **Three tracked paths moved, each staged by its own path, 0 `-A`.** (a) `deploy/compose.yaml` **767 -> 782** (15 comment lines added at `:313`-`:327` and 1 line replaced): the line section 8 named as `:313` now stands at `:328` and reads VERBATIM `      KC_HOSTNAME: http://${KC_PUBLIC_HOST:?KC_PUBLIC_HOST is not set in deploy/.env}:${KC_PORT:-8081}` -- the address default is gone, `KC_PORT`'s default `8081` is unmoved, and the ruling plus its reason sits in the comment block above it. The `:?` shape is not invented here: this same file refused that way on **11** lines before the change (`grep -c ':?'` against HEAD answers 11, among them `:153`, `:185`, `:186`, `:233`, `:269`) and answers **12** now, `:328` joining them. The `KC_HOSTNAME_STRICT` / `KC_HOSTNAME_BACKCHANNEL_DYNAMIC` / `KC_FEATURES` lines below the moved line are 0 byte changed.
- (b) `scripts/preflight.sh` **411 -> 422**: a comment block at `:206`-`:215` and the refusal at `:216`, VERBATIM `  [ -n "$(env_val KC_PUBLIC_HOST)" ] || refuse "KC_PUBLIC_HOST is empty or missing in deploy/.env -- deploy/compose.yaml names 0 address for Keycloak's own public host on purpose; type today's WSL eth0 address there (re-take it after any WSL restart, 0 hand inherits it) and expect the iss string of every minted token to change with it"`. It sits inside the `else` of the env-file block, after the seed-name `note` loop and before the `fi`, as section 12 asked. `grep -c 'KC_'` on this file answered **10** before the change and answers **14** after it.
- (c) `deploy/.env.example` **271 -> 286**: a 15-line note added at `:219`-`:233`, beside the commented `#KC_PUBLIC_HOST=172.28.171.126` that still stands at `:218`. The pair section 12 called `:263`-`:265` -- the only two lines in this file that still quote the default this change removed -- now sits at **`:278` and `:280`** and stands exactly as committed, answered beside itself by that note; the sample address line at the file's end moved `:271 -> :286`.
- **A POINTER IN SECTION 12 WAS OFF BY ONE, NAMED RATHER THAN QUIETLY FIXED.** Section 12 says the seed-name loop "closes at `:204`, `fi` at `:205`, `DB_PORT=` at `:207`". Re-taken against the file before this change: `:204` is the `note` line, `:205` is its `done`, `:206` is the `fi` (`grep -n '^fi$'` answered 206 first), and `DB_PORT=` is at `:208`. The insertion went where section 12 MEANT it -- between the `done` and the `fi` -- and the off-by-one stands as written in that dated block.
- **THE PROOF SECTION 12 SAID 0 HAND COULD TAKE, TAKEN.** `podman` is on 0 PATH in this shell, but it is reachable across the border -- `wsl.exe -d Ubuntu -- podman ps` answers the six containers, and `scripts/preflight.sh` had already been reporting `runtime podman on wsl:Ubuntu` (its own probe, `:20` and `:259`-`:266`) while this file's section 1 said 0 container number was claimable. Two readings follow, both from a scratch file outside the tracked tree, deleted in the same command that made it, 0 real credential value read / printed / copied (the scratch env carried invented values under the same NAMES and 0 value of `deploy/.env`):
  - **The compose half refuses, but its exit code does not.** A scratch Compose file carrying this file's exact `KC_HOSTNAME` shape, expanded by `podman-compose 1.5.0` with the name unset, printed `RuntimeError: KC_PUBLIC_HOST is not set in deploy/.env` -- and **exited 0**, measured twice. So under this box's provider the compose `:?` refusal is a printed reason, not a failing exit; the guard a script can lean on is the preflight one, which exits 1.
  - **The preflight half refuses and exits 1, in both directions.** Against the scratch env: name absent -> `REFUSE KC_PUBLIC_HOST is empty or missing in deploy/.env ...`, verdict `PREFLIGHT REFUSED -- 3 named reason(s)`, exit **1**; the same scratch env with a fake address typed in -> the same verdict with **2 named reason(s)** (the two native port holders, 5432 and 9000, which the scratch file named by their real numbers), exit **1**. Exactly 1 reason appeared and vanished with the name.
- **And 0 running byte of this box moved.** The real expansion of `deploy/compose.yaml` against this box's git-ignored `deploy/.env` -- piped through a filter so only the one line was printed -- answers `KC_HOSTNAME: http://172.28.171.126:8081`, the same string as before the change; 0 credential line reached the output. `preflight.sh` was run before the edits and after them: `PREFLIGHT READY (0 refusal)`, exit 0, both times. `deploy/.env` carries the name at its `:155` (measured as a line number, `grep -c` answers 1, 0 value printed) and 0 byte of it was edited. The standing `notenode_keycloak_1` (Up 3 days, healthy) keeps the env it was started with until the owner recreates it -- every container verb is his alone.
- **0 gate owed and 0 taken:** `grep -c 'setup\|docs/' scripts/gate.sh` answers 0 and `grep -n 'compose\|preflight\|\.yaml' scripts/gate.sh` answers 0 lines -- no gate job reads any of these three paths, and 0 `.ts` / `.vue` / `.java` line moved. `bash -n scripts/preflight.sh` answers clean. Each of the three files holds 0 CR byte (`tr -cd '\r' | wc -c`) and 0 non-ASCII byte (`grep -c '[^ -~]'`). `git grep -ln 'KC_HOSTNAME'` names 4 tracked files -- `deploy/.env.example`, `deploy/compose.yaml`, `docs/DEPLOY-PLAN.md`, `scripts/preflight.sh` -- and 0 test among them, so 0 pin needed moving.
- **What stays open beside this row.** The section 8 list is now 5 open rows of 6 (`:78`'s own text is untouched, per the no-rewrite rule), rows 2 to 6 unasked. `172.28.171.126` still appears in **11** places on the code and config side of the tree -- `deploy/.env.example:218` / `:278` / `:280` / `:286`, `deploy/compose.yaml:299` / `:302` / `:315` / `:686`, `scripts/preflight.sh:208`, and two e2e comments (`noExternalHost.spec.ts:34`, `noLogin.spec.ts:19`) -- and EVERY one of them is a comment or quoted history: `git grep -nF '172.28.171.126'` over `deploy scripts setup backend frontend` returns 0 line that is not a comment, and 0 default-bearing line outside the one this block removed. Two of those 11 (compose `:315`, preflight `:208`) were written by this landing, and each names the default as the thing that is GONE. RECORDED IN `docs/STATE.md` SECTION 25.
