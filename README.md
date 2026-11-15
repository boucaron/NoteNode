# NoteNode: Your Minimalist Note-Taking Companion

**AS IT STANDS TODAY -- read this block first (appended at the top 2026-11-15).** Everything below it stands exactly as committed, including the "Key Features", "Dependencies" and "Quick start (development)" sections and the "Docs" table: committed text in this repository is never rewritten, a correction is written forward. The commands below were run today; none is inherited.

**The numbers that decide today's tree** (`frontend/notenode-app/package.json`, `backend/pom.xml`, `wsl.exe -d Ubuntu -- podman ps`):

| Half | Today |
|---|---|
| Frontend | **vditor 4.0.1** (`:26`), **vue 3.5.45**, **quasar 2.35.2**, **pinia 4.1.0**, **axios 1.21.0**, **vue-router 5.4.0**, **vite 8.3.6**, **vitest 5.1.0**, **vue-tsc 3.3.14**, **typescript 6.0.2 as an alias** (`npm:@typescript/typescript6@6.0.2`, with `@typescript/native` = `npm:typescript@7.0.2`) |
| Backend | **Spring Boot 4.1.2** (`pom.xml:19`), **java.version 17** (`:30`), **minio 9.0.4**, **okhttp 4.12.0**, **okio 3.9.0**, **bcprov 1.86**, **springdoc 3.2.0**, 0 actuator |
| Stack (container half) | `postgres:16`, `pgsty/silo:RELEASE.2026-10-26T00-00-00Z`, `keycloak:26.0.7`, `localhost/notenode-backend:local`, `localhost/notenode-frontend:local` (built from `eclipse-temurin:17` and `nginx:1.31.8-alpine`) |
| Toolchain | node **v24.21.0**, npm **11.19.0**, Maven Wrapper **3.9.9**, JDK **17.0.14.7**, podman **5.7.0**, podman-compose **1.5.0** |

**What is outdated below, named rather than retyped.** (1) The "Dependencies" row **"Spring Boot 3.5.x / Java 17"**: 3.5.16 was the baseline (`v0.1.0-baseline`), 4.1.1 landed in `P1`, **4.1.2** in `P6` -- the value that runs today is in `backend/pom.xml:19`, and the **199** and **207** rows of this file's own 2026-11-14 block (written at 184 and 192 before this block was inserted) already say so. (2) The same row **"PostgreSQL 16, MinIO, Keycloak"** is half the picture: today the object store also runs as **silo** (`notenode_silo_1`, `pgsty/silo`), Keycloak is **26.0.7** and runs as a **container**, and `postgres:16` runs as a container beside the native Windows service. (3) The **"Quick start (development)"** block answers the **native half only** (`npm run dev` on 5173, `mvnw spring-boot:run` on 8085): the container half is run by `scripts/deploy.sh` (`up` / `down` / `up-backend` / `recreate-backend` / `stop-backend`; `down-backend` is REFUSED on this box) with the browser host on **8086**, the app container's own port **8087**, Keycloak **8081** and the container store **9100** -- read `docs/RUNBOOK.md` sec 8 before running any of it, and note that **no login is typed by a hand**: the browser sign-in is the owner's act. (4) The **"Docs" table** names 6 documents; the live index is `docs/README.md` (176 lines) and this file's own 2026-11-14 block adds the rest (DEPLOY-PLAN, RUNBOOK, ARCHITECTURE, HANDOFF, CHANGELOG, P6-E2E-PLAN, DB-SECURITY-PLAN, RULING-LEDGER, the 23 stop files).

**Line-shift note, said so a citation is not quietly wrong:** this block is **15 new lines** at the top of the file (file 235 -> **250 lines, 15 ADDED / 0 REMOVED), so every line under it sits **15 lower** than the numbers written in this file's 2026-11-14 block: its "line at 133" (Spring Boot 3.5.x / Java 17) answers **148** today, its "Quick start (development) block at 149-164" answers **164-179** (heading at 164, the `bat` fence at 166-179), its "Everything above this line stands exactly as committed" sentence sits at **193**, and its own two answering rows -- the framework row it wrote at 184 and the "3.5.x is history" row it wrote at 192 -- sit at **199** and **207**. Re-take them: `grep -n '3\.5\.x / Java 17' README.md` -> **148**, `grep -n 'Quick start (development)' README.md` -> **164** and **193**. Docs path only, staged by that path alone, never `-A`; 0 committed line edited, moved or removed; ASCII only, 0 CR.

**NoteNode** is designed for those who cherish simplicity without sacrificing functionality. It's a sleek, user-friendly tool that lets you create, edit, and organize your notes in a hierarchical tree structure. With **NoteNode**, your thoughts are just a few clicks away from being neatly categorized and easily accessible.

# License
This project is licensed under the MIT License - see the LICENSE.md file for details.


# Key Features

- **Tree Structure**: Organize your notes with ease. Whether it's for personal journaling, project management, or academic research, NoteNode's tree view helps you keep your notes structured and findable.
- **VDitor Integration**: Enjoy an intuitive editing experience thanks to VDitor :vditor:. It's not just about typing text; it's about how you visualize your ideas. VDitor's rich text capabilities make editing your notes a breeze.
- **Advanced Markdown Support**: NoteNode isn't just for plain text. With support for Katex for mathematical expressions and Mermaid for diagrams, your notes can include complex content without needing external tools.
- **Minimalist Design**: Focused on what matters - your content. A clean, dark-themed interface ensures your notes are the star, with all controls subtly placed for when you need them.
- **Easy Access and Editing**: Quickly jump between notes, edit on the fly, and save with a single click. NoteNode is built for efficiency, making note-taking and organization a part of your workflow, not a chore.
- **Cross-Platform**: Whether you're on a desktop or browsing on your phone, NoteNode adapts, ensuring your notes are always at your fingertips.

---

**NoteNode** is more than just a note-taking app; it's a personal knowledge management system that respects your time and enhances your productivity. Dive into a world where your notes are organized, accessible, and beautifully presented. Welcome to NoteNode, where simplicity meets power.

# Emoticons

👍 🇱🇺 🚀️ 😄 🎉️ :vditor:

Simply type `:`, the editor will switch to the Emoticons mode, then you can type the prefix of the emoticon you want, once selected, type on the Enter key.


# Math (KaTeX)

All specific 'plugins' are utilized by starting with three backticks followed by the plugin's name. On the next line, you enter the required content for the plugin, and then you conclude by closing with three backticks.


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


# MermaidJS

Take advantage of the impressive list of diagrams and graphs in MermaidJS

```mermaid
erDiagram
          CUSTOMER }|..|{ DELIVERY-ADDRESS : has
          CUSTOMER ||--o{ ORDER : places
          CUSTOMER ||--o{ INVOICE : "liable for"
          DELIVERY-ADDRESS ||--o{ ORDER : receives
          INVOICE ||--|{ ORDER : covers
          ORDER ||--|{ ORDER-ITEM : includes
          PRODUCT-CATEGORY ||--|{ PRODUCT : contains
          PRODUCT ||--o{ ORDER-ITEM : "ordered in"
```

```mermaid
mindmap
  root((mindmap))
    Origins
      Long history
      ::icon(fa fa-book)
      Popularisation
        British popular psychology author Tony Buzan
    Research
      On effectiveness<br/>and features
      On Automatic creation
        Uses
            Creative techniques
            Strategic planning
            Argument mapping
    Tools
      Pen and paper
      Mermaid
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

# Graphviz

```graphviz
digraph 
{ A -> B
B -> C
D -> A
D -> B}
```

Reference : [https://graphviz.org/doc/info/lang.html](https://graphviz.org/doc/info/lang.html)

# Programming Language Examples

```java
class Test {

  public static void main(String[] args) {
     System.out.println("Welcome to JAVA!");
  }
 
}
```

# Dependencies

## FrontEnd
- VueJS 3.x
- Quasar 2.x (UI kit; PrimeVue has been dropped)
- Vditor (-> KaTeX, MermaidJS ...)

Check frontend/notenode-app/package.json for further details

## BackEnd
- Spring Boot 4.1.2 / Java 17
- PostgreSQL 16, Silo (the object store this project moved to; the Java client in `backend/pom.xml` is still `io.minio:minio` 9.0.4), Keycloak 26.0.7

Check backend/pom.xml for further details

# Docs

| Document | Purpose |
|---|---|
| [docs/README.md](docs/README.md) | Documentation index |
| [REPO_ANALYSIS.md](REPO_ANALYSIS.md) | Audit of what the project does, its tech, and every gap found |
| [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md) | Phased master plan: Spring Boot 4, Quasar upgrade, PrimeVue cleanup, Browse.vue split, then the remaining gaps |
| [docs/SECRETS.md](docs/SECRETS.md) | Credential inventory, rotation checklist, what is still in git history |
| [setup/README.md](setup/README.md) | Bootstrap Postgres / Keycloak / MinIO, backups |
| [backend/README.md](backend/README.md) | Backend configuration (env vars / profiles) and `mvnw` builds |

# Quick start (development)

```bat
REM 1. database (see setup/README.md for the full flow)
set NOTENODE_DB_PASSWORD=<strong-password>
cd setup\sql && script.bat

REM 2. backend config template -> git-ignored local config, then fill it in
copy backend\src\main\resources\application-dev.yaml.example backend\src\main\resources\application-dev.yaml
cd ..\..\backend && mvnw spring-boot:run

REM 3. frontend
cd ..\frontend\notenode-app
copy .env.example .env.local
npm install && npm run dev -- --host
```

#  Authors
Julien BOUCARON - Initial work - [boucaron](https://github.com//boucaron)

Feel free to add your name or the names of contributors here as they join the project.




---

# Added forward 2026-11-14 (A7) -- what the sections above under-report, and how to run this today

Everything above this line stands exactly as committed, including the line at 133 that reads "Spring Boot 3.5.x / Java 17" and the "Quick start (development)" block at 149-164. They are named here rather than retyped there: in this repository committed text is never rewritten and a correction is written forward (house rule, gotcha G40 -- a number in a doc is only as true as the command that took it).

## The stack, re-taken at 23:42 on 2026-11-14

| Part | Answer today | Where the answer is read |
|---|---|---|
| Backend framework | **Spring Boot 4.1.2**, `java.version` **17** | `backend/pom.xml`, the parent `<version>` line (4.1.1 was raised to 4.1.2 on the owner's word, recorded in that file's own comment) |
| Frontend | **vue 3.5.45**, **quasar 2.35.2**, **vditor 4.0.1** | `frontend/notenode-app/package.json` |
| Toolchain on this box | **node 24.21.0**, **npm 11.19.0**, JDK `C:\Program Files\Eclipse Adoptium\jdk-17.0.14.7-hotspot` | `node -v`, `npm -v`, read off the running process |
| Database | Postgres **16** on both halves: the native service `postgresql-x64-16` and the container image `docker.io/library/postgres:16` | `Get-Service`, `podman ps --format '{{.Names}} {{.Image}}'` |
| Object store | native `silo.exe` on **9000** (it holds the attachment bytes); container `docker.io/pgsty/silo` on **9100** | `netstat`, `podman ps` |
| Identity | `docker.io/keycloak/keycloak:26.0.7`, realm `notenode`, door **8081**; its own issuer is the WSL address, `http://172.28.171.126:8081/realms/notenode` | `podman ps`, Keycloak's own `.well-known/openid-configuration` |
| Container images of this project | `localhost/notenode-backend:local`, `localhost/notenode-frontend:local` | `podman ps` |

**The line "Spring Boot 3.5.x" is history**: 3.5.16 was the baseline (`v0.1.0-baseline`), 4.1.1 landed in `P1`, 4.1.2 in `P6`. Read `docs/CHANGELOG.md` for the entries and `backend/pom.xml` for the value that is true today.

## Two ways to run it. The block above is one of them

**A. Native (what 149-164 describes, and it still works).** Postgres 5432, silo 9000, Keycloak 8081, the backend on **8085** (`mvnw spring-boot:run`, the git-ignored `application-dev.yaml` is the file that names its credentials and its database), the SPA on **5173** through vite. `scripts/stack.sh start|stop|status|logs` runs the native half, and it refuses to stop anything whose port holder it has not checked. Vite is the owner's process and no script here manages it.

**B. On containers (the half that did not exist when the block above was written).**

```bash
bash scripts/preflight.sh                    # reads the machine; answers PREFLIGHT READY or refuses, by name
bash scripts/deploy.sh up-host               # the static browser host, door 8086
bash scripts/deploy.sh up-backend            # the app container ALONE (--no-deps), then the host it must be paired with
bash scripts/deploy.sh recreate-backend      # the same pairing with --force-recreate
bash scripts/deploy.sh stop-backend          # stop the app container, remove nothing
# scripts/deploy.sh down-backend is REFUSED, with the reason printed: down cascades through depends_on
podman build -f deploy/Containerfile.backend  --tag localhost/notenode-backend:local .   # from the repository root
podman build -f deploy/Containerfile.frontend --tag localhost/notenode-frontend:local .
```

Doors on that half: **8086** the browser host (SPA plus `/api`), **8087** the app container's own published port, **8081** Keycloak, **9100** the container object store. `deploy/.env` is required and is git-ignored; copy `deploy/.env.example` and fill it -- `KC_DB_PASSWORD` carries **no default on purpose** and a bring-up refuses instead of guessing. **`podman` is not on the PATH of an MSYS shell** on this box: run it through `wsl.exe -d Ubuntu -- ...`, or through the two scripts above, which know how to reach it. Read `docs/DEPLOY-PLAN.md` (the live work sheet, sections 0-43) and `docs/RUNBOOK.md` sec 8 before changing anything on this half.

**The login is not free on either half.** Keycloak's client rows must name the origin you are using (`redirect_uris` carry `http://localhost:8085/*` and `http://localhost:8086/*`, `web_origins` carry `http://localhost:8081` and `http://localhost:8086`), those rows are the owner's console or his export, and the issuer itself moves when WSL restarts. A recreate of the app container kills every browser session it holds, so a fresh login comes AFTER a recreate and never before it.

## The gate, if you are changing code and not just running it

`bash scripts/gate.sh backend` (offline `./mvnw -o test` then `./mvnw -o -DskipTests verify`) and `bash scripts/gate.sh frontend` (test, typecheck, lint, format:check, build). Each run writes its own folder under `logs/gate/` -- **156** stand at this writing, newest `20261114-232127`. The browser harness is separate: `npm run test:e2e` in `frontend/notenode-app` (**26 tests in 9 spec files**) and it drives the live stack, so it writes to the stack's own database.

## The docs index at 138-147 carries 6 rows. These exist too

| Document | What it is for |
|---|---|
| [docs/README.md](docs/README.md) | **the full index** -- the list above is a short one, that file is the whole one |
| [docs/DEPLOY-PLAN.md](docs/DEPLOY-PLAN.md) | the live work sheet of the stack, sections 0-43 |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | running the repository without changing it (sec 8 is the stack as it stands today) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | the shape of the application, measured (sec 9 is the measured shape of 2026-11-14) |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | one entry per versioned tag, 23 tags stand |
| [docs/HANDOFF.md](docs/HANDOFF.md) | the gotchas G1-**G62** and the older phase board (sec 4 is the board of 2026-11-14) |
| [docs/P6-E2E-PLAN.md](docs/P6-E2E-PLAN.md) | the plan behind the Playwright harness |
| [docs/DB-SECURITY-PLAN.md](docs/DB-SECURITY-PLAN.md) | the draft plan for a database role that holds **no DELETE** -- DRAFT, 0 applied, its SQL is the owner's hand |
| [docs/baseline/README.md](docs/baseline/README.md) | the smoke and shape captures that prove "no regression" |

**What this section does not do.** It is an append at the end of this file: 0 line above it was edited, moved or removed, including the 3.5.x line and the quick-start block it extends. It installs nothing, starts nothing, stops nothing and creates nothing: 0 process touched, 0 container touched, 0 `deploy` verb run, 0 image built or pulled, 0 volume touched, 0 dependency fetched, 0 `setup/sql`, 0 SQL, 0 read or write of any database or object store, 0 credential read or printed, 0 byte of `deploy/.env`, `application-dev.yaml` or `.env.local` opened, 0 browser act, 0 login typed, 0 test run, 0 gate run (none is owed by a docs path -- `scripts/gate.sh` reads no `docs/` path), 0 tag, branch, merge or push (23 tags, 0 at HEAD, 0 remotes). ASCII only, 0 CR, in the lines this act added.

**CROSS-REF RE-TAKE 2026-11-15 (one line, beside the index row it answers; 0 line of the table above edited, moved or removed).** The row at `:224` names `docs/DEPLOY-PLAN.md` as "the live work sheet of the stack, **sections 0-43**". It is **sections 0-45 today, 500 lines**, and it grew by 4 more sections than that row knew about (`grep -c '^## ' docs/DEPLOY-PLAN.md` answers **46**, `wc -l < docs/DEPLOY-PLAN.md` answers **500**). The row at `:227` ("one entry per versioned tag, **23 tags** stand") still matches: `git tag | wc -l` answers **23**. Docs path only, staged by that path alone, never `-A`; ASCII only, 0 CR. -- 2026-11-15

**CORRECTION IN PLACE 2026-11-15, ON THE OWNER'S WORD VERBATIM "Recheck still Spring Boot 3.5.x" -- and the crossing is named, not smoothed.** The "Dependencies" line of this file, at **148**, was changed where it stands: it now reads **"- Spring Boot 4.1.2 / Java 17"** and it read **"- Spring Boot 3.5.x / Java 17"** in every commit of this file up to and including `df6bf5f` (`git show df6bf5f:README.md | sed -n '148p'`). The value that decides it is `backend/pom.xml:19`, `<version>4.1.2</version>` (`grep -n '<version>4\.1\.2</version>' backend/pom.xml`). **This crosses a standing rule of this repository and of this file** -- the sentences at 193 and at 248 say committed text is never rewritten and a correction is written forward, and every earlier act of this stretch obeyed them. An explicit owner word on one named line is what allows the exception; the decision is his, not this hand's, and the old text is not lost: it is in git, quoted verbatim above, and the commit's own `git diff --numstat` answers **1 added / 1 removed** on this path with 0 other line moved (file stays **250 lines**). **What still carries "3.5.x" in this file, and what it is:** `:14` and `:16` (today's top block, which named the line as outdated), `:193` and `:207` (the 2026-11-14 block, which called it history) -- **4 quoted-history mentions and 0 dependency row claiming it**. **What the command answers after this block lands:** `grep -n '3\.5\.x' README.md` = **6** lines -- **14, 16, 193, 207, 248** and **this one**, every one of them quoting the old value rather than claiming it, and **0 line of a Dependencies section carrying it** (`sed -n '147,149p' README.md` answers `## BackEnd` / `- Spring Boot 4.1.2 / Java 17` / `- PostgreSQL 16, MinIO, Keycloak`). **The same stale value stands one file away** at `backend/README.md:3` ("Spring Boot 3.5 / Java 17 REST API"), answered there by that file's own row at `:91` and **0 line of it was touched here** -- whether it too is corrected in place is his word, not this hand's. Docs path only, staged by that path alone, never `-A`; ASCII only, 0 CR; 0 build, 0 test, 0 gate owed and 0 taken; 0 process, container, database or credential touched. -- 2026-11-15

**CORRECTION IN PLACE 2026-11-15, ON THE OWNER'S WORD VERBATIM "Also we moved to Silo and not MinIO" -- the object-store line of the "Dependencies" section, at 149.** It now reads **"- PostgreSQL 16, Silo (the object store this project moved to; the Java client in `backend/pom.xml` is still `io.minio:minio` 9.0.4), Keycloak 26.0.7"**; it read **"- PostgreSQL 16, MinIO, Keycloak"** from the file's first commit through `a2b18cc`. Measured at this stop, none inherited: `tasklist 2>&1 | grep -ci minio` answers **0** -- 0 `minio.exe` process on this box -- while `netstat -ano` shows **:9000** held by pid **21896**, and `tasklist //FI "PID eq 21896"` names that pid **`silo.exe`**; the container half is `notenode_silo_1` on `docker.io/pgsty/silo:RELEASE.2026-10-26T00-00-00Z` publishing **9100** (`wsl.exe -d Ubuntu -- podman ps --format '{{.Names}} {{.Image}}'`). **What "MinIO" still correctly means here:** the Java client this build compiles is `io.minio:minio` **9.0.4** (`backend/pom.xml:119-120`) and the code names it carries (`MinioConfig.java`, `MinioService.java`) are unchanged -- the SERVER moved to Silo, the client did not. That is why the line says both. Same crossing as the block above, same authority: his word on a named line, `git diff --numstat` on this path answers **3 added / 1 removed** (the corrected line plus the two lines of the record that names it), 0 other line moved, file **252 -> 254 lines**. **Still naming MinIO as if it were the store, found in this pass and left alone (0 line touched, his call not this hand's):** `README.md:161` ("Bootstrap Postgres / Keycloak / MinIO, backups"), `setup/README.md:12` ("`notenode_attachments` metadata table (MinIO side)"), `backend/README.md:3` ("PostgreSQL + MinIO + Keycloak") and its native stack table at 69-70 (`minio.exe server MYDATADIR`), which that file's own row at `:96` already limits to "the native half only". Docs path only, staged by that path alone, never `-A`; ASCII only, 0 CR; 0 process or container touched, 0 build, 0 test, 0 gate owed and 0 taken, 0 SQL, 0 credential read or printed. -- 2026-11-15
