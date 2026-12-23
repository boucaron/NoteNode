# NoteNode: Your Minimalist Note-Taking Companion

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

**Three sentences.** This is a notes application for one account on your own machine or a private network. It runs on four services (Postgres, an object store, Keycloak, and Keycloak's own database) plus a backend and a browser app. It is built for personal and intranet use and it is **not** internet-ready -- the full list of what it lacks is the section "What this application is not" near the end of this page (the tail of the file is the audit appendix).

**Pick one path and get it working before reading anything else.**

- **Containers.** `bash scripts/preflight.sh`, then `bash scripts/deploy.sh status`, then `up`, then `up-host`, then `up-backend`. Ports: **8086** (browser) and **8087** (app). `deploy/README.md` section 6 holds the order that costs least.
- **Native development.** The Quick start below. Ports: **5173** (browser) and **8085** (app).

**Five things that otherwise waste an hour. Each one is measured, each names its proof.**

1. **`setup/sql` is applied by a human hand, never by a script, and the order matters.** `setup/README.md` ("Bootstrap order (fresh machine)") gives the order and the two password variables the runner refuses without. The ruling stands in `docs/MASTER_PLAN.md` section 4: the SQL is applied only by the owner, by hand -- no migration tool was ever adopted and no script in this repository applies it.
2. **Keycloak must be told the address you are actually using.** The client `notenode_backend` needs two lists in the Keycloak console filled in, and they are not the same thing. A valid redirect URI is the backend callback address Keycloak returns the browser to -- it carries a path: `http://localhost:8085/*` for the native backend, `http://localhost:5173/login/oauth2/code/keycloak` for the dev server. A web origin is a `scheme://host:port` with no path -- the browser address allowed to talk to the realm, e.g. `http://localhost:5173`. Both must name the address the browser is really on. For the dev server the redirect URI is `http://localhost:5173/login/oauth2/code/keycloak` (the dated measurement of the dev server: Appendix). Entering the rows is a human act in the Keycloak console; 0 script in this repository can do it (the console steps in order: Quick start step 2 below; the dated record: Appendix, "Quick start step 2: owner-input items").
3. **On this machine vite answers `http://localhost:5173` and NOT `http://127.0.0.1:5173`.** Measured 26 Nov 2026: `localhost` and `[::1]` answer **200**, `127.0.0.1` answers **000** -- vite listens on IPv6 only. Type `localhost`. The app is not broken.
4. **The browser harness writes to a live database.** `npm run test:e2e` creates and delete-marks real rows in whichever stack `VITE_BACKEND_URL` names. It is not a dry run, and it is not part of `scripts/gate.sh`.
5. **5432 and 5433 are two different databases, by ruling.** The container half writes the container database (published on loopback at 5433), the native app writes the native one (5432, a Windows service on this box). The role question was drafted in `docs/DB-SECURITY-PLAN.md`, a file that has since left the tree (it reads whole in git history -- Appendix); the landed shape of the two roles is documented in `setup/README.md` and `setup/sql/appRole.SQL`.

**Then read in this order. Each page stands on its own; 0 earlier page is a prerequisite for a later one.**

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

1. **Realm and client present.** Check that the realm `notenode` exists and that the client `notenode_backend` exists inside it; if either is missing, create it in the console. This is by decision, not oversight: 0 realm or client definition exists in this repository.
2. **Valid redirect URIs.** Open client `notenode_backend` and check its "Valid redirect URIs" rows. A valid redirect URI is the backend callback address Keycloak returns the browser to -- it carries a path. The rows must name the addresses the browser really uses: `http://localhost:8085/*` for the native backend, and `http://localhost:5173/login/oauth2/code/keycloak` for sign-in through the dev server. Add any missing row.
3. **Web origins.** Check the client's "Web origins" rows. A web origin is a `scheme://host:port` with NO path -- the browser address allowed to talk to the realm, e.g. `http://localhost:5173`. It is a different field from the redirect URIs; both lists must be filled in. Add any missing row.

**Two items this step leaves open, for you, the repository's owner; neither is made here:**

1. **Which port your native Keycloak answers.** It answers 8082, but the app's issuer default names 8081 -- the container half's port. Two clean resolutions: move the native Keycloak to 8081, or keep it on 8082 and set `NOTENODE_KEYCLOAK_ISSUER_URI=http://localhost:8082/realms/notenode` for the native run. Each resolution's exact changes and costs: Appendix, "Quick start step 2: owner-input items".
2. **The read-back of the live realm rows stays an open owner item.** Steps 1-3 above are what you do in the console; what stays open is what you find and what follows from it: the repository's two records of the live rows disagree (the 26 Nov 2026 measurement says the rows name 8085 and 8086 and 0 rows name 5173; a later note in `scripts/preflight.sh` says the single redirect-URI row is `http://localhost:8085/*`), the container and native Keycloak instances hold separate databases, and the console state is not verifiable from the repository. Enter `http://localhost:5173/login/oauth2/code/keycloak` only if the dev-server login is wanted AND the row is missing. The dated record of all of this: Appendix, "Quick start step 2: owner-input items".

`bash scripts/stack.sh start` (or `stop`, `status`, `logs`) runs the native half that is not a Windows service: silo on 9000, the backend on 8085, and (behind its guards) the native Keycloak -- which on the dev box answers 8082 per its own conf, while the container half owns 8081; Quick start step 2 and the Appendix carry the detail. It checks which process really holds a port before it stops anything, and it refuses rather than guessing. Postgres 5432 is assumed to already run as a service.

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
- Database dumps in `setup/dumps/` are git-ignored, but older dumps ARE in git history and they hold real notes and Keycloak users: read `docs/SECRETS.md` before this repository ever gets a public remote.

# Dependencies

The version numbers below are the values the deciding file carries. If your read of that file disagrees, yours is right -- re-take it instead of trusting this page: a number in a doc is only as true as the command that took it.

## Versions at a glance (prerequisites table)

The values below are read from the files that own them. One value is corrected against the deciding files' own history: **okio 3.9.0 -> 3.18.2**, because `backend/pom.xml:200` reads 3.18.2 today (the earlier "ruled no change" note stands as history in the Appendix, "Version audit history").

| What | Value today | Decided in |
|---|---|---|
| JDK | **21** (Temurin on the dev box) | `backend/pom.xml` `<java.version>` |
| Spring Boot | **4.2.1** | `backend/pom.xml` parent `<version>` |
| Build tool | Maven through the wrapper only (wrapper 3.3.4 on the Maven 3.9.9 distribution, `only-script`) -- no local Maven install; run it offline (`-o`, Quick start step 3) | `backend/.mvn/wrapper/maven-wrapper.properties`, `backend/mvnw` / `mvnw.cmd` |
| Node / npm | Node 24, npm 11 (dev box: v24.21.0 / 11.19.0) | what `frontend/notenode-app` builds on |
| Frontend runtime | vue **3.5.48**, quasar **2.37.0** (UI kit; PrimeVue is fully dropped), `@quasar/extras` 2.1.0, pinia **4.1.1**, vue-router **5.7.6**, axios **1.22.0**, vditor **4.0.1** (the editor; it brings KaTeX, Mermaid, Graphviz, highlight.js) | `frontend/notenode-app/package.json` (exact pins, 0 `^` and 0 `~`) |
| Frontend build / types | vite **8.4.5**, `@vitejs/plugin-vue` 6.1.2, `@quasar/vite-plugin` 2.0.2, sass-embedded 1.109.0, vue-tsc **3.4.4**, typescript 6.0.2 under an alias (`npm:@typescript/typescript6@6.0.2`), `@typescript/native` (`npm:typescript@7.1.2`) | same |
| Frontend checks | vitest **5.1.2** (unit), `@playwright/test` **1.66.1** (browser), eslint 10.17.0 + eslint-plugin-vue 10.14.0 + `@vue/eslint-config-typescript` 14.9.0 + `@vue/eslint-config-prettier` 10.2.0, prettier 3.10.3 | same |
| Backend starters | webmvc (`spring-boot-starter-web` is deprecated in Boot 4), data-jpa, validation, security, oauth2-client, oauth2-resource-server; **0 actuator** in the build and 0 in the shipped jar (`grep -c spring-boot-starter-actuator backend/pom.xml` answers 0) | `backend/pom.xml` |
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

**No network is needed to render any of this.** Vditor's assets are vendored into the app (`frontend/notenode-app/public/vditor`, kept in sync by `scripts/sync-vditor-assets.sh`) and the editor is pointed at them (`cdn: '/vditor'` in `src/features/editor/useMarkdownEditor.ts`), so the editor renders offline and on an intranet.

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
| [docs/SECRETS.md](docs/SECRETS.md) | credential inventory, the rotation checklist (**5 of its 6 rows still open**), and what is still in git history |
| ~~`docs/DB-SECURITY-PLAN.md`~~ -- left the tree 22 Dec 2026 (`eef38fb`) | the database-role question as drafted: what the runtime role may and may not do. Reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`; the landed shape lives in `setup/README.md` and `setup/sql/appRole.SQL` |
| [docs/VDITOR-FEATURES.md](docs/VDITOR-FEATURES.md) / [docs/VDITOR-TABLES.md](docs/VDITOR-TABLES.md) | the editor's behaviour read off the installed `vditor` 4.0.1 source -- what this app turns on, the shortcut behind it, the findings, a `file:line` beside each claim |
| [docs/SPRINGBOOT-42-MIGRATION-PLAN.md](docs/SPRINGBOOT-42-MIGRATION-PLAN.md) | the Spring Boot 4.1.2 -> 4.2.0 migration worked: what Boot's own BOM moves and what it leaves alone, the hole in the offline gate (0 `@SpringBootTest`, 0 persistence unit outside the two container classes), and the one `ApiProblemAdvice` override that made the 400 / 401 / 403 / 405 bodies match again |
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
browser origin (`notenode.cors.allowed-origins`, `application.yaml:129`, default `http://localhost:5173`), credentials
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
   (`config/WebConfig.java:40-46`); no rate limiter is a dependency of this build. What caps an upload today is size and
   nothing else: `NOTENODE_MAX_FILE_SIZE` default 1100MB at the servlet layer, `NOTENODE_UPLOAD_MAX_FILE_SIZE` default
   1000MB at the application layer, and the container refusing first.
4. **Ownership is judged per row, not per network.** `service/OwnershipGuard.java` compares the row a service has already
   loaded against the login the credentials carried, and it runs BEFORE the revision check on every write path so that a
   caller who does not own a row is refused 403 and learns nothing about that row's state. Above it, the permission gate
   refuses every address except `/login/**` to a caller whose login does not carry the realm role
   `default-roles-notenode`.
5. **Nothing here runs itself and nothing here has ever been published:** 0 git remote, no CI, no hosted runner.

**What a public deployment owes before it can be called one** -- the same code comment, in its own words: TLS plus a
Secure cookie, CSRF re-evaluated, rate limiting on `/attachments/upload`, and the `docs/SECRETS.md` section 2 rotations
closed first. **None of that is done here, and this file authorises none of it.**

**Where the wider debt list lives:** `docs/ARCHITECTURE.md` section 10 ("what this application does not have, so nobody designs around it twice"), and the rulings a change must not quietly undo stand in `docs/MASTER_PLAN.md` section 4. Re-take any value you lean on from the file that owns it.

# Appendix -- audit & record history (moved verbatim, not deleted)

Moved out of the operational path at the readability pass; the blocks below stand byte for byte as they were written, 0 line edited in the move (house rule: dated records are immutable).

## Start here: the opening process note (moved verbatim)

Written 26 Nov 2026 at the owner's word, verbatim: "we should have a quickstart at the beginning of the readme, the doc should be progressive". Line counts quoted below were re-taken at this stop (gotcha G40) -- and re-taken once more by `wc -l` at the public-remote review; the 26 Nov 2026 reading is in git.

## Quick start step 2: owner-input items (moved verbatim)

REM    [NEEDS OWNER INPUT -- genuinely open: 0 ruling found in the dated blocks, docs/STATE.md or the ledger
REM    (docs/STATE.md section 47's named finding carries it 0 acted; the "Pin correction, 18 Dec 2026" block in
REM    the Version audit history says "correcting the configs is the owner's door"). The choice sets the
REM    owner's native runtime config; 0 is guessed here. Two clean resolutions, each with its exact change:
REM      (A) move the native Keycloak to 8081, matching the issuer default and the container half: change
REM          http-port=8082 -> http-port=8081 in the native conf -- OUTSIDE this repository, on the dev box
REM          C:\Users\admin\Downloads\keycloak-26.8.4\conf\keycloak.conf (0 repo file carries it) -- and move
REM          scripts/stack.sh's two port reads (port_pid 8082 at :178 and :229, with the comments at :222-224,
REM          :235 and :237). Cost: 8081 is the container half's published KC_PORT, so native and container
REM          Keycloak cannot bind it at the same time (scripts/preflight.sh:344 says exactly that). The issuer
REM          default and the container half need 0 change.
REM      (B) keep the native Keycloak on 8082 and give the native backend the issuer override it already reads:
REM          set NOTENODE_KEYCLOAK_ISSUER_URI=http://localhost:8082/realms/notenode for the native run (the env
REM          name application.yaml:140 and :143 reads; the git-ignored application-dev.yaml, copied from
REM          application-dev.yaml.example:31 and :34, carries the same value as a config line).
REM          scripts/stack.sh already reads 8082 -- 0 change there; the container half keeps 8081 on the
REM          default. 0 change to the native conf.]

REM    [NEEDS OWNER INPUT -- ONE LINE, the console read: on the Keycloak instance your browser really talks to,
REM    open realm `notenode` -> client `notenode_backend` and read back BOTH lists, Valid redirect URIs and Web
REM    origins: does any redirect-URI row name 5173 (every record answers 0 today), and is the live shape the
REM    single row http://localhost:8085/* (scripts/preflight.sh:354) or also a row naming 8086 (gotcha 2's
REM    26 Nov measurement)? Enter http://localhost:5173/login/oauth2/code/keycloak only if the dev-door login
REM    is wanted AND the row is missing.]

## Quick start step 2: the REM comment moved out of the code fence (moved verbatim)

The step-2 comment as the Quick start code fence carried it, 0 line edited in the move. The two `[NEEDS OWNER INPUT]` lines inside it are pointers; their full text stands in the section above.

REM 2. identity -- Keycloak must answer BEFORE the backend boots: the backend reads the realm's discovery
REM    document at startup (application.yaml, issuer-uri). Two Keycloaks exist and they do not share a port:
REM    the container half publishes 8081 (KC_PORT, deploy/compose.yaml) and the app's issuer default names
REM    http://localhost:8081/realms/notenode; the native kc.bat answers 8082 (its own conf/keycloak.conf,
REM    http-port=8082) and starting it is the owner's act (scripts/stack.sh keeps its keycloak verbs guarded).
REM    If your Keycloak does not answer on the issuer URI, set NOTENODE_KEYCLOAK_ISSUER_URI (application-dev.yaml)
REM    to the address it really answers.
REM    [NEEDS OWNER INPUT -- the issuer-port choice (8081 vs 8082) and its two resolutions: see Appendix -- owner-input items.]
REM    Realm and client: 0 realm or client definition exists in this repository -- setup/dumps/kc-export/ is
REM    empty and setup/sql/scriptKeycloak.bat creates only the keycloak DATABASE and its role. The realm
REM    `notenode` and the client `notenode_backend` (the compose default of NOTENODE_KEYCLOAK_CLIENT_ID) are
REM    created in the Keycloak console by a human hand; their redirect URIs and web origins must name the
REM    address the browser really uses: the dev door http://localhost:5173/login/oauth2/code/keycloak, the
REM    native backend http://localhost:8085/*, the container half 8086/8087. The repo's two records of the
REM    live rows disagree (the gotcha 2 measurement of 26 Nov 2026: rows name 8085 and 8086, 0 5173;
REM    scripts/preflight.sh's later note: the single redirect_uris row is http://localhost:8085/*), and the
REM    console state is not verifiable from the repository.
REM    The two field names are NOT one field, and the records above name rows of both: a VALID REDIRECT URI is
REM    where Keycloak sends the browser back with the code -- a backend callback address WITH a path, e.g.
REM    http://localhost:8085/* (the native backend) or http://localhost:5173/login/oauth2/code/keycloak (the
REM    dev door); a WEB ORIGIN is scheme://host:port with NO path -- the browser origin allowed to talk to the
REM    realm, e.g. http://localhost:5173. 0 record in this repository names a web-origin row of the live
REM    client. And which instance the records measured: the 26 Nov measurements reached the CONTAINER door
REM    (172.28.171.126:8081 -- docs/STATE.md carries the probe rows); 0 record names the native instance's
REM    realm rows, and the two instances hold separate databases.
REM    [NEEDS OWNER INPUT -- the one-line console read of the live realm rows: see Appendix -- owner-input items.]

## Quick start step 3: the dated -o measurement (moved verbatim)

mvnw -o spring-boot:run         REM 8085. -o = offline, on purpose: scripts/stack.sh records that the bare
REM                             `mvnw spring-boot:run` hung for more than four minutes without ever answering
REM                             on 8085 (measured 2026-10-25), while the same start with -o compiled and
REM                             answered in seconds. In Git Bash the same command is `./mvnw -o spring-boot:run`.

## Gotchas 2 and 5: the dated evidence (moved verbatim)

Gotcha 2, the dated sentences moved out of the operational list:

Measured 26 Nov 2026: `5173/login/oauth2/code/keycloak` answers **302** with `location: /login?error`, and `5173/oauth2/authorization/keycloak` answers **302** -- the two dev-server doors now reach the backend (they were added to `vite.config.ts` at `2cebac9`, 25 Nov; the **400** reading in `docs/STATE.md` section 40 predates them). A bounce to `/login?error` is the backend refusing the callback, and the rows this repository records for the client name 8085 and 8086, 0 5173.

Gotcha 5, the dated clause moved out of the operational list:

The role question was drafted in `docs/DB-SECURITY-PLAN.md`, which left the tree 22 Dec 2026 (`eef38fb`, soft delete, 0 byte purged): it reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`, and the landed shape of the two roles is documented in `setup/README.md` and `setup/sql/appRole.SQL`.

## Services table and Toolchain: the dated history (moved verbatim)

The Keycloak row's "Where the default is written" cell as it stood, before the dated parentheticals left it:

the container image is `keycloak:26.8.4` (value corrected 22 Dec 2026 -- `deploy/compose.yaml:266` reads `${KC_IMAGE:-docker.io/keycloak/keycloak:26.8.4}`, commit `8eb6a31`, CVE-2026-118425 and CVE-2026-28367; 26.8.2 stood at `:256` until that commit moved the image line to `:266`); the native install on the dev box is **26.8.4** (corrected at the public-remote review -- `scripts/stack.sh`'s `KC_DIR` default reads `Downloads/keycloak-26.8.4/bin` and that folder's `version.txt` answers `Keycloak - Version 26.8.4`; this row named 26.0.7 from `docs/RUNBOOK.md`, a dated reading that file still carries). The native `kc.bat` answers **8082** (its own `conf/keycloak.conf`), the container half publishes **8081**

The Toolchain JDK parenthetical as it stood:

(label corrected 19 Dec 2026 -- `backend/pom.xml:43` reads `<java.version>21</java.version>` and `scripts/gate.sh:39` defaults `JDK_GLOB` to `jdk-21*`; both Temurin JDKs stand on this box, `jdk-17.0.14.7-hotspot` and `jdk-21.0.13.10002-hotspot`, and 0 folder is renamed)

## "What this application is not": the provenance and the dated re-takes (moved verbatim)

The section's opening paragraph:

Written 2026-11-15 at the owner's word verbatim **"ok do PB5"** (`docs/PUBLISH-PLAN.md` section 2 row **PB5** -- that file left the tree 22 Nov 2026 at `a5cb2d1` and reads whole at `git show a5cb2d1^:docs/PUBLISH-PLAN.md`). This is
not a new rule and not a warning label invented by a hand: it is the ruling that already stands in
`backend/src/main/java/com/notenode/backend/config/SecurityConfig.java:47-61` (ASK 22 option 1, 2026-11-03) and in its
neighbouring code, quoted from those lines and re-checked against the config at 15 Nov 2026 21:59.

The section's closing paragraph, as it stood before the dated list left it:

**Where the wider debt list lives:** `docs/ARCHITECTURE.md` section 10 ("what this application does not have, so nobody designs around it twice"), rewritten 22 Nov 2026 at `2129d41`, and the rulings a change must not quietly undo stand in `docs/MASTER_PLAN.md` section 4. Re-take anything you lean on (gotcha G40) -- measured at this stop: `grep -c spring-boot-starter-actuator backend/pom.xml` answers **0**, `docs/CHANGELOG.md` **does not exist** (removed 22 Nov at `ac411d6`; every tag still stands and its own annotation carries its entry), `find backend/src/test -name '*UnderTestcontainers*'` answers **2**, `docs/api/openapi.json` carries **36 paths / 27 schemas**, `frontend/notenode-app/src/api/generated/api-types.ts` is **49,041 B**, and 9 Playwright spec files stand under `frontend/notenode-app/e2e/`. One item of that section read false and was corrected on the owner's word of 22 Nov 2026 ("ok fix it"): it said "no correlation id" while `backend/src/main/java/com/notenode/backend/web/CorrelationIdFilter.java` stands **102** lines, registered by `config/CorrelationIdFilterConfig.java`, used by `config/WebConfig.java` and tested by `web/CorrelationIdFilterTest` -- that section now names the filter among what exists rather than among what is absent.

## A note on this file (moved verbatim)

This page was condensed on 2026-11-15 at the owner's word ("check the dependencies and the stale comments, update it, and remove unneeded stuff in it"), and its Docs table was re-pointed on 2026-11-22 after the docs cut that removed `docs/CHANGELOG.md` and `docs/HANDOFF.md` -- the gotchas G1-G62 those files carried are cited by number across the remaining docs and read whole in git (`git show a5cb2d1^:docs/HANDOFF.md`). What this page used to carry -- the dated snapshot blocks of 2026-11-14 and 2026-11-15 and their counts, pids and line numbers -- was removed from here, not purged: every line is readable in git (`git log --follow README.md`), and the running record of those passes lives on in `docs/DEPLOY-PLAN.md`, `docs/README.md` section 4 and `docs/RULING-LEDGER-2026-11-06.md`. Numbers that decide this project are deliberately pointed at the file that owns them rather than copied here.

## Version audit history (dated blocks -- moved, not deleted)

Moved here at the public-remote review out of the Dependencies section and out of this file's tail, byte for byte, 0 line edited in the move. These blocks are the dated record of the stops that wrote them (house rule: committed text is never rewritten); every value they name is the value of their own date, not today's. Today's values stand in "Versions at a glance" above, owned by the deciding files (gotcha G40).

**The four rows above were corrected in place on 19 Dec 2026, every number re-taken from `frontend/notenode-app/package.json` at this stop (:22-44 -- exact pins, 0 `^` and 0 `~` in that file): vue 3.5.46 -> 3.5.47 (`:27`), quasar 2.35.6 -> 2.36.0 (`:25`), vue-router 5.5.1 -> 5.7.1 (`:28`), axios 1.21.1 -> 1.22.0 (`:23`), vite 8.3.8 -> 8.4.4 (`:42`), `@vitejs/plugin-vue` 6.0.11 -> 6.1.1 (`:34`), `sass-embedded` 1.108.2 -> 1.109.0 (`:40`), vue-tsc 3.3.14 -> 3.4.2 (`:44`), vitest 5.1.1 -> 5.1.2 (`:43`), `@playwright/test` 1.65.1 -> 1.66.0 (`:31`), eslint 10.15.0 -> 10.17.0 (`:37`), eslint-plugin-vue 10.12.1 -> 10.13.0 (`:38`), prettier 3.10.1 -> 3.10.3 (`:39`). The names left standing on those four rows were re-taken as exact: `@quasar/extras 2.1.0`, pinia 4.1.0, vditor 4.0.1, `@quasar/vite-plugin 2.0.2`, `typescript 6.0.2` under its alias and `@typescript/native` on typescript 7.0.2, `@vue/eslint-config-typescript` 14.9.0, `@vue/eslint-config-prettier` 10.2.0.

**The ten frontend numbers above were corrected in place on 22 Dec 2026 (`9dd1f8c`, 10 dependency upgrades), every one re-taken from `frontend/notenode-app/package.json` at this stop (the job moved 0 line, so the 19 Dec line citations above still answer, and the pins stay exact, 0 `^` and 0 `~` in that file): vue 3.5.47 -> 3.5.48 (`:27`), quasar 2.36.0 -> 2.37.0 (`:25`), pinia 4.1.0 -> 4.1.1 (`:24`), vue-router 5.7.1 -> 5.7.6 (`:28`), `@playwright/test` 1.66.0 -> 1.66.1 (`:31`), `@typescript/native` 7.0.2 -> 7.1.2 (`:33`), `@vitejs/plugin-vue` 6.1.1 -> 6.1.2 (`:34`), eslint-plugin-vue 10.13.0 -> 10.14.0 (`:38`), vite 8.4.4 -> 8.4.5 (`:42`), vue-tsc 3.4.2 -> 3.4.4 (`:44`). The names left standing were re-taken as exact: `@quasar/extras 2.1.0`, axios 1.22.0, vditor 4.0.1, `@quasar/vite-plugin 2.0.2`, sass-embedded 1.109.0 (the job skipped its major), `typescript 6.0.2` under its alias, vitest 5.1.2, eslint 10.17.0, `@vue/eslint-config-typescript` 14.9.0, `@vue/eslint-config-prettier` 10.2.0, prettier 3.10.3.**

The rest of this line was re-taken as exact at this stop, 19 Dec 2026: `node -v` **v24.21.0**, `npm -v` **11.19.0**, `backend/.mvn/wrapper/maven-wrapper.properties` **wrapperVersion 3.3.4** on the **apache-maven-3.9.9** distribution (`distributionType=only-script`), `podman --version` **5.7.0** and `podman-compose --version` **1.5.0**, both read through `wsl.exe -d Ubuntu`.

**RE-TAKEN 26 Nov 2026 AT THE OWNER'S WORD** ("Ok do the recommended version" -- variant E of the documentation audit recorded in `docs/STATE.md` sections 45 and 46). Everything above this line stands word for word as committed; 0 line above was edited. This block says what the deciding files answer at this stop.

(Forward note added 19 Dec 2026, 0 word of the sentence above rewritten: it was true at its own commit, and two later commits edited lines above it -- `437d9b2` (19 Dec 2026) corrected the Backend `Spring Boot 4.1.2` label in place with its dated bracket beside it, and `1a426b8` (19 Dec 2026) corrected the four Frontend rows, the Toolchain `JDK Temurin 17` label and the `Still exact` row in place, each with dated text beside it, and appended its own re-take blocks.)

| Name | The value today | Where it is written |
|---|---|---|
| Spring Boot parent | **4.2.1** (value corrected 22 Dec 2026 -- 4.2.0 was this row's value at 26 Nov and stood at the 19 Dec re-take; commit `a4e22a3`) | `backend/pom.xml:36` (pointer corrected 22 Dec 2026 -- the job's 4 comment lines moved it `:32 -> :36`) |
| `tomcat.version` | **11.0.30** (value corrected 19 Dec 2026 -- the 18 Dec block item 1 named the 11.0.29 -> 11.0.30 move) -- a hand-pin **above** Boot now (Boot 4.2.0's own BOM names 11.0.27, `spring-boot-dependencies-4.2.0.pom:215`), so a later Boot patch will 0 carry it | `backend/pom.xml:50` |
| okhttp | **4.12.1** -- still the 4.x line; the 5.5.1 line stands unruled by his word | `backend/pom.xml:184` (pointer corrected 19 Dec 2026) |
| okio | **3.9.0** -- Central latest is 3.18.2; ruled "no change", because okio follows okhttp | `backend/pom.xml:190` (pointer corrected 19 Dec 2026) |
| bcprov-jdk18on | **1.87** | `backend/pom.xml:76` (pointer corrected 19 Dec 2026) |
| springdoc-openapi-starter-webmvc-ui | **3.3.0** (value corrected 19 Dec 2026 -- 3.2.1 was this row's value at 26 Nov; `backend/pom.xml:286` names the 3.2.1 -> 3.3.0 move) | `backend/pom.xml:283` (pointer corrected 19 Dec 2026) |
| jacoco-maven-plugin | **0.8.16** | `backend/pom.xml:388` (pointer corrected 19 Dec 2026) |
| vitest | **5.1.2** | `frontend/notenode-app/package.json:43` |

Still exact as written above: vue 3.5.48, quasar 2.37.0, axios 1.22.0, pinia 4.1.1, vue-router 5.7.6, vditor 4.0.1, vite 8.4.5, vue-tsc 3.4.4, `@playwright/test` 1.66.1, `io.minio:minio` 9.0.4, `java.version` 21, PostgreSQL 16, the Keycloak image 26.8.4, **0** actuator, and `dependency-check-maven` parked at `phase none` (`backend/pom.xml:450` -- pointer corrected 19 Dec 2026; `:429` was the line of the 26 Nov tree). (Eight of those values moved on 22 Dec 2026 and are corrected here in place, the 19 Dec readings standing until those commits: vue 3.5.47, quasar 2.36.0, pinia 4.1.0, vue-router 5.7.1, vite 8.4.4, vue-tsc 3.4.2 and `@playwright/test` 1.66.0 at `9dd1f8c`, the Keycloak image 26.8.2 at `8eb6a31`.) Read a number off the file that owns it, never off a doc (gotcha G40).

(Seven frontend numbers and `java.version` corrected in place on 19 Dec 2026, re-taken from `frontend/notenode-app/package.json:23,25,27,28,31,42,44` and from `backend/pom.xml:43`, which has read `<java.version>21</java.version>` since 26 Nov 2026 -- the Backend Spring Boot row above keeps its committed **17** as written and its correction stands forward in the 18 Dec block ("Pin correction, 18 Dec 2026", item 2). Re-taken as still exact at this stop: `io.minio:minio` **9.0.4** (`backend/pom.xml:164`), PostgreSQL **16** (`deploy/compose.yaml:146`), the Keycloak image **26.8.2** (`deploy/compose.yaml:256`), **0** actuator (`grep -c spring-boot-starter-actuator backend/pom.xml` answers **0**), and the `phase none` park -- the pointer above stands as committed and answers `backend/pom.xml:450` today.)

(Backend rows and the 26 Nov table re-taken 19 Dec 2026 at this stop, every number read off `backend/pom.xml` again: okhttp 4.12.0 -> 4.12.1 (`:184`), the "Boot 4.1.2 does not manage them" claim re-checked on the 4.2.0 BOM (0 okhttp / 0 okio entries), bcprov 1.86 -> 1.87 (`:76`), springdoc 3.2.0 -> 3.3.0 (`:283`), jacoco 0.8.12 -> 0.8.16 (`:388`), dependency-check 13.0.0 -> 13.1.0 (`:432`), `java.version` 17 -> 21 (`:43`), the table `tomcat.version` 11.0.29 -> 11.0.30 (`:50`), the springdoc table row 3.2.1 -> 3.3.0, the table pointers `:177 -> :184`, `:183 -> :190`, `:69 -> :76`, `:276 -> :283`, `:374 -> :388`, and the `phase none` pointer `:429 -> :450`. Re-taken as still exact: Boot 4.2.0 (`:32`), okio 3.9.0 (`:190`), `io.minio:minio` 9.0.4 (`:164`), the vitest 5.1.2 row (`frontend/notenode-app/package.json:43`), and 0 actuator (`grep -c spring-boot-starter-actuator backend/pom.xml` answers 0).)

## Pin correction, 18 Dec 2026

Appended 18 Dec 2026 at the owner's ask. Every line above this heading stands as committed; 0 line above was edited. This block says what `backend/pom.xml` answers at this stop for the two values the Backend rows (README:135) and the 26 Nov re-take table (README:161, README:169) carry stale.

1. **`tomcat.version` 11.0.29 -> 11.0.30.** README:161 names **11.0.29** beside `backend/pom.xml:50`; that pom line now reads `<tomcat.version>11.0.30</tomcat.version>`. The move is dated 16 Dec 2026 in the comment beside it (`backend/pom.xml:51`, the owner's word VERBATIM "Ok update now backend deps"). README:161's other half still holds: the pin sits **above** Boot's own number (Boot 4.2.0 names 11.0.27).
2. **`java.version` 17 -> 21.** README:135 names `java.version` **17** and README:169 lists 17 among "Still exact as written above"; `backend/pom.xml:43` now reads `<java.version>21</java.version>`. The move's own date sits in the pom's own comment on that line: MOVED 17 -> 21 on 26 Nov 2026 at the owner's word VERBATIM "commit".

The one item beside these two stays unresolved -- the owner's standing REMAINS row (a), 0 change made here: the issuer default names **8081** while the native Keycloak answers on **8082**. `backend/src/main/resources/application.yaml:140` and `:143` each carry `issuer-uri: ${NOTENODE_KEYCLOAK_ISSUER_URI:http://localhost:8081/realms/notenode}`; `scripts/stack.sh:177` reads the keycloak pid off port 8082, and `scripts/stack.sh:221-223` records that the native `kc.bat` answers on 8082 while 8081 belongs to the container half (`KC_PORT`). The README lines naming 8081 (README:80, README:148) stand as committed too; correcting the configs is the owner's door.

## Pin correction, 22 Dec 2026

Appended 22 Dec 2026 at the owner's order: forward-correct the stale version pins this file names. Every line above this heading stands as committed, save the lines carrying a "corrected 22 Dec 2026" bracket -- those were corrected in place the way the 19 Dec pass corrected them, the old value named beside the new, 0 silent edit and 0 dated sentence rewritten. Four commits of 22 Dec moved the pins: `a4e22a3` (backend dependency-update job), `8eb6a31` (Keycloak image), `9dd1f8c` (10 frontend upgrades) and `a55ecc2` (silo image). Every number below was read off the deciding file at this stop.

1. **Spring Boot 4.2.0 -> 4.2.1** (`a4e22a3`). `backend/pom.xml:36` reads `<version>4.2.1</version>`, a patch inside the same 4.2 line; the 4 comment lines the job added above moved the line `:32 -> :36`. Corrected in place at the Backend bullet and at the 26 Nov table row. The same commit also moved **okio 3.9.0 -> 3.18.2** (`backend/pom.xml:200`) and this file still names 3.9.0 at the Backend bullet, at the okio table row and in the 19 Dec re-take block: NAMED, 0 CORRECTED HERE, because the row's ruling ("no change", because okio follows okhttp) is a ruling, and the pom's own 22 Dec comment beside the pin says the move IS the dependency decision of its own that the ruling named; overtaking the ruling is the owner's word. The okhttp pin stands at 4.12.1 (`backend/pom.xml:188`), untouched.
2. **Keycloak image 26.8.2 -> 26.8.4** (`8eb6a31`, CVE-2026-118425, CVE-2026-28367). `deploy/compose.yaml:266` reads `${KC_IMAGE:-docker.io/keycloak/keycloak:26.8.4}`; the job's comment block moved the image line `:256 -> :266`. Corrected in place at the Services table row and at the `Still exact` list. The `.env` override and the container restart remain owner-hand, as that commit records. The row's native-install claim (26.0.7, citing `docs/RUNBOOK.md`) stands as written: `3931118` re-took `scripts/stack.sh`'s KC_DIR default to a 26.8.4 install on this box, which is machine state outside the three files this pass measured.
3. **10 frontend pins** (`9dd1f8c`): vue 3.5.47 -> 3.5.48, quasar 2.36.0 -> 2.37.0, pinia 4.1.0 -> 4.1.1, vue-router 5.7.1 -> 5.7.6, `@playwright/test` 1.66.0 -> 1.66.1, `@typescript/native` 7.0.2 -> 7.1.2, `@vitejs/plugin-vue` 6.1.1 -> 6.1.2, eslint-plugin-vue 10.13.0 -> 10.14.0, vite 8.4.4 -> 8.4.5, vue-tsc 3.4.2 -> 3.4.4, every one re-taken at `frontend/notenode-app/package.json:24,25,27,28,31,33,34,38,42,44`. Corrected in place at the four Frontend rows and at the `Still exact` list. `sass-embedded` 1.109.0 stands: the job skipped its major.
4. **The silo image: 0 line of this file moves.** `a55ecc2` moved the compose default `RELEASE.2026-10-26 -> RELEASE.2026-12-16` (`deploy/compose.yaml:187`, `${SILO_IMAGE:-pgsty/silo:RELEASE.2026-12-16T00-00-00Z}`), but this README names no silo image tag anywhere -- the Services table row names `pgsty/silo` without a tag -- so there is no silo pin here to correct.

What stands as written, dated and not rewritten by this pass: the 26 Nov `RE-TAKEN` paragraph and its forward note, the 19 Dec re-take blocks, and the 18 Dec block. The 19 Dec pom pointers (`java.version` `:43`, `tomcat.version` `:50`, `minio` `:164`, `okhttp` `:184`, `okio` `:190`, the `phase none` `:450` and the rest) were read exact on 19 Dec; the 10 net lines `a4e22a3` added moved them down -- `java.version` now answers `:47`, `tomcat.version` `:54`, `okio` `:200` -- named, 0 chased. Read a number off the file that owns it, never off a doc (gotcha G40).

## Readability pass: the operational-path clauses moved out (moved verbatim)

The operational-path text as the previous readability pass left it, 0 line edited in this move; the plain replacements stand in the file body above.

Gotcha 2 as the "Five things" list carried it:

2. **Keycloak must be told the address you are actually using.** Client `notenode_backend` needs its redirect URIs and its web origins to name the address the browser is really on. For the dev door that is `http://localhost:5173/login/oauth2/code/keycloak` (the dated measurement of the dev doors: Appendix). Entering the row is a human act in the Keycloak console; 0 script in this repository can do it. (Two different fields, not one: a valid redirect URI is the backend callback address Keycloak returns the browser to -- `http://localhost:8085/*` native, `http://localhost:5173/login/oauth2/code/keycloak` the dev door; a web origin is a scheme://host:port with no path. The Appendix carries the distinction in full and the one-line console read.)

Gotcha 5 as the "Five things" list carried it:

5. **5432 and 5433 are two different databases, by ruling.** The container half writes the container database (published on loopback at 5433), the native app writes the native one (5432, a Windows service on this box). The role question was drafted in `docs/DB-SECURITY-PLAN.md` (it reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`); the landed shape of the two roles is documented in `setup/README.md` and `setup/sql/appRole.SQL` (the dated provenance of the plan file: Appendix).

The reading-order table's Level 3 cell, parenthetical as it stood:

(`docs/DB-SECURITY-PLAN.md` left the tree 22 Dec 2026 at `eef38fb`; it reads whole with `git show 6e0618e:docs/DB-SECURITY-PLAN.md`, and the database-role question now lives in `setup/README.md` and `setup/sql/appRole.SQL`)

The Quick start step 2 code-fence comment as it stood, and the paragraph after the fence as it stood:

REM    the container half publishes 8081, the native kc.bat answers 8082, and starting it is the owner's act.
REM    If your Keycloak does not answer on the issuer URI, set NOTENODE_KEYCLOAK_ISSUER_URI
REM    (application-dev.yaml) to the address it really answers. The realm `notenode` and the client
REM    `notenode_backend` are created in the Keycloak console by a human hand -- the two open owner-input
REM    items for this step stand in the Appendix, "Quick start step 2: owner-input items".

**Step 2 leaves two decisions open at the owner's hand:** the issuer-port choice (native 8082 against the issuer default 8081, with its two resolutions) and the one-line console read of the live realm rows. Both stand verbatim in the Appendix, "Quick start step 2: owner-input items".

The Prerequisites phrases as they stood: "(gotcha G11)" beside the JDK auto-detect bullet, and "Starting the native Keycloak is the owner's act: `scripts/stack.sh` keeps its `keycloak` start/stop verbs behind guards (Quick start step 2 explains the two Keycloak ports)."

The Dependencies intro's gloss as it stood: "(gotcha G40: a number in a doc is only as true as the command that took it)".

The "Versions at a glance" intro as it stood:

Every value below was re-taken from the file that owns it at the public-remote review. The dated correction history of these pins -- the frontend bullets' 19 Dec and 22 Dec brackets, the 26 Nov re-take table and its parentheticals, and the two pin-correction blocks -- moved to "Version audit history" at the end of this file; 0 line of it was edited in the move, and every value it names is the value of its own date, not today's. One value is corrected here against that history: **okio 3.9.0 -> 3.18.2**, because `backend/pom.xml:200` reads 3.18.2 and the review ordered the stale pins corrected against the pom (the 22 Dec block's "ruled no change" note stands as history in the appendix).

The Services table Keycloak row's pointer and the Toolchain JDK parenthetical, as they stood: "(The row's dated correction history: Appendix.)" and "(the label's dated correction history: Appendix)".

The Docs section's opening line as it stood: "Rows re-pointed 22 Nov 2026 after the docs cut: `docs/README.md` names every document in the tree (its own line counts are dated; re-take them), and its section 4 gives the commit that holds each removed one whole."

The "What this application is not" pointers as they stood: "(The section's ruling provenance and its dated re-takes: Appendix.)" and "(The section's dated re-take list and the 22 Nov correlation-id correction record: Appendix.)", and the closing clause "Re-take anything you lean on (gotcha G40)."

## Readability pass 2 (de-jargon): the operational clauses moved out (moved verbatim)

Moved out of the operational path at the final de-jargon pass; the blocks below stand byte for byte as the file body carried them before the move, 0 line edited (house rule: dated records are immutable).

Gotcha 1's ruling sentence, as it stood:

The ruling is `docs/MASTER_PLAN.md` section 4: "SQL by his hand".

Gotcha 2's closing pointer, as it stood:

(the one-line console read, step by step: Appendix, "Quick start step 2: owner-input items").

The Quick start step 2 block's heading and its second item, as they stood (the first item stands unchanged in the body above):

**Step 2 leaves two decisions for you, the repository's owner, and neither is made here:**

2. **A one-line read-back in the Keycloak console.** Open realm `notenode` -> client `notenode_backend` and read back its Valid redirect URIs and Web origins rows -- do they name the addresses the browser really uses? The exact steps: the same Appendix section.
