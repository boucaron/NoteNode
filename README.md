<p align="center">
  <img alt="NoteNode mascot" src="frontend/notenode-app/src/assets/images/biloubilou.jpg" width="128">
</p>

# NoteNode: Your Minimalist Note-Taking Companion

<p align="center">
  <img alt="NoteNode screenshot" src="docs/assets/screenshot.png">
</p>

**NoteNode** is designed for those who cherish simplicity without sacrificing functionality. It's a sleek, user-friendly tool that lets you create, edit, and organize your notes in a hierarchical tree structure. With **NoteNode**, your thoughts are just a few clicks away from being neatly categorized and easily accessible.

# Key Features

- **Tree structure**: notes live inside folders, as deep as you need. Personal journaling, project management, academic research -- the tree keeps them findable.
- **Markdown editor (Vditor)**: WYSIWYG or markdown source, one press apart, with a live preview.
- **Rich content in a note**: math (KaTeX), diagrams (Mermaid), graphs (Graphviz), highlighted code blocks, emoticons -- no external tool needed. See "Editor extras" below.
- **Attachments**: files uploaded per note, stored in an S3-compatible object store, soft-deleted only (nothing is purged).
- **Version history**: every note and every folder keeps its saved versions, shown side by side in a diff view, restorable, and each write names who made it and when.
- **Tags**: up to five per note.
- **Export**: a note as Markdown, or a whole folder as a ZIP with its notes and its attachment bytes, streamed (no temp file, no stored copy).
- **Search** across the tree.
- **Sign-in through Keycloak (OpenID Connect)**: every row belongs to the logged-in account, so a user only ever reads their own notes.
- **Day and night themes**: the app follows the operating system's dark preference at boot, and day / night is a pick in the UI.
- **Cross-platform**: desktop layout and mobile layout (Quasar), so your notes are at hand on a desktop or a phone.
- **Nine UI languages**: `en` (default), `fr`, `de`, `es`, `pt-BR`, `zh-CN`, `ru`, `ja`, `ko-KR`.

---

**NoteNode** is more than just a note-taking app; it's a personal knowledge management system that respects your time and enhances your productivity. Welcome to NoteNode, where simplicity meets power.

# Start here

**Three sentences.** This is a notes application for one account on your own machine or a private network. It runs on four services (Postgres, an object store, Keycloak, and Keycloak's own database) plus a backend and a browser app. It is built for personal and intranet use and it is **not** internet-ready -- the full list of what it lacks is the section "What this application is not" near the end of this page (the audit appendix moved to `docs/README-APPENDIX.md`).

**Pick one path and get it working before reading anything else.**

- **Containers.** `bash scripts/preflight.sh`, then `bash scripts/deploy.sh status`, then `up`, then `up-host`, then `up-backend`. Ports: **8086** (browser) and **8087** (app). `deploy/README.md` section 6 holds the order that costs least.
- **Native development.** The Quick start below. Ports: **5173** (browser) and **8085** (app).

**Five things that otherwise waste an hour. Each one is measured, each names its proof.**

1. **`setup/sql` is applied by a human hand, never by a script, and the order matters.** `setup/README.md` ("Bootstrap order (fresh machine)") gives the order and the two password variables the runner refuses without. The ruling stands in `docs/MASTER_PLAN.md` section 4: the SQL is applied only by the owner, by hand -- no migration tool was ever adopted and no script in this repository applies it.
2. **Keycloak must be told the address you are actually using.** The client `notenode_backend` needs two console lists filled in -- valid redirect URIs and web origins -- and they are not the same thing; entering the rows is a human act in the Keycloak console, no script in this repository can do it. The two fields explained in full, the console steps in order and the dated record stand in Quick start step 2 below and in `docs/README-APPENDIX.md` ("Quick start step 2: owner-input items").
3. **On this machine vite answers `http://localhost:5173` and NOT `http://127.0.0.1:5173`.** Measured 26 Nov 2026: `localhost` and `[::1]` answer **200**, `127.0.0.1` answers **000** -- vite listens on IPv6 only. Type `localhost`. The app is not broken.
4. **The browser harness writes to a live database.** `npm run test:e2e` creates and delete-marks real rows in whichever stack `VITE_BACKEND_URL` names. It is not a dry run, and it is not part of `scripts/gate.sh`.
5. **5432 and 5433 are two different databases, by ruling.** The container half writes the container database (published on loopback at 5433), the native app writes the native one (5432, a Windows service on this box). The role question was drafted in `docs/DB-SECURITY-PLAN.md`, a file that has since left the tree (it reads whole in git history -- `docs/README-APPENDIX.md`); the landed shape of the two roles is documented in `setup/README.md` and `setup/sql/appRole.SQL`.

**Then read in this order. Each page stands on its own; no earlier page is a prerequisite for a later one.**

| Level | Open | Lines | What it gives you |
|---|---|---|---|
| 1 - shape | `docs/ARCHITECTURE.md` | 96 | the two halves, the ports, the 9 tables, the guard order, what this app does not have |
| 2 - run | `docs/RUNBOOK.md`, `docs/RUN-EVERYTHING.md` | 99, 87 | who owns each process, what each command costs, what needs the owner's own hand |
| 3 - change | `docs/DEPLOY-PLAN.md`, `docs/SECRETS.md` | 197, 134 | the container half and the browser harness, the credential inventory and rotations. (`docs/DB-SECURITY-PLAN.md` has since left the tree; the database-role question now lives in `setup/README.md` and `setup/sql/appRole.SQL`) |
| 4 - why | `docs/MASTER_PLAN.md`, `docs/VDITOR-FEATURES.md`, `docs/VDITOR-TABLES.md` | 133, 170, 112 | the plan and the phase board, the rulings a change may not quietly undo, the editor's real behaviour |
| 5 - resume or audit | `docs/STATE.md` (590), `docs/RULING-LEDGER-2026-11-06.md` (3,445) | -- | only if a session was interrupted, or if you need one ruling read in its order |

`docs/README.md` is the index of the whole shelf.
# Prerequisites (native development path)

What you need installed before the Quick start below, and where each piece comes from. The container path (`# Running it on containers`) needs one extra item, named at its end.

- **Windows with Git Bash (or MSYS2).** Every script in `scripts/` is bash, and `scripts/preflight.sh` deliberately runs from the repository shell (MSYS2 / MINGW64): two of its reads are Windows reads (`netstat -ano`, `tasklist`). The Quick start itself is written in `.bat` / `cmd` steps.
- **PostgreSQL 16, running as a Windows service on 5432.** `scripts/stack.sh` only checks it, never manages it. `setup/sql/script.bat` calls bare `psql`, so the 16 binaries must resolve on PATH; on the box this repository was developed on they live at `C:\Program Files\PostgreSQL\16\bin` and are NOT on PATH there (every recipe in `setup/README.md` uses the full path). Add that folder to PATH or call `psql` by full path.
- **JDK 21.** `backend/pom.xml`'s `<java.version>` is 21. `scripts/stack.sh` auto-detects a Temurin JDK under `C:\Program Files\Eclipse Adoptium` (glob `jdk-21*`) when `JAVA_HOME` is unset; set `JAVA_HOME` yourself if your JDK lives elsewhere.
- **Maven: nothing to install.** The backend builds through its wrapper only (`backend/mvnw`, `backend/mvnw.cmd`). Run it OFFLINE (`-o`): Quick start step 3 carries the measurement.
- **Node 24 and npm 11** for the frontend (`frontend/notenode-app`; dev box: node v24.21.0, npm 11.19.0).
- **The object-store binary: pgsty/silo** (a MinIO fork; upstream minio/minio is archived). Take the `windows_amd64` zip from the pgsty/silo GitHub releases and point `SILO_HOME` at the folder holding `silo.exe` (`scripts/stack.sh` default on the dev box: `C:\Users\admin\Downloads\silo`; its data directory is `SILO_DATA`, a separate folder, `...\silo\storage`). `stack.sh` still accepts the retired names `MINIO_HOME` / `MINIO_DATA` and the component name `minio`.
- **The identity binary: Keycloak.** A fresh download from keycloak.org works; the dev box default is `C:\Users\admin\Downloads\keycloak-26.8.4\bin` (`scripts/stack.sh`'s `KC_DIR` / `KEYCLOAK_HOME`; that folder's `version.txt` answers `Keycloak - Version 26.8.4`). Its `conf/keycloak.conf` names the ports (on the dev box: `http-port=8082`, `http-management-port=9001`). Starting the native Keycloak is your own act -- the script does not do it for you: `scripts/stack.sh` keeps its `keycloak` start/stop verbs behind guards (Quick start step 2 explains the two Keycloak ports).
- **For the container path only:** a container runtime plus a compose provider (dev box: podman 5.7.0 with podman-compose 1.5.0, reached through `wsl.exe -d Ubuntu`). `scripts/preflight.sh` names whatever is missing, by reason.

# Quick start (native development)

```bat
REM 1. database -- run from setup\sql, it refuses when the variable is missing (see setup/README.md)
cd setup\sql
set NOTENODE_DB_PASSWORD=<strong-password>
set NOTENODE_APP_DB_PASSWORD=<strong-password>
script.bat

REM 2. identity -- Keycloak must answer BEFORE the backend boots: the backend reads the realm's discovery
REM    document at startup (application.yaml, issuer-uri). Two Keycloaks exist and they do not share a port:
REM    the container half publishes 8081, the native kc.bat answers 8082, and you start it yourself.
REM    If your Keycloak does not answer on the issuer URI, set NOTENODE_KEYCLOAK_ISSUER_URI
REM    (application-dev.yaml) to the address it really answers. The realm `notenode` and the client
REM    `notenode_backend` are created in the Keycloak console by hand -- the two decisions this step
REM    leaves for you stand in plain terms after this block.

REM 3. backend -- template -> git-ignored local config, fill it in, run it
copy ..\..\backend\src\main\resources\application-dev.yaml.example ..\..\backend\src\main\resources\application-dev.yaml
cd ..\..\backend
mvnw -o spring-boot:run         REM 8085. -o = offline, on purpose: scripts/stack.sh records that the bare
REM                             `mvnw spring-boot:run` hung for more than four minutes without ever answering
REM                             on 8085, while the same start with -o compiled and answered in seconds.
REM                             In Git Bash the same command is `./mvnw -o spring-boot:run`.

REM 4. frontend
cd ..\frontend\notenode-app
copy .env.example .env.local    REM set VITE_BACKEND_URL here
npm install
npm run dev -- --host           REM 5173
```

**Step 2, in the Keycloak console: what you do there, in order.** No script in this repository creates the realm, the client, or any of their rows (`setup/sql/scriptKeycloak.bat` creates only the Keycloak database and its role, and `setup/dumps/kc-export/` holds no realm export). Work in the console of the Keycloak instance your browser really talks to:

1. **Realm and client present.** Check that the realm `notenode` exists and that the client `notenode_backend` exists inside it; if either is missing, create it in the console. This is by decision, not oversight: no realm or client definition exists in this repository.
2. **Valid redirect URIs.** Open client `notenode_backend` and check its "Valid redirect URIs" rows. A valid redirect URI is the backend callback address Keycloak returns the browser to -- it carries a path. The rows must name the addresses the browser really uses: `http://localhost:8085/*` for the native backend, and `http://localhost:5173/login/oauth2/code/keycloak` for sign-in through the dev server. Add any missing row.
3. **Web origins.** Check the client's "Web origins" rows. A web origin is a `scheme://host:port` with NO path -- the browser address allowed to talk to the realm, e.g. `http://localhost:5173`. It is a different field from the redirect URIs; both lists must be filled in. Add any missing row.

**Two items this step leaves open, for you, the repository's owner; neither is made here:**

1. **Which port your native Keycloak answers.** It answers 8082, but the app's issuer default names 8081 -- the container half's port. Two clean resolutions: move the native Keycloak to 8081, or keep it on 8082 and set `NOTENODE_KEYCLOAK_ISSUER_URI=http://localhost:8082/realms/notenode` for the native run. Each resolution's exact changes and costs: `docs/README-APPENDIX.md`, "Quick start step 2: owner-input items".
2. **The read-back of the live realm rows stays an open owner item.** Steps 1-3 above are what you do in the console; what stays open is what you find and what follows from it: the repository's two records of the live rows disagree (the 26 Nov 2026 measurement says the rows name 8085 and 8086 and no rows name 5173; a later note in `scripts/preflight.sh` says the single redirect-URI row is `http://localhost:8085/*`), the container and native Keycloak instances hold separate databases, and the console state is not verifiable from the repository. Enter `http://localhost:5173/login/oauth2/code/keycloak` only if the dev-server login is wanted AND the row is missing. The dated record of all of this: `docs/README-APPENDIX.md`, "Quick start step 2: owner-input items".

`bash scripts/stack.sh start` (or `stop`, `status`, `logs`) runs the native half that is not a Windows service: silo on 9000, the backend on 8085, and (behind its guards) the native Keycloak -- which on the dev box answers 8082 per its own conf, while the container half owns 8081; Quick start step 2 and `docs/README-APPENDIX.md` carry the detail. It checks which process really holds a port before it stops anything, and it refuses rather than guessing. Postgres 5432 is assumed to already run as a service.

# Running it on containers

```bash
bash scripts/preflight.sh                  # reads the machine; answers PREFLIGHT READY or refuses, by name
bash scripts/deploy.sh status              # the resolved plan + who holds each port (read-only)
bash scripts/deploy.sh up                  # the four standing services: postgres, silo, keycloak_db, keycloak
bash scripts/deploy.sh up-host             # the static browser host, port 8086 (SPA + /api)
bash scripts/deploy.sh up-backend          # the app container ALONE (--no-deps), port 8087
bash scripts/deploy.sh recreate-backend    # the same pairing, with --force-recreate
bash scripts/deploy.sh stop-backend        # stop the app container, remove nothing
# scripts/deploy.sh down-backend is REFUSED with the reason printed: down cascades through depends_on

# Both images COPY an artifact this repository must build FIRST, and the deploy.sh build verbs refuse with
# a named reason when it is absent:
#   backend image  <- backend/target/*.jar          (./mvnw -o package, or scripts/gate.sh backend)
#   frontend image <- frontend/notenode-app/dist/   (npm run build, or scripts/gate.sh frontend)
# scripts/deploy.sh build-backend / build-frontend run the same builds and say so plainly.
podman build -f deploy/Containerfile.backend  --tag localhost/notenode-backend:local .   # from the repo root
podman build -f deploy/Containerfile.frontend --tag localhost/notenode-frontend:local .
```

Default ports (`deploy/compose.yaml`, every one overridable in the git-ignored `deploy/.env`): 5432 postgres, 9000 silo, 5434 Keycloak's own database, 8081 Keycloak, 8086 the browser host, 8087 the app container's published port. On the dev box `deploy/.env` overrides two of them -- `NOTENODE_DB_PORT=5433` and `SILO_PORT=9100` -- because the native PostgreSQL service holds 5432 and the native silo holds 9000; that 5433 is the override of gotcha 5 above, not a second compose default (`deploy/README.md` section 9 carries the same clarification).

- `deploy/.env` is required. Copy `deploy/.env.example` and fill it: `KC_DB_PASSWORD` carries **no default on purpose**, and a bring-up refuses instead of guessing.
- A recreate of the app container ends every session it holds, so a fresh browser login comes AFTER a recreate, never before it.
- `scripts/deploy.sh` prints each verb's cost before running it. Read `docs/RUNBOOK.md` before changing anything on this half.

# Checks

```bash
bash scripts/gate.sh backend     # ./mvnw -o test, then ./mvnw -o -DskipTests verify  (never a clean, always offline)
bash scripts/gate.sh frontend    # test, typecheck, lint, format:check, build
bash scripts/gate.sh             # both, then the frontend census and the dist file-list read
```

Each run writes its own folder under `logs/gate/` (git-ignored). Frontend runs individually with `npm run test | typecheck | lint | format:check | build`.

The browser harness is separate and it drives the live stack, so it writes to that stack's own database: `npm run test:e2e` in `frontend/notenode-app` (Playwright, 9 spec files under `e2e/`). `scripts/smoke.sh` and `scripts/shapes.sh` compare live responses against `docs/baseline/`; they talk to a running stack and are a separate act.

# Configuration and secrets

- Real credentials live in git-ignored files only: `backend/src/main/resources/application-dev.yaml`, `frontend/notenode-app/.env.local`, `deploy/.env`. The tracked files carry `${VAR:default}` placeholders and `.example` templates.
- Hosts and ports reach the code as `${VAR:default}` placeholders (`application.yaml`, `deploy/compose.yaml`, `vite.config.ts`) or as command-line values, so the same build runs on another machine or behind TLS without an edit. No script here prints a credential.
- Database dumps in `setup/dumps/` are git-ignored and sit on disk only -- they are NOT recoverable from this repository's history (no commit on any ref ever tracked a dump under `setup/dumps/`): read `docs/SECRETS.md` before this repository ever gets a public remote.

# Dependencies

The version numbers below are the values the deciding file carries. If your read of that file disagrees, yours is right -- re-take it instead of trusting this page: a number in a doc is only as true as the command that took it.

## Versions at a glance (prerequisites table)

The values below are read from the files that own them. One value is corrected against the deciding files' own history: **okio 3.9.0 -> 3.18.2**, because `backend/pom.xml:200` reads 3.18.2 today (the earlier "ruled no change" note stands as history in `docs/README-APPENDIX.md`, "Version audit history").

| What | Value today | Decided in |
|---|---|---|
| JDK | **21** (Temurin on the dev box) | `backend/pom.xml` `<java.version>` |
| Spring Boot | **4.2.1** | `backend/pom.xml` parent `<version>` |
| Build tool | Maven through the wrapper only (wrapper 3.3.4 on the Maven 3.9.9 distribution, `only-script`) -- no local Maven install; run it offline (`-o`, Quick start step 3) | `backend/.mvn/wrapper/maven-wrapper.properties`, `backend/mvnw` / `mvnw.cmd` |
| Node / npm | Node 24, npm 11 (dev box: v24.21.0 / 11.19.0) | what `frontend/notenode-app` builds on |
| Frontend runtime | vue **3.5.48**, quasar **2.37.0** (UI kit; PrimeVue is fully dropped), `@quasar/extras` 2.1.0, pinia **4.1.1**, vue-router **5.7.6**, axios **1.22.0**, vditor **4.0.1** (the editor; it brings KaTeX, Mermaid, Graphviz, highlight.js) | `frontend/notenode-app/package.json` (exact pins, 0 `^` and 0 `~`) |
| Frontend build / types | vite **8.4.5**, `@vitejs/plugin-vue` 6.1.2, `@quasar/vite-plugin` 2.0.2, sass-embedded 1.109.0, vue-tsc **3.4.4**, typescript 6.0.2 under an alias (`npm:@typescript/typescript6@6.0.2`), `@typescript/native` (`npm:typescript@7.1.2`) | same |
| Frontend checks | vitest **5.1.2** (unit), `@playwright/test` **1.66.1** (browser), eslint 10.17.0 + eslint-plugin-vue 10.14.0 + `@vue/eslint-config-typescript` 14.9.0 + `@vue/eslint-config-prettier` 10.2.0, prettier 3.10.3 | same |
| Backend starters | webmvc (`spring-boot-starter-web` is deprecated in Boot 4), data-jpa, validation, security, oauth2-client, oauth2-resource-server; **no actuator** in the build and none in the shipped jar (`grep -c spring-boot-starter-actuator backend/pom.xml` answers 0) | `backend/pom.xml` |
| Backend hand-pins (Boot 4.2 manages none of them) | `io.minio:minio` **9.0.4** -- the Java CLIENT this build compiles (the code keeps its `Minio*` names; the SERVER is pgsty/silo, see the Services table below), okhttp **4.12.1**, okio **3.18.2**, bcprov-jdk18on **1.87**, springdoc-openapi-starter-webmvc-ui **3.3.0** (`/v3/api-docs` and `/swagger-ui/**`, both behind this app's own security rule), `tomcat.version` **11.0.30** | `backend/pom.xml` |
| Backend plugins | `spring-boot-maven-plugin`, jacoco-maven-plugin **0.8.16** (measures coverage, carries no threshold), maven-surefire (holds the container-test exclusion), dependency-check-maven **13.1.0** **parked** at `phase none` -- put the phase back to `verify` and the scan runs again | `backend/pom.xml` |
| Test scope | `spring-boot-starter-test`, `spring-security-test`, Testcontainers (`testcontainers`, `testcontainers-junit-jupiter`, `testcontainers-postgresql` -- all Testcontainers 2.x names, versions Boot-managed), `spring-boot-data-jpa-test`. Container-backed tests are excluded by default and run under `-Pcontainer-tests` | `backend/pom.xml` |

## Services this application talks to

| Service | Tracked default | Where the default is written |
|---|---|---|
| PostgreSQL **16** | `localhost:5432` | `deploy/compose.yaml` (`postgres:16`), `backend/src/main/resources/application.yaml` |
| Object store **pgsty/silo** (S3-compatible, MinIO fork) | `localhost:9000` | `deploy/compose.yaml`, `application.yaml` (`minio:` block -- not renamed) |
| Identity **Keycloak**, realm `notenode` | `localhost:8081`, issuer `.../realms/notenode` | the container image is `keycloak:26.8.4` (`deploy/compose.yaml`, `${KC_IMAGE:-docker.io/keycloak/keycloak:26.8.4}`); the native install on the dev box is **26.8.4** (`scripts/stack.sh`'s `KC_DIR` default). The native `kc.bat` answers **8082** (its own `conf/keycloak.conf`), the container half publishes **8081**. |
| Backend HTTP | **8085** -- never 8080 on the machine this was built on, that port belongs to an unrelated local server | `application.yaml` (`NOTENODE_SERVER_PORT`) |
| SPA dev server | **5173** (vite, with the `/api` proxy) | `frontend/notenode-app/vite.config.ts` |

## Toolchain used here

node v24.21.0, npm 11.19.0, JDK Temurin 21, Maven Wrapper 3.3.4 (Maven 3.9.9, wrapper-only script, so no local Maven install is needed), podman 5.7.0 with podman-compose 1.5.0. On this box `podman` is reached through `wsl.exe -d Ubuntu -- ...`; `scripts/preflight.sh` and `scripts/deploy.sh` know how.

# Editor Extras

Every block below is written inside a note as three backticks, the block's name, the content, then three closing backticks. The same table is documented in the app itself, on the `/help` page.

Emoticons: type `:`, the editor switches to its emoticon mode, type the prefix you want, press Enter.

Math (KaTeX):

```math
E = mc^2
```

```math
\def\arraystretch{1.5}
   \begin{array}{c:c:c}
   a & b & c \\ \hline
   d & e & f \\
   \hdashline
   g & h & i
\end{array}
```

Reference: [https://katex.org/docs/supported](https://katex.org/docs/supported)

Mermaid diagrams (the whole range Mermaid supports works: flowchart, sequence, state, class, ER, mindmap, timeline, ...):

```mermaid
erDiagram
          CUSTOMER }|..|{ DELIVERY-ADDRESS : has
          CUSTOMER ||--o{ ORDER : places
          CUSTOMER ||--o{ INVOICE : "liable for"
          DELIVERY-ADDRESS ||--|{ ORDER : receives
          INVOICE ||--|{ ORDER : covers
          ORDER ||--|{ ORDER-ITEM : includes
          PRODUCT-CATEGORY ||--|{ PRODUCT : contains
          PRODUCT ||--o{ ORDER-ITEM : "ordered in"
```

```mermaid
timeline
    title History of Social Media Platform
    2002 : LinkedIn
    2004 : Facebook
         : Google
    2005 : Youtube
    2006 : Twitter
```

Reference: [https://mermaid.js.org/intro/syntax-reference.html](https://mermaid.js.org/intro/syntax-reference.html)

Graphviz:

```graphviz
digraph
{ A -> B
B -> C
D -> A
D -> B}
```

Reference: [https://graphviz.org/doc/info/lang.html](https://graphviz.org/doc/info/lang.html)

Code blocks are highlighted like any markdown fence: any language Vditor and highlight.js know.

**No network is needed to render any of this.** Vditor's assets are vendored into the app (`frontend/notenode-app/public/vditor`, kept in sync by `scripts/sync-vditor-assets.sh`) and the editor is pointed at them (`cdn: '/vditor'` in `src/features/editor/editorBuild.ts`), so the editor renders offline and on an intranet.

# Docs

`docs/README.md` names every document in the tree (its own line counts are dated; re-take them), and its section 4 gives the commit that holds each removed one whole.

| Document | What it is for |
|---|---|
| [docs/README.md](docs/README.md) | **the documentation index** -- start here: every document, when to open it, and where the removed ones read |
| [docs/STATE.md](docs/STATE.md) | **a session was interrupted -- resume here**: repo state, what the last session did, what is ordered and not done, whose hand holds each open item |
| [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md) | the plan and the phase board -- P0 to P8 all closed, signed off and tagged, how a phase lands, the rules and rulings, what is still open |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | the shape of the application as it is: the two halves and their ports, the address map, the layers and the guard order, the 9 tables, and what this application does not have |
| [docs/DEPLOY-PLAN.md](docs/DEPLOY-PLAN.md) | the container half as it stands: compose, nginx, the `deploy.sh` verbs, the `/api` mapping, the session lifetime, and what waits on the owner |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | running the repository without changing it: what is listening, status first, the gate and what a green answer does not mean, who alone may write SQL |
| [docs/RUN-EVERYTHING.md](docs/RUN-EVERYTHING.md) | you cloned the repository: what runs offline, what needs this box's stack, what needs the owner's own hand |
| [docs/SECRETS.md](docs/SECRETS.md) | credential inventory, the rotation checklist (**6 of its 7 rows still open**), and what is still in git history |
| ~~`docs/DB-SECURITY-PLAN.md`~~ -- left the tree 22 Dec 2026 (`eef38fb`) | the database-role question as drafted: what the runtime role may and may not do. Reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`; the landed shape lives in `setup/README.md` and `setup/sql/appRole.SQL` |
| [docs/VDITOR-FEATURES.md](docs/VDITOR-FEATURES.md) / [docs/VDITOR-TABLES.md](docs/VDITOR-TABLES.md) | the editor's behaviour read off the installed `vditor` 4.0.1 source -- what this app turns on, the shortcut behind it, the findings, a `file:line` beside each claim |
| ~~`docs/SPRINGBOOT-42-MIGRATION-PLAN.md`~~ -- left the tree 23 Dec 2026 at the owner's word | the Spring Boot 4.1.2 -> 4.2.0 migration worked: what Boot's own BOM moves and what it leaves alone, the hole in the offline gate (no `@SpringBootTest`, no persistence unit outside the two container classes), and the one `ApiProblemAdvice` override that made the 400 / 401 / 403 / 405 bodies match again. The migration is landed and gated green; the tree has since moved past it (Boot 4.2.1). Reads whole with `git show 08502a7:docs/SPRINGBOOT-42-MIGRATION-PLAN.md` |
| [docs/RULING-LEDGER-2026-11-06.md](docs/RULING-LEDGER-2026-11-06.md) | **one** ruling, read in its order. It is not meant to be read end to end |
| [docs/api/openapi.json](docs/api/openapi.json) | the committed API spec -- **36 paths, 27 schemas** -- with its generated client at `frontend/notenode-app/src/api/generated/api-types.ts` |
| [docs/baseline/README.md](docs/baseline/README.md) | the smoke and shape captures that prove "no regression", and the manual UI walk (`smoke-ui.md`) |
| [REPO_ANALYSIS.md](REPO_ANALYSIS.md) | the audit this plan came from: features, API map, data model, stack, the gaps found |
| [setup/README.md](setup/README.md) | bootstrapping Postgres / Keycloak / the object store, backups and restores |
| [backend/README.md](backend/README.md) | backend environment variables, profiles, `mvnw` builds |
| [frontend/notenode-app/README.md](frontend/notenode-app/README.md) | the SPA: setup, npm scripts, the folder layout |

# License

This project is licensed under the MIT License - see the LICENSE.md file for details.

# Authors

Julien BOUCARON - Initial work - [boucaron](https://github.com/boucaron)

Feel free to add your name or the names of contributors here as they join the project.

# What this application is not

**The scope this application is built for is personal and intranet use:** localhost or a private network, one allowed
browser origin (`notenode.cors.allowed-origins`, `application.yaml:155`, default `http://localhost:5173`), credentials
riding a `JSESSIONID` session. What that scope does NOT licence is taking this application somewhere reachable from the
internet.

**What it does not have today, by ruling and not by accident:**

1. **No TLS.** Nothing in the backend configuration terminates TLS, and
   `server.servlet.session.cookie.secure` is `${NOTENODE_COOKIE_SECURE:false}` (`application.yaml:36`) -- that file's own
   comment says it MUST be `true` behind TLS.
2. **CSRF is off, deliberately, while this application is NOT stateless.** A signed-in caller rides a session cookie
   (http-only, SameSite Lax, secure default false) and the SPA sends `withCredentials` through the `/api` proxy. The
   sentence this code used to carry -- "disable CSRF for stateless REST APIs" -- described the wrong flow and was
   corrected on the owner's word of 2026-11-03: "it is not stateless at all".
3. **No rate limiting.** Ruled not needed in the same ruling and written where a reader would look for it
   (`config/WebConfig.java:45-51`); no rate limiter is a dependency of this build. What caps an upload today is size and
   nothing else: `NOTENODE_MAX_FILE_SIZE` default 1100MB at the servlet layer, `NOTENODE_UPLOAD_MAX_FILE_SIZE` default
   1000MB at the application layer, and the container refusing first.
4. **Ownership is judged per row, not per network.** `service/OwnershipGuard.java` compares the row a service has already
   loaded against the login the credentials carried, and it runs BEFORE the revision check on every write path so that a
   caller who does not own a row is refused 403 and learns nothing about that row's state. Above it, the permission gate
   refuses every address except `/login/**` to a caller whose login does not carry the realm role
   `default-roles-notenode`.
5. **Nothing here runs itself and nothing here has ever been published:** no git remote, no CI, no hosted runner.

**What a public deployment owes before it can be called one** -- the same code comment, in its own words: TLS plus a
Secure cookie, CSRF re-evaluated, rate limiting on `/attachments/upload`, and the `docs/SECRETS.md` section 2 rotations
closed first. **None of that is done here, and this file authorises none of it.**

**Where the wider debt list lives:** `docs/ARCHITECTURE.md` section 10 ("what this application does not have, so nobody designs around it twice"), and the rulings a change must not quietly undo stand in `docs/MASTER_PLAN.md` section 4. Re-take any value you lean on from the file that owns it.

# Appendix -- audit & record history

Moved verbatim to [`docs/README-APPENDIX.md`](docs/README-APPENDIX.md) on 2026-12-23: the appendix used to stand inline here, at the tail of this file (original inline range: lines 325-542 of this file at the move). The dated records there are immutable by house rule: moved byte for byte, never edited. Pointers in this page to the appendix now name sections of that file.
