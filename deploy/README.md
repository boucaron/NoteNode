# deploy/ -- the container half of this stack, and what each command costs

**Read this file for the shape and the costs. Read `docs/DEPLOY-PLAN.md` for the
rulings behind it.** Facts never live twice: no ruling is re-stated here, only pointed at.

Every number below was re-taken by command at 15 Nov 2026 19:57 on one machine (the lines/bytes of `compose.yaml`,
`.env.example` and `Containerfile.backend`, plus the template's key-line counts, re-taken 23 Dec 2026). If yours disagrees, yours is
right and this file has gone stale. No credential value is printed here -- `deploy/.env` is not in the repository (it is
git-ignored at `.gitignore:22`) and this file read no value out of `deploy/.env.example` either.

---

## 1. What is in this folder

| File | Tracked? | Lines / bytes | What it is |
|---|---|---|---|
| `compose.yaml` | yes | 794 / 69,855 | the stack: 6 services, 4 named volumes, 1 project name (`notenode`) |
| `Containerfile.backend` | yes | 176 / 16,200 | builds the app image from the jar this repository builds |
| `Containerfile.frontend` | yes | 58 / 4,527 | builds the static front host from the **already-built** `dist/` |
| `nginx.conf` | yes | 141 / 10,605 | the config that front host runs |
| `.env.example` | yes | 301 / 24,059 | the template: **20** active key lines + **13** commented-out key lines |
| `.env` | **NO** -- `.gitignore:22` | -- | the live file on one machine. It is not published and never should be |

## 2. The six services and their ports

Every published port is read from an environment name. The one name that is not a port carries no default at all:
`KC_PUBLIC_HOST`, read at `compose.yaml:338`, refuses a bring-up whose `deploy/.env` leaves it out (the line's
`${KC_PUBLIC_HOST:?...}` prints the reason in the name's own spelling), and the comment above it says the address it
names -- WSL's `eth0` -- **moves when WSL restarts**, so it is a value of `deploy/.env` and no hand inherits it.
`scripts/deploy.sh status` prints all six ports with who holds each one.

| Service | Published (default -> container) | Stands behind a profile? | Note |
|---|---|---|---|
| `postgres` | `${NOTENODE_DB_PORT:-5432}` -> 5432 | no | the application database |
| `silo` | `${SILO_PORT:-9000}` -> 9000 | no | the object store; its Console stays unpublished, exactly as the native stack leaves 9001 closed |
| `keycloak_db` | `${KC_DB_PORT:-5434}` -> 5432 | no | Keycloak's own database, kept separate so a restore can be run from either side |
| `keycloak` | `${KC_PORT:-8081}` -> 8080 | no | the issuer; 8443 and 9000 are exposed by the image and deliberately NOT published |
| `frontend_host` | `${FRONTEND_HOST_PORT:-8086}` -> 80 | **yes: `host`** | nginx serving the built `dist/` at `http://127.0.0.1:8086` |
| `backend` | `${BACKEND_HOST_PORT:-8087}` -> 8085 | **yes: `backend`** | the API port. It opens on 8087 and not on 8085 because 8085 belongs on this box to the NATIVE backend, and taking it would mean stopping a native process -- only the owner does that, by hand, never a script. A browser sign-in through 8087 is a second act with its own cost (`docs/DEPLOY-PLAN.md` section 30) |

**The four named volumes:** `notenode_db_data`, `notenode_objects`, `keycloak_data`, `silo_image_data`. All four are
declared in `compose.yaml` so a `down` cannot orphan them, and **no script in this repository ever removes one** (house
rule: soft delete only, never purge). `scripts/deploy.sh down -v` answers **REFUSED** with that reason printed.

**The two images, pinned by ARG name so you can override them without editing a file:**
`Containerfile.backend` -> `BACKEND_RUNTIME_IMAGE=docker.io/library/eclipse-temurin:21`;
`Containerfile.frontend` -> `FRONTEND_RUNTIME_IMAGE=docker.io/library/nginx:1.31.8-alpine`.

**`nginx.conf`, read off its own `location` blocks:** it listens on 80 inside its container with `server_name _`. THREE
blocks proxy to the app container -- `location /api/`, the one block `location ~ ^/(check-auth|logout|login|error)(/|$)`,
and `location ~ ^/oauth2/`. TWO serve the static front end out of `/usr/share/nginx/html`: `location /assets/`
(`try_files $uri =404`, cached immutable) and `location /` (`try_files $uri $uri/ /index.html`, `no-cache`). The trailing
slash on the `/api` `proxy_pass` is what strips `/api`, the nginx form of what the dev server's rewrite does. The proxy
target is the host name `notenode_backend`, and that name now comes from the stack network instead of from a machine
address: no IP is written in `compose.yaml` for it.

## 3. `scripts/preflight.sh` -- the cheap first command

`scripts/preflight.sh` prints what it found and then every named refusal. `scripts/preflight.sh --resolve` prints four
machine-readable lines and only when nothing was refused. It reads the machine: which container tool exists and on which
side of the WSL border it lives, the WSL distros, whether the images named in `deploy/.env` are present, and who holds
each port. **It starts nothing and writes nothing**, so a refusal costs no retry and no cleanup.

## 4. `scripts/deploy.sh` -- fourteen verbs, and what each one costs

It never types `docker run` or `podman run`: it asks `scripts/preflight.sh --resolve` for the tool, the compose command
and the side of the border, and refuses when that answer is a refusal.

| Verb | What it does | Cost / limit |
|---|---|---|
| `preflight` | runs the report above | read-only |
| `status` | the resolved plan + who holds each of the six ports + `compose ps` | read-only |
| `up` | `compose up -d` for the **four standing services** (`postgres`, `silo`, `keycloak_db`, `keycloak`) after preflight passes | puts 4 containers on the machine; reaches nothing behind a profile; a fresh volume boots empty |
| `up-host` | `--profile host up -d` for `frontend_host` alone | builds only if the image named there is absent |
| `down-host` | `--profile host down` for `frontend_host` alone | no volume touched (that service declares none) |
| `up-backend` | `--profile backend up -d --no-deps` for `backend`, then the same verb recreates `frontend_host` | nginx resolves its alias at its own start-up, which is why the two are one verb |
| `recreate-backend` | the same pairing plus `--force-recreate` on the app container | the heavier form |
| `stop-backend` | `--profile backend stop` for `backend` alone | stops the container, removes nothing |
| `down-backend` | **REFUSED**, reason printed | kept as a refusal instead of a surprise |
| `down` | `compose down` for the default profile | leaves all four named volumes AND `frontend_host` in place; `down -v` / `--volumes` / `--rmi` / `--remove-orphans` answer **REFUSED** |
| `seed` | **PRINTS** the SQL commands and runs none of them | the SQL is applied by the owner (you) by hand -- your `psql`, your database (see `docs/SECRETS.md` for the credential gate: `setup/sql/script.bat` exits 1 when `NOTENODE_DB_PASSWORD` is empty, and again for `NOTENODE_APP_DB_PASSWORD`) |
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
- **The build context.** `.dockerignore` at the repository root (6,798 B, tracked) filters what the images see. It names
  `frontend/notenode-app/dist/` as ignored and re-includes it for the front image -- that re-include is the reason the
  front image can COPY the built `dist/` at all (measured today: 538 files, 25,312 KiB).

## 6. The order that costs least

```bash
scripts/preflight.sh            # read-only; a refusal here costs no cleanup
scripts/deploy.sh status        # read-only; names the tool, the plan and every port holder
scripts/deploy.sh up            # 4 containers up; no volume created is ever removed here
scripts/deploy.sh status        # read it again
scripts/deploy.sh up-host       # the static front host at http://127.0.0.1:8086
scripts/deploy.sh down          # containers down; the 4 named volumes stay
scripts/deploy.sh down-host     # stops frontend_host; no volume touched
```

`seed` is deliberately not in that list: it is printed text, and running it is the owner's own manual act, never a script's.

## 7. What is NOT here

No published Keycloak Console or 8443. No published object-store Console port. No volume-removal path in any script. No
host networking (`network_mode: "host"` was tried on the app service and removed on the owner's word). No machine address
hard-coded into `compose.yaml` for the backend alias. No CI and no git remote anywhere in this repository, so none of this
runs itself. And `deploy/README.md` was absent until this file.

**The index state of the tools:** `docs/README.md` names every one of them now: its section 2 `scripts/` bullet lists
`gate.sh`, `stack.sh`, `deploy.sh`, `preflight.sh`, `smoke.sh`, `shapes.sh`, `osv-scan.py`, `schema-freshness.py`,
`cdn-audit.py`, `sync-vditor-assets.sh` and `api-contract.sh` -- all eleven in one line. They carry no rows of their own
in the shelf table; the naming is that bullet.

## 8. What this file does NOT do

It rules nothing and starts nothing. It closes no row of any plan record: not a row of `docs/MASTER_PLAN.md`, not a leftovers row, not P7's parked row (the no-external-host assertion -- `docs/MASTER_PLAN.md` carries the row, and its checker
`scripts/cdn-audit.py` still answers `exit 1` by design), and not a row of `docs/PUBLISH-PLAN.md` (a plan file that has since left the tree) -- except the one row of that plan that the act writing this file carried out, at the owner's word (the row and the record: Appendix). It authorises no pull,
no install, no container start, no SQL, no login, no credential entry. It describes what the scripts do and never runs
them.

## 9. Build-before-image, the runtime image, and the two Postgres ports

**1. Build BEFORE image: both Containerfiles COPY an artifact this repository must build first, and no build verb builds the artifact itself.**

- `Containerfile.backend` COPYs `backend/target/*.jar` (its `ARG JAR_FILE=backend/target/*.jar`). The half that produces the jar is `./mvnw -o package` or `scripts/gate.sh backend`; `scripts/deploy.sh build-backend` runs no build of the application and REFUSES with that named reason when `backend/target` carries no jar.
- `Containerfile.frontend` COPYs `frontend/notenode-app/dist/`. The half that produces it is `npm run build` in `frontend/notenode-app` or `scripts/gate.sh frontend`; `scripts/deploy.sh build-frontend` refuses the same way when `dist/` is absent.
- The two build verbs (added 24 Nov 2026) are NOT in section 4's verb table, which predates them: they run `<the tool the preflight found> build -f deploy/Containerfile.<backend|frontend> --tag <the .env name or its default> .` with the repository root as context -- the same command the hand-run shape in section 5's "build context" bullet describes -- and they say plainly when the artifact is absent.

**2. The runtime image: section 2 named `eclipse-temurin:17`; today's ARG default is `docker.io/library/eclipse-temurin:21`.** An image built before that move keeps its own 17 runtime until the owner rebuilds the image by hand.

**3. 5432 is the compose DEFAULT; 5433 is THIS BOX's override, and the two are not in conflict.** Section 2's table prints the compose defaults (`NOTENODE_DB_PORT:-5432`, `SILO_PORT:-9000`). On the dev box the git-ignored `deploy/.env` overrides them -- `NOTENODE_DB_PORT=5433` and `SILO_PORT=9100` -- because the native PostgreSQL service holds 5432 and the native silo holds 9000, and the standing rule of the container plan is that no address moves: the container takes a spare port instead. `scripts/deploy.sh`'s own header records the first bring-up doing exactly that ("brought up postgres + silo on the spare ports 5433 / 9100"), and the root `README.md`'s fifth setup gotcha states the ruling ("5432 and 5433 are two different databases"). `KC_PORT` stands at its 8081 default on this box. `scripts/deploy.sh status` prints the RESOLVED values, so a reader never has to guess which set is live; `scripts/preflight.sh` refuses when two services want the same host port.

# Appendix -- audit & record history (moved verbatim, not deleted)

Moved out of the operational path at the readability pass; the blocks below stand byte for byte as they were written, 0 line edited in the move (house rule: dated records are immutable). Original headings are kept verbatim.

## The file's opening provenance (moved verbatim)

Written 2026-11-15 at the owner's word verbatim **"do PB4"** (`docs/PUBLISH-PLAN.md` section 2 row **PB4**). Before this
file, `deploy/` had **0** README: a stranger met `compose.yaml` (726 lines / 62,371 B of it) with no map.

## Section 2: the image-pin history (moved verbatim)

The dated parenthetical that left section 2's image-pin sentence:

(value corrected in place at the public-remote review -- this row named `eclipse-temurin:17`, the default of the day section 2 was written; the ARG default moved to `:21` on 26 Nov 2026 together with `backend/pom.xml`'s `java.version` 17 -> 21, because a 21-target jar carries major-65 class files and a 17 runtime refuses to load them -- `Containerfile.backend`'s own dated re-take note beside the ARG carries the record)

And section 9 item 2's sentence as it stood before the record moved:

Section 2's sentence carries the correction in place with its date and reason (the move of 26 Nov 2026 followed `backend/pom.xml`'s `java.version` 17 -> 21).

## 9. TWO POINTERS IN THIS FILE THAT WENT STALE, RE-TAKEN 20 Nov 2026 21:1x ON THE OWNER'S WORD VERBATIM **"Do A fully"** -- AND THE SIZE READING WAS EXACT AT ITS OWN COMMIT. New text at the file end; 0 line of sections 1-8 was edited, moved or removed.

**`:6` -- "Read `docs/DEPLOY-PLAN.md` (47 sections, 565 lines, 360 KiB today)".** It was exact at the commit that wrote this file: at `8aa184e` (15 Nov 2026 19:59, "do PB4") `docs/DEPLOY-PLAN.md` measured **47 `## ` headings / 565 lines / 366,375 B**. It has moved since, re-taken at five points off the commits themselves (not every commit that touched the file -- only the ones whose answer a reader would meet): **`af01147`** 46 / 500 / 338,593 (the version audit condensed it the same evening), **`c598bcd`** 49 / 592 / 370,945, **`44d3614`** 49 / 600 / 377,669, **`6e2f3bd`** 49 / 594 / 373,481, **`b05ffbe`** 50 / 628 / 383,726 (the 20 Nov pin re-take added its section 47). **Today: 50 `## ` headings / 628 lines / 383,726 B.** The pointer's purpose -- "no ruling is re-stated here, only pointed at" -- still holds, and section 47 of that file is the pin reading this folder's stranger is most likely to need.

**`:129` -- "`docs/README.md` carries **one** row naming `scripts/stack.sh`, `scripts/smoke.sh` and `scripts/shapes.sh` (that row is at its line 21)".** The row is real and is still the only one of its kind; its **line is `:16`**, not 21 -- `grep -n 'scripts/stack.sh' docs/README.md` answers 1 hit, at 16. The rest of that paragraph re-takes green: `grep -c` against `docs/README.md` still answers **0** for `api-contract.sh`, `preflight.sh`, `osv-scan.py`, `schema-freshness.py` and `sync-vditor-assets.sh`, and the mentions of `gate.sh` (7), `deploy.sh` (1) and `cdn-audit.py` (3) are still sentences inside other documents' rows, not rows of their own. The finding that paragraph closed with -- "Naming that gap is a finding; closing it is an act for the owner's word" -- is untouched: the gap is still open today.

**WHAT THIS SECTION DOES NOT DO.** It closes no row, names no new ask and puts no number: **`ASK 223` stands as the next free number.** It adds no row to `docs/README.md` for `deploy.sh`, `preflight.sh`, `api-contract.sh`, `sync-vditor-assets.sh`, `osv-scan.py`, `schema-freshness.py` or `cdn-audit.py` -- that is the owner's word, exactly as this file said on 15 Nov.

**ACTS OF THIS ACT, AND 0 OF WHAT IT DID.** 1 tracked path (`deploy/README.md`), staged by that path alone and checked against `git diff --cached --name-only`, never `-A`; 1 commit; new text appended after line 141, so 0 line of sections 1-8 was edited, moved or removed -- proved after the write by comparing `head -n 141` of the file against `git show HEAD~1:deploy/README.md`, byte for byte. **0 re-pin owed and 0 written:** `grep -rohE 'deploy/README\.md:[0-9]+' docs README.md frontend` answers **0** -- no file cites a line of this one -- and the two pointers this section answers point outward, into `docs/DEPLOY-PLAN.md` and `docs/README.md`, whose own line numbers 0 act of this pass changed. 0 gate owed and 0 taken (`grep -c 'docs' scripts/gate.sh` answers 0, and `deploy/README.md` is read by no gate run). 0 container, image, volume, door, process, compose file or Containerfile touched; 0 `scripts/deploy.sh` verb run; 0 `preflight.sh` run; 0 code, 0 dependency, 0 `npm` command, 0 network read, 0 registry query, 0 pin moved, 0 test, 0 build, 0 SQL, 0 database read or write, 0 credential value read or printed, 0 login typed, 0 browser act, 0 `clean`, 0 purge, 0 rename, 0 `git rm`, 0 tag / branch / merge / push, 0 history rewrite, 0 rotation. State re-taken at this stop, 0 inherited: `master` `0f8d040`, **1,323** commits, **24** tags / **0** at HEAD / **0** remotes / **13** branches, **621** tracked files, `docs/` **132** tracked = **21** `.md`, `logs/gate` **144** records newest `20261120-210624`, `git status --porcelain -uall` empty before this write. `docs/RULING-LEDGER-2026-11-06.md` and `docs/P7-PLAN.md` untouched and unopened. `.pi/` neither staged nor edited. ASCII only in the added text and in the commit message; 0 CR in the file.

## Readability pass: the operational-path clauses moved out (moved verbatim)

The operational-path text as the previous readability pass left it, 0 line edited in this move; the plain replacements stand in the file body above.

The file's opening provenance pointer, as it stood: "(This file was written at a dated stop at the owner's word; the provenance record: Appendix.)" -- and the gotcha-number label that opened the freshness note: "**G40.**".

Section 2: the heading "The six services and their doors"; the backend row's "the API door" and "-- the owner's hand alone"; and the image-pin sentence's pointer "(The backend pin's dated correction history -- why 21 and not 17: Appendix.)".

Section 4: the `up` verb's "the **standing four**"; the `stop-backend` cost cell "measured form, not an inference"; the `down-backend` cost cell "measured behaviour of the compose tool on this box, kept as a refusal instead of a surprise"; and the `seed` row's "the SQL is the owner's hand, his `psql`, his database".

Section 6: "running any of it is the owner's act".

Section 7: "re-taken here rather than inherited" in the index-state lead-in, and the closing sentence "Naming that gap is a finding; closing it is an act for the owner's word, not this pass's.".

Section 8: "`P7` `ROW 6`" as written, the PB4 clause "or any row of `docs/PUBLISH-PLAN.md` beside **PB4**", and the section's date stamp "-- 2026-11-15".

Section 9: its heading as it stood, "## 9. Build-before-image, the runtime image, and the two Postgres ports -- re-taken at the public-remote review (appended at the file end; the ONE in-place edit it made was the dated bracket at section 2's image-pin sentence, now moved to the Appendix)"; item 2's pointer "The dated correction record stands in the Appendix (\"Section 2: the image-pin history\")." and its closing "until a build runs at the owner's hand"; item 3's "PLAN B's rule" and "the root `README.md` gotcha 5 states the ruling".

## Readability pass 2 (de-jargon): the operational clauses moved out (moved verbatim)

Moved out of the operational path at the final de-jargon pass; the blocks below stand byte for byte as the file body carried them before the move, 0 line edited (house rule: dated records are immutable).

Section 8's second sentence, as it stood:

It does not close a `MASTER_PLAN` row, a leftovers row, the `P7` phase's `ROW 6` (parked, its
checker still answering `exit 1` by design), or any row of `docs/PUBLISH-PLAN.md` (a plan file that has since left the tree) except **PB4**, the one row of it this file acted on (the row and the owner's word that opened it: Appendix).

Section 9 item 3's rule clause, as it stood:

and the standing rule of the container plan -- PLAN B in the project's plan records -- is that no address moves: the container takes a spare port instead.
