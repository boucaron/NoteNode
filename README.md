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

Written 26 Nov 2026 at the owner's word, verbatim: "we should have a quickstart at the beginning of the readme, the doc should be progressive". Line counts quoted below were re-taken at this stop (gotcha G40).

**Three sentences.** This is a notes application for one account on your own machine or a private network. It runs on four services (Postgres, an object store, Keycloak, and Keycloak's own database) plus a backend and a browser app. It is built for personal and intranet use and it is **not** internet-ready -- the full list of what it lacks is the last section of this page.

**Pick one path and get it working before reading anything else.**

- **Containers.** `bash scripts/preflight.sh`, then `bash scripts/deploy.sh status`, then `up`, then `up-host`, then `up-backend`. Doors: **8086** (browser) and **8087** (app). `deploy/README.md` section 6 holds the order that costs least.
- **Native development.** The Quick start below. Doors: **5173** (browser) and **8085** (app).

**Five things that otherwise waste an hour. Each one is measured, each names its proof.**

1. **`setup/sql` is applied by a human hand, never by a script, and the order matters.** `setup/README.md` ("Bootstrap order (fresh machine)") gives the order and the two password variables the runner refuses without. The ruling is `docs/MASTER_PLAN.md` section 4: "SQL by his hand".
2. **Keycloak must be told the address you are actually using.** Client `notenode_backend` needs its redirect URIs and its web origins to name the address the browser is really on. For the dev door that is `http://localhost:5173/login/oauth2/code/keycloak`. Measured 26 Nov 2026: `5173/login/oauth2/code/keycloak` answers **302** with `location: /login?error`, and `5173/oauth2/authorization/keycloak` answers **302** -- the two dev-server doors now reach the backend (they were added to `vite.config.ts` at `2cebac9`, 25 Nov; the **400** reading in `docs/STATE.md` section 40 predates them). A bounce to `/login?error` is the backend refusing the callback, and the rows this repository records for the client name 8085 and 8086, 0 5173. Entering the row is a human act in the Keycloak console; 0 script in this repository can do it.
3. **On this machine vite answers `http://localhost:5173` and NOT `http://127.0.0.1:5173`.** Measured 26 Nov 2026: `localhost` and `[::1]` answer **200**, `127.0.0.1` answers **000** -- vite listens on IPv6 only. Type `localhost`. The app is not broken.
4. **The browser harness writes to a live database.** `npm run test:e2e` creates and delete-marks real rows in whichever stack `VITE_BACKEND_URL` names. It is not a dry run, and it is not part of `scripts/gate.sh`.
5. **5432 and 5433 are two different databases, by ruling.** The container half writes the container database (published on loopback at 5433), the native app writes the native one (5432, a Windows service on this box). `docs/DB-SECURITY-PLAN.md` holds the role question before you mix them.

**Then read in this order. Each page stands on its own; 0 earlier page is a prerequisite for a later one.**

| Level | Open | Lines | What it gives you |
|---|---|---|---|
| 1 - shape | `docs/ARCHITECTURE.md` | 96 | the two halves, the ports, the 9 tables, the guard order, what this app does not have |
| 2 - run | `docs/RUNBOOK.md`, `docs/RUN-EVERYTHING.md` | 93, 87 | who owns each process, what each command costs, what needs the owner's own hand |
| 3 - change | `docs/DEPLOY-PLAN.md`, `docs/DB-SECURITY-PLAN.md`, `docs/SECRETS.md` | 197, 196, 134 | the container half and the browser harness, the database roles, the credential inventory and rotations |
| 4 - why | `docs/MASTER_PLAN.md`, `docs/VDITOR-FEATURES.md`, `docs/VDITOR-TABLES.md` | 111, 170, 112 | the plan and the phase board, the rulings a change may not quietly undo, the editor's real behaviour |
| 5 - resume or audit | `docs/STATE.md` (421), `docs/RULING-LEDGER-2026-11-06.md` (3,415) | -- | only if a session was interrupted, or if you need one ruling read in its order |

`docs/README.md` is the index of the whole shelf.
# Quick start (native development)

```bat
REM 1. database -- run from setup\sql, it refuses when the variable is missing (see setup/README.md)
cd setup\sql
set NOTENODE_DB_PASSWORD=<strong-password>
set NOTENODE_APP_DB_PASSWORD=<strong-password>
script.bat

REM 2. identity -- Keycloak must be up, and its client rows must name the address you are actually using:
REM    client notenode_backend carries http://localhost:8085/* among its redirect URIs and http://localhost:8085
REM    among its web origins (8086 on the container half, see below). Editing those rows is a human act in the
REM    Keycloak console, not a script in this repository. See setup/sql/scriptKeycloak.bat and docs/RUNBOOK.md.

REM 3. backend -- template -> git-ignored local config, fill it in, run it
copy ..\..\backend\src\main\resources\application-dev.yaml.example ..\..\backend\src\main\resources\application-dev.yaml
cd ..\..\backend
mvnw spring-boot:run            REM 8085

REM 4. frontend
cd ..\frontend\notenode-app
copy .env.example .env.local    REM set VITE_BACKEND_URL here
npm install
npm run dev -- --host           REM 5173
```

`bash scripts/stack.sh start` (or `stop`, `status`, `logs`) runs the native half that is not a Windows service: silo on 9000, Keycloak on 8081, the backend on 8085. It checks which process really holds a port before it stops anything, and it refuses rather than guessing. Postgres 5432 is assumed to already run as a service.

# Running it on containers

```bash
bash scripts/preflight.sh                  # reads the machine; answers PREFLIGHT READY or refuses, by name
bash scripts/deploy.sh status              # the resolved plan + who holds each port (read-only)
bash scripts/deploy.sh up                  # the standing four: postgres, silo, keycloak_db, keycloak
bash scripts/deploy.sh up-host             # the static browser host, door 8086 (SPA + /api)
bash scripts/deploy.sh up-backend          # the app container ALONE (--no-deps), door 8087
bash scripts/deploy.sh recreate-backend    # the same pairing, with --force-recreate
bash scripts/deploy.sh stop-backend        # stop the app container, remove nothing
# scripts/deploy.sh down-backend is REFUSED with the reason printed: down cascades through depends_on

podman build -f deploy/Containerfile.backend  --tag localhost/notenode-backend:local .   # from the repo root
podman build -f deploy/Containerfile.frontend --tag localhost/notenode-frontend:local .
```

Default doors (`deploy/compose.yaml`, every one overridable in the git-ignored `deploy/.env`): 5432 postgres, 9000 silo, 5434 Keycloak's own database, 8081 Keycloak, 8086 the browser host, 8087 the app container's published port.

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

The version numbers below are the values the deciding file carries. If your read of that file disagrees, yours is right -- re-take it instead of trusting this page (gotcha G40: a number in a doc is only as true as the command that took it).

## Frontend -- `frontend/notenode-app/package.json`

- Runtime: **vue 3.5.47**, **quasar 2.36.0** (UI kit; PrimeVue is fully dropped), `@quasar/extras 2.1.0`, **pinia 4.1.0**, **vue-router 5.7.1**, **axios 1.22.0**, **vditor 4.0.1** (the editor; it brings KaTeX, Mermaid, Graphviz, highlight.js). (four versions corrected 19 Dec 2026)
- Build: **vite 8.4.4**, `@vitejs/plugin-vue 6.1.1`, `@quasar/vite-plugin 2.0.2`, `sass-embedded 1.109.0`. (three versions corrected 19 Dec 2026)
- Types: **vue-tsc 3.4.2** (corrected 19 Dec 2026), **typescript 6.0.2** -- installed under an alias: `typescript` is `npm:@typescript/typescript6@6.0.2`, and `@typescript/native` is `npm:typescript@7.0.2`.
- Checks: **vitest 5.1.2** (unit), `@playwright/test 1.66.0` (browser), eslint 10.17.0 + eslint-plugin-vue 10.13.0 + `@vue/eslint-config-typescript` 14.9.0 + `@vue/eslint-config-prettier` 10.2.0, prettier 3.10.3. (five versions corrected 19 Dec 2026)

**The four rows above were corrected in place on 19 Dec 2026, every number re-taken from `frontend/notenode-app/package.json` at this stop (:22-44 -- exact pins, 0 `^` and 0 `~` in that file): vue 3.5.46 -> 3.5.47 (`:27`), quasar 2.35.6 -> 2.36.0 (`:25`), vue-router 5.5.1 -> 5.7.1 (`:28`), axios 1.21.1 -> 1.22.0 (`:23`), vite 8.3.8 -> 8.4.4 (`:42`), `@vitejs/plugin-vue` 6.0.11 -> 6.1.1 (`:34`), `sass-embedded` 1.108.2 -> 1.109.0 (`:40`), vue-tsc 3.3.14 -> 3.4.2 (`:44`), vitest 5.1.1 -> 5.1.2 (`:43`), `@playwright/test` 1.65.1 -> 1.66.0 (`:31`), eslint 10.15.0 -> 10.17.0 (`:37`), eslint-plugin-vue 10.12.1 -> 10.13.0 (`:38`), prettier 3.10.1 -> 3.10.3 (`:39`). The names left standing on those four rows were re-taken as exact: `@quasar/extras 2.1.0`, pinia 4.1.0, vditor 4.0.1, `@quasar/vite-plugin 2.0.2`, `typescript 6.0.2` under its alias and `@typescript/native` on typescript 7.0.2, `@vue/eslint-config-typescript` 14.9.0, `@vue/eslint-config-prettier` 10.2.0.

## Backend -- `backend/pom.xml`

- **Spring Boot 4.2.0** (label corrected 19 Dec 2026 -- `backend/pom.xml:32` reads `<version>4.2.0</version>`; the 18 Dec block "Pin correction, 18 Dec 2026" below corrected `java.version` on this line and left this one), `java.version` **21** (corrected 19 Dec 2026 -- `backend/pom.xml:43` reads `<java.version>21</java.version>`; the 18 Dec block item 2 named this move). Starters: webmvc (`spring-boot-starter-web` is deprecated in Boot 4), data-jpa, validation, security, oauth2-client, oauth2-resource-server. **0 actuator** in the build and 0 in the shipped jar.
- **PostgreSQL** driver (version Boot-managed).
- Object store: **`io.minio:minio` 9.0.4** -- that is the Java CLIENT this build compiles, and the code keeps its `Minio*` names. The SERVER this project runs is **pgsty/silo**, a MinIO fork that preserves the S3 API, the `MINIO_*` variables, the `/minio/*` routes and the `.minio.sys` storage format. `okhttp 4.12.1` and `okio 3.9.0` are hand-pinned because Boot does not manage them (okhttp value corrected 19 Dec 2026 -- `backend/pom.xml:184` reads 4.12.1, okio stands at `:190`; `4.1.2` named here was the Boot of the day, Boot is 4.2.0 at `backend/pom.xml:32`, and the `spring-boot-dependencies-4.2.0.pom` BOM answers 0 okhttp / okio entries too -- re-checked 19 Dec 2026).
- `bcprov-jdk18on 1.87` (value corrected 19 Dec 2026 -- `backend/pom.xml:76`; declared because Boot does not manage it), `springdoc-openapi-starter-webmvc-ui 3.3.0` (value corrected 19 Dec 2026 -- `backend/pom.xml:283`; `/v3/api-docs` and `/swagger-ui/**`, both behind this app's own security rule).
- Test-scope: `spring-boot-starter-test`, `spring-security-test`, Testcontainers (`testcontainers`, `testcontainers-junit-jupiter`, `testcontainers-postgresql` -- all Testcontainers 2.x names, versions Boot-managed), `spring-boot-data-jpa-test`. Container-backed tests are excluded by default and run under `-Pcontainer-tests`.
- Plugins: `spring-boot-maven-plugin`, `jacoco-maven-plugin 0.8.16` (value corrected 19 Dec 2026 -- `backend/pom.xml:388`; measures coverage, carries no threshold), maven-surefire (holds the container-test exclusion), `dependency-check-maven 13.1.0` (value corrected 19 Dec 2026 -- `backend/pom.xml:432`) **parked** at `phase none` -- put the phase back to `verify` and the scan runs again.

## Services this application talks to

| Service | Tracked default | Where the default is written |
|---|---|---|
| PostgreSQL **16** | `localhost:5432` | `deploy/compose.yaml` (`postgres:16`), `backend/src/main/resources/application.yaml` |
| Object store **pgsty/silo** (S3-compatible, MinIO fork) | `localhost:9000` | `deploy/compose.yaml`, `application.yaml` (`minio:` block -- not renamed) |
| Identity **Keycloak**, realm `notenode` | `localhost:8081`, issuer `.../realms/notenode` | the container image is `keycloak:26.8.2` (`deploy/compose.yaml:256`); the native install on this box is 26.0.7 (`docs/RUNBOOK.md`) |
| Backend HTTP | **8085** -- never 8080 on the machine this was built on, that port belongs to an unrelated local server | `application.yaml` (`NOTENODE_SERVER_PORT`) |
| SPA dev server | **5173** (vite, with the `/api` proxy) | `frontend/notenode-app/vite.config.ts` |

## Toolchain used here

node v24.21.0, npm 11.19.0, JDK Temurin 21 (label corrected 19 Dec 2026 -- `backend/pom.xml:43` reads `<java.version>21</java.version>` and `scripts/gate.sh:39` defaults `JDK_GLOB` to `jdk-21*`; both Temurin JDKs stand on this box, `jdk-17.0.14.7-hotspot` and `jdk-21.0.13.10002-hotspot`, and 0 folder is renamed), Maven Wrapper 3.3.4 (Maven 3.9.9, wrapper-only script, so no local Maven install is needed), podman 5.7.0 with podman-compose 1.5.0. On this box `podman` is reached through `wsl.exe -d Ubuntu -- ...`; `scripts/preflight.sh` and `scripts/deploy.sh` know how.

The rest of this line was re-taken as exact at this stop, 19 Dec 2026: `node -v` **v24.21.0**, `npm -v` **11.19.0**, `backend/.mvn/wrapper/maven-wrapper.properties` **wrapperVersion 3.3.4** on the **apache-maven-3.9.9** distribution (`distributionType=only-script`), `podman --version` **5.7.0** and `podman-compose --version` **1.5.0**, both read through `wsl.exe -d Ubuntu`.

**RE-TAKEN 26 Nov 2026 AT THE OWNER'S WORD** ("Ok do the recommended version" -- variant E of the documentation audit recorded in `docs/STATE.md` sections 45 and 46). Everything above this line stands word for word as committed; 0 line above was edited. This block says what the deciding files answer at this stop.

(Forward note added 19 Dec 2026, 0 word of the sentence above rewritten: it was true at its own commit, and two later commits edited lines above it -- `437d9b2` (19 Dec 2026) corrected the Backend `Spring Boot 4.1.2` label in place with its dated bracket beside it, and `1a426b8` (19 Dec 2026) corrected the four Frontend rows, the Toolchain `JDK Temurin 17` label and the `Still exact` row in place, each with dated text beside it, and appended its own re-take blocks.)

| Name | The value today | Where it is written |
|---|---|---|
| Spring Boot parent | **4.2.0** | `backend/pom.xml:32` |
| `tomcat.version` | **11.0.30** (value corrected 19 Dec 2026 -- the 18 Dec block item 1 named the 11.0.29 -> 11.0.30 move) -- a hand-pin **above** Boot now (Boot 4.2.0's own BOM names 11.0.27, `spring-boot-dependencies-4.2.0.pom:215`), so a later Boot patch will 0 carry it | `backend/pom.xml:50` |
| okhttp | **4.12.1** -- still the 4.x line; the 5.5.1 line stands unruled by his word | `backend/pom.xml:184` (pointer corrected 19 Dec 2026) |
| okio | **3.9.0** -- Central latest is 3.18.2; ruled "no change", because okio follows okhttp | `backend/pom.xml:190` (pointer corrected 19 Dec 2026) |
| bcprov-jdk18on | **1.87** | `backend/pom.xml:76` (pointer corrected 19 Dec 2026) |
| springdoc-openapi-starter-webmvc-ui | **3.3.0** (value corrected 19 Dec 2026 -- 3.2.1 was this row's value at 26 Nov; `backend/pom.xml:286` names the 3.2.1 -> 3.3.0 move) | `backend/pom.xml:283` (pointer corrected 19 Dec 2026) |
| jacoco-maven-plugin | **0.8.16** | `backend/pom.xml:388` (pointer corrected 19 Dec 2026) |
| vitest | **5.1.2** | `frontend/notenode-app/package.json:43` |

Still exact as written above: vue 3.5.47, quasar 2.36.0, axios 1.22.0, pinia 4.1.0, vue-router 5.7.1, vditor 4.0.1, vite 8.4.4, vue-tsc 3.4.2, `@playwright/test` 1.66.0, `io.minio:minio` 9.0.4, `java.version` 21, PostgreSQL 16, the Keycloak image 26.8.2, **0** actuator, and `dependency-check-maven` parked at `phase none` (`backend/pom.xml:450` -- pointer corrected 19 Dec 2026; `:429` was the line of the 26 Nov tree). Read a number off the file that owns it, never off a doc (gotcha G40).

(Seven frontend numbers and `java.version` corrected in place on 19 Dec 2026, re-taken from `frontend/notenode-app/package.json:23,25,27,28,31,42,44` and from `backend/pom.xml:43`, which has read `<java.version>21</java.version>` since 26 Nov 2026 -- the Backend Spring Boot row above keeps its committed **17** as written and its correction stands forward in the 18 Dec block ("Pin correction, 18 Dec 2026", item 2). Re-taken as still exact at this stop: `io.minio:minio` **9.0.4** (`backend/pom.xml:164`), PostgreSQL **16** (`deploy/compose.yaml:146`), the Keycloak image **26.8.2** (`deploy/compose.yaml:256`), **0** actuator (`grep -c spring-boot-starter-actuator backend/pom.xml` answers **0**), and the `phase none` park -- the pointer above stands as committed and answers `backend/pom.xml:450` today.)

(Backend rows and the 26 Nov table re-taken 19 Dec 2026 at this stop, every number read off `backend/pom.xml` again: okhttp 4.12.0 -> 4.12.1 (`:184`), the "Boot 4.1.2 does not manage them" claim re-checked on the 4.2.0 BOM (0 okhttp / 0 okio entries), bcprov 1.86 -> 1.87 (`:76`), springdoc 3.2.0 -> 3.3.0 (`:283`), jacoco 0.8.12 -> 0.8.16 (`:388`), dependency-check 13.0.0 -> 13.1.0 (`:432`), `java.version` 17 -> 21 (`:43`), the table `tomcat.version` 11.0.29 -> 11.0.30 (`:50`), the springdoc table row 3.2.1 -> 3.3.0, the table pointers `:177 -> :184`, `:183 -> :190`, `:69 -> :76`, `:276 -> :283`, `:374 -> :388`, and the `phase none` pointer `:429 -> :450`. Re-taken as still exact: Boot 4.2.0 (`:32`), okio 3.9.0 (`:190`), `io.minio:minio` 9.0.4 (`:164`), the vitest 5.1.2 row (`frontend/notenode-app/package.json:43`), and 0 actuator (`grep -c spring-boot-starter-actuator backend/pom.xml` answers 0).)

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

Rows re-pointed 22 Nov 2026 after the docs cut: `docs/README.md` names the 12 documents in the tree, and its section 4 gives the commit that holds each removed one whole.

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
| [docs/DB-SECURITY-PLAN.md](docs/DB-SECURITY-PLAN.md) | the database-role question as drafted: what the runtime role may and may not do |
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

Julien BOUCARON - Initial work - [boucaron](https://github.com//boucaron)

Feel free to add your name or the names of contributors here as they join the project.

# A note on this file

This page was condensed on 2026-11-15 at the owner's word ("check the dependencies and the stale comments, update it, and remove unneeded stuff in it"), and its Docs table was re-pointed on 2026-11-22 after the docs cut that removed `docs/CHANGELOG.md` and `docs/HANDOFF.md` -- the gotchas G1-G62 those files carried are cited by number across the remaining docs and read whole in git (`git show a5cb2d1^:docs/HANDOFF.md`). What this page used to carry -- the dated snapshot blocks of 2026-11-14 and 2026-11-15 and their counts, pids and line numbers -- was removed from here, not purged: every line is readable in git (`git log --follow README.md`), and the running record of those passes lives on in `docs/DEPLOY-PLAN.md`, `docs/README.md` section 4 and `docs/RULING-LEDGER-2026-11-06.md`. Numbers that decide this project are deliberately pointed at the file that owns them rather than copied here.

# What this application is not

Written 2026-11-15 at the owner's word verbatim **"ok do PB5"** (`docs/PUBLISH-PLAN.md` section 2 row **PB5** -- that file left the tree 22 Nov 2026 at `a5cb2d1` and reads whole at `git show a5cb2d1^:docs/PUBLISH-PLAN.md`). This is
not a new rule and not a warning label invented by a hand: it is the ruling that already stands in
`backend/src/main/java/com/notenode/backend/config/SecurityConfig.java:47-61` (ASK 22 option 1, 2026-11-03) and in its
neighbouring code, quoted from those lines and re-checked against the config at 15 Nov 2026 21:59.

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

**Where the wider debt list lives:** `docs/ARCHITECTURE.md` section 10 ("what this application does not have, so nobody designs around it twice"), rewritten 22 Nov 2026 at `2129d41`, and the rulings a change must not quietly undo stand in `docs/MASTER_PLAN.md` section 4. Re-take anything you lean on (gotcha G40) -- measured at this stop: `grep -c spring-boot-starter-actuator backend/pom.xml` answers **0**, `docs/CHANGELOG.md` **does not exist** (removed 22 Nov at `ac411d6`; every tag still stands and its own annotation carries its entry), `find backend/src/test -name '*UnderTestcontainers*'` answers **2**, `docs/api/openapi.json` carries **36 paths / 27 schemas**, `frontend/notenode-app/src/api/generated/api-types.ts` is **49,041 B**, and 9 Playwright spec files stand under `frontend/notenode-app/e2e/`. One item of that section read false and was corrected on the owner's word of 22 Nov 2026 ("ok fix it"): it said "no correlation id" while `backend/src/main/java/com/notenode/backend/web/CorrelationIdFilter.java` stands **102** lines, registered by `config/CorrelationIdFilterConfig.java`, used by `config/WebConfig.java` and tested by `web/CorrelationIdFilterTest` -- that section now names the filter among what exists rather than among what is absent.

# Pin correction, 18 Dec 2026

Appended 18 Dec 2026 at the owner's ask. Every line above this heading stands as committed; 0 line above was edited. This block says what `backend/pom.xml` answers at this stop for the two values the Backend rows (README:135) and the 26 Nov re-take table (README:161, README:169) carry stale.

1. **`tomcat.version` 11.0.29 -> 11.0.30.** README:161 names **11.0.29** beside `backend/pom.xml:50`; that pom line now reads `<tomcat.version>11.0.30</tomcat.version>`. The move is dated 16 Dec 2026 in the comment beside it (`backend/pom.xml:51`, the owner's word VERBATIM "Ok update now backend deps"). README:161's other half still holds: the pin sits **above** Boot's own number (Boot 4.2.0 names 11.0.27).
2. **`java.version` 17 -> 21.** README:135 names `java.version` **17** and README:169 lists 17 among "Still exact as written above"; `backend/pom.xml:43` now reads `<java.version>21</java.version>`. The move's own date sits in the pom's own comment on that line: MOVED 17 -> 21 on 26 Nov 2026 at the owner's word VERBATIM "commit".

The one item beside these two stays unresolved -- the owner's standing REMAINS row (a), 0 change made here: the issuer default names **8081** while the native Keycloak answers on **8082**. `backend/src/main/resources/application.yaml:140` and `:143` each carry `issuer-uri: ${NOTENODE_KEYCLOAK_ISSUER_URI:http://localhost:8081/realms/notenode}`; `scripts/stack.sh:177` reads the keycloak pid off port 8082, and `scripts/stack.sh:221-223` records that the native `kc.bat` answers on 8082 while 8081 belongs to the container half (`KC_PORT`). The README lines naming 8081 (README:80, README:148) stand as committed too; correcting the configs is the owner's door.
